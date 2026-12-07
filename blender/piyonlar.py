"""Kampüs Baronu — 6 piyonun Blender modeli.

Çalıştır:  blender --background --factory-startup --python blender/piyonlar.py -- [--render]
Çıktı:     public/models/piyon-<anahtar>.glb  (+ --render ile blender/onizleme/piyonlar.png)

Ölçek three.js tarafıyla aynı: taban yarıçapı 0.5, yukarı yön Y (glTF dönüşümü).
Taban diskinin malzemesi "Oyuncu" adını taşır; oyun bunu oyuncu rengine boyar.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'public', 'models')
PREVIEW = os.path.join(ROOT, 'blender', 'onizleme')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

# ------------------------------------------------------------------ yardımcılar
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

_mats = {}
def mat(name, color, rough=0.5, metal=0.0, emit=None, strength=1.0):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    c = tuple(int(color[i:i + 2], 16) / 255 for i in (1, 3, 5))
    c = tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)  # sRGB -> doğrusal
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        e = tuple(int(emit[i:i + 2], 16) / 255 for i in (1, 3, 5))
        b.inputs['Emission Color'].default_value = (*e, 1)
        b.inputs['Emission Strength'].default_value = strength
    _mats[name] = m
    return m

def finish(obj, m, parent, bevel=0.0, seg=2, smooth=True, angle=40):
    obj.data.materials.append(m)
    if bevel:
        mod = obj.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = seg
        mod.limit_method = 'ANGLE'
        mod.harden_normals = False
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if smooth:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    obj.select_set(False)
    obj.parent = parent
    return obj

def box(parent, m, size, loc, bevel=0.02, rot=(0, 0, 0), seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return finish(o, m, parent, bevel, seg)

def cyl(parent, m, r, depth, loc, rot=(0, 0, 0), verts=32, bevel=0.0, r2=None, seg=2):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    return finish(bpy.context.object, m, parent, bevel, seg)

def sphere(parent, m, r, loc, seg=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    return finish(bpy.context.object, m, parent, smooth=True, angle=180)

def text(parent, m, body, size, loc, rot, depth=0.006):
    cu = bpy.data.curves.new('yazi', 'FONT')
    cu.body = body
    cu.size = size
    cu.extrude = depth
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    o = bpy.data.objects.new('yazi', cu)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o.select_set(False)
    o.data.materials.append(m)
    o.parent = parent
    return o

def star_mesh(name, r_out, r_in, depth, points=5):
    """Ortası kabarık, köşeli klasik 3B yıldız (XZ düzleminde, ön yüz -Y)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rim = []
    for i in range(points * 2):
        a = math.pi / 2 + i * math.pi / points
        r = r_out if i % 2 == 0 else r_in
        rim.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    front = bm.verts.new((0, -depth, 0))
    back = bm.verts.new((0, depth, 0))
    n = len(rim)
    for i in range(n):
        bm.faces.new((rim[i], rim[(i + 1) % n], front))
        bm.faces.new((rim[(i + 1) % n], rim[i], back))
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o

def root(key):
    e = bpy.data.objects.new('piyon-' + key, None)
    bpy.context.collection.objects.link(e)
    return e

# ------------------------------------------------------------------ ortak taban
def base(p):
    player = mat('Oyuncu', '#ffffff', 0.32, 0.0)
    trim = mat('Altin', '#f2c14e', 0.3, 0.85)
    cyl(p, player, 0.5, 0.09, (0, 0, 0.045), verts=48, bevel=0.025, seg=3)
    cyl(p, trim, 0.455, 0.012, (0, 0, 0.096), verts=48)
    cyl(p, player, 0.43, 0.02, (0, 0, 0.1), verts=48, bevel=0.008)

# ------------------------------------------------------------------ piyonlar
def wheels(p, xs, W, r=0.1, z=0.21, arch=True):
    rubber = mat('Lastik', '#1d1f22', 0.85)
    hub = mat('Jant', '#b8c2c8', 0.25, 0.9)
    dark = mat('Koyu', '#2a2f35', 0.6)
    for x in xs:
        for s in (-1, 1):
            cyl(p, rubber, r, 0.07, (x, s * (W / 2 - 0.02), z), rot=(math.radians(90), 0, 0), verts=20, bevel=0.02)
            cyl(p, hub, r * 0.55, 0.075, (x, s * (W / 2 - 0.02), z), rot=(math.radians(90), 0, 0), verts=16, bevel=0.01)
        if arch:
            box(p, dark, (r * 2.6, W + 0.004, 0.06), (x, 0, z + r * 0.9), bevel=0.02)

