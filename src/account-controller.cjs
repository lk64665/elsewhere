'use strict';
const accounts=require('./browser-accounts.cjs'), scheduler=require('./service-automation.cjs');
const fs=require('node:fs'), path=require('node:path'), {randomUUID}=require('node:crypto');
const {atomic}=require('./profile.cjs');

function createController({folder,safeStorage,openExternal,openService,notify,publish,isActive,now=()=>new Date()}){
 const secretFile=path.join(folder,'browser-connections.enc'), scheduleFile=path.join(folder,'service-schedules.json');
 const keychain=()=>safeStorage.isEncryptionAvailable()&&!(process.platform==='linux'&&safeStorage.getSelectedStorageBackend?.()==='basic_text');
 const read=(file,decode)=>{try{return decode(fs.readFileSync(file));}catch(e){if(e.code==='ENOENT')return {};throw e;}};
 let config={}, scheduled, issue='', connecting=false, available=true, secretsReadable=true;
 try{if(keychain())config=read(secretFile,b=>JSON.parse(safeStorage.decryptString(b)))||{};}catch{issue='Saved connections cannot be decrypted on this device.';secretsReadable=false;}
 try{const raw=read(scheduleFile,b=>JSON.parse(b.toString()));scheduled=scheduler.clean(raw);scheduled.install=/^[a-f0-9-]{36}$/.test(raw.install)?raw.install:randomUUID();}
 catch{scheduled={...scheduler.clean({}),install:randomUUID()};available=false;issue='Automation history could not be read. Scheduled triggers are paused to prevent duplicates.';}
 const inFlight=new Set();
 const claims=path.join(folder,'automation-claims');
 function saveConfig(next){
  if(!keychain()||!secretsReadable)throw Error('Secure system storage is unavailable or could not open existing connections.');
  atomic(secretFile,safeStorage.encryptString(JSON.stringify(next)));config=next;publish();
 }
 function saveSchedule(next){
  if(!available)throw Error('Automation storage is unavailable.');
  atomic(scheduleFile,Buffer.from(JSON.stringify(next)));scheduled=next;publish();
 }
 function view(){
  const people=Array.isArray(config.people)?config.people:[];
  return {available,keychain:keychain()&&secretsReadable,configured:!!config.oauth,connecting,issue,
   people:people.map(({id,email,name})=>({id,email,name})),primary:config.primary??null,
   apps:Object.entries(accounts.SERVICES).map(([id,x])=>({id,label:x.label,separate:config.separate?.[id]===true,
      email:people.find(p=>p.id===config.preferred?.[id])?.email||null,
      worker:!!config.workers?.[id],workerHost:scheduler.endpoint(config.workers?.[id]?.url)?.hostname||null,
      schedule:scheduled.settings[id],last:scheduled.rows.find(r=>r.id===id)})),rows:scheduled.rows
  };
 }
 const record=(id,day,status)=>{
  const rows=[{id,day,status,at:now().getTime()},...scheduled.rows.filter(r=>r.id!==id||r.day!==day)].slice(0,60);
  saveSchedule({...scheduled,rows});
 };
 function serviceSession(id){return {separate:config.separate?.[id]===true,slot:accounts.accountSlot(config.preferred?.[id])};}
 function open(id) {
  if(!accounts.validService(id))throw Error('Unknown service.');
  const session=serviceSession(id);return openService(id,accounts.SERVICES[id].url,session.separate,session.slot);
 }
 async function run(id,reminder=false){
  if(!available||!accounts.validService(id)||!isActive()||inFlight.has(id))return;
  const day=scheduler.day(now()), prior=scheduled.rows.find(r=>r.id===id&&r.day===day);
  if(id==='leetcode'){
   if(!reminder){open(id);return;}
   if(prior)return;
   record(id,day,'reminded');
   if(notify('LeetCode practice','Open Elsewhere to start today’s practice.',()=>open(id))===false)record(id,day,'failed');
   return;
  }
  if(prior||!keychain()||!config.workers?.[id]){
   if(!reminder)throw Error(prior?'This queue already ran today. Check its last result before trying again.':'The publishing worker is not connected.');
   return;
  }
  fs.mkdirSync(claims,{recursive:true});
  for(const file of fs.readdirSync(claims))if(/^(youtube|instagram)-\d{4}-\d\d-\d\d$/.test(file)&&file.slice(-10)<scheduler.day(new Date(now().getTime()-7*86400000)))fs.rmSync(path.join(claims,file),{force:true});
  try{const fd=fs.openSync(path.join(claims,id+'-'+day),'wx',0o600);fs.closeSync(fd);}
  catch(error){if(error.code!=='EEXIST')throw error;if(!reminder)throw Error('This queue already attempted a run today.');return;}
  inFlight.add(id);
  try{
   // Persist before doing any network IO. Unknown requests are never retried automatically.
   record(id,day,'unknown');
   let status='unknown';
   try{status=await scheduler.dispatch(config.workers[id],id,scheduled.install+':'+id+':'+day);}catch{}
   record(id,day,status);
  }finally{inFlight.delete(id);}
 }
 async function tick(){
  if(!isActive()||!available)return;
  await Promise.all(Object.keys(accounts.SERVICES).filter(id=>scheduler.due(scheduled.settings[id],scheduled.rows.find(r=>r.id===id),now())).map(id=>run(id,true)));
 }
 async function handle(action,d){
  switch(action){
   case 'accountConfig': saveConfig({...config,oauth:accounts.cleanConfig(d)});break;
   case 'accountGoogle':{
    if(connecting)return;
    if(!config.oauth)throw Error('Save your own Google Desktop OAuth client first.');
    if(!keychain())throw Error('Secure system storage is unavailable.');
    connecting=true;issue='';publish();
    try{
      const p=await accounts.identity(config.oauth,openExternal);
      const people=[p,...(config.people||[]).filter(u=>u.id!==p.id)];
      if(people.length>10)throw Error('Remove an account before adding another.');
      saveConfig({...config,people,primary:config.primary||p.id});
    }catch(e){issue=e.message;}finally{connecting=false;publish();}
    break;
   }
   case 'accountPrimary':if(config.people?.some(p=>p.id===d))saveConfig({...config,primary:d});break;
   case 'accountForget':{
    const people=(config.people||[]).filter(x=>x.id!==d);
    const preferred=Object.fromEntries(Object.entries(config.preferred||{}).filter(([,id])=>id!==d));
    saveConfig({...config,people,primary:config.primary===d?people[0]?.id||null:config.primary,preferred});break;
   }
   case 'accountSeparate':{
    if(!accounts.validService(d?.id)||typeof d.enabled!=='boolean')throw Error('Invalid service.');
    saveConfig({...config,separate:{...config.separate,[d.id]:d.enabled}});break;
   }
   case 'accountPreferred':{
    if(!accounts.validService(d?.id)||d.account&&!config.people?.some(x=>x.id===d.account))throw Error('Invalid account.');
    saveConfig({...config,preferred:{...config.preferred,[d.id]:d.account||null},
     separate:{...config.separate,[d.id]:d.account?true:config.separate?.[d.id]===true}});break;
   }
   case 'accountOpen':open(d);break;
   case 'serviceConnect':{
    if(!['youtube','instagram'].includes(d?.id)||!scheduler.endpoint(d.url)||typeof d.token!=='string'||!/^\S{16,512}$/.test(d.token))throw Error('Use a public HTTPS worker URL with no query string and its private bearer token.');
    saveConfig({...config,workers:{...config.workers,[d.id]:{url:d.url,token:d.token}}});break;
   }
   case 'serviceDisconnect':{
    if(!['youtube','instagram'].includes(d))throw Error('Invalid service.');
    const workers={...config.workers};delete workers[d];
    saveSchedule({...scheduled,settings:{...scheduled.settings,[d]:{...scheduled.settings[d],enabled:false}}});
    saveConfig({...config,workers});break;
   }
   case 'serviceSchedule':{
    if(!accounts.validService(d?.id)||!scheduler.time(d.at)||typeof d.enabled!=='boolean')throw Error('Choose a valid daily time.');
    if(d.enabled&&d.id!=='leetcode'&&!config.workers?.[d.id])throw Error('Connect the publishing worker first.');
    saveSchedule({...scheduled,settings:{...scheduled.settings,[d.id]:{at:d.at,enabled:d.enabled}}});break;
   }
   case 'serviceRun': await run(d);break;
   default: throw Error('Unknown account action.');
  }
 }
 return {view,handle,tick,serviceSession};
}
module.exports={createController};
