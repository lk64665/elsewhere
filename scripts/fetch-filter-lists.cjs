'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const dir=path.resolve(__dirname,'../assets/filters');
async function run(){
 await fs.mkdir(dir,{recursive:true});
 for(const name of ['easylist.txt','easyprivacy.txt']){
  const dest=path.join(dir,name);
  try{
   const r=await fetch('https://easylist.to/easylist/'+name,{redirect:'error',signal:AbortSignal.timeout(25000)});
   if(!r.ok)throw Error('HTTP '+r.status);
   const text=await r.text();
   if(text.length<10000||text.length>15_000_000)throw Error('invalid size');
   await fs.writeFile(dest,text);console.log('Bundled '+name+' ('+text.length+' chars)');
  }catch(e){console.warn('Filter list unavailable; baseline protection remains available: '+name+' '+e.message);}
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
