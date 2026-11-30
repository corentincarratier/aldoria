"""Reprend les corps de confection selon les volumes du Carmine de référence."""

from math import exp, pi, radians
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector

HERE = Path(__file__).resolve().parent
STEM = 'Aldoria_Corps_Stylises_V1'
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent))
from construire import VARIANTS, create_rig, specifications

# La hauteur reste fixe. La nuque descend et le dernier cinquième
# de la silhouette est réservé à la tête.
STATURE = ((0, 0), (.062, .062), (.29, .272), (.52, .483), (.64, .583),
           (.725, .655), (.815, .742), (.851, .771), (.879, .801),
           (.913, .865), (.962, .936), (1, 1))
HEAD_WIDTH = ((.815, 1.04), (.842, 1.13), (.852, 1.53), (.865, 1.96),
              (.880, 2.15), (.902, 1.83), (.928, 1.71), (.950, 1.82),
              (.979, 1.91), (.994, 1.83), (1, 1.62))
SILHOUETTES = {
    # Épaules, volume des jambes, largeur de tête.
    'Homme': (1.055, 1.14, 1.025),
    'Femme': (1.018, 1.09, .985),
    'Carmine': (1.038, 1.11, 1.065),
}
ARM = ('UpperArm', 'Forearm', 'Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Pinky')
LEG = ('Thigh', 'Shin', 'Foot', 'Toe')


def sample(knots, value):
    for (x0, y0), (x1, y1) in zip(knots, knots[1:]):
        if value <= x1 or x1 == knots[-1][0]:
            return y0 + (y1-y0) * (value-x0)/(x1-x0)


def smoothstep(start, end, value):
    t = max(0, min(1, (value-start)/(end-start)))
    return t*t*(3-2*t)


class Proportions:
    def __init__(self, variant, bones):
        name, self.height, _, self.shoulder, self.hip, _, _ = variant
        self.shoulder_scale, self.leg_mass, self.skull = SILHOUETTES[name]
        self.arm_level = bones['UpperArm.L'][1].z
        self.wrist = bones['Hand.L'][1].x
        self.ankle = bones['Foot.L'][1].x
        self.knee = bones['Shin.L'][1].x
        self.arm_z = self.height * sample(STATURE, self.arm_level/self.height)
        self.ratio = self.height/1.70

    def central(self, point):
        x, y, z = point
        level = z/self.height
        head = smoothstep(.845, .895, level)
        shoulder = 1 + (self.shoulder_scale-1)*exp(-((level-.81)/.10)**2)
        skull = (sample(HEAD_WIDTH, level) if level > .815 else 1)
        skull *= 1 + (self.skull-1)*head
        # Le crâne s'élargit par pans, avec moins de saillie au nez.
        y_center = -.02*self.ratio
        planes = 1 + .10 * head * exp(-((y-y_center)/(.079*self.ratio))**2)
        depth = y_center + (y-y_center)*(1.08+.25*head)
        new_z = sample(STATURE, level)*self.height
        if level > .862 and y < -.071*self.ratio:
            face = smoothstep(.071, .123, -y/self.ratio)
            nose = exp(-(x/(.032*self.ratio))**2 - ((level-.914)/.036)**2)
            depth += .038*self.ratio * nose * face
            # Agrandit les orbites sans introduire de couleur ni de texture.
            dx = abs(x)/self.ratio - .031
            dz = level - .931
            eye = exp(-(dx/.030)**2-(dz/.027)**2) * face
            eye_width = smoothstep(0, .024, abs(x)/self.ratio)
            x += (1 if x >= 0 else -1) * dx * .45 * self.ratio * eye * eye_width
            new_z += dz * self.height * .57 * eye
            depth -= .012 * self.ratio * eye
            # Donne un plan de joue plus large près de la mâchoire.
            jaw = exp(-((abs(x)/self.ratio-.047)/.026)**2 - ((level-.881)/.021)**2)
            depth -= .019*self.ratio*jaw*face
        return Vector((x*shoulder*skull*planes, depth, new_z))

    def arm(self, point):
        x, y, z = point
        dx = abs(x)
        sign = 1 if x >= 0 else -1
        wrist_x = self.shoulder*self.shoulder_scale + (self.wrist-self.shoulder)*.84
        if dx <= self.wrist:
            mapped_x = self.shoulder*self.shoulder_scale + (dx-self.shoulder)*.84
        else:
            mapped_x = wrist_x + (dx-self.wrist)*1.12
        bulk = 1.15 + .22*smoothstep(self.shoulder, self.wrist, dx)
        wrist_blend = smoothstep(self.wrist-.045, self.wrist+.025, dx)
        return Vector((sign*mapped_x, y*(1.16+.30*wrist_blend),
                       self.arm_z + (z-self.arm_level)*(bulk+.05*wrist_blend)))

    def leg(self, point):
        x, y, z = point
        sign = 1 if x >= 0 else -1
        level = z/self.height
        axis = sample(((0, self.ankle), (.073, self.ankle), (.29, self.knee),
                       (.52, self.hip)), max(0, level))
        foot = 1-smoothstep(.04, .125, level)
        width = self.leg_mass + .36*foot
        depth = 1.08 + .23*foot
        return Vector((sign*(axis + (abs(x)-axis)*width), y*depth,
                       sample(STATURE, level)*self.height))

    def mapper(self, bone):
        if bone.startswith(ARM + ('Socket_Grip', 'Socket_Spell')):
            return self.arm
        if bone.startswith(LEG):
            return self.leg
        # Le contrôleur de cible est reconstruit depuis les chaînes.
        return self.central


