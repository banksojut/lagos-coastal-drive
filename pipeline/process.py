# Drive Lagos map pipeline. Recovered from the original build session (Dec 2026); logic unchanged, file paths made relative.
import os
HERE=os.path.dirname(os.path.abspath(__file__));RAW=os.path.join(HERE,'..','data','raw','lagos_osm_extract.json');BUILD=os.path.join(HERE,'build');os.makedirs(BUILD,exist_ok=True)
import json,math,pickle,re,hashlib
from shapely.geometry import LineString,Point,Polygon
R=pickle.load(open(os.path.join(BUILD,'R.pkl'),'rb'))
D=json.load(open(RAW))
html=open(os.path.join(HERE,'..','app','index.html'),encoding='utf8').read()
E0=json.loads(re.search(r'const E0=(\[\[.*?\]\]);',html).group(1));W0=json.loads(re.search(r'const W0=(\[\[.*?\]\]);',html).group(1))
def interp(P,x):
    if x<=P[0][0]:return P[0][1]
    for a,b in zip(P,P[1:]):
        if x<=b[0]:return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
    return P[-1][1]
def nearCH(P):
    n=0
    for x,z in P:
        if 1492<x<13650 and (abs(z-interp(E0,x))<16 or abs(z-interp(W0,x))<16): n+=1
    return n/len(P)>.5
def enc(P):
    R2=[(round(p[0]),round(p[1])) for p in P];o=[R2[0][0],R2[0][1]]
    for a,b in zip(R2,R2[1:]):o+=[b[0]-a[0],b[1]-a[1]]
    return ','.join(map(str,o))
W={'M':13,'T':11.5,'L':6.5,'p':10,'l':6.5,'s':8.5,'t':7.5,'u':6.5,'r':6,'v':4.2}
roads=[];bridges=[];labels={};snames=[];sidx={}
def sn(n):
    if not n: return ''
    if n not in sidx: sidx[n]=len(snames);snames.append(n)
    return sidx[n]
for r in R:
    if r['n']=='Lagos Coastal Highway' or nearCH(r['P']): continue
    w=W.get(r['k'],6)
    if r['lanes'].isdigit(): w=max(w if not r['one'] else 0, int(r['lanes'])*3.4+1)
    if not r['one'] and r['k'] in 'pst': w*=1.25
    L=r['L'].length
    if r['br'] and L>70 and r['k'] in 'MTLplst': bridges.append((r,w));continue
    roads.append(f"{r['k']};{round(w,1)};{sn(r['n']) if r['k'] in 'MTLplstu' else ''};{enc(r['P'])}")
    if r['n'] and r['k'] in 'MTpst' and L>150:
        if r['n'] not in labels or labels[r['n']][0]<L:
            m=r['L'].interpolate(.5,normalized=True);labels[r['n']]=(L,round(m.x),round(m.y))
# merge bridge chains (same name, end->start)
br=[];used=set()
for i,(r,w) in enumerate(bridges):
    if i in used: continue
    P=list(r['P']);used.add(i);grew=True
    while grew:
        grew=False
        for j,(r2,w2) in enumerate(bridges):
            if j in used: continue
            if Point(r2['P'][0]).distance(Point(P[-1]))<3: P+=r2['P'][1:];used.add(j);grew=True
            elif Point(r2['P'][-1]).distance(Point(P[0]))<3: P=r2['P'][:-1]+P;used.add(j);grew=True
    br.append(f"{round(w,1)};{r['n']};{enc(P)}")
