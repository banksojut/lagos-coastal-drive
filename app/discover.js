// Discover Lagos: optional names on approach, a short sourced note on tap or pause, and an offline index. Off by default.
window.lagosDiscover=(()=>{
 const L=LANDMARKS.map(([id,name,area,x,z,also,why,look,src,,view])=>({id,name,area,x,z,also,why,look,src,view}));let on=false,cur=null,open=false,cool=new Map(),t=0,card,api=null;
 try{on=localStorage.getItem('discover-v1')==='1'}catch{}
 const el=(tag,txt,p,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;p.append(e);return e};
 function css(){const s=document.createElement('style');s.textContent=`#disc{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + var(--st));z-index:4;width:max-content;max-width:min(430px,calc(100% - 32px));background:var(--glass);color:var(--ink);border:0;border-left:4px solid #1f6fb8;border-radius:10px;padding:9px 14px;text-align:left;font:inherit;min-height:44px}
#disc[hidden]{display:none}#disc b{display:block;font-size:16px}#disc small{color:var(--mut)}#disc p{margin:6px 0 0;font-size:14px;line-height:1.45}#disc.full{cursor:default}#disc button{min-height:40px;margin-top:8px}
#idx .tile small{color:var(--mut)}@media(max-width:760px),(pointer:coarse){#disc{top:calc(158px + var(--st))}}@media(min-width:761px) and (max-width:1420px) and (pointer:fine){#disc{left:auto;right:calc(10px + var(--sr,0px));transform:none;top:calc(196px + var(--st));max-width:300px}}@media(max-height:460px){#disc{top:auto;bottom:calc(12px + var(--sb));max-width:46%}}`;document.head.append(s)}
 function draw(){if(!cur||!on){card.hidden=true;return}card.hidden=false;card.replaceChildren();card.classList.toggle('full',open);el('b',cur.name,card);el('small',cur.also||cur.area,card);
  if(open){el('p',cur.why,card);el('p','Look for: '+cur.look.charAt(0).toLowerCase()+cur.look.slice(1),card);const r=el('p','Source: ',card);cur.src.forEach((u,i)=>{const a=el('a',new URL(u).hostname.replace('www.',''),r);a.href=u;a.target='_blank';a.rel='noopener';a.style.cssText='color:inherit;margin-right:8px'});const b=el('button','Close',card);b.onclick=e=>{e.stopPropagation();open=false;cool.set(cur.id,1);cur=null;draw()}}}
 function init(a){api=a;css();card=document.createElement('div');card.id='disc';card.hidden=true;card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-live','polite');document.body.append(card);const f=()=>{if(!open&&cur){open=true;draw()}};card.onclick=f;card.onkeydown=e=>{if(e.key==='Enter')f()};
  label();document.getElementById('disBtn').onclick=()=>set(!on)}
 function label(){const b=document.getElementById('disBtn');b.textContent='Discover Lagos: '+(on?'on':'off');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
 function set(v){on=v;try{localStorage.setItem('discover-v1',v?'1':'0')}catch{}if(!v){cur=null;open=false}cool.clear();draw();label()}
 // One landmark at a time, and each only once until the car has been well away from it.
 function update(dt,p,f,v){if(!on||(t+=dt)<.4)return;t=0;for(const [id] of cool){const l=L.find(l=>l.id===id);if(Math.hypot(l.x-p.x,l.z-p.z)>520)cool.delete(id)}
  if(cur){const d=Math.hypot(cur.x-p.x,cur.z-p.z);if(!open&&(d>210||(cur.x-p.x)*f.x+(cur.z-p.z)*f.z<-25)){cool.set(cur.id,1);cur=null;draw()}else if(open&&d>420){open=false;cool.set(cur.id,1);cur=null;draw()}return}
  let best=null,bd=170;for(const l of L){if(cool.has(l.id))continue;const dx=l.x-p.x,dz=l.z-p.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*f.x+dz*f.z)>-.1*d){bd=d;best=l}}if(best){cur=best;open=false;draw()}}
 // Nearest place on the legal street graph from which the landmark is ahead of the driver.
 // Line-of-sight positions come from tools/viewpoints.mjs. The search below is the fallback.
 function viewpoint(l){if(l.view&&lagosRoads.road(l.view[0],l.view[1]))return {name:'',x:l.view[0],z:l.view[1],angle:l.view[2]};let b=null,bs=1e9;for(const e of lagosRoads.data.graph){if(e.deck||e.ring||!e.loop||e.L<14)continue;const m=e.p[e.p.length>>1];if(Math.abs(m[0]-l.x)>330||Math.abs(m[1]-l.z)>330)continue;
   for(let i=1;i<e.p.length;i++){const a=e.p[i-1],q=e.p[i],L_=Math.hypot(q[0]-a[0],q[1]-a[1])||1,tx=(q[0]-a[0])/L_,tz=(q[1]-a[1])/L_;for(const s of e.one?[1]:[1,-1]){const o=e.one?0:e.w/4,x=(a[0]+q[0])/2-tz*o*s,z=(a[1]+q[1])/2+tx*o*s,dx=l.x-x,dz=l.z-z,d=Math.hypot(dx,dz)||1,c=(dx*tx+dz*tz)*s/d;if(d<14&&!['L04','L23','L31','L32','L33'].includes(l.id)||c<.35||!lagosRoads.road(x,z))continue;const v=Math.abs(d-75)+(1-c)*70+(d<40?30:0);if(v<bs){bs=v;b={name:e.name||'',x,z,angle:Math.atan2(tx*s,tz*s)}}}}}return b}
 return {init,update,set,viewpoint,list:L,get on(){return on},get current(){return cur},get open(){return open},pause(){if(on&&cur&&!open){open=true;draw()}}}
})();
