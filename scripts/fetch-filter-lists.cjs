'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),https=require('node:https');
const dir=path.resolve(__dirname,'../assets/filters');
const LIMIT=15_000_000;
function download(address,redirects=0){
 return new Promise((resolve,reject)=>{
  const url=new URL(address);
  if(url.protocol!=='https:'||url.hostname!=='easylist.to'||redirects>3){reject(Error('unexpected list URL or redirect'));return;}
  const req=https.get(url,{headers:{'User-Agent':'Elsewhere-filter-downloader/0.1','Accept':'text/plain','Accept-Encoding':'identity'}},res=>{
   if([301,302,303,307,308].includes(res.statusCode)&&res.headers.location){res.resume();download(new URL(res.headers.location,url).href,redirects+1).then(resolve,reject);return;}
   if(res.statusCode!==200){res.resume();reject(Error('HTTP '+res.statusCode));return;}
   const chunks=[];let n=0;
   res.on('error',reject);res.on('aborted',()=>reject(Error('download aborted')));
   res.on('data',chunk=>{n+=chunk.length;if(n>LIMIT){res.destroy(Error('size limit exceeded'));return;}chunks.push(chunk);});
   res.on('end',()=>{if(n<10000){reject(Error('invalid list size'));return;}resolve(Buffer.concat(chunks).toString('utf8'));});
  });
  req.setTimeout(25000,()=>req.destroy(Error('download timed out')));req.on('error',reject);
 });
}
async function run(){
 await fs.mkdir(dir,{recursive:true});
 for(const name of ['easylist.txt','easyprivacy.txt']){
  const dest=path.join(dir,name);
  try{const list=await download('https://easylist.to/easylist/'+name);await fs.writeFile(dest,list);console.log('Bundled '+name+' ('+list.length+' chars)');}
  catch(e){console.warn('Filter list unavailable; baseline protection remains available: '+name+' '+e.message);}
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
