// Road kit for Victoria Island, Ikoyi and Lekki Phase 1: carriageways, dividers, kerbs, roundabouts, markings,
// signals, signs, lighting and two-way traffic. Data comes from app/kit.js (pipeline/roadkit.py). ?roads=old switches it off.
window.lagosRoads=(()=>{
const on=window.ROADKIT&&new URLSearchParams(location.search).get('roads')!=='old'&&!window.OLDROADS;
const K='MTLplstur',BOX=[-3960,-5600,7900,230];
let D=null,isles=[];
const within=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
function decode(){
 if(D)return D;const s=atob(ROADKIT.bin),n=s.length,b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=s.charCodeAt(i);
 let p=0;const vi=()=>{let r=0,m=1,c;do{c=b[p++];r+=(c&127)*m;m*=128}while(c&128);return r%2?-(r+1)/2:r/2};
 const pts=()=>{const n=vi(),o=new Array(n);let x=0,z=0;for(let i=0;i<n;i++){x+=vi();z+=vi();o[i]=[x/10,z/10]}return o},list=(k,f)=>{p=ROADKIT.secs[k];const n=vi(),o=[];for(let i=0;i<n;i++)o.push(f());return o};
 D={surface:list('surface',()=>{const k=vi(),n=vi(),r=[];for(let i=0;i<n;i++)r.push(pts());return {k,r}}),
  islands:list('islands',()=>({k:vi(),p:pts()})),kerbs:list('kerbs',()=>({k:vi(),p:pts()})),
  marks:list('marks',()=>({k:vi(),w:vi()/100,p:pts()})),
  graph:list('graph',()=>{const a=vi(),b=vi(),k=K[vi()],w=vi()/10,lanes=vi(),f=vi(),n=vi(),P_=pts(),y=f&16?P_.map(()=>vi()/100):null;return {a,b,k,w,lanes,y,one:!!(f&1),deck:!!(f&2),ring:!!(f&4),loop:!!(f&8),name:n<0?'':ROADKIT.roads[n],p:P_,wd:!!(f&16),emb:!!(f&32)}}),rails:list('rails',()=>{const k=vi(),p=pts();return {k,p,y:p.map(()=>vi()/100)}}),
  stops:list('stops',()=>({e:vi(),d:vi()/10,dir:vi(),si:vi(),g:vi()})),
  walls:list('walls',()=>({k:vi(),p:pts()})),wires:list('wires',pts),canal:list('canal',pts),
  points:list('points',()=>({t:vi(),x:vi()/10,z:vi()/10,h:vi()/1000,a:vi(),b:vi(),c:vi()/1000}))};
 // Long straights are split so that every piece belongs to the cell it is drawn in.
 const fine=P=>{const o=[P[0]];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/60);for(let j=1;j<=n;j++)o.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])}return o};
 for(const k of ['kerbs','marks','walls'])for(const l of D[k])l.p=fine(l.p);D.canal=D.canal.map(fine);
 for(const e of D.graph){let L=0;e.s=[0];for(let i=1;i<e.p.length;i++)e.s.push(L+=Math.hypot(e.p[i][0]-e.p[i-1][0],e.p[i][1]-e.p[i-1][1]));e.L=L}
 return D
}
const covers=P=>P.some(([x,z])=>x>BOX[0]&&x<BOX[2]&&z>BOX[1]&&z<BOX[3])||P[0][0]>7600&&P[0][0]<15000&&P.filter(([x,z])=>road(x,z)).length>P.length*.55;
const inside=(x,z)=>x>BOX[0]&&x<BOX[2]&&z>BOX[1]&&z<BOX[3]||x>=BOX[2]&&x<14700&&z>-2950&&z<-650;

// One bit per square metre: exactly the paved polygons that are drawn.
const BW=19000,BH=5500,BX=-4050,BZ=-5000;let bits=null;
const road=(x,z)=>{const i=Math.floor(x-BX),j=Math.floor(z-BZ);if(!bits||i<0||j<0||i>=BW||j>=BH)return false;const k=j*BW+i;return !!(bits[k>>3]&(1<<(k&7)))};
function raster(P){let y0=1e9,y1=-1e9;for(const r of P)for(const p of r){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
 for(let j=Math.max(0,Math.floor(y0-BZ));j<=Math.min(BH-1,y1-BZ);j++){const z=j+BZ+.5,X=[];for(const r of P)for(let i=0,n=r.length;i<n;i++){const a=r[i],b=r[(i+1)%n];if((a[1]>z)!==(b[1]>z))X.push(a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))}
  X.sort((a,b)=>a-b);for(let q=0;q+1<X.length;q+=2)for(let i=Math.max(0,Math.ceil(X[q]-BX-.5));i<=Math.min(BW-1,X[q+1]-BX-.5);i++){const k=j*BW+i;bits[k>>3]|=1<<(k&7)}}}

