/* PM Tracker service worker: shows push alerts when the app is closed. */
self.window=self;importScripts('firebase-config.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp(self.OWH_FIREBASE);const messaging=firebase.messaging();
messaging.onBackgroundMessage(function(p){var d=(p&&p.data)||{};return self.registration.showNotification(d.title||'PM Tracker',{body:d.body||'',icon:'pm-icon-192.png',badge:'pm-icon-192.png',tag:d.tag||'pm',data:{url:d.url||'pm.html'}})});
self.addEventListener('notificationclick',function(e){e.notification.close();var url=(e.notification.data&&e.notification.data.url)||'pm.html';e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(function(l){for(var i=0;i<l.length;i++){if(l[i].url.indexOf('pm.html')>=0&&'focus' in l[i]){try{l[i].postMessage({pmAlarm:1})}catch(x){}return l[i].focus()}}return clients.openWindow(url.split('#')[0]+'#alarm')}))});
self.addEventListener('install',function(){self.skipWaiting()});self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return /^pm-app-/.test(n)&&n!==PMC}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
/* Keeps the app files on the phone so PM Tracker opens without internet. The newest file is used from the next open. */
var PMC='pm-app-v6';
/* Firebase files have a fixed version number, so the phone keeps them and uses them straight away (fast start).
   The app files open from the saved copy at once and update in the background. */
self.addEventListener('fetch',function(e){var r=e.request;if(r.cache==='no-store')return; /* the Update Available check asks the website directly */if(r.method!=='GET')return;var u=new URL(r.url),same=u.origin===self.location.origin,ext=u.hostname==='www.gstatic.com'||u.hostname==='cdnjs.cloudflare.com';
 if(!same&&!ext)return;if(same&&!/\/(pm\.html|pm-config\.js|firebase-config\.js|pm-manifest\.webmanifest|pm-icon-\d+\.png)$/.test(u.pathname))return;
 var keep=function(res){if(res&&(res.ok||res.type==='opaque')){var c=res.clone();caches.open(PMC).then(function(x){x.put(r,c)}).catch(function(){})}return res};
 var cached=function(){return caches.open(PMC).then(function(c){return c.match(r,{ignoreSearch:true})})};
 if(ext){e.respondWith(cached().then(function(m){return m||fetch(r).then(keep)}));return}
 /* The page itself (pm.html): newest from the website when online (waits at most 2.5 s), else the saved copy. So the app and APK always open the latest version. */
 if(/\/pm\.html$/.test(u.pathname)){var net=fetch(r,{cache:'no-cache'}).then(keep);e.waitUntil(net.catch(function(){}));e.respondWith(cached().then(function(m){if(!m)return net.catch(function(){return Response.error()});return Promise.race([net.catch(function(){return m}),new Promise(function(ok){setTimeout(function(){ok(m)},2500)})])}));return}
 /* Other app files: open the saved copy at once and refresh it in the background. First visit uses the network. */
 e.respondWith(cached().then(function(m){var net=fetch(r,{cache:'no-cache'}).then(keep).catch(function(){return null});if(m){e.waitUntil(net);return m}return net.then(function(res){return res||Response.error()})}))});
