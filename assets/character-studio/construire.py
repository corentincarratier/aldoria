"""Assembler sur le rig Carmine : blender -b Carmine-anime.blend --python-exit-code 1 --python construire.py -- [options]."""
import argparse
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
CATALOGUE = json.loads((HERE / "catalogue.json").read_text())
CHOIX = tuple(key for key in CATALOGUE if key not in ("version", "profils"))
TRIANGLES = 30000


def tube(vertices, faces, rings, sides=10):
    """Anneaux horizontaux elliptiques, du bas vers le haut."""
    offset = len(vertices)
    for x, y, z, rx, ry in rings:
        vertices.extend((x + rx * math.cos(i * math.tau / sides),
                         y + ry * math.sin(i * math.tau / sides), z) for i in range(sides))
    faces.append(tuple(reversed(range(offset, offset + sides))))
    for row in range(len(rings) - 1):
        for i in range(sides):
            a = offset + row * sides + i
            b = offset + row * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    top = offset + (len(rings) - 1) * sides
    faces.append(tuple(range(top, top + sides)))


def mesh(rig, name, material, sections, weights):
    vertices, faces = [], []
    for rings, sides in sections:
        tube(vertices, faces, rings, sides)
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    data.materials.append(material)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = rig
    groups = {bone: obj.vertex_groups.new(name=bone) for bone in weights(Vector(vertices[0]))}
    for vertex in data.vertices:
        for bone, weight in weights(vertex.co).items():
            if weight > 0:
                groups[bone].add([vertex.index], weight, "REPLACE")
    modifier = obj.modifiers.new("Squelette Carmine", "ARMATURE")
    modifier.object = rig
    return obj


def rigide(bone):
    return lambda _: {bone: 1.0}


def tablier(co):
    chest = max(0., min(1., (co.z - 1.12) / .24))
    spine = max(0., min(1., (co.z - .94) / .18))
    return {"Hips": 1 - spine, "Spine": spine - chest, "Chest": chest}


def mat(nom, rgba):
    material = bpy.data.materials.new(nom)
    material.diffuse_color = (*rgba, 1)
    material.roughness = .83
    return material


