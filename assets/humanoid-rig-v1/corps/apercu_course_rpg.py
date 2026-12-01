"""Compare la marche et la course à leurs vitesses de référence, sur un sol fixe."""

from math import cos, radians, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

from animer_mannequin_carmine import CLIPS_RPG, COURSE_RPG, FPS, GAITS
from apercu_animations_carmine import material
from construire_base_rpg import STEM


def preview():
    scene = bpy.context.scene
    rig = bpy.data.objects['Rig_Humanoide']
    camera = scene.camera
    _, walk_duration, start, _ = CLIPS_RPG[0]
    _, duration, _, _ = CLIPS_RPG[1]
    run_start = start+walk_duration
    walk_stance, walk_travel = GAITS['Marche']
    walk_speed = walk_travel/(walk_duration*walk_stance)
    stance, travel = COURSE_RPG
    run_speed = travel/(duration*stance)
    speed_caption = f'{run_speed*FPS:.2f}'.replace('.', ',')
    sequence_length = 2 * duration

    stage = bpy.data.collections['Planche de présentation']
    for obj in stage.objects:
        if obj.type not in {'CAMERA', 'LIGHT'}:
            obj.hide_render = True

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.003))
    bpy.context.object.data.materials.append(material('Sol bleu ardoise', (.041, .063, .091)))
    vertices, faces = [], []
    for i in range(-24, 10):
        y = i*.45
        width = .77 if i%3 == 0 else .48
        first = len(vertices)
        vertices.extend(((-width, y, -.002), (width, y, -.002),
                         (width, y+.009, -.002), (-width, y+.009, -.002)))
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
        frame = scene.frame_current-run_start
        closeup = frame >= 2*sequence_length
        overhead = sequence_length <= frame < 2*sequence_length
        walking = frame < 0
        distance = ((frame+walk_duration)*walk_speed if walking
                    else (frame % sequence_length)*run_speed)
        rig.location.y = -distance
        target_height = .29 if closeup else .80 if overhead else .88
        target = Vector((0, -distance, target_height))
        tilt = radians(55 if overhead else 11 if closeup else 7)
        direction = Vector((.59, -.81, 0)) if overhead else Vector((1, -.02, 0))
        camera.location = target+8*cos(tilt)*direction+Vector((0, 0, 8*sin(tilt)))
        camera.rotation_euler = (target-camera.location).to_track_quat('-Z', 'Y').to_euler()
        camera.data.ortho_scale = 1.47 if closeup else 2.30
        caption.size = .036 if closeup else .054
        obj.location.y = -.55 if closeup else .89
        if walking:
            caption.body = 'MARCHE / 0,63 M/S'
        elif closeup:
            caption.body = 'SPRINT / APPUIS'
        elif overhead:
            caption.body = 'SPRINT / CAMÉRA À 55°'
        else:
            caption.body = f'SPRINT / {speed_caption} M/S'

    # Resserre la chronologie de la copie de rendu pour l’enchaînement des vues.
    track = rig.animation_data.nla_tracks[0]
    track.strips.remove(track.strips['Salut'])
    track.strips['Marche'].repeat = 1
    old_run = track.strips['Course']
    action, slot = old_run.action, getattr(old_run, 'action_slot', None)
    track.strips.remove(old_run)
    run = track.strips.new('Course', run_start, action)
    if slot is not None:
        run.action_slot = slot
    run.repeat = 5
    bpy.app.handlers.frame_change_pre.append(position_camera)
    scene.frame_start, scene.frame_end = start, run_start+2*sequence_length+duration-1
    scene.render.fps = FPS
    scene.render.resolution_x, scene.render.resolution_y = 600, 540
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
