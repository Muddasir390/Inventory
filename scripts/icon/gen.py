import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from geom import *
from PIL import Image, ImageDraw

ROOT = sys.argv[1]
RES = f"{ROOT}/android/app/src/main/res"
A = 'xmlns:android="http://schemas.android.com/apk/res/android"'
AAPT = 'xmlns:aapt="http://schemas.android.com/aapt"'

def alpha_hex(a): return f"{round(a*255):02X}"
def argb(hex6, a=1.0): return "#" + alpha_hex(a) + hex6[1:]

def cube_paths(mono=False):
    """VectorDrawable <path>s for shadow, faces, tape and barcode."""
    out = []
    if not mono:
        cx, cy, rx, ry = SHADOW
        out.append(f'<path android:fillColor="{argb(C["shadow"], C["shadowAlpha"])}" '
                   f'android:pathData="M{cx-rx:.2f},{cy:.2f} a{rx},{ry} 0 1,0 {2*rx:.2f},0 a{rx},{ry} 0 1,0 -{2*rx:.2f},0 Z"/>')
    monoA = dict(top=1.0, left=0.7, right=0.45)
    for name, pts in FACES:
        col = argb("#FFFFFF", monoA[name]) if mono else C[name]
        out.append(f'<path android:fillColor="{col}" android:pathData="{d(pts)}"/>')
    if not mono:
        out.append(f'<path android:fillColor="{C["tapeTop"]}" android:pathData="{d(TAPE_TOP)}"/>')
        out.append(f'<path android:fillColor="{C["tapeSide"]}" android:pathData="{d(TAPE_SIDE)}"/>')
        out.append(f'<path android:fillColor="{argb(C["bars"], C["barsAlpha"])}" android:pathData="{" ".join(d(b) for b in BARS)}"/>')
    return out

def spark_paths(mono=False):
    col = "#FFFFFFFF" if mono else C["spark"]
    return (f'<path android:fillColor="{col}" android:pathData="{d(SPARK1)}"/>',
            f'<path android:fillColor="{col}" android:pathData="{d(SPARK2)}"/>')

def vector(body):
    return (f'<?xml version="1.0" encoding="utf-8"?>\n<vector {A}\n    android:width="108dp" android:height="108dp"\n'
            f'    android:viewportWidth="108" android:viewportHeight="108">\n' + body + "\n</vector>\n")

def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w").write(text)

# ---- adaptive icon layers ----
s1, s2 = spark_paths()
write(f"{RES}/drawable/ic_launcher_foreground.xml", vector("    " + "\n    ".join(cube_paths() + [s1, s2])))
m1, m2 = spark_paths(True)
write(f"{RES}/drawable/ic_launcher_monochrome.xml", vector("    " + "\n    ".join(cube_paths(True) + [m1, m2])))
write(f"{RES}/drawable/ic_launcher_background.xml", f'''<?xml version="1.0" encoding="utf-8"?>
<vector {A} {AAPT}
    android:width="108dp" android:height="108dp"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:pathData="M0,0h108v108h-108z">
        <aapt:attr name="android:fillColor">
            <gradient android:type="linear" android:startX="0" android:startY="0" android:endX="108" android:endY="108"
                android:startColor="{C["bg0"]}" android:endColor="{C["bg1"]}"/>
        </aapt:attr>
    </path>
    <path android:pathData="M0,0h108v108h-108z">
        <aapt:attr name="android:fillColor">
            <gradient android:type="radial" android:centerX="54" android:centerY="50" android:gradientRadius="46"
                android:startColor="{argb(C["glow"], 0.45)}" android:endColor="{argb(C["glow"], 0.0)}"/>
        </aapt:attr>
    </path>
</vector>
''')
adaptive = f'''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon {A}>
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
'''
write(f"{RES}/mipmap-anydpi-v26/ic_launcher.xml", adaptive)
write(f"{RES}/mipmap-anydpi-v26/ic_launcher_round.xml", adaptive)

