'use strict';
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const path=require('node:path');
const run=promisify(execFile);
function systemExe(...parts){return path.join(process.env.SystemRoot||'C:\\Windows','System32',...parts);}
function validProfile(name){return typeof name==='string'&&/^[A-Za-z0-9][A-Za-z0-9 ._()\-]{0,99}$/.test(name);}
async function profiles(){
 if(process.platform!=='win32')return [];
 const ps=systemExe('WindowsPowerShell','v1.0','powershell.exe');
 const cmd="$p=@(Get-VpnConnection -ErrorAction SilentlyContinue); $p | Select-Object Name,@{Name='ConnectionStatus';Expression={$_.ConnectionStatus.ToString()}} | ConvertTo-Json -Compress";
 try{const {stdout}=await run(ps,['-NoLogo','-NoProfile','-NonInteractive','-Command',cmd],{windowsHide:true,timeout:10000,maxBuffer:128*1024});if(!stdout.trim())return [];const result=JSON.parse(stdout);return (Array.isArray(result)?result:[result]).filter(v=>validProfile(v.Name)).map(v=>({name:v.Name,status:v.ConnectionStatus==='Connected'?'Connected':'Disconnected'}));}catch{return [];}
}
async function connect(name,disconnect=false){
 if(process.platform!=='win32'||!validProfile(name))throw Error('Unsupported VPN profile');
 const list=await profiles();
 if(!list.some(p=>p.name===name))throw Error('VPN profile no longer available');
 const args=disconnect?[name,'/disconnect']:[name];
 try {await run(systemExe('rasdial.exe'),args,{windowsHide:true,timeout:25000,maxBuffer:128*1024});}
 catch{throw Error('Windows could not complete the VPN operation. Check the profile and saved credentials in Windows Settings.');}
}
module.exports={profiles,connect,validProfile};
