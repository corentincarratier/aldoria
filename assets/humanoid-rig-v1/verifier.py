"""Contrôle du fichier Blender enregistré et de la hiérarchie des GLB."""

import json
import struct
import sys
from math import radians
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from construire import CHAINS, DIGITS, STEM, VARIANTS, specifications

TOLERANCE = .00025  # 0,25 mm


def assert_close(first, second, *, within=TOLERANCE):
    assert (first - second).length < within, (first, second)


def update(rig):
    rig.update_tag()
    bpy.context.view_layer.update()


def check_pose(rig, proxy, height):
    pose = rig.pose.bones
    rest = {b.name: b.matrix.copy() for b in pose}
    assert abs(pose['Head'].tail.z - height) < 1e-6
    assert min(v.co.z for v in proxy.data.vertices) == 0
    assert abs(max(v.co.z for v in proxy.data.vertices) - height) < 1e-6
    assert pose['Root'].head.length == 0
    assert sum(b.use_deform for b in rig.data.bones) == 55
    assert {g.name for g in proxy.vertex_groups} == {b.name for b in rig.data.bones if b.use_deform}
    assert all(len(v.groups) == 1 and v.groups[0].weight == 1 for v in proxy.data.vertices)

    for side in ('L', 'R'):
        suffix = '.' + side
        sign = 1 if side == 'L' else -1
        for label, upper, lower, end, _ in CHAINS:
            first, second, effector = (pose[bone + suffix] for bone in (upper, lower, end))
            target = pose['IK_' + label + suffix]
            assert target['IK_FK'] == 0
            assert_close(effector.head, target.head)
            if label == 'Arm':
                assert abs(first.head.z - second.head.z) < 1e-6
                assert abs(second.head.z - effector.tail.z) < 1e-6

            # En FK, tester une rotation et la déformation réelle du maillage.
            index = next(v.index for v in proxy.data.vertices
                         if proxy.vertex_groups[v.groups[0].group].name == end + suffix)
            first.rotation_mode = 'XYZ'
            first.rotation_euler.x = radians(28)
            update(rig)
            assert (effector.head - rest[effector.name].translation).length > .05
            posed_proxy = proxy.evaluated_get(bpy.context.evaluated_depsgraph_get())
            assert (posed_proxy.data.vertices[index].co - proxy.data.vertices[index].co).length > .05
            first.rotation_euler.x = 0

            target['IK_FK'] = 1.0
            update(rig)
            assert_close(second.head, rest[second.name].translation)
            assert_close(effector.head, target.head)

            delta = Vector((-.14 * sign, -.18, -.07)) if label == 'Arm' else Vector((.035 * sign, -.14, .16))
            target.location = target.bone.matrix_local.to_3x3().inverted() @ delta
            target.rotation_mode = 'XYZ'
            target.rotation_euler.y = radians(20)
            update(rig)
            assert_close(effector.head, target.head)
            assert effector.matrix.to_quaternion().rotation_difference(target.matrix.to_quaternion()).angle < .002

            pole = pose['Pole_' + label + suffix]
            bend = second.head.copy()
            pole_delta = Vector((0, 0, .13)) if label == 'Arm' else Vector((.13, 0, 0))
            pole.location = pole.bone.matrix_local.to_3x3().inverted() @ pole_delta
            update(rig)
            assert (second.head - bend).length > .02
            assert_close(effector.head, target.head)

            target['IK_FK'] = .5
            update(rig)
            assert_close(first.tail, second.head)
            assert_close(second.tail, effector.head)
            assert (effector.head - target.head).length > .02
            assert (effector.head - rest[effector.name].translation).length > .02

            target['IK_FK'] = 0.0
            target.location.zero()
            target.rotation_euler.y = 0
            pole.location.zero()
            update(rig)
            assert_close(effector.head, rest[effector.name].translation)

        for digit in DIGITS:
            base = pose[f'{digit}1{suffix}']
            tip = pose[f'{digit}3{suffix}']
            base.rotation_mode = 'XYZ'
            base.rotation_euler.z = radians(36)
            update(rig)
            assert (tip.head - rest[tip.name].translation).length > .01
            base.rotation_euler.z = 0

        socket = pose['Socket_Grip' + suffix]
        hand = pose['Hand' + suffix]
        local = hand.matrix.inverted() @ socket.matrix
        hand.rotation_mode = 'XYZ'
        hand.rotation_euler.x = radians(35)
        update(rig)
        assert_close(socket.head, (hand.matrix @ local).translation)
        hand.rotation_euler.x = 0

    # Appui planté : descendre le bassin avec les deux cibles au sol.
    hips = pose['Hips']
    height_delta = Vector((0, 0, -.10))
    hips.location = hips.bone.matrix_local.to_3x3().inverted() @ height_delta
    for side in ('L', 'R'):
        pose['IK_Leg.' + side]['IK_FK'] = 1.0
    update(rig)
    for side in ('L', 'R'):
        assert_close(pose['Foot.' + side].head, rest['Foot.' + side].translation)
    assert_close(hips.head, rest['Hips'].translation + height_delta)


def check_glb(file, expected):
    with file.open('rb') as handle:
        magic, version, _ = struct.unpack('<4sII', handle.read(12))
        size, chunk = struct.unpack('<I4s', handle.read(8))
        assert (magic, version, chunk) == (b'glTF', 2, b'JSON')
        payload = json.loads(handle.read(size))
    nodes = payload['nodes']
    skin, = payload['skins']
    joints = set(skin['joints'])
    parents = {child: index for index, node in enumerate(nodes) for child in node.get('children', [])}
    hierarchy = {
        nodes[i]['name']: nodes[parents[i]]['name'] if parents.get(i) in joints else None
        for i in joints
    }
    assert len(joints) == len(hierarchy) == 70
    assert hierarchy == expected
    assert payload['accessors'][skin['inverseBindMatrices']]['count'] == 70
    assert 'animations' not in payload


if bpy.context.object.mode != 'OBJECT':
    bpy.ops.object.mode_set(mode='OBJECT')
assert bpy.context.scene.unit_settings.system == 'METRIC'
for name, height, x, shoulder, hip, waist, _ in VARIANTS:
    rig = bpy.data.objects['Rig_' + name]
    proxy = bpy.data.objects['Gabarit_' + name]
    specs = specifications(height, shoulder, hip, waist)
    expected = {key: values[0] for key, values in specs.items()}
    for key, parent in expected.items():
        bone = rig.data.bones[key]
        assert (bone.parent.name if bone.parent else None) == parent
        assert bone.use_deform == specs[key][4]
    assert abs(rig.location.x - x) < 1e-6
    check_pose(rig, proxy, height)
    check_glb(Path(__file__).resolve().parent / f'{STEM}_{name}.glb', expected)
    print(f'{name} : {height:.2f} m · T-pose · 55 os déformants · 14 attaches · FK, IK, pôles et appuis · GLB 70 joints')
