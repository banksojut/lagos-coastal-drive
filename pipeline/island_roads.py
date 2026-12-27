"""Lagos Island extension: merges the 27 Dec 2026 OpenStreetMap pull (ODbL) with the original extract,
uses true roundabout outlines for the whole map, and works out continuous heights for stacked decks."""
import shapely,shapely.ops,json,math,os,collections,heapq
from shapely.geometry import LineString,Point,Polygon,box
from shapely import STRtree
from shapely.ops import unary_union
HERE=os.path.dirname(os.path.abspath(__file__));I=json.load(open(os.path.join(HERE,'..','data','raw','lagos_island_osm.json')))
NI=json.load(open(os.path.join(HERE,'..','data','raw','north_ikoyi_osm.json')))      # streets the first extract cut off
def dec(c):
    c=list(map(int,c.split(',')));P=[(c[0]/2,c[1]/2)]
    for i in range(2,len(c),2):P.append((P[-1][0]+c[i]/2,P[-1][1]+c[i+1]/2))
    return P
WESTD=lambda P:sum(x<150 and z<-1150 for x,z in P)>len(P)/2      # stacked decks handled here; east of this the original bridges stay
def merge(SRC):
    new=[]
    for f in I['roads'].split('|')+NI['roads'].split('|'):
        k,n,one,b,lanes,lay,ring,c=f.split(';')
        if k=='x':continue
        P=dec(c)
        if ring or len(P)<2 or P[0]==P[-1] and k!='v':continue
        if one=='2':P=P[::-1]
        if LineString(P).length<1:continue
        new.append(dict(k=k,n=n,one=bool(one),br=b=='b',lanes=lanes,P=P,L=LineString(P),lay=int(lay or 0) if (lay or '0').lstrip('-').isdigit() else 0))
    ni=new[-len(NI['roads'].split('|')):];cover=unary_union([r['L'].buffer(3.2) for r in ni])
    new=[r for r in new if any(r is q for q in ni) or r['L'].intersection(cover).length<.7*r['L'].length]
    t=STRtree([r['L'] for r in new]);keep=[];drop=0
    for r in SRC.R:
        if r['L'].intersection(cover).length>.7*r['L'].length:drop+=1;continue
        if min(p[0] for p in r['P'])<-1650:
            u=unary_union([new[j]['L'].buffer(3.2) for j in t.query(r['L'],predicate='dwithin',distance=3)])
            if not u.is_empty and r['L'].intersection(u).length>.7*r['L'].length:drop+=1;continue
        keep.append(r)
    # the same OSM node was rounded to 1 m in one pull and .5 m in the other
    old=[p for r in keep for p in r['P'] if p[0]<-900 or p[1]<-3000 and p[0]>300];tp=STRtree([Point(p) for p in old]) if old else None;m=0
    for r in new:
        for i,p in enumerate(r['P']):
            j=tp.query_nearest(Point(p),max_distance=1.25)
            if len(j):r['P'][i]=old[int(j[0])];m+=1
        r['P']=[p for i,p in enumerate(r['P']) if not i or p!=r['P'][i-1]]
        if len(r['P'])>1:r['L']=LineString(r['P']);keep.append(r)
    SRC.R[:]=keep;print('island roads',len(new),'replaced',drop,'shared nodes',m)
    rings=[]
    for f in I['rings'].split('|'):
        k,n,lanes,c=f.split(';');P=dec(c)
        if P[0]!=P[-1] or len(P)<5:continue
        rings.append((k,n or RN.get(tuple(round(q/20) for q in P[0]),''),P,lanes))
    return rings
