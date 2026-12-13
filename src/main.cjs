'use strict';
const {app,BrowserWindow,WebContentsView,ipcMain,session,dialog,shell,nativeTheme}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const m=require('./model.cjs');
let win,side,state,store,activePanel='home',expanded=false,splash=true,saveTimer,mounted=null,sidebarMounted=false;
const views=new Map(),requests=new Map(),floatWindows=new Set(),secured=new WeakSet();
const trusted=new Set();
const WIDTH=60,EXPANDED=258,TOP=54;
const safePreferences={nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true};
const baseDir=__dirname;
function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{fs.writeFileSync(store+'.tmp',JSON.stringify(m.persistentState(state),null,2));fs.renameSync(store+'.tmp',store);}catch(e){console.error('Local save failed',e.message);}},100);}
function restore(){let raw;try{raw=JSON.parse(fs.readFileSync(store,'utf8'));}catch{};state={...m.defaults(),...raw,settings:{...m.defaults().settings,...raw?.settings}};state.tabs=Array.isArray(state.tabs)?state.tabs.filter(t=>!t.privateMode && (!t.url||m.isWebURL(t.url))):[];if(!m.THEMES.includes(state.theme))state.theme='Matcha';if(!state.tabs.some(t=>t.id===state.active))state.active=null;}
function publish(){if(!win||win.isDestroyed())return;const data=publicState();for(const wc of [win.webContents,side?.webContents])if(wc&&!wc.isDestroyed())wc.send('elsewhere:state',data);persist();}
function publicState(){const tab=current();const v=tab&&views.get(tab.id);return {...state,features:m.FEATURES,themes:m.THEMES,activePanel,expanded,splash,nav:{back:v?.webContents.navigationHistory.canGoBack()||false,forward:v?.webContents.navigationHistory.canGoForward()||false},network:Object.entries(os.networkInterfaces()).flatMap(([name,arr])=>arr.filter(a=>!a.internal).map(a=>({name,address:a.address,family:a.family}))),metrics:app.getAppMetrics().map(p=>({type:p.type,pid:p.pid,memory:p.memory?.workingSetSize||0,cpu:p.cpu?.percentCPUUsage||0})),requests:tab?requests.get(tab.id)||{total:0,thirdParty:0,domains:{}}:{total:0,thirdParty:0,domains:{}}};}
function current(){return state.tabs.find(t=>t.id===state.active);}
function secureSession(s){if(secured.has(s))return;secured.add(s);s.setPermissionCheckHandler(()=>false);s.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));s.on('will-download',(e,item,wc)=>{if(!wc||wc.isDestroyed()){e.preventDefault();return;}item.setSaveDialogOptions({title:'Save download'});});s.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(details,cb)=>{const tab=[...views].find(([,v])=>v.webContents.id===details.webContentsId)?.[0];if(tab){const t=state.tabs.find(x=>x.id===tab);if(t&&!t.privateMode){const record=requests.get(tab)||{total:0,thirdParty:0,domains:{}};try {const domain=new URL(details.url).hostname;const host=new URL(t.url||details.url).hostname;record.total++;if(domain!==host&&!domain.endsWith('.'+host)){record.thirdParty++;if(Object.keys(record.domains).length<100||Object.hasOwn(record.domains,domain))record.domains[domain]=(Object.hasOwn(record.domains,domain)?record.domains[domain]:0)+1;}}catch{}requests.set(tab,record);}}cb({cancel:false});});}
function safeWebContents(wc,{onNew=()=>{}}={}){wc.setWindowOpenHandler(({url})=>{if(m.isWebURL(url))onNew(url);return {action:'deny'};});wc.on('will-navigate',(e,url)=>{if(!m.isWebURL(url))e.preventDefault();});wc.on('will-redirect',(e,url)=>{if(!m.isWebURL(url))e.preventDefault();});}
function attachView(tab){if(views.has(tab.id))return views.get(tab.id);const s=session.fromPartition(tab.privateMode?'private-'+tab.id:'persist:elsewhere');secureSession(s);const view=new WebContentsView({webPreferences:{...safePreferences,session:s}});views.set(tab.id,view);const wc=view.webContents;safeWebContents(wc,{onNew:url=>openTab(url,tab.privateMode)});wc.on('did-start-navigation',(_e,url,_inPlace,isMain)=>{if(isMain&&m.isWebURL(url)){tab.url=url;requests.delete(tab.id);publish();}});wc.on('did-navigate',(_e,url)=>{tab.url=url;m.recordVisit(state,tab);publish();});wc.on('did-navigate-in-page',(_e,url,isMain)=>{if(isMain){tab.url=url;m.recordVisit(state,tab);publish();}});wc.on('page-title-updated',(_e,title)=>{tab.title=title.slice(0,200);if(!tab.privateMode){let h=state.history.find(x=>x.url===tab.url);if(h)h.title=tab.title;}publish();});wc.on('page-favicon-updated',(_e,icons)=>{tab.favicon=icons.find(m.isWebURL)||null;publish();});wc.on('did-fail-load',(_e,code,description,url,isMain)=>{if(isMain&&code!==-3){tab.error=description;publish();}});wc.on('did-finish-load',()=>{delete tab.error;publish();});if(tab.url)wc.loadURL(tab.url).catch(()=>{});return view;}
function layout(){if(!win||win.isDestroyed()||!side)return;const [w,h]=win.getContentSize();const tab=current();const next=!splash&&!activePanel&&tab?.url?attachView(tab):null;
 if(next!==mounted){if(sidebarMounted){win.contentView.removeChildView(side);sidebarMounted=false;}if(mounted){try{win.contentView.removeChildView(mounted);}catch{}}mounted=next;if(mounted)win.contentView.addChildView(mounted);}
 if(mounted)mounted.setBounds({x:WIDTH,y:TOP,width:Math.max(1,w-WIDTH),height:Math.max(1,h-TOP)});
 if(splash&&sidebarMounted){win.contentView.removeChildView(side);sidebarMounted=false;}
 if(!splash){if(!sidebarMounted){win.contentView.addChildView(side);sidebarMounted=true;}side.setBounds({x:0,y:TOP,width:expanded?EXPANDED:WIDTH,height:Math.max(1,h-TOP)});}
}
function select(id){const tab=state.tabs.find(t=>t.id===id);if(!tab)return;state.active=id;state.workspace=tab.workspace;activePanel=tab.url?null:'home';layout();publish();}
function openTab(url=null,priv=false){const tab=m.newTab(url,state.workspace,priv);state.tabs.push(tab);select(tab.id);return tab;}
function navigate(value){const url=m.normalizeURL(value);if(!url)return;const tab=current()||openTab();tab.url=url;tab.title=url;delete tab.error;activePanel=null;const prior=views.get(tab.id);const v=attachView(tab);layout();if(prior)v.webContents.loadURL(url).catch(()=>{});publish();}
function closeTab(id){const index=state.tabs.findIndex(t=>t.id===id);if(index<0)return;const tab=state.tabs[index],v=views.get(id);if(v){if(v===mounted){try{win.contentView.removeChildView(v);}catch{}mounted=null;}v.webContents.close();views.delete(id);}requests.delete(id);delete state.nodes[id];state.tabs.splice(index,1);if(state.active===id){const next=state.tabs.find(t=>t.workspace===state.workspace);if(next)select(next.id);else openTab();}else publish();}
function panel(name){if(!['home','bookmarks','history','downloads','settings',...m.FEATURES.map(f=>f[0])].includes(name))return;activePanel=name;layout();publish();}
function floating(){const tab=current();if(!tab||!m.isWebURL(tab.url))return;const s=session.fromPartition(tab.privateMode?'private-float-'+tab.id:'persist:elsewhere');secureSession(s);const f=new BrowserWindow({width:700,height:470,alwaysOnTop:true,autoHideMenuBar:true,webPreferences:{...safePreferences,session:s}});floatWindows.add(f);safeWebContents(f.webContents);f.loadURL(tab.url).catch(()=>{});f.on('closed',()=>floatWindows.delete(f));}
function cleanText(v,max=100){return String(v??'').trim().slice(0,max);}
function listURLs(v){return Array.isArray(v)?v.slice(0,20).map(m.normalizeURL).filter(Boolean):[];}
async function handle(action,d){switch(action){
 case 'splashDone':splash=false;layout();publish();break;
 case 'hover':expanded=!!d||state.settings.pinned;layout();publish();break;
 case 'pin':state.settings.pinned=!state.settings.pinned;expanded=state.settings.pinned;layout();publish();break;
 case 'new':openTab();break;
 case 'private':openTab(null,true);break;
 case 'select':select(d);break;case 'close':closeTab(d);break;case 'navigate':navigate(d);break;
 case 'panel':panel(d);break;
 case 'back':case 'forward':case 'reload':{const v=views.get(state.active);if(!v)break;const n=v.webContents.navigationHistory;if(action==='back'&&n.canGoBack())n.goBack();if(action==='forward'&&n.canGoForward())n.goForward();if(action==='reload')v.webContents.reload();break;}
 case 'workspace':if(state.workspaces.includes(d)){state.workspace=d;const t=state.tabs.find(t=>t.workspace===d);t?select(t.id):openTab();}break;
 case 'workspaceAdd':{const name=cleanText(d,40);if(name&&!state.workspaces.includes(name)&&state.workspaces.length<20){state.workspaces.push(name);state.workspace=name;openTab();}break;}
 case 'bookmark':{const t=current();if(t&&!t.privateMode&&m.isWebURL(t.url)&&!state.bookmarks.some(b=>b.url===t.url))state.bookmarks.push({url:t.url,title:t.title});publish();break;}
 case 'unbookmark':state.bookmarks=state.bookmarks.filter(b=>b.url!==d);publish();break;
 case 'theme':if(m.THEMES.includes(d)){state.theme=d;publish();}break;
 case 'setting':if(['startup','sound'].includes(d?.key)){state.settings[d.key]=!!d.value;publish();}break;
 case 'snapshot':state.snapshots.unshift(m.snapshot(state,d));state.snapshots=state.snapshots.slice(0,50);publish();break;
 case 'restore':{const snap=state.snapshots.find(x=>x.id===d);if(snap){for(const item of snap.tabs)openTab(m.isWebURL(item.url)?item.url:null);}break;}
 case 'node':{if(state.tabs.some(t=>t.id===d?.id&&!t.privateMode)&&Number.isFinite(d.x)&&Number.isFinite(d.y)){state.nodes[d.id]={x:Math.max(0,Math.min(1500,d.x)),y:Math.max(0,Math.min(1000,d.y))};persist();}break;}
 case 'performance':if(['Normal','Gaming','Study','Battery Saver','Maximum Performance'].includes(d)){state.settings.performance=d;for(const [id,v] of views)v.webContents.backgroundThrottling=true;publish();}break;
 case 'discard':{const t=state.tabs.find(x=>x.id===d);const v=views.get(d);if(t&&v&&d!==state.active&&!v.webContents.isCurrentlyAudible()&&!v.webContents.isLoading()){v.webContents.close();views.delete(d);publish();}break;}
 case 'float':floating();break;
 case 'watch':{const url=m.normalizeURL(d?.url);const price=Number(d?.price);if(url&&Number.isFinite(price)&&price>=0){const old=state.watchlist.find(x=>x.url===url);if(old)old.prices.push({price,time:Date.now()});else state.watchlist.push({url,title:cleanText(d.title)||url,prices:[{price,time:Date.now()}]});publish();}break;}
 case 'automationSave':{const urls=listURLs(d?.urls);if(urls.length){state.automations.push({id:require('node:crypto').randomUUID(),name:cleanText(d.name)||'Open websites',urls});publish();}break;}
 case 'automationRun':{const a=state.automations.find(x=>x.id===d);if(a)for(const url of a.urls)openTab(url);break;}
 case 'clearHistory':state.history=[];requests.clear();publish();break;
 case 'refresh':publish();break;
 case 'minimize':win.minimize();break;case 'maximize':win.isMaximized()?win.unmaximize():win.maximize();break;case 'quit':win.close();break;
 }return publicState();}