function build({T,S,V,fx,mAsph,mDeck,mBarr,CHUNKS,Q,mobile,label,hot}){
 decode();bits=new Uint8Array(Math.ceil(BW*BH/8));
 const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=Q?8:4;return t};
 let sd=7;const rn=()=>(sd=sd*16807%2147483647)/2147483647;        // own sequence: the scenery's random order is untouched
 /* interlocking concrete blocks: Freedom Way, Admiralty Way, Saka Tinubu */
 const pav=canvas(512,512,(g,w,h)=>{g.fillStyle='#5d5d5d';g.fillRect(0,0,w,h);const u=32;for(let y=0;y<16;y++)for(let x=-1;x<8;x++){const s=112+rn()*34,o=(y%2)*32;g.fillStyle=`rgb(${s},${s-1},${s-4})`;for(const X of [x*64+o,x*64+o-512,x*64+o+512])g.fillRect(X+1.5,y*u+1.5,61,u-3)}
  g.globalAlpha=.09;for(let i=0;i<70;i++){g.fillStyle=rn()<.6?'#2d2a25':'#c9b893';g.beginPath();g.ellipse(rn()*w,rn()*h,10+rn()*42,6+rn()*20,rn()*3,0,7);g.fill()}});pav.wrapS=pav.wrapT=T.RepeatWrapping;
 const mPav=new T.MeshStandardMaterial({map:pav,roughness:.88}),
  svc=canvas(256,256,(g,w,h)=>{g.fillStyle='#77736a';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const s=90+rn()*60;g.fillStyle=`rgba(${s},${s-4},${s-12},.35)`;g.fillRect(rn()*w,rn()*h,1+rn()*3,1+rn()*3)}});svc.wrapS=svc.wrapT=T.RepeatWrapping;
 const mSvc=new T.MeshStandardMaterial({map:svc,roughness:.97});
 fx.wetTint?.(mPav);
 // Kerbs, footways, dividers, hedges and drains share one material; the pattern is computed from a kind number.
 const HN=`float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
 const patch=(m,frag)=>{m.onBeforeCompile=s=>{s.vertexShader='attribute vec2 kd;varying vec2 vKd;varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKd=kd;vWp=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec2 vKd;varying vec3 vWp;\n'+HN+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+frag)};return m};
 const mEdge=patch(new T.MeshStandardMaterial({roughness:.93,side:T.DoubleSide,flatShading:true}),`
  float k=floor(vKd.y+.5),a=vKd.x,far=clamp(length(vViewPosition)/140.,0.,1.);vec2 w=vWp.xz;float n=vn(w*3.1),g2=vn(w*.35);vec3 c;
  if(k<.5||k==6.){float l=k<.5?1.:2.;float b=mod(floor(a/l),2.),j=smoothstep(.0,.03,abs(fract(a/l)-.5)*-1.+.5);c=mix(vec3(.022,.023,.026),vec3(.72,.71,.66),b);c*=mix(.55,1.,j);c=mix(c,vec3(.33,.29,.22),.12+.3*smoothstep(.55,.95,g2)*n);}
  else if(k<1.5){vec2 q=abs(fract(w*vec2(2.5,2.5)+vec2(floor(w.y*2.5)*.5,0.))-.5);float j=smoothstep(.5,.44,max(q.x,q.y));c=mix(vec3(.27,.25,.22),vec3(.40,.37,.33)*(.82+.3*h21(floor(w*2.5))),mix(j,.85,far));c=mix(c,vec3(.45,.37,.25),.35*smoothstep(.5,.9,g2));}
  else if(k<2.5){c=mix(vec3(.085,.17,.035),vec3(.19,.27,.07),n);c=mix(c,vec3(.36,.29,.17),smoothstep(.62,.88,g2)*.75);}
  else if(k<3.5){c=vec3(.42,.36,.26)*(.8+.35*n);c=mix(c,vec3(.13,.2,.06),smoothstep(.66,.85,g2)*.6);}
  else if(k<4.5){c=vec3(.4,.385,.35)*(.75+.35*n);}
  else if(k<5.5){float s=step(.07,abs(fract(a*.8)-.5)*2.);c=vec3(.33,.315,.285)*(.75+.35*n)*mix(.3,1.,max(s,far));}
  else if(k<7.5){float u=fract(a*1.6);if(u>.16&&abs(vWp.y-.98)>.05&&abs(vWp.y-.42)>.05&&far<.75)discard;c=vec3(.33,.07,.035);}
  else if(k<8.5){c=mix(vec3(.02,.075,.012),vec3(.06,.16,.03),vn(w*5.)*vn(vWp.xy*6.+w.y));}
  else if(k<9.5){vec2 q=abs(fract(w*1.25)-.5);c=vec3(.33,.19,.13)*(.75+.4*h21(floor(w*1.25)))*mix(.6,1.,smoothstep(.5,.46,max(q.x,q.y)));}
  else if(k>10.5&&k<11.5){float u=floor(a/17.),f=fract(a/17.)*17.,r=h21(vec2(u,3.7));vec3 p=r<.3?vec3(.62,.59,.52):r<.5?vec3(.5,.42,.31):r<.68?vec3(.36,.34,.31):r<.84?vec3(.55,.5,.44):vec3(.34,.2,.14);
   c=p*(.8+.25*n)*mix(.55,1.,smoothstep(.2,.9,vWp.y+.3*g2));if(vWp.y>2.02)c=p*.62;float e=abs(f-8.5);
   if(e<2.4&&r>.22){float b=step(.35,fract(f*5.));c=(r>.6?vec3(.05,.055,.06):vec3(.2,.21,.22))*mix(b*.5+.5,.8,far);if(abs(vWp.y-1.1)<.05)c*=1.7;}else if(e<2.8&&r>.22)c=p*.8;}
  else if(k<12.5){c=mix(vec3(.018,.03,.026),vec3(.05,.07,.045),vn(w*.8));}
  else{c=vec3(.03);}
  diffuseColor.rgb=c;`);
 const mPaint=patch(new T.MeshStandardMaterial({roughness:.72}),`
  float k=floor(vKd.y+.5),a=vKd.x;vec3 c=vec3(.78,.78,.74);
  if(k==1.&&mod(a,9.)>3.)discard;if(k==3.&&mod(a,1.)>.52)discard;if(k==7.&&mod(a,.9)>.55)discard;
  if(k==2.)c=vec3(.75,.47,.045);
  float wear=vn(vWp.xz*7.)*.6+vn(vWp.xz*.6)*.55;if(wear>.93)discard;diffuseColor.rgb=c*(.82+.2*vn(vWp.xz*2.));`);
 const C=240,cells=new Map(),cell=(x,z)=>{const k=Math.floor(x/C)+','+Math.floor(z/C);let c=cells.get(k);if(!c)cells.set(k,c={s:[0,1,2].map(()=>({p:[],i:[]})),e:{p:[],k:[],i:[]},m:{p:[],k:[],i:[]},x:(Math.floor(x/C)+.5)*C,z:(Math.floor(z/C)+.5)*C});return c};
 const v2=P=>P.map(p=>new T.Vector2(p[0],-p[1]));
 function tri(o,rings,y,kind){const R=rings.map(v2),flip=T.ShapeUtils.isClockWise(R[0]);if(flip)R[0].reverse();const all=[...R[0]];for(let i=1;i<R.length;i++){if(!T.ShapeUtils.isClockWise(R[i]))R[i].reverse();all.push(...R[i])}
  const b=o.p.length/3;for(const q of all){o.p.push(q.x,y,-q.y);if(o.k)o.k.push(0,kind)}for(const f of T.ShapeUtils.triangulateShape(R[0],R.slice(1)))o.i.push(b+f[0],b+f[1],b+f[2])}
 for(const {k,r} of D.surface){raster(r);tri(cell((r[0][0][0]+r[0][r[0].length>>1][0])/2,(r[0][0][1]+r[0][r[0].length>>1][1])/2).s[k],r,k===2?.04:.05)}
 // Extrude a profile [offset to the right, height, kind] along a line. Long lines are cut at cell borders.
 function sweep(P,prof,closed,s0=0){
  const n=P.length;if(n<2)return;const N=[];for(let i=0;i<n;i++){const a=P[i?i-1:closed?n-2:0],b=P[i<n-1?i+1:closed?1:n-1],p=P[i];
   let d1=[p[0]-a[0],p[1]-a[1]],d2=[b[0]-p[0],b[1]-p[1]];const l1=Math.hypot(...d1),l2=Math.hypot(...d2);if(l1<1e-6)d1=d2;if(l2<1e-6)d2=d1;const L1=Math.hypot(...d1)||1,L2=Math.hypot(...d2)||1;
   const n1=[-d1[1]/L1,d1[0]/L1],n2=[-d2[1]/L2,d2[0]/L2];let m=[n1[0]+n2[0],n1[1]+n2[1]];const ml=m[0]*m[0]+m[1]*m[1];const f=ml<.5?1:2/ml;N.push(ml<.5?n1:[m[0]*f,m[1]*f])}
  let s=s0,cur=null,base=0;const m=prof.length;
  for(let i=0;i<n;i++){if(i)s+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
   const put=c=>{const o=c.e,b=o.p.length/3;for(const [f,y,k] of prof){o.p.push(P[i][0]+N[i][0]*f,y,P[i][1]+N[i][1]*f);o.k.push(s,k)}return b};
   if(!i){cur=cell(P[0][0],P[0][1]);base=put(cur);continue}
   const b=put(cur),o=cur.e;for(let j=0;j<m-1;j++){if(prof[j][2]!==prof[j+1][2]&&prof[j][0]===prof[j+1][0]&&prof[j][1]===prof[j+1][1])continue;o.i.push(base+j,base+j+1,b+j,b+j,base+j+1,b+j+1)}base=b;
   const nc=cell(P[i][0],P[i][1]);if(nc!==cur&&i<n-1){cur=nc;base=put(cur)}}}
 const STRIPE=[[0,.02,0],[.02,.19,0],[.24,.21,0]],MAIN=[...STRIPE,[.24,.21,1],[1.95,.22,1],[2.12,.0,1]],SIDE=[[0,.03,4],[.02,.1,4],[.16,.11,4],[.16,.11,5],[.9,.11,5],[1.05,.0,5]];
 for(const {k,p} of D.kerbs)if(!hot||!p.every(q=>hot(q[0],q[1])))sweep(p,k?SIDE:MAIN);
 const area=P=>{let a=0;for(let i=0,n=P.length;i<n;i++){const p=P[i],q=P[(i+1)%n];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
 const inset=(P,d)=>{const n=P.length,o=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],p=P[i],b=P[(i+1)%n],l1=Math.hypot(p[0]-a[0],p[1]-a[1])||1,l2=Math.hypot(b[0]-p[0],b[1]-p[1])||1,x=-(p[1]-a[1])/l1-(b[1]-p[1])/l2,z=(p[0]-a[0])/l1+(b[0]-p[0])/l2,q=Math.max(.6,x*x+z*z);o.push([p[0]+x*2*d/q,p[1]+z*2*d/q])}return o};
 for(const {k,p} of D.islands){
  if(hot&&hot(p[0][0],p[0][1],1))continue;const P=area(p)<0?p.slice().reverse():p,R=[...P,P[0]],c=cell(P[0][0],P[0][1]);
  if(k===4){sweep(R,[[0,.02,6],[.1,.28,6],[.18,.84,6],[.34,.84,6],[.42,.05,6]],true);tri(c.e,[inset(P,.4)],.06,10);continue}
  sweep(R,STRIPE,true);tri(c.e,[inset(P,.24)],.21,k===0?3:k===3?9:2);
  if(k===5)sweep([...inset(P,.42),inset(P,.42)[0]],[[0,.2,7],[0,1,7]],true);
  if(k===3&&Math.abs(area(p))>350){const h=inset(P,1.1);sweep([...h,h[0]],[[0,.2,8],[.05,.85,8],[.75,.9,8],[.85,.2,8]],true)}
 }
 // Freedom Way: open concrete drain and green reserve on the lagoon-side verge, as seen in the 2023 aerial and 2026 street footage.
 for(const p of D.canal)sweep(p,[[2.9,0,4],[2.9,.55,4],[3.25,.55,4],[3.3,.05,12],[8.4,.05,12],[8.45,.5,4],[8.8,.5,4],[8.8,.08,2],[30,.08,2]]);
 for(const {k,p} of D.walls)sweep(p,[[-.09,0,11],[-.09,2.15,11],[.12,2.15,11]],false,Math.abs(Math.round(p[0][0]*7+p[0][1]*3))%4096*17);
 for(const {k,w,p} of D.marks){let s=0;
  for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;const nx=-(b[1]-a[1])/L*w/2,nz=(b[0]-a[0])/L*w/2,o=cell(a[0],a[1]).m,j=o.p.length/3,t=k===6?0:1,kk=k===6?0:k,y=k===3||k===0?.078:.074;
   if(hot&&hot(a[0],a[1]))continue;
   o.p.push(a[0]-nx,y,a[1]-nz,a[0]+nx,y,a[1]+nz,b[0]-nx*t,y,b[1]-nz*t,b[0]+nx*t,y,b[1]+nz*t);o.k.push(s,kk,s,kk,s+L,kk,s+L,kk);o.i.push(j,j+1,j+2,j+1,j+3,j+2);s+=L}}
 // Lagos Island decks: road surface, soffit, fascias, parapets and retaining walls with continuous heights.
 if(mDeck){const dc=new Map(),get=(k,x,z)=>{const c=Math.floor(x/420)+','+Math.floor(z/420),id=k+'|'+c;let o=dc.get(id);if(!o)dc.set(id,o={k,p:[],u:[],i:[],x:(Math.floor(x/420)+.5)*420,z:(Math.floor(z/420)+.5)*420});return o};
  const side=(P,i)=>{const a=P[i?i-1:0],b=P[i<P.length-1?i+1:i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l]};
  // ribbon between two offset/height functions
  const rib=(k,P,A,B,vs,flip)=>{let o=get(k,P[0][0],P[0][1]),b=-1,s=0;for(let i=0;i<P.length;i++){if(i)s+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);const n=side(P,i),v=(o)=>{const r=o.p.length/3;for(const f of [A,B]){const [d,y]=f(i);o.p.push(P[i][0]+n[0]*d,y,P[i][1]+n[1]*d);k==='t'?o.u.push((P[i][0]+n[0]*d)/6,-(P[i][1]+n[1]*d)/6):o.u.push(s/vs,f===A?0:1)}return r};
    const r=v(o);if(b>=0)flip?o.i.push(b,b+1,r,r,b+1,r+1):o.i.push(b,r,b+1,b+1,r,r+1);b=r;const no=get(k,P[i][0],P[i][1]);if(no!==o&&i<P.length-1){o=no;b=v(o)}}};
  for(const e of D.graph)if(e.wd){const P=e.p,Y=e.y,h=e.w/2;rib('t',P,i=>[-h,Y[i]+.05],i=>[h,Y[i]+.05],1,true);
   if(!e.emb&&Math.max(...Y)>1.2){const bt=i=>Math.max(.02,Y[i]-1.25);rib('c',P,i=>[-h,bt(i)],i=>[h,bt(i)],8,false);rib('c',P,i=>[-h,bt(i)],i=>[-h,Y[i]+.02],8,true);rib('c',P,i=>[h,bt(i)],i=>[h,Y[i]+.02],8,false)}
   if(P.length>1)for(const i of [0,P.length-1]){const o=get('t',P[i][0],P[i][1]),c=o.p.length/3;o.p.push(P[i][0],Y[i]+.045,P[i][1]);o.u.push(P[i][0]/6,-P[i][1]/6);for(let j=0;j<=10;j++){const a=j/10*6.283,x=P[i][0]+Math.cos(a)*h,z=P[i][1]+Math.sin(a)*h;o.p.push(x,Y[i]+.045,z);o.u.push(x/6,-z/6);if(j)o.i.push(c,c+j+1,c+j)}}
   if(e.one&&e.lanes>1)for(let l=1;l<e.lanes;l++){const f=-h+l*e.w/e.lanes;let s=0;for(let i=1;i<P.length;i++){const L=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);for(let d=(9-s%9)%9;d+3<L;d+=9){const a=d/L,b=(d+3)/L,n=side(P,i),X=t=>P[i-1][0]+(P[i][0]-P[i-1][0])*t+n[0]*f,Z=t=>P[i-1][1]+(P[i][1]-P[i-1][1])*t+n[1]*f,y=t=>Y[i-1]+(Y[i]-Y[i-1])*t+.085,o=get('m',P[i][0],P[i][1]),c=o.p.length/3;for(const [t,q] of [[a,-.08],[a,.08],[b,-.08],[b,.08]]){o.p.push(X(t)+n[0]*q,y(t),Z(t)+n[1]*q);o.u.push(0,0)}o.i.push(c,c+1,c+2,c+1,c+3,c+2)}s+=L}}}
  for(const {k,p,y} of D.rails){rib('b',p,i=>[-.12,k?0:y[i]-.1],i=>[-.12,y[i]+.98],6,true);rib('b',p,i=>[.14,k?0:y[i]-.1],i=>[.14,y[i]+.98],6,false);rib('b',p,i=>[-.12,y[i]+.98],i=>[.14,y[i]+.98],6,false)}
  const mats={t:mAsph,c:mDeck,b:mBarr,m:new T.MeshStandardMaterial({color:'#d9d8d0',roughness:.8})};
  for(const o of dc.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(o.u,2));g.setIndex(o.i);g.computeVertexNormals();const m=new T.Mesh(g,mats[o.k]);m.castShadow=o.k!=='m'&&o.k!=='t';m.receiveShadow=true;S.add(m);CHUNKS.push({m,x:o.x,z:o.z,r:o.k==='m'?600:Q?3600:2200})}}
 const up=n=>{const a=new Float32Array(n*3);for(let i=0;i<n;i++)a[i*3+1]=1;return new T.BufferAttribute(a,3)};
 for(const c of cells.values()){
  const mk=(o,mat,uv,r)=>{if(!o.i.length)return;const g=new T.BufferGeometry(),n=o.p.length/3;g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('normal',up(n));
   if(uv){const u=new Float32Array(n*2);for(let i=0;i<n;i++){u[i*2]=o.p[i*3]/uv;u[i*2+1]=-o.p[i*3+2]/uv}g.setAttribute('uv',new T.BufferAttribute(u,2))}else g.setAttribute('kd',new T.Float32BufferAttribute(o.k,2));
   g.setIndex(o.i);const m=new T.Mesh(g,mat);m.receiveShadow=true;S.add(m);CHUNKS.push({m,x:c.x,z:c.z,r})};
  mk(c.s[0],mAsph,6,Q?3600:2000);mk(c.s[1],mPav,3.2,Q?3600:2000);mk(c.s[2],mSvc,5,Q?1500:700);mk(c.e,mEdge,0,Q?1300:620);mk(c.m,mPaint,0,Q?900:460)}
 /* furniture */
 const up1=V(0,1,0),q=new T.Quaternion(),m4=new T.Matrix4(),one=V(1,1,1);
 const shape=(...parts)=>{const G=parts.map(([g,col,x,y,z,rx,ry,rz])=>{g=g.index?g.toNonIndexed():g;if(rx||ry||rz){g.rotateX(rx||0);g.rotateY(ry||0);g.rotateZ(rz||0)}g.translate(x||0,y||0,z||0);const n=g.attributes.position.count,c=new Float32Array(n*3),K=new T.Color(col).convertSRGBToLinear();for(let i=0;i<n;i++)K.toArray(c,i*3);g.setAttribute('color',new T.BufferAttribute(c,3));g.deleteAttribute('uv');return g});return T.BufferGeometryUtils.mergeBufferGeometries(G)};
 const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=6)=>new T.CylinderGeometry(a,b,h,n,1,true);
 const mProp=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.1});
 const put=(geo,L,range)=>{if(!L.length)return;const m=new T.InstancedMesh(geo,mProp,L.length);L.forEach((p,i)=>{q.setFromAxisAngle(up1,p.h||0);const s=p.s||1;m4.compose(V(p.x,p.y??.2,p.z),q,V(s,s,s));m.setMatrixAt(i,m4)});m.userData.range=range;S.add(m)};
 const P=k=>D.points.filter(p=>p.t===k&&(!hot||!hot(p.x,p.z))&&!([4,5,6,9].includes(k)&&under(p.x,p.z)));
 const post='#8d9294';
 put(shape([cyl(.07,.12,9),post,0,4.5,0],[box(3.4,.08,.08),post,0,8.9,0],[box(.9,.07,.34),'#2b2f33',1.7,8.98,0],[box(.9,.07,.34),'#2b2f33',-1.7,8.98,0],[box(1.1,.04,.7),'#1c2a44',.0,9.35,0,.25],[cyl(.17,.2,.5),'#c9b23a',0,.45,0]),P(4),[420,900]);
 put(shape([cyl(.07,.11,8),post,0,4,0],[box(1.9,.08,.08),post,.9,7.95,0],[box(.8,.07,.32),'#2b2f33',1.7,8,0]),P(6),[360,800]);          // arm reaches over the lane (left of the kerb)
 const mLit=new T.MeshStandardMaterial({color:'#dfe3e2',emissive:'#ffe9c4',emissiveIntensity:0,roughness:.5});
 for(const [k,X,y] of [[4,[1.7,-1.7],8.93],[6,[1.7],7.95]]){const G=X.map(x=>{const g=box(.8,.03,.28);g.translate(x,y,0);return g}),L=P(k),m=new T.InstancedMesh(T.BufferGeometryUtils.mergeBufferGeometries(G),mLit,L.length);L.forEach((p,i)=>{q.setFromAxisAngle(up1,p.h);m4.compose(V(p.x,.2,p.z),q,one);m.setMatrixAt(i,m4)});m.userData.range=[420,900];S.add(m)}
 const sh=P(5);const leaf=(n,l,y,c)=>Array.from({length:n},(_,i)=>{const g=new T.PlaneGeometry(.28,l,1,2),a=g.attributes.position;for(let j=0;j<a.count;j++){const t=(a.getY(j)+l/2)/l;a.setXYZ(j,a.getX(j)*(1-t*.6),t*l*.62-t*t*l*.25,t*l*.8)}g.computeVertexNormals();return [g,i%2?c:'#3c6a22',0,y,0,0,i*6.283/n+.4,0]});
 const mLeafy=mProp.clone();mLeafy.side=T.DoubleSide;const putL=(g,L,r)=>{if(!L.length)return;const m=new T.InstancedMesh(g,mLeafy,L.length);L.forEach((p,i)=>{q.setFromAxisAngle(up1,rn()*6);const s=.7+rn()*.6;m4.compose(V(p.x+(rn()-.5)*.6,.2,p.z+(rn()-.5)*.6),q,V(s,s,s));m.setMatrixAt(i,m4)});m.userData.range=r;S.add(m)};
 putL(shape([cyl(.09,.14,1.5,5),'#7a6a50',0,.75,0],...leaf(9,2.1,1.45,'#4f8430')),sh.filter((_,i)=>i%3===0),[200,480]);
 putL(shape([new T.IcosahedronGeometry(.62,1),'#365f20',0,.5,0],[new T.IcosahedronGeometry(.42,1),'#4a7a2a',.5,.38,.2]),sh.filter((_,i)=>i%3===1),[180,420]);
 putL(shape(...leaf(7,1.2,.05,'#6d9a3a')),sh.filter((_,i)=>i%3===2),[140,360]);
 // Overhead distribution lines: concrete poles with a crossarm and four sagging conductors.
 {const poles=[],lp=new Map();for(const r of D.wires)r.forEach(([x,z],i)=>{const n=r[i+1]||r[i-1],h=Math.atan2(n[0]-x,n[1]-z);if(under(x,z)||r[i+1]&&[0,.25,.5,.75,1].some(t=>under(x+(r[i+1][0]-x)*t,z+(r[i+1][1]-z)*t)))return;poles.push({x,z,y:0,h});if(!r[i+1])return;const [X,Z]=r[i+1],l=Math.hypot(X-x,Z-z),rx=-(Z-z)/l,rz=(X-x)/l,k=Math.floor(x/300)+','+Math.floor(z/300);let o=lp.get(k);if(!o)lp.set(k,o={p:[],x:(Math.floor(x/300)+.5)*300,z:(Math.floor(z/300)+.5)*300});
   for(const [f,y] of [[-.85,8.75],[-.3,8.75],[.85,8.75],[0,6.9]])for(let j=0;j<4;j++)for(const t of [j/4,(j+1)/4])o.p.push(x+(X-x)*t+rx*f,y-3.2*t*(1-t),z+(Z-z)*t+rz*f)});
  put(shape([cyl(.11,.17,9,6),'#9b968b',0,4.5,0],[box(2,.12,.12),'#6b665c',0,8.6,0],[box(.5,.7,.5),'#7f8583',.42,6.4,0]),poles,[340,760]);const wm=new T.LineBasicMaterial({color:'#1b1d1f'});
  for(const o of lp.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));const m=new T.LineSegments(g,wm);S.add(m);CHUNKS.push({m,x:o.x,z:o.z,r:Q?620:380})}}
 // Signs. Blue boards with white text, as seen on Akin Adesola Street. Shapes follow the Vienna convention that Nigeria signed.
 const sP=[],sU=[],sN=[],nP=[],nU=[],posts=[];
 const quad=(P_,U_,x,y,z,h,w,ht,u,back)=>{const c=Math.cos(h),s=Math.sin(h),X=(a)=>[x+a*c,z-a*s],l=X(-w/2),r=X(w/2);   // h: direction the face looks towards
  for(const [e,yy,uu,vv] of [[l,-1,0,1],[r,-1,1,1],[r,1,1,0],[l,-1,0,1],[r,1,1,0],[l,1,0,0]]){P_.push(e[0]+s*.03,y+yy*ht/2,e[1]+c*.03);U_.push(u[0]+uu*(u[2]-u[0]),1-(u[1]+vv*(u[3]-u[1])))}};
 const icons=canvas(512,256,g=>{const cell=(i,f)=>{g.save();g.translate((i%4)*128+64,(i>>2)*128+64);f();g.restore()},circ=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()},tri=(r,c,d)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<3;i++){const a=(d?1:-1)*Math.PI/2+i*2.0944;g.lineTo(Math.cos(a)*r,Math.sin(a)*r+(d?-14:14))}g.fill()};g.textAlign='center';g.textBaseline='middle';
  cell(0,()=>{tri(66,'#c3161c',1);tri(40,'#f4f3ee',1)});
  cell(1,()=>{circ(58,'#1450a0');g.strokeStyle='#fff';g.lineWidth=11;for(let i=0;i<3;i++){const a=i*2.094;g.beginPath();g.arc(0,0,33,a,a+1.45);g.stroke();g.fillStyle='#fff';g.save();g.rotate(a);g.beginPath();g.moveTo(33+15,2);g.lineTo(33-15,2);g.lineTo(33,-20);g.fill();g.restore()}});
  cell(2,()=>{circ(58,'#1450a0');g.fillStyle='#fff';g.rotate(Math.PI*.75);g.fillRect(-8,-34,16,46);g.beginPath();g.moveTo(-24,-20);g.lineTo(24,-20);g.lineTo(0,-46);g.fill()});
  const sp=n=>()=>{circ(60,'#c3161c');circ(46,'#f7f6f1');g.fillStyle='#111';g.font='bold 54px Arial';g.fillText(n,0,4)};cell(3,sp('50'));cell(4,sp('80'));cell(5,sp('60'));
  cell(6,()=>{g.fillStyle='#1450a0';g.fillRect(-60,-60,120,120);g.fillStyle='#fff';g.fillRect(-34,-18,50,34);g.beginPath();g.moveTo(16,-6);g.lineTo(40,-18);g.lineTo(40,16);g.lineTo(16,4);g.fill();g.font='bold 20px Arial';g.fillText('CAMERA',0,42)});
  cell(7,()=>{g.fillStyle='#e8b912';g.fillRect(-60,-60,120,120);g.strokeStyle='#111';g.lineWidth=20;for(let i=-4;i<5;i++){g.beginPath();g.moveTo(i*46-60,-62);g.lineTo(i*46+62,62);g.stroke()}})});
 const iu=i=>[(i%4)/4+.004,(i>>2)/2+.008,(i%4)/4+.246,(i>>2)/2+.492],face=(p,i,y,w,h=w)=>{const s=[];quad(s,sU,p.x,y,p.z,p.h+Math.PI,w,h,iu(i));sP.push(...s)};
 for(const p of P(3)){face(p,0,2.35,.9);posts.push(p)}for(const p of P(2)){face(p,1,2.4,.8);posts.push(p)}for(const p of P(7)){face(p,2,1.35,.62);face(p,7,.7,.42,.6);posts.push({...p,s:.55})}for(const p of P(8)){face(p,p.a===80?4:3,2.4,.8);posts.push(p)}
 const NC=8,NR=74;
 const names=canvas(2048,2048,(g,w,h)=>{const cw=w/NC,ch=h/NR;g.fillStyle='#0d3f8c';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';ROADKIT.names.forEach((t,i)=>{const x=(i%NC)*cw,y=Math.floor(i/NC)*ch;g.strokeStyle='#fff';g.lineWidth=1.5;g.strokeRect(x+3,y+2.5,cw-6,ch-5);g.font='bold 18px Arial';const m=g.measureText(t).width,s=Math.min(1,(cw-18)/m);g.save();g.translate(x+cw/2,y+ch/2+1);g.scale(s,1);g.fillText(t,0,0);g.restore()})});
 const nu=i=>{const x=i%NC,y=Math.floor(i/NC);return [x/NC,y/NR,(x+1)/NC,(y+1)/NR]};
 for(const p of P(1)){for(const [i,h,y] of [[p.a,p.h,2.95],[p.b,p.c,2.66]])for(const f of [Math.PI/2,-Math.PI/2])quad(nP,nU,p.x,y,p.z,h+f,2.05,.27,nu(i));posts.push({...p,s:1.12})}
 put(shape([cyl(.035,.035,2.7,5),'#9da2a4',0,1.35,0]),posts,[130,320]);
 const signMesh=(P_,U_,map,r)=>{const by=new Map();for(let i=0;i<P_.length;i+=18){const k=Math.floor(P_[i]/300)+','+Math.floor(P_[i+2]/300);let b=by.get(k);if(!b)by.set(k,b={p:[],u:[],x:(Math.floor(P_[i]/300)+.5)*300,z:(Math.floor(P_[i+2]/300)+.5)*300});b.p.push(...P_.slice(i,i+18));b.u.push(...U_.slice(i/3*2,i/3*2+12))}
  const mat=new T.MeshStandardMaterial({map,roughness:.55,alphaTest:.5,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:.12});for(const b of by.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.computeVertexNormals();const m=new T.Mesh(g,mat);S.add(m);CHUNKS.push({m,x:b.x,z:b.z,r})}return mat};
 signMesh(sP,sU,icons,Q?520:330);signMesh(nP,nU,names,Q?480:330);
 // Lekki Phase 1 gate on Admiralty Way, from the supplied photographs: lettered white beam, flared brick piers with white caps, guardhouse on the divider.
 {const o=V(4649,0,-1492),h=Math.atan2(31,-35),br='#a4532f',wh='#dcdad2';q.setFromAxisAngle(up1,h);
  const pier=x=>[[new T.CylinderGeometry(1.15,.75,5.2,4),br,x,2.6,0,0,Math.PI/4],[box(2.1,.35,2.1),wh,x,5.35,0],[box(1.5,.3,1.5),wh,x,.15,0]],brick=(x,y,z,w,a,d)=>[box(w,a,d),br,x,y,z];
  const g=shape(...pier(-11.6),...pier(11.6),[box(25.6,1.55,.9),wh,0,6.35,0],[box(26,.16,1.1),'#c5c3ba',0,7.18,0],[box(26,.16,1.1),'#c5c3ba',0,5.55,0],brick(0,1.5,0,2.3,3,3),[box(2.6,.25,3.3),wh,0,3.1,0],brick(0,4.35,0,2.1,2.3,2.7),[box(1.3,1,2.76),'#1c2428',0,4.4,0],[box(2.16,1,1.5),'#1c2428',0,4.4,0],
   [box(.08,1.7,4.4),'#8b9092',10.1,1.05,2.3],[box(.08,1.7,4.4),'#8b9092',-10.1,1.05,-2.3],[box(.08,1.7,3.6),'#8b9092',1.5,1.05,3.3],[box(.08,1.7,3.6),'#8b9092',-1.5,1.05,-3.3]);
  const m=new T.InstancedMesh(g,mProp,1);m4.compose(o,q,one);m.setMatrixAt(0,m4);m.userData.range=[700,1500];S.add(m);
  const tx=canvas(1024,64,(c,w,a)=>{c.fillStyle='#dcdad2';c.fillRect(0,0,w,a);c.fillStyle='#4d5b52';c.textAlign='center';c.textBaseline='middle';c.font='bold 44px Arial';c.fillText('LEKKI PENINSULA SCHEME 1',w/2,a/2+2,760);for(const x of [52,w-52]){c.beginPath();c.arc(x,a/2,29,0,7);c.fillStyle='#2e6a3f';c.fill();c.fillStyle='#fff';c.font='bold 19px Arial';c.fillText('LERA',x,a/2+1)}});
  const gp=[],gu=[];for(const f of [0,Math.PI]){const n=V(Math.sin(h+f),0,Math.cos(h+f));quad(gp,gu,o.x+n.x*.46,6.36,o.z+n.z*.46,h+f,24.6,1.45,[0,0,1,1])}signMesh(gp,gu,tx,Q?1500:700)}
 // Signals: mast arm over the lanes plus a roadside head. Lens colours change with the phase.
 const sg=P(0),lens=[],HEAD=(x,y,z)=>[[box(.36,1.05,.24),'#16181a',x,y,z]];
 for(const p of sg){const arm=Math.max(3.6,Math.min(8.5,p.c+1.2)),g=shape([cyl(.1,.14,6.1,8),'#26292b',0,3.05,0],[box(arm,.12,.12),'#26292b',arm/2,5.85,0],...HEAD(arm-.3,5.75,0),...HEAD(.0,3.1,-.22),[box(.5,.4,.3),'#c8ccce',.0,1.2,.25]);
  // local +x points left of travel, local -z faces the approaching driver
  const m=new T.InstancedMesh(g,mProp,1);q.setFromAxisAngle(up1,p.h);m4.compose(V(p.x,.2,p.z),q,one);m.setMatrixAt(0,m4);m.userData.range=[420,900];S.add(m);
  for(const [x,y,z] of [[arm-.3,5.75,-.14],[0,3.1,-.36]])for(let i=0;i<3;i++)lens.push({p:V(x,y+.33-i*.33,z).applyMatrix4(m4),h:p.h,si:p.a,g:p.b,i})}
 const lm=new T.InstancedMesh(new T.CircleGeometry(.125,12),new T.MeshBasicMaterial({color:'#ffffff'}),Math.max(1,lens.length));lens.forEach((l,i)=>{q.setFromAxisAngle(up1,l.h+Math.PI);m4.compose(l.p,q,one);lm.setMatrixAt(i,m4);lm.setColorAt(i,new T.Color(0,0,0))});lm.frustumCulled=false;S.add(lm);
 const LC=[new T.Color('#ff2a1c'),new T.Color('#ffb01f'),new T.Color('#2dff76')],DK=[new T.Color('#2a0806'),new T.Color('#2a1d05'),new T.Color('#062412')];let last='';
 const lights=t=>{let k='';for(let i=0;i<ROADKIT.signals.length;i++)k+=state(i,0,t)+''+state(i,1,t);if(k===last)return;last=k;lens.forEach((l,i)=>{const s=state(l.si,l.g,t);lm.setColorAt(i,(s===l.i?LC:DK)[l.i])});lm.instanceColor.needsUpdate=true};lights(0);
 isles=D.islands.filter(i=>i.k===3).map(i=>i.p);
 // Build-time geometry is on the graphics card now. Drop the working copies.
 D.surface=D.islands=D.kerbs=D.marks=D.walls=D.wires=D.canal=D.rails=null;ROADKIT.bin='';cells.clear();
 return {keep:[lm],lights,lamps:mLit,mPav,mSvc,mEdge,
  // Published speed-enforcement site inside this map: the Lekki–Ikoyi Link Bridge (Lagos State ITS list, March 2025).
  cameras(links){if(!links||links.length<2)return;const g=shape([cyl(.11,.15,7,8),'#d9dcdd',0,3.5,0],[box(5,.14,.14),'#d9dcdd',2.5,6.9,0],[box(.34,.3,.62),'#eceeee',2.2,6.62,0],[box(.34,.3,.62),'#eceeee',4.5,6.62,0],[box(.2,.2,.1),'#0c0d0e',2.2,6.62,-.34],[box(.2,.2,.1),'#0c0d0e',4.5,6.62,-.34],[box(.5,.7,.35),'#c8ccce',0,1.5,.3]),sP2=[],sU2=[];
   const L=[];for(const l of links){const C=l.C;for(const f of [.2,.8]){const i=Math.floor(C.length*f),p=C[i],v=C[i+1].clone().sub(p).normalize(),h=Math.atan2(v.x,v.z),e=l.w/2-.35;L.push({x:p.x-v.z*e,y:p.y,z:p.z+v.x*e,h})}
    const i=Math.floor(C.length*.09),p=C[i],v=C[i+1].clone().sub(p).normalize(),h=Math.atan2(v.x,v.z),e=l.w/2-.3,x=p.x-v.z*e,z=p.z+v.x*e;quad(sP2,sU2,x,p.y+3,z,h+Math.PI,.9,.9,iu(5));quad(sP2,sU2,x,p.y+2.05,z,h+Math.PI,.9,.8,iu(6));put(shape([cyl(.04,.04,3.4,5),'#9da2a4',0,1.7,0]),[{x,y:p.y,z}],[260,500])}
   put(g,L,[420,900]);signMesh(sP2,sU2,icons,520)}}
}

/* signal programme: main phase 24 s, cross phase 16 s, 3 s amber, 2 s all red. 0 red, 1 amber, 2 green */
const isIn=inside;
function state(si,g,t){const c=(t+si*17)%50;return g?(c<29?0:c<45?2:c<48?1:0):(c<24?2:c<27?1:0)}

/* two-way traffic on the mapped network */
function traffic({V,T,CARS,TCOUNT,VT,pickW,pickC,rnd,VIM,streams,deckY,mobile,Q,hideM}){
 const E=D.graph,adj=[],nodes=[],W={T:16,p:13,L:11,s:11,l:10,t:9.5,u:7.5,r:6.5,M:16},RK={M:0,T:0,L:1,p:1,l:2,s:2,t:3,u:4,r:5};
 const at=(e,s,d)=>{s=Math.max(0,Math.min(e.L,s));let i=1;const S_=e.s;if(S_.length>8){let a=1,b=S_.length-1;while(a<b){const m=(a+b)>>1;if(S_[m]<s)a=m+1;else b=m}i=a}else while(i<S_.length-1&&S_[i]<s)i++;const a=e.p[i-1],b=e.p[i],l=S_[i]-S_[i-1]||1,f=(s-S_[i-1])/l,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;return d>0?[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,tx,tz]:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,-tx,-tz]};
 E.forEach((e,i)=>{e.i=i;const add=(n,o)=>(adj[n]||(adj[n]=[])).push(o);if(e.k==='M'&&!e.wd&&e.p[0][0]>-1000)return;add(e.a,[e,1]);if(!e.one)add(e.b,[e,-1]);nodes[e.a]=e.p[0];nodes[e.b]=e.p[e.p.length-1]});
 const grid=new Map(),GS=90,gk=(x,z)=>Math.floor(x/GS)+','+Math.floor(z/GS);
 for(const e of E){if(e.k==='M'&&!e.wd&&e.p[0][0]>-1000||e.L<14)continue;const m=at(e,e.L/2,1);e.st=streams.some(s=>{for(let i=0;i<s.smp.length;i++){const q=s.smp[i];if(Math.abs(q.x-m[0])<14&&Math.abs(q.z-m[1])<14&&q.tx*m[2]+q.tz*m[3]>.8){const l=Math.abs((m[0]-q.x)*-q.tz+(m[1]-q.z)*q.tx);if(l<7)return true}}return false});
  if(e.st)continue;for(let s=8;s<e.L;s+=16){const p=at(e,s,1),k=gk(p[0],p[1]);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push([e,s,{M:7,T:7,p:6,L:3,s:4.5,l:2,t:3.4,u:1.4,r:.55}[e.k]])}}
 // stop lines on each directed edge, and on the established traffic streams
 for(const s of D.stops){const e=E[s.e];(e.stop||(e.stop=[])).push(s)}
 for(const st of streams){st.stop=[];for(const s of D.stops){const p=at(E[s.e],s.d,s.dir);let bi=-1,bd=64;st.smp.forEach((q,i)=>{const d=(q.x-p[0])**2+(q.z-p[1])**2;if(d<bd&&q.tx*p[2]+q.tz*p[3]>.85){bd=d;bi=i}});if(bi>=0){const q=st.smp[bi];st.stop.push({s:q.s+(p[0]-q.x)*q.tx+(p[1]-q.z)*q.tz,si:s.si,g:s.g})}}}
 const N=mobile&&!Q?46:Q?110:80,pool=[],mix=['sedan',.5,'suv',.32,'danfo',.17,'brt',.01];
 for(let i=0;i<N;i++){const ty=pickW(mix),c={net:true,ty,idx:TCOUNT[ty]++,len:VT[ty].len,s:0,v:0,vf:.85+rnd()*.3,act:false,x:0,z:0,tx:0,tz:1,lane:0,col:ty==='danfo'?(rnd()<.5?'#2f66b5':'#f2c21b'):pickC()};pool.push(c);CARS.push(c)}
 const off=(e,ln,o=0)=>e.one?-e.w/2+(ln+.5)*e.w/e.lanes:e.w/4+o,lanes=e=>e.one?e.lanes:1;
 const H=new Map(),hk=(x,z)=>Math.floor(x/22)+4096*Math.floor(z/22);let t=0,pl=null;
 const hash=()=>{H.clear();for(const c of CARS){if(!c.act)continue;const k=hk(c.x,c.z);let l=H.get(k);if(!l)H.set(k,l=[]);l.push(c)}if(pl){const k=hk(pl.x,pl.z);let l=H.get(k);if(!l)H.set(k,l=[]);l.push(pl)}};
 const around=(x,z,f)=>{const X=Math.floor(x/22),Z=Math.floor(z/22);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const l=H.get(X+i+4096*(Z+j));if(l)for(const c of l)f(c)}};
 const ahead=(c,netOnly)=>{let g=1e9,v=0;around(c.x,c.z,o=>{if(o===c||netOnly&&!o.net||Math.abs((o.y||0)-(c.y||0))>2.6)return;const dx=o.x-c.x,dz=o.z-c.z,a=dx*c.tx+dz*c.tz;if(a<=.3||a>46)return;const dot=o.tx*c.tx+o.tz*c.tz,l=Math.abs(-dx*c.tz+dz*c.tx);if(l>(dot<-.4?1.1:1.65)+(Math.abs(dot)<.6?.6:0))return;const q=a-(o.len+c.len)/2;if(q<g){g=q;v=Math.max(0,o.v*dot)}});return [g,v]};
 const next=c=>{const n=c.d>0?c.e.b:c.e.a,[,,tx,tz]=at(c.e,c.d>0?c.e.L:0,c.d);let best=null,bw=0;for(const [e,d] of adj[n]||[]){if(e===c.e&&(adj[n].length>1||e.one))continue;const p=at(e,d>0?0:e.L,d),dot=p[2]*tx+p[3]*tz;if(dot<-.75&&adj[n].length>1)continue;
   let w=(dot>.8?3:1)*{T:5,p:4,L:1.2,s:3,l:1,t:2.2,u:.8,r:.35,M:5}[e.k]*(e.st?.6:1)*(e.loop?1:.12);if(c.e.ring&&e.ring)w=3.2;if(!c.e.ring&&e.ring)w=9;w*=.3+rnd();if(w>bw){bw=w;best=[e,d]}}return best};
 const prog=c=>c.d>0?c.s:c.e.L-c.s,pose=(c,u)=>{let e=c.e,d=c.d,s=u,ln=c.lane;if(u>e.L&&c.nx){s=u-e.L;[e,d]=c.nx;ln=c.nl}else if(u<0&&c.pv){[e,d,ln]=c.pv;s=e.L+u}
   const p=at(e,d>0?s:e.L-s,d),o=off(e,Math.min(ln,lanes(e)-1));let X=p[0]-p[3]*o,Z=p[1]+p[2]*o;const l=lagosTolls.lateral(X,Z,p[2],p[3],c.idx,c);return [X-p[3]*l,Z+p[2]*l,e]};
 const q=new T.Quaternion(),m4=new T.Matrix4(),A=V(),B=V(),up=V(0,1,0);
 function place(c){const a=pose(c,c.u-c.len*.36),b=pose(c,c.u+c.len*.36);let dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l>.4){c.tx=dx/l;c.tz=dz/l}c.x=(a[0]+b[0])/2;c.z=(a[1]+b[1])/2;let y=.07,y2=y;if(c.e.wd||c.nx&&c.nx[0].wd||c.pv&&c.pv[0].wd){const f=(x,z)=>{let b=0,bd=1e9;for(const e of [c.e,c.nx&&c.nx[0],c.pv&&c.pv[0]])if(e)for(let i=1;i<e.p.length;i++){const a=e.p[i-1],q=e.p[i],dx=q[0]-a[0],dz=q[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),d=(a[0]+t*dx-x)**2+(a[1]+t*dz-z)**2;if(d<bd){bd=d;b=e.y?e.y[i-1]+t*(e.y[i]-e.y[i-1]):0}}return b+.07};y=f(c.x,c.z);y2=f(c.x+c.tx,c.z+c.tz)}else if(c.e.deck||c.nx&&c.nx[0].deck||c.pv&&c.pv[0].deck){y=deckY(c.x,c.z,c.e.deck);y2=deckY(c.x+c.tx,c.z+c.tz,c.e.deck)}
  c.y=y;A.set(c.x,y,c.z);B.set(c.x+c.tx,y2,c.z+c.tz);m4.lookAt(B,A,up);m4.setPosition(A);VIM[c.ty].b.setMatrixAt(c.idx,m4)}
 const kill=c=>{c.act=false;VIM[c.ty].b.setMatrixAt(c.idx,hideM)};
 function spawn(px,pz,near,fx,fz){const c=pool.find(c=>!c.act);if(!c)return;for(let tr=0;tr<12;tr++){const a=rnd()*6.283,r=near?20+rnd()*250:150+rnd()*130,x=px+Math.cos(a)*r,z=pz+Math.sin(a)*r,l=grid.get(gk(x,z));if(!l)continue;const [e,s,w]=l[Math.floor(rnd()*l.length)];if(rnd()*7>w)continue;const d=e.one||rnd()<.5?1:-1,p=at(e,s,d),D2=Math.hypot(p[0]-px,p[1]-pz);
   if(near?D2<16:D2<120&&(p[0]-px)*fx+(p[1]-pz)*fz>0)continue;c.e=e;c.d=d;c.u=d>0?s:e.L-s;c.lane=Math.floor(rnd()*lanes(e));c.pv=null;c.nx=next(c);c.nl=c.nx?Math.min(c.lane,lanes(c.nx[0])-1):0;const o=pose(c,c.u);let ok=true;around(o[0],o[1],b=>{if((b.x-o[0])**2+(b.z-o[1])**2<90)ok=false});if(!ok)continue;
   c.act=true;c.v=W[e.k]*.6;c.wait=0;place(c);const k=hk(c.x,c.z);let h=H.get(k);if(!h)H.set(k,h=[]);h.push(c);return}}
 let fresh=true,sp=0;
 return {pool,at,edges:E,
  reset(){for(const c of pool)if(c.act)kill(c);fresh=true},
  // Established streams keep their own car-following. They now also respect these signals and merging cars.
  gap(st,c,gap){for(const s of st.stop){const g=s.s-c.s-c.len/2;if(g>-1.5&&g<60&&(state(s.si,s.g,t)===0||state(s.si,s.g,t)===1&&g>12))gap=Math.min(gap,Math.max(0,g+1.4))}if(pl&&Math.abs(c.x-pl.x)<300&&Math.abs(c.z-pl.z)<300){const a=ahead(c,true);if(a[0]<gap)gap=Math.max(0,a[0])}return gap},
  red(x,z,fx,fz){for(const s of D.stops){const e=E[s.e],p=at(e,s.d,s.dir),a=(p[0]-x)*fx+(p[1]-z)*fz;if(a>0&&a<55&&p[2]*fx+p[3]*fz>.85&&Math.abs(-(p[0]-x)*fz+(p[1]-z)*fx)<e.w/2+1&&(state(s.si,s.g,t)===0||state(s.si,s.g,t)===1&&a>14))return a-2.6}return null},
  update(dt,tt,p,f,v,cong){t=tt;pl={x:p.x,y:p.y,z:p.z,tx:f.x,tz:f.z,len:4.7,v,net:true};hash();
   const inside=isIn(p.x,p.z);let n=0;for(const c of pool)if(c.act){if((c.x-p.x)**2+(c.z-p.z)**2>330*330||!inside)kill(c);else n++}
   if(!inside)return;if(fresh){for(let i=n;i<N;i++)spawn(p.x,p.z,true,f.x,f.z);fresh=false}else if((sp+=dt)>.16&&n<N){sp=0;spawn(p.x,p.z,false,f.x,f.z)}
   for(const c of pool){if(!c.act)continue;const e=c.e,rem=e.L-c.u;let vt=W[e.k]*c.vf*(RK[e.k]<4?.55+.45*cong:1);vt=Math.min(vt,lagosTolls.cap(c.x,c.z,c.tx,c.tz));let [g,gv]=ahead(c);
    if(rem<26&&c.nx){const a=at(e,c.d>0?e.L:0,c.d),b=at(c.nx[0],c.nx[1]>0?0:c.nx[0].L,c.nx[1]),dot=a[2]*b[2]+a[3]*b[3];if(dot<.9)vt=Math.min(vt,Math.max(dot<.35?3.6:5.5,rem*.55));
     // give way to the ring, and from side streets to main roads
     const yieldTo=c.nx[0].ring&&!e.ring||RK[c.nx[0].k]<RK[e.k]&&dot<.8;if(yieldTo&&rem<13&&rem>3&&c.wait<6){const nd=nodes[c.d>0?e.b:e.a];let busy=false;around(nd[0],nd[1],o=>{if(o===c||o.e===e||Math.abs((o.y||0)-(c.y||0))>2.6)return;const dx=nd[0]-o.x,dz=nd[1]-o.z,l=Math.hypot(dx,dz);if(l<17&&o.v>.8&&(dx*o.tx+dz*o.tz)>-2)busy=true});if(busy){g=Math.min(g,rem-3);c.wait+=dt}}}
    if(e.stop)for(const s of e.stop)if(s.dir===c.d){const l=(c.d>0?s.d:e.L-s.d)-c.u-c.len/2,k=state(s.si,s.g,t);if(l>-1.5&&l<60&&(k===0||k===1&&l>12))g=Math.min(g,Math.max(0,l+1.4)),gv=0}
    if(c.v<.3){c.wait+=dt;if(c.jam===undefined)c.jam=0;c.jam+=dt}else{c.jam=0;if(c.v>4)c.wait=0}
    vt=Math.min(vt,Math.max(0,(g-2.6)/1.2+gv*.35));if(g<1.6)vt=0;if(c.jam>(Math.abs(c.x-p.x)<45&&Math.abs(c.z-p.z)<45?16:45)){kill(c);continue}
    c.v+=Math.max(-7.5*dt,Math.min(2.4*dt,vt-c.v));if(c.v<0)c.v=0;c.u+=c.v*dt;
    if(c.u>e.L){if(!c.nx){kill(c);continue}c.pv=[e,c.d,c.lane];c.u-=e.L;c.lane=c.nl;[c.e,c.d]=c.nx;c.nx=next(c);c.nl=c.nx?Math.min(c.lane,lanes(c.nx[0])-1):0;if(c.nx&&lanes(c.nx[0])>1&&lanes(c.e)===1)c.nl=lanes(c.nx[0])-1}
    place(c)}}
 }
}
// 4 m cells covered by the new decks, so nothing tall is planted through them
let shade=null;const under=(x,z)=>{if(!shade){shade=new Set();for(const e of D.graph)if(e.wd)for(let i=1;i<e.p.length;i++){const a=e.p[i-1],b=e.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,h=e.w/2+1.5;if(e.y[i]<.5)continue;for(let s=0;s<=l;s+=3)for(let o=-h;o<=h;o+=3){const X=a[0]+(b[0]-a[0])*s/l-(b[1]-a[1])/l*o,Z=a[1]+(b[1]-a[1])*s/l+(b[0]-a[0])/l*o;shade.add(Math.floor(X/4)+8192*Math.floor(Z/4))}}}return shade.has(Math.floor(x/4)+8192*Math.floor(z/4))};
return {on,under,island:(x,z)=>isles.some(P=>within(P,x,z)),blocked:(x,z)=>road(x,z)||isles.some(P=>within(P,x,z)),decode,covers,road,build,traffic,state,get data(){return D}}
})();
