/* OWHDrive: back up an app's data to the user's own Google Drive and restore it.
   Uses only the "drive.file" permission: the app sees only files it made itself, never the rest of the Drive.
   Sign-in for Drive runs on a separate Firebase instance, so it never changes who is logged in to the app.
   (c) DUKEKRRISH. All rights reserved. */
(function(){
  if(window.OWHDrive) return;
  var SCOPE='https://www.googleapis.com/auth/drive.file',KEEP=30,TK='owh_drv_tok',
      FB='https://www.gstatic.com/firebasejs/10.12.2/';
  function loadJs(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
  async function fbApp(){
    if(!window.OWH_FIREBASE) throw new Error('Firebase settings are missing on this page.');
    if(!window.firebase||!firebase.initializeApp){await loadJs(FB+'firebase-app-compat.js')}
    if(!firebase.auth){await loadJs(FB+'firebase-auth-compat.js')}
    var a=(firebase.apps||[]).find(function(x){return x.name==='owhdrive'});
    return a||firebase.initializeApp(window.OWH_FIREBASE,'owhdrive');
  }
  function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function cached(){try{var t=JSON.parse(sessionStorage.getItem(TK)||'null');if(t&&t.t&&Date.now()<t.exp)return t}catch(e){}return null}
  function hintEmail(){try{var a=window.firebase&&firebase.apps&&firebase.apps.find(function(x){return x.name==='[DEFAULT]'}),u=a&&a.auth&&a.auth().currentUser;return(u&&u.email)||lsGet('owh_drv_email')||''}catch(e){return lsGet('owh_drv_email')||''}}
  /* Android app (MediTrack and others that offer OwhNative.driveOk): the phone's own Google account gives the Drive token */
  function nat(){try{return !!(window.OwhNative&&OwhNative.driveOk&&OwhNative.driveOk())}catch(e){return false}}
  window.__owhTok=window.__owhTok||{};
  if(!window.owhNtok)window.owhNtok=function(req,t,em,err){var h=window.__owhTok[req];if(!h)return;delete window.__owhTok[req];if(t)h.ok(t,em);else{var e=new Error(err||'Google did not give permission.');if(err==='need-tap')e.code='need-tap';h.no(e)}};
  function natToken(interactive){return new Promise(function(ok,no){var id='d'+Date.now()+Math.random().toString(36).slice(2,6);
    window.__owhTok[id]={ok:function(t,em){if(em)lsSet('owh_drv_email',em);try{sessionStorage.setItem(TK,JSON.stringify({t:t,exp:Date.now()+45*60000,em:em||''}))}catch(e){}ok(t)},no:no};
    OwhNative.token(id,'drive',lsGet('owh_drv_email')||'',interactive?1:0);
    setTimeout(function(){if(window.__owhTok[id]){delete window.__owhTok[id];no(new Error('Google did not answer. Try again.'))}},90000)})}
  /* interactive=true only from a tap: Google shows its window */
  async function token(interactive){
    var c=cached();if(c)return c.t;
    if(nat()){if(!interactive&&!lsGet('owh_drv_email')){var e0=new Error('need-tap');e0.code='need-tap';throw e0}return natToken(interactive)}
    if(!interactive){var e=new Error('need-tap');e.code='need-tap';throw e}
    var app=await fbApp(),p=new firebase.auth.GoogleAuthProvider();p.addScope(SCOPE);
    var h=hintEmail();p.setCustomParameters(h?{login_hint:h}:{prompt:'select_account'});
    var r=await app.auth().signInWithPopup(p),tk=r&&r.credential&&r.credential.accessToken;
    if(!tk)throw new Error('Google did not give Drive permission.');
    var em=(r.user&&r.user.email)||'';if(em)lsSet('owh_drv_email',em);
    try{sessionStorage.setItem(TK,JSON.stringify({t:tk,exp:Date.now()+50*60000,em:em}))}catch(e){}
    return tk;
  }
  async function api(url,opt,interactive){
    var tk=await token(interactive),o=Object.assign({},opt||{});o.headers=Object.assign({Authorization:'Bearer '+tk},o.headers||{});
    var r=await fetch(url.indexOf('http')===0?url:'https://www.googleapis.com/drive/v3/'+url,o);
    if(r.status===401){try{if(nat()&&OwhNative.dropToken)OwhNative.dropToken(tk)}catch(e){}try{sessionStorage.removeItem(TK)}catch(e){}var e1=new Error('need-tap');e1.code='need-tap';throw e1}
    if(!r.ok){var t='';try{t=(await r.json()).error.message}catch(e){}throw new Error(t||('Drive error '+r.status))}
    return o.raw?r:r.json();
  }
  var q=function(s){return String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'")};
  async function folder(name,interactive){
    var key='owh_drv_fold_'+name,id=lsGet(key);
    if(id){try{var f=await api('files/'+id+'?fields=id,trashed',null,interactive);if(f&&!f.trashed)return id}catch(e){if(e.code==='need-tap')throw e}}
    var l=await api('files?q='+encodeURIComponent("name='"+q(name)+"' and mimeType='application/vnd.google-apps.folder' and trashed=false")+'&fields=files(id)&spaces=drive',null,interactive);
    id=l.files&&l.files[0]&&l.files[0].id;
    if(!id){var c=await api('files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name,mimeType:'application/vnd.google-apps.folder'})},interactive);id=c.id}
    lsSet(key,id);return id;
  }
  async function list(name,interactive){
    var f=await folder(name,interactive),l=await api('files?q='+encodeURIComponent("'"+f+"' in parents and trashed=false")+'&orderBy=createdTime desc&pageSize=100&fields=files(id,name,size,createdTime)',null,interactive);
    return l.files||[];
  }
  /* o = {app:'vansh', folder:'Vansh Family Tree Backup', prefix:'vansh', data:{...}, tap:true} */
  async function backup(o){
    var f=await folder(o.folder,o.tap),d=new Date(),pad=function(n){return String(n).padStart(2,'0')},
        nm=(o.prefix||o.app)+'-'+d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'-'+pad(d.getHours())+pad(d.getMinutes())+'.json',
        body=JSON.stringify({app:o.app,made:d.toISOString(),data:o.data}),
        meta=new Blob([JSON.stringify({name:nm,parents:[f]})],{type:'application/json'}),fd=new FormData();
    fd.append('metadata',meta);fd.append('file',new Blob([body],{type:'application/json'}));
    var r=await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',{method:'POST',body:fd},o.tap);
    lsSet('owh_drv_last_'+o.app,String(Date.now()));
    try{var all=await list(o.folder,o.tap);all.slice(KEEP).forEach(function(x){api('files/'+x.id,{method:'DELETE',raw:true},false).catch(function(){})})}catch(e){}
    return {id:r.id,name:nm,size:body.length};
  }
  async function read(id,tap){var r=await api('files/'+id+'?alt=media',{raw:true},tap);var j=await r.json();return j&&j.data!==undefined?j.data:j}
  /* one live data file per app (synced between phone, laptop and Drive) */
  async function fileId(app,fold,name,tap){
    var key='owh_drv_file_'+app,id=lsGet(key);
    if(id){try{var f=await api('files/'+id+'?fields=id,trashed',null,tap);if(f&&!f.trashed)return id}catch(e){if(e.code==='need-tap')throw e}}
    var fo=await folder(fold,tap),l=await api('files?q='+encodeURIComponent("'"+fo+"' in parents and name='"+q(name)+"' and trashed=false")+'&orderBy=modifiedTime desc&fields=files(id)',null,tap);
    id=l.files&&l.files[0]&&l.files[0].id||'';if(id)lsSet(key,id);return id;
  }
  async function pull(o){var id=await fileId(o.app,o.folder,o.file,o.tap);if(!id)return null;var r=await api('files/'+id+'?alt=media',{raw:true},o.tap);try{return await r.json()}catch(e){return null}}
  async function push(o){
    var id=await fileId(o.app,o.folder,o.file,o.tap),body=new Blob([JSON.stringify(o.data)],{type:'application/json'});
    if(id){await api('https://www.googleapis.com/upload/drive/v3/files/'+id+'?uploadType=media&fields=id',{method:'PATCH',body:body},o.tap)}
    else{var fo=await folder(o.folder,o.tap),fd=new FormData();fd.append('metadata',new Blob([JSON.stringify({name:o.file,parents:[fo]})],{type:'application/json'}));fd.append('file',body);
      var r=await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',body:fd},o.tap);lsSet('owh_drv_file_'+o.app,r.id)}
    lsSet('owh_drv_sync_'+o.app,String(Date.now()));return true;
  }
  /* pictures and other files (MediTrack photos): putFile -> Drive id, getFile -> Blob, delFile */
  async function putFile(o){var fo=await folder(o.folder,o.tap),fd=new FormData();
    fd.append('metadata',new Blob([JSON.stringify({name:o.name,parents:[fo]})],{type:'application/json'}));fd.append('file',o.blob);
    var r=await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',body:fd},o.tap);return r.id}
  async function getFile(id,tap){var r=await api('files/'+id+'?alt=media',{raw:true},tap);return await r.blob()}
  async function delFile(id){await api('files/'+id,{method:'DELETE',raw:true},false);return true}
  function synced(app){return +(lsGet('owh_drv_sync_'+app)||0)}
  function linked(){return !!lsGet('owh_drv_email')}
  function signOut(){try{sessionStorage.removeItem(TK)}catch(e){}try{Object.keys(localStorage).forEach(function(k){if(/^owh_drv_(email|fold_|file_)/.test(k))localStorage.removeItem(k)})}catch(e){}}
  function last(app){return +(lsGet('owh_drv_last_'+app)||0)}
  function auto(app,v){if(v!==undefined)lsSet('owh_drv_auto_'+app,String(v));return +(lsGet('owh_drv_auto_'+app)||0)}
  function due(app){var d=auto(app);return d>0&&Date.now()-last(app)>=d*864e5}
  function ready(){return !!cached()||(nat()&&!!lsGet('owh_drv_email'))}
  function email(){var c=cached();return (c&&c.em)||lsGet('owh_drv_email')||''}
  function why(e){var m=String((e&&e.message)||e||'');
    if(e&&e.code==='need-tap')return 'Tap the button to allow Google Drive.';
    if(/popup-closed|cancelled-popup/i.test(m)||(e&&/popup-closed|cancelled-popup/.test(e.code||'')))return 'The Google window was closed. Tap again and allow it.';
    if(e&&/popup-blocked/.test(e.code||''))return 'The Google window was blocked. Allow pop-ups for this site and tap again.';
    if(/has not been used|is disabled|accessNotConfigured/i.test(m))return 'Google Drive API is not switched on for this app yet.';
    if(/network|Failed to fetch/i.test(m))return 'No internet. Check the connection and try again.';
    return m||'Something went wrong.'}
  function ago(t){if(!t)return 'never';var d=Math.floor((Date.now()-t)/864e5);return d<1?'today':d===1?'yesterday':d+' days ago'}
  window.OWHDrive={putFile:putFile,getFile:getFile,delFile:delFile,pull:pull,push:push,synced:synced,linked:linked,signOut:signOut,token:token,backup:backup,list:list,read:read,last:last,auto:auto,due:due,ready:ready,email:email,why:why,ago:ago};
})();
