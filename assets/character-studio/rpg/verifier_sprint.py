"""Contrôle les croisements de la veste et les appuis du sprint."""

import bpy
from mathutils.bvhtree import BVHTree


def arbre(sommets, triangles):
    return BVHTree.FromPolygons(sommets, triangles, all_triangles=True)


def surface(obj, graph):
    mesh = obj.evaluated_get(graph).data
    return arbre([vertex.co for vertex in mesh.vertices],
                 [tuple(face.vertices) for face in mesh.polygons])


def verifier_bassin(veste, graph, nom, frame):
    mesh = veste.evaluated_get(graph).data
    sommets = [vertex.co for vertex in mesh.vertices]
    pans, taille, fermeture = [], [], []
    for face in mesh.polygons:
        triangle = tuple(face.vertices)
        matiere = mesh.materials[face.material_index].name
        if matiere.startswith("Cuir châtaigne"):
            hauteur = max(veste.data.vertices[index].co.z for index in triangle)
            if hauteur < 1.13:
                taille.append(triangle)
            if hauteur < .96:
                pans.append(triangle)
        elif matiere.startswith(("Cuir brun foncé · ceinture", "Acier")):
            fermeture.append(triangle)

    bas = arbre(sommets, pans)
    for i, j in bas.overlap(bas):
        if i < j and set(pans[i]).isdisjoint(pans[j]):
            raise AssertionError((nom, frame, "pli des pans au bassin", pans[i], pans[j]))
    assert not arbre(sommets, taille).overlap(arbre(sommets, fermeture)), (
        nom, frame, "la ceinture ou la boucle traverse le cuir à la taille",
    )


def verifier_repli_exterieur(base, pli, cote):
    ourlet, milieu = [], []
    for repos, replie in zip(base.data, pli.data, strict=True):
        x, y, z = repos.co
        if not (.08 < cote * x < .20 and y < -.06):
            continue
        avance = y - replie.co.y  # L’avant du mannequin est orienté vers -Y.
        if z < .875:
            ourlet.append(avance)
        elif .895 < z < .913:
            milieu.append(avance)
    assert max(ourlet) > max(milieu) + .025, (pli.name, "l’ourlet doit ressortir")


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

        formes = veste.data.shape_keys.key_blocks
        gauche = formes["Pli avant gauche"]
        droite = formes["Pli avant droit"]
        verifier_repli_exterieur(formes[0], gauche, 1)
        verifier_repli_exterieur(formes[0], droite, -1)
        for frame in (1, 133):
            scene.frame_set(frame)
            assert gauche.value == droite.value == 0, (nom, frame, "pli hors du sprint")

        bande = rig.animation_data.nla_tracks[0].strips["Course"]
        pli_gauche = pli_droit = False
        appuis_max = genoux_max = 0.0
        echantillons_par_image = 8
        fin = round((bande.frame_end - bande.frame_start) * echantillons_par_image)
        for sample in range(fin + 1):
            frame = bande.frame_start + sample / echantillons_par_image
            scene.frame_set(int(frame), subframe=frame - int(frame))
            graph = bpy.context.evaluated_depsgraph_get()
            pli_gauche |= gauche.value > .95 and droite.value < .05
            pli_droit |= droite.value > .95 and gauche.value < .05
            verifier_bassin(veste, graph, nom, frame)
            enveloppe = surface(veste, graph)
            for autre in (corps, chemise, pantalon):
                assert not enveloppe.overlap(surface(autre, graph)), (nom, frame, autre.name)

            os = rig.pose.bones
            appuis = (os["Foot.L"].head.x - os["Foot.R"].head.x) * rig.scale.x
            genoux = (os["Shin.L"].head.x - os["Shin.R"].head.x) * rig.scale.x
            appuis_max = max(appuis_max, appuis)
            genoux_max = max(genoux_max, genoux)
        assert pli_gauche and pli_droit, (nom, "il manque un pli alterné")
        if nom == "Homme":
            assert .16 <= appuis_max <= .18, appuis_max
            assert .23 <= genoux_max <= .26, genoux_max
        mode = "Blender" if preserve_volume else "déformation linéaire Web"
        print(f"{nom} · {mode} · {fin + 1} poses sans croisement de la veste · appuis {appuis_max:.3f} m · genoux {genoux_max:.3f} m")
    finally:
        for modifier, old in zip(modes, anciens_modes, strict=True):
            modifier.use_deform_preserve_volume = old
        for modifier, old in zip(masques, anciens_masques, strict=True):
            modifier.show_viewport = old


for personnage in ("Homme", "Carmine", "Femme"):
    for volume in (False, True):
        verifier(personnage, volume)
