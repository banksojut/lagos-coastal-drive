# Road kit for Victoria Island, Ikoyi and Lekki Phase 1.
# Turns mapped centrelines (OpenStreetMap, ODbL) into carriageway surfaces, medians, corner radii,
# roundabout islands, kerb lines, markings, a directed driving graph, signals and signs -> app/kit.js
import os,sys,math,json,collections
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import numpy as np,shapely
from shapely.geometry import LineString,Point,Polygon,MultiPolygon,box
from shapely.ops import unary_union
from shapely import STRtree
import roads as SRC
# The extract kept closed ways as one point, so every roundabout was lost. Approach roads still end on the
# true ring: rebuild each ring through those shared nodes. Two rings survive in full in circles.json.
RINGS=[('u','TBS Roundabout',(-1136,-2656),34),('t','Thompson Roundabout',(2031,-2735),26),('T','Bonny Camp Roundabout',(-701,-1537),46),
 ('s','Obalende Roundabout',(-482,-2948),[(-490,-2947),(-471,-2945),(-505,-2940),(-456,-2928),(-454,-2921),(-517,-2922),(-461,-2904),(-476,-2898),(-516,-2907),(-502,-2897)]),('s','Awolowo Road Roundabout',(-1102,-2225),42),('r','',(4455,-1730),12),('r','',(5314,-109),38),
 ('r','',(6647,-94),25),('r','',(5695,-101),16),('r','',(6906,-438),40),('s','Waterside Roundabout',(6003,-79),21),('u','Muri Okunola Roundabout',(2688,-952),25),
 ('t','Milverton Roundabout',(3219,-3139),49),('p','Falomo Roundabout',(1440,-2342),[(1444,-2351),(1441,-2321),(1455,-2362),(1447,-2312),(1490,-2303),(1496,-2307),(1506,-2346),(1500,-2311),(1508,-2335)]),('s','Ajose Adeogun Roundabout',(1818,-818),54),('r','Texaco Lane',(3172,-3606),22),('r','',(1286,-3658),34)]
import island_roads as ISL
NAMED=[(c[0] if isinstance(c,tuple) and 0 else c,n) for k,n,c,_ in RINGS if n]+[((5220,-2588),'Ikoyi Bridge Roundabout'),((3890,-2901),'Alexander Roundabout')]
def rebuild():          # true outlines for all 62 mapped roundabouts (they were lost in the first extract)
    rg=ISL.merge(SRC);ISL.snap_rings(SRC,rg);out=[]
    for k,n,P,l in rg:
        c=(sum(p[0] for p in P[1:])/(len(P)-1),sum(p[1] for p in P[1:])/(len(P)-1))
        n=n or next((m for q,m in NAMED if math.dist(q,c)<45),'')
        out.append((k,n,P))
    for k,n,s_,lim in RINGS:
        if not any(Polygon(P).buffer(25).contains(Point(s_)) for _,_,P in out):print('ring without outline',n,s_)
    for k,n,P in out:SRC.R.append(dict(k=k,n=n,one=True,br=False,lanes='2' if k in 'pst' else '',P=P,L=LineString(P),ring=True))
rebuild()
SRC.snap()
def cross():            # the extract simplified away shared vertices on straight roads: restore them where lines cross
    g=[r for r in SRC.R if not(r['br'] and (r['L'].length>70 or ISL.WESTD(r['P'])))];t=STRtree([r['L'] for r in g]);ins=collections.defaultdict(list)
    for i,r in enumerate(g):
        for j in t.query(r['L'],predicate='intersects'):
            if j<=i:continue
            x=r['L'].intersection(g[j]['L'])
            for p in(getattr(x,'geoms',[x])):
                if p.geom_type!='Point':continue
                q=(round(p.x,2),round(p.y,2))
                for m in(i,int(j)):
                    if min(math.dist(q,v) for v in g[m]['P'])>.6:ins[m].append(q)
                    else:
                        v=min(g[m]['P'],key=lambda v:math.dist(q,v))
                        if v!=q:
                            for o in(i,int(j)):pass
    for m,l in ins.items():
        L=g[m]['L'];closed=g[m]['P'][0]==g[m]['P'][-1]
        a=[(L.project(Point(v)) if k<len(g[m]['P'])-1 or not closed else L.length,v) for k,v in enumerate(g[m]['P'])]+[(L.project(Point(q)),q) for q in l]
        a.sort(key=lambda z:z[0]);g[m]['P']=[v for _,v in a];g[m]['L']=LineString(g[m]['P'])
    print('restored crossings',sum(map(len,ins.values())))
cross()
ISL.chains(SRC.R)
# The short Banana Island causeway is absent from the snapshot; both carriageways end facing each other across it.
for a,b in(((4118,-4317),(4181,-4393)),((4187,-4406),(4111,-4320))):
    P=[tuple(map(float,a)),tuple(map(float,b))];SRC.R.append(dict(k='t',n='Banana Island Road',one=True,br=False,lanes='',P=P,L=LineString(P)))
# Two estates stop a few metres short of the street they open onto in this snapshot. Join them so they can be driven.
for a,b in(((303,-3640),(305,-3630)),((3714,-3832),(3720,-3829))):
    pa,pb=(min((q for r in SRC.R for q in r['P']),key=lambda q:math.dist(q,t)) for t in(a,b))
    qa,qb=(lambda t:min((r['L'].interpolate(r['L'].project(Point(t))) for r in SRC.R if r['k']!='v'),key=lambda q:q.distance(Point(t))))(a),(lambda t:min((r['L'].interpolate(r['L'].project(Point(t))) for r in SRC.R if r['k']!='v'),key=lambda q:q.distance(Point(t))))(b)
    P=[(round(qa.x,1),round(qa.y,1)),(round(qb.x,1),round(qb.y,1))]
    for q in P:
        for r in SRC.R:
            if r['k']!='v' and r['L'].distance(Point(q))<.3 and min(math.dist(q,v) for v in r['P'])>.3:
                d=r['L'].project(Point(q));i=next(i for i in range(1,len(r['P'])) if r['L'].project(Point(r['P'][i]))>=d);r['P'].insert(i,q);r['L']=LineString(r['P']);break
    if math.dist(*P)>1:SRC.R.append(dict(k='r',n='',one=False,br=False,lanes='',P=P,L=LineString(P)))
