"""Water masks for Lagos Island, Iddo, Apapa and the lagoon north of Ikoyi, from OpenStreetMap shorelines (ODbL).
Shorelines are drawn as barriers and the water is flood-filled from points known to be water. Writes app/island-water.js."""
import json,io,base64
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
R=Path(__file__).resolve().parent.parent
J=json.loads((R/'data/raw/lagos_island_water_rail.json').read_text());O=json.loads((R/'data/raw/lagos_osm_extract.json').read_text());I=json.loads((R/'data/raw/lagos_island_osm.json').read_text())
L=[]
for i,t,P in J['water']:
    c=[]
    for p in P+[None]:
        if p is None:
            if len(c)>1:L.append(c)
            c=[]
        else:c.append(tuple(p))
for f in O['water'].split('|'):
    if not f:continue
    k,n,_,c=f.split(';');c=list(map(float,c.split(',')));P=[(c[0],c[1])]
    for i in range(2,len(c),2):P.append((P[-1][0]+c[i],P[-1][1]+c[i+1]))
    if k in 'wc' and len(P)>2:L.append(P)
def mask(x0,z0,x1,z1,res,seeds,dry,land=False):
    w,h=round((x1-x0)/res),round((z1-z0)/res);pad=1;im=Image.new('L',(w,h),0);d=ImageDraw.Draw(im);q=lambda p:((p[0]-x0)/res,(p[1]-z0)/res)
    for l in L:d.line([q(p) for p in l],fill=1,width=2)
    if land:d.line([q((682,-4758)),q((682,-3900))],fill=1,width=2)
    free=np.array(im)==0;lab,_=nd.label(free);out=np.zeros((h,w),bool)
    for s in seeds:
        a=lab[int((s[1]-z0)/res),int((s[0]-x0)/res)]
        if a:out|=lab==a
    out=nd.binary_dilation(out)&(nd.binary_dilation(out)|out)
    # Mapped buildings are never under water. Roads on decks may be.
    b=Image.new('L',(w,h),0);db=ImageDraw.Draw(b)
    for f in I['bld'].split('|'):
        c=list(map(int,f.split(';')[4].split(',')));P=[(c[0]/2,c[1]/2)]
        for i in range(2,len(c),2):P.append((P[-1][0]+c[i]/2,P[-1][1]+c[i+1]/2))
        if len(P)>2:db.polygon([q(p) for p in P],fill=1)
    out&=np.array(b)==0
    # North of Ikoyi the mapped shoreline stops at x 682. Beyond it, land is taken from mapped streets and buildings (estimate).
    if land:
        r=Image.new('L',(w,h),0);dr=ImageDraw.Draw(r)
        for key,wd in(('roads',5),('bld',2)):
            for f in O[key].split('|'):
                if not f:continue
                c=list(map(float,f.split(';')[-1].split(',')));P=[(c[0],c[1])]
                for i in range(2,len(c),2):P.append((P[-1][0]+c[i],P[-1][1]+c[i+1]))
                if len(P)>1 and P[0][0]>600 and not(key=='roads' and 'b' in f.split(';')[3]):dr.line([q(p) for p in P],fill=1,width=wd)
        N2=json.loads((R/'data/raw/north_ikoyi_osm.json').read_text())
        for f in N2['roads'].split('|'):
            c=list(map(int,f.split(';')[-1].split(',')));P=[(c[0]/2,c[1]/2)]
            for i in range(2,len(c),2):P.append((P[-1][0]+c[i]/2,P[-1][1]+c[i+1]/2))
            dr.line([q(p) for p in P],fill=1,width=5)
        for f in N2['bld'].split('|'):
            v=[float(t) for t in f.split(',')];dr.ellipse([*q((v[0]-v[2]/2,-v[1]-v[3]/2)),*q((v[0]+v[2]/2,-v[1]+v[3]/2))],fill=1)
        from shapely.geometry import MultiPoint
        for a,b in((3700,5600),(7400,8700),(10500,11200),(12200,13200)):
            S=[]
            for f in O['roads'].split('|'):
                c=list(map(float,f.split(';')[-1].split(',')));p=[c[0],c[1]];S.append(tuple(p))
                for i in range(2,len(c),2):p=[p[0]+c[i],p[1]+c[i+1]];S.append(tuple(p))
            S=[p for p in S if a<p[0]<b and p[1]<-3900]
            if len(S)>3:dr.polygon([q(p) for p in MultiPoint(S).convex_hull.buffer(35).exterior.coords],fill=1)
        g=nd.binary_closing(np.pad(np.array(r)>0,40,mode='edge'),iterations=15)[40:-40,40:-40];g=nd.binary_fill_holes(nd.binary_dilation(g,iterations=2));out&=~g
    for p in dry:print('dry' if not out[int((p[1]-z0)/res),int((p[0]-x0)/res)] else 'WET!',p)
    if x0==-5200:out[int((-1000-z0)/res):,int((-2200-x0)/res):]=False
    print(x0,z0,round(out.mean(),3));buf=io.BytesIO();Image.fromarray((out*255).astype('uint8')).convert('1').save(buf,'PNG',optimize=True);return out,'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()
W=(-5200,-5950,-1400,1850);N=(-1400,-5950,14600,-3950)
a,pa=mask(*W,4,[(-2600,-2400),(-2400,-5400),(-1600,1500),(-1500,-5700)],[(-2600,-3300),(-3500,-600),(-1500,-2500),(-3400,-4100),(-3400,-5500),(-1700,-2250)])
b,pb=mask(*N,8,[(500,-5600),(9000,-5600),(3000,-5600)],[(1000,-4000),(4000,-4600),(-400,-4400)],True)
# The established mask keeps the harbour mouth east of x -2200 and south of z -1000.
(R/'app/island-water.js').write_text('// Built by pipeline/island_water.py from OpenStreetMap shorelines (ODbL).\nwindow.ISLANDWATER='+json.dumps([dict(b=W,img=pa),dict(b=N,img=pb)],separators=(',',':'))+';\n')
Image.fromarray((a*255).astype('uint8')).save('/tmp/w1.png');Image.fromarray((b*255).astype('uint8')).save('/tmp/w2.png')
