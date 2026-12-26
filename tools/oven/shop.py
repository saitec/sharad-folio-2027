"""See-through plastic toys, modelled in code and ray traced with Blender's Cycles.
Units: 1 = 100 px of the finished picture. x right, y up, z towards the eye."""
import math, sys, os
import bpy, bmesh
import numpy as np
from shapely.geometry import Polygon, Point, box
from shapely.ops import unary_union

U = 0.01
WALLS = []  # every clear wall built since this was last emptied: (shape, k). bake.py draws the gloss on them
DIM = {}  # on a dark wall the shadow has to be darker still, or it lights the wall up
SHADE = {}  # how much of the other colours gets through into the shadow; less is a deeper shadow
AMBIENT = 0.15
COL = {  # what is left of the light after a thick wall of it (linear)
    # read off the walls of the six cursors
    'aqua': (0.001, 0.25, 0.36), 'clear': (0.56, 0.565, 0.575), 'orange': (0.86, 0.23, 0.001), 'purple': (0.13, 0.014, 0.42),
    'lime': (0.22, 0.46, 0.002), 'pink': (0.56, 0.014, 0.075), 'smoke': (0.30, 0.32, 0.36), 'red': (0.90, 0.03, 0.02), 'yellow': (0.98, 0.64, 0.012),
    # the companies
    'sun': (0.99, 0.66, 0.02), 'juice': (1.0, 0.70, 0.006), 'ink': (0.030, 0.031, 0.036), 'spud': (0.84, 0.42, 0.045), 'violet': (0.17, 0.022, 0.70),
    'cart': (0.015, 0.19, 0.90), 'scarlet': (0.82, 0.022, 0.018), 'cisco': (0.002, 0.27, 0.62),
}

def reset(w, h, samples=32, scale=2.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    c = sc.cycles
    c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.05
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 14; c.transmission_bounces = 14; c.glossy_bounces = 6; c.transparent_max_bounces = 24
    c.caustics_reflective = False; c.caustics_refractive = True; c.blur_glossy = 0.6; c.sample_clamp_indirect = 6
    sc.render.resolution_x, sc.render.resolution_y = int(w * scale), int(h * scale)
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(w, h) * U; cam.location = (0, 0, 20)
    world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
    # A pale room for matt things to sit in. Shiny things see one that is bright towards the top left and
    # dark towards the bottom right, so an edge is lit by which way it faces and not all the way round
    nt = world.node_tree; n = nt.nodes; L = nt.links; bg = n['Background']; bg.inputs[0].default_value = (0.95, 0.96, 1, 1); bg.inputs[1].default_value = AMBIENT
    room = n.new('ShaderNodeBackground'); tc = n.new('ShaderNodeTexCoord'); dot = n.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = (-.52, .66, .54)
    ramp = n.new('ShaderNodeValToRGB'); mx = n.new('ShaderNodeMixShader'); lp = n.new('ShaderNodeLightPath'); inv = n.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1
    half = n.new('ShaderNodeMath'); half.operation = 'MULTIPLY_ADD'; half.inputs[1].default_value = .5; half.inputs[2].default_value = .5
    L.new(tc.outputs['Generated'], dot.inputs[0]); L.new(dot.outputs['Value'], half.inputs[0]); L.new(half.outputs[0], ramp.inputs[0])
    e = ramp.color_ramp.elements; e[0].position = 0.0; e[0].color = (.20, .20, .22, 1); e[1].position = 1.0; e[1].color = (2.2, 2.2, 2.25, 1)
    for at, v in ((.22, .06), (.45, .10), (.62, .16), (.79, .16), (.88, 1.5)): q = e.new(at); q.color = (v, v, v*1.04, 1)
    L.new(ramp.outputs[0], room.inputs[0]); room.inputs[1].default_value = 1
    L.new(lp.outputs['Is Diffuse Ray'], inv.inputs[1]); L.new(inv.outputs[0], mx.inputs[0]); L.new(bg.outputs[0], mx.inputs[1]); L.new(room.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], n['World Output'].inputs[0])
    def card(at, size, power, col=(1, 1, 1), sy=None, sparkle=False):
        l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = size; l.size_y = sy or size; l.energy = power; l.color = col
        o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = at; o.visible_diffuse = not sparkle
        d = -np.array(at, float); o.rotation_euler = __import__('mathutils').Vector(d).to_track_quat('-Z', 'Y').to_euler(); return o
    k = max(1.0, max(w, h) * U / 10)
    _m.clear()
    # One big soft window at the top left: the shadow falls to the bottom right, with the plastic's colour in it
    card((-7.5 * k, 8 * k, 11 * k), 3.6 * k, 900 * k * k, (1, .985, .96))
    card((8 * k, -5 * k, 8 * k), 3 * k, 45 * k * k, (.95, .97, 1))
    # What the walls mirror: a long window along the top left, and a dim one across from it for the far edge
    card((-6 * k, 7.5 * k, 6 * k), 1.7 * k, 5200 * k * k, (1, 1, 1), 6 * k, True)
    card((7 * k, -8 * k, 4.5 * k), .5 * k, 700 * k * k, (1, 1, 1), 6 * k, True)
    return sc

