"""Dans Blender : blender -b Carmine-anime.blend --python-exit-code 1 --python verifier_poses.py."""

import json
from math import degrees
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

ACTIONS = {"idle": 265, "walk": 96, "run": 60, "turn": 248, "roll": 58, "sword": 160, "bow": 126, "cape": 800}
FINGERS = ("Index", "Middle", "Ring", "Pinky")
TORSO = (
    "Carmine_Tunique",
    "Carmine_Baudrier",
    "Carmine_Epaulière",
    "Carmine_Empiècement.L",
    "Carmine_Empiècement.R",
)
SKELETON = (
    "Chest",
    "Neck",
    "Head",
    "UpperArm.L",
    "Forearm.L",
    "UpperArm.R",
    "Forearm.R",
    "Thigh.L",
    "Shin.L",
    "Thigh.R",
    "Shin.R",
)


def positions(obj, depsgraph):
    evaluated = obj.evaluated_get(depsgraph)
    values = np.empty((len(evaluated.data.vertices), 3), dtype=np.float32)
    evaluated.data.vertices.foreach_get("co", values.ravel())
    matrix = np.asarray(evaluated.matrix_world)
    return values @ matrix[:3, :3].T + matrix[:3, 3]


def group_indices(obj, groups):
    ids = {g.index for g in obj.vertex_groups if g.name in groups}
    return [v.index for v in obj.data.vertices if any(g.group in ids and g.weight > 0.10 for g in v.groups)]


def volume_repos(rig, meshes, skin, dep):
    old = rig.data.pose_position
    try:
        rig.data.pose_position = "REST"
        bpy.context.view_layer.update()
        head = positions(skin, dep)[group_indices(skin, {"Head"})]
        # Le contour de peau, sans coiffure, permet la comparaison de proportions.
        cheeks = head[head[:, 2] > 1.55]
        body = np.concatenate([positions(obj, dep) for obj in meshes])
        cape = positions(bpy.data.objects["Carmine_Cape"], dep)
        shoulder = positions(bpy.data.objects["Carmine_Epaulière"], dep)
        return {
            "stature_m": round(np.ptp(body[:, 2]), 4),
            "largeur_cape_m": round(np.ptp(cape[:, 0]), 4),
            "largeur_coque_m": round(np.ptp(shoulder[:, 0]), 4),
            "visage_largeur_m": round(np.ptp(cheeks[:, 0]), 4),
            "visage_profondeur_m": round(np.ptp(cheeks[:, 1]), 4),
        }
    finally:
        rig.data.pose_position = old
        bpy.context.view_layer.update()


def hand_polygons(skin, side):
    groups = {"Hand." + side} | {
        finger + str(i) + "." + side for finger in ("Thumb", *FINGERS) for i in (1, 2, 3)
    }
    hand = set(group_indices(skin, groups))
    return [p.vertices[:] for p in skin.data.polygons if all(i in hand for i in p.vertices)]


def tree(obj, dep):
    # Tous les maillages liés à l'armature ont l'origine du rig.
    return BVHTree.FromObject(obj, dep)


