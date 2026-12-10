"""Construit le catalogue mesuré et les scènes Godot qui référencent les GLB."""
import json
import math
from pathlib import Path
import struct

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent
WEB = REPO / "essais/environment-studio"
GODOT = REPO / "godot/brune-environment/bibliotheque"
MOBILIER_BRUNE = {"banc", "barriere", "caisse", "charrette", "forge", "lampadaire", "muret", "tonneau", "tour"}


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


def partager_atlas_mobilier(path):
    """Replace the GLB exporter's repeated PNGs with one asset shared by the studio."""
    data = path.read_bytes()
    length = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20+length])
    textures = doc.get("textures", [])
    images = doc.get("images", [])
    image_ids = set()
    for surface in doc["materials"]:
        if surface.get("name", "").startswith("Mobilier de Brune"):
            index = surface["pbrMetallicRoughness"]["baseColorTexture"]["index"]
            image_ids.add(textures[index]["source"])
            surface["name"] = "Mobilier de Brune"
    ranges = {images[i]["bufferView"] for i in image_ids if "bufferView" in images[i]}
    if not ranges:
        return
    raw = data[28+length:]
    buffer = bytearray()
    for i, view in enumerate(doc["bufferViews"]):
        start = view.get("byteOffset", 0)
        size = view["byteLength"]
        view["byteOffset"] = len(buffer)
        view["byteLength"] = 4 if i in ranges else size
        buffer.extend(bytes(4) if i in ranges else raw[start:start+size])
        buffer.extend(bytes(-len(buffer) % 4))
    shared = min(image_ids)
    images[shared] = {"uri": "../../../assets/materiaux/brune/mobilier-brune.png"}
    index_images = {}
    doc["images"] = []
    for i, image in enumerate(images):
        if i not in image_ids or i == shared:
            index_images[i] = len(doc["images"])
            doc["images"].append(image)
    for texture in textures:
        texture["source"] = index_images.get(texture["source"], index_images[shared])
    doc["buffers"][0]["byteLength"] = len(buffer)
    header = json.dumps(doc, ensure_ascii=False, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    path.write_bytes(struct.pack("<4sIIII", b"glTF", 2, 28+len(header)+len(buffer), len(header), 0x4e4f534a)
                     + header + struct.pack("<II", len(buffer), 0x004e4942) + buffer)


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
    if collision == "Cylindre statique":
        blocks.append('[sub_resource type="CylinderShape3D" id="Shape_asset"]\nradius = 2.37\nheight = 1.49\n')
    elif collision:
        blocks.append('[sub_resource type="BoxShape3D" id="BoxShape3D_asset"]\nsize = ' + vec(size) + '\n')
    blocks.append(f'[node name="{name.replace("/", "-")}" type="Node3D"]\nmetadata/aldoria_asset = "{id}"\n')
    blocks.append('[node name="Modele" parent="." instance=ExtResource("1_modele")]\n')
    if collision:
        cylinder = collision == "Cylindre statique"
        center = [0, .745, 0] if cylinder else [round((a+b)/2,4) for a,b in zip(low, high)]
        shape = "Shape_asset" if cylinder else "BoxShape3D_asset"
        blocks.append('[node name="Corps" type="StaticBody3D" parent="."]\n')
        blocks.append('[node name="Volume" type="CollisionShape3D" parent="Corps"]\nposition = ' +
                      vec(center) + f'\nshape = SubResource("{shape}")\n')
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
        if id in MOBILIER_BRUNE:
            partager_atlas_mobilier(WEB / url)
        low, high, triangles, materials = measure(WEB / url)
        size = [round(b-a, 4) for a,b in zip(low,high)]
        points = connections(id, low, high)
        if procedural:
            native = (GODOT / f"{id}.tscn").read_text()
            collision = "Volumes simplifiés de Brune" if "CollisionShape3D" in native else "Aucune"
        else:
            box = origin == "finitions-maison" or id in {"fournil","halle","fontaine","fontaine-abimee","mur-auvent","soubassement"}
            collision = "Cylindre statique" if id == "fontaine-patinee" else "Boîte statique" if box else "Aucune"
            scene(id, name, size, low, high, points, collision if collision != "Aucune" else None)
        if origin in {"finitions-maison", "finitions-pieces"}:
            blender = "assets/environment-studio/sources/maisons-textures-discretes.blend"
            url += "?v=bois-de-bout"
        elif origin in {"godot", "village"}:
            blender = "assets/environment-studio/blender/brune.blend"
            if id in MOBILIER_BRUNE:
                url += "?v=mobilier-brune"
        else:
            blender = f"assets/environment-studio/sources/{origin}.blend"
        if id == "fontaine-patinee":
            url += "?v=atlas-patine"
        version_miniature = "?v=pieces-texturees" if origin == "finitions-pieces" else ""
        if id in MOBILIER_BRUNE:
            version_miniature = "?v=mobilier-brune"
        if id == "banc":
            url = url.split("?")[0] + "?v=mobilier-brune-socles-etages"
            version_miniature = "?v=mobilier-brune-socles-etages"
        assets.append(dict(id=id, nom=name, categorie=category, sousCategorie=subcategory, niveau=level, url=url,
                           miniature=f"miniatures/{id}.webp{version_miniature}", dimensions=size, bornes=[low,high],
                           triangles=triangles, materiaux=materials, statut=source.get("statuts", {}).get(id, "À tester" if procedural else "Proposition"),
                           collision=collision, connexions=points, famille=extras[1] if len(extras)>1 else None,
                           blender=blender,
                           godot=f"res://bibliotheque/{id}.tscn",
                           dependances=[]))
    materials_dir = GODOT / "materiaux"
    materials_dir.mkdir(exist_ok=True)
    swatches = []
    for id,name,color,roughness,metallic in source["materials"]:
        channels = [round(int(color[i:i+2],16)/255,5) for i in (1,3,5)]
        filename = f"{id}-brune.png"
        image = REPO / "assets/materiaux/brune" / filename
        sample = dict(id=id, nom=name, couleur=color, rugosite=roughness, metal=metallic)
        resource = f'[resource]\nresource_name = "{name}"\n'
        if image.is_file():
            path = f"bibliotheque/materiaux/{filename}"
            sample["miniature"] = f"../../assets/materiaux/brune/{filename}"
            (materials_dir / filename).write_bytes(image.read_bytes())
            resource = (f'[ext_resource type="Texture2D" path="res://{path}" id="1_texture"]\n\n'
                        + resource + 'albedo_texture = ExtResource("1_texture")\n')
        else:
            values = ", ".join(str(x) for x in channels)
            resource += f'albedo_color = Color({values}, 1)\n'
        (materials_dir / f"{id}.tres").write_text('[gd_resource type="StandardMaterial3D" format=3]\n\n'
                + resource + f'roughness = {roughness}\nmetallic = {metallic}\n')
        swatches.append(sample)
    (WEB / "catalogue.json").write_text(json.dumps(dict(categories=source["categories"], assets=assets,
                                                        materiaux=swatches), indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
