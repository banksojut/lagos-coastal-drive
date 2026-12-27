// Toll plazas T01, T02 and T03. Three different structures, one lane model: signs, barriers, collision and traffic read the same state.
// Passage is free. Evidence, lane counts and what is estimated: docs/TOLLS.md.
window.lagosTolls=(()=>{
 const L=TOLLS.map(t=>{const N=[Math.sin(t.yaw),Math.cos(t.yaw)],R=[Math.cos(t.yaw),-Math.sin(t.yaw)],lanes=[];
  for(let i=0;i<t.lanes;i++){const e=(i+.5-t.lanes/2)*t.pitch;lanes.push({i,e,dir:e>0?1:-1,open:!t.closed.includes(i)})}
  const o={...t,n:t.lanes,N,R,lanes,y:0,isl:t.ground?7:6.5};
  // every approach lane feeds the booths nearest to it, in order, so paths never cross
  o.group=dir=>{const s=t.src[dir>0?'p':'n'];return s.map((_,k)=>lanes.filter(l=>l.dir===dir&&s.reduce((b,v,j)=>Math.abs(v-Math.abs(l.e))<Math.abs(s[b]-Math.abs(l.e))?j:b,0)===k))};
  o.plan=()=>{o.g={1:o.group(1),'-1':o.group(-1)}};o.plan();return o});
 const q=new URLSearchParams(location.search).get('tolls');   // ?tolls=T01:0,1,21;T03:  lists closed lanes
 if(q!==null)for(const p of q.split(';')){const [id,c]=p.split(':'),t=L.find(t=>t.id===id);if(t){const s=new Set((c||'').split(',').filter(Boolean).map(Number));for(const l of t.lanes)l.open=!s.has(l.i)}}
 const near=(x,z,d)=>{for(const t of L)if(Math.abs(x-t.x)<d&&Math.abs(z-t.z)<d)return t},sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const loc=(t,x,z)=>{const dx=x-t.x,dz=z-t.z;return [dx*t.N[0]+dz*t.N[1],dx*t.R[0]+dz*t.R[1]]};       // [along, across]
 function pick(t,e,dir,key){const s=t.src[dir>0?'p':'n'],a=Math.abs(e);let b=0;s.forEach((v,j)=>{if(Math.abs(v-a)<Math.abs(s[b]-a))b=j});
  let o=t.g[dir][b].filter(l=>l.open);if(!o.length)o=t.lanes.filter(l=>l.dir===dir&&l.open).sort((p,q)=>Math.abs(Math.abs(p.e)-a)-Math.abs(Math.abs(q.e)-a)).slice(0,1);return o.length?o[key%o.length]:null}
 // Sideways shift, to the right of travel, that leads a vehicle through its booth.
 // A vehicle (mem) keeps the booth it chose until it has left the plaza, unless that lane closes.
 function lateral(x,z,tx,tz,key,mem){const t=near(x,z,240);if(!t){if(mem&&mem.toll)mem.toll=null;return 0}const [s,e]=loc(t,x,z),d=-(tx*t.N[0]+tz*t.N[1]);if(Math.abs(d)<.6)return 0;const dir=d>0?1:-1,end=t.ground?150:t.apron[1]-6,w=sm((end-Math.abs(s))/(end-t.apron[0]*.75));
  if(w<=0||e*dir<0&&Math.abs(e)>2||Math.abs(e)>t.n*t.pitch/2+3){if(mem)mem.toll=null;return 0}let l=mem&&mem.toll;if(!l||!l.open||l.dir!==dir||!t.lanes.includes(l)||Math.abs(l.e-e)>30){l=pick(t,e,dir,key);if(mem)mem.toll=l}return l?(Math.abs(l.e)-Math.abs(e))*w:0}
 // Approach speed: slow before the split, crawl through the booth, pick up again on the way out.
 function cap(x,z,tx,tz){const t=near(x,z,170);if(!t)return 99;const [s,e]=loc(t,x,z);if(Math.abs(e)>t.n*t.pitch/2+3)return 99;const d=-(tx*t.N[0]+tz*t.N[1]);if(Math.abs(d)<.6)return 99;const to=d>0?s:-s,far=t.ground?130:75;return to>12?(to>far?99:5.5+(to-12)*.13):to>-14?5.5:to>-60?5.5+(-14-to)*.3:99}
 // Solid parts: booth islands, and the barrier arm of any closed lane.
 function blocks(x,z,y=0){const t=near(x,z,75);if(!t||Math.abs(y-t.y)>2)return false;const [s,e]=loc(t,x,z),W=t.n*t.pitch/2;if(Math.abs(e)>W+1.2)return false;if(Math.abs(s)<t.isl){const k=(e+W)/t.pitch,r=Math.abs(k-Math.round(k))*t.pitch;if(r<1.3)return true}
  if(Math.abs(s)<1.6){const l=t.lanes[Math.floor((e+W)/t.pitch)];if(l&&!l.open)return true}return false}
 let arms,arrow,cross,ctx;const HID=[];
 function refresh(){const {T,V}=ctx,M=new T.Matrix4(),Q=new T.Quaternion(),Q2=new T.Quaternion(),up=V(0,1,0),zx=V(0,0,1);let a=0,g=0,c=0;
  for(const t of L)for(const l of t.lanes){const at=(s,e,y)=>V(t.x+t.N[0]*s+t.R[0]*e,t.y+y,t.z+t.N[1]*s+t.R[1]*e),hinge=l.e+t.pitch/2-.55,s0=l.dir*-2.2;
   // arm pivots at the island on the driver's side
   Q.setFromAxisAngle(up,t.yaw);Q2.setFromAxisAngle(zx,l.open?-1.35:0);const h=at(s0,hinge,1.05);M.compose(h,Q.clone().multiply(Q2),V(1,1,1));arms.setMatrixAt(a++,M);
   for(const f of [1,-1]){Q.setFromAxisAngle(up,t.yaw+(f>0?0:Math.PI));const p=at(f*(t.depth/2+.32),l.e,t.height-.25);M.compose(p,Q,V(1,1,1));if(l.open&&f===l.dir)arrow.setMatrixAt(g++,M);else cross.setMatrixAt(c++,M)}}
  arrow.count=g;cross.count=c;for(const m of [arms,arrow,cross])m.instanceMatrix.needsUpdate=true}
 function build({T,S,V,CHUNKS,heightAt,mAsph,mDeck,mBarr,strip,add,indexLine,label}){
  ctx={T,V};const B=[],C=[],box=(t,s,e,y,ds,de,h,col)=>B.push([t,s,e,y,ds,de,h,col]),col=(t,s,e,r,y0,y1,c)=>C.push([t,s,e,r,y0,y1,c]);
  for(const t of L){if(!t.ground&&window.linkAxis){ // centre the bridge plaza on the drawn deck
    const A=window.linkAxis;let k=1;A.forEach((p,i)=>{if(i&&i<A.length-1&&Math.hypot(p.x-t.x,p.z-t.z)<Math.hypot(A[k].x-t.x,A[k].z-t.z))k=i});const u=A[k-1],v=A[k+1],l=Math.hypot(v.x-u.x,v.z-u.z);let tx=(u.x-v.x)/l,tz=(u.z-v.z)/l;if(tx*t.N[0]+tz*t.N[1]<0){tx=-tx;tz=-tz}const o=(t.x-A[k].x)*tx+(t.z-A[k].z)*tz;t.x=A[k].x+tx*o;t.z=A[k].z+tz*o;t.yaw=Math.atan2(tx,tz);t.N=[tx,tz];t.R=[Math.cos(t.yaw),-Math.sin(t.yaw)]}
   if(!t.ground)t.y=heightAt(t.x,t.z);const W=t.n*t.pitch,D=t.depth,H=t.height,n=t.n;
   for(let i=0;i<=n;i++){const e=(i-n/2)*t.pitch,edge=i===0||i===n;
    box(t,0,e,.16,t.isl*2,edge?.9:1.3,.32,'#b9b6ab');
    if(!edge)for(const f of [-1,1])box(t,f*(t.isl+(t.ground?17:8)),e,.075,t.ground?34:16,.16,.02,'#e9e8e2');
    for(const f of [-1,1]){for(let k=0;k<4;k++)box(t,f*(t.isl-.35),e,.42+k*.2,.5,edge?.8:1.2,.2,k%2?'#f1efe8':'#c3202a')}            // striped noses
    if(!edge&&(t.id!=='T03'||i%1===0)){box(t,0,e,1.5,t.id==='T01'?3:2.4,1.15,2.3,t.id==='T02'?'#c9cdcc':'#e9e7de');box(t,0,e,1.95,t.id==='T01'?3.04:2.44,1.2,.85,'#2c3b42');box(t,0,e,2.72,t.id==='T01'?3.4:2.8,1.5,.12,'#d6d3c8');
     for(const f of [-1,1])box(t,f*3.4,e,.85,.45,.35,1.1,'#dfe0dc')}
   }
   if(t.form==='flat'){ // Admiralty Circle: thin dark roof in a blue rim, grey walkway running to the office on the south side
    box(t,0,0,H+.25,D-1,W+2,.3,'#454a4d');for(const f of [-1,1]){box(t,f*(D/2),0,H+.3,.5,W+3,.95,'#1c62b8');box(t,0,f*(W/2+1.3),H+.3,D,.5,.95,'#1c62b8')}
    box(t,-1,8,H+1.7,4.2,W+30,2.4,'#b7b6ae');box(t,-1,8,H+1.8,4.26,W+30,.8,'#39474e');box(t,-1,W/2+20,4.2,10,13,8.4,'#dcd8cc');for(const y of [2.2,5.4])box(t,-1,W/2+20,y,10.1,13.1,1.3,'#33454d');
    for(let i=1;i<n;i+=2)for(const f of [-1,1])col(t,f*5.2,(i-n/2)*t.pitch,.24,.3,H+.2,'#e4e3dd')}
   if(t.form==='wings'){ // Link Bridge: three staggered folded roofs on white columns, centre one highest
    for(const [e,w,h,tilt] of [[-W/3.05,W/2.7,H-.35,.35],[0,W/2.6,H+.75,.2],[W/3.05,W/2.7,H-.1,-.35]]){for(const f of [-1,1])box(t,f*D/4,e,h+.3+(f>0?tilt:0)*.6,D/2+.3,w,.22,'#e6e4dc');box(t,0,e,h+.12,D*.9,w*.2,.4,'#c8c6be');for(const f of [-1,1])box(t,f*D/2,e,h+.34+(f>0?tilt:0)*.6,.22,w+.3,.62,'#d3d2cb')}
    for(let i=0;i<=n;i++)for(const f of [-1,1])if(i%2===0||i===3||i===5)col(t,f*5,(i-n/2)*t.pitch,.17,.3,H+.4,'#f1f0ea');
    for(let i=0;i<n;i++)for(const f of [-1,1])box(t,f*(D/2+.18),(i-n/2+.5)*t.pitch+1.35,H+.55,.1,1.15,1.15,'#1f5bb5')}
   if(t.form==='box'){ // Conservation Plaza: deep white roof slab on many slim columns, grey service band behind the screen
    box(t,0,0,H+.6,D,W+3,1.15,'#ecebe5');box(t,0,0,H+.02,D+.5,W+3.4,.18,'#c9c8c1');for(const f of [-1,1])box(t,f*(D/2+.05),0,H+.62,.12,W+3.1,.32,'#8d9293');box(t,-2.5,-W/3,H+1.9,4,10,1.5,'#cfcdc5');
    for(let i=0;i<=n;i++)for(const f of [-1,1])col(t,f*4.6,(i-n/2)*t.pitch,.2,.3,H+.05,'#e9e8e2');box(t,2,W/2+16,3.6,11,16,7.2,'#cfc8b8');box(t,2,W/2+16,7.6,12,17,.8,'#a99c84')}
   for(const f of [-1,1])for(let i=0;i<n;i++){box(t,f*(D/2+.15),(i-n/2+.5)*t.pitch,H-.25,.28,1.05,1.05,'#121517');box(t,f*(D/2-.9),(i-n/2+.5)*t.pitch-1.2,H-.35,.55,.2,.2,'#e9ebea')}  // lane signal box, camera housing
   if(t.ground)for(const a of [-1,1])for(const f of [-1,1])col(t,a*(t.apron[0]+18),f*(W/2+2.4),.16,0,14,'#9aa0a2');
   if(!t.ground)widen(t)}
  // The bridge deck widens for the plaza: extra lanes, outer walls and support on both sides.
  function widen(t){const [f,e]=t.apron,W=t.n*t.pitch/2+1.1;for(const sd of [-1,1]){const P=[],O=[],I2=[];for(let s=-e;s<=e;s+=4){const k=sm((Math.abs(s)-f)/(e-f)),w=W+(10.2-W)*k,x=t.x+t.N[0]*s,z=t.z+t.N[1]*s,y=heightAt(x,z);P.push([s,w,y]);O.push(V(x+t.R[0]*w*sd,y,z+t.R[1]*w*sd));I2.push(V(x+t.R[0]*9*sd,y,z+t.R[1]*9*sd))}
    const A=sd>0?I2:O,Bb=sd>0?O:I2,lift=(L,d)=>L.map(p=>V(p.x,p.y+d,p.z));add(strip(lift(Bb,.028),lift(A,.028),6),mAsph);add(strip(lift(A,-1.3),lift(Bb,-1.3),6),mDeck,1);add(strip(lift(O,-1.3),lift(O,.1),6),mDeck,1);
    const wl=(o,h)=>O.map((p,i)=>V(p.x+t.R[0]*sd*o,p.y+h,p.z+t.R[1]*sd*o));for(const [a,b,c,d] of [[-.28,0,-.28,1],[-.28,1,0,1],[0,1,0,0]])add(strip(wl(a,b),wl(c,d),6),mBarr,1);
    // drivable strips over the new deck
    for(const o of [10.1,14.2]){const Q=P.map(([s,w,y])=>V(t.x+t.N[0]*s+t.R[0]*sd*Math.min(o,w-2.7),y,t.z+t.N[1]*s+t.R[1]*sd*Math.min(o,w-2.7)));indexLine(Q,6,'Lekki - Ikoyi Bridge',true,true)}
    for(let s=-e+14;s<e;s+=26){const w=W+(10.2-W)*sm((Math.abs(s)-f)/(e-f));if(w>12)col(t,s,sd*(w-2.6),.8,-t.y,-1.2,'#cac7c0')}}}
  const g=new T.BoxGeometry(1,1,1),M=new T.Matrix4(),Q=new T.Quaternion(),up=V(0,1,0),mk=(geo,Ls,f)=>{const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.68,metalness:.06}),Ls.length);Ls.forEach((b,i)=>{f(b);m.setMatrixAt(i,M);m.setColorAt(i,new T.Color(b[7]||b[6]).convertSRGBToLinear())});m.castShadow=m.receiveShadow=true;m.userData.range=[900,2000];S.add(m)};
  mk(g,B,([t,s,e,y,ds,de,h])=>{Q.setFromAxisAngle(up,t.yaw);M.compose(V(t.x+t.N[0]*s+t.R[0]*e,t.y+y,t.z+t.N[1]*s+t.R[1]*e),Q,V(de,h,ds))});
  mk(new T.CylinderGeometry(1,1,1,8),C,([t,s,e,r,y0,y1])=>{Q.identity();M.compose(V(t.x+t.N[0]*s+t.R[0]*e,t.y+(y0+y1)/2,t.z+t.N[1]*s+t.R[1]*e),Q,V(r,y1-y0,r))});
  const total=L.reduce((a,t)=>a+t.n,0),tile=f=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#050706';x.fillRect(0,0,64,64);x.lineWidth=9;x.lineCap='round';f(x);x.stroke();const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return new T.MeshBasicMaterial({map:t,toneMapped:false})};
  const sq=new T.PlaneGeometry(.92,.92);arrow=new T.InstancedMesh(sq,tile(x=>{x.strokeStyle='#2dff76';x.moveTo(32,10);x.lineTo(32,52);x.moveTo(15,36);x.lineTo(32,53);x.lineTo(49,36)}),total);cross=new T.InstancedMesh(sq,tile(x=>{x.strokeStyle='#ff3224';x.moveTo(13,13);x.lineTo(51,51);x.moveTo(51,13);x.lineTo(13,51)}),total*2);
  // striped arm, 3.1 m, hinged at its right end
  const seg=[],cc=[];for(let i=0;i<6;i++){const b=new T.BoxGeometry(.5,.12,.08);b.translate(-.35-i*.5,0,0);seg.push(b);const n=b.attributes.position.count,k=new T.Color(i%2?'#f4f2ea':'#d0202a').convertSRGBToLinear(),a=new Float32Array(n*3);for(let j=0;j<n;j++)a.set([k.r,k.g,k.b],j*3);b.setAttribute('color',new T.BufferAttribute(a,3))}
  arms=new T.InstancedMesh(T.BufferGeometryUtils.mergeBufferGeometries(seg),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),total);
  for(const m of [arrow,cross,arms]){m.frustumCulled=false;S.add(m)}refresh();
  for(const t of L)label(t.name,t.x,t.y+20,t.z);
  return {keep:[arrow,cross,arms]}
 }
 // Shift a recorded driving line so that it passes through a booth.
 const bend=P=>P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,d=lateral(p[0],p[1],tx,tz,0);return [p[0]-tz*d,p[1]+tx*d]});
 return {list:L,lateral,cap,blocks,build,bend,loc,set(id,open){const t=L.find(t=>t.id===id);t.lanes.forEach((l,i)=>{l.open=typeof open==='function'?open(l):open[i]!==false});if(arms)refresh()},
  update(p){for(const m of [arrow,cross,arms])m.visible=L.some(t=>Math.abs(p.x-t.x)<900&&Math.abs(p.z-t.z)<900)}}
})();
