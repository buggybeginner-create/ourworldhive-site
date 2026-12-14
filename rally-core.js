/* Rally 3D core: stage (road + terrain heightfield) and car physics. No graphics here.
   Copyright DUKEKRRISH. All rights reserved. */

/* ---------- seeded random and smooth noise ---------- */
export function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
export function makeNoise(seed){const r=rng(seed),p=new Uint8Array(512);for(let i=0;i<256;i++)p[i]=i;for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1)),t=p[i];p[i]=p[j];p[j]=t}for(let i=0;i<256;i++)p[i+256]=p[i];
 const g=[[1,1],[-1,1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]],F=.5*(Math.sqrt(3)-1),G=(3-Math.sqrt(3))/6;
 function n2(x,y){const s=(x+y)*F,i=Math.floor(x+s),j=Math.floor(y+s),t=(i+j)*G,x0=x-(i-t),y0=y-(j-t),i1=x0>y0?1:0,j1=1-i1,x1=x0-i1+G,y1=y0-j1+G,x2=x0-1+2*G,y2=y0-1+2*G,ii=i&255,jj=j&255;
  const c=(a,b,xx,yy)=>{let q=.5-xx*xx-yy*yy;if(q<0)return 0;q*=q;const v=g[p[a+p[b]]&7];return q*q*(v[0]*xx+v[1]*yy)};return 70*(c(ii,jj,x0,y0)+c(ii+i1,jj+j1,x1,y1)+c(ii+1,jj+1,x2,y2))}
 function fbm(x,y,o){let a=1,f=1,s=0,m=0;for(let k=0;k<o;k++){s+=a*n2(x*f,y*f);m+=a;a*=.5;f*=2.02}return s/m}
 return{n2,fbm}}
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};

/* ---------- the stage ---------- */
export const STAGES=[
 {id:'pine',name:'Pine Ridge',sub:'Fast Forest Gravel',seed:11,len:2600,hills:38,curv:1,forest:.62,mix:[6,1,3,.6,1,.3,.25]},
 {id:'umiam',name:'Umiam Hills',sub:'Lake Views, Long Jumps',seed:29,len:3000,hills:60,curv:.85,forest:.5,lake:1,mix:[2,4,1,2.2,1.4,.8,.2]},
 {id:'sohra',name:'Sohra Switchbacks',sub:'Tight Turns, Grassy Cliffs',seed:47,len:2800,hills:85,curv:1.3,forest:.3,mix:[1.5,2,.5,1.2,1.6,1.6,.5]}];
// tree kinds: 0 pine, 1 broadleaf, 2 tall Khasi pine, 3 bamboo clump, 4 rhododendron, 5 tree fern, 6 dead tree (7 = bush, no collision)
export const TREE_R=[.42,.45,.36,.85,.4,.28,.32,0];