def bones_for(proportions, original):
    out = {}
    for name, (parent, head, tail, layer, deform, roll) in original.items():
        move = proportions.mapper(name)
        new_head, new_tail = move(head), move(tail)
        if name == 'Root':
            new_head, new_tail = head, tail
        out[name] = (parent, new_head, new_tail, layer, deform, roll)
    for side in ('L', 'R'):
        key = 'Clavicle.' + side
        parent, head, _, layer, deform, roll = out[key]
        out[key] = (parent, head, out['UpperArm.'+side][1], layer, deform, roll)
    return out


def revise_body(body, proportions):
    dispatch = {group.index: proportions.mapper(group.name) for group in body.vertex_groups}
    original = [v.co.copy() for v in body.data.vertices]
    for v, point in zip(body.data.vertices, original):
        v.co = sum((dispatch[g.group](point) * g.weight for g in v.groups), Vector())
    low = min(v.co.z for v in body.data.vertices)
    high = max(v.co.z for v in body.data.vertices)
    assert abs(low) < .003 and abs(high-proportions.height) < .003
    for v in body.data.vertices:
        v.co.z = (v.co.z-low)*proportions.height/(high-low)
    body.data.update()
    nose = [v for v in body.data.vertices if v.co.z > proportions.height*.82]
    width = max(v.co.x for v in nose)-min(v.co.x for v in nose)
    assert .155 < width/proportions.height < .23
    print(f'{body.name}: tête (largeur maximale) {width:.3f} m · stature {proportions.height:.2f} m')


def main():
    source = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else str(HERE/'Aldoria_Corps_Humanoides_V1.blend')
    bpy.ops.wm.open_mainfile(filepath=source)
    scene = bpy.context.scene
    scene.name = 'Aldoria • Corps stylisés'
    widgets = {name: bpy.data.objects[obj] for name, obj in (
        ('Root', 'Anneau au sol'), ('Arm', 'Cible main'), ('Leg', 'Cible pied'), ('Pole', 'Pôle'))}
    for variant in VARIANTS:
        name, height, _, shoulder, hip, waist, _ = variant
        old_rig = bpy.data.objects['Rig_' + name]
        body = bpy.data.objects['Corps_' + name]
        original = specifications(height, shoulder, hip, waist)
        proportions = Proportions(variant, original)
        revise_body(body, proportions)
        group = old_rig.users_collection[0]
        body.parent = None
        bpy.data.objects.remove(old_rig, do_unlink=True)
        rig = create_rig(group, variant, bones_for(proportions, original), widgets)
        body.parent = rig
        body.modifiers[0].object = rig
        rig.show_in_front = False
        rig.hide_set(True)
        body.select_set(False)

    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = bpy.data.objects['Corps_Carmine']
    titles = {
        'Titre': 'ALDORIA / CORPS STYLISÉS',
        'Information': 'PROPORTIONS DE CARMINE',
        'Légende': 'T-POSE   /   BLANC MAT   /   ÉCHELLE COMMUNE',
    }
    for obj in bpy.data.collections['Planche • rendu F12'].objects:
        if obj.name in titles:
            obj.data.body = titles[obj.name]
    guide = bpy.data.texts.new('Aldoria • Corps stylisés')
    guide.write('Étude de proportions d’après l’image de référence de Carmine.\n'
                'Affichez les superpositions puis l’œil du rig dans l’Outliner pour poser un corps.\n'
                'Chaque rig conserve la nomenclature V1 avec une pose de repos propre à cette silhouette.\n')
    scene.render.filepath = '//' + STEM + '.jpg'
    scene.cycles.samples = 22
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(STEM+'.blend')), compress=True)
    bpy.ops.render.render(write_still=True)

    # La vue 55° garde les trois sujets sur le même plan de comparaison.
    angle = Quaternion((1, 0, 0), radians(55)) @ Quaternion((0, 0, 1), radians(22))
    for variant in VARIANTS:
        rig = bpy.data.objects['Rig_' + variant[0]]
        rig.rotation_mode = 'QUATERNION'
        rig.rotation_quaternion = angle
        rig.location.z = .39
    for marker in bpy.data.collections['Planche • rendu F12'].objects:
        if marker.name.startswith(('Graduation', 'Ligne', 'Axe')):
            marker.hide_render = True
    bpy.data.objects['Vue'].data.body = 'VUE INCLINÉE À 55°'
    scene.render.filepath = '//' + STEM + '_55.jpg'
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
