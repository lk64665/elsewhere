'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),w=require('../src/workbench.cjs'),m=require('../src/model.cjs');
test('capsules and ghost tabs exclude private, invalid and privileged URLs',()=>{
 const tabs=[m.newTab('https://example.com'),m.newTab('https://secret.example','Personal',true),m.newTab('file:///private')];
 const cap=w.capsule(tabs,'Research');assert.equal(cap.tabs.length,1);assert.equal(cap.tabs[0].url,'https://example.com/');
 assert.equal(w.savedTab(tabs[1]),null);assert.equal(w.savedTab(tabs[2]),null);
 assert.equal(w.readCapsule(JSON.stringify(cap)).tabs.length,1);
 assert.equal(w.readCapsule(JSON.stringify({...cap,tabs:[{url:'javascript:alert(1)'}]})).tabs.length,0);
 assert.throws(()=>w.readCapsule('{"format":"other"}'));
 assert.throws(()=>w.readCapsule('x'.repeat(500001)));
});
test('local text records have limits and no executable URLs',()=>{
 const a=w.record({title:'hello',text:'a'.repeat(30000),url:'javascript:alert(1)'});assert.equal(a.text.length,w.MAX_TEXT);assert.equal(a.url,null);
 assert.equal(w.record({url:'https://u:p@example.com'}),null);
 assert.equal(w.queryMatches('hello world','hello','WORLD'),true);
 assert.equal(w.add([1,2,3],4,2).length,2);
});
test('duplicate/domain suggestions exclude private tabs and preserve scope',()=>{
 const a=m.newTab('https://example.com/'),b=m.newTab('https://example.com/'),c=m.newTab('https://example.com/','Other'),d=m.newTab('https://example.com/','Personal',true);
 assert.equal(w.duplicates([a,b,c,d]).length,1);assert.equal(w.duplicates([a,b,c,d])[0].length,2);
 assert.equal(w.groupByHost([a,b,c,d])[0][1].length,3);
});
test('upgraded workbench settings preserve old profiles and archive data safely',()=>{
 const s=m.defaults();assert.deepEqual(s.settings.hiddenTools,[]);assert.deepEqual(s.isolatedWorkspaces,[]);
 const t=m.newTab('https://example.com');t.pinned=true;s.tabs=[t];assert.equal(m.snapshot(s,'fixture').tabs[0].pinned,true);
 assert.equal(m.persistentState(s).tabs[0].pinned,true);
});
