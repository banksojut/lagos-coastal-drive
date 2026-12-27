// Can every mapped street in Lekki Phase 1, Ikoyi and Victoria Island be driven from every other?
// Flood fill over the drawn road surface (1 m), joined by the mapped decks. A car needs 1 m clear each side.
import {chromium} from 'playwright';import {pathToFileURL} from 'node:url';
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{const p=await b.newPage({viewport:{width:640,height:360}});const er=[];p.on('pageerror',e=>er.push(e.message));await p.goto(pathToFileURL(process.argv[2]||'Drive-Lagos.html').href);
 await p.evaluate(()=>{document.querySelector('#tier').value='0';document.querySelector('#ozGo').click()});await p.waitForFunction(()=>window._cd&&_cd.net,null,{timeout:120000});
 const r=await p.evaluate(()=>{
  const G=lagosRoads.data.graph,X0=-4050,Z0=-5000,W=19000,H=5500,ok=new Uint8Array(W*H);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++)if(lagosRoads.road(i+X0+.5,j+Z0+.5))ok[j*W+i]=1;
  const nar=new Uint8Array(ok);for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(ok[k]&&!(ok[k-1]&&ok[k+1]&&ok[k-W]&&ok[k+W]))nar[k]=0}
  const lab=new Int32Array(W*H),size=[0];let n=0;const st=[];
  for(let k=0;k<nar.length;k++){if(!nar[k]||lab[k])continue;n++;let c=0;st.push(k);lab[k]=n;while(st.length){const a=st.pop();c++;for(const d of [1,-1,W,-W])if(nar[a+d]&&!lab[a+d]){lab[a+d]=n;st.push(a+d)}}size.push(c)}
  const par=size.map((_,i)=>i),f=a=>par[a]===a?a:par[a]=f(par[a]);
  const at=(x,z)=>{let best=0,bd=1e9;for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const k=(Math.floor(z-Z0)+j)*W+Math.floor(x-X0)+i;if(lab[k]&&i*i+j*j<bd){bd=i*i+j*j;best=lab[k]}}return best};
  // decks: join the ground at both ends of each connected run of deck edges
  const deck=G.filter(e=>e.deck),dn=new Map();for(const e of deck)for(const [k,q] of [[e.a,e.p[0]],[e.b,e.p[e.p.length-1]]]){let l=dn.get(k);if(!l)dn.set(k,l=[]);l.push(q)}
  const dp=new Map(),df=a=>{let r=a;while(dp.has(r)&&dp.get(r)!==r)r=dp.get(r);return r};for(const e of deck){dp.set(df(e.a),df(e.b))}
  const root=new Map();for(const [k,l] of dn){const g=at(...l[0]);if(!g)continue;const r=df(k);if(root.has(r))par[f(g)]=f(root.get(r));else root.set(r,g)}
  const D={'Lagos Island':e=>e.p[0][0]<-880&&e.p[0][1]<-2020&&e.p[0][1]>-4760&&e.p[0][0]>-3860,'Lekki-Epe Expressway to Chevron':e=>e.name==='Lekki-Epe Expressway','Lekki Phase 1':e=>e.p[0][0]>4380&&e.p[0][0]<7560&&e.p[0][1]>-3450&&e.p[0][1]<-820-(7560-e.p[0][0])*.17,'Ikoyi':e=>e.p[0][0]>-500&&e.p[0][0]<4100&&e.p[0][1]<-2130||e.p[0][0]>=4100&&e.p[0][1]<-3500,'Victoria Island':e=>e.p[0][0]>-620&&e.p[0][0]<3300&&e.p[0][1]>-1800&&e.p[0][1]<60};
  const m=at(1094,-641),main=f(m),out={};
  for(const k in D){let t=0,g=0,miss={};for(const e of G){if(e.deck||!D[k](e))continue;const q=_cd.net.at(e,e.L/2,1),l=at(q[0],q[1]);t+=e.L;if(l&&f(l)===main)g+=e.L;else miss[e.name||'unnamed '+e.k]=(miss[e.name||'unnamed '+e.k]||0)+Math.round(e.L)}
   out[k]={km:+(t/1000).toFixed(1),reachable:+(100*g/t).toFixed(1),missing:Object.entries(miss).sort((a,b)=>b[1]-a[1]).slice(0,14).map(a=>a.join(' ')+' m')}}
  const rb=G.filter(e=>e.ring);out.roundabouts={edges:rb.length,joined:rb.filter(e=>{const q=_cd.net.at(e,e.L/2,1);return f(at(q[0],q[1]))===main}).length};return out});
 console.log(JSON.stringify(r,null,1),er);
}finally{await b.close()}
