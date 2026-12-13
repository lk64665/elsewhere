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
