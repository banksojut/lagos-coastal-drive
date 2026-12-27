"""Places every advertising structure from data/billboards.json on a verge or divider: clear of the paved surface,
clear of mapped buildings, facing the listed traffic. Writes app/billboard-registry.js. Needs build/kit.pkl."""
import json,math,pickle,sys
from pathlib import Path
R=Path(__file__).resolve().parent.parent;sys.path.insert(0,str(R/'pipeline'))
from shapely.geometry import Point,LineString,Polygon,box
from shapely.ops import unary_union
from shapely import STRtree,prepared
K=pickle.load(open(R/'pipeline/build/kit.pkl','rb'));U=K['U'];Us=K['Us']
def d(c):
    c=list(map(float,c.split(',')));P=[(c[0],c[1])]
    for i in range(2,len(c)-1,2):P.append((P[-1][0]+c[i],P[-1][1]+c[i+1]))
    return P
s=(R/'app/world.js').read_text();W=json.loads(s[s.index('{'):s.rindex('}')+1]);t=(R/'app/island-buildings.js').read_text();t=t[t.index('="')+2:t.rindex('"')]
B=[Polygon(P).buffer(0) for P in (d(f.split(';')[-1]) for f in W['bld'].split('|')+t.split('|')) if len(P)>2];bt=STRtree(B)
decks=[r for r in K['R'] if r['deck']];dt=STRtree([r['L'] for r in decks])
rd=[r for r in K['R'] if not r['deck'] and r['k'] not in 'vr'];rt=STRtree([r['L'] for r in rd])
out=[];L=json.loads((R/'data/billboards.json').read_text())
for b in L['structures']:
    x,z=b['lead'];w=max(f['w'] for f in b['faces']);fx,fz=b.get('from',(None,None));mode=b.get('mode','verge')
    if b.get('road') and mode!='gantry':
        g=unary_union([r['L'] for r in rd if r['n']==b['road']]);q=g.interpolate(g.project(Point(x,z))) if g.geom_type=='LineString' else min((l.interpolate(l.project(Point(x,z))) for l in g.geoms),key=lambda q:q.distance(Point(x,z)));x,z=q.x,q.y
    if mode in('fixed',):px,pz=x,z;yaw=b.get('yaw')
    elif mode=='gantry':          # spans the road; faces look along it
        c=[r for r in rd if r['n']==b['road']] if b.get('road') else [rd[int(j)] for j in rt.query(Point(x,z),predicate='dwithin',distance=40)]
        r=min(c,key=lambda r:r['L'].distance(Point(x,z)));e=r['L'].project(Point(x,z));p=r['L'].interpolate(e);q=r['L'].interpolate(min(r['L'].length,e+3));o=r['L'].interpolate(max(0,e-3))
        yaw=math.atan2(o.x-q.x,o.y-q.y)          # front face looks at arriving traffic
        n=(math.cos(yaw),-math.sin(yaw));cut=LineString([(p.x-n[0]*30,p.y-n[1]*30),(p.x+n[0]*30,p.y+n[1]*30)]).intersection(U.intersection(box(p.x-60,p.y-60,p.x+60,p.y+60)))
        g=[q for q in getattr(cut,'geoms',[cut])];near=min(g,key=lambda q:q.distance(p));C=near.centroid;px,pz=C.x,C.y;b['span']=round(near.length+2.4,1)
    else:
        best=None;med=mode=='median';near_=box(x-90,z-90,x+90,z+90);Uc=U.intersection(near_);Uv=Us.intersection(near_)
        for rr in [i*.7 for i in range(0,75)]:
            for a in range(0,360,15 if rr>4 else 45):
                q=Point(x+math.cos(math.radians(a))*rr,z+math.sin(math.radians(a))*rr);du=Uc.distance(q)
                if du<(.55 if med else 1.3) or du>(9 if not med else 14) or Uv.distance(q)<.5:continue
                if len(dt.query(q,predicate='dwithin',distance=6+w/2 if not b.get('nearDeck') else 7.5)) :continue
                ya=math.atan2(fx-q.x,fz-q.y);n=(math.cos(ya),-math.sin(ya));l=LineString([(q.x-n[0]*w/2,q.y-n[1]*w/2),(q.x+n[0]*w/2,q.y+n[1]*w/2)]).buffer(.5)
                if len(bt.query(l,predicate='intersects')):continue
                over=l.intersection(Uc).length/2
                sc=rr+du*.6+min(over,8)*.7
                if best is None or sc<best[0]:best=(sc,q.x,q.y,ya)
            if best and rr>best[0]:break
        if not best:print('NO PLACE',b['id']);continue
        _,px,pz,yaw=best
    b['x'],b['z']=round(px,1),round(pz,1);b['yaw']=round(yaw,4)
    r=min((rd[int(j)] for j in rt.query(Point(px,pz),predicate='dwithin',distance=60)),key=lambda r:r['L'].distance(Point(px,pz)),default=None)
    if r:
        e=r['L'].project(Point(px,pz));p=r['L'].interpolate(e);q=r['L'].interpolate(min(r['L'].length,e+1));o=r['L'].interpolate(max(0,e-1));side=(q.x-o.x)*(pz-p.y)-(q.y-o.y)*(px-p.x)
        b['side']='over carriageway' if mode=='gantry' else 'median' if mode=='median' else ('right' if side>0 else 'left')+' verge of '+(r['n'] or 'unnamed road')+(' (one-way direction)' if r['one'] else '');b['kerb']=round(U.intersection(box(px-90,pz-90,px+90,pz+90)).distance(Point(px,pz)),1)
    out.append(b);print(b['id'],b['x'],b['z'],round(math.degrees(yaw)),b.get('kerb'),b.get('side'),'moved',round(math.hypot(px-x,pz-z)),b.get('span',''))
(R/'app/billboard-registry.js').write_text('// Built by pipeline/placements.py from data/billboards.json. Positions in metres from 6.4234N 3.4140E (x east, z south); yaw is the direction the face looks, atan2(x,z).\nwindow.BILLBOARDS='+json.dumps(out,separators=(',',':'),ensure_ascii=False)+';\n')
print(len(out),'structures',sum(len(b['faces']) for b in out),'faces')