BOX=(-3960,-5600,7900,230)
CORR=unary_union([r['L'] for r in SRC.R if r['n']=='Lekki-Epe Expressway' and max(p[0] for p in r['P'])>7600 and r['P'][0][0]<14600]).buffer(230)
RANK={'M':0,'T':1,'L':2,'p':3,'l':4,'s':5,'t':6,'u':7,'r':8,'v':9}
W={'M':10.6,'T':10.6,'L':6.8,'p':7.6,'l':6.2,'s':7.4,'t':7.2,'u':6.5,'r':6,'v':4.2}
TWO={'p':10.6,'s':9.6,'t':8.4}
PAVED={'Freedom Way','Admiralty Way','Saka Tinubu Street'}      # interlocking blocks in the footage
html=open(os.path.join(HERE,'..','app','index.html'),encoding='utf8').read()
import re
E0=json.loads(re.search(r'const E0=(\[\[.*?\]\]);',html).group(1));W0=json.loads(re.search(r'const W0=(\[\[.*?\]\]);',html).group(1))
interp=lambda P,x:float(np.interp(x,[p[0] for p in P],[p[1] for p in P]))
def coast(P):
    n=sum(1492<x<13650 and (abs(z-interp(E0,x))<16 or abs(z-interp(W0,x))<16) for x,z in P);return n/len(P)>.5
inbox=lambda P:any(BOX[0]<x<BOX[2] and BOX[1]<z<BOX[3] for x,z in P)
R=[]
for r in SRC.R:
    if r['n']=='Lagos Coastal Highway' or coast(r['P']):continue
    if r['P'][0][0]<-2350 and r['P'][0][1]>-2250:continue          # Apapa, across the harbour
    if r['P'][0][1]<-4850 and r['P'][-1][1]<-4850 and not r.get('wd'):continue
    if not inbox(r['P']) and not(r['k'] in 'MTLplstur' and r['L'].intersects(CORR) and min(p[0] for p in r['P'])>7600 and max(p[0] for p in r['P'])<14900):continue
    k=r['k'];w=W[k];n=int(r['lanes']) if r['lanes'].isdigit() else 0
    if r['one'] and n:w={1:5.2,2:7.6,3:10.8,4:14}.get(n,w) if k in 'MTpst' else w
    if not r['one']:w=TWO.get(k,w)
    deck=r.get('deck') or r['br'] and not ISL.WESTD(r['P']) and r['L'].length>70 and k in 'MTLplst' and r['n']!='Awolowo Road'
    P=r['P'];ring=bool(r.get('ring'));P=P if not ring or P[0]==P[-1] else P+P[:1]
    R.append(dict(k=k,n=r['n'],one=r['one'],w=w,deck=deck,ring=ring,wd=bool(r.get('wd')),emb=bool(r.get('emb')),P=P,L=LineString(P),lanes=max(1,round(w/3.6)) if r['one'] else 1))
print('roads',len(R))
# Smooth between mapped points without moving them.
def smooth(P,step=7):
    if len(P)<3:return P
    closed=P[0]==P[-1];o=[]
    for i in range(len(P)-1):
        a=P[i-1] if i else (P[-2] if closed else P[0]);b,c=P[i],P[i+1];d=P[i+2] if i+2<len(P) else (P[1] if closed else P[-1])
        l=math.dist(b,c);turn=0
        n=max(1,math.ceil(l/step)) if l>4 else 1
        for j in range(n):
            t=j/n;m=.42;t2,t3=t*t,t*t*t
            sa=min(1,l/(math.dist(a,b)+.01));sd=min(1,l/(math.dist(c,d)+.01))
            f=lambda q:(2*t3-3*t2+1)*b[q]+(t3-2*t2+t)*m*((c[q]-b[q])+(b[q]-a[q])*sa)+(-2*t3+3*t2)*c[q]+(t3-t2)*m*((d[q]-c[q])*sd+(c[q]-b[q]))
            o.append((f(0),f(1)))
    o.append(P[-1]);return o
# junction nodes: any point shared by two roads must stay a vertex
# Long bridges leave the island over water; keep a stretch of each.
for r in R:
    if r['wd']:
        L=r['L'].intersection(box(-4550,-5560,900,300));L=max(getattr(L,'geoms',[L]),key=lambda g:g.length)
        if L.length<r['L'].length-1:r['L']=L;r['P']=[tuple(p) for p in L.coords]
cnt=collections.Counter()
for r in R:
    for p in set(r['P']):cnt[p]+=1
    
def at(L,d):
    a=L.interpolate(max(0,d-2));b=L.interpolate(min(L.length,d+2));l=math.hypot(b.x-a.x,b.y-a.y) or 1;p=L.interpolate(d);return p,((b.x-a.x)/l,(b.y-a.y)/l)
for r in R:
    if r['k']!='v':r['P']=smooth(r['P'])
    r['L']=LineString(r['P'])
# Pair opposite carriageways; narrow and shift them so that a divider always fits between.
MAIN=[r for r in R if r['one'] and r['k'] in 'MTpst' and not r['ring']]
tr=STRtree([r['L'] for r in MAIN]);MIN=1.5;med=[]
for r in MAIN:
    L=r['L'];ds=[0] if L.length<1 else list(np.linspace(0,L.length,max(2,math.ceil(L.length/6)+1)));S=[]
    for d in ds:
        p,v=at(L,d);best=None
        for j in tr.query(p,predicate='dwithin',distance=34):
            q=MAIN[j]
            if q is r or q['deck']!=r['deck']:continue
            e=q['L'].project(p)
            if e<.5 or e>q['L'].length-.5:
                if q['L'].interpolate(e).distance(p)>1 and not(q['n']==r['n'] and r['n']):continue
            o,u=at(q['L'],e)
            if v[0]*u[0]+v[1]*u[1]>-.85:continue
            dx,dz=o.x-p.x,o.y-p.y;side=dx*-v[1]+dz*v[0];s=math.hypot(dx,dz)
            if abs(side)<.8*s or s<3:continue
            if best is None or s<best[0]:best=(s,math.copysign(1,side),o,q)
        S.append((d,p,v,best))
    r['S']=S
    seps=[b[0] for *_,b in S if b]
    if seps:
        m=float(np.percentile(seps,20));r['sep']=m
        if r['w']>m-MIN+4.4:r['w']=max(6.2,m-MIN+4.4)
