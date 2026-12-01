"""Construit le catalogue mesuré et les scènes Godot qui référencent les GLB."""
import json
import math
from pathlib import Path
import struct

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent
WEB = REPO / "essais/environment-studio"
GODOT = REPO / "godot/brune-environment/bibliotheque"


def transform(node, point):
    if "matrix" in node:
        matrix = node["matrix"]
        return [sum(matrix[i + j*4] * point[j] for j in range(3)) + matrix[i+12] for i in range(3)]
    p = [a*b for a,b in zip(point, node.get("scale", [1,1,1]))]
    x,y,z,w = node.get("rotation", [0,0,0,1])
    cross = [y*p[2]-z*p[1], z*p[0]-x*p[2], x*p[1]-y*p[0]]
    cross2 = [y*cross[2]-z*cross[1], z*cross[0]-x*cross[2], x*cross[1]-y*cross[0]]
    return [p[i] + 2*(w*cross[i]+cross2[i]) + node.get("translation", [0,0,0])[i] for i in range(3)]


def measure(path):
    data = path.read_bytes()
    length = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20+length])
    counts = [0]
    points = []

    def walk(index, parents):
        node = doc["nodes"][index]
        chain = [node, *parents]
        if "mesh" in node:
            for primitive in doc["meshes"][node["mesh"]]["primitives"]:
                position = doc["accessors"][primitive["attributes"]["POSITION"]]
                if primitive.get("mode", 4) == 4:
                    counts[0] += doc["accessors"][primitive["indices"]]["count"] // 3 if "indices" in primitive else position["count"] // 3
                for corner in range(8):
                    point = [position["max" if corner & (1<<axis) else "min"][axis] for axis in range(3)]
                    for local in chain:
                        point = transform(local, point)
                    points.append(point)
        for child in node.get("children", []):
            walk(child, chain)

    for index in doc["scenes"][doc.get("scene",0)]["nodes"]:
        walk(index, [])
    low = [round(min(p[i] for p in points), 4) for i in range(3)]
    high = [round(max(p[i] for p in points), 4) for i in range(3)]
    return low, high, counts[0], sorted({m.get("name", "Finition incorporée") for m in doc.get("materials", [])})


def connections(id, low, high):
    if id not in {"mur-auvent","facade","facade-arriere","barriere","muret","poutre-courte","poutre-moyenne","poutre-longue"}:
        return []
    kind = ("poutre" if id.startswith("poutre") else
            id if id in {"barriere", "muret"} else "mur")
    y = round((low[1] + high[1]) / 2, 4) if kind == "poutre" else 0
    return [{"id": end, "type": kind, "position": [x,y,0], "direction": [sign,0,0]}
            for end,x,sign in [("gauche",low[0],-1),("droite",high[0],1)]]


def vec(values):
    return "Vector3(" + ", ".join(str(x) for x in values) + ")"


def scene(id, name, size, low, high, points, collision):
    header = '[gd_scene format=3]\n\n[ext_resource type="PackedScene" path="res://bibliotheque/modeles/' + id + '.glb" id="1_modele"]\n'
    blocks = [header]
    if collision:
        blocks.append('[sub_resource type="BoxShape3D" id="BoxShape3D_asset"]\nsize = ' + vec(size) + '\n')
    blocks.append(f'[node name="{name.replace("/", "-")}" type="Node3D"]\nmetadata/aldoria_asset = "{id}"\n')
    blocks.append('[node name="Modele" parent="." instance=ExtResource("1_modele")]\n')
    if collision:
        center = [round((a+b)/2,4) for a,b in zip(low, high)]
        blocks.append('[node name="Corps" type="StaticBody3D" parent="."]\n')
        blocks.append('[node name="Volume" type="CollisionShape3D" parent="Corps"]\nposition = ' +
                      vec(center) + '\nshape = SubResource("BoxShape3D_asset")\n')
    if points:
        blocks.append('[node name="Connexions" type="Node3D" parent="."]\n')
        for p in points:
            angle = math.pi / 2 * p["direction"][0]
            blocks.append(f'[node name="{p["id"]}" type="Marker3D" parent="Connexions"]\nposition = ' +
                          vec(p["position"]) + f'\nrotation = Vector3(0, {angle}, 0)\nmetadata/type = "{p["type"]}"\n')
    (GODOT / f"{id}.tscn").write_text("\n".join(blocks))


def main():
    source = json.loads((ROOT / "catalogue-source.json").read_text())
    assets = []
    for id, name, category, subcategory, level, origin, *extras in source["assets"]:
        procedural = origin == "godot"
        url = f"modeles/{id}.glb" if procedural else f"../../godot/brune-environment/bibliotheque/modeles/{id}.glb"
        low, high, triangles, materials = measure(WEB / url)
        size = [round(b-a, 4) for a,b in zip(low,high)]
        points = connections(id, low, high)
        if procedural:
            native = (GODOT / f"{id}.tscn").read_text()
            collision = "Volumes simplifiés de Brune" if "CollisionShape3D" in native else "Aucune"
        else:
            box = origin == "finitions-maison" or id in {"maison","maison-brune","maison-sans-debords","fournil","halle","fontaine","fontaine-abimee","mur-auvent","soubassement"}
            collision = "Boîte statique" if box else "Aucune"
            scene(id, name, size, low, high, points, box)
        if origin == "finitions-maison":
            blender = "assets/environment-studio/sources/maisons-textures-discretes.blend"
            url += "?v=texture-detail"
        elif origin in {"godot", "village"}:
            blender = "assets/environment-studio/blender/brune.blend"
        else:
            blender = f"assets/environment-studio/sources/{origin}.blend"
        assets.append(dict(id=id, nom=name, categorie=category, sousCategorie=subcategory, niveau=level, url=url,
                           miniature=f"miniatures/{id}.webp", dimensions=size, bornes=[low,high],
                           triangles=triangles, materiaux=materials, statut=source.get("statuts", {}).get(id, "À tester" if procedural else "Proposition"),
                           collision=collision, connexions=points, famille=extras[1] if len(extras)>1 else None,
                           blender=blender,
                           godot=f"res://bibliotheque/{id}.tscn",
                           dependances=(["facade","facade-arriere","murs-lateraux","toiture","soubassement"]
                                        if id == "maison" else [])))
    materials_dir = GODOT / "materiaux"
    materials_dir.mkdir(exist_ok=True)
    for id,name,color,roughness,metallic in source["materials"]:
        channels = [round(int(color[i:i+2],16)/255,5) for i in (1,3,5)]
        values = ", ".join(str(x) for x in channels)
        (materials_dir / f"{id}.tres").write_text(f'[gd_resource type="StandardMaterial3D" format=3]\n\n[resource]\n'
                f'resource_name = "{name}"\nalbedo_color = Color({values}, 1)\nroughness = {roughness}\nmetallic = {metallic}\n')
    (WEB / "catalogue.json").write_text(json.dumps(dict(categories=source["categories"], assets=assets, materiaux=[
        dict(id=id, nom=name, couleur=color, rugosite=rough, metal=metal) for id,name,color,rough,metal in source["materials"]
    ]), indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
