import sys
from PIL import Image
ims = [Image.open(f'{sys.argv[1]}/t{i}.jpg').resize((720, 1280), Image.LANCZOS) for i in range(3)]
out = Image.new('RGB', (720 * 3 + 16, 1280), (8, 8, 12))
for i, im in enumerate(ims): out.paste(im, (i * 728, 0))
out.save(sys.argv[2], quality=92)
