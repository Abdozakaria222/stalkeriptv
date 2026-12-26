import sys, glob, os
from PIL import Image
for f in glob.glob(sys.argv[1] + '/*.png'):
    try:
        im = Image.open(f).convert('RGB'); im.thumbnail((1920, 1920)); im.save(f[:-4] + '.jpg', quality=90)
    except Exception as e:
        print(f, e)
    os.remove(f)
