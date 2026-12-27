// Draw-submission work only. Runs once after the scene is built; no simulation, route or input state is touched.
// Each stage can be switched off for A/B checks: ?noperf=depth,ground,instances,merge,cars (or ?noperf=all).
(()=>{
const off=new Set((new URLSearchParams(location.search).get('noperf')||window.NOPERF||'').split(',').filter(Boolean));
const on=k=>!off.has(k)&&!off.has('all');
window.lagosPerf={on,

 // Standard 24-bit depth lets phone GPUs reject hidden pixels early. gl_FragDepth (logarithmic depth) prevents that.
 useLogDepth(tier){
  if(!on('depth'))return true;
  try{const gl=document.createElement('canvas').getContext('webgl2',{depth:true});const bits=gl?gl.getParameter(gl.DEPTH_BITS):0;gl?.getExtension('WEBGL_lose_context')?.loseContext();return bits<24}catch{return true}
 },
 // Nearest geometry each camera can see. The cockpit view keeps the original value.
 near:mode=>mode===1?.3:mode===2?4:1,

 // The ground and lagoon are flat. Dense grids only mattered for per-vertex logarithmic depth on WebGL 1.
 flat(R,w,h,fine){return on('ground')&&R.capabilities.isWebGL2?[w,h]:fine},

 finish({T,R,S,CHUNKS,keep}){
  // Logarithmic depth ignored polygon offsets. Keep that ordering, otherwise asphalt climbs over lane paint.
  if(!R.capabilities.logarithmicDepthBuffer)S.traverse(o=>{if(o.material)for(const m of [o.material].flat())m.polygonOffset=false});
  S.updateMatrixWorld(true);
  const cells=[],owned=new Map(CHUNKS.map(c=>[c.m,c]));
  const share=g=>{const o=new T.BufferGeometry();if(g.index)o.setIndex(g.index);for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);for(const r of g.groups)o.addGroup(r.start,r.count,r.materialIndex);return o};
  const ball=new T.Sphere(),box=new T.Box3(),M=new T.Matrix4(),P=new T.Vector3();
  const alive=o=>{while(o){if(!o.visible||keep.has(o))return false;o=o.parent}return true};
  // Exact conservative bounds: union of every instance's transformed bounding sphere.
  function fit(mesh){
   const g=mesh.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const b=g.boundingSphere,A=mesh.instanceMatrix.array;
   box.makeEmpty();
   for(let i=0;i<mesh.count;i++){M.fromArray(A,i*16);ball.copy(b).applyMatrix4(M);if(!(ball.radius>0))continue;P.copy(ball.center).addScalar(ball.radius);box.expandByPoint(P);P.copy(ball.center).addScalar(-ball.radius);box.expandByPoint(P)}
   const o=share(g);o.boundingSphere=new T.Sphere();box.getBoundingSphere(o.boundingSphere);mesh.geometry=o;mesh.frustumCulled=true;return o.boundingSphere
  }
  if(on('instances')){
   const list=[];S.traverse(o=>{if(o.isInstancedMesh&&!keep.has(o)&&o.count)list.push(o)});
   for(const m of list){
    const sph=fit(m),own=owned.get(m),SIZE=own?130:260;
    if(sph.radius<SIZE*.8||m.count<24||!alive(m)){if(!own&&alive(m))cells.push({m,x:sph.center.x,z:sph.center.z,r:sph.radius});continue}
    // Spatial split. Every instance lands in exactly one cell, in its original order.
    const by=new Map(),A=m.instanceMatrix.array,C=m.instanceColor?.array;
    for(let i=0;i<m.count;i++){const k=Math.floor(A[i*16+12]/SIZE)+','+Math.floor(A[i*16+14]/SIZE);let l=by.get(k);if(!l)by.set(k,l=[]);l.push(i)}
    for(const ids of by.values()){
     const n=new T.InstancedMesh(m.geometry,m.material,ids.length);
     ids.forEach((i,j)=>n.instanceMatrix.array.set(A.subarray(i*16,i*16+16),j*16));
     if(C){n.instanceColor=new T.InstancedBufferAttribute(new Float32Array(ids.length*3),3);ids.forEach((i,j)=>n.instanceColor.array.set(C.subarray(i*3,i*3+3),j*3))}
     n.userData.range=m.userData.range;n.castShadow=m.castShadow;n.receiveShadow=m.receiveShadow;n.renderOrder=m.renderOrder;n.geometry.boundingSphere=null;n.geometry=share(m.geometry);n.geometry.computeBoundingSphere();
     const s=fit(n);m.parent.add(n);
     if(own)CHUNKS.push({m:n,x:own.x,z:own.z,r:own.r});else cells.push({m:n,x:s.center.x,z:s.center.z,r:s.radius})
    }
    m.parent.remove(m);const at=CHUNKS.findIndex(c=>c.m===m);if(at>=0)CHUNKS.splice(at,1)
   }
  }
  if(on('merge')){
   // Static single meshes: one draw per material per cell. Triangles are assigned by centroid so long kerbs can be culled.
   const SIZE=420,mats=new Map(),bins=new Map(),used=[];
   const same=m=>{
    if(m.type!=='MeshStandardMaterial'||m.transparent||Object.prototype.hasOwnProperty.call(m,'onBeforeCompile'))return m;
    const k=[m.color.getHex(),m.roughness,m.metalness,m.envMapIntensity,m.side,m.vertexColors,m.polygonOffset,m.polygonOffsetFactor,m.emissive.getHex(),m.emissiveIntensity,m.alphaTest,...['map','normalMap','roughnessMap','aoMap','alphaMap','emissiveMap'].map(x=>m[x]?.uuid||0)].join();
    if(!mats.has(k))mats.set(k,m);return mats.get(k)
   };
   S.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!owned.has(o)&&alive(o)&&o.renderOrder===0&&[o.material].flat().every(m=>!m.transparent&&m.isMaterial&&!m.isShaderMaterial))used.push(o)});
   const p=new T.Vector3(),n=new T.Vector3(),N=new T.Matrix3(),c=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
   for(const o of used){
    const g=o.geometry,a=g.attributes,ix=g.index?.array,total=ix?ix.length:a.position.count,flip=o.matrixWorld.determinant()<0;N.getNormalMatrix(o.matrixWorld);
    const V=a.position.count,wp=new Float32Array(V*3),wn=new Float32Array(V*3);
    for(let i=0;i<V;i++){p.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld).toArray(wp,i*3);if(a.normal)n.fromBufferAttribute(a.normal,i).applyMatrix3(N).normalize().toArray(wn,i*3)}
    const groups=Array.isArray(o.material)?g.groups:[{start:0,count:total,materialIndex:-1}];
    for(const r of groups){
     const mat=same(r.materialIndex<0?o.material:o.material[r.materialIndex]);
     for(let t=r.start;t<Math.min(total,r.start+r.count);t+=3){
      let q=[0,1,2].map(j=>ix?ix[t+j]:t+j);if(flip)q=[q[0],q[2],q[1]];
      const x=(wp[q[0]*3]+wp[q[1]*3]+wp[q[2]*3])/3,z=(wp[q[0]*3+2]+wp[q[1]*3+2]+wp[q[2]*3+2])/3;
      const key=mat.uuid+'|'+o.castShadow+'|'+o.receiveShadow+'|'+Math.floor(x/SIZE)+','+Math.floor(z/SIZE);
      let b=bins.get(key);if(!b)bins.set(key,b={mat,o,p:[],n:[],u:[],i:[],map:new Map()});
      for(const v of q){const id=o.id*1e7+v;let j=b.map.get(id);if(j===undefined){j=b.p.length/3;b.map.set(id,j);b.p.push(wp[v*3],wp[v*3+1],wp[v*3+2]);b.n.push(wn[v*3],wn[v*3+1],wn[v*3+2]);if(a.uv)b.u.push(a.uv.getX(v),a.uv.getY(v));else b.u.push(0,0);if(mat.vertexColors)throw Error('vertex colours are not merged')}b.i.push(j)}
     }
    }
   }
   for(const o of used)o.parent.remove(o);
   for(const b of bins.values()){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setIndex(b.i);g.computeBoundingSphere();
    const m=new T.Mesh(g,b.mat);m.castShadow=b.o.castShadow;m.receiveShadow=b.o.receiveShadow;S.add(m);const s=g.boundingSphere;cells.push({m,x:s.center.x,z:s.center.z,r:s.radius})
   }
  }
  S.traverse(o=>{if(!keep.has(o)&&o!==S&&!o.isLight&&!o.isCamera&&o.isMesh){o.updateMatrix();o.updateMatrixWorld()}});
  return cells
 },

 // Compact each vehicle batch to the cars that are active and possibly visible. Simulation slots keep their own store.
 cars({T,VIM,cam}){
  if(!on('cars'))return null;
  const F=new T.Frustum(),PV=new T.Matrix4(),s=new T.Sphere(new T.Vector3(),9);
  for(const k in VIM){const b=VIM[k].b;VIM[k].src=new Float32Array(b.instanceMatrix.array);VIM[k].col=new Float32Array(b.instanceColor.array);b.instanceColor.setUsage(T.DynamicDrawUsage);b.setMatrixAt=(i,m)=>m.toArray(VIM[k].src,i*16)}
  return shadows=>{
   cam.updateMatrixWorld();F.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   for(const k in VIM){
    const v=VIM[k],b=v.b,A=b.instanceMatrix.array,C=b.instanceColor.array,n=v.src.length/16,order=v.order=[];let j=0;
    for(let i=0;i<n;i++){const o=i*16;if(v.src[o]===0&&v.src[o+2]===0)continue;s.center.set(v.src[o+12],v.src[o+13]+1.5,v.src[o+14]);if(!shadows&&!F.intersectsSphere(s))continue;
     for(let q=0;q<16;q++)A[j*16+q]=v.src[o+q];C[j*3]=v.col[i*3];C[j*3+1]=v.col[i*3+1];C[j*3+2]=v.col[i*3+2];order.push(i);j++}
    b.count=v.t.count=v.l.count=j;for(const m of [b,v.t,v.l])m.visible=j>0;b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true
   }
  }
 }
}})();
