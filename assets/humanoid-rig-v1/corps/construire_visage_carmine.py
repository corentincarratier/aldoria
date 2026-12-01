"""Construit le visage blanc de Carmine sur le mannequin et ses actions V2."""

from math import atan2, cos, exp, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
STEM = 'Aldoria_Carmine_Visage_V1'
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
from construire_mannequin_carmine import CONTOUR, Mesh, build_arm, build_leg, hand, torso_and_head

COLUMNS = (-1, -.83, -.65, -.50, -.35, -.19, 0, .19, .35, .50, .65, .83, 1)
# Sections du menton au sommet : hauteur, plateau frontal, demi-largeur,
# plan de face, demi-profondeur et axe de la boîte crânienne.
HEAD = (
    (1.378, .083, .102, -.083, .069, -.023),
    (1.390, .109, .129, -.111, .090, -.014),
    (1.409, .123, .145, -.123, .107, -.009),
    (1.419, .128, .149, -.127, .111, -.006),
    (1.428, .133, .153, -.129, .116, -.005),
    (1.437, .137, .157, -.127, .121, -.004),
    (1.449, .141, .163, -.126, .125, -.003),
    (1.465, .146, .172, -.127, .128, -.001),
    (1.486, .145, .177, -.124, .131, .002),
    (1.507, .145, .177, -.122, .131, .003),
    (1.532, .145, .177, -.124, .132, .004),
    (1.549, .147, .177, -.128, .132, .004),
    (1.573, .148, .175, -.125, .130, .005),
    (1.611, .149, .173, -.121, .128, .006),
    (1.649, .143, .166, -.115, .121, .006),
    (1.681, .124, .148, -.102, .109, .008),
    (1.700, .066, .091, -.055, .061, .010),
)
EYE_ROWS = (7, 10)
MOUTH_ROWS, MOUTH_COLUMNS = (3, 5), (4, 8)
# Les limites extérieures ont le même nombre de points que les paupières.
EYES = (('R', -1, 1, 5), ('L', 1, 7, 11))


def face_point(fraction, row):
    z, plate, _, front, _, _ = HEAD[row]
    x = fraction*plate
    # Joues hautes et joues basses distinctes, nez court taillé dans un pan.
    y = front + .017*abs(fraction)**2
    cheek = exp(-((abs(x)-.096)/.045)**2-((z-1.465)/.025)**2)
    y -= .010*cheek
    nose = max(0, 1-abs(x)/.048)
    if row in (5, 6, 7, 8, 9):
        nose_depth = {5: .002, 6: .012, 7: .018, 8: .015, 9: .007}[row]
        y -= nose_depth*nose
    return (x, y, z)


def cheek_weight(x, z):
    jaw = max(0, 1-abs(x)/.106)*max(0, min(1, (1.451-z)/.050))
    return (('Head', 1-jaw*.70), ('Jaw', jaw*.70))


def outline(rings, rows, columns):
    lo, hi = rows
    start, end = columns
    return ([rings[lo][i] for i in range(start, end+1)] +
            [rings[i][end] for i in range(lo+1, hi+1)] +
            [rings[hi][i] for i in range(end-1, start-1, -1)] +
            [rings[i][start] for i in range(hi-1, lo, -1)])


def eye_regions(mesh, rings):
    rims = {}
    for side, sign, start, end in EYES:
        edge = outline(rings, EYE_ROWS, (start,end))
        center_x, center_z = .077*sign, 1.500
        angles = [atan2((mesh.vertices[i][2]-center_z)/.037,
                        (mesh.vertices[i][0]-center_x)/.043) for i in edge]
        previous = edge
        for radius_x, radius_z, depth in ((.043, .033, -.122), (.037, .030, -.129),
                                          (.033, .026, -.123), (.030, .023, -.107)):
            points = []
            for angle in angles:
                c, s = cos(angle), sin(angle)
                factor = (abs(c)**3+abs(s)**3)**(-1/3)
                dx, dz = radius_x*c*factor, radius_z*s*factor
                z = center_z + dz + sign*dx*.12
                y = depth + .105*sign*dx + .0035*max(0,-s)
                points.append((center_x+dx, y, z))
            ring = mesh.ring(points, (('Head', 1),))
            mesh.join(previous, ring)
            previous = ring
        cap = mesh.ring(((mesh.vertices[i][0], -.084, mesh.vertices[i][2]) for i in previous),
                        (('Head', 1),))
        mesh.join(previous, cap)
        mesh.cap(cap)
        rims[side] = (center_x, center_z, angles)
    return rims