# Route 20 and its traffic follow the eastbound Ozumba line exactly, so that carriageway never moves; its pair does.
fixed=lambda r:r['n'].startswith('Ozumba') and r['P'][-1][0]>r['P'][0][0]
for r in MAIN:
    if r['wd']:continue
    S=r['S'];sh=[]
    for d,p,v,b in S:
        need=0
        if b:need=max(0,(r['w']+b[3]['w'])/2+MIN-b[0])/2
        need=0 if fixed(r) else need*2 if b and fixed(b[3]) else need
        sh.append((min(4.4 if b and fixed(b[3]) else 2.2,need),-b[1] if b else 0))
    off=np.array([a*s for a,s in sh])
    if np.abs(off).max()>.05 and len(off)>2:
        off=np.convolve(np.pad(off,2,mode='edge'),[.1,.2,.4,.2,.1],mode='valid')
        r['P0']=r['P'];r['P']=[(p.x-v[1]*o,p.y+v[0]*o) for (d,p,v,b),o in zip(S,off)];r['L']=LineString(r['P'])
    # divider polygon between the two centrelines
    run=[]
    def flush():
        if len(run)>1:
            med.append((Polygon([a for a,_ in run]+[b for _,b in run][::-1]).buffer(0),r['k'],r['n'],sum(math.dist(a,b) for a,b in run)/len(run)))
        run.clear()
    for d,p,v,b in S:
        if b and b[0]<26 and b[3]['deck']==r['deck'] and not r['deck']:run.append(((p.x,p.y),(b[2].x,b[2].y)))
        else:flush()
    flush()
Y=ISL.heights(R);WD_=[r for r in R if r['wd']]
for r in WD_:r['L']=LineString(r['P']);r['Y']=[Y[p] for p in r['P']]
G=[r for r in R if not r['deck']]
main=[r for r in G if r['k'] in 'MTLplst'];mid=[r for r in G if r['k'] in 'ur'];svc=[r for r in G if r['k']=='v']
buf=lambda r:r['L'].buffer(r['w']/2,cap_style='round' if r['ring'] else 'flat',join_style='round',quad_segs=5)
# junction nodes
nodes=collections.defaultdict(list)
for r in G:
    if r['k']=='v':continue
    n=len(r['P'])
    for i,p in enumerate(r['P0'] if 'P0' in r else r['P']):nodes[round(p[0]*2)/2,round(p[1]*2)/2].append((r,i in(0,n-1)))
J=[]
for p,l in nodes.items():
    arms=sum(1 if e else 2 for _,e in l)
    if arms>2 and len(l)>1:J.append((p,max(r['w'] for r,_ in l),arms,min(RANK[r['k']] for r,_ in l),{r['n'] for r,_ in l if r['n']},l))
print('junction nodes',len(J))
Um=unary_union([buf(r) for r in main]);Ur=unary_union([buf(r) for r in mid]);Us=unary_union([buf(r) for r in svc])
caps=[]
ends=collections.defaultdict(list)
for r in main+mid:
    if r['ring']:continue
    for i in(0,-1):ends[tuple(round(q*2)/2 for q in (r['P0'] if 'P0' in r else r['P'])[i])].append((r['w'],r['P'][i]))
for p,l in ends.items():
    w=min([a for a,_ in l]+[q['w'] for q,_ in nodes.get(p,())]);caps+=[Point(q).buffer(w/2,quad_segs=5) for _,q in l]
CAP=unary_union(caps)
# Toll plazas: the carriageways widen to the canopy and narrow again.
APR=[]
for t in json.load(open(os.path.join(HERE,'..','data','tolls.json'))):
    if not t['ground']:continue
    f=(-math.sin(t['yaw']),-math.cos(t['yaw']));n=(math.cos(t['yaw']),-math.sin(t['yaw']));C=Point(t['x'],t['z']);X=[r for r in main if 'Expressway' in r['n'] and r['k'] in 'TL' and r['L'].distance(C)<320]
    A,B_,TRI=[],[],{-1:[],1:[]};flat,end=t['apron'];hw=t['lanes']*t['pitch']/2+1.2
    for s in range(-end,end+1,10):
        o=(t['x']+f[0]*s,t['z']+f[1]*s);cut=LineString([(o[0]-n[0]*75,o[1]-n[1]*75),(o[0]+n[0]*75,o[1]+n[1]*75)]);q=[]
        for r in X:
            g=r['L'].intersection(cut)
            for p in getattr(g,'geoms',[g]):
                if p.geom_type=='Point':
                    e=(p.x-o[0])*n[0]+(p.y-o[1])*n[1];q+=[e-r['w']/2,e+r['w']/2]
        if not q:continue
        k=max(0,min(1,(abs(s)-flat)/(end-flat)));k=k*k*(3-2*k)
        lo=min(q)*k+min(-hw,min(q))*(1-k);hi=max(q)*k+max(hw,max(q))*(1-k);A.append((o[0]+n[0]*lo,o[1]+n[1]*lo));B_.append((o[0]+n[0]*hi,o[1]+n[1]*hi))
        neg=[e for e in q if e<=0];pos=[e for e in q if e>0]
        if neg and pos and abs(s)>=flat+50:
            j=min(1,(abs(s)-flat-50)/70);TRI[1 if s>0 else -1].append(((o[0]+n[0]*max(neg)*j,o[1]+n[1]*max(neg)*j),(o[0]+n[0]*min(pos)*j,o[1]+n[1]*min(pos)*j)))
        if s==0:print(t['id'],'mapped carriageways across the plaza',[round(v,1) for v in q])
    # fill only near the plaza; further out the mapped divider keeps its place
    whole=Polygon(A+B_[::-1]).buffer(0);core=Polygon([(t['x']+f[0]*a+n[0]*b,t['z']+f[1]*a+n[1]*b) for a,b in((-flat-45,0),(-flat-16,-hw-9),(flat+16,-hw-9),(flat+45,0),(flat+16,hw+9),(-flat-16,hw+9))])
    med_=unary_union([m[0] for m in med if m[0].distance(C)<330]);tri=unary_union([Polygon([a for a,_ in l]+[b for _,b in l][::-1]).buffer(0) for l in TRI.values() if len(l)>2]);APR.append(whole.difference(unary_union([med_.difference(core),tri]).buffer(.1)))
