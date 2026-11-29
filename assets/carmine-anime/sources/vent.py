"""Brise du carmin. Les rotations du tissu sont inscrites dans les Actions Blender."""

from math import cos, exp, sin, tau

import bpy
from mathutils import Quaternion


CHAINS = {
    "L": ("CapeTop.L", "CapeMid.L", "CapeHem.L"),
    "R": ("CapeTop.R", "CapeMid.R", "CapeHem.R"),
}
ACTIONS = ("idle", "walk", "run", "turn", "roll", "sword", "bow", "cape")


def smooth(lo, hi, t):
    u = min(1.0, max(0.0, (t - lo) / (hi - lo)))
    return u * u * (3.0 - 2.0 * u)


def rebound(t, frequency, damping):
    """Déflexion à l'impulsion, puis retour amorti du rang de tissu."""
    if t < 0:
        return 0.0
    return sin(tau * frequency * t) * exp(-damping * t) * smooth(0.0, 0.09, t)


def bend(name, t, stage, side):
    # La vague parcourt aussi la largeur du patron. La même crête atteint les
    # deux coins de l'ourlet à des instants différents.
    delay = (0.012, 0.124, 0.277)[stage] + (0.054 if side == "R" else 0.0)
    reach = (0.47, 0.94, 1.28)[stage]
    sign = 1.0 if side == "L" else -1.0
    u = t - delay
    if name == "walk":
        period, loft, gust, sway = 0.96, 0.30, 0.19, 0.24
    elif name == "run":
        period, loft, gust, sway = 0.60, 0.13, 0.16, 0.31
    else:
        period, loft, gust, sway = 2.65, 0.27, 0.23, 0.23
    phase = tau * u / period
    pulse = 0.77 * sin(phase - 0.74) + 0.23 * sin(2 * phase + 0.41)
    crosswind = 0.85 * cos(phase - 0.32) + 0.15 * sin(2 * phase - 0.67)
    lift = loft + gust * pulse
    lateral = -0.045 + sway * crosswind
    twist = 0.12 * sin(phase - 1.13)
    if name in ("turn", "cape"):
        clock = u + (4.08 if name == "turn" else 0.0)
        moving = smooth(0.82, 1.4, clock) * (1.0 - smooth(5.80, 6.24, clock))
        running = smooth(3.05, 3.55, clock) * (1.0 - smooth(5.80, 6.24, clock))
        lift += moving * 0.12 + running * (0.06 + 0.065 * sin(6.2 * u))
        pivot = rebound(clock - 4.43, 0.97, 1.85)
        stop = rebound(clock - 5.96, 0.77, 2.30)
        lateral += 0.53 * pivot - 0.18 * stop
        lift += 0.35 * stop
        twist += sign * 0.14 * pivot
    elif name in ("sword", "bow"):
        event = 0.49 if name == "sword" else 0.83
        kick = rebound(u - event, 1.33, 3.50)
        lateral += (0.30 if name == "sword" else 0.11) * kick
        lift += 0.13 * kick
    elif name == "roll":
        # La cape se plaque pendant le passage sur l'épaule et le dos.
        free = 1.0 - smooth(0.00, 0.095, t) + smooth(0.455, 0.58, t)
        reach *= 0.43 * free
    camber = sign * (0.055 + 0.045 * pulse)
    pitch = reach * lift * (1.0 + sign * 0.08)
    side_bend = reach * (lateral + camber)
    return (
        Quaternion((0, 0, 1), reach * twist)
        @ Quaternion((0, 1, 0), -side_bend)
        @ Quaternion((1, 0, 0), pitch)
    )


def write_rotation(action, name, samples):
    bag = action.layers[0].strips[0].channelbags[0]
    path = f'pose.bones["{name}"].rotation_quaternion'
    for component in range(4):
        curve = bag.fcurves.find(path, index=component)
        if curve is None:
            curve = bag.fcurves.new(path, index=component)
        curve.keyframe_points.clear()
        curve.keyframe_points.add(len(samples))
        curve.keyframe_points.foreach_set("co", [n for f, q in samples for n in (f, q[component])])
        for key in curve.keyframe_points:
            key.interpolation = "LINEAR"
        curve.update()


