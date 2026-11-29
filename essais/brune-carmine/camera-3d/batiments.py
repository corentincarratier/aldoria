"""Exporte les deux décors Blender, regroupés par matériau pour le rendu Web."""
import sys
from pathlib import Path

import bpy

# Les shaders procéduraux Blender ne voyagent pas en glTF. Conserver les
# couleurs de référence de chaque famille de bois, d'ardoise et de tuile.
for material in bpy.data.materials:
    if not material.use_nodes:
        continue
    principled = next(node for node in material.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    for link in list(principled.inputs["Base Color"].links):
        material.node_tree.links.remove(link)
    principled.inputs["Base Color"].default_value = material.diffuse_color

output = Path(sys.argv[-1])
for filename, scene in zip(("fournil", "halle"), bpy.data.scenes):
    bpy.context.window.scene = scene
    bpy.ops.object.select_all(action="DESELECT")
    # Le soubassement de la halle appartient au terrain peint.
    objects = [obj for obj in scene.objects if obj.type == "MESH"
               and max((obj.matrix_world @ vertex.co).z for vertex in obj.data.vertices) >= .08]
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    # Placer les pivots glTF au même repère que ceux de la scène d'origine.
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.export_scene.gltf(filepath=str(output / (filename + ".glb")), use_selection=True, use_active_scene=True,
                              export_animations=False, export_cameras=False, export_lights=False)