U0=unary_union([Um,Ur,CAP,*APR])
MED=unary_union([m[0] for m in med]).difference(U0)
MED=unary_union([g for g in getattr(MED,'geoms',[MED]) if g.geom_type=='Polygon' and g.area>5]).buffer(-.12).buffer(.12)
disc=unary_union([Point(p).buffer(w/2+7.5,quad_segs=6) for p,w,*_ in J])
JU=U0.intersection(disc.buffer(6));C=JU.buffer(4.5,quad_segs=4).buffer(-4.5,quad_segs=4).intersection(disc)
fill=C.difference(U0).difference(MED.buffer(.05))
U=unary_union([U0,fill]).buffer(.05).buffer(-.05).simplify(.07)
# round median noses
MED=MED.difference(U)
medp=[];
for g in getattr(MED,'geoms',[MED]):
    h=g.buffer(-.35).buffer(.35,quad_segs=5)
    for q in getattr(h,'geoms',[h]):
        if not q.is_empty and q.area>4:medp.append(q)
MED=unary_union(medp)
# every hole in the carriageway that is mostly divider, or small, is a kerbed median or splitter island
rings=[(Polygon(r['P']),r) for r in G if r['ring'] and len(r['P'])>3 and r['k']!='v']
isl=[];meds=[];fix=[]
for g in getattr(U,'geoms',[U]):
    for h in g.interiors:
        q=Polygon(h);
        rb=[r for p,r in rings if p.buffer(1).contains(q.representative_point()) and q.area>.35*p.area]
        m=q.intersection(MED).area if not rb else 0
        if rb or q.area<700 or m>.5*q.area:
            o=q.buffer(-.45).buffer(.45,quad_segs=5);keep=[z for z in getattr(o,'geoms',[o]) if not z.is_empty and z.area>5]
            fix.append(q.difference(unary_union(keep)) if keep else q)
            for z in keep:
                z=z.simplify(.05);wd=2*z.area/z.length
                isl.append((z,3 if rb else 1 if wd>2.2 else 0,rb[0]['n'] if rb else ''))
hol=unary_union([i[0] for i in isl])
for z in medp:
    z=z.difference(hol.buffer(.3))
    for q in getattr(z,'geoms',[z]):
        if q.geom_type=='Polygon' and q.area>8:
            q=q.buffer(-.4).buffer(.4,quad_segs=5).simplify(.05)
            for w_ in getattr(q,'geoms',[q]):
                if not w_.is_empty and w_.area>6:isl.append((w_,1 if 2*w_.area/w_.length>2.2 else 0,''))
MED=unary_union([i[0] for i in isl])
gap=unary_union([m[0] for m in med]).difference(U).difference(MED)
gap=unary_union([g for g in getattr(gap,'geoms',[gap]) if g.geom_type=='Polygon' and g.area<30]) if not gap.is_empty else gap
U=unary_union([U,*[f.buffer(.02) for f in fix],gap.buffer(.02)]).difference(MED).simplify(.04)
Us=Us.difference(U).simplify(.12)
print('asphalt km2',round(U.area/1e6,3),'medians and islands',len(isl),sorted(i[2] for i in isl if i[1]==3))
# ---------------- paver surfaces
pv=unary_union([buf(r).buffer(.6) for r in main if r['n'] in PAVED]).difference(unary_union([buf(r) for r in main if r['n'] not in PAVED]))
# ---------------- boundaries -> kerbs
Bm=Um.union(fill.intersection(unary_union([Point(p).buffer(w/2+8) for p,w,a,k,*_ in J if k<=6])) ).buffer(.25)
def lines(g):
    if g.is_empty:return
    for q in getattr(g,'geoms',[g]):
        if q.geom_type in('LineString','LinearRing'):yield q
        elif hasattr(q,'geoms'):yield from lines(q)
bnd=U.boundary;clip=box(*BOX)
svcMouth=Us.buffer(.3)
outer=bnd.difference(MED.buffer(.2)).intersection(clip)
outer=outer.difference(svcMouth).difference(unary_union([r['L'].buffer(r['w']/2+.3) for r in R if r['deck']]))
kerbA=shapely.line_merge(outer.intersection(Bm));kerbB=shapely.line_merge(outer.difference(Bm))
sig=lambda L:[(x,z) for x,z in L.coords]
Uprep=shapely.prepared.prep(U.buffer(-.01))
def orient(L):            # road surface must lie on the left of the kerb line
    m=L.length/2;p,v=at(L,m)
    return not Uprep.contains(Point(p.x+v[1]*.3,p.y-v[0]*.3))
K=[]
for t,g in((0,kerbA),(1,kerbB)):
    for L in lines(g):
        if L.length<1.5:continue
        L=L.simplify(.06)
        c=sig(L)
        if orient(L):c=c[::-1]
        K.append((t,c))
print('kerb km',[round(sum(LineString(c).length for t,c in K if t==q)/1000,1) for q in(0,1)])
# ---------------- markings: 0 white solid,1 white dash,2 yellow solid,3 zebra block,4 stop bar,5 yellow box,6 arrow
inner=U.buffer(-.18);jz=unary_union([Point(p).buffer(w/2+(5 if k<=6 else 3),quad_segs=4) for p,w,a,k,n,l in J if k<=6 and any(RANK[q['k']]<=6 for q,_ in l[1:])])
ringz=unary_union([p.buffer(5) for p,_ in rings]) if rings else Point(0,0)
APZ=unary_union([a.buffer(-3) for a in APR])
ML=[]
def mark(t,L,o,wd,cut=True):
    g=L.offset_curve(o) if abs(o)>.01 else L
    if g.is_empty:return
    g=g.intersection(inner)
    if cut:g=g.difference(jz)
    g=g.difference(APZ)
    for q in lines(shapely.line_merge(g) if g.geom_type!='LineString' else g):
        if q.length>5:ML.append((t,wd,q.simplify(.05)))
for r in main:
    h=r['w']/2;L=r['L']
    if r['one']:
        n=r['lanes'];lw=r['w']/n
        for i in range(1,n):mark(1,L,-h+i*lw,.14)
        if r.get('sep'):
            s=[b[1] for *_,b in r['S'] if b];sd=1 if sum(s)>0 else -1
            mark(2,L,-sd*(h-.32) if False else sd*(h-.32),.16)
            if r['k'] in 'MT':mark(2,L,-sd*(h-.32),.14)
    elif r['k'] in 'pst':
        if r['w']>7:mark(2,L,.13,.11);mark(2,L,-.13,.11)
# ---------------- directed graph for driving traffic
segs=[]
NODE={}
def nid(p):
    k=(round(p[0]),round(p[1]))
    if k not in NODE:NODE[k]=len(NODE)
    return NODE[k]
