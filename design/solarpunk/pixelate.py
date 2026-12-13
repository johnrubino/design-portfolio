"""Turn a painted icon into pixel art: 24x24 grid, small palette, hard edges."""
import sys
from PIL import Image
src, out, grid = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src).convert('RGBA')
bbox = im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()
im = im.crop(bbox)
side = max(im.size); pad = Image.new('RGBA', (side, side)); pad.alpha_composite(im, ((side - im.width) // 2, side - im.height))
small = pad.resize((grid, grid), Image.BOX)
alpha = small.getchannel('A').point(lambda a: 255 if a > 110 else 0)
rgb = Image.new('RGB', small.size, (255, 255, 255)); rgb.paste(small.convert('RGB'), mask=small.getchannel('A'))
q = rgb.quantize(colors=14, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
px = q.convert('RGBA'); px.putalpha(alpha)
px.resize((grid * 4, grid * 4), Image.NEAREST).save(out)
