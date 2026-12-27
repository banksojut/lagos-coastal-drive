"""Prepares the Bridgepoint advertising texture: removes only the empty outer white canvas. No scaling, redrawing or recolouring.
The supplied file assets/campaign/Bridgepoint.png is never modified. Writes app/campaign.js."""
import base64,io,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
R=Path(__file__).resolve().parent.parent;src=R/'assets/campaign/Bridgepoint.png';im=Image.open(src).convert('RGB');a=np.array(im)
m=a.min(2)<250;x0,x1=np.where(m.any(0))[0][[0,-1]];y0,y1=np.where(m.any(1))[0][[0,-1]];c=im.crop((x0,y0,x1+1,y1+1));b=io.BytesIO();c.save(b,'PNG')
q=np.array(c).reshape(-1,3).astype(int);sat=q.max(1)-q.min(1)
pick=lambda f:[int(v) for v in np.median(q[f&(sat>70)],0)]
pal=dict(blue=pick((q[:,2]>q[:,0]+110)),purple=pick((q[:,0]>q[:,1]+45)&(q[:,2]>q[:,1]+45)),green=pick((q[:,1]>q[:,2]+40)&(q[:,1]>q[:,0]+20)))
man=dict(version='1.0.0',campaign='bridgepoint',sha256=hashlib.sha256(src.read_bytes()).hexdigest(),artworks={'bridgepoint':dict(width=c.width,height=c.height,palette=pal,src='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode())},
 assign={'*':'bridgepoint'},clearSpace=.08,remote=dict(enabled=False,url='',note='Optional. A hosted build may point this at a JSON manifest of the same shape with a higher version. Off by default; the portable build never makes a request.'))
(R/'app/campaign.js').write_text('// Local advertising campaign. Built by pipeline/mark.py; edit "assign" to change what a board shows: {"BP-FALOMO":"other"}.\nwindow.CAMPAIGN='+json.dumps(man,separators=(',',':'))+';\n')
print(c.size,pal,round((R/'app/campaign.js').stat().st_size/1024),'KB')
