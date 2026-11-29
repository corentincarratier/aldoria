"""Animation des mains de Carmine autour des accessoires du clip « bow »."""

from math import cos, pi, radians, sin, sqrt

import bpy
from mathutils import Matrix, Quaternion, Vector

from prise_main import courbe

V = Vector
DIGITS = ("Thumb", "Index", "Middle", "Ring", "Pinky")
BRANCHE = V((0, -1, 0))
CENTRE = V((0.485, -0.084, 0.938))
ENCOCHE = V((-0.505, -0.069, 0.914))


def repere(direction, travers):
    y = direction.normalized()
    x = (travers - y * travers.dot(y)).normalized()
    return Matrix((x, y, x.cross(y))).transposed().to_quaternion()


def pli(rig, side, digit, cible, exterieur):
    """Trois phalanges de longueur conservée, orientées dans leur plan de flexion."""
    bones = [rig.data.bones[f"{digit}{i}.{side}"] for i in (1, 2, 3)]
    base = bones[0].head_local.copy()
    chord = cible - base
    pole = (exterieur - chord * chord.dot(exterieur) / chord.length_squared).normalized()
    points = [base, base + chord / 3 + pole * 0.026, base + chord * 2 / 3 + pole * 0.020, cible]
    for _ in range(40):
        points[-1] = cible
        for j in (2, 1, 0):
            points[j] = points[j + 1] + (points[j] - points[j + 1]).normalized() * bones[j].length
        points[0] = base
        for j in (0, 1, 2):
            points[j + 1] = points[j] + (points[j + 1] - points[j]).normalized() * bones[j].length
        if (points[-1] - cible).length < 0.00002:
            break
    result = {}
    parent = Quaternion()
    for j, bone in enumerate(bones):
        basis = bone.matrix_local.to_quaternion()
        rest = bone.tail_local - bone.head_local
        q = (parent @ rest).rotation_difference(points[j + 1] - points[j]) @ parent
        result[bone.name] = (basis.inverted() @ parent.inverted() @ q @ basis).normalized()
        parent = q
    return result


def prise_arc(rig):
    """Centre géométrique, axe vers la branche haute et rotations locales de la main gauche, en A-pose."""
    doigts = {}
    for i, digit in enumerate(DIGITS):
        if i == 0:
            target, pole = V((0.468, -0.049, 0.958)), V((-0.73, -0.77, -0.26))
        else:
            y = (-0.061, -0.037, -0.013, 0.011)[i - 1]
            target, pole = (
                V((0.471 if i < 4 else 0.479, y, 0.917 if i < 4 else 0.895)),
                V((0.20, 0.14 if digit == "Ring" else 0.015, -0.96)),
            )
        doigts.update(pli(rig, "L", digit, target, pole))
    return CENTRE.copy(), BRANCHE.copy(), doigts


def doigts_droits(rig, repos):
    targets = (
        (-0.006, -0.006, 0.008),
        (0.002, 0.006, -0.008),
        (-0.001, 0.032, -0.021),
        (-0.005, 0.052, -0.018),
        (-0.007, 0.072, -0.012),
    )
    result = {}
    for i, digit in enumerate(DIGITS):
        bone = rig.data.bones[f"{digit}1.R"]
        if repos:
            target = bone.head_local + V((0.013, -0.020 if not i else 0.002, -0.071 if i < 4 else -0.054))
        else:
            target = ENCOCHE + V(targets[i])
        result.update(
            pli(rig, "R", digit, target, V((0.65, -0.65, -0.45)) if not i else V((-0.35, 0.05, -1)))
        )
    return result


