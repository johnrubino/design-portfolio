"""Build the page's 3D icons from 3dicons "Color" renders (multi-colour, dynamic
angle) as 96px WebP files.

Icons keep their own colours (the case-study file icon is nudged slightly
toward the FoWA coral; a hue shift moves every colour in the icon together,
so its shading and highlights stay intact).

Usage: python3 icons3d.py <source-color dir> <beta/src/assets/3d dir>
"""
import sys
import numpy as np
from PIL import Image

src_dir, out_dir = sys.argv[1:3]


def hue_shift(im, degrees):
    if not degrees:
        return im
    a = im.getchannel('A')
    hsv = np.array(im.convert('RGB').convert('HSV')).astype(np.int16)
    hsv[..., 0] = (hsv[..., 0] + round(degrees / 360 * 256)) % 256
    out = Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')
    out.putalpha(a)
    return out


def build(name, out, shift=0, size=96):
    im = Image.open(f'{src_dir}/{name}.png').convert('RGBA').resize((size, size), Image.LANCZOS)
    hue_shift(im, shift).save(f'{out_dir}/{out}.webp', 'WEBP', quality=88, method=6)


JOBS = [
    ('file-text', 'file-text-fowa', 8),     # case study (red-orange, toward the FoWA coral)
    ('lab', 'lab-labs', 0),                 # Labs
    ('notebook', 'notebook-write', 0),      # Writing / Design Thinker
    ('boy', 'boy-base', 0),                 # About
    ('map-pin', 'map-pin-nav', 0),          # Home
    ('file', 'file-nav', 0),                # Resume
]
for name, out, shift in JOBS:
    build(name, out, shift)
print('ok', len(JOBS))