export function buildStage(S){
 const N=makeNoise(S.seed),R=rng(S.seed*7+3),STEP=2,HW=S.hw||4.2;
 // the land: real heights for real places, otherwise smooth noise hills
 const base=S.base||((x,z)=>S.hills*N.fbm(x/430,z/430,4)+S.hills*.18*N.fbm(x/110+7,z/110,3)+x*.02);
 // road centre line: smooth curvature made from a few sine waves; try seeds until it does not cross itself
 let P=null;
 // a real road: points every 2 m along the given line
 if(S.route){const L0=S.route,out=[L0[0].slice()];let need=STEP;for(let i=1;i<L0.length;i++){const a=L0[i-1],b=L0[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);let pos=0;while(d-pos>=need){pos+=need;const f=pos/d;out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);need=STEP}need-=d-pos}
  // smooth sharp kinks from the map data a little
  for(let pass=0;pass<3;pass++)for(let i=1;i<out.length-1;i++){out[i][0]=(out[i-1][0]+out[i][0]*2+out[i+1][0])/4;out[i][1]=(out[i-1][1]+out[i][1]*2+out[i+1][1])/4}P=out}
 for(let tr=0;tr<300&&!P;tr++){const cf=S.curv*Math.max(.55,1-tr/300),a=R()*6.28,b=R()*6.28,c=R()*6.28,k1=(.014+R()*.006)*cf,k2=(.009+R()*.006)*cf,k3=.005*cf,w1=80+R()*40,w2=32+R()*14,w3=15+R()*5;
  const pts=[];let x=0,z=0,hd=R()*6.28;const n=Math.round(S.len/STEP);
  for(let i=0;i<=n;i++){const s=i*STEP;pts.push([x,z]);const k=k1*Math.sin(s/w1+a)+k2*Math.sin(s/w2+b)+k3*Math.sin(s/w3+c);hd+=Math.max(-.045,Math.min(.045,k))*STEP*(s<40?0:1);x+=Math.sin(hd)*STEP;z+=Math.cos(hd)*STEP}
  // self crossing check: points far apart along the road must stay 45 m apart
  let ok=true;const cell=new Map(),key=(x,z)=>Math.floor(x/45)+','+Math.floor(z/45);
  for(let i=0;i<pts.length&&ok;i+=2){const [x0,z0]=pts[i],cx=Math.floor(x0/45),cz=Math.floor(z0/45);
   for(let u=-1;u<=1&&ok;u++)for(let v=-1;v<=1&&ok;v++){const L=cell.get((cx+u)+','+(cz+v));if(L)for(const j of L){if(i-j>40&&Math.hypot(pts[j][0]-x0,pts[j][1]-z0)<45){ok=false;break}}}
   const k=key(x0,z0);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(i)}
  if(ok)P=pts}
 const n=P.length,X=new Float32Array(n),Z=new Float32Array(n),Y=new Float32Array(n),DX=new Float32Array(n),DZ=new Float32Array(n);
 for(let i=0;i<n;i++){X[i]=P[i][0];Z[i]=P[i][1]}
 for(let i=0;i<n;i++){const a=Math.max(0,i-2),b=Math.min(n-1,i+2),dx=X[b]-X[a],dz=Z[b]-Z[a],l=Math.hypot(dx,dz)||1;DX[i]=dx/l;DZ[i]=dz/l}
 // road height: the land under it, smoothed, and never steeper than 11 %
 for(let i=0;i<n;i++)Y[i]=base(X[i],Z[i]);
 for(let pass=0;pass<4;pass++){const q=Y.slice();const W=18;for(let i=0;i<n;i++){let s=0,c=0;for(let k=-W;k<=W;k++){const j=i+k;if(j>=0&&j<n){s+=q[j];c++}}Y[i]=s/c}}
 for(let it=0;it<3;it++){const gr=(S.grade||.11)*STEP;for(let i=1;i<n;i++)Y[i]=Math.max(Y[i-1]-gr,Math.min(Y[i-1]+gr,Y[i]));for(let i=n-2;i>=0;i--)Y[i]=Math.max(Y[i+1]-gr,Math.min(Y[i+1]+gr,Y[i]))}
 // small crests for jumps on the hilly stages
 if(S.hills>50&&!S.route)for(let c=0;c<5;c++){const ci=Math.floor(n*(.15+.17*c)),hgt=.9+R()*.6;for(let k=-14;k<=14;k++){const j=ci+k;if(j>0&&j<n)Y[j]+=hgt*Math.cos(k/14*Math.PI/2)**2}}
 // heightfield grid, 2 m cells, over the road area plus a wide margin
 let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;for(let i=0;i<n;i++){mnx=Math.min(mnx,X[i]);mxx=Math.max(mxx,X[i]);mnz=Math.min(mnz,Z[i]);mxz=Math.max(mxz,Z[i])}
 const M=S.route?170:230,C=2,x0=Math.floor((mnx-M)/64)*64,z0=Math.floor((mnz-M)/64)*64,GW=Math.ceil((mxx+M-x0)/64)*32+1,GH=Math.ceil((mxz+M-z0)/64)*32+1;
 const H=new Float32Array(GW*GH),D=new Float32Array(GW*GH).fill(999);let RY=new Float32Array(GW*GH);
 // distance to the road and road height at the nearest point (stamped from every road point)
 const RAD=70,rc=Math.ceil(RAD/C);
 for(let i=0;i<n;i++){const gx=Math.round((X[i]-x0)/C),gz=Math.round((Z[i]-z0)/C);
  for(let v=-rc;v<=rc;v++){const zz=gz+v;if(zz<0||zz>=GH)continue;for(let u=-rc;u<=rc;u++){const xx=gx+u;if(xx<0||xx>=GW)continue;const k=zz*GW+xx,px=x0+xx*C,pz=z0+zz*C;
   // distance to the segment i..i+1 (smoother than to the point)
   const j=Math.min(n-1,i+1);let sx=X[j]-X[i],sz=Z[j]-Z[i],l2=sx*sx+sz*sz||1,t=Math.max(0,Math.min(1,((px-X[i])*sx+(pz-Z[i])*sz)/l2)),dx=px-(X[i]+sx*t),dz=pz-(Z[i]+sz*t),d=Math.hypot(dx,dz);
   if(d<D[k]){D[k]=d;RY[k]=Y[i]+(Y[j]-Y[i])*t}}}}
 for(let zz=0;zz<GH;zz++)for(let xx=0;xx<GW;xx++){const k=zz*GW+xx,px=x0+xx*C,pz=z0+zz*C,hb=base(px,pz),d=D[k];
  if(d>=RAD){H[k]=hb;continue}const ry=RY[k],dh=hb-ry,wid=Math.min(46,Math.max(dh>0?5:7,Math.abs(dh)*(dh>0?1.05:1.5))),w=sstep(HW+1.2,HW+1.2+wid,d);
  // a shallow ditch beside the road
  const ditch=d>HW+.8&&d<HW+4.4?-.2*Math.sin((d-HW-.8)/3.6*Math.PI):0;
  H[k]=ry+dh*w+ditch*(1-w)}
 // terrain height with the same triangles as the mesh
 function hAt(x,z){let fx=(x-x0)/C,fz=(z-z0)/C;if(fx<0)fx=0;if(fz<0)fz=0;if(fx>GW-1.001)fx=GW-1.001;if(fz>GH-1.001)fz=GH-1.001;const i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,k=j*GW+i,a=H[k],b=H[k+1],c=H[k+GW],d=H[k+GW+1];
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
 function nAt(x,z,o){let fx=(x-x0)/C,fz=(z-z0)/C;fx=Math.max(0,Math.min(GW-1.001,fx));fz=Math.max(0,Math.min(GH-1.001,fz));const i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,k=j*GW+i,a=H[k],b=H[k+1],c=H[k+GW],d=H[k+GW+1];
  let gx,gz;if(u+v<=1){gx=(b-a)/C;gz=(c-a)/C}else{gx=(d-c)/C;gz=(d-b)/C}const l=Math.hypot(gx,1,gz);o=o||[0,0,0];o[0]=-gx/l;o[1]=1/l;o[2]=-gz/l;return o}
 function dAt(x,z){let fx=(x-x0)/C,fz=(z-z0)/C;fx=Math.max(0,Math.min(GW-1.001,fx));fz=Math.max(0,Math.min(GH-1.001,fz));const i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,k=j*GW+i;
  return D[k]*(1-u)*(1-v)+D[k+1]*u*(1-v)+D[k+GW]*(1-u)*v+D[k+GW+1]*u*v}
 // road distance along it
 const L=(n-1)*STEP;
 // scenery: trees, rocks (positions only; drawing is done by the page)
 const mix=S.mix||[1,.3],mixT=mix.reduce((a,b)=>a+b,0);
 // a lake in the low ground (always below the road)
 let WL=null;if(S.lake){let mnY=1e9;for(let i=0;i<n;i++)mnY=Math.min(mnY,Y[i]);const hs=Array.from(H).sort((a,b)=>a-b);WL=Math.min(mnY-3,hs[Math.floor(hs.length*.2)])}
 const trees=[],rocks=[],tcell=new Map(),tk=(x,z)=>Math.floor(x/8)*100003+Math.floor(z/8);
 const addT=(o)=>{const k=tk(o.x,o.z);if(!tcell.has(k))tcell.set(k,[]);tcell.get(k).push(o)};
 for(let zz=1;zz<GH-1;zz+=3)for(let xx=1;xx<GW-1;xx+=3){const px=x0+xx*C+(R()-.5)*5,pz=z0+zz*C+(R()-.5)*5,d=dAt(px,pz);if(d<HW+4.5)continue;
  const forest=N.fbm(px/160+31,pz/160,3),near=d<40?1:.55,nn=nAt(px,pz),hy=hAt(px,pz);if(nn[1]<.8||(WL!=null&&hy<WL+.8)||(S.route&&d>900&&R()<.8)||(S.mask&&S.mask(px,pz)))continue;
  if(R()<(forest>-.05?(S.forest||.62):.1)*near){let u=R()*mixT,k=0;while(k<mix.length-1&&u>mix[k]){u-=mix[k];k++}const t={x:px,z:pz,y:hy,s:.8+R()*.75,k,r:R()*6.28,c:R()};trees.push(t);if(d<60)addT(t)}
  else if(d<26&&R()<.16){trees.push({x:px,z:pz,y:hy,s:.6+R()*.8,k:7,r:R()*6.28,c:R()})}
  else if(d<16&&R()<.05){const o={x:px,z:pz,y:hAt(px,pz),s:.5+R()*1.1,r:R()*6.28,rock:1};rocks.push(o);if(o.s>.8)addT(o)}}
 // checkpoints
 const cps=[];for(let k=1;k<=8;k++)cps.push(L*k/9);
 // walls (buildings): straight segments the car can hit
 const wcell=new Map(),wk=(x,z)=>Math.floor(x/10)*100003+Math.floor(z/10);
 function addWall(ax,az,bx,bz){const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/5)),seen=new Set(),w=[ax,az,bx,bz];for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,k=wk(x,z);if(seen.has(k))continue;seen.add(k);if(!wcell.has(k))wcell.set(k,[]);wcell.get(k).push(w)}}
 return{wcell,wk,addWall,WL,base,S,n,STEP,HW,X,Y,Z,DX,DZ,L,x0,z0,C,GW,GH,H,D,hAt,nAt,dAt,trees,rocks,tcell,tk,cps,noise:N}}

