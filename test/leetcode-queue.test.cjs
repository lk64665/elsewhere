'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {problem,check,createQueue}=require('../src/leetcode-queue.cjs');
test('only regular LeetCode problem pages are supported, never contest routes',()=>{
 assert.equal(problem('two-sum').url,'https://leetcode.com/problems/two-sum/');
 assert.equal(problem('https://www.leetcode.com/problems/two-sum/submissions/?p=1').slug,'two-sum');
 for(const x of ['https://leetcode.com/contest/weekly-contest-1/problems/two-sum/','https://leetcode.com.evil.com/problems/two-sum/','https://leetcode.com@evil.com/problems/two-sum/','https://evil@leetcode.com/problems/two-sum/','http://leetcode.com/problems/two-sum/','https://leetcode.com/problems/%2e%2e/contest/','javascript:alert(1)']) assert.equal(problem(x),null);
 assert.throws(()=>check({problem:'two-sum',language:'constructor',code:'data'}));
});

test('drafts persist, duplicate content is blocked, status can only be marked by the user',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'elsewhere-lc-'));
 let privateMode=false;const opened=[],copied=[];
 const init=()=>createQueue({folder,clock:()=>20,isPrivate:()=>privateMode,publish:()=>{},open:x=>opened.push(x),clipboard:x=>copied.push(x)});
 const draft={problem:'two-sum',language:'cpp',code:'// my solution'};
 try{
  const a=init();a.handle('practiceSave',draft);
  assert.throws(()=>a.handle('practiceSave',draft),/already saved/);
  const item=init().view().rows[0], b=init();
  assert.equal(item.status,'ready');
  assert(!JSON.stringify(b.view()).includes(draft.code));
  assert.throws(()=>b.handle('practiceMark',item.id),/before marking/);
  privateMode=true;assert.throws(()=>b.handle('practiceCopyOpen',item.id),/regular tab/);
  privateMode=false;b.handle('practiceCopyOpen',item.id);
  assert.deepEqual(opened,['https://leetcode.com/problems/two-sum/']);
  assert.deepEqual(copied,[draft.code]);
  assert.equal(b.view().rows[0].status,'opened');
  b.handle('practiceMark',item.id);
  assert.equal(init().view().rows[0].status,'submitted');
  assert.throws(()=>b.handle('practiceCopyOpen',item.id),/already marked/);
 }finally{fs.rmSync(folder,{force:true,recursive:true});}
});
