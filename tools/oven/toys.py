"""The machines. All of them are clear: the colour comes from the page behind, and from one orange ball.
Seen from the front, hung on a wall. Units are page units, (0, 0) is the middle, y goes up.
The page places the loose parts with the numbers given to note()."""
import math, numpy as np
from __main__ import bake, note
from shop import *
from shop import LIT
import shop
from draw import *

shop.COL.update(glass=(.29, .35, .45), hot=(1.0, .17, .004))
HOT = (1, .10, .008); COOL = (.80, .90, 1)
pts = lambda a, d=1: [[round(float(v), d) for v in p] for p in a]
def shell(p, k, col='glass', depth=.7, top=66, floor=4, at=(0, 0), z=0, step=.4, edge=7):
    """A clear box in any shape: a fat round wall and a thin floor. In the dark a thread of light runs round inside the wall"""
    for q in parts(p):
        puff(q, tray(k, floor, top), plastic(col, depth), at, z, step)
        if LIT[0] and edge:
            for g in parts(q.buffer(-14 * k, 12)):
                for c in (g.exterior, *g.interiors):
                    n = max(24, int(c.length / 3)); tube('thread', [(at[0] + v.x, at[1] + v.y, z + 7) for v in (c.interpolate(i / n, normalized=True) for i in range(n))], 1.5, lamp(edge, COOL), closed=True)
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
def chrome(): return mat('chrome', Base_Color=(.86, .86, .87), Metallic=1., Roughness=.09)
def one(m, r=R, col=None, p=6):
    return lambda: ball(r, lamp(p, col) if LIT[0] and col else m(), z=r + 1)
bake('ball', 'white', 25, 25, one(pearl, col=COOL, p=.10), 22, glow=True)
bake('ball', 'steel', 25, 25, one(chrome), 22)
bake('ball', 'orange', 25, 25, one(hot, col=HOT, p=2.6), 75, glow=True)
bake('big', 'orange', 120, 120, one(hot, 60, HOT, 2.4), 90, glow=True)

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
    bake('letter-' + n, 'body', 270, 400, lambda q=q: shell(q, .48), 48, glow=True); note('letter-' + n, room=room(q, 14.5), r=R)

# ------------------------------------------------------------ AiStudio: anything in at the top, one at a time out at the bottom
bowl = Polygon([(-285, 365), (285, 365), (285, 235), (34, 96), (-34, 96), (-285, 235)]).buffer(-34).buffer(34, 24)
run = [(0, 130), (0, 44), (232, 0), (232, -92), (-232, -152), (-232, -250), (150, -304), (150, -372)]
vessel = soften(unary_union([bowl, line(run, 60, 40)]), 2, 14)
def funnel():
    shell(vessel, .40)
bake('funnel', 'body', 600, 800, funnel, 56, glow=True)
def ports():
    loft('lip', rrect(210, 30, 14.9, 16), [(0, 0), (0, 30)] + arc(0, 30, 6, 40, 'v'), steel(), (0, 366), 6)
    loft('lip', rrect(84, 30, 14.9, 16), [(0, 0), (0, 30)] + arc(0, 30, 6, 40, 'v'), steel(), (150, -384), 6)
bake('funnel', 'ports', 600, 800, ports, 56)
note('funnel', room=room(vessel, 13.5), r=R, inlet=[0, 372], outlet=[150, -384], gate=[0, 62])

# ------------------------------------------------------------ Tower: how quickly can you catch it? 0 to 400 ms, at the speed things fall
hexa = lambda w, y0, y1, c: Polygon([(0, y1 + c), (w, y1), (w, y0 + c * .2), (w * .72, y0 - c * .5), (-w * .72, y0 - c * .5), (-w, y0 + c * .2), (-w, y1)])
tower = soften(unary_union([hexa(112, 150, 286, 70), hexa(138, -90, 116, 82), hexa(166, -355, -122, 98)]), 8, 10)
shaft = line([(0, 312), (0, -330)], 62); top_y, drop = 296, 596
fall = lambda ms: top_y - drop * (ms / 400) ** 2
def tow():
    shell(tower.difference(shaft.buffer(3)), .30, top=44); shell(shaft, .40)
    for ms in (100, 150, 200, 250, 300, 350, 400):
        y = fall(ms); b = 1 if ms % 100 == 0 else 0
        for s in ((1, -1) if not b else (1,)): loft('mark', rrect(18 if b else 12, 3.4, 1.6, 6), [(0, 0), (0, 3), (.6, 3.6)], lamp(3, COOL, (.93, .93, .94)), (s * (60 if b else 57), y), 6)
        if b:
            for c in parts(words(str(ms), 16, 700)): cutout(c, 4, lamp(3, COOL, (.95, .95, .96)), (-71, y), 6, .5)
    loft('foot', rrect(356, 26, 12.9, 14), [(0, 0), (0, 34)] + arc(0, 34, 6, 42, 'v'), steel(), (0, -378), 2)
