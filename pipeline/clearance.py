# Check that streets under Lagos Island decks have headroom. Needs pipeline/build/kit.pkl.
import pickle,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import island_roads as I
from shapely.geometry import Point
from shapely import STRtree
K=pickle.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'build','kit.pkl'),'rb'));R=K['R']
D=[r for r in R if r['wd']];G=[r for r in R if not r['deck'] and r['k']!='v'];t=STRtree([g['L'] for g in G]);bad=[];n=0
for r in D:
    for j in t.query(r['L'],predicate='crosses'):
        g=G[int(j)];x=r['L'].intersection(g['L'])
        for q in getattr(x,'geoms',[x]):
            if q.geom_type!='Point':continue
            y=I.at_y(r,r['L'].project(q));n+=1
            if min(Point(p).distance(q) for p in g['P'])<.01 and min(Point(p).distance(q) for p in r['P'])<.01:continue
            if y<4.7:bad.append((round(y,1),r['n'],r['k'],'emb' if r['emb'] else '',g['n'],g['k'],round(q.x),round(q.y)))
print('street crossings under decks',n,'below 4.7 m',len(bad));[print(*b) for b in sorted(bad)]
print('max',max(max(r['Y']) for r in D))
def slope(r):return max((abs(b-a)/max(.5,((p[0]-q[0])**2+(p[1]-q[1])**2)**.5) for a,b,p,q in zip(r['Y'],r['Y'][1:],r['P'],r['P'][1:])),default=0)
print('steepest',sorted(((round(slope(r),3),r['n'],r['P'][0]) for r in D),reverse=True)[:6])
