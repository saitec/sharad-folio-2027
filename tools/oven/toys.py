"""The machines. Each is thick see-through plastic in its own room's colour. The balls are white, and one is orange.
Seen from the front, hung on a wall. Units are page units, (0, 0) is the middle, y goes up.
The page places the loose parts with the numbers given to note()."""
import math, numpy as np
from shapely.geometry import MultiPolygon
from __main__ import bake, note
from shop import *
from shop import LIT
import shop
from draw import *

shop.COL.update(glass=(.29, .35, .45), hot=(1.0, .17, .004),
    sky=(.02, .38, 1.), ultra=(.012, .075, .86), emerald=(.004, .56, .25), iris=(.15, .07, .80), aqua=(.004, .60, .56), jade=(.006, .40, .17), navy=(.03, .05, .46), deep=(.002, .10, .055), royal=(.003, .09, .50), amber=(1., .42, .012))
shop.SHADE.update(royal=.12, sky=.6, emerald=.95, aqua=.55, jade=.66)
def tint(c, k=.45): m = max(shop.COL[c]); return tuple(k + (1 - k) * v / m for v in shop.COL[c])
HOT = (1, .10, .008); COOL = (.80, .90, 1)
pts = lambda a, d=1: [[round(float(v), d) for v in p] for p in a]
def shell(p, k, col='glass', depth=.7, top=66, floor=4, at=(0, 0), z=0, step=.4, edge=4):
    """A clear box in any shape: a fat round wall and a thin floor. In the dark a thread of light runs round inside the wall"""
    for q in parts(p):
        shop.WALLS.append((aff.translate(q, *at), k)); puff(q, tray(k, floor, top), plastic(col, depth), at, z, step)
        if LIT[0] and edge:
            for g in parts(q.buffer(-14 * k, 12)):
                for c in (g.exterior, *g.interiors):
                    n = max(24, int(c.length / 3)); tube('thread', [(at[0] + v.x, at[1] + v.y, z + 7) for v in (c.interpolate(i / n, normalized=True) for i in range(n))], 1.5, lamp(edge, tint(col)), closed=True)
def dome(p, h, m, at=(0, 0), z=0, r=None, step=.35):
    r = r or h; return [puff(q, [(0, 0), (.3, h * .35)] + arc(.3, h * .35, r, h, 'v', 12), m, at, z, step) for q in parts(p)]
def ball(r, m, at=(0, 0), z=None):
    z = r if z is None else z; return loft('ball', disc(r, 128), [(r - .3, -r)] + [(r - r * math.cos(t), r * math.sin(t)) for t in np.linspace(-1.5, 1.5, 56)] + [(r - .3, r)], m, at, z, 80)
def plug(x, y, a, l=16, r=7, z=11, m=None):
    c, s = math.cos(a) * l / 2, math.sin(a) * l / 2; return rod(x - c, y - s, x + c, y + s, z, r, m or white())
def bend(p, r):
    """A line through these points, with its corners rounded"""
    p = [np.array(q, float) for q in p]; out = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        la, lc = np.linalg.norm(a - b), np.linalg.norm(c - b); u, v = (a - b) / la, (c - b) / lc
        th = math.acos(np.clip(u @ v, -1, 1)); d = min(r / math.tan(th / 2), la * .499 if len(p) > 3 else la, lc * .499 if len(p) > 3 else lc); h = d / math.cos(th / 2); rr = d * math.tan(th / 2)
        mid = (u + v) / np.linalg.norm(u + v); o = b + mid * h; a0 = math.atan2(*(b + u * d - o)[::-1]); a1 = math.atan2(*(b + v * d - o)[::-1]); da = (a1 - a0 + math.pi) % math.tau - math.pi
        out += [o + rr * np.array([math.cos(a0 + da * t), math.sin(a0 + da * t)]) for t in np.linspace(0, 1, 18)]
    return np.array(out + [p[-1]])
def line(p, w, r=0): return LineString(bend(p, r) if r else p).buffer(w / 2, 32)
def room(p, wall):
    """Where a ball may be: the inside of the glass, as rings of points"""
    q = biggest(p.buffer(-wall, 12)).simplify(.25); return [pts(q.exterior.coords[:-1])] + [pts(i.coords[:-1]) for i in q.interiors]

