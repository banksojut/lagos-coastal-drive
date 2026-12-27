// Local facade axes follow the mapped street bearings. Doors and fenestration are illustrative.
window.buildOzumba=function({fx,T,S,V,markBox,label,CHUNKS,curve,points,sign}){
 const KIT=!!window.lagosRoads?.on;const lit=[],matte=M=>new T.MeshStandardMaterial(M),unit=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,8,6),up=V(0,1,0);
 let seed=1982;const roll=()=>((seed=seed*16807%2147483647)/2147483647);
 const stone=matte({roughness:.76}),glass=matte({roughness:.24,metalness:.23}),lights=matte({emissive:0xffb86a,emissiveIntensity:0}),leaves=matte({roughness:.94});
 const crown=matte({roughness:.78});fx.foliage(crown);glass.metalness=.04;glass.roughness=.13;glass.envMapIntensity=1.44;
 // Curved pinnate leaves with individual tapered leaflets.
 const palm=matte({roughness:.78,side:T.DoubleSide});fx.foliage(palm);
 const palmGeo=(()=>{
  const pts=[],shades=[];
  function triangle(a,b,c,l){pts.push(...a,...b,...c);for(const i of [1,2,3])shades.push(l,l,l)}
  for(let j=0;j<15;j++){
   const theta=j*2.4,c=Math.cos(theta),s=Math.sin(theta),length=3.1+.7*Math.sin(j*9),lift=3.6-j*.24;
   const at=(u,v=0,y=0)=>[length*u*c-v*s,u*(lift+1.6)-u*u*3.2+y,length*u*s+v*c];
   for(let k=0;k<18;k++){
    const t=k/18,b=(k+1)/18;
    triangle(at(t,-.046),at(t,.046),at(b,-.046),.85);
    triangle(at(b,-.046),at(t,.046),at(b,.046),.85);
    if(k<2)continue;
    for(const d of [-1,1]){
     const w=.7*Math.sin(Math.PI*t)**.62;
     triangle(at(t),at(t+.08),at(t+.15,w*d,-w*.72),.72+.26*Math.sin(j+k*1.7))
    }
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));geo.computeVertexNormals();palm.vertexColors=true;return geo
 })();
 const white=0xf8f3e6,slate=0x27383e,cream=0xe2d3b7,al=0xb5c5c6;
 function site(X,Z,angle=0){
  const a=angle*Math.PI/180,co=Math.cos(a),si=Math.sin(a),dirs=new T.Quaternion().setFromAxisAngle(up,-a),batch=new Map();
  const at=(x,y,z)=>V(X+x*co-z*si,y,Z+x*si+z*co);
  function box(x,y,z,w,h,d,c,m=stone,rz=0,rx=0){
   if(!batch.has(m))batch.set(m,[]);
   const q=dirs.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)));
   batch.get(m).push([new T.Matrix4().compose(at(x,y,z),q,V(w,h,d)),c])
  }
  function beam(x,y,z,b,h,l,r,c,m=stone){
   const A=at(x,y,z),B=at(b,h,l),diff=B.clone().sub(A);
   if(!batch.has(m))batch.set(m,[]);
   batch.get(m).push([new T.Matrix4().compose(A.lerp(B,.5),new T.Quaternion().setFromUnitVectors(up,diff.clone().normalize()),V(r,diff.length(),r)),c])
  }
  function pane(x,y,z,w,h,d=.2,col=0x315665){
   const on=roll()<.18;box(x,y,z,w,h,d,on?0x516465:col,on?lights:glass)
  }
  function finish(){
   for(const [m,parts] of batch){
    const mesh=new T.InstancedMesh(m.userData.geo||(m===palm?palmGeo:m===leaves||m===crown?sphere:unit),m,parts.length);
    parts.forEach(([M,c],i)=>{mesh.setMatrixAt(i,M);mesh.setColorAt(i,new T.Color(c).convertSRGBToLinear())});
    mesh.castShadow=mesh.receiveShadow=true;S.add(mesh);CHUNKS.push({m:mesh,x:X,z:Z,r:1750})
   }
  }
  function tree(x,z,h=6){
   if(h>=6||Math.cos(x+z)>.12){box(x,h*.5,z,.31,h,.31,0x765638);box(x,h,z,1,1,1,0x617c25,palm);return}
   box(x,h*.38,z,.32,h*.76,.32,0x69503c);
   for(let j=0;j<5;j++)box(x+Math.cos(1.26*j)*1.55,h+roll()*1.5,z+Math.sin(1.26*j)*1.55,4,3.8,4,[0x486334,0x35532a,0x627934][j%3],crown)
  }
  function text(t,x,y,z,w,bg,fg){
   const p=new T.Mesh(new T.PlaneGeometry(w,w*.16),new T.MeshBasicMaterial({map:sign(t,800,128,bg,fg,62)}));
   p.position.copy(at(x,y,z));p.rotation.y=-a;S.add(p)
  }
  function plate(t,x,y,z,w,h,bg,fg,style='',yaw=0){
   const cv=document.createElement('canvas');cv.width=1024;cv.height=Math.round(1024*h/w);
   const ctx=cv.getContext('2d'),H=cv.height;
   if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,1024,H)}
   if(style==='road'){
    ctx.strokeStyle='white';ctx.lineWidth=7;ctx.strokeRect(12,12,1000,H-24)
   }
   ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
   const lines=t.split('|'),dy=H/lines.length;
   ctx.font=style==='hotel'?'italic bold '+dy*.97+'px Georgia':'bold '+dy*.74+'px Arial';
   lines.forEach((l,i)=>ctx.fillText(l,512,(i+.54)*dy,style==='road'?920:1010));
   const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false}));
   m.position.copy(at(x,y,z));m.rotation.y=-a+yaw;S.add(m);CHUNKS.push({m,x:X,z:Z,r:350})
  }
  function fence(z,start,end,y=1.85){
   const w=end-start,x=(end+start)/2;
   box(x,.34,z,w,.68,.48,0x797979);box(x,y,z,w,.1,.13,slate);
   for(let j=start;j<end;j+=.35)box(j,y/2,z,.048,y,.05,slate);
   for(let j=start;j<end;j+=4.2)box(j,y/2,z,.25,y+.2,.36,0xccccbb)
  }
  return {box,beam,pane,finish,tree,text,plate,fence}
 }
 // Radisson Blu • OSM 411651549
 {
  const {box,pane,text,tree,finish,plate,fence,beam}=site(358,-1483,-2);markBox(358,-1483,146,34);
  box(0,.09,22,144,.12,25,0x8a8880);
  box(0,.055,36,145,.039,20,0x877e73);
  for(let i=-12;i<=12;i++){
   box(i*5,.08,38,.07,.008,7,0x544f49);
   if(Math.abs(i)>3)box(i*5,.31,38,4.9,.46,1.4,0x4f752a)
  }
  for(const side of [-1,1]){
   box(side*42,10,0,56,20,21,white);
   for(let j=0;j<13;j++)for(let i=0;i<4;i++){
    const x=side*(16.4+j*4.24),y=6.3+i*3.52;
    box(x,y,10.65,2.82,2.55,.35,0x27796c,glass);box(x,y+.86,10.87,2.8,.09,.12,white);box(x,y-1.32,10.85,3,.16,.86,al);
    box(x,y,10.86,.09,2.6,.12,white);box(x+side*1.48,y,10.98,.19,2.9,.9,white);
    pane(x,y,-10.57,2.65,2.5)
   }
   for(let i=0;i<13;i++)pane(side*(16.4+i*4.24),2.1,10.6,3.9,3.7);
   box(side*42,20.3,0,57,.54,22,al);box(side*69,10,0,4,20,22,0xb69470);
   for(let j=0;j<3;j++)tree(side*(24+j*17),22,6+j)
  }
  box(0,11,0,29,22,23,slate);
  for(let x=-13;x<=13;x+=2){pane(x,10,11.6,1.9,19,.3,0x395563);box(x,10,11.85,.1,20,.14,al)}
  for(let x of [-14,-7,7,14])box(x,10,12,.62,20,.8,white);
  box(0,22.7,1,37,.7,32,0x534637);box(0,22.2,1,36,.25,31,cream);
  box(0,6.1,18,25,.65,15,slate);for(const x of [-11,11])box(x,3,24,.6,6,.6,al);
  box(0,20.32,12.35,29,3.52,.46,0x172633);
  plate('Radisson',-1.45,20.33,12.61,13,3.38,null,'white','hotel');plate('BLU',6.55,20.2,12.62,2.86,2.86,'#0061b7','white');
  for(let i=0;i<6;i++)box(0,2+i*3.02,11.94,27,.11,.18,al);
  for(let i=-6;i<=6;i++)box(i*1.8,6.55,18,.13,.28,15,al);
  for(const side of [-1,1]){
   for(let j=0;j<3;j++){
    const y=1.42-j*.41,z=28+j*1.82;
    box(42*side,y/2,z,56,y,1.85,0x77695b);
    box(42*side,y+.42,z,55.8,.84,1.69,[0x365225,0x629328,0x889739][j]);
    for(let i=0;i<20;i++)box(side*(15+i*2.8),y+.84,z,3.3,.56+roll()*.3,1.7,i%2?0x608124:0x82a633,leaves)
   }
   for(let j=0;j<4;j++){let x=side*(14+j*2.3);box(x,5,26,.1,10,.1,al);box(x+.68,8.6,26,1.36,2.6,.09,j%2?0x034c96:0xfafafa)}
   fence(34,side<0?-70:18,side<0?-18:70);
   box(side*11,1.35,30,5,2.7,3,0x939087);box(side*11,2.24,31.55,4.9,.9,.14,slate,glass);box(side*11,3,30,6,.31,4,white);
   for(let j=0;j<4;j++)box(side*7, .55,27+j*1.45,.25,1.1,.25,slate)
  }
  plate('Radisson',-33,1.95,34.52,9,2.35,'#152a39','white','hotel');plate('BLU',-27.37,1.95,34.53,2.35,2.35,'#0759b7','white');
  finish();label('Radisson Blu Anchorage',358,30,-1483)
 }
 const path=curve(points);
 const civic=buildCivic({T,S,V,site,markBox,label,path,sign,stone,glass,lights,leaves,crown,fx}),inCivic=d=>d>=civic.zone[0]&&d<=civic.zone[1];
 // Four mapped long, cranked 1004 blocks, with the low-rise courtyard fabric behind them.
 const wings=[[[1863,-1702],[1916,-1702],[1965,-1730]],[[2122,-1701],[2167,-1674],[2225,-1673]],[[2284,-1700],[2330,-1673],[2387,-1674]],[[2421,-1784],[2464,-1748],[2483,-1698]],[[2064,-1796],[2085,-1812],[2106,-1828]],[[2227,-1861],[2254,-1859],[2281,-1858]]];
 for(const [ix,chain] of wings.entries()){
  const pal=ix?{rail:0x4a4238,col:0xc79a45,band:0xb58a3e,end:0xd2a94f}:{rail:0x3b302c,col:0x95513f,band:0xa35a47,end:0xc9623e};
  const [x,z]=chain[1];markBox(x,z,ix>3?34:113,ix>3?30:48);
  for(let wing=0;wing<2;wing++){
   const [a,b]=chain[wing],[u,v]=chain[wing+1],w=Math.hypot(u-a,v-b),{box,pane,finish}=site((a+u)/2,(b+v)/2,Math.atan2(v-b,u-a)*180/Math.PI);
   box(0,22,0,w,44,12,0xb29f83);box(0,44.3,0,w+.8,.6,14,cream);
   for(const s of [-1,1]){
    for(let j=0;j<14;j++){
     const k_=n=>n%2===0;let y=1.62+j*3.12;
     box(0,y,s*6.02,w,2.55,.2,0x474a44);
     box(0,y-1.28,s*6.84,w,.25,2.05,0xdbd4bf);
     box(0,y-.74,s*7.68,w,.84,.16,k_(j)?pal.band:pal.rail);
     for(let k=0;k<9;k++){
      const q=w*((k+.5)/9-.5);
      pane(q,y,s*6.23,3.8,2.32,.24,roll()>.5?0x567282:0x3c4d56);
      
      if(roll()>.55)box(q+1.5,y+.2,s*6.69,1.1,.77,.56,white)
     }
    }
    for(let j=0;j<=9;j++)box(w*(j/9-.5),22,s*7,.34,44,2,pal.col)
   }
   for(const e of [-1,1]){box(e*(w/2+.2),22,0,.5,44.6,14.4,pal.end);for(let j=1;j<14;j+=2)box(e*(w/2+.9),j*3.12,1.5,1.3,1.1,4.2,j%4===1?pal.end:0xb9a68c)}
   finish()
  }
  const {box,finish}=site(x,z);box(0,23,0,8,46,18,ix?0xcbb78f:0xb9775f);
  for(let i=0;i<14;i++)box(0,2+i*3.1,-9.1,3.8,1.3,.35,0x516572,glass);
  finish()
 }
 label('1004 Estate',2167,56,-1674);
 // Oriental • offset wings, glazed bays, ochre belt courses and projecting eaves.
 for(const [x,z,bearing,w,d,h] of [[3331,-1396,-10,68,25,48],[3431,-1404,-16,89,35,52]]){
  markBox(x,z,w+12,d+25);const {box,pane,beam,text,finish,tree,plate}=site(x,z,bearing);
  const face=d/2,wall=0xf3dbc2,trim=0x86573a;
  box(0,h/2,0,w,h,d,wall);
  for(let s of [-1,1]){
   for(let i=0;i<14;i++){
    const y=(i+.52)*h/14;
    for(let j=-6;j<=6;j++)pane(j*w/14,y,s*(face+.14),w/14*(Math.abs(j)<4?.91:.48),h/20,.32,0x54788a);
    for(let j=-2;j<=2;j++)pane(s*(w/2+.1),y,j*d/6,.25,h/20,d/9,0x597b90);
    box(0,y-h/31,s*(face+.38),w*.55,.37,.7,white)
   }
   for(let j of [-1,1]){
    box(s*w*.345,h*.515,j*(face+.58),w*.098,h*1.03,1.4,cream);
    for(let y=0;y<12;y++)box(s*w*.345,2+y*h/14,j*(face+1.33),1.9,1.83,.2,0x4c7183,glass)
   }
   box(s*w*.43,h*.5,face+.7,.7,h,1.5,white);
   box(s*w*.34,h+1.3,0,12,3.6,d+2,wall);
   box(s*w*.34,h+3.4,0,16,.62,d+6,trim)
  }
  for(const y of [8,h-7,h-.3])box(0,y,0,w+3,.6,d+4,trim);
  for(let side of [-1,1]){
   box(0,h+2,side*d/4,w+4,.5,d*.58,0x514944,stone,0,side*.23);
   beam(-w*.53,h+1,side*(face+2),-w*.47,h,side*face,.41,trim);
   beam(w*.53,h+1,side*(face+2),w*.47,h,side*face,.41,trim)
  }
  box(0,5,face+6,32,9,11,0x4d777c,glass);
  for(let j=-3;j<=3;j++)box(5*j,4.5,face+11.55,.52,9,.52,white);
  box(0,9.6,face+6,35,.8,14,cream);box(0,4.3,face+10,35,.5,12,cream);
  for(const side of [-1,1]){
   for(const t of [-1,1]){
    beam(side*(w*.5-4),h+.4,t*(face+1),side*(w*.5+3),h+1.9,t*(face+3),.63,trim);
    beam(side*w*.34,h+3.4,t*(face+2),side*(w*.34+9),h+4,t*(face+3),.48,trim)
   }
   for(let j=0;j<5;j++)box(side*(w*.34-4+j*2),h*.52,face+1.36,.17,h*.94,.3,white);
   for(let j=0;j<4;j++)box(side*(w/2+.31),h/2,(j-1.5)*d/4,.41,h,.49,white)
  }
  if(w<80){
   box(0,11.04,face+12.7,34,2.7,.6,wall);box(0,12.49,face+12.7,36,.28,1.3,trim);
   plate('ORIENTAL  HOTEL',0,11.14,face+13.1,24,2.64,null,'#582219');
   plate('◎',-w*.345,h-8,face+1.62,5,5,'#efdfc8','#832b26');
   for(let j=0;j<6;j++){box(-30+j*2,6,face+17,.14,12,.14,al);box(-29.3+j*2,10.6,face+17,1.36,2.6,.08,[0x078040,0xffffff,0xbc3520][j%3])}
   box(0,.1,face+17,80,.13,32,0x998779);
   for(let j=0;j<8;j++)box(0,.22+j*.2,face+19-j*.55,15,.4+j*.34,.6,cream)
  }
  for(let j of [-1,1])tree(j*(w*.38),face+12,6);
  finish()
 }
 label('Lagos Oriental Hotel',3395,62,-1396);
 // Street dressing in small batches so distant scenery can be culled.
 // Eastbound plates. Chainages projected from the mapped street intersections.
 for(const [d,name] of [[286,'KOFO ABAYOMI ST'],[1300,'BHOJSONS WAY'],[2023,'ADEYEMO ALAKIJA ST'],[2580,'ADETOKUNBO ADEMOLA ST'],[3344,'SIR SAMUEL MANUWA ST'],[3665,'BISHOP ABOYADE COLE ST'],[3810,'LIGALI AYORINDE ST'],[4095,'CHIEF YESUFU ABIODUN WAY']]){
  const u=d/path.len,t=path.getTangentAt(u),p=path.getPointAt(u),{box,plate,finish}=site(p.x-8.75*t.z,p.z+8.75*t.x,90+Math.atan2(t.z,t.x)*180/Math.PI);
  box(0,1.95,0,.13,3.9,.13,slate);box(0,3.54,0,4.8,.94,.12,white);
  plate(name+'  →',0,3.54,.08,4.78,.92,'#005b43','white','road');finish()
 }
 for(const [d,name] of [[974,'↑  LEKKI   /   EPE|RADISSON BLU  ↖'],[2316,'↑  LEKKI   /   EPE|CIVIC CENTRE  ↖'],[2760,'↑  LEKKI   /   EPE|1004 ESTATE   →'],[4140,'↑  LEKKI   /   EPE|ORIENTAL HOTEL  ↖']]){
  const u=d/path.len,t=path.getTangentAt(u),p=path.getPointAt(u),{box,plate,finish}=site(p.x,p.z,90+Math.atan2(t.z,t.x)*180/Math.PI);
  box(6.8,4,0,.23,8,.23,al);box(3.6,7.1,0,6.6,.25,.24,al);
  plate(name,3.5,7.2,.24,6.72,2.64,'#075841','white','road');finish()
 }
 for(let k=0;k<path.len-1;k+=360){
  const origin=path.getPointAt(k/path.len),{box,beam,tree,finish}=site(origin.x,origin.z);
  function coord(d,o,y){const u=Math.min(1,d/path.len),p=path.getPointAt(u),t=path.getTangentAt(u);return [p.x-origin.x-o*t.z,y,p.z-origin.z+o*t.x]}
  for(let d=k;d<Math.min(k+360,path.len-4);d+=4){
   for(let o of [-1.8,1.8])if(!KIT&&d%12===0)beam(...coord(d,o,.115),...coord(d+3.6,o,.115),.115,white);
   if(d<240||d>4450)continue;
   if(!KIT)beam(...coord(d,5.9,.21),...coord(d+4,5.9,.21),.36,d%8===0?0x333435:white);
   if(!KIT)beam(...coord(d,-6,.22),...coord(d+4,-6,.22),.38,d%8===0?0x282c31:white);
   if(!KIT&&d%48===0&&!inCivic(d)){
    beam(...coord(d,-6.6,0),...coord(d,-6.6,10),.18,0x515860);
    beam(...coord(d,-6.6,10),...coord(d,-4,10.6),.16,0x515860);
    beam(...coord(d,-5,10.6),...coord(d,-3.8,10.6),.23,white,lights);
    const [x,,z]=coord(d,10,0);if(roll()>.18)tree(x,z,4+roll()*2)
   }
   if(d%120===0&&!inCivic(d)){
    // Roadside traders on the verge, with trays and parasols.
    for(let i=0;i<2;i++){
     const [x,,z]=coord(d+i*1.6,7.6,0),skin=0x673921;
     box(x,1.08,z,.44,.72,.29,i?0xe4b12c:0x266fa1);
     box(x,1.61,z,.29,.36,.29,skin,leaves);
     for(const s of [-1,1]){box(x+s*.12,.42,z,.18,.81,.21,0x303847);beam(x+s*.23,1.35,z,x+s*.3,1,z-.25,.12,skin)}
     box(x,.96,z-.38,.86,.08,.5,0xa78458);
     for(let j=0;j<5;j++)box(x-.32+j*.16,1.09,z-.36,.13,.2,.14,j%2?0x91d8ff:0xff7733)
    }
    const [x,,z]=coord(d,9,0);box(x,1.23,z,.06,2.46,.06,slate);box(x,2.5,z,3,.64,3,0xb63d29,leaves)
   }
  }
  finish()
 }
 return {path,lights,beacon:civic.beacon,concrete:civic.concrete}
}