def mat(name, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    for key, v in k.items():
        s = p.inputs[key.replace('_', ' ')]
        s.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 else v
    return m

_m = {}
def plastic(col, depth=0.34, rough=0.03, bump=True):
    """Clear plastic that colours the light more the further it goes; depth: how far (units) until it is COL"""
    key = ('p', col, depth, rough)
    if key in _m and _m[key].name in bpy.data.materials: return _m[key]
    m = bpy.data.materials.new('plastic ' + col); m.use_nodes = True
    nt = m.node_tree; n = nt.nodes; L = nt.links; n.clear()
    out = n.new('ShaderNodeOutputMaterial')
    c = COL[col]; peak = max(c)
    glass = n.new('ShaderNodeBsdfPrincipled')
    
    # Steep walls swallow light: the thin dark lines that say "clear plastic"
    lw = n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; edge = n.new('ShaderNodeValToRGB'); q = edge.color_ramp.elements
    q[0].position = .30 if col != 'clear' else .42; q[0].color = (1, 1, 1, 1); q[1].position = .92; q[1].color = (*[(.10 + .42 * (v / peak)) if col != 'clear' else .08 for v in c], 1)
    L.new(lw.outputs['Facing'], edge.inputs[0]); L.new(edge.outputs[0], glass.inputs['Base Color'])
    glass.inputs['Transmission Weight'].default_value = 1
    glass.inputs['Roughness'].default_value = rough; glass.inputs['IOR'].default_value = 1.5
    # shadows: light goes through, coloured, and more strongly the steeper the wall
    tr = n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (*[DIM.get(col, 1) * (SHADE.get(col, .74) + (.99 - SHADE.get(col, .74)) * (v / peak) ** .6) for v in c], 1)
    lp = n.new('ShaderNodeLightPath'); mx = n.new('ShaderNodeMixShader')
    side = n.new('ShaderNodeMath'); side.operation = 'MAXIMUM'; L.new(lp.outputs['Is Shadow Ray'], side.inputs[0]); L.new(lp.outputs['Is Diffuse Ray'], side.inputs[1]); L.new(side.outputs[0], mx.inputs[0]); L.new(glass.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs['Surface'])
    ab = n.new('ShaderNodeVolumeAbsorption'); sig = [-math.log(max(v, 0.001)) / (depth * .8) for v in c]; s = max(sig)
    ab.inputs['Density'].default_value = s; ab.inputs['Color'].default_value = (*[1 - v / s for v in sig], 1)
    # The paper doesn't see the colour from the side, or everything would glow like a neon sign
    thin = n.new('ShaderNodeMath'); thin.operation = 'MULTIPLY_ADD'; thin.inputs[1].default_value = -.95 * s; thin.inputs[2].default_value = s
    less = n.new('ShaderNodeMath'); less.operation = 'MULTIPLY_ADD'; less.inputs[1].default_value = -.62 * s
    L.new(lp.outputs['Is Diffuse Ray'], thin.inputs[0]); L.new(thin.outputs[0], less.inputs[2]); L.new(lp.outputs['Is Shadow Ray'], less.inputs[0]); L.new(less.outputs[0], ab.inputs['Density'])
    L.new(ab.outputs[0], out.inputs['Volume'])
    if col == 'glass': # a clear coat and a heavier glass: on a strong page colour the edges have to carry it
        for k_, v_ in (('IOR', 1.62), ('Coat Weight', 1), ('Coat Roughness', .03), ('Coat IOR', 1.7)): glass.inputs[k_].default_value = v_
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 0.8; b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.05; b.inputs['Distance'].default_value = 0.2
        L.new(t.outputs[0], b.inputs['Height']); L.new(b.outputs[0], glass.inputs['Normal'])
    _m[key] = m; return m

PAPER = [(0.955, 0.95, 0.965)]
def paper():
    return mat('paper', Base_Color=PAPER[0], Roughness=1.0, Specular_IOR_Level=0.0)
def white(): return mat('white', Base_Color=(0.66, 0.652, 0.638), Roughness=0.34, Subsurface_Weight=0.2, Subsurface_Scale=0.04, Subsurface_Radius=[1.0, .9, .8])
def pit(): return mat('pit', Base_Color=(.16, .15, .14), Metallic=1.0, Roughness=.55)
def steel(spun=False):
    m = mat('steel', Base_Color=(0.42, 0.43, 0.46), Metallic=1.0, Roughness=0.30)
    if spun:
        p = m.node_tree.nodes['Principled BSDF']; p.inputs['Anisotropic'].default_value = 0.85; p.inputs['Roughness'].default_value = 0.34
        t = m.node_tree.nodes.new('ShaderNodeTangent'); t.direction_type = 'RADIAL'; t.axis = 'Z'; m.node_tree.links.new(t.outputs[0], p.inputs['Tangent'])
    return m
def copper(): return mat('copper', Base_Color=(0.93, 0.36, 0.17), Metallic=1.0, Roughness=0.24)
def gold(): return mat('gold', Base_Color=(0.95, 0.62, 0.22), Metallic=1.0, Roughness=0.22)
LIT = [False]
def lamp(power=6.0, col=(1, .93, .82), day=(.86, .85, .83)):
    """Frosted white by day. In the light-only picture it is what makes the light"""
    if not LIT[0]: return mat('frost', Base_Color=day, Roughness=.42, Subsurface_Weight=.4, Subsurface_Scale=.05, Subsurface_Radius=[1., .9, .8])
    m = bpy.data.materials.new('lamp'); m.use_nodes = True; n = m.node_tree; e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = power
    n.links.new(e.outputs[0], n.nodes['Material Output'].inputs['Surface']); return m
def black(): return mat('black', Base_Color=(0.02, 0.02, 0.022), Roughness=0.35)
def solid(col): return mat('solid ' + col, Base_Color=COL[col], Roughness=0.28, Coat_Weight=0.4, Coat_Roughness=0.1)

def obj(name, verts, faces, m, smooth=40, at=(0, 0, 0)):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.validate(); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth))
    o.location = at; return o

