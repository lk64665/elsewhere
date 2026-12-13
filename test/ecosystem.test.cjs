'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),e=require('../src/ecosystem.js');
const link={url:'https://example.com/',title:'Example'};
test('strict link and snapshot validation, private data excluded',()=>{
 assert.equal(e.link({...link,privateMode:true}),null);
 for(const url of ['http://example.com','javascript:alert(1)','https://secret:pass@example.com','file:///tmp/secret'])assert.equal(e.link({url}),null);
 const s=e.snapshot({tabs:[link,{...link,privateMode:true},link],bookmarks:[link],history:[link],password:'secret'});
 assert.deepEqual(s,{tabs:[link],bookmarks:[link]});assert.equal(e.validate({type:'unknown'}),null);
 assert(Buffer.byteLength(JSON.stringify(e.snapshot({tabs:Array.from({length:100},(_,i)=>({url:'https://example.com/'+i+'a'.repeat(4000),title:'x'})),bookmarks:[]})))<12500);
});
test('bookmark merge preserves local data and avoids duplicates',()=>{const orig=[{url:'http://local.test',title:'local'},link],remote=[link,{url:'https://new.test/',title:'New'}];assert.deepEqual(e.mergeBookmarks(orig,remote),[...orig,remote[1]]);assert.deepEqual(e.mergeBookmarks(orig,remote,2),orig);});
test('device sync requires mutual opt-in; handoffs explicit and pairing prefix strict',()=>{
 let callbacks, sent=[],merges=[],status='idle';
 const makeRoom=opts=>{callbacks=opts;return {view:()=>({status,code:'EWR2.'+'a'.repeat(43)}),send:m=>{sent.push(m);return true;},disconnect(){status='idle';callbacks.onChange({status});},create(){},join(){}};};
 const d=e.createEcosystem({platform:'Windows',makeRoom,onBookmarks:b=>merges.push(b)});
 assert.throws(()=>d.join('EWR2.'+'a'.repeat(43)),/EWD2/);
 status='connected';callbacks.onChange({status});d.setLocal({tabs:[link],bookmarks:[link]});
 callbacks.onMessage({type:'device',platform:'Android',sync:true});assert(!sent.some(x=>x.type==='snapshot'));
 d.setSync(true);assert(sent.some(x=>x.type==='snapshot'));const count=sent.length;d.setLocal({tabs:[link],bookmarks:[link]});assert.equal(sent.length,count);
 callbacks.onMessage({type:'snapshot',tabs:[link],bookmarks:[link]});assert.equal(merges.length,1);assert.equal(d.view().remote.tabs.length,1);
 d.setSync(false);callbacks.onMessage({type:'snapshot',tabs:[link],bookmarks:[link]});assert.equal(merges.length,1);assert.equal(d.view().remote.tabs.length,0);
 assert(d.sendPage(link));assert(!d.sendPage({...link,privateMode:true}));callbacks.onMessage({type:'text',text:'hello'});assert.equal(d.view().inbox[0].text,'hello');d.disconnect();assert.equal(d.view().inbox.length,0);
});
test('clipboard text validation rejects pairing secrets, labels and common OTPs',()=>{
 for(const text of ['EWD2.'+'a'.repeat(43),'password: secret','123456','https://example.com/?token=secret',''])assert.equal(e.clipText(text),null);
 assert.equal(e.clipText('Meeting at noon'),'Meeting at noon');assert.deepEqual(e.validate({type:'clipboard',text:'A normal message'}),{type:'clipboard',text:'A normal message'});
});
