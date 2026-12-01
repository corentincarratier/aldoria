"""Crée trois actions éditables et une chronologie d'essayage sur Carmine."""

from math import atan2, cos, pi, radians, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector

HERE = Path(__file__).resolve().parent
STEM = 'Aldoria_Carmine_Animations_V2'
FPS = 30
CLIPS = (('Marche', 32, 1, 2), ('Course', 22, 66, 3), ('Salut', 72, 133, 1))
AXIS_X = Vector((1, 0, 0))
AXIS_Y = Vector((0, 1, 0))
AXIS_Z = Vector((0, 0, 1))
SIDES = (('L', 1, 0), ('R', -1, .5))
DIGITS = ('Index', 'Middle', 'Ring', 'Pinky')
GAITS = {'Marche': (.625, .42), 'Course': (.375, .61)}
COURSE_RPG = (5/18, .72)  # 5 images d’appui sur 18, à 30 i/s
CLIPS_RPG = tuple((name, 18 if name == 'Course' else duration, start, repeat)
                  for name, duration, start, repeat in CLIPS)
# Extrêmes longitudinaux du contour de semelle en pose de repos.
HEEL_Y, TOE_Y = .050, -.254


def ease(weight):
    weight = max(0, min(1, weight))
    return weight*weight*(3-2*weight)


def profile(points, time):
    for (a, v), (b, w) in zip(points, points[1:]):
        if time <= b:
            return v+(w-v)*ease((time-a)/(b-a))
    return points[-1][1]


def stride(phase, gait):
    stance, travel = GAITS[gait]
    running = gait == 'Course'
    landing = -5 if running else -13
    push = 35 if running else 30
    if phase < stance:
        u = phase / stance
        pitch = profile(((0, landing), (.21, 0), (.59, 0), (1, push)), u)
        return travel*(u-.5), 0, pitch
    u = (phase-stance)/(1-stance)
    timing = ((0, 0), (.18, .05), (.42, .37), (.77, .87), (1, 1))
    forward = profile(timing, u)
    airborne = ((0, 0), (.14, .10), (.39, .20), (.66, .16), (.89, .038), (1, 0))
    arc = airborne if running else ((0, 0), (.18, .068), (.48, .131), (.79, .068), (1, 0))
    pitch = profile(((0, push), (.22, 38 if running else 21), (.55, 3),
                     (.78, landing-3), (1, landing)), u)
    return travel*(.5-forward), profile(arc, u), pitch


def course_rpg_stride(phase):
    stance, travel = COURSE_RPG
    landing = -.285
    release = landing + travel
    if phase < stance:
        u = phase / stance
        pitch = profile(((0, 7), (.32, 0), (.43, 0), (1, 38)), u)
        return landing + travel*u, 0, pitch

    u = (phase-stance)/(1-stance)
    # La cheville poursuit son mouvement à la sortie et à l’entrée de l’appui.
    # Les tangentes du milieu donnent un retour rapide sans arrêt entre poses.
    speed = travel*(1-stance)/stance
    arc = ((0, release, speed), (.09, .472, -.15), (.45, .005, -1.58),
           (.79, -.330, -.12), (1, landing, speed))
    for (a, y, dy), (b, end_y, end_dy) in zip(arc, arc[1:]):
        if u <= b:
            span = b-a
            t = (u-a)/span
            back = (y+(end_y-y)*ease(t)
                    + span*t*(1-t)*((1-t)*dy-t*end_dy))
            break
    up = profile(((0, 0), (.14, .108), (.34, .163), (.57, .146),
                  (.82, .052), (1, 0)), u)
    pitch = profile(((0, 38), (.16, 47), (.38, 22), (.61, 0),
                     (.83, 2), (1, 7)), u)
    return back, up, pitch


