"""Rebuild tours from the local directed road graph and supplementary OSM circles."""
from pathlib import Path
import json, pickle, math, networkx as nx
from shapely.geometry import LineString
base=Path(__file__).resolve().parent
g=pickle.load(open(base/'build/G.pkl','rb'));r=pickle.load(open(base/'build/R.pkl','rb'))
def nearest(p):return min(g,key=lambda n:math.dist(n,p))
circles=json.load(open(base/'circles.json'))
for line in circles.values():
 for i,p in enumerate(line):
  n=nearest(p)
  if math.dist(n,p)<1.6:line[i]=list(n)
 for a,b in zip(line,line[1:]):
  g.add_edge(tuple(a),tuple(b),w=math.dist(a,b),c=[a,b],i=-1)
pairs=[
 ('Admiralty Way • Freedom Way',(4574,-1402),(7508,-2701)),
 ('Lekki • Link Bridge • Alexander',(4574,-1402),(3455,-3622)),
 ('Ikoyi • Link Bridge • Lekki',(3451,-3615),(4565,-1411)),
 ('Bourdillon • Awolowo Road',(3951,-2378),(-406,-2240)),
 ('Glover Road • Ikoyi',(1500,-2311),(3180,-3100)),
 ('Adebayo Doherty • Fola Osibo',(5540,-1514),(6358,-2127)),
 ('Freedom Way • Admiralty West',(7513,-3824),(4565,-1411)),
 ('Ikoyi • Link Bridge • Freedom Way',(3960,-2378),(7508,-2701))]
routes=[]
for name,a,b in pairs:
 path=nx.shortest_path(g,nearest(a),nearest(b),weight='w')
 co=[];names=[]
 for u,v in zip(path,path[1:]):
  e=g[u][v];n=r[e['i']]['n'] if e['i']>=0 else ''
  if n and n not in names:names.append(n)
  for p in e['c']:
   if not co or math.dist(p,co[-1])>.5:co.append([round(s,1) for s in p])
 print(name,round(LineString(co).length),names)
 routes.append([name,co])
json.dump(dict(circles=list(circles.values()),routes=routes),open(base/'tours.json','w'))