# ------------------------------------------------------------ The balls. Many white, one orange
R = 12.5
def hot(): return mat('hot', Base_Color=shop.COL['hot'], Roughness=.16, Coat_Weight=1., Coat_Roughness=.04, Subsurface_Weight=.12, Subsurface_Scale=.06)
def pearl(): return mat('pearl', Base_Color=(.80, .81, .84), Roughness=.18, Coat_Weight=1., Coat_Roughness=.05, Subsurface_Weight=.25, Subsurface_Scale=.05, Subsurface_Radius=[1., .95, .9])
def chrome(): return mat('chrome', Base_Color=(.80, .81, .84), Metallic=1., Roughness=.30)
def one(m, r=R, col=None, p=6):
    return lambda: ball(r, lamp(p, col) if LIT[0] and col else m(), z=r + 1)
bake('ball', 'white', 25, 25, one(pearl, col=COOL, p=.10), 22, glow=True)
bake('ball', 'steel', 25, 25, one(chrome), 22)
bake('ball', 'orange', 25, 25, one(hot, col=HOT, p=2.6), 75, glow=True)
bake('big', 'orange', 120, 120, one(hot, 60, HOT, 2.4), 90, glow=True); bake('big', 'white', 120, 120, one(pearl, 60, COOL, .10), 60, glow=True)

# ------------------------------------------------------------ SHARAD: six glass letters, half full
T = 100
def glyph(*strokes, i=16): return soften(unary_union(strokes), 3, i)
L = dict(
    s=glyph(line([(78, 150), (-80, 150), (-80, 0), (80, 0), (80, -150), (-78, -150)], T, 74)),
    h=glyph(line([(-80, -150), (-80, 150)], T), line([(80, -150), (80, 150)], T), line([(-80, 0), (80, 0)], 92)),
    a=glyph(line([(-80, -150), (-80, 150), (80, 150), (80, -150)], T, 78), line([(-80, -48), (80, -48)], 88)),
    r=glyph(line([(-80, -150), (-80, 150)], T), line([(-80, 150), (80, 150), (80, 0), (-80, 0)], T, 74), line([(0, 0), (84, -150)], T)),
    d=glyph(line([(-80, -150), (-80, 150)], T), line([(-80, 150), (86, 150), (86, -150), (-80, -150)], T, 84)))
for n, q in L.items():
    bake('letter-' + n, 'body', 270, 400, lambda q=q: shell(q, .54, 'royal', .8, top=74), 80, glow=True); note('letter-' + n, room=room(q, 16), r=R)

# ------------------------------------------------------------ AiStudio: anything in at the top, one at a time out at the bottom
bowl = Polygon([(-285, 365), (285, 365), (285, 235), (34, 96), (-34, 96), (-285, 235)]).buffer(-34).buffer(34, 24)
run = [(0, 130), (0, 44), (232, 0), (232, -92), (-232, -152), (-232, -250), (150, -304), (150, -372)]
vessel = soften(unary_union([bowl, line(run, 60, 40)]), 2, 14)
def funnel():
    shell(vessel, .40, 'ultra', .9)
bake('funnel', 'body', 600, 800, funnel, 84, glow=True, seal=True)
def ports():
    loft('lip', rrect(210, 30, 14.9, 16), [(0, 0), (0, 30)] + arc(0, 30, 6, 40, 'v'), steel(), (0, 366), 6)
    loft('lip', rrect(84, 30, 14.9, 16), [(0, 0), (0, 30)] + arc(0, 30, 6, 40, 'v'), steel(), (150, -384), 6)
bake('funnel', 'ports', 600, 800, ports, 84)
note('funnel', room=room(vessel, 13.5), r=R, inlet=[0, 372], outlet=[150, -384], gate=[0, 62])

