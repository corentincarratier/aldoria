"""À lancer sur la source maisons-textures-discretes.blend, via Blender en arrière-plan."""
from pathlib import Path
import json
import struct
import zlib
from collections import defaultdict

import bpy
import numpy as np
from mathutils import Matrix, Vector, geometry

root = Path(__file__).resolve().parents[2]
output = root / 'godot/brune-environment/bibliotheque/modeles'
scene = bpy.context.scene
group = scene.collection.children['01 · Chêne et prune']
parts = [obj for obj in group.objects if obj.type == 'MESH']
pivot, = (obj for obj in group.objects if obj.type == 'EMPTY')
assert len(parts) == 23
reference_mat = parts[0].material_slots[0].material
assert all(obj.material_slots[0].material == reference_mat for obj in parts)
assert bpy.context.mode == 'OBJECT'
variant_ids = {
    'maison-brune': None,
    'maison-brune-noyer': 'Noyer et ardoise',
    'maison-brune-mousse': 'Chêne clair et mousse',
    'maison-brune-terre-cuite': 'Brun fumé et terre cuite',
}
variant_colors = {id: [] for id in variant_ids}
piece_groups = {
    'cheminee': ('Cheminée en grès sur le versant ouest',),
    'mur-auvent': ('Mur à deux fenêtres et auvent · ouest',),
    'porte-arche': ('Entrée · porte sous arche',),
    'fenetre-haute': ('Fenêtre haute · grenier',),
    'fenetre-carree': ('Fenêtre carrée · façade gauche',),
    'toit-pignon': ('Toiture · pignon, chevrons et tuiles',),
    'poutre-courte': ('Poutre courte · allège arrière',),
    'poutre-moyenne': ('Poutre moyenne · rive latérale ouest',),
    'poutre-longue': ('Poutre longue · sablière sur rue',),
    'facade': ('Entrée · porte sous arche', 'Fenêtre carrée · façade gauche',
               'Fenêtre carrée · façade droite', 'Fenêtre haute · grenier', 'Poutre longue · sablière sur rue',
               'Remplissages et colombages de façade'),
    'facade-arriere': ('Poutre longue · sablière arrière', 'Poutre courte · allège arrière',
                       'Fenêtre haute · pignon arrière', 'Fenêtre carrée · arrière gauche',
                       'Fenêtre carrée · arrière droite', 'Enduit et colombages arrière',
                       'Remplissage du pignon arrière'),
    'murs-lateraux': ('Mur à deux fenêtres et auvent · ouest', 'Poutre moyenne · rive latérale ouest',
                      'Poutre moyenne · rive latérale est', 'Bardage, enduit et ossature des côtés',
                      'Fenêtre latérale est · avant', 'Fenêtre latérale est · centre', 'Fenêtre latérale est · arrière'),
    'toiture': ('Toiture · pignon, chevrons et tuiles', 'Cheminée en grès sur le versant ouest'),
    'soubassement': ('Socle de grès et deux marches',),
}
assembly_pieces = {'facade', 'facade-arriere', 'murs-lateraux', 'toiture', 'soubassement'}
source_parts = {}
house_center = Vector((0, 2.079, 0))
ATLAS_SCALE = .96
ATLAS_SIZE = 2048
ATLAS_PADDING = 3

color_codes = [
    'B46A3F BD7143 A65A37 C0784A 874C37 B86D40 A95B36 C17949 B56A3E 945436',
    '63444E 704A52 755057 5D444E 80545D 6B4A54',
    '8C8C64 797B5B 7D7E5F BCB090',
    'C0A17D C9AE89 D2B691 B79A78 CDB28D 9E866D AB9273 B69D7D B1997B A58F73 BEA585 92816C',
    '69859A 465C73',
    '29282D 353139',
]
def to_linear(channel):
    return channel/12.92 if channel <= .04045 else ((channel+.055)/1.055)**2.4

def tuple_srgb(code):
    return tuple(int(code[i:i+2],16)/255 for i in (0,2,4))

def to_srgb(channel):
    return channel*12.92 if channel <= .0031308 else 1.055*channel**(1/2.4)-.055

swatches = [(i,tuple(to_linear(v) for v in tuple_srgb(code))) for i,row in enumerate(color_codes) for code in row.split()]
luma = (.2126,.7152,.0722)
base_luma = [sum(sum(a*b for a,b in zip(tuple_srgb(code),luma)) for code in line.split())/len(line.split()) for line in color_codes]
categories = {}

