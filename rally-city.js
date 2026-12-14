/* Rally 3D: real Shillong stages from map data (data/rally-shillong.json).
   Turns map data into local metres: road line, smooth land heights, buildings, streets, and extra houses
   where the map has none. No graphics here. Copyright DUKEKRRISH. All rights reserved. */
import {rng} from './rally-core.js?v=2026-12-14.2';

export const REAL=[
 {id:'city',name:'Shillong City',sub:'Real Map · Laitumkhrah To Mawlai',route:'mawlai',from:0,to:6200,seed:61,hw:3.7,grade:.17,mu:1.22,asphalt:1,forest:.32,mix:[6,2,1.2,.8,.6,.2,.1],curv:1,hills:0},
 {id:'peak',name:'Shillong Peak',sub:'Real Map · NH6 Climb To The Peak',route:'peak',from:-6400,to:0,seed:67,hw:3.9,grade:.16,mu:1.22,asphalt:1,forest:.55,mix:[7,1.5,2,.5,.8,.2,.15],curv:1,hills:0}];

let DATA=null;
export async function loadCity(url){if(DATA)return DATA;const r=await fetch(url);if(!r.ok)throw new Error('map data '+r.status);DATA=await r.json();return DATA}
export function setCityData(d){DATA=d}

/* map position to local metres: x east, z south (so north is -z) */
function proj(lat0,lon0){const kx=111320*Math.cos(lat0*Math.PI/180),kz=110540;return{f:(la,lo)=>[(lo-lon0)*kx,-(la-lat0)*kz],b:(x,z)=>[lat0-z/kz,lon0+x/kx]}}
const inPoly=(x,z,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const area=P=>{let s=0;for(let i=0,j=P.length-1;i<P.length;j=i++)s+=(P[j][0]+P[i][0])*(P[j][1]-P[i][1]);return Math.abs(s/2)};

/* the stage settings for buildStage (route, real land, tree mask) and the city parts for drawing */
export function prepare(R0){const D=DATA,rt=D.routes.find(r=>r.id===R0.route);
 // cut the wanted part of the road
 const all=rt.pts;let cum=[0];for(let i=1;i<all.length;i++){const a=all[i-1],b=all[i];cum.push(cum[i-1]+Math.hypot((b[0]-a[0])*110540,(b[1]-a[1])*100500))}
 const tot=cum[cum.length-1],s0=R0.from<0?Math.max(0,tot+R0.from):R0.from,s1=R0.to<=0?tot+R0.to:Math.min(tot,R0.to);
 const part=all.filter((p,i)=>cum[i]>=s0-1&&cum[i]<=s1+1);
 const P=proj(part[0][0],part[0][1]),route=part.map(p=>P.f(p[0],p[1]));
 // land heights: decode, smooth twice, metres above the start of the road
 const g=D.grid,bin=typeof atob==='function'?Uint8Array.from(atob(g.dm),ch=>ch.charCodeAt(0)):Uint8Array.from(Buffer.from(g.dm,'base64')),I16=new Int16Array(bin.buffer,bin.byteOffset,bin.byteLength/2);
 let Hm=Float32Array.from(I16,v=>v/10);const nx=g.nx,ny=g.ny;
 for(let pass=0;pass<3;pass++){const o=new Float32Array(Hm.length);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){let s=0,c=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const X=x+a,Y=y+b;if(X<0||Y<0||X>=nx||Y>=ny)continue;const w=(a?1:2)*(b?1:2);s+=Hm[Y*nx+X]*w;c+=w}o[y*nx+x]=s/c}Hm=o}
 const dem=(la,lo)=>{let fx=(lo-g.lon0)/g.dLon,fy=(la-g.lat0)/g.dLat;fx=Math.max(0,Math.min(nx-1.001,fx));fy=Math.max(0,Math.min(ny-1.001,fy));const i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,k=j*nx+i;
  return Hm[k]*(1-u)*(1-v)+Hm[k+1]*u*(1-v)+Hm[k+nx]*(1-u)*v+Hm[k+nx+1]*u*v};
 const h0=dem(part[0][0],part[0][1]);const base=(x,z)=>{const q=P.b(x,z);return dem(q[0],q[1])-h0};
 // buildings from the map, and streets
 const near=(x,z,lim)=>{for(let i=0;i<route.length;i+=3){if(Math.abs(route[i][0]-x)<lim&&Math.abs(route[i][1]-z)<lim&&Math.hypot(route[i][0]-x,route[i][1]-z)<lim)return true}return false};
 const B=[];for(const b of D.buildings){const poly=b.g.map(p=>P.f(p[0],p[1]));if(poly.length>3&&Math.hypot(poly[0][0]-poly[poly.length-1][0],poly[0][1]-poly[poly.length-1][1])<.5)poly.pop();if(poly.length<3)continue;
  const cx=poly.reduce((s,p)=>s+p[0],0)/poly.length,cz=poly.reduce((s,p)=>s+p[1],0)/poly.length;if(!near(cx,cz,260))continue;
  const ar=area(poly);if(ar<12)continue;const lv=b.l||(b.h?Math.round(b.h/3.1):0);B.push({poly,cx,cz,ar,lv,k:b.k,n:b.n,osm:1})}
 const ST=[];for(const s of D.streets){const L=s.g.map(p=>P.f(p[0],p[1]));let ok=false;for(const p of L)if(near(p[0],p[1],240)){ok=true;break}if(ok)ST.push({k:s.k,n:s.n,L})}
 const AR=[];for(const a of D.areas){const poly=a.g.map(p=>P.f(p[0],p[1]));AR.push({k:a.k,poly})}
 const S=Object.assign({},R0,{route,base,len:s1-s0,proj:P});
 return{S,B,ST,AR}}

