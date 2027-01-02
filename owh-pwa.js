/* Ourworldhive: every page installs and opens as its own separate app. Copyright DUKEKRRISH. All rights reserved.
   Add to a page <head>:  <script src="owh-pwa.js"></script>   and create pwa/<page>.webmanifest + icons.
   A page with its own manifest uses  <script src="owh-pwa.js" data-own="1"></script>  (only the INSTALL button is added).
   The manifest scope is that one page only, so an installed app never captures links to other pages or apps. */
(function(){
var d=document,h=d.head||d.documentElement;
/* Play Store version: the Android app opens the page with ?src=play (or the Play app is the referrer).
   Google Play does not allow other payment buttons inside a Play app, so buy, renew and donate buttons are hidden there.
   The flag lives in sessionStorage, so the same page opened in Chrome still shows the normal website with payments. */
var PLAY=false;
try{if(/(^|[?&])src=play(&|$)/.test(location.search.slice(1))||/^android-app:\/\/com\.ourworldhive\./.test(d.referrer||''))sessionStorage.setItem('owh_play','1');PLAY=sessionStorage.getItem('owh_play')==='1'}catch(e){}
window.OWH_PLAY=PLAY;
if(PLAY){d.documentElement.classList.add('owh-play');var pst=d.createElement('style');pst.textContent='.owh-play [data-a="plans"],.owh-play [data-a="pfdon"],.owh-play .pricebar,.owh-play #owhBuy,.owh-play .owh-noplay{display:none!important}';h.appendChild(pst)}
var path=location.pathname,page=path.split('/').pop()||'index.html';
if(!/\.html$/.test(page))return;
var sc=d.currentScript,OWN=!!(sc&&sc.getAttribute('data-own'))||!!d.querySelector('link[rel="manifest"]'); /* page already has its own app setup: only add the INSTALL button */
var framed=false;try{framed=window.top!==window}catch(e){framed=true}
if(!framed&&!/parcel-ledger\.html/.test(page))installBtn(); /* never inside a frame: an embedded page cannot be installed */
donateInit();
if(!framed)updWatch();
if(OWN)return;
if(path.slice(-1)==='/'){try{history.replaceState(history.state,'',page+location.search+location.hash)}catch(e){}}
var base=page.slice(0,-5);
function add(tag,attrs){var e=d.createElement(tag);for(var k in attrs)e.setAttribute(k,attrs[k]);h.appendChild(e);return e}
add('link',{rel:'manifest',href:'pwa/'+base+'.webmanifest'});
var old=d.querySelectorAll('link[rel="apple-touch-icon"]');for(var i=0;i<old.length;i++)old[i].parentNode.removeChild(old[i]);
add('link',{rel:'apple-touch-icon',href:'pwa/'+base+'-apple.png'});
add('meta',{name:'mobile-web-app-capable',content:'yes'});
add('meta',{name:'apple-mobile-web-app-capable',content:'yes'});
var t=add('meta',{name:'apple-mobile-web-app-title',content:(d.title||'').split('|')[0].trim()});
try{fetch('pwa/'+base+'.webmanifest').then(function(r){return r.json()}).then(function(m){if(m&&m.short_name)t.setAttribute('content',m.short_name)}).catch(function(){})}catch(e){}
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('app-sw.js',{scope:'./'+page}).catch(function(){})})}
/* ---- separate INSTALL button for this page ---- */
function installBtn(){
  var sa=window.matchMedia&&matchMedia('(display-mode: standalone)').matches||navigator.standalone;if(sa||/^android-app:/.test(document.referrer||''))return;
  var key='owh-inst-'+page,ev=null,b=null;
  try{if(localStorage.getItem(key))return}catch(e){}
  var ios=/iphone|ipad|ipod/i.test(navigator.userAgent)&&!/crios|fxios/i.test(navigator.userAgent);
  function show(){if(b)return;var st=d.createElement('style');
    st.textContent='.owh-inst{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:flex;align-items:center;gap:6px;background:#14181c;color:#fff;border:1px solid #ffc857;border-radius:999px;padding:4px 4px 4px 12px;font:700 12px/1 system-ui,sans-serif;letter-spacing:.06em;box-shadow:0 6px 18px rgba(0,0,0,.45)}.owh-inst button{appearance:none;border:0;background:#ffc857;color:#14181c;font:inherit;border-radius:999px;padding:8px 12px;cursor:pointer}.owh-inst .x{background:none;color:#aab;padding:6px 8px;font-size:15px}.owh-tip{position:fixed;left:12px;right:12px;bottom:calc(64px + env(safe-area-inset-bottom,0px));z-index:2147483000;background:#14181c;color:#fff;border:1px solid #ffc857;border-radius:12px;padding:10px 12px;font:500 14px/1.45 system-ui,sans-serif;max-width:420px}';
    d.head.appendChild(st);
    b=d.createElement('div');b.className='owh-inst';b.innerHTML='<span>APP</span><button type="button">INSTALL</button><button type="button" class="x" aria-label="Close">×</button>';
    b.children[1].onclick=function(){if(ev){ev.prompt();ev.userChoice.then(function(c){if(c&&c.outcome==='accepted')hide()});ev=null}
      else{var tp=d.createElement('div');tp.className='owh-tip';tp.textContent=ios?'Tap Share (⬆) then "Add to Home Screen" to install this page as its own app.':'Open the browser menu (⋮) and tap "Install app" / "Add to Home screen".';d.body.appendChild(tp);setTimeout(function(){tp.remove()},6000)}};
    b.children[2].onclick=function(){try{localStorage.setItem(key,Date.now())}catch(e){}hide()};
    d.body.appendChild(b);
    var hb=b;setTimeout(function(){if(b!==hb)return;hb.style.transition='opacity .4s';hb.style.opacity='0';setTimeout(function(){if(b===hb){try{localStorage.setItem(key,'1')}catch(e){}hide()}},420)},2000); /* auto-hide after 2 seconds */
    try{var ml=d.querySelector('link[rel="manifest"]');if(ml)fetch(ml.href).then(function(r){return r.json()}).then(function(m){if(b&&m&&m.short_name)b.firstChild.textContent=m.short_name.toUpperCase()}).catch(function(){})}catch(e){}}
  function hide(){if(b){b.remove();b=null}}
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;if(d.body)show();else window.addEventListener('load',show)});
  window.addEventListener('appinstalled',hide);
  if(ios)window.addEventListener('load',show);
}

