'use strict';
(function(root){
const relay=typeof module!=='undefined'&&module.exports?require('./relay-room.js'):root.ElsewhereRelay;
const PREFIX='EWD2.', enc=new TextEncoder(), limit=12500;
function link(x){
 if(!x||x.privateMode||typeof x.url!=='string'||x.url.length>4096)return null;
 try{const u=new URL(x.url);if(u.protocol!=='https:'||u.username||u.password)return null;return {url:u.href,title:String(x.title||u.hostname).slice(0,200)};}catch{return null;}
}
function links(xs,max=100,budget=limit){const out=[],seen=new Set();let bytes=2;if(!Array.isArray(xs))return out;for(const x of xs.slice(0,1000)){const l=link(x);if(!l||seen.has(l.url))continue;const n=enc.encode(JSON.stringify(l)).length+1;if(bytes+n>budget)continue;bytes+=n;seen.add(l.url);out.push(l);if(out.length>=max)break;}return out;}
function snapshot(x){const active=link(x?.active);return {tabs:links(x?.tabs,30,4800),bookmarks:links(x?.bookmarks,100,4800),...(active&&enc.encode(JSON.stringify(active)).length<=2200?{active}:{})};}
function clipText(value){if(typeof value!=='string'||!value.trim()||value.length>3000||enc.encode(value).length>10000)return null;
 // Never automatically relay pairing credentials, obvious tokens, OTPs or secrets labelled as such.
 if(/(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{16,}|AKIA[A-Z0-9]{16}|xox[baprs]-[A-Za-z0-9-]{10,})|EW[RD]2\.[A-Za-z0-9_-]{43}|EW1\.|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:password|passphrase|api[_ -]?key|secret|token|otp)\s*[:=]|(?:^|\s)\d{4,8}(?:$|\s)|^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.|^https?:\/\/[^\s]+[?&](?:token|key|code|password)=/i.test(value))return null;
 return value;}
function validate(x){
 if(!x||typeof x!=='object')return null;
 if(x.type==='device'&&['Windows','Android'].includes(x.platform)&&typeof x.sync==='boolean')return {type:'device',platform:x.platform,sync:x.sync,clip:x.clip===true};
 if(x.type==='clipboard'){const text=clipText(x.text);return text?{type:'clipboard',text}:null;}
 if(x.type==='snapshot'&&Array.isArray(x.tabs)&&Array.isArray(x.bookmarks))return {type:'snapshot',...snapshot(x)};
 if(x.type==='handoff'){const l=link(x);return l&&{type:'handoff',...l};}
 if(x.type==='text'&&typeof x.text==='string'&&x.text.trim()&&x.text.length<=3000&&enc.encode(x.text).length<=10000)return {type:'text',text:x.text};
 return null;
}
function mergeBookmarks(local,remote,max=500){const out=Array.isArray(local)?local.slice(0,max):[],seen=new Set(out.map(x=>x.url));for(const l of links(remote,100,4800)){if(!seen.has(l.url)&&out.length<max){out.push(l);seen.add(l.url);}}return out;}
function createEcosystem({platform,onChange=()=>{},onBookmarks=()=>{},onHandoff=()=>{},onClipboard=()=>{},makeRoom=relay.createRelayRoom}){
 if(!['Windows','Android'].includes(platform))throw Error('Unsupported platform');
 let enabled=false,clipEnabled=false,peer=null,remote={tabs:[],bookmarks:[]},inbox=[],local=snapshot({}),last='',connected=false,room;
 const view=()=>{const r=room.view();return {status:r.status,error:r.error,code:r.code?.replace(/^EWR2\./,PREFIX)||'',role:r.role,enabled,clipEnabled,peer,remote,inbox:[...inbox]};};
 const emit=()=>onChange(view());
 function push(){if(!connected||!enabled||!peer?.sync)return;const content={type:'snapshot',...local},key=JSON.stringify(content);if(last===key)return;if(room.send(content))last=key;}
 function announce(){if(connected)room.send({type:'device',platform,sync:enabled,clip:clipEnabled});}
 function receive(m){
  if(m.type==='device'){const prev=peer?.sync;peer={platform:m.platform,sync:m.sync,clip:m.clip===true};if(!peer.sync){remote={tabs:[],bookmarks:[]};last='';}else if(!prev){last='';push();}}
  if(m.type==='clipboard'&&clipEnabled&&peer?.clip){const text=clipText(m.text);if(text)onClipboard(text);}
  if(m.type==='snapshot'&&enabled&&peer?.sync){remote=snapshot(m);onBookmarks(remote.bookmarks);}
  if(m.type==='handoff'||m.type==='text'){inbox=[m,...inbox].slice(0,30);onHandoff(m);}
  emit();
 }
 room=makeRoom({validate,onMessage:receive,onChange:r=>{const now=r.status==='connected';if(now!==connected){connected=now;last='';peer=null;remote={tabs:[],bookmarks:[]};if(now)announce();else{enabled=false;inbox=[];}}emit();}});
 function disconnect(){enabled=false;clipEnabled=false;peer=null;remote={tabs:[],bookmarks:[]};inbox=[];last='';room.disconnect();}
 return {view,resume(role,code){if(!['host','guest'].includes(role)||!/^EWD2\.[A-Za-z0-9_-]{43}$/.test(code))throw Error('Invalid personal identity');return room.resume(role,code.replace(/^EWD2\./,'EWR2.'));},setClipboard(value){clipEnabled=!!value;announce();emit();},sendClipboard(text){const valid=clipText(text);return !!valid&&connected&&clipEnabled&&peer?.clip===true&&room.send({type:'clipboard',text:valid});},create(){disconnect();return room.create();},join(code){if(!/^EWD2\.[A-Za-z0-9_-]{43}$/.test(String(code).trim()))throw Error('Paste a complete Device Link EWD2 invitation.');disconnect();return room.join(String(code).trim().replace(/^EWD2\./,'EWR2.'));},disconnect,
  setSync(value){enabled=connected&&!!value;last='';if(!enabled)remote={tabs:[],bookmarks:[]};announce();push();emit();},
  setLocal(value){local=snapshot(value);push();},
  sendPage(x){const l=link(x);return !!l&&room.send({type:'handoff',...l});},
  sendText(text){return room.send({type:'text',text});},
  clearInbox(){inbox=[];emit();}
 };
}
const api={link,links,snapshot,validate,clipText,mergeBookmarks,createEcosystem};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ElsewhereEcosystem=api;
})(globalThis);
