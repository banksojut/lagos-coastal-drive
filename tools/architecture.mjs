import {chromium} from 'playwright';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
const w=+(process.env.W||768);
const p=await b.newPage({viewport:{width:w,height:Math.round(w*.56)},hasTouch:true,isMobile:true});
p.on('pageerror',e=>console.log(e.stack));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,2500))});
await p.goto(pathToFileURL('Drive-Lagos.html').href);
fs.mkdirSync('test-output',{recursive:true});
await p.evaluate(()=>{
 const C=THREE.WebGLRenderer;THREE.WebGLRenderer=class extends C{
  constructor(o){super(o);const raw=this.render.bind(this);
   this.render=(s,c)=>{if(c.layers.mask===4&&window.capture)return;if(c===window._cd?.cam){if(!window._wimg||window.capture)return;raw(s,c);window.capture=this.domElement.toDataURL('image/jpeg',.93)}else raw(s,c)}
  }};
 document.querySelector('#tier').value='0';document.querySelector('#showcase').click()
});
for(let i=0;i<5;i++){
 await p.waitForFunction(()=>window.capture,null,{timeout:200000});
 const data=await p.evaluate(()=>capture);fs.writeFileSync('test-output/street'+i+'.jpg',Buffer.from(data.split(',')[1],'base64'));console.log('view',i);
 if(i<4)console.log(await p.evaluate(i=>{
  const btn=k=>document.getElementById(k).click();
  if(i<4)btn('nextStop');
  if(i===4){btn('driveOn');_cd.setRoute(20,2280)}
  if(i===5)btn('wet');
  if(i===6){btn('roadState');btn('tod')}
  if(i===7)btn('tod');
  if(i===8){btn('tod');btn('qual')}
  _cd.fx.reset();window.capture=null;
  return {hdr:_cd.fx.canHDR,wet:_cd.fx.wet.value,time:_cd.st.dusk,quality:document.getElementById('qual').textContent}
 },i))
}
}finally{await b.close()}
