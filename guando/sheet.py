import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
d, out = sys.argv[1], sys.argv[2]
ts = [float(x) for x in sys.argv[3].split(',')]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 4
w, h = 432, 768
rows = (len(ts) + cols - 1) // cols
im = Image.new('RGB', (cols * w, rows * h), 'black')
dr = ImageDraw.Draw(im)
for i, t in enumerate(ts):
    s = str(int(t)) if t == int(t) else str(t)
    a = Image.open(f'{d}/t{s}.jpg').resize((w, h), Image.LANCZOS)
    im.paste(a, ((i % cols) * w, (i // cols) * h))
    dr.rectangle([(i % cols) * w, (i // cols) * h, (i % cols) * w + 70, (i // cols) * h + 24], fill='black')
    dr.text(((i % cols) * w + 6, (i // cols) * h + 6), f't={s}', fill='white')
im.save(out, quality=88)
