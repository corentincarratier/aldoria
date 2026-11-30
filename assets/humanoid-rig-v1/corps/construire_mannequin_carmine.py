"""Construit le mannequin cubique de Carmine à partir de sections de confection."""

from collections import Counter
from math import pi, radians
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Quaternion, Vector

HERE = Path(__file__).resolve().parent
STEM = 'Aldoria_Carmine_Mannequin_V1'
CONTOUR = ((0, -1), (.68, -1), (.98, -.66), (1, -.24), (1, .24), (.98, .66),
           (0, 1), (-.98, .66), (-1, .24), (-1, -.24), (-.98, -.66), (-.68, -1))
LEG_SHAPE = ((-.65, -1), (.55, -1), (1, -.60), (1, 0), (1, .61),
             (.53, 1), (-.58, 1), (-1, 0))
ARM_SHAPE = ((-.62, -.76), (-.23, -1), (.32, -.96), (1, -.61), (1, .60),
             (.35, .97), (-.27, 1), (-1, .59))
BEVEL = ((-1, -.59), (-.59, -1), (.59, -1), (1, -.59),
         (1, .59), (.59, 1), (-.59, 1), (-1, .59))
DIGITS = ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')


class Mesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.weights = []

    def node(self, point, weights):
        index = len(self.vertices)
        self.vertices.append(tuple(point))
        self.weights.append(weights)
        return index

    def ring(self, points, weights):
        return [self.node(point, weights) for point in points]

    def join(self, first, second, opening=()):
        for i in range(len(first)):
            j = (i+1) % len(first)
            if i not in opening:
                self.faces.append((first[i], first[j], second[j], second[i]))

    def cap(self, indices):
        self.faces.append(tuple(indices))

    def solid(self, object_name, group, rig, material):
        edges = Counter(tuple(sorted((face[i], face[(i+1) % len(face)])))
                        for face in self.faces for i in range(len(face)))
        assert all(count == 2 for count in edges.values()), 'Contours ouverts'
        data = bpy.data.meshes.new(object_name)
        data.from_pydata(self.vertices, [], self.faces)
        data.update()
        assert not data.validate()
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
        body = bpy.data.objects.new(object_name, data)
        group.objects.link(body)
        body.parent = rig
        data.materials.append(material)
        groups = {}
        for i, weights in enumerate(self.weights):
            total = sum(weight for _, weight in weights)
            for name, value in weights:
                if name not in groups:
                    groups[name] = body.vertex_groups.new(name=name)
                groups[name].add([i], value/total, 'REPLACE')
        skin = body.modifiers.new('Armature Aldoria V1', 'ARMATURE')
        skin.object = rig
        skin.use_deform_preserve_volume = True
        return body


def trunk_section(z, width, depth, center, bevel=1.0, raised_hip=False):
    for x, y in CONTOUR:
        # Deux pans latéraux en bas du bassin et une ligne de taille plane.
        elevation = z + (.036*abs(x) if raised_hip else 0)
        yield width*x, center + depth*y*(1 if x else bevel), elevation


