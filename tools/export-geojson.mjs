// Exports every geographic layer to WGS84 GeoJSON in data/processed (opens in QGIS, geojson.io, Mapbox, Blender-GIS...).
// Hand-placed geometry (routes, street lights, highway) is read from the running page so it always matches app/.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {serve} from './serve.mjs';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),OUT=path.join(R,'data','processed');fs.mkdirSync(OUT,{recursive:true});
const LAT0=6.4234,LON0=3.4140,KX=111320*Math.cos(LAT0*Math.PI/180),KZ=110574,ll=([x,z])=>[+(LON0+x/KX).toFixed(6),+(LAT0-z/KZ).toFixed(6)];
const W=JSON.parse(fs.readFileSync(path.join(R,'app','world.js'),'utf8').replace(/^window\.WORLD=/,'').replace(/;\s*$/,''));
const dec=c=>{const a=c.split(',').map(Number),P=[[a[0],a[1]]];for(let i=2;i<a.length;i+=2)P.push([P.at(-1)[0]+a[i],P.at(-1)[1]+a[i+1]]);return P};
const F=(type,coordinates,properties)=>({type:'Feature',properties,geometry:{type,coordinates}}),line=(P,p)=>F('LineString',P.map(ll),p),poly=(P,p)=>F('Polygon',[[...P,P[0]].map(ll)],p);
const save=(n,f,src)=>{fs.writeFileSync(path.join(OUT,n+'.geojson'),'{"type":"FeatureCollection","name":"'+n+'","attribution":"'+src+'","features":[\n'+f.map(x=>JSON.stringify(x)).join(',\n')+'\n]}\n');console.log(n.padEnd(22),f.length)};
const OSM='© OpenStreetMap contributors, ODbL 1.0 (https://opendatacommons.org/licenses/odbl/1-0/)',MIX=OSM+'; modified and extended by Bridgepoint';
const RK={M:'motorway',T:'trunk',L:'motorway/trunk link',p:'primary',l:'other link',s:'secondary',t:'tertiary',u:'unclassified',r:'residential',v:'service'},BK={h:'house',a:'apartments',c:'commercial',i:'industrial',r:'religious',s:'civic',g:'minor',y:'unspecified'};
save('streets',W.roads.split('|').map(f=>{const [k,w,n,c]=f.split(';');return [k,w,n,dec(c)]}).filter(r=>r[3].length>1).map(([k,w,n,P])=>line(P,{class:RK[k]||k,width_m:+w,name:n===''?null:W.snames[+n]})),OSM);
save('bridges',W.bridges.split('|').filter(Boolean).map(f=>{const [w,n,c]=f.split(';');return line(dec(c),{width_m:+w,name:n||null})}),OSM);
save('buildings',W.bld.split('|').map(f=>{const [m,n,c]=f.split(';');return poly(dec(c),{class:BK[m[0]]||m[0],height_m:+m.slice(1),name:n===''?null:W.bnames[+n]})}),OSM+'. Most heights are estimated, not surveyed');
save('toll_plazas',W.tolls.map(f=>{const [n,c]=f.split(';');return poly(dec(c),{name:n})}),OSM);
save('places',W.poi.map(([n,rank,cat,x,z])=>F('Point',ll([x,z]),{name:n,rank,category:cat})),OSM);
const tr=(p,d)=>{if(p!=='/index.html')return d;let h=d.toString();const sw=(a,b)=>{if(h.split(a).length!==2)throw Error('hook not found: '+a);h=h.replace(a,b)};
  sw("window._lamps=LMP.length;","window._lamps=LMP.length;window.__lamps=LMP;");sw("const _p=V(),_t=V();","window.__geo={CE,CW,SRP,MN,ramps:IC.flatMap(i=>[...i.ramps,i.B]),SH,ROADS,POI,routes,STREAMS};const _p=V(),_t=V();");return h};
const s=await serve('dist',0,tr),b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();await p.addInitScript(()=>{for(const f of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])WebGL2RenderingContext.prototype[f]=()=>{}});await p.goto(`http://127.0.0.1:${s.port}/`,{timeout:180000});await p.evaluate(()=>document.querySelector('#cross').click());await p.waitForFunction(()=>window._cd&&!document.getElementById('load'),null,{timeout:180000});
const g=await p.evaluate(()=>{const v=C=>C.map(p=>[p.x,p.z,p.y]),G=window.__geo;return {E:v(G.CE),W:v(G.CW),SRP:v(G.SRP),MN:G.MN.map(v),ramps:G.ramps.map(v),SH:G.SH,ROADS:G.ROADS,POI:G.POI,lamps:window.__lamps,routes:G.routes.map((r,i)=>({id:i,to:r.name,via:r.via||null,title:document.getElementById('route').options[i].textContent,len:r.c.getLength(),P:v(r.c.getSpacedPoints(Math.ceil(r.c.getLength()/10)))})),st:G.STREAMS.map(s=>({c:s.cor,lanes:s.lanes,P:v(s.c.getSpacedPoints(Math.ceil(s.c.len/25)))}))}});await b.close();s.close();
save('coastal_highway',[line(g.E,{part:'eastbound carriageway',width_m:16}),line(g.W,{part:'westbound carriageway',width_m:16}),...g.MN.map((P,i)=>line(P,{part:'Marwa flyover '+(i+1),basis:'best reading'})),line(g.SRP,{part:'Marwa south ramp',basis:'best reading'}),...g.ramps.map((P,i)=>line(P,{part:(i<3?'Elegushi':'Jakande')+' interchange '+['north ramp','south ramp','cross-bridge'][i%3],basis:'best reading'})),...g.ROADS.map(r=>line(r[2],{part:r[0],width_m:r[1],basis:'hand-drawn from footage and OSM'}))],MIX);
save('coastline',[line(g.SH,{name:'shoreline used for sea and beach'})],OSM);
save('street_lights',g.lamps.map(([x,y,z,yaw,t])=>F('Point',ll([x,z]),{arms:t,base_height_m:+y.toFixed(2),basis:'spacing and height scaled from video, not surveyed'})),MIX);
save('landmark_labels',g.POI.map(([t,x,y,z,k])=>F('Point',ll([x,z]),{name:t,kind:k,basis:'hand-placed'})),MIX);
save('drive_routes',g.routes.map(r=>line(r.P,{id:r.id,title:r.title,destination:r.to,via:r.via,length_m:Math.round(r.len)})),MIX);
save('traffic_corridors',g.st.map(s=>line(s.P,{corridor:s.c,lane_offsets_m:s.lanes})),MIX);