CUT=collections.Counter()
for r in R:
    if r['k']!='v':
        for p in {(round(p[0]*2)/2,round(p[1]*2)/2) for p in r.get('P0',r['P'])}:CUT[p]+=1
GE=[]
for r in R:
    if r['k']=='v':continue
    P0=r.get('P0',r['P']);P=r['P'];sp=[0]
    keyc=[ (round(p[0]*2)/2,round(p[1]*2)/2) for p in P0]
    if len(P0)==len(P) or 'P0' not in r:
        cut=[0]+[i for i in range(1,len(P)-1) if CUT[keyc[i]]>1]+[len(P)-1]
        for a,b in zip(cut,cut[1:]):
            GE.append((nid(P0[a]),nid(P0[b]),r,P[a:b+1]))
    else:             # resampled carriageway: split by projecting the original vertices
        L0=LineString(P0);L=r['L'];f=L.length/max(.01,L0.length)
        cut=[(0,P0[0])]+[(L0.project(Point(P0[i]))*f,P0[i]) for i in range(1,len(P0)-1) if CUT[keyc[i]]>1]+[(L.length,P0[-1])]
        for (a,pa),(b,pb) in zip(cut,cut[1:]):
            if b-a<.5:continue
            GE.append((nid(pa),nid(pb),r,list(shapely.ops.substring(L,a,b).coords)))
GE=[e for e in GE if not(e[0]==e[1] and LineString(e[3]).length<4)]
GE_AT=collections.defaultdict(list)
for a,b,r,P in GE:GE_AT[a].append(r);GE_AT[b].append(r)
import networkx as nx
DG=nx.DiGraph()
for a,b,r,P in GE:
    DG.add_edge(a,b)
    if not r['one']:DG.add_edge(b,a)
big=max(nx.strongly_connected_components(DG),key=len);tot=sum(LineString(P).length for a,b,r,P in GE);ok=sum(LineString(P).length for a,b,r,P in GE if a in big and b in big)
print('graph edges',len(GE),'nodes',len(NODE),'legally reachable loop km',round(ok/1000,1),'of',round(tot/1000,1))
weak=max(nx.weakly_connected_components(DG),key=len);print('physically connected km',round(sum(LineString(P).length for a,b,r,P in GE if a in weak)/1000,1))

# ---------------- signals. grade A = seen in footage or published for that junction, B = road published, junction inferred
M_='mapped traffic signals (OpenStreetMap, 27 Dec 2026)'
SIGNALS=[('Ozumba Mbadiwe Avenue / Adetokunbo Ademola Street (Civic Centre)',1827,-1794,27,'A','signals visible in street footage and mapped'),
 ('Admiralty Way / Lekki-Epe Expressway',4583,-1393,46,'B','published: roundabout converted to signals; not mapped'),
 ('Freedom Way / Lekki-Epe Expressway',7541,-1058,42,'A','signal heads visible in street footage and mapped'),
 ('Akin Adesola Street / Saka Tinubu Street',1100,-405,19,'A','mast-arm signals, zebra and yellow box visible in street footage; mapped'),
 ('Akin Adesola Street / Adeola Odeku Street',1100,-641,20,'A',M_),('Akin Adesola Street / Ahmadu Bello Way',1101,85,23,'A',M_),
 ('Ajose Adeogun Street / Ligali Ayorinde Street',2993,-777,20,'A',M_),('Yesufu Abiodun Way / Lekki-Epe Expressway',3165,-1360,24,'A',M_),
 ('Alfred Rewane Road / Osborne Road',1888,-3463,24,'A',M_),('Alfred Rewane Road, Kingsway',2245,-3331,22,'A',M_),('Osborne Road',1610,-4256,20,'A',M_),
 ('Akin Adesola Street north',1104,-854,20,'A',M_),('Ozumba Mbadiwe Avenue west',1268,-1753,40,'A',M_),('Ozumba Mbadiwe / Law School',1017,-1610,22,'A',M_),
 ('Ozumba Mbadiwe / Oriental approach',2528,-1737,20,'A',M_),('Ozumba Mbadiwe / Palace Road',2805,-1582,22,'A',M_),('Ajose Adeogun Street west',1760,-672,18,'A',M_),('Ajose Adeogun Street south',1733,-469,18,'A',M_),
 ('Falomo west',1105,-2328,20,'A',M_),('Awolowo Road / Obalende',-523,-2249,20,'A',M_),('Awolowo Road west',127,-2068,20,'A',M_),('Awolowo Road centre',509,-2077,20,'A',M_),
 ('Adeola Odeku Street / Ahmadu Bello Way',-570,-726,22,'A',M_),('Elegushi / Lekki-Epe Expressway',8512,-1196,40,'A',M_),('Jakande / Lekki-Epe Expressway',10382,-1472,42,'A',M_),
 ('Lekki-Epe Expressway, Igbo Efon',11916,-1690,36,'A',M_),('Chevron / Lekki-Epe Expressway',12929,-1983,42,'A',M_)]
PT=[];SG=[];STOP=[]            # PT: type,x,z,heading(rad, direction of travel),a,b
Uc=shapely.prepared.prep(U.buffer(.45));Ui=shapely.prepared.prep(U)
def kerb(p,v,start,far=14):   # first point to the right of travel that is clear of the carriageway
    d=start
    while d<far:
        q=Point(p[0]-v[1]*d,p[1]+v[0]*d)
        if not Uc.contains(q):return (q.x-v[1]*.35,q.y+v[0]*.35)
        d+=.3
