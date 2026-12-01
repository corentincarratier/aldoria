"""Contrôle la scène enregistrée aux images et aux demi-images."""

from math import atan2, degrees
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
from animer_mannequin_carmine import CLIPS, CLIPS_RPG, COURSE_RPG, GAITS, HEEL_Y, SIDES, TOE_Y, course_rpg_stride, stride

TOLERANCE = .002  # marge d'interpolation à la demi-image, en mètres


def check_topology(mesh):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    assert all(v.is_manifold for v in bm.verts)
    assert all(e.is_manifold for e in bm.edges)
    bm.free()


class SceneCheck:
    def __init__(self, variant=None):
        self.scene = bpy.context.scene
        humanoid = bpy.data.objects.get('Rig_Humanoide')
        self.humanoid = bool(humanoid) or variant is not None
        self.rig = bpy.data.objects['Rig_'+variant] if variant else humanoid or bpy.data.objects['Rig_Carmine']
        body_name = 'Corps blanc • Base RPG' if humanoid else 'Carmine • Corps de confection'
        if variant:
            body_name = 'Corps blanc • '+variant
        self.object = bpy.data.objects[body_name]
        self.body = self.object.data
        self.heel = self.rig.get('appui_talon_y', HEEL_Y)
        self.toe = self.rig.get('appui_avant_pied_y', TOE_Y)
        hand_start = abs(self.rig.data.bones['Hand.L'].head_local.x)+.018 if self.humanoid else .64
        self.deps = bpy.context.evaluated_depsgraph_get()
        self.body.calc_loop_triangles()
        tris = [tuple(t.vertices) for t in self.body.loop_triangles]
        self.hands = {side: [tri for tri in tris if all(self.body.vertices[i].co.x*sign>hand_start for i in tri)]
                      for side, sign, _ in SIDES}
        self.torso = [tri for tri in tris if all(abs(self.body.vertices[i].co.x)<.21 for i in tri)]
        self.sole = {side: [v.index for v in self.body.vertices if v.co.z == 0 and v.co.x*sign>.04]
                     for side, sign, _ in SIDES}

    def at(self, frame, subframe=0):
        self.scene.frame_set(frame, subframe=subframe)
        return self.rig.evaluated_get(self.deps).pose.bones, self.object.evaluated_get(self.deps).data

    def hand_clearance(self, mesh, frame):
        positions = [v.co for v in mesh.vertices]
        torso = BVHTree.FromPolygons(positions, self.torso, all_triangles=True)
        for side, triangles in self.hands.items():
            hand = BVHTree.FromPolygons(positions, triangles, all_triangles=True)
            assert not hand.overlap(torso), ('Main contre le corps', frame, side)
            assert not any(a < b and set(triangles[a]).isdisjoint(triangles[b])
                           for a,b in hand.overlap(hand)), ('Surface de main', frame, side)


def legs_for_course(check):
    _, rest = check.at(0)
    # Utilise la triangulation visible, identique sur chaque image.
    polygons = [tuple(face.vertices) for face in rest.polygons]
    return [[tri for tri in polygons if all(sign*check.body.vertices[i].co.x > .018
                                           and check.body.vertices[i].co.z < .80 for i in tri)]
            for sign in (-1, 1)]


def check_legs(mesh, legs, frame):
    positions = [vertex.co for vertex in mesh.vertices]
    trees = [BVHTree.FromPolygons(positions, triangles, all_triangles=True) for triangles in legs]
    assert not trees[0].overlap(trees[1]), ('Contact entre les jambes', frame)
    for tree, triangles in zip(trees, legs):
        assert not any(a < b and set(triangles[a]).isdisjoint(triangles[b])
                       for a, b in tree.overlap(tree)), ('Pli de jambe', frame)


def compare_loop(check, start, duration):
    start_bones, _ = check.at(start)
    first = [bone.matrix.copy() for bone in start_bones]
    end, _ = check.at(start+duration)
    delta = max(abs(a[i][j]-b.matrix[i][j]) for a,b in zip(first,end) for i in range(4) for j in range(4))
    assert delta < 1e-4, (start, delta)


