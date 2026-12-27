// Civic Towers to 1004, Ozumba Mbadiwe. Observed cues and confidence are listed in docs/STREET-REFERENCE.md.
// Positions come from the existing OSM footprints. Heights, fin counts and wall panels are read from video and stay estimates.
window.buildCivic=function({T,S,V,site,markBox,label,path,sign,stone,glass,lights,leaves,crown,fx}){
 const matte=o=>new T.MeshStandardMaterial(o),paper=0xe9e6da,white=0xf4f2ea,steel=0x99a4ab,slate=0x27383e,al=0xb5c5c6;
 const beacon=matte({color:0xffffff,roughness:.7,emissive:0xdfe9ff,emissiveIntensity:0});
 const curtain=matte({roughness:.12,metalness:.05,envMapIntensity:1.5});
 const tex=(w,h,draw,rx,ry)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.encoding=T.sRGBEncoding;if(rx)t.repeat.set(rx,ry);return t};
 let seed=90210;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

 // Chainage lookup by eastings; the route itself is read only.
 const N=1600,xs=Array.from({length:N+1},(_,i)=>path.getPointAt(i/N).x);
 const D=x=>{let i=xs.findIndex(v=>v>=x);if(i<1)return i<0?path.len:0;return (i-1+(x-xs[i-1])/(xs[i]-xs[i-1]))/N*path.len};
 const at=(d,o,y=0)=>{const u=Math.min(1,Math.max(0,d/path.len)),p=path.getPointAt(u),t=path.getTangentAt(u);return V(p.x-o*t.z,y,p.z+o*t.x)};
 const yaw=d=>{const t=path.getTangentAt(Math.min(1,d/path.len));return Math.atan2(t.z,t.x)*180/Math.PI};
 // Lagos-bound carriageway centreline, copied from the mapped road.
 const WB=new T.CatmullRomCurve3([[1395,-1756],[1474,-1769],[1554,-1776],[1776,-1795],[1828,-1804],[1869,-1810],[1904,-1817],[1985,-1839],[2148,-1894],[2194,-1905],[2232,-1909],[2289,-1903],[2325,-1892]].map(p=>V(p[0],0,p[1])),false,'centripetal');
 const wbLen=WB.getLength(),wx=Array.from({length:801},(_,i)=>WB.getPointAt(i/800).x);
 const wbAt=(x,o,y=0)=>{let i=wx.findIndex(v=>v>=x);i=Math.max(1,i<0?800:i);const u=(i-1+(x-wx[i-1])/(wx[i]-wx[i-1]))/800,p=WB.getPointAt(Math.min(1,Math.max(0,u))),t=WB.getTangentAt(Math.min(1,Math.max(0,u)));return V(p.x-o*t.z,y,p.z+o*t.x)};
 function ribbon(P,y0,y1,mat,span=2){ // vertical wall with continuous UVs
  const p=[],uv=[],ix=[];let s=0;P.forEach((v,i)=>{if(i)s+=v.distanceTo(P[i-1]);p.push(v.x,y0,v.z,v.x,y1,v.z);uv.push(s/span,y0/span,s/span,y1/span);if(i){const a=i*2-2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;S.add(m);return m}
 function deck(A,B,y,mat,span=5){const p=[],uv=[],ix=[];let s=0;A.forEach((a,i)=>{const b=B[i];if(i)s+=a.distanceTo(A[i-1]);p.push(a.x,y,a.z,b.x,y,b.z);uv.push(0,s/span,a.distanceTo(b)/span,s/span);if(i){const k=i*2-2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);const m=new T.Mesh(g,mat);m.receiveShadow=true;S.add(m);return m}
 const run=(f,a,b,st)=>{const P=[];for(let x=a;x<b;x+=st)P.push(f(x));P.push(f(b));return P};

 const block=matte({side:T.DoubleSide,roughness:.95,map:tex(256,256,(g,w,h)=>{g.fillStyle='#6d6a63';g.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let c=-1;c<5;c++){const l=92+rnd()*34|0;g.fillStyle=`rgb(${l+4},${l},${l-8})`;g.fillRect((c+(r%2)*.5)*w/4+2,r*h/8+2,w/4-4,h/8-4)}for(let i=0;i<900;i++){g.fillStyle=rnd()<.5?'rgba(20,20,16,.14)':'rgba(190,184,166,.1)';g.fillRect(rnd()*w,rnd()*h,2+rnd()*7,1+rnd()*9)}})});
 const rubble=matte({side:T.DoubleSide,roughness:1,map:tex(256,256,(g,w,h)=>{g.fillStyle='#8c8577';g.fillRect(0,0,w,h);for(let i=0;i<330;i++){const l=78+rnd()*56|0;g.fillStyle=`rgb(${l+8},${l+2},${l-7})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,9+rnd()*13,7+rnd()*8,rnd()*3,0,7);g.fill()}})});
 const stock=m=>{m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'wall'};for(const [m,d] of [[block,.03],[rubble,.07]]){stock(m);lagosUltraHooks.pom(m,d)}
 const cream=matte({side:T.DoubleSide,roughness:.9,color:0xd9cdb6}),hoardGreen=matte({side:T.DoubleSide,roughness:.7,color:0x3f7a5f}),hoardDark=matte({side:T.DoubleSide,roughness:.7,color:0x23282b});
 const apron=matte({roughness:.95,color:0xa9a496});

 // World-space dressing, bucketed into 150 m sites so culling distances are measured from the right place.
 function strip(){const m=new Map(),g=x=>{const k=Math.floor(x/150);if(!m.has(k)){const o=[k*150+75,-1830];m.set(k,Object.assign(site(o[0],o[1]),{o}))}return m.get(k)};
  return {box:(x,y,z,...a)=>{const c=g(x);c.box(x-c.o[0],y,z-c.o[1],...a)},beam:(x,y,z,b,h,l,...a)=>{const c=g(x);c.beam(x-c.o[0],y,z-c.o[1],b-c.o[0],h,l-c.o[1],...a)},finish(){for(const c of m.values())c.finish()}}}

 // ---- Civic Towers, OSM 531627775 and 525198075 ----
 {
  const {box,beam,finish,plate}=site(1712,-1826,-5),tb=site(1722,-1831,-5);markBox(1715,-1827,63,49);
  // Pale ribbed podium, 49 x 34 m footprint; recessed entrance bay and dark-teal corner boxes.
  const W=49,Z=34,px=9,B=(x,y,z,w,h,d,c,m)=>box(x+px,y,z,w,h,d,c,m);
  B(0,5.6,0,W-1,11.2,Z-1,0xb9b6ad);
  for(const [a,b] of [[-15.2,17],[14.6,12]]){for(let i=0;i<b/1.5;i++)B(a-b/2+i*1.5+.75,5.9,Z/2-.35,1.2,8.7,.3,i%3?0xcdcac0:0xc4c1b7);B(a,10.7,Z/2-.2,b+.6,1.2,.5,0xd9d7cf)}
  for(let i=0;i<21;i++)B(-W/2+.35,5.9,-Z/2+1.6+i*1.5,.3,8.7,1.2,i%3?0xcdcac0:0xc4c1b7);B(-W/2+.2,10.7,0,.5,1.2,Z,0xd9d7cf);
  B(-22.2,5.4,Z/2-1.6,5.4,8.6,4.2,0x1f6a69,curtain);B(22.4,5.4,Z/2-1.6,4.4,8.6,4.2,0x163f42,curtain);
  for(let i=0;i<5;i++){B(-22.2,1.6+i*1.9,Z/2+.55,5.4,.08,.08,0x6f9a98);B(-24.4+i*1.1,5.4,Z/2+.55,.07,8.6,.08,0x6f9a98)}
  B(2.6,6.2,Z/2-1.2,9,11.4,1.6,0x24585a,curtain);for(const s of [-1,1])B(2.6+s*3.3,6.6,Z/2-.2,2.7,12.4,1.4,0xd3d4d2);for(let i=0;i<4;i++)B(2.6,2.4+i*2.6,Z/2-.3,4,.1,.2,0x9fb5b4);
  B(0,11.7,0,W,.8,Z,0xe2e0d8);B(0,3.6,Z/2+1.6,12,.3,3.6,0xc9c7c0);
  B(-2,12.9,0,42,1.8,31,0x1d3d40,curtain);B(-2,14.1,0,43.5,.9,32,0xdcdad2);
  // 35 x 26 m tower; panels vary slightly, as the real curtain wall does in raking light.
  const H=54,y0=14.5;box(0,y0+H/2,0,35,H,26,0x4f7c7b,curtain);
  for(const s of [-1,1]){
   for(let j=0;j<15;j++)for(let k=0;k<12;k++){const c=[0x6c9896,0x719d9b,0x679391,0x76a3a1][rnd()*4|0];box(-16.05+k*2.92,y0+1.8+j*3.6,s*13.03,2.82,3.42,.1,c,rnd()<.05?lights:curtain)}
   for(let j=0;j<15;j++)for(let k=0;k<9;k++)box(s*17.53,y0+1.8+j*3.6,-11.55+k*2.89,.1,3.42,2.79,[0x527f7d,0x578583,0x4d7977][rnd()*3|0],rnd()<.05?lights:curtain);
   for(let j=0;j<=15;j++){box(0,y0+j*3.6,s*13.1,35.2,.1,.08,0x6d9896);box(s*17.6,y0+j*3.6,0,.08,.1,26.2,0x608886)}
  }
  box(0,y0+H+.5,0,35.6,1,26.6,0x2b5a5a);box(0,y0+H+2.4,0,20,3,15,0xc9ccc9);box(0,y0+H+5.2,0,11,2.8,9.5,0xe7e8e4);
  // Slim white lattice spire. Floodlit after dark in the March 2026 night drive.
  const L=11;for(let i=0;i<L;i++){const f=j=>3.6*Math.pow(1-j/(L+.6),1.15)+.16,a=f(i),b=f(i+1),h=y0+H+6.6+i*2.3;for(const s of [-1,1])for(const t of [-1,1]){beam(s*a,h,t*a,s*b,h+2.3,t*b,.3,white,beacon);if(t>0)beam(s*a,h,a,-s*b,h+2.3,b,.13,white,beacon);else beam(a*t,h,s*a,b*t,h+2.3,-s*b,.13,white,beacon)}box(0,h,0,a*2,.18,a*2,white,beacon)}
  plate('CIVIC',-12+px,10.7,Z/2+.2,8,1.5,null,'#5d6468');plate('TOWERS',14.4+px,10.7,Z/2+.2,9.4,1.5,null,'#5d6468');
  plate('CIVIC  CENTRE  TOWERS',px-W/2-.05,10.7,0,25,1.5,null,'#5d6468','',-Math.PI/2);
  finish();label('Civic Towers',1712,100,-1826)
 }

 // ---- The Civic Centre, OSM 224261453: four floors that step outwards, angled steel fins, sail blades and a barrel truss ----
 {
  const sail=matte({roughness:.5,metalness:.25,envMapIntensity:1.1});
  sail.userData.geo=(()=>{const s=new T.Shape();s.moveTo(-.1,-.5);s.lineTo(.12,-.5);s.lineTo(.5,.02);s.lineTo(.36,.5);s.lineTo(-.34,.02);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);g.clearGroups();return g})();
  const {box,beam,plate,finish}=site(1873,-1839,-14);markBox(1873,-1839,63,48);
  box(0,.09,1,54,.14,38,0x989388);
  const F=[[31,18,0,4.6],[34,21,4.6,4.4],[39,25,9.4,4.4],[42,29,14.2,4.6]];
  for(const [i,[w,d,y,h]] of F.entries()){
   box(0,y+h/2,0,w,h,d,i?0xe3decd:0xb6ae9b);
   if(i){box(0,y+.25,0,w+1,.7,d+1,0xeeeadb);for(const s of [-1,1]){box(0,y+h-.5,s*(d/2+.06),w-1,.75,.1,0x3a4448,glass);box(s*(w/2+.06),y+h-.5,0,.1,.75,d-1,0x3a4448,glass)}}
   else for(const s of [-1,1])for(let k=0;k<7;k++)box(-12.6+k*4.2,2.2,s*(d/2+.08),2.7,3.4,.14,0x39474b,glass)
  }
  box(0,18.9,0,43.4,.7,30.4,0xeeeadb);
  // Eight fins on each long side, rising outwards past the roof edge.
  for(const s of [-1,1])for(let k=0;k<8;k++){const x=-18.4+k*5.26;beam(x,.6,s*10.2,x,21.8,s*18.4,.78,k%2?0xb9c2c7:0xc5ccd0,sail.steel||stone)}
  // Sail blades at both ends.
  for(const s of [-1,1])for(const [k,z] of [-10.5,-3.6,3.6,10.5].entries())box(s*(23.4+(k%3?1.5:0)),12.4+(k%3?1:0),z,8.6,25.5+(k%3?2.4:0),.7,k%3?0xe2e7ea:0xd3dade,sail,s<0?.2:-.2);
  // Barrel truss along the long axis.
  const arch=x=>19.2+6.2*(1-(x/19)**2);
  for(const z of [-7,-2.4,2.4,7]){for(let k=0;k<12;k++){const a=-19+k*38/12,b=a+38/12;beam(a,arch(a),z*(1-.12*Math.abs(a)/19),b,arch(b),z*(1-.12*Math.abs(b)/19),.24,white)}}
  for(let k=0;k<=12;k++){const x=-19+k*38/12,y=arch(x);beam(x,y,-7,x,y+.5,0,.16,white);beam(x,y,7,x,y+.5,0,.16,white);if(k<12){const b=x+38/12;beam(x,y,-7,b,arch(b),7,.13,white);beam(x,y,7,b,arch(b),-7,.13,white)}}
  for(const [i,n] of ['THE','CIVIC','CENTRE'].entries())plate(n,[-10,0,10.6][i],6.9,11.35,[4,6,7.4][i],1.7,null,'#3b3f42');
  finish();label('The Civic Centre',1873,34,-1839)
 }

 // ---- Two towers under construction, as filmed January 2026 and still netted in October 2026 uploads ----
 function frame({x,z,a,w,d,floors,fh,net,slab,mast}){
  const {box,beam,finish}=site(x,z,a),H=floors*fh;
  box(0,H/2,0,w*.62,H,d*.55,0x6a6458);
  for(let i=0;i<=floors;i++)box(0,i*fh,0,w,.34,d,slab);
  for(const s of [-1,1]){for(let k=0;k<=5;k++)box(-w/2+.6+k*(w-1.2)/5,H/2,s*(d/2-.5),.7,H,.7,slab);for(let k=1;k<3;k++)box(s*(w/2-.5),H/2,-d/2+k*d/3,.7,H,.7,slab)}
  const M=matte({color:0xffffff,roughness:.95,transparent:false});
  if(net)for(let i=0;i<floors;i+=2){for(let k=0;k<4;k++)if(rnd()<.4)box(-w*.375+k*w/4,(i+1)*fh,d/2+.25,w/4-.2,fh*2-.3,.08,[0x5f8d76,0x6b9a82,0x557f6a][rnd()*3|0],M);for(const s of [-1,1])if(rnd()<.7)box(s*(w/2+.25),(i+1)*fh,0,.08,fh*2-.2,d-.4,[0x5d8a73,0x64927b][rnd()*2|0],M)}
  else for(let i=1;i<floors-3;i++)for(let k=0;k<5;k++)if(rnd()<.7)for(const s of [-1,1])box(-w*.4+k*w/5,i*fh+fh*.45,s*(d/2-.25),w/5-.9,fh*.55,.12,[0x9b8468,0x8a7359,0xa9977b][rnd()*3|0]);
  for(const [mx,mz,c,top,jib] of mast){for(let y=0;y<top;y+=6)for(const s of [-1,1]){beam(mx+s*.7,y,mz,mx+s*.7,y+6,mz,.2,c);beam(mx-s*.7,y,mz,mx+s*.7,y+6,mz,.12,c)}if(jib){beam(mx-jib*.35,top,mz,mx+jib,top,mz,.6,c);beam(mx,top+5,mz,mx+jib*.8,top+.4,mz,.14,c);beam(mx,top+5,mz,mx-jib*.33,top+.4,mz,.14,c);beam(mx,top-4,mz,mx,top+5,mz,.8,c);box(mx-jib*.33,top-.9,mz,2.4,1.8,1.4,0x8f8b83)}}
  finish()
 }
 markBox(1956,-1892,60,40);markBox(2167,-1933,60,44);
 frame({x:1952,z:-1892,a:-23,w:26,d:17,floors:29,fh:3.3,net:true,slab:0xb3a791,mast:[[2,9.6,0x2f9a63,99,0]]});
 frame({x:1984,z:-1912,a:-23,w:22,d:17,floors:27,fh:3.3,net:true,slab:0xa99e8a,mast:[[12,-3,0x3b9a6a,99,24]]});
 frame({x:2167,z:-1936,a:-20,w:44,d:22,floors:26,fh:3.3,net:false,slab:0xb9ad99,mast:[[-6,12.4,0xb8402f,95,26],[24,6,0xb8402f,84,22]]});
 label('Metropolitan Towers · under construction',1960,108,-1896);label('Quantum Luxury Towers · under construction',2167,100,-1936);

 // ---- North frontage: Lagos-bound carriageway edge, car parks and quay ----
 {
  const fwd=(a,b,o)=>run(x=>wbAt(x,o),a,b,6);
  for(const [a,b,mat,h] of [[1662,1682,cream,1.25],[1692,1766,cream,1.25],[1784,1812,cream,1.1],[1858,1930,cream,1],[1936,2062,hoardGreen,2.6],[2076,2262,hoardDark,2.6]])ribbon(fwd(a,b,-8.7),0,h,mat);
  // Quay line sampled from the shipped water mask, 4 m cells.
  const Q=[[1640,-1852],[1680,-1864],[1720,-1864],[1760,-1868],[1800,-1861],[1840,-1872],[1880,-1899],[1920,-1919],[1940,-1926]],q=x=>{let i=Q.findIndex(p=>p[0]>=x);i=Math.max(1,i<0?Q.length-1:i);const [a,b]=[Q[i-1],Q[i]];return V(x,0,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))};
  deck(run(x=>wbAt(x,-8.7),1650,1938,8),run(q,1650,1938,8),.022,apron);ribbon(run(q,1650,1938,8),-.3,.75,cream);
  const {box,beam,finish}=strip();
  // Railings over the cream wall, white pillared fence west of the towers, globe lamps.
  for(let x=1693;x<1766;x+=.55){const p=wbAt(x,-8.7);box(p.x,1.75,p.z,.06,1,.06,0x8d9292)}for(let x=1692;x<1764;x+=6){const a=wbAt(x,-8.7),b=wbAt(x+6,-8.7);beam(a.x,2.2,a.z,b.x,2.2,b.z,.09,0x8d9292)}
  for(let x=1512;x<1650;x+=4.6){const p=wbAt(x,-8.9),n=wbAt(x+4.6,-8.9);box(p.x,1.35,p.z,.55,2.7,.55,0xe9e7e0);box(p.x,2.85,p.z,.8,.22,.8,0xf3f1ea);beam(p.x,.45,p.z,n.x,.45,n.z,.35,0xd9d6cd);for(const y of [1.1,1.7,2.2])beam(p.x,y,p.z,n.x,y,n.z,.1,0xe9e7e0)}
  for(const x of [1674,1700,1724,1748,1790,1808,1864,1888,1912,1930]){const p=wbAt(x,-10.2);box(p.x,2.1,p.z,.13,4.2,.13,0x15191b);box(p.x,4.1,p.z,1.5,.09,.09,0x15191b);for(const s of [-1,1])box(p.x+s*.7,4.42,p.z,.42,.46,.42,0xf4efe2,lights)}
  // Parked cars in the two lots, boats at the quay.
  const paints=[0xd9dadb,0x23262a,0x8a8f94,0xb9bcc0,0x5b1f22,0x263a56];
  for(const [x0,x1,z0,rows] of [[1752,1806,-1826,3],[1902,1932,-1850,3]])for(let r=0;r<rows;r++)for(let x=x0;x<x1;x+=2.9)if(rnd()<.8){const z=z0-r*11+rnd()*.5,c=paints[rnd()*6|0];box(x,.68,z,1.8,.7,4.4,c);box(x,1.24,z-.15,1.55,.5,2.3,0x55636b);box(x,1.5,z-.15,1.45,.08,1.9,c)}
  for(const x of [1896,1908,1921]){const p=q(x);box(p.x+3,.7,p.z-9,2.8,1.2,8,0xf1f2f0);box(p.x+3,1.7,p.z-8.4,2.1,1,3.4,0x39505c,glass)}
  // Totem between the towers and the centre.
  box(1801,7,-1842,2.6,14,.7,0xeceae3);box(1801,13.1,-1841.6,2.62,2.2,.2,0x23343b);for(let i=0;i<5;i++)box(1801,3+i*1.8,-1841.6,1.9,.5,.1,0x8b9296);
  finish();
  const s=site(1756,wbAt(1756,-8.2).z,-5);s.box(0,1.1,0,7.5,2.2,.6,0xd9cdb6);s.plate('CIVIC|TOWERS',0,1.25,.34,5.4,1.7,null,'#4b4a45');s.finish()
 }

 // ---- South frontage: Law School wall and pickets, then the 1004 block wall ----
 const O=10.35,treeline=[];
 {
  const J=[D(1812),D(1866)],sg=D(1452),W=(a,b,y0,y1,m,o=O)=>ribbon(run(d=>at(d,o),a,b,6),y0,y1,m);
  const {box,beam,finish}=strip();
  const pillar=(d,h,c=0x77736a,w=.42)=>{const p=at(d,O);box(p.x,h/2,p.z,w,h,w,c)};
  // Block wall with hoardings, x 1240 to the school sign.
  W(D(1240),sg-11,0,2.7,block);for(let d=D(1240);d<sg-11;d+=4.2)pillar(d,2.85);
  // Sign wall: Council of Legal Education / Nigerian Law School.
  W(sg-10,sg+10,0,2.7,cream);
  const sp=at(sg,O-.12),ss=site(sp.x,sp.z,yaw(sg)+180);ss.plate('COUNCIL OF LEGAL EDUCATION|NIGERIAN LAW SCHOOL',0,1.55,.05,13.5,1.7,null,'#3a2c22');ss.finish();
  // Rubble plinth, dark coping, pale vertical pickets.
  for(const [a,b] of [[sg+11,D(1560)],[D(1570),D(1726)],[D(1738),D(1772)]]){
   W(a,b,0,1.35,rubble);deck(run(d=>at(d,O-.28),a,b,6),run(d=>at(d,O+.3),a,b,6),1.36,hoardDark);
   const old=(a+b)/2>D(1700);for(let d=a;d<b;d+=.62){const p=at(d,O+.05);box(p.x,2.05,p.z,.17,1.4,.12,old?0xbfa889:0xe4e2da)}
   for(let d=a;d<b-4;d+=4){const p=at(d,O+.12),n=at(d+4,O+.12);for(const y of [1.7,2.4])beam(p.x,y,p.z,n.x,y,n.z,.1,0xd2cfc5)}
  }
  W(D(1774),J[0],0,2.5,block);
  // 1004 boundary: continuous dark block wall on concrete piers, Adetokunbo Ademola to Ligali Ayorinde side.
  W(J[1],D(2492),0,3.1,block);for(let d=J[1];d<D(2492);d+=4.2)pillar(d,3.3,0x6f6c65,.5);
  // Traffic signals and side-road plate at the Civic Centre junction.
  if(!window.lagosRoads?.on)for(const [d,o,r] of [[J[0]+2,8.9,-1],[J[1]-3,8.9,-1],[J[0]+5,-7.4,1]]){const p=at(d,o),q=at(d,o+r*5.4);box(p.x,3.3,p.z,.2,6.6,.2,0x8e9496);beam(p.x,6.5,p.z,q.x,7,q.z,.16,0x8e9496);for(const v of [q,p]){const y=v===q?6.4:3.4;box(v.x-.25,y,v.z,.34,1.15,.42,0x14181a);[0x7a1512,0x6b5110,0x1fae5c].forEach((c,i)=>box(v.x-.45,y+.36-i*.36,v.z,.06,.25,.25,c,i===2?lights:stone))}}
  const np=at(J[1]+4,O-.35),ns=site(np.x,np.z,yaw(J[1])+180);ns.plate('ADETOKUNBO ADEMOLA ST',0,2.5,.06,4.4,.62,'#efece2','#23262a');ns.finish();
  // Roadside hoardings. Their faces are registered with app/billboards.js and show the campaign artwork.
  let nb=0;const board=(d,w,h,y)=>{const p=at(d,O-.55);lagosAds.add({id:'EX-OZUMBA-'+(++nb),x:p.x,z:p.z,yaw:-yaw(d)*Math.PI/180+Math.PI,clear:y,support:'none',faces:[{w,h,yaw:0,kind:'static'}]});for(const s of [-.45,0,.45]){const t=at(d+s*w,O+.1);box(t.x,(y+h)/2,t.z,.18,y+h,.18,0x2a2d2f)}for(let k=-1;k<2;k++){const t=at(d+k*w*.3,O-.4),u=at(d+k*w*.3,O-1.9);beam(t.x,y+h,t.z,u.x,y+h+.7,u.z,.08,0x24282a);box(u.x,y+h+.68,u.z,.5,.14,.3,0x24282a)}};
  board(D(1300),17,4.6,.5,1);board(D(1392),19,4.8,.4,2);board(D(1792),18,4.8,.7,0);board(D(1905),15,3.6,.5,1);board(D(2120),16,4.2,.4,2);board(D(2352),17,4.4,.4,0);
  // The face-on screen at the east corner is BP-CIVIC in the advertising registry.
  // Murals on the 1004 wall, reported from the 21 November 2026 reopening clip. Original artwork.
  const mural=new T.MeshStandardMaterial({roughness:.9,side:T.DoubleSide,map:tex(1024,128,(g,w,h)=>{const C=['#c8452f','#e9a62b','#1f7a6d','#254a84','#efe2c4','#6d2f5c','#101820'];g.fillStyle='#d9c9a4';g.fillRect(0,0,w,h);for(let i=0;i<46;i++){g.fillStyle=C[rnd()*7|0];const x=rnd()*w,y=rnd()*h,s=16+rnd()*46;g.beginPath();if(i%3==0){g.arc(x,y,s*.6,0,7)}else if(i%3==1){g.moveTo(x,y-s);g.lineTo(x+s,y+s*.7);g.lineTo(x-s,y+s*.7)}else for(let k=0;k<5;k++)g.rect(x+k*14,0,7,h);g.fill()}for(let i=0;i<7;i++){const x=70+i*142;g.fillStyle='#3a2018';g.beginPath();g.ellipse(x,h*.5,24,34,0,0,7);g.fill();g.fillStyle=C[i];g.beginPath();g.ellipse(x,h*.26,33,17,-.2,0,7);g.fill()}})});
  for(const [a,b] of [[2196,2232],[2262,2300],[2392,2424]]){const m=ribbon(run(d=>at(d,O-.06),D(a),D(b),4),.25,2.85,mural,1),uv=m.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/20.8,i%2)}
  finish();
  for(const [a,b,n] of [[1262,1440,8],[1462,1560,8],[1604,1664,4],[1874,1904,3],[2010,2110,4],[2300,2480,9]])for(let i=0;i<n;i++)treeline.push([D(a+(b-a)*(i+.3+rnd()*.4)/n),13+rnd()*2.6,6.2+rnd()*2.6]);
 }
 const canopy=(()=>{ // leaf clumps over a dark core, normals point outwards so the crown shades as one mass
  const p=[],n=[],c=[],core=new T.SphereGeometry(.4,7,5).toNonIndexed(),q=core.attributes.position,a=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();
  for(let i=0;i<q.count;i++){a.fromBufferAttribute(q,i);p.push(a.x,a.y,a.z);a.normalize();n.push(a.x,a.y,a.z);c.push(.5,.5,.5)}
  for(let i=0;i<270;i++){const y=1-2*(i+.5)/270,t=i*2.39996,k=Math.sqrt(1-y*y);a.set(Math.cos(t)*k,y,Math.sin(t)*k);u.set(rnd()-.5,rnd()-.5,rnd()-.5).cross(a).normalize();w.crossVectors(a,u);const s=.055+rnd()*.05,d=.38+rnd()*.13,l=.7+rnd()*.45;
   for(let j=0;j<3;j++){const g=j*2.094+rnd(),x=Math.cos(g)*s,z=Math.sin(g)*s,o=d+(rnd()-.4)*.1;p.push(a.x*o+u.x*x+w.x*z,a.y*o+u.y*x+w.y*z,a.z*o+u.z*x+w.z*z);n.push(a.x,a.y,a.z);c.push(l,l,l)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  const m=matte({roughness:.9,vertexColors:true,side:T.DoubleSide});fx.foliage(m);m.userData.geo=g;return m})();
 // Broad canopies behind the walls, palms by the junction and on the median.
 for(let i=0;i<treeline.length;i+=6){const o=at(treeline[i][0],0),s=site(o.x,o.z);for(const [d,off,h] of treeline.slice(i,i+6)){const p=at(d,off);s.box(p.x-o.x,h*.4,p.z-o.z,.5,h*.8,.5,0x54422f);for(let j=0;j<4;j++){const a=j*2.1+d;s.box(p.x-o.x+Math.cos(a)*(j?2.3:0),h+(j?0:1.6)+(j%2)*.5,p.z-o.z+Math.sin(a)*(j?2.3:0),j?6.6:6,j?4.6:4.4,j?6.6:6,[0x55793f,0x496b37,0x638847][j%3],canopy)}}s.finish()}
 {const o=at(D(1800),0),s=site(o.x,o.z);for(const [x,off] of [[1664,-9.4],[1694,-9.4],[1878,14],[1884,18],[1948,13.5],[1956,13]]){const p=at(D(x),off);s.tree(p.x-o.x,p.z-o.z,7.4)}s.finish()}

 // ---- Median: twin-panel solar lights and lit poster boxes, replacing the generic brackets here only ----
 for(let d=2060;d<3400;d+=300){
  const o=at(d,0),{box,beam,finish}=site(o.x,o.z),P=(k,off)=>{const p=at(k,off);return [p.x-o.x,p.z-o.z]};
  for(let k=d;k<Math.min(d+300,3400);k+=50){
   const [x,z]=P(k,-7.7),t=path.getTangentAt(k/path.len);if(window.lagosRoads?.road(x+o.x,z+o.z))continue;box(x,4.7,z,.17,9.4,.17,0xc3c7c6);
   for(const s of [-1,1]){const a=P(k,-7.7),b=P(k,-7.7+s*1.9);beam(a[0],9.3,a[1],b[0],9.75,b[1],.1,0x2a2f31);const c=P(k,-7.7+s*1.35);box(c[0],9.72,c[1],1.15,.07,1.7,0x17233a);box(c[0],9.62,c[1],.4,.05,.9,0xf3f3e6,lights)}
   if((k-d)%150===50){const [u,v]=P(k+18,-7.6);box(u,2.1,v,.16,4.2,.16,0x1d2022);box(u,4.9,v,.3,1.8,1.15,0x1d2022);lagosAds.add({id:'EX-MEDIAN-'+Math.round(k),x:u+o.x,z:v+o.z,yaw:Math.PI/2,clear:4.1,depth:.3,support:'none',faces:[{w:1,h:1.65,yaw:0,kind:'static'},{w:1,h:1.65,yaw:Math.PI,kind:'static'}]})}
  }
  finish()
 }
 return {beacon,concrete:[D(1836),3344],zone:[2040,3400]}
};