hd=lambda v:math.atan2(v[0],v[1])
for si,(nm,cx,cz,rad,gr,why) in enumerate(SIGNALS):
    C=Point(cx,cz);circ=C.buffer(rad,quad_segs=24).exterior;ap=[]
    for ei,(a,b,r,P) in enumerate(GE):
        if r['deck'] or RANK[r['k']]>6 or r['k'] in 'Ll':continue
        L=LineString(P)
        if L.distance(circ)>0:continue
        x=L.intersection(circ)
        for q in getattr(x,'geoms',[x]):
            d=L.project(q);p,v=at(L,d);inw=v[0]*(cx-p.x)+v[1]*(cz-p.y)
            if abs(inw)<.55*rad:continue
            if inw>0:ap.append((ei,d,1,p,v,r))
            elif not r['one']:ap.append((ei,d,-1,p,(-v[0],-v[1]),r))
    if len(ap)<2:print('signal skipped',nm,len(ap));continue
    si=len(SG)
    ax=max(ap,key=lambda a:(-RANK[a[5]['k']],a[5]['w']))[4];n0=0
    for ei,d,s_,p,v,r in ap:
        g=0 if abs(v[0]*ax[0]+v[1]*ax[1])>.7 else 1;n0+=g
        lo,hi=(-r['w']/2,r['w']/2) if r['one'] else (.1,r['w']/2)      # offsets to the right of travel
        R_=lambda o,f:(p.x+v[0]*f-v[1]*o,p.y+v[1]*f+v[0]*o)
        ML.append((0,.4,LineString([R_(lo+.2,-.6),R_(hi-.2,-.6)])))
        full=(-r['w']/2,r['w']/2);ML.append((3,2.6,LineString([R_(full[0]+.25,1.6),R_(full[1]-.25,1.6)])))
        n=r['lanes'] if r['one'] else 1;lw=(hi-lo)/n
        for j in range(n):
            o=lo+(j+.5)*lw;ML.append((0,.16,LineString([R_(o,-17),R_(o,-14.6)])));ML.append((6,.95,LineString([R_(o,-14.6),R_(o,-13)])))
        STOP.append((ei,d-1.2*s_ if s_>0 else d+1.2,s_,si,g))
        k=kerb(R_(0,.4),v,r['w']/2-.5)
        if k:PT.append((0,k[0],k[1],hd(v),si,g,math.dist(k,(p.x,p.y))))
    if rad<30:
        core=C.buffer(rad-6).intersection(U).buffer(-1.4)
        for q in getattr(core,'geoms',[core]):
            if q.area<30:continue
            u=(ax[0]*.8-ax[1]*.6,ax[0]*.6+ax[1]*.8)
            for w_ in(u,(-u[1],u[0])):
                for o in np.arange(-20,20.1,2.6):
                    l=LineString([(cx+w_[0]*30-w_[1]*o,cz+w_[1]*30+w_[0]*o),(cx-w_[0]*30-w_[1]*o,cz-w_[1]*30+w_[0]*o)]).intersection(q)
                    for z in lines(l):
                        if z.length>1:ML.append((2,.12,z))
    SG.append((nm,cx,cz,gr,why));print('signal',nm,'approaches',len(ap),'cross',n0)
# ---------------- roundabouts: give-way line, sign, chevrons
ringn={}
for a,b,r,P in GE:
    if r['ring']:ringn[a]=ringn[b]=r
nr=0
for ei,(a,b,r,P) in enumerate(GE):
    if r['ring'] or r['deck'] or RANK[r['k']]>8:continue
    for end,sg in((b,1),(a,-1)):
        if end not in ringn or (sg<0 and r['one']):continue
        R0=ringn[end];L=LineString(P);e=R0['w']/2+1.2
        if L.length<e+4:continue
        d=L.length-e if sg>0 else e;p,v=at(L,d);v=v if sg>0 else(-v[0],-v[1])
        lo,hi=(-r['w']/2,r['w']/2) if r['one'] else(.1,r['w']/2);R_=lambda o:(p.x-v[1]*o,p.y+v[0]*o)
        ML.append((7,.32,LineString([R_(lo+.2),R_(hi-.2)])));nr+=1
        f=min(L.length-1,26);p2,v2=at(L,L.length-f if sg>0 else f);v2=v2 if sg>0 else(-v2[0],-v2[1])
        k=kerb((p2.x,p2.y),v2,r['w']/2-.5)
        if k and RANK[r['k']]<=7:PT.append((2,k[0],k[1],hd(v2),0,0,0))
        k=kerb((p.x,p.y),v,r['w']/2-.5)
        if k:PT.append((3,k[0],k[1],hd(v),0,0,0))
print('roundabout entries',nr)
# ---------------- side roads give way to main roads
gv=0
for ei,(a,b,r,P) in enumerate(GE):
    if r['ring'] or r['deck'] or r['k'] not in 'stlu':continue
    for end,sg in((b,1),(a,-1)):
        if sg<0 and r['one'] or end in ringn:continue
        q=P[-1] if sg>0 else P[0]
        big_=[x for x in GE_AT[end] if RANK[x['k']]<RANK[r['k']] and RANK[x['k']]<=5] if 'GE_AT' in globals() else []
        if not big_ or any(math.dist(q,(s_[1],s_[2]))<s_[3]+8 for s_ in SIGNALS):continue
        L=LineString(P);e=max(x['w'] for x in big_)/2+1.5
        if L.length<e+8:continue
        d=L.length-e if sg>0 else e;p,v=at(L,d);v=v if sg>0 else(-v[0],-v[1]);lo,hi=(-r['w']/2,r['w']/2) if r['one'] else(.1,r['w']/2)
        ML.append((7,.3,LineString([(p.x-v[1]*o,p.y+v[0]*o) for o in(lo+.2,hi-.2)])));gv+=1
        k=kerb((p.x,p.y),v,r['w']/2-.5)
        if k:PT.append((3,k[0],k[1],hd(v),0,0,0))
print('give-way approaches',gv)
# ---------------- street names on corner posts
NM=[];ni={}
def ti(t):
    if t not in ni:ni[t]=len(NM);NM.append(t)
    return ni[t]
seen=[]
RN=[r['L'] for r in G];RT=STRtree(RN)
for p,w,a,k,n,l in sorted(J,key=lambda j:j[3]):
    n={x for x in n if 'Roundabout' not in x and 'Bridge' not in x}
    if len(n)<2:continue
    prs=sorted(n,key=lambda x:min(RANK[r['k']] for r,_ in l if r['n']==x))[:2];key=frozenset(prs)
    if any(q==key and math.dist(o,p)<45 for q,o in seen):continue
    seen.append((key,p));best=None
    for h in np.arange(0,2*math.pi,math.pi/8):
        for d in np.arange(w/2+1,w/2+13,.7):
            q=Point(p[0]+math.cos(h)*d,p[1]+math.sin(h)*d)
            if not Uc.contains(q):
                if best is None or d<best[0]:best=(d,q)
                break
    if best:
        rs=[next(r for r,_ in l if r['n']==x) for x in prs];hh=[]
        for r in rs:
            _,v=at(r['L'],r['L'].project(Point(p)));hh.append(hd(v))
        PT.append((1,best[1].x,best[1].y,hh[0],ti(prs[0]),ti(prs[1]),hh[1]))