def bus(p):
    """İETT sarısı solo otobüs (Otokar Kent 290LF / Mercedes Conecto çizgisi). Ön +X, kapılar sağda (-Y)."""
    L, H, W, Z0 = 1.2, 0.52, 0.46, 0.21
    yellow = mat('IETT Sari', '#ffcc00', 0.3)
    glass = mat('Siyah Cam', '#0f1317', 0.08, 0.2)
    white = mat('Beyaz', '#f4f4f0', 0.4)
    ink = mat('Murekkep', '#15181c', 0.5)
    light = mat('Far', '#fff6d8', 0.2, emit='#ffe9a8', strength=4)
    tail = mat('Stop', '#ff3b3b', 0.3, emit='#ff2020', strength=2.5)
    led = mat('Tabela', '#ff9d2e', 0.3, emit='#ffa640', strength=6)
    box(p, yellow, (L, W, H), (0, 0, Z0 + H / 2), bevel=0.06, seg=3)
    # tavan: açık gri, klima kutusu
    box(p, white, (L - 0.03, W - 0.03, 0.02), (0, 0, Z0 + H + 0.004), bevel=0.008)
    box(p, white, (0.34, 0.32, 0.06), (-0.08, 0, Z0 + H + 0.04), bevel=0.025)
    # yanlarda kesintisiz siyah pencere bandı
    box(p, glass, (L - 0.1, W + 0.012, 0.24), (0.01, 0, Z0 + 0.385), bevel=0.018)
    # pencere altında İETT dama şeridi (iki sıra beyaz kare)
    q = 0.022
    n = int((L - 0.3) / (2 * q))
    for side in (-1, 1):
        for row in range(2):
            for i in range(n):
                x = -L / 2 + 0.1 + (2 * i + row) * q
                z = Z0 + 0.252 - row * q
                box(p, white, (q, 0.004, q), (x, side * (W / 2 + 0.002), z), bevel=0)
    # ön: büyük siyah cam + LED hat tabelası + farlar + İETT yazısı
    box(p, glass, (0.02, W - 0.04, 0.3), (L / 2 + 0.002, 0, Z0 + 0.35), bevel=0.012)
    box(p, ink, (0.012, 0.34, 0.06), (L / 2 + 0.012, 0, Z0 + 0.465), bevel=0.004)
    text(p, led, '41AT', 0.05, (L / 2 + 0.02, 0, Z0 + 0.465), (math.radians(90), 0, math.radians(90)), depth=0.002)
    text(p, ink, 'İETT', 0.04, (L / 2 + 0.003, 0.0, Z0 + 0.13), (math.radians(90), 0, math.radians(90)), depth=0.003)
    for s in (-1, 1):
        box(p, light, (0.02, 0.075, 0.035), (L / 2 + 0.002, s * 0.16, Z0 + 0.08), bevel=0.01)
        box(p, tail, (0.02, 0.045, 0.1), (-L / 2 - 0.002, s * 0.18, Z0 + 0.2), bevel=0.008)
        box(p, ink, (0.025, 0.02, 0.1), (L / 2 + 0.05, s * (W / 2 + 0.01), Z0 + 0.43), bevel=0.006)  # ayna
        box(p, ink, (0.06, 0.012, 0.012), (L / 2 + 0.025, s * (W / 2 + 0.005), Z0 + 0.49), bevel=0)
    # arka cam
    box(p, glass, (0.012, W - 0.1, 0.16), (-L / 2 - 0.001, 0, Z0 + 0.41), bevel=0.01)
    # kapılar: sağ yanda ön (ön tekerin önünde) ve orta; çift kanat
    for x in (L / 2 - 0.12, -0.04):
        box(p, glass, (0.15, 0.014, H - 0.08), (x, -W / 2 - 0.003, Z0 + 0.03 + (H - 0.08) / 2), bevel=0.006)
        box(p, yellow, (0.008, 0.018, H - 0.08), (x, -W / 2 - 0.005, Z0 + 0.03 + (H - 0.08) / 2), bevel=0)
    wheels(p, [L / 2 - 0.3, -L / 2 + 0.26], W)

