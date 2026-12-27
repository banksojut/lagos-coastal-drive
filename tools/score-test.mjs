import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const run=runInNewContext(readFileSync(new URL('../app/challenge.js',import.meta.url),'utf8')+';oasisRun');
for (const [speeds,expected] of [[[48,32,18],100],[[80,80,80],0],[[50,50,50],33],[[40,25,12],100],[[55,40,25],100]]) {
 const sample=run(1200);let result;
 for(let i=1;i<=900;i++) result=sample(1200+i,i%300>0&&i%300<=30?0:speeds[Math.floor((i-1)/300)]);
 assert.equal(result.score,expected);
 assert.equal(sample(2100,22).score,expected);
}
console.log('Scoring checks passed');