RN={}
def snap_rings(SRC,rings):
    """Approach roads end on the ring in the source data; reattach the rounded ends to the true outline."""
    n=0
    for k,nm,P,_ in rings:
        P[:]=[p for i,p in enumerate(P) if not i or math.dist(p,P[i-1])>.02]
        L=LineString(P)
        for r in SRC.R:
            if r.get('ring'):continue
            for e in(0,-1):
                q=Point(r['P'][e]);d=L.distance(q)
                if d<2.2:
                    v=min(P,key=lambda v:math.dist(v,(q.x,q.y)))
                    if math.dist(v,(q.x,q.y))<1.6:r['P'][e]=v
                    elif min(math.dist(v,(q.x,q.y)) for v in P)>=1.6:
                        s=L.project(q);w=L.interpolate(s);w=(round(w.x,2),round(w.y,2));i=next(i for i in range(1,len(P)) if L.project(Point(P[i])) >= s or i==len(P)-1);P.insert(i,w);L=LineString(P);r['P'][e]=w
                    n+=1
            r['L']=LineString(r['P'])
    for k,nm,P,_ in rings:P[:]=[p for i,p in enumerate(P) if not i or math.dist(p,P[i-1])>.3 or i==len(P)-1]
    print('ring joints',n)
def chains(R):
    """Mark deck components and turn their approach ways into embankments with retaining walls."""
    B=[r for r in R if r['br'] and WESTD(r['P']) and r['k']!='v' and r['n']!='Awolowo Road'];nd=collections.defaultdict(list)
    for r in B:
        for p in r['P']:nd[p].append(r)
    seen=set();D=[]
    for r in B:
        if id(r) in seen:continue
        q=[r];seen.add(id(r));C=[]
        while q:
            a=q.pop();C.append(a)
            for p in a['P']:
                for b in nd[p]:
                    if id(b) not in seen:seen.add(id(b));q.append(b)
        if sum(a['L'].length for a in C)>70:D+=C
    for r in D:r['deck']=True;r['wd']=True
    allp=collections.defaultdict(list)
    for r in R:
        if r['k']=='v':continue
        for i,p in enumerate(r['P']):allp[p].append((r,i))
    G=[r for r in R if not r.get('wd') and r['k']!='v' and not r['br']];t=STRtree([g['L'] for g in G]);add=0
    for r in list(D):
        for e in(0,-1):
            p=r['P'][e];l=allp[p];o=[(a,i) for a,i in l if a is not r]
            if len(o)!=1 or o[0][0].get('wd'):continue
            g,i=o[0]
            if i not in(0,len(g['P'])-1) or g['ring'] if 'ring' in g else i not in(0,len(g['P'])-1):continue
            Q=g['P'] if i==0 else g['P'][::-1];s=0;j=1
            while j<len(Q)-1 and s+math.dist(Q[j-1],Q[j])<95 and len(allp[Q[j]])==1:s+=math.dist(Q[j-1],Q[j]);j+=1
            seg=Q[:j+1];s=LineString(seg).length
            if s>110:                                     # long straight: split it
                L=LineString(seg);w=L.interpolate(95);w=(round(w.x,2),round(w.y,2));a=[q for q in seg if L.project(Point(q))<94]+[w];rest=[w]+[q for q in Q if q not in a]
            else:a=seg;rest=Q[j:]
            La=LineString(a)
            if La.length<18:continue
            H=shapely.ops.substring(La,2,La.length-(12 if len(rest)<2 else 2)).buffer(4.5)
            if any(G[x] is not g and G[x]['L'].intersects(H) for x in t.query(H)):continue
            na=dict(g,P=a if i==0 else a[::-1],deck=True,wd=True,emb=True,br=True);na['L']=LineString(na['P'])
            if len(rest)>1:g['P']=rest if i==0 else rest[::-1];g['L']=LineString(g['P'])
            else:R.remove(g)
            R.append(na);D.append(na);add+=1
            for q in a:allp[q]=[(x,y) for x,y in allp[q] if x is not g]+[(na,na['P'].index(q))]
            for y,q in enumerate(g['P']) if len(rest)>1 else():allp[q]=[(x,z) for x,z in allp[q] if x is not g]+[(g,y)]
    print('deck ways',len(D),'embankments',add)
