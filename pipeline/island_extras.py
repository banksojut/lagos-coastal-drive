"""Blue Line tracks and columns, jetties, street frontage and market stalls for Lagos Island. Writes app/island-data.js and hand_built.json.
Tracks and jetties are mapped (OpenStreetMap, ODbL). Stall, awning and handcart positions are illustrative and stay off the road."""
import json,math,pickle,sys
from pathlib import Path
R=Path(__file__).resolve().parent.parent;sys.path.insert(0,str(R/'pipeline'))
from shapely.geometry import LineString,Point,Polygon,box
from shapely.ops import linemerge,unary_union
from shapely import STRtree,prepared
J=json.loads((R/'data/raw/lagos_island_water_rail.json').read_text());I=json.loads((R/'data/raw/lagos_island_osm.json').read_text());K=pickle.load(open(R/'pipeline/build/kit.pkl','rb'))
def at(L,d):
    a=L.interpolate(max(0,d-2));b=L.interpolate(min(L.length,d+2));l=a.distance(b) or 1;return L.interpolate(d),((b.x-a.x)/l,(b.y-a.y)/l)
h01=lambda x,z,k=0:(math.sin(x*12.9898+z*78.233+k*3.7)*43758.5453)%1
G=[]
for i,t,P in J['misc']:
    if t.get('railway')=='subway':G.append(LineString([tuple(p) for p in P]))
M=linemerge(unary_union(G));A=[l for l in M.geoms if l.length>350]
import networkx as nx
N=nx.Graph()
for l in G:
    c=[(round(a,0),round(b,0)) for a,b in l.coords]
    for a,b in zip(c,c[1:]):N.add_edge(a,b,w=math.dist(a,b))
near=lambda p:min(N.nodes,key=lambda n:math.dist(n,p))
def track(a,b):return LineString(nx.shortest_path(N,near(a),near(b),weight='w')).simplify(.4)
T1=track((-1613,-2166),(-4559,-5591));T2=track((-1617,-2159),(-4502,-5591))
print('tracks',round(T1.length),round(T2.length),'apart',[round(T2.distance(T1.interpolate(f,normalized=True)),1) for f in(.05,.2,.4,.6,.8,.95)])
# one twin-track viaduct on the mean line
S=[];d=0
while d<T1.length:
    p=T1.interpolate(d);q=T2.interpolate(T2.project(p));g=p.distance(q);S.append(((p.x+q.x)/2,(p.y+q.y)/2,g));d+=8
C=LineString([s[:2] for s in S]);clip=box(-4300,-5000,-1560,-2100);c2=C.intersection(clip);c2=max(getattr(c2,'geoms',[c2]),key=lambda l:l.length)
U=prepared.prep(unary_union([K['U'].intersection(clip).buffer(1.5),K['Us'].intersection(clip).buffer(1)]));DK=unary_union([r['L'].buffer(r['w']/2+1.6) for r in K['R'] if r['deck'] and r['P'][0][0]<-1400]);PR=[]
L2=c2.length;d=14
while d<L2-8:
    ok=False
    for f in(0,3,-3,6,-6,9,-9,12,-12,15,-15):
        if not 4<d+f<L2-4:continue
        p,v=at(c2,d+f);legs=[]
        for w in(3.4,5.4,7.5,9.8,12.5):
            a=Point(p.x-v[1]*w,p.y+v[0]*w);b=Point(p.x+v[1]*w,p.y-v[0]*w)
            if not any(U.contains(x) or DK.contains(x) for x in(a,b)):legs=[w];break
        if not U.contains(p) and not DK.contains(p):PR.append((p.x,p.y,math.atan2(*v),0));ok=True;break
        if legs:PR.append((p.x,p.y,math.atan2(*v),legs[0]));ok=True;break
    if not ok:print('no footing near',round(p.x),round(p.y))
    d+=30
print('viaduct m',round(L2),'columns',len(PR),'portals',sum(1 for p in PR if p[3]))
JT=[[list(map(lambda v:round(v,1),q)) for q in P] for i,t,P in J['misc'] if t.get('man_made')=='pier' and P[0][0]>-3900 and P[0][1]>-4700]
# ---- hand-built landmarks: their mapped footprints are dropped from the generic buildings
HAND=[(-1793,-2545),(-1815,-2525),(-2635,-3038),(-1942,-2941),(-2562,-3173),(-2884,-3201),(-2237,-2820),(-2856,-3757),(-2970,-3267),(-2151,-2835)]
B=[]
for f in I['bld'].split('|'):
    c=list(map(int,f.split(';')[4].split(',')));P=[(c[0]/2,c[1]/2)]
    for i in range(2,len(c),2):P.append((P[-1][0]+c[i]/2,P[-1][1]+c[i+1]/2))
    if len(P)>3:
        g=Polygon(P).buffer(0)
        if not g.is_empty and -3930<g.centroid.x<-1650:B.append(g)