def run_rpg(pose, phase):
    stance, _ = COURSE_RPG
    step_phase = phase % .5
    # Absorption juste après le contact, extension puis suspension.
    bob = profile(((0, -.061), (.105, -.082), (.25, -.062),
                   (.37, -.040), (.5, -.061)), step_phase)
    support = cos(tau*(phase-.11))
    twist = cos(tau*(phase-.02))
    shift, forward = .010*support, -.060
    drive = profile(((0, 0), (.115, .45), (.245, 1), (.40, .25), (.5, 0)), step_phase)
    hip_pitch = 3+2.5*drive
    roll, yaw = -2.6*support, 6.2*twist

    targets = {}
    for side, sign, offset in SIDES:
        suffix = '.'+side
        step = (phase+offset) % 1
        back, up, pitch = course_rpg_stride(step)
        toe_pitch = -.65*max(pitch, 0)*ease(step/.075)*(1-ease((step-stance)/.26))
        targets[side] = pose.plant(side, sign, back, up, pitch, toe_pitch=toe_pitch)

        # Épaule opposée à la jambe. Le coude plie en passant devant le buste.
        swing = cos(tau*(step-.085))
        pose.rotate('Clavicle'+suffix, yaw=3.0*sign*swing)
        pose.rotate('UpperArm'+suffix, pitch=41*swing-10, roll=(80-pose.sprint_clearance)*sign, yaw=1.5*sign)
        pose.hinge('Forearm'+suffix, 80-15*swing, -AXIS_Y)
        pose.hinge('Hand'+suffix, 2+3*sin(tau*(step-.23)), -AXIS_Z)
        pose.fingers(side, sign, .69+.035*cos(tau*(step-.24)))

    z = pose.support_height(bob, shift, forward, roll, yaw, targets, pitch=hip_pitch)
    pose.move('Hips', x=shift, y=forward, z=z)
    pose.rotate('Hips', pitch=hip_pitch, roll=roll, yaw=yaw)
    pose.rotate('Spine', pitch=9, roll=-.68*roll)
    pose.rotate('UpperChest', pitch=1.5, yaw=-1.85*yaw)
    pose.rotate('Head', pitch=-8-1.5*drive, roll=-.55*roll, yaw=.67*yaw)


def rest_position(pose):
    pose.rotate('Hips')
    pose.rotate('Spine')
    pose.rotate('UpperChest')
    pose.rotate('Head')
    for side, sign, _ in SIDES:
        suffix = '.'+side
        pose.rotate('Clavicle'+suffix)
        pose.rotate('UpperArm'+suffix, pitch=-3, roll=(75-pose.clearance)*sign)
        pose.hinge('Forearm'+suffix, 13, -AXIS_Y)
        pose.rotate('Hand'+suffix)
        pose.move('IK_Leg'+suffix)
        pose.rotate('IK_Leg'+suffix)
        pose.fingers(side, sign, .52)


class Controls:
    def __init__(self, rig):
        self.bones = rig.pose.bones
        self.heel = rig.get('appui_talon_y', HEEL_Y)
        self.toe = rig.get('appui_avant_pied_y', TOE_Y)
        self.clearance = rig.get('aisance_bras_deg', 0.0)
        self.sprint_clearance = rig.get('aisance_sprint_deg', 0.0)
        self.axes = {bone.name: bone.bone.matrix_local.to_3x3().inverted()
                     for bone in self.bones}
        self.locations = set()
        self.rotations = set()

    def move(self, name, x=0, y=0, z=0):
        self.bones[name].location = self.axes[name] @ Vector((x, y, z))
        self.locations.add(name)

    def rotate(self, name, pitch=0, roll=0, yaw=0):
        bone = self.bones[name]
        bone.rotation_mode = 'QUATERNION'
        basis = self.axes[name]
        bone.rotation_quaternion = (
            Quaternion(basis @ AXIS_Z, radians(yaw)) @
            Quaternion(basis @ AXIS_X, radians(pitch)) @
            Quaternion(basis @ AXIS_Y, radians(roll))
        )
        self.rotations.add(name)

    def hinge(self, name, angle, toward):
        bone = self.bones[name]
        direction = (bone.bone.tail_local-bone.bone.head_local).normalized()
        axis = direction.cross(toward).normalized()
        bone.rotation_mode = 'QUATERNION'
        bone.rotation_quaternion = Quaternion(self.axes[name] @ axis, radians(angle))
        self.rotations.add(name)

    def fingers(self, side, sign, close):
        suffix = '.'+side
        for digit, bends in zip(DIGITS, ((39, 43, 26), (46, 48, 30),
                                        (49, 51, 33), (42, 54, 31))):
            for i, bend in enumerate(bends, 1):
                self.hinge(f'{digit}{i}{suffix}', close*bend, -AXIS_Z)
        # Le pouce s'oppose à l'index depuis le côté de la paume.
        palm = Vector((sign*.15, .043, -.10))
        self.hinge('Thumb1'+suffix, 21*close, palm)
        self.hinge('Thumb2'+suffix, 25*close, palm)
        self.hinge('Thumb3'+suffix, 13*close, -AXIS_Z)

    def plant(self, side, sign, travel, height, pitch, outward=0, *, toe_pitch=None):
        name = 'IK_Leg.'+side
        ankle = self.bones[name].bone.head_local
        pivot = Vector((ankle.x, self.toe if pitch >= 0 else self.heel, 0))
        roll = Quaternion(AXIS_X, radians(pitch))
        target = pivot + roll @ (ankle-pivot) + Vector((sign*outward, travel, height))
        if toe_pitch is not None:
            toe_name = 'Toe.'+side
            self.rotate(toe_name, pitch=toe_pitch)
            # Compense le déplacement de la pointe causé par la flexion des orteils.
            # L’IK permet alors au talon de se lever autour du même point d’appui.
            tip = pivot-self.bones[toe_name].bone.head_local
            flex = Quaternion(AXIS_X, radians(toe_pitch))
            target -= roll @ (flex @ tip-tip)
        self.move(name, *(target-ankle))
        self.rotate(name, pitch=pitch)
        return target

    def support_height(self, z, x, y, roll, yaw, targets, pitch=0):
        # Garde un peu de flexion au genou, même à pleine extension.
        hips = self.bones['Hips'].bone
        turn = (Quaternion(AXIS_Z, radians(yaw)) @ Quaternion(AXIS_X, radians(pitch))
                @ Quaternion(AXIS_Y, radians(roll)))
        for side, target in targets.items():
            thigh = self.bones['Thigh.'+side].bone
            shin = self.bones['Shin.'+side].bone
            joint = hips.head_local + turn @ (thigh.head_local-hips.head_local)
            joint.x += x
            joint.y += y
            limit = thigh.length+shin.length-.008
            horizontal = (joint.x-target.x)**2+(joint.y-target.y)**2
            top = target.z + max(.01, limit**2-horizontal)**.5 - joint.z
            z = min(z, top)
        return z

    def key(self, frame):
        for names, prop in ((self.locations, 'location'), (self.rotations, 'rotation_quaternion')):
            for name in sorted(names):
                self.bones[name].keyframe_insert(prop, frame=frame, group=name)