def rrect(w, h, r, n=14):
    p = []
    for cx, cy, a in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(n + 1):
            t = math.radians(a + 90 * i / n); p.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return np.array(p)
def disc(r, n=96): return np.array([(r * math.cos(2*math.pi*i/n), r * math.sin(2*math.pi*i/n)) for i in range(n)])

def loft(name, outline, profile, m, at=(0, 0), z=0, smooth=40):
    """outline: px, counter-clockwise. profile: [(inset, height)] px from the outside bottom, up and in. Closed both ends"""
    P = np.asarray(outline, float); P = P[np.linalg.norm(P - np.roll(P, 1, 0), axis=1) > 0.05]
    profile = [p for i, p in enumerate(profile) if not i or math.dist(p, profile[i-1]) > 1e-3]; a = np.roll(P, 1, 0); b = np.roll(P, -1, 0)
    d1 = P - a; d2 = b - P; d1 /= np.linalg.norm(d1, axis=1)[:, None] + 1e-9; d2 /= np.linalg.norm(d2, axis=1)[:, None] + 1e-9
    nn = np.stack([-(d1 + d2)[:, 1], (d1 + d2)[:, 0]], 1); nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-9
    k = 1 / np.clip((nn * np.stack([-d1[:, 1], d1[:, 0]], 1)).sum(1), 0.3, 1)
    N = len(P); v = []; f = []
    for ins, zz in profile: v += [(*(p + n_ * ins * kk) * U, zz * U) for p, n_, kk in zip(P, nn, k)]
    for j in range(len(profile) - 1):
        for i in range(N): f.append((j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i))
    f.append(tuple(range(N))[::-1]); f.append(tuple((len(profile)-1)*N+i for i in range(N)))
    return obj(name, v, f, m, smooth, (at[0]*U, at[1]*U, z*U))

