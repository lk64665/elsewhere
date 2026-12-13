'use strict';
(function(root){
const PREFIX='EWR2.', ENDPOINT='wss://elsewhere-room-relay.tankbridge-workspace.workers.dev', MAX=16000;
const bytesTo64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function decode64(s){if(typeof s!=='string'||! /^[A-Za-z0-9_-]+$/.test(s)||s.length>24000)throw Error('Invalid room data');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),v=>v.charCodeAt(0));}
const utf8=new TextEncoder();
async function keys(code){
 const raw=decode64(code.replace(/^EWR2\./,''));
 if(!/^EWR2\.[A-Za-z0-9_-]{43}$/.test(code)||raw.length!==32)throw Error('Paste a complete EWR2 invitation.');
 const digest=await crypto.subtle.digest('SHA-256',raw);
 const id=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
 return {id,key:await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt'])};
}
async function seal(key,id,value){
 const iv=crypto.getRandomValues(new Uint8Array(12)),body=utf8.encode(JSON.stringify(value));if(body.length>MAX)throw Error('Room message too large');
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8.encode('elsewhere-relay-v2:'+id)},key,body);
 return JSON.stringify({type:'cipher',iv:bytesTo64(iv),data:bytesTo64(encrypted)});
}
async function unseal(key,id,message){
 if(message?.type!=='cipher')throw Error('Invalid frame');const iv=decode64(message.iv),data=decode64(message.data);if(iv.length!==12||data.length>MAX+16)throw Error('Invalid frame');
 const body=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:utf8.encode('elsewhere-relay-v2:'+id)},key,data);
 return JSON.parse(new TextDecoder().decode(body));
}
function createRelayRoom({onChange=()=>{},onMessage=()=>{},validate=root.ElsewhereRooms?.message,endpoint=ENDPOINT,WebSocketClass=root.WebSocket}={}){
 let ws=null,session=0,role='',status='idle',code='',error='',items=[],timer=null,credentials=null,peerReady=false,sendChain=Promise.resolve(),receiveChain=Promise.resolve(),seen=new Set();
 const view=()=>({role,status,code,error,items:[...items],transport:'relay'});
 const changed=()=>onChange(view());
 function disconnect(){session++;clearTimeout(timer);const old=ws;ws=null;credentials=null;peerReady=false;old?.close();status='idle';role='';code='';error='';items=[];seen.clear();changed();}
 function fail(token,why){if(token!==session)return;disconnect();status='error';error=why;changed();}
 function transmit(token,value,record=false){
  sendChain=sendChain.then(async()=>{if(token!==session||!ws||ws.readyState!==1||!credentials)return;
   const frame=await seal(credentials.key,credentials.id,value);
   if(token!==session||!ws||ws.readyState!==1)return;
   if(ws.bufferedAmount>64000)throw Error('Connection busy. Retry.');
   ws.send(frame);if(record){items=[...items,{...value.content,direction:'sent'}].slice(-50);changed();}
  }).catch(e=>fail(token,e.message||'Could not send')); 
 }
 async function connect(r,invitation){
  disconnect();const token=session;role=r;status='preparing';code=invitation;changed();
  try{const nextCredentials=await keys(invitation);if(token!==session)return;credentials=nextCredentials;const socket=new WebSocketClass(endpoint+'/room/'+credentials.id+'?role='+r);ws=socket;
   timer=setTimeout(()=>fail(token,'Room service did not respond. Check internet access, then retry or choose direct mode.'),12000);
   socket.onopen=()=>{if(token!==session)return;clearTimeout(timer);status=r==='host'?'waiting':'connecting';changed();if(r==='guest')timer=setTimeout(()=>fail(token,'Friend did not authenticate the room. Check the invitation and try again.'),15000);};
   socket.onmessage=e=>{receiveChain=receiveChain.then(async()=>{if(token!==session||typeof e.data!=='string'||e.data.length>24000)return;let frame;try{frame=JSON.parse(e.data)}catch{return;}
    if(frame.type==='presence'){if(frame.count===2){transmit(token,{kind:'hello'});}else if(frame.count===1){peerReady=false;if(role==='guest'){fail(token,'Host disconnected. Ask your friend for a new code.');return;}status='waiting';changed();}return;}
    if(frame.type!=='cipher'||seen.has(frame.iv))return;
    let value;try{value=await unseal(credentials.key,credentials.id,frame);}catch{return;}
    if(token!==session)return;seen.add(frame.iv);if(seen.size>512)seen.delete(seen.values().next().value);
    if(value.kind==='hello'||value.kind==='ack'){if(value.kind==='hello')transmit(token,{kind:'ack'});peerReady=true;clearTimeout(timer);status='connected';changed();}
    else if(peerReady&&value.kind==='message'){const content=validate?.(value.content);if(content){items=[...items,{...content,direction:'received'}].slice(-50);onMessage(content);changed();}}
   }).catch(()=>fail(token,'Room connection interrupted'));};
   socket.onerror=()=>fail(token,'Room service could not connect. Check the invitation, host availability or network.');
   socket.onclose=()=>fail(token,'Room connection ended. Create or join a new room.');
  }catch(e){fail(token,e.message||'Unable to start room');}
 }
 function create(){return connect('host',PREFIX+bytesTo64(crypto.getRandomValues(new Uint8Array(32))));}
 function join(invitation){return connect('guest',String(invitation||'').trim());}
 function send(content){const m=validate?.(content);if(!m||!peerReady||status!=='connected'||ws?.readyState!==1)return false;
  if(utf8.encode(JSON.stringify({kind:'message',content:m})).length>MAX)return false;transmit(session,{kind:'message',content:m},true);return true;}
 return {view,create,join,send,disconnect,resume:(role,code)=>connect(role,code)};
}
const api={createRelayRoom,keys,seal,unseal,ENDPOINT};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ElsewhereRelay=api;
})(globalThis);
