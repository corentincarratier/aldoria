"""Rend deux vues de la course à sa vitesse de référence, sur un sol fixe."""

from math import cos, radians, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

from animer_mannequin_carmine import CLIPS_RPG, COURSE_RPG, FPS
from apercu_animations_carmine import material
from construire_base_rpg import STEM


def preview():
    scene = bpy.context.scene
    rig = bpy.data.objects['Rig_Humanoide']
    camera = scene.camera
    _, duration, start, _ = next(clip for clip in CLIPS_RPG if clip[0] == 'Course')
    stance, travel = COURSE_RPG
    distance_per_frame = travel / (duration * stance)
    sequence_length = 2 * duration

    stage = bpy.data.collections['Planche de présentation']
    for obj in stage.objects:
        if obj.type not in {'CAMERA', 'LIGHT'}:
            obj.hide_render = True

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.003))
    bpy.context.object.data.materials.append(material('Sol bleu ardoise', (.041, .063, .091)))
    vertices, faces = [], []
    for i in range(-24, 10):
        y = i*.30
        first = len(vertices)
        vertices.extend(((-.48, y, -.002), (.48, y, -.002),
                         (.48, y+.005, -.002), (-.48, y+.005, -.002)))
        faces.append((first, first+1, first+2, first+3))
    grid = bpy.data.meshes.new('Repères fixes du sol')
    grid.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(grid.name, grid)
    scene.collection.objects.link(obj)
    grid.materials.append(material('Traits du sol', (.105, .159, .218)))

    caption = bpy.data.curves.new('Angle de vue', 'FONT')
    caption.size, caption.align_x = .054, 'CENTER'
    caption.materials.append(bpy.data.materials['Titres'])
    obj = bpy.data.objects.new('Angle de vue', caption)
    scene.collection.objects.link(obj)
    obj.parent = camera
    obj.location = (0, .89, -4)

    def position_camera(scene):
        frame = scene.frame_current-start
        overhead = frame >= sequence_length
        cycle_frame = frame - sequence_length if overhead else frame
        distance = cycle_frame * distance_per_frame
        rig.location.y = -distance
        target = Vector((0, -distance, .80 if overhead else .88))
        tilt = radians(55 if overhead else 7)
        direction = Vector((.59, -.81, 0)) if overhead else Vector((1, -.02, 0))
        camera.location = target+8*cos(tilt)*direction+Vector((0, 0, 8*sin(tilt)))
        camera.rotation_euler = (target-camera.location).to_track_quat('-Z', 'Y').to_euler()
        caption.body = 'CAMÉRA À 55°' if overhead else 'PROFIL'

    # La seconde vue commence sur le troisième cycle de la même action.
    # Prolonger la bande pour répéter exactement deux cycles par vue.
    strip = rig.animation_data.nla_tracks[0].strips['Course']
    salute = rig.animation_data.nla_tracks[0].strips['Salut']
    salute.frame_start += 80
    salute.frame_end += 80
    strip.repeat = 4
    bpy.app.handlers.frame_change_pre.append(position_camera)
    scene.frame_start, scene.frame_end = start, start+2*sequence_length-1
    scene.render.fps = FPS
    scene.render.resolution_x, scene.render.resolution_y = 600, 540
    camera.data.ortho_scale = 2.30
    scene.cycles.samples = 5
    scene.render.image_settings.file_format = 'FFMPEG'
    scene.render.ffmpeg.format = 'MPEG4'
    scene.render.ffmpeg.codec = 'H264'
    scene.render.ffmpeg.constant_rate_factor = 'HIGH'
    scene.render.filepath = (sys.argv[sys.argv.index('--')+1] if '--' in sys.argv
                             else str(HERE/(STEM+'_Course.mp4')))
    scene.render.use_file_extension = False
    bpy.ops.render.render(animation=True)


if __name__ == '__main__':
    preview()