def arc(i0, z0, i1, z1, bulge, n=6):
    """a quarter-ellipse between two profile points; bulge 'v' leaves going up, 'h' leaves going across"""
    out = []
    for k in range(n + 1):
        t = math.pi / 2 * k / n
        out.append((i0 + (i1-i0) * (1-math.cos(t)), z0 + (z1-z0) * math.sin(t)) if bulge == 'v' else (i0 + (i1-i0) * math.sin(t), z0 + (z1-z0) * (1-math.cos(t))))
    return out

def tray(k=1.0, floor=6, top=34):
    """The wall of the six cursors: a pale flange, one fat round tube, a ledge, then a thin floor.
    One tube, not a stack of beads: it's the light that draws the lines in it"""
    # Its whole width is 36 * k: a corner has to be rounder than that, or the inside folds over itself
    q = lambda a: [(x * k, z) for x, z in a]; low = floor + (top - floor) * .30; brow = floor + (top - floor) * .42
    return q([(1.2, 0), (0, 2)] + arc(0, low * .6, 3.4, low, 'v', 6) + [(6, low + .6)] + arc(6, low + .6, 14.5, top, 'v', 12)
      + arc(14.5, top, 23.5, brow, 'h', 12) + arc(23.5, brow, 25.4, brow - 1.2, 'v', 3) + [(29.6, brow - 1.2)] + arc(29.6, brow - 1.2, 32, floor + 1.5, 'h', 5) + arc(32, floor + 1.5, 36, floor, 'v', 3))

def screw(x, y, r=14, z=6, turn=None, m=None):
    """A satin pan head with a cross sunk into it, sitting in a moulded cup"""
    m = m or steel(); turn = turn if turn is not None else (x * 7 + y * 3) % 90
    s_, w = r * .60, r * .17
    cross = Polygon([(w, w), (w, s_), (-w, s_), (-w, w), (-s_, w), (-s_, -w), (-w, -w), (-w, -s_), (w, -s_), (w, -w), (s_, -w), (s_, w)]).buffer(r * .05, 4).buffer(-r * .16, 8).buffer(r * .16, 8).buffer(r * .14, 8).buffer(-r * .14, 8)
    dome = loft('screw', disc(r, 72), [(0, -2), (0, r * .10)] + arc(0, r * .10, r * .34, r * .42, 'v', 9) + arc(r * .34, r * .42, r * .8, r * .52, 'h', 5), m, (x, y), z)
    for q in (0, 1):   # the cross: straight down, then a narrower pit
        c = np.array(cross.buffer(-r * .055 * q, 6).exterior.coords)[:-1]; c = c if Polygon(c).exterior.is_ccw else c[::-1]
        a = math.radians(turn); c = c @ np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]])
        tool = loft('tool', c, [(0, 0), (0, r)], None, (x, y), z + r * (.20 - .16 * q)); tool.hide_render = True
        if not q: tool.data.materials.append(pit())
        else: tool.data.materials.append(pit())
        b = dome.modifiers.new('cut', 'BOOLEAN'); b.object = tool; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; b.material_mode = 'TRANSFER'
    loft('cup', disc(r * 1.26, 64), [(0, -2), (0, 1)] + arc(0, 1, r * .1, r * .16, 'v', 4) + arc(r * .1, r * .16, r * .24, -.6, 'h', 4), plastic('clear', .8), (x, y), z)
    return dome

def tube(name, pts, r, m, sides=10, closed=False):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r*U; cu.bevel_resolution = 4; cu.use_fill_caps = True
    s = cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u = closed; s.use_smooth = True
    for q, p in zip(s.points, pts): q.co = (p[0]*U, p[1]*U, p[2]*U, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m); return o
def coil(x0, y0, x1, y1, z, r, turns, wire, m):
    a = np.array([x0, y0, z], float); b = np.array([x1, y1, z], float); d = b-a; L = np.linalg.norm(d); d /= L; u = np.array([-d[1], d[0], 0]); w = np.array([0, 0, 1.0])
    n = turns*28; pts = [a + d*L*i/n + r*(u*math.cos(2*math.pi*turns*i/n) + w*math.sin(2*math.pi*turns*i/n)) for i in range(n+1)]
    return tube('coil', pts, wire, m)