def torso_and_head(body):
    sections = (
        # z, demi-largeur, demi-épaisseur, profondeur du centre, poids.
        (.782, .159, .093, .015, (('Hips', 1),)),
        (.873, .179, .103, .014, (('Hips', 1),)),
        (.929, .152, .096, .010, (('Hips', 3), ('Spine', 2))),
        (.978, .135, .082, .004, (('Spine', 1),)),
        (1.054, .151, .090, .007, (('Spine', 1), ('Chest', 1))),
        (1.136, .175, .104, .009, (('Chest', 3), ('UpperChest', 1))),
        (1.200, .196, .103, .010, (('UpperChest', 3), ('Clavicle.L', 1), ('Clavicle.R', 1))),
        (1.319, .182, .085, .011, (('UpperChest', 3), ('Clavicle.L', 1), ('Clavicle.R', 1))),
        (1.335, .104, .076, .010, (('UpperChest', 3), ('Neck', 1))),
        (1.343, .063, .056, .005, (('Neck', 1),)),
        (1.391, .061, .053, .004, (('Neck', 1), ('Head', 1))),
        (1.381, .096, .069, -.023, (('Head', 1),)),
        (1.398, .144, .106, -.015, (('Head', 1),)),
        (1.438, .169, .120, -.005, (('Head', 1),)),
        (1.546, .177, .133, .003, (('Head', 1),)),
        (1.638, .174, .129, .006, (('Head', 1),)),
        (1.681, .148, .111, .007, (('Head', 1),)),
        (1.700, .110, .079, .010, (('Head', 1),)),
    )
    rings = []
    for i, (z, width, depth, center, weights) in enumerate(sections):
        points = list(trunk_section(z, width, depth, center, raised_hip=i == 0))
        if i in (6, 7):
            ring = []
            for point in points:
                x = point[0]
                side_weights = (('UpperChest', 3), ('Clavicle.L' if x > 0 else 'Clavicle.R', 1))
                ring.append(body.node(point, side_weights if x else (('UpperChest', 1),)))
        else:
            ring = body.ring(points, weights)
        rings.append(ring)
    for i, (prev, curr) in enumerate(zip(rings, rings[1:])):
        opening = (2, 3, 4, 7, 8, 9) if i == 6 else ()
        body.join(prev, curr, opening)
    body.cap(rings[-1])
    return rings


def build_arm(body, rings, side, sign):
    suffix = '.' + side
    arc = (2, 3, 4, 5) if sign == 1 else (10, 9, 8, 7)
    previous = [rings[6][i] for i in arc] + [rings[7][i] for i in reversed(arc)]
    sections = (
        # x, profondeur, z, demi-épaisseur avant/arrière, demi-hauteur.
        (.243, .002, 1.270, .080, .075, (('UpperArm', 1), ('Clavicle', 1))),
        (.302, .007, 1.273, .075, .068, (('UpperArm', 1),)),
        (.389, .013, 1.272, .056, .052, (('UpperArm', 1),)),
        (.429, .015, 1.272, .050, .049, (('UpperArm', 1), ('Forearm', 1))),
        (.466, .013, 1.272, .056, .055, (('Forearm', 1),)),
        (.522, .008, 1.272, .056, .053, (('Forearm', 1),)),
        (.590, .001, 1.272, .045, .040, (('Forearm', 1),)),
        (.618, 0, 1.272, .043, .035, (('Forearm', 1), ('Hand', 1))),
        (.653, -.003, 1.270, .055, .036, (('Hand', 1),)),
        (.699, -.001, 1.267, .063, .035, (('Hand', 1),)),
        (.720, -.002, 1.263, .049, .025, (('Hand', 1),)),
    )
    wrist = None
    for i, (x, y, z, width, height, weights) in enumerate(sections):
        new = body.ring(((x*sign, y+a*width, z+b*height) for a,b in ARM_SHAPE),
                        tuple((bone+suffix, weight) for bone, weight in weights))
        body.join(previous, new)
        previous = new
        if i == 7:
            wrist = new
    body.cap(previous)
    return wrist


