"""Blender en arrière-plan, avec ce script. Les sources restent en lecture seule."""
import json
from pathlib import Path
import uuid

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent
WEB = REPO / "essais/environment-studio/modeles"
DATA = json.loads((ROOT / "catalogue-source.json").read_text())
LIBRARY = ROOT / "blender"
FROM_GLTF = {"godot", "village", "finitions-maison", "finitions-pieces"}


def identifier(category):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"aldoria/environment/{category}"))


def bornes(objects):
    points = [obj.matrix_world @ Vector(corner) for obj in objects for corner in obj.bound_box]
    return [min(p[axis] for p in points) for axis in range(3)], [
        max(p[axis] for p in points) for axis in range(3)
    ]


def marquer(collection, asset_id, name, category):
    collection.name = name
    collection.asset_mark()
    collection.asset_data.catalog_id = identifier(category)
    collection.asset_data.description = f"Aldoria · {asset_id}"
    collection.asset_data.author = "Aldoria"
    preview = WEB.parent / "miniatures" / f"{asset_id}.webp"
    if preview.exists():
        with bpy.context.temp_override(id=collection):
            bpy.ops.ed.lib_id_load_custom_preview(filepath=str(preview))


def exporter(records, file):
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / "sources" / f"{file}.blend"))
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.context.scene.unit_settings.scale_length = 1
    original = list(bpy.context.scene.objects)
    collections = list(bpy.data.collections)
    for collection in collections:
        if collection.asset_data:
            collection.asset_clear()
    for asset_id, name, category, _, _, _, selector, *_ in records:
        if selector.startswith("scene:"):
            bpy.context.window.scene = next(scene for scene in bpy.data.scenes if scene.name.startswith(selector[-2:]))
            candidates = {obj for obj in bpy.context.scene.objects if not obj.hide_render}
        elif selector == "fontaine":
            candidates = {obj for col in collections if col.name[:2] in {"01", "02", "03"} for obj in col.all_objects}
        elif file == "kit":
            candidates = {obj for obj in original if obj.name.startswith(selector + " ·")}
        else:
            candidates = {obj for col in collections if col.name[:2] in {"01","02","03","04","05"}
                          and (selector == "*" or col.name.startswith(selector)) for obj in col.all_objects}
        candidates = sorted((obj for obj in candidates if obj.type == "MESH"), key=lambda obj: obj.name)
        assert candidates, (file, selector)
        low, high = bornes(candidates)
        offset = Vector((-(low[0] + high[0]) / 2, -(low[1] + high[1]) / 2, -low[2]))
        collection = bpy.data.collections.new(name)
        marquer(collection, asset_id, name, category)
        bpy.context.scene.collection.children.link(collection)
        copies = []
        for source in candidates:
            obj = source.copy()
            obj.parent = None
            obj.matrix_world = Matrix.Translation(offset) @ source.matrix_world
            collection.objects.link(obj)
            obj.hide_set(False)
            obj.hide_viewport = False
            copies.append(obj)
        bpy.ops.object.select_all(action="DESELECT")
        for obj in copies:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = copies[0]
        bpy.ops.export_scene.gltf(filepath=str(REPO / f"godot/brune-environment/bibliotheque/modeles/{asset_id}.glb"), use_selection=True,
                                  export_format="GLB", export_animations=False,
                                  export_vertex_color="ACTIVE", export_all_vertex_colors=False)
        bpy.context.scene.collection.children.unlink(collection)
    for scene in bpy.data.scenes:
        for col in list(scene.collection.children):
            scene.collection.children.unlink(col)
        for obj in list(scene.collection.objects):
            scene.collection.objects.unlink(obj)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(compress=True, filepath=str(LIBRARY / f"{file}.blend"))


def importer_brune():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.context.scene.unit_settings.system = "METRIC"
    for asset_id, name, category, _, _, source, *_ in DATA["assets"]:
        if source not in FROM_GLTF:
            continue
        before = set(bpy.data.objects)
        path = (WEB if source == "godot" else REPO / "godot/brune-environment/bibliotheque/modeles") / f"{asset_id}.glb"
        bpy.ops.import_scene.gltf(filepath=str(path))
        collection = bpy.data.collections.new(name)
        marquer(collection, asset_id, name, category)
        for obj in set(bpy.data.objects) - before:
            collection.objects.link(obj)
            for other in list(obj.users_collection):
                if other != collection:
                    other.objects.unlink(obj)
    for material_id, name, color, roughness, metallic in DATA["materials"]:
        channels = [int(color[i:i+2],16)/255 for i in (1,3,5)]
        rgb = [(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4) for v in channels]
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.diffuse_color = (*rgb,1)
        shader = mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = mat.diffuse_color
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = metallic
        texture_path = REPO / f"assets/materiaux/brune/{material_id}-brune.png"
        if texture_path.is_file():
            texture = mat.node_tree.nodes.new("ShaderNodeTexImage")
            texture.image = bpy.data.images.load(str(texture_path), check_existing=True)
            mat.node_tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
        mat.asset_mark()
        mat.asset_data.catalog_id = identifier("Matériaux")
        mat.asset_data.description = f"Aldoria · {material_id}"
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(compress=True, filepath=str(LIBRARY / "brune.blend"))


if __name__ == "__main__":
    bpy.context.preferences.filepaths.save_version = 0
    LIBRARY.mkdir(exist_ok=True)
    WEB.mkdir(exist_ok=True, parents=True)
    (LIBRARY / "blender_assets.cats.txt").write_text("VERSION 1\n" + "\n".join(
        f"{identifier(c)}:{c}:{c}" for c in DATA["categories"]) + "\n")
    for file in dict.fromkeys(entry[5] for entry in DATA["assets"] if entry[5] not in FROM_GLTF):
        exporter([entry for entry in DATA["assets"] if entry[5] == file], file)
    importer_brune()
