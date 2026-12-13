'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'../src/ui.js'),'utf8');
function fixture(view='main'){
  let ready;
  const root={dataset:{},replaceChildren(...nodes){this.children=nodes;}};
  return {
    root,
    document:{getElementById:()=>root,createElement:()=>({className:'',textContent:''}),addEventListener:()=>{}},
    location:{search:view==='sidebar'?'?view=sidebar':''},
    window:{elsewhere:{onState:()=>{},state:()=>new Promise(resolve=>{ready=resolve;})}},
    URLSearchParams,console:{error:()=>{}},getReady:()=>ready
  };
}
test('original browser-global top declaration fails in a restricted Window-like context',()=>{
  const c=vm.createContext({});Object.defineProperty(c,'top',{get:()=>c,configurable:false});
  assert.throws(()=>vm.runInContext('function top() {}',c),{name:'SyntaxError'});
});
test('renderer initializes in main and sidebar without shadowing Window.top',()=>{
  for(const view of ['main','sidebar']){
    const f=fixture(view), c=vm.createContext(f);Object.defineProperty(c,'top',{get:()=>c,configurable:false});
    vm.runInContext(script,c);
    assert.equal(typeof f.getReady(),'function');assert.equal(c.top,c);assert.equal(f.root.dataset.bootError,undefined);
  }
});
test('missing preload bridge displays a startup error rather than blank UI',()=>{
  const f=fixture();delete f.window.elsewhere;vm.runInContext(script,vm.createContext(f));
  assert.match(f.root.dataset.bootError,/bridge unavailable/);assert.match(f.root.children[0].textContent,/could not start/);
});
