"""Ports d'arc de Carmine sur les trois prises de locomotion déjà confectionnées."""

from math import cos, sin, sqrt, tau

import bpy
from mathutils import Matrix, Quaternion, Vector

from mains_arc import prise_arc, repere
from prise_main import courbe


X = Vector((1, 0, 0))
Y = Vector((0, 1, 0))
I = Quaternion()
DIGITS = ("Thumb", "Index", "Middle", "Ring", "Pinky")


def aim(bone, direction):
    return repere(direction, X) @ repere(bone.tail_local - bone.head_local, X).inverted()


def joint_rotation(bone, parent, target):
    rest = bone.matrix_local.to_quaternion()
    return (rest.inverted() @ parent.inverted() @ target @ rest).normalized()


def elbow_point(shoulder, wrist, pole, upper_length, forearm_length):
    direction = (wrist - shoulder).normalized()
    reach = min((wrist - shoulder).length, upper_length + forearm_length - 0.0001)
    wrist = shoulder + direction * reach
    along = (upper_length**2 - forearm_length**2 + reach**2) / (2 * reach)
    outside = pole - shoulder - direction * (pole - shoulder).dot(direction)
    elbow = shoulder + direction * along + outside.normalized() * sqrt(max(0, upper_length**2 - along**2))
    return elbow, wrist


def wrist_target(shoulder, clip, side, phase):
    """Le bras porteur accompagne le pas. Le bras libre répond en opposition."""
    sign = 1 if side == "L" else -1
    wave = cos(phase) * sign
    if clip == "idle":
        lateral, forward, drop = 0.179 if side == "L" else 0.09, -0.058 + 0.013 * sin(phase), -0.466
    elif clip == "walk":
        lateral = 0.194 if side == "L" else 0.151
        forward, drop = -0.085 + 0.072 * wave, -0.457 + 0.009 * (1 - wave)
    else:
        lateral = 0.203 if side == "L" else 0.169
        forward = -0.103 + 0.088 * wave if side == "L" else -0.14 + 0.12 * wave
        drop = -0.445 + 0.015 * (1 - wave) if side == "L" else -0.405 + 0.020 * (1 - wave)
    return shoulder + Vector((sign * lateral, forward, drop))


def relaxed_fingers(rig):
    rotations = {}
    for index, digit in enumerate(DIGITS):
        parent = I
        for joint in (1, 2, 3):
            bone = rig.data.bones[f"{digit}{joint}.R"]
            axis = Vector((-0.55, 0.35, 0.72)).normalized() if index == 0 else -Y
            amount = 0.085 if index == 0 else (0.13 + 0.033 * index) * (0.85 if joint == 1 else 1.0)
            turn = parent @ Quaternion(axis, amount)
            rotations[bone.name] = joint_rotation(bone, parent, turn)
            parent = turn
    return rotations


