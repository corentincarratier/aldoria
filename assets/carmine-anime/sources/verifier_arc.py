"""Contrôle des trois ports sur les volumes déformés dans Blender."""

import json

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree


def points(obj, graph):
    ev = obj.evaluated_get(graph)
    data = np.empty((len(ev.data.vertices), 3), dtype=np.float32)
    ev.data.vertices.foreach_get("co", data.ravel())
    return data


def vertex_set(obj, names):
    ids = {g.index for g in obj.vertex_groups if g.name in names}
    return {v.index for v in obj.data.vertices if any(g.group in ids and g.weight > 0.15 for g in v.groups)}


def surface_gap(tree, vertices, polygons, hilt, hilt_vertices):
    if tree.overlap(hilt):
        return 0.0
    return min(
        min(hilt.find_nearest(vertices[i])[3] for face in polygons for i in face),
        min(tree.find_nearest(point)[3] for point in hilt_vertices),
    )


def finger_faces(mesh, groups):
    vertices = vertex_set(mesh, groups)
    return [p.vertices[:] for p in mesh.data.polygons if all(i in vertices for i in p.vertices)]


def audit(rig):
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    objs = {o.name: o for o in rig.children if o.type == "MESH"}
    wood = objs["Carmine_Bow"]
    skin = next(o for o in objs.values() if o.name.startswith("Peau"))
    digits = ("Thumb", "Index", "Middle", "Ring", "Pinky")
    held = vertex_set(skin, {"Hand.L"} | {f"{digit}{j}.L" for digit in digits for j in (1, 2, 3)})
    free = vertex_set(skin, {"Hand.R"} | {f"{digit}{j}.R" for digit in digits for j in (1, 2, 3)})
    unheld = [p.vertices[:] for p in skin.data.polygons if not any(i in held for i in p.vertices)]
    free_faces = [p.vertices[:] for p in skin.data.polygons if all(i in free for i in p.vertices)]
    string_faces = [
        p.vertices[:]
        for p in wood.data.polygons
        if "corde" in wood.data.materials[p.material_index].name.lower()
    ]
    assert string_faces
    shaft = []
    for p in wood.data.polygons:
        v = p.center - rig.data.bones["Bow"].head_local
        if abs(v.z) < 0.115 and abs(v.y) < 0.021 and abs(v.x) < 0.025:
            shaft.append(p.vertices[:])
    assert shaft
    shaft_indices = sorted({i for face in shaft for i in face})
    pads = [finger_faces(skin, {f + "3.L"}) for f in digits]
    fingers = [finger_faces(skin, {f + str(i) + ".L" for i in (1, 2, 3)}) for f in digits]
    scene_objects = [o for o in objs.values() if not o.get("carmine_accessory") and o != skin]
    saved = rig.animation_data.action, scene.frame_current, scene.frame_subframe
    controlled = {
        b.name
        for b in rig.data.bones
        if b.name.split(".")[0]
        in (
            "Root",
            "Hips",
            "Spine",
            "Chest",
            "Head",
            "Neck",
            "Thigh",
            "Shin",
            "Foot",
            "Toe",
            "CapeTop",
            "CapeMid",
            "CapeHem",
        )
    }
    bearings = rig.pose.bones
    report = {}
    try:
        for name in ("idle", "walk", "run"):
            source = bpy.data.actions[name]
            action = bpy.data.actions[name + "_bow"]
            assert tuple(action.frame_range) == tuple(source.frame_range)
            last = round(action.frame_range[1])
            rig.animation_data.action = source
            reference = []
            for f in range(last + 1):
                scene.frame_set(f)
                reference.append(np.asarray([np.asarray(bearings[k].matrix) for k in sorted(controlled)]))
            rig.animation_data.action = action
            lengths, inset, lift, gap, contact, straight = [], [], [], [], [], []
            cord_to_hand, cord_to_coat, grip_contact = [], [], []
            collisions = {}
            max_body = 0.0
            for f in range(last + 1):
                scene.frame_set(f)
                hand = bearings["Hand.L"]
                ch = bearings["Chest"]
                thorax = (ch.matrix @ ch.bone.matrix_local.inverted()).inverted()
                center = thorax @ bearings["Bow"].head
                nock = thorax @ bearings["BowString"].head
                upper = thorax @ bearings["BowTop"].head
                lower = thorax @ bearings["BowBottom"].head
                inset.append(center.x - nock.x)
                lift.append(nock.z - center.z)
                lengths.append((upper - lower).length)
                gap.append((nock - (upper + lower) / 2).length)
                delta = hand.matrix @ hand.bone.matrix_local.inverted()
                mcp = delta @ rig.data.bones["Middle1.L"].head_local
                straight.append((mcp - hand.head).angle(hand.head - bearings["Forearm.L"].head))
                data = points(wood, graph)
                bow_tree = BVHTree.FromObject(wood, graph)
                hilt = BVHTree.FromPolygons(data, shaft)
                hand_data = points(skin, graph)
                hilt_vertices = data[shaft_indices]
                for surfaces, log in ((pads, contact), (fingers, grip_contact)):
                    log.append(
                        [
                            surface_gap(
                                BVHTree.FromPolygons(hand_data, faces), hand_data, faces, hilt, hilt_vertices
                            )
                            for faces in surfaces
                        ]
                    )
                full_skin = BVHTree.FromObject(skin, graph)
                cord = BVHTree.FromPolygons(data, string_faces)
                if cord.overlap(full_skin):
                    collisions.setdefault("corde/peau", []).append(f)
                cord_center = bearings["BowString"].head
                cord_to_hand.append(float(full_skin.find_nearest(cord_center)[3]))
                cord_to_coat.append(
                    float(BVHTree.FromObject(objs["Carmine_Tunique"], graph).find_nearest(cord_center)[3])
                )
                obstacle = BVHTree.FromPolygons(hand_data, unheld)
                if bow_tree.overlap(obstacle):
                    collisions.setdefault("peau hors main porteuse", []).append(f)
                arm = BVHTree.FromPolygons(hand_data, free_faces)
                cape = BVHTree.FromObject(objs["Carmine_Cape"], graph)
                for obj in scene_objects:
                    other = BVHTree.FromObject(obj, graph)
                    if bow_tree.overlap(other):
                        collisions.setdefault(obj.name, []).append(f)
                    if obj.name.startswith(
                        ("Carmine_Manche", "Carmine_Brassard", "Carmine_Empiècement", "Carmine_Epaulière")
                    ) and cape.overlap(other):
                        collisions.setdefault("cape/" + obj.name, []).append(f)
                    if obj.name == "Carmine_Tunique" and arm.overlap(other):
                        collisions.setdefault("main libre/tunique", []).append(f)
                current = np.asarray([np.asarray(bearings[k].matrix) for k in sorted(controlled)])
                max_body = max(max_body, float(np.max(abs(current - reference[f]))))
                root = bearings["Root"].head
                if f in (0, last):
                    relative = np.array([b.head - root for b in bearings])
                    if f == 0:
                        first = relative
                    else:
                        loop = float(np.linalg.norm(relative - first, axis=1).max())
                assert (
                    bearings["Bow"].scale.x > 0.999
                    and bearings["Sword"].scale.x < 0.0001
                    and bearings["Arrow"].scale.x < 0.0001
                )
            report[action.name] = {
                "images": last + 1,
                "corde_dedans_m": [round(min(inset), 4), round(max(inset), 4)],
                "corde_plus_haute_m": [round(min(lift), 4), round(max(lift), 4)],
                "centre_corde_peau_min_m": round(min(cord_to_hand), 4),
                "centre_corde_tunique_min_m": round(min(cord_to_coat), 4),
                "longueur_corde_m": [round(min(lengths), 4), round(max(lengths), 4)],
                "encoche_sur_corde_m": round(max(gap), 7),
                "main_avantbras_deg": round(float(np.rad2deg(max(straight))), 4),
                "derive_corps_cape": round(max_body, 7),
                "boucle_m": round(loop, 6),
                "ecart_cinq_doigts_cuir_m": round(float(np.max(grip_contact)), 4),
                "ecart_pulpes_cuir_m": round(float(np.max(contact)), 4),
                "distance_cuir_par_doigt_m": dict(zip(digits, np.round(np.max(grip_contact, axis=0), 4))),
                "croisements": collisions,
            }
    finally:
        rig.animation_data.action = saved[0]
        scene.frame_set(saved[1], subframe=saved[2])
    return report


if __name__ == "__main__":
    rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    result = audit(rig)
    print(json.dumps(result, ensure_ascii=False), flush=True)
    for action, mesure in result.items():
        assert not mesure["croisements"], (action, mesure["croisements"])
        assert mesure["boucle_m"] < 0.0001 and mesure["derive_corps_cape"] < 0.00001
        assert mesure["corde_plus_haute_m"][0] > 0.017 and mesure["corde_dedans_m"][0] > 0.08
        assert mesure["main_avantbras_deg"] < 2
        # L’auriculaire accompagne le bord inférieur sans serrer. Les quatre
        # doigts qui tiennent la poignée doivent rester au contact du cuir.
        distances = mesure["distance_cuir_par_doigt_m"]
        assert max(distances[d] for d in ("Thumb", "Index", "Middle", "Ring")) < 0.004
        assert distances["Pinky"] < 0.010 and mesure["ecart_pulpes_cuir_m"] < 0.012
        assert mesure["encoche_sur_corde_m"] < 0.0001
