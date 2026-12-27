"""Runs the whole Lagos Island and road build in order. Usage: python3 pipeline/island_all.py [--skip-roads]"""
import subprocess,sys,json
from pathlib import Path
R=Path(__file__).resolve().parent.parent;run=lambda f:subprocess.run([sys.executable,f'pipeline/{f}.py'],cwd=R,check=True)
j=lambda n:json.loads((R/f'data/{n}.json').read_text())
if '--skip-roads' not in sys.argv:run('roadkit')
for f in('island_water','island_extras','island_buildings','placements','island_drives'):run(f)
w=lambda f,h,v:(R/f'app/{f}').write_text(h+json.dumps(v,separators=(',',':'),ensure_ascii=False)+';\n')
w('tolls-data.js','// Generated from data/tolls.json. x east, z south; yaw looks towards traffic arriving from the west (T02: from Lekki).\nwindow.TOLLS=',j('tolls'))
V=j('viewpoints');LM=[l[:10]+[[V[l[0]][k] for k in('x','z','angle')]] if V.get(l[0]) else l[:10] for l in j('landmarks')]
w('landmarks.js','// Generated from data/landmarks.json. Checked 27 December 2026.\nwindow.LANDMARKS=',LM)
run('registers')
