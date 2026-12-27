"""Land cover and tree positions from data already in the project. Writes app/land.js.
Channels: R built-up ground, G planted ground, B bare sand. 8 m cells, same frame as water.png.
Park, golf and cemetery outlines collapsed to a point in the source extract, so each one is grown from its
mapped position through ground free of buildings and roads, up to a cap. Treat those edges as estimates."""
import json,re,io,base64,random,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
R=Path(__file__).resolve().parent.parent
src=(R/'app/world.js').read_text();W=json.loads(src[src.index('{'):src.rindex('}')+1])
raw=json.loads((R/'data/raw/lagos_osm_extract.json').read_text())
X0,Z0,C,w,h=-2200,-3950,8,2100,725
def dec(c):
    a=list(map(float,c.split(',')));P=[(a[0],a[1])]
    for i in range(2,len(a)-1,2):P.append((P[-1][0]+a[i],P[-1][1]+a[i+1]))
    return P
px=lambda P:[((x-X0)/C,(z-Z0)/C) for x,z in P]
B=Image.new('L',(w,h));db=ImageDraw.Draw(B)
for r in W['bld'].split('|'):
    P=dec(r.rsplit(';',1)[1]);db.polygon(px(P),fill=1) if len(P)>2 else None
Rd=Image.new('L',(w,h));dr=ImageDraw.Draw(Rd)
for r in W['roads'].split('|'):
    k,wd,n,c=r.split(';');P=dec(c)
    if len(P)>1:dr.line(px(P),fill=1,width=max(1,round(float(wd)/C)))
for k in W['routes'].values():dr.line(px(dec(k)),fill=1,width=2)
b=np.array(B)>0;rd=np.array(Rd)>0
water=np.array(Image.open(R/'app/water.png').convert('L').resize((w,h),Image.BILINEAR))>127
xs=X0+np.arange(w)*C;zs=Z0+np.arange(h)*C;XX,ZZ=np.meshgrid(xs,zs)
sh=re.search(r'const SH=(\[\[.*?\]\]);',(R/'app/index.html').read_text()).group(1);SH=np.array(json.loads(sh))
sea=ZZ>np.interp(XX,SH[:,0],SH[:,1])
land=~(water|sea)
built=np.clip(nd.gaussian_filter(b.astype(float),3.2)*3.4+nd.gaussian_filter(rd.astype(float),2.2)*.9,0,1)
free=land&~nd.binary_dilation(b,iterations=1)&~rd
green=np.zeros((h,w))
CAP={'golf_course':560,'cemetery':210,'park':170,'recreation_ground':90,'garden':60,'stadium':75,'pitch':34,'grass':42,'grassland':120,'wood':150,'scrub':90}
seen=[]
for r in raw['areas'].split('|'):
    cat,name,c=r.split(';')[:3];a=list(map(float,c.split(',')))
    if cat not in CAP:continue
    x,z=a[:2];i,j=int((x-X0)/C),int((z-Z0)/C)
    if not(0<=i<w and 0<=j<h):continue
    cap=CAP[cat]
    if 'Conservation' in name:cap=620
    n=int(cap/C)+2;y0,y1,x0,x1=max(0,j-n),min(h,j+n+1),max(0,i-n),min(w,i+n+1)
    ok=(free[y0:y1,x0:x1])&((XX[y0:y1,x0:x1]-x)**2+(ZZ[y0:y1,x0:x1]-z)**2<cap*cap)
    lab,_=nd.label(ok);jj,ii=np.nonzero(ok)
    if not len(jj):continue
    k=np.argmin((jj+y0-j)**2+(ii+x0-i)**2);m=lab==lab[jj[k],ii[k]]
    v={'golf_course':1,'park':1,'wood':1,'cemetery':.85,'scrub':.8,'pitch':.7}.get(cat,.65)
    green[y0:y1,x0:x1]=np.maximum(green[y0:y1,x0:x1],m*v)
    if cat in('golf_course','cemetery','park') and name:seen.append((name,int(m.sum()*C*C/1e4)))
# Eko Atlantic reclamation: open ground between the ocean wall and the old shore with almost no buildings.
dense=nd.gaussian_filter(b.astype(float),9)
sand=(land&(ZZ>np.where(XX<2000,300,220))&(XX<4430)&(dense<.05))|(land&(ZZ>np.interp(XX,SH[:,0],SH[:,1])-85))
sand=nd.gaussian_filter(sand.astype(float),1.4);green=nd.gaussian_filter(green,.8);built=np.clip(built-sand*.4-green*.8,0,1)
img=np.dstack([built,green,sand]);img=(np.clip(img,0,1)*255).astype('uint8')//17*17;buf=io.BytesIO();Image.fromarray(img).save(buf,'PNG',optimize=True)
# Trees: clustered in planted ground, thinner in yards. Clear of buildings, roads and the driven routes.
random.seed(7);clear=land&~nd.binary_dilation(b)&~nd.binary_dilation(rd,iterations=2);T=[]
for j in range(0,h,2):
    for i in range(0,w,2):
        x=X0+(i+random.random()*2)*C;z=Z0+(j+random.random()*2)*C;q=min(w-1,int((x-X0)/C));p=min(h-1,int((z-Z0)/C))
        if not clear[p,q] or sand[p,q]>.3 or water[max(0,p-2):p+3,max(0,q-2):q+3].any():continue
        g=green[p,q];leaf=.5+.5*np.sin(x*.004)*np.cos(z*.005)
        if random.random()<(.62*g if g>.4 else .20*built[p,q]*leaf+.02):T.append((round(x),round(z)))