def rod(x0, y0, x1, y1, z, r, m): return tube('rod', [(x0, y0, z), (x1, y1, z)], r, m)
def spiral(x, y, z, r0, r1, h, turns, wire, m):
    n = turns*36; return tube('spiral', [(x + (r0+(r1-r0)*i/n)*math.cos(2*math.pi*turns*i/n), y + (r0+(r1-r0)*i/n)*math.sin(2*math.pi*turns*i/n), z+h*i/n) for i in range(n+1)], wire, m)
def cutout(poly, h, m, at=(0, 0), z=0, bevel=1.2):
    """A flat shape (shapely, holes and all) cut from a sheet h thick, with softened edges"""
    cu = bpy.data.curves.new('cutout', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = (h / 2 - bevel) * U; cu.bevel_depth = bevel * U; cu.bevel_resolution = 3; cu.offset = -bevel * U
    for ring in (g for q in getattr(poly, 'geoms', [poly]) for g in (q.exterior, *q.interiors)):
        c = np.array(ring.coords)[:-1]; s = cu.splines.new('POLY'); s.points.add(len(c) - 1); s.use_cyclic_u = True
        for q, p in zip(s.points, c): q.co = (p[0] * U, p[1] * U, 0, 1)
    o = bpy.data.objects.new('cutout', cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    o.location = (at[0] * U, at[1] * U, (z + h / 2) * U); return o
def gear(x, y, r, teeth, m, z=6, h=10, turn=0, spokes=0, extra=None):
    pts = []; t = min(r * .22, r * 3.6 / teeth)
    for i in range(teeth):
        for f_, rr in ((-.30, r - t), (-.15, r), (.15, r), (.30, r - t)):
            a = 2 * math.pi * (i + f_) / teeth + math.radians(turn); pts.append((rr * math.cos(a), rr * math.sin(a)))
    g = Polygon(pts)
    for i in range(spokes):
        a = 2 * math.pi * (i + .5) / spokes + math.radians(turn); g = g.difference(Point(math.cos(a) * r * .52, math.sin(a) * r * .52).buffer(r * .2))
    return cutout(g if extra is None else g.difference(extra), h, m, (x, y), z)
def ghost(o):
    """Not there, except for its shadow: for things that turn, whose picture has none"""
    o.visible_camera = o.visible_glossy = o.visible_transmission = o.visible_diffuse = False; return o
def puff(poly, profile, m, at=(0, 0), z=0, step=.4):
    """loft() for any shape at all, thin arms, holes and inside corners too: how high it is depends only
    on how far the nearest edge is, so the wall runs into every corner the way a mould would"""
    x0, y0, x1, y1 = poly.bounds; xs = np.arange(x0 - 1, x1 + 1 + step, step); ys = np.arange(y0 - 1, y1 + 1 + step, step); w, h = len(xs), len(ys)
    import shapely; from scipy.spatial import cKDTree
    gx, gy = np.meshgrid(xs, ys); P = np.stack([gx.ravel(), gy.ravel()], 1); edge = shapely.segmentize(poly.boundary, .06); far, _ = cKDTree(shapely.get_coordinates(edge)).query(P, workers=-1)
    shapely.prepare(poly); far = far * np.where(shapely.contains_xy(poly, P[:, 0], P[:, 1]), 1, -1); q = np.maximum.accumulate(np.array([p[0] for p in profile]) + np.arange(len(profile)) * 1e-6)
    H = np.where(far > 0, np.interp(far, q, [p[1] for p in profile]), -3 - z)
    i = np.arange(w * h).reshape(h, w); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); f = f[(far[f] > 0).any(1)]
    used, back = np.unique(f, return_inverse=True); f = back.reshape(-1, 4); n = len(used)
    top = np.column_stack([P[used] * U, H[used] * U]); me = bpy.data.meshes.new('puff'); me.from_pydata(top.tolist(), [], f.tolist()); me.materials.append(m); me.update(); me.shade_smooth()
    o = bpy.data.objects.new('puff', me); bpy.context.scene.collection.objects.link(o); o.location = (at[0] * U, at[1] * U, z * U); return o
def ground():
    s = 60; return obj('paper', [(-s, -s, -.02), (s, -s, -.02), (s, s, -.02), (-s, s, -.02)], [(0, 1, 2, 3)], paper())
def shoot(path):
    bpy.context.scene.render.filepath = path; bpy.context.scene.render.image_settings.file_format = 'PNG'; bpy.context.scene.render.image_settings.color_depth = '16'; bpy.ops.render.render(write_still=True)