/* nearest road index near a guess (walk along the road) */
export function track(st,x,z,i0){let b=i0|0,bd=1e9;const a=Math.max(0,b-40),e=Math.min(st.n-1,b+60);for(let i=a;i<=e;i++){const d=(st.X[i]-x)**2+(st.Z[i]-z)**2;if(d<bd){bd=d;b=i}}return b}

/* ---------- car physics: rigid body with 4 ray-cast wheels (suspension + tyre slip) ---------- */
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
function rot(q,v){const[x,y,z,w]=q,ix=w*v[0]+y*v[2]-z*v[1],iy=w*v[1]+z*v[0]-x*v[2],iz=w*v[2]+x*v[1]-y*v[0],iw=-x*v[0]-y*v[1]-z*v[2];return[ix*w+iw*-x+iy*-z-iz*-y,iy*w+iw*-y+iz*-x-ix*-z,iz*w+iw*-z+ix*-y-iy*-x]}
const irot=(q,v)=>rot([-q[0],-q[1],-q[2],q[3]],v);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};

export function makeCar(st,i0){
 const c={m:1230,I:[1900,2150,560],p:[0,0,0],q:[0,0,0,1],v:[0,0,0],w:[0,0,0],
  // wheels: x left +, z forward +; y relative to the centre of mass
  wh:[[.79,-.12,1.27,1],[-.79,-.12,1.27,1],[.8,-.12,-1.25,0],[-.8,-.12,-1.25,0]],rest:.36,rad:.34,k:30000,cb:2300,cr:3400,
  comp:[0,0,0,0],touch:[0,0,0,0],slip:[0,0,0,0],spin:[0,0,0,0],wy:[0,0,0,0],steer:0,
  thr:0,brk:0,hb:0,inS:0,gear:1,rpm:900,shift:0,surf:[0,0,0,0],hits:0,hit:0,dmg:0,dz:[0,0,0,0],ev:[],air:0,ii:i0||10,rev:0};
 placeOnRoad(c,st,i0||10);return c}