def couleur(hexadecimal):
    srgb = [int(hexadecimal[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in srgb)


def ajouter_modules(rig):
    objets = {
        "Peau · visage, encolure et mains": "Peau",
        "CarmineAnime_Cheveux_Meches": "Meches",
        "Carmine_Baudrier": "Baudrier", "Carmine_Epaulière": "Epauliere",
        "Carmine_Cape": "Cape", "Carmine_Ourlet_et_broderie": "Ourlet",
        "Carmine_Col_ivoire_six_attaches": "ColMage", "Carmine_Bourse": "Bourse",
    }
    for ancien, nom in objets.items():
        bpy.data.objects[ancien].name = "Studio_" + nom
    mats = {
        "Carmine animé · peau ambrée": "Peau", "Animé · Lin crème": "Lin",
        "Animé · Drap carmin": "Drap", "Animé · Envers bordeaux": "Envers",
    }
    for ancien, nom in mats.items():
        bpy.data.materials[ancien].name = "Studio_" + nom

    visage = bpy.data.objects["Studio_Peau"]
    base = visage.shape_key_add(name="Basis")
    for name, facteur in (("MachoireCarree", 1), ("MachoireFine", -.7)):
        forme = visage.shape_key_add(name=name)
        for source, destination in zip(base.data, forme.data):
            x, y, z = source.co
            if z > 1.48:
                influence = max(0., 1 - abs(z - 1.565) / .09)
                destination.co.x = x * (1 + .23 * influence * facteur)
                destination.co.z = z - .012 * influence * facteur

    meches = bpy.data.objects["Studio_Meches"]
    courte = meches.copy()
    courte.data = meches.data.copy()
    courte.name = "Studio_Courte"
    meches.users_collection[0].objects.link(courte)
    inverse = courte.matrix_world.inverted()
    for v in courte.data.vertices:
        p = courte.matrix_world @ v.co
        # Conserver le volume autour du crâne, raccourcir surtout les pointes de la frange.
        p.x *= 1.045
        p.y = .022 + (p.y - .022) * 1.025
        p.z += min(.070, max(0., 1.75 - p.z) * .64) + .012
        v.co = inverse @ p

    laine = mat("Laine de Brune", (.115, .091, .039))
    cuir = mat("Cuir de forge", (.135, .067, .037))
    bois = mat("Frêne patiné", (.156, .09, .044))
    acier = mat("Fer bleui", (.19, .22, .25))
    pierre = mat("Jade de Brune", (.095, .31, .24))
    barbe = mat("Poil brun", (.055, .033, .023))
    mesh(rig, "Studio_Bonnet", laine, [([
        (0, .014, 1.746, .138, .155), (0, .020, 1.779, .151, .163),
        (0, .033, 1.867, .133, .140), (.01, .037, 1.91, .082, .094),
        (.018, .038, 1.927, .026, .037),
    ], 16)], rigide("Head"))
    for name, bas in (("Courte", 1.516), ("Longue", 1.405)):
        mesh(rig, "Studio_Barbe" + name, barbe, [([
            (0, -.108, bas, .018, .02), (0, -.128, (bas + 1.596) / 2, .079, .038),
            (0, -.107, 1.590, .101, .051), (0, -.089, 1.629, .106, .040),
        ], 12)], rigide("Head"))
    mesh(rig, "Studio_Tablier", cuir, [([
        (0, -.184, .746, .201, .017), (0, -.187, 1.021, .185, .021),
        (0, -.164, 1.285, .147, .027), (0, -.125, 1.444, .107, .019),
    ], 14)], tablier)
    x, y, z = rig.data.bones["Sword"].head_local
    mesh(rig, "Studio_Marteau", bois, [([
        (x, y, z - .14, .024, .022), (x, y, z + .41, .020, .021),
    ], 10)], rigide("Hand.R"))
    mesh(rig, "Studio_MarteauFer", acier, [([
        (x, y - .022, z + .323, .077, .045), (x, y - .022, z + .420, .087, .043),
        (x, y - .022, z + .442, .069, .033),
    ], 8)], rigide("Hand.R"))
    mesh(rig, "Studio_Baton", bois, [([
        (x, y, z - .59, .019, .016), (x, y, z + .36, .024, .019),
        (x + .030, y, z + .56, .030, .024),
    ], 10)], rigide("Hand.R"))
    mesh(rig, "Studio_BatonJade", pierre, [([
        (x + .030, y, z + .55, .016, .016), (x + .034, y, z + .62, .045, .037),
        (x + .042, y, z + .717, .003, .003),
    ], 7)], rigide("Hand.R"))
    bpy.context.view_layer.update()


def morphologies(rig):
    for obj in rig.children:
        if not obj.name.startswith(("Carmine_Tunique", "Carmine_Empiècement", "Carmine_Manche",
                                    "Carmine_Ceinture", "Studio_Tablier", "Studio_Baudrier",
                                    "Studio_Epauliere", "Studio_Bourse")):
            continue
        base = obj.shape_key_add(name="Basis")
        inverse = obj.matrix_world.inverted()
        for nom in ("Epaules", "Ventre"):
            cible = obj.shape_key_add(name=nom)
            for a, b in zip(base.data, cible.data):
                co = obj.matrix_world @ a.co
                if nom == "Epaules":
                    poids = max(0., 1 - abs(co.z - 1.42) / .26)
                    co.x *= 1 + .115 * poids
                    co.y *= 1 + .16 * poids
                else:
                    poids = max(0., 1 - abs(co.z - 1.04) / .34)
                    co.x *= 1 + .135 * poids
                    co.y *= 1 + .24 * poids
                b.co = inverse @ co


def gestes(rig):
    """Poses clés additives sur le repos existant, y compris la fermeture des doigts."""
    poses = {
        "accueil": {"UpperArm.L": (.12, 0, -.73), "Forearm.L": (-.6, 0, -.48), "Hand.L": (.32, 0, -.13)},
        "forge": {"UpperArm.R": (-.66, .35, .51), "Forearm.R": (-.90, .10, .35), "Chest": (.11, -.13, 0)},
        "veille": {"Head": (.02, .38, .04), "Chest": (0, .17, .045), "Forearm.R": (-.16, 0, .15)},
        "rituel": {"UpperArm.L": (.24, .12, -.62), "Forearm.L": (-.45, 0, -.51),
                   "Forearm.R": (-.38, .08, .33), "Head": (.14, -.12, 0)},
    }
    scene = bpy.context.scene
    source = bpy.data.actions["idle"]
    for nom, differences in poses.items():
        rig.animation_data.action = source
        scene.frame_set(0)
        repose = {bone.name: bone.matrix_basis.copy() for bone in rig.pose.bones}
        rig.animation_data.action = bpy.data.actions.new(nom)
        cadence = [(0, 0), (38, .20), (95, 1), (135, .72), (197, .93), (265, 0)]
        if nom == "forge":
            cadence = [(0, 0), (65, 1), (90, 1), (108, -.35), (136, -.25),
                       (203, .89), (224, -.33), (265, 0)]
        for frame, force in cadence:
            for bone in rig.pose.bones:
                bone.matrix_basis = repose[bone.name]
                if bone.name in differences:
                    delta = Euler(tuple(angle * force for angle in differences[bone.name])).to_quaternion()
                    bone.rotation_quaternion = bone.rotation_quaternion @ delta
                for prop in ("location", "rotation_quaternion", "scale"):
                    bone.keyframe_insert(prop, frame=frame, group=bone.name)
        rig.animation_data.action.use_fake_user = True
    rig.animation_data.action = source
    scene.frame_set(0)


def configurer(rig, profil):
    options = {key: CATALOGUE[key][profil[key]] for key in CHOIX}
    actifs = set()
    variables = set()
    for groupe in ("coiffure", "barbe", "vetement", "accessoire"):
        for option in CATALOGUE[groupe].values():
            variables.update(option["objets"])
        actifs.update(options[groupe]["objets"])
    for nom in variables - actifs | {"Carmine_Bow", "Carmine_Arrow"}:
        bpy.data.objects[nom].hide_set(True)
    x, y, z = options["morphologie"]["echelle"]
    rig.scale = (x, z, y)
    morphologie = options["morphologie"].get("forme")
    if morphologie:
        for objet in rig.children:
            formes = objet.data.shape_keys
            if formes and morphologie in formes.key_blocks:
                formes.key_blocks[morphologie].value = 1.0
    peau = bpy.data.objects["Studio_Peau"]
    delta = options["visage"]["forme"]
    peau.data.shape_keys.key_blocks["MachoireCarree"].value = max(0, delta)
    peau.data.shape_keys.key_blocks["MachoireFine"].value = max(0, -delta / .7)
    for groupe in ("carnation", "vetement"):
        for nom, color in options[groupe]["teintes"].items():
            material = bpy.data.materials[nom]
            rgb = couleur(color)
            material.diffuse_color = (*rgb, 1)
            if material.use_nodes:
                principled = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
                principled.inputs["Base Color"].default_value = (*rgb, 1)


def arbre(obj, depsgraph):
    evalue = obj.evaluated_get(depsgraph)
    sommets = [evalue.matrix_world @ v.co for v in evalue.data.vertices]
    return BVHTree.FromPolygons(sommets, [p.vertices[:] for p in evalue.data.polygons])


def inspecter(rig, meshes, complet):
    scene = bpy.context.scene
    actions = {action.name: action for action in bpy.data.actions}
    attendu = set(CATALOGUE["animation"]) | {"bow", "turn"}
    manquants = attendu - actions.keys()
    os_requis = {"Root", "Hips", "Spine", "Chest", "Neck", "Head"}
    os_requis.update(f"{os}.{cote}" for os in ("UpperArm", "Forearm", "Hand", "Thigh", "Shin", "Foot")
                    for cote in ("L", "R"))
    mauvais_poids = {}
    comptes = {}
    for obj in meshes:
        obj.data.calc_loop_triangles()
        comptes[obj.name] = len(obj.data.loop_triangles)
        valides = {group.index for group in obj.vertex_groups if group.name in rig.data.bones}
        erreurs = sum(abs(sum(g.weight for g in v.groups if g.group in valides) - 1) > .002
                      or sum(g.weight > .0001 for g in v.groups if g.group in valides) > 4
                      for v in obj.data.vertices)
        if erreurs:
            mauvais_poids[obj.name] = erreurs
    variantes = ("coiffure", "barbe", "vetement", "accessoire")
    options = [[list(option["objets"]) for option in CATALOGUE[key].values()] for key in variantes]
    variables = {nom for groupe in options for choix in groupe for nom in choix} | {"Carmine_Bow", "Carmine_Arrow"}
    total = sum(comptes.values())
    budget = total
    if complet:
        budget = sum(n for nom, n in comptes.items() if nom not in variables)
        budget += sum(max(sum(comptes[nom] for nom in choix) for choix in groupe) for groupe in options)

    mouvements = {}
    outils = {"forge": ("Studio_Marteau", "Studio_Tablier"),
              "rituel": ("Studio_Baton", "Carmine_Tunique"),
              "sword": ("Carmine_Sword", "Carmine_Tunique")}
    noms_meshes = {o.name for o in meshes}
    prise_repos = rig.data.bones["Sword"].head_local
    main_repos = rig.data.bones["Hand.R"].matrix_local.inverted() @ prise_repos
    bottes = [o for o in meshes if o.name.startswith("Carmine_Botte.")]
    for nom in sorted(attendu & actions.keys()):
        rig.animation_data.action = actions[nom]
        start, end = actions[nom].frame_range
        extremes = []
        poses = []
        contacts = []
        traverses = 0
        paire = outils.get(nom)
        if paire and not set(paire) <= noms_meshes:
            paire = None
        for index in range(17):
            scene.frame_set(round(start + (end - start) * index / 16))
            depsgraph = bpy.context.evaluated_depsgraph_get()
            semelles = []
            for botte in bottes:
                evalue = botte.evaluated_get(depsgraph)
                semelles.append(min((evalue.matrix_world @ v.co).z for v in evalue.data.vertices))
            extremes.append(min(semelles))
            if paire:
                outil, habit = (bpy.data.objects[part] for part in paire)
                traverses += bool(arbre(outil, depsgraph).overlap(arbre(habit, depsgraph)))
                if nom == "sword":
                    cible = rig.pose.bones["Sword"].head
                    prise = rig.pose.bones["Hand.R"].matrix @ main_repos
                    contacts.append((cible - prise).length)
            if index in (0, 16):
                poses.append([(b.head.copy(), b.matrix.to_quaternion()) for b in rig.pose.bones])
        ecart = [a.rotation_difference(b).angle for (_, a), (_, b) in zip(*poses)]
        racine = rig.data.bones.find("Root")
        translation = poses[1][racine][0] - poses[0][racine][0]
        translation.z = 0
        ecart_pose = [(a + translation - b).length for (a, _), (b, _) in zip(*poses)]
        mouvements[nom] = {
            "sol_min_m": round(min(extremes), 4), "plus_haut_appui_m": round(max(extremes), 4),
            "translation_racine_m": round(translation.length, 4),
            "ecart_fin_pose_m": round(max(ecart_pose), 4),
            "ecart_fin_rotation_deg": round(math.degrees(max(min(angle, math.tau - angle) for angle in ecart)), 3),
        }
        if paire:
            mouvements[nom]["traversees_outil_vetement_sur_17"] = traverses
        if contacts:
            mouvements[nom]["ecart_max_epee_main_m"] = round(max(contacts), 4)
    rig.animation_data.action = actions["idle"]
    scene.frame_set(0)
    absents = sorted(os_requis - set(rig.data.bones.keys()))
    rapport = {"os": len(rig.data.bones), "os_requis_manquants": absents,
               "actions_manquantes": sorted(manquants), "sommets_poids_invalides": mauvais_poids,
               "triangles_glb": total, "triangles_personnage_max": budget,
               "budget_personnage": TRIANGLES, "mouvements": mouvements}
    return rapport, not (absents or manquants or mauvais_poids or budget > TRIANGLES)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sortie", type=Path, default=HERE / "Humanoide.glb")
    parser.add_argument("--rapport", type=Path)
    parser.add_argument("--profil", type=Path)
    parser.add_argument("--blend", type=Path)
    options = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    rig = bpy.data.objects["Carmine_Rig"]
    rig.data.pose_position = "POSE"
    ajouter_modules(rig)
    morphologies(rig)
    gestes(rig)
    # La cape d’origine peut dépasser les quatre influences du profil Web.
    cape = bpy.data.objects["Studio_Cape"]
    for vertex in cape.data.vertices:
        influences = sorted(((g.group, g.weight) for g in vertex.groups),
                            key=lambda item: item[1], reverse=True)
        if len(influences) <= 4:
            continue
        for index, _ in influences[4:]:
            cape.vertex_groups[index].remove([vertex.index])
        total = sum(weight for _, weight in influences[:4])
        for index, weight in influences[:4]:
            cape.vertex_groups[index].add([vertex.index], weight / total, "REPLACE")
    for obj in rig.children:
        obj.hide_set(False)
        obj.hide_render = False
    if options.profil:
        profil = json.loads(options.profil.read_text())
        if not isinstance(profil, dict) or profil.get("version") != CATALOGUE["version"] or any(
                not isinstance(profil.get(k), str) or profil[k] not in CATALOGUE[k] for k in CHOIX):
            raise ValueError("Profil studio invalide")
        configurer(rig, profil)
    meshes = [obj for obj in rig.children if obj.type == "MESH" and not obj.hide_get()]
    rapport, valide = inspecter(rig, meshes, not options.profil)
    rendu = json.dumps(rapport, ensure_ascii=False, indent=2)
    if options.rapport:
        options.rapport.write_text(rendu + "\n")
    print(rendu)
    if not valide:
        raise RuntimeError("Contrôle studio invalide")
    bpy.ops.object.select_all(action="DESELECT")
    for obj in [rig, *meshes]:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    if options.blend:
        if options.profil:
            rig.animation_data.action = bpy.data.actions[profil["animation"]]
        bpy.ops.wm.save_as_mainfile(filepath=str(options.blend), compress=True)
    bpy.ops.export_scene.gltf(filepath=str(options.sortie), export_format="GLB", use_selection=True,
                             export_extras=True, export_animation_mode="ACTIONS",
                             export_force_sampling=False, export_optimize_animation_size=True)


if __name__ == "__main__":
    main()