def locomotion(check, label, duration, start):
    new_run = check.humanoid and label == 'Course'
    stance, _ = COURSE_RPG if new_run else GAITS[label]
    legs = legs_for_course(check) if new_run else None
    in_air = 0
    worst_ik = worst_floor = worst_slide = wrist = 0
    min_knee, max_knee = 180, 0
    inclinations, pelvis_heights, foot_gaps = [], [], []
    push = {'L': [], 'R': []}
    for i in range(2*duration):
        subframe = (i%2)*.5
        bones, mesh = check.at(start+i//2, subframe)
        check.hand_clearance(mesh, start+i/2)
        if new_run:
            check_legs(mesh, legs, start+i/2)
            trunk = bones['Neck'].head-bones['Hips'].head
            inclinations.append(degrees(atan2(-trunk.y, trunk.z)))
            pelvis_heights.append(bones['Hips'].head.z)
            foot_gaps.append(abs(bones['Foot.L'].head.y-bones['Foot.R'].head.y))
            if i in (0, duration):
                front, back = ('R', 'L') if i == 0 else ('L', 'R')
                swings = {s: bones['Hand.'+s].head.y-bones['UpperArm.'+s].head.y for s in (front, back)}
                assert swings[front] + .10 < swings[back], ('Contre-balancement', i, swings)
        heights = []
        for side, _, offset in SIDES:
            suffix = '.'+side
            leg = bones['IK_Leg'+suffix]
            foot = bones['Foot'+suffix]
            thigh, shin = bones['Thigh'+suffix], bones['Shin'+suffix]
            forearm, hand = bones['Forearm'+suffix], bones['Hand'+suffix]
            worst_ik = max(worst_ik, (foot.head-leg.head).length)
            knee = degrees((thigh.tail-thigh.head).angle(shin.tail-shin.head))
            min_knee, max_knee = min(min_knee, knee), max(max_knee, knee)
            wrist = max(wrist, degrees((forearm.tail-forearm.head).angle(hand.tail-hand.head)))
            phase = (i/(2*duration)+offset)%1
            by, _, pitch = course_rpg_stride(phase) if new_run else stride(phase, label)
            sole = check.sole[side]
            height = min(mesh.vertices[j].co.z for j in sole)
            assert height > -TOLERANCE, (label, i, side, height)
            heights.append(height)
            if new_run and stance-.10 <= phase < stance:
                heel = [j for j in sole if abs(check.body.vertices[j].co.y-check.heel)<1e-5]
                heel_height = min(mesh.vertices[j].co.z for j in heel)
                toe_flex = degrees(bones['Toe'+suffix].rotation_quaternion.angle)
                push[side].append((toe_flex, heel_height))
            if phase < stance:
                pivot = check.toe if pitch >= 0 else check.heel
                contact = [j for j in sole if abs(check.body.vertices[j].co.y-pivot)<1e-5]
                assert contact
                for j in contact:
                    worst_floor = max(worst_floor, abs(mesh.vertices[j].co.z))
                    worst_slide = max(worst_slide, abs(mesh.vertices[j].co.y-pivot-by))
        in_air += int(min(heights) > .007)
    print(f'{label} : dérive {1000*worst_slide:.2f} mm, sol {1000*worst_floor:.2f} mm, '
          f'IK {1000*worst_ik:.2f} mm, genoux {min_knee:.1f}–{max_knee:.1f}°, poignet {wrist:.1f}°, '
          f'{in_air} demi-images en suspension')
    assert max(worst_ik, worst_floor, worst_slide) < TOLERANCE, label
    assert wrist < 12 and 8 < min_knee < max_knee < 132
    assert (in_air == 0 if label == 'Marche' else in_air >= 6), label
    if new_run:
        assert in_air >= 12, ('Suspension de la course RPG', in_air)
        pelvis_heights.append(pelvis_heights[0])
        max_step = max(abs(a-b) for a,b in zip(pelvis_heights,pelvis_heights[1:]))
        assert max_step < .015, ('Saut du bassin entre demi-images', max_step)
        assert max(foot_gaps) < .78, ('Écart longitudinal entre les chevilles', max(foot_gaps))
        min_lean, max_lean = min(inclinations), max(inclinations)
        print(f'Inclinaison vers l’avant du bassin à la base du cou : {min_lean:.1f}–{max_lean:.1f}°')
        assert 9 < min_lean < max_lean < 16, (min_lean, max_lean)
        flex = min(max(samples)[0] for samples in push.values())
        heel = min(max(samples)[1] for samples in push.values())
        print(f'Poussée à gauche et à droite : au moins {flex:.1f}° aux orteils et {heel*100:.1f} cm au talon')
        assert flex >= 15 and heel >= .08, push
    compare_loop(check, start, duration)


def wave(check, duration, start, *, forward_palm=False):
    raised = 0
    palms = []
    both_soles = check.sole['L'] + check.sole['R']
    for i in range(2*duration+1):
        bones, mesh = check.at(start+i//2, (i%2)*.5)
        check.hand_clearance(mesh, start+i/2)
        assert max(abs(mesh.vertices[j].co.z) for j in both_soles) < .001
        hand = bones['Hand.R']
        raised = max(raised, hand.head.z-bones['UpperArm.R'].head.z)
        if forward_palm and .27 <= i/(2*duration) <= .74:
            normal = hand.matrix.to_quaternion() @ hand.bone.matrix_local.to_quaternion().inverted()
            palms.append((normal @ Vector((0, 0, -1))).dot(Vector((0, -1, 0))))
    assert raised > .14
    if forward_palm:
        assert min(palms) > .85, ('Paume tournée vers l’avant', min(palms))
    compare_loop(check, start, duration)
    print('Salut : les deux pieds restent au sol et la main droite revient au repos.')


def check_actions(check, *, forward_palm=False):
    check_topology(check.body)
    track, = check.rig.animation_data.nla_tracks
    clips = CLIPS_RPG if check.humanoid else CLIPS
    assert [s.name for s in track.strips] == [clip[0] for clip in clips]
    for label, duration, start, _ in clips:
        if label == 'Salut':
            wave(check, duration, start, forward_palm=forward_palm)
        else:
            locomotion(check, label, duration, start)


def main():
    if 'Rig_Homme' not in bpy.context.scene.objects or 'Corps blanc • Homme' not in bpy.context.scene.objects:
        check_actions(SceneCheck())
        return
    signature = None
    for name, height in (('Homme', 1.75), ('Femme', 1.65), ('Carmine', 1.70)):
        check = SceneCheck(name)
        _, mesh = check.at(0)
        points = [(check.object.matrix_world @ vertex.co).z for vertex in mesh.vertices]
        assert abs(min(points)) < 1e-5 and abs(max(points)-height) < 1e-5
        hierarchy = {b.name: b.parent.name if b.parent else None for b in check.rig.data.bones}
        assert sum(b.use_deform for b in check.rig.data.bones) == 55
        assert signature is None or hierarchy == signature
        signature = hierarchy
        print(f'{name} : {height:.2f} m en T-pose')
        check_actions(check, forward_palm=True)


if __name__ == '__main__':
    main()