function register(wc){trusted.add(wc.id);wc.once('destroyed',()=>trusted.delete(wc.id));wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-navigate',e=>e.preventDefault());}
app.whenReady().then(()=>{store=path.join(app.getPath('userData'),'elsewhere-data.json');restore();splash=state.settings.startup;expanded=state.settings.pinned;win=new BrowserWindow({width:1360,height:900,minWidth:760,minHeight:480,frame:false,backgroundColor:'#101620',icon:path.join(baseDir,'../assets/icon.ico'),webPreferences:{...safePreferences,preload:path.join(baseDir,'preload.cjs')}});win.setMenu(null);register(win.webContents);side=new WebContentsView({webPreferences:{...safePreferences,preload:path.join(baseDir,'preload.cjs')}});register(side.webContents);win.loadFile(path.join(baseDir,'index.html'));side.webContents.loadFile(path.join(baseDir,'index.html'),{query:{view:'sidebar'}});win.on('resize',layout);win.on('closed',()=>{for(const v of views.values())if(!v.webContents.isDestroyed())v.webContents.close();if(side&&!side.webContents.isDestroyed())side.webContents.close();win=null;});if(!current())openTab();else activePanel=current().url?null:'home';layout();publish();setTimeout(()=>{if(splash&&win){splash=false;layout();publish();}},5500);});
ipcMain.handle('elsewhere:state',e=>{if(!trusted.has(e.sender.id))throw Error('untrusted sender');return publicState();});ipcMain.handle('elsewhere:action',(e,a,d)=>{if(!trusted.has(e.sender.id))throw Error('untrusted sender');return handle(a,d);});
app.on('before-quit',()=>{if(state&&store){clearTimeout(saveTimer);try{fs.writeFileSync(store+'.tmp',JSON.stringify(m.persistentState(state),null,2));fs.renameSync(store+'.tmp',store);}catch{}}});
app.on('window-all-closed',()=>app.quit());
