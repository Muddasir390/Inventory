"""Generates the Inventory Pro launcher icons. Run: python3 scripts/make_icons.py"""
from PIL import Image, ImageDraw
import os

RES = 'android/app/src/main/res'
G1, G2 = (30, 58, 138), (59, 130, 246)
TOP, LEFT, RIGHT, AMBER = (255, 255, 255), (219, 234, 254), (147, 197, 253), (253, 230, 138)

def gradient(n):
    img = Image.new('RGB', (n, n))
    px = img.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * (n - 1))
            px[x, y] = tuple(int(G1[i] + (G2[i] - G1[i]) * t) for i in range(3))
    return img

def cube_layer(n, scale):
    """Transparent n x n layer with the box centred, `scale` = fraction of canvas used."""
    S = 4
    big = n * S
    im = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = big * scale / 64.0          # cube spans 64 units (x 22..78 -> 56, y 18..82 -> 64)
    ox, oy = big / 2 - 50 * k, big / 2 - 50 * k
    P = lambda x, y: (ox + x * k, oy + y * k)
    d.polygon([P(50, 18), P(78, 34), P(50, 50), P(22, 34)], fill=TOP)
    d.polygon([P(22, 34), P(50, 50), P(50, 82), P(22, 66)], fill=LEFT)
    d.polygon([P(50, 50), P(78, 34), P(78, 66), P(50, 82)], fill=RIGHT)
    # amber sparkle
    cx, cy, r = 80, 20, 8
    d.polygon([P(cx, cy - r), P(cx + r * .3, cy - r * .3), P(cx + r, cy), P(cx + r * .3, cy + r * .3),
               P(cx, cy + r), P(cx - r * .3, cy + r * .3), P(cx - r, cy), P(cx - r * .3, cy - r * .3)], fill=AMBER)
    return im.resize((n, n), Image.LANCZOS)

def rounded_mask(n, radius_frac, circle=False):
    S = 4
    m = Image.new('L', (n * S, n * S), 0)
    d = ImageDraw.Draw(m)
    if circle:
        d.ellipse((0, 0, n * S - 1, n * S - 1), fill=255)
    else:
        d.rounded_rectangle((0, 0, n * S - 1, n * S - 1), radius=int(n * S * radius_frac), fill=255)
    return m.resize((n, n), Image.LANCZOS)

def legacy(n, circle):
    bg = gradient(n).convert('RGBA')
    bg.alpha_composite(cube_layer(n, 0.62))
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    out.paste(bg, (0, 0), rounded_mask(n, 0.22, circle))
    return out

dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for name, f in dens.items():
    d = f'{RES}/mipmap-{name}'
    os.makedirs(d, exist_ok=True)
    legacy(int(48 * f), False).save(f'{d}/ic_launcher.png')
    legacy(int(48 * f), True).save(f'{d}/ic_launcher_round.png')
    cube_layer(int(108 * f), 0.40).save(f'{d}/ic_launcher_foreground.png')   # adaptive: stay in safe zone

os.makedirs(f'{RES}/mipmap-anydpi-v26', exist_ok=True)
adaptive = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
    <monochrome android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
'''
for n in ('ic_launcher', 'ic_launcher_round'):
    open(f'{RES}/mipmap-anydpi-v26/{n}.xml', 'w').write(adaptive)
open(f'{RES}/drawable/ic_launcher_background.xml', 'w').write('''<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:angle="315" android:startColor="#1E3A8A" android:endColor="#3B82F6" />
</shape>
''')
legacy(1024, False).save('assets/logo.png')
print('done')