def metro(p):
    """M1 hattının ABB/SGP hafif metro aracı: gümüş gövde, alt turuncu, üst açık mavi şerit."""
    L, H, W, Z0 = 1.32, 0.5, 0.44, 0.21
    silver = mat('Metro Gumus', '#a9b0b6', 0.32, 0.6)
    orange = mat('Metro Turuncu', '#e8741e', 0.4)
    blue = mat('Metro Mavi', '#4aa3d6', 0.4)
    glass = mat('Siyah Cam', '#0f1317', 0.08, 0.2)
    ink = mat('Murekkep', '#15181c', 0.5)
    seam = mat('Koyu', '#2a2f35', 0.6)
    hub = mat('Jant', '#b8c2c8', 0.25, 0.9)
    light = mat('Far', '#fff6d8', 0.2, emit='#ffe9a8', strength=4)
    led = mat('Tabela', '#ff9d2e', 0.3, emit='#ffa640', strength=6)
    red = mat('M1 Kirmizi', '#e3262e', 0.4)
    box(p, silver, (L, W, H), (0, 0, Z0 + H / 2), bevel=0.05, seg=3)
    box(p, orange, (L + 0.006, W + 0.008, 0.075), (0, 0, Z0 + 0.1), bevel=0.01)
    box(p, blue, (L + 0.006, W + 0.008, 0.02), (0, 0, Z0 + H - 0.055), bevel=0.004)
    # yan pencereler (iki yanda simetrik) ve kapılar
    doors = [-0.33, 0.22]
    xs = [x for x in [-0.56, -0.47, -0.19, -0.05, 0.08, 0.36, 0.47] ]
    for x in xs:
        box(p, glass, (0.085, W + 0.01, 0.14), (x, 0, Z0 + 0.32), bevel=0.014)
    for x in doors:
        box(p, seam, (0.16, W + 0.012, 0.37), (x, 0, Z0 + 0.04 + 0.185), bevel=0.006)
        box(p, silver, (0.072, W + 0.016, 0.355), (x - 0.039, 0, Z0 + 0.045 + 0.1775), bevel=0.004)
        box(p, silver, (0.072, W + 0.016, 0.355), (x + 0.039, 0, Z0 + 0.045 + 0.1775), bevel=0.004)
        for d in (-0.039, 0.039):
            box(p, glass, (0.045, W + 0.02, 0.13), (x + d, 0, Z0 + 0.32), bevel=0.008)
    # ön yüz: büyük ön cam, yan küçük cam, LED tabela, geniş farlar, M1A rozeti
    fx = L / 2 + 0.003
    box(p, glass, (0.012, 0.25, 0.17), (fx, 0.06, Z0 + 0.3), bevel=0.012)
    box(p, glass, (0.012, 0.085, 0.17), (fx, -0.15, Z0 + 0.3), bevel=0.012)
    box(p, ink, (0.012, 0.22, 0.05), (fx + 0.002, 0.04, Z0 + 0.43), bevel=0.004)
    text(p, led, 'M1A', 0.042, (fx + 0.009, 0.04, Z0 + 0.43), (math.radians(90), 0, math.radians(90)), depth=0.002)
    for s in (-1, 1):
        box(p, light, (0.012, 0.11, 0.028), (fx, s * 0.12, Z0 + 0.19), bevel=0.008)
    cyl(p, red, 0.032, 0.008, (fx + 0.002, 0.0, Z0 + 0.19), rot=(0, math.radians(90), 0), verts=24)
    # alt etek, bojiler, küçük ray tekerleri
    box(p, seam, (L - 0.14, W - 0.08, 0.05), (0, 0, Z0 - 0.005), bevel=0.01)
    for x in (-0.42, 0.42):
        box(p, seam, (0.3, W - 0.04, 0.07), (x, 0, 0.18), bevel=0.012)
    wheels(p, [-0.5, -0.34, 0.34, 0.5], W - 0.02, r=0.065, z=0.175, arch=False)
    # pantograf (M1 havai hattan beslenir)
    box(p, seam, (0.28, 0.2, 0.03), (0.08, 0, Z0 + H + 0.015), bevel=0.01)
    for a in (35, -35):
        box(p, hub, (0.2, 0.016, 0.016), (0.08, 0, Z0 + H + 0.08), bevel=0.004, rot=(0, math.radians(a), 0))
    box(p, hub, (0.04, 0.24, 0.014), (0.08, 0, Z0 + H + 0.14), bevel=0.004)
    # arka: vagon körüğü
    box(p, seam, (0.05, W - 0.08, H - 0.1), (-L / 2 - 0.02, 0, Z0 + H / 2), bevel=0.015)

