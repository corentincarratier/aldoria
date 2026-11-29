"""Blender 4.5 LTS --background --python-exit-code 1 --python construire.py"""

import sys
from pathlib import Path
import bpy

sources = Path(__file__).resolve().parent
sortie = sources.parent
sys.path.insert(0, str(sources))
import costume
import visage
import ajuster_poses
import vent
import prise_main
import mains_arc
import arc_repos


def coordonnees_des_plis(mesh):
    """Godot calcule les tangentes des formes animées à partir des UV du tissu."""
    if not mesh.shape_keys or mesh.uv_layers:
        return
    uv = mesh.uv_layers.new(name="Patron du drap")
    for face in mesh.polygons:
        normal_axis = max(range(3), key=lambda axis: abs(face.normal[axis]))
        u, v = (axis for axis in range(3) if axis != normal_axis)
        for loop_index in face.loop_indices:
            point = mesh.vertices[mesh.loops[loop_index].vertex_index].co
            uv.data[loop_index].uv = (point[u], point[v])


def construire():
    original = sortie.parent / "carmine-3d/Carmine.blend"
    bpy.ops.wm.open_mainfile(filepath=str(original))
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    (rig,) = [o for o in scene.objects if o.type == "ARMATURE"]
    for obj in scene.objects:
        if obj.type == "MESH":
            obj.hide_set(False)
            obj.hide_render = False
    scene.frame_set(0)
    rig.data.pose_position = "REST"
    bpy.context.view_layer.update()
    visage.appliquer(rig)
    costume.appliquer(rig)
    for obj in rig.children:
        if obj.type == "MESH":
            coordonnees_des_plis(obj.data)
    prise_main.appliquer(rig)
    rig.data.pose_position = "POSE"
    bpy.context.view_layer.update()
    vent.appliquer(rig)
    ajuster_poses.appliquer(rig)
    arc_repos.appliquer(rig)
    mains_arc.appliquer(rig)
    # La levée du nouvel arc change le relief de la plaque sous le pli de nuque.
    ouverture = rig.animation_data.action
    ajuster_poses.Back(rig).fit(bpy.data.actions["bow"])
    rig.animation_data.action = ouverture
    # Les prises et leurs pistes NLA proviennent de la scène de confection commune.
    scene.frame_set(0)
    bpy.data.orphans_purge(do_recursive=True)
    reserve = [o for o in scene.objects if o.get("carmine_accessory") in {"bow", "arrow"}]
    for obj in reserve:
        obj.hide_set(True)
        obj.hide_render = True
    bpy.ops.wm.save_as_mainfile(filepath=str(sortie / "Carmine-anime.blend"), compress=True)
    for obj in reserve:
        obj.hide_set(False)
        obj.hide_render = False
    bpy.ops.object.select_all(action="DESELECT")
    for obj in scene.objects:
        if obj.type in {"MESH", "ARMATURE"} and not obj.hide_render:
            obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(
        filepath=str(sortie / "Carmine-anime.glb"),
        export_format="GLB",
        use_selection=True,
        export_extras=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_skins=True,
        export_force_sampling=False,
        export_optimize_animation_size=True,
        export_cameras=False,
        export_lights=False,
    )


if __name__ == "__main__":
    construire()