def apply_pose(rig, name, phase, grip_axis, records, f):
    pose = rig.pose.bones
    chest = pose["Chest"].matrix @ rig.data.bones["Chest"].matrix_local.inverted()
    chest_rotation = chest.to_quaternion()
    hips = pose["Hips"].matrix @ rig.data.bones["Hips"].matrix_local.inverted()
    hip_to_chest = chest.inverted() @ hips
    for side, sign in (("L", 1), ("R", -1)):
        upper, fore, hand = [rig.data.bones[k + "." + side] for k in ("UpperArm", "Forearm", "Hand")]
        shoulder = chest.inverted() @ pose[upper.name].head
        wrist = wrist_target(shoulder, name, side, phase)
        if side == "L" and name == "run":
            # Le thorax contre-rote fortement au-dessus du genou montant.
            # Laisser de la place au genou et à la tunique dans le repère du bassin.
            low = hip_to_chest.inverted() @ wrist
            low.x = max(0.434, low.x)
            wrist = hip_to_chest @ low
        if side == "L" and name == "walk":
            # Le deltoïde porte aussi l'épaulière. Garder son balancier
            # d'origine maintient le métal sur le trajet dégagé de la cape.
            upper_delta = (
                chest_rotation.inverted()
                @ (pose[upper.name].matrix @ upper.matrix_local.inverted()).to_quaternion()
            )
            elbow = chest.inverted() @ pose[fore.name].head
            wrist = elbow + (wrist - elbow).normalized() * fore.length
        else:
            pole = shoulder + Vector((sign * 0.108, 0.15, -0.16))
            elbow, wrist = elbow_point(shoulder, wrist, pole, upper.length, fore.length)
            upper_delta = aim(upper, elbow - shoulder)
        fore_delta = aim(fore, wrist - elbow)
        palm = rig.data.bones["Middle1." + side].head_local - hand.head_local
        across = rig.data.bones["Pinky1." + side].head_local - rig.data.bones["Index1." + side].head_local
        across_target = Vector((sign * 0.10, 1.0, -0.09))
        if side == "L":
            # Faire courir la poignée dans le plan sagittal du bassin. Le
            # balancier peut avancer la prise sans rabattre une pointe sur la cuisse.
            across = -grip_axis
            across_target = (hip_to_chest.to_quaternion() @ X).cross(wrist - elbow)
        hand_delta = repere(wrist - elbow, across_target) @ repere(palm, across).inverted()
        clavicle = pose[upper.parent.name]
        parent_delta = (
            chest_rotation.inverted()
            @ (clavicle.matrix @ clavicle.bone.matrix_local.inverted()).to_quaternion()
        )
        for bone, parent, delta in (
            (upper, parent_delta, upper_delta),
            (fore, upper_delta, fore_delta),
            (hand, fore_delta, hand_delta),
        ):
            records[bone.name].append((f, joint_rotation(bone, parent, delta)))
        if side == "L":
            # Le bois suit la largeur des articulations et le creux de la main.
            # La corde est en dedans et en hauteur. Le bois et les deux poupées
            # restent un unique objet rigide pendant toute la locomotion.
            wood = (hand_delta @ grip_axis).normalized()
            # Un quart de tour du fût dans la paume règle le dessus de la
            # corde indépendamment de la flexion du coude.
            horizontal = Vector((wood.x, wood.y, 0))
            across = Vector((-wood.y, wood.x, 0)).normalized()
            if across.x > 0:
                across.negate()
            rise = min(0.32, 0.70 * horizontal.length)
            along = -rise * wood.z / horizontal.length
            string = (
                across * sqrt(1.0 - rise * rise - along * along)
                + horizontal.normalized() * along
                + Vector((0, 0, rise))
            )
            bow_delta = Matrix((string.cross(wood), string, wood)).transposed().to_quaternion()
            bow = rig.data.bones["Bow"]
            records["Bow"].append((f, joint_rotation(bow, hand_delta, bow_delta)))


def appliquer(rig):
    scene = bpy.context.scene
    saved = (
        rig.animation_data.action.name if rig.animation_data.action else None,
        scene.frame_current,
        scene.frame_subframe,
    )
    center, grip_axis, digits = prise_arc(rig)
    center, grip_axis = Vector(center), Vector(grip_axis)
    free = relaxed_fingers(rig)
    bow = rig.data.bones["Bow"]
    offset = bow.matrix_local.to_quaternion().inverted() @ (center - bow.head_local)
    actions = {}
    try:
        for name in ("idle", "walk", "run"):
            clip = name + "_bow"
            previous = bpy.data.actions.get(clip)
            if previous and previous.get("source_port_arc") != name:
                raise ValueError("Action homonyme étrangère au port d’arc : " + clip)
            source = bpy.data.actions[name]
            rig.animation_data.action = source
            action = source.copy()
            action.name = clip
            action.use_fake_user = True
            action["source_port_arc"] = name
            arms = [joint + "." + side for joint in ("UpperArm", "Forearm", "Hand") for side in ("L", "R")]
            records = {key: [] for key in ["Bow", *arms]}
            last = round(source.frame_range[1])
            for f in range(last + 1):
                scene.frame_set(f)
                apply_pose(rig, name, tau * f / last, grip_axis, records, f)
            for key, samples in records.items():
                courbe(action, key, "rotation_quaternion", samples)
            for key, q in {**digits, **free}.items():
                courbe(action, key, "rotation_quaternion", [(0, q)])
            courbe(action, "Bow", "location", [(0, offset)])
            for key in ("Bow", "Sword", "Arrow"):
                scale = 1.0 if key == "Bow" else 0.00001
                courbe(action, key, "scale", [(0, (scale,) * 3)])
            for key in ("BowTop", "BowBottom", "BowString"):
                courbe(action, key, "location", [(0, (0.0, 0.0, 0.0))])
                courbe(action, key, "rotation_quaternion", [(0, I)])
            if previous:
                previous.user_remap(action)
                bpy.data.actions.remove(previous)
                action.name = clip
            if not any(
                strip.action == action for track in rig.animation_data.nla_tracks for strip in track.strips
            ):
                track = rig.animation_data.nla_tracks.new()
                track.name = clip
                track.strips.new(clip, 0, action)
                track.mute = True
            actions[clip] = action
    finally:
        rig.animation_data.action = bpy.data.actions.get(saved[0]) if saved[0] else None
        scene.frame_set(saved[1], subframe=saved[2])
    return actions
