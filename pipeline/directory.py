from pathlib import Path
import json,collections,math,csv
from shapely.geometry import LineString,Point
base=Path(__file__).resolve().parents[1]
out=base/'data/processed'
items=json.load(open(out/'island-places.json'))
tours=json.load(open(base/'pipeline/tours.json'))
routes=[LineString(p) for _,p in tours['routes']]
for i in items:
 p=Point(i['x'],i['z']);d,k=min((a.distance(p),k) for k,a in enumerate(routes))
 if d<155:
  i.update(tour=k+12,offset=round(routes[k].project(p)),gap=round(d))
 i['status']='OSM listing'
 if 'Forte' in i['name']:i['status']='Legacy name • check operator'
def add(area,cat,name,detail,url):
 items.append(dict(name=name,area=area,cat=cat,detail=detail,source='https://'+url,status='Directory only'))
I='Ikoyi';L='Lekki Phase 1';U='Utilities';H='Health';B='Banks & ATMs';E='Police & fire'
for area,location in [(I,'Alagbon Close • Passport Office'),(I,'Parkview Estate gate • shuttle bus garage'),(L,'Plot 96, Block 78–80, Admiralty Way')]:
 add(area,U,'EKEDC · Electricity service',location,'ekedp.com/experience-center')
for area,location in [(L,'26 Admiralty Way'),(I,'MTN Plaza, 1 Awolowo Road, Falomo')]:
 add(area,U,'MTN service centre',location,'www.mtn.ng/store-provinces/lagos/')
for area,location in [(L,'10 Admiralty Road'),(I,'80 Awolowo Road')]:
 add(area,B,'Access Bank',location,'www.accessbankplc.com/access/media/Media-PDF-Attachment/PROPOSED-BRANCHES-FOR-3PM-CLOSURE_1.pdf')
add(L,B,'GTBank','1 Admiralty Way','playcentre.gtbank.com/')
add(L,B,'UBA · Card services','80A Lekki Admiralty','www.ubagroup.com/nigeria/personal-banking/cards/debit-cards/')
add(L,H,'Evercare Hospital Lekki','1 Admiralty Way','www.evercare.ng/customer-support')
add(I,H,'Evercare Clinic · Banana Island','Adunola House, Plot L2, 401 Close','www.evercare.ng/customer-support')
add(I,H,'Iwosan Lagoon Hospital','17B Bourdillon Road','www.lagoonhospitals.com/our-facilities/')
add(I,'Fuel','TotalEnergies','Awolowo Road • operator mention, 2024','services.totalenergies.ng/news/totalenergies-celebrates-customers-africa-customer-week')
add(L,'Landmarks','Lekki Phase 1 Residents Association','18 Admiralty Way','www.lekkiphase1.org/contact')
add(L,E,'Oba Oniru–Lekki Fire Station','Nearby • Oniru • Lagos State listing','lagosstate.gov.ng/news/all/view/697345dd88319a643b774c1d')
add(L,E,'Maroko Police Station','Nearby • first roundabout • landmark reference','ekopowerlimited.com/customer-service/payment-centres')
add(I,U,'LAWMA · Street Waste Company','Ikoyi–Obalende recycling • 159, opposite Court of Appeal','lawma.gov.ng/recycling/')
for cat,name,detail,url in [(U,'Lagos Water Corporation','Water supply • customer service','lagoswater.org/?page_id=120'),(U,'LAWMA','Waste management • recycling directory','lawma.gov.ng/recycling/'),(E,'Lagos emergency services','Police, ambulance and fire • 112 or 767','lagosstate.gov.ng/services/disasters_emergencies/')]:
 add('Citywide',cat,name,detail,url)
for i in items:
 i['chain']=any(k in i['name'].casefold() for k in ['kfc','chicken republic','domino','kilimanjaro','cold stone','tantaliz','the place','pizza hut','healthplus','spar ','sweet sensation','eric kayser','filmhouse','shoprite','burger king','pinkberry','hartley','johnny rockets'])
items.sort(key=lambda i:i['name'].lower())
with open(out/'directory.csv','w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['Area (approx.)','Category','Listing','Details','Evidence','Latitude','Longitude','Tour nearby','Source','Checked'])
 for i in items:w.writerow([i['area'],i['cat'],i['name'],i['detail'],i['status'],round(6.4234-i['z']/110574,6) if 'z'in i else '',round(3.414+i['x']/110621,6) if 'x'in i else '',tours['routes'][i['tour']-12][0] if 'tour'in i else '',i['source'],'2026-12-26'])
(base/'app/districts.js').write_text('window.ISLAND='+json.dumps(dict(**tours,places=items),separators=(',',':')).replace('</','<\\/')+';')
print(len(items),sum('tour'in i for i in items),sum(i['chain'] for i in items),collections.Counter(i['area'] for i in items))
