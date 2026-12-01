"""Ajuste les bottines facettées aux trois mannequins de Garde-robe.blend."""

import math

import bpy
from mathutils import Vector

COUVERTURE = "couvert_chaussures"
PROFILS = {
    # Hauteur du col, volume du pied, positions des brides.
    "Carmine": (.164, 1.00, (.37,)),
    "Homme": (.184, 1.035, (.23, .62)),
    "Femme": (.146, .965, (.27,)),
}
MATIERES = (
    "Cuir châtaigne",
    "Cuir châtaigne · côtés",
    "Cuir sombre · bordures",
    "Cuir brun foncé · ceinture",
    "Acier poli · chanfrein de la boucle",
    "Fil noisette · surpiqûres",
)


def anneau(corps, signe, hauteur):
    points = [v for v in corps.data.vertices
              if v.co.x * signe > 0 and math.isclose(v.co.z, hauteur, abs_tol=1e-5)]
    assert len(points) == 8, (corps.name, signe, hauteur)
    return points


def faconner(corps, pantalon, nom):
    hauteur, largeur, brides = PROFILS[nom]
    sommets, faces, matieres, poids = [], [], [], []

    def ajouter(points, sources):
        depart = len(sommets)
        sommets.extend(points)
        poids.extend(sources)
        return list(range(depart, len(sommets)))

    for signe in (1, -1):
        semelle, pied, empeigne, cheville, col = [
            anneau(corps, signe, z) for z in (0, .023, .06, .083, .124)
        ]
        bas_pantalon, mollet_pantalon = [
            [v.co for v in pantalon.data.vertices if v.co.x * signe > 0 and bas < v.co.z < haut]
            for bas, haut in ((.12, .13), (.23, .27))
        ]
        assert len(bas_pantalon) == len(mollet_pantalon) == 8
        centre_x = sum(v.co.x for v in col) / len(col)

        def volume(source, facteur_x, facteur_y, centre_y, z):
            return [Vector((centre_x + (v.co.x - centre_x) * facteur_x,
                            centre_y + (v.co.y - centre_y) * facteur_y, z))
                    for v in source]

        def face(indices, matiere):
            faces.append(indices if signe == 1 else tuple(reversed(indices)))
            matieres.append(matiere)

        def relier(bas, haut, finition):
            for i in range(len(bas)):
                suivant = (i + 1) % len(bas)
                face((bas[i], bas[suivant], haut[suivant], haut[i]), finition[i])

        profil_bas = volume(pied, largeur * .99, 1.012, -.078, 0)
        profil_lisse = volume(pied, largeur * 1.045, 1.038, -.078, .008)
        profil_semelle = volume(pied, largeur * 1.045, 1.038, -.078, .019)
        profil_cuir = volume(pied, largeur, 1.015, -.078, .026)
        profil_empeigne = volume(empeigne, largeur * 1.06, 1.08, -.048, .069)
        profil_cheville = volume(cheville, 1.24, 1.18, .002, .086)

        def tige(z, aisance):
            guide = [a.lerp(b, (z - a.z) / (b.z - a.z))
                     for a, b in zip(bas_pantalon, mollet_pantalon, strict=True)]
            centre = Vector((centre_x, .008, z))
            return [centre + (p - centre).normalized() * ((p - centre).length + aisance)
                    for p in guide]

        bas = ajouter(profil_bas, semelle)
        lisse = ajouter(profil_lisse, pied)
        haut_semelle = ajouter(profil_semelle, pied)
        cuir = ajouter(profil_cuir, pied)
        dessus = ajouter(profil_empeigne, empeigne)
        pli = ajouter(profil_cheville, cheville)
        profil_tige = tige(.113, .009)
        profil_bord = tige(hauteur - .012, .009)
        depart_tige = ajouter(profil_tige, col)
        bord = ajouter(profil_bord, col)
        bord_exterieur = ajouter(tige(hauteur - .009, .012), col)
        dessus_bord = ajouter(tige(hauteur, .012), col)
        bord_interieur = ajouter(tige(hauteur, .004), col)
        doublure = ajouter(tige(hauteur - .012, .004), col)

        face(tuple(reversed(bas)), 3)
        relier(bas, lisse, [3] * 8)
        relier(lisse, haut_semelle, [3] * 8)
        relier(haut_semelle, cuir, [2] * 8)
        relier(cuir, dessus, [0, 0, 1, 1, 1, 1, 1, 0])
        relier(dessus, pli, [0, 0, 1, 1, 1, 1, 1, 0])
        relier(pli, depart_tige, [0, 1, 1, 1, 1, 1, 1, 1])
        relier(depart_tige, bord, [0, 0, 1, 1, 1, 1, 1, 1])
        relier(bord, bord_exterieur, [2] * 8)
        relier(bord_exterieur, dessus_bord, [2] * 8)
        relier(dessus_bord, bord_interieur, [2] * 8)
        relier(bord_interieur, doublure, [3] * 8)

        for fraction in brides:
            # La bride monte légèrement vers l’extérieur du pied.
            longueur_tige = hauteur - .125
            pente = (-.002, .002, .003, .002, .001, 0, -.001, -.003)
            largeur_br = .007 if nom == "Femme" else .010
            lignes = []
            for decalage_z, relief in ((-.001, -.001), (0, .003), (largeur_br, .003),
                                       (largeur_br + .001, -.001)):
                points = []
                for i, dz in enumerate(pente):
                    point = profil_tige[i].lerp(profil_bord[i], fraction + (decalage_z + dz) / longueur_tige)
                    normale = Vector((point.x - centre_x, point.y - .008, 0)).normalized()
                    points.append(point + normale * relief)
                lignes.append(points)
            indices = [ajouter(points, col) for points in lignes]
            for basse, haute in zip(indices, indices[1:]):
                relier(basse, haute, [3] * 8)

            # Cadre et ardillon sur le pan avant extérieur de la bride.
            def boucle(u, v):
                p = lignes[1][1].lerp(lignes[1][2], u)
                q = lignes[2][1].lerp(lignes[2][2], u)
                return p.lerp(q, v) + Vector((signe * .002, -.0015, 0))

            def rectangle(u0, u1, v0, v1, matiere):
                points = [boucle(u, v) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
                face(tuple(ajouter(points, col[:4])), matiere)

            rectangle(.27, .73, -.13, .04, 4)
            rectangle(.27, .73, .96, 1.13, 4)
            rectangle(.27, .33, .04, .96, 4)
            rectangle(.67, .73, .04, .96, 4)
            rectangle(.34, .68, .47, .55, 4)

        # Une courte surpiqûre suit la jonction du bout et de l’empeigne.
        for i in (0, 1, 7):
            j = (i + 1) % 8
            for u in (.15, .41, .67):
                points = []
                for t, v in ((u, .80), (u + .12, .80), (u + .12, .84), (u, .84)):
                    p = profil_cuir[i].lerp(profil_cuir[j], t)
                    q = profil_empeigne[i].lerp(profil_empeigne[j], t)
                    point = p.lerp(q, v)
                    point += Vector((point.x - centre_x, point.y + .048, .04)).normalized() * .004
                    points.append(point)
                face(tuple(ajouter(points, (empeigne[i], empeigne[j], empeigne[j], empeigne[i]))), 5)

    nom_objet = f"Bottines de cuir • {nom}"
    ancien = bpy.data.objects.get(nom_objet)
    if ancien:
        mesh = ancien.data
        bpy.data.objects.remove(ancien, do_unlink=True)
        bpy.data.meshes.remove(mesh)
    mesh = bpy.data.meshes.new(nom_objet)
    mesh.from_pydata(sommets, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(nom_objet, mesh)
    corps.users_collection[0].objects.link(obj)
    obj.parent = corps.parent
    obj.matrix_parent_inverse = corps.matrix_parent_inverse
    obj.matrix_basis = corps.matrix_basis
    for matiere in MATIERES:
        mesh.materials.append(bpy.data.materials[matiere])
    for polygone, matiere in zip(mesh.polygons, matieres, strict=True):
        polygone.material_index = matiere
    groupes = [obj.vertex_groups.new(name=groupe.name) for groupe in corps.vertex_groups]
    for i, source in enumerate(poids):
        for groupe in source.groups:
            groupes[groupe.group].add([i], groupe.weight, "REPLACE")

    armature = obj.modifiers.new("Armature Aldoria V1", "ARMATURE")
    armature.object = corps.parent
    armature.use_deform_preserve_volume = corps.modifiers[0].use_deform_preserve_volume
    obj.modifiers.new("Triangulation visible", "TRIANGULATE")


def masquer_pieds(corps, groupe):
    mesh = corps.data
    attribut = mesh.attributes.get(COUVERTURE) or mesh.attributes.new(COUVERTURE, "BOOLEAN", "FACE")
    for face, masque in zip(mesh.polygons, attribut.data, strict=True):
        masque.value = all(mesh.vertices[i].co.z <= .08301 for i in face.vertices)
    mod = corps.modifiers.get("Peau sous les chaussures")
    if mod is None:
        mod = corps.modifiers.new("Peau sous les chaussures", "NODES")
    mod.node_group = groupe


groupe = bpy.data.node_groups.get(COUVERTURE)
if groupe is None:
    groupe = bpy.data.node_groups["couvert_pantalon"].copy()
    groupe.name = COUVERTURE
    for noeud in groupe.nodes:
        if noeud.bl_idname == "GeometryNodeInputNamedAttribute":
            noeud.inputs["Name"].default_value = COUVERTURE

for personnage in PROFILS:
    corps = bpy.data.objects[f"Corps blanc • {personnage}"]
    pantalon = bpy.data.objects[f"Pantalon de lin • {personnage}"]
    faconner(corps, pantalon, personnage)
    masquer_pieds(corps, groupe)

bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath)
