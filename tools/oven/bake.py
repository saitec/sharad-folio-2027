"""Makes every machine and every ball on the site: public/toys/*.webp and lib/toys.json

    uv venv oven && uv pip install --python oven/bin/python bpy==5.3.1 shapely pillow scipy scikit-image svgpathtools fonttools brotli
    oven/bin/python bake.py              all of it (about an hour and a half on four cores; it skips what is already there)
    oven/bin/python bake.py galton ball   only these, again. --draft for a quick look, into out/ instead

Each picture is ray traced on white paper and on black. What changes between the two is what you can see
through it, so it gets a true alpha, coloured shadow and all, and sits right on a light page or a dark one.
A third pass, with the room dark and only the lamps on, is kept as a picture of the light alone (*-glow)."""
import json, os, pathlib, sys, tempfile, time
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import shop
from shop import *
from PIL import Image

ROOT = HERE.parents[1]; DRAFT = '--draft' in sys.argv
OUT = pathlib.Path(os.environ['OUT']) if 'OUT' in os.environ else HERE / 'out' if DRAFT else ROOT / 'public/toys'; OUT.mkdir(parents=True, exist_ok=True)
MAP = OUT / 'toys.json' if DRAFT or 'OUT' in os.environ else ROOT / 'lib/toys.json'
only = [a for a in sys.argv[1:] if not a.startswith('-')]
SAMPLES, SCALE = (14, 1.0) if DRAFT else (20, 2.0)
if "--big" in sys.argv: SAMPLES, SCALE = 20, 2.0
WHITE = np.array([1., 1., 1.])
lin = lambda v: np.where(v <= .04045, v / 12.92, ((np.maximum(v, 0) + .055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)
save = lambda: MAP.write_text(json.dumps(TOYS, separators=(',', ':')))
TOYS = json.loads(MAP.read_text()) if MAP.exists() else {}

def picture():
    f = tempfile.mktemp('.png'); shoot(f); a = np.asarray(Image.open(f)).astype(float); pathlib.Path(f).unlink()
    return a[..., :3] / (65535 if a.max() > 255 else 255)
def frame(w, h, build, page, samples, shadow=True):
    shop.PAPER[0] = page; reset(w, h, samples, SCALE); ground()
    if build: build()
    if not shadow:
        for o in bpy.context.scene.objects:
            if o.type in ('MESH', 'CURVE') and o.name != 'paper': o.visible_shadow = False
    return picture()
_blank = {}
def tidy(ink, a, margin, name, q, scale=SCALE, seal=False):
    if seal: # the bright seams in a wall let too much through, and show as cracks when there is a word behind
        from scipy.ndimage import grey_closing, gaussian_filter as blur
        s = max(3, int(9 * scale)); full = grey_closing(a, size=(s, s)); d = np.where(full - a > .06, full - a, 0); g = 5 * scale
        ink = ink + (d / np.maximum(blur(a, g), 1e-3))[..., None] * np.dstack([blur(ink[..., c], g) for c in range(3)]); a = a + d
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; k = np.clip(np.minimum.reduce([x, y, a.shape[1] - 1 - x, a.shape[0] - 1 - y]) / (margin * scale * .7), 0, 1); k = k * k * (3 - 2 * k)
    a = a * k; ink = ink * k[..., None]; rgb = np.where(a[..., None] > 0, ink / np.maximum(a, 1e-4)[..., None], 0)
    Image.fromarray((np.clip(np.dstack([rgb, a]), 0, 1) * 255 + .5).astype('uint8'), 'RGBA').save(OUT / f'{name}.webp', quality=q, method=6, alpha_quality=90)

def bake(toy, layer, w, h, build, margin=40, shadow=True, glow=False, only_glow=False, gain_glow=1.0, seal=False, dim=None, **info):
    """w, h: the thing itself, in units of the page; margin: room round it for its shadow and its light
    dim: (outline, colour, how dark), for a dark wall. The plastic is baked as usual, and its shadow from a second, darker bake"""
    name = f'{toy}-{layer}'
    if only and not any(name.startswith(o) for o in only): return
    if not only and layer in TOYS.get(toy, {}) and all((OUT / f'{name}{e}.webp').exists() for e in ([] if only_glow else ['']) + (['-glow'] if glow or only_glow else [])): return
    t = time.time(); W, H = w + margin * 2, h + margin * 2
    if not only_glow:
        if (W, H) not in _blank: _blank[W, H] = lin(frame(W, H, None, (.955, .95, .955), 12)).mean(2, keepdims=True)
        g = WHITE / _blank[W, H]
        def look():
            on_white = srgb(lin(frame(W, H, build, (.955, .95, .955), SAMPLES, shadow)) * g); on_black = srgb(lin(frame(W, H, build, (0, 0, 0), SAMPLES, shadow)) * g)
            a = np.clip((1 - (on_white - on_black).min(2) - .022) / .978, 0, 1); ink = np.clip(on_white - (1 - a)[..., None], 0, None); a = np.clip(np.maximum(a, ink.max(2)), 0, 1); a[a < .008] = 0
            return ink, a
        ink, a = look()
        if dim:
            from PIL import ImageDraw, ImageFilter
            shop.DIM[dim[1]] = dim[2]; ink2, a2 = look(); del shop.DIM[dim[1]]; m = Image.new('L', (a.shape[1], a.shape[0])); d = ImageDraw.Draw(m)
            for q in getattr(dim[0], 'geoms', [dim[0]]):
                d.polygon([((x + W / 2) * SCALE, (H / 2 - y) * SCALE) for x, y in q.exterior.coords], fill=255)
            m = np.asarray(m.filter(ImageFilter.GaussianBlur(.6 * SCALE))) / 255.; a = a * m + a2 * (1 - m); ink = ink * m[..., None] + ink2 * (1 - m[..., None])
        tidy(ink, a, margin, name, 88, seal=seal)
    if glow or only_glow:
        shop.LIT[0] = True; shop.PAPER[0] = (.16, .16, .165); s2 = min(SCALE, 1.5); reset(W, H, SAMPLES + 16, s2); ground(); build(); shop.LIT[0] = False; sc = bpy.context.scene
        for o in list(sc.objects):
            if o.type == 'LIGHT': bpy.data.objects.remove(o)
        n = sc.world.node_tree; n.links.clear(); b = n.nodes['Background']; b.inputs[1].default_value = 0; n.links.new(b.outputs[0], n.nodes['World Output'].inputs[0])
        c = lin(picture()) * gain_glow; c = c / (1 + .35 * c.max(2, keepdims=True)) * 1.25; ink = srgb(np.clip(c, 0, 1)); ink = np.clip(ink - .02, 0, 1); tidy(ink, ink.max(2), margin, name + '-glow', 84, s2)
    TOYS.setdefault(toy, {})[layer] = dict(w=W, h=H, **({'glow': 1} if glow else {'glow': 2} if only_glow else {}), **info); save()
    print(f'{name}: {time.time() - t:.0f} s', flush=True)
def note(toy, **info): TOYS.setdefault(toy, {}).setdefault('info', {}).update(info); save()

if __name__ == "__main__": import toys  # noqa: the toys bake themselves
