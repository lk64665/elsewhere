'use strict';
const fs=require('node:fs'),path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {atomic}=require('./profile.cjs');
const MAX_CODE=32768, MAX_ROWS=100;
const LANGUAGES=Object.freeze({cpp:'C++',c:'C',python3:'Python 3',java:'Java',javascript:'JavaScript',typescript:'TypeScript',mysql:'MySQL'});

function problem(raw){
 if(typeof raw!=='string'||raw.length>600)return null;
 const inpt=raw.trim();
 let slug=inpt;
 if(/^https:\/\//i.test(inpt)){
  try{
   const u=new URL(inpt);
   if(!['leetcode.com','www.leetcode.com'].includes(u.hostname)||u.username||u.password||u.port)return null;
   slug=/^\/problems\/([a-z0-9][a-z0-9-]{0,119})(?:\/(?:description|submissions|editorial|solutions))?\/?$/.exec(u.pathname)?.[1]||'';
  }catch{return null;}
 }
 return /^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)?{slug,url:'https://leetcode.com/problems/'+slug+'/'}:null;
}
function check(d){
 const p=problem(d?.problem);
 if(!p||!Object.hasOwn(LANGUAGES,d?.language)||typeof d?.code!=='string'||!d.code.trim()||d.code.includes('\u0000')||Buffer.byteLength(d.code)>MAX_CODE)throw Error('Use a regular LeetCode problem URL, choose a language, and add your own code (up to 32 KiB).');
 return {...p,language:d.language,code:d.code,digest:createHash('sha256').update(d.code).digest('hex')};
}
function createQueue({folder,clock=Date.now,clipboard,open,isPrivate,publish}){
 const file=path.join(folder,'leetcode-practice-queue.json');
 let queue=[],issue='';
 try{
  const stats=fs.statSync(file);
  if(stats.size>MAX_ROWS*(MAX_CODE+2500))throw Error('file too large');
  const raw=JSON.parse(fs.readFileSync(file,'utf8'));
  if(!Array.isArray(raw)||raw.length>MAX_ROWS)throw Error('invalid queue');
  queue=raw.map(x=>{
   const q=check({problem:x.slug,language:x.language,code:x.code});
   if(typeof x.id!=='string'||!/^[-a-f0-9]{36}$/.test(x.id)||!Number.isSafeInteger(x.date)||!['ready','opened','submitted'].includes(x.status))throw Error('invalid row');
   return {...q,id:x.id,date:x.date,status:x.status};
  });
 }catch(err){if(err.code!=='ENOENT')issue='The existing queue could not be read. It was left untouched.';}
 function save(next){
  if(issue)throw Error(issue);
  atomic(file,Buffer.from(JSON.stringify(next)));queue=next;publish();
 }
 const view=()=>({issue,rows:queue.map(({id,slug,language,date,status})=>({id,slug,language,date,status})),languages:LANGUAGES});
 function handle(action,d){
  if(isPrivate())throw Error('Switch to a regular tab to use the practice queue.');
  if(action==='practiceSave'){
   const item=check(d);
   if(queue.some(x=>x.slug===item.slug&&x.language===item.language&&x.digest===item.digest))
    throw Error('This exact solution is already saved for that problem and language.');
   if(queue.length>=MAX_ROWS)throw Error('Queue full. Remove an old entry before saving.');
   save([{...item,id:randomUUID(),date:clock(),status:'ready'},...queue]);
   return;
  }
  const row=queue.find(x=>x.id===d);
  if(!row)throw Error('Solution not found.');
  if(action==='practiceRemove'){save(queue.filter(x=>x.id!==row.id));return;}
  if(action==='practiceMark'){
   if(row.status!=='opened')throw Error('Open the draft before marking it submitted.');
   save(queue.map(x=>x===row?{...row,status:'submitted'}:x));return;
  }
  if(action==='practiceCopyOpen'){
   if(row.status==='submitted')throw Error('This entry was already marked submitted. Create a new revision to try again.');
   open(row.url);
   clipboard(row.code);
   save(queue.map(x=>x===row?{...row,status:'opened'}:x));return;
  }
  throw Error('Unknown practice action.');
 }
 return {view,handle};
}
module.exports={problem,check,createQueue};
