"""Construit trois corps de confection blancs sur les armatures Aldoria V1."""

from collections import defaultdict
from math import exp, pi
from pathlib import Path
import json
import re
import sys
import zipfile

import bpy
from mathutils import Quaternion, Vector

HERE = Path(__file__).resolve().parent
RIG_DIR = HERE.parent
SOURCE = RIG_DIR.parent / 'carmine-3d' / 'sources'
sys.dont_write_bytecode = True
sys.path.insert(0, str(SOURCE))
from anatomie import DATA, map_segment, obj

STEM = 'Aldoria_Corps_Humanoides_V1'
VARIANTS = {
    # Amplitude des volumes au thorax, à la taille et aux hanches.
    'Homme': (1.75, False, 1.055, 1.02, .995, 1.06, 1.03),
    'Femme': (1.65, True, 1.0, .99, 1.075, .94, 1.01),
    'Carmine': (1.70, False, 1.00, .93, .97, .98, 1.025),
}
FINGERS = ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')


def raw_body(female):
    with zipfile.ZipFile(DATA / 'hm08-source.zip') as archive:
        raw, _, groups = obj(archive.read('base.obj').decode())
        target = archive.read('caucasian-male-young.target').decode() if not female else None
        authored = json.loads(archive.read('default_weights.mhw'))['weights']
    if female:
        with zipfile.ZipFile(HERE / 'morphologie-femme-cc0.zip') as archive:
            target = archive.read('caucasian-female-young.target').decode()
    for line in target.splitlines():
        terms = line.split()
        if terms and terms[0].isdigit():
            index = int(terms[0])
            raw[index] = tuple(value + float(delta) for value, delta in zip(raw[index], terms[1:]))
    body = [tuple(corner[0] for corner in face) for face in groups['body']]
    eyes = {side: [tuple(corner[0] for corner in face) for face in groups['helper-' + side + '-eye']]
            for side in ('l', 'r')}
    ids = {i for face in body for i in face}
    floor = min(raw[i][1] for i in ids)
    scale = 1.75 / (max(raw[i][1] for i in ids) - floor)
    points = [Vector((x*scale, -y*scale, (z-floor)*scale)) for x, z, y in raw]
    joints = {}
    for group, faces in groups.items():
        if group.startswith('joint-'):
            corners = {corner[0] for face in faces for corner in face}
            joints[group[6:]] = sum((points[i] for i in corners), Vector()) / len(corners)
    return points, joints, body, eyes, ids, authored


def bone_name(name):
    if name.endswith(('.L', '.R')):
        name, side = name[:-2], name[-2:]
    else:
        side = ''
    finger = re.fullmatch(r'finger([1-5])-([1-3])', name)
    if finger:
        return FINGERS[int(finger[1]) - 1] + finger[2] + side
    for source, target in (
        ('metacarpal', 'Hand'), ('wrist', 'Hand'), ('lowerarm', 'Forearm'),
        ('upperarm', 'UpperArm'), ('lowerleg', 'Shin'), ('upperleg', 'Thigh'),
        ('foot', 'Foot'), ('toe', 'Toe'), ('clavicle', 'Clavicle'), ('shoulder', 'Clavicle'),
    ):
        if name.startswith(source):
            return target + side
    if name.startswith('neck'):
        return 'Neck'
    if name.startswith(('pelvis', 'root')):
        return 'Hips'
    if name.startswith('spine'):
        return {'spine01': 'Spine', 'spine02': 'Spine', 'spine03': 'Chest',
                'spine04': 'UpperChest', 'spine05': 'UpperChest'}[name]
    if name.startswith('breast'):
        return 'Chest'
    if name == 'jaw':
        return 'Jaw'
    return 'Head'