def heights(R,H=6.4,grade=.085,up=5.7,run=88):
    """Continuous height for every deck vertex: zero where a ramp meets a street, full height after about 80 m,
    and a further level where one deck crosses another without a shared node."""
    D=[r for r in R if r.get('wd')];gp=set()
    for r in R:
        if not r.get('wd') and r['k']!='v':gp|=set(r['P'])|set(r.get('P0',()))
    adj=collections.defaultdict(list)
    for r in D:
        for a,b in zip(r['P'],r['P'][1:]):
            l=math.dist(a,b);adj[a].append((b,l));adj[b].append((a,l))
    def spread(src):
        dist=dict(src);q=[(d,p) for p,d in src.items()];heapq.heapify(q)
        while q:
            d,p=heapq.heappop(q)
            if d>dist[p]:continue
            for b,l in adj[p]:
                if d+l<dist.get(b,1e9):dist[b]=d+l;heapq.heappush(q,(d+l,b))
        return dist
    g=spread({p:0 for p in adj if p in gp});k=.72
    def base(p):
        d=g.get(p,1e9)*grade
        return d if d<H*k else H*k+H*(1-k)*(1-math.exp(-(d-H*k)/(H*(1-k))))
    t=STRtree([r['L'] for r in D]);bump={};n=0;ns=set
    for i,a in enumerate(D):
        for j in t.query(a['L'],predicate='crosses'):
            b=D[int(j)]
            if int(j)<=i:continue
            x=a['L'].intersection(b['L'])
            for q in getattr(x,'geoms',[x]):
                if q.geom_type!='Point':continue
                pa=min(a['P'],key=lambda v:math.dist(v,(q.x,q.y)));pb=min(b['P'],key=lambda v:math.dist(v,(q.x,q.y)))
                if pa==pb:continue
                w=max((a,pa),(b,pb),key=lambda z:(round(g.get(z[1],1e9)/25),z[0]['L'].length))
                src={v:math.dist(v,(q.x,q.y)) for v in w[0]['P'] if math.dist(v,(q.x,q.y))<14};n+=1
                for v,d in spread(src).items():
                    c=min(1,max(0,(d-9)/run));f=1-c*c*(3-2*c)
                    if f>0:bump[v]=max(bump.get(v,0),f)
    print('deck over deck',n)
    y={p:0 if p in gp else round(base(p)+up*bump.get(p,0),2) for p in adj}
    return y
def rails(D,Y):
    """Parapets follow each deck edge except where another deck joins at the same height."""
    t=STRtree([r['L'] for r in D]);out=[]
    yat=lambda r,q:(lambda s:_ip(r,s))(r['L'].project(q))
    for r in D:
        for sd in(1,-1):
            o=r['L'].offset_curve(sd*(r['w']/2-.12))
            if o.is_empty:continue
            cut=[]
            for j in t.query(o,predicate='dwithin',distance=12):
                b=D[int(j)]
                if b is r:continue
                x=o.intersection(b['L'].buffer(b['w']/2-.05,cap_style='round'))
                if x.is_empty:continue
                c=x.representative_point() if x.geom_type!='Point' else x
                if abs(yat(r,c)-yat(b,c))<1.7:cut.append(b['L'].buffer(b['w']/2+.05))
            if cut:o=o.difference(unary_union(cut))
            for l in getattr(o,'geoms',[o]):
                if l.geom_type=='LineString' and l.length>2:
                    c=list(l.simplify(.08).segmentize(14).coords);out.append((1 if r.get('emb') else 0,c,[yat(r,Point(p)) for p in c]))
    return out
def _ip(r,s):
    P=r['P'];S=r.get('_s')
    if not S:
        S=[0]
        for a,b in zip(P,P[1:]):S.append(S[-1]+math.dist(a,b))
        r['_s']=S
    import bisect
    i=min(len(S)-1,max(1,bisect.bisect_left(S,s)));f=(s-S[i-1])/((S[i]-S[i-1]) or 1);f=max(0,min(1,f));return r['Y'][i-1]+(r['Y'][i]-r['Y'][i-1])*f
at_y=_ip
