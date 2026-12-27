// Advertising. One registry, one shader, one draw call for every advertising face in the game.
// Structures: app/billboard-registry.js (pipeline/placements.py). Artwork: app/campaign.js. Notes: docs/BILLBOARDS.md.
window.lagosAds=(()=>{
 const extra=[];let faces=[],mesh=null,time={value:0},night={value:0},wetU={value:0},glow=null,atlas=null,status='pending',remoteState='off';
 // Other modules hand over their own boards here instead of painting artwork themselves.
 const add=f=>extra.push(f);
 // Sight lines: no tree stands in front of a face for the first 75 m, or against its supports.
 const sight=(x,z)=>BILLBOARDS.some(b=>{const dx=x-b.x,dz=z-b.z;if(Math.abs(dx)>80||Math.abs(dz)>80)return false;if(dx*dx+dz*dz<49)return true;return b.faces.some(f=>{const a=b.yaw+(Math.abs(f.yaw)>7?f.yaw*Math.PI/180:f.yaw),n=Math.sin(a),k=Math.cos(a),d=dx*n+dz*k;return d>0&&d<75&&Math.abs(dx*k-dz*n)<f.w/2+4+d*.14})});
 const okManifest=(m,src=/^[\w./-]+$/)=>m&&typeof m.version==='string'&&m.artworks&&m.assign&&Object.values(m.artworks).every(a=>a&&typeof a.src==='string'&&(a.src.startsWith('data:image/')||src.test(a.src))&&a.width>0&&a.height>0);
 function load(T,man){
  const N=1024,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,N,N);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;
  // slot 0 is always the bundled Bridgepoint mark; slots 1–3 take other campaign artwork
  const base=CAMPAIGN.artworks.bridgepoint,slots={bridgepoint:0},asp=[base.width/base.height,1,1,1],used=[];
  const draw=(i,img,w,h)=>{const s=512,x=(i%2)*s,y=(i>>1)*s,k=Math.min((s-32)/w,(s-32)/h);g.fillStyle='#fff';g.fillRect(x,y,s,s);g.imageSmoothingQuality='high';g.drawImage(img,x+(s-w*k)/2,y+(s-h*k)/2,w*k,h*k);t.needsUpdate=true};
  const get=(src,tries=1)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>i.naturalWidth?ok(i):no(new Error('empty image'));i.onerror=()=>tries?get(src,tries-1).then(ok,no):no(new Error('unreadable image'));i.src=src});
  status='loading';
  const ready=get(base.src).then(i=>{draw(0,i,base.width,base.height);status='bridgepoint';
   // Anything missing or invalid leaves its slot pointing at Bridgepoint.
   return Promise.all(Object.entries(man.artworks).filter(([k])=>k!=='bridgepoint').slice(0,3).map(([k,a],n)=>get(a.src).then(img=>{draw(n+1,img,a.width,a.height);slots[k]=n+1;asp[n+1]=a.width/a.height},()=>used.push(k))))}).then(()=>{if(used.length)console.warn('Campaign artwork unavailable, showing Bridgepoint: '+used.join(', '));return slots});
  // Hosted builds only: CAMPAIGN.remote.enabled with an https address. Same shape, higher version; anything else is ignored.
  const newer=(a,b)=>{const p=a.split('.').map(Number),q=b.split('.').map(Number);for(let i=0;i<3;i++)if((p[i]||0)!==(q[i]||0))return (p[i]||0)>(q[i]||0);return false};
  const remote=async(cfg,apply)=>{if(!cfg||!cfg.enabled||!/^https?:/.test(location.protocol)||!/^https:\/\//.test(cfg.url||''))return 'off';
   try{const stop=new AbortController(),to=setTimeout(()=>stop.abort(),6000),r=await fetch(cfg.url,{signal:stop.signal,credentials:'omit'});clearTimeout(to);const m=r.ok?await r.json():null;
    if(!okManifest(m,/^https:\/\/[^\s"']+$/)||typeof m.assign!=='object'||!newer(m.version,man.version))return 'rejected';
    const got={bridgepoint:0};let n=0;for(const [k,a] of Object.entries(m.artworks)){if(k==='bridgepoint'||n>2)continue;const img=await new Promise(ok=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=a.src});if(!img||!img.naturalWidth)continue;n++;draw(n,img,a.width,a.height);asp[n]=a.width/a.height;got[k]=n}
    apply(m.assign,got);return 'applied '+m.version}catch(e){return 'unavailable'}};
  return {t,ready,asp,rejected:used,remote}}
 function build({T,S,V,tier,CHUNKS}){
  let man=okManifest(window.CAMPAIGN)?CAMPAIGN:{...CAMPAIGN,assign:{'*':'bridgepoint'},artworks:{bridgepoint:CAMPAIGN.artworks.bridgepoint}};
  const qs=new URLSearchParams(location.search).get('adtest');if(qs==='missing')man={...man,artworks:{...man.artworks,broken:{src:'data:image/png;base64,AAAA',width:10,height:10}},assign:{'*':'broken'}};
  if(qs==='invalid')man=okManifest({version:1})?null:man;
  atlas=load(T,man);
  const boxes=[],cyl=[],D=Math.PI/180;faces=[];
  const local=(b,x,y,z,yaw=0)=>{const c=Math.cos(b.yaw+yaw),s=Math.sin(b.yaw+yaw);return [b.x+x*c+z*s,(b.y||0)+y,b.z-x*s+z*c]};   // x to the viewer's right, z towards the viewer
  const steel='#30363a',grey='#7d8487';
  const box=(b,x,y,z,w,h,d,col=steel,yaw=0)=>{const p=local(b,x,y,z,yaw);boxes.push([p,b.yaw+yaw,w,h,d,col])},pole=(b,x,z,r,y0,y1,col=grey)=>{const p=local(b,x,(y0+y1)/2,z);cyl.push([p,r,y1-y0,col])};
  const list=[...BILLBOARDS,...extra];let seed=17;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(const b of list){
   const sup=b.support,cl=b.clear;let W=Math.max(...b.faces.map(f=>f.w)),H=Math.max(...b.faces.map(f=>f.h));
   b.faces.forEach((f,i)=>{
    const yaw=(Math.abs(f.yaw)>7?f.yaw*D:f.yaw),off=sup==='cube'?W/2+.02:b.faces.length>1&&sup!=='cube'?(b.depth||(sup==='canopy'?1.6:sup==='gantry'?.55:.75))/2+.05:sup==='none'?.02:.26,p=local(b,0,cl+f.h/2,0),n=[Math.sin(b.yaw+yaw),Math.cos(b.yaw+yaw)],k=f.kind;
    const curved=k==='curved';faces.push({id:b.id+(b.faces.length>1?'/'+(i+1):''),board:b.id,refs:b.refs||[],x:p[0]+n[0]*off,y:p[1],z:p[2]+n[1]*off,yaw:b.yaw+yaw,w:f.w,h:f.h,kind:k,led:k!=='static',bend:curved?1.5:0,seed:rnd(),period:8+rnd()*7,art:man.assign[b.id]||man.assign['*']||'bridgepoint'});
    if(sup!=='none'&&!curved){if(b.faces.length===1)box(b,0,cl+f.h/2,0,f.w+.3,f.h+.3,.46,steel,yaw)}
    if(curved)box(b,0,cl+f.h/2,-.35,f.w*.86,f.h+.2,.5,steel,yaw)});
   if(b.faces.length>1&&sup!=='cube'&&sup!=='none')box(b,0,cl+H/2,0,W+.3,H+.3,b.depth||(sup==='canopy'?1.6:sup==='gantry'?.55:.75));
   if(sup==='cube'){box(b,0,cl+H/2,0,W,H+.4,W);pole(b,0,0,.85,0,cl);box(b,0,.35,0,3.2,.7,3.2,'#9a958a')}
   if(sup==='mono'){pole(b,0,-.05,Math.min(.7,.28+W*.028),0,cl);box(b,0,cl-.18,0,W*.7,.3,.5)}
   if(sup==='twin'){for(const s of [-1,1]){pole(b,s*W*.3,-.05,Math.min(.55,.2+W*.016),0,cl);box(b,s*W*.3,.25,0,1.3,.5,1.3,'#9a958a')}box(b,0,cl-.18,0,W*.86,.3,.5);if(H>9)for(const s of [-1,1])box(b,s*W*.3,cl+H/2,-.55,.4,H,.5)}
   if(sup==='gantry'){const L=(b.span||12)/2+.35;for(const s of [-1,1]){pole(b,s*L,0,.3,0,cl+H*.72,'#a4a9aa');box(b,s*L,.35,0,1.1,.7,1.1,'#9a958a')}for(const y of [cl-.2,cl+H*.62])for(const z of [-.45,.45])box(b,0,y,z*.7,2*L,.18,.16,'#a4a9aa')}
   if(sup==='canopy')for(let i=-4;i<=4;i++){box(b,i*W/9,cl+H*.35,-1.4,.14,H*.8,.14,grey);box(b,i*W/9,cl-.6,0,.25,1.3,.25,grey)}
   b.walk&&box(b,0,cl-.25,.7,W,.06,.7,grey)
  }
  // Face shader: white panel with the whole mark, blue and purple wings sampled from the artwork, LED cells close up.
  const g=new T.PlaneGeometry(1,1,14,1),I=new T.InstancedBufferGeometry();I.index=g.index;I.attributes.position=g.attributes.position;I.attributes.uv=g.attributes.uv;I.attributes.normal=g.attributes.normal;
  const n=faces.length,A=new Float32Array(n*4),B=new Float32Array(n*4),slot=new Float32Array(n);faces.forEach((f,i)=>{A.set([f.w,f.h,f.bend,f.led?1:0],i*4);B.set([f.seed,f.period,f.kind==='led3d'?1:0,0],i*4)});
  g.setAttribute('fa',new T.InstancedBufferAttribute(A,4));g.setAttribute('fb',new T.InstancedBufferAttribute(B,4));const sa=new T.InstancedBufferAttribute(slot,1);g.setAttribute('slot',sa);
  const P=CAMPAIGN.artworks.bridgepoint.palette,lin=c=>new T.Color(c[0]/255,c[1]/255,c[2]/255).convertSRGBToLinear();
  const m=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),aspects={value:atlas.asp};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{art:{value:atlas.t},aspects,clock:time,dark:night,cBlue:{value:lin(P.blue)},cPurple:{value:lin(P.purple)},cGreen:{value:lin(P.green)}});
   s.vertexShader='attribute vec4 fa,fb;attribute float slot;varying vec2 vM;varying vec4 vF,vG;varying float vS;varying vec3 vT;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=vec3(position.xy*fa.xy,0.);
    if(fa.z>0.){float a=position.x*fa.z,r=fa.x/fa.z;transformed.x=sin(a)*r;transformed.z=(cos(a)-1.)*r+.16;}
    vM=vec2(uv.x,uv.y)*fa.xy;vF=fa;vG=fb;vS=slot;`).replace('#include <project_vertex>',`#include <project_vertex>
    {mat3 im=mat3(instanceMatrix);vec3 toCam=cameraPosition-(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vT=vec3(dot(toCam,normalize(im[0])),dot(toCam,normalize(im[1])),dot(toCam,normalize(im[2])));}`);
   s.fragmentShader='uniform sampler2D art;uniform float aspects[4],clock,dark;uniform vec3 cBlue,cPurple,cGreen;varying vec2 vM;varying vec4 vF,vG;varying float vS;varying vec3 vT;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 z=vF.xy,p=vM;float led=vF.w,la=vS<.5?aspects[0]:vS<1.5?aspects[1]:vS<2.5?aspects[2]:aspects[3],wide=z.x/z.y;
    // very wide spans repeat the complete mark in equal bays
    float bays=wide>4.2?max(3.,floor(wide/3.1)):1.,bw=z.x/bays;vec2 q=vec2(mod(p.x,bw),p.y);
    float panel=wide<1.35?bw:min(bw,max(z.y*la*1.26,z.y*1.18));
    float lh=min(z.y*.84,panel*.84/la);vec2 half_=vec2(lh*la,lh)*.5,c=q-vec2(bw,z.y)*.5;
    float per=mix(1.,vG.y,led),t=led>.5?clock+vG.x*37.:0.,k=floor(t/per),f=smoothstep(0.,.9,mod(t,per));
    float m1=mod(k,3.),m0=mod(k+2.,3.);
    vec2 un=p/z;vec3 grad=mix(cBlue,cPurple,smoothstep(.05,.95,un.x*.75+un.y*.25));
    float edge=smoothstep(panel*.5-.02*z.y,panel*.5+.02*z.y,abs(c.x)),soft=smoothstep(panel*.5,panel*.5+max(.01,(bw-panel)*.5),abs(c.x));
    vec3 plain=mix(vec3(1.),mix(vec3(1.),grad,.16),soft);
    vec3 wing=mix(vec3(1.),grad,edge);
    float sw=fract(t*.07+vG.x),d=abs(un.x*.8+un.y*.35-sw*1.6+.2),beam=exp(-d*d*46.);
    vec3 moving=mix(vec3(1.),mix(grad*.92,vec3(1.),beam*.55),edge);
    // portrait and square: quiet motion stays in the margin outside the clear space
    float mg=1.-smoothstep(0.,.055,min(min(un.x,1.-un.x)*z.x,min(un.y,1.-un.y)*z.y)/min(z.x,z.y));
    if(wide<1.35){wing=mix(vec3(1.),grad,mg);moving=mix(vec3(1.),mix(grad,cGreen,.25+.25*sin(t*.5+un.y*5.)),mg*.8);plain=vec3(1.);}
    vec3 a=m0<.5?plain:m0<1.5?wing:moving,b=m1<.5?plain:m1<1.5?wing:moving;
    vec3 col=led>.5?mix(a,b,f):wing;
    if(vG.z>.5){ // shallow stage behind the panel; only the background shifts with the viewer
     vec2 e=(un-.5)*2.;vec2 sh=clamp(vT.xy/max(2.,vT.z),-1.2,1.2)*.16;float w0=1.;vec3 room=vec3(0.);
     for(int i=0;i<4;i++){float fi=float(i),sc=1.-.085*fi;vec2 o=abs(e+sh*fi*.32)/sc;float r=max(o.x,o.y);float ln=smoothstep(.985,.995,r)*step(r,1.03);room=mix(room,mix(cPurple,cBlue,fi/3.)*(.45+.25*fi),step(r,1.));room+=ln*mix(cBlue,vec3(1.),.5)*.5;}
     vec2 pb=abs(c)-vec2(min(panel*.45,half_.x*1.2),half_.y*1.2);float pn=1.-smoothstep(0.,.05,max(pb.x,pb.y));
     float sd=1.-smoothstep(0.,z.y*.05,max(pb.x-sh.x*z.x*.12,pb.y-sh.y*z.y*.12));room*=1.-.45*sd;col=mix(room,vec3(1.),pn);lh=lh;}
    float sc3=vG.z>.5?.9:1.;vec2 l=c/(half_*sc3);
    if(max(abs(l.x),abs(l.y))<1.){ // whole mark, original proportions
     vec2 cellO=vec2(mod(vS,2.),1.-floor(vS/2.)),fit=la>1.?vec2(1.,1./la):vec2(la,1.);
     vec2 tuv=(cellO+.5+l*.5*fit*(480./512.))*.5;col=sRGBToLinear(vec4(texture2D(art,tuv).rgb,1.)).rgb;}
    if(led>.5){vec2 px=p/.016;float near_=1.-smoothstep(.12,.45,max(fwidth(px.x),fwidth(px.y)));if(near_>0.){vec2 h=fract(px)-.5;col*=mix(1.,1.18-1.5*smoothstep(.18,.5,length(h)),near_*.8);}}
    float lum=led>.5?mix(.96,.80,dark):mix(.86,.42,dark);diffuseColor.rgb=col*lum;`)};
  mesh=new T.InstancedMesh(g,m,n);const q=new T.Quaternion(),M=new T.Matrix4(),up=V(0,1,0),one=V(1,1,1);faces.forEach((f,i)=>{q.setFromAxisAngle(up,f.yaw);M.compose(V(f.x,f.y,f.z),q,one);mesh.setMatrixAt(i,M)});
  mesh.frustumCulled=false;mesh.layers.enable(2);mesh.name='advertising faces';S.add(mesh);
  atlas.ready.then(sl=>{faces.forEach((f,i)=>{slot[i]=sl[f.art]??0});sa.needsUpdate=true;return atlas.remote(CAMPAIGN.remote,(as,got)=>{faces.forEach((f,i)=>{slot[i]=got[as[f.board]||as['*']]??0});sa.needsUpdate=true}).then(r=>{remoteState=r})}).catch(()=>{status='failed'});
  const mk=(geo,L,set)=>{const I2=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.62,metalness:.25}),L.length);L.forEach((e,i)=>{set(e);I2.setMatrixAt(i,M);I2.setColorAt(i,new T.Color(e[e.length-1]).convertSRGBToLinear())});I2.castShadow=I2.receiveShadow=true;I2.userData.range=[900,2200];S.add(I2)};
  mk(new T.BoxGeometry(1,1,1),boxes,e=>{q.setFromAxisAngle(up,e[1]);M.compose(V(...e[0]),q,V(e[2],e[3],e[4]))});
  mk(new T.CylinderGeometry(1,1,1,12),cyl,e=>{q.identity();M.compose(V(...e[0]),q,V(e[1],e[2],e[1]))});
  // Light spill: one additive ground patch per digital face, brighter and longer on wet asphalt.
  {const L=faces.filter(f=>f.led&&f.h>2),gg=new T.PlaneGeometry(1,1);gg.rotateX(-Math.PI/2);const w=new Float32Array(L.length);
   const gm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{dark:night,wet:wetU,a:{value:lin(P.blue)},b:{value:lin(P.purple)}},vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 u;varying float d;void main(){u=uv;vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-mv.z;gl_Position=projectionMatrix*mv;\n#include <logdepthbuf_vertex>\n}',fragmentShader:'#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform float dark,wet;uniform vec3 a,b;varying vec2 u;varying float d;void main(){\n#include <logdepthbuf_fragment>\nfloat x=abs(u.x-.5)*2.,y=u.y;float s=smoothstep(1.,.2,x)*smoothstep(0.,.55,y)*smoothstep(1.,.75,y);float streak=smoothstep(.75,0.,x)*smoothstep(0.,.8,y);vec3 c=mix(vec3(.92),mix(a,b,u.x),.45);gl_FragColor=vec4(c,(s*.09+streak*.20*wet)*dark*smoothstep(260.,60.,d));}'});
   glow=new T.InstancedMesh(gg,gm,L.length);L.forEach((f,i)=>{const len=Math.min(46,12+f.h*2.4);q.setFromAxisAngle(up,f.yaw);M.compose(V(f.x+Math.sin(f.yaw)*len/2,.098,f.z+Math.cos(f.yaw)*len/2),q,V(f.w*1.25,1,len));glow.setMatrixAt(i,M)});glow.frustumCulled=false;glow.renderOrder=2;S.add(glow)}
  return {keep:[mesh,glow]}
 }
 return {add,sight,build,okManifest,get faces(){return faces},get mesh(){return mesh},get status(){return status},get remote(){return remoteState},get clock(){return time.value},get rejected(){return atlas?.rejected||[]},
  // the clock runs only while the game runs, so pausing holds every screen
  update(t,dusk,wet){time.value=t;night.value=dusk===2?1:dusk?.55:0;wetU.value=wet;if(glow)glow.visible=night.value>0}}
})();
