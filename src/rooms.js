'use strict';
(function(root){
const PREFIX='EW1.', MAX_CODE=100000, MAX_MESSAGE=16000;
function validateDescription(d,type){
 if(!d||d.type!==type||typeof d.sdp!=='string'||d.sdp.length>70000||!d.sdp.startsWith('v=0')||
  d.sdp.split(/\r?\n/).filter(l=>l.startsWith('m=')).length!==1||
  !/^m=application /m.test(d.sdp))throw Error('Invalid '+type+' code.');
 return {type:d.type,sdp:d.sdp};
}
function encode(d){return PREFIX+btoa(JSON.stringify(validateDescription(d,d.type)));}
function decode(code,type){
 if(typeof code!=='string'||code.length>MAX_CODE||!code.trim().startsWith(PREFIX))throw Error('Paste a valid Elsewhere '+type+' code.');
 try{return validateDescription(JSON.parse(atob(code.trim().slice(PREFIX.length))),type);}
 catch{throw Error('Invalid '+type+' code. Copy the complete code again.');}
}
function message(value){
 if(!value||typeof value!=='object')return null;
 if(value.type==='note'&&typeof value.text==='string'&&value.text.trim()&&value.text.length<=3000)return {type:'note',text:value.text.trim()};
 if(value.type==='file'&&typeof value.name==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9 ._()-]{0,99}$/.test(value.name)&&typeof value.data==='string'&&value.data.length<=10924&&/^[A-Za-z0-9+/]+={0,2}$/.test(value.data)){try{const bytes=atob(value.data);if(bytes.length&&bytes.length<=8192)return {type:'file',name:value.name,data:btoa(bytes),size:bytes.length};}catch{}}
 if(value.type==='tabs'&&Array.isArray(value.tabs)&&value.tabs.length<=8){const tabs=value.tabs.map(x=>message({type:'tab',url:x?.url,title:x?.title})).filter(Boolean);if(tabs.length&&JSON.stringify(tabs).length<12000)return {type:'tabs',tabs};}
 if(value.type==='playback'&&Number.isFinite(value.time)&&value.time>=0&&value.time<=86400&&typeof value.paused==='boolean'){const tab=message({type:'tab',url:value.url,title:'Playback'});if(tab)return {type:'playback',url:tab.url,time:value.time,paused:value.paused};}
 if(value.type==='tab' &&typeof value.url==='string'&&value.url.length<=4096&&typeof value.title==='string'){
  try{const u=new URL(value.url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;return {type:'tab',url:u.href,title:value.title.slice(0,200)||u.hostname};}catch{}
 }
 return null;
}
function gather(pc){
 if(pc.iceGatheringState==='complete')return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);};
  const check=()=>{if(pc.iceGatheringState==='complete'){done();resolve();}};
  const timer=setTimeout(()=>{done();if(/a=candidate:/m.test(pc.localDescription?.sdp||''))resolve();else reject(Error('No direct network candidates found. Use encrypted relay mode.'));},8000);
  pc.addEventListener('icegatheringstatechange',check);check();
 });
}
function createRoom({iceServers=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}],onChange=()=>{}}={}){
 let pc=null,channel=null,timeout=null,role='',status='idle',code='',error='',items=[];
 const view=()=>({role,status,code,error,items:[...items]});
 const changed=()=>onChange(view());
 function disconnect(){clearTimeout(timeout);const old=pc,dc=channel;pc=null;channel=null;dc?.close();old?.close();role='';status='idle';code='';error='';items=[];changed();}
 function fail(p,e){if(pc!==p)return;disconnect();error=String(e?.message||e);status='error';changed();}
 function watch(p){clearTimeout(timeout);timeout=setTimeout(()=>fail(p,Error('Could not connect directly. Try another network; some networks require a relay.')),40000);}
 function bind(p,dc){
  if(pc!==p||channel||dc.label!=='elsewhere-room'){dc.close();return;}
  channel=dc;
  dc.onopen=()=>{if(pc!==p)return;clearTimeout(timeout);status='connected';changed();};
  dc.onclose=()=>{if(pc===p)fail(p,Error('Your friend disconnected. Create a new room to reconnect.'));};
  dc.onerror=()=>{if(pc===p)fail(p,Error('Connection failed. Try again.'));};
  dc.onmessage=e=>{if(pc!==p||typeof e.data!=='string'||e.data.length>MAX_MESSAGE)return;try{const m=message(JSON.parse(e.data));if(m){items=[...items,{...m,direction:'received'}].slice(-50);changed();}}catch{}};
 }
 function start(r){
  disconnect();role=r;status='preparing';changed();
  const p=new RTCPeerConnection({iceServers});pc=p;
  p.onconnectionstatechange=()=>{if(pc===p&&['failed','closed'].includes(p.connectionState))fail(p,Error('Direct connection failed. Try another network.'));};
  return p;
 }
 async function create(){
  let p;try{p=start('host');bind(p,p.createDataChannel('elsewhere-room'));await p.setLocalDescription(await p.createOffer());await gather(p);if(pc!==p)return;code=encode(p.localDescription);status='waiting';changed();}catch(e){if(p)fail(p,e);else{status='error';error=String(e.message||e);changed();}}
 }
 async function join(invitation){
  let p;try{const desc=decode(invitation,'offer');p=start('guest');p.ondatachannel=e=>bind(p,e.channel);await p.setRemoteDescription(desc);await p.setLocalDescription(await p.createAnswer());await gather(p);if(pc!==p)return;code=encode(p.localDescription);if(status!=='connected')status='waiting';changed();}catch(e){if(p)fail(p,e);else{error=String(e.message||e);changed();}}
 }
 async function apply(reply){
  if(role!=='host'||status!=='waiting'||!pc)return;
  const p=pc;try{const desc=decode(reply,'answer');error='';status='connecting';changed();await p.setRemoteDescription(desc);if(pc===p&&status!=='connected')watch(p);}catch(e){if(pc===p){status='waiting';error=String(e.message||e);changed();}}
 }
 function send(value){
  const m=message(value);if(!m||status!=='connected'||channel?.readyState!=='open'||channel.bufferedAmount>64000)return false;
  try{const raw=JSON.stringify(m);if(raw.length>MAX_MESSAGE)return false;channel.send(raw);items=[...items,{...m,direction:'sent'}].slice(-50);changed();return true;}catch{return false;}
 }
 return {view,create,join,apply,send,disconnect};
}
async function smoke(){
 const a=createRoom({iceServers:[]}),b=createRoom({iceServers:[]});
 const until=async predicate=>{for(let i=0;i<100;i++){if(predicate())return;await new Promise(r=>setTimeout(r,100));}throw Error('Room smoke timed out');};
 try{await a.create();await b.join(a.view().code);await a.apply(b.view().code);await until(()=>a.view().status==='connected'&&b.view().status==='connected');
 if(!a.send({type:'tab',url:'https://example.com/',title:'Fixture'})||!b.send({type:'note',text:'Hello'}))throw Error('Room send failed');await until(()=>b.view().items.some(i=>i.direction==='received'&&i.url==='https://example.com/')&&a.view().items.some(i=>i.direction==='received'&&i.text==='Hello'));if(!a.send({type:'file',name:'fixture.txt',data:btoa('hello')}))throw Error('File send failed');await until(()=>b.view().items.some(i=>i.type==='file'&&i.data===btoa('hello')));return true;}
 finally{a.disconnect();b.disconnect();}
}
const api={createRoom,encode,decode,message,smoke};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ElsewhereRooms=api;
})(globalThis);
