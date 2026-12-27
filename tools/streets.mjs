// Photograph free-drive positions. node tools/streets.mjs name '[{"at":"Akin Adesola Street"},{"x":1,"z":2,"angle":0,"cam":2}]'   env TIER, HTML, STEP
import {chromium} from 'playwright';import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const [name,spec]=process.argv.slice(2),L=JSON.parse(spec),html=process.env.HTML||'Drive-Lagos.html',tier=process.env.TIER||'0';
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('PAGEERROR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,700)));
 await p.addInitScript(o=>{if(o)window.OLDROADS=true;let s=77;Math.random=()=>(s=s*16807%2147483647)/2147483647;Date.now=()=>1798366800000;window.__q=[];window.requestAnimationFrame=f=>{__q.push(f);return __q.length};let t=1000;performance.now=()=>t;window.__step=(ms=33.33)=>{t+=ms;const q=__q;__q=[];for(const f of q)f(t)}},!!process.env.OLD);
 await p.goto(pathToFileURL(html).href+(process.env.QS||''));
 await p.evaluate(tier=>{const C=THREE.WebGLRenderer;window.__draw=false;THREE.WebGLRenderer=class extends C{constructor(o){super({...o,preserveDrawingBuffer:true});window.__R=this;const raw=this.render.bind(this);this.render=(s,c)=>{if(window._cd&&c===_cd.cam){window.__S=s;if(!__draw)return}raw(s,c)}}};document.querySelector('#tier').value=tier;document.querySelector('#ozGo').click()},tier);
 for(let i=0;i<6;i++)await p.evaluate(()=>__step());await p.waitForFunction(()=>window._cd&&window._wimg,null,{timeout:120000});
 fs.mkdirSync('test-output',{recursive:true});let i=0;
 for(const s of L){const r=await p.evaluate(({s,n})=>{document.getElementById('load')?.remove();
   if(s.board){ // from the nearest road, at a driver's eye height, looking at one face
    const f=_cd.ads.faces.filter(f=>f.board===s.board)[s.face||0],D=s.dist||60,nx=Math.sin(f.yaw),nz=Math.cos(f.yaw);let best=null,bd=1e9;for(const e of lagosRoads.data.graph)for(let i=0;i<e.p.length;i++){const p=e.p[i],a=(p[0]-f.x)*nx+(p[1]-f.z)*nz,d=Math.hypot(p[0]-f.x-nx*D,p[1]-f.z-nz*D)+('MTps'.includes(e.k)?0:25);if(a>D*.4&&d<bd){bd=d;best=[p[0],(e.y&&e.y[i]||0)+1.7,p[1]]}}
    if(!best||bd>D*1.4)best=[f.x+nx*D,1.7+Math.max(0,f.y-14),f.z+nz*D];s={...s,x:best[0],z:best[2],angle:Math.atan2(-nx,-nz),eye:best,look:[f.x,Math.max(3,f.y*.7),f.z]}}if(_cd.st.lbl)document.getElementById('lbl').click();while((+_cd.st.dusk||0)!==(s.dusk||0))document.getElementById('tod').click();if(!!s.wet!==_cd.fx.wet.value>0)document.getElementById('wet').click();
   _cd.setRoute(s.route??20,s.s||0);if(s.route===undefined)_cd.setFree?.(s.at||{x:s.x,z:s.z,angle:s.angle||0,name:''});_cd.st.cam=0;__draw=false;for(let i=0;i<(s.step??n);i++)__step();_cd.st.snap=true;
   if(s.eye){const f=__S;__step(1);_cd.cam.position.set(...s.eye);_cd.cam.lookAt(...s.look);_cd.cam.updateMatrixWorld()}
   __draw=true;if(s.eye)__R.render(__S,_cd.cam);else __step(16);__draw=false;const w=_cd.wheel||{x:_cd.me.position.x,z:_cd.me.position.z,angle:0};return {png:__R.domElement.toDataURL('image/jpeg',.9),cars:_cd.net?.pool.filter(c=>c.act).length,w:w&&[w.x,w.z,w.angle].map(v=>+v.toFixed(1)),calls:__R.info.render.calls,tris:__R.info.render.triangles}},{s,n:+process.env.STEP||90});
  fs.writeFileSync(`test-output/${name}-${i++}.jpg`,Buffer.from(r.png.split(',')[1],'base64'));delete r.png;console.log(i-1,s.at||'',JSON.stringify(r))}
}finally{await b.close()}