print('name posts',len(seen),'names',len(NM))
# ---------------- lighting, median planting, keep-right markers, speed signs
ip=[(i,shapely.prepared.prep(i[0].buffer(-.25))) for i in isl];it=STRtree([i[0] for i in isl]);done=[]
def grid(p,s,G_):
    c=(round(p[0]/s),round(p[1]/s))
    if any((c[0]+i,c[1]+j) in G_ and math.dist(G_[c[0]+i,c[1]+j],p)<s for i in(-1,0,1) for j in(-1,0,1)):return False
    G_[c]=p;return True
g1={};g2={};g3={}
for r in MAIN:
    if r['deck']:continue
    for d,p,v,b in r['S']:
        if not b:continue
        m=((p.x+b[2].x)/2,(p.y+b[2].y)/2);hit=[k for k in it.query(Point(m),predicate='within')]
        if not hit or not ip[hit[0]][1].contains(Point(m)):continue
        if grid(m,36,g1):PT.append((4,*m,hd(v),0,0,0))
        elif ip[hit[0]][0][1]==1 and b[0]-(r['w']+b[3]['w'])/2>2.4 and min(math.dist(m,q) for q in g1.values() if abs(q[0]-m[0])<60)>5 and grid(m,13,g2):PT.append((5,*m,0,0,0,0))
for a,b,r,P in GE:
    if r['ring'] or r['deck'] or r['k'] not in 'pstl' or r.get('sep'):continue
    L=LineString(P);d=9
    while d<L.length-6:
        p,v=at(L,d);k=kerb((p.x,p.y),v,r['w']/2-.4)
        if k and grid(k,34,g1):PT.append((6,*k,hd(v),0,0,0))
        d+=6
for q,t,n in isl:
    if t>1 or q.length<70:continue
    c=list(q.exterior.coords);mr=q.minimum_rotated_rectangle.exterior.coords;e=max(zip(mr,mr[1:]),key=lambda s_:math.dist(*s_));u=((e[1][0]-e[0][0]),(e[1][1]-e[0][1]));l=math.hypot(*u);u=(u[0]/l,u[1]/l)
    for s_ in(1,-1):
        t_=max(c,key=lambda p:s_*(p[0]*u[0]+p[1]*u[1]));PT.append((7,t_[0]-u[0]*s_*1.1,t_[1]-u[1]*s_*1.1,hd((-u[0]*s_,-u[1]*s_)),0,0,0))
for a,b,r,P in GE:
    if r['k'] in 'Tps' and not r['deck'] and not r['ring']:
        L=LineString(P)
        if L.length<60:continue
        p,v=at(L,L.length*.4);k=kerb((p.x,p.y),v,r['w']/2-.4)
        if k and grid(k,520,g3):PT.append((8,*k,hd(v),80 if 'Expressway' in r['n'] else 50,0,0))
# ---------------- frontage. Positions follow mapped plots and buildings; wall, tree and pole spacing is illustrative
BL=[]
for f in SRC.D['bld'].split('|'):
    if not f:continue
    a=list(map(float,f.split(';')[3].split(',')));Q=[(a[0],a[1])]
    for i in range(2,len(a),2):Q.append((Q[-1][0]+a[i],Q[-1][1]+a[i+1]))
    if len(Q)>2 and inbox(Q):BL.append(Polygon(Q).buffer(0))
bt=STRtree(BL);h01=lambda *a:(math.sin(a[0]*12.9898+a[1]*78.233)*43758.5453)%1
nearb=lambda g,d:len(bt.query(g,predicate='dwithin',distance=d))>0
Uw=shapely.prepared.prep(unary_union([U.buffer(1.2),Us.buffer(1.4)]))
CANAL=[]
for t,c in K:
    if t:continue
    L=LineString(c);d=.5;cur=[]
    def endc():
        if len(cur)>12:CANAL.append(LineString(cur))
        cur.clear()
    while d<L.length:
        p,v=at(L,d);q=Point(p.x-v[1]*7,p.y+v[0]*7)
        if 7440<p.x<7560 and -2060<p.y<-1130 and -v[1]>.8 and not nearb(q,6) and not Ui.contains(Point(p.x-v[1]*9,p.y+v[0]*9)):cur.append((p.x,p.y))
        else:endc()
        d+=2
    endc()
