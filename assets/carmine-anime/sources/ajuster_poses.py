"""Adapte au nouvel habit la garde de la cape et le sol de la roulade."""

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def write_locations(action, name, samples, components=range(3)):
    bag = action.layers[0].strips[0].channelbags[0]
    path = f'pose.bones["{name}"].location'
    for component in components:
        curve = bag.fcurves.find(path, index=component)
        values = [(f, p[component]) for f, p in samples]
        if max(v for _, v in values) - min(v for _, v in values) < 1e-7:
            values = values[:1]
        if curve is None:
            curve = bag.fcurves.new(path, index=component)
        curve.keyframe_points.clear()
        curve.keyframe_points.add(len(values))
        curve.keyframe_points.foreach_set("co", [n for pair in values for n in pair])
        for point in curve.keyframe_points:
            point.interpolation = "LINEAR"
        curve.update()


def coordinates(obj, dep):
    evaluated = obj.evaluated_get(dep)
    result = np.empty((len(evaluated.data.vertices), 3), np.float32)
    evaluated.data.vertices.foreach_get("co", result.ravel())
    # Les maillages passent tous dans le repère du rig pendant la confection.
    m = np.asarray(evaluated.matrix_local)
    return result @ m[:3, :3].T + m[:3, 3]


class Back:
    def __init__(self, rig):
        self.rig = rig
        self.dep = bpy.context.evaluated_depsgraph_get()
        self.fabric = bpy.data.objects["Carmine_Cape"]
        names = (
            "Carmine_Tunique",
            "Carmine_Baudrier",
            "Carmine_Epaulière",
            "Carmine_Empiècement.L",
            "Carmine_Empiècement.R",
        )
        self.parts = [o for o in rig.children if o.name in names]
        self.faces = []
        count = 0
        for part in self.parts:
            self.faces.extend(tuple(i + count for i in p.vertices) for p in part.data.polygons)
            count += len(part.data.vertices)
        # Pendant le demi-tour, le bras droit balaie la largeur du pan.
        # Le coude devient temporairement un appui supplémentaire du tissu.
        self.pivot_guards = self.parts + [
            o for o in rig.children if o.name in ("Carmine_Manche.R", "Carmine_Brassard.R")
        ]
        self.pivot_faces = self.faces.copy()
        for part in self.pivot_guards[len(self.parts) :]:
            self.pivot_faces.extend(tuple(i + count for i in p.vertices) for p in part.data.polygons)
            count += len(part.data.vertices)
        groups = {g.index: g.name for g in self.fabric.vertex_groups}
        weights = np.array(
            [
                sum(g.weight for g in v.groups if groups[g.group].startswith("Cape"))
                for v in self.fabric.data.vertices
            ]
        )
        self.indices = np.flatnonzero(weights > 0.1)
        self.edges = np.array(
            [
                tuple(edge.vertices)
                for edge in self.fabric.data.edges
                if all(weights[i] > 0.05 for i in edge.vertices)
            ]
        )
        self.weights = np.concatenate((weights[self.indices], weights[self.edges].mean(axis=1)))
        self.top = ("CapeTop.L", "CapeTop.R")
        self.directions = {
            k: rig.data.bones[k].matrix_local.to_quaternion().inverted() @ Vector((0, 1, 0)) for k in self.top
        }

    def clearance(self, guard_elbow=False):
        chest = self.rig.pose.bones["Chest"]
        matrix = np.asarray((chest.matrix @ chest.bone.matrix_local.inverted()).inverted())

        def local(obj):
            return coordinates(obj, self.dep) @ matrix[:3, :3].T + matrix[:3, 3]

        parts, faces = (self.pivot_guards, self.pivot_faces) if guard_elbow else (self.parts, self.faces)
        armor = BVHTree.FromPolygons(np.concatenate([local(o) for o in parts]), faces)
        # Mesurer la surface postérieure dans le thorax articulé. Un point
        # cousu au col a un poids libre nul et conserve sa position exacte.
        cloth = local(self.fabric)
        loose = np.concatenate((cloth[self.indices], cloth[self.edges].mean(axis=1)))
        # Au coude, cette garde inclut le déplacement supplémentaire que
        # produisent les deux clés directionnelles et les plis en rafale.
        margin = 0.023 if guard_elbow else 0.007
        required = 0.0
        for p, w in zip(loose, self.weights):
            hit = armor.ray_cast((p[0], 0.65, p[2]), (0, -1, 0), 1.30)[0]
            if hit is not None:
                required = max(required, (hit.y + margin - p[1]) / w)
        return float(required)

    def fit(self, action):
        self.rig.animation_data.action = action
        last = int(action.frame_range[1])
        stride = 1 if action.name in ("roll", "turn") else 2
        frames = sorted({*range(0, last + 1, stride), last})
        offsets = []
        baseline = {k: [] for k in self.top}
        for f in frames:
            bpy.context.scene.frame_set(f)
            guard_elbow = action.name == "turn" and 0.51 <= f / bpy.context.scene.render.fps <= 1.04
            offsets.append(self.clearance(guard_elbow))
            for key in self.top:
                baseline[key].append(self.rig.pose.bones[key].location.copy())
        if max(offsets) < 0.0001:
            return
        # Étaler un contact ponctuel sur ses voisins pour que l'épaule entre
        # progressivement dans le pli sans créer un coup de cape.
        envelope = [
            max(
                0.0,
                max(
                    offsets[j] - 0.007 * abs(f - frames[j])
                    for j in range(max(0, i - 14), min(len(frames), i + 15))
                ),
            )
            for i, f in enumerate(frames)
        ]
        for key in self.top:
            samples = [(f, p + d * self.directions[key]) for f, p, d in zip(frames, baseline[key], envelope)]
            write_locations(action, key, samples)


def ground(rig, meshes):
    dep = bpy.context.evaluated_depsgraph_get()
    root = rig.pose.bones["Root"]
    up = root.bone.matrix_local.to_quaternion().inverted() @ Vector((0, 0, 1))
    components = [i for i in range(3) if abs(up[i]) > 0.0001]
    boots = [obj for obj in meshes if obj.name.startswith("Carmine_Botte.")]
    rig.animation_data.action = bpy.data.actions["idle"]
    bpy.context.scene.frame_set(0)

    def floor(objects):
        return min(float(coordinates(obj, dep)[:, 2].min()) for obj in objects)

    neutral = floor(boots)
    for name in ("idle", "walk", "run", "turn", "roll", "sword", "bow", "cape"):
        action = bpy.data.actions[name]
        rig.animation_data.action = action
        samples = []
        for frame in range(1 + int(action.frame_range[1])):
            bpy.context.scene.frame_set(frame)
            if name == "roll":
                # Le témoin tourne sur la manche, le dos et les bottes.
                dz = 0.0015 - floor(meshes)
            else:
                # Reporter l'épaisseur réelle de la semelle. Les envolées
                # gardent leur hauteur au-dessus du port debout.
                dz = 0.0015 - min(neutral, floor(boots))
            samples.append((frame, root.location.copy() + dz * up))
        write_locations(action, "Root", samples, components)


def appliquer(rig):
    action = rig.animation_data.action
    scene = bpy.context.scene
    frame, subframe = scene.frame_current, scene.frame_subframe
    back = Back(rig)
    for name in ("idle", "walk", "run", "turn", "roll", "sword", "bow", "cape"):
        back.fit(bpy.data.actions[name])
    meshes = [o for o in rig.children if o.type == "MESH" and not o.get("carmine_accessory")]
    ground(rig, meshes)
    rig.animation_data.action = action
    scene.frame_set(frame, subframe=subframe)
