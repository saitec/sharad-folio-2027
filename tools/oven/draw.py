"""Outlines: company marks and letters, as shapely shapes round (0, 0), y up."""
import re, math, pathlib, numpy as np, shapely.affinity as aff
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union
from svgpathtools import parse_path, Line
HERE = pathlib.Path(__file__).parent

from shapely.geometry import LinearRing
def rings(d):
    out = []
    for sub in parse_path(d).continuous_subpaths():
        pts = [s.point(i / n) for s in sub for n in [1 if isinstance(s, Line) else 28] for i in range(n)]
        p = [(z.real, -z.imag) for z in pts]
        if len(p) > 3: out.append((Polygon(p).buffer(0), LinearRing(p).is_ccw))
    return out
def solid_of(d):
    """Rings that turn one way are ink, the other way are holes. Ink may overlap: a 4 is drawn as two pieces"""
    R = rings(d); ink = max(R, key=lambda r: r[0].area)[1]
    return unary_union([r for r, t in R if t == ink]).difference(unary_union([r for r, t in R if t != ink]))
def paths(file): return re.findall(r'<path[^>]*?\sd="([^"]+)"', (HERE / 'logos' / file).read_text())
def fitter(shape, w=None, h=None):
    x0, y0, x1, y1 = shape.bounds; k = w / (x1 - x0) if w else h / (y1 - y0); m = [k, 0, 0, k, -k * (x0 + x1) / 2, -k * (y0 + y1) / 2]
    f = lambda p: aff.affine_transform(p, m); f.pt = lambda x, y: (k * x + m[4], -k * y + m[5]); f.k = k; return f
def soften(p, out=2.0, inn=2.0): p = p.buffer(-out, 24).buffer(out, 24); return p.buffer(inn, 24).buffer(-inn, 24)
def parts(g): return list(getattr(g, 'geoms', [g]))
def biggest(g): return max(parts(g), key=lambda q: q.area)
def trace(png, lo, h):
    """A mark that only exists as a small picture: follow its edge at a fraction of a pixel, then calm the curve"""
    from skimage import io, filters, measure
    a = io.imread(HERE / 'logos' / png)[..., :3].mean(-1); a = np.pad(filters.gaussian(np.kron(a, np.ones((4, 4))), 3.4, preserve_range=True), 8)
    P = [Polygon(np.stack([q[:, 1], -q[:, 0]], 1)).buffer(0) for q in measure.find_contours(a, lo) if len(q) > 60]; P = [p for p in P if p.area > 800]; f = fitter(unary_union(P), h=h)
    return [f(p).simplify(.1) for p in sorted(P, key=lambda p: -p.area)]
def words(text, h, weight=600):
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    from fontTools.pens.svgPathPen import SVGPathPen
    f = instantiateVariableFont(TTFont(HERE / 'inter-tight.woff2'), {'wght': weight}); G = f.getGlyphSet(); m = f.getBestCmap(); x = 0; out = []
    for ch in text: p = SVGPathPen(G); G[m[ord(ch)]].draw(p); q = solid_of(p.getCommands()); out.append(aff.translate(aff.scale(q, 1, -1, origin=(0, 0)), x)); x += G[m[ord(ch)]].width
    q = unary_union(out).buffer(4, 8).buffer(-4, 8); return fitter(q, h=h)(q)