# ------------------------------------------------------------ Tower: how quickly can you catch it? 0 to 400 ms, at the speed things fall
block = lambda w, y0, y1: Polygon([(-w, y0), (w, y0), (w, y1), (-w, y1)])
tower = unary_union([block(84, 200, 318), block(132, 90, 268), block(156, -130, 120), block(180, -366, -110)]).buffer(-9, 12).buffer(9, 12).buffer(5, 12).buffer(-5, 12)
shaft = line([(0, 312), (0, -330)], 62); top_y, drop = 296, 596
fall = lambda ms: top_y - drop * (ms / 400) ** 2
def tow():
    """Setbacks, lit windows up one side, the scale up the other, and a light on a mast"""
    shell(tower.difference(shaft.buffer(3)), .40, 'emerald', .8, top=60); shell(shaft, .40, 'emerald', .5, edge=5)
    for ms in (150, 200, 250, 300, 350, 400):
        y = fall(ms); b = ms % 100 == 0
        loft('mark', rrect(18 if b else 12, 3.4, 1.6, 6), [(0, 0), (0, 3), (.6, 3.6)], lamp(3, COOL, (.95, .95, .96)), (-(56 if b else 53), y), 6)
        if b:
            for c in parts(words(str(ms), 17, 700)): puff(c, [(0, 0), (0, 3.4)] + arc(0, 3.4, .6, 4, 'v', 3), lamp(3, COOL, (.97, .97, .98)), (-86, y), 6, .22)
    for k in range(25):
        y = 232 - k * 23.6; w = 132 if y > 100 else 156 if y > -120 else 180
        for x in (62, 83, 104, 125, 146):
            if x < w - 20 and min(abs(y - 105), abs(y + 120)) > 9: loft('window', rrect(12, 13, 2.4, 6), [(0, 0), (0, 4)] + arc(0, 4, 1.2, 5.2, 'v', 3), lamp(1.8, COOL, (.88, .97, .92)) if math.sin(k * 12.9 + x * 7.3) * 437.5 % 1 < .46 else mat('off', Base_Color=shop.COL['deep'], Roughness=1., Specular_IOR_Level=0.), (x, y), 4)
    for o in bpy.context.scene.objects: # the walls don't mirror the lit parts, which came out as stray dashes
        if o.name.startswith(('window', 'mark', 'puff')) and not o.data.materials[0].name.startswith('plastic'): o.visible_glossy = o.visible_transmission = False
    rod(0, 330, 0, 366, 20, 4, steel()); loft('foot', rrect(384, 26, 12.9, 14), [(0, 0), (0, 34)] + arc(0, 34, 6, 42, 'v'), steel(), (0, -378), 2)
bake('tower', 'body', 384, 790, tow, 84, glow=True, sheen=True, dim=(unary_union([tower, shaft]), 'emerald', .06))
def jaws():
    for s in (-1, 1): plug(s * 34, 0, 0, 30, 11, 24, steel()); plug(s * 20, 0, 0, 8, 14, 24, black())
bake('tower', 'catch', 100, 30, jaws, 26)
def light(): ball(15, lamp(9, HOT, (.80, .78, .76)), (0, 374), 22)
bake('tower', 'lamp', 40, 790, light, 120, glow=True)
note('tower', top=top_y, drop=drop, r=R)

# ------------------------------------------------------------ Vegah: a board of pins. One ball could go anywhere. A hundred can't
ROWS, DX, DY, Y0 = 10, 46, 33, 250; board = Polygon(rrect(592, 720, 46, 24)); floor_y = -326
def galton():
    shell(board, .50, 'iris', 1.3)
    for r in range(ROWS):
        for i in range(r + 1): loft('pin', disc(6, 40), [(0, 0), (0, 22)] + arc(0, 22, 2, 25, 'v', 4), steel(), ((i - r / 2) * DX, Y0 - r * DY), 4)
    for i in range(ROWS + 2): loft('wall', rrect(4.4, 214, 2.1, 6), [(0, 0), (0, 26)] + arc(0, 26, 1.6, 28, 'v', 4), lamp(1.2, COOL, (.90, .91, .93)), ((i - (ROWS + 1) / 2) * DX, floor_y + 98), 4)
    for x in (-1, 1): dome(soften(Polygon([(x * 14, 290), (x * 14, 318), (x * 170, 332), (x * 170, 318)]), 2, 2), 26, steel(), r=5, z=3)
bake('galton', 'body', 592, 720, galton, 84, glow=True); bake('galton', 'white', 19, 19, one(pearl, 9.4, COOL, .10), 18, glow=True); bake('galton', 'orange', 19, 19, one(hot, 9.4, HOT, 3), 60, glow=True)
note('galton', rows=ROWS, dx=DX, dy=DY, y0=Y0, floor=floor_y, r=9.4)

# ------------------------------------------------------------ Optiver: delta one. This moves by one, that moves by one
N = 11; GAP = 80; MID = 136; RB = 23
SLOTS = [aff.translate(Polygon(rrect(70, 232, 34.9, 24)), (i - (N - 1) / 2) * GAP, s * MID) for i in range(N) for s in (1, -1)]
def pair():
    for q in SLOTS: shell(q, .36, 'aqua', .8, top=66, step=.3)