def audit(rig, dense=False):
    dep = bpy.context.evaluated_depsgraph_get()
    scene = bpy.context.scene
    bones = rig.pose.bones
    skin = next(o for o in rig.children if o.name.startswith("Peau"))
    objs = {o.name: o for o in rig.children if o.type == "MESH"}
    meshes = [o for o in objs.values() if not o.get("carmine_accessory")]
    left = hand_polygons(skin, "L")
    face_vertices = set(group_indices(skin, {"Head"}))
    face = [p.vertices[:] for p in skin.data.polygons if all(i in face_vertices for i in p.vertices)]
    eyes = next(o for o in meshes if o.name.startswith("Yeux"))
    face_contacts = []
    fabric = objs["Carmine_Cape"]
    coat = objs["Carmine_Tunique"]
    arrow_mesh = objs["Carmine_Arrow"]
    bow_mesh = objs["Carmine_Bow"]
    cord = group_indices(bow_mesh, {"BowString"})
    sword_mesh = objs["Carmine_Sword"]
    sword_bone = rig.data.bones["Sword"]
    hilt_axis = (sword_bone.tail_local - sword_bone.head_local).normalized()
    hilt_faces = [
        p.vertices[:]
        for p in sword_mesh.data.polygons
        if abs((p.center - sword_bone.head_local).dot(hilt_axis)) < 0.052
        and ((p.center - sword_bone.head_local).cross(hilt_axis)).length < 0.034
    ]
    assert hilt_faces, "Aucune face sur le cuir de la poignée"
    pads = [group_indices(skin, {finger + "3.R"}) for finger in FINGERS]
    assert all(pads), "Peau des quatre doigts manquante"
    visible_grip = []
    wrist_angles = []
    cranial_group = skin.vertex_groups["Head"].index
    skull = [
        v.index
        for v in skin.data.vertices
        if v.co.z > 1.56 and any(g.group == cranial_group and g.weight > 0.9999 for g in v.groups)
    ]
    assert skull, "Aucun sommet rigide au visage"
    rest = np.array([skin.data.vertices[i].co[:] for i in skull])
    skull_error = 0.0
    levels = []
    bow_delta = []
    flight = []
    crossings = {}
    floors = {}
    max_stretch = 0.0
    loops = {}
    collar = objs["Carmine_Col_ivoire_six_attaches"]
    chest_index = collar.vertex_groups["Chest"].index
    seams = [
        v.index
        for v in collar.data.vertices
        if any(g.group == chest_index and g.weight > 0.9999 for g in v.groups)
    ]
    sewn_rest = np.array([collar.data.vertices[i].co[:] for i in seams])
    assert len(rig.data.bones) == 64 and len(seams) >= 6
    seam_error = 0.0
    edge_height = min(p.co.z for p in fabric.data.vertices) + 0.025
    hem = [v.index for v in fabric.data.vertices if v.co.z < edge_height]
    report = volume_repos(rig, meshes, skin, dep)
    prior = rig.animation_data.action, scene.frame_current, scene.frame_subframe
    try:
        for name, last in ACTIONS.items():
            action = bpy.data.actions[name]
            assert tuple(action.frame_range) == (0.0, float(last)), (name, action.frame_range)
            rig.animation_data.action = action
            frames = set(range(0, last + 1, 1 if dense or name in ("run", "roll") else 4))
            frames.update((0, last))
            if name == "bow":
                frames.update(range(23, 100))
            if name == "walk":
                frames.update((72, 75, 78, 81))
            if name == "sword":
                frames.update((60, 96))
            if name == "cape":
                frames.update((616, 650))
            floor = []
            cloth_hits = {}
            free_hand = []
            for frame in sorted(frames):
                scene.frame_set(frame)
                if name not in ("bow", "roll"):
                    forearm = bones["Forearm.R"]
                    palm_axis = bones["Middle1.R"].head - bones["Hand.R"].head
                    wrist_angles.append(degrees((forearm.tail - forearm.head).angle(palm_axis)))
                if name in ("idle", "walk", "run") and frame in (0, last):
                    pose = np.array([tuple(b.head - bones["Root"].head) for b in bones])
                    if frame == 0:
                        initial = pose
                    else:
                        loops[name] = round(float(np.max(np.linalg.norm(pose - initial, axis=1))), 7)
                for key in SKELETON:
                    b = bones[key]
                    max_stretch = max(max_stretch, abs((b.tail - b.head).length / b.bone.length - 1))
                if frame % 8 == 0:
                    head = bones["Head"]
                    transform = np.asarray(rig.matrix_world @ head.matrix @ head.bone.matrix_local.inverted())
                    predicted = rest @ transform[:3, :3].T + transform[:3, 3]
                    skull_error = max(
                        skull_error,
                        float(np.linalg.norm(positions(skin, dep)[skull] - predicted, axis=1).max()),
                    )
                    chest = bones["Chest"]
                    transform = np.asarray(
                        rig.matrix_world @ chest.matrix @ chest.bone.matrix_local.inverted()
                    )
                    predicted = sewn_rest @ transform[:3, :3].T + transform[:3, 3]
                    seam_error = max(
                        seam_error,
                        float(np.linalg.norm(positions(collar, dep)[seams] - predicted, axis=1).max()),
                    )
                if name == "cape" and frame in (616, 650):
                    edge = positions(fabric, dep)[hem] - np.asarray(bones["Root"].head)
                    if frame == 616:
                        settling_start = edge
                    else:
                        settling = float(np.linalg.norm(edge - settling_start, axis=1).mean())
                if dense or name == "roll" or frame % 4 == 0:
                    heights = {o.name: float(positions(o, dep)[:, 2].min()) for o in meshes}
                    surface = min(heights, key=heights.get)
                    floor.append((frame, heights[surface], surface))
                cloak = tree(fabric, dep)
                for key in TORSO:
                    if key not in objs:
                        continue
                    pairs = cloak.overlap(tree(objs[key], dep))
                    if pairs:
                        entry = cloth_hits.setdefault(key, [0, frame, 0])
                        entry[0] += 1
                        if len(pairs) > entry[2]:
                            entry[1:] = [frame, len(pairs)]
                if name in ("idle", "walk", "run", "sword"):
                    fingers = BVHTree.FromPolygons(
                        [v.co for v in skin.evaluated_get(dep).data.vertices], left
                    )
                    if fingers.overlap(tree(coat, dep)):
                        free_hand.append(frame)
                if name in ("sword", "idle") and frame % 4 == 0:
                    sword = bones["Sword"]
                    axis = (sword.tail - sword.head).normalized()
                    centers = [(bones[f + "3.R"].tail - sword.head).dot(axis) for f in FINGERS]
                    levels.extend(a - b for a, b in zip(centers, centers[1:]))
                    hilt = BVHTree.FromPolygons(positions(sword_mesh, dep), hilt_faces)
                    hand_skin = positions(skin, dep)
                    visible_grip.append(
                        max(min(hilt.find_nearest(hand_skin[v])[3] for v in pad) for pad in pads)
                    )
                if name == "bow" and 23 <= frame < 100:
                    face_tree = BVHTree.FromPolygons(positions(skin, dep), face)
                    eye_tree = tree(eyes, dep)
                    for item in (bow_mesh, arrow_mesh):
                        gear = tree(item, dep)
                        if gear.overlap(face_tree) or gear.overlap(eye_tree):
                            face_contacts.append((frame, item.name))
                if name == "bow" and frame in (23, 45, 77, 83):
                    nock = np.asarray(bones["BowString"].head)
                    arrow = np.asarray(bones["Arrow"].head)
                    bow_delta.append(
                        (
                            float(np.linalg.norm(arrow - nock)),
                            float(np.linalg.norm(positions(bow_mesh, dep)[cord] - nock, axis=1).min()),
                            float(np.linalg.norm(positions(arrow_mesh, dep) - arrow, axis=1).min()),
                            max(
                                (bones[f + "3.R"].tail - bones["BowString"].head).length
                                for f in ("Thumb", "Index")
                            ),
                        )
                    )
                    if frame == 83:
                        launch = arrow.copy()
                if name == "bow" and frame == 93:
                    flight.append(float(np.linalg.norm(np.asarray(bones["Arrow"].head) - launch)))
            crossings[name] = {"cape_corps": cloth_hits, "main_gauche_tunique": free_hand}
            if floor:
                low = min(floor, key=lambda point: point[1])
                high = max(floor, key=lambda point: point[1])
                floors[name] = {
                    "minimum": [low[0], round(low[1], 4), low[2]],
                    "maximum": [high[0], round(high[1], 4), high[2]],
                }
    finally:
        rig.animation_data.action = prior[0]
        scene.frame_set(prior[1], subframe=prior[2])
    report.update(
        os=len(bones),
        arc_visage=face_contacts,
        derive_couture_m=round(seam_error, 7),
        retombee_ourlet_m=round(settling, 4),
        derive_visage_m=round(skull_error, 7),
        ecart_cuir_doigts_m=round(max(visible_grip), 4),
        etirement_os_max=round(max_stretch, 7),
        boucles_m=loops,
        sol_m=floors,
        doigts_epee_etagement_m=[round(min(levels), 4), round(max(levels), 4)],
        ecarts_arc_m=np.max(bow_delta, axis=0).round(4).tolist(),
        vol_100ms_m=round(flight[0], 4),
        croisements=crossings,
        angle_max_poignet_epee_deg=round(max(wrist_angles), 2),
    )
    return report


