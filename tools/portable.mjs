import './build-offline.mjs';
import fs from 'node:fs';
const read=p=>fs.readFileSync('dist/'+p,'utf8'),uri=(p,t)=>'data:'+t+';base64,'+fs.readFileSync('dist/'+p).toString('base64');
const css=read('vendor/fonts/overpass.css').replace(/url\(([^)]+)\)/g,(_,p)=>'url('+uri('vendor/fonts/'+p,'font/woff2')+')');
const html=read('index.html').replace('<link href="vendor/fonts/overpass.css" rel="stylesheet">',()=>'<style>'+css+'</style>').replace(/<script src="([^"]+)"><\/script>/g,(_,p)=>'<script>'+read(p).replace(/<\/script/gi,'<\\/script')+'</script>').replace("'water.png'",()=>"'"+uri('water.png','image/png')+"'").replace('</head>',()=>'<!--\n'+['three','overpass-font'].map(l=>read('vendor/LICENSES/'+l+'-LICENSE.txt')).join('\n').replaceAll('--','—')+'\n-->\n</head>');
fs.writeFileSync('Drive-Lagos.html',html)
