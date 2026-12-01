"""Construit trois morphologies animées à partir de la base RPG validée."""

from math import copysign
from pathlib import Path
import sys

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

from construire_base_rpg import HEIGHT, animation, create_scene, skeleton
from construire import collection, create_rig

STEM = 'Aldoria_Corps_RPG_Animes'
# Les profils de largeur se succèdent des chevilles au crâne.
SECTIONS = (.0, .35, .59, .83, .905, .99, 1.13, 1.22, 1.38, 1.44, 1.70)
MORPHOLOGIES = (
    ('Homme', 1.75, -1.96, (1.03, 1.06, 1.05, .98, .97, 1.05, 1.10, 1.12, 1.12, 1.0, 1.0)),
    ('Femme', 1.65, 0, (.92, .96, 1.01, 1.09, 1.10, .90, .95, .91, .91, .96, .98)),
    ('Carmine', 1.70, 1.96, None),
)


def reshape(position, profile):
    x, y, z = position
    for (low, high), (start, end) in zip(zip(SECTIONS, SECTIONS[1:]), zip(profile, profile[1:])):
        if z <= high:
            weight = max(0, (z-low)/(high-low))
            width = start+(end-start)*weight
            return Vector((x+copysign(min(.19, abs(x)), x)*(width-1), y, z))
    return Vector((x*profile[-1], y, z))


def create_variant(scene, neutral_body, neutral_guides, widgets, name, height, x, profile):
    group = collection(f'{name} • {height:.2f} m')
    specs = {bone: (parent, reshape(head, profile), reshape(tail, profile), layer, deform, roll)
             for bone, (parent, head, tail, layer, deform, roll) in skeleton().items()}
    rig = create_rig(group, (name, height, x), specs, widgets)
    body = neutral_body.copy()
    body.data = neutral_body.data.copy()
    body.name = f'Corps blanc • {name}'
    group.objects.link(body)
    body.parent = rig
    for vertex in body.data.vertices:
        vertex.co = reshape(vertex.co, profile)
    body.data.update()
    body.modifiers[0].object = rig
    guide_group = bpy.data.collections.new(f'Repères de coupe • {name}')
    group.children.link(guide_group)
    guide_group.hide_render = True
    for original in neutral_guides.objects:
        guide = original.copy()
        guide.data = original.data.copy()
        guide.parent = rig
        guide_group.objects.link(guide)
        for point in guide.data.splines[0].points:
            point.co = (*reshape(point.co.xyz, profile), 1)
    bpy.context.view_layer.layer_collection.children[group.name].children[guide_group.name].hide_viewport = True

    # Les prises travaillent à la même échelle interne. La stature est portée par l’armature.
    rig.scale = (height/HEIGHT,) * 3
    if name == 'Femme':
        rig['aisance_sprint_deg'] = 3.5
    animation(scene, rig, markers=False)
    for strip in rig.animation_data.nla_tracks[0].strips:
        strip.action.name = f'{name} • {strip.name}'
    rig.hide_set(True)
    return rig, body


def main():
    scene, neutral, neutral_body, widgets = create_scene()
    scene.name = 'Aldoria • Trois corps animés'
    neutral_guides = bpy.data.collections['Repères de coupe']
    for name, height, x, profile in MORPHOLOGIES:
        if profile:
            create_variant(scene, neutral_body, neutral_guides, widgets, name, height, x, profile)
        else:
            neutral.name = 'Rig_Carmine'
            neutral_body.name = 'Corps blanc • Carmine'
            neutral_body.users_collection[0].name = 'Carmine • 1,70 m'
            neutral.location.x = x
            for strip in neutral.animation_data.nla_tracks[0].strips:
                strip.action.name = f'{name} • {strip.name}'

    stage = bpy.data.collections['Planche de présentation']
    labels = {'Titre': 'ALDORIA / TROIS CORPS ANIMÉS',
              'Information': 'FORMES ET STATURES',
              'Légende': 'MARCHE / SPRINT / SALUT'}
    labels.update({name: f'{name.upper()} / {height:.2f} m'.replace('.', ',')
                   for name, height, *_ in MORPHOLOGIES})
    for obj in stage.objects:
        if obj.name in labels:
            obj.data.body = labels[obj.name]
            obj.hide_render = False
        if obj.name in ('Trait du titre', 'Trait inférieur', 'Ligne 0'):
            obj.hide_render = False
    scene.camera.data.ortho_scale = 6.27
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                view = area.spaces.active.region_3d
                view.view_distance = 7.15
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = neutral_body
    bpy.data.texts['Base humanoïde RPG'].write('Trois corps en parallèle. Le salut s’ouvre à l’image 133.\n')
    scene.frame_set(0)
    scene.render.filepath = '//'+STEM+'.jpg'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(STEM+'.blend')), compress=True)

    scene.frame_set(159)
    scene.render.filepath = str(HERE/(STEM+'.jpg'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
