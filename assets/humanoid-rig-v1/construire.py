"""Construit les armatures de référence et leurs GLB avec Blender 4.3+."""

from math import cos, pi, sin, tau
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector


OUTPUT = Path(__file__).resolve().parent
STEM = 'Aldoria_Humanoid_Rig_V1'
VARIANTS = (
    ('Homme', 1.75, -1.96, .215, .098, .915, (.16, .63, .78)),
    ('Femme', 1.65, 0, .174, .105, .865, (.36, .76, .64)),
    ('Carmine', 1.70, 1.96, .202, .091, .894, (.90, .32, .27)),
)
DIGITS = ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')
CHAINS = (('Arm', 'UpperArm', 'Forearm', 'Hand', 'Clavicle'),
          ('Leg', 'Thigh', 'Shin', 'Foot', 'Hips'))


def collection(name):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    return group


def mesh_object(name, group, vertices, faces):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    return obj


def activate(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def specifications(height, shoulder, hip, waist):
    ratio = height / 1.75
    bones = {}

    def add(name, parent, head, tail, layer='Corps', deform=True, roll=(0, 1, 0)):
        bones[name] = (parent, Vector(head), Vector(tail), layer, deform, Vector(roll))

    def axial(name, parent, bottom, top, layer='Corps', deform=True):
        add(name, parent, (0, 0, bottom), (0, 0, top), layer, deform)

    shoulder_z = height - .31 * ratio
    neck_z = height - .295 * ratio
    head_z = height - .207 * ratio
    add('Root', None, (0, 0, 0), (0, .12, 0), deform=False, roll=(0, 0, 1))
    axial('Hips', 'Root', waist, waist + .13 * ratio)
    axial('Spine', 'Hips', waist + .13 * ratio, waist + .275 * ratio)
    axial('Chest', 'Spine', waist + .275 * ratio, waist + .403 * ratio)
    axial('UpperChest', 'Chest', waist + .403 * ratio, neck_z)
    axial('Neck', 'UpperChest', neck_z, head_z)
    axial('Head', 'Neck', head_z, height)
    add('Jaw', 'Head', (0, -.015 * ratio, head_z + .053 * ratio),
        (0, -.08 * ratio, head_z + .016 * ratio), 'Visage', roll=(0, 0, 1))

    for side, sign in (('L', 1), ('R', -1)):
        side_name = f'.{side}'
        elbow = shoulder + .269 * ratio
        wrist = elbow + .232 * ratio
        palm = wrist + .088 * ratio
        knee_z = waist * .55
        ankle_z = .09 * ratio
        toe_y = -.136 * ratio
        limb_names = {'Clavicle': 'UpperChest', 'Thigh': 'Hips', 'Eye': 'Head'}

        def lateral(name, parent, head, tail, layer='Corps', roll=(0, 1, 0)):
            def mirror(point):
                return (sign * point[0], point[1], point[2])
            add(name + side_name, limb_names.get(name, parent + side_name),
                mirror(head), mirror(tail), layer, roll=roll)

        lateral('Eye', '', (.032 * ratio, -.069 * ratio, head_z + .101 * ratio),
                (.032 * ratio, -.091 * ratio, head_z + .101 * ratio), 'Visage', (0, 0, 1))
        lateral('Clavicle', '', (.039 * ratio, 0, shoulder_z), (shoulder, 0, shoulder_z))
        lateral('UpperArm', 'Clavicle', (shoulder, 0, shoulder_z),
                (elbow, .013 * ratio, shoulder_z), 'FK')
        lateral('Forearm', 'UpperArm', (elbow, .013 * ratio, shoulder_z),
                (wrist, 0, shoulder_z), 'FK')
        lateral('Hand', 'Forearm', (wrist, 0, shoulder_z), (palm, 0, shoulder_z), 'FK')
        for digit, start, depth, width, spread in (
            ('Thumb', -.052, -.029, .082, -.067), ('Index', -.006, -.028, .077, -.011),
            ('Middle', 0, -.009, .088, -.002), ('Ring', -.004, .011, .081, .006),
            ('Pinky', -.014, .030, .065, .014),
        ):
            def finger_point(fraction):
                return (palm + (start + width * fraction) * ratio,
                        (depth + spread * fraction) * ratio,
                        shoulder_z - (.004 + .009 * fraction) * ratio)
            for i, (start_fraction, end_fraction) in enumerate(zip((0, .43, .76), (.43, .76, 1)), 1):
                lateral(digit + str(i), 'Hand' if i == 1 else digit + str(i-1),
                        finger_point(start_fraction), finger_point(end_fraction), 'Doigts')
        lateral('Thigh', '', (hip, 0, waist), (hip + .009 * ratio, -.018 * ratio, knee_z), 'FK')
        lateral('Shin', 'Thigh', (hip + .009 * ratio, -.018 * ratio, knee_z),
                (hip + .013 * ratio, 0, ankle_z), 'FK')
        lateral('Foot', 'Shin', (hip + .013 * ratio, 0, ankle_z),
                (hip + .013 * ratio, toe_y, .035 * ratio), 'FK', (0, 0, 1))
        lateral('Toe', 'Foot', (hip + .013 * ratio, toe_y, .035 * ratio),
                (hip + .013 * ratio, -.207 * ratio, .022 * ratio), 'FK', (0, 0, 1))

        def attachment(label, parent, x, y, z, direction):
            head = Vector((sign * x, y * ratio, z))
            tail = head + Vector(direction) * .047 * ratio
            parent_name = 'Hips' if parent == 'Hips' else parent + side_name
            add('Socket_' + label + side_name, parent_name, head, tail,
                'Attaches', False, (0, 0, 1))

        attachment('Grip', 'Hand', wrist + .048 * ratio, 0, shoulder_z - .018 * ratio, (0, -1, 0))
        attachment('Spell', 'Hand', palm, 0, shoulder_z - .047 * ratio, (0, -1, 0))
        attachment('Dagger', 'Hips', hip + .068 * ratio, .016, waist + .005 * ratio, (0, 0, 1))

    for label, parent, x, y, z, direction in (
        ('Sword', 'Hips', -hip - .065 * ratio, .024, waist + .02 * ratio, (0, 0, 1)),
        ('Bow', 'UpperChest', -.061 * ratio, .155, shoulder_z - .045 * ratio, (0, 0, 1)),
        ('Spear', 'UpperChest', .075 * ratio, .170, shoulder_z - .055 * ratio, (0, 0, 1)),
        ('Shield', 'UpperChest', 0, .195, shoulder_z - .085 * ratio, (0, 1, 0)),
        ('Quiver', 'UpperChest', hip + .024 * ratio, .160, shoulder_z - .090 * ratio, (0, 0, 1)),
        ('Cape', 'UpperChest', 0, .091, shoulder_z, (0, 1, 0)),
        ('Headwear', 'Head', 0, 0, height - .018 * ratio, (0, 0, 1)),
        ('Necklace', 'UpperChest', 0, -.115, shoulder_z - .043 * ratio, (0, -1, 0)),
    ):
        head = Vector((x, y * ratio, z))
        add('Socket_' + label, parent, head, head + Vector(direction) * .047 * ratio,
            'Attaches', False, (0, 0, 1))
    return bones


def widget(group, name, scale, plane='XZ', count=24):
    vertices = []
    for i in range(count):
        a, b = scale * cos(tau * i / count), scale * sin(tau * i / count)
        vertices.append((a, 0, b) if plane == 'XZ' else (a, b, 0))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [(i, (i+1) % count) for i in range(count)], [])
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    obj.hide_set(True)
    return obj


