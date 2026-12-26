'use strict';
const https=require('node:https');
const dns=require('node:dns').promises;
const {BlockList}=require('node:net');
const {previewURL}=require('./security.cjs');
const {validService}=require('./browser-accounts.cjs');
const time=v=>typeof v==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
function day(now=new Date()){return [now.getFullYear(),now.getMonth()+1,now.getDate()].map((v,i)=>String(v).padStart(i?2:4,'0')).join('-');}
function due(setting,record,now=new Date()){
 if(!setting?.enabled||!time(setting.at)||record?.day===day(now))return false;
 return now.getHours()*60+now.getMinutes()>=Number(setting.at.slice(0,2))*60+Number(setting.at.slice(3));
}
const states=['reminded','accepted','failed','unknown'];
function clean(raw){
 const rows=Array.isArray(raw?.rows)?raw.rows.filter(x=>validService(x?.id)&&states.includes(x.status)&&/^\d{4}-\d\d-\d\d$/.test(x.day)&&Number.isSafeInteger(x.at)).slice(0,60).map(({id,status,day,at})=>({id,status,day,at})):[];
 const settings={};
 for(const id of ['leetcode','youtube','instagram']){
  const s=raw?.settings?.[id];
  settings[id]={enabled:time(s?.at)&&s.enabled===true,at:time(s?.at)?s.at:(id==='leetcode'?'17:00':'18:00')};
 }
 return {rows,settings};
}
function endpoint(value){const u=typeof value==='string'&&value.length<=1200?previewURL(value):null;return u&&!u.hash&&!u.search?u:null;}
const blocked4=new BlockList(),blocked6=new BlockList();
for(const pair of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.168.0.0',16],['198.18.0.0',15],['224.0.0.0',3]])blocked4.addSubnet(...pair,'ipv4');
for(const pair of [['::',96],['::ffff:0:0',96],['64:ff9b::',96],['100::',64],['fc00::',7],['fe80::',10],['ff00::',8]])blocked6.addSubnet(...pair,'ipv6');
async function dispatch(config,id,key,{lookup=dns.lookup,request=https.request}={}){
 const url=endpoint(config?.url);
 if(!url||!['youtube','instagram'].includes(id)||!/^[A-Za-z0-9._:-]{20,150}$/.test(key)||!/^\S{16,512}$/.test(config?.token||''))
  throw Error('Connect a trusted HTTPS publishing worker first.');
 const ips=await lookup(url.hostname,{all:true,verbatim:true});
 if(!ips.length||ips.some(x=>(x.family===6?blocked6.check(x.address,'ipv6'):blocked4.check(x.address,'ipv4'))))throw Error('Publishing endpoint must resolve to a public address.');
 const selected=ips[0],body=JSON.stringify({version:1,action:'run-approved-queue',platform:id,runId:key});
 return new Promise((resolve,reject)=>{
  const r=request(url,{method:'POST',lookup:(_name,options,cb)=>options?.all?cb(null,[selected]):cb(null,selected.address,selected.family),
   headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body),Authorization:'Bearer '+config.token,'Idempotency-Key':key}},res=>{
    res.resume();
    if(res.statusCode>=200&&res.statusCode<300)resolve('accepted');
    else if(res.statusCode>=400&&res.statusCode<500&&![408,409,429].includes(res.statusCode))resolve('failed');
    else resolve('unknown'); // including redirects; never forward the authorization
   });
  const deadline=setTimeout(()=>r.destroy(Error('Publishing worker timed out.')),15000);
  r.once('close',()=>clearTimeout(deadline));r.once('error',reject);r.end(body);
 });
}
module.exports={time,day,due,clean,endpoint,dispatch};