vertices, faces, normals, smooth, uv_metadata, wood_end = [], [], [], [], [], []
timber_caps = []
scalars = {'Bois': [], 'Présence des nœuds': []}
vectors = {'Fil du bois': [], 'Coordonnées des nœuds': [], 'Masques · tuiles, enduit, pierre': []}


def cuts_grain(mesh, polygon):
    """Find a transverse cut from the same longitudinal coordinate used by Blender."""
    grain = mesh.attributes['Fil du bois'].data
    a, b, c = polygon.loop_indices[:3]
    points = [mesh.vertices[mesh.loops[index].vertex_index].co for index in (a, b, c)]
    first, second = points[1] - points[0], points[2] - points[0]
    cross = first.cross(second)
    if cross.length < 1e-8:
        return False
    x, y, z = (grain[index].vector.x for index in (a, b, c))
    gradient = (second.cross(cross) * (y - x) + cross.cross(first) * (z - x)) / cross.length_squared
    # The baked Blender longitudinal coordinate advances 1.28 per metre.
    # A transverse or mitred end has a smaller gradient within its own plane.
    return gradient.length < 1.28 * .78


for obj in parts:
    mesh = obj.data
    offset = len(vertices)
    matrix = pivot.matrix_world.inverted() @ obj.matrix_world
    normal_matrix = matrix.to_3x3().inverted().transposed()
    vertices.extend(matrix @ v.co - house_center for v in mesh.vertices)
    source_parts[obj.name.rsplit('.', 1)[0]] = (range(len(faces), len(faces) + len(mesh.polygons)), matrix)
    source_color = mesh.color_attributes.active_color
    for polygon in mesh.polygons:
        faces.append(tuple(index+offset for index in polygon.vertices))
        smooth.append(polygon.use_smooth)
        wood_end.append(obj.name.startswith('Toiture') and polygon.normal.y < -.999
                        and abs(polygon.center.y + .33) < .0002)
        for corner in polygon.loop_indices:
            tint = tuple(source_color.data[corner].color)
            for id, layer in variant_ids.items():
                sample = mesh.color_attributes[layer].data[corner].color if layer else tint
                variant_colors[id].append((*[min(1.0, c / ATLAS_SCALE) for c in sample[:3]], 1.0))
            color = tint[:3]
            if color not in categories:
                family,_ = min(swatches,key=lambda key: sum((a-b)**2 for a,b in zip(color,key[1])))
                brightness = sum(to_srgb(v)*w for v,w in zip(color,luma))
                delta = (brightness-base_luma[family])*.82
                categories[color] = ((family+.5)/6, .5-delta)
            uv_metadata.append(categories[color])
            normals.append((normal_matrix@mesh.corner_normals[corner].vector).normalized())
            for key, values in scalars.items():
                values.append(mesh.attributes[key].data[corner].value)
            for key, values in vectors.items():
                values.append(tuple(mesh.attributes[key].data[corner].vector))
        family = int(uv_metadata[-len(polygon.loop_indices)][0] * 6)
        timber_caps.append(family == 0 and cuts_grain(mesh, polygon))

mesh = bpy.data.meshes.new('Maison à colombages')
mesh.from_pydata(vertices,[],faces)
mesh.update()
assert not mesh.validate()
for poly, is_smooth in zip(mesh.polygons, smooth):
    poly.use_smooth = is_smooth
mesh.normals_split_custom_set(normals)
mesh.calc_loop_triangles()
assert len(mesh.loop_triangles)==8324
mesh.uv_layers.new(name='Atlas des finitions')
for key in scalars:
    mesh.attributes.new(key,'FLOAT','CORNER')
for key in vectors:
    mesh.attributes.new(key,'FLOAT_VECTOR','CORNER')
mesh.color_attributes.new(name='Palette',type='BYTE_COLOR',domain='CORNER')
for key,values in scalars.items():
    attr = mesh.attributes[key]
    for index,value in enumerate(values):
        attr.data[index].value=value
for key,values in vectors.items():
    attr = mesh.attributes[key]
    for index,value in enumerate(values):
        attr.data[index].vector=value

