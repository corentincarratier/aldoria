"""Crée une démonstration éditable à partir du fichier maître Aldoria V1."""

from math import pi, radians
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector

FOLDER = Path(__file__).resolve().parent
MASTER = FOLDER / 'Aldoria_Humanoid_Rig_V1.blend'
DEMO = FOLDER / 'Aldoria_Humanoid_Rig_V1_Articulations.blend'
FRAMES = (1, 25, 49)


def rotate(bone, axis, degrees):
    local_axis = bone.bone.matrix_local.to_3x3().inverted() @ Vector(axis)
    bone.rotation_mode = 'QUATERNION'
    bone.rotation_quaternion = Quaternion(local_axis, radians(degrees))


def shift(bone, delta):
    bone.location = bone.bone.matrix_local.to_3x3().inverted() @ Vector(delta)


def pose_keys(rig, transforms):
    bpy.context.scene.frame_set(25)
    for name, location, rotation in transforms:
        bone = rig.pose.bones[name]
        for frame in FRAMES:
            if location is not None:
                shift(bone, location if frame == 25 else (0, 0, 0))
                bone.keyframe_insert('location', frame=frame, group=name)
            if rotation is not None:
                axis, degrees = rotation
                rotate(bone, axis, degrees if frame == 25 else 0)
                bone.keyframe_insert('rotation_quaternion', frame=frame, group=name)


def turn(name, degrees, axis=(0, 1, 0)):
    return name, None, (axis, degrees)


def move(name, x, y, z):
    return name, (x, y, z), None


def main():
    bpy.ops.wm.open_mainfile(filepath=str(MASTER))
    if bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    scene = bpy.context.scene
    scene.name = 'Aldoria • Démonstration des articulations'
    scene.frame_start, scene.frame_end = FRAMES[0], FRAMES[-1]
    scene.render.fps = 24
    for frame, label in zip(FRAMES, ('T-pose', 'Poses de contrôle', 'Retour à la T-pose')):
        scene.timeline_markers.new(label, frame=frame)

    man = bpy.data.objects['Rig_Homme']
    pose_keys(man, [
        turn('UpperArm.L', -34), turn('Forearm.L', -67),
        turn('UpperArm.R', -66), turn('Forearm.R', -12),
    ])
    man.animation_data.action.name = '01 • Salut FK'

    woman = bpy.data.objects['Rig_Femme']
    fingers = []
    for side, sign in (('L', 1), ('R', -1)):
        fingers.extend((turn('UpperArm.' + side, 27 * sign),
                        turn('Forearm.' + side, -41 * sign)))
        for digit, curl in (('Index', 44), ('Middle', 52), ('Ring', 58), ('Pinky', 64)):
            for segment, factor in enumerate((.95, 1.0, .6), 1):
                fingers.append(turn(f'{digit}{segment}.{side}', curl * factor * sign))
        for segment, angle in enumerate((24, 27, 24), 1):
            fingers.append(turn(f'Thumb{segment}.{side}', angle * sign))
    pose_keys(woman, fingers)
    woman.animation_data.action.name = '02 • Fermeture des mains FK'

    carmine = bpy.data.objects['Rig_Carmine']
    for side in ('L', 'R'):
        carmine.pose.bones['IK_Leg.' + side]['IK_FK'] = 1.0
        carmine.pose.bones['IK_Arm.' + side]['IK_FK'] = 1.0
    pose_keys(carmine, [
        move('Hips', 0, .065, -.205),
        turn('Spine', 12, (1, 0, 0)),
        turn('Head', -12, (1, 0, 0)),
        move('IK_Arm.L', -.27, -.21, -.27),
        move('IK_Arm.R', .27, -.21, -.27),
    ])
    carmine.animation_data.action.name = '03 • Flexion et appuis IK'
    scene.frame_set(25)

    for rig in (man, woman, carmine):
        rig.update_tag()
    bpy.context.view_layer.update()
    for side in ('L', 'R'):
        for part, end in (('Arm', 'Hand'), ('Leg', 'Foot')):
            bones = carmine.pose.bones
            error = (bones[f'IK_{part}.{side}'].head - bones[f'{end}.{side}'].head).length
            assert error < .00025, (part, side, error)
            if part == 'Leg':
                foot = bones[f'{end}.{side}']
                assert (foot.head - foot.bone.head_local).length < .00025

    for bone, minimum in (('Hand.L', .25), ('Hand.R', .25)):
        posed = man.pose.bones[bone]
        assert (posed.head - posed.bone.head_local).length > minimum
    tip = woman.pose.bones['Middle3.L']
    assert tip.rotation_quaternion.angle > radians(20)
    for frame in (1, 49):
        scene.frame_set(frame)
        for rig in (man, woman, carmine):
            for name in ('Head', 'Hand.L', 'Hand.R', 'Foot.L', 'Foot.R', 'Middle3.L'):
                bone = rig.pose.bones[name]
                assert (bone.head - bone.bone.head_local).length < .00025, (rig.name, name, frame)
    scene.frame_set(25)

    titles = {
        'Titre': 'ALDORIA / ARTICULATIONS',
        'Information': 'POSES DE CONTRÔLE  /  IMAGE 25',
        'Homme': 'HOMME  /  SALUT FK',
        'Femme': 'FEMME  /  DOIGTS FK',
        'Carmine': 'CARMINE  /  APPUIS IK',
        'Légende': '1  T-POSE                    25  POSES DE CONTRÔLE                    49  RETOUR À LA T-POSE',
        'Vue': '24 IMAGES/S',
    }
    for obj in bpy.data.collections['Planche • rendu F12'].objects:
        if obj.name in titles:
            obj.data.body = titles[obj.name]
        if obj.name.startswith(('Graduation', 'Ligne ')) and obj.name != 'Ligne 0':
            obj.hide_render = True

    guide = bpy.data.texts.new('Aldoria • Démonstration')
    guide.write(
        'Espace : lecture. Images 1 et 49 : T-pose. Image 25 : poses de contrôle.\n\n'
        'Homme : rotations FK de UpperArm et Forearm.\n'
        'Femme : rotations FK des trois phalanges. Orbiter autour d’une main pour voir les cinq chaînes.\n'
        'Carmine : le bassin descend de 20,5 cm. Les pieds restent sur leurs cibles IK.\n'
        'Déplacer une cible IK_Arm ou IK_Leg, puis déplacer le pôle correspondant pour orienter le pli.\n'
    )
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = carmine
    carmine.select_set(True)
    bpy.ops.object.mode_set(mode='POSE')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                view = area.spaces.active.region_3d
                view.view_distance = 8.2
                view.view_rotation = Quaternion((1, 0, 0), pi / 2)
                view.view_location = (0, 0, .91)
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 91
    scene.render.filepath = '//' + DEMO.stem + '.jpg'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(DEMO), compress=True)
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
