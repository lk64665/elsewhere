'use strict';
const {isWebURL}=require('./model.cjs');
const DEFAULTS=Object.freeze({sidebarSide:'left',sidebarWidth:258,sidebarMode:'hover',density:'comfortable',homeShortcuts:true,homeRecent:true,homeNews:true,hoverPreview:true,liveHoverPreview:false,accent:''});
function setting(key,value){
 if(key==='sidebarSide'&&['left','right'].includes(value))return value;
 if(key==='sidebarWidth'&&[220,258,300,340].includes(value))return value;
 if(key==='sidebarMode'&&['hover','pinned','compact'].includes(value))return value;
 if(key==='density'&&['comfortable','compact'].includes(value))return value;
 if(['homeShortcuts','homeRecent','homeNews','hoverPreview','liveHoverPreview'].includes(key)&&typeof value==='boolean')return value;
 if(key==='accent'&&typeof value==='string'&&(/^[#][0-9a-f]{6}$/i.test(value)||value===''))return value;
 return undefined;
}
function closedRows(rows,max=8){const seen=new Set();return (Array.isArray(rows)?rows:[]).filter(x=>x&&!x.privateMode&&isWebURL(x.url)&&!seen.has(x.url)&&seen.add(x.url)).slice(0,max);}
module.exports={DEFAULTS,setting,closedRows};
