"""Contact sheet of render stills: python promo/_reel/sheet.py out/promo/r1-240-en  -> out/promo/r1-240-en-sheet.png"""
import glob, re, sys
from PIL import Image
stem = sys.argv[1]
files = sorted(glob.glob(stem + "-t*.png"), key=lambda f: float(re.search(r"-t([\d.]+)\.png$", f)[1]))
ims = [Image.open(f).resize((270, 480)) for f in files]
sheet = Image.new("RGB", (270 * len(ims) + 6 * (len(ims) - 1), 480), "white")
for i, im in enumerate(ims):
    sheet.paste(im, (i * 276, 0))
sheet.save(stem + "-sheet.png")
print(stem + "-sheet.png", [re.search(r"-t([\d.]+)\.png$", f)[1] for f in files])