def appliquer(rig):
    scene = bpy.context.scene
    original = rig.animation_data.action, scene.frame_current, scene.frame_subframe
    bones = rig.pose.bones
    keys = [k for chain in CHAINS.values() for k in chain]
    joint_frames = {}
    for k in keys:
        bone = bones[k].bone
        joint_frames[k] = (
            bone.parent.matrix_local.to_quaternion().inverted() @ bone.matrix_local.to_quaternion()
        )
    fps = scene.render.fps / scene.render.fps_base
    try:
        for name in ACTIONS:
            action = bpy.data.actions[name]
            rig.animation_data.action = action
            last = round(action.frame_range[1])
            # À 50 Hz, les ondulations du vent restent éditables dans le .blend.
            # Conserver aussi les images de l'action d'origine (contact de roulade compris).
            frames = set(range(0, last + 1, 2)) | {last}
            bag = action.layers[0].strips[0].channelbags[0]
            for key in keys:
                curve = bag.fcurves.find(f'pose.bones["{key}"].rotation_quaternion', index=0)
                frames.update(round(p.co.x, 5) for p in curve.keyframe_points)
            samples = {k: [] for k in keys}
            for frame in sorted(frames):
                scene.frame_set(int(frame), subframe=frame % 1.0)
                chest = bones["Chest"]
                chest_turn = (chest.matrix @ chest.bone.matrix_local.inverted()).to_quaternion()
                for side, chain in CHAINS.items():
                    parent = chest.matrix.to_quaternion()
                    for stage, key in enumerate(chain):
                        # Orienter le segment dans le thorax animé, puis retrouver son
                        # canal local par rapport à l'orientation corrigée de son parent.
                        target = (
                            chest_turn
                            @ bend(name, frame / fps, stage, side)
                            @ chest_turn.inverted()
                            @ bones[key].matrix.to_quaternion()
                        )
                        local = (joint_frames[key].inverted() @ parent.inverted() @ target).normalized()
                        if samples[key]:
                            local.make_compatible(samples[key][-1][1])
                        samples[key].append((frame, local))
                        parent = target
            for key in keys:
                write_rotation(action, key, samples[key])
    finally:
        rig.animation_data.action = original[0]
        scene.frame_set(original[1], subframe=original[2])


def verifier_repos(rig):
    """Au repos, mesurer les trois rangs du tissu dans le repère mobile du thorax."""
    import numpy as np

    scene = bpy.context.scene
    original = rig.animation_data.action, scene.frame_current, scene.frame_subframe
    cloth = next(o for o in rig.children if o.name == "Carmine_Cape")
    rest = np.array([v.co[:] for v in cloth.data.vertices])
    z = rest[:, 2]
    rows = ((z > 1.37) & (z < 1.455), abs(z - 1.185) < 0.055, z < z.min() + 0.045)
    bands = [np.flatnonzero(row & (rest[:, 0] * side > 0.01)) for side in (1, -1) for row in rows]
    assert all(len(band) for band in bands), "Rangs de mesure absents"
    graph = bpy.context.evaluated_depsgraph_get()
    vertices = np.empty((len(rest), 3), np.float32)
    cloth_centers, directions = [], []
    try:
        rig.animation_data.action = bpy.data.actions["idle"]
        for frame in range(1 + round(rig.animation_data.action.frame_range[1])):
            scene.frame_set(frame)
            chest = rig.pose.bones["Chest"]
            transform = np.asarray((chest.matrix @ chest.bone.matrix_local.inverted()).inverted())
            evaluated = cloth.evaluated_get(graph)
            evaluated.data.vertices.foreach_get("co", vertices.ravel())
            local = np.asarray(evaluated.matrix_local)  # tissu vers l'armature
            positions = vertices @ local[:3, :3].T + local[:3, 3]
            positions = positions @ transform[:3, :3].T + transform[:3, 3]
            cloth_centers.append([positions[band].mean(axis=0) for band in bands])
            directions.append(
                [
                    np.dot(transform[1, :3], rig.pose.bones[k].tail - rig.pose.bones[k].head)
                    for chain in CHAINS.values()
                    for k in chain
                ]
            )
    finally:
        rig.animation_data.action = original[0]
        scene.frame_set(original[1], subframe=original[2])
    ranges = np.ptp(cloth_centers, axis=0)
    assert ranges[2, 0] > 0.14 and ranges[2, 2] > 0.07, "Brise trop faible à l'ourlet"
    assert np.all(ranges[2] > ranges[1]) and np.all(ranges[1] > ranges[0]), "Onde interrompue"
    assert abs(np.array(cloth_centers[-1]) - cloth_centers[0]).max() < 0.0002, "Boucle du vent ouverte"
    return {
        "debattements_xyz_m": ranges.round(4).tolist(),
        "cretes_des_segments_images": np.argmax(directions, axis=0).tolist(),
    }


if __name__ == "__main__":
    rig = next(obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE")
    print(verifier_repos(rig))
