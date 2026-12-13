'use strict';
(()=>{
const api=window.elsewhere, root=document.getElementById('root'), sidebar=new URLSearchParams(location.search).get('view')==='sidebar';
function bootFailure(error){console.error('Elsewhere renderer failed:',error);const message=document.createElement('section');message.className='boot-message';message.textContent='Elsewhere could not start. Please restart the browser. If this persists, report the startup error.';root.replaceChildren(message);root.dataset.bootError=String(error?.message||error).slice(0,300);}
if(!api||typeof api.state!=='function'||typeof api.onState!=='function'){bootFailure(new Error('Browser bridge unavailable'));return;}
const palettes={
 Lavender:['#f8f6fc','#dedaf1','#8170b3','#332b4e'],Ocean:['#f0f8fc','#c7deee','#467eaa','#224258'],Sakura:['#fff6f9','#f4dce7','#bb7697','#673c50'],Matcha:['#f4f8ee','#dce6cc','#7b925e','#3d5133'],Peach:['#fff5ec','#f6d9c3','#c78457','#6d4830'],Butter:['#fffbec','#f4e8b6','#a78c34','#695a31'],Midnight:['#14151e','#35364a','#8985c9','#e3e2f2'],Cherry:['#fff0f2','#f0c5cc','#b45d70','#702f40'],Glacier:['#f1faf9','#cce9e6','#5a9f9a','#285954'],'Lilac Blue':['#f2f5fd','#d3e0f8','#7785c7','#39466c'],Rosewood:['#382730','#785461','#e3a6b5','#f5dbe4'],Graphite:['#202124','#47494d','#aeb4bc','#e7e8ea']};
const glyphs={universe:'◉',timeline:'◷',memory:'⌕',rooms:'♧',performance:'⚡',theme:'◐',shopping:'◇',floating:'▣',privacy:'⬡',shields:'⛨',vpn:'⌁',automation:'↯',network:'⌁',home:'⌂',bookmarks:'☆',history:'◷',settings:'⚙'};
let state, hoverTimer, splashStarted=false, editing=false;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const btn=(text,fn,cls='',title='')=>{const b=el('button',cls,text);b.type='button';b.title=title||text;b.addEventListener('click',fn);return b;};
const send=(a,d)=>api.send(a,d).catch(console.error);
function input(placeholder,type='text'){const i=el('input');i.placeholder=placeholder;i.type=type;return i;}
function theme(){const [paper,side,accent,ink]=palettes[state.theme]||palettes.Matcha;const dark=['Midnight','Rosewood','Graphite'].includes(state.theme);const colors={paper,side,accent,ink,muted:dark?'#b6b8c7':'#6c7979',surface:dark?'#ffffff0e':'#ffffffa8',line:dark?'#ffffff22':'#152a2520',hover:dark?'#ffffff16':'#50605018',glow:accent+'26',shadow:dark?'#0004':'#253e3520','button-ink':dark?'#161821':'#fff'};for(const [k,v] of Object.entries(colors))document.body.style.setProperty('--'+k,v);}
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
  if(!state.expanded){openMenus.add(key);send('hover',true);return;}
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
 const tabs=state.tabs.filter(t=>t.workspace===state.workspace);
 if(state.expanded)box.append(dropdown('▤','Tabs','tabs',false,tabs.length));
 if(!state.expanded||openMenus.has('tabs')){
  const list=el('div','tab-list');
  for(const t of tabs){const row=el('div','tab-row'+(t.id===state.active?' selected':''));
   row.append(sideButton(siteIcon(t),t.title||'New tab',()=>send('select',t.id)),btn('×',()=>send('close',t.id),'close-tab','Close tab'));list.append(row);}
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
    for(const featureId of ids){const f=state.features.find(x=>x[0]===featureId);if(f)body.append(sideButton(glyphs[featureId],f[1],()=>send('panel',featureId),state.activePanel===featureId));}
    tools.append(body);
   }
  }box.append(tools);
 }
 box.append(dropdown('☆','Library','library',['bookmarks','history'].includes(state.activePanel)));
 if(state.expanded&&openMenus.has('library')){const lib=menuBody();lib.append(sideButton('☆','Bookmarks',()=>send('panel','bookmarks'),state.activePanel==='bookmarks'),sideButton('◷','History',()=>send('panel','history'),state.activePanel==='history'));box.append(lib);}
 box.append(el('div','spacer'),sideButton('⚙','Settings',()=>send('panel','settings'),state.activePanel==='settings'),sideButton(state.settings.pinned?'◀':'▶',state.settings.pinned?'Unpin sidebar':'Pin sidebar',()=>send('pin')));
 root.replaceChildren(box);box.scrollTop=scroll;
}
function makeAddress(value='',large=false){const form=el('form',large?'search':'address'),i=input(large?'Find your elsewhere…':'Search or enter a URL');i.value=value;i.addEventListener('focus',()=>editing=true);i.addEventListener('blur',()=>editing=false);form.addEventListener('submit',e=>{e.preventDefault();editing=false;send('navigate',i.value);});form.append(i);if(large){const enter=btn('↗',()=>{},'primary');enter.type='submit';form.append(enter);}return form;}
function renderToolbar(){const r=el('header','top'),t=state.tabs.find(x=>x.id===state.active);r.append(logo('logo'),btn('‹',()=>send('back'),'','Back'),btn('›',()=>send('forward'),'','Forward'),btn('⟳',()=>send('reload'),'','Reload'),makeAddress(t?.url||''),btn('☆',()=>send('bookmark'),'','Bookmark'),btn('⛨',()=>send('panel','shields'),'','Ad & tracker blocker'),btn('−',()=>send('minimize')),btn('□',()=>send('maximize')),btn('×',()=>send('quit'),'window-close'));return r;}
function item(title,subtitle,actions=[]){const li=el('div','item'),m=el('div','main');m.append(el('div','',title));if(subtitle)m.append(el('small','',subtitle));li.append(m,...actions);return li;}
function heading(p,title,desc){p.append(el('h1','',title),el('p','muted',desc));}
function notice(p,text){p.append(el('div','notice',text));}
function go(url){send('navigate',url);}
let room=null;
const roomDraft={offer:'',answer:'',note:''};
function renderRoom(p,t){
 p.classList.add('room-panel');
 heading(p,'Multiplayer Browsing','Connect privately with one friend, even in another city.');
 if(!room)room=window.ElsewhereRooms.createRoom({onChange:()=>{if(state?.activePanel==='rooms'&&!sidebar)render();}});
 const r=room.view();
 p.append(el('div','room-status','Status: '+({idle:'Not connected',preparing:'Preparing connection code…',waiting:r.role==='host'?'Waiting for reply code':'Send your reply code to your friend',connecting:'Connecting…',connected:'Connected to your friend',error:'Connection ended'}[r.status]||r.status)));
 if(r.error)notice(p,r.error);
 const area=(placeholder,key,max=100000)=>{const a=el('textarea','room-code');a.placeholder=placeholder;a.setAttribute('aria-label',placeholder);a.maxLength=max;a.value=roomDraft[key];a.oninput=()=>{roomDraft[key]=a.value;};return a;};
 if(['idle','error'].includes(r.status)){
  notice(p,'One person creates a room. The other pastes the invitation code and sends back a reply code. Share codes privately: they contain network connection information. Direct connections use public STUN and can fail on restrictive networks; no relay is included.');
  p.append(btn('Create room',()=>{roomDraft.offer=roomDraft.answer='';room.create();},'primary'),el('h2','','Join a friend'),area('Paste invitation code','offer'),btn('Join room',()=>room.join(roomDraft.offer),'primary'));
 }else{
  p.append(btn('Disconnect',()=>{roomDraft.offer=roomDraft.answer=roomDraft.note='';room.disconnect();}));
  if(r.code&&r.status!=='connected'){
   p.append(el('h2','',r.role==='host'?'1. Send this invitation to your friend':'2. Send this reply to your friend'));
   const code=el('textarea','room-code');code.value=r.code;code.readOnly=true;code.setAttribute('aria-label','Your pairing code');p.append(code,btn('Copy code',async()=>{try{await api.send('roomCopy',r.code);notice(p,'Code copied. Send it privately to your friend.');}catch{code.select();notice(p,'Copy failed. Select the code and press Ctrl+C.');}},'primary'));
   if(r.role==='host'&&r.status==='waiting')p.append(el('h2','','2. Paste your friend’s reply'),area('Paste reply code','answer'),btn('Connect',()=>room.apply(roomDraft.answer),'primary'));
   if(r.role==='guest')notice(p,'Keep Elsewhere open until your friend pastes the reply. If the connection does not start, disconnect and create a fresh invitation.');
  }
 }
 if(r.status==='connected'){
  notice(p,'Only the links and notes you send are shared. Cookies, passwords, private tabs and browsing history stay on your device. Rooms end when you close the browser.');
  const share=btn('Share current tab',()=>{if(t&&!t.privateMode&&!room.send({type:'tab',url:t.url,title:t.title}))notice(p,'Could not share this tab.');},'primary');share.disabled=!t||t.privateMode||!window.ElsewhereRooms.message({type:'tab',url:t.url,title:t.title});p.append(share);
  p.append(el('h2','','Send a note'),area('Write a note','note',3000),btn('Send note',()=>{const text=roomDraft.note;roomDraft.note='';if(!room.send({type:'note',text})){roomDraft.note=text;notice(p,'Could not send note. Enter a message and check the connection.');}},'primary'),el('h2','','Shared in this room'));
  for(const x of [...r.items].reverse())p.append(item((x.direction==='sent'?'You: ':'Friend: ')+(x.type==='tab'?x.title:x.text),x.type==='tab'?x.url:'Note',x.type==='tab'?[btn('Open',()=>go(x.url))]:[]));
 }
}
window.addEventListener?.('beforeunload',()=>room?.disconnect());
function renderPanel(p,name){const t=state.tabs.find(x=>x.id===state.active);
 if(name==='home'){const home=el('div','home'),hero=el('div','hero');hero.append(logo('hero-logo'),el('h1','','Where to?'),el('p','muted','A little more room for curiosity.'),makeAddress('',true));const q=el('div','quick');for(const id of ['universe','memory','timeline','network'])q.append(btn(glyphs[id]+'  '+state.features.find(f=>f[0]===id)[1],()=>send('panel',id)));hero.append(q);home.append(hero);p.append(home);return;}
 if(name==='universe'){heading(p,'Tab Universe','Arrange the tabs in your current workspace on a spatial canvas.');const canvas=el('div','canvas');let ix=0;for(const tab of state.tabs.filter(x=>x.workspace===state.workspace&&!x.privateMode)){const node=el('div','node',tab.title.slice(0,60)),pos=state.nodes[tab.id]||{x:25+(ix%4)*175,y:25+Math.floor(ix/4)*97};ix++;node.style.left=pos.x+'px';node.style.top=pos.y+'px';node.append(el('small','','Drag to arrange · double-click to open'));node.ondblclick=()=>send('select',tab.id);node.onpointerdown=e=>{node.setPointerCapture(e.pointerId);const sx=e.clientX,sy=e.clientY,ox=parseFloat(node.style.left),oy=parseFloat(node.style.top);node.onpointermove=e=>{node.style.left=Math.max(0,Math.min(canvas.clientWidth-160,ox+e.clientX-sx))+'px';node.style.top=Math.max(0,Math.min(canvas.clientHeight-75,oy+e.clientY-sy))+'px';};node.onpointerup=()=>{node.onpointermove=null;api.send('node',{id:tab.id,x:parseFloat(node.style.left),y:parseFloat(node.style.top)});};};canvas.append(node);}p.append(canvas);return;}
 if(name==='timeline'){heading(p,'Time Machine','Save a workspace as a recoverable set of tabs. Private tabs never enter a snapshot.');const r=el('div','row'),i=input('Snapshot name');r.append(i,btn('Save snapshot',()=>send('snapshot',i.value),'primary'));p.append(r);for(const x of state.snapshots)p.append(item(x.label,new Date(x.time).toLocaleString()+' · '+x.tabs.length+' tabs',[btn('Restore as new tabs',()=>send('restore',x.id))]));return;}
 if(name==='memory'||name==='history'){heading(p,name==='memory'?'Browser Memory':'History','Local-only search over visited titles and URLs. Semantic AI indexing is planned.');const i=input('Search visited pages'),list=el('div');const update=()=>{const q=i.value.trim().toLowerCase().split(/\s+/);list.replaceChildren();for(const h of state.history.filter(x=>q.every(s=>(x.title+' '+x.url).toLowerCase().includes(s))).slice(0,100))list.append(item(h.title,h.url,[btn('Open',()=>go(h.url))]));};i.oninput=update;p.append(i,btn('Clear history',()=>{if(confirm('Clear all local browsing history?'))send('clearHistory');}),list);update();return;}
 if(name==='bookmarks'){heading(p,'Bookmarks','Save and return to your favourite websites.');for(const b of state.bookmarks)p.append(item(b.title,b.url,[btn('Open',()=>go(b.url)),btn('Remove',()=>send('unbookmark',b.url))]));return;}
 if(name==='theme'){heading(p,'Theme Studio','Choose a colour palette. Website-adaptive extraction and custom colours are planned.');const g=el('div','grid');for(const [key,colors] of Object.entries(palettes)){const b=btn('',()=>send('theme',key),'palette'+(state.theme===key?' active':''));const sw=el('div','swatches');for(const c of colors){const chip=el('span');chip.style.background=c;sw.append(chip);}b.append(sw,el('span','',key));g.append(b);}p.append(g);return;}
 if(name==='performance'){heading(p,'Performance Modes','Select a mode and inspect measured browser processes. Mode-specific tuning is not yet implemented.');const r=el('div','row');for(const mode of ['Normal','Gaming','Study','Battery Saver','Maximum Performance'])r.append(btn(mode,()=>send('performance',mode),state.settings.performance===mode?'primary':''));p.append(r,btn('Refresh metrics',()=>send('refresh')));p.append(el('h2','','Processes'));for(const m of state.metrics)p.append(item(m.type+' · '+m.pid,Math.round(m.memory/1024)+' MB · '+m.cpu.toFixed(1)+'% CPU'));p.append(el('h2','','Release background tabs'));notice(p,'Releasing a tab loses unsaved in-page state. It reloads when reopened.');for(const x of state.tabs.filter(x=>x.id!==state.active&&!x.privateMode))p.append(item(x.title,x.url,[btn('Release',()=>{if(confirm('Release this background tab? Unsaved page state may be lost.'))send('discard',x.id);})]));return;}
 if(name==='floating'){heading(p,'Floating Websites','Open the active website in a separate always-on-top window.');p.append(btn('Float active website',()=>send('float'),'primary'));return;}
 if(name==='privacy'){heading(p,'Privacy Lens','Inspect network requests observed for the active tab. Cross-host requests are not necessarily trackers.');notice(p,'Camera, microphone, location and other site permissions are denied by default in this early prototype. Private-tab request statistics are not stored.');p.append(item('Total observed requests',String(state.requests.total)),item('Cross-host requests',String(state.requests.thirdParty)),btn('Refresh',()=>send('refresh')));for(const [d,c] of Object.entries(state.requests.domains))p.append(item(d,c+' requests'));return;}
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
  if(name==='network'){heading(p,'Network Compass','Network adapter discovery — routing and reachability checks are not implemented yet.');notice(p,'No VPN or proxy is configured. Interface detection does not prove that a website is reachable through that interface. Automatic switching requires the Windows-specific routing module.');p.append(btn('Refresh adapters',()=>send('refresh')));for(const a of state.network)p.append(item(a.name,a.family+' · '+a.address));return;}
 if(name==='shopping'){heading(p,'Smart Shopping','Keep a local product watchlist and record prices in INR. Automatic extraction and tracking will be added later.');const r=el('div','row'),title=input('Product name'),url=input('Product URL'),price=input('Price (₹)','number');price.min='0';r.append(title,url,price,btn('Record price',()=>send('watch',{title:title.value,url:url.value,price:price.value}),'primary'));p.append(r);for(const w of state.watchlist){const prices=w.prices.map(x=>x.price);p.append(item(w.title,'Latest ₹'+prices.at(-1)+' · Lowest ₹'+Math.min(...prices)+' · '+prices.length+' records',[btn('Open',()=>go(w.url))]));}return;}
 if(name==='automation'){heading(p,'Browser Automations','Save repeatable sets of links and open them on demand. Background triggers and visual workflows are planned.');const r=el('div','row'),n=input('Workflow name'),u=input('URLs separated by commas');r.append(n,u,btn('Save',()=>send('automationSave',{name:n.value,urls:u.value.split(',').map(x=>x.trim())}),'primary'));p.append(r);for(const a of state.automations)p.append(item(a.name,a.urls.length+' URLs',[btn('Run',()=>{if(confirm('Open '+a.urls.length+' tabs?'))send('automationRun',a.id);})]));return;}
 if(name==='rooms'){renderRoom(p,t);return;}
 if(name==='settings'){heading(p,'Settings','Your browser, your rules.');const wr=el('div','row'),wi=input('New workspace name');wr.append(wi,btn('Create workspace',()=>send('workspaceAdd',wi.value),'primary'));p.append(wr);p.append(item('Startup animation','Show the approved Elsewhere intro',[btn(state.settings.startup?'On':'Off',()=>send('setting',{key:'startup',value:!state.settings.startup}))]),item('Startup chime','Play sound during startup',[btn(state.settings.sound?'On':'Off',()=>send('setting',{key:'sound',value:!state.settings.sound}))]),item('Sidebar','Hover to expand; pin to keep open',[btn(state.settings.pinned?'Pinned':'Auto',()=>send('pin'))]),item('Appearance','12 built-in colour palettes',[btn('Theme Studio',()=>send('panel','theme'))]),item('Accounts and sync','Invite-only, 10 users / 20 devices — planned'));return;}
 notice(p,'This feature is planned.');
}
function render(){theme();if(sidebar){renderSidebar();return;}if(state.splash){if(splashStarted)return;splashStarted=true;const s=el('div','splash'),v=el('video');v.src='../assets/startup.mp4';v.autoplay=true;v.playsInline=true;v.muted=!state.settings.sound;v.onended=()=>send('splashDone');v.onerror=()=>send('splashDone');s.append(v,btn('Skip',()=>send('splashDone')));root.replaceChildren(s);return;}if(editing)return;root.replaceChildren(renderToolbar());if(state.activePanel){const p=el('section','panel');renderPanel(p,state.activePanel);root.append(p);}else if(state.tabs.find(x=>x.id===state.active)?.error){const t=state.tabs.find(x=>x.id===state.active);root.append(el('div','error',t.error));}}
api.onState(s=>{try{const same=state&&!sidebar&&state.expanded!==s.expanded&&JSON.stringify({...state,expanded:undefined,metrics:undefined,requests:undefined})===JSON.stringify({...s,expanded:undefined,metrics:undefined,requests:undefined});state=s;if(!same)render();}catch(error){bootFailure(error);}});api.state().then(s=>{state=s;render();}).catch(bootFailure);
if(sidebar){document.addEventListener('mouseenter',()=>{clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>send('hover',true),150);});document.addEventListener('mouseleave',()=>{clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>send('hover',false),180);});}
document.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key.toLowerCase()==='t'){e.preventDefault();send('new');}if(e.ctrlKey&&e.key.toLowerCase()==='l'){e.preventDefault();document.querySelector('.address input')?.focus();}});

})();