def build_leg(body, hip, crotch, side, sign):
    suffix = '.' + side
    arc = (0, 1, 2, 3, 4, 5, 6) if sign == 1 else (0, 11, 10, 9, 8, 7, 6)
    previous = [hip[i] for i in arc] + [crotch]
    sections = (
        # z, axe x, centre y, demi-largeur, demi-épaisseur, poids.
        (.758, .101, .007, .080, .096, (('Thigh', 4), ('Hips', 1))),
        (.681, .106, .003, .079, .088, (('Thigh', 1),)),
        (.512, .107, -.015, .062, .066, (('Thigh', 1),)),
        (.461, .107, -.019, .060, .061, (('Thigh', 1), ('Shin', 1))),
        (.413, .109, -.009, .063, .065, (('Shin', 1),)),
        (.326, .109, .020, .071, .073, (('Shin', 1),)),
        (.210, .108, .016, .055, .058, (('Shin', 1),)),
        (.113, .106, .005, .050, .053, (('Shin', 1),)),
        (.086, .105, -.010, .055, .070, (('Shin', 1), ('Foot', 1))),
        (.062, .107, -.086, .069, .140, (('Foot', 1),)),
        (.022, .109, -.105, .078, .163, (('Foot', 1),)),
        (.000, .109, -.102, .067, .152, (('Foot', 1),)),
    )
    ankle = None
    for i, (z, x, y, width, depth, weights) in enumerate(sections):
        new = []
        for a,b in LEG_SHAPE:
            point = ((x+a*width)*sign, y+b*depth, z)
            if point[1] < -.155 and z < .07:
                toe = min(1, (-point[1]-.155)/.074)
                mapped = (('Foot'+suffix, 1-toe), ('Toe'+suffix, toe))
            else:
                mapped = tuple((bone+suffix, weight) for bone, weight in weights)
            new.append(body.node(point, mapped))
        body.join(previous, new)
        previous = new
        if i == 8:
            ankle = new
    body.cap(previous)
    return ankle


def fingers(mesh, rig, side):
    suffix = '.' + side
    for digit in DIGITS:
        bones = [rig.data.bones[f'{digit}{i}{suffix}'] for i in (1, 2, 3)]
        width = .016 if digit == 'Thumb' else (.012 if digit == 'Pinky' else .014)
        sections = []
        along = (bones[-1].tail_local-bones[0].head_local).normalized()
        across = Vector((0, 0, 1)).cross(along).normalized()
        high = along.cross(across)
        stations = (
            (bones[0].head_local-along*.016, 1.03, ((bones[0].name, 1), ('Hand'+suffix, 1))),
            (bones[0].head_local+along*.016, 1, ((bones[0].name, 1),)),
            (bones[1].head_local, .90, ((bones[0].name, 1), (bones[1].name, 1))),
            (bones[2].head_local, .79, ((bones[1].name, 1), (bones[2].name, 1))),
            (bones[2].tail_local, .58, ((bones[2].name, 1),)),
        )
        for center, scale, weights in stations:
            ring = mesh.ring((center + across*(a*width*scale) + high*(b*width*.85*scale)
                              for a,b in BEVEL), weights)
            if sections:
                mesh.join(sections[-1], ring)
            sections.append(ring)
        mesh.cap(sections[0])
        mesh.cap(sections[-1])


def ears(mesh):
    for sign in (-1, 1):
        rings = [mesh.ring(((sign*x, .006+a*width, 1.497+b*height) for a,b in BEVEL),
                           (('Head', 1),))
                 for x, width, height in ((.162, .025, .038), (.189, .027, .039), (.204, .018, .027))]
        mesh.join(rings[0], rings[1])
        mesh.join(rings[1], rings[2])
        mesh.cap(rings[0])
        mesh.cap(rings[-1])


def guides(mesh, loops, rig):
    group = bpy.data.collections.new('Repères de coupe')
    bpy.context.scene.collection.children.link(group)
    for name, ring in loops.items():
        points = [Vector(mesh.vertices[i]) for i in ring]
        mid = sum(points, Vector()) / len(points)
        data = bpy.data.curves.new(name, 'CURVE')
        data.dimensions = '3D'
        data.bevel_depth = .0015
        spline = data.splines.new('POLY')
        spline.points.add(len(points)-1)
        for ctrl, position in zip(spline.points, points):
            direction = (position-mid).normalized()
            offset = direction * (.009 if name == 'Col' else .006)
            if name == 'Carrure':
                offset.z += .012
            ctrl.co = (*(position+offset), 1)
        spline.use_cyclic_u = True
        obj = bpy.data.objects.new(name, data)
        group.objects.link(obj)
        obj.parent = rig
        obj.show_in_front = True
        obj.color = (.4, .75, .9, 1)
    group.hide_render = True
    bpy.context.view_layer.layer_collection.children[group.name].hide_viewport = True


