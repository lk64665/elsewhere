'use strict';
const repo='lk64665/elsewhere';
const host='https://github.com/'+repo+'/releases/download/';
function selectRelease(releases){
  if(!Array.isArray(releases))return null;
  const rows=releases.filter(r=>r && r.draft===false && /^v\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(r.tag_name) && Date.parse(r.published_at)).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));
  for(const r of rows){
    const version=r.tag_name.slice(1),prefix=host+r.tag_name+'/';
    const match=name=>r.assets?.find(a=>a.name===name && a.state==='uploaded' && a.size>0 && a.browser_download_url===prefix+name)?.browser_download_url;
    const result={tag:r.tag_name,prerelease:Boolean(r.prerelease),windows:match('Elsewhere-'+version+'-Windows-Setup.exe'),portable:match('Elsewhere-'+version+'-Windows-Portable.exe'),android:match('Elsewhere-'+version+'-Android-debug.apk'),checksums:match('SHA256SUMS.txt')};
    if(result.windows && result.portable && result.android && result.checksums)return result;
  }
  return null;
}
async function handler(req,res){
  if(req.method!=='GET' && req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).end()}
  try{
    const upstream=await fetch('https://api.github.com/repos/'+repo+'/releases?per_page=20',{headers:{Accept:'application/vnd.github+json','User-Agent':'Elsewhere-Download-Site','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(4000)});
    if(!upstream.ok)throw Error('Release service unavailable');
    const data=selectRelease(await upstream.json());
    if(!data)return res.status(404).json({error:'No complete published release'});
    res.setHeader('Cache-Control','public, max-age=0, s-maxage=300, stale-while-revalidate=60');
    return res.status(200).json(data);
  }catch{
    res.setHeader('Cache-Control','no-store');
    return res.status(503).json({error:'GitHub releases temporarily unavailable'});
  }
}
module.exports=handler;
module.exports.selectRelease=selectRelease;
