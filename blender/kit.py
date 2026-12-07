"""Kampüs Baronu Blender betikleri için ortak araçlar.

Eksenler: Blender'da +X sağ, +Z yukarı; glTF'e çıkarken Y yukarı olur ve Blender -Y yönü
three.js'te +Z'ye döner. Bu yüzden binaların ÖN yüzü Blender'da -Y'ye bakar.
"""
import bpy, bmesh, math, os

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()

def _lin(hexc):
    c = tuple(int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

_mats = {}
def mat(name, color, rough=0.6, metal=0.0, emit=None, strength=1.0):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*_lin(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*_lin(emit), 1)
        b.inputs['Emission Strength'].default_value = strength
    _mats[name] = m
    return m

def finish(obj, m, parent, bevel=0.0, seg=1, smooth=False, angle=40):
    obj.data.materials.append(m)
    if bevel:
        mod = obj.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = seg
        mod.limit_method = 'ANGLE'
    if smooth:
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
        obj.select_set(False)
    obj.parent = parent
    return obj

def box(parent, m, size, loc, bevel=0.0, rot=(0, 0, 0), seg=1):
    """size=(gx, gy, gz), loc = merkez."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return finish(o, m, parent, bevel, seg)

def block(parent, m, x, y, z, w, d, h, bevel=0.0):
    """Ön-sol-alt köşeden değil: x merkez, y ön yüz (arkaya doğru d), z taban."""
    return box(parent, m, (w, d, h), (x, y + d / 2, z + h / 2), bevel)

def cyl(parent, m, r, depth, loc, rot=(0, 0, 0), verts=16, bevel=0.0, r2=None, smooth=True):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    return finish(bpy.context.object, m, parent, bevel, 1, smooth=smooth, angle=50)

def sphere(parent, m, r, loc, seg=12, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(4, seg // 2), radius=r, location=loc)
    o = bpy.context.object
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    return finish(o, m, parent, smooth=True, angle=180)

def dome(parent, m, r, loc, seg=16, height=1.0):
    """Yarım küre kubbe (tabanı loc'ta)."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    o = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()
    o.scale = (1, 1, height)
    bpy.ops.object.transform_apply(scale=True)
    return finish(o, m, parent, smooth=True, angle=180)

def prism(parent, m, w, d, h, loc, axis='x'):
    """Üçgen kesitli çatı (beşik çatı). axis: mahyanın uzandığı eksen."""
    me = bpy.data.meshes.new('cati')
    bm = bmesh.new()
    if axis == 'x':
        pts = [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0), (-w / 2, 0, h), (w / 2, 0, h)]
        faces = [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]
    else:
        pts = [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0), (0, -d / 2, h), (0, d / 2, h)]
        faces = [(0, 1, 4), (3, 5, 2), (0, 4, 5, 3), (1, 2, 5, 4), (0, 3, 2, 1)]
    vs = [bm.verts.new(p) for p in pts]
    for f in faces:
        bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('cati', me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    return finish(o, m, parent)

def hip(parent, m, w, d, h, loc):
    """Kırma çatı (dört yana eğimli)."""
    me = bpy.data.meshes.new('kirma')
    bm = bmesh.new()
    r = min(w, d) / 2
    pts = [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0),
           (-(w / 2 - r), 0, h), ((w / 2 - r), 0, h)] if w >= d else \
          [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0),
           (0, -(d / 2 - r), h), (0, (d / 2 - r), h)]
    vs = [bm.verts.new(p) for p in pts]
    if w >= d:
        faces = [(0, 1, 5, 4), (2, 3, 4, 5), (3, 0, 4), (1, 2, 5), (0, 3, 2, 1)]
    else:
        faces = [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5), (0, 3, 2, 1)]
    for f in faces:
        bm.faces.new([vs[i] for i in f])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('kirma', me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    return finish(o, m, parent)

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

def root(name):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    return e

def marker(parent, name, loc, width=2.4):
    """Oyunun tabela koyacağı yer (glTF'te boş düğüm). scale.x = tabela genişliği."""
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = loc
    e.scale = (width, 1, 1)
    e.parent = parent
    return e

def merge(p):
    """Değiştiricileri uygula, aynı malzemeli parçaları tek nesnede birleştir (az çizim çağrısı)."""
    meshes = [c for c in p.children if c.type in ('MESH', 'CURVE', 'FONT')]
    bpy.ops.object.select_all(action='DESELECT')
    for c in meshes:
        c.select_set(True)
    if not meshes:
        return
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.convert(target='MESH')
    groups = {}
    for c in [c for c in p.children if c.type == 'MESH']:
        key = c.material_slots[0].material.name if c.material_slots and c.material_slots[0].material else ''
        groups.setdefault(key, []).append(c)
    for key, objs in groups.items():
        if len(objs) < 2:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
    bpy.ops.object.select_all(action='DESELECT')

def export_glb(p, path):
    bpy.ops.object.select_all(action='DESELECT')
    p.select_set(True)
    for c in p.children_recursive:
        c.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                              export_apply=True, export_yup=True)
    tris = 0
    dg = bpy.context.evaluated_depsgraph_get()
    for c in p.children_recursive:
        if c.type == 'MESH':
            ev = c.evaluated_get(dg)
            tris += sum(len(poly.vertices) - 2 for poly in ev.data.polygons)
    meshes = sum(1 for c in p.children_recursive if c.type == 'MESH')
    print('DISA AKTARILDI %-22s %6d ucgen %3d parca %7.1f KB' % (os.path.basename(path), tris, meshes, os.path.getsize(path) / 1024))
