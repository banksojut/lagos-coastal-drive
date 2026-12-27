# Drive Lagos map pipeline. Recovered from the original build session (Dec 2026); logic unchanged, file paths made relative.
import os
HERE=os.path.dirname(os.path.abspath(__file__));RAW=os.path.join(HERE,'..','data','raw','lagos_osm_extract.json');BUILD=os.path.join(HERE,'build');os.makedirs(BUILD,exist_ok=True)
import json,math,collections
import networkx as nx
from shapely.geometry import LineString,Point
from shapely import STRtree
import shapely
D=json.load(open(RAW));N=D['names']
def dec(s):
    out=[]
    for f in s.split('|'):
        if not f: continue
        p=f.split(';'); c=list(map(float,p[-1].split(',')))
        P=[(c[0],c[1])]
        for i in range(2,len(c),2): P.append((P[-1][0]+c[i],P[-1][1]+c[i+1]))
        out.append((p[:-1],P))
    return out
R=[]
for meta,P in dec(D['roads']):
    k,n,fl,br=meta
    if len(P)<2 or LineString(P).length<1: continue
    if fl=='2': P=P[::-1];fl='1'
    R.append(dict(k=k,n=N[int(n)] if n!='' else '',one=fl=='1',br='b' in br,lanes=br.replace('b',''),P=P,L=LineString(P)))
from shapely.geometry import MultiLineString
def snap():
    lines=[r['L'] for r in R];tree=STRtree(lines);ins=collections.defaultdict(list)
    for i,r in enumerate(R):
        for ei in (0,-1):
            e=Point(r['P'][ei])
            for j in tree.query(e,predicate='dwithin',distance=4):
                if j==i or (R[j]['br']!=r['br'] and r['P'][ei][0]<150): continue
                L=lines[j];d=L.project(e);p=L.interpolate(d)
                if p.distance(e)<4 and 0.5<d<L.length-0.5:
                    ins[j].append((d,(p.x,p.y)));r['P'][ei]=(p.x,p.y)
    for j,lst in ins.items():
        P=R[j]['P'];L=lines[j]
        pts=[(L.project(Point(q)),q) for q in P]+lst
        pts.sort();R[j]['P']=[q for _,q in pts]
    for r in R: r['L']=LineString(r['P'])
def build_graph():
    snap()
    lines=[r['L'] for r in R]
    noded=list(shapely.node(MultiLineString(lines)).geoms)
    tree=STRtree(lines)
    G=nx.DiGraph()
    CF={'M':1,'T':1,'L':1.1,'p':1.15,'l':1.3,'s':1.4,'t':1.8,'u':2.5,'r':3,'v':6}
    key=lambda p:(round(p[0],1),round(p[1],1))
    for seg in noded:
        m=seg.interpolate(.5,normalized=True)
        idx=tree.query(m,predicate='dwithin',distance=.6)
        if len(idx)==0: continue
        i=min(idx,key=lambda j:lines[j].distance(m));r=R[i]
        a,b=seg.coords[0],seg.coords[-1]
        fwd=r['L'].project(Point(a))<=r['L'].project(Point(b))
        w=seg.length*CF.get(r['k'],3)
        co=list(seg.coords)
        if r['one']:
            if fwd: G.add_edge(key(a),key(b),w=w,c=co,i=i)
            else: G.add_edge(key(b),key(a),w=w,c=co[::-1],i=i)
        else:
            G.add_edge(key(a),key(b),w=w,c=co,i=i);G.add_edge(key(b),key(a),w=w,c=co[::-1],i=i)
    return G
def nearest_node(G,p,need=None):
    best=None
    for n in G.nodes:
        d=(n[0]-p[0])**2+(n[1]-p[1])**2
        if best is None or d<best[0]: best=(d,n)
    return best[1]
def route(G,pts):
    out=[]
    for a,b in zip(pts,pts[1:]):
        na,nb=nearest_node(G,a),nearest_node(G,b)
        path=nx.shortest_path(G,na,nb,weight='w')
        for u,v in zip(path,path[1:]):
            c=G[u][v]['c']
            out.extend(c if not out else c[1:])
    return out
