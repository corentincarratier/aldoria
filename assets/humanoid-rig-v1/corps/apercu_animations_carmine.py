"""Rend le mannequin animé avec un sol fixe et une caméra suiveuse."""

from pathlib import Path
import sys

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
from animer_mannequin_carmine import CLIPS, GAITS, FPS, STEM


def material(name, color):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*color, 1)
    return mat


def preview():
    scene = bpy.context.scene
    rig = bpy.data.objects['Rig_Carmine']
    for obj in bpy.data.collections['Planche • rendu F12'].objects:
        if obj.type not in ('CAMERA', 'LIGHT'):
            obj.hide_render = True
    camera = scene.camera
    camera.location = (-4.65, -7, 2.85)
    camera.rotation_euler = (Vector((0, 0, .90))-camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.ortho_scale = 2.42
    camera_origin = camera.location.copy()

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.0012))
    bpy.context.object.data.materials.append(material('Sol gris', (.028, .035, .043)))
    vertices, faces = [], []
    for i in range(-20, 12):
        y = i*.30
        first = len(vertices)
        vertices.extend(((-.64, y, -.001), (.64, y, -.001),
                         (.64, y+.005, -.001), (-.64, y+.005, -.001)))
        faces.append((first, first+1, first+2, first+3))
    grid = bpy.data.meshes.new('Repères fixes du sol')
    grid.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(grid.name, grid)
    scene.collection.objects.link(obj)
    grid.materials.append(material('Traits du sol', (.065, .080, .094)))

    text = bpy.data.curves.new('Séquence', 'FONT')
    text.size, text.align_x = .065, 'CENTER'
    nameplate = bpy.data.objects.new('Séquence', text)
    scene.collection.objects.link(nameplate)
    nameplate.parent = camera
    nameplate.location = (0, .88, -4)
    text.materials.append(bpy.data.materials['Titres'])

    def stage(scene):
        frame = scene.frame_current
        name, duration, start, _ = next(take for take in reversed(CLIPS) if frame >= take[2])
        distance = 0
        if name in GAITS:
            stance, length = GAITS[name]
            distance = (frame-start)*length/(duration*stance)
        rig.location.y = -distance
        camera.location.y = camera_origin.y-distance
        text.body = name.upper()

    bpy.app.handlers.frame_change_pre.append(stage)
    scene.render.resolution_x, scene.render.resolution_y = 600, 540
    scene.render.fps = FPS//2
    scene.frame_step = 2
    scene.cycles.samples = 4
    scene.render.threads_mode, scene.render.threads = 'FIXED', 6
    scene.render.image_settings.file_format = 'FFMPEG'
    scene.render.ffmpeg.format = 'MPEG4'
    scene.render.ffmpeg.codec = 'H264'
    scene.render.ffmpeg.constant_rate_factor = 'MEDIUM'
    scene.render.use_file_extension = False
    scene.render.filepath = (sys.argv[sys.argv.index('--')+1] if '--' in sys.argv
                             else str(HERE/(STEM+'.mp4')))
    bpy.ops.render.render(animation=True)


if __name__ == '__main__':
    preview()
