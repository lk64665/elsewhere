const test=require('node:test'),assert=require('node:assert/strict'),m=require('../src/model.cjs');
test('safe navigation accepts HTTPS, hostname and typed search',()=>{assert.equal(m.normalizeURL('example.com'),'https://example.com/');assert.equal(m.normalizeURL('https://example.com/path'),'https://example.com/path');assert.match(m.normalizeURL('hello world'),/^https:\/\/duckduckgo.com/);});
test('privileged protocols and embedded credentials are rejected',()=>{for(const x of ['file:///etc/passwd','javascript:alert(1)','data:text/html,hi','ftp://example.com','https://u:p@example.com',''])assert.equal(m.normalizeURL(x),null);});
test('private visits and snapshots are excluded',()=>{const s=m.defaults(),a=m.newTab('https://example.com/'),b=m.newTab('https://secret.example/','Personal',true);s.tabs=[a,b];s.active=b.id;m.recordVisit(s,a);m.recordVisit(s,b);assert.equal(s.history.length,1);assert.equal(m.snapshot(s,'test').tabs.length,1);assert.equal(m.persistentState(s).tabs.length,1);assert.equal(m.persistentState(s).active,null);});
test('memory matches title or URL and supports multiple terms',()=>{const s=m.defaults(),t=m.newTab('https://example.com/');t.title='Learning Compiler Design';m.recordVisit(s,t);assert.equal(m.searchMemory(s,'compiler learning').length,1);assert.equal(m.searchMemory(s,'notfound').length,0);});
test('all eleven features and twelve palettes tracked',()=>{assert.equal(m.FEATURES.length,11);assert.equal(m.THEMES.length,12);});

test('each signature tool is reachable through exactly one compact category',()=>{
 const ids=m.FEATURE_GROUPS.flatMap(g=>g[2]);
 assert.equal(m.FEATURE_GROUPS.length,5);
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(ids.sort(),[...m.FEATURES,...m.EXTRA_TOOLS].map(f=>f[0]).filter(x=>!['theme','spotlight'].includes(x)).sort());
});
test('favicon data is bounded and raster-only, with no remote or executable URL',()=>{
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAHUlEQVR4nGN0m3biPwMFgIkSzaMGjBowasBgMgAA9BACw+WFmk8AAAAASUVORK5CYII=','base64');
 const icon=m.faviconData(png);
 assert.match(icon,/^data:image\/png;base64,/);
 assert.equal(m.safeStoredFavicon(icon),icon);
 assert.equal(m.safeStoredFavicon('https://example.com/favicon.ico'),null);
 assert.equal(m.safeStoredFavicon('data:image/svg+xml;base64,PHN2Zz4='),null);
 assert.equal(m.faviconData(Buffer.alloc(m.MAX_FAVICON_BYTES+1)),null);
 assert.equal(m.faviconData(Buffer.from('<script>alert(1)</script>')),null);
 assert.equal(m.sameOriginIcon('https://youtube.com/watch?v=1','https://youtube.com/favicon.ico'),true);
 assert.equal(m.sameOriginIcon('https://youtube.com/watch?v=1','https://evil.example/favicon.ico'),false);
 assert.equal(m.sameOriginIcon('https://youtube.com/watch?v=1','file:///private/icon.png'),false);
});


test('only normal fullscreen permission for active HTTP(S) viewing context is granted',()=>{
 assert.equal(m.allowsFullscreenPermission('fullscreen','https://www.youtube.com/watch?v=1',true),true);
 assert.equal(m.allowsFullscreenPermission('automatic-fullscreen','https://www.youtube.com/',true),false);
 assert.equal(m.allowsFullscreenPermission('fullscreen','https://www.youtube.com/',false),false);
 assert.equal(m.allowsFullscreenPermission('fullscreen','file:///private',true),false);
 for(const permission of ['media','geolocation','display-capture','notifications','openExternal'])assert.equal(m.allowsFullscreenPermission(permission,'https://example.com/',true),false);
});