# Ozumba keeps its surveyed frontage and median lighting (app/civic.js): no generic pieces there
OZ=unary_union([r['L'] for r in MAIN if r['n'].startswith('Ozumba')]);OZW=OZ.intersection(box(1000,-2100,3700,-1000)).buffer(30);OZL=OZ.intersection(box(1330,-2100,2720,-1000)).buffer(14)
PT=[q for q in PT if not(q[0] in(4,5,6) and OZL.contains(Point(q[1],q[2])))]
CZ=unary_union([l.buffer(11) for l in CANAL]+[OZW]);CZp=shapely.prepared.prep(CZ);print('canal m',[round(l.length) for l in CANAL])
WALL=[];g4={}
for t,c in K:
    L=LineString(c)
    if L.length<14:continue
    o=(3.3 if t==0 else 1.75);d=1.5;cur=[]
    def out():
        if len(cur)>2:WALL.append((t,LineString(cur).simplify(.12)))
        cur.clear()
    while d<L.length-1.5:
        p,v=at(L,d);w=(p.x-v[1]*o,p.y+v[0]*o);u=int(d//30)
        ok=h01(round(c[0][0]),round(c[0][1])+u)<(.42 if t==0 else .86) and not Uw.contains(Point(w)) and not nearb(Point(w),.7) and not CZp.contains(Point(w))
        if ok:cur.append(w)
        else:out()
        if t==0 and h01(p.x,p.y)<.2:
            q=(p.x-v[1]*3.3,p.y+v[0]*3.3)
            if not Uw.contains(Point(q)) and not nearb(Point(q),2.6) and not CZp.contains(Point(q)) and grid(q,15 if q[0]<4300 else 26,g4):PT.append((9,*q,0,0,0,0))
        d+=2
    out()
print('walls km',round(sum(l.length for _,l in WALL)/1000,1))
WIRE=[];g5={}
for i,(a,b,r,P) in enumerate(GE):
    if r['ring'] or r['deck'] or r['k'] not in 'pstur' or (r['k']=='r' and h01(P[0][0],P[0][1])>.55):continue
    L=LineString(P);d=6;cur=[]
    if L.length<45:continue
    while d<L.length-5:
        p,v=at(L,d);k=kerb((p.x,p.y),v,r['w']/2-.4,r['w']/2+4)
        if k:
            q=(k[0]-v[1]*1.15,k[1]+v[0]*1.15)
            if not Uw.contains(Point(q)) and not nearb(Point(q),1) and not CZp.contains(Point(q)) and grid(q,24,g5):cur.append(q);d+=33;continue
        d+=5
    if len(cur)>1:WIRE.append(cur)
print('pole runs',len(WIRE),'poles',sum(map(len,WIRE)))
print('points',collections.Counter(p[0] for p in PT))
# ---------------- decks: parapets, retaining walls and columns
RAIL_=ISL.rails(WD_,Y);Ud=shapely.prepared.prep(unary_union([U.buffer(1.1),Us.buffer(.8)]));Dt=STRtree([r['L'] for r in WD_]);np_=0
for r in WD_:
    if r['emb']:continue
    d=9;L=r['L']
    while d<L.length-4:
        p,v=at(L,d);y=ISL.at_y(r,d);ok=False
        if y>2.6:
            for f in(0,2,-2,4,-4,6,-6,8,-8,10,-10):
                if not 3<d+f<L.length-3:continue
                q,v=at(L,d+f);y=ISL.at_y(r,d+f)
                if Ud.contains(q) or any(WD_[int(j)] is not r and ISL.at_y(WD_[int(j)],WD_[int(j)]['L'].project(q))<y-3 for j in Dt.query(q,predicate='dwithin',distance=5)):continue
                PT.append((10,q.x,q.y,hd(v),round(y*100),round(r['w']*10),0));np_+=1;ok=True;break
        d+=27 if ok else 9
print('deck km',round(sum(r['L'].length for r in WD_)/1000,1),'parapets',len(RAIL_),'columns',np_)
# ---------------- pack: signed varints, decimetres
import base64
buf_=bytearray()
def vi(n):
    n=int(n);n=(n<<1)^(n>>63)
    while True:
        b=n&127;n>>=7
        if n:buf_.append(b|128)
        else:buf_.append(b);break
def pts(c,closed=False):
    c=list(c);c=c[:-1] if closed else c;x=z=0;vi(len(c))
    for p in c:
        X,Z=round(p[0]*10),round(p[1]*10);vi(X-x);vi(Z-z);x,z=X,Z
secs={}
def sec(n):secs[n]=len(buf_)
CELL=240
def polys(g):
    o=[]
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='Polygon' and q.area>.3:o.append(q)
    return o
def celled(U_,kind):
    out=[]
    x0,z0,x1,z1=U_.bounds;pr=polys(U_);t=STRtree(pr)
    for i in range(math.floor(x0/CELL),math.ceil(x1/CELL)):
        for j in range(math.floor(z0/CELL),math.ceil(z1/CELL)):
            b=box(i*CELL,j*CELL,i*CELL+CELL,j*CELL+CELL)
            for k in t.query(b,predicate='intersects'):
                for q in polys(pr[k].intersection(b)):out.append((kind,q))
    return out
A=celled(U.difference(pv),0)+celled(U.intersection(pv),1)+celled(Us.simplify(.15),2)
sec('surface');vi(len(A));nv=0
for k,q in A:
    vi(k);vi(1+len(q.interiors))
    for r in[q.exterior,*q.interiors]:pts(r.coords,True);nv+=len(r.coords)
BAR={'Osborne Road'};RAIL={'Akin Adesola Street'}
sec('islands');vi(len(isl))
near=STRtree([r['L'] for r in main])
for q,t,n in isl:
    nn=main[near.nearest(q.representative_point())]['n'];st=t if t==3 else 4 if nn in BAR else 5 if nn in RAIL else t
    vi(st);q=q if not q.interiors else Polygon(q.exterior);pts(q.exterior.coords,True)
sec('kerbs');vi(len(K))
for t,c in K:vi(t);pts(c)
sec('marks');vi(len(ML))
for t,w,l in ML:vi(t);vi(round(w*100));pts(l.coords)
sec('graph');vi(len(GE));gn={}
GN=[]
for a,b,r,P in GE:
    if r['n'] and r['n'] not in gn:gn[r['n']]=len(GN);GN.append(r['n'])
    vi(a);vi(b);vi('MTLplstur'.index(r['k']));vi(round(r['w']*10));vi(r['lanes']);vi((1 if r['one'] else 0)|(2 if r['deck'] else 0)|(4 if r['ring'] else 0)|(8 if a in big and b in big else 0)|(16 if r['wd'] else 0)|(32 if r['emb'] else 0));vi(gn.get(r['n'],-1))
    if r['wd']:
        pts(P)
        for p in P:vi(round((Y[p] if p in Y else ISL.at_y(r,r['L'].project(Point(p))))*100))
    else:pts(LineString(P).simplify(.12).coords)
sec('rails');vi(len(RAIL_))
for k_,c,y in RAIL_:
    vi(k_);pts(c)
    for h in y:vi(round(h*100))
sec('stops');vi(len(STOP))
for e,d,s_,si,g in STOP:vi(e);vi(round(d*10));vi(s_);vi(si);vi(g)
sec('walls');vi(len(WALL))
for t,l in WALL:vi(t);pts(l.coords)
sec('canal');vi(len(CANAL))
for l in CANAL:pts(l.simplify(.15).coords)
sec('wires');vi(len(WIRE))
for c in WIRE:pts(c)
sec('points');vi(len(PT))
for p in PT:vi(p[0]);vi(round(p[1]*10));vi(round(p[2]*10));vi(round(p[3]*1000));vi(p[4]);vi(p[5]);vi(round(p[6]*1000))
open(os.path.join(HERE,'..','app','kit.js'),'w').write('/* generated by pipeline/roadkit.py from OpenStreetMap data (ODbL). Do not edit. */\nwindow.ROADKIT='+json.dumps(dict(secs=secs,names=NM,roads=GN,signals=SG,bin=base64.b64encode(bytes(buf_)).decode()),separators=(',',':'),ensure_ascii=False)+';\n')
print('surface vertices',nv,'kit.js KB',round(os.path.getsize(os.path.join(HERE,'..','app','kit.js'))/1024))
import pickle
pickle.dump(dict(R=R,G=G,J=J,U=U,Us=Us,MED=MED,med=med,isl=isl,K=K,ML=ML,GE=GE,NODE=NODE,pv=pv,big=big,PT=[(p[0],p[1],p[2]) for p in PT]),open(os.path.join(HERE,'build','kit.pkl'),'wb'))
