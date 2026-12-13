'use strict';
// Loaded only in a dedicated, local, non-navigating WebView.
(function(){
 const publish=(mode,view)=>NativeLink.event(JSON.stringify({mode,view}));
 const eco=ElsewhereEcosystem.createEcosystem({platform:'Android',onChange:v=>publish('device',v),onBookmarks:rows=>NativeLink.event(JSON.stringify({mode:'merge',rows})),onHandoff:()=>NativeLink.event(JSON.stringify({mode:'handoff'})),onClipboard:text=>NativeLink.event(JSON.stringify({mode:'clipboard',text}))});
 const room=ElsewhereRelay.createRelayRoom({validate:ElsewhereRooms.message,onChange:v=>publish('room',v),onMessage:()=>NativeLink.event(JSON.stringify({mode:'roomMessage'}))});
 window.nativeCommand=function(raw){
  try{
   const x=JSON.parse(raw),device=x.mode==='device',target=device?eco:room;
   switch(x.action){
    case 'create':target.create();break;
    case 'resume':if(device){eco.resume(x.role,x.code);eco.setClipboard(x.clip===true);}break;
    case 'clipboard-enable':if(device)eco.setClipboard(x.enabled);break;
    case 'clipboard-send':if(device)eco.sendClipboard(x.text);break;
    case 'join':target.join(x.code);break;
    case 'disconnect':target.disconnect();break;
    case 'sync':if(device)eco.setSync(x.enabled);break;
    case 'local':if(device)eco.setLocal(x.data);break;
    case 'page':if(device?!eco.sendPage(x.data):!room.send({type:'tab',...x.data}))throw Error('Unable to send current page');break;
    case 'text':if(device?!eco.sendText(x.text):!room.send({type:'note',text:x.text}))throw Error('Unable to send text');break;
    case 'clear':if(device)eco.clearInbox();break;
    case 'view':publish(x.mode,target.view());break;
   }
  }catch(e){NativeLink.event(JSON.stringify({mode:'error',error:String(e.message||e)}));}
 };
 NativeLink.event(JSON.stringify({mode:'ready'}));
})();