bake('tower', 'body', 356, 790, tow, 56, glow=True)
def jaws():
    for s in (-1, 1): plug(s * 34, 0, 0, 30, 11, 24, steel()); plug(s * 20, 0, 0, 8, 14, 24, black())
bake('tower', 'catch', 100, 30, jaws, 26)
def light(): ball(15, lamp(9, HOT, (.80, .78, .76)), (0, 346), 22)
bake('tower', 'lamp', 40, 740, light, 120, glow=True)
note('tower', top=top_y, drop=drop, r=R)

# ------------------------------------------------------------ Vegah: a board of pins. One ball could go anywhere. A hundred can't
ROWS, DX, DY, Y0 = 10, 46, 33, 250; board = Polygon(rrect(592, 720, 46, 24)); floor_y = -326
def galton():
    shell(board, .50)
    for r in range(ROWS):
        for i in range(r + 1): loft('pin', disc(6, 40), [(0, 0), (0, 22)] + arc(0, 22, 2, 25, 'v', 4), steel(), ((i - r / 2) * DX, Y0 - r * DY), 4)
    for i in range(ROWS + 2): loft('wall', rrect(4.4, 214, 2.1, 6), [(0, 0), (0, 26)] + arc(0, 26, 1.6, 28, 'v', 4), lamp(1.2, COOL, (.90, .91, .93)), ((i - (ROWS + 1) / 2) * DX, floor_y + 98), 4)
    for x in (-1, 1): dome(soften(Polygon([(x * 14, 290), (x * 14, 318), (x * 170, 332), (x * 170, 318)]), 2, 2), 26, steel(), r=5, z=3)
bake('galton', 'body', 592, 720, galton, 56, glow=True); bake('galton', 'white', 19, 19, one(pearl, 9.4, COOL, .10), 18, glow=True); bake('galton', 'orange', 19, 19, one(hot, 9.4, HOT, 3), 60, glow=True)
note('galton', rows=ROWS, dx=DX, dy=DY, y0=Y0, floor=floor_y, r=9.4)

# ------------------------------------------------------------ Optiver: delta one. This moves by one, that moves by one
N = 11; GAP = 58
def pair():
    for i in range(N):
        x = (i - (N - 1) / 2) * GAP
        for s in (1, -1): shell(aff.translate(Polygon(rrect(50, 230, 24.9, 20)), x, s * 136), .34, top=50, step=.3)
    loft('bar', rrect(N * GAP + 16, 24, 11.9, 14), [(0, 0), (0, 22)] + arc(0, 22, 5, 29, 'v'), steel(), (0, 0), 3)
bake('delta', 'body', 660, 510, pair, 52, glow=True); note('delta', xs=[(i - (N - 1) / 2) * GAP for i in range(N)], mid=136, reach=84, r=R)

# ------------------------------------------------------------ Goldman Sachs: an abacus that keeps the time
COLS = [-262, -162, -50, 50, 162, 262]; TOPB, LOWB = 74, -44; BH = 40
def abacus():
    shell(Polygon(rrect(690, 440, 64, 24)).difference(Polygon(rrect(606, 356, 30, 20))), .56)
    for x in COLS: rod(x, -186, x, 186, 18, 3.4, steel())
    loft('beam', rrect(612, 14, 6.9, 12), [(0, 0), (0, 26)] + arc(0, 26, 3, 31, 'v'), steel(), (0, 72), 2)
    for x in (-106, 106):
        for y in (-10, -60): ball(5, steel(), (x, y), 8)
