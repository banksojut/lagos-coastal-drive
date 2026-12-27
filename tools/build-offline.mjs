// Copies app/ to dist/ and swaps the CDN library and font links for the local copies in vendor/. app/ is never modified.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),D=path.join(R,'dist');
fs.rmSync(D,{recursive:true,force:true});fs.cpSync(path.join(R,'app'),D,{recursive:true});fs.cpSync(path.join(R,'vendor'),path.join(D,'vendor'),{recursive:true});
let h=fs.readFileSync(path.join(D,'index.html'),'utf8');
const swap=(a,b)=>{if(h.split(a).length!==2)throw Error('expected exactly one: '+a);h=h.replace(a,b)};
swap('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','vendor/three/three.min.js');
swap('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/BufferGeometryUtils.js','vendor/three/BufferGeometryUtils.js');
swap('<link rel="preconnect" href="https://fonts.googleapis.com">\n','');
swap('https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;800&display=swap','vendor/fonts/overpass.css');
fs.writeFileSync(path.join(D,'index.html'),h);console.log('dist/ ready: no external requests unless a TomTom or Mapbox key is entered');