/* ---- Support / Donate and Get latest version: no popup, no footer link, no floating button.
   Each app shows them inside its own Profile: OWHDON.card() returns the donate block as HTML, OWHUPD.run() refreshes the app. ---- */
function donateInit(){
  /* Donations go through Razorpay (owh-pay Worker, tool 'donate'). No phone number or UPI ID is shown. */
  function card(){
    if(window.OWH_PLAY)return ''; /* no donate inside the Play Store app (Google Play rules) */
    var amts=[51,101,251,501],b=amts.map(function(a){return '<a href="#" data-owhdon="'+a+'">&#8377;'+a+'</a>'}).join('');
    return '<b>&hearts; SUPPORT / DONATE</b><div class="note" style="margin:4px 0">If this app helps you, you can support it with any amount. Donating is optional, and every app stays free to try. Thank you!</div><div>'+b+'<a href="#" data-owhdon="other">OTHER AMOUNT</a></div><div class="note" style="margin-top:6px">Safe payment by Razorpay: UPI, cards, net banking or wallets.</div>';
  }
  function loadJs(src){return new Promise(function(a,b){if(window.OWH_PRICE)return a();var e=d.createElement('script');e.src=src;e.onload=a;e.onerror=b;d.head.appendChild(e)})}
  function donate(rs,btn){
    var old=btn?btn.innerHTML:'';if(btn)btn.innerHTML='&#8987;';
    loadJs('owh-pricing.js').then(function(){return window.OWH_PRICE.rzpPay({tool:'donate',plan:'donate',amount:rs,app:(d.title||'').split('|')[0].trim().slice(0,40)})})
    .then(function(ok){if(btn)btn.innerHTML=old;if(ok)alert('Thank you for your support! 🙏')})
    .catch(function(e){if(btn)btn.innerHTML=old;var m=(e&&e.message)||'';alert(/unknown app/.test(m)?'Online donation is being set up. Please try again a little later. Thank you!':'Donation could not start: '+(m||'please try again later'))});
  }
  d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-owhdon]');if(!b)return;e.preventDefault();var v=b.getAttribute('data-owhdon'),rs=+v;
    if(v==='other'){var x=prompt('Amount in rupees (10 to 50000):','100');if(x==null)return;rs=Math.round(+x);}
    if(!(rs>=10&&rs<=50000)){alert('Please enter an amount from Rs 10 to Rs 50000.');return}donate(rs,b)});
  window.OWHDON={card:card,donate:donate};
  /* Get latest version: clears the saved copy of the app on this phone and reloads. Data stays safe. */
  function upd(now){if(now!==true){try{if(!confirm('Get the latest version of this app? Your data stays safe.'))return}catch(e){}}
    var j=[];try{if(navigator.serviceWorker)j.push(navigator.serviceWorker.getRegistrations().then(function(r){return Promise.all(r.map(function(x){return x.unregister()}))}))}catch(e){}
    try{if(window.caches)j.push(caches.keys().then(function(k){return Promise.all(k.map(function(c){return caches.delete(c)}))}))}catch(e){}
    Promise.all(j).catch(function(){}).then(function(){var u=new URL(location.href);u.searchParams.set('_u',String(Date.now()));location.replace(u.toString())})}
  window.OWHUPD={run:upd};
}
/* ---- Update Available pill (all apps): when a newer version of this page is on the website, a small pill
   appears at the bottom left; one tap loads the new version. Data stays safe. My Diary has its own pill. ---- */