def mouth(mesh, rings):
    edge = outline(rings, MOUTH_ROWS, MOUTH_COLUMNS)
    angles = [atan2((mesh.vertices[i][2]-1.428)/.010,mesh.vertices[i][0]/.044) for i in edge]
    previous = edge
    for width,height,depth in ((.043,.010,-.129),(.036,.0025,-.132),
                               (.034,.002,-.116),(.030,.0016,-.107)):
        points = []
        for angle in angles:
            x = width*cos(angle)
            z = 1.426 + .004*(1-abs(x)/width) + height*sin(angle) + .001*x/width
            points.append((x,depth+.005*abs(x)/width,z))
        ring = [mesh.node(p,cheek_weight(p[0],p[2])) for p in points]
        mesh.join(previous,ring)
        previous = ring
    mesh.cap(previous)


def head_mesh(mesh, neck):
    rings = []
    for row, (z, _, width, _, depth, center) in enumerate(HEAD):
        front = [face_point(x, row) for x in COLUMNS]
        sides = [(width*x, center+depth*y, z) for x,y in CONTOUR[2:11]]
        ring = []
        for i,point in enumerate(front+sides):
            inner_eye = EYE_ROWS[0] < row < EYE_ROWS[1] and any(lo < i < hi for _,_,lo,hi in EYES)
            inner_mouth = MOUTH_ROWS[0] < row < MOUTH_ROWS[1] and MOUTH_COLUMNS[0] < i < MOUTH_COLUMNS[1]
            if inner_eye or inner_mouth:
                ring.append(None)
            else:
                weights = cheek_weight(point[0], point[2]) if i < len(front) else (('Head', 1),)
                ring.append(mesh.node(point, weights))
        rings.append(ring)
    ordered_neck = [neck[11], *neck[:11]]
    seams = [0, 6, *range(12, 23)]
    for i,(start,end) in enumerate(zip(seams,seams[1:])):
        span = [rings[0][j % 22] for j in range(start,end+1)]
        mesh.faces.append((ordered_neck[i],ordered_neck[(i+1)%12],*reversed(span)))
    for i,(a,b) in enumerate(zip(rings,rings[1:])):
        openings = ()
        if EYE_ROWS[0] <= i < EYE_ROWS[1]:
            openings = (*range(1,5),*range(7,11))
        elif MOUTH_ROWS[0] <= i < MOUTH_ROWS[1]:
            openings = range(*MOUTH_COLUMNS)
        mesh.join(a, b, openings)
    mesh.cap(rings[-1])
    mouth(mesh,rings)
    return eye_regions(mesh, rings)


def eye_object(side, rim, group, rig, white):
    center_x, center_z, angles = rim
    sign = 1 if side == 'L' else -1
    mesh = Mesh()
    bone = ((f'Eye.{side}',1),)
    # La lèvre de l'iris et la pupille en retrait restent blanches.
    for i,(width, height, depth, iris) in enumerate((
        (.039, .030, -.102, False),
        (.032, .025, -.113, False),
        (.016, .022, -.123, True),
        (.0145, .020, -.122, True),
        (.0123, .017, -.124, True),
        (.0098, .013, -.123, True),
        (.0088, .0116, -.116, True),
    )):
        points = []
        for angle in angles:
            c, s = cos(angle), sin(angle)
            shape = 1 if iris else (abs(c)**3+abs(s)**3)**(-1/3)
            x, z = c*width*shape, s*height*shape
            points.append((center_x+x, depth+.105*sign*x, center_z+z+.10*sign*x))
        ring = mesh.ring(points,bone)
        if i:
            mesh.join(previous,ring)
        else:
            mesh.cap(ring)
        previous = ring
    mesh.cap(previous)
    return mesh.solid('Œil.'+side,group,rig,white)


def brow(side, sign, body, group, rig, white):
    # Le bord intérieur plus bas donne le regard déterminé de la référence.
    outline_xz = ((.024,1.542),(.032,1.551),(.067,1.565),(.109,1.576),
                  (.122,1.573),(.113,1.562),(.083,1.554),(.041,1.538))
    coords = [(sign*x,z+(.002 if side == 'R' else 0)) for x,z in outline_xz]
    return surface_relief('Sourcil.'+side, coords, .009, body, group, rig, white)


