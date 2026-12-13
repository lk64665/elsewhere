'use strict';
const { randomUUID } = require('node:crypto');
const THEMES = ['Lavender','Ocean','Sakura','Matcha','Peach','Butter','Midnight','Cherry','Glacier','Lilac Blue','Rosewood','Graphite'];
const FEATURES = [
 ['universe','Tab Universe','Spatial workspace canvas','prototype'],
 ['timeline','Time Machine','Save and restore workspace snapshots','prototype'],
 ['memory','Browser Memory','Search titles and addresses locally','prototype'],
 ['rooms','Multiplayer Browsing','Invite-only shared rooms','planned'],
 ['performance','Performance Modes','Resource metrics and selectable policies','prototype'],
 ['theme','Living Interface','Colour themes and colour presets','prototype'],
 ['shopping','Smart Shopping','Manual watchlist and price log','prototype'],
 ['floating','Floating Websites','Open an always-on-top page','prototype'],
 ['privacy','Privacy Lens','Third-party request visibility','prototype'],
 ['automation','Browser Automations','Save and launch lists of URLs','prototype'],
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
function defaults(){return {theme:'Matcha',workspace:'Personal',workspaces:['Personal','Development','College'],tabs:[],history:[],bookmarks:[],snapshots:[],nodes:{},watchlist:[],automations:[],settings:{startup:true,sound:true,performance:'Normal',pinned:false},active:null};}
function newTab(url=null,workspace='Personal',privateMode=false){return {id:randomUUID(),url,title:url||'New tab',workspace,privateMode,favicon:null};}
function recordVisit(state,tab,now=Date.now()){if(tab.privateMode||!isWebURL(tab.url))return;let old=state.history.find(x=>x.url===tab.url);if(old){old.title=tab.title;old.time=now;old.visits=(old.visits||1)+1;}else state.history.unshift({url:tab.url,title:tab.title,time:now,visits:1});state.history.sort((a,b)=>b.time-a.time);state.history=state.history.slice(0,1500);}
function searchMemory(state,query){const terms=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);return state.history.filter(x=>terms.every(t=>(x.title+' '+x.url).toLowerCase().includes(t))).slice(0,100);}
function snapshot(state,label){return {id:randomUUID(),label:String(label||'Workspace snapshot').slice(0,100),time:Date.now(),workspace:state.workspace,tabs:state.tabs.filter(t=>!t.privateMode&&t.workspace===state.workspace).map(t=>({url:t.url,title:t.title}))};}
function persistentState(state){return {...state,tabs:state.tabs.filter(t=>!t.privateMode),active:state.tabs.some(t=>t.id===state.active&&!t.privateMode)?state.active:null};}
module.exports={THEMES,FEATURES,normalizeURL,isWebURL,defaults,newTab,recordVisit,searchMemory,snapshot,persistentState};
