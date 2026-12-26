"""python stills.py: one plain picture of each machine at rest, for slow lines and for people without JavaScript. Balls are put in by hand here, the page does it with physics."""
import json, math, pathlib, random
from PIL import Image
ROOT = pathlib.Path(__file__).parents[2]; DIR = ROOT / 'public/toys'; T = json.loads((ROOT / 'lib/toys.json').read_text()); random.seed(4)

def inside(p, rings, r):
    x, y = p; yes = False; near = 1e9
    for g in rings:
        for (ax, ay), (bx, by) in zip(g, g[1:] + g[:1]):
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: yes = not yes
            ux, uy = bx - ax, by - ay; t = max(0, min(1, ((x - ax) * ux + (y - ay) * uy) / ((ux * ux + uy * uy) or 1))); near = min(near, math.hypot(x - ax - ux * t, y - ay - uy * t))
    return yes and near >= r
def heap(I, low, high):
    r = I['r']; out = []; row = 0; y = low
    while y < high:
        x = -320 + (row % 2) * r
        while x < 320:
            if inside((x, y), I['room'], r): out.append((x, y))
            x += 2 * r + .6
        y += r * 1.75; row += 1
    return out
def rest(t):
    I = T[t].get('info', {})
    if t.startswith('letter'): B = heap(I, -200, 6); return [(t, 'body', 0, 0)] + [('ball', 'orange' if t == 'letter-a' and i == len(B) - 3 else 'white', *p) for i, p in enumerate(B)]
    if t == 'pit': return [(t, 'body', 0, 0)] + [('big', 'white', x, y) for y0, n in ((-49, 16), (-7, 15), (35, 9)) for x, y in [((i - (n - 1) / 2) * 49, y0) for i in range(n)]]
    if t == 'funnel': return [(t, 'body', 0, 0)] + [('ball', 'white', *p) for p in heap(I, I['gate'][1] + 14, 260)] + [(t, 'ports', 0, 0)]
    if t == 'tower': return [(t, 'body', 0, 0), (t, 'lamp', 0, 0), ('ball', 'white', 0, I['top'])]
    if t == 'galton': return [(t, 'body', 0, 0)] + [(t, 'white', (k - 5) * I['dx'] + (9.6 if n % 2 else -9.6), I['floor'] + 10 + n // 2 * 18.2) for k, c in enumerate([0, 1, 3, 7, 12, 14, 12, 7, 3, 1, 0]) for n in range(c)]
    if t == 'delta': H = [I['reach'] * .55 * math.sin(i * .8 + .6) for i in range(len(I['xs']))]; return [(t, 'body', 0, 0)] + [(t, 'link', x, h) for x, h in zip(I['xs'], H)] + [(t, 'bar', 0, 0)] + [('big', s, x, m + h) for x, h in zip(I['xs'], H) for s, m in (('white', I['mid']), ('steel', -I['mid']))]
    if t == 'abacus': h = I['half']; return [(t, 'body', 0, 0)] + [(t, 'white', x, y) for x in I['xs'] for y in [I['top'] - h] + [I['low'] + h + j * 2 * h for j in range(4)]]
    if t == 'spring': return [(t, 'body', 0, 0), (t, 'coil', 0, (I['foot'] + I['rest'] - 6) / 2), (t, 'head', 0, I['rest']), (t, 'front', 0, 0)]
    if t == 'toggle': x = I['at'][0]; return [(t, 'body', 0, 0), (t, 'spring', (x + 27 + I['end']) / 2, 0), ('ball', 'white', x, 0)]
for t in T:
    bits = rest(t)
    if not bits: continue
    big = T[t]['body']; K = 1.2; W, H = round(big['w'] * K), round(big['h'] * K); C = Image.new('RGBA', (W, H)); bits[1:] = bits[1:] if t in ('tower', 'spring', 'toggle', 'funnel', 'delta') else sorted(bits[1:], key=lambda b: b[2] - b[3])
    for s, l, x, y in bits:
        L = T[s][l]; w, h = L['w'] * K, L['h'] * K
        if l == 'spring': w *= (T[t]['info']['end'] - T[t]['info']['at'][0] - 27) / 100
        if s == 'big': k = T[t]['info']['r'] / 60; w *= k; h *= k
        if t == 'toggle' and s == 'ball': w *= 2.16; h *= 2.16
        if l == 'coil': h *= (T[t]['info']['rest'] - 6 - T[t]['info']['foot']) / 100
        p = Image.open(DIR / f'{s}-{l}.webp').convert('RGBA').resize((round(w), round(h)), Image.LANCZOS); q = Image.new('RGBA', (W, H)); q.paste(p, (round(W / 2 + x * K - p.width / 2), round(H / 2 - y * K - p.height / 2))); C = Image.alpha_composite(C, q)
    C.save(DIR / f'{t}.webp', quality=84, method=6)