def surface_relief(name, outline, depth, body, group, rig, white):
    data = body.data
    surface = BVHTree.FromPolygons([v.co for v in data.vertices],
                                  [tuple(p.vertices) for p in data.polygons])
    mesh = Mesh()
    shell = []
    center_x = sum(x for x,z in outline)/len(outline)
    center_z = sum(z for x,z in outline)/len(outline)
    for scale, offset in ((1.0, .003), (.89, -depth), (.78, -depth*1.17)):
        points = []
        for x,z in outline:
            x, z = center_x+(x-center_x)*scale, center_z+(z-center_z)*scale
            hit, _, _, _ = surface.ray_cast(Vector((x,-1,z)), Vector((0,1,0)), 1.1)
            assert hit is not None, (name, x, z)
            points.append((x, hit.y+offset, z))
        shell.append(mesh.ring(points, (('Head',1),)))
    for a,b in zip(shell,shell[1:]):
        mesh.join(a,b)
    mesh.cap(shell[0])
    mesh.cap(shell[-1])
    return mesh.solid(name,group,rig,white)


def scar(body, group, rig, white):
    outline = ((.113,1.465),(.117,1.452),(.109,1.438),(.111,1.421),
               (.108,1.429),(.105,1.437),(.111,1.453))
    return surface_relief('Cicatrice.L',outline,.002,body,group,rig,white)


def make_ears(mesh):
    outer = ((-.017,-.024),(.005,-.032),(.026,-.019),(.028,.017),
             (.015,.034),(-.010,.033),(-.024,.012),(-.027,-.011))
    for sign in (-1,1):
        previous = None
        for x, scale in ((.164, .83), (.183, 1), (.194, .80), (.191, .58), (.182, .36)):
            ring = mesh.ring(((x*sign,.005+y*scale,1.498+z*scale) for y,z in outer),
                             (('Head',1),))
            if previous is None:
                mesh.cap(ring)
            else:
                mesh.join(previous,ring)
            previous = ring
        mesh.cap(previous)


def set_eye_pivots(rig):
    bpy.ops.object.select_all(action='DESELECT')
    rig.hide_set(False)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for side, sign, _, _ in EYES:
        bone = rig.data.edit_bones['Eye.'+side]
        bone.head = (.077*sign,-.101,1.500)
        bone.tail = (.077*sign,-.134,1.500)
        bone.align_roll(Vector((0,0,1)))
    bpy.ops.object.mode_set(mode='OBJECT')
    rig.hide_set(True)


def build_face(rig):
    group = bpy.data.collections.new('Visage de Carmine')
    bpy.context.scene.collection.children.link(group)
    old = bpy.data.objects['Carmine • Corps de confection']
    original_group = old.users_collection[0]
    white = old.data.materials[0]
    bpy.data.objects.remove(old, do_unlink=True)

    mesh = Mesh()
    eye_specs = {}

    def add_head(mesh, neck):
        eye_specs.update(head_mesh(mesh,neck))

    rings = torso_and_head(mesh, add_head)
    crotch = mesh.node((0,.027,.753), (('Hips',1),))
    for side,sign in (('L',1),('R',-1)):
        wrist = build_arm(mesh,rings,side,sign)
        build_leg(mesh,rings[0],crotch,side,sign)
        hand(mesh,rig,wrist,side,sign)
    make_ears(mesh)
    body = mesh.solid('Carmine • Corps de confection', original_group, rig, white)
    for face in body.data.polygons:
        if all(body.data.vertices[i].co.y < .057 and abs(body.data.vertices[i].co.x)<.179
               and 1.389 < body.data.vertices[i].co.z < 1.655 for i in face.vertices):
            face.use_smooth = True
    parts = []
    for side,sign in (('L',1),('R',-1)):
        parts.append(eye_object(side,eye_specs[side],group,rig,white))
        parts.append(brow(side,sign,body,group,rig,white))
    parts.append(scar(body,group,rig,white))
    print(f'Carmine : {len(body.data.vertices)} sommets, {len(body.data.polygons)} faces, {len(parts)} pièces du visage.')
    return body,parts