T.sort(key=lambda t:(t[0]//260,t[1]//260));o=[];lx=lz=0
for x,z in T:o+=[x-lx,z-lz];lx,lz=x,z
# Filler houses: open plots on mapped back streets, inside districts that already have mapped buildings.
# Kept 55 m off every driven route so no road frontage is invented. Not survey data.
F=4;fw,fh=w*2,h*2;up=lambda m:np.kron(m,np.ones((2,2),bool))
bi=Image.new('L',(fw,fh));dd=ImageDraw.Draw(bi);q4=lambda P:[((x-X0)/F,(z-Z0)/F) for x,z in P]
for r in W['bld'].split('|'):
    P=dec(r.rsplit(';',1)[1]);dd.polygon(q4(P),fill=1,outline=1) if len(P)>2 else None
for r in W['roads'].split('|'):
    k,wd,n,c=r.split(';');P=dec(c);dd.line(q4(P),fill=1,width=max(2,round((float(wd)+3)/F))) if len(P)>1 else None
no=Image.new('L',(fw,fh));dn=ImageDraw.Draw(no)
isl=(R/'app/districts.js').read_text();isl=json.loads(isl[isl.index('{'):isl.rindex('}')+1])
for P in [dec(k) for k in W['routes'].values()]+[r[1] for r in isl['routes']]:dn.line(q4([(p[0],p[1]) for p in P]),fill=1,width=28)
occ=(np.array(bi)>0)|(np.array(no)>0)|~up(land)|up(green>.3)|up(sand>.25)|up(nd.binary_dilation(water|sea,iterations=2))
near=up(nd.binary_dilation(b,iterations=28));random.seed(11);H=[]
for r in W['roads'].split('|'):
    k,wd,n,c=r.split(';')
    if k not in 'rut' or not c:continue
    P=dec(c)
    for (ax,az),(bx,bz) in zip(P,P[1:]):
        L=float(np.hypot(bx-ax,bz-az))
        if L<18:continue
        tx,tz=(bx-ax)/L,(bz-az)/L;d=9
        while d<L-8:
            for sd in(-1,1):
                wf,dp=random.uniform(11,17),random.uniform(10,16);o=sd*(float(wd)/2+5+dp/2+random.uniform(0,3));cx,cz=ax+tx*d-tz*o,az+tz*d+tx*o
                if not(-1500<cx<7700 and -3850<cz<250):continue
                pts=[(cx+tx*u*(wf/2+1.5)-tz*v*(dp/2+1.5),cz+tz*u*(wf/2+1.5)+tx*v*(dp/2+1.5)) for u in(-1,-.33,.33,1) for v in(-1,-.33,.33,1)]
                g=[(int((x-X0)/F),int((z-Z0)/F)) for x,z in pts]
                if any(not(0<=i<fw and 0<=j<fh) or occ[j,i] for i,j in g) or not near[g[5][1],g[5][0]] or random.random()<.06:continue
                for i,j in g:occ[max(0,j-1):j+2,max(0,i-1):i+2]=True
                Q=[(cx+tx*u*wf/2-tz*v*dp/2,cz+tz*u*wf/2+tx*v*dp/2) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))];Q=[(round(x),round(z)) for x,z in Q]
                H.append(f"h{random.choice([6,6,7,7,9,10])};;{Q[0][0]},{Q[0][1]},"+','.join(f'{b0-a0},{b1-a1}' for (a0,a1),(b0,b1) in zip(Q,Q[1:])))
            d+=random.uniform(16,20)
hs=np.zeros((h,w),bool)
for r in H:
    x,z=map(int,r.split(';')[2].split(',')[:2]);hs[max(0,int((z-Z0)/C)-2):int((z-Z0)/C)+3,max(0,int((x-X0)/C)-2):int((x-X0)/C)+3]=True
T=[(x,z) for x,z in T if not hs[min(h-1,int((z-Z0)/C)),min(w-1,int((x-X0)/C))]]
o=[];lx=lz=0
for x,z in T:o+=[x-lx,z-lz];lx,lz=x,z
built=np.clip(built+nd.gaussian_filter(hs.astype(float),4)*1.5*(1-green)*(1-sand),0,1)
img=(np.clip(np.dstack([built,green,sand]),0,1)*255).astype('uint8')//17*17;buf=io.BytesIO();Image.fromarray(img).save(buf,'PNG',optimize=True)
print('filler houses',len(H))
(R/'app/land.js').write_text('// Built by pipeline/land.py from OpenStreetMap data (ODbL). See docs/CITY.md.\nwindow.LAND={img:"data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()+'",trees:"'+','.join(map(str,o))+'",infill:"'+'|'.join(H)+'"};\n')
Image.fromarray(img).resize((1400,483)).save('/tmp/land.png')
print('trees',len(T),'png KB',len(buf.getvalue())//1024,'planted ha',int((green>.4).sum()*C*C/1e4),seen)
