'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const browser=require('../src/browser-accounts.cjs');
test('OAuth uses the Google endpoint, minimal scopes and PKCE',()=>{
 const clientId='1234567890-preview.apps.googleusercontent.com',redirect='http://127.0.0.1:3456/oauth/google';
 const u=new URL(browser.authURL(clientId,redirect,'challenge-sample','state-sample'));
 assert.equal(u.origin,'https://accounts.google.com');
 assert.equal(u.searchParams.get('scope'),'openid email profile');
 assert.equal(u.searchParams.get('code_challenge_method'),'S256');
 assert.equal(u.searchParams.get('code_challenge'),createHash('sha256').update('challenge-sample').digest('base64url'));
 assert.equal(u.searchParams.get('redirect_uri'),redirect);
 assert.throws(()=>browser.cleanConfig({clientId:'javascript:alert(1)'}));
});
test('loopback rejects mismatched host, state, method and path',()=>{
 const host='127.0.0.1:3456', state='correct-state';
 const req={method:'GET',url:'/oauth/google?state=correct-state&code=abc',headers:{host}};
 assert.deepEqual(browser.callbackCode(req,state,host),{code:'abc'});
 assert.equal(browser.callbackCode(req,'another-state',host),null);
 assert.equal(browser.callbackCode({...req,headers:{host:'example.com'}},state,host),null);
 assert.equal(browser.callbackCode({...req,method:'POST'},state,host),null);
 assert.equal(browser.callbackCode({...req,url:'/other?state=correct-state&code=abc'},state,host),null);
 assert.deepEqual(browser.callbackCode({...req,url:'/oauth/google?state=correct-state&error=access_denied'},state,host),{denied:true});
});
test('only a verified Google email becomes a browser identity; separate sessions are isolated',()=>{
 assert.equal(browser.account({sub:'one',email:'someone@example.com',email_verified:false}),null);
 assert.deepEqual(browser.account({sub:'one',email:'someone@example.com',email_verified:true,name:'Example',refresh_token:'never persisted'}),{id:'one',email:'someone@example.com',name:'Example'});
 assert.equal(browser.servicePartition('youtube',false),'persist:elsewhere');
 assert.notEqual(browser.servicePartition('youtube',true),browser.servicePartition('instagram',true));
 assert.notEqual(browser.servicePartition('youtube',true,browser.accountSlot('alice')),browser.servicePartition('youtube',true,browser.accountSlot('bob')));
 assert.equal(browser.servicePartition('__proto__',true),null);
});