function updWatch(){
  if(/^(diary-app|pm|nifty-pulse|expense-tracker|road-racer|calcpad)\.html$/.test(page)||!window.fetch)return;
  var url=location.href.split('#')[0],base=null,last=0,shown=false;
  function hash(t){var x=5381;for(var i=0;i<t.length;i++)x=((x<<5)+x+t.charCodeAt(i))|0;return t.length+':'+x}
  function get(mode){var u=mode==='no-store'?url+(url.indexOf('?')<0?'?':'&')+'_v='+Date.now():url;
    return fetch(u,{cache:mode,credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(hash)}
  function pill(){if(shown||!d.body||d.getElementById('owhUpd'))return;shown=true;var st=d.createElement('style');
    st.textContent='#owhUpd{position:fixed;left:max(14px,env(safe-area-inset-left,0px));bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:2147483001;display:flex;align-items:center;gap:4px;padding:6px 6px 6px 14px;border-radius:24px;background:linear-gradient(135deg,#F97316,#EA580C);color:#fff;font:700 14px/1.2 system-ui,sans-serif;box-shadow:0 8px 22px rgba(194,65,12,.4);animation:owhUpdIn .35s ease-out;max-width:calc(100vw - 28px)}#owhUpd button{appearance:none;border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:6px 4px}#owhUpd .x{opacity:.85;font-size:17px;padding:4px 9px}@keyframes owhUpdIn{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}';
    d.head.appendChild(st);var b=d.createElement('div');b.id='owhUpd';b.setAttribute('role','status');
    b.innerHTML='<button type="button">🔄 Update Available · Tap To Update</button><button type="button" class="x" aria-label="Close">×</button>';
    b.children[0].onclick=function(){b.children[0].textContent='⏳ Updating…';window.OWHUPD.run(true)};
    b.children[1].onclick=function(){b.remove()};d.body.appendChild(b);if(window.owhUpdNoteWhenReady)owhUpdNoteWhenReady(b);else setTimeout(function(){window.owhUpdNote&&owhUpdNote(b)},3000)}
  function check(){if(shown||d.hidden)return;var now=Date.now();if(now-last<120000)return;last=now;
    (base?Promise.resolve(base):get('force-cache').then(function(h){base=h;return h})).then(function(){return get('no-store')}).then(function(h){if(base&&h!==base)pill()}).catch(function(){})}
  function start(){setTimeout(check,4000)}
  if(d.readyState==='complete')start();else window.addEventListener('load',start);
  d.addEventListener('visibilitychange',function(){if(!d.hidden)check()});
  setInterval(check,15*60000);
}
})();
/* every app and game gets the Update Available pill */
(function(){try{if(window.__owhUpd||document.querySelector('script[src*="owh-update.js"]'))return;var s=document.createElement('script');s.src='owh-update.js';s.async=true;(document.head||document.documentElement).appendChild(s)}catch(e){}})();
/* Install and user counter for every app page (Firestore dl/{page}: installs, users). Your own visits are not counted.
   Counts are shown only to the site owner unless Studio turns "Show to everyone" on. */
(function(){try{
  if(window.__owhDl)return;window.__owhDl=1;
  if(localStorage.getItem('owh_owner')==='1'||navigator.doNotTrack==='1')return;
  var pg=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'').toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,60)||'index';
  var P='ourworldhive',K='AIzaSyArH7k1zB2ByRDEEqd5v6yHUbs5uWDMWwM',R='projects/'+P+'/databases/(default)/documents';
  function bump(f){fetch('https://firestore.googleapis.com/v1/'+R+':commit?key='+K,{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
    body:JSON.stringify({writes:[{update:{name:R+'/dl/'+pg,fields:{}},updateMask:{fieldPaths:[]},updateTransforms:[{fieldPath:f,increment:{integerValue:'1'}}]}]})}).catch(function(){})}
  var uk='owhu_'+pg,ik='owhi_'+pg;
  if(!localStorage.getItem(uk)){localStorage.setItem(uk,'1');bump('users')}
  function inst(){try{if(localStorage.getItem(ik))return;localStorage.setItem(ik,'1')}catch(e){return}bump('installs')}
  window.addEventListener('appinstalled',inst);
  if((window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone)inst();
}catch(e){}})();