obj = bpy.data.objects.new('Maison à colombages',mesh)
scene.collection.objects.link(obj)
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
def atlas_islands(mesh):
    """Assemble the coplanar faces of each surface before allocating texels."""
    parents = {}
    owners = defaultdict(list)

    def root(index):
        while parents[index] != index:
            parents[index] = parents[parents[index]]
            index = parents[index]
        return index

    for face in mesh.polygons:
        family = int(uv_metadata[face.loop_start][0] * 6)
        if family > 3 or face.area < 1e-8:
            continue
        parents[face.index] = face.index
        normal = face.normal
        first = mesh.vertices[face.vertices[0]].co
        plane = (family, *[round(v, 5) for v in normal], round(normal.dot(first), 5))
        points = [tuple(round(v, 5) for v in mesh.vertices[index].co) for index in face.vertices]
        for a,b in zip(points, points[1:] + points[:1]):
            edge = (plane, a, b)
            opposite = owners[(plane, b, a)]
            if opposite:
                parents[root(opposite.pop())] = root(face.index)
            else:
                owners[edge].append(face.index)
    grouped = defaultdict(list)
    for index in parents:
        grouped[root(index)].append(mesh.polygons[index])
    return grouped.values()


def allocate_uv(mesh):
    atlas = mesh.uv_layers['Atlas des finitions']
    neutral = (1 - 4.0 / ATLAS_SIZE,) * 2
    for loop in atlas.data:
        loop.uv = neutral
    islands = []
    timber_faces, _ = source_parts['Poutre longue · sablière sur rue']
    for faces in atlas_islands(mesh):
        normal = faces[0].normal
        family = int(uv_metadata[faces[0].loop_start][0] * 6)
        corners = [index for face in faces for index in face.loop_indices]
        points = [mesh.vertices[mesh.loops[index].vertex_index].co for index in corners]
        # A horizontal projected timber keeps long boards narrow in the atlas.
        grain = mesh.attributes['Fil du bois'].data
        if family == 0:
            along = [grain[index].vector.x for index in corners]
            middle = sum(along) / len(along)
            center = sum(points, Vector()) / len(points)
            axis = sum(((p - center) * (v - middle) for p,v in zip(points, along)), Vector())
        else:
            axis = Vector((1, 0, 0))
        axis -= normal * axis.dot(normal)
        if axis.length_squared < 1e-8:
            reference = Vector((0, 1, 0)) if abs(normal.y) < .95 else Vector((0, 0, 1))
            axis = reference - normal * reference.dot(normal)
        axis.normalize()
        cross = normal.cross(axis).normalized()
        coords = [(p.dot(axis), p.dot(cross)) for p in points]
        left, bottom = (min(point[i] for point in coords) for i in (0, 1))
        width, height = (max(point[i] for point in coords) - start
                         for i,start in ((0, left), (1, bottom)))
        if min(width, height) < 1e-7:
            continue
        end = family == 0 and any(wood_end[face.index] for face in faces)
        density = (155, 34, 42, 38)[family]
        minimum = 48 if end else 8 if family == 0 else 4
        projected = [((u-left)/width, (v-bottom)/height) for u,v in coords]
        # A four-corner rectangle supplies an edge-free patch for the material sheets.
        rectangular = (len({(round(u), round(v)) for u, v in projected}) == 4 and
                       all(min(u, 1-u) < 1e-4 and min(v, 1-v) < 1e-4 for u, v in projected))
        along_timber = family == 0 and faces[0].index in timber_faces and width >= 3*height
        caps = [corner for face in faces if timber_caps[face.index] for corner in face.loop_indices]
        islands.append((corners, projected, width*density, height*density, minimum, end, family,
                        rectangular, along_timber, caps))

    for factor in (1, .95, .90, .85, .80, .74, .68, .62, .55, .48, .44, .40, .35, .30):
        rectangles = [[0, 0, min(ATLAS_SIZE-20, max(item[4], int(item[2]*factor+.5))) + 2*ATLAS_PADDING,
                       min(ATLAS_SIZE-20, max(item[4], int(item[3]*factor+.5))) + 2*ATLAS_PADDING]
                      for item in islands]
        w, h = geometry.box_pack_2d(rectangles)
        if max(w, h) <= ATLAS_SIZE - 12:
            break
    else:
        raise RuntimeError(f'Atlas trop grand : {w} × {h}')
    patches = {}
    end_uv = None
    additional_ends = []
    for (corners, coords, _, _, _, end, family, rectangular, timber, caps), (x, y, w, h) in zip(islands, rectangles):
        for corner,(u,v) in zip(corners, coords):
            atlas.data[corner].uv=((x+ATLAS_PADDING+u*(w-2*ATLAS_PADDING))/ATLAS_SIZE,
                                  (y+ATLAS_PADDING+v*(h-2*ATLAS_PADDING))/ATLAS_SIZE)
        if end and end_uv is None:
            end_uv = tuple(value / ATLAS_SIZE for value in
                           (x + ATLAS_PADDING, y + ATLAS_PADDING, w - 2*ATLAS_PADDING, h - 2*ATLAS_PADDING))
        if caps and not end:
            cap_corners = set(caps)
            additional_ends.append([(index, uv) for index, uv in zip(corners, coords) if index in cap_corners])
        if rectangular and not end:
            left, bottom = round(x) + ATLAS_PADDING + 1, round(y) + ATLAS_PADDING + 1
            width, height = round(w) - 2*(ATLAS_PADDING + 1), round(h) - 2*(ATLAS_PADDING + 1)
            score = (timber, min(width, height * (3 if family == 0 else 1)))
            if min(width, height) >= 1 and score > patches.get(family, ((False, 0),))[0]:
                patches[family] = (score, left, bottom, width, height)
    ends = [min(rect[2:]) - 2*ATLAS_PADDING for island,rect in zip(islands,rectangles) if island[5]]
    assert len(ends) >= 5 and min(ends) >= 48, ends
    print('UV', len(islands), 'îlots ; bois de bout au moins', min(ends), 'texels sur la tranche ; densité ×', factor, flush=True)

    return patches, end_uv, additional_ends

