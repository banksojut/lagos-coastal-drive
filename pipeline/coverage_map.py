"""Map of every drivable street, with adverts, tolls and landmarks. Usage: python3 pipeline/coverage_map.py out.png (needs pipeline/build/kit.pkl)"""
import sys,json,pickle,cairocffi as C
from pathlib import Path
R=Path(__file__).resolve().parent.parent;sys.path.insert(0,str(R/'pipeline'));K=pickle.load(open(R/'pipeline/build/kit.pkl','rb'));J=json.JSONDecoder()
t=(R/'app/billboard-registry.js').read_text();B,_=J.raw_decode(t[t.index('['):]);T=json.loads((R/'data/tolls.json').read_text());L=json.loads((R/'data/landmarks.json').read_text())
X0,Z0,X1,Z1,s=-4300,-5750,15000,650,.2;W,H=int((X1-X0)*s),int((Z1-Z0)*s);S=C.ImageSurface(C.FORMAT_RGB24,W,H+90);g=C.Context(S);g.set_source_rgb(.965,.96,.94);g.paint();g.save();g.scale(s,s);g.translate(-X0,-Z0);g.set_line_cap(1)
for r in sorted(K['R'],key=lambda r:r['k'] in 'MTp'):
    if r['k']=='v':continue
    g.move_to(*r['P'][0]);[g.line_to(*p) for p in r['P'][1:]];m=r['k'] in 'MTLpl';g.set_source_rgb(*((.16,.40,.70) if r['deck'] else (.12,.14,.16) if m else (.55,.57,.58)));g.set_line_width(24 if m else 9);g.stroke()
g.restore();q=lambda x,z:((x-X0)*s,(z-Z0)*s);g.select_font_face('DejaVu Sans',0,1)
def dot(x,z,c,rad,txt,size=13,dx=7,dy=-6):
    a,b=q(x,z);g.arc(a,b,rad,0,7);g.set_source_rgb(*c);g.fill();g.set_font_size(size);g.move_to(a+dx,b+dy);g.text_path(txt);g.set_source_rgb(1,1,1);g.set_line_width(3);g.stroke_preserve();g.set_source_rgb(*c);g.fill()
for l in L:dot(l[3],l[4],(.13,.5,.28),3.2,l[0],9,4,-3)
for b in B:dot(b['x'],b['z'],(.51,.27,.56),5,'+'.join(b['refs']))
for t in T:dot(t['x'],t['z'],(.8,.2,.12),8,t['id'],17,10,20)
x=20
for c,n in(((.12,.14,.16),'main roads'),((.55,.57,.58),'streets'),((.16,.40,.70),'decks and ramps'),((.51,.27,.56),'advertising structure'),((.8,.2,.12),'toll plaza'),((.13,.5,.28),'landmark')):
    g.set_source_rgb(*c);g.rectangle(x,H+30,26,14);g.fill();g.set_font_size(17);g.set_source_rgb(.1,.1,.1);g.move_to(x+34,H+43);g.show_text(n);x+=g.text_extents(n)[4]+80
g.set_font_size(14);g.move_to(20,H+74);g.show_text('Drive Lagos 0.8.0. Bonny Camp to Chevron, Lagos Island, Ikoyi and Lekki Phase 1. Map data © OpenStreetMap contributors, ODbL. Not for navigation.');S.write_to_png(sys.argv[1])
