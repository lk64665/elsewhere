import {DurableObject} from 'cloudflare:workers';
const ROOM=/^[a-f0-9]{64}$/,MAX=24000,TTL=2*60*60*1000;
export default {async fetch(req,env){
 const u=new URL(req.url);
 if(u.pathname==='/health'&&req.method==='GET')return Response.json({service:'elsewhere-room-relay',version:2});
 const match=/^\/room\/([a-f0-9]{64})$/.exec(u.pathname);
 if(!match||!ROOM.test(match[1])||req.method!=='GET'||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket required',{status:400});
 const role=u.searchParams.get('role');
 if(role!=='host'&&role!=='guest')return new Response('Invalid role',{status:400});
 return env.ROOMS.getByName(match[1]).fetch(req);
}};
export class Room extends DurableObject {
 sockets(){return this.ctx.getWebSockets().filter(ws=>ws.readyState===1);}
 notify(){const active=this.sockets();for(const ws of active){try{ws.send(JSON.stringify({type:'presence',count:active.length}));}catch{}}}
 async fetch(req){
  const role=new URL(req.url).searchParams.get('role'),active=this.sockets();
  if(role==='guest'&&!active.some(ws=>ws.deserializeAttachment()?.role==='host'))return new Response('Host is not connected',{status:404});
  if(active.length>=2||active.some(ws=>ws.deserializeAttachment()?.role===role))return new Response('Room already has that participant',{status:409});
  const [client,server]=Object.values(new WebSocketPair());
  this.ctx.acceptWebSocket(server);
  server.serializeAttachment({role,created:Date.now(),window:0,count:0});
  this.notify();return new Response(null,{status:101,webSocket:client});
 }
 async webSocketMessage(ws,raw){
  const info=ws.deserializeAttachment();if(!info||Date.now()-info.created>TTL){ws.close(1008,'Room expired');return;}
  if(typeof raw!=='string'||raw.length>MAX){ws.close(1009,'Message too large');return;}
  const now=Date.now();if(now-info.window>=60000){info.window=now;info.count=0;}if(++info.count>120){ws.close(1008,'Rate limit');return;}ws.serializeAttachment(info);
  let msg;try{msg=JSON.parse(raw);}catch{return;}
  if(msg.type!=='cipher'||typeof msg.iv!=='string'||!/^[A-Za-z0-9_-]{16}$/.test(msg.iv)||typeof msg.data!=='string'||!/^[A-Za-z0-9_-]+$/.test(msg.data))return;
  for(const peer of this.sockets())if(peer!==ws)try{peer.send(JSON.stringify({type:'cipher',iv:msg.iv,data:msg.data}));}catch{}
 }
 async webSocketClose(ws){try{ws.close();}catch{};this.notify();}
 async webSocketError(ws){try{ws.close(1011,'Connection ended');}catch{};this.notify();}
}
