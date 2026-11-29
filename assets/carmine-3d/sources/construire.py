"""Blender 4.5 LTS --background --python-exit-code 1 --python construire.py.
Le fichier de travail et le modèle de jeu sont écrits à côté du répertoire sources.
"""
import sys
from pathlib import Path
import bpy
from mathutils import Vector

source = Path(__file__).resolve().parent
sys.path.insert(0, str(source))
import anatomie
import habit
import animation


class Atelier:
    def __init__(self, rig):
        self.rig = rig

    def bind(self, obj, bone):
        return animation.bind_mesh(obj, self.rig, bone)

    def weight(self, obj, weights):
        return animation.bind_mesh(obj, self.rig, weights)

    def skin(self, obj, bones=None):
        return animation.auto_skin(obj, self.rig, bones)


def prise_de_vue():
    scene = bpy.context.scene
    camera = bpy.data.cameras.new("Portrait orthographique")
    obj = bpy.data.objects.new("Caméra de travail", camera)
    scene.collection.objects.link(obj)
    obj.location = (2.5, -4, 2.25)
    obj.rotation_euler = (Vector((0, 0, .9)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    camera.type = 'ORTHO'
    camera.ortho_scale = 2.15
    scene.camera = obj
    for name, position, power, size in [
        ("Jour", (-2.8,-3.4,4.4), 470, 3.2),
        ("Rebond", (3,-1,2.3), 180, 3.5),
        ("Liseré", (1.3,2.5,3), 330, 2.5)
    ]:
        lamp = bpy.data.lights.new(name, 'AREA')
        lamp.energy, lamp.shape, lamp.size = power, 'DISK', size
        light = bpy.data.objects.new(name, lamp)
        scene.collection.objects.link(light)
        light.location = position
        light.rotation_euler = (Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
    scene.unit_settings.system = 'METRIC'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_distance = 3.2
                area.spaces.active.region_3d.view_location = (0, 0, .95)
                area.spaces.active.region_3d.view_rotation = obj.rotation_euler.to_quaternion()
                area.spaces.active.shading.color_type = 'MATERIAL'


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    rig = animation.make_rig()
    atelier = Atelier(rig)
    anatomie.build(atelier)
    habit.build(atelier)
    actions = animation.make_actions(rig)
    print("Prises", sorted(actions))
    if hasattr(animation, "verify_rig"):
        print("Contrôle", animation.verify_rig(rig, actions))
    bpy.context.scene.frame_set(1)
    prise_de_vue()
    bpy.ops.file.pack_all()
    cible = source.parent
    # En ouvrant le .blend, la tenue au repos porte son épée. Les variantes
    # restent présentes dans les données et sont toutes exportées dans le GLB.
    reserve = [o for o in bpy.context.scene.objects if o.get('carmine_accessory') in {'bow','arrow'}]
    for obj in reserve:
        obj.hide_set(True)
        obj.hide_render = True
    bpy.ops.wm.save_as_mainfile(filepath=str(cible/'Carmine.blend'), compress=True)
    for obj in reserve:
        obj.hide_set(False)
        obj.hide_render = False
    bpy.ops.object.select_all(action='DESELECT')
    for obj in bpy.context.scene.objects:
        if obj.type in {'ARMATURE','MESH'} and not obj.hide_render:
            obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(cible/'Carmine.glb'), export_format='GLB',
        use_selection=True, export_extras=True, export_animations=True, export_animation_mode='ACTIONS',
        export_skins=True, export_force_sampling=False, export_optimize_animation_size=True,
        export_cameras=False, export_lights=False)
    print("Export", cible/'Carmine.glb')


if __name__ == '__main__':
    build()