def progression(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def rotation(bone):
    return bone.matrix.to_quaternion() @ bone.bone.matrix_local.to_quaternion().inverted()


def bras(upper, fore, hand, wrist, new_hand):
    shoulder = upper.head.copy()
    reach = wrist - shoulder
    axis = reach.normalized()
    a, b = upper.bone.length, fore.bone.length
    d = min(a + b - 0.00001, max(abs(a - b) + 0.00001, reach.length))
    along = (a * a - b * b + d * d) / (2 * d)
    palm = hand.bone.id_data.bones["Middle1." + hand.name[-1]].head_local - hand.bone.head_local
    pole = wrist - new_hand @ palm.normalized() * b
    bend = fore.head.lerp(pole, 0.85) - shoulder
    bend = (bend - axis * bend.dot(axis)).normalized()
    elbow = shoulder + axis * along + bend * sqrt(max(0, a * a - along * along))
    end = shoulder + axis * d
    q1 = (upper.tail - upper.head).rotation_difference(elbow - shoulder) @ rotation(upper)
    q2 = (fore.tail - fore.head).rotation_difference(end - elbow) @ rotation(fore)
    return ((upper, q1), (fore, q2), (hand, new_hand)), elbow, end


def appliquer(rig):
    """Réécrit seulement les deux bras de la prise et le changement de repère du bois."""
    scene = bpy.context.scene
    old_pose, old_action = rig.data.pose_position, rig.animation_data.action
    frame, frac = scene.frame_current, scene.frame_subframe
    action = bpy.data.actions["bow"]
    p = rig.pose.bones
    grip, span, doigts = prise_arc(rig)
    ouverts, tenus = doigts_droits(rig, True), doigts_droits(rig, False)
    rotations, positions = {}, []
    try:
        rig.data.pose_position = "POSE"
        rig.animation_data.action = bpy.data.actions["idle_bow"]
        scene.frame_set(0)
        names = [joint + "." + s for joint in ("UpperArm", "Forearm", "Hand") for s in "LR"] + [
            "Bow",
            *ouverts,
        ]
        repose = {n: p[n].rotation_quaternion.copy() for n in names}
        repos_bois = p["Bow"].location.copy()
        rig.animation_data.action = action
        # Le plan du geste préserve le passage du matériel et la silhouette du
        # pouce à côté de l'index. Les trois autres doigts se replient plus bas.
        el = radians(10)
        palm = rig.data.bones["Middle1.R"].head_local - rig.data.bones["Hand.R"].head_local
        roll = Quaternion(V((0, 1, 0)), radians(74)) @ repere(palm, V((0, 1, 0))).inverted()
        last = int(action.frame_range[1])
        for f in range(23, 97):
            scene.frame_set(f)
            bow = p["Bow"]
            qb = rotation(bow)
            bois = bow.head.copy()
            axe = qb @ V((0, 0, 1))
            doigts_fermes = 1 - progression((f - 83) / 10)
            for side in ("L", "R"):
                upper, fore, hand = [p[bone + "." + side] for bone in ("UpperArm", "Forearm", "Hand")]
                poignet = hand.bone.head_local
                paume = rig.data.bones["Middle1." + side].head_local - poignet
                if side == "L":
                    tangent = bois - fore.head
                    hand_q = repere(axe, tangent) @ repere(span, paume).inverted()
                    wrist = bois - hand_q @ (grip - poignet)
                else:
                    nock = p["BowString"].head.copy() if f <= 83 else bois + qb @ V((0, 0.567, 0))
                    ouverture = progression((f - 35) / 37)
                    az = radians(25 + 27 * ouverture)
                    direction = V((sin(az) * cos(el), -cos(az) * cos(el), sin(el)))
                    hand_q = qb @ repere(direction, V((0, 0, -1))) @ roll
                    # Les pulpes bordent la garniture sans y faire passer la paume.
                    marge = V((0.006, 0.0077, -0.0047)).lerp(V((0.0015, 0.0095, -0.004)), ouverture)
                    wrist = nock + qb @ marge - hand_q @ (ENCOCHE - poignet)
                chain, elbow, end = bras(upper, fore, hand, wrist, hand_q)
                parent = rotation(upper.parent)
                for bone, q in chain:
                    base = bone.bone.matrix_local.to_quaternion()
                    local = (base.inverted() @ parent.inverted() @ q @ base).normalized()
                    rotations.setdefault(bone.name, []).append((f, local))
                    parent = q
                if side == "L":
                    base = bow.bone.matrix_local.to_quaternion()
                    rotations.setdefault("Bow", []).append(
                        (f, base.inverted() @ hand_q.inverted() @ qb @ base)
                    )
                    pivot = end + hand_q @ (bow.bone.head_local - poignet)
                    positions.append((f, (hand_q @ base).inverted() @ (bois - pivot)))
            for name, q in ouverts.items():
                rotations.setdefault(name, []).append((f, q.slerp(tenus[name], doigts_fermes)))

        # Au port comme au tir, le bois reste dans la main. Interpoler leurs
        # repères relatifs fait voyager la prise entière pendant la levée.
        def transition(keys, repos, mix):
            debut = [(f, mix(repos, keys[0][1], progression(f / 23))) for f in range(23)]
            fin = [
                (f, mix(keys[-1][1], repos, progression((f - 96) / (last - 96)))) for f in range(97, last + 1)
            ]
            return debut + keys + fin

        for name, keys in rotations.items():
            samples = transition(keys, repose[name], Quaternion.slerp)
            if name == "UpperArm.R":
                # Le coude décrit un léger arc extérieur en venant de la hanche.
                # La pulpe atteint ainsi le fil depuis son côté visible.
                pivot = rig.data.bones[name].matrix_local.to_quaternion().inverted() @ V((0, 0, 1))
                for f in range(13, 23):
                    ouverture = radians(4) * sin(pi * (f - 12) / 11) ** 2
                    samples[f] = (f, Quaternion(pivot, ouverture) @ samples[f][1])
            courbe(action, name, "rotation_quaternion", samples)
        courbe(action, "Bow", "location", transition(positions, repos_bois, Vector.lerp))
        for name, q in doigts.items():
            courbe(action, name, "rotation_quaternion", [(0, q)])
    finally:
        rig.animation_data.action = old_action
        rig.data.pose_position = old_pose
        scene.frame_set(frame, subframe=frac)
