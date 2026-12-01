"""Exporte les trois mannequins et leur garde-robe depuis Garde-robe.blend."""

import math
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
scene = bpy.context.scene


def decouper_peau(corps):
    mesh = corps.data
    couvertures = [mesh.attributes["couvert_" + nom].data
                   for nom in ("chemise", "pantalon", "chaussures")]
    indices = {(False, False, False): 0}
    for key, name in (
        ((True, False, False), "Peau_Chemise"),
        ((False, True, False), "Peau_Pantalon"),
        ((True, True, False), "Peau_Commune"),
        ((False, False, True), "Peau_Chaussures"),
    ):
        material = mesh.materials[0].copy()
        material.name = name
        indices[key] = len(mesh.materials)
        mesh.materials.append(material)
    for face, *masques in zip(mesh.polygons, *couvertures, strict=True):
        face.material_index = indices[tuple(masque.value for masque in masques)]
    for modifier in list(corps.modifiers):
        if modifier.type == "NODES":
            corps.modifiers.remove(modifier)


def prises_separees(objet_anime):
    tracks = objet_anime.animation_data.nla_tracks
    original = tracks[0]
    clips = [(strip.name, strip.action, strip.action_slot, strip.extrapolation)
             for strip in original.strips]
    tracks.remove(original)
    for name, action, slot, extrapolation in clips:
        track = tracks.new()
        track.name = name
        strip = track.strips.new(name, 0, action)
        strip.action_slot = slot
        strip.extrapolation = extrapolation


def exporter(nom):
    corps = bpy.data.objects[f"Corps blanc • {nom}"]
    veste = bpy.data.objects[f"Pourpoint de cuir • {nom}"]
    pieces = (
        (corps, "Corps"),
        (bpy.data.objects[f"Chemise manches longues • {nom}"], "Chemise"),
        (bpy.data.objects[f"Pantalon de lin • {nom}"], "Pantalon"),
        (veste, "Veste"),
        (bpy.data.objects[f"Bottines de cuir • {nom}"], "Chaussures"),
    )
    rig = corps.parent
    rig.location.x = 0
    decouper_peau(corps)
    prises_separees(rig)
    formes_veste = veste.data.shape_keys
    if formes_veste:
        prises_separees(formes_veste)
    scene.frame_set(-1)

    bpy.ops.object.select_all(action="DESELECT")
    rig.hide_set(False)
    rig.select_set(True)
    for obj, nom_web in pieces:
        obj.name = nom_web
        obj.select_set(True)
        if formes_veste:
            # Fige les diagonales des pièces sans supprimer les formes animées de la veste.
            bpy.context.view_layer.objects.active = obj
            for mod in tuple(obj.modifiers):
                if mod.type == "TRIANGULATE":
                    bpy.ops.object.modifier_move_up(modifier=mod.name)
                    bpy.ops.object.modifier_apply(modifier=mod.name)
        assert not any(face.use_smooth for face in obj.data.polygons), obj.name
        assert all(math.isclose(sum(g.weight for g in v.groups), 1, abs_tol=1e-5)
                   for v in obj.data.vertices if v.groups), obj.name

    bpy.context.view_layer.objects.active = rig
    try:
        bpy.ops.export_scene.gltf(
            filepath=str(HERE / f"{nom.lower()}.glb"),
            use_selection=True,
            export_apply=formes_veste is None,
            # À l’image -1, la piste de pli ne déforme pas la silhouette de repos.
            export_current_frame=formes_veste is not None,
            export_def_bones=True,
            export_force_sampling=True,
            export_animation_mode="NLA_TRACKS",
            export_anim_slide_to_zero=True,
        )
    finally:
        for obj, _ in pieces:
            obj.name += f"_{nom}"
        for material in corps.data.materials:
            if material.name.startswith("Peau_"):
                material.name += f"_{nom}"


for personnage in ("Homme", "Carmine", "Femme"):
    exporter(personnage)
