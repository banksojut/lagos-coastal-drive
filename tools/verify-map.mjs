// PNG encoders can choose different compression for identical pixels.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
execFileSync('python3',['-c',`
from PIL import Image
from pathlib import Path
def pixels(p):
    with Image.open(p) as im:
        return im.size, im.convert("RGBA").tobytes()
for name,read in [("world.js",Path.read_bytes),("water.png",pixels)]:
    if read(Path("app")/name)!=read(Path("pipeline/build")/name):
        raise SystemExit("Different "+name)
    print("Match", name)
`],{cwd:fileURLToPath(new URL('../',import.meta.url)),stdio:'inherit'});
