'use strict';
const fs=require('node:fs'),path=require('node:path');
const BASELINE=['doubleclick.net','googlesyndication.com','googleadservices.com','adnxs.com','adservice.google.com','adsrvr.org','scorecardresearch.com','taboola.com','outbrain.com','criteo.com','criteo.net','rubiconproject.com','pubmatic.com','openx.net','moatads.com','quantserve.com','yieldmo.com','serving-sys.com','adsafeprotected.com','casalemedia.com'];
const TEST_RULE='||ads.elsewhere-test.invalid^';
function host(url){try{const u=new URL(url);return ['http:','https:'].includes(u.protocol)?u.hostname.toLowerCase():null;}catch{return null;}}
function hostMatches(a,b){return a===b||a.endsWith('.'+b);}
function exceptionFor(settings,page){const h=host(page);return !!h&&Array.isArray(settings.shieldExceptions)&&settings.shieldExceptions.includes(h);}
function eligible(settings,page,details){return settings.shields!==false&&host(page)&&host(details.url)&&!exceptionFor(settings,page)&&!['mainFrame','main_frame','document'].includes(details.resourceType);}
function baselineMatch(page,url){const target=host(url),source=host(page);return !!target&&!!source&&target!==source&&BASELINE.some(d=>hostMatches(target,d)&&!hostMatches(source,d));}
function electronType(input){return ({mainFrame:'main_frame',subFrame:'sub_frame',xhr:'xmlhttprequest',webSocket:'websocket',cspReport:'csp_report'})[input]||input||'other';}
function createShields(){
 let engine=null,Request=null,status='Basic protection';
 return {
  get status(){return status;},
  async load(dir){try{
    const lib=await import('@ghostery/adblocker');Request=lib.Request;
    let source=BASELINE.map(d=>'||'+d+'^$third-party').join('\n')+'\n'+TEST_RULE;
    let count=0;
    for(const name of ['easylist.txt','easyprivacy.txt']){try{const list=fs.readFileSync(path.join(dir,name),'utf8');if(list.length>10000){source+='\n'+list;count++;}}catch{}}
    engine=lib.FiltersEngine.parse(source);status=count===2?'EasyList + EasyPrivacy':count?'Community list + baseline':'Baseline rules';
  }catch(e){status='Basic protection (engine unavailable)';console.error('Shields engine:',e.message);}},
  shouldBlock(settings,page,details){
   if(!eligible(settings,page,details))return false;
   if(engine&&Request){try{return !!engine.match(Request.fromRawDetails({url:details.url,sourceUrl:page,type:electronType(details.resourceType)})).match;}catch{}}
   return baselineMatch(page,details.url);
  }
 };
}
module.exports={createShields,host,eligible,baselineMatch,exceptionFor,electronType};
