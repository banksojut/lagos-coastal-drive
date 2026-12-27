# Drive Lagos water mask: 4 m per pixel, white = water. Recovered from the original build session (Dec 2026).
import os,re
HERE=os.path.dirname(os.path.abspath(__file__));RAW=os.path.join(HERE,'..','data','raw','lagos_osm_extract.json');BUILD=os.path.join(HERE,'build');os.makedirs(BUILD,exist_ok=True)
import json,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage
D=json.load(open(RAW))
def dec(s):
    out=[]
    for f in s.split('|'):
        if not f: continue
        p=f.split(';'); c=list(map(float,p[-1].split(',')))
        P=[(c[0],c[1])]
        for i in range(2,len(c),2): P.append((P[-1][0]+c[i],P[-1][1]+c[i+1]))
        out.append((p[:-1],P))
    return out
X0,Z0,X1,Z1,RES=-2200,-3950,14600,1850,4
W,H=int((X1-X0)/RES),int((Z1-Z0)/RES)
px=lambda p:((p[0]-X0)/RES,(p[1]-Z0)/RES)
bar=Image.new('L',(W,H),0);db=ImageDraw.Draw(bar)
seed=Image.new('L',(W,H),0);ds=ImageDraw.Draw(seed)
for meta,P in dec(D['water']):
    k=meta[0]
    if len(P)<3 and P[0]==P[-1]: continue
    pts=[px(p) for p in P]
    if k in 'cw': db.line(pts,fill=255,width=3)
    elif k=='r': ds.line(pts,fill=255,width=1)
# Kuramo Waters and two small lagoon polygons came from an earlier OSM pull that no longer exists as vectors.
# They survive as this raster (recovered from the shipped mask), so the shipped water.png can still be reproduced.
fp=os.path.join(HERE,'legacy_water_fill.png')
fill=Image.open(fp).convert('L') if os.path.exists(fp) else Image.new('L',(W,H),0)
# ocean seed: south of shoreline SH from index.html
html=open(os.path.join(HERE,'..','app','index.html'),encoding='utf8').read()
SH=json.loads(re.search(r'const SH=(\[\[.*?\]\]);',html).group(1))
for x in range(-1500,15000,200):
    # find shore z
    for i in range(1,len(SH)):
        if SH[i][0]>=x:
            a,b=SH[i-1],SH[i];z=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);break
    ds.point(px((x,min(z+150,1800))),fill=255)
B=np.array(bar)>0
cl=Image.new('L',(W,H),0);dc=ImageDraw.Draw(cl)
for meta,P in dec(D['water']):
    if meta[0]=='r' and meta[1] in ('Five Cowries Creek','Lagos Harbour','Commodore Channel','Badagry Creek'):
        dc.line([px(p) for p in P],fill=255,width=1)
C=np.array(cl)>0
hw=np.minimum(ndimage.distance_transform_edt(~B),110)   # px; cap 440m
d,(ri,ci)=ndimage.distance_transform_edt(~C,return_indices=True)
water=d<=hw[ri,ci]+1
top=np.full(W,np.nan)
for meta,P in dec(D['water']):
    if meta[0]=='w' and len(P)>4 and min(p[1] for p in P)<-3500 and max(p[0] for p in P)>4800:
        for a,b in zip(P,P[1:]):
            n=int(abs(b[0]-a[0])/RES)+2
            for t in np.linspace(0,1,n):
                x=a[0]+(b[0]-a[0])*t;z=a[1]+(b[1]-a[1])*t;c=int((x-X0)/RES)
                if 0<=c<W and z<-3300: top[c]=z if np.isnan(top[c]) else max(top[c],z)
lag=np.zeros((H,W),bool);last=None
for c in range(W):
    if not np.isnan(top[c]):
        if last is not None and 1<c-last<75:
            for cc in range(last+1,c): top[cc]=top[last]+(top[c]-top[last])*(cc-last)/(c-last)
        last=c
for c in range(W):
    if not np.isnan(top[c]): lag[:int((top[c]-Z0)/RES),c]=True
water|=lag|(np.array(fill)>0)
water=ndimage.binary_opening(ndimage.binary_closing(water,iterations=2),iterations=1)
land=[(1000,-800),(8000,-1500),(5000,-600),(12000,-1200),(3000,-2500),(-300,-1000),(2000,-3000)]
print(water.mean(),[bool(water[int((z-Z0)/RES),int((x-X0)/RES)]) for x,z in land])
Image.fromarray((water*255).astype(np.uint8)).save(os.path.join(BUILD,'water.png'),optimize=True)


# ---- clean-up: cut water away wherever a mapped building or street exists (needs build/world.js from process.py) ----
import json as _j
wp=os.path.join(BUILD,'world.js');Wd=_j.loads(open(wp).read()[len('window.WORLD='):-1])
land=Image.new('L',(W,H),0);d_=ImageDraw.Draw(land)
def decP(c):
    a=list(map(float,c.split(',')));P=[(a[0],a[1])]
    for i in range(2,len(a),2):P.append((P[-1][0]+a[i],P[-1][1]+a[i+1]))
    return P
for f in Wd['bld'].split('|'):
    P=decP(f.split(';',2)[2])
    if len(P)>2:d_.polygon([px(p) for p in P],fill=255)
for f in Wd['roads'].split('|'):
    k,w,n,c=f.split(';');d_.line([px(p) for p in decP(c)],fill=255,width=max(1,int(float(w)/RES)))
L=np.array(land)>0;w2=ndimage.binary_opening(water&~ndimage.binary_dilation(L,iterations=3),iterations=2)
lab,n=ndimage.label(w2);sz=ndimage.sum(w2,lab,range(1,n+1))
keep=ndimage.binary_closing(np.isin(lab,1+np.where(sz>400)[0]),iterations=2)&~L   # drop ponds under 6,400 m2
Image.fromarray((keep*255).astype(np.uint8)).save(os.path.join(BUILD,'water.png'),optimize=True)
