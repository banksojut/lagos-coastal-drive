// Ultra tier. Nothing here runs, allocates or compiles on Low, Medium or High.
// Passes: cascaded shadows, cube reflections, ripple solver, main colour + depth, vehicle velocity, smoke, light shafts, composite, FXAA.
(()=>{
const T=THREE,HASH='float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1)),f.x),f.y),f.z);}\n';
const SPLIT=[38,150],chunk=T.ShaderChunk.lights_fragment_begin;
const U={on:{value:0},ripple:{value:null},sunV:{value:new T.Vector3(0,1,0)},sunC:{value:new T.Color()},time:{value:0}};
let active=false;const tag=()=>active?'U':'';

// Three directional lights share one sun. Each pixel takes light and shadow from the cascade that covers its distance.
const cascades=chunk.replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );',`getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );
  #if NUM_DIR_LIGHTS == 3
  { float a=smoothstep(${SPLIT[0]-6}.,${SPLIT[0]}.,vViewPosition.z),b=smoothstep(${SPLIT[1]-20}.,${SPLIT[1]}.,vViewPosition.z);
    directLight.color*=UNROLLED_LOOP_INDEX==0?1.-a:UNROLLED_LOOP_INDEX==1?a*(1.-b):b; }
  #endif`);

const mix={haze:1,blur:1,rays:1,smoke:1,ripple:1};
window.lagosUltraHooks={U,mix,get active(){return active},tag,
 // Metallic flakes under the lacquer: cell-hashed micro normals in object space, faded out before they alias.
 flakes(m){m.onBeforeCompile=s=>{if(!active)return;Object.assign(s.uniforms,{uSun:U.sunV,uSunC:U.sunC});
   s.vertexShader='varying vec3 vObj;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvObj=position;');
   s.fragmentShader='varying vec3 vObj;uniform vec3 uSun,uSunC;\n'+HASH+s.fragmentShader.replace('#include <tonemapping_fragment>',`
   {float dist=length(vViewPosition),fade=smoothstep(26.,5.,dist);
    if(fade>0.){vec3 V=normalize(vViewPosition),L=normalize(mat3(viewMatrix)*uSun),H=normalize(L+V);
     for(int k=0;k<2;k++){vec3 q=floor(vObj*(k==0?190.:330.));vec3 r=vec3(h13(q),h13(q+7.3),h13(q+19.1))-.5;
      vec3 fn=normalize(normal+r*.75);float g=pow(max(dot(fn,H),0.),90.)*step(.55,h13(q+3.7));
      float e=pow(max(dot(fn,V),0.),24.)*step(.8,h13(q+11.));
      gl_FragColor.rgb+=(diffuse*.75+.25)*(uSunC*g*1.6+e*.10)*fade*(k==0?1.:.6);}}}
   #include <tonemapping_fragment>`)};m.customProgramCacheKey=()=>'flakes'+tag()},
 // Parallax occlusion mapping. Height comes from the albedo luminance or from a packed alpha channel. Later chunks sample the shifted UV.
 pom(m,depth,src='map'){const base=m.onBeforeCompile,key=m.customProgramCacheKey;m.onBeforeCompile=s=>{base.call(m,s);if(!active)return;
   const H=src==='map'?'dot(texture2DGradEXT(map,p,gx,gy).rgb,vec3(.33))':'texture2DGradEXT(roughnessMap,p,gx,gy).a';
   s.fragmentShader=s.fragmentShader.replace('void main() {',`vec2 parallax(vec2 uv){
    vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),V=normalize(vViewPosition);vec2 gx=dFdx(uv),gy=dFdy(uv);
    float far=smoothstep(34.,14.,length(vViewPosition));if(far<=0.)return uv;
    vec3 N=normalize(cross(px,py)),ka=cross(py,N),kb=cross(N,px);float det=dot(px,ka);if(abs(det)<1e-9)return uv;
    vec3 Tn=(ka*gx.x+kb*gy.x)/det,Bn=(ka*gx.y+kb*gy.y)/det;if(dot(N,V)<0.)N=-N;
    float nz=max(dot(N,V),.16);vec2 dir=-vec2(dot(Tn,V),dot(Bn,V))/nz*${depth.toFixed(3)}*far;
    const int S=14;float st=1./float(S),d=0.;vec2 p=uv;float h=1.-(${H}),ph=h,pd=0.;
    for(int i=0;i<S;i++){if(d>=h)break;ph=h;pd=d;d+=st;p=uv+dir*d;h=1.-(${H});}
    float a=h-d,b=ph-pd,t=clamp(a/(a-b-1e-5),0.,1.);return uv+dir*mix(d,pd,t);}
   void main() {
    vec2 pUv=parallax(vUv);
    #define vUv pUv`)};m.customProgramCacheKey=()=>key.call(m)+'|pom'+src+depth+tag();m.extensions=Object.assign({},m.extensions,{derivatives:true,shaderTextureLOD:true})},
 // Rain rings and tyre wakes bend wet asphalt and lagoon highlights.
 ripples(s,road){if(!active)return;Object.assign(s.uniforms,{rippleTex:U.ripple});
   s.vertexShader='varying vec2 vRip;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvRip=(modelMatrix*vec4(transformed,1.)).xz;');
   s.fragmentShader='varying vec2 vRip;uniform sampler2D rippleTex;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec2 ru=vRip/16.,e=vec2(1./256.,0.);float f=smoothstep(60.,8.,length(vViewPosition));
    vec2 g=vec2(texture2D(rippleTex,ru+e).r-texture2D(rippleTex,ru-e).r,texture2D(rippleTex,ru+e.yx).r-texture2D(rippleTex,ru-e.yx).r);
    normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz*${road?'1.0*pools':'1.3'}*f);}`)}
};

window.lagosUltra=function({R,S,cam,sun,sunDir,sky,me,VIM,paints,CARS,fx}){
 const HF=T.HalfFloatType,V=(x,y,z)=>new T.Vector3(x,y,z),size=new T.Vector2();
 const target=(w,h,o={})=>new T.WebGLRenderTarget(w,h,Object.assign({minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false},o));
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),flat=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;flat.add(quad);
 const pass=(uniforms,frag,extra={})=>new T.ShaderMaterial(Object.assign({uniforms,vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 uv0;\n'+frag,depthTest:false,depthWrite:false,toneMapped:false},extra));
 const draw=(m,rt)=>{quad.material=m;R.setRenderTarget(rt);R.render(flat,ortho)};
 let main,mainB,vel,smokeT,rays,cube,rip,extra=[],W=0,H=0,frame=0;

 // Ripple solver: damped wave equation on a 16 m tile that repeats in world space.
 const ripM=pass({t:{value:null},drops:{value:Array.from({length:6},()=>V(0,0,0))},wake:{value:V(0,0,0)}},`uniform sampler2D t;uniform vec3 drops[6];uniform vec3 wake;
  void main(){vec2 e=vec2(1./256.,0.);vec4 c=texture2D(t,uv0);float s=texture2D(t,uv0+e).r+texture2D(t,uv0-e).r+texture2D(t,uv0+e.yx).r+texture2D(t,uv0-e.yx).r;
  float n=(s*.5-c.g)*.968;for(int i=0;i<6;i++){vec2 d=abs(uv0-drops[i].xy);d=min(d,1.-d);n+=drops[i].z*exp(-dot(d,d)*26000.);}
  vec2 w=abs(uv0-wake.xy);w=min(w,1.-w);n+=wake.z*exp(-dot(w,w)*5200.);gl_FragColor=vec4(clamp(n,-1.,1.),c.r,0.,1.);}`);

 // Vehicle velocity: same batches as the visible cars, plus last frame's instance matrices.
 const velS=new T.Scene(),velU={P0:{value:new T.Matrix4()},P1:{value:new T.Matrix4()},depth:{value:null},res:{value:size}};
 const velFrag='uniform sampler2D depth;uniform vec2 res;varying vec4 a,b;void main(){float d=texture2D(depth,gl_FragCoord.xy/res).r;if(gl_FragCoord.z>d+.00002)discard;gl_FragColor=vec4((a.xy/a.w-b.xy/b.w)*.5,0.,1.);}';
 const velI=new T.ShaderMaterial({uniforms:velU,vertexShader:'attribute vec4 q0,q1,q2,q3;uniform mat4 P0,P1;varying vec4 a,b;void main(){vec4 w=instanceMatrix*vec4(position,1.);a=P1*w;b=P0*mat4(q0,q1,q2,q3)*vec4(position,1.);gl_Position=a;}',fragmentShader:velFrag,side:T.DoubleSide});
 const heroU=Object.assign({},velU,{M0:{value:new T.Matrix4()},M1:{value:new T.Matrix4()}});
 const velH=new T.ShaderMaterial({uniforms:heroU,vertexShader:'uniform mat4 P0,P1,M0,M1;varying vec4 a,b;void main(){a=P1*M1*vec4(position,1.);b=P0*M0*vec4(position,1.);gl_Position=a;}',fragmentShader:velFrag,side:T.DoubleSide});
 for(const k in VIM){const v=VIM[k],g=new T.BufferGeometry(),src=v.b.geometry;g.setAttribute('position',src.attributes.position);if(src.index)g.setIndex(src.index);
  const n=v.b.instanceMatrix.count,I=new T.InstancedInterleavedBuffer(new Float32Array(n*16),16,1);I.setUsage(T.DynamicDrawUsage);for(let i=0;i<4;i++)g.setAttribute('q'+i,new T.InterleavedBufferAttribute(I,4,i*4));
  const m=new T.InstancedMesh(g,velI,n);m.instanceMatrix=v.b.instanceMatrix;m.frustumCulled=false;velS.add(m);v.prev=I;v.velo=m;v.last=new Float32Array(v.src.length)}
 const heroV=me.children.filter(o=>o.isMesh).map(o=>{const m=new T.Mesh(o.geometry,velH);m.frustumCulled=false;velS.add(m);return m});

 // Exhaust smoke: each puff is a ray-marched noise volume with one light tap, faded against scene depth.
 const NP=26,puffs=Array.from({length:NP},()=>({t:9})),smG=new T.InstancedBufferGeometry(),pg=new T.PlaneGeometry(2,2);smG.index=pg.index;smG.setAttribute('position',pg.attributes.position);
 const ctr=new T.InstancedBufferAttribute(new Float32Array(NP*4),4),kin=new T.InstancedBufferAttribute(new Float32Array(NP*2),2);smG.setAttribute('ctr',ctr);smG.setAttribute('kin',kin);
 const smU={PV:{value:new T.Matrix4()},iPV:{value:new T.Matrix4()},eye:{value:V()},R0:{value:V()},U0:{value:V()},sunW:{value:sunDir},tint:{value:new T.Color()},depth:{value:null},time:U.time};
 const smM=new T.ShaderMaterial({uniforms:smU,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:'attribute vec4 ctr;attribute vec2 kin;uniform mat4 PV;uniform vec3 R0,U0;varying vec3 wp;varying vec4 c,sc;varying vec2 k;void main(){c=ctr;k=kin;wp=ctr.xyz+(R0*position.x+U0*position.y)*ctr.w*1.15;sc=PV*vec4(wp,1.);gl_Position=ctr.w>0.?sc:vec4(2.,2.,2.,1.);}',
  fragmentShader:'precision highp float;varying vec3 wp;varying vec4 c,sc;varying vec2 k;uniform vec3 eye,sunW,tint;uniform sampler2D depth;uniform mat4 iPV;uniform float time;'+HASH+`
  float den(vec3 p){vec3 q=(p-c.xyz)/c.w;float r=1.-dot(q,q);return r<=0.?0.:max(0.,n3(p*2.1+vec3(k.y,k.y-time*.5,0.))*.62+n3(p*5.3-time*.4)*.38-.34)*r*2.6;}
  void main(){vec3 rd=normalize(wp-eye),oc=eye-c.xyz;float b=dot(oc,rd),q=b*b-dot(oc,oc)+c.w*c.w;if(q<=0.)discard;q=sqrt(q);
   vec4 z=iPV*vec4(sc.xy/sc.w,texture2D(depth,sc.xy/sc.w*.5+.5).r*2.-1.,1.);float lim=length(z.xyz/z.w-eye),t0=max(-b-q,.05),t1=min(-b+q,lim);if(t1<=t0)discard;
   float dt=(t1-t0)/9.,T0=1.,L=0.;for(int i=0;i<9;i++){vec3 p=eye+rd*(t0+(float(i)+.5)*dt);float d=den(p);if(d>.001){float s=exp(-den(p+sunW*c.w*.4)*1.7),a=1.-exp(-d*dt*k.x*3.);L+=T0*a*(.42+.58*s);T0*=1.-a;}}
   gl_FragColor=vec4(tint*L,1.-T0);}`});
 const smS=new T.Scene(),smMesh=new T.Mesh(smG,smM);smMesh.frustumCulled=false;smS.add(smMesh);smG.instanceCount=NP;

 const rayM=pass({img:{value:null},depth:{value:null},sun:{value:V()},asp:{value:1}},`uniform sampler2D img,depth;uniform vec3 sun;uniform float asp;
  void main(){vec2 d=(sun.xy-uv0)/34.;vec2 p=uv0;float w=1.;vec3 s=vec3(0.);for(int i=0;i<34;i++){p+=d;w*=.955;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)continue;
   float open=step(.999995,texture2D(depth,p).r);vec2 q=(p-sun.xy)*vec2(asp,1.);s+=open*pow(texture2D(img,p).rgb,vec3(2.2))*exp(-dot(q,q)*7.)*w;}gl_FragColor=vec4(s/34.*sun.z,1.);}`);
 const compM=pass({img:{value:null},depth:{value:null},vel:{value:null},smoke:{value:null},rays:{value:null},iPV:{value:new T.Matrix4()},P0:velU.P0,eye:smU.eye,time:U.time,haze:{value:0},blur:{value:.5},px:{value:size},rayC:{value:new T.Color()}},HASH+`
  uniform sampler2D img,depth,vel,smoke,rays;uniform mat4 iPV,P0;uniform vec3 eye,rayC;uniform float time,haze,blur;uniform vec2 px;
  vec3 world(vec2 u,float z){vec4 w=iPV*vec4(u*2.-1.,z*2.-1.,1.);return w.xyz/w.w;}
  void main(){vec2 u=uv0;float z=texture2D(depth,u).r;vec3 w=world(u,z);float dist=length(w-eye);
   // Heat haze: hot-road shimmer, only for low surfaces between roughly 45 m and the fog.
   if(haze>0.){float hot=smoothstep(45.,170.,dist)*smoothstep(1500.,700.,dist)*smoothstep(7.,0.,w.y)*step(z,.99999);
    vec2 o=vec2(n3(vec3(u*vec2(90.,170.),time*2.3)),n3(vec3(u*vec2(80.,210.)+9.,time*2.7)))-.5;u+=o*hot*haze*vec2(3.4,2.6)/px;z=texture2D(depth,u).r;w=world(u,z);}
   vec4 c0=P0*vec4(w,1.);vec2 v=(u-(c0.xy/c0.w*.5+.5));vec4 o=texture2D(vel,u);if(o.a>.5)v=o.xy;
   if(z>.99999&&o.a<.5)v*=.35;v*=blur;float l=length(v*px),m=26.;if(l>m)v*=m/l;
   vec3 c=vec3(0.);float n=0.,j=h13(vec3(gl_FragCoord.xy,time))-.5;
   if(l<.7){c=texture2D(img,u).rgb;n=1.;}else for(int i=0;i<11;i++){vec2 s=u+v*((float(i)+j)/10.-.5);float own=texture2D(vel,s).a;float k=abs(own-o.a)>.5?.12:1.;c+=texture2D(img,s).rgb*k;n+=k;}
   c/=n;vec4 sm=texture2D(smoke,uv0);c=c*(1.-sm.a)+sm.rgb;vec3 r=texture2D(rays,uv0).rgb*rayC;c=1.-(1.-clamp(c,0.,1.))*exp(-r);gl_FragColor=vec4(c,1.);}`);
 const aaM=pass({img:{value:null},px:{value:size}},`uniform sampler2D img;uniform vec2 px;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
  void main(){vec2 e=1./px;vec3 m=texture2D(img,uv0).rgb;float a=L(texture2D(img,uv0+e*vec2(-1,-1)).rgb),b=L(texture2D(img,uv0+e*vec2(1,-1)).rgb),c=L(texture2D(img,uv0+e*vec2(-1,1)).rgb),d=L(texture2D(img,uv0+e).rgb),M=L(m);
  float lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));if(hi-lo<.045){gl_FragColor=vec4(m,1.);return;}
  vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*e;
  vec3 A=.5*(texture2D(img,uv0+g*(1./3.-.5)).rgb+texture2D(img,uv0+g*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(img,uv0-g*.5).rgb+texture2D(img,uv0+g*.5).rgb);float l=L(B);gl_FragColor=vec4(l<lo||l>hi?A:B,1.);}`);

 function alloc(){R.getDrawingBufferSize(size);if(size.x===W&&size.y===H)return;W=size.x;H=size.y;for(const t of [main,mainB,vel,smokeT,rays])t?.dispose();
  main=target(W,H,{depthBuffer:true});main.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);main.depthTexture.minFilter=main.depthTexture.magFilter=T.NearestFilter;main.texture.encoding=T.sRGBEncoding;
  mainB=target(W,H);vel=target(W,H,{type:HF,minFilter:T.NearestFilter,magFilter:T.NearestFilter});smokeT=target(W>>1,H>>1);rays=target(W>>1,H>>1,{type:HF})}
 const orig={};
 function enable(on){
  if(on===active)return;active=on;U.on.value=+on;
  if(on){
   rip=[0,1].map(()=>target(256,256,{type:HF,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping}));for(const r of rip){R.setRenderTarget(r);R.clear()}R.setRenderTarget(null);
   const rt=new T.WebGLCubeRenderTarget(192,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,encoding:T.sRGBEncoding});cube=new T.CubeCamera(.6,900,rt);S.add(cube);
   for(const m of paints){orig[m.uuid]=m.envMap;m.envMap=rt.texture;m.needsUpdate=true}
   T.ShaderChunk.lights_fragment_begin=cascades;Object.assign(orig,{ext:sun.shadow.camera.right});
   extra=[[190,1536],[760,1536]].map(([x,n])=>{const l=new T.DirectionalLight();l.castShadow=true;l.shadow.mapSize.set(n,n);Object.assign(l.shadow.camera,{left:-x,right:x,top:x,bottom:-x,near:10,far:1500});l.shadow.normalBias=x/900;l.shadow.bias=-.0003;l.span=x;S.add(l,l.target);return l});
   Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46});sun.shadow.camera.updateProjectionMatrix();sun.span=46;frame=0;W=0
  }else{
   T.ShaderChunk.lights_fragment_begin=chunk;for(const l of extra){S.remove(l,l.target);l.shadow.map?.dispose()}extra=[];
   const x=orig.ext;Object.assign(sun.shadow.camera,{left:-x,right:x,top:x,bottom:-x});sun.shadow.camera.updateProjectionMatrix();
   for(const m of paints){m.envMap=orig[m.uuid];m.needsUpdate=true}S.remove(cube);cube.renderTarget.dispose();for(const t of [...rip,main,mainB,vel,smokeT,rays])t?.dispose();main=null;W=H=0
  }
 }
 const f=V(),r=V(),c=V(),lu=V(),lr=V(),tmp=V(),PV=new T.Matrix4();let spawnT=0;
 function place(l){ // centre each cascade ahead of the camera and snap to its own texels
  c.copy(cam.position).addScaledVector(f,l.span*.72);c.y=0;const tx=2*l.span/l.shadow.mapSize.x;lr.crossVectors(sunDir,tmp.set(0,0,1)).normalize();lu.crossVectors(lr,sunDir).normalize();
  const a=c.dot(lr),b=c.dot(lu);c.addScaledVector(lr,Math.round(a/tx)*tx-a).addScaledVector(lu,Math.round(b/tx)*tx-b);l.target.position.copy(c);l.position.copy(c).addScaledVector(sunDir,l.span>100?800:400);l.target.updateMatrixWorld();l.updateMatrixWorld()}
 function smoke(dt,pos,fwd){
  spawnT+=dt;if(spawnT>.11){spawnT=0;const near=!mix.smoke?[]:CARS.filter(k=>k.act&&(k.ty==='danfo'||k.ty==='tanker'||k.ty==='brt')&&Math.hypot(k.x-pos.x,k.z-pos.z)<75);const k=near.length&&puffs[frame%NP]&&near[frame%near.length];
   const p=puffs.reduce((a,b)=>a.t>b.t?a:b);if(k){Object.assign(p,{t:0,x:k.x-k.tx*(k.len/2+.2),y:pos.y+.45,z:k.z-k.tz*(k.len/2+.2),vx:k.tx*k.v*.25,vz:k.tz*k.v*.25,s:k.ty==='danfo'?.42:.6,d:k.ty==='danfo'?1:1.35,seed:frame*.37%50})}}
  puffs.forEach((p,i)=>{if(p.t<2.8){p.t+=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=(.35+.25*p.t)*dt;p.vx*=1-dt*1.4;p.vz*=1-dt*1.4;const R0=p.s+p.t*.62,a=Math.min(1,p.t*5)*Math.max(0,1-p.t/2.8);ctr.setXYZW(i,p.x,p.y,p.z,R0);kin.setXY(i,a*p.d,p.seed)}else ctr.setXYZW(i,0,0,0,0)});ctr.needsUpdate=kin.needsUpdate=true}
 function pack(){ // previous matrices in the same compacted order as the visible batches
  for(const k in VIM){const v=VIM[k],A=v.prev.array;let j=0;for(const i of v.order){const o=i*16,q=v.last[o]===0&&v.last[o+2]===0?v.src:v.last;for(let n=0;n<16;n++)A[j*16+n]=q[o+n];j++}v.velo.count=j;v.velo.visible=j>0;v.prev.needsUpdate=true;v.last.set(v.src)}}
 function render(dt,{pos,fwd,dusk,wet}){
  alloc();frame++;U.time.value=(U.time.value+dt)%600;cam.updateMatrixWorld();cam.getWorldDirection(f);
  U.sunV.value.copy(sunDir);U.sunC.value.copy(sun.color).multiplyScalar(sun.intensity*.55);
  sun.span=46;place(sun);for(const l of extra){l.color.copy(sun.color);l.intensity=sun.intensity;place(l)}
  // Ripples
  const D=ripM.uniforms.drops.value;for(const d of D)d.set(Math.random(),Math.random(),wet&&Math.random()<.5?-.34:0);
  ripM.uniforms.wake.value.set((pos.x/16)%1,(pos.z/16)%1,wet?Math.min(.12,.02):0);if(ripM.uniforms.wake.value.x<0)ripM.uniforms.wake.value.x++;if(ripM.uniforms.wake.value.y<0)ripM.uniforms.wake.value.y++;
  for(let k=0;k<2;k++){ripM.uniforms.t.value=rip[0].texture;draw(ripM,rip[1]);rip.reverse();if(!k)for(const d of D)d.z=0}U.ripple.value=rip[0].texture;
  // Live cube reflections, one face per frame after the first frame fills all six.
  cube.position.copy(pos).add(tmp.set(0,1.1,0));cube.updateMatrixWorld();const hid=me.visible,sh=R.shadowMap.autoUpdate;me.visible=false;R.shadowMap.autoUpdate=false;const rt=cube.renderTarget;
  for(const m of paints)m.envMap=S.environment;
  if(frame>1)for(let i=frame===2?0:frame%6,n=frame===2?6:1;n--;i++){rt.texture.generateMipmaps=n===0;const sp=sky.position.clone();sky.position.copy(cube.position);sky.updateMatrixWorld();R.setRenderTarget(rt,i);R.render(S,cube.children[i]);sky.position.copy(sp);sky.updateMatrixWorld()}
  for(const m of paints)m.envMap=frame>1?rt.texture:S.environment;me.visible=hid;R.shadowMap.autoUpdate=sh;R.setRenderTarget(null);
  fx.update(U.time.value,true);
  R.setRenderTarget(main);R.render(S,cam);
  PV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);if(frame===1)velU.P0.value.copy(PV);velU.P1.value.copy(PV);
  velU.depth.value=smU.depth.value=rayM.uniforms.depth.value=compM.uniforms.depth.value=main.depthTexture;
  // Velocity
  me.updateMatrixWorld(true);if(frame===1)heroU.M0.value.copy(me.matrixWorld);heroU.M1.value.copy(me.matrixWorld);for(const h of heroV)h.visible=me.visible;pack();
  const col=R.getClearColor(new T.Color()),al=R.getClearAlpha();R.setClearColor(0,0);R.setRenderTarget(vel);R.render(velS,cam);
  // Smoke
  smoke(dt,pos,fwd);smU.PV.value.copy(PV);smU.iPV.value.copy(PV).invert();compM.uniforms.iPV.value.copy(smU.iPV.value);smU.eye.value.copy(cam.position);smU.R0.value.setFromMatrixColumn(cam.matrixWorld,0);smU.U0.value.setFromMatrixColumn(cam.matrixWorld,1);
  smU.tint.value.setRGB(...[[.62,.63,.65],[.52,.42,.38],[.16,.17,.19]][dusk]);R.setRenderTarget(smokeT);R.render(smS,cam);
  // Light shafts need the sun roughly ahead; at midday it sits above the windscreen, so they show mainly at dusk.
  tmp.copy(cam.position).addScaledVector(sunDir,1000).project(cam);const face=f.dot(sunDir),ux=tmp.x*.5+.5,uy=tmp.y*.5+.5,edge=Math.max(0,1-Math.max(Math.abs(tmp.x),Math.abs(tmp.y))/1.9);
  rayM.uniforms.sun.value.set(ux,uy,face>0&&dusk<2?edge*edge*4.2*mix.rays:0);rayM.uniforms.asp.value=W/H;rayM.uniforms.img.value=main.texture;draw(rayM,rays);
  const u=compM.uniforms;u.img.value=main.texture;u.vel.value=vel.texture;u.smoke.value=smokeT.texture;u.rays.value=rays.texture;u.rayC.value.set(dusk?'#ffb070':'#fff1d6');u.haze.value=(dusk?0:wet?.35:1)*mix.haze;u.blur.value=mix.blur*Math.min(.8,.8*(1/60)/Math.max(dt,1/240));
  draw(compM,mainB);aaM.uniforms.img.value=mainB.texture;draw(aaM,null);R.setClearColor(col,al);
  velU.P0.value.copy(PV);heroU.M0.value.copy(me.matrixWorld)
 }
 return {enable,render}
}})();
