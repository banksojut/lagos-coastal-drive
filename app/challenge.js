// Score distance, independent of frame rate. First 30 m of each sector are for adjusting speed.
function oasisRun(start){
 const zones=[[40,55],[25,40],[12,25]];
 let earned=0, previous=0;
 return function sample(s,kph){
   const d=Math.min(900,Math.max(previous,s-start));
   for(let i=0;i<3;i++){
     const [low,high]=zones[i];
     if(kph>=low&&kph<=high)
       earned+=Math.max(0,Math.min(d,300*i+300)-Math.max(previous,300*i+30));
   }
   previous=d;
   const sector=Math.min(2,Math.floor(d/300)),[lo,hi]=zones[sector];
   return {score:Math.round(100*earned/810),sector,lo,hi,left:Math.ceil(300*(sector+1)-d),
     next:zones[sector+1]?.join('–'),cue:kph<lo?'Accelerate':kph>hi?'Slow down':'Hold steady'};
 };
}