print('roads',len(roads),'bridges',len(br),[b.split(';')[1] for b in br][:30])
# buildings
def h01(s):return int(hashlib.md5(s.encode()).hexdigest()[:8],16)/2**32
OVR={'Eko Hotel':52,'Eko Signature':80,'Civic Towers':95,'Eko Tower II':62,'Eko Suites':40,'Kings Tower':70,'4 Bourdillon':110,'Black Pearl Tower':90,'Champagne Pearl Tower':105,'TM High Gardens':100,'Independence House':85,'NCR':60,'Ecobank Tower':50,'Seattle Residences':40,'Maroko Bayshore Suites':32,'TCA Gallery':50,'Nike Art Gallery':22,'CBC Towers':32,'Carven Arena':18,'Eko-Atlantic Sales Office':10,'Lennox Mall':16,'The Dome':24}
bl=[];names=[];tolls=[]
for f in D['bld'].split('|'):
    if not f:continue
    c,lv,nm,co=f.split(';');a=list(map(float,co.split(',')));P=[(a[0],a[1])]
    for i in range(2,len(a),2):P.append((P[-1][0]+a[i],P[-1][1]+a[i+1]))
    if len(P)<3:continue
    A=abs(Polygon(P).area) if len(P)>2 else 0
    if A<12:continue
    cx=sum(p[0] for p in P)/len(P);cz=sum(p[1] for p in P)/len(P)
    u=h01(co[:40])
    VI=cx<3300 and -2050<cz<900;IK=cz<-2050 and cx<4200
    if nm in OVR: h=OVR[nm]
    elif lv: h=float(lv)*3.4+1
    elif c=='h': h=6.5+(3.3 if u<.35 else 0)+(3.3 if u<.08 else 0)
    elif c=='a': h=10+u*10
    elif c=='c': h=(12+u*10) if A>2500 else 8+u*7
    elif c=='i': h=7+u*4
    elif c=='r': h=11+u*4
    elif c=='s': h=7+u*5
    elif c=='g': h=3.2
    else:
        if A<120: h=3.5+u*3.5
        elif A<400: h=6.5+u*4
        elif A<1500: h=(9+u*9) if not VI else 10+u*22
        else: h=(12+u*10) if not VI else 14+u*36
        if (VI or IK) and A>350 and u>.82: h*=1.8
    h=min(h,140)
    if nm and 'Toll' in nm: tolls.append(f"{nm};{enc(P)}");continue
    nid=''
    if nm and not re.fullmatch(r'[\d/ A-Z]{0,8}',nm): names.append(nm);nid=len(names)-1
    bl.append(f"{c}{round(h)};{nid};{enc(P)}")
print('buildings',len(bl))
areas=[]
for f in D['areas'].split('|'):
    if not f:continue
    cat,nm,co=f.split(';')
    if cat in ('pitch','park','grass','recreation_ground','golf_course','garden','cemetery','wood','scrub','grassland','meadow','forest','stadium','construction','brownfield'):
        if len(co.split(','))>=8: areas.append(cat[0:3]+';'+co)
print('areas',len(areas))
# poi labels
KEEP={'hotel':1,'mall':1,'cinema':1,'marketplace':1,'museum':1,'gallery':1,'stadium':1,'park':1,'university':1,'events_venue':1,'hospital':2,'place_of_worship':2,'ferry_terminal':2,'fuel':3,'supermarket':2,'retail':1,'commercial':2,'golf_course':1,'marina':2,'sports_centre':2,'recreation_ground':1,'courthouse':2,'college':2,'school':3,'bus_station':2,'town':0,'suburb':0,'island':0,'nightclub':3,'construction':2}
poi=[];seen=[]
for f in D['poi'].split('|'):
    if not f:continue
    cat,nm,xz=f.split(';')
    if cat not in KEEP or not nm or len(nm)<3: continue
    x,z=map(int,xz.split(','))
    if any(abs(x-a)<120 and abs(z-b)<120 and (n.lower()[:6]==nm.lower()[:6]) for a,b,n in seen):continue
    seen.append((x,z,nm))
    if cat=='construction': nm=nm+' (u/c)'
    poi.append([nm,KEEP[cat],cat,x,z])
lab=[[n,v[1],v[2]] for n,v in labels.items()]
print('poi',len(poi),'street labels',len(lab))
RT=json.load(open(os.path.join(BUILD,'routes_raw.json')))
def smooth(P):
    out=[P[0]]
    L=LineString(P);n=int(L.length/6)
    return [ (round(L.interpolate(i*L.length/n).x,1),round(L.interpolate(i*L.length/n).y,1)) for i in range(n+1)]
rts={k:enc(smooth(v)) for k,v in RT.items()}
out="window.WORLD="+json.dumps(dict(roads='|'.join(roads),snames=snames,tolls=tolls,bridges='|'.join(br),bld='|'.join(bl),bnames=names,poi=poi,streets=lab,routes=rts),separators=(',',':'))+";"
open(os.path.join(BUILD,'world.js'),'w').write(out);print('world.js',len(out))
