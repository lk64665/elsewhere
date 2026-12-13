'use strict';
const assert=require('node:assert/strict'),{createEcosystem}=require('../src/ecosystem.js');
const link={url:'https://example.com/',title:'Windows tab'},mobile={url:'https://example.org/',title:'Android tab'};
let received=[];
const a=createEcosystem({platform:'Windows'}),b=createEcosystem({platform:'Android',onBookmarks:x=>received=x});
async function wait(p,name){for(let i=0;i<180;i++){if(p())return;if(a.view().error||b.view().error)throw Error(a.view().error||b.view().error);await new Promise(r=>setTimeout(r,100));}throw Error('Timeout: '+name);}
(async()=>{try{
 await a.create();await wait(()=>a.view().status==='waiting','host');await b.join(a.view().code);
 await wait(()=>a.view().peer?.platform==='Android'&&b.view().peer?.platform==='Windows','mutual identification');
 a.setLocal({tabs:[link,{...mobile,privateMode:true}],bookmarks:[link]});b.setLocal({tabs:[mobile],bookmarks:[mobile]});a.setSync(true);
 await wait(()=>b.view().peer?.sync===true,'sync opt-in delivery');assert.equal(b.view().remote.tabs.length,0);b.setSync(true);
 await wait(()=>a.view().remote.tabs.length===1&&b.view().remote.tabs.length===1&&received.length===1,'mutual snapshots');
 assert.equal(b.view().remote.tabs[0].url,link.url);assert.equal(a.view().remote.tabs[0].url,mobile.url);
 assert(a.sendPage(link));assert(b.sendText('phone to desktop'));
 await wait(()=>a.view().inbox.some(x=>x.text==='phone to desktop')&&b.view().inbox.some(x=>x.url===link.url),'two-way handoffs');
 b.setSync(false);await wait(()=>a.view().peer?.sync===false,'pause');assert.equal(a.view().remote.tabs.length,0);
 console.log('Live device protocol: pairing, mutual opt-in, snapshots, private exclusion, handoff, text, pause passed.');
 }finally{a.disconnect();b.disconnect();}})().catch(e=>{console.error(e);process.exitCode=1});
