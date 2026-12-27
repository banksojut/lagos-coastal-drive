"""Three guided Lagos Island drives, found on the directed (legal) road graph. Writes app/island-drives.js."""
import json,math,pickle,sys
from pathlib import Path
R=Path(__file__).resolve().parent.parent;sys.path.insert(0,str(R/'pipeline'))
import networkx as nx,island_roads as ISL
from shapely.geometry import LineString,Point
K=pickle.load(open(R/'pipeline/build/kit.pkl','rb'));pos={v:k for k,v in K['NODE'].items()};G=nx.DiGraph();COST={'M':1,'T':1,'L':1.1,'p':1.05,'s':1.1,'l':1.2,'t':1.35,'u':2,'r':2.4}
for i,(a,b,r,P) in enumerate(K['GE']):
    w=LineString(P).length*COST.get(r['k'],3)
    for x,y,d in((a,b,1),(b,a,-1)):
        if d<0 and r['one']:continue
        if not G.has_edge(x,y) or G[x][y]['w']>w:G.add_edge(x,y,w=w,i=i,d=d)
big=max(nx.strongly_connected_components(G),key=len);NM={}
for a,b,r,P in K['GE']:
    for n in(a,b):NM.setdefault(n,set()).add(r['n'])
def node(x,z,name=None):return min((n for n in big if not name or name in NM[n]),key=lambda n:math.dist(pos[n],(x,z)))
D=[('Bonny Camp to the museum quarter','Five Cowries Bridge, Onikan, TBS, the National Museum and J. Randle Centre, then Awolowo Road',[(-560,-1300),(-1220,-2090,'Onikan Road'),(-1092,-2232,'Awolowo Road Roundabout'),(-1140,-2640),(-1700,-2690,'Kings College Road'),(-1250,-2270,'Awolowo Road'),(-1092,-2232,'Awolowo Road Roundabout'),(127,-2068,'Awolowo Road')]),
 ('Obalende to the waterfront','Obalende, Onikan, TBS, Marina, NET Building, Blue Line station, CMS and the Cathedral',[(-480,-2915),(-1092,-2232,'Awolowo Road Roundabout'),(-1140,-2640),(-1400,-2812,'Tafawa Balewa Square'),(-1680,-2690),(-1980,-2590),(-2560,-2890),(-2688,-3030),(-2620,-3100)]),
 ('Broad Street and old Lagos','CMS, Broad Street, Freedom Park, Bookshop House, Tinubu Square, Idumota, Balogun, Apongbon and Marina',[(-2688,-3030),(-1790,-2645,'Broad Street'),(-2260,-2990,'Broad Street'),(-2576,-3130,'Broad Street'),(-2690,-3370,'Nnamdi Azikiwe Street'),(-2900,-3850,'Nnamdi Azikiwe Street'),(-3280,-3682,'Balogun Street'),(-3470,-3880,'Apogbon Street'),(-2900,-3030,'New Marina Road')])]
out=[]
for name,via,W in D:
    N=[node(*w) for w in W];pts=[];legs=[];ed=[]
    for a,b in zip(N,N[1:]):
        if a==b:continue
        p=nx.shortest_path(G,a,b,weight='w');ed+=[(u,v) for u,v in zip(p,p[1:])]
    i=0
    for u,v in ed:
        e=G[u][v];a,b,r,P=K['GE'][e['i']];P=[tuple(p) for p in P];L=LineString(P)
        ys=[ISL.at_y(r,r['L'].project(Point(p))) if r['wd'] else 0 for p in P]
        if e['d']<0:P=P[::-1];ys=ys[::-1]
        o=0 if r['one'] and r['lanes']!=2 else (r['w']/4 if not r['one'] else r['w']/4);n=len(P)
        for j,p in enumerate(P):
            q=P[min(n-1,j+1)];s=P[max(0,j-1)];l=math.dist(q,s) or 1;t=((q[0]-s[0])/l,(q[1]-s[1])/l);pts.append((p[0]-t[1]*o,p[1]+t[0]*o,ys[j]))
        nm=r['n'] or ('ramp' if r['k'] in 'Ll' else 'unnamed street')
        if not legs or legs[-1]!=nm:legs.append(nm)
    # resample and round off: turns at junctions become drivable curves
    L=LineString([p[:2] for p in pts]);S=[0]
    for a,b in zip(pts,pts[1:]):S.append(S[-1]+math.dist(a[:2],b[:2]))
    Q=[];d=0;j=1
    while d<S[-1]:
        while S[j]<d:j+=1
        f=(d-S[j-1])/((S[j]-S[j-1]) or 1);Q.append([pts[j-1][k]+(pts[j][k]-pts[j-1][k])*f for k in range(3)]);d+=3
    for _ in range(5):Q=[Q[0]]+[[a[k]*.25+b[k]*.5+c[k]*.25 for k in range(3)] for a,b,c in zip(Q,Q[1:],Q[2:])]+[Q[-1]]
    Q=Q[::2];off=sum(K['U'].distance(Point(q[0],q[1]))>.2 and q[2]<.4 for q in Q);print(name,round(S[-1]),'m; points off the paved surface:',off,'of',len(Q));print('   ',' > '.join(legs))
    out.append(dict(name=name,via=via,streets=legs,p=[[round(v,2) for v in q] for q in Q]))
(R/'app/island-drives.js').write_text('// Built by pipeline/island_drives.py on the legal road graph. [x, z, height]\nwindow.ISLANDDRIVES='+json.dumps(out,separators=(',',':'),ensure_ascii=False)+';\n')