bake('abacus', 'body', 690, 440, abacus, 56, glow=True)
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
    shell(Polygon(rrect(660, 54, 26.9, 20)), .44, top=54)
    for s in (-1, 1): loft('cup', rrect(92, 20, 9.9, 12), [(0, 0), (0, 40)] + arc(0, 40, 5, 46, 'v'), steel(), (s * 262, 26), 2)
    loft('pivot', disc(22, 72), [(0, 0), (0, 34)] + arc(0, 34, 4, 40, 'v') + [(9, 40), (10, 37)], steel(True), (0, 0), 4)
bake('scales', 'beam', 660, 80, beam, 50, glow=True)
post = soften(unary_union([Polygon([(-26, 0), (26, 0), (74, -210), (-74, -210)]), Point(0, 0).buffer(36, 32), Polygon(rrect(230, 46, 22.9, 16) + np.array([0, -214]))]), 3, 16)
bake('scales', 'post', 240, 280, lambda: shell(aff.translate(post, 0, 100), .46), 50, glow=True)
MARB = dict(lemon=(.98, .80, .02), lime=(.30, .72, .02), jade=(.004, .45, .20), teal=(.002, .42, .48), sky=(.05, .45, .98), cobalt=(.012, .07, .80), violet=(.24, .04, .80), pink=(.95, .08, .32))
for n, c in MARB.items():
    shop.COL['m' + n] = c; gl = tuple(.12 + .88 * v / max(c) for v in c)
    def marble(n=n, gl=gl):
        ball(60, plastic('m' + n, 1.5), z=62)
        puff(aff.rotate(aff.scale(Point(0, 0).buffer(1, 48), 36, 13), 28, origin=(0, 0)), [(0, 0), (.3, 6)] + arc(.3, 6, 11, 18, 'v', 8), lamp(5, gl, (.95, .95, .96)), z=46)
    bake('marbles', n, 122, 122, marble, 92, glow=True, gain_glow=.5)
note('scales', cups=[262, 36], pivot=[0, 0], post=-100, r=60)
bake('rail', 'body', 860, 92, lambda: shell(Polygon(rrect(860, 92, 45.9, 24)), .50), 44, glow=True)

# ------------------------------------------------------------ The end: a spring that sends it back up
def gun():
    shell(Polygon(rrect(96, 470, 47.9, 24)), .52)
    loft('collar', rrect(120, 26, 12.9, 14), [(0, 0), (0, 40)] + arc(0, 40, 6, 50, 'v'), steel(), (0, -150), 2); loft('collar', rrect(120, 26, 12.9, 14), [(0, 0), (0, 40)] + arc(0, 40, 6, 50, 'v'), steel(), (0, 180), 2)
bake('spring', 'body', 130, 470, gun, 50, glow=True)
bake('spring', 'coil', 52, 100, lambda: coil(0, -50, 0, 50, 26, 21, 8, 3, steel()), 10, shadow=False)
bake('spring', 'head', 60, 30, lambda: (loft('head', rrect(58, 16, 7.9, 12), [(0, 0), (0, 40)] + arc(0, 40, 4, 46, 'v'), steel(), (0, 0), 4)), 20)
bake('spring', 'ball', 56, 56, one(hot, 27, HOT, 2.6), 60, glow=True)
note('spring', foot=-214, rest=-30, r=27)

# ------------------------------------------------------------ The light switch
def rail_():
    loft('pill', rrect(220, 104, 51.9, 30), tray(.62, 4, 56), plastic('glass', .7)); rod(-72, 0, 72, 0, 16, 3, steel())
    if LIT[0]: tube('thread', [(x, y, 8) for x, y in rrect(204, 88, 43.9, 24)], 1.5, lamp(7, COOL), closed=True)
    for s in (-1, 1): plug(s * 78, 0, 0, 9, 8, 16, white())
bake('toggle', 'body', 220, 104, rail_, glow=True); bake('toggle', 'spring', 100, 20, lambda: coil(-50, 0, 50, 0, 16, 7.4, 10, 1.4, steel()), 10, shadow=False)
bake('toggle', 'knob', 62, 62, lambda: ball(27, lamp(2.6, HOT) if LIT[0] else hot(), z=30), 60, glow=True)
note('toggle', at=[-42, 28], end=74)
