"""Crée trois actions éditables et une chronologie d'essayage sur Carmine."""

from math import cos, pi, radians, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector

HERE = Path(__file__).resolve().parent
STEM = 'Aldoria_Carmine_Animations_V1'
FPS = 30
CLIPS = (('Marche', 32, 1, 2), ('Course', 22, 66, 3), ('Salut', 72, 133, 1))
AXIS_X = Vector((1, 0, 0))
AXIS_Y = Vector((0, 1, 0))
AXIS_Z = Vector((0, 0, 1))
SIDES = (('L', 1, 0), ('R', -1, .5))
DIGITS = ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')


def ease(weight):
    weight = max(0, min(1, weight))
    return weight*weight*(3-2*weight)


def stride(frame_phase, stance, length, lift):
    if frame_phase < stance:
        return length*(frame_phase/stance-.5), 0
    phase = (frame_phase-stance)/(1-stance)
    return length*(.5-ease(phase)), lift*sin(pi*phase)**1.35


def rest_position(pose):
    pose.rotate('Hips')
    pose.rotate('Spine')
    pose.rotate('UpperChest')
    pose.rotate('Head')
    for side, sign, _ in SIDES:
        pose.rotate('Clavicle.'+side)
        pose.rotate('UpperArm.'+side, pitch=-5, roll=76*sign)
        pose.rotate('Forearm.'+side, pitch=-19)
        pose.rotate('Hand.'+side)
        pose.move('IK_Leg.'+side)
        pose.rotate('IK_Leg.'+side)
        for digit in DIGITS:
            for i, curl in enumerate((16, 23, 12), 1):
                pose.rotate(f'{digit}{i}.{side}', roll=curl*sign)


class Controls:
    def __init__(self, rig):
        self.bones = rig.pose.bones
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

    def key(self, frame):
        for names, prop in ((self.locations, 'location'), (self.rotations, 'rotation_quaternion')):
            for name in sorted(names):
                self.bones[name].keyframe_insert(prop, frame=frame, group=name)


def walk_or_run(pose, phase, running):
    stance, length, lift = (.375, .46, .22) if running else (.625, .34, .116)
    twice = cos(2*tau*(phase-.23))
    sway = cos(tau*phase)
    bob = (-.105 + .029*twice) if running else (-.039 + .012*twice)
    flight = running and all((phase+offset) % 1 >= stance for _,_,offset in SIDES)
    elevation = .035*sin(pi*((phase % .5)-stance)/(.5-stance)) if flight else 0
    pose.move('Hips', x=.018*sway, z=bob+elevation)
    pose.rotate('Hips', roll=3*sway, yaw=(9 if running else 6)*sin(tau*phase))
    pose.rotate('Spine', pitch=15 if running else 4, roll=-3*sway)
    pose.rotate('UpperChest', yaw=(-18 if running else -12)*sin(tau*phase))
    pose.rotate('Head', pitch=-10 if running else -2, yaw=4*sin(tau*phase))

    for side, sign, offset in SIDES:
        suffix = '.'+side
        step = (phase+offset) % 1
        back, up = stride(step, stance, length, lift)
        pose.move('IK_Leg'+suffix, y=back, z=up+elevation)
        swing = cos(tau*(step-stance*.5)) if running else cos(tau*(step-.06))
        if running:
            pose.rotate('Clavicle'+suffix, pitch=6*swing)
            pose.rotate('UpperArm'+suffix, pitch=46*swing, roll=73*sign)
            pose.rotate('Forearm'+suffix, pitch=-62+12*swing)
            pose.rotate('Hand'+suffix, pitch=5*swing)
            for digit in DIGITS:
                for i, curl in enumerate((26, 34, 17), 1):
                    pose.rotate(f'{digit}{i}{suffix}', roll=curl*sign)
        else:
            pose.rotate('UpperArm'+suffix, pitch=24*swing, roll=79*sign)
            pose.rotate('Forearm'+suffix, pitch=-16+7*swing)


def wave(pose, phase):
    raise_arm = ease(phase/.20) * ease((1-phase)/.20)
    wiggle = sin(tau*3*(phase-.20)/.60) * ease((phase-.16)/.10) * ease((.84-phase)/.10)
    pose.move('Hips', x=-.025*raise_arm, z=-.025-.009*raise_arm)
    pose.rotate('Hips', roll=-3*raise_arm)
    pose.rotate('Spine', pitch=-3, roll=6*raise_arm)
    pose.rotate('UpperChest', yaw=-4*raise_arm)
    pose.rotate('Head', roll=-8*raise_arm, yaw=-11*raise_arm)
    pose.rotate('Clavicle.R', roll=7*raise_arm)
    pose.rotate('UpperArm.R', pitch=-12*raise_arm, roll=-76+104*raise_arm)
    pose.rotate('Forearm.R', pitch=-19+21*raise_arm, roll=55*raise_arm+11*wiggle)
    pose.rotate('Hand.R', roll=18*wiggle, yaw=12*raise_arm)
    for digit in DIGITS:
        for i, curl in enumerate((16, 23, 12), 1):
            pose.rotate(f'{digit}{i}.R', roll=-curl*(1-raise_arm))


def action(rig, label, duration):
    animation = rig.animation_data_create()
    action = bpy.data.actions.new(label)
    action.use_fake_user = True
    animation.action = action
    pose = Controls(rig)
    for frame in range(1, duration+2):
        phase = (frame-1)/duration
        rest_position(pose)
        if label == 'Salut':
            wave(pose, phase)
        else:
            walk_or_run(pose, phase, label == 'Course')
        pose.key(frame)
    slot = getattr(animation, 'action_slot', None)
    for curve in action.fcurves:
        for point in curve.keyframe_points:
            point.interpolation = 'LINEAR'
    animation.action = None
    return action, slot


def prepare():
    source = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else str(HERE/'Aldoria_Carmine_Mannequin_V1.blend')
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
    scene.frame_set(9)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(STEM+'.blend')), compress=True)
    return scene, rig


if __name__ == '__main__':
    prepare()
