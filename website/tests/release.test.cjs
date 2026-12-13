'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {selectRelease}=require('../api/release.js');
function release(tag,published,overrides={}){
 const names=['Elsewhere-'+tag.slice(1)+'-Windows-Setup.exe','Elsewhere-'+tag.slice(1)+'-Windows-Portable.exe','Elsewhere-'+tag.slice(1)+'-Android-debug.apk','SHA256SUMS.txt'];
 return {tag_name:tag,published_at:published+'T01:00:00Z',draft:false,prerelease:true,assets:names.map(name=>({name,state:'uploaded',size:1,browser_download_url:'https://github.com/lk64665/elsewhere/releases/download/'+tag+'/'+name})),...overrides}
}
test('newest complete release replaces every platform link at once',()=>{const current=selectRelease([release('v0.5.3','2026-12-13'),release('v0.6.0','2026-12-14')]);assert.equal(current.tag,'v0.6.0');for(const key of ['windows','portable','android','checksums'])assert.match(current[key],/\/v0\.6\.0\//)});
test('drafts and missing assets do not replace last complete release',()=>{assert.equal(selectRelease([release('v0.7.0','2026-12-15',{draft:true}),release('v0.6.0','2026-12-14',{assets:[]}),release('v0.5.3','2026-12-13')]).tag,'v0.5.3')});
test('refuses an asset URL pointing outside this repository',()=>{const r=release('v0.6.0','2026-12-14');r.assets[0].browser_download_url='https://example.com/Elsewhere-0.6.0-Windows-Setup.exe';assert.equal(selectRelease([r]),null)});
test('release event contains all four required assets when supplied',()=>{if(process.env.GITHUB_EVENT_NAME!=='release')return;const r=JSON.parse(require('node:fs').readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')).release;assert.ok(selectRelease([r]),'A published Elsewhere release needs both Windows binaries, the Android APK and checksum file')});
