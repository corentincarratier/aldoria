"""Retouche le GLB de reconstruction de Brom sans réexporter ses prises."""
import argparse
import json
import struct
from collections import defaultdict
from pathlib import Path

import numpy as np


class Glb:
    def __init__(self, path):
        source = path.read_bytes()
        size = struct.unpack_from("<I", source, 12)[0]
        self.doc = json.loads(source[20:20 + size])
        self.data = bytearray(source[28 + size:])

    def array(self, index):
        accessor = self.doc["accessors"][index]
        view = self.doc["bufferViews"][accessor["bufferView"]]
        dtype = np.dtype({5126: "<f4", 5123: "<u2", 5125: "<u4"}[accessor["componentType"]])
        width = {"VEC3": 3, "MAT4": 16}[accessor["type"]]
        return np.ndarray((accessor["count"], width), dtype, self.data,
                          view.get("byteOffset", 0) + accessor.get("byteOffset", 0),
                          (view.get("byteStride", dtype.itemsize * width), dtype.itemsize))

    def bounds(self, index):
        points = self.array(index)
        self.doc["accessors"][index].update(min=points.min(axis=0).tolist(),
                                           max=points.max(axis=0).tolist())

    def save(self, path):
        doc = json.dumps(self.doc, ensure_ascii=False, separators=(",", ":")).encode()
        doc += b" " * (-len(doc) % 4)
        path.write_bytes(struct.pack("<4sIIII", b"glTF", 2, 28 + len(doc) + len(self.data),
                                     len(doc), 0x4E4F534A) + doc
                         + struct.pack("<II", len(self.data), 0x004E4942) + self.data)


def deformation(points):
    x, y, z = points.T
    # Garde la semelle et la cheville, allonge jusqu'à la taille, puis translate le buste.
    jambe = np.clip((y - 0.12) / (1.79 - 0.12), 0, 1)
    raccord_tete = np.clip((y - 3.44) / (3.76 - 3.44), 0, 1)
    tete = raccord_tete * raccord_tete * (3 - 2 * raccord_tete)
    return np.column_stack((x * (1 - 0.04 * tete),
                            y + 0.24 * jambe - 0.04 * tete * (y - 3.44),
                            z * (1 - 0.04 * tete)))


def normaliser(normales):
    return normales / np.maximum(np.linalg.norm(normales, axis=1, keepdims=True), 1e-12)


def adoucir(points, normales, masque):
    groupes = defaultdict(list)
    for index in np.flatnonzero(masque):
        groupes[tuple(points[index].round(5))].append(index)
    for groupe in groupes.values():
        if len(groupe) < 2:
            continue
        initiales = normales[groupe].copy()
        # Termine le lissage aux plis de plus de 42 degrés.
        voisines = (initiales @ initiales.T > 0.743) @ initiales
        normales[groupe] = normaliser(0.35 * initiales + 0.65 * normaliser(voisines))


def retoucher(glb):
    doc = glb.doc
    positions = set()
    normales = set()
    for mesh in doc["meshes"]:
        for primitive in mesh["primitives"]:
            attributs = primitive["attributes"]
            pos, norm = attributs["POSITION"], attributs["NORMAL"]
            points = glb.array(pos)
            if norm not in normales:
                initial = points.copy()
                if pos in positions:
                    raise ValueError("La primitive partage des positions mais pas ses normales.")
                n = glb.array(norm)
                # Transforme les normales par l'inverse transposée du déplacement local.
                derivees = np.stack([(deformation(initial + decalage)
                                      - deformation(initial - decalage)) / 0.002
                                     for decalage in np.eye(3) * 0.001], axis=2)
                resultats = np.linalg.solve(derivees.transpose(0, 2, 1), n[..., None])[..., 0]
                n[:] = normaliser(resultats)
                materiau = doc["materials"][primitive["material"]]["name"]
                if materiau in {"Peau • ocre rosé", "Cheveux • mèche enroulée"}:
                    adoucir(initial, n, np.ones(len(n), dtype=bool))
                elif materiau == "Visage • palette et raccords":
                    adoucir(initial, n, (initial[:, 1] > 4.08) |
                            ((initial[:, 1] > 3.72) & (initial[:, 2] < -0.15)))
                normales.add(norm)
            if pos not in positions:
                points[:] = deformation(points)
                glb.bounds(pos)
                positions.add(pos)

    skin = doc["skins"][0]
    noeuds = doc["nodes"]
    parents = {enfant: index for index, noeud in enumerate(noeuds)
               for enfant in noeud.get("children", [])}
    liaisons = glb.array(skin["inverseBindMatrices"])
    repos = {joint: np.linalg.inv(liaison.reshape(4, 4).T.astype(float))
             for joint, liaison in zip(skin["joints"], liaisons)}
    deltas = {joint: deformation(matrice[:3, 3][None, :])[0] - matrice[:3, 3]
              for joint, matrice in repos.items()}
    corrections = {}
    for joint, liaison in zip(skin["joints"], liaisons):
        parent = parents.get(joint)
        base = repos.get(parent, np.eye(4))
        monde = repos[joint].copy()
        monde[:3, 3] += deltas[joint]
        liaison[:] = np.linalg.inv(monde).T.ravel()
        correction = np.linalg.solve(base[:3, :3], deltas[joint] - deltas.get(parent, 0))
        if np.linalg.norm(correction) > 1e-7:
            noeuds[joint]["translation"] = (np.array(noeuds[joint].get("translation", [0, 0, 0]))
                                             + correction).tolist()
            corrections[joint] = correction

    ajustes = set()
    for animation in doc["animations"]:
        for canal in animation["channels"]:
            cible = canal["target"]
            joint = cible["node"]
            if cible["path"] != "translation" or joint not in corrections:
                continue
            sampler = animation["samplers"][canal["sampler"]]
            sortie = sampler["output"]
            cle = (sortie, joint)
            if cle not in ajustes:
                valeurs = glb.array(sortie)
                if sampler.get("interpolation") == "CUBICSPLINE":
                    valeurs = valeurs[1::3]
                valeurs[:] += corrections[joint]
                if "min" in doc["accessors"][sortie]:
                    glb.bounds(sortie)
                ajustes.add(cle)


def limites(glb):
    bornes = [glb.doc["accessors"][p["attributes"]["POSITION"]]
              for mesh in glb.doc["meshes"] for p in mesh["primitives"]]
    return min(a["min"][1] for a in bornes), max(a["max"][1] for a in bornes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    glb = Glb(args.source)
    print("Brom source, pieds et sommet", limites(glb))
    retoucher(glb)
    glb.save(args.destination)
    print("Brom retouché, pieds et sommet", limites(glb))