# ---- animated splash icon (Android 12+ SplashScreen API): cube pops in, then the sparkles spin in ----
cube_body = "\n            ".join(cube_paths())
write(f"{RES}/drawable/splash_icon.xml", f'''<?xml version="1.0" encoding="utf-8"?>
<!-- Animated icon for the system splash screen. Static values are the final frame (shown on Android < 12). -->
<animated-vector {A} {AAPT}>
    <aapt:attr name="android:drawable">
        <vector android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
            <group android:name="cube" android:pivotX="54" android:pivotY="57">
            {cube_body}
            </group>
            <group android:name="spark1" android:pivotX="{SPARK1[0][0]:.2f}" android:pivotY="32">
            {s1}
            </group>
            <group android:name="spark2" android:pivotX="82" android:pivotY="44.5">
            {s2}
            </group>
        </vector>
    </aapt:attr>
    <target android:name="cube">
        <aapt:attr name="android:animation">
            <set>
                <objectAnimator android:propertyName="scaleX" android:duration="520" android:valueFrom="0.55" android:valueTo="1" android:valueType="floatType" android:interpolator="@android:anim/overshoot_interpolator"/>
                <objectAnimator android:propertyName="scaleY" android:duration="520" android:valueFrom="0.55" android:valueTo="1" android:valueType="floatType" android:interpolator="@android:anim/overshoot_interpolator"/>
            </set>
        </aapt:attr>
    </target>
    <target android:name="spark1">
        <aapt:attr name="android:animation">
            <set>
                <objectAnimator android:propertyName="scaleX" android:startOffset="300" android:duration="450" android:valueFrom="0" android:valueTo="1" android:valueType="floatType" android:interpolator="@android:anim/overshoot_interpolator"/>
                <objectAnimator android:propertyName="scaleY" android:startOffset="300" android:duration="450" android:valueFrom="0" android:valueTo="1" android:valueType="floatType" android:interpolator="@android:anim/overshoot_interpolator"/>
                <objectAnimator android:propertyName="rotation" android:startOffset="300" android:duration="450" android:valueFrom="-90" android:valueTo="0" android:valueType="floatType" android:interpolator="@android:anim/decelerate_interpolator"/>
            </set>
        </aapt:attr>
    </target>
    <target android:name="spark2">
        <aapt:attr name="android:animation">
            <set>
                <objectAnimator android:propertyName="scaleX" android:startOffset="420" android:duration="380" android:valueFrom="0" android:valueTo="1" android:valueType="floatType" android:interpolator="@android:anim/overshoot_interpolator"/>
                <objectAnimator android:propertyName="scaleY" android:startOffset="420" android:duration="380" android:valueFrom="0" android:valueTo="1" android:valueType="floatType" android:interpolator="@android:anim/overshoot_interpolator"/>
            </set>
        </aapt:attr>
    </target>
</animated-vector>
''')

# ---- raster renders (legacy Android launchers, iOS) ----
def hex_rgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))