export function placeOnRoad(c,st,i){i=Math.max(2,Math.min(st.n-3,i|0));const x=st.X[i],z=st.Z[i],yaw=Math.atan2(st.DX[i],st.DZ[i]);
 c.p=[x,st.hAt(x,z)+.7,z];c.q=[0,Math.sin(yaw/2),0,Math.cos(yaw/2)];c.v=[0,0,0];c.w=[0,0,0];c.comp=[0,0,0,0];c.ii=i;c.air=0}

const GR=[0,9.5,16.5,24,32,41,52]; // top speed of each gear (m/s), for the sound and the dial
export function stepCar(c,st,dt,inp){
 const m=c.m,up=rot(c.q,[0,1,0]),fw=rot(c.q,[0,0,1]),rt=rot(c.q,[-1,0,0]),sp=Math.hypot(c.v[0],c.v[1],c.v[2]),vf=dot(c.v,fw);
 // driver input: smooth steering, less lock at speed, a little automatic counter-steer in a slide
 // steering gets slower and gentler as speed rises, like a real rack
 const avf=Math.max(0,vf),maxS=.15+.42/(1+avf/9.5),sr=(Math.abs(inp.steer)>Math.abs(c.inS)?5.2:7.5)/(1+avf/28);c.inS+=(inp.steer-c.inS)*Math.min(1,dt*sr);
 const vr=dot(c.v,rt),beta=sp>6?Math.atan2(vr,Math.abs(vf)+.1):0;let steer=c.inS*maxS+(c.dz[2]-c.dz[3])*.0009;const ovr=(c.slip[2]+c.slip[3])-(c.slip[0]+c.slip[1]);if(sp>6&&Math.abs(beta)>.06&&ovr>1.5)steer+=Math.min(1,(ovr-1.5)/4)*Math.max(-.2,Math.min(.2,beta*.45*(inp.assist??1)));c.steer=steer;
 // throttle is automatic; brake; reverse when stopped with brake held
 if(inp.brake&&vf<1.2&&(inp.gas??1)>0){c.rev=Math.min(1,c.rev+dt*1.5)}else if(!inp.brake)c.rev=0;
 // automatic throttle lifts a little when you steer hard at speed (pedal mode: you control it)
 const lift=inp.pedal?1:1-.55*Math.min(1,Math.abs(c.inS))*Math.min(1,Math.max(0,(vf-8)/14));
 const rev=c.rev>.6;c.thr=rev?(vf<-6?0:-.6):inp.brake?0:(inp.gas??1)*lift;c.brk=inp.brake&&!rev?1:0;c.hb=inp.hb?1:0;
 // gearbox (only sound and dial; force comes from a power curve)
 const av=Math.abs(vf);if(c.shift>0)c.shift-=dt;
 if(c.gear<6&&av>GR[c.gear]*.97){c.gear++;c.shift=.16}else if(c.gear>1&&av<GR[c.gear-1]*.62){c.gear--;c.shift=.1}
 const lo=GR[c.gear-1]*.62,hi=GR[c.gear];c.rpm=Math.max(950,Math.min(7600,(c.gear===1?1500:2900)+(av-lo*(c.gear>1))/(hi-lo*(c.gear>1))*4700*(c.gear===1?1.25:1)));
 // automatic throttle with traction control: eases off when the rear tyres slide too much
 const rs=(c.slip[2]+c.slip[3])/2,tc=c.thr>0?Math.max(.25,1-Math.max(0,rs-(inp.hb?99:2.2))/4.5):1;c.tc=tc;
 const eng=1-Math.max(0,c.dmg-45)/110,P=118000*(inp.power??1)*eng,Fdrive=c.shift>0?0:Math.min(5400,P/Math.max(4,av))*c.thr*tc;
 const F=[0,-9.81*m,0],T=[0,0,0];
 const addF=(f,at)=>{F[0]+=f[0];F[1]+=f[1];F[2]+=f[2];const r=[at[0]-c.p[0],at[1]-c.p[1],at[2]-c.p[2]],t=cross(r,f);T[0]+=t[0];T[1]+=t[1];T[2]+=t[2]};
 const wet=inp.wet?.82:1;let inAir=1;
 for(let i=0;i<4;i++){const W=c.wh[i],front=W[3]===1,hp=rot(c.q,[W[0],W[1],W[2]]);hp[0]+=c.p[0];hp[1]+=c.p[1];hp[2]+=c.p[2];
  const dir=[-up[0],-up[1],-up[2]];c.touch[i]=0;c.slip[i]=0;
  if(dir[1]>-.35){c.comp[i]=0;continue}
  // ray to the ground
  let t=(hp[1]-st.hAt(hp[0],hp[2]))/-dir[1];for(let k=0;k<3;k++){const x=hp[0]+dir[0]*t,z=hp[2]+dir[2]*t,y=hp[1]+dir[1]*t;t+=(y-st.hAt(x,z))/-dir[1]}
  const len=t-c.rad;let comp=c.rest-len;c.wy[i]=-Math.min(c.rest,Math.max(-.02,len));
  if(comp<=0||t<-.5){c.comp[i]=0;continue}
  inAir=0;const cv=(comp-c.comp[i])/dt;c.comp[i]=comp;c.touch[i]=1;
  let Fs=c.k*comp+Math.max(-7000,Math.min(9000,(cv>0?c.cb:c.cr)*cv));if(comp>.24)Fs+=(comp-.24)*70000;Fs=Math.max(0,Math.min(16000,Fs));
  const cp=[hp[0]+dir[0]*t,hp[1]+dir[1]*t,hp[2]+dir[2]*t],n=st.nAt(cp[0],cp[2]);
  // wheel direction on the ground
  const a=front?steer:0,f0=[fw[0]*Math.cos(a)+rt[0]*Math.sin(a),fw[1]*Math.cos(a)+rt[1]*Math.sin(a),fw[2]*Math.cos(a)+rt[2]*Math.sin(a)],fn=dot(f0,n),wf=nrm([f0[0]-n[0]*fn,f0[1]-n[1]*fn,f0[2]-n[2]*fn]),ws=cross(wf,n);
  const r=[cp[0]-c.p[0],cp[1]-c.p[1],cp[2]-c.p[2]],wr=cross(c.w,r),vc=[c.v[0]+wr[0],c.v[1]+wr[1],c.v[2]+wr[2]],vl=dot(vc,wf),vs=dot(vc,ws);
  const road=st.dAt(cp[0],cp[2])<st.HW+.4;c.surf[i]=road?1:0;const steep=n[1]<.78?Math.max(.18,(n[1]-.5)/.28):1,mu=(road?(st.S.mu||1.12):.84)*wet*(front?1:.94)*steep,Fz=Math.min(Fs,11000),cap=mu*Fz;
  // forward force: engine (35 % front, 65 % rear), brakes, handbrake locks the rear
  let Fx=Fdrive*(front?.45:.55);
  if(c.brk){const bf=(front?8200:5200);Fx-=Math.sign(vl)*Math.min(bf,Math.abs(vl)*m*.25/dt)}
  const lock=c.hb&&!front;if(lock){Fx=-Math.sign(vl)*Math.min(cap*.85,Math.abs(vl)*m*.25/dt);}
  // side force: tyre slip curve (grip rises, peaks near 9 degrees, then falls off: that fall is the drift)
  const al=Math.atan2(vs,Math.max(Math.abs(vl),1.2));let Fy=-cap*Math.sin(1.4*Math.atan(8.5*al))*(lock?.55:1);
  if(Math.abs(vl)<3){const Fl=Math.max(-cap,Math.min(cap,-vs*Fz*1.2)),b=Math.abs(vl)/3;Fy=Fy*b+Fl*(1-b)}
  // friction circle
  const tot=Math.hypot(Fx,Fy),lim=cap*1.05;if(tot>lim){Fx*=lim/tot;Fy*=lim/tot}
  c.slip[i]=Math.abs(vs)+(lock?Math.abs(vl):0)+(Math.abs(Fdrive*(front?.45:.55))>cap*.95&&av<14?4:0);
  c.spin[i]+=vl/c.rad*dt;
  addF([up[0]*Fs,up[1]*Fs,up[2]*Fs],cp);
  // tyre forces act a little above the ground (roll influence), so the car leans but does not trip over
  const hc=dot([c.p[0]-cp[0],c.p[1]-cp[1],c.p[2]-cp[2]],up)*.78;addF([wf[0]*Fx+ws[0]*Fy,wf[1]*Fx+ws[1]*Fy,wf[2]*Fx+ws[2]*Fy],[cp[0]+up[0]*hc,cp[1]+up[1]*hc,cp[2]+up[2]*hc])}
 // anti-roll bars
 for(const pr of [[0,1,9000],[2,3,6500]]){const[aI,bI,kr]=pr;if(!c.touch[aI]||!c.touch[bI])continue;const d=(c.comp[aI]-c.comp[bI])*kr;
  const pa=rot(c.q,c.wh[aI].slice(0,3)),pb=rot(c.q,c.wh[bI].slice(0,3));addF([up[0]*d,up[1]*d,up[2]*d],[c.p[0]+pa[0],c.p[1]+pa[1],c.p[2]+pa[2]]);addF([-up[0]*d,-up[1]*d,-up[2]*d],[c.p[0]+pb[0],c.p[1]+pb[1],c.p[2]+pb[2]])}
 // leaving the ground off the road (banks, slopes): no big take-off, the car just skims over
 const offRoad=st.dAt(c.p[0],c.p[2])>st.HW+1.5;if(inAir&&c.air===0&&c.v[1]>(offRoad?2.2:6))c.v[1]=offRoad?2.2:6;
 c.air=inAir?c.air+dt:0;
 // rough grass and bushes slow the car down off the road
 const gn=st.nAt(c.p[0],c.p[2]);
 if(offRoad&&!inAir){const k=(.16+(1-gn[1])*1.4)*m;F[0]-=c.v[0]*k;F[2]-=c.v[2]*k;F[1]-=Math.max(0,c.v[1])*k}
 // in the air the car levels itself a little (like a driver using throttle and brake), so landings are cleaner
 {const lv=c.air>.08?2600:(c.touch.reduce((a,b)=>a+b,0)<=2?900:0);if(lv){const ax=cross(up,[0,1,0]);T[0]+=ax[0]*lv-c.w[0]*lv*.35;T[2]+=ax[2]*lv-c.w[2]*lv*.35}}
 // air drag and rolling
 const drag=.5*sp;F[0]-=c.v[0]*drag;F[1]-=c.v[1]*drag;F[2]-=c.v[2]*drag;
 // body against the ground: 8 corners of the body never go under the terrain
 c.hit=0;
 for(const cx of[-.88,.88])for(const cy of[-.4,.62])for(const cz of[-2.05,2.05]){const rl=rot(c.q,[cx,cy,cz]),pc=[c.p[0]+rl[0],c.p[1]+rl[1],c.p[2]+rl[2]],g=st.hAt(pc[0],pc[2]);if(pc[1]>=g)continue;
  const n=st.nAt(pc[0],pc[2]),pen=(g-pc[1])*n[1],wr=cross(c.w,rl),vc=[c.v[0]+wr[0],c.v[1]+wr[1],c.v[2]+wr[2]],vn=dot(vc,n);
  // soft, non-bouncy contact: pushes out and soaks up the hit instead of launching the car
  let fn=pen*55000+(vn<0?-vn*m*.22/(dt*8):0);fn=Math.min(fn,m*30);const vt=[vc[0]-n[0]*vn,vc[1]-n[1]*vn,vc[2]-n[2]*vn],vtl=Math.hypot(vt[0],vt[1],vt[2]),ff=Math.min(fn*.55,vtl*m*.6/dt*.125);
  const f=[n[0]*fn-(vtl>1e-4?vt[0]/vtl*ff:0),n[1]*fn-(vtl>1e-4?vt[1]/vtl*ff:0),n[2]*fn-(vtl>1e-4?vt[2]/vtl*ff:0)];addF(f,pc);if(vn<-3){if(-vn>c.hit){c.hit=-vn;c.hp=[cx,cy,cz]}}}
 // integrate (the ground can never throw the car up faster than about 3 g: no flying off banks)
 const vy0=c.v[1];c.v[0]+=F[0]/m*dt;c.v[1]+=F[1]/m*dt;c.v[2]+=F[2]/m*dt;if(c.v[1]>vy0+30*dt&&c.v[1]>1.5)c.v[1]=Math.max(vy0+30*dt,1.5);
 // a car cannot charge up a steep grass bank: it bogs down instead of flying off the top
 if(offRoad&&!inAir&&gn[1]<.85&&c.v[1]>4)c.v[1]=4;
 const wl=irot(c.q,c.w),tl=irot(c.q,T),Iw=[c.I[0]*wl[0],c.I[1]*wl[1],c.I[2]*wl[2]],gy=cross(wl,Iw),al=[(tl[0]-gy[0])/c.I[0],(tl[1]-gy[1])/c.I[1],(tl[2]-gy[2])/c.I[2]],aw=rot(c.q,al);
 c.w[0]+=aw[0]*dt;c.w[1]+=aw[1]*dt;c.w[2]+=aw[2]*dt;const ad=1-dt*(inAir?.15:.4);c.w[0]*=ad;c.w[1]*=ad;c.w[2]*=ad;
 c.p[0]+=c.v[0]*dt;c.p[1]+=c.v[1]*dt;c.p[2]+=c.v[2]*dt;
 const dq=qmul([c.w[0]*dt*.5,c.w[1]*dt*.5,c.w[2]*dt*.5,0],c.q);c.q=[c.q[0]+dq[0],c.q[1]+dq[1],c.q[2]+dq[2],c.q[3]+dq[3]];const ql=Math.hypot(...c.q);c.q=c.q.map(v=>v/ql);
 // trees and big rocks: round trunks
 const k0=st.tk(c.p[0],c.p[2]);
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=st.tcell.get(k0+a*100003+b);if(!L)continue;for(const o of L){const tr=o.rock?o.s*.9:TREE_R[o.k]*o.s;if(!tr)continue;
  for(const oz of[-1.45,0,1.45]){const cx=c.p[0]+fw[0]*oz,cz=c.p[2]+fw[2]*oz,dx=cx-o.x,dz=cz-o.z,d=Math.hypot(dx,dz),mn=tr+.92;if(d>=mn||d<1e-3)continue;
   const nx=dx/d,nz=dz/d,pen=mn-d,vn=c.v[0]*nx+c.v[2]*nz;c.p[0]+=nx*pen;c.p[2]+=nz*pen;if(vn<0){c.v[0]-=nx*vn*1.35;c.v[2]-=nz*vn*1.35;c.v[0]*=.8;c.v[2]*=.8;c.w[1]+=oz*vn*.12*(nx*fw[2]-nz*fw[0]);if(-vn*1.5>c.hit&&-vn>3){c.hit=-vn*1.5;const lp=irot(c.q,[-nx,0,-nz]);c.hp=[Math.max(-.9,Math.min(.9,lp[0]*.9)),.1,Math.max(-2.1,Math.min(2.1,oz+lp[2]*1.2))]}}}}}
 // damage: where the car was hit (front, rear, left, right) and how hard
 // walls of buildings
 if(st.wcell.size){const seen=new Set();for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=st.wcell.get(st.wk(c.p[0]+a*10,c.p[2]+b*10));if(!L)continue;for(const w of L){if(seen.has(w))continue;seen.add(w);
  for(const oz of[-1.5,0,1.5]){const cx=c.p[0]+fw[0]*oz,cz=c.p[2]+fw[2]*oz,ex=w[2]-w[0],ez=w[3]-w[1],l2=ex*ex+ez*ez||1,t=Math.max(0,Math.min(1,((cx-w[0])*ex+(cz-w[1])*ez)/l2)),px=w[0]+ex*t,pz=w[1]+ez*t,dx=cx-px,dz=cz-pz,d=Math.hypot(dx,dz);if(d>=.95||d<1e-4)continue;
   const nx=dx/d,nz=dz/d,pen=.95-d,vn=c.v[0]*nx+c.v[2]*nz;c.p[0]+=nx*pen;c.p[2]+=nz*pen;if(vn<0){c.v[0]-=nx*vn*1.3;c.v[2]-=nz*vn*1.3;c.v[0]*=.82;c.v[2]*=.82;c.w[1]+=oz*vn*.1*(nx*fw[2]-nz*fw[0]);if(-vn>3&&-vn*1.4>c.hit){c.hit=-vn*1.4;const lp=irot(c.q,[-nx,0,-nz]);c.hp=[Math.max(-.9,Math.min(.9,lp[0]*.9)),.1,Math.max(-2.1,Math.min(2.1,oz+lp[2]*1.2))]}}}}}}
 if(c.hit>4){c.hits++;const k=(c.hit-3.5)*1.7,hp=c.hp||[0,0,2];c.dmg=Math.min(100,c.dmg+k*.42);
  const zi=Math.abs(hp[2])>1.3?(hp[2]>0?0:1):(hp[0]>0?2:3);c.dz[zi]=Math.min(100,c.dz[zi]+k);c.ev.push({p:hp.slice(),k:c.hit})}
 c.hp=null;
 c.ii=track(st,c.p[0],c.p[2],c.ii);
 return c}

/* car state helpers */
export const carUp=c=>rot(c.q,[0,1,0]);export const carFw=c=>rot(c.q,[0,0,1]);export const carRot=rot;
