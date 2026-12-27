# python3 tools/diff.py A B : compares test-output/A-*.png with B-*.png
import sys,glob,re,numpy as np
from PIL import Image
a,b=sys.argv[1:3]
for f in sorted(glob.glob(f'test-output/{a}-*.png'),key=lambda s:int(re.findall(r'(\d+).png',s)[0])):
    k=f.rsplit('-',1)[1];A=np.asarray(Image.open(f).convert('RGB')).astype(int);B=np.asarray(Image.open(f'test-output/{b}-{k}').convert('RGB')).astype(int)
    d=np.abs(A-B).max(2);print(k,'mean',round(d.mean(),3),'px>12:',round((d>12).mean()*100,3),'%','px>40:',round((d>40).mean()*100,3),'%')
    Image.fromarray(np.clip(d*4,0,255).astype('uint8')).save(f'test-output/diff-{k}')