bake('delta', 'body', 880, 510, pair, 120, glow=True, dim=(MultiPolygon(SLOTS), 'aqua', .1))
def bar():
    loft('bar', rrect(N * GAP + 12, 26, 12.9, 14), [(0, 0), (0, 40)] + arc(0, 40, 5, 48, 'v'), steel(), (0, 0), 3)
    for i in range(N): loft('guide', disc(11, 48), [(0, 0), (0, 5)] + arc(0, 5, 2, 7, 'v', 4) + [(5, 7), (6, 4)], steel(True), ((i - (N - 1) / 2) * GAP, 0), 51)
bake('delta', 'bar', 892, 30, bar, 60)
bake('delta', 'link', 8, 2 * MID, lambda: rod(0, -MID, 0, MID, 22, 3.6, steel()), 24)
bake('big', 'steel', 120, 120, one(chrome, 60), 60)
note('delta', xs=[(i - (N - 1) / 2) * GAP for i in range(N)], mid=MID, reach=76, r=RB)

# ------------------------------------------------------------ Goldman Sachs: an abacus that keeps the time
COLS = [-262, -162, -50, 50, 162, 262]; TOPB, LOWB = 74, -44; BH = 40
def abacus():
    shell(Polygon(rrect(690, 440, 64, 24)).difference(Polygon(rrect(606, 356, 30, 20))), .56, 'jade', .7)
    for x in COLS: rod(x, -186, x, 186, 18, 3.4, steel())
    loft('beam', rrect(612, 14, 6.9, 12), [(0, 0), (0, 26)] + arc(0, 26, 3, 31, 'v'), steel(), (0, 72), 2)
    for x in (-106, 106):
        for y in (-10, -60): ball(9, steel(), (x, y), 10)
bake('abacus', 'body', 690, 440, abacus, 84, glow=True, seal=True)
def bead(m, col=None, p=6):
    def build():
        mm = lamp(p, col) if LIT[0] and col else m(); w, h = 41, BH / 2 - .6
        prof = [(math.cos(t) ** .72 * (w - 9) + 9, h * math.sin(t)) for t in np.linspace(-math.pi / 2, math.pi / 2, 40)]; n = 72; v = []; f = []
        for rr, y in prof: v += [(rr * math.cos(math.tau * i / n) * U, y * U, (18 + rr * .52 * math.sin(math.tau * i / n)) * U) for i in range(n)]
        for j in range(len(prof) - 1): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
        f += [tuple(range(n)), tuple((len(prof) - 1) * n + i for i in range(n))]; obj('bead', v, f, mm, 50)
    return build
bake('abacus', 'white', 82, BH, bead(pearl, COOL, .10), 26, glow=True); bake('abacus', 'orange', 82, BH, bead(hot, HOT, 2.4), 60, glow=True)
note('abacus', xs=COLS, bar=72, half=BH / 2, top=178, low=-178)

# ------------------------------------------------------------ IIT Bombay: scales. Two at a time is enough
def beam():
    shell(Polygon(rrect(664, 58, 28.9, 20)), .46, 'navy', .5, top=54)
    for s in (-1, 1): # a dish for each marble, wide enough to hold it
        dome(soften(Polygon([(s * 262 + 62 * math.cos(t), 40 + 66 * math.sin(t) + 10) for t in np.linspace(math.pi * 1.08, math.pi * 1.92, 40)] + [(s * 262 + 40, 20), (s * 262 - 40, 20)]).convex_hull.difference(Point(s * 262, 62).buffer(58, 48)), 1, 2), 44, steel(), r=5, z=3)
    loft('pivot', disc(27, 72), [(0, 0), (0, 44)] + arc(0, 44, 4, 52, 'v') + [(9, 52), (10, 48)], steel(True), (0, 0), 4)
bake('scales', 'beam', 700, 90, beam, 74, glow=True)
post = soften(unary_union([Polygon([(-30, 0), (30, 0), (92, -188), (-92, -188)]), Point(0, 0).buffer(44, 32)]), 3, 16)
def stand():
    shell(aff.translate(post, 0, 100), .46, 'navy', .5)
    loft('foot', rrect(300, 30, 14.9, 16), [(0, 0), (0, 40)] + arc(0, 40, 6, 50, 'v'), steel(), (0, -98), 2)
