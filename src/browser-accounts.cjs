'use strict';
const http=require('node:http');
const {randomBytes,createHash,timingSafeEqual}=require('node:crypto');
const AUTH='https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN='https://oauth2.googleapis.com/token';
const USER='https://openidconnect.googleapis.com/v1/userinfo';
const TTL=180000;
const SERVICES=Object.freeze({
  leetcode:Object.freeze({label:'LeetCode',url:'https://leetcode.com/problemset/'}),
  youtube:Object.freeze({label:'YouTube Studio',url:'https://studio.youtube.com/'}),
  instagram:Object.freeze({label:'Instagram',url:'https://www.instagram.com/'}),
});
const validService=id=>typeof id==='string'&&Object.hasOwn(SERVICES,id);
const email=x=>typeof x==='string'&&x.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
function account(raw){
 if(!raw||typeof raw.sub!=='string'||!raw.sub||raw.sub.length>128||!email(raw.email)||raw.email_verified!==true)return null;
 return {id:raw.sub,email:raw.email,name:typeof raw.name==='string'?raw.name.slice(0,100):''};
}
function cleanConfig(x){
 const id=String(x?.clientId??'').trim(),secret=String(x?.clientSecret??'').trim();
 if(!/^[a-zA-Z0-9_-]{10,160}\.apps\.googleusercontent\.com$/.test(id)||secret&&!/^[A-Za-z0-9_-]{8,180}$/.test(secret))throw Error('Enter a Google Desktop OAuth client ID and, if supplied, its client secret.');
 return {clientId:id,clientSecret:secret};
}
function authURL(clientId, redirect, verifier, state){
 return AUTH+'?'+new URLSearchParams({client_id:clientId,redirect_uri:redirect,response_type:'code',
    scope:'openid email profile',code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',
    state,prompt:'select_account'});
}
function callbackCode(req,expected,host){
 try{
  const u=new URL(req.url,'http://'+host);
  if(req.method!=='GET'||req.headers.host!==host||u.host!==host||u.pathname!=='/oauth/google')return null;
  const s=u.searchParams.get('state')||'';
  if(s.length!==expected.length||!timingSafeEqual(Buffer.from(s),Buffer.from(expected)))return null;
  if(u.searchParams.has('error'))return {denied:true};
  const code=u.searchParams.get('code');return code&&code.length<2048?{code}:null;
 }catch{return null;}
}
function loopback(open,clientId){
 let server,timer,finished=false;const state=randomBytes(32).toString('base64url'),verifier=randomBytes(48).toString('base64url');
 return new Promise((resolve,reject)=>{
  const finish=(failure,success)=>{if(finished)return;finished=true;clearTimeout(timer);server?.close();failure?reject(Error(failure)):resolve(success);};
  server=http.createServer((req,res)=>{
   const host='127.0.0.1:'+server.address().port, value=callbackCode(req,state,host);
   res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/plain; charset=utf-8');res.setHeader('Referrer-Policy','no-referrer');
   if(!value){res.writeHead(400).end('Not the active Elsewhere sign-in.');return;}
   res.end(value.denied?'Sign-in cancelled. Return to Elsewhere.':'Return to Elsewhere to finish signing in.');
   finish(value.denied?'Google sign-in was cancelled.':null,{code:value.code,redirect:'http://'+host+'/oauth/google',verifier});
  });
  server.on('error',()=>finish('Could not open the local Google sign-in callback.'));
  server.listen(0,'127.0.0.1',()=>{
   timer=setTimeout(()=>finish('Google sign-in timed out. Please try again.'),TTL);
   Promise.resolve().then(()=>open(authURL(clientId,'http://127.0.0.1:'+server.address().port+'/oauth/google',verifier,state))).catch(()=>finish('Could not open your system browser.'));
  });
 });
}
async function identity(config,open,fetcher=fetch){
 const {clientId,clientSecret}=cleanConfig(config);
 const {code,redirect,verifier}=await loopback(open,clientId);
 const form=new URLSearchParams({client_id:clientId,redirect_uri:redirect,grant_type:'authorization_code',code,code_verifier:verifier});
 if(clientSecret)form.set('client_secret',clientSecret);
 const req=await fetcher(TOKEN,{method:'POST',body:form,redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!req.ok)throw Error('Google did not accept the OAuth client or sign-in code.');
 const token=(await req.json()).access_token;
 if(typeof token!=='string'||!token)throw Error('Google did not return an identity token.');
 const info=await fetcher(USER,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!info.ok)throw Error('Could not confirm your Google account.');
 const value=account(await info.json());if(!value)throw Error('Google did not verify this email address.');
 return value; // Tokens are neither persisted nor sent to the renderer.
}
function accountSlot(id){return typeof id==='string'&&id?createHash('sha256').update(id).digest('hex').slice(0,24):null;}
function tabSession(x){return validService(x?.id)?{id:x.id,separate:x.separate===true,slot:typeof x.slot==='string'&&/^[a-f0-9]{24}$/.test(x.slot)?x.slot:null}:null;}
function servicePartition(id,separate,slot){return validService(id)?separate?'persist:elsewhere-account-'+id+(slot&&/^[a-f0-9]{24}$/.test(slot)?'-'+slot:''):'persist:elsewhere':null;}
module.exports={SERVICES,validService,accountSlot,tabSession,servicePartition,account,cleanConfig,authURL,callbackCode,identity};