def render(size, shape, content_scale=1.0, ss=4):
    """shape: 'rounded' | 'circle' | 'square'. content_scale enlarges the mark (iOS has no adaptive safe zone)."""
    S = size * ss
    k = S / 108.0
    # background gradient + glow
    bg = Image.new("RGB", (S, S))
    c0, c1, g = hex_rgb(C["bg0"]), hex_rgb(C["bg1"]), hex_rgb(C["glow"])
    px = bg.load()
    for y in range(S):
        for x in range(S):
            t = (x + y) / (2 * (S - 1))
            col = [c0[i] + (c1[i] - c0[i]) * t for i in range(3)]
            dx, dy = x / k - 54, y / k - 50
            gl = max(0.0, 1 - (dx * dx + dy * dy) ** 0.5 / 46) * 0.45
            px[x, y] = tuple(int(col[i] + (g[i] - col[i]) * gl) for i in range(3))
    img = bg.convert("RGBA")
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    dr = ImageDraw.Draw(layer, "RGBA")
    sc = k * content_scale
    off = 54 * k - 54 * sc  # keep the mark centred while scaling
    P = lambda pts: [(x * sc + off, y * sc + off) for x, y in pts]
    cx, cy, rx, ry = SHADOW
    dr.ellipse([(cx - rx) * sc + off, (cy - ry) * sc + off, (cx + rx) * sc + off, (cy + ry) * sc + off],
               fill=hex_rgb(C["shadow"]) + (int(255 * C["shadowAlpha"]),))
    for name, pts in FACES:
        dr.polygon(P(pts), fill=hex_rgb(C[name]) + (255,))
    dr.polygon(P(TAPE_TOP), fill=hex_rgb(C["tapeTop"]) + (255,))
    dr.polygon(P(TAPE_SIDE), fill=hex_rgb(C["tapeSide"]) + (255,))
    for b in BARS:
        dr.polygon(P(b), fill=hex_rgb(C["bars"]) + (int(255 * C["barsAlpha"]),))
    dr.polygon(P(SPARK1), fill=hex_rgb(C["spark"]) + (255,))
    dr.polygon(P(SPARK2), fill=hex_rgb(C["spark"]) + (255,))
    img = Image.alpha_composite(img, layer)
    if shape != "square":
        mask = Image.new("L", (S, S), 0)
        md = ImageDraw.Draw(mask)
        if shape == "circle":
            md.ellipse([0, 0, S - 1, S - 1], fill=255)
        else:
            md.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
        img.putalpha(mask)
    return img.resize((size, size), Image.LANCZOS)

dens = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for dname, px_ in dens.items():
    folder = f"{RES}/mipmap-{dname}"
    for old in ("ic_launcher_foreground.png",):
        p = f"{folder}/{old}"
        if os.path.exists(p): os.remove(p)
    # legacy icons fill the whole tile, so the mark can be larger than the adaptive safe zone
    render(px_, "rounded", 1.25).save(f"{folder}/ic_launcher.png")
    render(px_, "circle", 1.15).save(f"{folder}/ic_launcher_round.png")

# iOS: opaque squares, iOS applies its own mask
ios = f"{ROOT}/ios/Inventory/Images.xcassets/AppIcon.appiconset"
contents = json.load(open(f"{ios}/Contents.json"))
big = render(1024, "square", 1.3, ss=1).convert("RGB")
for im in contents["images"]:
    pt = float(im["size"].split("x")[0]); scale = int(im["scale"][0])
    n = int(pt * scale)
    name = f"icon-{n}.png"
    (big if n == 1024 else big.resize((n, n), Image.LANCZOS)).save(f"{ios}/{name}")
    im["filename"] = name
json.dump(contents, open(f"{ios}/Contents.json", "w"), indent=2)

# preview for review
# previews (not committed)
render(512, "circle").save(os.path.join(os.path.dirname(__file__), "preview_circle.png"))
render(512, "rounded", 1.25).save(os.path.join(os.path.dirname(__file__), "preview_legacy.png"))

# shapes for the React Native splash (same geometry, so the handoff from the system splash is seamless)
ts = ["// Generated by scripts/icon/gen.py from scripts/icon/geom.py (the app-icon geometry). Do not edit by hand.",
      f"export const ICON_COLORS = {json.dumps(C)} as const;",
      f"export const SHADOW = {{ cx: {SHADOW[0]}, cy: {SHADOW[1]}, rx: {SHADOW[2]}, ry: {SHADOW[3]} }};",
      "export const FACES = {"] + [f"  {n}: '{d(p)}'," for n, p in FACES] + ["};",
      f"export const TAPE_TOP = '{d(TAPE_TOP)}';", f"export const TAPE_SIDE = '{d(TAPE_SIDE)}';",
      f"export const BARS = '{' '.join(d(b) for b in BARS)}';",
      f"export const SPARK1 = '{d(SPARK1)}';", f"export const SPARK2 = '{d(SPARK2)}';", ""]
write(f"{ROOT}/src/components/brandShapes.ts", "\n".join(ts))
print("generated")