def render_sheet(scene, body):
    # Les vues latérales sont des copies de rendu. Le .blend contient le seul
    # corps éditable, à l'origine au-dessus de son armature.
    render = bpy.data.collections.new('Angles de présentation')
    scene.collection.children.link(render)
    for label, title in (('Homme', 'FACE'), ('Femme', 'TROIS QUARTS'), ('Carmine', 'PROFIL')):
        bpy.data.objects[label].data.body = title
    bpy.context.view_layer.update()
    shape = bpy.data.meshes.new_from_object(body.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    body.hide_render = True
    for angle, x in ((0, -1.96), (33, 0), (90, 1.96)):
        duplicate = bpy.data.objects.new(f'Vue {angle}°', shape)
        render.objects.link(duplicate)
        duplicate.location.x = x
        duplicate.rotation_euler.z = radians(angle)
    scene.render.filepath = '//' + STEM + '.jpg'
    bpy.ops.render.render(write_still=True)


def main():
    source = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else str(HERE/'Aldoria_Corps_Stylises_V1.blend')
    bpy.ops.wm.open_mainfile(filepath=source)
    scene = bpy.context.scene
    scene.name = 'Aldoria • Mannequin de Carmine'
    for name in ('Homme', 'Femme'):
        group = bpy.data.collections[name]
        for obj in list(group.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.collections.remove(group)
    rig = bpy.data.objects['Rig_Carmine']
    rig.location.x = 0
    bpy.data.objects.remove(bpy.data.objects['Corps_Carmine'], do_unlink=True)
    mesh = Mesh()
    rings = torso_and_head(mesh)
    slit = mesh.node((0, .027, .753), (('Hips', 1),))
    loops = {'Col': rings[9], 'Carrure': rings[7], 'Taille': rings[3], 'Hanches': rings[1]}
    for side, sign in (('L', 1), ('R', -1)):
        loops['Poignet.'+side] = build_arm(mesh, rings, side, sign)
        loops['Cheville.'+side] = build_leg(mesh, rings[0], slit, side, sign)
        fingers(mesh, rig, side)
    ears(mesh)
    body = mesh.solid('Carmine • Corps de confection', rig.users_collection[0], rig,
                      bpy.data.materials['Blanc mat'])
    guides(mesh, loops, rig)
    vertices = body.data.vertices
    assert min(v.co.z for v in vertices) == 0 and abs(max(v.co.z for v in vertices)-1.70) < 1e-6
    assert all(abs(sum(g.weight for g in v.groups)-1) < 1e-6 for v in vertices)
    print(f'Mannequin : {len(vertices)} sommets, {len(body.data.polygons)} faces, 1,70 m')

    titles = {
        'Titre': 'ALDORIA / CARMINE',
        'Information': 'MANNEQUIN DE CONFECTION',
        'Homme': '', 'Femme': 'CARMINE', 'Carmine': '',
        'Légende': '1,70 m   /   T-POSE   /   BLANC MAT',
        'Vue': '',
    }
    for obj in bpy.data.collections['Planche • rendu F12'].objects:
        if obj.name in titles:
            obj.data.body = titles[obj.name]
        if obj.name.startswith(('Axe', 'Graduation', 'Ligne ')) and obj.name != 'Ligne 0':
            obj.hide_render = True
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = body
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.overlay.show_overlays = True
                space.overlay.show_cursor = False
                view = space.region_3d
                view.view_distance = 3.5
                view.view_location = (0, 0, .88)
                view.view_rotation = Quaternion((0, 0, 1), radians(-14)) @ Quaternion((1, 0, 0), pi/2)
    guide = bpy.data.texts.new('Utiliser le mannequin de confection')
    guide.write('Repères de coupe : activez l’œil de la collection dans l’Outliner.\n'
                'Affichez le rig dans l’Outliner pour tester le vêtement en Pose Mode.\n'
                'Les contours sont des courbes de guidage au repos.\n')
    scene.cycles.samples = 24
    scene.render.filepath = '//' + STEM + '_face.jpg'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(STEM+'.blend')), compress=True)
    render_sheet(scene, body)


if __name__ == '__main__':
    main()