def verifier(report):
    # Un poing retourné place les articulations en arrière du poignet sur l’axe de l’avant-bras.
    assert report["angle_max_poignet_epee_deg"] < 90, report["angle_max_poignet_epee_deg"]
    assert report["etirement_os_max"] < 0.00002
    assert not report["arc_visage"], report["arc_visage"]
    assert report["derive_visage_m"] < 0.0001 and report["derive_couture_m"] < 0.0001
    assert report["retombee_ourlet_m"] > 0.05
    assert report["ecart_cuir_doigts_m"] < 0.015
    assert max(report["boucles_m"].values()) < 0.0001
    assert 0.020 < report["doigts_epee_etagement_m"][0] and report["doigts_epee_etagement_m"][1] < 0.028
    socket, cord, arrow, fingers = report["ecarts_arc_m"]
    assert socket < 0.0001 and cord < 0.012 and arrow < 0.015 and fingers < 0.018
    assert 1.04 < report["vol_100ms_m"] < 1.07
    roll = report["sol_m"]["roll"]
    assert roll["minimum"][1] >= -0.002 and roll["maximum"][1] < 0.006
    assert not any(clip["cape_corps"] for clip in report["croisements"].values()), report["croisements"]
    for name in ("idle", "sword", "bow"):
        assert report["sol_m"][name]["maximum"][1] < 0.003, report["sol_m"][name]
    assert not any(report["croisements"][a]["main_gauche_tunique"] for a in ("idle", "walk", "run", "sword"))


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    rig = next(obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE")
    result = audit(rig, "--dense" in args)
    output = json.dumps(result, ensure_ascii=False, indent=2)
    print(output, flush=True)
    if "--json" in args:
        Path(args[args.index("--json") + 1]).write_text(output + "\n")
    verifier(result)
