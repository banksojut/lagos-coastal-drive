// City-wide land cover and trees. Data: app/land.js, built by pipeline/land.py. Notes: docs/CITY.md.
window.lagosCity={
 landTexture(T){const t=new T.Texture(),i=new Image();i.onload=()=>{t.needsUpdate=true};i.src=LAND.img;t.image=i;t.flipY=false;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;return t},
 trees({T,S,fx,LMB}){
  const a=LAND.trees.split(',').map(Number),P=[];let x=0,z=0;for(let i=0;i<a.length;i+=2){x+=a[i];z+=a[i+1];
   if(lagosAds.sight(x,z)||x>1900&&x<2520&&z<-1600&&z>-1990||LMB.some(b=>x>b[0]-6&&x<b[1]+6&&z>b[2]-6&&z<b[3]+6)||window.lagosRoads?.on&&([[0,0],[2.4,0],[-2.4,0],[0,2.4],[0,-2.4]].some(([a,b])=>lagosRoads.road(x+a,z+b))||lagosRoads.under(x,z)||x<-200&&lagosIsland.hit(x,z)))continue;P.push([x,z])}
  if(window.lagosRoads?.on)for(const p of lagosRoads.data.points)if(p.t===9&&!lagosAds.sight(p.x,p.z)&&!lagosRoads.under(p.x,p.z)&&!(p.x<-200&&lagosIsland.hit(p.x,p.z)))P.push([p.x,p.z,.72]);
  // One small mesh per tree: trunk and three faceted lobes. Baked shade keeps it readable without shadows.
  let seed=4321;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pos=[],nor=[],col=[],v=new T.Vector3();
  const put=(g,shade)=>{g=g.toNonIndexed();const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(...shade(p.getY(i)))}};
  const tr=new T.CylinderGeometry(.16,.27,4,5,1,true);tr.translate(0,2,0);put(tr,()=>[.33,.24,.15]);
  for(const [cx,cy,cz,r] of [[0,6.1,0,2.7],[1.7,5,1.1,2.1],[-1.6,5.2,-1,2.2]]){const g=new T.SphereGeometry(r,7,5),p=g.attributes.position;
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+.16*Math.sin(v.x*3.1+cx)*Math.cos(v.z*2.7+v.y*2);p.setXYZ(i,v.x*k+cx,v.y*k*.78+cy,v.z*k+cz)}put(g,y=>{const k=.55+.45*Math.min(1,Math.max(0,(y-3.4)/4));return [k,k,k]})}
  const g=new T.BufferGeometry();for(const [k,d] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(k,new T.Float32BufferAttribute(d,3));
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});fx.foliage(m);
  const I=new T.InstancedMesh(g,m,P.length),M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),C=new T.Color();
  P.forEach(([x,z,f=1],i)=>{const s=(.8+rnd()*.75)*f;q.setFromAxisAngle(up,rnd()*6.28);I.setMatrixAt(i,M.compose(v.set(x,0,z),q,new T.Vector3(s,s*(.85+rnd()*.35),s)));I.setColorAt(i,C.set(['#5d7f3f','#4f7337','#6d8c47','#44682f'][rnd()*4|0]).convertSRGBToLinear())});
  I.castShadow=I.receiveShadow=true;I.userData.range=[950,2400];S.add(I);this.count=P.length
 }
};
