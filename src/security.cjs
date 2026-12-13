'use strict';
const {pathToFileURL}=require('node:url');
const {isIP}=require('node:net');
// A renderer ID alone is not sufficient; check the original top-level frame and exact packaged URL.
function authorize(event,trusted,shellFile){
 try{const wc=event.sender,frame=event.senderFrame,role=trusted.get(wc.id);
  if(!role||wc.isDestroyed()||!frame||frame!==wc.mainFrame||frame.parent)return false;
  const expected=pathToFileURL(shellFile);if(role==='sidebar')expected.searchParams.set('view','sidebar');
  return frame.url===expected.href;
 }catch{return false;}
}
function ipcPayload(action,data){
 if(typeof action!=='string'||!/^[a-zA-Z][a-zA-Z0-9]{0,48}$/.test(action))return false;
 try{return Buffer.byteLength(JSON.stringify(data??null))<=160000;}catch{return false;}
}
// Live preview is intentionally conservative: public-looking HTTPS DNS names only.
// This is not an IP-level SSRF/DNS-rebinding guarantee.
function previewURL(raw){
 try{const u=new URL(raw),h=u.hostname.toLowerCase().replace(/\.$/,'');
  if(u.protocol!=='https:'||u.username||u.password||u.port&&u.port!=='443'||!h.includes('.')||isIP(h)||h.startsWith('[')||/(^|\.)(localhost|local|lan|internal|home|test|invalid|onion)$/.test(h)||/(^|\.)home\.arpa$/.test(h))return null;
  if(!/^[a-z0-9.-]+$/.test(h))return null;return u;
 }catch{return null;}
}
function previewRequest(raw,origin,method='GET'){const u=previewURL(raw);return !!u&&u.origin===origin&&['GET','HEAD'].includes(method);}
module.exports={authorize,ipcPayload,previewURL,previewRequest};
