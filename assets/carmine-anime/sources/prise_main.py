"""Prise d'épée de la variante animée, dans le repère métrique de sa paume."""

from math import atan2, exp, sqrt, tau
from mathutils import Matrix, Quaternion, Vector
import bpy

ACTIONS = ("idle", "walk", "run", "turn", "sword", "cape")
DIGITS = ("Thumb", "Index", "Middle", "Ring", "Pinky")
Y = Vector((0, 1, 0))
HILT = Vector((-0.500, -0.027, 0.928))


def courbe(action, bone, channel, samples):
    """Conserve les autres canaux de l'action et la continuité des quaternions."""
    bag = action.layers[0].strips[0].channelbags[0]
    path = f'pose.bones["{bone}"].{channel}'
    if channel == "rotation_quaternion":
        for (_, previous), (_, following) in zip(samples, samples[1:]):
            following.make_compatible(previous)
    for i in range(len(samples[0][1])):
        values = [(f, q[i]) for f, q in samples]
        if max(v for _, v in values) - min(v for _, v in values) < 1e-6:
            values = values[:1]
        curve = bag.fcurves.find(path, index=i)
        if curve is None:
            curve = bag.fcurves.new(path, index=i)
        curve.keyframe_points.clear()
        curve.keyframe_points.add(len(values))
        curve.keyframe_points.foreach_set("co", [n for key in values for n in key])
        for key in curve.keyframe_points:
            key.interpolation = "LINEAR"
        curve.update()


def prise_doigts(rig):
    """Profil de la pulpe autour du cuir ; quatre rangs, pouce en opposition."""
    result = {}
    for i, digit in enumerate(DIGITS):
        bones = [rig.data.bones[f"{digit}{j}.R"] for j in (1, 2, 3)]
        first = bones[0].head_local.copy()
        if digit == "Thumb":
            target = Vector((HILT.x + 0.010, -0.049, HILT.z + 0.006))
            outward = Vector((0.73, -0.77, -0.26))
        else:
            y = (-0.061, -0.037, -0.013, 0.011)[i - 1]
            target = Vector((HILT.x + 0.022, y, HILT.z - 0.003))
            outward = Vector((-0.20, 0.015, -0.96))
        chord = target - first
        pole = (
            outward - chord * chord.dot(outward) / chord.length_squared
        ).normalized()
        points = [
            first,
            first + chord / 3 + pole * 0.029,
            first + chord * 2 / 3 + pole * 0.024,
            target,
        ]
        for _ in range(36):
            points[-1] = target
            for j in (2, 1, 0):
                points[j] = (
                    points[j + 1]
                    + (points[j] - points[j + 1]).normalized() * bones[j].length
                )
            points[0] = first
            for j in (0, 1, 2):
                points[j + 1] = (
                    points[j]
                    + (points[j + 1] - points[j]).normalized() * bones[j].length
                )
            if (points[-1] - target).length < 0.00002:
                break
        parent = Quaternion()
        for j, bone in enumerate(bones):
            direction = (points[j + 1] - points[j]).normalized()
            rest = (bone.tail_local - bone.head_local).normalized()
            # Le pli s'effectue dans un plan : transporter la rotation parentale
            # évite de vriller la peau sur les deux dernières phalanges.
            q = (parent @ rest).rotation_difference(direction) @ parent
            basis = bone.matrix_local.to_quaternion()
            result[bone.name] = basis.inverted() @ parent.inverted() @ q @ basis
            parent = q
    return result


def ajuster_cuir(rig):
    """Section de cuir de 24 mm, avec le pommeau et le quillon d'origine."""
    sword = bpy.data.objects["Carmine_Sword"]
    origin = rig.data.bones["Sword"].head_local
    for v in sword.data.vertices:
        p = v.co - origin
        along = -p.y
        if -0.061 <= along <= 0.0641:
            radial = Vector((p.x, 0, p.z))
            radius = 0.0120 if abs(along) < 0.050 else 0.0125
            radial.normalize()
            v.co.x = origin.x + radial.x * radius
            v.co.z = origin.z + radial.z * radius
    sword.data.update()