patches, end_uv, additional_ends = allocate_uv(mesh)

bake = reference_mat.copy()
mesh.materials.append(bake)
nodes = bake.node_tree.nodes
links = bake.node_tree.links
shader = nodes.get('Principled BSDF')
wood_color = next(node for node in nodes if node.label=='Veinage léger')
links.remove(wood_color.inputs[1].links[0])
wood_color.inputs[1].default_value=(1,1,1,1)
multiply = nodes.new('ShaderNodeVectorMath')
multiply.operation='SCALE'
multiply.inputs['Scale'].default_value=ATLAS_SCALE
links.new(shader.inputs['Base Color'].links[0].from_socket,multiply.inputs[0])
emit=nodes.new('ShaderNodeEmission')
links.new(multiply.outputs['Vector'],emit.inputs['Color'])
links.new(emit.outputs[0],nodes.get('Material Output').inputs['Surface'])
image=bpy.data.images.new('Bois de la maison',width=ATLAS_SIZE,height=ATLAS_SIZE,alpha=False,float_buffer=True)
image.colorspace_settings.name='Non-Color'
image.generated_color=(ATLAS_SCALE,)*3+(1,)
target=nodes.new('ShaderNodeTexImage')
target.image=image
nodes.active=target

for other in list(scene.objects):
    if other is not obj:
        bpy.data.objects.remove(other,do_unlink=True)
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.render.bake.margin=ATLAS_PADDING
scene.render.bake.margin_type='EXTEND'
scene.render.bake.use_clear=False
bpy.ops.object.bake(type='EMIT')
def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

def write_png(path, pixels):
    height, width, channels = pixels.shape
    filtered = np.empty((height, 1 + width * channels), dtype=np.uint8)
    filtered[:, 0] = 1
    scanlines = filtered[:, 1:].reshape(height, width, channels)
    scanlines[:, 0] = pixels[::-1, 0]
    scanlines[:, 1:] = pixels[::-1, 1:] - pixels[::-1, :-1]
    head = chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 0 if channels == 1 else 2, 0, 0, 0))
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + head +
                     chunk(b'IDAT', zlib.compress(filtered.tobytes(), 9)) + chunk(b'IEND', b''))

