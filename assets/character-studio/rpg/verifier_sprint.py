"""Contrôle les intersections de la veste et les appuis du sprint."""

import bpy
from mathutils.bvhtree import BVHTree


def surface(obj, graph):
    mesh = obj.evaluated_get(graph).data
    return BVHTree.FromPolygons(
        [vertex.co for vertex in mesh.vertices],
        [tuple(face.vertices) for face in mesh.polygons],
        all_triangles=True,
    )


def verifier(nom, preserve_volume):
    corps = bpy.data.objects[f"Corps blanc • {nom}"]
    chemise = bpy.data.objects[f"Chemise manches longues • {nom}"]
    pantalon = bpy.data.objects[f"Pantalon de lin • {nom}"]
    veste = bpy.data.objects[f"Pourpoint de cuir • {nom}"]
    rig = corps.parent
    scene = bpy.context.scene
    modes = [obj.modifiers[0] for obj in (corps, chemise, pantalon, veste)]
    masques = [modifier for modifier in corps.modifiers if modifier.type == "NODES"]
    anciens_modes = [modifier.use_deform_preserve_volume for modifier in modes]
    anciens_masques = [modifier.show_viewport for modifier in masques]
    try:
        for modifier in modes:
            modifier.use_deform_preserve_volume = preserve_volume
        # Le corps entier est testé, même là où la chemise ou le pantalon peut le masquer.
        for modifier in masques:
            modifier.show_viewport = False

        bande = rig.animation_data.nla_tracks[0].strips["Course"]
        appuis_max = genoux_max = 0.0
        fin = int((bande.action_frame_end - bande.action_frame_start) * 4)
        for sample in range(fin + 1):
            frame = bande.frame_start + sample / 4
            scene.frame_set(int(frame), subframe=frame - int(frame))
            graph = bpy.context.evaluated_depsgraph_get()
            enveloppe = surface(veste, graph)
            for autre in (corps, chemise, pantalon):
                assert not enveloppe.overlap(surface(autre, graph)), (nom, frame, autre.name)

            os = rig.pose.bones
            appuis = (os["Foot.L"].head.x - os["Foot.R"].head.x) * rig.scale.x
            genoux = (os["Shin.L"].head.x - os["Shin.R"].head.x) * rig.scale.x
            appuis_max = max(appuis_max, appuis)
            genoux_max = max(genoux_max, genoux)
        if nom == "Homme":
            assert .16 <= appuis_max <= .18, appuis_max
            assert .23 <= genoux_max <= .26, genoux_max
        mode = "Blender" if preserve_volume else "déformation linéaire Web"
        print(f"{nom} · {mode} · {fin + 1} poses sans croisement avec la veste · appuis {appuis_max:.3f} m · genoux {genoux_max:.3f} m")
    finally:
        for modifier, old in zip(modes, anciens_modes, strict=True):
            modifier.use_deform_preserve_volume = old
        for modifier, old in zip(masques, anciens_masques, strict=True):
            modifier.show_viewport = old


for personnage in ("Homme", "Carmine", "Femme"):
    for volume in (False, True):
        verifier(personnage, volume)
