// Every advertising face, every quality tier, whole animation cycle: is the complete Bridgepoint mark there, the right way round?
// Each face is drawn alone, square on, and its mark area is compared with the supplied PNG. Usage: node tools/ads-test.mjs
import {chromium} from 'playwright';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});mkdirSync('test-output',{recursive:true});
const mark='data:image/png;base64,'+readFileSync('assets/campaign/Bridgepoint.png').toString('base64'),out=[];
try{for(const [tier,qs] of [[0,''],[1,''],[2,''],[3,''],[0,'?adtest=missing'],[0,'?adtest=invalid']]){const p=await b.newPage({viewport:{width:640,height:360}});const er=[],net=[];p.on('pageerror',e=>er.push(e.message));p.on('request',r=>/^https?:/.test(r.url())&&net.push(r.url()));
 await p.addInitScript(()=>{window.__q=[];window.requestAnimationFrame=f=>{__q.push(f);return __q.length};let t=1000;performance.now=()=>t;window.__step=(ms=33)=>{t+=ms;const q=__q;__q=[];for(const f of q)f(t)}});
 await p.goto(pathToFileURL('Drive-Lagos.html').href+qs);await p.evaluate(t=>{document.querySelector('#tier').value=t;document.querySelector('#ozGo').click()},String(tier));for(let i=0;i<3;i++)await p.evaluate(()=>__step());
 await p.waitForFunction(()=>window._cd&&_cd.net&&_cd.ads.status!=='loading'&&_cd.ads.status!=='pending',null,{timeout:300000});await p.waitForTimeout(300);
 const r=await p.evaluate(async mark=>{const {T,R,ads}=_cd,F=ads.faces,W=192,im=await new Promise(o=>{const i=new Image();i.onload=()=>o(i);i.src=mark});
  // reference: the coloured extent of the supplied file
  const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);let d=g.getImageData(0,0,c.width,c.height).data,x0=1e9,x1=0,y0=1e9,y1=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(Math.min(d[i],d[i+1],d[i+2])<250){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
  const la=CAMPAIGN.artworks.bridgepoint.width/CAMPAIGN.artworks.bridgepoint.height,N=48,k=document.createElement('canvas');k.width=k.height=N;const h=k.getContext('2d');h.imageSmoothingQuality='high';h.drawImage(im,x0,y0,x1-x0+1,y1-y0+1,0,0,N,N);d=h.getImageData(0,0,N,N).data;const ref=[];for(let i=0;i<N*N;i++)ref.push(d[i*4],d[i*4+1],d[i*4+2]);
  const corr=(a,b)=>{let n=a.length,ma=0,mb=0;for(let i=0;i<n;i++){ma+=a[i];mb+=b[i]}ma/=n;mb/=n;let s=0,p=0,q=0;for(let i=0;i<n;i++){const u=a[i]-ma,v=b[i]-mb;s+=u*v;p+=u*u;q+=v*v}return s/Math.sqrt(p*q||1)};
  const flip=ref.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let j=0;j<3;j++)flip[(y*N+x)*3+j]=ref[(y*N+N-1-x)*3+j];
  const S2=new T.Scene(),mesh=ads.mesh,home=mesh.parent,cam=new T.OrthographicCamera(-1,1,1,-1,.1,60),rt=new T.WebGLRenderTarget(W,W,{encoding:T.sRGBEncoding}),buf=new Uint8Array(W*W*4),oldEnc=R.outputEncoding,oldT=R.toneMapping,rows=[];S2.background=new T.Color(0);S2.add(mesh);const cnt=mesh.count,M=new T.Matrix4(),M0=new T.Matrix4(),t0=1000;
  for(let i=0;i<F.length;i++){const f=F[i],wide=f.w/f.h,bays=wide>4.2?Math.max(3,Math.floor(wide/3.1)):1,bw=f.w/bays,panel=wide<1.35?bw:Math.min(bw,Math.max(f.h*la*1.26,f.h*1.18)),lh=Math.min(f.h*.84,panel*.84/la)*(f.kind==='led3d'?.9:1),lw=lh*la;let lo=1,mir=-1;
   for(let bay=0;bay<bays;bay++)for(const u of f.led?[.02,.5,.97,1.02,1.5,1.97,2.02,2.5,2.97]:[.5]){if(bay&&u!==.5)continue;ads.update(Math.max(0,u*f.period*1+3*f.period*4-f.seed*37),0,0);const nx=Math.sin(f.yaw),nz=Math.cos(f.yaw),rx=Math.cos(f.yaw),rz=-Math.sin(f.yaw),ox=(bay+.5)*bw-f.w/2;
    // curved faces: aim along the local normal of this part
    const a=f.bend?ox/f.w*f.bend:0,r=f.bend?f.w/f.bend:0,px=f.bend?Math.sin(a)*r:ox,pz=f.bend?(Math.cos(a)-1)*r+.16:0,cx=f.x+rx*px+nx*pz,cz=f.z+rz*px+nz*pz;
    cam.position.set(cx+(nx*Math.cos(a)+rx*Math.sin(a))*20,f.y,cz+(nz*Math.cos(a)+rz*Math.sin(a))*20);cam.lookAt(cx,f.y,cz);const ww=f.bend?2*r*Math.sin(lw/2/r):lw;cam.left=-ww/2;cam.right=ww/2;cam.top=lh/2;cam.bottom=-lh/2;cam.updateProjectionMatrix();
    R.setRenderTarget(rt);R.render(S2,cam);R.readRenderTargetPixels(rt,0,0,W,W,buf);R.setRenderTarget(null);const got=[],q=W/N;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=[0,0,0];for(let yy=0;yy<q;yy++)for(let xx=0;xx<q;xx++){const i=((W-1-(y*q+yy))*W+x*q+xx)*4;s[0]+=buf[i];s[1]+=buf[i+1];s[2]+=buf[i+2]}got.push(...s)}
    const v=corr(got,ref);if(v<lo)lo=v;mir=Math.max(mir,corr(got,flip))}
   rows.push({id:f.id,board:f.board,refs:f.refs.join('+'),kind:f.kind,w:f.w,h:f.h,marks:bays,match:+lo.toFixed(3),mirroredMatch:+mir.toFixed(3)})}
  home.add(mesh);return {rows,status:ads.status,rejected:ads.rejected,remote:ads.remote}},mark);
 const m=r.rows.map(x=>x.match),bad=r.rows.filter(x=>x.match<.85||x.mirroredMatch>x.match-.05);console.log('tier',tier,qs||'normal','faces',r.rows.length,'structures',new Set(r.rows.map(x=>x.board)).size,'lowest match',Math.min(...m),'status',r.status,'rejected',r.rejected.join()||'none','remote',r.remote,'failures',bad.length?JSON.stringify(bad.slice(0,6)):0);
 out.push({tier,qs,...r});writeFileSync('test-output/ads.json',JSON.stringify(out,null,1));assert.equal(bad.length,0);assert.deepEqual(er,[]);assert.deepEqual(net,[]);await p.close()}
 console.log('Every advertising face carries the whole mark, unmirrored, through its full cycle')
}finally{await b.close()}
