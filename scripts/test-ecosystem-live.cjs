'use strict';
const assert=require('node:assert/strict'),{createEcosystem}=require('../src/ecosystem.js');
const link={url:'https://example.com/',title:'Windows tab'},mobile={url:'https://example.org/',title:'Android tab'};
let received=[],clipboardA=[],clipboardB=[];
const a=createEcosystem({platform:'Windows',onClipboard:x=>clipboardA.push(x)}),b=createEcosystem({platform:'Android',onBookmarks:x=>received=x,onClipboard:x=>clipboardB.push(x)});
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
 assert(!a.sendClipboard('ordinary text'));a.setClipboard(true);await wait(()=>b.view().peer?.clip===true,'clipboard opt-in A');assert(!a.sendClipboard('ordinary text'));b.setClipboard(true);await wait(()=>a.view().peer?.clip===true,'clipboard opt-in B');assert(a.sendClipboard('Hello from Windows'));assert(b.sendClipboard('Hello from Android'));assert(!a.sendClipboard('password: secret'));await wait(()=>clipboardA[0]==='Hello from Android'&&clipboardB[0]==='Hello from Windows','bidirectional clipboard');b.setClipboard(false);await wait(()=>a.view().peer?.clip===false,'clipboard pause');assert(!a.sendClipboard('not permitted'));const id=a.view().code;a.disconnect();b.disconnect();await a.resume('host',id);await wait(()=>a.view().status==='waiting','remembered host');await b.resume('guest',id);await wait(()=>a.view().peer?.platform==='Android'&&b.view().peer?.platform==='Windows','remembered connection');
 console.log('Live device protocol: clipboard consent, text exchange, filtered secrets and identity reconnect passed.');
 console.log('Live device protocol: pairing, mutual opt-in, snapshots, private exclusion, handoff, text, pause passed.');
 }finally{a.disconnect();b.disconnect();}})().catch(e=>{console.error(e);process.exitCode=1});
