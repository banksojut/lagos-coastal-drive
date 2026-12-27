import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
// Exercise the simulation while skipping GPU draw calls. See smoke.mjs for graphics.
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.addInitScript(()=>{for(const f of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])WebGL2RenderingContext.prototype[f]=()=>{}});
await p.goto(pathToFileURL('Drive-Lagos.html').href,{timeout:120000});
await p.screenshot({path:'/tmp/home.png'});
await p.click('#find');await p.getByRole('button',{name:'Map',exact:true}).first().click();assert.equal(await p.locator('#listings canvas').count(),1);await p.click('#home');
await p.click('#find');await p.selectOption('#area','Ikoyi');await p.fill('#query','Awolowo');assert(await p.locator('#listings article').count()>0);
await p.click('#home');await p.click('#tours');assert.equal(await p.locator('#picks button').count(),21);
await p.click('#home');await p.selectOption('#tier','0');await p.click('#testFPS');
await p.waitForFunction(()=>window._cd&&!document.querySelector('#load'),null,{timeout:70000});
console.log('Portable loaded');
assert.equal(await p.locator('#bench').isVisible(),true);await p.evaluate(()=>{for(const name of ['Medium','High','Low']){const b=document.getElementById('qual');b.click();if(!b.textContent.includes(name))throw Error('Quality switch')}});
const results=await p.evaluate(async()=>{
 const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const click=id=>document.getElementById(id).click(),{st,setRoute}=window._cd;
 const routes=[];
 for(let i=0;i<21;i++){setRoute(i,0);st.v=10;await frame();const moved=st.s>0;st.s=1e9;await frame();routes.push(moved&&st.done&&st.s>300)}
 click('cityBtn');click('roam');document.querySelector('#picks button').click();await frame();
 const before=_cd.me.position.clone();window.dispatchEvent(new KeyboardEvent('keydown',{key:'w'}));await frame();await frame();window.dispatchEvent(new KeyboardEvent('keyup',{key:'w'}));
 console.log('free',before.distanceTo(_cd.me.position));if(before.distanceTo(_cd.me.position)<=0)throw Error('No movement');
 click('cityBtn');click('find');document.querySelector('#listings article .buttons button:nth-child(2)').click();await frame();if(st.r<12)throw Error('Tour jump failed');
 click('cityBtn');click('showcase');await frame();if(st.r!==20||st.lbl||!document.body.classList.contains('gallery'))throw Error('Gallery failed');click('nextStop');click('driveOn');await frame();if(!st.cc||st.set!==40)throw Error('Resume failed');
 setRoute(0);click('challenge');click('again');const start=st.s;
 for(const [m,v] of [[300,48],[600,32],[900,20]]){st.s=start+m;st.v=v/3.6;await frame()}
 const score=document.querySelector('#resultScore').textContent;click('again');const replay=!st.done&&st.s===start;click('quit');
 return {routes:routes.filter(Boolean).length,score,replay,exit:!document.body.classList.contains('racing')&&st.r===7}
});
console.log(results);assert.deepEqual(results,{routes:21,score:'100/100',replay:true,exit:true});assert.deepEqual(errors,[]);
}finally{await b.close()}
