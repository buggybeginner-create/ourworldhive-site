/* CalcPad: tabs inside Calc — CALC (normal/scientific), UNITS (standard + custom, free),
   INSTRUMENT (4-20 mA, calibration, RTD, thermocouple) and FINANCE (EMI table, SIP, FD/RD) — full version.
   DIGITAL (free): Hex/Bin/Dec, Hex <-> REAL, PLC analog card. (c) DUKEKRRISH. Uses helpers from calcpad.html: $, esc, LS, S, IN, fmtN, toast, licensed, isOwner, needPaid, CUR, drawRows, touch, HIST, saveHist, uid, Cloud. */
(function(){
'use strict';
var g=function(id){return document.getElementById(id)};
var SUBS=[['calc','Calc'],['unit','Units'],['dig','Digital'],['inst','I&C'],['fin','Finance']];
var SUB=LS.get('owh_cp_cx','calc');if(!SUBS.some(function(s){return s[0]===SUB}))SUB='calc';
function full(){try{return licensed()||isOwner()}catch(e){return false}}
function num(s){s=String(s==null?'':s).trim();if(!s)return NaN;var hm=s.match(/^(16|8|2)#([0-9a-f_]+)$/i);if(hm)return parseInt(hm[2].replace(/_/g,''),+hm[1]);var n=Number(s.replace(/,/g,''));if(isFinite(n))return n;
 try{var v=run(s.replace(/×/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-'),cCtx());return typeof v==='number'?v:NaN}catch(e){return NaN}}
function f(v,d){if(typeof v!=='number'||!isFinite(v))return '—';if(d===undefined)return fmtN(v);
 return v.toLocaleString(S.ind?'en-IN':'en-US',{minimumFractionDigits:d,maximumFractionDigits:d})}
function sig(v){if(!isFinite(v))return '—';var a=Math.abs(v);if(a!==0&&(a>=1e12||a<1e-6))return v.toExponential(6).replace(/\.?0+e/,'e');
 return Number(v.toPrecision(10)).toLocaleString(S.ind?'en-IN':'en-US',{maximumFractionDigits:8})}
var CUR$=IN?'₹':'';
function m(v){return CUR$+f(Math.round(v),0)}
function copy(t){try{navigator.clipboard.writeText(t).then(function(){toast('Copied')},function(){toast('Could not copy')})}catch(e){toast('Could not copy')}}
function toHist(title,lines,out){if(!full())return needPaid('Saving to History');HIST.push({id:uid(),k:'calc',title:title,rows:lines,out:out,labels:[],ts:Date.now(),upd:Date.now()});saveHist();try{Cloud.sync()}catch(e){}toast('Saved in History')}
function toSheet(line){var last=CUR.rows.length&&!CUR.rows[CUR.rows.length-1].trim()?CUR.rows.length-1:CUR.rows.length;CUR.rows[last]=line;drawRows();touch();toast('Added to Sheet row '+(last+1))}
function fld(id,label,val,extra){return '<label class="cxf"><span>'+label+'</span><input type="text" id="'+id+'" value="'+esc(val)+'"'+(extra||'')+'></label>'}
function sel(id,label,opts,val){return '<label class="cxf"><span>'+label+'</span><select id="'+id+'">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?' selected':'')+'>'+esc(o[1])+'</option>'}).join('')+'</select></label>'}
function chips(name,list,cur){return '<div class="chips cxch">'+list.map(function(c){return '<button class="chip'+(c[0]===cur?' on':'')+'" data-cxc="'+name+'" data-cxv="'+esc(c[0])+'" type="button">'+esc(c[1])+'</button>'}).join('')+'</div>'}
function acts(id){return '<div class="row cxa"><button class="btn sm" data-cxa="copy" data-cxid="'+id+'" type="button">Copy</button><button class="btn sm" data-cxa="hist" data-cxid="'+id+'" type="button">Save to History</button><button class="btn sm" data-cxa="sheet" data-cxid="'+id+'" type="button">→ Sheet</button></div>'}
var OUT={};/* id -> {title,lines,out,sheet} */

/* ============ STYLE ============ */
var css=document.createElement('style');css.textContent=
'.csub{display:flex;margin-bottom:10px;position:sticky;top:-10px;z-index:4}.csub .btn{flex:1;min-width:0;padding-left:2px;padding-right:2px;font-size:11px;letter-spacing:0}'+'.cxbits{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;margin-top:6px}.cxbits button{border:1px solid var(--line);background:var(--bg);border-radius:7px;padding:3px 0;font:700 13px var(--mono);color:var(--mut)}.cxbits button.on{background:var(--p);color:#fff;border-color:var(--p)}.cxbits button small{display:block;font:600 9px system-ui;opacity:.75}.cxv{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px;align-items:center;padding:7px 2px;border-bottom:1px solid var(--line);font-size:13px}.cxv b{font:700 14px var(--mono);word-break:break-all}.cxv .btn{padding:4px 8px}'+
'.cxp[hidden]{display:none}.cxp{animation:fi .18s}'+
'.cxg{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:8px 0}'+
'.cxf{display:flex;flex-direction:column;gap:3px;min-width:0}.cxf span{font-size:11.5px;color:var(--mut);font-weight:600}.cxf input,.cxf select{width:100%;font:15px var(--mono);border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:9px 10px}'+
'.cxr{background:#0b1430;color:#fff;border-radius:var(--r);padding:10px 14px;margin:8px 0}.cxr .l{font-size:11.5px;color:#9fb3ee;text-transform:uppercase;letter-spacing:.05em}.cxr .v{font:800 26px var(--mono);overflow-x:auto;white-space:nowrap}'+
'.cxk{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin:8px 0}.cxk div{background:var(--bg);border:1px solid var(--line);border-radius:11px;padding:7px 10px}.cxk small{display:block;font-size:10.5px;color:var(--mut);text-transform:uppercase;letter-spacing:.04em;font-weight:700}.cxk b{font:800 15px var(--mono)}'+
'.cxt{overflow-x:auto;border:1px solid var(--line);border-radius:12px;margin-top:8px;max-height:420px;overflow-y:auto}.cxt table{border-collapse:collapse;width:100%;font:12.5px var(--mono);white-space:nowrap}.cxt th{position:sticky;top:0;background:var(--card);font:800 10.5px system-ui;text-transform:uppercase;letter-spacing:.04em;color:var(--mut)}.cxt th,.cxt td{padding:6px 6px;border-bottom:1px solid var(--line);text-align:right}.cxt td:first-child,.cxt th:first-child{text-align:left}.cxt small{font-size:10.5px}.cxt tr.pass td:last-child{color:var(--grn);font-weight:800}.cxt tr.fail td:last-child{color:var(--red);font-weight:800}.cxt input{width:70px;font:13px var(--mono);border:1px solid var(--line);background:var(--bg);border-radius:8px;padding:4px 6px;text-align:right}'+
'.cxw{display:flex;gap:6px;align-items:flex-end}.cxw .cxf{flex:1}.cxw .sw{flex:none;width:42px;height:40px;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:18px;font-weight:800}'+
'.cxu{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;padding:7px 2px;border-bottom:1px solid var(--line);width:100%;border-left:0;border-right:0;border-top:0;background:none;text-align:left;font:13.5px system-ui;color:var(--ink)}.cxu b{font:700 14px var(--mono);text-align:right}.cxu.on{color:var(--p)}'+
'.cxlk{text-align:center}.cxlk ul{text-align:left;display:inline-block;margin:8px 0;padding-left:18px;font-size:14px}.cxch{margin:2px 0 6px}.cxa{margin-top:8px}.cxn{font-size:11.5px;color:var(--mut);margin-top:6px}'+
'@media(min-width:720px){.cxk{grid-template-columns:repeat(4,1fr)}}';
document.head.appendChild(css);

/* ============ LAYOUT ============ */
function build(){var t=g('t-calc');if(!t||g('csub'))return;
 var wrap=document.createElement('div');wrap.id='cx-calc';wrap.className='cxp';while(t.firstChild)wrap.appendChild(t.firstChild);
 var bar=document.createElement('div');bar.className='seg mini csub';bar.id='csub';
 bar.innerHTML=SUBS.map(function(s){return '<button class="btn" type="button" data-cxs="'+s[0]+'">'+s[1]+'</button>'}).join('');
 t.appendChild(bar);t.appendChild(wrap);
 ['unit','dig','inst','fin'].forEach(function(k){var d=document.createElement('div');d.id='cx-'+k;d.className='cxp';d.hidden=true;t.appendChild(d)});
 t.addEventListener('click',onClick);t.addEventListener('input',onInput);t.addEventListener('change',onInput);
 show(SUB,true)}
function show(k,first){SUB=k;LS.set('owh_cp_cx',k);SUBS.forEach(function(s){var p=g('cx-'+s[0]);if(p)p.hidden=s[0]!==k});
 [].forEach.call(document.querySelectorAll('#csub .btn'),function(b){b.classList.toggle('on',b.dataset.cxs===k)});
 if(k==='unit')drawUnits();if(k==='dig')drawDig();if(k==='inst')drawInst();if(k==='fin')drawFin();if(!first){var v=g('view');if(v)v.scrollTop=0}}

/* ============ UNITS ============ */
var UC=[
 ['len','Length',[['m','Metre',1],['mm','Millimetre',1e-3],['cm','Centimetre',1e-2],['km','Kilometre',1e3],['µm','Micron',1e-6],['in','Inch',0.0254],['ft','Foot',0.3048],['yd','Yard',0.9144],['mi','Mile',1609.344],['nmi','Nautical mile',1852],['mil','Mil (thou)',2.54e-5]],'m','ft'],
 ['area','Area',[['m²','Sq metre',1],['cm²','Sq cm',1e-4],['mm²','Sq mm',1e-6],['km²','Sq km',1e6],['ha','Hectare',1e4],['ac','Acre',4046.8564224],['ft²','Sq foot',0.09290304],['in²','Sq inch',6.4516e-4],['yd²','Sq yard',0.83612736],['dec','Decimal / Cent',40.468564224],['gunta','Guntha',101.17141056]],'m²','ft²'],
 ['vol','Volume',[['m³','Cubic metre',1],['L','Litre',1e-3],['mL','Millilitre',1e-6],['cm³','Cubic cm',1e-6],['ft³','Cubic foot',0.028316846592],['in³','Cubic inch',1.6387064e-5],['galUS','Gallon (US)',0.003785411784],['galUK','Gallon (UK)',0.00454609],['bbl','Barrel (oil)',0.158987294928]],'m³','L'],
 ['mass','Mass',[['kg','Kilogram',1],['g','Gram',1e-3],['mg','Milligram',1e-6],['t','Tonne',1000],['q','Quintal',100],['lb','Pound',0.45359237],['oz','Ounce',0.028349523125],['ton','Short ton (US)',907.18474],['LT','Long ton (UK)',1016.0469088],['tola','Tola',0.0116638038],['ct','Carat',2e-4]],'kg','lb'],
 ['temp','Temperature',[['°C','Celsius'],['°F','Fahrenheit'],['K','Kelvin'],['°R','Rankine']],'°C','°F'],
 ['pres','Pressure',[['Pa','Pascal',1],['kPa','Kilopascal',1e3],['MPa','Megapascal',1e6],['bar','Bar',1e5],['mbar','Millibar',100],['psi','psi',6894.757293168],['kg/cm²','kg/cm²',98066.5],['atm','Atmosphere',101325],['mmHg','mmHg',133.322387415],['torr','Torr',101325/760],['inHg','inHg',3386.388640341],['mmH₂O','mmH₂O (mmWC)',9.80665],['inH₂O','inH₂O',249.08891],['mH₂O','mH₂O (mWC)',9806.65]],'bar','psi'],
 ['flow','Flow (volume)',[['m³/h','m³/h',1/3600],['m³/s','m³/s',1],['L/s','Litre/s',1e-3],['L/min','Litre/min',1e-3/60],['L/h','Litre/h',1e-3/3600],['gpm','US gpm',0.003785411784/60],['UKgpm','UK gpm',0.00454609/60],['cfm','ft³/min (CFM)',0.028316846592/60],['ft³/h','ft³/h',0.028316846592/3600],['bbl/d','Barrel/day',0.158987294928/86400]],'m³/h','gpm'],
 ['mflow','Flow (mass)',[['kg/s','kg/s',1],['kg/h','kg/h',1/3600],['t/h','Tonne/h (TPH)',1000/3600],['t/d','Tonne/day',1000/86400],['lb/h','lb/h',0.45359237/3600],['lb/s','lb/s',0.45359237]],'t/h','kg/s'],
 ['pow','Power',[['W','Watt',1],['kW','Kilowatt',1e3],['MW','Megawatt',1e6],['hp','HP (mechanical)',745.69987158227],['PS','HP (metric)',735.49875],['BTU/h','BTU/h',0.29307107017],['kcal/h','kcal/h',1.163],['TR','Ton of refrigeration',3516.8528420667],['VA*','kVA at pf 1',1e3]],'kW','hp'],
 ['ener','Energy',[['J','Joule',1],['kJ','Kilojoule',1e3],['MJ','Megajoule',1e6],['Wh','Watt hour',3600],['kWh','kWh (unit)',3.6e6],['cal','Calorie',4.184],['kcal','Kilocalorie',4184],['BTU','BTU',1055.05585262],['thm','Therm',105505585.262],['toe','Tonne oil eq.',41.868e9]],'kWh','MJ'],
 ['speed','Speed',[['m/s','m/s',1],['km/h','km/h',1/3.6],['mph','mph',0.44704],['kn','Knot',1852/3600],['ft/s','ft/s',0.3048],['ft/min','ft/min',0.00508],['m/min','m/min',1/60]],'km/h','m/s'],
 ['force','Force',[['N','Newton',1],['kN','Kilonewton',1e3],['kgf','kgf',9.80665],['tf','Tonne-force',9806.65],['lbf','lbf',4.4482216152605],['dyn','Dyne',1e-5]],'kN','kgf'],
 ['torq','Torque',[['N·m','N·m',1],['kN·m','kN·m',1e3],['kgf·m','kgf·m',9.80665],['kgf·cm','kgf·cm',0.0980665],['lbf·ft','lbf·ft',1.3558179483314],['lbf·in','lbf·in',0.1129848290276]],'N·m','kgf·m'],
 ['dens','Density',[['kg/m³','kg/m³',1],['g/cm³','g/cm³',1000],['kg/L','kg/L',1000],['lb/ft³','lb/ft³',16.018463374],['lb/gal','lb/gal (US)',119.826427317]],'kg/m³','g/cm³'],
 ['visc','Viscosity',[['Pa·s','Pa·s',1],['cP','Centipoise',1e-3],['P','Poise',0.1],['mPa·s','mPa·s',1e-3]],'cP','Pa·s'],
 ['kvis','Kinematic visc.',[['m²/s','m²/s',1],['cSt','Centistokes',1e-6],['St','Stokes',1e-4],['mm²/s','mm²/s',1e-6]],'cSt','m²/s'],
 ['time','Time',[['s','Second',1],['ms','Millisecond',1e-3],['min','Minute',60],['h','Hour',3600],['d','Day',86400],['wk','Week',604800],['yr','Year (365 d)',31536000]],'h','min'],
 ['ang','Angle',[['°','Degree',Math.PI/180],['rad','Radian',1],['grad','Gradian',Math.PI/200],["'",'Arc minute',Math.PI/10800],['"','Arc second',Math.PI/648000],['rev','Revolution',2*Math.PI]],'°','rad'],
 ['freq','Frequency / speed',[['Hz','Hertz',1],['kHz','kHz',1e3],['MHz','MHz',1e6],['rpm','rpm',1/60],['rad/s','rad/s',1/(2*Math.PI)]],'rpm','Hz'],
 ['data','Data',[['B','Byte',1],['bit','Bit',0.125],['KB','KB (1000)',1e3],['MB','MB',1e6],['GB','GB',1e9],['TB','TB',1e12],['KiB','KiB (1024)',1024],['MiB','MiB',1048576],['GiB','GiB',1073741824]],'GB','MB']
];
function UL(){var d=LS.get('owh_cp_units',null);if(!d||typeof d!=='object')d={};d.cats=Array.isArray(d.cats)?d.cats:[];d.add=d.add&&typeof d.add==='object'?d.add:{};return d}
function saveUL(d){LS.set('owh_cp_units',d)}
function allCats(){var d=UL(),L=UC.map(function(c){var ex=(d.add[c[0]]||[]).map(function(u){return [u.s,u.n,u.f,1]});return {k:c[0],n:c[1],u:c[2].concat(ex),a:c[3],b:c[4],own:0}});
 d.cats.forEach(function(c){L.push({k:'c:'+c.id,n:c.name,u:[[c.base,c.base,1,0]].concat(c.units.map(function(u){return [u.s,u.n,u.f,1]})),a:c.base,b:(c.units[0]||{}).s||c.base,own:1})});return L}
var U=LS.get('owh_cp_uv',{c:'len',v:'1',a:null,b:null});
function tempTo(v,from,to){var c=from==='°C'?v:from==='°F'?(v-32)*5/9:from==='K'?v-273.15:(v-491.67)*5/9;return to==='°C'?c:to==='°F'?c*9/5+32:to==='K'?c+273.15:(c+273.15)*9/5}
function conv(cat,v,a,b){if(cat.k==='temp')return tempTo(v,a,b);var fa=cat.u.find(function(u){return u[0]===a}),fb=cat.u.find(function(u){return u[0]===b});if(!fa||!fb)return NaN;return v*fa[2]/fb[2]}
function curCat(){var L=allCats(),c=L.find(function(x){return x.k===U.c})||L[0];U.c=c.k;if(!c.u.some(function(u){return u[0]===U.a}))U.a=c.a;if(!c.u.some(function(u){return u[0]===U.b}))U.b=c.b;return c}
function drawUnits(){var c=curCat(),L=allCats(),p=g('cx-unit');
 var opts=c.u.map(function(u){return [u[0],(u[3]?'★ ':'')+u[1]+(u[1]!==u[0]?' ('+u[0]+')':'')]});
 p.innerHTML='<div class="card"><h3>Unit converter</h3>'+chips('ucat',L.map(function(x){return [x.k,(x.own?'★ ':'')+x.n]}),c.k)+
 '<div class="cxw">'+fld('uv','Value',U.v)+sel('ua','From',opts,U.a)+'</div>'+
 '<div class="cxw" style="margin-top:8px"><button class="sw" type="button" data-cxa="uswap" aria-label="Swap units" title="Swap">⇅</button>'+sel('ub','To',opts,U.b)+'</div>'+
 '<div class="cxr"><div class="l" id="ulab"></div><div class="v" id="uout">—</div></div>'+acts('unit')+
 '<h3 style="margin-top:12px">All units</h3><div id="uall"></div><div class="cxn">Tip: you can type a sum in Value, like 12.5*4 or 3/8.</div></div>'+
 '<div class="card"><h3>My units</h3><div class="mut">Add your own unit to any list (for example 1 Bag = 50 kg), or make a new list of your own.</div><div class="row" style="margin-top:8px"><button class="btn p" type="button" data-cxa="uadd">+ Add unit to '+esc(c.n)+'</button><button class="btn" type="button" data-cxa="ucat">+ New list</button></div><div id="umine" style="margin-top:8px"></div></div>';
 calcUnits();drawMine()}
function calcUnits(){var c=curCat(),v=num(g('uv')?g('uv').value:U.v);U.v=g('uv')?g('uv').value:U.v;U.a=g('ua')?g('ua').value:U.a;U.b=g('ub')?g('ub').value:U.b;LS.set('owh_cp_uv',U);
 var r=conv(c,v,U.a,U.b),o=g('uout');if(!o)return;o.textContent=isFinite(r)?sig(r)+' '+U.b:'—';g('ulab').textContent=isFinite(v)?sig(v)+' '+U.a+' =':'Type a value';
 OUT.unit={title:'Unit: '+c.n,lines:[sig(v)+' '+U.a+' = '+sig(r)+' '+U.b],out:sig(r)+' '+U.b,sheet:isFinite(r)?String(Number(r.toPrecision(12))):''};
 g('uall').innerHTML=c.u.map(function(u){var x=conv(c,v,U.a,u[0]);return '<button class="cxu'+(u[0]===U.b?' on':'')+'" type="button" data-cxa="upick" data-cxu="'+esc(u[0])+'"><span>'+(u[3]?'★ ':'')+esc(u[1])+'</span><b>'+(isFinite(x)?sig(x):'—')+' '+esc(u[0])+'</b></button>'}).join('')}
function drawMine(){var d=UL(),h='';
 UC.forEach(function(c){(d.add[c[0]]||[]).forEach(function(u,i){h+='<div class="row cxu" style="cursor:default"><span>★ '+esc(u.n)+' <span class="mut">('+esc(c[1])+': 1 '+esc(u.s)+' = '+sig(u.f/(c[2].find(function(x){return x[0]===u.ref})||[0,0,1])[2])+' '+esc(u.ref||c[2][0][0])+')</span></span><button class="btn sm red" type="button" data-cxa="udel" data-cxk="'+c[0]+'" data-cxi="'+i+'">Delete</button></div>'})});
 d.cats.forEach(function(c){h+='<div class="row cxu" style="cursor:default"><span>★ <b style="font:inherit">'+esc(c.name)+'</b> <span class="mut">(base '+esc(c.base)+', '+c.units.length+' more)</span></span><span class="row"><button class="btn sm" type="button" data-cxa="uopen" data-cxk="c:'+c.id+'">Open</button><button class="btn sm red" type="button" data-cxa="udelc" data-cxk="'+c.id+'">Delete</button></span></div>';
  c.units.forEach(function(u,i){h+='<div class="row cxu" style="cursor:default;padding-left:18px"><span>'+esc(u.n)+' <span class="mut">(1 '+esc(u.s)+' = '+sig(u.f)+' '+esc(c.base)+')</span></span><button class="btn sm red" type="button" data-cxa="udelu" data-cxk="'+c.id+'" data-cxi="'+i+'">Delete</button></div>'})});
 g('umine').innerHTML=h||'<div class="mut">No units of your own yet.</div>'}
function modal(html){g('smc').innerHTML=html;g('sm').hidden=false;g('sm')._e=null}
function addUnit(){var c=curCat();if(c.k==='temp'){toast('Temperature does not take custom units');return}
 modal('<h2>Add unit to '+esc(c.n)+'</h2><div class="cxg">'+fld('nu_n','Unit name (e.g. Bag)','','inputmode="text"').replace('inputmode="decimal" ','')+fld('nu_s','Short name (e.g. bag)','','inputmode="text"').replace('inputmode="decimal" ','')+'</div><div class="mut">How much is 1 of this unit?</div><div class="cxw">'+fld('nu_f','1 unit =','')+sel('nu_r','Unit',c.u.map(function(u){return [u[0],u[1]]}),c.a)+'</div><div class="row" style="margin-top:12px"><button class="btn p" type="button" id="nu_ok">Save unit</button></div>');
 g('nu_ok').onclick=function(){var n=g('nu_n').value.trim(),s=(g('nu_s').value.trim()||n),fv=num(g('nu_f').value),r=g('nu_r').value,ref=c.u.find(function(u){return u[0]===r});
  if(!n){toast('Type a unit name');return}if(!(fv>0)){toast('Type how much 1 unit is');return}if(c.u.some(function(u){return u[0].toLowerCase()===s.toLowerCase()})){toast('This short name is already used');return}
  var d=UL();if(c.own){var oc=d.cats.find(function(x){return 'c:'+x.id===c.k});oc.units.push({n:n,s:s,f:fv*ref[2]})}else{(d.add[c.k]=d.add[c.k]||[]).push({n:n,s:s,f:fv*ref[2],ref:r})}
  saveUL(d);g('sm').hidden=true;U.b=s;drawUnits();toast('Unit saved')}}
function addCat(){modal('<h2>New unit list</h2><div class="mut">Make your own list, for example “Cement” with base unit kg, then add Bag = 50 kg.</div><div class="cxg">'+fld('nc_n','List name','','').replace('inputmode="decimal" ','')+fld('nc_b','Base unit (e.g. kg)','','').replace('inputmode="decimal" ','')+'</div><div class="row" style="margin-top:12px"><button class="btn p" type="button" id="nc_ok">Create list</button></div>');
 g('nc_ok').onclick=function(){var n=g('nc_n').value.trim(),b=g('nc_b').value.trim();if(!n||!b){toast('Type list name and base unit');return}var d=UL();if(allCats().some(function(c){return c.n.toLowerCase()===n.toLowerCase()})){toast('This name is already used');return}
  var id=uid();d.cats.push({id:id,name:n,base:b,units:[]});saveUL(d);g('sm').hidden=true;U.c='c:'+id;drawUnits();toast('List made. Now add units to it.')}}
function mergeUnits(x){if(!x||typeof x!=='object')return;var d=UL();(x.cats||[]).forEach(function(c){if(!d.cats.find(function(y){return y.id===c.id}))d.cats.push(c)});
 Object.keys(x.add||{}).forEach(function(k){var L=d.add[k]=d.add[k]||[];(x.add[k]||[]).forEach(function(u){if(!L.some(function(y){return y.s===u.s}))L.push(u)})});saveUL(d);if(SUB==='unit')drawUnits()}

/* ============ PAID LOCK ============ */
function lockBox(what,list){return '<div class="card cxlk"><h3>'+what+'</h3><div style="font-size:30px">🔒</div><div class="mut">'+what+' is in the full version.</div><ul>'+list.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul><div><button class="btn g" type="button" data-a="buy">Get full version</button></div></div>'}


/* ============ DIGITAL (free): bases, Hex <-> REAL (float), PLC analog card ============ */
var D=LS.get('owh_cp_dig',{t:'base',bin:'dec',bv:'100',bw:'16',bs:0,rm:'hex',rv:'42C80000',rp:'32',ro:'ABCD',card:'s7',rlo:'0',rhi:'27648',asig:'4-20',alrv:'0',aurv:'100',aunit:'%',am:'cnt',av:'13824'});
function saveD(){LS.set('owh_cp_dig',D)}
var CARDS=[['s7','Siemens S7: 27648',0,27648],['sch','Schneider: 10000',0,10000],['mq','Mitsubishi Q: 4000',0,4000],['mqh','Mitsubishi hi-res: 32000',0,32000],['b12','12 bit: 4095',0,4095],['b15','15 bit: 32767',0,32767],['b16','16 bit: 65535',0,65535],['cus','Custom range',null,null]];
function drawDig(){var p=g('cx-dig');
 p.innerHTML='<div class="card">'+chips('dtab',[['base','Hex / Bin / Dec'],['real','Hex ↔ REAL'],['ai','PLC analog']],D.t)+'<div id="dbody"></div></div>';
 var b=g('dbody');
 if(D.t==='base')b.innerHTML='<div class="cxg">'+sel('d_bin','I have',[['dec','Decimal'],['hex','Hex'],['bin','Binary'],['oct','Octal']],D.bin)+'<label class="cxf"><span>Type here</span><input type="text" id="d_bv" autocapitalize="characters" spellcheck="false" value="'+esc(D.bv)+'"></label>'+sel('d_bw','Word size',[['8','8 bit (BYTE)'],['16','16 bit (INT)'],['32','32 bit (DINT)']],D.bw)+sel('d_bs','Decimal',[[0,'Unsigned'],[1,'Signed (±)']],D.bs)+'</div><div id="d_out"></div><h3 style="margin-top:10px">Bits <span class="mut" style="text-transform:none;letter-spacing:0;font-weight:500">(tap a bit to change it)</span></h3><div id="d_bits"></div>'+acts('dig');
 else if(D.t==='real')b.innerHTML='<div class="cxg">'+sel('d_rm','I have',[['hex','Hex'],['reg','Two registers'],['val','Value']],D.rm)+'<label class="cxf"><span>Type here</span><input type="text" id="d_rv" autocapitalize="characters" spellcheck="false" value="'+esc(D.rv)+'"></label>'+sel('d_rp','Type',[['32','REAL (32 bit)'],['64','LREAL (64 bit)']],D.rp)+sel('d_ro','Byte order',[['ABCD','ABCD (normal)'],['CDAB','CDAB (word swap)'],['BADC','BADC (byte swap)'],['DCBA','DCBA (little endian)']],D.ro)+'</div><div class="cxr"><div class="l" id="d_rl"></div><div class="v" id="d_rr">—</div></div><div id="d_out"></div><div class="cxn">Hex like 42C80000. Two registers: both 16-bit words, like 17096 0. If the value looks wrong, try another byte order — DCS and Modbus devices differ.</div>'+acts('dig');
 else b.innerHTML='<div class="cxg">'+sel('d_card','Card / raw range',CARDS.map(function(c){return [c[0],c[1]]}),D.card)+fld('d_rlo','Raw low (count)',D.rlo)+fld('d_rhi','Raw high (count)',D.rhi)+sel('d_asig','Signal',Object.keys(SIG).map(function(k){return [k,k+' '+SIG[k][2]]}),D.asig)+fld('d_alrv','Range low (LRV)',D.alrv)+fld('d_aurv','Range high (URV)',D.aurv)+'<label class="cxf"><span>Unit</span><input type="text" id="d_aunit" value="'+esc(D.aunit)+'"></label></div>'+chips('dam',[['cnt','I have count'],['sig','I have signal'],['val','I have value']],D.am)+'<div class="cxg">'+fld('d_av','Type here',D.av)+'</div><div class="cxk" id="d_out"></div><h3 style="margin-top:10px">Check points</h3><div class="cxt cxns" id="d_tab"></div><div class="cxn">Count can be decimal or hex (16#2547 or 0x2547). Ranges differ by card and setting — check your card manual. Custom lets you type any raw range.</div>'+acts('dig');
 calcDig()}
function readD(){['bin','bv','bw','bs','rm','rv','rp','ro','card','rlo','rhi','asig','alrv','aurv','aunit','av'].forEach(function(k){var e=g('d_'+k);if(e)D[k]=e.value});D.bs=+D.bs;saveD()}
function parseBase(s,base){s=String(s).trim().replace(/[\s_]/g,'');var neg=false;if(s[0]==='-'){neg=true;s=s.slice(1)}
 s=s.replace(/^(16|8|2)#/,'');if(base===16)s=s.replace(/^0x/i,'').replace(/h$/i,'');if(base===2)s=s.replace(/^0b/i,'');if(base===8)s=s.replace(/^0o/i,'');
 var ok={16:/^[0-9a-f]+$/i,2:/^[01]+$/,8:/^[0-7]+$/,10:/^[0-9]+$/}[base];if(!s||!ok.test(s))return NaN;var v=parseInt(s,base);return neg?-v:v}
function grp(s,n){var o='';for(var i=0;i<s.length;i++){if(i&&(s.length-i)%n===0)o+=' ';o+=s[i]}return o}
function hx(v,w){return v.toString(16).toUpperCase().padStart(w/4,'0')}
function bytesOrd(hex,ord){/* hex = big-endian bytes ABCD.. ; returns bytes reordered for a 4 or 8 byte word */var b=hex.match(/../g);if(!b)return hex;var n=b.length,out=[];
 for(var k=0;k<n;k+=4){var A=b[k],B=b[k+1],C=b[k+2],Dd=b[k+3];out.push(ord==='ABCD'?[A,B,C,Dd]:ord==='CDAB'?[C,Dd,A,B]:ord==='BADC'?[B,A,Dd,C]:[Dd,C,B,A])}
 if(n===8&&(ord==='CDAB'||ord==='DCBA')){/* for 64 bit, swap the two 32-bit halves as well */out.reverse()}
 return [].concat.apply([],out).join('')}
function calcDig(){readD();var o=g('d_out');if(!o)return;
 if(D.t==='base'){var w=+D.bw,base={dec:10,hex:16,bin:2,oct:8}[D.bin],raw=parseBase(D.bv,base),M=Math.pow(2,w);
  if(!isFinite(raw)){o.innerHTML='<div class="cxn" style="color:var(--red)">Not a valid '+({dec:'decimal',hex:'hex',bin:'binary',oct:'octal'}[D.bin])+' number.</div>';g('d_bits').innerHTML='';return}
  var over=raw>=M||raw<-M/2,u=((raw%M)+M)%M,s=u>=M/2?u-M:u;
  var rows=[['Decimal (unsigned)',String(u)],['Decimal (signed)',String(s)],['Hex',grp(hx(u,w),4)],['Binary',grp(u.toString(2).padStart(w,'0'),4)],['Octal',u.toString(8)]];
  if(w>=16){var hi=Math.floor(u/65536),lo=u%65536;if(w===32)rows.push(['Two words (high, low)',hi+', '+lo]);rows.push(['BCD (if valid)',/^[0-9]+$/.test(hx(u,w))?String(+hx(u,w)):'— not BCD'])}
  o.innerHTML=(over?'<div class="cxn" style="color:var(--red)">Number is bigger than '+w+' bit — cut to the last '+w+' bits.</div>':'')+rows.map(function(r){return '<div class="cxv"><span>'+r[0]+'</span><b>'+esc(r[1])+'</b><button class="btn sm" type="button" data-cxa="dcp" data-cxt="'+esc(r[1].replace(/ /g,''))+'">Copy</button></div>'}).join('');
  var bits='';for(var i=w-1;i>=0;i--){var on=Math.floor(u/Math.pow(2,i))%2===1;bits+='<button type="button" class="'+(on?'on':'')+'" data-cxa="dbit" data-cxi="'+i+'">'+(on?1:0)+'<small>'+i+'</small></button>'}
  g('d_bits').innerHTML='<div class="cxbits">'+bits+'</div>';
  OUT.dig={title:'Number '+D.bv+' ('+D.bin+', '+w+' bit)',lines:rows.map(function(r){return r[0]+': '+r[1]}),out:hx(u,w),sheet:String(u),u:u,w:w}}
 else if(D.t==='real'){var L=+D.rp/8,buf=new DataView(new ArrayBuffer(8)),be='',val,err='',ord=D.ro,s2=String(D.rv).trim();
  if(D.rm==='val'){val=num(s2);if(!isFinite(val)&&!/^nan$/i.test(s2))err='Type a number';else{if(L===4)buf.setFloat32(0,val);else buf.setFloat64(0,val);for(var k=0;k<L;k++)be+=buf.getUint8(k).toString(16).padStart(2,'0');be=be.toUpperCase()}}
  else{var hex;if(D.rm==='reg'){var regs=s2.split(/[\s,;]+/).filter(Boolean).map(function(x){return parseBase(x,/^0x/i.test(x)?16:10)});if(regs.length!==L/2||regs.some(function(r){return !(r>=-32768&&r<=65535)}))err='Type '+(L/2)+' registers (0 – 65535 each)';else hex=regs.map(function(r){return hx((r+65536)%65536,16)}).join('')}
   else{hex=s2.replace(/^0x/i,'').replace(/^16#/,'').replace(/[\s_:-]/g,'');if(!/^[0-9a-f]+$/i.test(hex)||hex.length>L*2)err='Type up to '+(L*2)+' hex digits';else hex=hex.toUpperCase().padStart(L*2,'0')}
   if(!err){be=bytesOrd(hex,ord);/* input order -> big endian: same swap is its own inverse for ABCD/CDAB/BADC/DCBA on 32 bit */for(var k2=0;k2<L;k2++)buf.setUint8(k2,parseInt(be.substr(k2*2,2),16));val=L===4?buf.getFloat32(0):buf.getFloat64(0)}}
  if(err){g('d_rl').textContent='';g('d_rr').textContent='—';o.innerHTML='<div class="cxn" style="color:var(--red)">'+err+'</div>';return}
  var vs=isNaN(val)?'NaN (not a number)':!isFinite(val)?(val>0?'+':'−')+'Infinity':Number(val.toPrecision(L===4?9:17)).toString();
  g('d_rl').textContent=D.rm==='val'?'Hex ('+ord+')':'Value';g('d_rr').textContent=D.rm==='val'?grp(bytesOrd(be,ord),4):vs;
  var bits=parseInt(be.substr(0,8),16).toString(2).padStart(32,'0'),eb=L===4?8:11,sgn=bits[0],ex=L===4?parseInt(bits.substr(1,8),2):parseInt((parseInt(be.substr(0,4),16)>>>4&0x7FF).toString(2),2);
  var rows2=['ABCD','CDAB','BADC','DCBA'].map(function(od){var h=bytesOrd(be,od);var regs=h.match(/..../g).map(function(x){return parseInt(x,16)}).join(', ');return '<div class="cxv"><span>'+od+(od===ord?' ★':'')+'</span><b>'+grp(h,4)+'<br><small class="mut">registers: '+regs+'</small></b><button class="btn sm" type="button" data-cxa="dcp" data-cxt="'+h+'">Copy</button></div>'}).join('');
  o.innerHTML='<div class="cxk"><div><small>Value</small><b>'+esc(vs)+'</b></div><div><small>Sign</small><b>'+(sgn==='1'?'− (1)':'+ (0)')+'</b></div><div><small>Exponent</small><b>'+ex+' (2^'+(ex-(L===4?127:1023))+')</b></div></div><h3 style="margin-top:10px">Same value in each byte order</h3>'+rows2;
  OUT.dig={title:(L===4?'REAL':'LREAL')+' '+vs,lines:['Value '+vs,'Hex ABCD '+be,'Hex CDAB '+bytesOrd(be,'CDAB'),'Hex BADC '+bytesOrd(be,'BADC'),'Hex DCBA '+bytesOrd(be,'DCBA')],out:vs,sheet:isFinite(val)?String(val):''}}
 else{var c=CARDS.find(function(x){return x[0]===D.card});if(c&&c[2]!==null&&(g('d_rlo').value!==String(c[2])||g('d_rhi').value!==String(c[3]))&&D._card!==D.card){D.rlo=String(c[2]);D.rhi=String(c[3]);g('d_rlo').value=D.rlo;g('d_rhi').value=D.rhi}D._card=D.card;saveD();
  var R0=num(D.rlo),R1=num(D.rhi),s3=SIG[D.asig]||SIG['4-20'],L0=num(D.alrv),L1=num(D.aurv),u3=D.aunit||'',x=num(D.av);if(D.am==='cnt'&&/^(16#|0x)/i.test(String(D.av).trim())){if(!/^0x/i.test(String(D.av).trim())||true)x=x>32767&&x<65536?x-65536:x}if(D.am==='cnt'&&/^0x/i.test(String(D.av).trim()))x=parseInt(String(D.av).trim(),16),x=x>32767&&x<65536?x-65536:x;
  if(!isFinite(R0)||!isFinite(R1)||R0===R1||!isFinite(L0)||!isFinite(L1)||L0===L1){o.innerHTML='<div><small>Check</small><b>Ranges</b></div>';g('d_tab').innerHTML='';return}
  var pc=D.am==='cnt'?(x-R0)/(R1-R0)*100:D.am==='sig'?(x-s3[0])/(s3[1]-s3[0])*100:(x-L0)/(L1-L0)*100,cnt=R0+(R1-R0)*pc/100,sg=s3[0]+(s3[1]-s3[0])*pc/100,vv=L0+(L1-L0)*pc/100;
  o.innerHTML='<div><small>Count</small><b>'+f(Math.round(cnt),0)+'</b></div><div><small>Signal</small><b>'+f(sg,3)+' '+s3[2]+'</b></div><div><small>Value</small><b>'+sig(vv)+' '+esc(u3)+'</b></div><div><small>%</small><b>'+f(pc,2)+' %</b></div>'+(pc<-0.01||pc>100.01?'<div><small>Note</small><b style="color:var(--red)">Out of range</b></div>':'');
  g('d_tab').innerHTML='<table><tr><th>%</th><th>Count</th><th>Signal '+s3[2]+'</th><th>Value '+esc(u3)+'</th></tr>'+[0,25,50,75,100].map(function(q){return '<tr><td>'+q+'</td><td>'+f(Math.round(R0+(R1-R0)*q/100),0)+'</td><td>'+f(s3[0]+(s3[1]-s3[0])*q/100,3)+'</td><td>'+sig(L0+(L1-L0)*q/100)+'</td></tr>'}).join('')+'</table>';
  OUT.dig={title:'Analog card '+f(R0,0)+'–'+f(R1,0)+' = '+sig(L0)+' to '+sig(L1)+' '+u3,lines:['Raw '+R0+' to '+R1+', signal '+D.asig+' '+s3[2]+', range '+sig(L0)+' to '+sig(L1)+' '+u3,'Count '+Math.round(cnt)+' = '+f(sg,3)+' '+s3[2]+' = '+sig(vv)+' '+u3+' = '+f(pc,2)+' %'],out:sig(vv)+' '+u3,sheet:isFinite(vv)?String(Number(vv.toPrecision(12))):''}}}

/* ============ INSTRUMENT ============ */
var I=LS.get('owh_cp_inst',{t:'ma',sig:'4-20',lrv:'0',urv:'10',unit:'bar',sq:0,in:'12',mode:'ma',tol:'0.25',rd:{},rt:'pt100',rv:'100',rm:'t',tc:'K',tv:'4.096',tm:'mv',cj:'0'});
function saveI(){LS.set('owh_cp_inst',I)}
var SIG={'4-20':[4,20,'mA'],'0-20':[0,20,'mA'],'1-5':[1,5,'V'],'0-10':[0,10,'V'],'0-5':[0,5,'V'],'3-15':[3,15,'psi'],'0.2-1':[0.2,1,'bar']};
function drawInst(){var p=g('cx-inst');if(!full()){p.innerHTML=lockBox('Instrument tools',['4–20 mA ↔ value scaling, with square root for DP flow','5-point calibration sheet with error % and PASS / FAIL','RTD Pt100 / Pt1000: °C ↔ Ω','Thermocouple K, J, T: mV ↔ °C with cold junction']);return}
 p.innerHTML='<div class="card">'+chips('itab',[['ma','4–20 mA'],['cal','Calibration'],['rtd','RTD'],['tc','Thermocouple']],I.t)+'<div id="ibody"></div></div>';
 var b=g('ibody'),sg=Object.keys(SIG).map(function(k){return [k,k+' '+SIG[k][2]]});
 if(I.t==='ma'||I.t==='cal'){b.innerHTML='<div class="cxg">'+sel('i_sig','Signal',sg,I.sig)+fld('i_lrv','Range low (LRV)',I.lrv)+fld('i_urv','Range high (URV)',I.urv)+'<label class="cxf"><span>Unit</span><input type="text" id="i_unit" value="'+esc(I.unit)+'"></label>'+sel('i_sq','Output',[[0,'Linear'],[1,'Square root (DP flow)']],I.sq)+'</div>'+
  (I.t==='ma'?chips('imode',[['ma','I have signal'],['pv','I have value'],['pc','I have %']],I.mode)+'<div class="cxg">'+fld('i_in','Type here',I.in)+'</div><div class="cxk" id="i_out"></div><h3 style="margin-top:10px">Check points</h3><div class="cxt cxns" id="i_tab"></div>'+acts('inst'):
  '<div class="cxg">'+fld('i_tol','Allowed error (% of span)',I.tol)+'</div><div class="mut">Type the signal you read at each test point. Error is shown as % of span.</div><div class="cxt cxns" id="i_tab"></div><div class="cxk" id="i_out"></div>'+acts('inst')+'<div class="row cxa"><button class="btn sm red" type="button" data-cxa="calclr">Clear readings</button></div>')}
 else if(I.t==='rtd'){b.innerHTML='<div class="cxg">'+sel('i_rt','Sensor',[['pt100','Pt100 (α 0.00385)'],['pt500','Pt500'],['pt1000','Pt1000']],I.rt)+sel('i_rm','I have',[['t','Temperature °C'],['r','Resistance Ω']],I.rm)+fld('i_rv','Type here',I.rv)+'</div><div class="cxk" id="i_out"></div><div class="cxn">IEC 60751 (Callendar–Van Dusen), −200 to 850 °C.</div>'+acts('inst')}
 else{b.innerHTML='<div class="cxg">'+sel('i_tc','Type',[['K','Type K'],['J','Type J'],['T','Type T']],I.tc)+sel('i_tm','I have',[['mv','mV reading'],['t','Temperature °C']],I.tm)+fld('i_tv','Type here',I.tv)+fld('i_cj','Cold junction °C',I.cj)+'</div><div class="cxk" id="i_out"></div><div class="cxn">NIST ITS-90 tables. mV reading is what the meter shows at the cold junction temperature you type (0 °C = ice point).</div>'+acts('inst')}
 calcInst()}
function readI(){['sig','lrv','urv','unit','sq','in','tol','rt','rv','rm','tc','tv','tm','cj'].forEach(function(k){var e=g('i_'+k);if(e)I[k]=e.value});I.sq=+I.sq;saveI()}
function calcInst(){readI();var o=g('i_out');if(!o)return;
 if(I.t==='ma'||I.t==='cal'){var s=SIG[I.sig]||SIG['4-20'],lo=s[0],hi=s[1],su=s[2],L=num(I.lrv),H=num(I.urv),u=I.unit||'';
  if(!isFinite(L)||!isFinite(H)||L===H){o.innerHTML='<div><small>Check</small><b>Range low and high</b></div>';return}
  var pv2pc=function(v){var q=(v-L)/(H-L);return I.sq?(q<0?NaN:q*q*100):q*100},pc2pv=function(pc){return I.sq?L+(H-L)*Math.sqrt(Math.max(0,pc)/100):L+(H-L)*pc/100},pc2s=function(pc){return lo+(hi-lo)*pc/100},s2pc=function(x){return (x-lo)/(hi-lo)*100};
  var pts=[0,25,50,75,100];
  if(I.t==='ma'){var x=num(I.in),pc=I.mode==='ma'?s2pc(x):I.mode==='pv'?pv2pc(x):x,pv=pc2pv(pc),sv=pc2s(pc);
   o.innerHTML='<div><small>Signal</small><b>'+f(sv,3)+' '+su+'</b></div><div><small>Value</small><b>'+sig(pv)+' '+esc(u)+'</b></div><div><small>% of '+(I.sq?'DP (signal)':'span')+'</small><b>'+f(pc,2)+' %</b></div>'+(I.sq?'<div><small>% of flow</small><b>'+f(Math.sqrt(Math.max(0,pc)/100)*100,2)+' %</b></div>':'')+(pc<-0.001||pc>100.001?'<div><small>Note</small><b style="color:var(--red)">Out of range</b></div>':'');
   g('i_tab').innerHTML='<table><tr><th>%</th><th>Signal '+su+'</th><th>Value '+esc(u)+'</th></tr>'+pts.map(function(q){var qq=I.sq?q:q;return '<tr><td>'+q+'</td><td>'+f(pc2s(I.sq?q:q),3)+'</td><td>'+sig(I.sq?pc2pv(q):pc2pv(q))+'</td></tr>'}).join('')+'</table>'+(I.sq?'<div class="cxn" style="padding:6px 8px">With square root, % is the signal (DP) %. Value is flow.</div>':'');
   OUT.inst={title:'Scaling '+I.sig+' '+su+' = '+sig(L)+' to '+sig(H)+' '+u,lines:['Range '+sig(L)+' to '+sig(H)+' '+u+(I.sq?' (square root)':''),'Signal '+f(sv,3)+' '+su+' = '+sig(pv)+' '+u+' = '+f(pc,2)+' %'],out:sig(pv)+' '+u,sheet:isFinite(pv)?String(Number(pv.toPrecision(12))):''}}
  else{var tol=num(I.tol),rows='',worst=0,ok=true,any=false,lines=['Range '+sig(L)+' to '+sig(H)+' '+u+', signal '+I.sig+' '+su+', allowed ±'+I.tol+' %'];
   pts.forEach(function(q){var exp=pc2s(q),rd=I.rd[q]!==undefined?I.rd[q]:'',r=num(rd),e=isFinite(r)?(r-exp)/(hi-lo)*100:NaN,pass=isFinite(e)?Math.abs(e)<=tol+1e-9:null;if(isFinite(e)){any=true;if(Math.abs(e)>Math.abs(worst))worst=e;if(!pass)ok=false;lines.push(q+'%: '+sig(pc2pv(q))+' '+u+' expect '+f(exp,3)+' read '+f(r,3)+' '+su+' error '+f(e,2)+'% '+(pass?'PASS':'FAIL'))}
    rows+='<tr class="'+(pass===null?'':pass?'pass':'fail')+'"><td>'+q+' %<br><small class="mut">'+sig(pc2pv(q))+' '+esc(u)+'</small></td><td>'+f(exp,3)+'</td><td><input type="text" data-cxrd="'+q+'" value="'+esc(rd)+'" aria-label="Reading at '+q+' %"></td><td>'+(isFinite(e)?f(e,2):'—')+'</td><td>'+(pass===null?'':pass?'PASS':'FAIL')+'</td></tr>'});
   if(!document.activeElement||!document.activeElement.dataset||document.activeElement.dataset.cxrd===undefined)g('i_tab').innerHTML='<table><tr><th>Point</th><th>Expect '+su+'</th><th>Read '+su+'</th><th>Error %</th><th>Result</th></tr>'+rows+'</table>';
   else{/* typing: update only the cells, keep focus */var tr=g('i_tab').querySelectorAll('tr');pts.forEach(function(q,i){var r=num(I.rd[q]),exp=pc2s(q),e=isFinite(r)?(r-exp)/(hi-lo)*100:NaN,pass=isFinite(e)?Math.abs(e)<=tol+1e-9:null,row=tr[i+1];if(!row)return;row.className=pass===null?'':pass?'pass':'fail';row.cells[1].textContent=f(exp,3);row.cells[3].textContent=isFinite(e)?f(e,2):'—';row.cells[4].textContent=pass===null?'':pass?'PASS':'FAIL'})}
   o.innerHTML='<div><small>Worst error</small><b>'+(any?f(worst,2)+' %':'—')+'</b></div><div><small>Result</small><b style="color:'+(any?(ok?'var(--grn)':'var(--red)'):'inherit')+'">'+(any?(ok?'PASS':'FAIL'):'—')+'</b></div>';
   OUT.inst={title:'Calibration '+sig(L)+' to '+sig(H)+' '+u,lines:lines.concat(any?['Worst error '+f(worst,2)+' %, '+(ok?'PASS':'FAIL')]:[]),out:any?(ok?'PASS':'FAIL'):'',sheet:''}}}
 else if(I.t==='rtd'){var R0=I.rt==='pt1000'?1000:I.rt==='pt500'?500:100,v=num(I.rv),T,R;if(I.rm==='t'){T=v;R=rtdR(T,R0)}else{R=v;T=rtdT(R,R0)}
  o.innerHTML='<div><small>Temperature</small><b>'+f(T,2)+' °C</b></div><div><small>Resistance</small><b>'+f(R,3)+' Ω</b></div><div><small>°F</small><b>'+f(T*9/5+32,1)+' °F</b></div>'+(T<-200||T>850?'<div><small>Note</small><b style="color:var(--red)">Outside −200…850 °C</b></div>':'');
  OUT.inst={title:'RTD '+I.rt.toUpperCase(),lines:[I.rt.toUpperCase()+': '+f(T,2)+' °C = '+f(R,3)+' Ω'],out:f(I.rm==='t'?R:T,I.rm==='t'?3:2)+(I.rm==='t'?' Ω':' °C'),sheet:String(Number((I.rm==='t'?R:T).toPrecision(10)))}}
 else{var tp=I.tc,cj=num(I.cj)||0,ecj=tcE(tp,cj),x2=num(I.tv),T2,E,Em;
  if(I.tm==='mv'){Em=x2;E=Em+ecj;T2=tcT(tp,E)}else{T2=x2;E=tcE(tp,T2);Em=E-ecj}
  var rg=TCR[tp];o.innerHTML='<div><small>Temperature</small><b>'+f(T2,1)+' °C</b></div><div><small>mV at 0 °C ref</small><b>'+f(E,3)+' mV</b></div><div><small>mV with CJ '+f(cj,1)+' °C</small><b>'+f(Em,3)+' mV</b></div>'+(!(T2>=rg[0]&&T2<=rg[1])?'<div><small>Note</small><b style="color:var(--red)">Outside '+rg[0]+'…'+rg[1]+' °C</b></div>':'');
  OUT.inst={title:'Thermocouple type '+tp,lines:['Type '+tp+', cold junction '+f(cj,1)+' °C','Reading '+f(Em,3)+' mV = '+f(T2,1)+' °C'],out:I.tm==='mv'?f(T2,1)+' °C':f(Em,3)+' mV',sheet:String(Number((I.tm==='mv'?T2:Em).toPrecision(10)))}}}
/* RTD: IEC 60751 Callendar-Van Dusen */
var RA=3.9083e-3,RB=-5.775e-7,RC=-4.183e-12;
function rtdR(t,R0){return t>=0?R0*(1+RA*t+RB*t*t):R0*(1+RA*t+RB*t*t+RC*(t-100)*t*t*t)}
function rtdT(r,R0){if(!isFinite(r))return NaN;if(r>=R0)return (-RA+Math.sqrt(RA*RA-4*RB*(1-r/R0)))/(2*RB);return bis(function(t){return rtdR(t,R0)-r},-260,0)}
function bis(fn,a,b){var fa=fn(a),fb=fn(b);if(!isFinite(fa)||!isFinite(fb)||fa*fb>0)return NaN;for(var i=0;i<200;i++){var c=(a+b)/2,fc=fn(c);if(fa*fc<=0){b=c;fb=fc}else{a=c;fa=fc}if(b-a<1e-9)break}return (a+b)/2}
/* Thermocouple: NIST ITS-90 reference functions E(t) in mV */
var TCC={
 K:[[-270,0,[0,0.394501280250e-1,0.236223735980e-4,-0.328589067840e-6,-0.499048287770e-8,-0.675090591730e-10,-0.574103274280e-12,-0.310888728940e-14,-0.104516093650e-16,-0.198892668780e-19,-0.163226974860e-22]],
    [0,1372,[-0.176004136860e-1,0.389212049750e-1,0.185587700320e-4,-0.994575928740e-7,0.318409457190e-9,-0.560728448890e-12,0.560750590590e-15,-0.320207200030e-18,0.971511471520e-22,-0.121047212750e-25]]],
 J:[[-210,760,[0,0.503811878150e-1,0.304758369300e-4,-0.856810657200e-7,0.132281952950e-9,-0.170529583370e-12,0.209480906970e-15,-0.125383953360e-18,0.156317256970e-22]],
    [760,1200,[0.296456256810e3,-0.149761277860e1,0.317871039240e-2,-0.318476867010e-5,0.157208190040e-8,-0.306913690560e-12]]],
 T:[[-270,0,[0,0.387481063640e-1,0.441944343470e-4,0.118443231050e-6,0.200329735540e-7,0.901380195590e-9,0.226511565930e-10,0.360711542050e-12,0.384939398830e-14,0.282135219250e-16,0.142515947790e-18,0.487686622860e-21,0.107955392700e-23,0.139450270620e-26,0.797951539270e-30]],
    [0,400,[0,0.387481063640e-1,0.332922278800e-4,0.206182434040e-6,-0.218822568460e-8,0.109968809280e-10,-0.308157587720e-13,0.454791352900e-16,-0.275129016730e-19]]]};
var TCR={K:[-270,1372],J:[-210,1200],T:[-270,400]};
function tcE(tp,t){var R=TCC[tp];if(!isFinite(t))return NaN;var seg=t<R[0][1]?R[0]:R[1],c=seg[2],e=0;for(var i=c.length-1;i>=0;i--)e=e*t+c[i];if(tp==='K'&&t>=0)e+=0.118597600000*Math.exp(-0.118343200000e-3*(t-126.9686)*(t-126.9686));return e}
function tcT(tp,e){var r=TCR[tp];return bis(function(t){return tcE(tp,t)-e},r[0],r[1]+15)}

/* ============ FINANCE ============ */
var FN2=LS.get('owh_cp_fin',{t:'emi',P:'2500000',r:'8.5',y:'20',ex:'0',view:'y',sip:'10000',lump:'0',sr:'12',sy:'15',st:'0',fd:'100000',fr:'7',fy:'5',fc:'4',rd:'5000',rr:'7',ry:'5'});
function saveF(){LS.set('owh_cp_fin',FN2)}
function drawFin(){var p=g('cx-fin');if(!full()){p.innerHTML=lockBox('Finance tools',['Loan EMI with full month-wise / year-wise table','Prepayment: months and interest saved','SIP + lump sum growth with yearly step-up','FD and RD maturity with year-wise table']);return}
 p.innerHTML='<div class="card">'+chips('ftab',[['emi','Loan EMI'],['sip','SIP / Lump sum'],['fd','FD'],['rd','RD']],FN2.t)+'<div id="fbody"></div></div>';
 var b=g('fbody');
 if(FN2.t==='emi')b.innerHTML='<div class="cxg">'+fld('f_P','Loan amount',FN2.P)+fld('f_r','Interest % per year',FN2.r)+fld('f_y','Years',FN2.y)+fld('f_ex','Extra payment every month',FN2.ex)+'</div>'+chips('fview',[['y','Year-wise'],['m','Month-wise']],FN2.view)+'<div class="cxk" id="f_out"></div><div class="cxt cxns" id="f_tab"></div>'+acts('fin');
 else if(FN2.t==='sip')b.innerHTML='<div class="cxg">'+fld('f_sip','Monthly SIP',FN2.sip)+fld('f_lump','Lump sum today',FN2.lump)+fld('f_sr','Expected return % per year',FN2.sr)+fld('f_sy','Years',FN2.sy)+fld('f_st','Increase SIP every year %',FN2.st)+'</div><div class="cxk" id="f_out"></div><div class="cxt cxns" id="f_tab"></div><div class="cxn">Returns are not guaranteed. This uses a fixed yearly return, compounded monthly.</div>'+acts('fin');
 else if(FN2.t==='fd')b.innerHTML='<div class="cxg">'+fld('f_fd','Deposit',FN2.fd)+fld('f_fr','Interest % per year',FN2.fr)+fld('f_fy','Years',FN2.fy)+sel('f_fc','Compounding',[[4,'Quarterly'],[12,'Monthly'],[2,'Half-yearly'],[1,'Yearly']],FN2.fc)+'</div><div class="cxk" id="f_out"></div><div class="cxt cxns" id="f_tab"></div><div class="cxn">Before tax (TDS).</div>'+acts('fin');
 else b.innerHTML='<div class="cxg">'+fld('f_rd','Monthly deposit',FN2.rd)+fld('f_rr','Interest % per year',FN2.rr)+fld('f_ry','Years',FN2.ry)+'</div><div class="cxk" id="f_out"></div><div class="cxt cxns" id="f_tab"></div><div class="cxn">Quarterly compounding, as most Indian banks use for RD. Before tax.</div>'+acts('fin');
 calcFin()}
function calcFin(){['P','r','y','ex','sip','lump','sr','sy','st','fd','fr','fy','fc','rd','rr','ry'].forEach(function(k){var e=g('f_'+k);if(e)FN2[k]=e.value});saveF();var o=g('f_out'),tb=g('f_tab');if(!o)return;
 if(FN2.t==='emi'){var P=num(FN2.P),r=num(FN2.r)/1200,n=Math.round(num(FN2.y)*12),ex=Math.max(0,num(FN2.ex)||0);if(!(P>0)||!(n>0)||!(r>=0)){o.innerHTML='<div><small>Check</small><b>Amount, rate, years</b></div>';tb.innerHTML='';return}
  var emi=r===0?P/n:P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1),bal=P,ti=0,rows=[],yr=null,k=0;
  while(bal>0.005&&k<n){k++;var it=bal*r,pr=Math.min(bal,emi-it+ex);bal-=pr;ti+=it;rows.push([k,it,pr,Math.max(0,bal)])}
  var base=emi*n-P,saved=base-ti;
  o.innerHTML='<div><small>EMI</small><b>'+m(emi)+'</b></div><div><small>Total interest</small><b>'+m(ti)+'</b></div><div><small>Total paid</small><b>'+m(P+ti)+'</b></div><div><small>Months</small><b>'+k+(k<n?' (save '+(n-k)+')':'')+'</b></div>'+(ex>0?'<div><small>Interest saved</small><b style="color:var(--grn)">'+m(saved)+'</b></div>':'');
  var h='<table><tr><th>'+(FN2.view==='m'?'Month':'Year')+'</th><th>Interest</th><th>Principal</th><th>Balance</th></tr>';
  if(FN2.view==='m')h+=rows.map(function(x){return '<tr><td>'+x[0]+'</td><td>'+m(x[1])+'</td><td>'+m(x[2])+'</td><td>'+m(x[3])+'</td></tr>'}).join('');
  else{var Y={};rows.forEach(function(x){var y=Math.ceil(x[0]/12);Y[y]=Y[y]||[y,0,0,0];Y[y][1]+=x[1];Y[y][2]+=x[2];Y[y][3]=x[3]});h+=Object.keys(Y).map(function(y){var x=Y[y];return '<tr><td>'+x[0]+'</td><td>'+m(x[1])+'</td><td>'+m(x[2])+'</td><td>'+m(x[3])+'</td></tr>'}).join('')}
  tb.innerHTML=h+'</table>';
  OUT.fin={title:'Loan EMI '+m(P)+' at '+FN2.r+'% for '+FN2.y+' years',lines:['Loan '+m(P)+', '+FN2.r+'% per year, '+FN2.y+' years'+(ex>0?', extra '+m(ex)+' every month':''),'EMI '+m(emi),'Total interest '+m(ti),'Total paid '+m(P+ti),'Months '+k+(ex>0?', interest saved '+m(saved):'')],out:m(emi),sheet:String(Math.round(emi*100)/100)}}
 else if(FN2.t==='sip'){var s=Math.max(0,num(FN2.sip)||0),L=Math.max(0,num(FN2.lump)||0),i=num(FN2.sr)/1200,Yn=Math.round(num(FN2.sy)),st=(num(FN2.st)||0)/100;if(!(Yn>0)||!isFinite(i)){o.innerHTML='<div><small>Check</small><b>Return and years</b></div>';tb.innerHTML='';return}
  var v=L,inv=L,cur=s,h2='<table><tr><th>Year</th><th>Monthly SIP</th><th>Invested</th><th>Value</th><th>Gain</th></tr>';
  for(var y=1;y<=Yn;y++){for(var mo=0;mo<12;mo++){v=(v+cur)*(1+i);inv+=cur}h2+='<tr><td>'+y+'</td><td>'+m(cur)+'</td><td>'+m(inv)+'</td><td>'+m(v)+'</td><td>'+m(v-inv)+'</td></tr>';cur=cur*(1+st)}
  o.innerHTML='<div><small>Invested</small><b>'+m(inv)+'</b></div><div><small>Value</small><b>'+m(v)+'</b></div><div><small>Gain</small><b style="color:var(--grn)">'+m(v-inv)+'</b></div><div><small>Times money</small><b>'+f(inv>0?v/inv:0,2)+'×</b></div>';tb.innerHTML=h2+'</table>';
  OUT.fin={title:'SIP '+m(s)+'/month for '+Yn+' years',lines:['SIP '+m(s)+' per month'+(L?', lump sum '+m(L):'')+', '+FN2.sr+'% per year, '+Yn+' years'+(st?', step-up '+FN2.st+'% yearly':''),'Invested '+m(inv),'Value '+m(v),'Gain '+m(v-inv)],out:m(v),sheet:String(Math.round(v))}}
 else if(FN2.t==='fd'){var Pd=num(FN2.fd),rr=num(FN2.fr)/100,yy=num(FN2.fy),c=+FN2.fc||4;if(!(Pd>0)||!(yy>0)||!isFinite(rr)){o.innerHTML='<div><small>Check</small><b>Deposit, rate, years</b></div>';tb.innerHTML='';return}
  var M=Pd*Math.pow(1+rr/c,c*yy),h3='<table><tr><th>Year</th><th>Interest</th><th>Value</th></tr>',prev=Pd;for(var j=1;j<=Math.ceil(yy);j++){var vv=Pd*Math.pow(1+rr/c,c*Math.min(j,yy));h3+='<tr><td>'+(j>yy?yy:j)+'</td><td>'+m(vv-prev)+'</td><td>'+m(vv)+'</td></tr>';prev=vv}
  o.innerHTML='<div><small>Maturity</small><b>'+m(M)+'</b></div><div><small>Interest</small><b style="color:var(--grn)">'+m(M-Pd)+'</b></div><div><small>Yearly return (effective)</small><b>'+f((Math.pow(1+rr/c,c)-1)*100,2)+' %</b></div>';tb.innerHTML=h3+'</table>';
  OUT.fin={title:'FD '+m(Pd)+' at '+FN2.fr+'% for '+FN2.fy+' years',lines:['FD '+m(Pd)+', '+FN2.fr+'% per year, '+FN2.fy+' years','Maturity '+m(M),'Interest '+m(M-Pd)],out:m(M),sheet:String(Math.round(M))}}
 else{var D=num(FN2.rd),q=num(FN2.rr)/400,N=Math.round(num(FN2.ry)*12);if(!(D>0)||!(N>0)||!isFinite(q)){o.innerHTML='<div><small>Check</small><b>Deposit, rate, years</b></div>';tb.innerHTML='';return}
  var mat=0;for(var k2=0;k2<N;k2++)mat+=D*Math.pow(1+q,(N-k2)/3);
  var h4='<table><tr><th>Year</th><th>Deposited</th><th>Value</th></tr>';for(var y2=1;y2<=Math.ceil(N/12);y2++){var mm=Math.min(N,y2*12),val=0;for(var k3=0;k3<mm;k3++)val+=D*Math.pow(1+q,(mm-k3)/3);h4+='<tr><td>'+y2+'</td><td>'+m(D*mm)+'</td><td>'+m(val)+'</td></tr>'}
  o.innerHTML='<div><small>Maturity</small><b>'+m(mat)+'</b></div><div><small>Deposited</small><b>'+m(D*N)+'</b></div><div><small>Interest</small><b style="color:var(--grn)">'+m(mat-D*N)+'</b></div>';tb.innerHTML=h4+'</table>';
  OUT.fin={title:'RD '+m(D)+'/month for '+FN2.ry+' years',lines:['RD '+m(D)+' per month, '+FN2.rr+'% per year, '+FN2.ry+' years','Deposited '+m(D*N),'Maturity '+m(mat),'Interest '+m(mat-D*N)],out:m(mat),sheet:String(Math.round(mat))}}}

/* ============ EVENTS ============ */
function onClick(e){var b=e.target.closest('[data-cxs],[data-cxc],[data-cxa]');if(!b)return;
 if(b.dataset.cxs){show(b.dataset.cxs);return}
 if(b.dataset.cxc){var v=b.dataset.cxv,n=b.dataset.cxc;if(n==='ucat'){U.c=v;U.a=null;U.b=null;LS.set('owh_cp_uv',U);drawUnits()}else if(n==='itab'){I.t=v;saveI();drawInst()}else if(n==='imode'){readI();var s=SIG[I.sig]||SIG['4-20'],o=OUT.inst;I.mode=v;I.in=v==='ma'?'12':v==='pc'?'50':String(num(I.lrv)+(num(I.urv)-num(I.lrv))/2);saveI();drawInst()}else if(n==='ftab'){FN2.t=v;saveF();drawFin()}else if(n==='dtab'){D.t=v;saveD();drawDig()}else if(n==='dam'){readD();D.am=v;D.av=v==='cnt'?String(Math.round((num(D.rlo)+num(D.rhi))/2)):v==='sig'?String(((SIG[D.asig]||SIG['4-20'])[0]+(SIG[D.asig]||SIG['4-20'])[1])/2):String((num(D.alrv)+num(D.aurv))/2);saveD();drawDig()}else if(n==='fview'){FN2.view=v;saveF();drawFin()}return}
 var a=b.dataset.cxa,id=b.dataset.cxid,O=OUT[id];
 if(a==='copy'&&O){copy(O.title+'\n'+O.lines.join('\n'));return}
 if(a==='hist'&&O){toHist(O.title,O.lines,O.out);return}
 if(a==='sheet'&&O){if(!O.sheet){toast('Nothing to add');return}toSheet(O.sheet);return}
 if(a==='uswap'){var t=U.a;U.a=U.b;U.b=t;LS.set('owh_cp_uv',U);drawUnits();return}
 if(a==='upick'){U.b=b.dataset.cxu;LS.set('owh_cp_uv',U);g('ub').value=U.b;calcUnits();return}
 if(a==='uadd'){addUnit();return}if(a==='ucat'){addCat();return}
 if(a==='uopen'){U.c=b.dataset.cxk;U.a=null;U.b=null;drawUnits();return}
 if(a==='udel'||a==='udelc'||a==='udelu'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again';setTimeout(function(){if(b.isConnected){delete b.dataset.sure;b.textContent='Delete'}},2500);return}
  var d=UL();if(a==='udel')d.add[b.dataset.cxk].splice(+b.dataset.cxi,1);else if(a==='udelc'){d.cats=d.cats.filter(function(c){return c.id!==b.dataset.cxk})}else{var c=d.cats.find(function(x){return x.id===b.dataset.cxk});if(c)c.units.splice(+b.dataset.cxi,1)}saveUL(d);drawUnits();toast('Deleted');return}
 if(a==='dcp'){copy(b.dataset.cxt);return}
 if(a==='dbit'&&OUT.dig&&OUT.dig.w){var w=OUT.dig.w,u=OUT.dig.u,bit=Math.pow(2,+b.dataset.cxi);u=Math.floor(u/bit)%2?u-bit:u+bit;D.bv=D.bin==='hex'?hx(u,w):D.bin==='bin'?u.toString(2):D.bin==='oct'?u.toString(8):String(D.bs&&u>=Math.pow(2,w)/2?u-Math.pow(2,w):u);saveD();g('d_bv').value=D.bv;calcDig();return}
 if(a==='calclr'){I.rd={};saveI();drawInst();return}}
function onInput(e){var t=e.target;if(!t.closest)return;if(e.type==='change'&&t.tagName==='INPUT')return;
 if(t.closest('#cx-unit')&&(t.id==='uv'||t.id==='ua'||t.id==='ub')){calcUnits();return}
 if(t.dataset&&t.dataset.cxrd!==undefined){I.rd[t.dataset.cxrd]=t.value;saveI();calcInst();return}
 if(t.closest('#cx-inst')){if(e.type==='change'&&t.tagName==='SELECT'){readI();drawInst();return}calcInst();return}
 if(t.closest('#cx-dig')){if(e.type==='change'&&t.tagName==='SELECT'&&(t.id==='d_rm'||t.id==='d_rp')){readD();D.rv=D.rm==='val'?'100':D.rm==='reg'?(D.rp==='32'?'17096 0':'16473 0 0 0'):(D.rp==='32'?'42C80000':'4059000000000000');saveD();drawDig();return}if(e.type==='change'&&t.id==='d_card'){readD();D._card=null;calcDig();return}if(t.id==='d_rlo'||t.id==='d_rhi'){D.card='cus';D._card='cus';var cs=g('d_card');if(cs)cs.value='cus'}calcDig();return}
 if(t.closest('#cx-fin'))calcFin()}

/* swipe inside Calc: move between the small tabs first, then to the next big tab */
function swipe(dir){var i=SUBS.findIndex(function(s){return s[0]===SUB})+dir;if(i<0||i>=SUBS.length)return false;show(SUBS[i][0]);return true}
window.CPX={swipe:swipe,drawDig:drawDig,mergeUnits:mergeUnits,show:show,tcE:tcE,tcT:tcT,rtdR:rtdR,rtdT:rtdT};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
/* redraw locked tabs when plan changes (sign in / payment) */
var lastFull=null;setInterval(function(){var fl=full();if(lastFull!==null&&fl!==lastFull){if(SUB==='inst')drawInst();if(SUB==='fin')drawFin()}lastFull=fl},2000);
})();
