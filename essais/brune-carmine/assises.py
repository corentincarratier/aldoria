"""Cuire le contact des bâtiments sur le terrain depuis leurs caméras Blender.

blender -b assets/brune-carmine/batiments.blend --python essais/brune-carmine/assises.py
"""
from math import cos, pi, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ART = Path(__file__).resolve().parents[2] / "assets/brune-carmine"
PADDING = 64
HEIGHT = .105  # Le bas de la première marche entre dans le lit de sable.


def geometry(scene, graph):
    verts, faces = [], []
    for obj in scene.objects:
        if obj.type != "MESH":
            continue
        obj = obj.evaluated_get(graph)
        mesh = obj.to_mesh()
        offset = len(verts)
        verts.extend(obj.matrix_world @ v.co for v in mesh.vertices)
        faces.extend([offset + i for i in f.vertices] for f in mesh.polygons)
        obj.to_mesh_clear()
    return BVHTree.FromPolygons(verts, faces)


def bake(scene, name):
    graph = bpy.context.evaluated_depsgraph_get()
    tree = geometry(scene, graph)
    camera = scene.camera.evaluated_get(graph)
    rotation = camera.matrix_world.to_quaternion()
    right, up, view = [rotation @ Vector(a) for a in [(1, 0, 0), (0, 1, 0), (0, 0, -1)]]
    width = 248
    height = round(width * scene.render.resolution_y / scene.render.resolution_x)
    step = camera.data.ortho_scale / width
    width += 2*PADDING
    height += 2*PADDING
    sun = next(o for o in scene.objects if o.type == "LIGHT" and "nord-ouest" in o.name)
    # Disque de la source étendue et hémisphère pour les ombres proches.
    disc, sky = [], []
    for i in range(24):
        angle = i*pi*(3-sqrt(5))
        r = sqrt((i+.5)/24)
        disc.append(Vector((sun.location.x*.061 + cos(angle)*r*.16,
                            sun.location.y*.061 + sin(angle)*r*.16, 1)).normalized())
        sky.append(Vector((cos(angle)*r, sin(angle)*r, sqrt(1-r*r))))
    pixels = []
    for y in range(height):
        row = camera.location + up*((y+.5-height/2)*step)
        for x in range(width):
            ray = row + right*((x+.5-width/2)*step)
            foot = ray + view*((HEIGHT-ray.z)/view.z)
            shade = 0
            for delta, direction in zip(disc, sky):
                if tree.ray_cast(foot, delta, 13)[0] is not None:
                    shade += .46
                distance = tree.ray_cast(foot, direction, 1.75)[3]
                if distance is not None:
                    shade += .44*(1-distance/1.75)
            hit = tree.ray_cast(ray, view)[0]
            dust = buried = 0
            if hit is not None:
                dust = max(0, min(1, (.53-hit.z)/.43))
                buried = max(0, min(1, (HEIGHT+.022-hit.z)/.044))
            pixels.extend((shade/len(sky), dust, buried, 1))
    image = bpy.data.images.new(name, width, height, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(pixels)
    image.filepath_raw = str(ART / ('assise-'+name+'.png'))
    image.file_format = 'PNG'
    image.save()


for building, title in [('maison', '01 · Fournil aux ardoises'), ('halle', '02 · Halle aux grains')]:
    current = bpy.data.scenes[title]
    with bpy.context.temp_override(scene=current, view_layer=current.view_layers[0]):
        bake(current, building)
