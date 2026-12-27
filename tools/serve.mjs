// Zero-dependency static server. usage: node tools/serve.mjs <folder> <port>
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.geojson':'application/geo+json'};
export function serve(dir,port=0,transform){const base=path.resolve(ROOT,dir);
  const s=http.createServer((q,r)=>{let p;try{p=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch{r.writeHead(400);return r.end()}
    if(p.endsWith('/'))p+='index.html';const f=path.join(base,p);if(f!==base&&!f.startsWith(base+path.sep)){r.writeHead(403);return r.end()}
    fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end('not found')}if(transform)d=transform(p,d);r.writeHead(200,{'content-type':TYPE[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(d)})});
  return new Promise((ok,no)=>{s.once('error',no);s.listen(port,'127.0.0.1',()=>ok({port:s.address().port,close:()=>s.close()}))})}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){const {port}=await serve(process.argv[2]||'app',+(process.argv[3]||8080));console.log(`DRIVE LAGOS: http://127.0.0.1:${port}/`)}