bake('scales', 'post', 310, 290, stand, 74, glow=True)
MARB = dict(lemon=(.98, .80, .02), lime=(.30, .72, .02), jade=(.004, .45, .20), teal=(.002, .42, .48), sky=(.05, .45, .98), cobalt=(.012, .07, .80), violet=(.24, .04, .80), pink=(.95, .08, .32))
for n, c in MARB.items():
    shop.COL['m' + n] = c; gl = tuple(.12 + .88 * v / max(c) for v in c)
    def marble(n=n, gl=gl):
        ball(60, plastic('m' + n, 1.5), z=62)
        puff(aff.rotate(aff.scale(Point(0, 0).buffer(1, 48), 36, 13), 28, origin=(0, 0)), [(0, 0), (.3, 6)] + arc(.3, 6, 11, 18, 'v', 8), lamp(5, gl, (.95, .95, .96)), z=46)
    bake('marbles', n, 122, 122, marble, 92, glow=True, gain_glow=.5)
note('scales', cups=[262, 36], pivot=[0, 0], post=-100, r=60)
def track():
    shell(Polygon(rrect(860, 92, 45.9, 24)), .50, 'navy', .6)
    for i in range(8): loft('seat', disc(19, 64), [(0, 0), (0, 5)] + arc(0, 5, 2.4, 8, 'v', 5) + [(5, 8), (7, 3)], steel(True), (((i + .5) / 8 * .92 - .46) * 860, 0), 4)
bake('rail', 'body', 860, 92, track, 74, glow=True)

# ------------------------------------------------------------ The end: a spring that sends it back up
def gun():
    """Dark inside, so the ball is the brightest thing in its own room"""
    p = Polygon(rrect(136, 470, 67.9, 24)); shell(p, .60, 'amber', .9, top=76)
    puff(p.buffer(-20, 24), [(0, 0), (0, 4)] + arc(0, 4, 2, 6, 'v', 4), mat('night', Base_Color=(.003, .006, .045), Roughness=.8, Specular_IOR_Level=.1), (0, 0), 5)
    loft('seat', rrect(84, 18, 8.9, 12), [(0, 0), (0, 30)] + arc(0, 30, 5, 38, 'v'), steel(), (0, -192), 8)
bake('spring', 'body', 176, 470, gun, 80, glow=True)
def collars():
    for y in (-128, 176): loft('collar', rrect(168, 30, 14.9, 14), [(0, 0), (0, 84)] + arc(0, 84, 6, 96, 'v'), steel(), (0, y), 2)
bake('spring', 'front', 176, 470, collars, 80)
bake('spring', 'coil', 76, 100, lambda: coil(0, -50, 0, 50, 36, 31, 6, 4.4, steel()), 12, shadow=False)
bake('spring', 'head', 88, 30, lambda: loft('head', rrect(84, 18, 8.9, 12), [(0, 0), (0, 40)] + arc(0, 40, 4, 48, 'v'), steel(), (0, 0), 6), 20)
bake('spring', 'ball', 82, 82, one(hot, 39, HOT, 2.6), 70, glow=True)
note('spring', foot=-184, rest=-18, r=39)

# ------------------------------------------------------------ Meet Sharad: a tank of balls to stand in
pit_ = Polygon(rrect(900, 176, 56, 24))
bake('pit', 'body', 900, 176, lambda: shell(pit_, .44, 'sky', .9), 74, glow=True); note('pit', room=room(pit_, 13), r=24)

# ------------------------------------------------------------ The light switch
def rail_():
    loft('pill', rrect(220, 104, 51.9, 30), tray(.62, 4, 56), plastic('glass', .7)); rod(-72, 0, 72, 0, 16, 3, steel())
    if LIT[0]: tube('thread', [(x, y, 8) for x, y in rrect(204, 88, 43.9, 24)], 1.5, lamp(7, COOL), closed=True)
    for s in (-1, 1): plug(s * 78, 0, 0, 9, 8, 16, white())
bake('toggle', 'body', 220, 104, rail_, glow=True); bake('toggle', 'spring', 100, 20, lambda: coil(-50, 0, 50, 0, 16, 7.4, 10, 1.4, steel()), 10, shadow=False)
note('toggle', at=[-42, 28], end=74)
