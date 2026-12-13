'use strict';
const guides=[
['Horizon home',[['Open a new tab','Start from search, bookmarks, quick links, or a news-source shortcut.','⌕ Search the web','◇ Bookmarks','◫ News sources'],['Close a page','Horizon keeps a shortcut to eligible recently closed pages. Private tabs stay out of this list.','× Close tab','↶ Pick up where you left off'],['Reopen the exact page','Select its shortcut to restore the page, not just its homepage.','↶ Recently closed','✓ Page restored']]],
['Make it yours',[['Open Customization','Use the desktop sidebar to open Customization.','⚙ Customization','▤ Sidebar'],['Place the sidebar','Pick left or right. Use Hover for more page space, or Pin when you want the rail to stay open.','↔ Left / Right','▤ Hover / Pinned / Compact'],['Choose what stays visible','Change the theme, accent and density. Hide home sections and tools you don’t use.','◈ Lavender','◉ Custom accent','✓ Home sections']]],
['Link previews',[['Hover a link','On desktop, hold your pointer over a link to see its destination without leaving your page.','↗ A link on a page','◇ Destination card'],['Preview without a new tab','Right-click an eligible link and choose Preview link for an isolated inline view.','↗ Preview link','▣ Inline preview'],['Choose your privacy level','Live hover previews are optional. Some sites won’t render in an isolated view.','⚙ Preview preferences','✓ Metadata-only available']]],
['Device Link',[['Start on either device','Open Device Link from the Windows toolbar or the Android three-dot menu.','⊞ Windows toolbar','▯ Android menu'],['Pair with an invitation','Create a private invitation and join with it on the other device. Choose Remember this device if desired. Both devices must be online.','◇ Create invitation','↔ Join device'],['Pick up on the other device','Enable sync on both to see eligible tabs and merge bookmarks. Use Send to hand off a page or text explicitly. Keep both peers on compatible versions.','◫ Open tabs','◇ Shared bookmarks','↗ Send page']]],
['Clipboard',[['Pair first','Use Device Link and make sure both devices are connected.','⊞ Windows','↔ Device Link','▯ Android'],['Opt in on both','Enable Clipboard on both. Copy a harmless line of text; Android needs to be in the foreground.','✓ Windows consent','✓ Android consent'],['Paste on the other device','Only plain text is supported. Turn sync off when working with sensitive text; filtering cannot catch every secret.','▤ Plain text copied','✓ Ready to paste']]],
['Multiplayer',[['Open a friend room','Open Multiplayer Browsing and create a room. It’s separate from Device Link.','◇ Multiplayer Browsing','＋ Create room'],['Send the invitation privately','Your friend joins with the same code using a compatible build. Keep the invitation private.','◇ Private invitation','↔ Friend joined'],['Work alongside one another','Share a link or note intentionally. Received links do not open on their own.','↗ Share link','▤ Send note']]],
['Workspace tools',[['Organize by project','Keep sets of tabs in different workspaces. The desktop sidebar shows your open tabs.','▤ College','▤ Development'],['Find and recover','Use desktop Spotlight (Ctrl + Space) to search local browser data, or use Time Machine for workspace snapshots.','⌕ Spotlight','↶ Time Machine'],['Open advanced tools','Desktop previews include Split View, Download Studio, a tab/process monitor, page comparison, a local watchlist, saved link lists, and more. Capabilities vary by platform.','◫ Split View','↓ Downloads','··· Advanced tools']]],
['Privacy & recovery',[['Manage Shields','Use Shields on Windows to manage ad and tracker blocking and site exceptions. It won’t block every ad.','◇ Shields enabled','⚙ Site exceptions'],['Use a private tab','Private desktop tabs use a separate session and stay out of persistent history, snapshots and Device Link. This does not make you anonymous.','◇ Private tab','○ Not synced'],['Recover after trouble','In v0.6.0, a crashed page can be reloaded from the recovery screen, and a last-known-readable backup can help recover a damaged profile.','↶ Reload page','▤ Local profile backup']]]
];
const q=id=>document.getElementById(id);let selected=0,index=0;
const buttons=guides.map(([name],i)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{selected=i;index=0;render()};q('topics').append(b);return b});
function render(){
const [name,steps]=guides[selected];const [title,copy,...rows]=steps[index];buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));q('demo-label').textContent=name;q('progress').textContent='STEP '+(index+1)+' / '+steps.length;q('step-title').textContent=title;q('step-copy').textContent=copy;q('back').disabled=index===0;q('next').textContent=index===steps.length-1?'Replay ↻':'Next step →';
const items=rows.map((row,i)=>{const box=document.createElement('div');const icon=document.createElement('b');icon.textContent=row.split(' ')[0];box.append(icon,document.createTextNode(row.slice(icon.textContent.length+1)));if(i===rows.length-1)box.className='selected';return box});q('stage').replaceChildren(...items)
}
q('back').onclick=()=>{if(index>0){index--;render()}};
q('next').onclick=()=>{index=(index+1)%guides[selected][1].length;render()};render();
const repo='https://github.com/lk64665/elsewhere/releases/';
fetch('/api/release',{signal:AbortSignal.timeout(5000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
if(!/^v\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(data.tag))return;
const prefix=repo+'download/'+data.tag+'/';
if(!['windows','portable','android','checksums'].every(k=>typeof data[k]==='string'&&data[k].startsWith(prefix)))return;
for(const k of ['windows','portable','android','checksums'])q(k).href=data[k];
q('version').textContent=data.tag+(data.prerelease?' · Prerelease':' · Release');q('release-notes').href=repo+'tag/'+data.tag;
if(data.tag==='v0.6.0'||data.tag.localeCompare('v0.6.0',undefined,{numeric:true})>0)document.querySelector('details.test').hidden=true;
}).catch(()=>{});
if(Date.now()>=Date.parse('2026-12-20T14:17:46Z')){const panel=document.querySelector('details.test');if(panel)panel.hidden=true}

const track=q('story-track');
if(track){
  const slides=Array.from(track.querySelectorAll('.story-slide'));
  const controls=q('story-controls'),prev=q('story-prev'),next=q('story-next'),counter=q('story-count');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let current=0,scheduled=false;
  const numbered=n=>String(n).padStart(2,'0');
  function go(i){
    if(i<0||i>=slides.length)return;
    track.scrollTo({left:slides[i].offsetLeft-slides[0].offsetLeft,behavior:reduced.matches?'auto':'smooth'});
  }
  const dots=slides.map((slide,i)=>{
    const b=document.createElement('button');
    b.type='button'; b.setAttribute('aria-label',slide.getAttribute('aria-label'));
    b.addEventListener('click',()=>go(i));q('story-dots').append(b);return b;
  });
  function show(i){
    current=i;
    slides.forEach((slide,j)=>slide.classList.toggle('is-active',j===i));
    dots.forEach((b,j)=>{if(i===j)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
    prev.disabled=i===0;next.disabled=i===slides.length-1;
    counter.textContent=numbered(i+1)+' / '+numbered(slides.length);
  }
  track.addEventListener('scroll',()=>{
    if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{
      let i=0,d=Infinity;
      slides.forEach((slide,j)=>{const delta=Math.abs(slide.offsetLeft-slides[0].offsetLeft-track.scrollLeft);if(delta<d){i=j;d=delta}});
      if(i!==current)show(i);
      scheduled=false;
    });
  },{passive:true});
  prev.addEventListener('click',()=>go(current-1));next.addEventListener('click',()=>go(current+1));
  track.addEventListener('keydown',e=>{
    const target={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:slides.length-1}[e.key];
    if(!Number.isInteger(target))return;
    e.preventDefault();go(target);
  });
  controls.hidden=false;show(0);
}
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('reveal-in');reveal.unobserve(e.target)}
  }),{threshold:.12});
  document.querySelectorAll('[data-reveal]').forEach(el=>reveal.observe(el));
}
