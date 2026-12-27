// Developer review markers. Hidden unless the page is opened with ?review=1. Colours: green placed, amber estimated, red pending.
window.lagosReview=(()=>{
 const on=new URLSearchParams(location.search).get('review')==='1';
 function build({T,S}){
  if(!on)return;const col={placed:'#37c96b',estimated:'#ffb224',pending:'#ff4b3e'};
  const pin=(x,y,z,text,c)=>{const n=document.createElement('canvas');n.width=256;n.height=64;const g=n.getContext('2d');g.fillStyle='#101416d8';g.fillRect(0,0,256,64);g.fillStyle=c;g.fillRect(0,0,12,64);g.fillStyle='#fff';g.font='600 26px system-ui,sans-serif';g.textBaseline='middle';g.fillText(text,24,33,224);
   const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(n),depthTest:false,toneMapped:false,sizeAttenuation:false}));s.position.set(x,y,z);s.scale.set(.24,.06,1);s.renderOrder=99;S.add(s);
   const l=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(x,y-2,z),new T.Vector3(x,0,z)]),new T.LineBasicMaterial({color:c}));S.add(l)};
  for(const b of BILLBOARDS){const st=b.refs.includes('B18')?'pending':b.confidence==='low'?'estimated':'placed';pin(b.x,(b.y||0)+b.clear+Math.max(...b.faces.map(f=>f.h))+5,b.z,b.refs.join('+')+' '+st,col[st])};
  for(const t of TOLLS)pin(t.x,18,t.z,t.id+' lanes '+(t.id==='T01'?'reported':'estimated'),t.id==='T01'?col.placed:col.estimated);
  for(const l of LANDMARKS)pin(l[3],34,l[4],l[0]+' '+l[9],col[l[9]])}
 return {on,build}
})();
