# Step 1: snap mapped streets into a routable graph, then trace the drive routes and traffic corridors.
import json,pickle,os
from roads import *
from roads import BUILD
G=build_graph()
pickle.dump(G,open(os.path.join(BUILD,'G.pkl'),'wb'));pickle.dump(R,open(os.path.join(BUILD,'R.pkl'),'wb'))
# waypoints in local metres (x east, z south of 6.4234N 3.4140E)
WAYPOINTS={
 'A':[(-590,-1250),(-45,150),(1492,88)],                         # Bonny Camp, Ahmadu Bello Way, coastal highway
 'B':[(-659,-1526),(2840,-1549),(10221,-1441),(10500,-367)],     # Bonny Camp, Ozumba Mbadiwe, Lekki-Epe, Jakande
 'C':[(1484,79),(1106,79),(-45,136),(-578,-1243)],               # coastal highway back to Bonny Camp
 'LXE':[(3166,-1350),(6091,-830),(10708,-1513),(13311,-2132)],   # Lekki-Epe eastbound traffic
 'LXW':[(13300,-2150),(10663,-1519),(6084,-861),(3164,-1368)]}   # Lekki-Epe westbound traffic
out={k:route(G,v) for k,v in WAYPOINTS.items()}
for k,v in out.items(): print(k,len(v),'points',round(LineString(v).length),'m')
json.dump(out,open(os.path.join(BUILD,'routes_raw.json'),'w'))