def create_rig(group, variant, bones, widgets):
    name, height, x, *_ = variant
    data = bpy.data.armatures.new(f'Aldoria • {name}')
    rig = bpy.data.objects.new(f'Rig_{name}', data)
    group.objects.link(rig)
    rig.location.x = x
    rig['stature_m'] = height
    rig['standard'] = 'Aldoria Humanoid V1'
    rig.show_in_front = True
    data.display_type = 'OCTAHEDRAL'
    layers = {name: data.collections.new(name) for name in ('Corps', 'FK', 'Doigts', 'Visage', 'IK', 'Attaches', 'Mécanisme')}
    activate(rig)
    bpy.ops.object.mode_set(mode='EDIT')

    def edit(name, parent, head, tail, layer, deform, roll):
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = data.edit_bones[parent]
            bone.use_connect = (deform or name.startswith('MCH_')) and (bone.parent.tail - head).length < 1e-6
        bone.use_deform = deform
        normal = roll if abs((tail - head).normalized().dot(roll)) < .98 else Vector((1, 0, 0))
        bone.align_roll(normal)
        layers[layer].assign(bone)

    for bone_name, spec in bones.items():
        edit(bone_name, *spec)
    limbs = []
    for side in ('L', 'R'):
        suffix = '.' + side
        for label, first, second, end, parent in CHAINS:
            first, second, end = (part + suffix for part in (first, second, end))
            parent = 'Clavicle' + suffix if label == 'Arm' else parent
            initial, bend, goal = (bones[b][1] for b in (first, second, end))
            mech_first, mech_second = 'MCH_' + first, 'MCH_' + second
            target, pole = f'IK_{label}{suffix}', f'Pole_{label}{suffix}'
            edit(mech_first, parent, initial, bend, 'Mécanisme', False, bones[first][-1])
            edit(mech_second, mech_first, bend, goal, 'Mécanisme', False, bones[second][-1])
            edit(target, 'Root', goal, bones[end][2], 'IK', False, bones[end][-1])
            direction = (goal - initial).normalized()
            outward = bend - initial - direction * direction.dot(bend - initial)
            pole_position = bend + outward.normalized() * .28
            edit(pole, 'Root', pole_position, pole_position + Vector((0, 0, .07)), 'IK', False, Vector((0, 1, 0)))
            limbs.append((label, first, second, end, mech_first, mech_second, target, pole, bend))
    bpy.ops.object.mode_set(mode='OBJECT')
    for bone in data.bones:
        if bone.name.startswith('Socket_'):
            bone.color.palette = 'THEME04'
        elif bone.name.startswith(('IK_', 'Pole_')):
            bone.color.palette = 'THEME03'
        elif bone.name.endswith('.L'):
            bone.color.palette = 'THEME04'
        elif bone.name.endswith('.R'):
            bone.color.palette = 'THEME01'
        else:
            bone.color.palette = 'THEME09'

    for label, first, second, end, mech_first, mech_second, target, pole, bend in limbs:
        for ctrl, kind in ((target, label), (pole, 'Pole')):
            pb = rig.pose.bones[ctrl]
            pb.custom_shape = widgets[kind]
            pb.use_custom_shape_bone_size = False
            pb.lock_scale = (True,) * 3
        rig.pose.bones[pole].lock_rotation = (True,) * 3
        settings = rig.pose.bones[target]
        settings['IK_FK'] = 0.0
        settings.id_properties_ui('IK_FK').update(min=0.0, max=1.0, description='0 = FK · 1 = IK')
        ik = rig.pose.bones[mech_second].constraints.new('IK')
        ik.target, ik.subtarget = rig, target
        ik.pole_target, ik.pole_subtarget = rig, pole
        ik.chain_count = 2
        ik.use_stretch = False
        # Place le plan de flexion sur le coude/genou de repos, selon le roulis Blender.
        axis = data.bones[mech_first].matrix_local.to_3x3() @ Vector((1, 0, 0))
        start = data.bones[first].head_local
        end_pos = data.bones[end].head_local
        first_axis = (bend - start).normalized()
        chain = end_pos - start
        pole_vec = data.bones[pole].head_local - start
        projected = chain.cross(pole_vec).cross(first_axis)
        angle = axis.angle(projected)
        ik.pole_angle = angle if axis.cross(projected).dot(first_axis) < 0 else -angle
        for owner, driver_target, space in ((first, mech_first, 'LOCAL'),
                                            (second, mech_second, 'LOCAL'),
                                            (end, target, 'POSE')):
            constraint = rig.pose.bones[owner].constraints.new('COPY_ROTATION')
            constraint.name = 'IK / FK'
            constraint.target, constraint.subtarget = rig, driver_target
            constraint.owner_space = constraint.target_space = space
            constraint.influence = 0
            driver = constraint.driver_add('influence').driver
            driver.type = 'AVERAGE'
            value = driver.variables.new()
            value.type = 'SINGLE_PROP'
            value.targets[0].id = rig
            value.targets[0].data_path = f'pose.bones["{target}"]["IK_FK"]'
    root = rig.pose.bones['Root']
    root.custom_shape = widgets['Root']
    root.use_custom_shape_bone_size = False
    for layer in ('Visage', 'Attaches', 'Mécanisme'):
        layers[layer].is_visible = False
    return rig


