const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('elsewhere',{
 state:()=>ipcRenderer.invoke('elsewhere:state'),
 send:(action,data)=>ipcRenderer.invoke('elsewhere:action',action,data),
 onState:fn=>{const listener=(_event,data)=>fn(data);ipcRenderer.on('elsewhere:state',listener);return()=>ipcRenderer.removeListener('elsewhere:state',listener);}
});