def rig_transforms(joints, bones, height, chest, waist, hip, limbs, head_width):
    old_shoulder = joints['l-shoulder'].z
    new_shoulder = bones['UpperArm.L'].head_local.z
    old_hip, new_hip = joints['l-upper-leg'].z, bones['Thigh.L'].head_local.z
    old_neck, new_neck = joints['neck'].z, bones['Neck'].head_local.z
    levels = ((0, 0), (old_hip, new_hip), (old_shoulder, new_shoulder),
              (old_neck, new_neck + .017), (1.75, height))

    def torso(point):
        x, y, z = point
        for (start, a), (end, b) in zip(levels, levels[1:]):
            if z <= end or end == 1.75:
                new_z = a + (z-start) * (b-a) / (end-start)
                break
        # Entre les os, les volumes se modulent indépendamment des longueurs.
        proportion = height / 1.75
        width = proportion * (
            1 + (chest-1)*exp(-((z-1.34)/.17)**2)
            + (waist-1)*exp(-((z-1.12)/.12)**2)
            + (hip-1)*exp(-((z-.94)/.14)**2)
            + (head_width-1)*exp(-((z-1.66)/.18)**2))
        if z < 1.56:
            shoulder_match = bones['UpperArm.L'].head_local.x / (joints['l-shoulder'].x * proportion)
            width *= 1 + (shoulder_match-1)*exp(-((z-old_shoulder)/.095)**2)
        return Vector((x*width, (y-joints['l-shoulder'].y)*proportion, new_z))

    transforms = {}
    depth = Vector((0, 1, 0))
    for side in ('L', 'R'):
        lower = side.lower() + '-'
        suffix = '.' + side
        shoulder, elbow, hand, thigh, knee, ankle = (
            joints[lower+part] for part in ('shoulder', 'elbow', 'hand', 'upper-leg', 'knee', 'ankle'))
        dest = {name: bones[name + suffix] for name in ('UpperArm', 'Forearm', 'Thigh', 'Shin', 'Hand', 'Foot', 'Toe')}
        for name, old_head, old_tail in (
            ('UpperArm', shoulder, elbow), ('Forearm', elbow, hand),
            ('Thigh', thigh, knee), ('Shin', knee, ankle),
        ):
            bone = dest[name]
            place = map_segment(old_head, old_tail, bone.head_local, bone.tail_local, depth, depth)
            source_axis = (old_tail - old_head).normalized()
            radial_scale = height / 1.75 * limbs

            def segment(p, place=place, origin=old_head, along=source_axis, radial=radial_scale):
                axial = origin + along * (p - origin).dot(along)
                return Vector(place(axial + (p - axial) * radial))

            transforms[name + suffix] = segment

        middle = joints[lower+'finger-3-1']
        across = joints[lower+'finger-5-1'] - joints[lower+'finger-2-1']
        dest_across = bones['Pinky1'+suffix].head_local - bones['Index1'+suffix].head_local
        new_hand = dest['Hand'].head_local
        new_middle = bones['Middle1'+suffix].head_local
        palm_fn = map_segment(hand, middle, new_hand, new_middle, across, dest_across)

        def palm(p, place=palm_fn, origin=hand, axis=(middle-hand).normalized(), ratio=height/1.75):
            axial = origin + axis * (p - origin).dot(axis)
            return Vector(place(axial + (p - axial) * ratio))

        transforms['Hand' + suffix] = palm
        for finger, name in enumerate(FINGERS, 1):
            for segment in range(1, 4):
                first = palm(joints[f'{lower}finger-{finger}-{segment}'])
                last = palm(joints[f'{lower}finger-{finger}-{segment+1}'])
                key = f'{name}{segment}{suffix}'
                bone = bones[key]
                adapt = map_segment(first, last, bone.head_local, bone.tail_local,
                                    (0, 0, 1), (0, 0, 1))

                def digit(p, palm=palm, adapt=adapt):
                    return Vector(adapt(palm(p)))

                transforms[key] = digit

        foot = dest['Foot']
        toe = dest['Toe']
        old_ball = joints[lower+'foot-1'].y

        def shoe(p, ankle=ankle, foot=foot, toe=toe, old_ball=old_ball, ratio=height/1.75):
            local = p - ankle
            y = foot.head_local.y + local.y * ((toe.head_local.y-foot.head_local.y)/(old_ball-ankle.y))
            return Vector((foot.head_local.x + local.x*ratio, y, p.z*foot.head_local.z/ankle.z))

        transforms['Foot'+suffix] = transforms['Toe'+suffix] = shoe
    return torso, transforms


