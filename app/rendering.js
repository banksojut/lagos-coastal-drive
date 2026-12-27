// All texture data is generated locally. Linear channels, tileable value noise.
window.lagosRendering=function(T,R,S,cam,sky,skyU2,skyMat,pmrem,sun,sunDir){
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>x*x*(3-2*x);
 const grids=new Map();
 function noise(u,v,n){
  if(!grids.has(n)){let seed=n*719;grids.set(n,Float32Array.from({length:n*n},()=>((seed=seed*16807%2147483647)/2147483647)))}
  const g=grids.get(n),x=u*n,y=v*n,a=x|0,b=y|0,i=smooth(x-a),j=smooth(y-b);
  const row=k=>g[k*n+a]*(1-i)+g[k*n+(a+1)%n]*i;
  return row(b)*(1-j)+row((b+1)%n)*j
 }
 function surface(N,type){
  const h=new Float32Array(N*N),rgb=new Uint8Array(N*N*4),nr=rgb.slice(),orm=rgb.slice();
  for(let i=0;i<h.length;i++){
   const u=i%N/N,v=(i/N|0)/N;
   const fine=noise(u,v,N),mid=noise(u,v,64),patch=noise(u,v,8)*.6+noise(u,v,4)*.4;
   const track=type==='road'?Math.exp(-Math.pow((Math.abs((u*3)%1-.5)-.214)*11,2)):0;
   const joint=type==='concrete'&&((i%N)%(N/2)<2||((i/N|0)%(N/2)<2))?1:0;
   h[i]=fine*.55+mid*.27+patch*.18-.06*track-.46*joint;
   const k=i*4,l=type==='plain'?70+fine*34+mid*15+patch*26:type==='road'?39+fine*28+mid*13+patch*31-14*track:209+fine*23+patch*19;
   rgb.set([l,l+1,l+2,255],k);
   orm[k+1]=255*clamp(type==='concrete'?.78+.16*fine+.06*joint:.59+.27*patch+.14*fine-.18*track);
   orm[k+2]=255*clamp((patch-.35)*3.8+track*.22);orm[k+3]=255
  }
  for(let i=0;i<h.length;i++){
   const x=i%N,y=i-x,k=i*4,L=h[y+(x+N-1)%N],B=h[(i+N)%h.length],A=h[(i+h.length-N)%h.length],D=h[y+(x+1)%N];
   const dx=L-D,dy=A-B,z=1/Math.hypot(dx,dy,1);
   nr.set([128+126*dx*z,128+126*dy*z,128+126*z,255],k);
   let occ=0;
   for(const d of [1,3,8])for(const s of [-d,d])occ+=Math.max(0,h[y+(x+N+s)%N]-h[i])+Math.max(0,h[(i+h.length+s*N)%h.length]-h[i]);
   orm[k]=255*(1-Math.min(.62,occ*.21));orm[k+3]=255*clamp(h[i])
  }
  function image(bytes){const t=new T.DataTexture(bytes,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
  const color=image(rgb);color.encoding=T.sRGBEncoding;return {color,normal:image(nr),packed:image(orm)}
 }
 const asphalt=surface(512,'road'),plain=surface(256,'plain'),masonry=surface(128,'wall'),concrete=surface(256,'concrete');
 function coat(m,strength,kind=masonry){
  m.normalMap=kind.normal;m.normalScale.setScalar(strength);m.roughnessMap=m.aoMap=kind.packed;m.aoMapIntensity=.88;
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv2_vertex>','vUv2 = uv;')};m.customProgramCacheKey=()=> 'lagosCoat';
 }
 function foliage(m){
  m.onBeforeCompile=s=>{
   s.uniforms.toSun={value:sunDir};s.uniforms.lightTint={value:sun.color};
   s.fragmentShader='uniform vec3 toSun,lightTint;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',`
    vec3 lightV=normalize(mat3(viewMatrix)*toSun);
    float behind=pow(clamp(dot(-lightV,normalize(vViewPosition)),0.,1.),4.);
    float thin=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.45);
    float through=max(dot(-normal,lightV),0.)*.44+thin*.43;
    gl_FragColor.rgb+=lightTint*diffuseColor.rgb*vec3(.86,1.25,.55)*through*(.16+behind*1.8)*smoothstep(.04,.43,toSun.y);
    #include <tonemapping_fragment>`)
  };m.customProgramCacheKey=()=> 'leafTransmission'
 }
 // Lat-long radiance in RGBA16F, filtered by GGX for the glass and paint.
 const panoramic=skyMat(skyU2);
 panoramic.vertexShader='varying vec2 coords;void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}';
 panoramic.fragmentShader=panoramic.fragmentShader.replace('varying vec3 d;','varying vec2 coords;').replace('vec3 v=normalize(d);',`
 float phi=(coords.x-.5)*6.2831853,lat=(coords.y-.5)*3.14159265;
 vec3 v=vec3(cos(lat)*cos(phi),sin(lat),cos(lat)*sin(phi));`);
 const dome=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);dome.add(new T.Mesh(new T.PlaneGeometry(2,2),panoramic));panoramic.side=T.DoubleSide;
 const canHDR=R.capabilities.isWebGL2&&R.extensions.has('EXT_color_buffer_float');
 let panorama;
 function light(fallback){
  if(!canHDR)return pmrem.fromScene(fallback);
  if(!panorama)panorama=new T.WebGLRenderTarget(1024,512,{type:T.HalfFloatType,depthBuffer:false});
  const old=R.getRenderTarget();R.setRenderTarget(panorama);R.render(dome,ortho);R.setRenderTarget(old);
  panorama.texture.mapping=T.EquirectangularReflectionMapping;
  return pmrem.fromEquirectangular(panorama.texture)
 }
 const mirror=new T.PerspectiveCamera(),vp=new T.Matrix4(),aim=new T.Vector3(),surfaceY=.065;
 const wet={value:1},power={value:0},rt=new T.WebGLRenderTarget(512,288,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 let last=-1,previous=new T.Vector3(1e5,0,0);
 function reflect(m,kind=false,soak=1){
  const road=kind===true;
  const base=m.onBeforeCompile;
  m.onBeforeCompile=s=>{
   base.call(m,s);
   Object.assign(s.uniforms,{reflected:{value:rt.texture},mirrorVP:{value:vp},sheen:wet,reflectionPower:power});
   s.vertexShader='varying vec4 screenMirror;uniform mat4 mirrorVP;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    screenMirror=mirrorVP*modelMatrix*vec4(transformed,1.);`);
   s.fragmentShader='varying vec4 screenMirror;uniform sampler2D reflected;uniform float sheen,reflectionPower;\n'+s.fragmentShader;
   if(road)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    float pools=sheen*(.23+.77*texture2D(roughnessMap,vUv).b)*${soak.toFixed(2)};
    roughnessFactor=mix(roughnessFactor,.13,pools);
    diffuseColor.rgb*=1.-.47*pools;`);
   lagosUltraHooks.ripples(s,road);
   s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>',`
    if(reflectionPower>.01&&screenMirror.w>0.){
     vec2 q=screenMirror.xy/screenMirror.w*.5+.5;
     vec3 nw=inverseTransformDirection(normal,viewMatrix);
     q+=nw.xz*${road?'.014':'.045'};
     float edge=smoothstep(0.,.065,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
     float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     vec3 tint=texture2D(reflected,q).rgb;
     gl_FragColor.rgb=mix(gl_FragColor.rgb,tint,edge*reflectionPower*${road?'pools*(.07+.46*fres)':'(.23+.56*fres)'});
    }
    #include <tonemapping_fragment>`)
  };
  m.customProgramCacheKey=()=>road?'wetAsphalt'+soak+lagosUltraHooks.tag():'lagoonMirror'+kind+lagosUltraHooks.tag()
 }
 function layers(){
  S.traverse(o=>{if(o.isLight||o===sky||o.isMesh&&o.castShadow)o.layers.enable(2)});
  mirror.layers.set(2);last=-1
 }
 function update(t,high){
  power.value=high?1:0;if(!high)return;
  if(last>=0&&t-last<.08&&previous.distanceTo(cam.position)<3)return;
  last=t;previous.copy(cam.position);cam.updateMatrixWorld();
  mirror.position.copy(cam.position);mirror.position.y=2*surfaceY-cam.position.y;
  cam.getWorldDirection(aim);aim.y*=-1;mirror.lookAt(aim.add(mirror.position));
  mirror.projectionMatrix.copy(cam.projectionMatrix);mirror.updateMatrixWorld();
  vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  const old=R.getRenderTarget(),auto=R.shadowMap.autoUpdate,tone=R.toneMapping;
  R.shadowMap.autoUpdate=false;R.toneMapping=T.NoToneMapping;R.setRenderTarget(rt);
  try{R.render(S,mirror)}finally{R.setRenderTarget(old);R.shadowMap.autoUpdate=auto;R.toneMapping=tone}
 }
 // Ground visibility from building footprints, blurred at two radii.
 function groundAO(mat,world,decode,boxes,cover){
  const field=document.createElement('canvas');field.width=3072;field.height=1024;
  const g=field.getContext('2d');g.setTransform(.6,0,0,.6,640,1390);g.fillStyle='#000';
  for(const row of world.bld.split('|')){
   const P=decode(row.slice(row.lastIndexOf(';')+1));
   if(!P.length||P[0][0]<-1066||P[0][0]>4050||P[0][1]<-2316||P[0][1]>-610)continue;
   g.beginPath();for(const [x,z] of P)g.lineTo(x,z);g.fill()
  }
  for(const [x,a,z,b] of boxes)g.fillRect(x,z,a-x,b-z);
  const tmp=document.createElement('canvas');tmp.width=3072;tmp.height=1024;
  const c=tmp.getContext('2d');c.fillStyle='white';c.fillRect(0,0,3072,1024);
  for(const [r,a] of [[8,.44],[2,.65]]){c.filter='blur('+r+'px)';c.globalAlpha=a;c.drawImage(field,0,0)}
  const occ=new T.CanvasTexture(tmp);occ.flipY=false;occ.minFilter=T.LinearFilter;occ.generateMipmaps=false;
  mat.onBeforeCompile=s=>{
   s.uniforms.visibilityMap={value:occ};s.uniforms.coverMap={value:cover};
   s.vertexShader='varying vec2 worldUv,coverUv;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    coverUv=((modelMatrix*vec4(transformed,1.)).xz+vec2(2200.,3950.))/vec2(16800.,5800.);
    worldUv=((modelMatrix*vec4(transformed,1.)).xz*.6+vec2(640.,1390.))/vec2(3072.,1024.);`);
   s.fragmentShader='uniform sampler2D visibilityMap,coverMap;varying vec2 worldUv,coverUv;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    // Built-up, planted and sand cover tint the neutral ground texture.
    {vec3 k=texture2D(coverMap,coverUv).rgb;float grain=diffuseColor.g;
     vec3 tone=vec3(.315,.330,.165);tone=mix(tone,vec3(.405,.352,.268),k.r*.9);tone=mix(tone,vec3(.135,.235,.062),k.g);tone=mix(tone,vec3(.640,.530,.350),k.b);
     diffuseColor.rgb=tone*(.35+1.35*grain);}`).replace('#include <aomap_fragment>',`
    #include <aomap_fragment>
    vec2 lim=min(worldUv,1.-worldUv);
    float ao=mix(1.,texture2D(visibilityMap,worldUv).r,smoothstep(.0,.03,min(lim.x,lim.y)));
    reflectedLight.indirectDiffuse*=ao;
    reflectedLight.directDiffuse*=mix(1.,ao,.34);`)
  };mat.customProgramCacheKey=()=> 'groundVisibility'
 }
 return {groundAO,light,coat,foliage,reflect,wet,update,layers,canHDR,asphalt,plain,concrete,reset(){last=-1}}
}
