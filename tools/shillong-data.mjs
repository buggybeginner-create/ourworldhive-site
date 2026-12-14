// Downloads real Shillong data for Rally 3D: road routes (OSRM), land height grid (Open-Meteo),
// buildings and nearby streets (OpenStreetMap via Overpass). Writes data/rally-shillong.json.
import fs from 'fs';
const ROUTES=[
 {id:'peak',name:'Police Bazar To Shillong Peak',a:[25.5768,91.8830],b:[25.5440,91.8715]},
 {id:'mawlai',name:'Laitumkhrah To Mawlai',a:[25.5695,91.8960],b:[25.5935,91.8805]}];
const log=[];const say=m=>{console.log(m);log.push(m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function J(url,opt,tries=4){for(let t=0;t<tries;t++){try{const r=await fetch(url,opt);if(!r.ok)throw new Error('HTTP '+r.status+' '+(await r.text()).slice(0,200));return await r.json()}catch(e){say('retry '+t+' '+url.slice(0,80)+' '+e.message);await sleep(4000*(t+1))}}throw new Error('failed '+url.slice(0,100))}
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
// land height grid, about 45 m apart (the height data itself is about 30-90 m)
const dLat=.0004,dLon=.00045,ny=Math.ceil((b-a)/dLat)+1,nx=Math.ceil((d-c)/dLon)+1;say(`grid ${nx} x ${ny} = ${nx*ny} points`);
const pts=[];for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)pts.push([a+y*dLat,c+x*dLon]);
const H=[];for(let i=0;i<pts.length;i+=100){const part=pts.slice(i,i+100);
 const e=await J('https://api.open-meteo.com/v1/elevation?latitude='+part.map(p=>p[0].toFixed(5)).join(',')+'&longitude='+part.map(p=>p[1].toFixed(5)).join(','));
 H.push(...e.elevation.map(v=>Math.round(v*10)/10));if((i/100)%10===0)say('height '+i+'/'+pts.length);await sleep(250)}
out.grid={lat0:r5(a),lon0:r5(c),dLat,dLon,nx,ny,h:H};
// buildings and streets from OpenStreetMap
const bb=`${a.toFixed(5)},${c.toFixed(5)},${b.toFixed(5)},${d.toFixed(5)}`;
const q=`[out:json][timeout:120];(way["building"](${bb});way["highway"~"^(primary|secondary|tertiary|unclassified|residential|service|trunk|living_street|footway|steps|track)$"](${bb});way["natural"="water"](${bb});way["landuse"~"^(forest|grass|meadow|recreation_ground)$"](${bb});way["leisure"~"^(park|pitch|golf_course)$"](${bb}););out geom qt;`;
let os=null;for(const host of['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter']){try{os=await J(host,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)},2);say('overpass ok from '+host);break}catch(e){say('overpass failed '+host)}}
const B=[],S=[],A=[];
if(os)for(const el of os.elements||[]){const g=(el.geometry||[]).map(p=>[r5(p.lat),r5(p.lon)]);if(g.length<2)continue;const t=el.tags||{};
 if(t.building){const lv=parseFloat(t['building:levels'])||0,hh=parseFloat(t.height)||0;B.push({k:t.building,l:lv,h:hh,n:t.name||t.shop||t.amenity||'',r:t['roof:shape']||'',c:t['building:colour']||'',g})}
 else if(t.highway)S.push({k:t.highway,n:t.name||'',g});
 else A.push({k:t.natural||t.landuse||t.leisure,g})}
out.buildings=B;out.streets=S;out.areas=A;say(`buildings ${B.length}, streets ${S.length}, areas ${A.length}`);
fs.mkdirSync('data',{recursive:true});fs.writeFileSync('data/rally-shillong.json',JSON.stringify(out));fs.writeFileSync('data/rally-shillong.log',log.join('\n'));
say('size '+fs.statSync('data/rally-shillong.json').size);
}catch(e){say('ERROR '+(e&&e.stack||e));fs.mkdirSync('data',{recursive:true});fs.writeFileSync('data/rally-shillong.log',log.join('\n'));process.exit(1)}
