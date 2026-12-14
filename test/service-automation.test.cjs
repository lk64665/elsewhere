'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const s=require('../src/service-automation.cjs');
test('daily schedules use system-local time and never run twice on a date',()=>{
 const now=new Date(2026,11,14,18,0);
 assert.equal(s.due({at:'17:30',enabled:true},null,now),true);
 assert.equal(s.due({at:'18:10',enabled:true},{day:'2026-12-13'},now),false);
 assert.equal(s.due({at:'17:30',enabled:true},{day:'2026-12-14'},now),false);
 assert.equal(s.due({at:'17:30',enabled:false},null,now),false);
 assert.equal(s.clean({settings:{youtube:{at:'99:99',enabled:true}}}).settings.youtube.enabled,false);
});
test('worker URL and DNS validation block private hosts and redirects do not get followed',async()=>{
 assert.equal(s.endpoint('http://worker.example.com/path'),null);
 assert.equal(s.endpoint('https://worker.example.com/path?secret=x'),null);
 assert.equal(s.endpoint('https://local.test/path'),null);
 const config={url:'https://worker.example.com/queue',token:'test_token_is_long_enough'}, key='unique-run-id:youtube:2026-12-14';
 await assert.rejects(s.dispatch(config,'youtube',key,{lookup:async()=>[{address:'127.0.0.1',family:4}]}),/public address/);
 await assert.rejects(s.dispatch(config,'youtube',key,{lookup:async()=>[{address:'fd00::1',family:6}]}),/public address/);
 let calls=0;
 const request=(url,args,fn)=>{
  assert.equal(url.pathname,'/queue');assert.equal(args.headers['Idempotency-Key'],key);
  const r=new EventEmitter();r.end=body=>{calls++;assert.equal(JSON.parse(body).runId,key);fn({resume(){},statusCode:302});r.emit('close');};return r;
 };
 assert.equal(await s.dispatch(config,'youtube',key,{lookup:async()=>[{address:'8.8.8.8',family:4}],request}),'unknown');
 assert.equal(calls,1);
});
test('controller persists a daily reminder once and redacts connector secrets',async()=>{
 const {mkdtempSync,rmSync}=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os');
 const {createController}=require('../src/account-controller.cjs');
 const folder=mkdtempSync(join(tmpdir(),'elsewhere-controller-')), fake='test_transient_worker_token';
 const one=new Date(2026,11,14,18,5);let reminders=0;
 // Test-only storage stub; Electron's safeStorage is used in the app.
 const safeStorage={isEncryptionAvailable:()=>true,getSelectedStorageBackend:()=> 'test_only', encryptString:s=>Buffer.from(s),decryptString:b=>b.toString()};
 const init=()=>createController({folder,safeStorage,notify:()=>{reminders++;},isActive:()=>true,publish:()=>{},now:()=>one});
 try{
  const a=init();
  await a.handle('serviceSchedule',{id:'leetcode',at:'18:00',enabled:true});
  await a.handle('serviceConnect',{id:'youtube',url:'https://worker.example.com/queue',token:fake});
  await a.tick();await a.tick();await init().tick();
  assert.equal(reminders,1);
  const view=init().view();
  assert.equal(view.rows[0].status,'reminded');
  assert.equal(view.apps.find(x=>x.id==='youtube').worker,true);
  assert(!JSON.stringify(view).includes(fake));
  assert(!JSON.stringify(view).includes('/queue'));
 }finally{rmSync(folder,{recursive:true,force:true});}
});
