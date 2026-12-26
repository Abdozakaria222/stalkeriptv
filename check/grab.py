import sys
from PIL import ImageGrab
ImageGrab.grab(all_screens=False).save(sys.argv[1])