/* after the stage is built: block out roads, streets and buildings, add houses where the map has none, and make the walls */
export function cityFill(st,city){const r=rng(st.S.seed*13+5),C=2,GW=st.GW,GH=st.GH,occ=new Uint8Array(GW*GH),HW=st.HW;
 const idx=(x,z)=>{const i=Math.round((x-st.x0)/C),j=Math.round((z-st.z0)/C);return i<0||j<0||i>=GW||j>=GH?-1:j*GW+i};
 const mark=(x,z,v)=>{const k=idx(x,z);if(k>=0&&occ[k]<v)occ[k]=v};
 // 1 = street, 2 = building
 const widths={trunk:4,primary:4,secondary:3.6,tertiary:3.3,unclassified:2.8,residential:2.6,living_street:2.4,service:2,track:1.8};
 for(const s of city.ST){const w=(widths[s.k]||2.4)+1;for(let i=1;i<s.L.length;i++){const a=s.L[i-1],b=s.L[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/1.5);for(let t=0;t<=n;t++){const x=a[0]+(b[0]-a[0])*t/n,z=a[1]+(b[1]-a[1])*t/n;for(let o=-w;o<=w;o+=1.5){const nx=-(b[1]-a[1])/d,nz=(b[0]-a[0])/d;mark(x+nx*o,z+nz*o,1)}}}}
 const fillPoly=(P,v)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of P){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}for(let z=c-1;z<=d+1;z+=1)for(let x=a-1;x<=b+1;x+=1)if(inPoly(x,z,P))mark(x,z,v)};
 const keep=[];for(const b of city.B){let bad=false;for(const p of b.poly)if(st.dAt(p[0],p[1])<HW+1.4){bad=true;break}if(bad)continue;fillPoly(b.poly,2);keep.push(b)}
 const free=(x,z)=>{const k=idx(x,z);return k>=0&&occ[k]===0&&st.dAt(x,z)>HW+2.2};
 // town or open country: count the streets near each point of the road
 const sk=new Map(),sc=(x,z)=>Math.floor(x/60)+','+Math.floor(z/60);for(const s of city.ST){if(s.k==='track')continue;for(let i=1;i<s.L.length;i++){const a=s.L[i-1],b=s.L[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),k=sc((a[0]+b[0])/2,(a[1]+b[1])/2);sk.set(k,(sk.get(k)||0)+d)}}
 for(const b of city.B){const k=sc(b.cx,b.cz);sk.set(k,(sk.get(k)||0)+60)}
 const town=(x,z)=>{let n=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)n+=sk.get((Math.floor(x/60)+a)+','+(Math.floor(z/60)+b))||0;return Math.max(0,Math.min(1,(n-250)/700))};
 st.town=new Float32Array(st.n);for(let i=0;i<st.n;i++)st.town[i]=town(st.X[i],st.Z[i]);
 // extra houses along the road and the streets, facing the road (hill towns are built like this)
 const add=(x,z,yaw,w,dpt,urb)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=[[-w/2,0],[w/2,0],[w/2,dpt],[-w/2,dpt]].map(q=>[x+q[0]*c+q[1]*s,z-q[0]*s+q[1]*c]);
  for(const p of P)if(!free(p[0],p[1]))return false;if(!free(x+(P[2][0]-x)*.5,z+(P[2][1]-z)*.5))return false;
  // not too steep under the house
  let hmn=1e9,hmx=-1e9;for(const p of P){const h=st.hAt(p[0],p[1]);hmn=Math.min(hmn,h);hmx=Math.max(hmx,h)}if(hmx-hmn>7)return false;
  fillPoly(P,2);keep.push({poly:P,cx:x,cz:z,ar:w*dpt,lv:0,k:urb>.6?'commercial':'house',gen:1});return true};
 for(let i=6;i<st.n-6;i+=2){const tw=st.town[i];if(tw<.18)continue;for(const sd of[-1,1]){if(r()>tw*.85)continue;const rx=-st.DZ[i]*sd,rz=st.DX[i]*sd,off=HW+2.6+r()*2.2,yaw=Math.atan2(st.DX[i],st.DZ[i]);
  const w=6+r()*6,dp=7+r()*6;add(st.X[i]+rx*off,st.Z[i]+rz*off,sd>0?yaw+Math.PI/2:yaw-Math.PI/2,w,dp,tw);
  if(tw>.5&&r()<.6){const o2=off+dp+2+r()*4;add(st.X[i]+rx*o2,st.Z[i]+rz*o2,sd>0?yaw+Math.PI/2:yaw-Math.PI/2,5+r()*5,6+r()*5,tw)}}}
 for(const s of city.ST){if(s.k==='service'||s.k==='track')continue;const w0=(widths[s.k]||2.4)+2.2;for(let i=1;i<s.L.length;i++){const a=s.L[i-1],b=s.L[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<4)continue;const ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d,yaw=Math.atan2(ux,uz);
   for(let t=3;t<d-3;t+=9+r()*7){const x=a[0]+ux*t,z=a[1]+uz*t;if(st.dAt(x,z)>260||town(x,z)<.3)continue;for(const sd of[-1,1]){if(r()<.25)continue;const nx=-uz*sd,nz=ux*sd,off=w0+.5+r()*1.5;add(x+nx*off,z+nz*off,sd>0?yaw-Math.PI/2:yaw+Math.PI/2,5+r()*5,6+r()*5,town(x,z))}}}}
 // walls the car can hit (only near the road)
 for(const b of keep){if(st.dAt(b.cx,b.cz)>40)continue;const P=b.poly;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];st.addWall(a[0],a[1],c[0],c[1])}}
 st.occ=occ;st.occAt=(x,z)=>{const k=idx(x,z);return k<0?0:occ[k]};
 return keep}
