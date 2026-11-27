"""Single source of truth for the Inventory Pro mark, on Android's 108x108 adaptive-icon canvas.
Everything (vector drawables, PNGs, the RN splash SVG) is generated from these shapes."""
HW, H = 19.0, 21.0                 # cube half-width and wall height
DY = HW * 0.5774                   # isometric rise
CX, TOPY = 54.0, 35.5
T  = (CX, TOPY);           L  = (CX - HW, TOPY + DY); R = (CX + HW, TOPY + DY)
M  = (CX, TOPY + 2 * DY);  BL = (L[0], L[1] + H);     BR = (R[0], R[1] + H); B = (M[0], M[1] + H)

def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def add(a, b): return (a[0] + b[0], a[1] + b[1])
def sub(a, b): return (a[0] - b[0], a[1] - b[1])

# packing tape: across the top face and a little way down the left face
P1, P2 = lerp(L, M, 0.43), lerp(L, M, 0.57)
TL = sub(T, L)
TAPE_TOP  = [P1, P2, add(P2, TL), add(P1, TL)]
TAPE_SIDE = [P1, P2, add(P2, (0, 7.5)), add(P1, (0, 7.5))]

# barcode on the right face: vertical bars following the face's slope
def bars():
    out, x = [], 58.0
    for w in [1.5, 0.7, 1.1, 0.7, 1.7, 0.7, 1.1, 1.5]:
        yt = lambda xx: M[1] - (xx - M[0]) * DY / HW
        a, b = x, x + w
        out.append([(a, yt(a) + 6.5), (b, yt(b) + 6.5), (b, yt(b) + 15.5), (a, yt(a) + 15.5)])
        x = b + 0.75
    return out
BARS = bars()

def star(cx, cy, r, ri):
    import math
    pts = []
    for i in range(8):
        ang = math.pi / 4 * i - math.pi / 2
        rr = r if i % 2 == 0 else ri
        pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
    return pts
SPARK1 = star(73.0, 32.0, 6.2, 1.9)
SPARK2 = star(82.0, 44.5, 2.6, 0.8)

SHADOW = (CX, 81.2, 16.5, 2.6)     # ellipse cx, cy, rx, ry

C = dict(top="#FFFFFF", left="#DBEAFE", right="#93C5FD", tapeTop="#BFDBFE", tapeSide="#A8C8F8",
         bars="#1E3A8A", barsAlpha=0.55, spark="#FCD34D", shadow="#0B1530", shadowAlpha=0.35,
         bg0="#172554", bg1="#2563EB", glow="#60A5FA")
FACES = [("top", [T, R, M, L]), ("left", [L, M, B, BL]), ("right", [M, R, BR, B])]

def d(pts):  # SVG/VectorDrawable path data
    return "M" + " L".join(f"{x:.2f},{y:.2f}" for x, y in pts) + " Z"