def walk_or_run(pose, phase, gait):
    running = gait == 'Course'
    stance, _ = GAITS[gait]
    loading = cos(2*tau*(phase-(.105 if running else .060)))
    weight = sin(tau*(phase-(.08 if running else .065)))
    counter = cos(tau*(phase-.035))

    targets = {}
    for side, sign, offset in SIDES:
        suffix = '.'+side
        step = (phase+offset) % 1
        back, up, pitch = stride(step, gait)
        swing = sin(pi*max(0, (step-stance)/(1-stance)))
        targets[side] = pose.plant(side, sign, back, up, pitch, .009*swing)
        arm = cos(tau*(step-(.075 if running else .12)))
        if running:
            pose.rotate('Clavicle'+suffix, pitch=3*arm, yaw=-sign*3*arm)
            pose.rotate('UpperArm'+suffix, pitch=31*arm-3, roll=(75-pose.clearance)*sign, yaw=2*sign)
            pose.hinge('Forearm'+suffix, 77-14*arm, -AXIS_Y)
            pose.hinge('Hand'+suffix, 4+4*sin(tau*(step-.19)), -AXIS_Z)
            pose.fingers(side, sign, .87+.045*cos(tau*(step-.24)))
        else:
            pose.rotate('UpperArm'+suffix, pitch=19*arm, roll=(74-pose.clearance)*sign)
            pose.hinge('Forearm'+suffix, 16-6*arm, -AXIS_Y)
            pose.hinge('Hand'+suffix, 3+3*sin(tau*(step-.20)), -AXIS_Z)
            pose.fingers(side, sign, .47+.05*arm)

    x = (.018 if running else .023)*weight
    y = -.038 if running else -.006
    rot = 2.8*weight
    yaw = (9 if running else 6)*counter
    bob = (-.062-.044*loading) if running else (-.023-.015*loading)
    z = pose.support_height(bob, x, y, rot, yaw, targets)
    pose.move('Hips', x=x, y=y, z=z)
    pose.rotate('Hips', roll=rot, yaw=yaw)
    pose.rotate('Spine', pitch=(13 if running else 3)+2.5*loading, roll=-rot*.66)
    pose.rotate('UpperChest', yaw=-yaw*(1.60 if running else 1.33))
    pose.rotate('Head', pitch=(-8 if running else -2)-1.4*loading, roll=-.8*weight, yaw=yaw*.48)


