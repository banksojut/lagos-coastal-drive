// Deterministic Low-tier profile. Hardware-independent GPU workload plus software frame time.
// node tools/profile.mjs [html] [name] [--time] ; chainages sampled along route 20.
import {chromium} from 'playwright';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),[file='Drive-Lagos.html',name='profile']=args,timed=process.argv.includes('--time'),TIER=process.env.TIER||'0';
const STOPS=(process.env.STOPS||'300,974,1500,2280,2600,3100,3800,4230').split(',').map(Number);
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
 const p=await b.newPage({viewport:{width:800,height:450},hasTouch:process.env.DESK!=='1',isMobile:process.env.DESK!=='1'});
 p.on('pageerror',e=>console.log('PAGEERROR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,900))});
 // Fixed clock, fixed random and frozen traffic hour: the same traffic is drawn in every build.
 await p.addInitScript(()=>{let s=77;Math.random=()=>(s=s*16807%2147483647)/2147483647;const D=Date.now;Date.now=()=>1798366800000;localStorage.setItem('cd_tm','1');
  window.__q=[];window.requestAnimationFrame=f=>{__q.push(f);return __q.length};let t=1000;performance.now0=performance.now.bind(performance);performance.now=()=>t;window.__step=(ms=33.33)=>{t+=ms;const q=__q;__q=[];for(const f of q)f(t)}});
 await p.addInitScript(v=>{window.NOPERF=v},process.env.NOPERF||'');
 await p.goto(pathToFileURL(file).href);
 await p.evaluate(tier=>{const C=THREE.WebGLRenderer;window.__draw=false;
  THREE.WebGLRenderer=class extends C{constructor(o){super(o);window.__R=this;const raw=this.render.bind(this);this.render=(s,c)=>{if(window._cd&&c===_cd.cam){window.__S=s;if(!__draw)return}raw(s,c)}}};
  document.querySelector('#tier').value=tier;document.querySelector('#ozGo').click()},TIER);
 for(let i=0;i<6;i++)await p.evaluate(()=>__step());
 await p.waitForFunction(()=>window._cd&&window._wimg,null,{timeout:120000});
 await p.evaluate(()=>{document.getElementById('load')?.remove()});
 const out=[],SHOTS=process.argv.includes('--shots');await p.evaluate(v=>{window.__shots=v},SHOTS);await p.evaluate(v=>{window.__opt=v},JSON.parse(process.env.OPT||'{}'));
 for(const s of STOPS){
  const r=await p.evaluate(({s,timed})=>{
   const btn=document.getElementById('lbl');const o=window.__opt||{};Object.assign(window.lagosUltraHooks?.mix||{},o.mix);while((+_cd.st.dusk||0)!==(o.dusk||0))document.getElementById('tod').click();if(o.dry&&_cd.fx.wet.value)document.getElementById('wet').click();_cd.setRoute(o.route??20,s);_cd.st.cam=o.cam||0;if(_cd.st.lbl)btn.click();_cd.st.v=40/3.6;__draw=false;for(let i=0;i<30;i++)__step();_cd.st.s=s;_cd.st.v=40/3.6;_cd.st.snap=true;
   const R=__R,S=__S;if(+document.querySelector('#tier').value===3){__draw=true;for(let k=0;k<3;k++)__step(16.67);__draw=false}R.info.autoReset=false;R.info.reset();__draw=true;__step(16.67);__draw=false;
   const shot=window.__shots?R.domElement.toDataURL('image/png'):null;
   const calls=R.info.render.calls,tris=R.info.render.triangles;
   // Attribute submitted work to objects.
   const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(_cd.cam.projectionMatrix,_cd.cam.matrixWorldInverse)),rows=[];let inst=0;
   (function walk(o){if(!o.visible)return;if((o.isMesh||o.isPoints)&&(!o.frustumCulled||fr.intersectsObject(o))){const g=o.geometry,n=o.isInstancedMesh?o.count:1,v=g.index?g.index.count:g.attributes.position.count;if(o.isInstancedMesh)inst+=n;if(n)rows.push([o.name||o.userData.tag||(o.isInstancedMesh?'inst':'mesh')+':'+v/3+':'+(o.material.name||o.material.uuid?.slice(0,4)||'multi'),v/3*n,n])}for(const c of o.children)walk(c)})(S);
   rows.sort((a,b)=>b[1]-a[1]);
   let ms=null;if(timed){const gl=R.getContext(),px=new Uint8Array(4),T=[];__draw=true;for(let k=0;k<4;k++){const a=performance.now0();R.render(S,_cd.cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);T.push(performance.now0()-a)}__draw=false;T.sort((a,b)=>a-b);ms=Math.round((T[1]+T[2])/2)}
   return {s,shot,calls,tris:Math.round(tris),inst,ms,programs:R.info.programs.length,top:rows.slice(0,14).map(r=>r[0]+' tris='+Math.round(r[1])+' n='+r[2])}
  },{s,timed});
  if(r.shot){fs.mkdirSync('test-output',{recursive:true});fs.writeFileSync('test-output/'+name+'-'+r.s+'.png',Buffer.from(r.shot.split(',')[1],'base64'))}delete r.shot;
  out.push(r);console.log(r.s,'calls',r.calls,'tris',r.tris,'inst',r.inst,'ms',r.ms);if(process.env.TOP&&r.s===2280)console.log(r.top.join('\n'))
 }
 fs.mkdirSync('test-output',{recursive:true});fs.writeFileSync('test-output/'+name+'.json',JSON.stringify({file,tier:+TIER,width:800,height:450,renderer:'SwiftShader',stops:out},null,1));
}finally{await b.close()}
