"""Lagos Island building footprints (OpenStreetMap, ODbL) -> app/island-buildings.js. Heights use mapped levels
or metres where present. All other heights are estimates by plot size and street, and are not survey data."""
import json,math,pickle,sys,os
from pathlib import Path
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
from shapely import STRtree,prepared
R=Path(__file__).resolve().parent.parent;sys.path.insert(0,str(R/'pipeline'))
D=json.loads((R/'data/raw/lagos_island_osm.json').read_text());K=pickle.load(open(R/'pipeline/build/kit.pkl','rb'))
s=(R/'app/world.js').read_text();W=json.loads(s[s.index('{'):s.rindex('}')+1])
def d(c,k=1):
    c=list(map(float,c.split(',')));P=[(c[0]*k,c[1]*k)]
    for i in range(2,len(c)-1,2):P.append((P[-1][0]+c[i]*k,P[-1][1]+c[i+1]*k))
    return P
old=[Polygon(P).buffer(0) for P in (d(f.split(';')[-1]) for f in W['bld'].split('|')) if len(P)>2 and -1945<P[0][0]<-1600];ot=STRtree(old)
road=prepared.prep(K['U'].buffer(.4));CBD=unary_union([r['L'] for r in K['R'] if r['n'] in('Broad Street','Old Marina Street','New Marina Road','Marina Road','Martin Street','Odunlami Street','Custom Street') and not r['emb']]).buffer(125)
h01=lambda x,z,k=0:(math.sin(x*12.9898+z*78.233+k*3.7)*43758.5453)%1
# Footprints rebuilt by hand in app/island.js: any mapped polygon containing one of these points is left out.
HAND=json.loads((R/'pipeline/hand_built.json').read_text())
out=[];n=dict(kept=0,dup=0,road=0,hand=0,mapped=0)
for f in D['bld'].split('|'):
    c,lv,hh,nm,co=f.split(';');P=d(co,.5)
    P=P[:-1] if P[0]==P[-1] else P
    if len(P)<3:continue
    g=Polygon(P).buffer(0)
    if g.is_empty:continue
    g=g if g.geom_type=="Polygon" else max(g.geoms,key=lambda a:a.area);q=g.centroid;x,z=q.x,q.y
    if g.is_empty or g.area<18 or not(-3930<x<-1650 and -4850<z<-2150):continue
    if any(old[int(j)].intersection(g).area>.35*g.area for j in ot.query(g,predicate='intersects')):n['dup']+=1;continue
    if road.intersects(g) and K['U'].intersection(g).area>.06*g.area:n['road']+=1;continue
    if any(g.buffer(1).contains(Point(p)) for p in HAND):n['hand']+=1;continue
    try:h=float(hh)
    except:h=0
    if not h and lv.isdigit():h=int(lv)*3.4+1
    if h:n['mapped']+=1
    else:
        a=g.area;r=h01(round(x),round(z));cb=CBD.contains(q)
        fl=(9+r*8 if a>1100 else 6+r*6 if a>550 else 4+r*4 if a>260 else 2+r*3) if cb else (3+r*4 if a>550 else 3+r*3 if a>220 else 2+r*2.4 if a>90 else 1+r*2)
        h=round(int(fl)*3.3+1)
    g=g.simplify(.35);g=g if g.geom_type=='Polygon' else max(g.geoms,key=lambda a:a.area);C=list(g.exterior.coords)[:-1];Q=[(round(a*2)/2,round(b*2)/2) for a,b in C]
    fm=lambda v:('%g'%v)
    out.append(f"{'h' if h<11 else 'b'}{fm(round(h))};;{fm(Q[0][0])},{fm(Q[0][1])},"+','.join(fm(b[0]-a[0])+','+fm(b[1]-a[1]) for a,b in zip(Q,Q[1:])));n['kept']+=1
# North Ikoyi, beyond the first extract: larger mapped buildings as fitted rectangles.
N=json.loads((R/'data/raw/north_ikoyi_osm.json').read_text());o2=[Polygon(P).buffer(0) for P in (d(f.split(';')[-1]) for f in W['bld'].split('|')) if len(P)>2 and P[0][1]<-3700 and P[0][0]>600];t2=STRtree(o2);nn=0
for f in N['bld'].split('|'):
    v=[float(q) for q in f.split(',')];x,z,w,q,an=v[0],-v[1],v[2],v[3],math.radians(v[4]);u,k=math.cos(an),math.sin(an);C=[(x+a*w/2*u-b*q/2*k,z+a*w/2*k+b*q/2*u) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))];g=Polygon(C)
    if K['U'].intersection(g).area>.06*g.area or any(o2[int(j)].intersection(g).area>.2*g.area for j in t2.query(g,predicate='intersects')):continue
    h=v[5] if len(v)>5 else round(int((3+h01(round(x),round(z))*3) if g.area>500 else 2+h01(round(x),round(z))*2)*3.3+1);Q=[(round(a*2)/2,round(b*2)/2) for a,b in C]
    out.append(f"{'h' if h<11 else 'b'}{fm(h)};;{fm(Q[0][0])},{fm(Q[0][1])},"+','.join(fm(b[0]-a[0])+','+fm(b[1]-a[1]) for a,b in zip(Q,Q[1:])));nn+=1
n['north_ikoyi']=nn
(R/'app/island-buildings.js').write_text('// Built by pipeline/island_buildings.py from OpenStreetMap data (ODbL). Unmapped heights are estimates.\nwindow.ISLANDBLD="'+'|'.join(out)+'";\n')
print(n,round((R/'app/island-buildings.js').stat().st_size/1024),'KB')
