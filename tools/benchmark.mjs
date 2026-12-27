import {chromium} from 'playwright';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const [file='Drive-Lagos.html',name='step1']=process.argv.slice(2);
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
 const p=await b.newPage({viewport:{width:800,height:450},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,1200))});
 await p.goto(pathToFileURL(file).href);
 const result=await p.evaluate(()=>new Promise(resolve=>{
  const C=THREE.WebGLRenderer;let n=0,start,frames=0,shots=[],t0=0;
  THREE.WebGLRenderer=class extends C{constructor(o){super(o);const draw=this.render.bind(this);
   this.render=(s,c)=>{
    if(!window._cd||c!==_cd.cam){draw(s,c);return}
    draw(s,c);if(!window._wimg)return;
    ++n;
    if(n===1){shots.push(this.domElement.toDataURL('image/png'));document.getElementById('driveOn').click();_cd.setRoute(20,2280);_cd.st.v=40/3.6;return}
    if(n===2)shots.push(this.domElement.toDataURL('image/png'));
    const now=performance.now();
    if(n===3)t0=now;
    if(n<6||now-t0<2500)return;
    if(!start){start=now;return}
    frames++;
    if(now-start>=12000&&frames>=6){
     hub.paused=true;
     const gl=this.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');
     resolve({shots,report:{frames,ms:now-start,fps:frames*1000/(now-start),renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,endMetres:_cd.st.s}})
    }
   }
  }};
  const lite=document.getElementById('lite');if(lite)lite.checked=true;
  const tier=document.getElementById('tier');if(tier)tier.value='0';
  document.getElementById('showcase').click()
 }));
 fs.mkdirSync('test-output',{recursive:true});
 for(const [i,data] of result.shots.entries())fs.writeFileSync('test-output/'+name+i+'.png',Buffer.from(data.split(',')[1],'base64'));
 fs.writeFileSync('test-output/'+name+'.json',JSON.stringify(result.report,null,2));console.log(result.report);
}finally{await b.close()}
