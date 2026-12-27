// Headless regression test: loads dist/, drives every route, cycles cameras and times of day, checks phone layout.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {serve} from './serve.mjs';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),OUT=path.join(R,'test-output');fs.mkdirSync(OUT,{recursive:true});
const srv=await serve('dist'),b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let fail=0;const res={};
const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+(x!==''?'  '+x:''));if(!c)fail++};
for(const [name,opt] of [['desktop',{viewport:{width:1100,height:620}}],['phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){
  const c=await b.newContext(opt),p=await c.newPage(),errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1')&&!/^(data|blob):/.test(r.url()))ext.push(r.url())});
  await p.addInitScript(()=>{const P=WebGL2RenderingContext.prototype;window.__gl={c:0,t:0};for(const [k,i] of [['drawElements',1],['drawArrays',2],['drawElementsInstanced',1],['drawArraysInstanced',2]]){const f=P[k];P[k]=function(...a){__gl.c++;if(a[0]===4)__gl.t+=a[i]/3*(k.endsWith('Instanced')?a[a.length-1]:1);return f.apply(this,a)}}});
  const t0=Date.now();await p.goto(`http://127.0.0.1:${srv.port}/`,{timeout:180000});await p.evaluate(()=>document.querySelector('#cross').click());await p.waitForFunction(()=>window._cd&&!document.getElementById('load'),null,{timeout:180000});const load=Date.now()-t0;ok(name+' loads',true,load+' ms (software rendering)');
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.evaluate(()=>_cd.setTraffic(0));
  const n=await p.evaluate(()=>document.getElementById('route').options.length);ok(name+' has 21 routes',n===21,n);
  const list=[];for(let i=0;i<n;i++){const v=await p.evaluate(i=>{_cd.setRoute(i,0);_cd.st.v=20;return _cd.st.s},i);await frame();await frame();const moved=await p.evaluate(()=>_cd.st.s);
    await p.evaluate(()=>{_cd.st.s=1e9});await frame();const r=await p.evaluate(()=>({len:Math.round(_cd.st.s),done:_cd.st.done,to:document.getElementById('msgT').textContent,title:document.getElementById('route').selectedOptions[0].textContent}));
    if(!(moved>v&&r.done&&r.len>300))fail++,console.log('FAIL route',i,r);list.push({id:i,name:r.title,metres:r.len})}
  ok(name+' every route drives and arrives',list.length===21);res[name]={load,routes:list,perf:{}};
  for(const tod of ['day','dusk','night']){await p.evaluate(()=>_cd.setRoute(0,700));for(let k=0;k<4&&!(await p.textContent('#tod')).endsWith(tod);k++)await p.evaluate(()=>document.getElementById('tod').click());
    ok(name+' time of day '+tod,(await p.textContent('#tod')).endsWith(tod));await p.waitForTimeout(1500);await frame();const g=await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>{__gl.c=0;__gl.t=0;requestAnimationFrame(()=>r({drawCalls:__gl.c,triangles:Math.round(__gl.t)}))})));res[name].perf[tod]=g;await p.screenshot({timeout:180000,path:path.join(OUT,`${name}-${tod}.png`)})}
  const cams=[];for(let k=0;k<4;k++){await p.evaluate(()=>document.getElementById('cam').click());await frame();cams.push(await p.textContent('#cam'))}ok(name+' four cameras',new Set(cams).size===4,cams.join(' | '));
  ok(name+' no script errors',!errs.length,errs.join(';'));ok(name+' no external requests',!ext.length,ext.join(';'));res[name].osmCreditVisible=await p.evaluate(()=>getComputedStyle(document.getElementById('attr')).display!=='none');
  if(!res[name].osmCreditVisible)console.log('KNOWN '+name+' OpenStreetMap credit is hidden (see docs/KNOWN-ISSUES.md, L1)');await c.close()}
await b.close();srv.close();fs.writeFileSync(path.join(OUT,'results.json'),JSON.stringify(res,null,1));console.log(fail?`${fail} FAILED`:'ALL PASSED');process.exit(fail?1:0);
