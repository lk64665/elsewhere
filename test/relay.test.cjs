const test=require('node:test'),assert=require('node:assert/strict');
const r=require('../src/relay-room.js'),{message}=require('../src/rooms.js');
test('relay invite derives matching key and opaque room ID, encrypted payload validates and wrong key fails',async()=>{
 const code='EWR2.'+Buffer.alloc(32,9).toString('base64url');const a=await r.keys(code),b=await r.keys(code),c=await r.keys('EWR2.'+Buffer.alloc(32,8).toString('base64url'));
 assert.equal(a.id,b.id);assert.notEqual(a.id,c.id);const frame=JSON.parse(await r.seal(a.key,a.id,{kind:'message',content:{type:'note',text:'secret text'}}));assert.equal(JSON.stringify(frame).includes('secret text'),false);
 const v=await r.unseal(b.key,b.id,frame);assert.equal(message(v.content).text,'secret text');await assert.rejects(r.unseal(c.key,a.id,frame));await assert.rejects(r.keys('EWR2.invalid'));
});
test('relay creates a usable invitation without ICE; closing during key derivation prevents stale connection',async()=>{
 let calls=0;class FakeSocket{constructor(){calls++;this.readyState=1;this.bufferedAmount=0;queueMicrotask(()=>this.onopen?.());}close(){this.readyState=3;}}
 const room=r.createRelayRoom({validate:message,WebSocketClass:FakeSocket});await room.create();await new Promise(x=>setTimeout(x,0));assert.equal(room.view().status,'waiting');assert.match(room.view().code,/^EWR2\.[A-Za-z0-9_-]{43}$/);room.disconnect();const p=room.create();room.disconnect();await p;assert.equal(calls,1);
});
test('replayed handshake cannot connect a new session; fresh peer proof is required',async()=>{
 const code='EWR2.'+Buffer.alloc(32,2).toString('base64url'),key=await r.keys(code);let socket;const events=[];
 class FakeSocket{constructor(){socket=this;this.readyState=1;this.bufferedAmount=0;queueMicrotask(()=>this.onopen?.());}send(frame){events.push(frame);}close(){this.readyState=3;}}
 const room=r.createRelayRoom({validate:message,WebSocketClass:FakeSocket});
 await room.join(code);await new Promise(x=>setTimeout(x,5));
 socket.onmessage({data:JSON.stringify({type:'presence',count:2})});await new Promise(x=>setTimeout(x,20));
 const hello=await r.unseal(key.key,key.id,JSON.parse(events[0]));
 const nonce=Buffer.alloc(16,4).toString('base64url'),stale=Buffer.alloc(16,3).toString('base64url');
 socket.onmessage({data:await r.seal(key.key,key.id,{v:3,kind:'ack',role:'host',nonce,echo:stale})});await new Promise(x=>setTimeout(x,20));assert.notEqual(room.view().status,'connected');
 socket.onmessage({data:await r.seal(key.key,key.id,{v:3,kind:'ack',role:'host',nonce,echo:hello.nonce})});await new Promise(x=>setTimeout(x,20));assert.equal(room.view().status,'connected');
 const frame={v:3,kind:'message',role:'host',from:nonce,to:hello.nonce,seq:1,content:{type:'note',text:'fresh'}};
 socket.onmessage({data:await r.seal(key.key,key.id,frame)});socket.onmessage({data:await r.seal(key.key,key.id,frame)});socket.onmessage({data:await r.seal(key.key,key.id,{...frame,to:stale,seq:2,content:{type:'note',text:'old'}})});await new Promise(x=>setTimeout(x,30));assert.deepEqual(room.view().items.map(x=>x.text),['fresh']);room.disconnect();
});