def tree(p):
    trunk = mat('Govde Kahve', '#6b4527', 0.9)
    greens = [mat('Yesil %d' % i, c, 0.75) for i, c in enumerate(['#1f5c45', '#26704f', '#2f8459', '#3a9764'])]
    gold = mat('Altin', '#f2c14e', 0.3, 0.85)
    baubles = [mat('Top %d' % i, c, 0.18, 0.4) for i, c in enumerate(['#e63946', '#3ee6ff', '#ffc83d', '#ff4f9a'])]
    cyl(p, trunk, 0.06, 0.25, (0, 0, 0.22), verts=16, r2=0.05, bevel=0.01)
    tiers = [(0.4, 0.34, 0.24), (0.33, 0.33, 0.44), (0.26, 0.3, 0.63), (0.18, 0.28, 0.8)]
    for k, (r, h, z) in enumerate(tiers):
        o = cyl(p, greens[k], r, h, (0, 0, z + h / 2), verts=14, r2=0.02, bevel=0.012)
        o.rotation_euler.z = k * 0.4
        # tomurcuk gibi kenar kıvrımı: alt kenarı dalgalandır
        me = o.data
        for v in me.vertices:
            if v.co.z < -h / 2 + 0.01:
                a = math.atan2(v.co.y, v.co.x)
                v.co.z -= 0.025 * (1 + math.sin(a * 7)) / 2
    # yaldızlı sarmal girland
    cu = bpy.data.curves.new('girland', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = 0.012
    cu.bevel_resolution = 1
    sp = cu.splines.new('POLY')
    pts = []
    steps = 90
    for i in range(steps):
        t = i / (steps - 1)
        z = 0.3 + t * 0.7
        env = max([tr * (1 - (z - tz) / th) for tr, th, tz in tiers if tz <= z <= tz + th] or [0.05])
        r = env * 0.9 + 0.012
        a = t * math.pi * 2 * 2.6
        pts.append((math.cos(a) * r, math.sin(a) * r, z))
    sp.points.add(len(pts) - 1)
    for pt, co in zip(sp.points, pts):
        pt.co = (*co, 1)
    g = bpy.data.objects.new('girland', cu)
    bpy.context.collection.objects.link(g)
    bpy.context.view_layer.objects.active = g
    g.select_set(True)
    bpy.ops.object.convert(target='MESH')
    g.select_set(False)
    g.data.materials.append(gold)
    g.parent = p
    # süs topları
    import random
    rnd = random.Random(7)
    for k, (r, h, z) in enumerate(tiers):
        for i in range(5):
            a = i * 2 * math.pi / 5 + k * 0.7 + rnd.uniform(-0.2, 0.2)
            rr = r * 0.82
            sphere(p, baubles[(i + k) % 4], 0.037, (math.cos(a) * rr, math.sin(a) * rr, z + 0.03))
    # tepede yıldız
    s = star_mesh('yildiz', 0.14, 0.06, 0.045)
    s.location = (0, 0, 1.18)
    finish(s, gold, p, smooth=False)

def cup(p):
    paper = mat('Karton', '#f1ebe0', 0.7)
    sleeve = mat('Kilif', '#b98a55', 0.85)
    lid = mat('Kapak', '#f7f5f0', 0.35)
    brand = mat('Logo', '#1d1a17', 0.5)
    hole = mat('Koyu', '#2a2f35', 0.6)
    cyl(p, paper, 0.22, 0.82, (0, 0, 0.11 + 0.41), r2=0.3, verts=40, bevel=0.01)
    cyl(p, sleeve, 0.262, 0.34, (0, 0, 0.11 + 0.42), r2=0.288, verts=40, bevel=0.008)
    # kapak: kalın halka + kubbemsi üst + içme ağzı
    cyl(p, lid, 0.318, 0.06, (0, 0, 0.95), verts=40, bevel=0.02)
    cyl(p, lid, 0.29, 0.06, (0, 0, 1.0), r2=0.24, verts=40, bevel=0.015)
    box(p, hole, (0.1, 0.03, 0.02), (0, -0.19, 1.03), bevel=0.01)
    # kılıf üstünde marka (önde, -Y)
    text(p, brand, '21co', 0.15, (0, -0.282, 0.52), (math.radians(90), 0, 0), depth=0.01)
    # buhar: üç yumuşak kıvrım
    steam = mat('Buhar', '#ffffff', 0.9)
    for i, (x, h) in enumerate([(-0.07, 0.22), (0.05, 0.28), (0.13, 0.18)]):
        cu = bpy.data.curves.new('buhar', 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = 0.014
        cu.bevel_resolution = 1
        sp = cu.splines.new('POLY')
        pts = [(x + 0.035 * math.sin(t * 6 + i), 0.02 * i, 1.08 + t * h) for t in [j / 14 for j in range(15)]]
        sp.points.add(len(pts) - 1)
        for pt, co in zip(sp.points, pts):
            pt.co = (*co, 1)
        o = bpy.data.objects.new('buhar', cu)
        bpy.context.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.convert(target='MESH')
        o.select_set(False)
        o.data.materials.append(steam)
        o.parent = p

def star(p):
    gold = mat('Altin', '#f2c14e', 0.3, 0.85)
    dark = mat('Koyu', '#2a2f35', 0.6)
    cyl(p, gold, 0.1, 0.06, (0, 0, 0.14), verts=32, bevel=0.015)
    cyl(p, gold, 0.035, 0.56, (0, 0, 0.39), verts=20, bevel=0.008)
    s = star_mesh('yildiz', 0.46, 0.2, 0.13)
    s.location = (0, 0, 0.84)
    finish(s, gold, p, smooth=False)

def cap(p):
    navy = mat('Kep', '#1c2747', 0.55)
    gold = mat('Altin', '#f2c14e', 0.3, 0.85)
    cyl(p, navy, 0.25, 0.3, (0, 0, 0.11 + 0.15), r2=0.27, verts=48, bevel=0.02)
    board = box(p, navy, (0.78, 0.78, 0.045), (0, 0, 0.45), bevel=0.012,
                rot=(math.radians(8), 0, math.radians(45)))
    cyl(p, gold, 0.04, 0.03, (0, 0, 0.49), verts=20, bevel=0.01)
    # püskül ipi: düğmeden köşeye, sonra aşağı
    corner = Vector((0.0, -0.52, 0.42))
    cu = bpy.data.curves.new('ip', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = 0.012
    cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    pts = [(0, 0, 0.5), (0, -0.26, 0.48), (0, -0.48, 0.45), (0, -0.53, 0.38), (0, -0.53, 0.28)]
    sp.points.add(len(pts) - 1)
    for pt, co in zip(sp.points, pts):
        pt.co = (*co, 1)
    o = bpy.data.objects.new('ip', cu)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o.select_set(False)
    o.data.materials.append(gold)
    o.parent = p
    cyl(p, gold, 0.035, 0.03, (0, -0.53, 0.27), verts=16, bevel=0.008)
    cyl(p, gold, 0.03, 0.14, (0, -0.53, 0.19), r2=0.05, verts=20, bevel=0.005)

PIECES = [('bus', bus), ('train', metro),
          ('treeStar', tree), ('coffee', cup), ('star', star), ('cap', cap)]

# ------------------------------------------------------------------ çalıştır
def export(p, key, name=None):
    bpy.ops.object.select_all(action='DESELECT')
    p.select_set(True)
    for c in p.children_recursive:
        c.select_set(True)
    path = os.path.join(OUT, name or 'piyon-%s.glb' % key)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                              export_apply=True, export_yup=True)
    tris = 0
    dg = bpy.context.evaluated_depsgraph_get()
    for c in p.children_recursive:
        if c.type == 'MESH':
            ev = c.evaluated_get(dg)
            tris += sum(len(poly.vertices) - 2 for poly in ev.data.polygons)
    print('DISA AKTARILDI %-9s %6d ucgen %7.1f KB' % (key, tris, os.path.getsize(path) / 1024))

def showcase(roots):
    sc = bpy.context.scene
    colors = ['#e6194b', '#2fa84f', '#3b6fe0', '#f58231', '#8e3ccb', '#17b5c9']
    # her piyona ayrı oyuncu rengi: Oyuncu malzemesini kopyala
    for i, p in enumerate(roots):
        tint = mat('Oyuncu %d' % i, colors[i], 0.32)
        for c in p.children_recursive:
            if c.type == 'MESH':
                for j, slot in enumerate(c.material_slots):
                    if slot.material and slot.material.name == 'Oyuncu':
                        c.material_slots[j].material = tint
        p.location = (i * 1.55 - 3.875, 0, 0)
        if i < 2:
            p.rotation_euler.z = math.radians(-35)
        if '--araclar' in ARGS:  # yalnız otobüs ve metro, yakın plan
            if i >= 2:
                p.hide_render = True
                for c in p.children_recursive:
                    c.hide_render = True
            else:
                p.location = (i * 1.7 - 0.85, 0, 0)
                p.rotation_euler.z = math.radians(-32)
    floor = mat('Zemin', '#0b1330', 0.35, 0.0)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    bpy.context.object.data.materials.append(floor)
    w = bpy.data.worlds.new('dunya')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.004, 0.007, 0.02, 1)
    sc.world = w
    def lamp(name, kind, energy, color, loc, rot, size=1.0):
        d = bpy.data.lights.new(name, kind)
        d.energy = energy
        d.color = color
        if kind == 'AREA':
            d.size = size
        o = bpy.data.objects.new(name, d)
        sc.collection.objects.link(o)
        o.location, o.rotation_euler = loc, rot
    lamp('anahtar', 'AREA', 900, (1, 0.93, 0.82), (-3, -4, 5), (math.radians(50), 0, math.radians(-35)), 4)
    lamp('camgobegi', 'AREA', 500, (0.25, 0.9, 1), (5, 3, 2.5), (math.radians(70), 0, math.radians(120)), 3)
    lamp('pembe', 'AREA', 350, (1, 0.31, 0.6), (-5, 4, 2), (math.radians(70), 0, math.radians(-130)), 3)
    cam = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera'))
    sc.collection.objects.link(cam)
    cam.data.lens = 38
    cam.location = (0.0, -10.5, 4.6)
    target = Vector((0, 0, 0.5))
    if '--araclar' in ARGS:
        cam.data.lens = 50
        cam.location = (0.4, -4.6, 1.9)
        target = Vector((0.1, 0, 0.42))
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 1800, 760
    sc.view_settings.view_transform = 'AgX'
    os.makedirs(PREVIEW, exist_ok=True)
    sc.render.filepath = os.path.join(PREVIEW, 'araclar.png' if '--araclar' in ARGS else 'piyonlar.png')
    bpy.ops.render.render(write_still=True)
    print('RENDER', sc.render.filepath)

def main():
    reset()
    os.makedirs(OUT, exist_ok=True)
    roots = []
    for key, build in PIECES:
        p = root(key)
        base(p)
        build(p)
        export(p, key)
        roots.append(p)
    # kampüs halkasında dönen 41AT: tabansız, tekerlekler y=0'a oturur
    ring = root('arac-41at')
    bus(ring)
    for c in ring.children:
        c.location.z -= 0.11
    export(ring, '41at', 'arac-41at.glb')
    if '--render' in ARGS:
        for o in [ring, *ring.children_recursive]:
            o.hide_render = True
    if '--render' in ARGS:
        showcase(roots)

main()