def wave(pose, phase, *, forward_palm=False):
    raise_arm = ease(phase/.20) * ease((1-phase)/.24)
    wiggle = sin(tau*2.7*(phase-.20)/.56) * ease((phase-.18)/.12) * ease((.84-phase)/.12)
    lean = profile(((0, 0), (.16, 1), (.83, 1), (1, 0)), phase)
    pose.move('Hips', x=.026*lean, y=-.006*lean, z=-.022-.014*lean)
    pose.rotate('Hips', roll=2*lean)
    pose.rotate('Spine', pitch=2*lean, roll=-5*lean)
    pose.rotate('UpperChest', yaw=-7*raise_arm)
    pose.rotate('Head', roll=-5*raise_arm, yaw=-9*raise_arm, pitch=-2.5*wiggle)
    pose.rotate('Clavicle.R', roll=6*raise_arm)
    pose.rotate('UpperArm.R', pitch=-3+8*raise_arm, roll=-75+pose.clearance*(1-raise_arm)+97*raise_arm, yaw=9*raise_arm)
    pose.rotate('Forearm.R', pitch=5*raise_arm, roll=64*raise_arm+7*wiggle, yaw=13*raise_arm)
    pose.rotate('Hand.R', roll=17*wiggle, yaw=7*raise_arm)
    pose.fingers('R', -1, .52-.40*raise_arm+.045*wiggle)
    if forward_palm:
        face_palm_forward(pose, raise_arm, wiggle)


def face_palm_forward(pose, raise_arm, wiggle):
    hand = pose.bones['Hand.R']
    forearm = hand.parent
    pose.hinge(hand.name, 14*wiggle, -AXIS_Y)
    bpy.context.view_layer.update()
    deform = hand.matrix.to_quaternion() @ hand.bone.matrix_local.to_quaternion().inverted()
    current = deform @ -AXIS_Z
    direction = (forearm.tail - forearm.head).normalized()
    target = -AXIS_Y
    target -= direction*target.dot(direction)
    angle = atan2(direction.dot(current.cross(target)), current.dot(target))
    forearm.rotation_quaternion @= Quaternion(AXIS_Y, angle*raise_arm)


def action(rig, label, duration, *, course_rpg=False):
    animation = rig.animation_data_create()
    action = bpy.data.actions.new(label)
    action.use_fake_user = True
    animation.action = action
    pose = Controls(rig)
    for frame in range(1, duration+2):
        phase = (frame-1)/duration
        rest_position(pose)
        if label == 'Salut':
            wave(pose, phase, forward_palm=course_rpg)
        elif label == 'Course' and course_rpg:
            run_rpg(pose, phase)
        else:
            walk_or_run(pose, phase, label)
        pose.key(frame)
    slot = getattr(animation, 'action_slot', None)
    for curve in action.fcurves:
        for point in curve.keyframe_points:
            point.interpolation = 'LINEAR'
    animation.action = None
    return action, slot


def prepare():
    source = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else str(HERE/'Aldoria_Carmine_Mannequin_V2.blend')
    bpy.ops.wm.open_mainfile(filepath=source)
    scene = bpy.context.scene
    scene.name = 'Aldoria • Marche, course et salut'
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = CLIPS[-1][1]+CLIPS[-1][2]
    rig = bpy.data.objects['Rig_Carmine']
    rig.hide_set(False)
    for side, _, _ in SIDES:
        rig.pose.bones['IK_Leg.'+side]['IK_FK'] = 1.0
        rig.pose.bones['IK_Arm.'+side]['IK_FK'] = 0.0
    rig.update_tag()

    exported = [(label, start, repeat, *action(rig, label, duration))
                for label, duration, start, repeat in CLIPS]
    track = rig.animation_data.nla_tracks.new()
    track.name = 'Essayage • Marche, course, salut'
    for label, start, repeat, act, slot in exported:
        strip = track.strips.new(label, start, act)
        strip.name = label
        if slot is not None:
            strip.action_slot = slot
        strip.repeat = repeat
        strip.extrapolation = 'NOTHING'
        scene.timeline_markers.new(label, frame=start)

    note = bpy.data.texts.new('Aldoria • Animation de Carmine')
    note.write(
        'Espace : lecture des trois prises. Marche à l’image 1, course à l’image 66, salut à l’image 133.\n'
        'Pour éditer une action, sélectionner sa bande dans le NLA puis appuyer sur Tab.\n'
        'La marche et la course bouclent sur place. Les cibles des pieds sont en IK et les bras en FK.\n'
        'Voir le modèle de confection séparé pour revenir à la T-pose de référence.\n'
    )
    rig.hide_set(True)
    scene.frame_set(71)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(STEM+'.blend')), compress=True)
    return scene, rig


if __name__ == '__main__':
    prepare()