def material(name, rgb, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Metallic'].default_value = .18 if not emission else 0
    shader.inputs['Roughness'].default_value = .36
    shader.inputs['Emission Color'].default_value = (*rgb, 1)
    shader.inputs['Emission Strength'].default_value = emission
    return mat


def create_proxy(group, rig, variant):
    name, height, _, _, _, _, color = variant
    vertices, faces, surfaces, weights = [], [], [], []

    def shape(points, polygons, material_id, bone):
        start = len(vertices)
        vertices.extend(points)
        faces.extend(tuple(start + i for i in polygon) for polygon in polygons)
        surfaces.extend([material_id] * len(polygons))
        weights.extend([bone] * len(points))

    # Les facettes rendent visible le sens des os et donnent un maillage témoin
    # au moteur d'importation et au contrôle de déformation.
    for bone in rig.data.bones:
        if not bone.use_deform:
            continue
        name_part = bone.name.split('.')[0]
        head, tail = bone.head_local, bone.tail_local
        axis = (tail - head).normalized()
        basis = axis.cross(Vector((0, 1, 0)))
        if basis.length < .1:
            basis = axis.cross(Vector((0, 0, 1)))
        basis.normalize()
        cross = axis.cross(basis)
        radius = min(.056, bone.length * .20)
        if name_part in ('Hips', 'Spine', 'Chest', 'UpperChest', 'Head'):
            radius = bone.length * (.39 if name_part == 'Head' else .30)
        ring = [basis * (cos(k * pi/4) * radius) + cross * (sin(k * pi/4) * radius * .78)
                for k in range(8)]
        points = [head, tail]
        points.extend(head.lerp(tail, .29) + vector for vector in ring)
        points.extend(head.lerp(tail, .83) + vector * .52 for vector in ring)
        triangles = []
        for i in range(8):
            j = (i + 1) % 8
            triangles.extend(((0, 2+j, 2+i), (2+i, 2+j, 10+j, 10+i), (1, 10+i, 10+j)))
        shape(points, triangles, 0, bone.name)

        if bone.length > .09 and name_part not in ('Clavicle', 'Head'):
            ball = radius * .38
            joint = [head + Vector(co) * ball for co in (
                (1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
            shape(joint, [(i, (i+1) % 4, 4) for i in range(4)] +
                  [((i+1) % 4, i, 5) for i in range(4)], 1, bone.name)

    for side in ('L', 'R'):
        foot = rig.data.bones['Foot.' + side]
        toe = rig.data.bones['Toe.' + side]
        x, y, _ = foot.tail_local
        width = .024 * height / 1.75
        for bone, back, front in ((foot, .026, y), (toe, y, toe.tail_local.y)):
            points = [(x-width, back, 0), (x+width, back, 0),
                      (x+width, front, 0), (x-width, front, 0),
                      (x, (back+front)*.5, .033 * height / 1.75)]
            shape(points, [(0, 1, 2, 3), (1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)], 0, bone.name)

    proxy = mesh_object('Gabarit_' + name, group, vertices, faces)
    proxy.parent = rig
    proxy.data.materials.append(material(name, color))
    proxy.data.materials.append(material(name + ' · articulations', tuple(.55+.35*c for c in color)))
    for face, surface in zip(proxy.data.polygons, surfaces):
        face.material_index = surface
    groups = {bone: proxy.vertex_groups.new(name=bone) for bone in dict.fromkeys(weights)}
    for index, bone in enumerate(weights):
        groups[bone].add([index], 1, 'REPLACE')
    mod = proxy.modifiers.new('Armature Aldoria', 'ARMATURE')
    mod.object = rig
    proxy.hide_select = True
    return proxy


def save_glb(rig, proxy, filename):
    # Le clone ne contient que les articulations du skin et les attaches,
    # tout en conservant les matrices locales de liaison et le sol à l'origine.
    work = collection('Export temporaire')
    export_rig = rig.copy()
    export_rig.data = rig.data.copy()
    export_rig.animation_data_clear()
    work.objects.link(export_rig)
    export_rig.location = (0, 0, 0)
    for bone in export_rig.pose.bones:
        for constraint in list(bone.constraints):
            bone.constraints.remove(constraint)
        bone.custom_shape = None
        bone.matrix_basis.identity()
    activate(export_rig)
    bpy.ops.object.mode_set(mode='EDIT')
    for bone in list(export_rig.data.edit_bones):
        if bone.name.startswith(('MCH_', 'IK_', 'Pole_')):
            export_rig.data.edit_bones.remove(bone)
    bpy.ops.object.mode_set(mode='OBJECT')
    export_proxy = proxy.copy()
    work.objects.link(export_proxy)
    export_proxy.parent = export_rig
    export_proxy.modifiers[0].object = export_rig
    export_proxy.hide_select = False
    armature_data = export_rig.data
    original_name, proxy_name = rig.name, proxy.name
    rig.name, proxy.name = 'Authoring_' + original_name, 'Authoring_' + proxy_name
    export_rig.name, export_proxy.name = original_name, proxy_name
    try:
        export_proxy.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=str(filename), use_selection=True, export_animations=False,
            export_yup=True, export_def_bones=False, export_leaf_bone=False,
        )
    finally:
        bpy.data.objects.remove(export_proxy, do_unlink=True)
        bpy.data.objects.remove(export_rig, do_unlink=True)
        bpy.data.armatures.remove(armature_data)
        bpy.data.collections.remove(work)
        rig.name, proxy.name = original_name, proxy_name


def presentation(group, scene):
    ink = material('Titres', (.71, .86, .98), .8)
    subtle = material('Graduations', (.18, .35, .50), .55)
    faint = material('Tracé', (.033, .08, .14), .34)
    dark = material('Fond', (.010, .022, .042), .24)

    def stripe(name, x1, z1, x2, z2, mat, y=.28):
        obj = mesh_object(name, group, [(x1, y, z1), (x2, y, z1),
                                        (x2, y, z2), (x1, y, z2)], [(0, 1, 2, 3)])
        obj.data.materials.append(mat)

    def letter(name, content, x, z, size, mat=ink, align='LEFT'):
        text = bpy.data.curves.new(name, 'FONT')
        text.body, text.size, text.align_x = content, size, align
        text.space_character = 1.10
        text.materials.append(mat)
        obj = bpy.data.objects.new(name, text)
        group.objects.link(obj)
        obj.rotation_euler.x = pi / 2
        obj.location = (x, .21, z)

    stripe('Fond', -8, -4, 8, 5, dark, y=.65)
    stripe('Trait du titre', -2.94, 1.984, 2.94, 1.988, subtle)
    letter('Titre', 'ALDORIA / RIG HUMANOÏDE V1', -2.93, 2.105, .135)
    letter('Information', 'T-POSE     /     ÉCHELLE COMMUNE', 2.93, 2.122, .052, subtle, 'RIGHT')
    for z, label in ((0, '0'), (.5, '0,5'), (1, '1,0'), (1.5, '1,5'), (1.75, '1,75 m')):
        stripe('Ligne ' + label, -2.93, z-.002, 2.93, z, subtle if z == 0 else faint)
        letter('Graduation ' + label, label, -2.925, z+.020, .051, subtle)
    for _, _, x, *_ in VARIANTS:
        stripe('Axe médian', x-.001, 0, x+.001, 1.89, faint)
    for name, height, x, _, _, _, color in VARIANTS:
        mat = material('Légende ' + name, color, .90)
        label = f'{name.upper()}    /    {height:.2f} m'.replace('.', ',')
        letter(name, label, x, -.18, .081, mat, 'CENTER')
    stripe('Trait inférieur', -2.94, -.279, 2.94, -.275, faint)
    letter('Légende', '55 OS DÉFORMANTS PAR VARIANTE   /   14 ATTACHES   /   IK-FK BRAS ET JAMBES', -2.93, -.386, .058, subtle)
    letter('Vue', 'VUE DE FACE', 2.93, -.386, .058, subtle, 'RIGHT')

    camera_data = bpy.data.cameras.new('Face orthographique')
    camera = bpy.data.objects.new('Face orthographique', camera_data)
    group.objects.link(camera)
    camera.location = (0, -8, .89)
    camera.rotation_euler.x = pi / 2
    camera_data.type, camera_data.ortho_scale = 'ORTHO', 6.27
    scene.camera = camera

    for name, loc, energy, size in (('Principale', (-2, -4, 4), 550, 4),
                                    ('Douce', (3, -3, 1.5), 240, 3)):
        lamp = bpy.data.lights.new(name, 'AREA')
        lamp.energy, lamp.shape, lamp.size = energy, 'DISK', size
        obj = bpy.data.objects.new(name, lamp)
        group.objects.link(obj)
        obj.location = loc
        obj.rotation_euler = (Vector((0, 0, 1)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    for obj in group.objects:
        obj.hide_set(True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = 'Aldoria • Comparaison'
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.length_unit = 'METERS'
    scene.world = bpy.data.worlds.new('Aldoria')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.085, .12, .18, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .42
    widgets_group = collection('Formes des contrôleurs')
    widgets_group.hide_render = True
    widgets = {'Root': widget(widgets_group, 'Anneau au sol', .18, plane='XY'),
               'Arm': widget(widgets_group, 'Cible main', .044, plane='XY', count=8),
               'Leg': widget(widgets_group, 'Cible pied', .067, count=8),
               'Pole': widget(widgets_group, 'Pôle', .022, plane='XY', count=4)}

    for variant in VARIANTS:
        name, height, _, shoulder, hip, waist, _ = variant
        group = collection(name)
        rig = create_rig(group, variant, specifications(height, shoulder, hip, waist), widgets)
        proxy = create_proxy(group, rig, variant)
        save_glb(rig, proxy, OUTPUT / f'{STEM}_{name}.glb')
    presentation(collection('Planche • rendu F12'), scene)

    instructions = bpy.data.texts.new('Aldoria • Guide du rig')
    instructions.write((OUTPUT / 'README.md').read_text(encoding='utf-8'))
    activate(bpy.data.objects['Rig_Carmine'])
    bpy.ops.object.mode_set(mode='POSE')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.region_3d.view_rotation = Quaternion((1, 0, 0), pi / 2)
                space.region_3d.view_distance = 6.2
                space.region_3d.view_location = (0, 0, .85)
                space.region_3d.view_perspective = 'ORTHO'
                space.overlay.show_floor = False
                space.overlay.show_axis_x = space.overlay.show_axis_y = False
                space.overlay.show_relationship_lines = False
                space.shading.color_type = 'MATERIAL'
            elif area.type == 'PROPERTIES':
                area.spaces.active.context = 'DATA'

    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1920, 920
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = '//' + STEM + '.png'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT / (STEM + '.blend')), compress=True)
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
