/* Hands-On Hub VFD simulators: NEW MOTOR tab.
   Enter the data from the motor rating plate (nameplate). The tab shows which drive parameter each value goes to,
   saves motors in this browser (shared by all VFD simulators), lets the user edit/delete them, and can load them
   into the simulated drive.
   Usage: VfdMotor.mount(box, api)
   api = {title, lang(), get(id), meta(id), set(id,v), busy(), after(), pid(id),
          rows:[{id, f:'kw'|'v'|'a'|'hz'|'rpm'|'pf'|'poles'|'nl'|function(m){return value}, back:true|false, n:[en,hi,hg]}],
          how:[en,hi,hg], next:[en,hi,hg]}
   © 2026 DUKEKRRISH · ourworldhive.com */
(function(){
"use strict";
var KEY='owhVfdMotors';
var T={
 tab:['Motor','मोटर','Motor'],
 ttl:['New motor · nameplate data','नई मोटर · नेमप्लेट डेटा','New motor · nameplate data'],
 intro:['Read these values from the motor rating plate. Each value goes into the drive parameter shown below. Motors you save stay in this browser and can be used in every VFD simulator of the Hands-On Hub.','ये मान मोटर की रेटिंग प्लेट से पढ़ें। हर मान नीचे दिखाए गए ड्राइव पैरामीटर में जाता है। सेव की गई मोटरें इसी ब्राउज़र में रहती हैं और Hands-On Hub के हर VFD सिमुलेटर में इस्तेमाल हो सकती हैं।','Ye values motor ki rating plate se padho. Har value neeche dikhaye drive parameter me jaati hai. Save ki motors isi browser me rehti hain aur Hands-On Hub ke har VFD simulator me use ho sakti hain.'],
 name:['Motor name / tag','मोटर नाम / टैग','Motor name / tag'],namePh:['e.g. ID Fan motor M-101','जैसे ID Fan मोटर M-101','jaise ID Fan motor M-101'],
 kw:['Rated power','रेटेड पावर','Rated power'],v:['Rated voltage','रेटेड वोल्टेज','Rated voltage'],a:['Rated current','रेटेड करंट','Rated current'],
 hz:['Rated frequency','रेटेड फ़्रीक्वेंसी','Rated frequency'],rpm:['Rated speed','रेटेड स्पीड','Rated speed'],pf:['Power factor cos φ','पावर फ़ैक्टर cos φ','Power factor cos φ'],
 poles:['Number of poles','पोल की संख्या','Number of poles'],nl:['No-load current','नो-लोड करंट','No-load current'],
 opt:['optional','वैकल्पिक','optional'],auto:['auto','ऑटो','auto'],
 polesN:['Worked out from frequency and speed (120 × f ÷ rpm). Change it only if the plate says otherwise.','फ़्रीक्वेंसी और स्पीड से निकाला गया (120 × f ÷ rpm)। प्लेट पर अलग लिखा हो तभी बदलें।','Frequency aur speed se nikala (120 × f ÷ rpm). Plate par alag likha ho tabhi badlo.'],
 map:['Goes into these parameters','ये पैरामीटर भरेंगे','Ye parameters bharenge'],
 cPar:['Parameter','पैरामीटर','Parameter'],cNew:['New','नया','Naya'],cNow:['Present','वर्तमान','Present'],
 est:['estimated','अनुमानित','estimated'],
 clamp:['outside this drive\'s range ({r}); set to the limit. This motor may not suit this drive model.','इस ड्राइव की रेंज ({r}) से बाहर; सीमा पर सेट होगा। यह मोटर इस ड्राइव मॉडल के लिए शायद ठीक नहीं।','is drive ki range ({r}) se bahar; limit par set hoga. Ye motor is drive model ke liye shayad theek nahi.'],
 noopt:['value not allowed here; left unchanged.','यह मान यहाँ मान्य नहीं; नहीं बदला।','ye value yahan allowed nahi; nahi badla.'],
 save:['Save motor','मोटर सेव करें','Motor save karo'],saveNew:['Save as new','नई के रूप में सेव','New ke roop me save'],clear:['New / clear','नई / साफ़','New / clear'],
 def:['Reset to default','डिफ़ॉल्ट पर लाएँ','Default par lao'],
 defQ:['Set the motor parameters in the table back to their factory default values?','टेबल के मोटर पैरामीटर फ़ैक्टरी डिफ़ॉल्ट मानों पर लौटाएँ?','Table ke motor parameters factory default values par wapas karein?'],
 okDef:['Back to default: {n} parameters changed.','डिफ़ॉल्ट पर लौटे: {n} पैरामीटर बदले।','Default par wapas: {n} parameters badle.'],
 cDef:['Default','डिफ़ॉल्ट','Default'],
 apply:['Load into drive','ड्राइव में डालें','Drive me daalo'],read:['Read from drive','ड्राइव से पढ़ें','Drive se padho'],
 saved:['Saved motors','सेव की गई मोटरें','Saved motors'],none:['No motor saved yet. Fill the nameplate data and press Save motor.','अभी कोई मोटर सेव नहीं। नेमप्लेट डेटा भरें और मोटर सेव करें दबाएँ।','Abhi koi motor save nahi. Nameplate data bharo aur Motor save karo dabao.'],
 edit:['Edit','बदलें','Edit'],use:['Load into drive','ड्राइव में डालें','Drive me daalo'],del:['Delete','हटाएँ','Delete'],
 delQ:['Delete motor "{n}" from this browser?','इस ब्राउज़र से मोटर "{n}" हटाएँ?','Is browser se motor "{n}" delete karein?'],
 editing:['Editing: {n}','बदल रहे हैं: {n}','Edit ho raha: {n}'],
 need:['Fill rated power, voltage, current, frequency and speed first.','पहले रेटेड पावर, वोल्टेज, करंट, फ़्रीक्वेंसी और स्पीड भरें।','Pehle rated power, voltage, current, frequency aur speed bharo.'],
 needName:['Give the motor a name / tag.','मोटर का नाम / टैग दें।','Motor ka naam / tag do.'],
 slipBad:['Rated speed must be a little below synchronous speed (120 × f ÷ poles). Check speed and poles.','रेटेड स्पीड सिंक्रोनस स्पीड (120 × f ÷ पोल) से थोड़ी कम होनी चाहिए। स्पीड और पोल जाँचें।','Rated speed synchronous speed (120 × f ÷ poles) se thodi kam honi chahiye. Speed aur poles check karo.'],
 okSave:['Motor saved in this browser.','मोटर इस ब्राउज़र में सेव हो गई।','Motor is browser me save ho gayi.'],
 okApply:['Loaded into the drive: {n} parameters changed.','ड्राइव में डाला: {n} पैरामीटर बदले।','Drive me daala: {n} parameters badle.'],
 busy:['Stop the drive first. Motor data can be changed only when the drive is stopped.','पहले ड्राइव रोकें। मोटर डेटा केवल रुकी ड्राइव में बदलता है।','Pehle drive roko. Motor data sirf ruki drive me badalta hai.'],
 applyQ:['Load "{n}" into the simulated drive? The parameters in the table will be changed.','"{n}" को सिमुलेटेड ड्राइव में डालें? टेबल के पैरामीटर बदल जाएँगे।','"{n}" ko simulated drive me daalein? Table ke parameters badal jaayenge.'],
 okRead:['Present drive values copied into the form.','ड्राइव के वर्तमान मान फ़ॉर्म में आ गए।','Drive ki present values form me aa gayi.'],
 howT:['On the real drive (keypad)','असली ड्राइव पर (कीपैड से)','Real drive par (keypad se)'],nextT:['After entering the data','डेटा डालने के बाद','Data daalne ke baad'],
 bk:['Backup','बैकअप','Backup'],exp:['Export file','फ़ाइल एक्सपोर्ट','File export'],imp:['Import file','फ़ाइल इम्पोर्ट','File import'],
 bkN:['Saved motors live only in this browser. Export a file to keep a copy or move them to another phone or PC.','सेव मोटरें केवल इसी ब्राउज़र में हैं। कॉपी रखने या दूसरे फ़ोन/PC में ले जाने के लिए फ़ाइल एक्सपोर्ट करें।','Saved motors sirf isi browser me hain. Copy rakhne ya doosre phone/PC me le jaane ke liye file export karo.'],
 impOk:['{n} motors imported.','{n} मोटरें इम्पोर्ट हुईं।','{n} motors import hui.'],impBad:['This file is not a motor list from this site.','यह फ़ाइल इस साइट की मोटर लिस्ट नहीं है।','Ye file is site ki motor list nahi hai.'],
 stor:['This browser does not allow saving (private mode?).','यह ब्राउज़र सेव नहीं करने देता (प्राइवेट मोड?)।','Ye browser save nahi karne deta (private mode?).'],
 disc:['Training purpose only. Always follow the drive manual and the actual motor rating plate.','केवल प्रशिक्षण के लिए। हमेशा ड्राइव मैनुअल और असली मोटर रेटिंग प्लेट का पालन करें।','Sirf training ke liye. Hamesha drive manual aur asli motor rating plate follow karo.']
};
var F=[['name','','text'],['kw','kW'],['v','V'],['a','A'],['hz','Hz'],['rpm','rpm'],['pf','',null,1],['poles',''],['nl','A',null,1]];
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function load(){try{var a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}}
function store(a){try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch(e){return false}}
function num(x){if(x==null||String(x).trim()==='')return null;var n=+String(x).replace(',','.');return isFinite(n)?n:null}
function autoPoles(m){if(!m.hz||!m.rpm)return null;var p=2*Math.floor(60*m.hz/m.rpm);return p>=2?p:2}
function mount(box,api){
  if(!box)return;
  function L(a){var l=api.lang();return a[l==='hi'?1:(l==='hg'||l==='hn')?2:0]||a[0]}
  var st=document.createElement('style');
  st.textContent='.vm-wrap{grid-column:1/-1;display:flex;flex-direction:column;gap:12px;max-width:900px;width:100%;margin:0 auto}'+
   '.vm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}'+
   '.vm-f label{display:block;font:600 11.5px var(--f-key,system-ui);letter-spacing:.05em;text-transform:uppercase;color:var(--ink2,#a9b3bc);margin-bottom:4px}'+
   '.vm-f label em{font-style:normal;text-transform:none;letter-spacing:0;color:var(--ink3,#77828c);font-weight:500}'+
   '.vm-in{width:100%;box-sizing:border-box;background:#1d2226;border:1px solid var(--line,#3f4851);border-radius:10px;color:var(--ink,#e8ecef);font:500 16px var(--f-ui,system-ui);padding:10px 12px}'+
   '.vm-in:focus{outline:2px solid var(--accent,#6fa8dc);outline-offset:1px}.vm-f.wide{grid-column:1/-1}'+
   '.vm-u{position:relative}.vm-u span{position:absolute;right:10px;top:50%;transform:translateY(-50%);font:600 12px var(--f-mono,monospace);color:var(--ink3,#77828c);pointer-events:none}.vm-u .vm-in{padding-right:44px}'+
   '.vm-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.vm-btns .btn{flex:1 1 140px}'+
   '.vm-tb{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}.vm-tb th{font:600 11px var(--f-key,system-ui);letter-spacing:.06em;text-transform:uppercase;color:var(--ink3,#77828c);text-align:left;padding:4px 6px;border-bottom:1px solid var(--line,#3f4851)}'+
   '.vm-tb td{padding:6px;border-bottom:1px dashed var(--line,#3f4851);vertical-align:top}.vm-tb td b{font:600 13px var(--f-mono,monospace);color:var(--seg-on,#ff5b4a);white-space:nowrap}'+
   '.vm-tb td.v{font-family:var(--f-mono,monospace);white-space:nowrap;text-align:right}.vm-tb td.chg{color:#ffe7b3}.vm-tb small{display:block;color:var(--ink3,#77828c);font-size:12px;margin-top:2px;line-height:1.35}.vm-tb small.w{color:#ffb4a8}'+
   '.vm-it{background:#1d2226;border:1px solid var(--line,#3f4851);border-radius:10px;padding:10px 12px;margin-top:8px}.vm-it h4{margin:0;font-size:15px}.vm-it p{margin:3px 0 0;font:500 12.5px var(--f-mono,monospace);color:var(--ink2,#a9b3bc)}'+
   '.vm-it .vm-btns{margin-top:8px}.vm-it .vm-btns .btn{flex:1 1 90px;padding-top:7px;padding-bottom:7px}'+
   '.vm-msg{font-size:13.5px;margin:10px 0 0;padding:8px 10px;border-radius:8px;background:#22313f;color:#d6e8f7}.vm-msg.bad{background:#3a2422;color:#ffd9d4}.vm-msg:empty{display:none}'+
   '@media(max-width:520px){.tabs .tab{font-size:10.5px;letter-spacing:.01em}}'+
   '.vm-ol{margin:6px 0 0;padding-left:20px;font-size:13.5px;line-height:1.5}.vm-ed{font:600 12px var(--f-key,system-ui);letter-spacing:.05em;text-transform:uppercase;color:#ffe7b3;margin-top:6px}';
  document.head.appendChild(st);
  box.innerHTML='<div class="vm-wrap"><div class="card"><h3 class="vm-t"></h3><p class="note vm-i" style="margin-top:6px"></p><div class="vm-ed"></div><div class="vm-grid"></div>'+
   '<p class="note vm-pn" style="margin:8px 0 0"></p><div class="vm-btns"><button class="btn go" data-a="save"></button><button class="btn" data-a="savenew"></button><button class="btn" data-a="clear"></button></div><p class="vm-msg"></p></div>'+
   '<div class="card"><h3 class="vm-mt"></h3><table class="vm-tb"><thead><tr><th class="h1"></th><th class="h2" style="text-align:right"></th><th class="h3" style="text-align:right"></th><th class="h4" style="text-align:right"></th></tr></thead><tbody></tbody></table>'+
   '<div class="vm-btns"><button class="btn amb" data-a="apply"></button><button class="btn link" data-a="read"></button><button class="btn st" data-a="def"></button></div><p class="vm-msg vm-msg2"></p></div>'+
   '<div class="card"><h3 class="vm-st"></h3><div class="vm-list"></div></div>'+
   '<div class="card"><h3 class="vm-ht"></h3><ol class="vm-ol vm-how"></ol><div class="sub vm-nt" style="margin-top:12px"></div><ol class="vm-ol vm-next"></ol></div>'+
   '<div class="card"><h3 class="vm-bt"></h3><p class="note vm-bn" style="margin-top:6px"></p><div class="vm-btns"><button class="btn" data-a="exp"></button><button class="btn" data-a="imp"></button></div><input type="file" accept=".json,application/json" class="vm-file" hidden></div>'+
   '<p class="disc vm-d"></p></div>';
  var q=function(s){return box.querySelector(s)},grid=q('.vm-grid'),msg=q('.vm-msg'),msg2=q('.vm-msg2'),editId=null,shown=false;
  grid.innerHTML=F.map(function(f){var k=f[0];return '<div class="vm-f'+(k==='name'?' wide':'')+'"><label for="vm-'+k+'"></label>'+
    (f[2]==='text'?'<input class="vm-in" id="vm-'+k+'" maxlength="60" autocomplete="off">':'<div class="vm-u"><input class="vm-in" id="vm-'+k+'" inputmode="decimal" autocomplete="off"><span>'+f[1]+'</span></div>')+'</div>'}).join('');
  function inp(k){return q('#vm-'+k)}
  function form(){var m={name:inp('name').value.trim()};F.forEach(function(f){if(f[0]!=='name')m[f[0]]=num(inp(f[0]).value)});
    m.polesAuto=m.poles==null;if(m.poles==null)m.poles=autoPoles(m);return m}
  function fill(m){F.forEach(function(f){var k=f[0];inp(k).value=(k==='poles'&&m.polesAuto)?'':(m[k]==null?'':m[k])});refresh()}
  function val(r,m){var f=r.f;if(typeof f==='function')return f(m);return m[f]}
  function plan(m){
    return api.rows.map(function(r){var me=api.meta(r.id);if(!me)return null;var x=val(r,m),o={r:r,me:me,now:api.get(r.id),raw:x,w:''};
      if(x==null||!isFinite(x)){o.v=null;return o}
      var opts=me.opts;if(opts){if(opts.some(function(p){return String(p[0])===String(x)}))o.v=x;else{o.v=null;o.w=L(T.noopt)}return o}
      var d=me.dec||0,y=+(+x).toFixed(d);
      if(me.min!=null&&y<me.min){o.w=L(T.clamp).replace('{r}',me.min+' … '+me.max+(me.unit?' '+me.unit:''));y=me.min}
      if(me.max!=null&&y>me.max){o.w=L(T.clamp).replace('{r}',me.min+' … '+me.max+(me.unit?' '+me.unit:''));y=me.max}
      o.v=y;return o}).filter(Boolean);
  }
  function show(me,v){if(v==null||v==='')return '—';if(me.opts){for(var i=0;i<me.opts.length;i++)if(String(me.opts[i][0])===String(v))return String(v);return String(v)}
    return (+v).toFixed(me.dec||0)+(me.unit?' '+me.unit:'')}
  function refresh(){
    var m=form();inp('poles').placeholder=m.poles?L(T.auto)+': '+m.poles:L(T.auto);
    inp('nl').placeholder=m.a?L(T.est)+' ≈ '+(m.a*0.35).toFixed(1):'';
    var pl=plan(m);
    q('.vm-tb tbody').innerHTML=pl.map(function(o){var chg=o.v!=null&&String(o.v)!==String(o.now);
      return '<tr><td><b>'+esc(api.pid?api.pid(o.r.id):o.r.id)+'</b> '+esc(o.me.name||'')+(o.r.n?'<small>'+esc(L(o.r.n))+'</small>':'')+(o.w?'<small class="w">⚠ '+esc(o.w)+'</small>':'')+'</td>'+
        '<td class="v'+(chg?' chg':'')+'">'+esc(o.v==null?'—':show(o.me,o.v))+'</td><td class="v">'+esc(show(o.me,o.now))+'</td><td class="v">'+esc(show(o.me,o.me.def))+'</td></tr>'}).join('');
  }
  function say(el,t,bad){el.textContent=t||'';el.classList.toggle('bad',!!bad)}
  function check(m,needName){
    if(needName&&!m.name)return L(T.needName);
    if(!(m.kw>0&&m.v>0&&m.a>0&&m.hz>0&&m.rpm>0))return L(T.need);
    if(m.poles&&m.rpm>=120*m.hz/m.poles)return L(T.slipBad);
    return '';
  }
  function rec(m){var o={name:m.name};F.forEach(function(f){if(f[0]!=='name')o[f[0]]=m[f[0]]});o.polesAuto=m.polesAuto;return o}
  function saveM(asNew){var m=form(),e=check(m,true);if(e){say(msg,e,true);return}
    var a=load(),o=rec(m);o.t=Date.now();
    if(editId&&!asNew){var i=a.findIndex(function(x){return x.id===editId});if(i>=0){o.id=editId;a[i]=o}else{o.id=editId;a.unshift(o)}}
    else{o.id='m'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);a.unshift(o);editId=o.id}
    if(!store(a)){say(msg,L(T.stor),true);return}
    say(msg,L(T.okSave));list();texts()}
  function applyM(m,label){
    var e=check(m,false);if(e){say(msg2,e,true);return}
    if(api.busy&&api.busy()){say(msg2,L(T.busy),true);return}
    if(!confirm(L(T.applyQ).replace('{n}',label||m.name||'—')))return;
    var n=0;plan(m).forEach(function(o){if(o.v!=null&&String(o.v)!==String(o.now)){api.set(o.r.id,o.v);n++}});
    try{api.after&&api.after()}catch(x){}
    refresh();say(msg2,L(T.okApply).replace('{n}',n))}
  function defM(){
    if(api.busy&&api.busy()){say(msg2,L(T.busy),true);return}
    if(!confirm(L(T.defQ)))return;
    var n=0,seen={};api.rows.forEach(function(r){if(seen[r.id])return;seen[r.id]=1;var me=api.meta(r.id);if(!me||me.def==null)return;if(String(api.get(r.id))!==String(me.def)){api.set(r.id,me.def);n++}});
    try{api.after&&api.after()}catch(x){}
    refresh();say(msg2,L(T.okDef).replace('{n}',n))}
  function readM(){var m={name:inp('name').value.trim()};
    api.rows.forEach(function(r){if(r.back&&typeof r.f==='string'){var v=api.get(r.id);if(v!=null&&v!==''&&+v!==9999&&+v!==8888)m[r.f]=+v}});
    m.polesAuto=m.poles==null;fill(m);say(msg2,L(T.okRead))}
  function list(){var a=load(),el=q('.vm-list');
    if(!a.length){el.innerHTML='<p class="note">'+esc(L(T.none))+'</p>';return}
    el.innerHTML=a.map(function(x){return '<div class="vm-it" data-id="'+esc(x.id)+'"><h4>'+esc(x.name)+'</h4><p>'+
      [x.kw+' kW',x.v+' V',x.a+' A',x.hz+' Hz',x.rpm+' rpm',x.pf?'cos φ '+x.pf:'',x.poles?x.poles+'P':''].filter(Boolean).map(esc).join(' · ')+'</p>'+
      '<div class="vm-btns"><button class="btn" data-a="edit">'+esc(L(T.edit))+'</button><button class="btn amb" data-a="use">'+esc(L(T.use))+'</button><button class="btn st" data-a="del">'+esc(L(T.del))+'</button></div></div>'}).join('')}
  function find(id){return load().filter(function(x){return x.id===id})[0]}
  box.addEventListener('click',function(e){var b=e.target.closest('button[data-a]');if(!b)return;var a=b.getAttribute('data-a'),it=b.closest('.vm-it'),x=it?find(it.getAttribute('data-id')):null;
    if(a==='save')saveM(false);else if(a==='savenew')saveM(true);
    else if(a==='clear'){editId=null;fill({});say(msg,'');texts()}
    else if(a==='apply')applyM(form(),inp('name').value.trim());
    else if(a==='read')readM();
    else if(a==='def')defM();
    else if(a==='edit'&&x){editId=x.id;fill(x);say(msg,'');texts();box.closest('.pane')&&box.closest('.pane').scrollTo({top:0,behavior:'smooth'})}
    else if(a==='use'&&x){var m=Object.assign({},x);if(m.poles==null)m.poles=autoPoles(m);editId=x.id;fill(x);texts();applyM(m,x.name)}
    else if(a==='del'&&x){if(confirm(L(T.delQ).replace('{n}',x.name))){store(load().filter(function(y){return y.id!==x.id}));if(editId===x.id){editId=null;texts()}list()}}
    else if(a==='exp'){var blob=new Blob([JSON.stringify({owhMotors:1,motors:load()},null,1)],{type:'application/json'}),u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download='vfd-motors.json';document.body.appendChild(l);l.click();setTimeout(function(){URL.revokeObjectURL(u);l.remove()},500)}
    else if(a==='imp')q('.vm-file').click();
  });
  q('.vm-file').addEventListener('change',function(){var f=this.files&&this.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){
    try{var d=JSON.parse(rd.result),m=d&&d.owhMotors&&Array.isArray(d.motors)?d.motors:null;if(!m)throw 0;
      var a=load(),ids={};a.forEach(function(x){ids[x.id]=1});var n=0;m.forEach(function(x){if(x&&x.id&&x.name&&!ids[x.id]){a.push(x);n++}});store(a);list();alert(L(T.impOk).replace('{n}',n))}catch(e){alert(L(T.impBad))}};rd.readAsText(f);this.value=''});
  grid.addEventListener('input',refresh);
  function texts(){q('.vm-t').textContent=L(T.ttl);q('.vm-i').textContent=L(T.intro)+(api.title?' ('+api.title+')':'');
    F.forEach(function(f){var k=f[0];box.querySelector('label[for="vm-'+k+'"]').innerHTML=esc(L(T[k]))+(f[3]?' <em>('+esc(L(T.opt))+')</em>':'')+(k==='poles'?' <em>('+esc(L(T.auto))+')</em>':'')});
    inp('name').placeholder=L(T.namePh);q('.vm-pn').textContent=L(T.polesN);
    var cur=editId&&find(editId);q('.vm-ed').textContent=cur?L(T.editing).replace('{n}',cur.name):'';
    [['save','save'],['savenew','saveNew'],['clear','clear'],['apply','apply'],['read','read'],['def','def'],['exp','exp'],['imp','imp']].forEach(function(p){q('button[data-a="'+p[0]+'"]').textContent=L(T[p[1]])});
    q('button[data-a="savenew"]').hidden=!cur;
    q('.vm-mt').textContent=L(T.map)+(api.title?' · '+api.title:'');q('.h1').textContent=L(T.cPar);q('.h2').textContent=L(T.cNew);q('.h3').textContent=L(T.cNow);q('.h4').textContent=L(T.cDef);
    q('.vm-st').textContent=L(T.saved);q('.vm-ht').textContent=L(T.howT);q('.vm-nt').textContent=L(T.nextT);
    q('.vm-how').innerHTML=(api.how?L(api.how):'').split('\n').filter(Boolean).map(function(s){return '<li>'+esc(s)+'</li>'}).join('');
    q('.vm-next').innerHTML=(api.next?L(api.next):'').split('\n').filter(Boolean).map(function(s){return '<li>'+esc(s)+'</li>'}).join('');
    q('.vm-bt').textContent=L(T.bk);q('.vm-bn').textContent=L(T.bkN);q('.vm-d').textContent=L(T.disc);
    var tb=document.getElementById('vmTabL');if(tb)tb.textContent=L(T.tab);
    list();refresh()}
  var ls=document.getElementById('lang');if(ls)ls.addEventListener('change',function(){setTimeout(texts,0)});
  texts();
  try{new IntersectionObserver(function(es){if(es.some(function(e){return e.isIntersecting}))refresh()}).observe(box)}catch(e){}
  return {refresh:refresh};
}
window.VfdMotor={mount:mount};
})();
