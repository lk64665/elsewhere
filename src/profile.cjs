'use strict';
const fs=require('node:fs'),path=require('node:path');
const MAX=64*1024*1024;
function read(file){
 const st=fs.statSync(file);if(!st.isFile()||st.size>MAX)throw Error('Invalid profile size');
 const value=JSON.parse(fs.readFileSync(file,'utf8'));
 if(!value||typeof value!=='object'||Array.isArray(value)||!Array.isArray(value.tabs)||!Array.isArray(value.bookmarks)||!value.settings||typeof value.settings!=='object'||Array.isArray(value.settings))throw Error('Invalid profile structure');
 return value;
}
function atomic(file,body){const temp=file+'.tmp';let fd;try{fd=fs.openSync(temp,'w',0o600);fs.writeFileSync(fd,body);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(temp,file);}catch(e){if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(temp);}catch{}throw e;}}
function load(file){
 try{return {data:read(file),recovered:false,corrupt:false};}catch(e){
  const missing=e.code==='ENOENT';let backup=null;try{backup=read(file+'.bak');}catch{}
  if(!missing){const quarantine=file+'.corrupt-'+Date.now();try{fs.renameSync(file,quarantine);}catch{return {data:backup,recovered:!!backup,corrupt:true,readOnly:true};}}
  return {data:backup,recovered:!!backup,corrupt:!missing};
 }
}
function createStore(file,{now=Date.now,onError=()=>{}}={}){
 let lastBackup=0,readOnly=false;
 return {load(){const r=load(file);readOnly=!!r.readOnly;return r;},
 save(data){if(readOnly)return false;try{const body=JSON.stringify(data,null,2);if(Buffer.byteLength(body)>MAX)throw Error('Profile exceeds safe size');
  // Preserve the previous known-readable profile, never replace backup with corrupt input.
  if(now()-lastBackup>=30000||!fs.existsSync(file+'.bak')){try{read(file);atomic(file+'.bak',fs.readFileSync(file));lastBackup=now();}catch(e){if(e.code!=='ENOENT')onError('Backup not refreshed: '+e.message);}}
  atomic(file,body);return true;
 }catch(e){onError('Local save failed: '+e.message);return false;}}
 };
}
module.exports={read,load,atomic,createStore,MAX};