def loger_poignee(rig):
    """Ajuste la pulpe au volume réel du cuir, dans la pose de fermeture."""
    skin = next(o for o in rig.children if o.name.startswith("Peau"))
    dep = bpy.context.evaluated_depsgraph_get()
    posed = skin.evaluated_get(dep).data
    hand = rig.pose.bones["Hand.R"]
    basis = hand.matrix @ hand.bone.matrix_local.inverted()
    inv = basis.inverted()
    rots = {
        g.index: (
            rig.pose.bones[g.name].matrix
            @ rig.data.bones[g.name].matrix_local.inverted()
        ).to_3x3()
        for g in skin.vertex_groups
        if g.name in rig.data.bones
    }
    sections = {}
    for digit in DIGITS[1:]:
        for j in (1, 2, 3):
            bone = rig.pose.bones[f"{digit}{j}.R"]
            start = inv @ bone.head
            end = inv @ bone.tail
            sections[skin.vertex_groups[bone.name].index] = (
                start,
                end - start,
                0.23 if digit in ("Middle", "Ring") else 0.12,
            )
    updates = []
    for v, actual in zip(skin.data.vertices, posed.vertices):
        if v.co.x > -0.43:
            continue
        point = inv @ actual.co
        shift_y = 0.0
        for g in v.groups:
            if g.group in sections:
                a, axis, reduction = sections[g.group]
                u = max(0, min(1, (point - a).dot(axis) / axis.length_squared))
                shift_y += reduction * g.weight * ((a + u * axis).y - point.y)
        delta = point + Vector((0, shift_y, 0)) - HILT
        radial = Vector((delta.x, 0, delta.z))
        d = radial.length
        if d >= 0.038 or abs(delta.y) >= 0.072 or d < 1e-6:
            continue
        taper = min(1, (0.072 - abs(delta.y)) / 0.012) * min(1, (0.038 - d) / 0.009)
        pinky = sum(
            g.weight
            for g in v.groups
            if skin.vertex_groups[g.group].name.startswith("Pinky")
        )
        cavity = 0.0133 + 0.0027 * pinky
        amount = max(0, cavity + 0.095 * d - d) * taper
        mapping = Matrix(((0, 0, 0), (0, 0, 0), (0, 0, 0)))
        for group in v.groups:
            if group.group in rots:
                mapping += rots[group.group] * group.weight
        move = mapping.inverted_safe() @ (
            basis.to_3x3() @ (radial * (amount / d) + Vector((0, shift_y, 0)))
        )
        updates.append((v.index, move))
    for i, move in updates:
        skin.data.vertices[i].co += move
    skin.data.update()


def motion(bone):
    return (
        bone.matrix.to_quaternion() @ bone.bone.matrix_local.to_quaternion().inverted()
    )


def orientation_paume(hand, fore, palm):
    arm = motion(hand).inverted() @ (fore.tail - fore.head)
    plane = Vector((arm.x, 0, arm.z))
    return atan2(Y.dot(palm.cross(plane)), palm.dot(plane))


def roule_frappe(scene, hand, fore, palm, last):
    # Lors du retour, la garde croise brièvement l'axe de l'avant-bras.
    # Déplier l'angle puis intégrer ce changement sur les images voisines
    # évite qu'une seule image ne retourne toute la main autour de la fusée.
    raw = []
    for f in range(last + 1):
        scene.frame_set(f)
        value = orientation_paume(hand, fore, palm)
        if raw:
            value += tau * round((raw[-1] - value) / tau)
        raw.append(value)
    taps = [(k, exp(-0.5 * (k / 5.5) ** 2)) for k in range(-15, 16)]
    total = sum(weight for _, weight in taps)
    return [
        sum(weight * raw[max(0, min(last, i + k))] for k, weight in taps) / total
        for i in range(last + 1)
    ]