def make_file(source, filename, animated=False):
    bpy.ops.wm.open_mainfile(filepath=str(source))
    if bpy.context.object and bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    scene = bpy.context.scene
    scene.name = 'Aldoria • Visage de Carmine'
    rig = bpy.data.objects['Rig_Carmine']
    set_eye_pivots(rig)
    body, parts = build_face(rig)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = body
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                view = area.spaces.active.region_3d
                view.view_location = (0,0,.95 if animated else 1.50)
                view.view_distance = 3.2 if animated else .98
                view.view_rotation = Quaternion((0,0,1), -.20) @ Quaternion((1,0,0), pi/2)
    note = bpy.data.texts.new('Visage de Carmine')
    note.write('Étude de la tête blanche d’après la référence de Carmine.\n'
               'Les deux yeux, les sourcils et la cicatrice se sélectionnent séparément.\n'
               'Les paupières, les joues et la mâchoire sont dans la surface du corps.\n'
               'Dans la scène animée, appuyer sur Espace pour lire les trois actions V2.\n')
    scene.frame_set(133 if animated else 1)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(filename), compress=True)
    return scene,body,parts


def render_sheet(scene, body, parts):
    stage = bpy.data.collections['Planche • rendu F12']
    for obj in stage.objects:
        obj.hide_render = obj.type not in ('LIGHT','CAMERA')
    previews = bpy.data.collections.new('Vues du visage')
    scene.collection.children.link(previews)
    material = body.data.materials[0]
    selected = [body,*parts]
    for obj in selected:
        obj.hide_render = True
    for name,x,angle in (('FACE',-.56,0),('TROIS QUARTS',0,.56),('PROFIL',.56,pi/2)):
        for original in selected:
            mesh = original.data
            if original == body:
                # Tronque l'aperçu au col et garde le maillage complet éditable.
                crown = bpy.data.meshes.new('Buste de comparaison')
                faces = [p for p in mesh.polygons if all(mesh.vertices[i].co.z>=1.341 for i in p.vertices)]
                crown.from_pydata([v.co for v in mesh.vertices], [], [tuple(p.vertices) for p in faces])
                crown.update()
                for polygon, original_face in zip(crown.polygons,faces):
                    polygon.use_smooth = original_face.use_smooth
                crown.materials.append(material)
                mesh = crown
            obj = bpy.data.objects.new(name,mesh)
            previews.objects.link(obj)
            obj.location.x = x
            obj.rotation_euler.z = angle

    def label(value,x,z,size,align='CENTER'):
        data = bpy.data.curves.new(value,'FONT')
        data.body,data.size,data.align_x = value,size,align
        data.materials.append(bpy.data.materials['Titres'])
        obj = bpy.data.objects.new(value,data)
        previews.objects.link(obj)
        obj.location = (x,.20,z)
        obj.rotation_euler.x = pi/2

    title_z = 1.815
    label('ALDORIA  /  CARMINE',-.79,title_z,.048,'LEFT')
    label('ÉTUDE DU VISAGE',.79,title_z+.003,.029,'RIGHT')
    for x,value in ((-.56,'FACE'),(0,'TROIS QUARTS'),(.56,'PROFIL')):
        label(value,x,1.285,.035)
    camera = scene.camera
    camera.location.z = 1.55
    camera.data.ortho_scale = 1.78
    for pos,energy,size in (((-.78,-1.03,2.47),92,1.08),
                            ((.52,-1.25,1.41),14,1.14),
                            ((.1,.42,2.20),52,1.02)):
        light = bpy.data.lights.new('Visage','AREA')
        light.energy,light.shape,light.size = energy,'DISK',size
        obj = bpy.data.objects.new('Visage',light)
        previews.objects.link(obj)
        obj.location = pos
        obj.rotation_euler = (Vector((0,0,1.52))-obj.location).to_track_quat('-Z','Y').to_euler()
    for obj in stage.objects:
        if obj.type == 'LIGHT':
            obj.hide_render = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.075,.082,.090,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .24
    scene.render.resolution_x,scene.render.resolution_y = 1680,680
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 94
    scene.cycles.samples = 32
    scene.render.filepath = str(HERE/(STEM+'.jpg'))
    bpy.ops.render.render(write_still=True)


def main():
    make_file(HERE/'Aldoria_Carmine_Animations_V2.blend', HERE/(STEM+'_Anime.blend'), True)
    scene,body,parts = make_file(HERE/'Aldoria_Carmine_Mannequin_V2.blend',HERE/(STEM+'.blend'))
    render_sheet(scene,body,parts)


if __name__ == '__main__':
    main()
