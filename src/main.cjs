'use strict';
const {app,BrowserWindow,WebContentsView,ipcMain,session,dialog,shell,nativeTheme,clipboard,safeStorage,Menu,screen,Notification}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const m=require('./model.cjs'),wb=require('./workbench.cjs'),ms=require('./milestone.cjs');
const browserAccounts=require('./browser-accounts.cjs'), accountController=require('./account-controller.cjs');
let browserTools,serviceTimer,practiceQueue;
let splitIds=[],mountedViews=new Set(),downloads=new Map(),downloadTimer;
const shieldModule=require('./shields.cjs'),shields=shieldModule.createShields(),vpn=require('./vpn.cjs');
let vpnProfiles=[],vpnMessage='',htmlFullscreen=null;
let win,side,state,store,activePanel='home',expanded=false,splash=true,saveTimer,mounted=null,sidebarMounted=false;
const views=new Map(),requests=new Map(),faviconJobs=new Map(),floatWindows=new Set(),secured=new WeakSet();
const trusted=new Map();const security=require("./security.cjs"),profile=require("./profile.cjs");let profileStore,profileNotice="",previewOrigin="",clipAllowed=false;
const WIDTH=60,EXPANDED=258,TOP=54;const homePrefs=require('./home.cjs');let preview=null,previewTimer=null,previewOwner=null,clipBaseline=null;
const safePreferences={nodeIntegration:false,nodeIntegrationInSubFrames:false,nodeIntegrationInWorker:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false,allowRunningInsecureContent:false};
const baseDir=__dirname;
const smokeTest=process.argv.includes('--smoke-test');
if(smokeTest){app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'elsewhere-smoke-')));}
let shellError=null;
function monitorChrome(wc,label){wc.on('preload-error',(_event,file,error)=>{shellError=label+' preload: '+String(error);console.error(shellError);});wc.on('render-process-gone',(_event,details)=>{shellError=label+' renderer exited: '+details.reason;console.error(shellError);});wc.on('did-fail-load',(_event,code,description,url,isMainFrame)=>{if(isMainFrame&&code!==-3){shellError=label+' load failed: '+description;console.error(shellError);}});}
async function waitForChrome(wc,selector,label){const until=Date.now()+18000;while(Date.now()<until){if(shellError)throw Error(shellError);if(wc&&!wc.isDestroyed()){try{const result=await wc.executeJavaScript(`({ready:!!document.querySelector(${JSON.stringify(selector)}),bridge:typeof window.elsewhere==='object',error:document.getElementById('root')?.dataset.bootError||''})`);if(result.error)throw Error(label+': '+result.error);if(result.ready&&result.bridge)return;}catch(error){if(!wc.isLoading())throw error;}}await new Promise(r=>setTimeout(r,200));}throw Error(label+' did not render '+selector);}
async function runSmoke(){
 let server;
 try{
  await waitForChrome(win.webContents,'.top .address input','main toolbar');
  await waitForChrome(win.webContents,'.hero h1','new-tab page');
  await waitForChrome(side.webContents,'.sidebar button','sidebar');
  await win.webContents.executeJavaScript("window.elsewhere.send('panel','accounts')");
  await waitForChrome(win.webContents,'.browser-accounts-panel','browser accounts panel');
  if(!await win.webContents.executeJavaScript("document.querySelector('.panel h1').textContent==='Browser accounts'"))throw Error('browser account panel missing');
  await win.webContents.executeJavaScript("window.elsewhere.send('panel','automation')");
  await waitForChrome(win.webContents,'.browser-service-card','service automation cards');
  if(!await win.webContents.executeJavaScript("document.querySelectorAll('.browser-service-card').length===3"))throw Error('service automation cards missing');
  await win.webContents.executeJavaScript("window.elsewhere.send('panel','practice')");
  await waitForChrome(win.webContents,'.leetcode-practice-panel','LeetCode practice queue');
  await win.webContents.executeJavaScript("window.elsewhere.send('practiceSave',{problem:'two-sum',language:'cpp',code:'// smoke local-only draft'})");
  await waitForChrome(win.webContents,'.practice-entry','saved practice draft');
  await handle('panel','home');
  console.log('SMOKE PASS: Browser accounts and all three automation cards.');
  console.log('SMOKE PASS: packaged app rendered toolbar, new-tab page and sidebar.');
  await win.webContents.executeJavaScript("window.elsewhere.send('new')");
  await waitForChrome(win.webContents,'.hero h1','new tab after action');
  if(state.tabs.length!==2)throw Error('new tab action did not create a tab');
  await side.webContents.executeJavaScript("window.elsewhere.send('hover',true)");
  await waitForChrome(side.webContents,'.sidebar.expanded','expanded sidebar');
  if(side.getBounds().width!==EXPANDED)throw Error('sidebar width did not expand');
  const closed=await side.webContents.executeJavaScript("document.querySelector('[data-menu=tools]').getAttribute('aria-expanded')==='false' && !document.querySelector('[data-menu=tool-workspace]')");
  if(!closed)throw Error('tools menu not collapsed on launch');
  await side.webContents.executeJavaScript("document.querySelector('[data-menu=tools]').click()");
  await waitForChrome(side.webContents,'[data-menu=tool-workspace]','tool categories');
  if(!await side.webContents.executeJavaScript("document.querySelectorAll('.category-trigger').length===5"))throw Error('not all tool categories rendered');
  await side.webContents.executeJavaScript("document.querySelector('[data-menu=tool-workspace]').click()");
  await waitForChrome(side.webContents,'.category-body .side-action','category contents');
  await side.webContents.executeJavaScript("document.querySelector('[data-menu=tools]').click()");
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAHUlEQVR4nGN0m3biPwMFgIkSzaMGjBowasBgMgAA9BACw+WFmk8AAAAASUVORK5CYII=','base64');
  server=require('node:http').createServer((req,res)=>{if(req.url==='/favicon.ico'||req.url==='/icon.png'){res.writeHead(200,{'Content-Type':'image/png'});res.end(png);}else{res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Icon fixture</title><link rel="icon" href="/icon.png"><h1 id="fullscreen-target">Favicon smoke test</h1>');}});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  await win.webContents.executeJavaScript(`window.elsewhere.send('navigate',${JSON.stringify('http://127.0.0.1:'+server.address().port+'/')})`);
  await waitForChrome(side.webContents,'.tab-row img.favicon','website favicon');
  const ok=await side.webContents.executeJavaScript("(async()=>{const img=document.querySelector('.tab-row img.favicon');await img.decode();return img.naturalWidth===16&&img.src.startsWith('data:image/png;base64,');})()");
  if(!ok)throw Error('website favicon not loaded from sanitized image data');
  console.log('SMOKE PASS: tab action, overlay sidebar expansion, categorized dropdowns and same-origin website favicon');
  await handle('setting',{key:'sidebarSide',value:'right'});if(side.getBounds().x<=0)throw Error('right sidebar placement failed');await handle('setting',{key:'sidebarMode',value:'pinned'});if(side.getBounds().width!==EXPANDED)throw Error('pinned sidebar width failed');await handle('setting',{key:'sidebarSide',value:'left'});await handle('setting',{key:'sidebarMode',value:'hover'});
  showPreview(current(),current().url,'Fixture link');if(!preview||state.tabs.length!==2)throw Error('inline preview created no overlay or changed tab count');hidePreview();
  await handle('panel','home');await waitForChrome(win.webContents,'.dashboard .home-grid','Horizon shortcuts');await handle('select',state.active);
  console.log('SMOKE PASS: Horizon dashboard, right/left sidebar customization and inline link preview');
  if(!win.isMaximized())throw Error('window did not start maximized');
  const active=views.get(state.active);if(!active)throw Error('active page unavailable');
  win.focus();active.webContents.focus();console.log('SMOKE: requesting HTML fullscreen in active tab');
  await Promise.race([active.webContents.executeJavaScript("document.getElementById('fullscreen-target').requestFullscreen()",true),new Promise((_,reject)=>setTimeout(()=>reject(Error('HTML fullscreen request did not settle within 12s')),12000))]);
  for(let attempt=0;attempt<50&&(!htmlFullscreen||!win.isFullScreen());attempt++)await new Promise(r=>setTimeout(r,100));
  if(!htmlFullscreen||!win.isFullScreen()||sidebarMounted)throw Error('HTML fullscreen did not hide sidebar');
  await Promise.race([active.webContents.executeJavaScript('document.exitFullscreen()',true),new Promise((_,reject)=>setTimeout(()=>reject(Error('HTML fullscreen exit did not settle within 12s')),12000))]);
  for(let attempt=0;attempt<50&&(htmlFullscreen||win.isFullScreen());attempt++)await new Promise(r=>setTimeout(r,100));
  if(htmlFullscreen||win.isFullScreen()||!sidebarMounted)throw Error('HTML fullscreen did not restore chrome');
  console.log('SMOKE PASS: maximized startup and HTML fullscreen enter/exit');
  for(let attempt=0;attempt<80&&shields.status==='Basic protection';attempt++)await new Promise(r=>setTimeout(r,100));
  if(shields.status.includes('unavailable')||shields.status==='Basic protection')throw Error('packaged rule engine unavailable: '+shields.status);
  if(!shields.shouldBlock({shields:true},'https://example.com/',{url:'https://ads.doubleclick.net/banner.js',resourceType:'script'}))throw Error('ad block engine missed baseline test URL');
  console.log('SMOKE PASS: packaged Shields filter engine ('+shields.status+')');
  await win.webContents.executeJavaScript("window.elsewhere.send('panel','rooms')");
  await waitForChrome(win.webContents,'.room-panel','multiplayer panel');
  if(!await win.webContents.executeJavaScript('window.ElsewhereRooms.smoke()'))throw Error('Multiplayer smoke failed');
  if(!await win.webContents.executeJavaScript('(async()=>{const a=window.ElsewhereRelay.createRelayRoom(),b=window.ElsewhereRelay.createRelayRoom();const wait=async f=>{for(let i=0;i<120;i++){if(f())return;if(a.view().error||b.view().error)throw Error(a.view().error||b.view().error);await new Promise(r=>setTimeout(r,100));}throw Error(\"Relay smoke timed out\");};try{await a.create();await wait(()=>a.view().status===\"waiting\");await b.join(a.view().code);await wait(()=>a.view().status===\"connected\"&&b.view().status===\"connected\");a.send({type:\"note\",text:\"relay smoke\"});await wait(()=>b.view().items.some(x=>x.text===\"relay smoke\"));return true;}finally{a.disconnect();b.disconnect();}})()'))throw Error('Encrypted relay smoke failed');
  console.log('SMOKE PASS: actual Electron relay room creation, join and encrypted note');
  console.log('SMOKE PASS: two WebRTC room peers exchanged a shared tab and note');
  const savedId=state.active;
  await win.webContents.executeJavaScript("window.elsewhere.send('panel','reader')");
  await win.webContents.executeJavaScript("window.elsewhere.send('savePage')");
  if(!state.reading.some(x=>x.text.includes('Favicon smoke test')))throw Error('Reader did not save fixture text');
  await win.webContents.executeJavaScript("window.elsewhere.send('panel','spotlight')");
  await waitForChrome(win.webContents,'.spotlight-panel input','Spotlight search');
  await win.webContents.executeJavaScript("window.elsewhere.send('saveNote',{title:'Fixture note',text:'Smoke note'})");
  if(!state.canvas.some(x=>x.text==='Smoke note'))throw Error('Canvas did not save note');
  const second=openTab('http://127.0.0.1:'+server.address().port+'/second');
  await handle('splitSet',[savedId,second.id]);
  if(mountedViews.size!==2||splitIds.length!==2)throw Error('Split did not mount two native views');
  await handle('splitClear');if(mountedViews.size!==1)throw Error('Split did not return to one view');
  await handle('archiveTab',second.id);if(!state.archived.some(x=>x.url.endsWith('/second')))throw Error('Archive did not preserve tab');
  await handle('panel','home');await waitForChrome(win.webContents,'.recent-card','recent closed shortcut');const recent=state.closed.find(x=>x.url.endsWith('/second'));await handle('restoreClosed',recent.id);if(!state.tabs.some(x=>x.url?.endsWith('/second')))throw Error('Closed tab recovery failed');
  console.log('SMOKE PASS: saved offline page, Spotlight, canvas notes, native split view and recoverable archive');
  server.close();app.exit(0);
 }catch(error){server?.close();console.error('SMOKE FAIL:',error.stack||error);app.exit(1);}
}


function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>profileStore?.save(m.persistentState(state)),200);}
function restore(){profileStore=profile.createStore(store,{onError:message=>{profileNotice=message;console.error(message);}});const result=profileStore.load(),raw=result.data||{};if(result.recovered)profileNotice='Your previous profile backup was recovered.';else if(result.corrupt)profileNotice='A damaged profile was preserved. A clean profile was opened.';if(result.readOnly)profileNotice+=' Saving is disabled to protect the original.';
 const defaults=m.defaults();state={...defaults,settings:{...defaults.settings,...homePrefs.DEFAULTS}};for(const key of Object.keys(defaults)){if(key==='settings')continue;const value=raw[key];if(Array.isArray(defaults[key])){if(Array.isArray(value))state[key]=value.filter(x=>x!==null&&(typeof x==='object'||typeof x==='string'));}else if(key==='nodes'){if(value&&typeof value==='object'&&!Array.isArray(value))state.nodes=Object.fromEntries(Object.entries(value).filter(([k,v])=>/^[0-9a-f-]{36}$/i.test(k)&&Number.isFinite(v?.x)&&Number.isFinite(v?.y)));}else if(typeof value==='string'||value===null)state[key]=value;}
 for(const key of Object.keys(state.settings)){if(!Object.hasOwn(raw.settings||{},key))continue;const v=raw.settings[key],home=homePrefs.setting(key,v);if(home!==undefined)state.settings[key]=home;else if(Array.isArray(state.settings[key])&&Array.isArray(v))state.settings[key]=v.filter(x=>typeof x==='string');else if(typeof state.settings[key]==='boolean'&&typeof v==='boolean')state.settings[key]=v;else if(key==='performance'&&wb.MODES.includes(v))state.settings[key]=v;}
 if(raw.settings?.pinned&&!raw.settings?.sidebarMode)state.settings.sidebarMode='pinned';state.workspaces=state.workspaces.filter(x=>typeof x==='string'&&x.length>0&&x.length<=40);if(!state.workspaces.length)state.workspaces=defaults.workspaces;if(!state.workspaces.includes(state.workspace))state.workspace=state.workspaces[0];
 const tabIds=new Set();state.tabs=state.tabs.filter(t=>t&&typeof t==='object'&&typeof t.id==='string'&&/^[0-9a-f-]{36}$/i.test(t.id)&&!tabIds.has(t.id)&&tabIds.add(t.id)&&!t.privateMode&&(!t.url||m.isWebURL(t.url))).map(t=>({...t,workspace:state.workspaces.includes(t.workspace)?t.workspace:state.workspace,title:typeof t.title==='string'?t.title.slice(0,200):'New tab',favicon:m.safeStoredFavicon(t.favicon),serviceSession:browserAccounts.tabSession(t.serviceSession)}));if(!m.THEMES.includes(state.theme))state.theme='Matcha';if(!state.tabs.some(t=>t.id===state.active))state.active=null;
 for(const key of ['history','bookmarks','archived','closed'])state[key]=state[key].filter(x=>x&&typeof x==='object'&&m.isWebURL(x.url)&&!x.privateMode).map(x=>({...x,title:typeof x.title==='string'?x.title:x.url}));
 for(const key of ['canvas','reading','clips','radar','vault','credentials','watchlist','automations','snapshots'])state[key]=state[key].filter(x=>x&&typeof x==='object'&&!Array.isArray(x));state.snapshots=state.snapshots.filter(x=>Array.isArray(x.tabs));state.automations=state.automations.filter(x=>Array.isArray(x.urls));state.watchlist=state.watchlist.filter(x=>Array.isArray(x.prices));state.isolatedWorkspaces=state.isolatedWorkspaces.filter(x=>state.workspaces.includes(x));
}

function publish(){if(!win||win.isDestroyed())return;const data=publicState();for(const wc of [win.webContents,side?.webContents])if(wc&&!wc.isDestroyed())wc.send('elsewhere:state',data);persist();}
function publicState(){const tab=current();const v=tab&&views.get(tab.id);return {...state,practiceQueue:practiceQueue?.view(),browserTools:browserTools?.view(),profileNotice,vault:state.vault.map(({id,title,time})=>({id,title,time})),vaultAvailable:safeStorage.isEncryptionAvailable(),credentials:state.credentials.map(({id,origin,username})=>({id,origin,username})),extensions:session.fromPartition('persist:elsewhere').extensions.getAllExtensions().map(x=>({id:x.id,name:x.name,version:x.version})),version:app.getVersion(),splitIds:splitIds.filter(id=>state.tabs.some(t=>t.id===id)),downloads:[...downloads.values()].map(x=>x.info).slice(-100).reverse(),tabRuntime:state.tabs.filter(t=>!t.privateMode).map(t=>({id:t.id,loaded:views.has(t.id),muted:views.get(t.id)?.webContents.isAudioMuted()||false,audible:views.get(t.id)?.webContents.isCurrentlyAudible()||false})),features:[...m.FEATURES,...m.EXTRA_TOOLS],shieldStatus:shields.status,shieldSite:shieldModule.host(tab?.url),vpnProfiles,vpnMessage,featureGroups:m.FEATURE_GROUPS,themes:m.THEMES,activePanel,expanded,splash,nav:{back:v?.webContents.navigationHistory.canGoBack()||false,forward:v?.webContents.navigationHistory.canGoForward()||false},network:Object.entries(os.networkInterfaces()).flatMap(([name,arr])=>arr.filter(a=>!a.internal).map(a=>({name,address:a.address,family:a.family}))),metrics:app.getAppMetrics().map(p=>({type:p.type,pid:p.pid,memory:p.memory?.workingSetSize||0,cpu:p.cpu?.percentCPUUsage||0})),requests:tab?requests.get(tab.id)||{total:0,thirdParty:0,domains:{}}:{total:0,thirdParty:0,domains:{}}};}
function current(){return state.tabs.find(t=>t.id===state.active);}
function secureSession(s){
 if(secured.has(s))return;secured.add(s);
 // Chromium's user-initiated HTML fullscreen stays available, automatic fullscreen remains denied.
 const isActiveWebTab=wc=>!!wc&&!wc.isDestroyed()&&!splash&&!activePanel&&views.get(state.active)?.webContents.id===wc.id;
 s.setPermissionCheckHandler((wc,permission,requestingOrigin,details)=>m.allowsFullscreenPermission(permission,details?.requestingUrl||requestingOrigin,isActiveWebTab(wc)));
 s.setPermissionRequestHandler((wc,permission,cb,details)=>cb(m.allowsFullscreenPermission(permission,details?.requestingUrl||(details?.isMainFrame!==false&&wc?.getURL()),isActiveWebTab(wc))));
 s.on('will-download',(e,item,wc)=>{if(!wc||wc.isDestroyed()){e.preventDefault();return;}item.setSaveDialogOptions({title:'Save download'});
 const source=state.tabs.find(t=>views.get(t.id)?.webContents===wc);
 if(!source||source.privateMode)return;
 const id=require('node:crypto').randomUUID(),info={id,name:item.getFilename().slice(0,200),received:0,total:item.getTotalBytes(),status:'progressing',paused:false,canResume:false};
 const update=(_event,status)=>{info.status=status;info.received=item.getReceivedBytes();info.total=item.getTotalBytes();info.paused=item.isPaused();info.canResume=item.canResume();clearTimeout(downloadTimer);downloadTimer=setTimeout(publish,250);};
 downloads.set(id,{item,info});for(const [key,entry] of downloads){if(downloads.size<=100)break;if(!entry.item)downloads.delete(key);}
 item.on('updated',update);item.once('done',(_e,status)=>{update(_e,status);downloads.get(id).item=null;publish();});publish();
 });
 s.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(details,cb)=>{
  let cancel=false;
  try{
   const id=[...views].find(([,v])=>v.webContents.id===details.webContentsId)?.[0];
   const tab=state.tabs.find(t=>t.id===id);
   if(tab){cancel=shields.shouldBlock(state.settings,tab.url,details);
    if(!tab.privateMode){const r=requests.get(id)||{total:0,thirdParty:0,blocked:0,domains:{}};r.total++;if(cancel)r.blocked=(r.blocked||0)+1;
     const domain=shieldModule.host(details.url),host=shieldModule.host(tab.url);
     if(domain&&host&&domain!==host&&!domain.endsWith('.'+host)){r.thirdParty++;if(Object.keys(r.domains).length<100||Object.hasOwn(r.domains,domain))r.domains[domain]=(Object.hasOwn(r.domains,domain)?r.domains[domain]:0)+1;}
     requests.set(id,r);
    }
   }else{
    const floating=[...floatWindows].find(w=>!w.isDestroyed()&&w.webContents.id===details.webContentsId);
    if(floating)cancel=shields.shouldBlock(state.settings,floating.webContents.getURL(),details);
   }
  }catch(error){console.warn('Shield request check failed:',error.message);}
  cb({cancel});
 });
}
function safeWebContents(wc,{onNew=()=>{}}={}){wc.setWindowOpenHandler(({url})=>{if(m.isWebURL(url))onNew(url);return {action:'deny'};});wc.on('will-navigate',(e,url)=>{if(!m.isWebURL(url))e.preventDefault();});wc.on('will-redirect',(e,url)=>{if(!m.isWebURL(url))e.preventDefault();});wc.on('will-attach-webview',e=>e.preventDefault());}
async function fetchIcon(s,url){
 const response=await s.fetch(url,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(4000)});
 if(!response.ok||!response.body)return null;
 const size=Number(response.headers.get('content-length'));
 if(size>m.MAX_FAVICON_BYTES){await response.body.cancel();return null;}
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>m.MAX_FAVICON_BYTES){await reader.cancel();return null;}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 return m.faviconData(Buffer.concat(chunks));
}
async function updateFavicon(tab,s,icons=[]){
 if(!m.isWebURL(tab.url))return;
 const page=tab.url,token=Symbol();faviconJobs.set(tab.id,token);
 const candidates=[...new Set([...icons.filter(v=>m.safeStoredFavicon(v)||m.sameOriginIcon(page,v)),new URL('/favicon.ico',page).href])].slice(0,4);
 for(const candidate of candidates){
  try{
   const data=m.safeStoredFavicon(candidate)||await fetchIcon(s,candidate);
   if(faviconJobs.get(tab.id)!==token||tab.url!==page||!state.tabs.includes(tab))return;
   if(data){if(tab.favicon!==data){tab.favicon=data;publish();}return;}
  }catch{if(faviconJobs.get(tab.id)!==token)return;}
 }
}
function partition(tab){if(tab.privateMode)return 'private-'+tab.id;if(tab.serviceSession?.separate&&browserAccounts.validService(tab.serviceSession.id))return browserAccounts.servicePartition(tab.serviceSession.id,true,tab.serviceSession.slot);if(tab.isolated)return 'persist:elsewhere-space-'+require('node:crypto').createHash('sha256').update(tab.workspace).digest('hex').slice(0,24);return 'persist:elsewhere';}
function hidePreview(){previewOrigin='';clearTimeout(previewTimer);previewTimer=null;previewOwner=null;if(preview){try{win?.contentView.removeChildView(preview);preview.webContents.close();}catch{}preview=null;}}
function showPreview(tab,raw,title='',point=null,live=false){
 if(!win||win.isDestroyed()||activePanel||tab.privateMode||state.active!==tab.id||htmlFullscreen||!m.isWebURL(raw))return;hidePreview();const url=new URL(raw);
 const [w,h]=win.getContentSize(),winBounds=win.getContentBounds(),size={width:Math.min(410,w-90),height:live?Math.min(310,h-80):132};const pt=point||screen.getCursorScreenPoint();
 const x=Math.max(8,Math.min(w-size.width-8,pt.x-winBounds.x+22)),y=Math.max(TOP,Math.min(h-size.height-8,pt.y-winBounds.y+22));
 // A compact, local destination card on hover. Explicit context-menu preview may load the page in an isolated no-script view.
 const opts={...safePreferences,javascript:false,session:session.fromPartition('elsewhere-link-preview')};
 const v=new WebContentsView({webPreferences:opts});preview=v;previewOwner=tab.id;v.setBounds({x,y,...size});v.setBackgroundColor('#202730');win.contentView.addChildView(v);const wc=v.webContents;
 if(!secured.has(opts.session)){secured.add(opts.session);opts.session.setPermissionRequestHandler((_w,_p,cb)=>cb(false));opts.session.setPermissionCheckHandler(()=>false);opts.session.on('will-download',e=>e.preventDefault());opts.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(details,cb)=>cb({cancel:!security.previewRequest(details.url,previewOrigin,details.method)}));}opts.session.clearStorageData({storages:['cookies','localstorage','indexdb']}).catch(()=>{});wc.setWindowOpenHandler(()=>({action:'deny'}));
 wc.on('will-navigate',e=>e.preventDefault());wc.on('will-redirect',e=>e.preventDefault());wc.on('context-menu',e=>e.preventDefault());
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const html='<meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><body style="margin:0;padding:15px;background:#202730;color:#f4f6fa;font:14px Segoe UI,sans-serif;border:1px solid #687787;border-radius:12px;overflow:hidden"><div style="font-size:11px;color:#a8dbd3;letter-spacing:1px">LINK PREVIEW · '+(url.protocol==='https:'?'HTTPS':'HTTP')+'</div><h3 style="margin:8px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(title||url.hostname)+'</h3><div style="color:#b8c3cf;overflow-wrap:anywhere;max-height:45px;overflow:hidden">'+esc(url.href.slice(0,500))+'</div></body>';
 if(live&&security.previewURL(url.href)){previewOrigin=url.origin;wc.setZoomFactor(.55);wc.loadURL(url.href).catch(()=>{if(preview===v)wc.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html)).catch(()=>{});});}
 else wc.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html)).catch(()=>{});setTimeout(()=>{if(preview===v)hidePreview();},live?12000:6000);
}
function attachView(tab){if(views.has(tab.id))return views.get(tab.id);const s=session.fromPartition(partition(tab));secureSession(s);const view=new WebContentsView({webPreferences:{...safePreferences,session:s,disableHtmlFullscreenWindowResize:true}});views.set(tab.id,view);const wc=view.webContents;wc.backgroundThrottling=state.settings.performance!=='Maximum Performance';safeWebContents(wc,{onNew:url=>openTab(url,tab.privateMode,tab.privateMode?null:tab.id,tab.privateMode?null:tab.serviceSession)});
 wc.on('update-target-url',(_e,url)=>{hidePreview();if(!state.settings.hoverPreview||tab.privateMode||state.active!==tab.id||activePanel||!m.isWebURL(url))return;previewTimer=setTimeout(()=>showPreview(tab,url,'',null,state.settings.liveHoverPreview===true),650);});
 wc.on('context-menu',(_e,p)=>{hidePreview();if(m.isWebURL(p.linkURL)){const b=win.getContentBounds(),vb=view.getBounds(),point={x:b.x+vb.x+p.x,y:b.y+vb.y+p.y};Menu.buildFromTemplate([{label:'Open link in new tab',click:()=>openTab(p.linkURL,tab.privateMode)},{label:'Copy link address',click:()=>clipboard.writeText(p.linkURL)},...(!tab.privateMode?[{label:'Preview link',click:()=>showPreview(tab,p.linkURL,p.linkText,point,true)}]:[])]).popup({window:win});}else if(p.isEditable||p.selectionText)Menu.buildFromTemplate([{role:'copy'},{role:'paste'},{role:'selectAll'}]).popup({window:win});});
 wc.on('render-process-gone',()=>{if(views.get(tab.id)!==view)return;try{win?.contentView.removeChildView(view);}catch{}mountedViews.delete(view);views.delete(tab.id);if(mounted===view)mounted=null;tab.error='Page process ended. Select Reload to restore it.';if(state.active===tab.id)activePanel='home';try{wc.close();}catch{}layout();publish();});wc.on('did-start-navigation',hidePreview);wc.on('before-input-event',(_e,i)=>{if(i.key==='Escape')hidePreview();});
 wc.on('focus',()=>{if(!activePanel&&splitIds.includes(tab.id)&&state.active!==tab.id){state.active=tab.id;publish();}});
 wc.on('before-input-event',(event,input)=>{if(input.type==='keyDown'&&input.control&&input.code==='Space'){event.preventDefault();panel('spotlight');win.webContents.focus();}if(input.type==='keyDown'&&input.control&&input.shift&&input.key.toLowerCase()==='t'){event.preventDefault();reopen();}});
 wc.on('enter-html-full-screen',()=>{if(state.active!==tab.id||!win||activePanel)return;htmlFullscreen={id:tab.id,previousFullscreen:win.isFullScreen()};setImmediate(()=>{if(htmlFullscreen?.id===tab.id&&win&&!win.isDestroyed()){win.setFullScreen(true);layout();}});});
 wc.on('leave-html-full-screen',()=>{if(htmlFullscreen?.id===tab.id)leaveHTMLFullscreen();});
 wc.on('before-input-event',(event,input)=>{if(input.type==='keyDown'&&input.key==='Escape'&&htmlFullscreen?.id===tab.id){wc.executeJavaScript('document.fullscreenElement && document.exitFullscreen()').catch(()=>leaveHTMLFullscreen());}});
wc.on('did-start-navigation',(_e,url,_inPlace,isMain)=>{if(isMain&&m.isWebURL(url)){if(!m.sameOriginIcon(tab.url,url)){tab.favicon=null;}faviconJobs.delete(tab.id);tab.url=url;requests.delete(tab.id);publish();}});wc.on('did-navigate',(_e,url)=>{tab.url=url;m.recordVisit(state,tab);publish();});wc.on('did-navigate-in-page',(_e,url,isMain)=>{if(isMain){tab.url=url;m.recordVisit(state,tab);publish();}});wc.on('page-title-updated',(_e,title)=>{tab.title=title.slice(0,200);if(!tab.privateMode){let h=state.history.find(x=>x.url===tab.url);if(h)h.title=tab.title;}publish();});wc.on('page-favicon-updated',(_e,icons)=>{updateFavicon(tab,s,Array.isArray(icons)?icons:[]).catch(()=>{});});wc.on('did-fail-load',(_e,code,description,url,isMain)=>{if(isMain&&code!==-3){tab.error=description;publish();}});wc.on('did-finish-load',()=>{delete tab.error;publish();if(!tab.favicon&&!faviconJobs.has(tab.id))updateFavicon(tab,s).catch(()=>{});});if(tab.url)wc.loadURL(tab.url).catch(()=>{});return view;}
function leaveHTMLFullscreen(){
 if(!htmlFullscreen)return;const was=htmlFullscreen.previousFullscreen;htmlFullscreen=null;
 if(win&&!win.isDestroyed()){if(!was)win.setFullScreen(false);layout();}
}
function layout(){if(!win||win.isDestroyed()||!side)return;hidePreview();const [w,h]=win.getContentSize(),tab=current(),right=state.settings.sidebarSide==='right',reserved=state.settings.sidebarMode==='pinned'?(state.settings.sidebarWidth||EXPANDED):WIDTH;
 splitIds=splitIds.filter(id=>state.tabs.some(t=>t.id===id&&m.isWebURL(t.url)&&!t.privateMode));
 const pageFullscreen=!!htmlFullscreen&&htmlFullscreen.id===state.active;
 const tiles=!splash&&!activePanel&&tab?.url?(pageFullscreen?[tab]:splitIds.includes(tab.id)&&splitIds.length>1?splitIds.map(id=>state.tabs.find(t=>t.id===id)):[tab]):[];
 const next=tiles.map(t=>attachView(t));const changed=next.length!==mountedViews.size||next.some(v=>!mountedViews.has(v));
 if(changed){if(sidebarMounted){win.contentView.removeChildView(side);sidebarMounted=false;}for(const v of mountedViews){try{win.contentView.removeChildView(v);}catch{}}mountedViews=new Set(next);for(const v of next)win.contentView.addChildView(v);}
 mounted=views.get(state.active)||null;
 const cols=next.length>1?2:1,rows=next.length>2?2:1;
 next.forEach((v,i)=>{const x=(right?0:reserved)+Math.floor((i%cols)*(w-reserved)/cols),y=TOP+Math.floor(Math.floor(i/cols)*(h-TOP)/rows);v.setBounds(pageFullscreen?{x:0,y:0,width:Math.max(1,w),height:Math.max(1,h)}:{x,y,width:Math.max(1,Math.floor((w-reserved)/cols)),height:Math.max(1,Math.floor((h-TOP)/rows))});});
 if(pageFullscreen||splash){if(sidebarMounted){win.contentView.removeChildView(side);sidebarMounted=false;}return;}
 if(!sidebarMounted){win.contentView.addChildView(side);sidebarMounted=true;}const sideWidth=expanded?(state.settings.sidebarWidth||EXPANDED):WIDTH;side.setBounds({x:right?w-sideWidth:0,y:TOP,width:sideWidth,height:Math.max(1,h-TOP)});
}
function select(id){const tab=state.tabs.find(t=>t.id===id);if(!tab)return;if(htmlFullscreen&&htmlFullscreen.id!==id)leaveHTMLFullscreen();if(!splitIds.includes(id))splitIds=[];state.active=id;tab.lastUsed=Date.now();state.workspace=tab.workspace;activePanel=tab.url?null:'home';layout();publish();}
function openTab(url=null,priv=false,parent=null,serviceSession=null){const tab=m.newTab(url,state.workspace,priv);if(!priv&&parent)tab.parent=parent;if(!priv&&serviceSession)tab.serviceSession=browserAccounts.tabSession(serviceSession);tab.isolated=!priv&&state.isolatedWorkspaces.includes(state.workspace);state.tabs.push(tab);select(tab.id);return tab;}
function reopen(){const t=state.closed.shift();if(t&&m.isWebURL(t.url)){if(state.workspaces.includes(t.workspace))state.workspace=t.workspace;const tab=openTab(t.url,false,null,t.serviceSession);tab.pinned=t.pinned;publish();}}
function navigate(value){const url=m.normalizeURL(value);if(!url)return;const tab=current()||openTab();if(!m.sameOriginIcon(tab.url,url)){tab.favicon=null;}faviconJobs.delete(tab.id);tab.url=url;tab.title=url;delete tab.error;activePanel=null;const prior=views.get(tab.id);const v=attachView(tab);layout();if(prior)v.webContents.loadURL(url).catch(()=>{});publish();}
function closeTab(id){const closing=state.tabs.find(t=>t.id===id);if(closing&&!closing.privateMode&&m.isWebURL(closing.url)&&closing.workspace===state.workspace){state.snapshots=wb.add(state.snapshots,m.snapshot(state,'Auto · before closing '+closing.title),50);}if(htmlFullscreen?.id===id)leaveHTMLFullscreen();const index=state.tabs.findIndex(t=>t.id===id);if(index<0)return;const tab=state.tabs[index],v=views.get(id);const saved=wb.savedTab(tab);if(saved)state.closed=wb.add(state.closed,saved,50);splitIds=splitIds.filter(x=>x!==id);if(v){if(mountedViews.has(v)){try{win.contentView.removeChildView(v);}catch{}mountedViews.delete(v);}if(v===mounted)mounted=null;v.webContents.close();views.delete(id);}requests.delete(id);faviconJobs.delete(id);delete state.nodes[id];state.tabs.splice(index,1);if(state.active===id){const next=state.tabs.find(t=>t.workspace===state.workspace);if(next)select(next.id);else openTab();}else {layout();publish();}}
function panel(name){if(!['home','bookmarks','history','downloads','settings','customization','accounts','practice',...m.FEATURES.map(f=>f[0]),...m.EXTRA_TOOLS.map(f=>f[0])].includes(name))return;activePanel=name;layout();publish();}
function floating(){const tab=current();if(!tab||!m.isWebURL(tab.url))return;const s=session.fromPartition(tab.privateMode?'private-float-'+tab.id:partition(tab));secureSession(s);const f=new BrowserWindow({width:700,height:470,alwaysOnTop:true,autoHideMenuBar:true,webPreferences:{...safePreferences,session:s}});floatWindows.add(f);safeWebContents(f.webContents);f.loadURL(tab.url).catch(()=>{});f.on('closed',()=>floatWindows.delete(f));}
function cleanText(v,max=100){return String(v??'').trim().slice(0,max);}
function listURLs(v){return Array.isArray(v)?v.slice(0,20).map(m.normalizeURL).filter(Boolean):[];}
function identityFile(){return path.join(app.getPath('userData'),'device-identity.enc');}
function getIdentity(){try{if(!safeStorage.isEncryptionAvailable())return null;const x=JSON.parse(safeStorage.decryptString(fs.readFileSync(identityFile())));return ['host','guest'].includes(x.role)&&/^EWD2\.[A-Za-z0-9_-]{43}$/.test(x.code)?x:null;}catch{return null;}}
function saveIdentity(x){if(!safeStorage.isEncryptionAvailable())throw Error('System encryption unavailable');if(!['host','guest'].includes(x?.role)||!/^EWD2\.[A-Za-z0-9_-]{43}$/.test(x.code))throw Error('Invalid identity');profile.atomic(identityFile(),safeStorage.encryptString(JSON.stringify({role:x.role,code:x.code,clip:x.clip===true})));}
async function handle(action,d){
 if(/^practice/.test(action)){if(!practiceQueue)throw Error('Practice queue is not ready.');return practiceQueue.handle(action,d);}
 if(/^(account|service)/.test(action)){if(!browserTools)throw Error('Browser accounts are not ready.');return browserTools.handle(action,d);}
 switch(action){
 case 'splashDone':splash=false;layout();publish();break;
 case 'expandManual':expanded=true;layout();publish();break;
 case 'hover':expanded=state.settings.sidebarMode==='pinned'||(state.settings.sidebarMode!=='compact'&&(!!d||state.settings.pinned));layout();publish();break;
 case 'pin':state.settings.pinned=!state.settings.pinned;state.settings.sidebarMode=state.settings.pinned?'pinned':'hover';expanded=state.settings.pinned;layout();publish();break;
 case 'new':openTab();break;
 case 'identityGet':return getIdentity();
 case 'identitySave':saveIdentity(d);break;
 case 'identityForget':clipAllowed=false;try{fs.unlinkSync(identityFile());}catch(e){if(e.code!=='ENOENT')throw e;}clipBaseline=null;break;
 case 'clipConsent':clipAllowed=d===true;clipBaseline=clipboard.readText();return clipAllowed;
 case 'clipBaseline':if(clipAllowed)clipBaseline=clipboard.readText();break;
 case 'clipPoll':{if(!clipAllowed)return null;const value=clipboard.readText();const changed=value!==clipBaseline;clipBaseline=value;if(!changed||current()?.privateMode)return null;return require('./ecosystem.js').clipText(value);}
 case 'clipReceive':{if(!clipAllowed||current()?.privateMode)break;const v=require('./ecosystem.js').clipText(d);if(v){clipBaseline=v;clipboard.writeText(v);}break;}
 case 'deviceOpen':if(require('./ecosystem.js').link(d))openTab(d.url);break;
 case 'deviceMerge':{const next=require('./ecosystem.js').mergeBookmarks(state.bookmarks,d);if(next.length!==state.bookmarks.length){state.bookmarks=next;publish();}break;}
 case 'private':openTab(null,true);break;
 case 'select':select(d);break;case 'close':closeTab(d);break;case 'navigate':navigate(d);break;
 case 'panel':panel(d);if(d==='vpn'){vpnProfiles=await vpn.profiles();vpnMessage=vpnProfiles.length?'':'No configured user VPN profiles found. Configure one in Windows Settings.';publish();}break;
 case 'back':case 'forward':case 'reload':{let v=views.get(state.active);if(!v&&action==='reload'&&current()?.url){activePanel=null;v=attachView(current());layout();publish();break;}if(!v)break;const n=v.webContents.navigationHistory;if(action==='back'&&n.canGoBack())n.goBack();if(action==='forward'&&n.canGoForward())n.goForward();if(action==='reload')v.webContents.reload();break;}
 case 'workspace':if(state.workspaces.includes(d)){state.workspace=d;const t=state.tabs.find(t=>t.workspace===d);t?select(t.id):openTab();}break;
 case 'workspaceAdd':{const name=cleanText(d,40);if(name&&!state.workspaces.includes(name)&&state.workspaces.length<20){state.workspaces.push(name);state.workspace=name;openTab();}break;}
 case 'bookmark':{const t=current();if(t&&!t.privateMode&&m.isWebURL(t.url)&&!state.bookmarks.some(b=>b.url===t.url))state.bookmarks.push({url:t.url,title:t.title});publish();break;}
 case 'unbookmark':state.bookmarks=state.bookmarks.filter(b=>b.url!==d);publish();break;
 case 'theme':if(m.THEMES.includes(d)){state.theme=d;publish();}break;
 case 'setting':if(['startup','sound'].includes(d?.key)){state.settings[d.key]=!!d.value;publish();}else{const value=homePrefs.setting(d?.key,d?.value);if(value!==undefined){state.settings[d.key]=value;if(d.key==='sidebarMode'){state.settings.pinned=value==='pinned';expanded=state.settings.pinned;}layout();publish();}}break;
 case 'restoreClosed':{const i=state.closed.findIndex(x=>x.id===d);if(i>=0){const t=state.closed.splice(i,1)[0];if(m.isWebURL(t.url)){if(state.workspaces.includes(t.workspace))state.workspace=t.workspace;const opened=openTab(t.url);opened.pinned=t.pinned;publish();}}break;}
 case 'dismissClosed':state.closed=state.closed.filter(t=>t.id!==d);publish();break;
 case 'snapshot':state.snapshots.unshift(m.snapshot(state,d));state.snapshots=state.snapshots.slice(0,50);publish();break;
 case 'restore':{const snap=state.snapshots.find(x=>x.id===d);if(snap){for(const item of snap.tabs){const t=openTab(m.isWebURL(item.url)?item.url:null,false,null,item.serviceSession);t.pinned=!!item.pinned;}publish();}break;}
 case 'node':{if(state.tabs.some(t=>t.id===d?.id&&!t.privateMode)&&Number.isFinite(d.x)&&Number.isFinite(d.y)){state.nodes[d.id]={x:Math.max(0,Math.min(1500,d.x)),y:Math.max(0,Math.min(1000,d.y))};persist();}break;}
 case 'performance':if(wb.MODES.includes(d)){state.settings.performance=d;for(const [id,v] of views)v.webContents.backgroundThrottling=d!=='Maximum Performance';publish();}break;
 case 'discard':{const t=state.tabs.find(x=>x.id===d);const v=views.get(d);if(t&&v&&d!==state.active&&!splitIds.includes(d)&&!t.pinned&&!v.webContents.isCurrentlyAudible()&&!v.webContents.isLoading()){v.webContents.close();views.delete(d);publish();}break;}
 case 'float':floating();break;
 case 'watch':{const url=m.normalizeURL(d?.url);const price=Number(d?.price);if(url&&Number.isFinite(price)&&price>=0){const old=state.watchlist.find(x=>x.url===url);if(old)old.prices.push({price,time:Date.now()});else state.watchlist.push({url,title:cleanText(d.title)||url,prices:[{price,time:Date.now()}]});publish();}break;}
 case 'automationSave':{const urls=listURLs(d?.urls);if(urls.length){state.automations.push({id:require('node:crypto').randomUUID(),name:cleanText(d.name)||'Open websites',urls});publish();}break;}
 case 'automationRun':{const a=state.automations.find(x=>x.id===d);if(a)for(const url of a.urls)openTab(url);break;}
 case 'clearHistory':state.history=[];state.reading=[];requests.clear();publish();break;
 case 'shieldToggle':state.settings.shields=state.settings.shields===false;publish();break;
 case 'shieldSite':{const h=shieldModule.host(current()?.url);if(h){const ex=Array.isArray(state.settings.shieldExceptions)?state.settings.shieldExceptions:[];state.settings.shieldExceptions=ex.includes(h)?ex.filter(x=>x!==h):[...ex,h];publish();}break;}
 case 'vpnRefresh':vpnProfiles=await vpn.profiles();vpnMessage=vpnProfiles.length?'':'No configured user VPN profiles found. Configure one in Windows Settings.';publish();break;
 case 'vpnSettings':if(process.platform==='win32')await shell.openExternal('ms-settings:network-vpn');break;
 case 'vpnConnect':case 'vpnDisconnect':{
  const name=typeof d==='string'?d:'';if(!vpn.validProfile(name)||!vpnProfiles.some(p=>p.name===name))break;
  const dis=action==='vpnDisconnect';const choice=await dialog.showMessageBox(win,{type:'question',buttons:['Cancel',dis?'Disconnect':'Connect'],defaultId:0,cancelId:0,message:(dis?'Disconnect from ':'Connect to ')+name+'?',detail:'This changes the Windows system VPN connection and may affect other applications. Elsewhere does not provide a VPN server.'});
  if(choice.response!==1)break;
  try{await vpn.connect(name,dis);vpnMessage=dis?'Windows VPN disconnected.':'Windows VPN connection requested.';}catch(e){vpnMessage=e.message;}
  vpnProfiles=await vpn.profiles();publish();break;}
 case 'pinTab':{const t=state.tabs.find(t=>t.id===d&&!t.privateMode);if(t){t.pinned=!t.pinned;publish();}break;}
 case 'reopen':reopen();break;
 case 'archiveTab':{const t=state.tabs.find(t=>t.id===d);const saved=wb.savedTab(t);if(saved&&!t.pinned){state.archived=wb.add(state.archived,saved);closeTab(t.id);}break;}
 case 'restoreArchived':{const t=state.archived.find(t=>t.id===d);if(t&&m.isWebURL(t.url)){if(state.workspaces.includes(t.workspace))state.workspace=t.workspace;openTab(t.url,false,null,t.serviceSession);state.archived=state.archived.filter(x=>x.id!==d);publish();}break;}
 case 'saveNote':{const x=wb.record({title:d?.title,text:d?.text,url:d?.url});if(x){state.canvas=wb.add(state.canvas,x);publish();}break;}
 case 'savePage':{const t=current();if(!t||t.privateMode||!m.isWebURL(t.url))break;const v=views.get(t.id);if(!v)break;const origin=t.url;
  const body=await v.webContents.executeJavaScript("(()=>{const node=document.querySelector('article,main,[role=main]')||document.body;return (node?.innerText||'').slice(0,24000)})()",false).catch(()=>null);
  if(t.url!==origin||!state.tabs.includes(t))break;
  const x=wb.record({title:t.title,url:origin,text:body});if(x){state.reading=wb.add(state.reading.filter(x=>x.url!==origin),x);publish();}break;}
 case 'deleteRecord':{if(['canvas','reading','clips'].includes(d?.list)){state[d.list]=state[d.list].filter(x=>x.id!==d.id);publish();}break;}
 case 'clipSave':{const x=wb.record({title:'Clipboard text',text:clipboard.readText().slice(0,wb.MAX_TEXT)});if(x){state.clips=wb.add(state.clips,x,50);publish();}break;}
 case 'copyText':if(typeof d==='string'&&d.length<=wb.MAX_TEXT)clipboard.writeText(d);break;
 case 'splitSet':{if(!Array.isArray(d))break;const ids=[...new Set(d)].filter(id=>state.tabs.some(t=>t.id===id&&t.workspace===state.workspace&&!t.privateMode&&m.isWebURL(t.url))).slice(0,4);if(ids.length>=2){splitIds=ids;state.active=ids[0];activePanel=null;layout();publish();}break;}
 case 'splitClear':splitIds=[];layout();publish();break;
 case 'saveCapsule':{const cap=wb.capsule(state.tabs.filter(t=>t.workspace===state.workspace),state.workspace);const r=await dialog.showSaveDialog(win,{defaultPath:'elsewhere-capsule.json',filters:[{name:'Elsewhere capsule',extensions:['json']}]});if(!r.canceled&&r.filePath)await fs.promises.writeFile(r.filePath,JSON.stringify(cap,null,2),'utf8');break;}
 case 'importCapsule':{const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Elsewhere capsule',extensions:['json']}]});if(r.canceled||!r.filePaths[0])break;const file=r.filePaths[0];if((await fs.promises.stat(file)).size>500000)throw Error('Capsule too large');const cap=wb.readCapsule(await fs.promises.readFile(file,'utf8'));if(!cap.tabs.length)break;const c=await dialog.showMessageBox(win,{type:'question',buttons:['Cancel','Import'],cancelId:0,defaultId:0,message:'Import '+cap.tabs.length+' tabs into the current workspace?'});if(c.response===1){for(const item of cap.tabs){const tab=m.newTab(item.url,state.workspace);tab.title=item.title||item.url;tab.pinned=item.pinned;tab.isolated=state.isolatedWorkspaces.includes(state.workspace);state.tabs.push(tab);}publish();}break;}
 case 'isolateSpace':{if(state.workspaces.includes(d)){state.isolatedWorkspaces=state.isolatedWorkspaces.includes(d)?state.isolatedWorkspaces.filter(x=>x!==d):[...state.isolatedWorkspaces,d];publish();}break;}
 case 'toolToggle':{if([...m.FEATURES,...m.EXTRA_TOOLS].some(f=>f[0]===d)&&!['modules','spotlight'].includes(d)){const h=state.settings.hiddenTools;state.settings.hiddenTools=h.includes(d)?h.filter(x=>x!==d):[...h,d];publish();}break;}
 case 'downloadAction':{const e=downloads.get(d?.id),i=e?.item;if(!i)break;if(d.action==='pause'&&e.info.status==='progressing'){i.pause();e.info.paused=true;e.info.canResume=i.canResume();}if(d.action==='resume'&&i.canResume()){i.resume();e.info.paused=false;}if(d.action==='cancel')i.cancel();publish();break;}
 case 'mediaMute':{const t=state.tabs.find(t=>t.id===d&&!t.privateMode),v=t&&views.get(t.id);if(v){v.webContents.setAudioMuted(!v.webContents.isAudioMuted());publish();}break;}
 case 'radarCheck':{const t=current(),v=t&&views.get(t.id);if(!t||t.privateMode||!v||!m.isWebURL(t.url))break;const origin=t.url;const body=await v.webContents.executeJavaScript("(()=>{const node=document.querySelector('article,main,[role=main]')||document.body;return (node?.innerText||'').slice(0,24000)})()",false).catch(()=>null);if(typeof body!=='string'||!body.trim()||t.url!==origin||!state.tabs.includes(t))break;
 const hash=require('node:crypto').createHash('sha256').update(body).digest('hex'),old=state.radar.find(x=>x.url===origin);state.radar=wb.add(state.radar.filter(x=>x.url!==origin),{url:origin,title:t.title,hash,time:Date.now(),status:!old?'Baseline saved':old.hash===hash?'Unchanged':'Text changed'});publish();break;}

 case 'vaultSave':{if(!safeStorage.isEncryptionAvailable())throw Error('OS encryption unavailable');const title=wb.trim(d?.title,100),value=wb.trim(d?.text,8000);if(!title||!value)break;state.vault=wb.add(state.vault,{id:require('node:crypto').randomUUID(),title,time:Date.now(),cipher:safeStorage.encryptString(value).toString('base64')},50);publish();break;}
 case 'vaultReveal':{if(!safeStorage.isEncryptionAvailable())throw Error('OS encryption unavailable');const v=state.vault.find(x=>x.id===d);if(!v)throw Error('Note not found');return {text:safeStorage.decryptString(Buffer.from(v.cipher,'base64'))};}
 case 'vaultDelete':state.vault=state.vault.filter(x=>x.id!==d);publish();break;
 case 'migrationImport':{const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Bookmark HTML',extensions:['html','htm']}]});if(r.canceled||!r.filePaths[0])break;const file=r.filePaths[0];if((await fs.promises.stat(file)).size>4000000)throw Error('File is too large');const links=ms.parseBookmarks(await fs.promises.readFile(file,'utf8'));const c=await dialog.showMessageBox(win,{type:'question',buttons:['Cancel','Import'],cancelId:0,defaultId:0,message:'Import '+links.length+' bookmarks? Existing bookmarks are preserved.'});if(c.response===1){state.bookmarks=ms.links([...state.bookmarks,...links],500);publish();}break;}
 case 'extensionLoad':{const r=await dialog.showOpenDialog(win,{properties:['openDirectory']});if(r.canceled||!r.filePaths[0])break;const dir=r.filePaths[0],file=path.join(dir,'manifest.json');if((await fs.promises.stat(file)).size>1000000)throw Error('Invalid manifest');const man=JSON.parse(await fs.promises.readFile(file,'utf8'));if(![2,3].includes(man.manifest_version)||typeof man.name!=='string')throw Error('Invalid extension manifest');const permissions=[...(Array.isArray(man.permissions)?man.permissions:[]),...(Array.isArray(man.host_permissions)?man.host_permissions:[]),...(Array.isArray(man.content_scripts)?man.content_scripts.flatMap(x=>Array.isArray(x.matches)?x.matches:[]):[])].filter(x=>typeof x==='string').slice(0,50).join(', ');
 const c=await dialog.showMessageBox(win,{type:'warning',buttons:['Cancel','Load trusted extension'],cancelId:0,defaultId:0,message:'Load '+man.name.slice(0,100)+'?',detail:'Unpacked code can inspect or modify websites within granted permissions. Only load code from trusted sources. Declared access (may not be exhaustive): '+(permissions||'None listed')+'. This session only.'});if(c.response===1){await session.fromPartition('persist:elsewhere').extensions.loadExtension(dir,{allowFileAccess:false});publish();}break;}
 case 'extensionRemove':{const ext=session.fromPartition('persist:elsewhere').extensions;if(ext.getExtension(d)){ext.removeExtension(d);publish();}break;}
 case 'credentialSave':{if(!safeStorage.isEncryptionAvailable())throw Error('OS encryption unavailable');const url=wb.url(d?.url),username=wb.trim(d?.username,200),password=typeof d?.password==='string'?d.password.slice(0,1000):'';if(!url||!url.startsWith('https:')||!username||!password)throw Error('Use an HTTPS site, username and password.');const origin=new URL(url).origin;state.credentials=wb.add(state.credentials.filter(c=>c.origin!==origin||c.username!==username),{id:require('node:crypto').randomUUID(),origin,username,cipher:safeStorage.encryptString(password).toString('base64')},100);publish();break;}
 case 'credentialCopy':{if(!safeStorage.isEncryptionAvailable())throw Error('OS encryption unavailable');const x=state.credentials.find(c=>c.id===d);if(!x)throw Error('Credential not found');const currentTab=current();if(currentTab?.privateMode||!wb.url(currentTab?.url)||new URL(currentTab.url).origin!==x.origin)throw Error('Select a matching HTTPS website first.');const pw=safeStorage.decryptString(Buffer.from(x.cipher,'base64'));clipBaseline=pw;clipboard.writeText(pw);setTimeout(()=>{if(clipboard.readText()===pw)clipboard.clear();},30000);break;}
 case 'credentialRemove':state.credentials=state.credentials.filter(x=>x.id!==d);publish();break;
 case 'handoffExport':{const data=ms.seal(ms.bundle(state),d);const r=await dialog.showSaveDialog(win,{defaultPath:'elsewhere-handoff.ewsync',filters:[{name:'Encrypted Elsewhere handoff',extensions:['ewsync']}]});if(!r.canceled&&r.filePath)await fs.promises.writeFile(r.filePath,data,'utf8');break;}
 case 'handoffImport':{const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Encrypted Elsewhere handoff',extensions:['ewsync']}]});if(r.canceled||!r.filePaths[0])break;const file=r.filePaths[0];if((await fs.promises.stat(file)).size>1000000)throw Error('Bundle too large');const data=ms.open(await fs.promises.readFile(file,'utf8'),d);const c=await dialog.showMessageBox(win,{type:'question',buttons:['Cancel','Merge'],cancelId:0,defaultId:0,message:'Merge '+data.tabs.length+' tabs and '+data.bookmarks.length+' bookmarks?',detail:'Existing tabs and bookmarks are preserved. Imported tabs do not load until selected.'});if(c.response===1){state.bookmarks=ms.links([...state.bookmarks,...data.bookmarks],500);const existing=new Set(state.tabs.filter(t=>!t.privateMode).map(t=>t.url));for(const x of data.tabs){if(existing.has(x.url))continue;const t=m.newTab(x.url,state.workspace);t.title=x.title;t.pinned=x.pinned;t.isolated=state.isolatedWorkspaces.includes(state.workspace);state.tabs.push(t);existing.add(x.url);}publish();}break;}
 case 'memoryRank':return {results:ms.rank(wb.trim(d,500),state.reading)};
 case 'releaseBudget':{const loaded=new Map([...views].map(([id,v])=>[id,{audible:v.webContents.isCurrentlyAudible(),loading:v.webContents.isLoading()}]));const ids=ms.releaseCandidates(state.tabs,loaded,state.active,splitIds,state.settings.performance);if(!ids.length)break;const c=await dialog.showMessageBox(win,{type:'warning',buttons:['Cancel','Release '+ids.length+' tabs'],cancelId:0,defaultId:0,message:'Release background tabs to meet the selected mode budget?',detail:'Unsaved forms or in-page state can be lost. Pinned, active, private, audible, loading and split tabs are excluded.'});if(c.response===1){for(const id of ids){const v=views.get(id);if(v&&!splitIds.includes(id)&&id!==state.active&&!v.webContents.isCurrentlyAudible()&&!v.webContents.isLoading()){v.webContents.close();views.delete(id);}}publish();}break;}
 case 'mediaPlayback':{const t=state.tabs.find(t=>t.id===d?.id&&!t.privateMode),v=t&&views.get(t.id);if(v&&['play','pause'].includes(d.action)){await v.webContents.executeJavaScript(d.action==='pause'?"document.querySelectorAll('audio,video').forEach(x=>x.pause())":"document.querySelectorAll('audio,video').forEach(x=>x.play().catch(()=>{}))",true).catch(()=>{});publish();}break;}
 case 'updatesOpen':await shell.openExternal('https://github.com/lk64665/elsewhere/releases');break;
 case 'roomFileSave':{const file=require('./rooms.js').message(d);if(file?.type!=='file')throw Error('Invalid room file');const r=await dialog.showSaveDialog(win,{defaultPath:file.name});if(!r.canceled&&r.filePath)await fs.promises.writeFile(r.filePath,Buffer.from(file.data,'base64'),{flag:'wx'});break;}
 case 'roomSharePlayback':{const t=current(),v=t&&views.get(t.id);if(!t||t.privateMode||!v||!m.isWebURL(t.url))throw Error('Select the video tab first.');const value=await v.webContents.executeJavaScript("(()=>{const v=document.querySelector('video');return v?{time:v.currentTime,paused:v.paused}:null})()");if(!value)throw Error('No video found');return {type:'playback',url:t.url,...value};}
 case 'roomApplyPlayback':{const x=require('./rooms.js').message(d),t=current(),v=t&&views.get(t.id);if(x?.type!=='playback'||!t||t.privateMode||!v||t.url!==x.url)throw Error('Select the exact shared video page first.');await v.webContents.executeJavaScript("(async()=>{const v=document.querySelector('video');if(!v)throw Error('No video');v.currentTime="+JSON.stringify(x.time)+";"+(x.paused?"v.pause()":"await v.play()")+"})()",true);break;}
 case 'roomCopy':if(typeof d==='string'&&d.length<=100000&&(/^(EW1\.[A-Za-z0-9+/=]+|EW[RD]2\.[A-Za-z0-9_-]{43})$/.test(d)))clipboard.writeText(d);else throw Error('Invalid pairing code');break;
 case 'refresh':publish();break;
 case 'minimize':win.minimize();break;case 'maximize':win.isMaximized()?win.unmaximize():win.maximize();break;case 'quit':win.close();break;
 }return publicState();}
function register(wc,role){trusted.set(wc.id,role);wc.once('destroyed',()=>trusted.delete(wc.id));wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-navigate',e=>e.preventDefault());wc.on('will-frame-navigate',e=>e.preventDefault());wc.on('will-attach-webview',e=>e.preventDefault());}
app.whenReady().then(()=>{store=path.join(app.getPath('userData'),'elsewhere-data.json');restore();browserTools=accountController.createController({folder:app.getPath('userData'),safeStorage,openExternal:url=>shell.openExternal(url),openService:(id,url,separate,slot)=>{const t=openTab(url,false,null,{id,separate,slot});win?.focus();return t.id;},notify:(title,body,onClick)=>{if(Notification.isSupported()){const n=new Notification({title,body});n.on('click',onClick);n.show();return true;}return false;},publish,isActive:()=>!!win&&!win.isDestroyed()&&!smokeTest});practiceQueue=require('./leetcode-queue.cjs').createQueue({folder:app.getPath('userData'),isPrivate:()=>current()?.privateMode===true,publish,open:url=>{openTab(url,false,null,{id:'leetcode',...browserTools.serviceSession('leetcode')});win?.focus();},clipboard:code=>{clipboard.writeText(code);setTimeout(()=>{if(clipboard.readText()===code)clipboard.clear();},60000).unref();}});serviceTimer=setInterval(()=>browserTools.tick().catch(console.error),30000);serviceTimer.unref();const shellSession=session.fromPartition('elsewhere-ui');shellSession.setPermissionRequestHandler((_w,_permission,cb)=>cb(false));shellSession.setPermissionCheckHandler(()=>false);shellSession.on('will-download',e=>e.preventDefault());shields.load(path.join(baseDir,'../assets/filters')).then(()=>publish());splash=state.settings.startup;expanded=state.settings.pinned;win=new BrowserWindow({width:1360,height:900,minWidth:760,minHeight:480,frame:false,backgroundColor:'#101620',icon:path.join(baseDir,'../assets/icon.ico'),webPreferences:{...safePreferences,partition:'elsewhere-ui',preload:path.join(baseDir,'preload.cjs')}});win.setMenu(null);win.maximize();register(win.webContents,'main');side=new WebContentsView({webPreferences:{...safePreferences,partition:'elsewhere-ui',preload:path.join(baseDir,'preload.cjs')}});register(side.webContents,'sidebar');monitorChrome(win.webContents,'main');monitorChrome(side.webContents,'sidebar');win.loadFile(path.join(baseDir,'index.html')).catch(e=>{shellError='main load: '+e.message;console.error(shellError);});side.webContents.loadFile(path.join(baseDir,'index.html'),{query:{view:'sidebar'}}).catch(e=>{shellError='sidebar load: '+e.message;console.error(shellError);});win.on('resize',layout);win.on('enter-full-screen',layout);win.on('leave-full-screen',()=>{if(htmlFullscreen){const v=views.get(htmlFullscreen.id);htmlFullscreen=null;v?.webContents.executeJavaScript('document.fullscreenElement && document.exitFullscreen()').catch(()=>{});}layout();});win.on('closed',()=>{for(const v of views.values())if(!v.webContents.isDestroyed())v.webContents.close();if(side&&!side.webContents.isDestroyed())side.webContents.close();win=null;});if(!current())openTab();else activePanel=current().url?null:'home';layout();publish();setTimeout(()=>{if(splash&&win){splash=false;layout();publish();}},5500);if(smokeTest)runSmoke();}).catch(error=>{console.error('Elsewhere startup failed:',error);if(smokeTest)app.exit(1);else dialog.showErrorBox('Elsewhere startup failed',String(error.message||error));});
ipcMain.handle('elsewhere:state',e=>{if(!security.authorize(e,trusted,path.join(baseDir,'index.html')))throw Error('untrusted sender');return publicState();});ipcMain.handle('elsewhere:action',(e,a,d)=>{if(!security.authorize(e,trusted,path.join(baseDir,'index.html'))||!security.ipcPayload(a,d))throw Error('Invalid or untrusted request');if(trusted.get(e.sender.id)==='sidebar'&&/^(identity|clip|credential|vault|device|account|service|practice)/.test(a))throw Error('Use the main browser panel for sensitive actions');return handle(a,d);});
app.on('before-quit',()=>{clearInterval(serviceTimer);if(state&&profileStore){clearTimeout(saveTimer);profileStore.save(m.persistentState(state));}});
app.on('window-all-closed',()=>app.quit());