def appliquer(rig):
    scene = bpy.context.scene
    old_pose, old_action = rig.data.pose_position, rig.animation_data.action
    frame, subframe = scene.frame_current, scene.frame_subframe
    rig.data.pose_position = "POSE"
    hand = rig.pose.bones["Hand.R"]
    sword = rig.pose.bones["Sword"]
    palm = rig.data.bones["Middle1.R"].head_local - hand.bone.head_local
    palm.y = 0
    palm.normalize()
    hand.bone.matrix_local.to_quaternion()
    rs = sword.bone.matrix_local.to_quaternion()
    grip = rs.inverted() @ (HILT - sword.bone.head_local)
    digits = prise_doigts(rig)
    ajuster_cuir(rig)
    try:
        for name in ACTIONS:
            action = bpy.data.actions[name]
            rig.animation_data.action = action
            upper = rig.pose.bones["UpperArm.R"]
            fore = rig.pose.bones["Forearm.R"]
            corrected = {bone.name: [] for bone in (upper, fore, hand, sword)}
            last = int(action.frame_range[1])
            angles = (
                roule_frappe(scene, hand, fore, palm, last) if name == "sword" else None
            )
            for f in range(last + 1):
                scene.frame_set(f)

                old_hand = motion(hand)
                angle = (
                    angles[f]
                    if angles is not None
                    else orientation_paume(hand, fore, palm)
                )
                new_hand = old_hand @ Quaternion(Y, angle)
                guard_offset = Vector((0, 0, 0))
                if name in ("walk", "cape"):
                    guard_offset = motion(rig.pose.bones["Chest"]) @ Vector(
                        (-0.040, -0.026, 0)
                    )
                if name == "sword":
                    # À la fin du coup le coude absorbe trois centimètres
                    # de retour, au lieu de casser le poignet sur le pommeau.
                    guard_offset -= (
                        (sword.head - upper.head).normalized()
                        * 0.032
                        * exp(-(((f - 67.5) / 7.5) ** 2))
                    )
                wrist = (
                    sword.head + guard_offset - new_hand @ (HILT - hand.bone.head_local)
                )
                # Position d'origine de la poignée, deux longueurs osseuses fixes.
                # Le coude se replie dans son plan d'action initial.
                shoulder = upper.head.copy()
                reach = wrist - shoulder
                axis = reach.normalized()
                l1, l2 = upper.bone.length, fore.bone.length
                distance = max(
                    abs(l1 - l2) + 0.0001, min(l1 + l2 - 0.0001, reach.length)
                )
                along = (l1 * l1 - l2 * l2 + distance * distance) / (2 * distance)
                bend = fore.head - shoulder
                previous_bend = (bend - axis * bend.dot(axis)).normalized()
                desired_bend = -(new_hand @ palm)
                desired_bend -= axis * desired_bend.dot(axis)
                bend = (desired_bend.normalized() + 0.16 * previous_bend).normalized()
                elbow = (
                    shoulder
                    + axis * along
                    + bend * sqrt(max(0, l1 * l1 - along * along))
                )
                wrist = shoulder + axis * distance
                new_upper = (upper.tail - upper.head).rotation_difference(
                    elbow - shoulder
                ) @ motion(upper)
                new_fore = (fore.tail - fore.head).rotation_difference(
                    wrist - elbow
                ) @ motion(fore)
                parent = motion(upper.parent)
                for b, q in (
                    (upper, new_upper),
                    (fore, new_fore),
                    (hand, new_hand),
                    (sword, motion(sword)),
                ):
                    rest = b.bone.matrix_local.to_quaternion()
                    corrected[b.name].append(
                        (f, rest.inverted() @ parent.inverted() @ q @ rest)
                    )
                    parent = q
            for bone, keys in corrected.items():
                courbe(action, bone, "rotation_quaternion", keys)
            courbe(action, sword.name, "location", [(0, grip)])
            for digit, q in digits.items():
                courbe(action, digit, "rotation_quaternion", [(0, q)])
        rig.animation_data.action = bpy.data.actions["idle"]
        scene.frame_set(16)
        bpy.context.view_layer.update()
        loger_poignee(rig)
    finally:
        rig.animation_data.action = old_action
        rig.data.pose_position = old_pose
        scene.frame_set(frame, subframe=subframe)
