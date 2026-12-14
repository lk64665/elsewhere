'use strict';
const wb=require('./workbench.cjs');
const { randomUUID } = require('node:crypto');
const THEMES = ['Lavender','Ocean','Sakura','Matcha','Peach','Butter','Midnight','Cherry','Glacier','Lilac Blue','Rosewood','Graphite'];
const FEATURES = [
 ['universe','Tab Universe','Spatial workspace canvas','prototype'],
 ['timeline','Time Machine','Save and restore workspace snapshots','prototype'],
 ['memory','Browser Memory','Search titles and addresses locally','prototype'],
 ['rooms','Multiplayer Browsing','Direct two-person rooms','prototype'],
 ['performance','Performance Modes','Resource metrics and selectable policies','prototype'],
 ['theme','Living Interface','Colour themes and colour presets','prototype'],
 ['shopping','Smart Shopping','Manual watchlist and price log','prototype'],
 ['floating','Floating Websites','Open an always-on-top page','prototype'],
 ['privacy','Privacy Lens','Third-party request visibility','prototype'],
 ['automation','Browser Automations','Practice reminders, publishing worker triggers and saved links','prototype'],
 ['network','Network Compass','List connected network adapters','prototype']
];
function normalizeURL(value) {
  const input=String(value??'').trim();
  if(!input || input.length>4096) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(input) && !/^https?:/i.test(input)) return null;
  try {
    let url = new URL(/^https?:\/\//i.test(input)?input: /^[^\s/]+\.[^\s/]+(?:\/.*)?$/.test(input)?'https://'+input:'https://duckduckgo.com/?q='+encodeURIComponent(input));
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password) return null;
    return url.href;
  } catch{return null;}
}
function isWebURL(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}}
const MAX_FAVICON_BYTES=96*1024;
const EXTRA_TOOLS=[['shields','Ad & tracker blocker','Network filter protection','prototype'],['vpn','VPN','Windows VPN profile controls','prototype'],...wb.TOOLS];
const FEATURE_GROUPS=[
 ['workspace','Workspace & research',['universe','timeline','memory','canvas','reader','split']],
 ['collaboration','Connect',['ecosystem','rooms']],
 ['privacy','Performance & privacy',['performance','privacy','network','shields','vpn','health','media','vault','credentials','extensions']],
 ['appearance','Advanced tools',['floating','archive','capsules','profiles','migration','clipboard','dna','smartmemory','handoff','shortcuts','updates','modules']],
 ['shopping','Shopping & automation',['shopping','automation','downloads','radar']]
];
function faviconData(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length<8||bytes.length>MAX_FAVICON_BYTES)return null;
 let mime=null;
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))mime='image/png';
 else if(bytes[0]===0&&bytes[1]===0&&bytes[2]===1&&bytes[3]===0)mime='image/x-icon';
 else if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)mime='image/jpeg';
 else if(['GIF87a','GIF89a'].includes(bytes.subarray(0,6).toString()))mime='image/gif';
 else if(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP')mime='image/webp';
 return mime?'data:'+mime+';base64,'+bytes.toString('base64'):null;
}
function safeStoredFavicon(value){
 if(typeof value!=='string'||value.length>MAX_FAVICON_BYTES*1.4+100)return null;
 const match=/^data:image\/(?:png|x-icon|vnd\.microsoft\.icon|jpeg|gif|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(value);
 return match?faviconData(Buffer.from(match[1],'base64')):null;
}
function sameOriginIcon(page,icon){try{return isWebURL(page)&&isWebURL(icon)&&new URL(page).origin===new URL(icon).origin;}catch{return false;}}
function allowsFullscreenPermission(permission,requestingUrl,isActiveView){return permission==='fullscreen'&&isActiveView===true&&isWebURL(requestingUrl);}
function defaults(){return {theme:'Matcha',workspace:'Personal',workspaces:['Personal','Development','College'],tabs:[],history:[],bookmarks:[],snapshots:[],nodes:{},watchlist:[],automations:[],archived:[],closed:[],canvas:[],reading:[],clips:[],radar:[],vault:[],credentials:[],isolatedWorkspaces:[],settings:{startup:true,sound:true,performance:'Normal',pinned:false,shields:true,shieldExceptions:[],hiddenTools:[],autoRelease:false},active:null};}
function newTab(url=null,workspace='Personal',privateMode=false){return {id:randomUUID(),url,title:url||'New tab',workspace,privateMode,favicon:null,pinned:false};}
function recordVisit(state,tab,now=Date.now()){if(tab.privateMode||!isWebURL(tab.url))return;let old=state.history.find(x=>x.url===tab.url);if(old){old.title=tab.title;old.time=now;old.visits=(old.visits||1)+1;}else state.history.unshift({url:tab.url,title:tab.title,time:now,visits:1});state.history.sort((a,b)=>b.time-a.time);state.history=state.history.slice(0,1500);}
function searchMemory(state,query){const terms=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);return state.history.filter(x=>terms.every(t=>(x.title+' '+x.url).toLowerCase().includes(t))).slice(0,100);}
function snapshot(state,label){return {id:randomUUID(),label:String(label||'Workspace snapshot').slice(0,100),time:Date.now(),workspace:state.workspace,tabs:state.tabs.filter(t=>!t.privateMode&&t.workspace===state.workspace).map(t=>({url:t.url,title:t.title,pinned:!!t.pinned,...(t.serviceSession?{serviceSession:t.serviceSession}:{})}))};}
function persistentState(state){return {...state,tabs:state.tabs.filter(t=>!t.privateMode),active:state.tabs.some(t=>t.id===state.active&&!t.privateMode)?state.active:null};}
module.exports={allowsFullscreenPermission,THEMES,FEATURES,EXTRA_TOOLS,FEATURE_GROUPS,MAX_FAVICON_BYTES,faviconData,safeStoredFavicon,sameOriginIcon,normalizeURL,isWebURL,defaults,newTab,recordVisit,searchMemory,snapshot,persistentState};
