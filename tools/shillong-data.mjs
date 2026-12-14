// Downloads real Shillong data for Rally 3D: road routes (OSRM), land height grid (Open-Meteo),
// buildings and nearby streets (OpenStreetMap via Overpass). Writes data/rally-shillong.json.
import fs from 'fs';
const ROUTES=[
 {id:'peak',name:'Police Bazar To Shillong Peak',a:[25.5768,91.8830],b:[25.5440,91.8715]},
 {id:'mawlai',name:'Laitumkhrah To Mawlai',a:[25.5695,91.8960],b:[25.5935,91.8805]}];
const log=[];const say=m=>{console.log(m);log.push(m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const UA={'User-Agent':'ourworldhive-rally3d/1.0 (+https://ourworldhive.com)'};
async function J(url,opt,tries=4){for(let t=0;t<tries;t++){try{opt=Object.assign({},opt||{});opt.headers=Object.assign({},UA,opt.headers||{});const r=await fetch(url,opt);if(!r.ok)throw new Error('HTTP '+r.status+' '+(await r.text()).slice(0,200));return await r.json()}catch(e){say('retry '+t+' '+url.slice(0,80)+' '+e.message);await sleep(4000*(t+1))}}throw new Error('failed '+url.slice(0,100))}
const out={v:1,made:new Date().toISOString(),routes:[]};
process.on('unhandledRejection',e=>{say('ERROR '+(e&&e.stack||e));fs.mkdirSync('data',{recursive:true});fs.writeFileSync('data/rally-shillong.log',log.join('\n'));process.exit(1)});
try{
const r5=v=>Math.round(v*1e5)/1e5;
for(const R of ROUTES){
 const j=await J(`https://router.project-osrm.org/route/v1/driving/${R.a[1]},${R.a[0]};${R.b[1]},${R.b[0]}?overview=full&geometries=geojson&steps=true`);
 const rt=j.routes[0];const pts=rt.geometry.coordinates.map(p=>[r5(p[1]),r5(p[0])]);
 const names=[];for(const lg of rt.legs)for(const s of lg.steps)if(s.name&&!names.includes(s.name))names.push(s.name);
 say(`${R.id}: ${pts.length} points, ${Math.round(rt.distance)} m, roads: ${names.join(' / ')}`);
 out.routes.push({id:R.id,name:R.name,len:Math.round(rt.distance),pts,roads:names});
}
// one area around all routes
let a=90,b=-90,c=180,d=-180;for(const R of out.routes)for(const p of R.pts){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}
const padLat=.006,padLon=.007;a-=padLat;b+=padLat;c-=padLon;d+=padLon;
out.bbox=[r5(a),r5(c),r5(b),r5(d)];say('bbox '+out.bbox.join(','));
// land height grid from AWS terrain tiles (Terrarium PNG, zoom 14 = about 9 m per pixel), sampled every ~25 m
const {PNG}=await import('pngjs');
const Z=14,n2=2**Z,tx=lon=>(lon+180)/360*n2,ty=lat=>{const r=lat*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n2};
const x0=Math.floor(tx(c)),x1=Math.floor(tx(d)),y0=Math.floor(ty(b)),y1=Math.floor(ty(a));const tiles={};
for(let X=x0;X<=x1;X++)for(let Y=y0;Y<=y1;Y++){let buf=null;for(let t=0;t<4&&!buf;t++){try{const r=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${X}/${Y}.png`);if(!r.ok)throw new Error('HTTP '+r.status);buf=Buffer.from(await r.arrayBuffer())}catch(e){say('tile retry '+e.message);await sleep(2000)}}
 if(!buf)throw new Error('tile failed '+X+','+Y);tiles[X+','+Y]=PNG.sync.read(buf)}
say('tiles '+Object.keys(tiles).length);
const elev=(lat,lon)=>{const fx=tx(lon),fy=ty(lat),X=Math.floor(fx),Y=Math.floor(fy),px=(fx-X)*256-.5,py=(fy-Y)*256-.5;
 const at=(ix,iy)=>{let TX=X,TY=Y;if(ix<0){TX--;ix+=256}if(ix>255){TX++;ix-=256}if(iy<0){TY--;iy+=256}if(iy>255){TY++;iy-=256}const T=tiles[TX+','+TY]||tiles[X+','+Y];const k=(Math.min(255,Math.max(0,iy))*256+Math.min(255,Math.max(0,ix)))*4;return T.data[k]*256+T.data[k+1]+T.data[k+2]/256-32768};
 const i=Math.floor(px),j=Math.floor(py),u=px-i,v=py-j;return at(i,j)*(1-u)*(1-v)+at(i+1,j)*u*(1-v)+at(i,j+1)*(1-u)*v+at(i+1,j+1)*u*v};
const dLat=.000225,dLon=.00025,ny=Math.ceil((b-a)/dLat)+1,nx=Math.ceil((d-c)/dLon)+1;say(`grid ${nx} x ${ny} = ${nx*ny} points`);
const H=new Int16Array(nx*ny);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)H[y*nx+x]=Math.round(elev(a+y*dLat,c+x*dLon)*10);
let mn=1e9,mx=-1e9;for(const v of H){mn=Math.min(mn,v);mx=Math.max(mx,v)}say(`height ${mn/10} m to ${mx/10} m`);
out.grid={lat0:r5(a),lon0:r5(c),dLat,dLon,nx,ny,dm:Buffer.from(H.buffer).toString('base64')};
// buildings and streets from OpenStreetMap
// only what is near the two routes (a whole-city box is too big for the free server)
const simp=pts=>{const o=[pts[0]];let last=pts[0];for(const p of pts){if(Math.hypot((p[0]-last[0])*110540,(p[1]-last[1])*100500)>40){o.push(p);last=p}}o.push(pts[pts.length-1]);return o};
const line=out.routes.map(R=>simp(R.pts));
const ar=(r)=>line.map(L=>'(around:'+r+','+L.map(p=>p[0].toFixed(5)+','+p[1].toFixed(5)).join(',')+')');
const sel=[];for(const A of ar(220)){sel.push('way["building"]'+A+';');sel.push('way["highway"~"^(primary|secondary|tertiary|unclassified|residential|service|trunk|living_street|track)$"]'+A+';')}
for(const A of ar(400)){sel.push('way["natural"="water"]'+A+';');sel.push('way["landuse"~"^(forest|grass|meadow|recreation_ground)$"]'+A+';');sel.push('way["leisure"~"^(park|pitch|golf_course)$"]'+A+';')}
const q='[out:json][timeout:180][maxsize:200000000];('+sel.join('')+');out geom qt;';
// quick test that the server answers at all
try{const t=await J('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent('[out:json];way["building"](25.570,91.880,25.575,91.888);out count;')},2);say('test count: '+JSON.stringify(t.elements&&t.elements[0]&&t.elements[0].tags))}catch(e){say('test failed '+e.message)}
let os=null;for(const host of['https://overpass-api.de/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass.kumi.systems/api/interpreter']){try{os=await J(host,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)},2);say('overpass from '+host+': '+(os.elements||[]).length+' elements '+(os.remark||''));if((os.elements||[]).length)break}catch(e){say('overpass failed '+host)}}
const B=[],S=[],A=[];
if(os)for(const el of os.elements||[]){const g=(el.geometry||[]).map(p=>[r5(p.lat),r5(p.lon)]);if(g.length<2)continue;const t=el.tags||{};
 if(t.building){const lv=parseFloat(t['building:levels'])||0,hh=parseFloat(t.height)||0;B.push({k:t.building,l:lv,h:hh,n:t.name||t.shop||t.amenity||'',r:t['roof:shape']||'',c:t['building:colour']||'',g})}
 else if(t.highway)S.push({k:t.highway,n:t.name||'',g});
 else A.push({k:t.natural||t.landuse||t.leisure,g})}
out.buildings=B;out.streets=S;out.areas=A;say(`buildings ${B.length}, streets ${S.length}, areas ${A.length}`);
fs.mkdirSync('data',{recursive:true});fs.writeFileSync('data/rally-shillong.json',JSON.stringify(out));fs.writeFileSync('data/rally-shillong.log',log.join('\n'));
say('size '+fs.statSync('data/rally-shillong.json').size);
}catch(e){say('ERROR '+(e&&e.stack||e));fs.mkdirSync('data',{recursive:true});fs.writeFileSync('data/rally-shillong.log',log.join('\n'));process.exit(1)}
