'use strict';
const {randomUUID}=require('node:crypto');
const MAX_TEXT=24000,MAX_RECORDS=120;
const MODES=['Normal','Gaming','Study','Battery Saver','Maximum Performance','Developer','Minimal','Social'];
const TOOLS=[
 ['spotlight','Elsewhere Spotlight','Find tabs, history, notes, files and actions','prototype'],
 ['archive','Ghost Tabs','Archive and restore tabs; recently closed tabs','prototype'],
 ['canvas','Web Canvas','Collect links and notes locally','prototype'],
 ['reader','Reader Studio','Save and read selected page text offline','prototype'],
 ['downloads','Download Studio','Live downloads, pause and resume if supported','prototype'],
 ['split','Adaptive Split View','Tile up to four current tabs','prototype'],
 ['media','Universal Media Hub','Inspect and pause audible tabs','prototype'],
 ['capsules','Session Capsules','Portable URL-only workspace backups','prototype'],
 ['clipboard','Smart Clipboard','Explicitly save text from clipboard','prototype'],
 ['profiles','Identity Spaces','Opt in to separate cookie partitions for new workspace tabs','prototype'],
 ['health','Browser Health','Tab and process diagnostics','prototype'],
 ['modules','Modular Browser','Hide optional tool entries','prototype'],
 ['radar','Web Radar','Compare explicitly captured page content','prototype'],
 ['preview','Link Preview','Open a URL in a temporary separate window','prototype'],
 ['dna','Tab DNA','Track links opened from other tabs','prototype'],
 ['vault','Digital Vault','OS-encrypted local text notes','prototype'],
 ['shortcuts','Web Shortcuts','Keyboard shortcut reference','prototype'],
 ['extensions','Extension Lab','Review and load local unpacked extensions','prototype'],
 ['migration','Smart Import','Import bookmark HTML from another browser','prototype'],
 ['credentials','Password Vault','OS-encrypted site credentials, manual copy','prototype'],
 ['ecosystem','Device Link','Live encrypted Windows and Android continuity','prototype'],
 ['handoff','Encrypted Device Handoff','Transfer URLs and bookmarks with a passphrase','prototype'],
 ['updates','Update Center','Review verified manual builds','prototype'],
 ['smartmemory','Memory Search','Rank saved webpage text by keyword relevance','prototype']
];
const trim=(v,n=200)=>typeof v==='string'?v.trim().slice(0,n):'';
function url(v){try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&u.href.length<=4096?u.href:null;}catch{return null;}}
function record(v){if(!v||typeof v!=='object')return null;const text=trim(v.text,MAX_TEXT),link=url(v.url),title=trim(v.title)||link||'Note';if(!text&&!link)return null;return {id:randomUUID(),title,url:link,text,time:Date.now()};}
function savedTab(t){if(!t||t.privateMode||!url(t.url))return null;return {id:randomUUID(),url:url(t.url),title:trim(t.title)||t.url,workspace:trim(t.workspace,40),time:Date.now(),pinned:!!t.pinned};}
function capsule(tabs,label){return {format:'elsewhere-capsule',version:1,name:trim(label,100)||'Workspace',tabs:tabs.map(savedTab).filter(Boolean).slice(0,100).map(({url,title,pinned})=>({url,title,pinned}))};}
function readCapsule(raw){if(typeof raw!=='string'||raw.length>500000)throw Error('Capsule too large');const data=JSON.parse(raw);if(data.format!=='elsewhere-capsule'||data.version!==1||!Array.isArray(data.tabs)||data.tabs.length>100)throw Error('Invalid capsule');return {name:trim(data.name,40)||'Imported workspace',tabs:data.tabs.map(t=>({url:url(t?.url),title:trim(t?.title),pinned:!!t?.pinned})).filter(t=>t.url)};}
function queryMatches(q,...values){const terms=trim(q,500).toLowerCase().split(/\s+/).filter(Boolean);return terms.every(term=>values.join(' ').toLowerCase().includes(term));}
function duplicates(tabs){const groups=new Map();for(const t of tabs){if(!t.privateMode&&url(t.url)){const key=t.workspace+'\n'+t.url;groups.set(key,[...(groups.get(key)||[]),t]);}}return [...groups.values()].filter(g=>g.length>1);}
function groupByHost(tabs){const groups=new Map();for(const t of tabs){if(!t.privateMode&&url(t.url)){const key=new URL(t.url).hostname;groups.set(key,[...(groups.get(key)||[]),t]);}}return [...groups.entries()];}
function add(list,value,max=MAX_RECORDS){return [value,...(Array.isArray(list)?list:[])].slice(0,max);}
module.exports={MAX_TEXT,MAX_RECORDS,MODES,TOOLS,trim,url,record,savedTab,capsule,readCapsule,queryMatches,duplicates,groupByHost,add};