bt=STRtree(B)
def street(*n):return unary_union([r['L'] for r in K['R'] if r['n'] in n and not r['deck'] and r['P'][0][0]<-1500])
# ---- Brazilian Quarter: surviving-house fronts on small mapped plots around Campos Square
BQ=street('Bamgboshe Street','Campbell Street','Odunlami Street','Joseph Street','Igbosere Road','Kakawa Street','Tokunbo Street','Oil Mill Street');ctr=Point(-2150,-3120);BR=[]
for g in sorted((B[int(j)] for j in bt.query(ctr.buffer(330),predicate='intersects')),key=lambda g:g.distance(ctr)):
    if not 55<g.area<240 or len(BR)>=16:continue
    m=g.minimum_rotated_rectangle;c=list(m.exterior.coords);e=min(((a,b) for a,b in zip(c,c[1:]) if math.dist(a,b)>6),key=lambda s:BQ.distance(LineString(s)),default=None)
    if not e or BQ.distance(LineString(e))>9.5 or g.area<.72*m.area or any(math.dist((g.centroid.x,g.centroid.y),x[:2])<22 for x in BR):continue
    q=g.centroid;mx,mz=(e[0][0]+e[1][0])/2,(e[0][1]+e[1][1])/2;w=math.dist(*e);dp=m.area/w;n=((mx-q.x),(mz-q.y));l=math.hypot(*n) or 1;yaw=math.atan2(n[0]/l,n[1]/l)
    BR.append((round(m.centroid.x,1),round(m.centroid.y,1),round(yaw,3),round(w,1),round(dp,1)));HAND.append((round(q.x,1),round(q.y,1)))
print('Brazilian fronts',len(BR))
(R/'pipeline/hand_built.json').write_text(json.dumps(HAND))
# ---- frontage: awnings over shopfronts, market stalls, handcarts
UB=prepared.prep(K['U'].intersection(box(-3950,-4850,-1500,-2150)).buffer(.35));TL=[];AW=[];g_={}
def grid(p,s):
    c=(int(p[0]//s),int(p[1]//s));
    if any((c[0]+i,c[1]+j) in g_ and math.dist(g_[c[0]+i,c[1]+j],p)<s for i in(-1,0,1) for j in(-1,0,1)):return False
    g_[c]=p;return True
MK=dict(zip(['Balogun Street','Nnamdi Azikiwe Street','Martin Street','Idumagbo Avenue','Kosoko Street','John Street','Breadfruit Street','Davies Street','Issa Williams Street','Apogbon Street','Ebute-Ero Street','Bankole Street','Agarawu Street','Princess Street'],[.85,.8,.75,.5,.6,.6,.6,.6,.5,.45,.5,.4,.45,.3]))|{'Broad Street':.16,'Obalende Road':.35,'Odunlami Street':.2,'Old Marina Street':.12}
for r in K['R']:
    if r['n'] not in MK or r['deck'] or r['P'][0][0]>-250:continue
    d=4
    while d<r['L'].length-4:
        p,v=at(r['L'],d)
        for sd in(1,-1):
            x=h01(p.x,p.y,sd)
            if x<MK[r['n']]:
                o=r['w']/2+1.25+x*.4;q=(p.x-v[1]*o*sd,p.y+v[0]*o*sd)
                if not UB.contains(Point(q)) and not len(bt.query(Point(q),predicate='dwithin',distance=.6)) and grid(q,3.1):TL.append((round(q[0],1),round(q[1],1),round(math.atan2(v[1]*sd,-v[0]*sd),2),int(h01(q[0],q[1],7)*6)))
        d+=3.4
FR=street('Broad Street','Balogun Street','Nnamdi Azikiwe Street','Martin Street','Breadfruit Street','Davies Street','Old Marina Street','Kosoko Street')
for g in B:
    if g.area<90:continue
    c=list(g.exterior.coords)
    for a,b in zip(c,c[1:]):
        w=math.dist(a,b);s=LineString((a,b))
        if w<6 or w>46 or FR.distance(s.interpolate(.5,normalized=True))>10.5:continue
        n=((b[1]-a[1])/w,-(b[0]-a[0])/w);m=s.interpolate(.5,normalized=True);q=Point(m.x+n[0]*2,m.y+n[1]*2)
        if g.contains(q):n=(-n[0],-n[1]);q=Point(m.x+n[0]*2,m.y+n[1]*2)
        if FR.distance(q)>FR.distance(m) or UB.contains(q) or any(math.dist((g.centroid.x,g.centroid.y),h)<9 for h in HAND):continue
        AW.append((round(m.x,1),round(m.y,1),round(math.atan2(*n),3),round(w-1,1),int(h01(m.x,m.y,3)*8)))
print('stalls',len(TL),'awnings',len(AW),'jetties',len(JT))
SHW=next(P for i,t,P in J['water'] if i==158039898);SHL=LineString([tuple(p) for p in SHW]).intersection(box(-3900,-3900,-1560,-2000));SHL=max(getattr(SHL,'geoms',[SHL]),key=lambda l:l.length)
f1=lambda P:[[round(a,1),round(b,1)] for a,b in P]
(R/'app/island-data.js').write_text('// Built by pipeline/island_extras.py. Tracks and jetties: OpenStreetMap (ODbL). Stalls and awnings: illustrative.\nwindow.ISLANDDATA='+json.dumps(dict(rail=f1(c2.simplify(.3).coords),piers=[[round(p[0],1),round(p[1],1),round(p[2],3),p[3]] for p in PR],jetty=JT,shore=f1(SHL.simplify(1).coords),brazil=BR,stalls=TL,awnings=AW),separators=(',',':'))+';\n')
print(round((R/'app/island-data.js').stat().st_size/1024),'KB')
