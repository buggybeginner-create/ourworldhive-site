/* OurWorldHive: "Update Available" for every app and game. Copyright DUKEKRRISH. All rights reserved.
   Loaded by owh-pwa.js and owh-loader.js, so every page gets it. It compares the date the open page was
   published (Last-Modified) with the page on the website. When the website has a newer copy, a small pill
   shows at the bottom: tap it to load the newest version. Apps with their own pill are skipped. */
(function(){
/* What's New: every Update pill/card shows the newest notes for this page from updates.json
   ({"page.html":[{"d":"2026-12-08","t":"Short note"},…]}, newest first). Add a line there with every update. */
if(!window.owhUpdNote){var __nCache=null;window.owhUpdNote=function(el,pg){if(!el||el.querySelector('.owhNote'))return;
 var key=pg||(location.pathname.split('/').pop()||'index.html');
 (__nCache||(__nCache=fetch('updates.json?_='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():{}}).catch(function(){return{}}))).then(function(j){
  var L=(j&&j[key])||[];if(!L.length||!el.isConnected)return;var top=L.slice(0,3);
  var n=document.createElement('div');n.className='owhNote';
  n.style.cssText='flex-basis:100%;order:9;font:600 12.5px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:inherit;opacity:.95;padding:2px 8px 6px 2px;max-width:min(420px,calc(100vw - 48px));text-align:left;white-space:normal';
  n.innerHTML='<b style="display:block;font-size:12px;letter-spacing:.04em;opacity:.9">✨ WHAT’S NEW</b>'+top.map(function(x){return'<div style="margin-top:2px">• '+String(x.t).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})+'</div>'}).join('');
  el.style.flexWrap='wrap';el.style.borderRadius='18px';el.style.maxWidth='min(440px,calc(100vw - 24px))';el.appendChild(n)})}}
window.owhUpdNoteWhenReady=function(el){(function t(k){if(window.owhUpdNote)owhUpdNote(el);else if(k<30)setTimeout(function(){t(k+1)},400)})(0)};
if(window.__owhUpd)return;window.__owhUpd=1;
var L=location,path=L.pathname,own=/(diary-app|pm|nifty-pulse|expense-tracker|road-racer|calcpad)\.html$/i.test(path);
if(own||!/^https?:$/.test(L.protocol))return;
var t0=Date.parse(document.lastModified)||0,shown=false,last=0;
function pill(){if(shown||document.getElementById('owhUpd'))return;shown=true;var d=document.createElement('div');d.id='owhUpd';d.setAttribute('role','status');
 d.style.cssText='position:fixed;left:calc(12px + env(safe-area-inset-left));bottom:calc(16px + env(safe-area-inset-bottom));z-index:2147482000;display:flex;align-items:center;gap:2px;padding:4px 4px 4px 12px;border-radius:24px;background:linear-gradient(135deg,#F97316,#EA580C);color:#fff;font:700 14px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 22px rgba(194,65,12,.4);max-width:calc(100vw - 24px)';
 d.innerHTML='<button type="button" data-u="go">🔄 Update Available · Tap To Update</button><button type="button" data-u="x" aria-label="Later">✕</button>';
 var bs=d.querySelectorAll('button');for(var i=0;i<bs.length;i++)bs[i].style.cssText='border:0;background:transparent;color:#fff;font:inherit;min-height:36px;padding:0 6px;cursor:pointer';
 d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-u]');if(!b)return;e.stopPropagation();e.preventDefault();d.remove();if(b.getAttribute('data-u')==='go')go()});
 (document.body||document.documentElement).appendChild(d);owhUpdNote(d)}
/* forget only this page's saved copy (other apps keep theirs), then open it fresh */
function go(){var jobs=[];try{if(window.caches)jobs.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.open(k).then(function(c){return c.keys().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.url).pathname===path}catch(e){return false}}).map(function(r){return c.delete(r)}))})})}))}))}catch(e){}
 try{if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.update().catch(function(){})}))}))}catch(e){}
 var done=function(){L.reload()};Promise.all(jobs).then(done,done);setTimeout(done,2500)}
function chk(){if(shown||!navigator.onLine||Date.now()-last<60000||!t0)return;last=Date.now();
 fetch(path+'?_u='+Date.now(),{cache:'no-store',method:'HEAD'}).then(function(r){var lm=Date.parse(r.headers.get('last-modified')||'');if(lm&&lm>t0+60000)pill()}).catch(function(){})}
setTimeout(chk,7000);setInterval(chk,30*60000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)chk()});window.addEventListener('online',chk);
window.owhCheckUpdate=function(){last=0;chk()};
})();
