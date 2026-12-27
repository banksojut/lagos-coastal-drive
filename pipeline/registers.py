"""Completes the two registers supplied with the brief from the game's own data: records/Advertising-and-tolls.csv and records/Landmarks.csv."""
import csv,json,math
from pathlib import Path
R=Path(__file__).resolve().parent.parent;J=json.JSONDecoder()
t=(R/'app/billboard-registry.js').read_text();B,_=J.raw_decode(t[t.index('['):]);T=json.loads((R/'data/tolls.json').read_text());L={l[0]:l for l in json.loads((R/'data/landmarks.json').read_text())}
ll=lambda x,z:(6.4234-z/110574,3.4140+x/110622)
pos=lambda x,z:'x %.1f z %.1f (%.6f, %.6f)'%(x,z,*ll(x,z))
UN='metres east/south of 6.4234N 3.4140E; lat, long in brackets'
MERGED={'B14':'B13','B15':'B16','B22':'B21'}
rd=lambda f:list(csv.DictReader(open(R/'records/brief'/f if (R/'records/brief'/f).exists() else R/'records'/f,encoding='utf-8-sig')))
def wr(f,rows):
    with open(R/'records'/f,'w',newline='',encoding='utf-8-sig') as o:
        w=csv.DictWriter(o,rows[0].keys(),lineterminator='\n');w.writeheader();w.writerows(rows)
A=rd('Advertising-and-tolls.csv')
for r in A:
    i=r['id']
    if i[0]=='B':
        b=next(b for b in B if i in b['refs']);n=b['note']+' Size basis: '+b['sizeBasis']+'.'
        r['status']='merged' if i in MERGED else 'pending' if i=='B18' else 'estimated' if b['confidence']=='low' else 'placed'
        if i in MERGED:n=f'Same structure as {MERGED[i]}. '+n
        if i=='B18':n='Named board not located. '+n
        r.update(physical_id=b['id'],evidence_url=b['evidence'],evidence_date=b['date'],position=pos(b['x'],b['z']),units=UN,yaw_deg=' / '.join(str(round((math.degrees(b['yaw'])+f['yaw'])%360)) for f in b['faces']),dimensions_m=' / '.join(f"{f['w']}x{f['h']}" for f in b['faces']),clearance_m=b['clear'],road_side=b.get('side',''),confidence=b['confidence'],notes=n)
    else:
        q=next(q for q in T if q['id']==i);k={'T01':('placed','https://autojosh.com/','2019','medium','22 toll points reported in 2019; another report gives 8 per side. Lanes 1 and 22 shown closed as an illustration.'),
         'T02':('estimated','https://www.openstreetmap.org/','2026-12','medium','Position mapped. Lane count read from dashcam footage. Lanes 1 and 8 shown closed as an illustration.'),
         'T03':('estimated','https://www.openstreetmap.org/','2026-12','medium','Position mapped. Lane count read from a 2024 aerial. Lanes 1 and 20 shown closed as an illustration.')}[i]
        r.update(status=k[0],physical_id=i,evidence_url=k[1],evidence_date=k[2],position=pos(q['x'],q['z']),units=UN,yaw_deg=round(math.degrees(q['yaw'])%360),dimensions_m=f"{q['lanes']} lanes x {q['pitch']} m; roof {q['height']} m high, {q['depth']} m deep (estimated)",clearance_m=round(q['height']-.78,2),road_side='across both carriageways',confidence=k[3],notes=k[4]+' Passage is free in the game.')
wr('Advertising-and-tolls.csv',A)
W={'L02':'Shown half finished. Paving state follows a November 2026 report.','L05':'Exact footprint and frontage estimated.','L06':'Roof and wall form simplified; exact footprint estimated.','L08':'Exact footprint estimated.','L09':'Exact footprint estimated.','L10':'Gate orientation inferred.','L11':'Layout estimated.','L12':'Only the mapped outline is shown. Present condition not confirmed.','L14':'Mast height above 160.3 m estimated. Position follows the mapped tower.','L15':'Station form partly estimated. Stairs and concourse simplified; footbridges not modelled.','L16':'Stops mapped. Bays and shelters indicative.','L19':'Jetty position from map; landing in use not confirmed.','L21':'Tower footprint and facade estimated.','L22':'Shown as a concrete frame under reconstruction, from an undated photo. Present stage not confirmed.','L26':'Footprint and restored frontage estimated.','L28':'Footprint and facade detail estimated.','L29':'16 illustrative Afro-Brazilian fronts. Not a survey of surviving houses.','L31':'Stalls and handcarts are illustrative.','L34':'Main frontage estimated.','L35':'Modelled with pinnacles. References do not show twin towers.'}
M=rd('Landmarks.csv')
for r in M:
    l=L[r['id']];la,lo=ll(l[3],l[4]);S=l[8]
    r.update(status=l[9],map_reference=f'https://www.openstreetmap.org/#map=19/{la:.5f}/{lo:.5f}',street_view_source='Not used: no Street View capture was available' ,capture_date='not available',historical_source=' '.join(S),guide_copy=(l[5]+'. ' if l[5] else '')+l[6]+' '+l[7],qa=(W.get(r['id'],'')+' Legal viewpoint and drive-past tested in software 27 Dec 2026.').strip())
wr('Landmarks.csv',M)
from collections import Counter
print('advertising',Counter(r['status'] for r in A if r['id'][0]=='B'),'tolls',Counter(r['status'] for r in A if r['id'][0]=='T'),'landmarks',Counter(r['status'] for r in M))
print('structures',len(B),'faces',sum(len(b['faces']) for b in B))
