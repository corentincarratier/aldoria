"""À lancer sur la source maisons-textures-discretes.blend, via Blender en arrière-plan."""
from pathlib import Path
import math
import json
import struct
import zlib
from array import array

import bpy
from mathutils import Vector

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
ATLAS_SCALE = .96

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

vertices, faces, normals, smooth, palettes, uv_metadata = [], [], [], [], [], []
scalars = {'Bois': [], 'Présence des nœuds': []}
vectors = {'Fil du bois': [], 'Coordonnées des nœuds': [], 'Masques · tuiles, enduit, pierre': []}
wood_faces = []
for obj in parts:
    mesh = obj.data
    offset = len(vertices)
    matrix = pivot.matrix_world.inverted() @ obj.matrix_world
    normal_matrix = matrix.to_3x3().inverted().transposed()
    vertices.extend(matrix @ v.co - Vector((0,2.079,0)) for v in mesh.vertices)
    source_color = mesh.color_attributes.active_color
    for polygon in mesh.polygons:
        faces.append(tuple(index+offset for index in polygon.vertices))
        smooth.append(polygon.use_smooth)
        wood_faces.append(mesh.attributes['Bois'].data[polygon.loop_start].value > .95)
        for corner in polygon.loop_indices:
            tint = tuple(source_color.data[corner].color)
            palettes.append(tint)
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

mesh = bpy.data.meshes.new('Maison à colombages')
mesh.from_pydata(vertices,[],faces)
mesh.update()
assert not mesh.validate()
for poly,is_smooth,is_wood in zip(mesh.polygons,smooth,wood_faces):
    poly.use_smooth = is_smooth
    poly.select = True
mesh.normals_split_custom_set(normals)
mesh.calc_loop_triangles()
assert len(mesh.loop_triangles)==8324
uv = mesh.uv_layers.new(name='Atlas du bois')
for key in scalars:
    mesh.attributes.new(key,'FLOAT','CORNER')
for key in vectors:
    mesh.attributes.new(key,'FLOAT_VECTOR','CORNER')
mesh.color_attributes.new(name='Palette',type='BYTE_COLOR',domain='CORNER')
color_attr = mesh.color_attributes['Palette']
for index,tint in enumerate(palettes):
    color_attr.data[index].color=tint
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
bpy.context.tool_settings.mesh_select_mode=(False,False,True)
bpy.context.tool_settings.use_uv_select_sync=True
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.uv.smart_project(angle_limit=math.radians(65), island_margin=.0024,
                         margin_method='FRACTION', correct_aspect=False)
bpy.ops.object.mode_set(mode='OBJECT')
indexed_uv = mesh.uv_layers['Atlas du bois']
assert max(indexed_uv.data[index].uv.length for p in mesh.polygons if p.select for index in p.loop_indices) > .5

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
image=bpy.data.images.new('Bois de la maison',width=1024,height=1024,alpha=False,float_buffer=True)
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
scene.render.bake.margin=5
scene.render.bake.margin_type='EXTEND'
scene.render.bake.use_clear=False
bpy.ops.object.bake(type='EMIT')
def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

def write_gray_png(path, samples, size, lookup):
    filtered = bytearray()
    for y in range(size - 1, -1, -1):
        start = y * size * 4
        row = bytes(lookup[min(4095, max(0, round(sum(samples[i+k] * luma[k] for k in range(3)) * 4095)))]
                    for i in range(start, start + size * 4, 4))
        filtered.extend([1, row[0]])
        filtered.extend((b-a) & 255 for a, b in zip(row, row[1:]))
    pixels = chunk(b'IDAT', zlib.compress(filtered, 9))
    head = chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 0, 0, 0, 0))
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + head + pixels + chunk(b'IEND', b''))

samples = array('f', [0]) * len(image.pixels)
image.pixels.foreach_get(samples)
values = {round(samples[i] * 255) for i in range(0, len(samples), 4)}
assert len(values) >= 20 and min(values) < 225, (len(values), min(values), max(values))
size = image.size[0]
write_gray_png(output / 'finition-brune.png', samples, size, [round(to_srgb(i/4095)*255) for i in range(4096)])
write_gray_png(output.parent.parent / 'colombages/bois.png', samples, size, [round(i/4095*255) for i in range(4096)])
print('BAKED', len(mesh.polygons), 'faces · 1 024²', flush=True)

light_material=bpy.data.materials.new('Palette mate')
light_material.use_nodes=True
shader=light_material.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.94
shader.inputs['Specular IOR Level'].default_value=.07
swatch=light_material.node_tree.nodes.new('ShaderNodeVertexColor')
swatch.layer_name='Palette'
light_material.node_tree.links.new(swatch.outputs['Color'],shader.inputs['Base Color'])
mesh.materials[0]=light_material
atlas=mesh.uv_layers['Atlas du bois']
mesh.uv_layers.new(name='Familles de matériaux')
mesh.uv_layers.active=mesh.uv_layers['Atlas du bois']
mesh.uv_layers['Atlas du bois'].active_render=True
data=mesh.uv_layers['Familles de matériaux'].data
for index,point in enumerate(uv_metadata):
    data[index].uv=point
def attach_texture(path):
    raw = path.read_bytes()
    size, = struct.unpack_from('<I', raw, 12)
    model = json.loads(raw[20:20+size])
    model['images'] = [{'uri': 'finition-brune.png'}]
    model['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}]
    model['textures'] = [{'source': 0, 'sampler': 0}]
    model['materials'][0]['pbrMetallicRoughness']['baseColorTexture'] = {'index': 0}
    model['materials'][0]['name'] = 'Finition mate · textures discrètes'
    header = json.dumps(model, ensure_ascii=False, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    remaining = raw[20+size:]
    path.write_bytes(struct.pack('<4sIIII', b'glTF', 2, 20+len(header)+len(remaining), len(header), 0x4e4f534a) + header + remaining)

for id, colors in variant_colors.items():
    palette = mesh.color_attributes['Palette']
    for i, tint in enumerate(colors):
        palette.data[i].color=tint
    mesh.update()
    filepath = output / (id + '.glb')
    bpy.ops.export_scene.gltf(
        filepath=str(filepath), export_format='GLB', use_selection=True,
        export_materials='EXPORT', export_vertex_color='MATERIAL', export_texcoords=True,
        export_animations=False, export_lights=False, export_cameras=False,
    )
    attach_texture(filepath)
    print('EXPORTED', id, len(mesh.loop_triangles), 'triangles', flush=True)
