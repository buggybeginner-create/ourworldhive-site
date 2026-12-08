/* OurWorldHive: small "who am I" tag for every game. Copyright DUKEKRRISH. All rights reserved.
   Shows Guest or the signed-in name. Tap it to run a quick connection check. */
(function(){
if(window.__owhWho)return;window.__owhWho=1;
var D=document,el=null,panel=null,lastU=undefined;
function css(){var s=D.createElement('style');s.textContent='#owhwho{position:fixed;right:max(12px,env(safe-area-inset-right,0px));top:max(14px,env(safe-area-inset-top,0px));z-index:2147482000;width:22px;height:22px;border-radius:50%;background:#7a8794;border:2px solid #ffffffd9;box-shadow:0 0 0 3px #0008,0 2px 8px #0008;cursor:pointer;padding:0}#owhwho:before{content:"";position:absolute;inset:-12px}#owhwho.in{background:#22c55e}#owhwho.gs{background:#f59e0b}#owhwho.off{background:#ef4444}#owhwhop{position:fixed;left:8px;right:8px;top:46px;z-index:2147482001;background:#0b1d2cf2;color:#e6f4f2;border:1px solid #ffffff40;border-radius:14px;padding:12px;font:13px/1.45 system-ui,-apple-system,sans-serif;max-height:55vh;overflow:auto;white-space:pre-wrap;word-break:break-word}';(D.head||D.documentElement).appendChild(s)}
var LBL='';
function who(u){return u?(u.isAnonymous?'GUEST (anonymous)':'SIGNED IN as '+(u.displayName||u.email||'your account')):'GUEST (not connected)'}
function paint(u,ready){if(!el)return;var c;
 if(u&&!u.isAnonymous)c='in';else if(u)c='gs';else if(ready)c='off';else c='gs';
 LBL=who(u);if(pill)pill.hidden=!!(u&&!u.isAnonymous);el.className=c;el.setAttribute('aria-label',LBL)}
function watch(){var tries=0,t=setInterval(function(){tries++;
 try{if(window.firebase&&firebase.apps&&firebase.apps.length&&firebase.auth){clearInterval(t);var a=firebase.auth();paint(a.currentUser,true);a.onAuthStateChanged(function(u){lastU=u;paint(u,true)});return}}catch(e){}
 if(tries>400)clearInterval(t)},800)}
function load(u){return new Promise(function(res,rej){var s=D.createElement('script');s.src=u;s.onload=res;s.onerror=function(){rej(new Error('Could not load '+u))};D.head.appendChild(s)})}
async function check(){if(panel){panel.remove();panel=null;return}
 panel=D.createElement('div');panel.id='owhwhop';D.body.appendChild(panel);var out=[];var gn='';try{gn=localStorage.getItem('owh_bx_name')||''}catch(e){}out.push('\uD83D\uDFE2 green = signed in   \uD83D\uDFE1 yellow = guest   \uD83D\uDD34 red = not connected\nPlayer name: '+(gn||'(not set yet)')+'\nStatus: '+(LBL||'GUEST (not connected)')+'\n');var tx=D.createElement('div'),bb=D.createElement('div');panel.appendChild(tx);panel.appendChild(bb);bb.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;white-space:normal';function say(x){out.push(x);tx.textContent=out.join('\n');btns()}
 function btns(){bb.innerHTML='';var u=window.firebase&&firebase.auth&&firebase.apps&&firebase.apps.length?firebase.auth().currentUser:null;function mk(t,f){var b=D.createElement('button');b.textContent=t;b.style.cssText='min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #ffffff55;background:#ffffff1f;color:#fff;font:700 14px system-ui;cursor:pointer';b.onclick=f;bb.appendChild(b)}
  if(!u||u.isAnonymous)mk('SIGN IN WITH GOOGLE',signin);if(u&&!u.isAnonymous)mk('SIGN OUT',async function(){try{await firebase.auth().signOut();await firebase.auth().signInAnonymously()}catch(e){}say('Signed out. Now playing as GUEST.')})}
 async function signin(){try{if(!window.OWH_FIREBASE){say('Sign in needs the online connection.');return}say('Opening Google sign-in...');await doSignIn();var a=firebase.auth();var n=a.currentUser;if(!n||n.isAnonymous)return;try{if(n&&n.displayName&&!localStorage.getItem('owh_bx_name'))localStorage.setItem('owh_bx_name',n.displayName.split(' ').map(function(w){return w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()}).join(' '))}catch(e){}say('SIGNED IN as '+(n.displayName||n.email))}catch(e){say('SIGN IN FAILED: '+(e.code||e.message)+'\n'+(/unauthorized-domain/.test(e.code||'')?'Fix: Firebase Console > Authentication > Settings > Authorized domains > add ourworldhive.com.':/operation-not-allowed/.test(e.code||'')?'Fix: Firebase Console > Authentication > Sign-in method > turn ON Google.':/popup/.test(e.code||'')?'Allow popups for this site and try again.':''))}}
 say('Checking the connection...');
 try{
  if(!window.OWH_FIREBASE){say('No Firebase config on this page (offline-only game).');return}
  var b='https://www.gstatic.com/firebasejs/10.12.2/';
  if(!window.firebase)await load(b+'firebase-app-compat.js');if(!firebase.auth)await load(b+'firebase-auth-compat.js');if(!firebase.firestore)await load(b+'firebase-firestore-compat.js');
  if(!firebase.apps.length)firebase.initializeApp(window.OWH_FIREBASE);
  var a=firebase.auth();
  if(a.currentUser)say('Login: '+(a.currentUser.isAnonymous?'GUEST (anonymous)':'SIGNED IN as '+(a.currentUser.displayName||a.currentUser.email))+'\nUser id: '+a.currentUser.uid);
  else{try{await a.signInAnonymously();say('Login: GUEST (anonymous) created OK\nUser id: '+a.currentUser.uid)}catch(e){say('LOGIN FAILED: '+(e.code||e.message)+'\n'+(/admin-restricted|operation-not-allowed/.test(e.code||'')?'Fix: Firebase Console > Authentication > Sign-in method > turn ON "Anonymous".':'Check the internet and try again.'));return}}
  try{var q=await firebase.firestore().collection('hr_rooms').where('st','==','lobby').limit(1).get();say('Rooms read: OK ('+q.size+' open)')}
  catch(e){say('ROOMS READ FAILED: '+(e.code||e.message)+'\n'+(/permission/.test(e.code||e.message||'')?'Fix: publish the Firestore rules (Rules tab > Publish).':''));return}
  say('All good. If a room still does not open, tell Claude exactly what you saw.')
 }catch(e){say('Check failed: '+(e.code||e.message||e))}}

var pill=null;
function pillCss(){var s=D.createElement('style');s.textContent='#owhsi{position:fixed;right:calc(max(12px,env(safe-area-inset-right,0px)) + 34px);top:max(10px,env(safe-area-inset-top,0px));z-index:2147482000;height:30px;padding:0 12px;border-radius:15px;border:1px solid #ffffffa0;background:#1a73e8;color:#fff;font:700 12px system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;box-shadow:0 2px 8px #0008}#owhsi[hidden]{display:none}html.bf #owhsi{top:58px;right:46px}';D.head.appendChild(s)}
async function fbReady(){if(!window.OWH_FIREBASE)throw new Error('No Firebase config');var b='https://www.gstatic.com/firebasejs/10.12.2/';if(!window.firebase)await load(b+'firebase-app-compat.js');if(!firebase.auth)await load(b+'firebase-auth-compat.js');if(!firebase.apps.length)firebase.initializeApp(window.OWH_FIREBASE);return firebase.auth()}
function keepName(n){try{if(n&&n.displayName&&!localStorage.getItem('owh_bx_name'))localStorage.setItem('owh_bx_name',n.displayName.split(' ').map(function(w){return w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()}).join(' '))}catch(e){}}
function isApp(){try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}}
/* Popup first; installed apps and blocked popups fall back to a full-page Google sign-in (redirect) */
async function doSignIn(){var a=await fbReady(),pr=new firebase.auth.GoogleAuthProvider();pr.setCustomParameters({prompt:'select_account'});var u=a.currentUser;
 function redir(){try{sessionStorage.setItem('owh_who_redir','1')}catch(e){}return (u&&u.isAnonymous)?u.linkWithRedirect(pr):a.signInWithRedirect(pr)}
 if(isApp())return redir();
 try{try{if(u&&u.isAnonymous)await u.linkWithPopup(pr);else await a.signInWithPopup(pr)}catch(e){if(e.code==='auth/credential-already-in-use'&&e.credential)await a.signInWithCredential(e.credential);else throw e}}
 catch(e){if(/popup-blocked|operation-not-supported|cancelled-popup|web-storage-unsupported|internal-error/.test(e.code||''))return redir();throw e}
 keepName(a.currentUser);paint(a.currentUser,true);return a.currentUser}
async function finishRedirect(){var f=null;try{f=sessionStorage.getItem('owh_who_redir')}catch(e){}if(!f)return;try{sessionStorage.removeItem('owh_who_redir')}catch(e){}
 try{var a=await fbReady();var r=await a.getRedirectResult();if(r&&r.user){keepName(r.user);paint(r.user,true)}}
 catch(e){if(e.code==='auth/credential-already-in-use'&&e.credential){try{await firebase.auth().signInWithCredential(e.credential);keepName(firebase.auth().currentUser);return}catch(x){}}
  if(!panel)await check();if(panel)panel.firstChild.textContent+='\nSIGN IN FAILED: '+(e.code||e.message)+'\n'+(/unauthorized-domain/.test(e.code||'')?'Fix: Firebase Console > Authentication > Settings > Authorized domains > add ourworldhive.com.':'If it keeps failing: Chrome settings > Site settings > Third-party cookies > allow for ourworldhive.com.')}}
async function pillGo(){if(!window.OWH_FIREBASE){return}
 try{await doSignIn()}catch(e){if(!panel)await check();if(panel)panel.firstChild.textContent+='\nSIGN IN FAILED: '+(e.code||e.message)+'\n'+(/unauthorized-domain/.test(e.code||'')?'Fix: Firebase Console > Authentication > Settings > Authorized domains > add ourworldhive.com.':/operation-not-allowed/.test(e.code||'')?'Fix: Firebase Console > Authentication > Sign-in method > turn ON Google.':/popup/.test(e.code||'')?'Allow popups for this site and try again.':'')}}
window.OWH_WHO={ready:function(){return fbReady()},signIn:function(){return pillGo()},signOut:async function(){try{var a=await fbReady();await a.signOut();try{await a.signInAnonymously()}catch(e){}paint(a.currentUser,true)}catch(e){}},
 user:function(){try{return window.firebase&&firebase.apps&&firebase.apps.length?firebase.auth().currentUser:null}catch(e){return null}},isIn:function(){var u=window.OWH_WHO.user();return !!(u&&!u.isAnonymous)}};
function pillInit(){pillCss();pill=D.createElement('button');pill.id='owhsi';pill.type='button';pill.textContent='SIGN IN';pill.onclick=pillGo;D.body.appendChild(pill)}
function init(){if(!D.body)return;pillInit();css();el=D.createElement('div');el.id='owhwho';el.setAttribute('role','button');el.addEventListener('click',check);D.body.appendChild(el);paint(null,false);watch();finishRedirect()}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',init);else init();
})();
