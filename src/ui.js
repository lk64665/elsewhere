'use strict';
(()=>{
const api=window.elsewhere, root=document.getElementById('root'), sidebar=new URLSearchParams(location.search).get('view')==='sidebar';
function bootFailure(error){console.error('Elsewhere renderer failed:',error);const message=document.createElement('section');message.className='boot-message';message.textContent='Elsewhere could not start. Please restart the browser. If this persists, report the startup error.';root.replaceChildren(message);root.dataset.bootError=String(error?.message||error).slice(0,300);}
if(!api||typeof api.state!=='function'||typeof api.onState!=='function'){bootFailure(new Error('Browser bridge unavailable'));return;}
const palettes={
 Lavender:['#f8f6fc','#dedaf1','#8170b3','#332b4e'],Ocean:['#f0f8fc','#c7deee','#467eaa','#224258'],Sakura:['#fff6f9','#f4dce7','#bb7697','#673c50'],Matcha:['#f4f8ee','#dce6cc','#7b925e','#3d5133'],Peach:['#fff5ec','#f6d9c3','#c78457','#6d4830'],Butter:['#fffbec','#f4e8b6','#a78c34','#695a31'],Midnight:['#14151e','#35364a','#8985c9','#e3e2f2'],Cherry:['#fff0f2','#f0c5cc','#b45d70','#702f40'],Glacier:['#f1faf9','#cce9e6','#5a9f9a','#285954'],'Lilac Blue':['#f2f5fd','#d3e0f8','#7785c7','#39466c'],Rosewood:['#382730','#785461','#e3a6b5','#f5dbe4'],Graphite:['#202124','#47494d','#aeb4bc','#e7e8ea']};
const glyphs={accounts:'♙',ecosystem:'↔',extensions:'⊞',migration:'⇥',credentials:'⚿',handoff:'↔',updates:'↻',smartmemory:'⌕',radar:'◉',preview:'↗',dna:'⌘',vault:'▣',shortcuts:'⌨',spotlight:'⌘',archive:'▧',canvas:'▣',reader:'▤',downloads:'↓',split:'▥',media:'♫',capsules:'◫',clipboard:'▣',profiles:'♙',health:'♡',modules:'✳',universe:'◉',timeline:'◷',memory:'⌕',rooms:'♧',performance:'⚡',theme:'◐',shopping:'◇',floating:'▣',privacy:'⬡',shields:'⛨',vpn:'⌁',automation:'↯',network:'⌁',home:'⌂',bookmarks:'☆',history:'◷',settings:'⚙'};
let state, hoverTimer, splashStarted=false, editing=false;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const btn=(text,fn,cls='',title='')=>{const b=el('button',cls,text);b.type='button';b.title=title||text;b.addEventListener('click',fn);return b;};
const send=(a,d)=>api.send(a,d).catch(console.error);
function input(placeholder,type='text'){const i=el('input');i.placeholder=placeholder;i.type=type;return i;}
function theme(){const [paper,side,baseAccent,ink]=palettes[state.theme]||palettes.Matcha;const accent=/^#[0-9a-f]{6}$/i.test(state.settings.accent||'')?state.settings.accent:baseAccent;document.body.classList.toggle('right-sidebar',state.settings.sidebarSide==='right');document.body.classList.toggle('compact-density',state.settings.density==='compact');document.body.style.setProperty('--sidebar-space',(state.settings.sidebarMode==='pinned'?(state.settings.sidebarWidth||258):60)+'px');const dark=['Midnight','Rosewood','Graphite'].includes(state.theme);const colors={paper,side,accent,ink,muted:dark?'#b6b8c7':'#6c7979',surface:dark?'#ffffff0e':'#ffffffa8',line:dark?'#ffffff22':'#152a2520',hover:dark?'#ffffff16':'#50605018',glow:accent+'26',shadow:dark?'#0004':'#253e3520','button-ink':dark?'#161821':'#fff'};for(const [k,v] of Object.entries(colors))document.body.style.setProperty('--'+k,v);}
function logo(cls){const i=el('img',cls);i.src='../assets/logo.png';i.alt='Elsewhere';return i;}
const openMenus=new Set(['tabs']);
function siteIcon(tab){
 const imgData=typeof tab.favicon==='string'&&/^data:image\/(png|x-icon|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(tab.favicon)?tab.favicon:null;
 const label=tab.privateMode?'◌':tab.url?(()=>{try{return new URL(tab.url).hostname.replace(/^www\./,'').charAt(0).toUpperCase()||'◦';}catch{return '◦';}})():'＋';
 const holder=el('span','site-icon');const fallback=el('span','favicon-fallback',label);holder.append(fallback);
 if(imgData){const img=el('img','favicon');img.src=imgData;img.alt='';img.draggable=false;img.addEventListener('load',()=>{fallback.hidden=true;});img.addEventListener('error',()=>{img.remove();fallback.hidden=false;});holder.append(img);}
 return holder;
}
function sideButton(icon,label,fn,selected=false){
 const b=btn('',fn,selected?'side-action selected':'side-action',label);
 b.append(typeof icon==='string'?el('span','symbol',icon):icon,el('span','label',label));return b;
}
function dropdown(icon,label,key,selected=false,count=null){
 const opened=openMenus.has(key);
 const b=sideButton(icon,label,()=>{
  if(!state.expanded){openMenus.add(key);send('expandManual');return;}
  if(opened)openMenus.delete(key);else openMenus.add(key);
  renderSidebar();
 },selected);
 b.classList.add('dropdown-trigger');b.dataset.menu=key;b.setAttribute('aria-expanded',String(state.expanded&&opened));
 if(count!==null)b.append(el('span','menu-count',String(count)));
 b.append(el('span','chevron',opened?'⌄':'›'));return b;
}
function menuBody(){return el('div','dropdown-body');}
function renderSidebar(){
 const previous=root.querySelector('.sidebar');const scroll=previous?.scrollTop||0;
 const box=el('aside','sidebar'+(state.expanded?' expanded':''));
 const head=el('div','sidebar-header');head.append(logo(),el('span','brand','elsewhere.'));box.append(head);
 box.append(sideButton('⌂','Home',()=>send('panel','home'),state.activePanel==='home'));
 box.append(dropdown('◫',state.workspace,'workspaces'));
 if(state.expanded&&openMenus.has('workspaces')){
  const items=menuBody();for(const w of state.workspaces)items.append(sideButton('•',w,()=>{openMenus.delete('workspaces');send('workspace',w);},w===state.workspace));
  items.append(sideButton('+','New workspace',()=>{openMenus.delete('workspaces');send('panel','settings');}));box.append(items);
 }
 box.append(el('div','divider'));
 const tabs=state.tabs.filter(t=>t.workspace===state.workspace).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
 if(state.expanded)box.append(dropdown('▤','Tabs','tabs',false,tabs.length));
 if(!state.expanded||openMenus.has('tabs')){
  const list=el('div','tab-list');
  for(const t of tabs){const row=el('div','tab-row'+(t.id===state.active?' selected':''));
   row.append(sideButton(siteIcon(t),(t.pinned?'★ ':'')+(t.title||'New tab'),()=>send('select',t.id)),btn('×',()=>send('close',t.id),'close-tab','Close tab'));list.append(row);}
  box.append(list);
 }
 const newRow=el('div','new-tab-row');newRow.append(sideButton('+','New tab',()=>send('new')));
 if(state.expanded)newRow.append(btn('◌',()=>send('private'),'private-action','New private tab'));
 box.append(newRow,el('div','divider'));
 box.append(dropdown('✳','Browser tools','tools',state.features.some(f=>f[0]===state.activePanel)));
 if(state.expanded&&openMenus.has('tools')){
  const tools=menuBody();
  for(const [id,name,ids] of state.featureGroups||[]){
   const key='tool-'+id;const group=dropdown('·',name,key,ids.includes(state.activePanel));
   group.classList.add('category-trigger');tools.append(group);
   if(openMenus.has(key)){const body=menuBody();body.classList.add('category-body');
    for(const featureId of ids){const f=state.features.find(x=>x[0]===featureId);if(f&&!state.settings.hiddenTools?.includes(featureId))body.append(sideButton(glyphs[featureId]||'·',f[1],()=>send('panel',featureId),state.activePanel===featureId));}
    tools.append(body);
   }
  }box.append(tools);
 }
 box.append(dropdown('☆','Library','library',['bookmarks','history'].includes(state.activePanel)));
 if(state.expanded&&openMenus.has('library')){const lib=menuBody();lib.append(sideButton('☆','Bookmarks',()=>send('panel','bookmarks'),state.activePanel==='bookmarks'),sideButton('◷','History',()=>send('panel','history'),state.activePanel==='history'));box.append(lib);}
 box.append(sideButton('⌘','Spotlight',()=>send('panel','spotlight'),state.activePanel==='spotlight'),el('div','spacer'),sideButton('◈','Customization',()=>send('panel','customization'),state.activePanel==='customization'),sideButton('⚙','Settings',()=>send('panel','settings'),state.activePanel==='settings'),sideButton(state.settings.pinned?'◀':'▶',state.settings.pinned?'Unpin sidebar':'Pin sidebar',()=>send('pin')));
 root.replaceChildren(box);box.scrollTop=scroll;
}
function makeAddress(value='',large=false){const form=el('form',large?'search':'address'),i=input(large?'Find your elsewhere…':'Search or enter a URL');i.value=value;i.addEventListener('focus',()=>editing=true);i.addEventListener('blur',()=>editing=false);form.addEventListener('submit',e=>{e.preventDefault();editing=false;send('navigate',i.value);});form.append(i);if(large){const enter=btn('↗',()=>{},'primary');enter.type='submit';form.append(enter);}return form;}
function renderToolbar(){const r=el('header','top'),t=state.tabs.find(x=>x.id===state.active);r.append(logo('logo'),btn('‹',()=>send('back'),'','Back'),btn('›',()=>send('forward'),'','Forward'),btn('⟳',()=>send('reload'),'','Reload'),makeAddress(t?.url||''),btn('⌘',()=>send('panel','spotlight'),'','Spotlight (Ctrl+Space)'),btn('☆',()=>send('bookmark'),'','Bookmark'),btn(eco?.view().status==='connected'?'↔ '+(eco.view().peer?.platform||'Linked')+(eco.view().inbox.length?' · '+eco.view().inbox.length:''):'↔',()=>send('panel','ecosystem'),'','Device Link'),btn('⛨',()=>send('panel','shields'),'','Ad & tracker blocker'),btn(state.browserTools?.people?.find(x=>x.id===state.browserTools.primary)?.email.charAt(0).toUpperCase()||'♙',()=>send('panel','accounts'),'account-toolbar','Browser accounts'),btn('−',()=>send('minimize')),btn('□',()=>send('maximize')),btn('×',()=>send('quit'),'window-close'));return r;}
function item(title,subtitle,actions=[]){const li=el('div','item'),m=el('div','main');m.append(el('div','',title));if(subtitle)m.append(el('small','',subtitle));li.append(m,...actions);return li;}
function heading(p,title,desc){p.append(el('h1','',title),el('p','muted',desc));}
function notice(p,text){p.append(el('div','notice',text));}
function go(url){send('navigate',url);}
let room=null,roomMode='relay';
function makeRoom(mode){roomMode=mode;room=mode==='relay'?window.ElsewhereRelay.createRelayRoom({onChange:()=>{if(state?.activePanel==='rooms'&&!sidebar)render();}}):window.ElsewhereRooms.createRoom({onChange:()=>{if(state?.activePanel==='rooms'&&!sidebar)render();}});}
const roomDraft={offer:'',answer:'',note:''};
function renderRoom(p,t){
 p.classList.add('room-panel');
 heading(p,'Multiplayer Browsing','Connect privately with one friend, even in another city.');
 if(!room)makeRoom('relay');
 const r=room.view();
 p.append(el('div','room-status','Status: '+({idle:'Not connected',preparing:'Preparing connection code…',waiting:roomMode==='relay'?'Room ready — waiting for your friend':r.role==='host'?'Waiting for reply code':'Send your reply code to your friend',connecting:'Connecting…',connected:'Connected to your friend',error:'Connection ended'}[r.status]||r.status)));
 if(r.error)notice(p,r.error);
 const area=(placeholder,key,max=100000)=>{const a=el('textarea','room-code');a.placeholder=placeholder;a.setAttribute('aria-label',placeholder);a.maxLength=max;a.value=roomDraft[key];a.oninput=()=>{roomDraft[key]=a.value;};return a;};
 if(['idle','error'].includes(r.status)){
  notice(p,roomMode==='relay'?'Create a room, send its private invitation to your friend, and they can join directly. Shared content is encrypted end to end; the relay sees connection metadata but not the contents. No VPN or reply code required.':'Direct mode uses STUN and may fail on restrictive networks; use the encrypted relay for remote connections.');p.append(btn(roomMode==='relay'?'Use direct mode instead':'Use recommended encrypted relay',()=>{room.disconnect();makeRoom(roomMode==='relay'?'direct':'relay');render();}));
  p.append(btn('Create room',()=>{roomDraft.offer=roomDraft.answer='';room.create();},'primary'),el('h2','','Join a friend'),area('Paste invitation code','offer'),btn('Join room',()=>{const invite=roomDraft.offer.trim();const mode=invite.startsWith('EW1.')?'direct':'relay';if(mode!==roomMode){room.disconnect();makeRoom(mode);}room.join(invite);},'primary'));
 }else{
  p.append(btn('Disconnect',()=>{roomDraft.offer=roomDraft.answer=roomDraft.note='';room.disconnect();}));
  if(r.code&&r.status!=='connected'&&r.status!=='preparing'&&(roomMode==='direct'||r.role==='host')){
   p.append(el('h2','',roomMode==='relay'?'Share this private invitation':r.role==='host'?'1. Send this invitation to your friend':'2. Send this reply to your friend'));
   const code=el('textarea','room-code');code.value=r.code;code.readOnly=true;code.setAttribute('aria-label','Your pairing code');p.append(code,btn('Copy code',async()=>{try{await api.send('roomCopy',r.code);notice(p,'Code copied. Send it privately to your friend.');}catch{code.select();notice(p,'Copy failed. Select the code and press Ctrl+C.');}},'primary'));
   if(roomMode==='direct'&&r.role==='host'&&r.status==='waiting')p.append(el('h2','','2. Paste your friend’s reply'),area('Paste reply code','answer'),btn('Connect',()=>room.apply(roomDraft.answer),'primary'));
   if(roomMode==='direct'&&r.role==='guest')notice(p,'Keep Elsewhere open until your friend pastes the reply. If the connection does not start, disconnect and create a fresh invitation.');
  }
 }
 if(r.status==='connected'){
  notice(p,'Only the links, notes, small files and playback markers you explicitly send are shared. Cookies, passwords, private tabs and browsing history stay on your device. Rooms end when you close the browser.');
  const share=btn('Share current tab',()=>{if(t&&!t.privateMode&&!room.send({type:'tab',url:t.url,title:t.title}))notice(p,'Could not share this tab.');},'primary');share.disabled=!t||t.privateMode||!window.ElsewhereRooms.message({type:'tab',url:t.url,title:t.title});p.append(share);
  p.append(el('h2','','Send a note'),area('Write a note','note',3000),btn('Send note',()=>{const text=roomDraft.note;roomDraft.note='';if(!room.send({type:'note',text})){roomDraft.note=text;notice(p,'Could not send note. Enter a message and check the connection.');}},'primary'),el('h2','','Shared in this room'));
  const file=el('input');file.type='file';p.append(file,btn('Send small file (8 KB max)',async()=>{const f=file.files?.[0];if(!f||f.size>8192||!f.size){notice(p,'Choose a file of 1–8192 bytes.');return;}const data=btoa(String.fromCharCode(...new Uint8Array(await f.arrayBuffer())));if(!room.send({type:'file',name:f.name,data}))notice(p,'Unable to send file. Use a simple filename.');}),btn('Share workspace tabs',()=>{const tabs=state.tabs.filter(x=>!x.privateMode&&x.workspace===state.workspace&&x.url).slice(0,8).map(x=>({url:x.url,title:x.title}));if(!room.send({type:'tabs',tabs}))notice(p,'No shareable links or bundle too large.');}),btn('Send video position',async()=>{try{const marker=await api.send('roomSharePlayback');if(!room.send(marker))notice(p,'Could not send playback marker.');}catch(e){notice(p,e.message);}}));
  for(const x of [...r.items].reverse()){
   const prefix=x.direction==='sent'?'You: ':'Friend: ';
   if(x.type==='file')p.append(item(prefix+x.name,x.size+' bytes · Untrusted files may be unsafe',[btn('Save file',()=>api.send('roomFileSave',x).catch(e=>notice(p,e.message)))]));
   else if(x.type==='tabs'){p.append(item(prefix+'Workspace links',x.tabs.length+' links'));for(const t of x.tabs)p.append(item(t.title,t.url,[btn('Open',()=>go(t.url))]));}
   else if(x.type==='playback')p.append(item(prefix+'Video position',Math.floor(x.time)+' sec · '+(x.paused?'Paused':'Playing'),[btn('Open video',()=>go(x.url)),btn('Apply position',()=>api.send('roomApplyPlayback',x).catch(e=>notice(p,e.message)))]));
   else p.append(item(prefix+(x.type==='tab'?x.title:x.text),x.type==='tab'?x.url:'Note',x.type==='tab'?[btn('Open',()=>go(x.url))]:[]));
  }
 }
}
window.addEventListener?.('beforeunload',()=>room?.disconnect());
const match=(query,...values)=>query.trim().toLowerCase().split(/\s+/).every(x=>values.join(' ').toLowerCase().includes(x));
const nonPrivate=()=>state.tabs.filter(t=>!t.privateMode&&t.url);
let spotlightQuery='',splitSelection=new Set(),readingId=null;
let eco=null,identity=null,identityBooted=false,clipPolling=false,linkRetryAt=0,linkBusy=false,ecoDraft={code:'',text:''},ecoError='';
function deviceLink(){
 if(!eco)eco=window.ElsewhereEcosystem.createEcosystem({platform:'Windows',onChange:()=>{if(state&&!sidebar){if(state.activePanel==='ecosystem')render();else if(!editing&&!state.splash)render();}},onBookmarks:rows=>api.send('deviceMerge',rows).catch(()=>{}),onHandoff:()=>{},onClipboard:text=>api.send('clipReceive',text).catch(()=>{})});
 return eco;
}
async function rememberDevice(v){if(!v.code||!v.role)return;try{identity={role:v.role,code:v.code,clip:v.clipEnabled===true};await api.send('identitySave',identity);render();}catch(e){ecoError=e.message;render();}}
async function forgetDevice(){if(!confirm('Forget this personal device identity on Windows? The other device keeps its identity until you forget it there.'))return;await api.send('identityForget');identity=null;deviceLink().disconnect();render();}
async function bootIdentity(){if(sidebar||identityBooted)return;identityBooted=true;try{identity=await api.send('identityGet');if(identity){const e=deviceLink();await api.send('clipConsent',identity.clip===true);await e.resume(identity.role,identity.code);e.setClipboard(identity.clip===true);}}catch(e){ecoError=e.message;}}
async function clipboardTick(){
 if(sidebar||!eco||clipPolling)return;const v=eco.view();if(identity&&['idle','error'].includes(v.status)&&Date.now()>=linkRetryAt&&!linkBusy){linkBusy=true;linkRetryAt=Date.now()+8000;try{await eco.resume(identity.role,identity.code);eco.setClipboard(identity.clip===true);}catch{}finally{linkBusy=false;}}
 if(v.status!=='connected'||!v.clipEnabled||!v.peer?.clip){clipPolling=false;clipPrimed=false;return;}
 clipPolling=true;try{if(!clipPrimed){await api.send('clipBaseline');clipPrimed=true;return;}const text=await api.send('clipPoll');if(text)eco.sendClipboard(text);}catch{}finally{clipPolling=false;}
}
let clipPrimed=false;if(!sidebar&&typeof setInterval==='function')setInterval(clipboardTick,200);
function syncDevice(){if(eco&&state)eco.setLocal({tabs:state.tabs,bookmarks:state.bookmarks,active:state.tabs.find(x=>x.id===state.active)});}
function renderEcosystem(p,t){
 const e=deviceLink(),v=e.view();syncDevice();
 heading(p,'Device Link','Your Windows PC and Android phone, together.');p.append(item('Personal ID',identity?'Saved securely · reconnects when both apps are online':'Pair once, then remember this identity on each device.',identity?[btn('Forget identity',forgetDevice)]:v.code?[btn('Remember on this device',()=>rememberDevice(v),'primary')]:[]));
 p.append(item(v.status==='connected'?'Connected · '+(v.peer?.platform||'Authenticating'):v.status==='waiting'?'Ready to pair':v.status==='error'?'Connection ended':v.status==='idle'?'Not connected':v.status,'Private end-to-end encrypted link · one trusted device at a time'));
 if(v.error||ecoError)notice(p,v.error||ecoError);
 const field=(hint,key)=>{const a=el('textarea','room-code');a.placeholder=hint;a.value=ecoDraft[key];a.maxLength=key==='code'?80:3000;a.oninput=()=>ecoDraft[key]=a.value;return a;};
 if(['idle','error'].includes(v.status)){
  p.append(btn('Pair a device',()=>{ecoError='';e.create();},'primary'),el('h2','','Or enter a pairing code'),field('EWD2 invitation','code'),btn('Join device',()=>{try{ecoError='';e.join(ecoDraft.code);}catch(err){ecoError=err.message;render();}},'primary'));
 }else{
  p.append(btn('Disconnect',()=>{api.send('clipConsent',false).catch(()=>{});if(identity){api.send('identityForget').catch(()=>{});identity=null;}e.disconnect();}));
  if(v.role==='host'&&v.status==='waiting'){const c=el('textarea','room-code');c.readOnly=true;c.value=v.code;p.append(c,btn('Copy private pairing code',()=>api.send('roomCopy',v.code),'primary'));notice(p,'On Android, open ⋮ → Device Link → Join device. Keep both apps open.');}
  if(v.status==='connected'){
   p.append(item('Universal Clipboard',v.clipEnabled?(v.peer?.clip?'Active · plain text copied on either device':'Waiting for Android to enable it'):'Off · enable only on your own trusted devices',[btn(v.clipEnabled?'Turn off':'Enable clipboard sync',async()=>{if(!v.clipEnabled&&!confirm('Sync plain text from the Windows system clipboard with your paired Android device? Avoid copying passwords, codes or sensitive information.'))return;await api.send('clipConsent',!v.clipEnabled);e.setClipboard(!v.clipEnabled);if(identity){identity.clip=!v.clipEnabled;await api.send('identitySave',identity);}})]));notice(p,'Clipboard sync requires consent on both devices. Windows watches plain text while Elsewhere runs; Android can read copied text only while Elsewhere has focus. Obvious secrets are filtered, but not every secret can be recognized.');p.append(item('Live Continuity',v.enabled?(v.peer?.sync?'Both devices sharing tabs & bookmarks':'Waiting for the other device to enable sync'):'Off — nothing is synced automatically',[btn(v.enabled?'Pause sync':'Enable sync',()=>e.setSync(!v.enabled),'primary')]));
   notice(p,'Both devices must opt in. Sync sends up to 30 HTTPS tabs and 100 bookmarks within a bounded snapshot budget; bookmarks merge without deleting local data. URLs can contain sensitive information. Private tabs, history, cookies and passwords are excluded.');
   const share=btn('Continue on other device',()=>{if(!e.sendPage(t))notice(p,'Current tab cannot be sent.');},'primary');share.disabled=!window.ElsewhereEcosystem.link(t);p.append(share,el('h2','','Send text'),field('Type or paste text to send','text'),btn('Send text',()=>{if(e.sendText(ecoDraft.text)){ecoDraft.text='';render();}else notice(p,'Enter up to 3,000 characters.');}));
   if(v.remote.active)p.append(item('Continue where you left off · '+v.remote.active.title,v.remote.active.url,[btn('Resume here',()=>api.send('deviceOpen',v.remote.active),'primary')]));
   p.append(el('h2','','Live tabs on '+(v.peer?.platform||'other device')));
   if(!v.remote.tabs.length)notice(p,'No remote tabs shared yet.');
   for(const l of v.remote.tabs)p.append(item(l.title,l.url,[btn('Open here',()=>api.send('deviceOpen',l))]));
   p.append(el('h2','','Received handoffs'));if(!v.inbox.length)notice(p,'Nothing received yet.');
   for(const x of v.inbox)p.append(x.type==='text'?item('Received text',x.text,[btn('Copy',()=>api.send('copyText',x.text))]):item(x.title,x.url,[btn('Open here',()=>go(x.url))]));
   if(v.inbox.length)p.append(btn('Clear received handoffs',()=>e.clearInbox()));
  }
 }
}
window.addEventListener?.('beforeunload',()=>eco?.disconnect());
function renderWorkbench(p,name,t){
 if(name==='ecosystem'){renderEcosystem(p,t);return true;}
 if(name==='extensions'){
  heading(p,'Extension Lab','Load a trusted local unpacked Chrome extension into the shared desktop browsing session. Electron supports only a subset of extension APIs. Chrome Web Store installation and persistence are not supported.');
  p.append(btn('Review local extension',()=>api.send('extensionLoad').catch(e=>notice(p,e.message)),'primary'));for(const x of state.extensions||[])p.append(item(x.name,x.version,[btn('Unload',()=>send('extensionRemove',x.id))]));return true;
 }
 if(name==='migration'){
  heading(p,'Smart Import','Import bookmarks exported as HTML from Chrome, Edge, Firefox or Brave. Unsafe URL schemes are rejected and duplicate links are merged. History, cookies, passwords and extensions are not imported.');
  p.append(btn('Choose bookmark HTML',()=>api.send('migrationImport').catch(e=>notice(p,e.message)),'primary'),btn('View bookmarks',()=>send('panel','bookmarks')));return true;
 }
 if(name==='credentials'){
  heading(p,'Password Vault','Manual OS-encrypted credential storage. Copy a password only while the matching HTTPS website is selected. Clipboard clears after 30 seconds if unchanged. No automatic form filling.');
  if(!state.vaultAvailable){notice(p,'OS encryption unavailable. Password storage disabled.');return true;}
  const url=input('https://site.example'),user=input('Username'),pw=input('Password','password');pw.autocomplete='new-password';p.append(url,user,pw,btn('Save credential',()=>{const value=pw.value;pw.value='';api.send('credentialSave',{url:url.value,username:user.value,password:value}).catch(e=>notice(p,e.message));},'primary'));
  for(const x of state.credentials||[])p.append(item(x.origin,x.username,[btn('Copy password',()=>api.send('credentialCopy',x.id).then(()=>notice(p,'Copied; clears in 30 seconds.')).catch(e=>notice(p,e.message))),btn('Remove',()=>{if(confirm('Delete this saved credential?'))send('credentialRemove',x.id);})]));return true;
 }
 if(name==='handoff'){
  heading(p,'Encrypted Device Handoff','Manually move tabs and bookmarks between Windows and Android using an encrypted file. No cookies, credentials, private tabs or notes are included. No account, relay or automatic synchronization.');
  const pw=input('Passphrase (12+ characters)','password');pw.autocomplete='new-password';p.append(pw);
  for(const [label,action] of [['Export encrypted handoff','handoffExport'],['Import encrypted handoff','handoffImport']])p.append(btn(label,()=>{const value=pw.value;pw.value='';api.send(action,value).then(()=>notice(p,'Handoff action finished.')).catch(e=>notice(p,e.message));},'primary'));return true;
 }
 if(name==='updates'){
  heading(p,'Update Center','Installed version '+state.version+'. Review GitHub Releases for verified installers. The repository is private; GitHub access is required. Automatic signed updates are not yet enabled.');
  p.append(btn('Open release downloads',()=>send('updatesOpen'),'primary'));return true;
 }
 if(name==='smartmemory'){
  heading(p,'Memory Search','Local keyword relevance ranking over explicitly saved page text. No cloud service or AI model is used.');
  const q=input('Search saved page content'),results=el('div');p.append(q,btn('Search',async()=>{try{const r=await api.send('memoryRank',q.value);results.replaceChildren();for(const x of r.results)results.append(item(x.title,x.text.slice(0,180),[btn('Open',()=>go(x.url))]));if(!r.results.length)notice(results,'No saved text matches. Save pages in Reader Studio first.');}catch(e){notice(results,e.message);}},'primary'),results);return true;
 }
 if(name==='spotlight'){
  p.classList.add('spotlight-panel');
  heading(p,'Elsewhere Spotlight','Find tabs, bookmarks, history, saved page text, notes, downloads and browser commands in one place.');
  const q=input('Search anything…'),results=el('div');q.value=spotlightQuery;
  const update=()=>{spotlightQuery=q.value;results.replaceChildren();let rows=[];
   for(const x of nonPrivate())rows.push([x.title,'Open tab · '+x.url,()=>send('select',x.id)]);
   for(const x of state.closed||[])rows.push([x.title,'Recently closed · '+x.url,()=>go(x.url)]);
   for(const x of state.bookmarks)rows.push([x.title,'Bookmark · '+x.url,()=>go(x.url)]);
   for(const x of state.history)rows.push([x.title,'History · '+x.url,()=>go(x.url)]);
   for(const x of [...state.reading,...state.canvas,...state.clips])rows.push([x.title,'Saved content · '+(x.text||'').slice(0,180),()=>{readingId=x.id;send('panel',state.reading.some(y=>y.id===x.id)?'reader':state.clips.some(y=>y.id===x.id)?'clipboard':'canvas');},x.text]);
   for(const x of state.downloads||[])rows.push([x.name,'Download · '+x.status,()=>send('panel','downloads')]);
   for(const f of state.features)rows.push([f[1],'Tool · '+f[2],()=>send('panel',f[0])]);
   rows.push(['Settings','Browser command',()=>send('panel','settings')],['New tab','Browser command',()=>send('new')],['Reopen last closed tab','Browser command',()=>send('reopen')]);
   for(const [title,desc,action,body] of rows.filter(x=>match(q.value,x[0],x[1],x[3]||'')).slice(0,80))results.append(item(title,desc,[btn('Open',action)]));
  };q.oninput=update;p.append(q,results);update();setTimeout(()=>q.focus(),0);return true;
 }
 if(name==='archive'){
  heading(p,'Ghost Tabs','Archive a tab for later. Reopen recently closed tabs. Pinned and private tabs cannot be archived.');
  p.append(btn('Reopen last closed tab',()=>send('reopen'),'primary'));
  p.append(el('h2','','Current tabs'));for(const x of nonPrivate()){const a=[btn(x.pinned?'Unpin':'Pin',()=>send('pinTab',x.id)),btn('Open',()=>send('select',x.id))];if(!x.pinned)a.push(btn('Archive',()=>send('archiveTab',x.id)));p.append(item(x.title,x.url,a));}
  p.append(el('h2','','Archived tabs'));for(const x of state.archived)p.append(item(x.title,x.url,[btn('Restore',()=>send('restoreArchived',x.id))]));
  p.append(el('h2','','Recently closed'));for(const x of state.closed)p.append(item(x.title,x.url,[btn('Open',()=>go(x.url))]));return true;
 }
 if(name==='canvas'||name==='clipboard'||name==='reader'){
  const list=name==='reader'?'reading':name==='clipboard'?'clips':'canvas',items=state[list]||[];
  heading(p,name==='reader'?'Reader Studio':name==='clipboard'?'Smart Clipboard':'Web Canvas',name==='reader'?'Explicitly save the current non-private page text for offline reading and local content search. No images, scripts or forms are saved.':name==='clipboard'?'Save clipboard text only when you click the button. Never save passwords or sensitive codes.':'Collect notes and web links in a local board.');
  if(name==='reader'){const b=btn('Save current page text',()=>send('savePage'),'primary');b.disabled=!t||t.privateMode||!t.url;p.append(b);}
  if(name==='clipboard')p.append(btn('Save clipboard text',()=>send('clipSave'),'primary'));
  if(name==='canvas'){const title=input('Card title'),body=el('textarea','room-code');body.placeholder='Write a note';const u=input('Optional website URL');p.append(title,body,u,btn('Add card',()=>send('saveNote',{title:title.value,text:body.value,url:u.value}),'primary'));if(t&&!t.privateMode&&t.url)p.append(btn('Save current link',()=>send('saveNote',{title:t.title,url:t.url})));}
  const q=input('Search saved content'),cards=el('div','workbench-cards');const draw=()=>{cards.replaceChildren();for(const x of items.filter(x=>match(q.value,x.title,x.url||'',x.text||''))){const c=el('section','notice');c.append(el('h2','',x.title),el('p','muted',x.url||new Date(x.time).toLocaleString()));if(x.text){const text=el('div','saved-text',x.text);if(name==='reader'&&readingId!==x.id){text.classList.add('clamped');}c.append(text,btn('Read full text',()=>{readingId=x.id;text.classList.remove('clamped');}),btn('Copy text',()=>send('copyText',x.text)));}if(x.url)c.append(btn('Open link',()=>go(x.url)));c.append(btn('Remove',()=>{if(confirm('Remove this saved item?'))send('deleteRecord',{list,id:x.id});}));cards.append(c);}};q.oninput=draw;p.append(q,cards);draw();return true;
 }
 if(name==='split'){
  heading(p,'Adaptive Split View','Select two to four non-private websites from this workspace. Their existing pages stay open side by side.');
  p.append(btn('Show selected split',()=>send('splitSet',[...splitSelection]),'primary'),btn('Exit split',()=>send('splitClear')));
  for(const x of nonPrivate().filter(t=>t.workspace===state.workspace)){const b=btn(splitSelection.has(x.id)?'Selected ✓':'Select',()=>{if(splitSelection.has(x.id))splitSelection.delete(x.id);else if(splitSelection.size<4)splitSelection.add(x.id);render();});p.append(item(x.title,x.url,[b]));}
  notice(p,'Click a tiled website to focus it. Use the sidebar to return to browser tools. Split layouts are temporary in this version.');return true;
 }
 if(name==='downloads'){
  heading(p,'Download Studio','Live non-private downloads. Pause, resume if supported, or cancel. Completed records remain until you exit.');
  for(const d of state.downloads||[]){const a=[];if(d.status==='progressing'&&!d.paused)a.push(btn('Pause',()=>send('downloadAction',{id:d.id,action:'pause'})));if(d.canResume)a.push(btn('Resume',()=>send('downloadAction',{id:d.id,action:'resume'})));if(['progressing','interrupted'].includes(d.status))a.push(btn('Cancel',()=>{if(confirm('Cancel this download?'))send('downloadAction',{id:d.id,action:'cancel'});}));p.append(item(d.name,d.status+' · '+Math.round(d.received/1024)+' KiB'+(d.total>0?' / '+Math.round(d.total/1024)+' KiB':''),a));}
  if(!state.downloads?.length)notice(p,'New website downloads appear here.');return true;
 }
 if(name==='profiles'){
  heading(p,'Identity Spaces','Choose separate website cookie and storage containers per workspace.');
  notice(p,'Applies to new tabs only. Existing tabs retain their original sessions to avoid losing logins.');
  for(const w of state.workspaces)p.append(item(w,state.isolatedWorkspaces.includes(w)?'Isolated for new tabs':'Shared browser profile',[btn(state.isolatedWorkspaces.includes(w)?'Use shared profile':'Isolate new tabs',()=>send('isolateSpace',w))]));return true;
 }
 if(name==='capsules'){
  heading(p,'Session Capsules','Export current workspace URLs and pinned state to a portable JSON file. Import into the current workspace. Private tabs, cookies and passwords are excluded.');
  notice(p,'Capsules contain URLs, which may include sensitive query parameters. Share only with trusted people.');
  p.append(btn('Export capsule',()=>send('saveCapsule'),'primary'),btn('Import capsule',()=>api.send('importCapsule').catch(e=>notice(p,e.message))));return true;
 }
 if(name==='modules'){
  heading(p,'Modular Browser','Customize which optional entries appear in Browser Tools.');
  notice(p,'Hiding an entry is a layout preference, not a background service switch. Ad blocking and room connections have their own controls.');
  for(const f of state.features.filter(f=>!['modules','spotlight'].includes(f[0])))p.append(item(f[1],f[2],[btn(state.settings.hiddenTools.includes(f[0])?'Show':'Hide',()=>send('toolToggle',f[0]))]));return true;
 }
 if(name==='dna'){
  heading(p,'Tab DNA','See the parent-child relationships created when websites open new tabs. Private tabs are excluded.');
  for(const x of nonPrivate()){const parent=nonPrivate().find(y=>y.id===x.parent);p.append(item(x.title,parent?'Opened from '+parent.title:'Independent tab',[btn('Open',()=>send('select',x.id))]));}return true;
 }
 if(name==='radar'){
  heading(p,'Web Radar · Page Monitor','Capture a baseline from a currently loaded non-private website; revisit it and check again to detect changes in visible text.');
  const b=btn('Check current page',()=>send('radarCheck'),'primary');b.disabled=!t||t.privateMode||!t.url;p.append(b);
  notice(p,'Manual checks only. Dynamic content can change the fingerprint; no background polling or price extraction is enabled.');
  for(const x of state.radar)p.append(item(x.title,x.status+' · '+new Date(x.time).toLocaleString(),[btn('Revisit',()=>go(x.url))]));return true;
 }

 if(name==='vault'){heading(p,'Encrypted Vault','Keep local notes protected with operating-system encryption.');if(!state.vaultAvailable){notice(p,'OS encryption is unavailable.');return true;}
  const n=input('Note title'),body=el('textarea','room-code');body.placeholder='Note text';p.append(n,body,btn('Encrypt and save',()=>{const title=n.value,text=body.value;body.value='';api.send('vaultSave',{title,text}).catch(e=>notice(p,e.message));},'primary'));
  for(const v of state.vault){const reveal=btn('Reveal',async()=>{try{const r=await api.send('vaultReveal',v.id);const text=el('pre','saved-text',r.text);const hide=btn('Hide',()=>{text.remove();hide.remove();});p.append(text,hide);}catch(e){notice(p,e.message);}});p.append(item(v.title,new Date(v.time).toLocaleString(),[reveal,btn('Remove',()=>{if(confirm('Delete this encrypted note?'))send('vaultDelete',v.id);})]));}return true;
 }
 if(name==='shortcuts'){
  heading(p,'Web Shortcuts','Keyboard commands in the browser interface. Some commands also work while a website has focus.');
  for(const [key,label] of [['Ctrl + Space','Spotlight'],['Ctrl + Shift + T','Reopen recently closed tab'],['Ctrl + T','New tab (browser interface)'],['Ctrl + L','Address bar (browser interface)']])p.append(item(key,label));return true;
 }
 if(name==='health'||name==='media'){
  heading(p,name==='health'?'Browser Health':'Universal Media Hub',name==='health'?'Live tab loading and resource diagnostics.':'Find audible websites and mute or unmute their audio.');
  p.append(btn('Refresh',()=>send('refresh')));
  for(const t of nonPrivate()){const r=state.tabRuntime.find(r=>r.id===t.id);if(!r)continue;if(name==='media'&&!r.audible&&!r.muted)continue;p.append(item(t.title,(r.loaded?'Loaded':'Sleeping')+(r.audible?' · Playing audio':'')+(r.muted?' · Muted':''),[btn('Open',()=>send('select',t.id)),...(r.loaded?[btn(r.muted?'Unmute':'Mute',()=>send('mediaMute',t.id)),btn('Pause',()=>send('mediaPlayback',{id:t.id,action:'pause'})),btn('Play',()=>send('mediaPlayback',{id:t.id,action:'play'}))]:[])]));}
  if(name==='health'){p.append(el('h2','','Browser processes'));for(const r of state.metrics)p.append(item(r.type,Math.round(r.memory/1024)+' MB · '+r.cpu.toFixed(1)+'% CPU'));}return true;
 }
 return false;
}
const quickSites=[['YouTube','https://www.youtube.com/','▶','#f07777'],['Google','https://www.google.com/','G','#78a5f4'],['GitHub','https://github.com/','GH','#a4a5c9'],['WhatsApp','https://web.whatsapp.com/','W','#54c5a2'],['Gmail','https://mail.google.com/','M','#f4ab7b'],['Maps','https://maps.google.com/','⌖','#76bda2']];
function homeCard(title,url,icon,color,action,detail=''){const b=btn('',action,'home-tile',title);const badge=el('span','home-icon',icon);badge.style.setProperty('--tile-color',color);b.append(badge,el('strong','tile-title',title),el('small','tile-detail',detail||(()=>{try{return new URL(url).hostname.replace(/^www\./,'');}catch{return '';}})()));return b;}
function renderHome(p,t){
 p.classList.add('dashboard-panel');const home=el('div','dashboard'),hero=el('div','hero dash-hero'),header=el('div','dash-top'),date=new Date();
 header.append(el('span','eyebrow',date.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})),btn('◈  Personalize',()=>send('panel','customization'),'dash-custom'));hero.append(header,logo('hero-logo'),el('h1','','Where to?'),el('p','muted','Your corner of the internet.'),makeAddress('',true));home.append(hero);if(state.profileNotice)home.append(el('div','notice',state.profileNotice));if(t?.error){const recovery=el('div','notice',t.error);recovery.append(btn('Reload page',()=>send('reload'),'primary'));home.append(recovery);}
 if(t?.privateMode){home.append(el('div','notice','Private tab · your recent shortcuts are hidden.'));p.append(home);return;}
 if(state.settings.homeShortcuts!==false){const section=el('section','dash-section'),h=el('div','section-head');h.append(el('h2','','Quick access'),btn('Manage bookmarks',()=>send('panel','bookmarks')));section.append(h);const g=el('div','home-grid');const used=new Set();for(const x of (state.bookmarks||[]).slice(-6).reverse()){if(!x.url||used.has(x.url))continue;used.add(x.url);g.append(homeCard(x.title||x.url,x.url,'★','#9b8ce3',()=>go(x.url)));}for(const [name,url,symbol,color] of quickSites){if(g.children.length>=8)break;if(!used.has(url))g.append(homeCard(name,url,symbol,color,()=>go(url)));}section.append(g);home.append(section);}
 if(state.settings.homeRecent!==false){const section=el('section','dash-section'),h=el('div','section-head');h.append(el('h2','','Pick up where you left off'),btn('All recently closed',()=>send('panel','archive')));section.append(h);const g=el('div','recent-grid'),seen=new Set();for(const x of state.closed||[]){if(x.privateMode||!x.url||seen.has(x.url))continue;seen.add(x.url);const card=el('div','recent-card');card.append(homeCard(x.title||x.url,x.url,'↺','#86b6d8',()=>send('restoreClosed',x.id),'Recently closed · '+new Date(x.time||Date.now()).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})),btn('×',()=>send('dismissClosed',x.id),'dismiss-recent','Remove shortcut'));g.append(card);if(g.children.length>=6)break;}if(!g.children.length)g.append(el('div','empty-card','Closed pages will appear here. Reopen them with one click.'));section.append(g);home.append(section);}
 if(state.settings.homeNews!==false){const section=el('section','dash-section'),h=el('div','section-head');h.append(el('h2','','Discover today'),el('span','muted','Open a live news source'));section.append(h);const g=el('div','home-grid news-grid');for(const [name,url,symbol,color,detail] of [['Top stories','https://news.google.com/home?hl=en-IN&gl=IN&ceid=IN:en','↗','#74b5e6','Google News India'],['Technology','https://www.theverge.com/','⌘','#aa91f2','The Verge'],['World','https://www.bbc.com/news','◎','#e6a975','BBC News']])g.append(homeCard(name,url,symbol,color,()=>go(url),detail));section.append(g);home.append(section);}
 p.append(home);
}
function customize(p){
 heading(p,'Customization','Make Elsewhere feel like yours. Changes are saved automatically.');
 const set=(key,value)=>send('setting',{key,value}),group=(title,desc,options,key)=>{const r=el('div','custom-line');const words=el('div','');words.append(el('strong','',title),el('small','muted',desc));const choices=el('div','custom-choices');for(const [label,value] of options)choices.append(btn(label,()=>set(key,value),state.settings[key]===value?'choice active':'choice'));r.append(words,choices);p.append(r);};
 group('Sidebar position','Place your navigation on either edge.',[['Left','left'],['Right','right']],'sidebarSide');
 group('Sidebar behavior','Hover to expand, always keep open, or keep compact.',[['Hover','hover'],['Pinned','pinned'],['Compact','compact']],'sidebarMode');
 group('Expanded width','Choose the space reserved for expanded navigation.',[['220',220],['258',258],['300',300],['340',340]],'sidebarWidth');
 group('Density','Comfortable or tighter spacing.',[['Comfortable','comfortable'],['Compact','compact']],'density');
 for(const [name,key,desc] of [['Quick access','homeShortcuts','Saved bookmarks and popular websites'],['Continue browsing','homeRecent','Recently closed pages on home'],['Discover today','homeNews','Live news destinations, no background feed requests'],['Hover link preview','hoverPreview','Destination card beside the cursor; no network request']])group(name,desc,[['On',true],['Off',false]],key);
 p.append(item('Live website on hover','Optional: loads the hovered HTTPS page in an isolated, script-disabled preview. This contacts the website.',[btn(state.settings.liveHoverPreview?'On':'Off',()=>{if(state.settings.liveHoverPreview||confirm('Enable live hover previews? Hovering links may contact external websites.'))set('liveHoverPreview',!state.settings.liveHoverPreview);})]));p.append(el('h2','','Color palette'));const g=el('div','grid');for(const [key,colors] of Object.entries(palettes)){const b=btn('',()=>send('theme',key),'palette'+(state.theme===key?' active':''));const sw=el('div','swatches');for(const c of colors){const chip=el('span');chip.style.background=c;sw.append(chip);}b.append(sw,el('span','',key));g.append(b);}p.append(g);
 const accent=input('Accent','#');accent.type='color';accent.value=state.settings.accent||palettes[state.theme]?.[2]||'#7b925e';accent.onchange=()=>set('accent',accent.value);p.append(item('Custom accent','Choose your own highlight color',[accent,btn('Reset',()=>set('accent',''))]),item('Advanced tools','Choose which tools appear in sidebar',[btn('Manage visibility',()=>send('panel','modules'))]));
}
const applicationLabels={leetcode:'LeetCode',youtube:'YouTube Studio',instagram:'Instagram'};
const outcome={reminded:'Reminder created',accepted:'Worker accepted the request',failed:'Worker rejected the request',unknown:'Outcome unknown; no automatic retry'};
const cleanError=x=>String(x?.message||x||'Request failed').replace(/^Error invoking remote method '[^']+': Error: /,'').slice(0,200);
function formMessage(p){
 const node=el('p','notice automation-message');node.hidden=true;node.setAttribute('role','status');p.append(node);
 return (action,data)=>api.send(action,data).catch(e=>{node.textContent=cleanError(e);node.hidden=false;});
}
function namedInput(name,type='text'){
 const i=input(name,type);i.setAttribute('aria-label',name);return i;
}
function renderAccounts(p){
 p.classList.add('browser-accounts-panel');
 heading(p,'Browser accounts','Sign in to Elsewhere itself. Your primary Google account appears in the toolbar.');
 const v=state.browserTools;if(!v){notice(p,'Browser account settings are loading.');return;}
 const run=formMessage(p);
 if(v.issue)notice(p,v.issue);
 if(!v.keychain)notice(p,'Your system keychain is unavailable. Elsewhere won’t store account or worker secrets without it.');
 notice(p,'Google opens in your default system browser for security. Your Elsewhere identity is separate from website sign-ins. Regular tabs can reuse their own site sessions; each website can still require sign-in or consent.');
 if(!v.configured){
  const row=el('div','row browser-service-controls'), id=namedInput('Google Desktop OAuth client ID'), secret=namedInput('Client secret (if provided)','password');
  row.append(id,secret,btn('Save Google setup',()=>run('accountConfig',{clientId:id.value,clientSecret:secret.value}),'primary'));p.append(row);
 }else{
  const signin=btn(v.connecting?'Waiting for Google…':'Sign in with Google',()=>run('accountGoogle'),'primary');signin.disabled=v.connecting||!v.keychain;p.append(signin);
  const details=el('details','browser-service-card');details.append(el('summary','','Change Google OAuth setup'));
  const row=el('div','row browser-service-controls'),id=namedInput('New Desktop OAuth client ID'),secret=namedInput('New client secret (if provided)','password');
  row.append(id,secret,btn('Replace Google setup',()=>run('accountConfig',{clientId:id.value,clientSecret:secret.value})));details.append(row);p.append(details);
 }
 for(const a of v.people){
  let actions=[];
  if(a.id!==v.primary)actions.push(btn('Make primary',()=>run('accountPrimary',a.id)));
  actions.push(btn('Forget in Elsewhere',()=>{if(confirm('Forget this browser identity? Website sessions and Google access are not changed.'))run('accountForget',a.id);}));
  p.append(item(a.email,a.id===v.primary?'Primary browser identity':a.name||'Connected Google identity',actions));
 }
 p.append(el('h2','','App sign-ins'));
 for(const a of v.apps){
  const select=el('select');select.setAttribute('aria-label','Preferred account for '+a.label);
  const none=el('option','','No preferred account');none.value='';select.append(none);
  for(const person of v.people){const o=el('option','',person.email);o.value=person.id;o.selected=person.email===a.email;select.append(o);}
  select.disabled=!v.keychain;
  select.onchange=()=>run('accountPreferred',{id:a.id,account:select.value});
  const row=el('div','row browser-service-controls');
  row.append(select,btn(a.separate?'Use regular browsing session':'Use separate session',()=>run('accountSeparate',{id:a.id,enabled:!a.separate})),btn('Open '+a.label,()=>run('accountOpen',a.id)));
  p.append(item(a.label,a.separate?'Separate cookies for this app. '+(a.email?'Choose '+a.email+' when the site asks.':'Sign in to the account you want here.'):'Uses the current workspace’s cookie session.',[row]));
 }
}
function renderPractice(p){
 p.classList.add('leetcode-practice-panel');
 heading(p,'LeetCode Practice Queue','Save your own solutions locally. Copy a draft and open its problem in the LeetCode session you chose.');
 notice(p,'No password, scraping or autosolver. Paste, check the language, and press Submit yourself on LeetCode. Use only for regular practice, not live contests.');
 const q=state.practiceQueue;if(!q)return;
 if(q.issue)notice(p,q.issue);
 const run=formMessage(p),top=el('div','row browser-service-controls'),url=namedInput('LeetCode problem URL or slug'),select=el('select'),code=el('textarea','practice-code'),upload=namedInput('Import your solution file','file');
 select.setAttribute('aria-label','Solution language');
 for(const [id,label] of Object.entries(q.languages)){const option=el('option','',label);option.value=id;select.append(option);}
 code.setAttribute('aria-label','Your solution code');code.placeholder='Paste your own solution here';code.rows=10;code.maxLength=32768;
 upload.accept='.cpp,.cc,.c,.py,.java,.js,.ts,.sql,.txt';
 const uploadStatus=el('p','muted');upload.onchange=async()=>{
  const f=upload.files?.[0];if(!f)return;
  if(f.size>32768){uploadStatus.textContent='This file is bigger than 32 KiB.';upload.value='';return;}
  try{code.value=await f.text();const language={cpp:'cpp',cc:'cpp',c:'c',py:'python3',java:'java',js:'javascript',ts:'typescript',sql:'mysql'}[f.name.split('.').pop().toLowerCase()];if(language)select.value=language;uploadStatus.textContent=f.name+' loaded locally.';}
  catch{uploadStatus.textContent='Could not read this file.';}
  upload.value='';
 };
 top.append(url,select,upload);
 p.append(top,uploadStatus,code,btn('Save solution',()=>run('practiceSave',{problem:url.value,language:select.value,code:code.value}),'primary'),el('h2','','Saved solutions'));
 if(!q.rows.length)p.append(el('p','muted','Nothing queued yet.'));
 for(const a of q.rows){
  const actions=[];
  if(a.status!=='submitted')actions.push(btn('Copy & open problem',()=>run('practiceCopyOpen',a.id),'primary'));
  if(a.status==='opened')actions.push(btn('Mark submitted',()=>{if(confirm('Mark this as submitted? Elsewhere cannot verify the LeetCode result.'))run('practiceMark',a.id);}));
  actions.push(btn('Remove',()=>{if(confirm('Remove this saved local solution?'))run('practiceRemove',a.id);}));
  const entry=item(a.slug,q.languages[a.language]+' · '+({ready:'Ready',opened:'Opened for review',submitted:'Marked submitted'}[a.status]),actions);
  entry.classList.add('practice-entry');p.append(entry);
 }
}
function renderAutomations(p){
 heading(p,'Browser Automations','Schedule daily LeetCode practice and trigger approved creator queues from Elsewhere.');
 const v=state.browserTools,run=formMessage(p);
 notice(p,'Schedules use this computer’s local time and run while Elsewhere is open. They do not backfill missed days. YouTube and Instagram need your publishing worker: accepted means the request reached it, not that a video went live.');
 if(v?.issue)notice(p,v.issue);
 for(const a of v?.apps||[]){
  const group=el('section','browser-service-card'),date=namedInput(a.label+' daily time','time');
  date.value=a.schedule.at;
  const opts=el('div','row browser-service-controls');
  opts.append(date,btn(a.schedule.enabled?'Save time':'Enable daily',()=>run('serviceSchedule',{id:a.id,at:date.value,enabled:true}),'primary'));
  if(a.schedule.enabled)opts.append(btn('Pause',()=>run('serviceSchedule',{id:a.id,at:a.schedule.at,enabled:false})));
  opts.append(btn(a.id==='leetcode'?'Open practice':'Open '+a.label,()=>run('accountOpen',a.id)));
  if(a.id==='leetcode')opts.append(btn('Practice queue',()=>send('panel','practice')));
  group.append(el('h2','',a.label),el('p','muted',a.id==='leetcode'?'A practice reminder with one-click access. No answers are generated or submitted.':a.worker?'Worker connected: '+a.workerHost:'Not connected. Add an HTTPS worker that supports the approved-queue contract.'),opts);
  if(a.id!=='leetcode'&&!a.worker){
   const row=el('div','row browser-service-controls'),url=namedInput(a.label+' HTTPS worker URL','url'),token=namedInput(a.label+' worker token','password');
   row.append(url,token,btn('Connect worker',()=>{if(confirm('Send approved-queue requests and this token to the HTTPS worker you entered?'))run('serviceConnect',{id:a.id,url:url.value,token:token.value});}));group.append(row);
  }else if(a.worker){
   const row=el('div','row browser-service-controls');
   row.append(btn('Run approved queue now',()=>{if(confirm('Ask your connected worker to run the approved '+a.label+' queue now?'))run('serviceRun',a.id);}),btn('Disconnect worker',()=>{if(confirm('Disconnect this worker and turn off its schedule?'))run('serviceDisconnect',a.id);}));
   group.append(row);
  }
  if(a.last)group.append(el('p','muted',outcome[a.last.status]+' · '+new Date(a.last.at).toLocaleString()));
  p.append(group);
 }
 if(v?.rows?.length){p.append(el('h2','','Recent runs'));for(const r of v.rows.slice(0,15))p.append(item(applicationLabels[r.id],outcome[r.status]+' · '+new Date(r.at).toLocaleString()));}
 p.append(el('h2','','Saved link sets'));
 const row=el('div','row'),n=namedInput('Workflow name'),u=namedInput('URLs separated by commas');
 row.append(n,u,btn('Save links',()=>send('automationSave',{name:n.value,urls:u.value.split(',').map(x=>x.trim())})));p.append(row);
 for(const a of state.automations)p.append(item(a.name,a.urls.length+' URLs',[btn('Open links',()=>{if(confirm('Open '+a.urls.length+' tabs?'))send('automationRun',a.id);})]));
}
function renderPanel(p,name){const t=state.tabs.find(x=>x.id===state.active);if(name==='customization'){customize(p);return;}if(renderWorkbench(p,name,t))return;
 if(name==='home'){renderHome(p,t);return;}
 if(name==='accounts'){renderAccounts(p);return;}
 if(name==='practice'){renderPractice(p);return;}
 if(name==='universe'){heading(p,'Tab Universe','Arrange the tabs in your current workspace on a spatial canvas.');const grouped=new Map();for(const a of nonPrivate().filter(t=>t.workspace===state.workspace)){const h=new URL(a.url).hostname;grouped.set(h,[...(grouped.get(h)||[]),a]);}for(const [h,items] of grouped)if(items.length>1)p.append(item(h,items.length+' related tabs · '+(new Set(items.map(x=>x.url)).size<items.length?'duplicates detected':'same site'),[btn('Open Ghost Tabs',()=>send('panel','archive'))]));const canvas=el('div','canvas');let ix=0;for(const tab of state.tabs.filter(x=>x.workspace===state.workspace&&!x.privateMode)){const node=el('div','node',tab.title.slice(0,60)),pos=state.nodes[tab.id]||{x:25+(ix%4)*175,y:25+Math.floor(ix/4)*97};ix++;node.style.left=pos.x+'px';node.style.top=pos.y+'px';node.append(el('small','','Drag to arrange · double-click to open'));node.ondblclick=()=>send('select',tab.id);node.onpointerdown=e=>{node.setPointerCapture(e.pointerId);const sx=e.clientX,sy=e.clientY,ox=parseFloat(node.style.left),oy=parseFloat(node.style.top);node.onpointermove=e=>{node.style.left=Math.max(0,Math.min(canvas.clientWidth-160,ox+e.clientX-sx))+'px';node.style.top=Math.max(0,Math.min(canvas.clientHeight-75,oy+e.clientY-sy))+'px';};node.onpointerup=()=>{node.onpointermove=null;api.send('node',{id:tab.id,x:parseFloat(node.style.left),y:parseFloat(node.style.top)});};};canvas.append(node);}p.append(canvas);return;}
 if(name==='timeline'){heading(p,'Time Machine','Save a workspace as a recoverable set of tabs. Private tabs never enter a snapshot.');const r=el('div','row'),i=input('Snapshot name');r.append(i,btn('Save snapshot',()=>send('snapshot',i.value),'primary'));p.append(r);for(const x of state.snapshots)p.append(item(x.label,new Date(x.time).toLocaleString()+' · '+x.tabs.length+' tabs',[btn('Restore as new tabs',()=>send('restore',x.id))]));return;}
 if(name==='memory'||name==='history'){heading(p,name==='memory'?'Browser Memory':'History','Local-only search over visited titles and URLs. Use Spotlight to also search explicitly saved page text.');const i=input('Search visited pages'),list=el('div');const update=()=>{const q=i.value.trim().toLowerCase().split(/\s+/);list.replaceChildren();for(const h of state.history.filter(x=>q.every(s=>(x.title+' '+x.url).toLowerCase().includes(s))).slice(0,100))list.append(item(h.title,h.url,[btn('Open',()=>go(h.url))]));};i.oninput=update;p.append(i,btn('Clear history',()=>{if(confirm('Clear all local browsing history?'))send('clearHistory');}),list);update();return;}
 if(name==='bookmarks'){heading(p,'Bookmarks','Save and return to your favourite websites.');for(const b of state.bookmarks)p.append(item(b.title,b.url,[btn('Open',()=>go(b.url)),btn('Remove',()=>send('unbookmark',b.url))]));return;}
 if(name==='theme'){heading(p,'Theme Studio','Choose a colour palette. Website-adaptive extraction and custom colours are planned.');const g=el('div','grid');for(const [key,colors] of Object.entries(palettes)){const b=btn('',()=>send('theme',key),'palette'+(state.theme===key?' active':''));const sw=el('div','swatches');for(const c of colors){const chip=el('span');chip.style.background=c;sw.append(chip);}b.append(sw,el('span','',key));g.append(b);}p.append(g);return;}
 if(name==='performance'){p.append(btn('Apply resource budget',()=>send('releaseBudget'),'primary'));heading(p,'Performance Modes','Select a mode and inspect measured browser processes. Maximum Performance lifts background throttling on loaded tabs; other modes retain Chromium background throttling. Automatic budgets and adaptive profiles are planned.');const r=el('div','row');for(const mode of ['Normal','Gaming','Study','Battery Saver','Maximum Performance','Developer','Minimal','Social'])r.append(btn(mode,()=>send('performance',mode),state.settings.performance===mode?'primary':''));p.append(r,btn('Refresh metrics',()=>send('refresh')));p.append(el('h2','','Processes'));for(const m of state.metrics)p.append(item(m.type+' · '+m.pid,Math.round(m.memory/1024)+' MB · '+m.cpu.toFixed(1)+'% CPU'));p.append(el('h2','','Release background tabs'));notice(p,'Releasing a tab loses unsaved in-page state. It reloads when reopened.');for(const x of state.tabs.filter(x=>x.id!==state.active&&!x.privateMode))p.append(item(x.title,x.url,[btn('Release',()=>{if(confirm('Release this background tab? Unsaved page state may be lost.'))send('discard',x.id);})]));return;}
 if(name==='floating'){heading(p,'Floating Websites','Open the active website in a separate always-on-top window.');p.append(btn('Float active website',()=>send('float'),'primary'));return;}
 if(name==='privacy'){notice(p,"Draft • Privacy policy — Your device stores browser history, tabs and bookmarks. Sites you visit receive connection details and may store cookies. Rooms use a Cloudflare relay. Device Link can share selected tabs, bookmarks or clipboard data with paired devices. Remove copies on each device separately.\n\nStorage and marketing — Session storage and device settings support requested features. Using this app does not opt you into promotions. Manage website cookies in browser settings.\n\nTerms and conditions — Pair only trusted devices. Avoid sharing passwords, private pages or confidential clipboard content. Each site sets its own billing and privacy terms. Respect others’ privacy and licences. Do not access another person’s data without permission. These terms do not authorise recurring charges.\n\nAccess, correction or deletion — Email Contactlakshaybansal@gmail.com with the app name and your request. Never send passwords or access tokens.");heading(p,'Privacy Lens','Inspect network requests observed for the active tab. Cross-host requests are not necessarily trackers.');notice(p,'Camera, microphone, location and other site permissions are denied by default in this early prototype. Private-tab request statistics are not stored.');p.append(item('Total observed requests',String(state.requests.total)),item('Cross-host requests',String(state.requests.thirdParty)),btn('Refresh',()=>send('refresh')));for(const [d,c] of Object.entries(state.requests.domains))p.append(item(d,c+' requests'));return;}
 if(name==='shields'){
  heading(p,'Ad & tracker blocker','Block network requests matching community ad and privacy filters.');const enabled=state.settings.shields!==false;
  p.append(item('Shields',enabled?'Enabled for browsing':'Disabled',[btn(enabled?'Turn off':'Turn on',()=>send('shieldToggle'),'primary')]),item('Filter rules',state.shieldStatus||'Loading'));
  const h=state.shieldSite, ex=state.settings.shieldExceptions||[];
  if(h)p.append(item(h,ex.includes(h)?'Allowed (site exception)':'Protected when Shields is on',[btn(ex.includes(h)?'Enable for site':'Allow for this site',()=>send('shieldSite'))]));
  p.append(item('Blocked requests in this tab',String(state.requests.blocked||0)),btn('Refresh',()=>send('refresh')));
  notice(p,'Network-level blocking does not guarantee removal of every ad, especially first-party or server-inserted video ads. Reload a page after changing its rules.');return;
 }
 if(name==='vpn'){
  heading(p,'VPN','Connect to a configured Windows VPN profile. No Elsewhere VPN server or paid service is bundled.');
  notice(p,'This is a Windows system VPN, so traffic from other applications may also use it. A provider or your own VPN server is required; locations depend on your chosen profile.');
  const r=el('div','row');r.append(btn('Open Windows VPN settings',()=>send('vpnSettings'),'primary'),btn('Refresh profiles',()=>send('vpnRefresh')));p.append(r);
  if(state.vpnMessage)p.append(el('p','muted',state.vpnMessage));
  if(!state.vpnProfiles?.length)p.append(el('p','muted','Configure a VPN in Windows Settings, then refresh profiles.'));
  for(const profile of state.vpnProfiles||[])p.append(item(profile.name,profile.status,[btn(profile.status==='Connected'?'Disconnect':'Connect',()=>send(profile.status==='Connected'?'vpnDisconnect':'vpnConnect',profile.name))]));
  return;
 }
  if(name==='network'){heading(p,'Network Compass','Network adapter discovery — routing and reachability checks are not implemented yet.');notice(p,'Interface detection does not prove that a website is reachable through that interface. Automatic switching requires the Windows-specific routing module.');if(t?.error){const msg=String(t.error);p.append(item('Current page error',msg));notice(p,/NAME_NOT_RESOLVED/i.test(msg)?'DNS lookup failed. Check the URL and network DNS settings.':/TIMED_OUT|CONNECTION_RESET|CONNECTION_REFUSED/i.test(msg)?'Connection failed. Try reloading or switching to another available network manually.':/CERT/i.test(msg)?'Certificate validation failed. Do not bypass the warning; check the site and system clock.':'Review the browser error, try the same site on a trusted alternate network and contact the site if it persists.');}p.append(btn('Refresh adapters',()=>send('refresh')));for(const a of state.network)p.append(item(a.name,a.family+' · '+a.address));return;}
 if(name==='shopping'){heading(p,'Smart Shopping','Keep a local product watchlist and record prices in INR. Automatic extraction and tracking will be added later.');const r=el('div','row'),title=input('Product name'),url=input('Product URL'),price=input('Price (₹)','number');price.min='0';r.append(title,url,price,btn('Record price',()=>send('watch',{title:title.value,url:url.value,price:price.value}),'primary'));p.append(r);for(const w of state.watchlist){const prices=w.prices.map(x=>x.price);p.append(item(w.title,'Latest ₹'+prices.at(-1)+' · Lowest ₹'+Math.min(...prices)+' · '+prices.length+' records',[btn('Open',()=>go(w.url))]));}return;}
 if(name==='automation'){renderAutomations(p);return;}
 if(name==='rooms'){renderRoom(p,t);return;}
 if(name==='settings'){heading(p,'Settings','Your browser, your rules.');p.append(item('Browser accounts','Google identity and separate app sign-ins',[btn('Manage accounts',()=>send('panel','accounts'))]),item('Automations','LeetCode reminders and approved publishing queues',[btn('Manage automations',()=>send('panel','automation'))]));if(state.profileNotice)notice(p,state.profileNotice);const wr=el('div','row'),wi=input('New workspace name');wr.append(wi,btn('Create workspace',()=>send('workspaceAdd',wi.value),'primary'));p.append(wr);p.append(item('Startup animation','Show the approved Elsewhere intro',[btn(state.settings.startup?'On':'Off',()=>send('setting',{key:'startup',value:!state.settings.startup}))]),item('Startup chime','Play sound during startup',[btn(state.settings.sound?'On':'Off',()=>send('setting',{key:'sound',value:!state.settings.sound}))]),item('Sidebar','Hover to expand; pin to keep open',[btn(state.settings.pinned?'Pinned':'Auto',()=>send('pin'))]),item('Appearance','12 built-in colour palettes',[btn('Theme Studio',()=>send('panel','theme'))]),item('Personalization','Sidebar, homepage and appearance',[btn('Customize',()=>send('panel','customization'))]),item('Accounts and sync','Private device identity and sync',[btn('Device Link',()=>send('panel','ecosystem'))]));return;}
 notice(p,'This feature is planned.');
}
function render(){theme();if(sidebar){renderSidebar();return;}if(state.splash){if(splashStarted)return;splashStarted=true;const s=el('div','splash'),v=el('video');v.src='../assets/startup.mp4';v.autoplay=true;v.playsInline=true;v.muted=!state.settings.sound;v.onended=()=>send('splashDone');v.onerror=()=>send('splashDone');s.append(v,btn('Skip',()=>send('splashDone')));root.replaceChildren(s);return;}if(editing)return;root.replaceChildren(renderToolbar());if(state.activePanel){const p=el('section','panel');renderPanel(p,state.activePanel);root.append(p);}else if(state.tabs.find(x=>x.id===state.active)?.error){const t=state.tabs.find(x=>x.id===state.active);root.append(el('div','error',t.error));}}
api.onState(s=>{try{const same=state&&!sidebar&&state.expanded!==s.expanded&&JSON.stringify({...state,expanded:undefined,metrics:undefined,requests:undefined})===JSON.stringify({...s,expanded:undefined,metrics:undefined,requests:undefined});state=s;syncDevice();if(!same)render();}catch(error){bootFailure(error);}});api.state().then(s=>{state=s;render();bootIdentity();}).catch(bootFailure);
if(sidebar){document.addEventListener('mouseenter',()=>{clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>send('hover',true),150);});document.addEventListener('mouseleave',()=>{clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>send('hover',false),180);});}
document.addEventListener('keydown',e=>{if(e.ctrlKey&&e.code==='Space'){e.preventDefault();send('panel','spotlight');}if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==='t'){e.preventDefault();send('reopen');}if(e.ctrlKey&&e.key.toLowerCase()==='t'){e.preventDefault();send('new');}if(e.ctrlKey&&e.key.toLowerCase()==='l'){e.preventDefault();document.querySelector('.address input')?.focus();}});

})();
