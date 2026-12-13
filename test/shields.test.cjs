'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),s=require('../src/shields.cjs'),vpn=require('../src/vpn.cjs');
test('baseline shields blocks known third-party advertising domains only when enabled',()=>{
 const shield=s.createShields(),req={url:'https://ads.doubleclick.net/banner.js',resourceType:'script'};
 assert.equal(shield.shouldBlock({shields:true},'https://example.com/',req),true);
 assert.equal(shield.shouldBlock({shields:false},'https://example.com/',req),false);
 assert.equal(shield.shouldBlock({shields:true,shieldExceptions:['example.com']},'https://example.com/',req),false);
 assert.equal(shield.shouldBlock({shields:true},'https://example.com/',{...req,resourceType:'mainFrame'}),false);
 assert.equal(shield.shouldBlock({shields:true},'https://example.com/',{...req,url:'https://notdoubleclick.net/a'}),false);
});
test('VPN profile names cannot issue additional command switch or shell expression',()=>{
 assert.equal(vpn.validProfile('My VPN (Home)'),true);
 for(const x of ['/disconnect','--help','; shutdown','name & cmd','"quoted"',''])assert.equal(vpn.validProfile(x),false);
});
test('Ghostery engine integrates with network requests when dependency is installed',async(t)=>{
 try{await import('@ghostery/adblocker');}catch(error){if(process.env.CI)throw error;t.skip('dependency not installed in local restricted environment');return;}
 const shield=s.createShields();await shield.load(require('node:path').join(__dirname,'../assets/filters'));
 assert.doesNotMatch(shield.status,/unavailable/);
 assert.equal(shield.shouldBlock({shields:true},'https://example.com/',{resourceType:'script',url:'https://ads.elsewhere-test.invalid/script.js'}),true);
});
