"""Exporte les trois mannequins et leur garde-robe depuis Garde-robe.blend."""

import math
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
scene = bpy.context.scene


def decouper_peau(corps):
    mesh = corps.data
    chemise = mesh.attributes["couvert_chemise"].data
    pantalon = mesh.attributes["couvert_pantalon"].data
    indices = {(False, False): 0}
    for key, name in (
        ((True, False), "Peau_Chemise"),
        ((False, True), "Peau_Pantalon"),
        ((True, True), "Peau_Commune"),
    ):
        material = mesh.materials[0].copy()
        material.name = name
        indices[key] = len(mesh.materials)
        mesh.materials.append(material)
    for face, haut, bas in zip(mesh.polygons, chemise, pantalon, strict=True):
        face.material_index = indices[haut.value, bas.value]
    for modifier in list(corps.modifiers):
        if modifier.type == "NODES":
            corps.modifiers.remove(modifier)


def prises_separees(rig):
    tracks = rig.animation_data.nla_tracks
    original = tracks[0]
    clips = [(strip.name, strip.action, strip.action_slot) for strip in original.strips]
    tracks.remove(original)
    for name, action, slot in clips:
        track = tracks.new()
        track.name = name
        strip = track.strips.new(name, 0, action)
        strip.action_slot = slot


def exporter(nom):
    corps = bpy.data.objects[f"Corps blanc • {nom}"]
    pieces = (
        (corps, "Corps"),
        (bpy.data.objects[f"Chemise manches longues • {nom}"], "Chemise"),
        (bpy.data.objects[f"Pantalon de lin • {nom}"], "Pantalon"),
        (bpy.data.objects[f"Pourpoint de cuir • {nom}"], "Veste"),
    )
    rig = corps.parent
    rig.location.x = 0
    decouper_peau(corps)
    prises_separees(rig)
    scene.frame_set(-1)

    bpy.ops.object.select_all(action="DESELECT")
    rig.hide_set(False)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    for obj, nom_web in pieces:
        obj.name = nom_web
        obj.select_set(True)
        assert not any(face.use_smooth for face in obj.data.polygons), obj.name
        assert all(math.isclose(sum(g.weight for g in v.groups), 1, abs_tol=1e-5)
                   for v in obj.data.vertices if v.groups), obj.name

    try:
        bpy.ops.export_scene.gltf(
            filepath=str(HERE / f"{nom.lower()}.glb"),
            use_selection=True,
            export_apply=True,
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