def make_body(rig, group, name, white):
    height, female, *profile = VARIANTS[name]
    points, joints, faces, eyes, ids, authored = raw_body(female)
    torso, transforms = rig_transforms(joints, rig.data.bones, height, *profile)
    weights = defaultdict(lambda: defaultdict(float))
    for source, entries in authored.items():
        bone = bone_name(source)
        for index, value in entries:
            if index in ids:
                weights[index][bone] += value
    for side, eye_faces in eyes.items():
        for index in {corner for face in eye_faces for corner in face}:
            weights[index]['Eye.' + side.upper()] = 1.0
            ids.add(index)
        faces.extend(eye_faces)

    ordered = sorted(ids)
    positions = {}
    for i in ordered:
        influences = weights[i]
        total = sum(influences.values())
        assert total > 0, i
        p = points[i]
        positions[i] = sum((transforms.get(key, torso)(p) * (weight / total)
                            for key, weight in influences.items()), Vector())

    # Neutralise les petits reliefs de surface sur le torse et le pubis.
    adjacent = defaultdict(set)
    for face in faces:
        for i, current in enumerate(face):
            adjacent[current].update((face[i-1], face[(i+1) % len(face)]))
    smooth = {}
    for i, point in positions.items():
        x, y, z = point
        pubis = exp(-(x/.045)**2 - ((z-height*.48)/.048)**2)
        chest = exp(-((abs(x)-height*.056)/.040)**2 - ((z-height*.756)/.039)**2)
        strength = min(1, pubis + chest) if y < -.025 else 0
        if strength > .04:
            smooth[i] = strength
    for _ in range(10):
        positions.update({i: positions[i].lerp(
            sum((positions[j] for j in adjacent[i]), Vector()) / len(adjacent[i]), .5 * amount)
            for i, amount in smooth.items()})
    min_z = min(p.z for p in positions.values())
    max_z = max(p.z for p in positions.values())
    assert abs(min_z) < .02 and abs(max_z-height) < .02
    for p in positions.values():
        p.z = (p.z-min_z)*height/(max_z-min_z)

    indices = {index: n for n, index in enumerate(ordered)}
    mesh = bpy.data.meshes.new('Anatomie_' + name)
    mesh.from_pydata([positions[i] for i in ordered], [],
                     [tuple(indices[i] for i in face) for face in faces])
    mesh.update()
    assert not mesh.validate(), name
    body = bpy.data.objects.new('Corps_' + name, mesh)
    group.objects.link(body)
    body.parent = rig
    body.data.materials.append(white)
    for poly in mesh.polygons:
        poly.use_smooth = True
    vertex_groups = {bone.name: body.vertex_groups.new(name=bone.name)
                     for bone in rig.data.bones if bone.use_deform}
    for i, index in enumerate(ordered):
        influences = sorted(weights[index].items(), key=lambda item: -item[1])[:4]
        total = sum(weight for _, weight in influences)
        for key, weight in influences:
            vertex_groups[key].add([i], weight/total, 'REPLACE')
    mod = body.modifiers.new('Armature Aldoria V1', 'ARMATURE')
    mod.object = rig
    mod.use_deform_preserve_volume = True
    rig.show_in_front = False

    assert abs(max(v.co.z for v in mesh.vertices) - height) < 1e-6
    assert min(v.co.z for v in mesh.vertices) == 0
    assert all(abs(sum(g.weight for g in v.groups)-1) < 1e-6 for v in mesh.vertices)
    print(f'{name} : {height:.2f} m · {len(mesh.vertices)} sommets · {len(mesh.polygons)} faces')
    return body


def main():
    source = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else str(RIG_DIR/'Aldoria_Humanoid_Rig_V1.blend')
    bpy.ops.wm.open_mainfile(filepath=source)
    if bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    scene = bpy.context.scene
    scene.name = 'Aldoria • Corps blancs'
    white = bpy.data.materials.new('Blanc mat')
    white.diffuse_color = (.92, .92, .92, 1)
    white.use_nodes = True
    shader = white.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (.92, .92, .92, 1)
    shader.inputs['Roughness'].default_value = .58
    bodies = {}
    for name in VARIANTS:
        group = bpy.data.collections[name]
        rig = bpy.data.objects['Rig_' + name]
        bpy.data.objects.remove(bpy.data.objects['Gabarit_' + name], do_unlink=True)
        bodies[name] = make_body(rig, group, name, white)
        rig.hide_set(True)

    titles = {
        'Titre': 'ALDORIA / CORPS DE RÉFÉRENCE',
        'Information': 'PROPORTIONS   /   ÉCHELLE COMMUNE',
        'Légende': 'T-POSE   /   BLANC MAT   /   ARMATURE ALDORIA V1',
    }
    for obj in bpy.data.collections['Planche • rendu F12'].objects:
        if obj.name in titles:
            obj.data.body = titles[obj.name]
        if obj.name in VARIANTS:
            obj.data.materials[0] = bpy.data.materials['Titres']
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = bodies['Carmine']
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.region_3d.view_distance = 8.3
                space.region_3d.view_location = (0, 0, .91)
                space.region_3d.view_rotation = Quaternion((1, 0, 0), pi/2)
                space.overlay.show_overlays = False
                space.shading.color_type = 'MATERIAL'
            elif area.type == 'PROPERTIES':
                area.spaces.active.context = 'MODIFIER'
    grey = bpy.data.materials['Fond'].node_tree.nodes.get('Principled BSDF')
    grey.inputs['Base Color'].default_value = (.017, .020, .025, 1)
    grey.inputs['Emission Color'].default_value = (.017, .020, .025, 1)
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 94
    scene.render.filepath = '//' + STEM + '.jpg'
    scene.cycles.samples = 32
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE / (STEM + '.blend')), compress=True)
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