samples = np.empty((ATLAS_SIZE, ATLAS_SIZE, 4), dtype=np.float32)
image.pixels.foreach_get(samples.ravel())
values = np.clip(samples[:, :, :3] @ np.array(luma, dtype=np.float32), 0, 1)
web = np.where(values <= .0031308, values * 12.92, 1.055 * values**(1/2.4) - .055)
game = values.reshape(ATLAS_SIZE//2, 2, ATLAS_SIZE//2, 2).mean(axis=(1,3))
assert np.ptp(web) > .08
write_png(output / 'finition-brune-detail.png', np.rint(web[:, :, None]*255).astype(np.uint8))
write_png(output.parent.parent / 'colombages/bois.png', np.rint(game[:, :, None]*255).astype(np.uint8))

# The props use the approved grain and ring cuts in a compact sRGB atlas.
def resample_square(patch, size=60):
    rows = np.linspace(0, patch.shape[0] - 1, size)
    cols = np.linspace(0, patch.shape[1] - 1, size)
    strip = np.stack([np.interp(cols, np.arange(patch.shape[1]), row) for row in patch])
    return np.stack([np.interp(rows, np.arange(patch.shape[0]), col) for col in strip.T], axis=1)


prop_tiles = []
_, x, y, w, h = patches[0]
u, v, uw, vh = (round(value * ATLAS_SIZE) for value in end_uv)
for patch in (values[y:y+h, x:x+w], values[v:v+vh, u:u+uw]):
    square = resample_square(patch)
    prop_tiles.append(np.clip(square / .99, 0, 1))
_, x, y, w, h = patches[3]
stone = resample_square(values[y:y+h, x:x+w])
rng = np.random.default_rng(7633)
pores = rng.choice([0., .18, -.35, -.53], size=stone.shape, p=[.80, .05, .11, .04])
fines = resample_square(rng.normal(0., .055, (20, 20)))
prop_tiles.append(np.clip(.89 + 3.2*(stone-stone.mean()) + .7*pores + fines, .42, 1))
prop_atlas = np.ones((128, 128), dtype=np.float32)
for tile, (col, row) in zip(prop_tiles, ((0, 64), (64, 64), (0, 0))):
    prop_atlas[row:row+64, col:col+64] = np.pad(tile, 2, mode='edge')
prop_atlas = np.where(prop_atlas <= .0031308, 12.92*prop_atlas, 1.055*prop_atlas**(1/2.4)-.055)
prop_filename = 'mobilier-brune.png'
prop_source = root / 'assets/materiaux/brune' / prop_filename
write_png(prop_source, np.rint(prop_atlas[:, :, None]*255).astype(np.uint8))
(output.parent.parent / 'colombages' / prop_filename).write_bytes(prop_source.read_bytes())

materials = json.loads(Path(__file__).with_name('catalogue-source.json').read_text())['materials']
piece_families = {'bois': 0, 'bois-fonce': 0, 'ardoise': 1, 'tuile-prune': 1, 'terre-cuite': 1,
                  'mousse': 1, 'enduit': 2, 'pierre': 3}
swatch_dir = root / 'assets/materiaux/brune'
swatch_dir.mkdir(exist_ok=True)
for id, _, tint, _, _ in materials:
    if id not in piece_families:
        continue
    _, x, y, w, h = patches[piece_families[id]]
    if piece_families[id] == 0 and w > 3*h:
        x += (w - 3*h) // 2
        w = 3*h
    patch = values[y:y+h, x:x+w] / ATLAS_SCALE
    print('MATIÈRE', id, w, h, 'écart', np.ptp(patch), flush=True)
    assert np.ptp(patch) > .005, id
    rgb = np.array([to_linear(c) for c in tuple_srgb(tint[1:])])
    colored = np.clip(patch[:, :, None]*rgb, 0, 1)
    encoded = np.where(colored <= .0031308, 12.92*colored, 1.055*colored**(1/2.4)-.055)
    write_png(swatch_dir / f'{id}-brune.png', np.rint(encoded*255).astype(np.uint8))
print('BAKED', len(mesh.polygons), 'faces · 2 048² Web, 1 024² en jeu', flush=True)

# All cross-cuts share the existing cap texture, including in the in-game atlas.
atlas = mesh.uv_layers['Atlas des finitions'].data
for corners in additional_ends:
    u, v, w, h = end_uv
    for index, (x, y) in corners:
        atlas[index].uv = (u + w*x, v + h*y)
print('BOIS DE BOUT', len(additional_ends), 'coupes supplémentaires', flush=True)

light_material=bpy.data.materials.new('Palette mate')
light_material.use_nodes=True
shader=light_material.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.94
shader.inputs['Specular IOR Level'].default_value=.07
swatch=light_material.node_tree.nodes.new('ShaderNodeVertexColor')
swatch.layer_name='Palette'
light_material.node_tree.links.new(swatch.outputs['Color'],shader.inputs['Base Color'])
mesh.materials[0]=light_material
mesh.uv_layers.new(name='Familles de matériaux')
mesh.uv_layers.active=mesh.uv_layers['Atlas des finitions']
mesh.uv_layers['Atlas des finitions'].active_render=True
data=mesh.uv_layers['Familles de matériaux'].data
for index,point in enumerate(uv_metadata):
    data[index].uv=point
def attach_texture(path):
    raw = path.read_bytes()
    size, = struct.unpack_from('<I', raw, 12)
    model = json.loads(raw[20:20+size])
    model['images'] = [{'uri': 'finition-brune-detail.png'}]
    model['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}]
    model['textures'] = [{'source': 0, 'sampler': 0}]
    model['materials'][0]['pbrMetallicRoughness']['baseColorTexture'] = {'index': 0}
    model['materials'][0]['name'] = 'Finition mate · textures discrètes'
    header = json.dumps(model, ensure_ascii=False, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    remaining = raw[20+size:]
    path.write_bytes(struct.pack('<4sIIII', b'glTF', 2, 20+len(header)+len(remaining), len(header), 0x4e4f534a) + header + remaining)

def export_gltf(obj, filepath):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=str(filepath), export_format='GLB', use_selection=True,
        export_materials='EXPORT', export_vertex_color='MATERIAL', export_texcoords=True,
        export_animations=False, export_lights=False, export_cameras=False,
    )

for id, colors in variant_colors.items():
    palette = mesh.color_attributes['Palette']
    for i, tint in enumerate(colors):
        palette.data[i].color=tint
    mesh.update()
    filepath = output / (id + '.glb')
    export_gltf(obj, filepath)
    if id == 'maison-brune':
        # The village shader reads the 1 024² atlas directly.
        (output.parent.parent / 'colombages/maison-jeu.glb').write_bytes(filepath.read_bytes())
    attach_texture(filepath)
    print('EXPORTED', id, len(mesh.loop_triangles), 'triangles', flush=True)


def export_piece(id, names):
    polys = [mesh.polygons[index] for name in names for index in source_parts[name][0]]
    indices = sorted({index for face in polys for index in face.vertices})
    remap = {index: new_index for new_index, index in enumerate(indices)}
    matrix = Matrix.Identity(4)
    if id not in assembly_pieces:
        _, local_to_house = source_parts[names[0]]
        matrix = local_to_house.inverted() @ Matrix.Translation(house_center)
    points = [matrix @ mesh.vertices[index].co for index in indices]
    center = Vector([(min(p[axis] for p in points) + max(p[axis] for p in points)) / 2
                     for axis in (0, 1)] + [min(p.z for p in points)])
    result = bpy.data.meshes.new(id)
    result.from_pydata([point - center for point in points], [],
                       [tuple(remap[index] for index in face.vertices) for face in polys])
    result.update()
    result.materials.append(light_material)
    palette = result.color_attributes.new(name='Palette', type='BYTE_COLOR', domain='CORNER')
    target_uv = result.uv_layers.new(name='Atlas des finitions')
    source_uv = mesh.uv_layers['Atlas des finitions']
    normal_matrix = matrix.to_3x3().inverted().transposed()
    result_normals = []
    for face, old in zip(result.polygons, polys):
        face.use_smooth = old.use_smooth
        for index, source in zip(face.loop_indices, old.loop_indices):
            palette.data[index].color = variant_colors['maison-brune'][source]
            target_uv.data[index].uv = source_uv.data[source].uv
            result_normals.append((normal_matrix @ normals[source]).normalized())
    result.normals_split_custom_set(result_normals)
    piece = bpy.data.objects.new(id, result)
    scene.collection.objects.link(piece)
    filepath = output / f'{id}.glb'
    export_gltf(piece, filepath)
    attach_texture(filepath)
    result.calc_loop_triangles()
    print('EXPORTED', id, len(result.loop_triangles), 'triangles', flush=True)
    bpy.data.objects.remove(piece, do_unlink=True)


assembled_names = [name for id in assembly_pieces for name in piece_groups[id]]
assert sorted(assembled_names) == sorted(source_parts), 'Les assemblages doivent reconstituer la maison'
for id, names in piece_groups.items():
    export_piece(id, names)
