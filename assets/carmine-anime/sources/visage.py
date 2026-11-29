"""Portrait taillé de Carmine, construit sur le squelette du prototype en mètres."""

import math

import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def pigment(name, html, roughness=0.82):
    rgb = [int(html[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [v / 12.92 if v < 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in rgb]
    mat = bpy.data.materials.new("Carmine animé · " + name)
    mat.diffuse_color = (*linear, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*linear, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Specular IOR Level"].default_value = 0.23
    return mat


def rigid(rig, name, points, faces, palette, slots):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    for mat in palette:
        mesh.materials.append(mat)
    for p, slot in zip(mesh.polygons, slots):
        p.material_index = slot
        if name.endswith(("Paupieres", "Sourcils", "Iris")) and p.normal.y > 0:
            p.flip()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = rig
    vg = obj.vertex_groups.new(name="Head")
    vg.add(list(range(len(points))), 1, "REPLACE")
    modifier = obj.modifiers.new("Tête de Carmine", "ARMATURE")
    modifier.object = rig
    return obj


def front_tree(obj, skip_ears=False):
    verts = [v.co for v in obj.data.vertices]
    faces = [
        p.vertices[:]
        for p in obj.data.polygons
        if not skip_ears or not (abs(p.center.x) > 0.087 and 1.545 < p.center.z < 1.656)
    ]
    return BVHTree.FromPolygons(verts, faces)


def front_y(tree, x, z, fallback=-0.12):
    hit = tree.ray_cast((x, -0.42, z), (0, 1, 0), 0.65)[0]
    return hit.y if hit else fallback


def smoothstep(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def portrait_point(point):
    """Modeler joues, arcade et mâchoire sur une même surface articulée."""
    x, y, z = point
    if z < 1.489:
        return Vector(point)
    neck = smoothstep((z - 1.489) / 0.045)
    front = smoothstep((-0.057 - y) / 0.040)
    side = 1 if x >= 0 else -1
    eyes = front * math.exp(-(((abs(x) - 0.031) / 0.0255) ** 4) - ((z - 1.628) / 0.021) ** 4)
    cheek = front * math.exp(-(((abs(x) - 0.044) / 0.024) ** 2) - ((z - 1.602) / 0.027) ** 2)
    jaw = front * math.exp(-(((abs(x) - 0.039) / 0.023) ** 2) - ((z - 1.545) / 0.023) ** 2)
    nose = front * math.exp(-((x / 0.016) ** 2) - ((z - 1.591) / 0.024) ** 2)
    mouth = front * math.exp(-((x / 0.035) ** 4) - ((z - 1.559) / 0.016) ** 2)
    corner = front * math.exp(-(((abs(x) - 0.021) / 0.011) ** 2) - ((z - 1.560) / 0.011) ** 2)
    # Descendre ensemble les pommettes et le regard élargit le front. Le
    # nez, le sillon de la lèvre et le volume du menton conservent leur continuité.
    lower = 0.0112 * math.exp(-(((z - 1.619) / 0.057) ** 4)) * front
    xx = (x + side * (abs(x) - 0.031) * eyes * 0.53) * (1 + 0.175 * neck)
    xx += side * (0.0055 * cheek + 0.0050 * jaw)
    yy = -0.032 + (y + 0.032) * (1 + 0.16 * neck) - 0.0058 * cheek + 0.0110 * nose + 0.0027 * mouth
    zz = z - lower + (z - 1.628) * eyes * 0.99 + corner * (0.0033 + 0.0006 * side)
    return Vector((xx, yy, zz))


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def complexion(point):
    x, y, z = point
    base = (0.831, 0.616, 0.455)
    front = smoothstep((-0.082 - y) / 0.035)
    # Le pigment court sur les points de la vraie lèvre et s’estompe dans
    # la peau aux commissures. Aucun décalque ne se superpose à la bouche.
    u = min(1, abs(x) / 0.0245)
    volume = 1 - u**1.7
    line = 1.56025 + 0.00075 * u
    above = 0.0067 * volume + 0.001 * volume * math.exp(-(((u - 0.36) / 0.2) ** 2))
    below = 0.007 * volume
    if front and u < 1 and line - below - 0.001 < z < line + above + 0.001:
        edge = min(z - line + below, line + above - z)
        coverage = smoothstep((edge + 0.00065) / 0.002) * smoothstep((1 - u) / 0.13) * front
        lip = mix((0.692, 0.447, 0.355), (0.787, 0.535, 0.431), smoothstep((line + 0.0014 - z) / 0.003))
        lip = mix(lip, (0.550, 0.346, 0.284), 0.5 * math.exp(-(((z - line) / 0.001) ** 2)))
        return mix(base, lip, coverage)
    # La couleur chaude sous la pommette reste un seul ton continu.
    warmth = front * 0.24 * math.exp(-(((abs(x) - 0.051) / 0.016) ** 2) - ((z - 1.598) / 0.012) ** 2)
    return mix(base, (0.853, 0.575, 0.421), warmth)


def skin_and_hands(skin, rig, material):
    bm = bmesh.new()
    bm.from_mesh(skin.data)
    covered = [
        v for v in bm.verts if 1.27 < v.co.z < 1.515 and abs(v.co.x) > (0.091 if v.co.y > -0.04 else 0.098)
    ]
    bmesh.ops.delete(bm, geom=covered, context="VERTS")
    bm.to_mesh(skin.data)
    bm.free()
    mesh = skin.data
    mesh.materials.clear()
    mesh.materials.append(material)
    for poly in mesh.polygons:
        poly.material_index = 0
        poly.use_smooth = True
    colors = mesh.color_attributes.new(name="Pigment", type="BYTE_COLOR", domain="POINT")
    mesh.color_attributes.active_color = colors
    nodes = material.node_tree.nodes
    attr = nodes.new("ShaderNodeVertexColor")
    attr.layer_name = colors.name
    material.node_tree.links.new(attr.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
    bones = {
        b.name: b for b in rig.data.bones if b.name.startswith(("Thumb", "Index", "Middle", "Ring", "Pinky"))
    }
    for v in mesh.vertices:
        p = v.co.copy()
        colors.data[v.index].color_srgb = (*complexion(p), 1)
        if abs(p.x) < 0.40:
            v.co = portrait_point(p)
        else:
            offset = Vector((0, 0, 0))
            for g in v.groups:
                b = bones.get(skin.vertex_groups[g.group].name)
                if b:
                    axis = b.tail_local - b.head_local
                    projection = b.head_local + axis * min(
                        1, max(0, (p - b.head_local).dot(axis) / axis.length_squared)
                    )
                    offset += (p - projection) * (0.104 * g.weight)
            v.co = p + offset
    mesh.update()
    # La main conserve les boucles de ses trente phalanges. Simplifier les
    # joues et les oreilles séparément conserve la prise sur la corde.
    bpy.ops.object.select_all(action="DESELECT")
    skin.select_set(True)
    bpy.context.view_layer.objects.active = skin
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    for v in mesh.vertices:
        v.select = abs(v.co.x) > 0.37
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.separate(type="SELECTED")
    bpy.ops.object.mode_set(mode="OBJECT")
    hands = next(o for o in bpy.context.selected_objects if o != skin)
    hands.select_set(False)
    dec = skin.modifiers.new("Grands plans du visage", "DECIMATE")
    dec.ratio = 0.28
    dec.use_collapse_triangulate = True
    bpy.ops.object.modifier_move_to_index(modifier=dec.name, index=0)
    bpy.ops.object.modifier_apply(modifier=dec.name)
    hands.select_set(True)
    bpy.ops.object.join()
    for f in skin.data.polygons:
        f.use_smooth = True
    skin.data.update()


def eyes_and_brows(rig, skin, eyes, colors):
    for v in eyes.data.vertices:
        v.co = portrait_point(v.co)
    eyes.data.update()
    eyes.data.materials.clear()
    eyes.data.materials.append(colors["ivoire"])
    for f in eyes.data.polygons:
        f.use_smooth = True
    eye = front_tree(eyes)
    derma = front_tree(skin)
    points = []
    faces = []
    slots = []
    for side in (-1, 1):
        cx = portrait_point((side * 0.030, -0.121, 1.628)).x
        visible = []
        for k in range(79):
            z = 1.582 + k * 0.0008
            if front_y(eye, cx, z, 1) < front_y(derma, cx, z):
                visible.append(z)
        if not visible:
            raise ValueError("L'orbite ne découvre plus le globe de l’œil")
        cz = (min(visible) + max(visible)) * 0.5 + 0.0005
        # Les anneaux colorés épousent la cornée et passent derrière le bord
        # réel des paupières. Une seule touche claire reste lisible de face.
        rings = []
        for rx, rz, depth in (
            (0.0135, 0.0135, 0.00055),
            (0.0115, 0.0120, 0.00072),
            (0.0059, 0.0081, 0.00083),
        ):
            ring = []
            for i in range(16):
                a = math.tau * i / 16
                x = cx + rx * math.cos(a)
                z = cz + rz * math.sin(a)
                ring.append(len(points))
                points.append((x, front_y(eye, x, z) - depth, z))
            rings.append(ring)
        for j, (outer, inner) in enumerate(zip(rings, rings[1:])):
            for i in range(16):
                k = (i + 1) % 16
                faces.append((outer[i], outer[k], inner[k], inner[i]))
                slots.append(0 if j == 0 else (1 if i < 8 else 2))
        faces.append(tuple(rings[-1]))
        slots.append(0)
        ring = []
        for i in range(8):
            a = math.tau * i / 8
            x = cx - 0.0035 + 0.00235 * math.cos(a)
            z = cz + 0.0034 + 0.00215 * math.sin(a)
            ring.append(len(points))
            points.append((x, front_y(eye, x, z) - 0.0011, z))
        faces.append(tuple(ring))
        slots.append(3)
    iris = rigid(
        rig,
        "CarmineAnime_Regard",
        points,
        faces,
        [colors[k] for k in ("brun", "regard", "ambre", "ivoire")],
        slots,
    )
    for f in iris.data.polygons:
        f.use_smooth = True

    points = []
    faces = []
    slots = []
    # Le relief sous le sourcil tourne rapidement entre l'arcade et la tempe.
    # Échantillonner tout le ruban garde sa base devant la peau, y compris
    # sur les grandes facettes qui coupent obliquement le tracé.
    path = (
        (0.0115, 1.6428, 0.0016),
        (0.020, 1.6446, 0.0036),
        (0.031, 1.6460, 0.0041),
        (0.043, 1.6470, 0.00345),
        (0.050, 1.6449, 0.0024),
        (0.054, 1.6426, 0.00078),
    )
    splits = 6
    for side in (-1, 1):
        route = []
        for i, (x, z, w) in enumerate(path):
            z += 0.0015 * math.sin(i * math.pi / (len(path) - 1)) if side < 0 else 0
            q = portrait_point((side * x, -0.123, z))
            route.append((q.x, q.z, w))
        stations = []
        for start, end in zip(route, route[1:]):
            for j in range(splits):
                stations.append(mix(start, end, j / splits))
        stations.append(route[-1])
        for i, (x, z, w) in enumerate(stations):
            idx = len(points)
            for dz, lift in ((-w, 0.00105), (-0.12 * w, 0.00205), (0.40 * w, 0.0018), (w, 0.00105)):
                zz = z + dz
                y = min(
                    front_y(derma, x + dx, zz + diff)
                    for dx in (-0.00084, 0, 0.00084)
                    for diff in (-0.00090, 0, 0.00090)
                )
                points.append((x, y - lift, zz))
            if i:
                for band in range(3):
                    k = idx + band
                    faces.append((k - 4, k, k + 1, k - 3))
                    slots.append(int(band == 2))
    rigid(rig, "CarmineAnime_Sourcils", points, faces, [colors["brun"], colors["chatain"]], slots)


def haircut(rig, skin, palette):
    # Le moule crânien du premier hybride conserve le volume de la coiffure.
    # Le visage visible est reconstruit ensuite à partir de son propre patron.
    verts = []
    for v in skin.data.vertices:
        x, y, z = v.co
        t = smoothstep((z - 1.49) / 0.045)
        verts.append((x * (1 + 0.175 * t), -0.032 + (y + 0.032) * (1 + 0.16 * t), z))
    faces = [
        p.vertices[:]
        for p in skin.data.polygons
        if p.center.z > 1.53 and not (abs(p.center.x) > 0.073 and p.center.z < 1.647)
    ]
    skull = BVHTree.FromPolygons(verts, faces)
    center = Vector((0, -0.034, 1.634))

    def hairline(phi):
        a = abs(math.atan2(math.sin(phi), math.cos(phi)))
        return 1.32 + 0.70 * max(0, -math.cos(phi)) + 0.265 * math.exp(-(((a - 1.01) / 0.24) ** 2))

    def scalp(theta, phi, shell):
        ray = Vector(
            (
                0.097 * math.sin(theta) * math.sin(phi),
                -0.125 * math.sin(theta) * math.cos(phi),
                0.116 * math.cos(theta),
            )
        ).normalized()
        hit = skull.ray_cast(center + ray * 0.32, -ray, 0.284)[0]
        return (hit if hit is not None else center + ray * 0.095) + ray * shell

    # Une seule surface fermée : les arêtes et les pointes sont les limites
    # des masses sculptées elles-mêmes. L’épi décentré entraîne le mouvement
    # des faces supérieures et continue sur les tempes et la nuque.
    bounds = (-178, -151, -120, -92, -66, -36, -17, 17, 52, 72, 97, 125, 153, 182)
    depths = (0.13, 0.16, 0.10, 0.20, 0.075, 0.035, 0.26, 0.082, 0.035, 0.14, 0.09, 0.20, 0.11)
    aspect = (1, 2, 2, 3, 2, 3, 3, 2, 2, 1, 2, 2, 1)
    sections = ((0.0, 0.0, -0.066), (0.32, 0.84, 0.015), (0.62, 0.64, 1.0))
    levels = (0.15, 0.34, 0.55, 0.75, 0.89, 1.0)
    columns = len(depths) * len(sections)
    points = [(-0.032, -0.002, 1.7525)]
    faces = []
    slots = []
    for j, t in enumerate(levels):
        for k, (lo, hi) in enumerate(zip(bounds, bounds[1:])):
            for col, (u, crest, tooth) in enumerate(sections):
                final = math.radians(lo + (hi - lo) * u)
                forehead = max(0, math.cos(final))
                twist = 0.91 + 0.29 * math.cos(final - 0.60)
                # La large mèche traverse le front en biais ; la tempe dégagée
                # remonte de l’autre côté et évite une frange en dents régulières.
                swept = (0.28 * forehead**3 + 0.15 * forehead * max(0, tooth)) * t**2
                phi = final - twist * (1 - t) ** 1.16 - 0.19 * math.sin(math.pi * t) + swept
                smooth = hairline(final) - forehead * (0.11 - 0.13 * math.sin(final + 0.15))
                end = smooth + (depths[k] * tooth if tooth >= 0 else tooth)
                theta = smooth * t + (end - smooth) * t**3
                body = 0.009 + 0.008 * (1 - t) + 0.0009 * math.cos(final + 1.2)
                flared = 0.0073 * max(0, tooth) * t**4
                vault = 0.0063 * crest * math.sin(math.pi * t) ** 0.68
                pos = scalp(theta, phi, body + flared + vault)
                pos.x -= 0.029 * (1 - t) ** 1.8
                pos.y += 0.023 * (1 - t) ** 1.8
                crown = math.exp(-(((t - 0.32) / 0.24) ** 2)) * (max(0, math.cos(phi + 1.0)) ** 5)
                pos.z += 0.010 * crown
                pos.x -= 0.004 * crown
                points.append(tuple(pos))
        for col in range(columns):
            a = 1 + j * columns + col
            b = 1 + j * columns + (col + 1) % columns
            group, slice_ = divmod(col, 3)
            tone = aspect[group]
            if slice_ == 0:
                slot = max(1, tone - 1)
            elif slice_ == 1:
                slot = tone if j not in (0, 5) else max(1, tone - 1)
            else:
                slot = 1 if j < 4 else 0
            if j:
                faces.append((a - columns, a, b, b - columns))
                slots.append(min(2, slot))
            else:
                faces.append((0, a, b))
                slots.append(min(2, slot))
    lower = 1 + (len(levels) - 1) * columns
    end = len(points)
    for i in range(columns):
        p = Vector(points[lower + i])
        p -= (p - center).normalized() * 0.011
        p.z += 0.0025
        points.append(tuple(p))
    for i in range(columns):
        k = (i + 1) % columns
        faces.append((lower + i, end + i, end + k, lower + k))
        slots.append(0)
    faces.append(tuple(end + i for i in reversed(range(columns))))
    slots.append(0)
    # Cinq mèches épaisses débordent librement du crâne. Leur ventre traverse
    # la masse principale avant que leurs deux versants se rejoignent en pointe.
    tufts = (
        (-1.96, 1.13, (-0.032, 0.018, 0.025), 0.027),
        (-2.38, 0.82, (-0.026, 0.036, 0.034), 0.031),
        (-0.92, 0.52, (-0.023, 0.006, 0.035), 0.030),
        (2.40, 1.08, (0.025, 0.028, 0.025), 0.026),
        (1.55, 1.19, (0.025, -0.009, 0.015), 0.017),
        (3.04, 1.16, (0.009, 0.035, 0.016), 0.022),
    )
    for phi, theta, delta, width in tufts:
        path = [
            scalp(theta - 0.40, phi - 0.18, 0.006),
            scalp(theta - 0.05, phi - 0.03, 0.013) + Vector(delta) * 0.13,
            scalp(theta + 0.06, phi + 0.04, 0.013) + Vector(delta),
        ]
        normal = (path[1] - center).normalized()
        tangent = (path[2] - path[0]).normalized()
        across = tangent.cross(normal).normalized()
        rings = []
        for index, (pos, w, rise) in enumerate(((path[0], width * 0.68, -0.001), (path[1], width, 0.008))):
            ring = []
            for side, lift in ((-1, -0.003), (-0.18, rise), (1, -0.003), (0.16, -0.012)):
                ring.append(len(points))
                points.append(tuple(pos + across * (side * w) + normal * lift))
            if rings:
                for j, slot in enumerate((2, 1, 0, 0)):
                    faces.append((rings[-1][j], ring[j], ring[(j + 1) % 4], rings[-1][(j + 1) % 4]))
                    slots.append(slot)
            rings.append(ring)
        end = len(points)
        points.append(tuple(path[2]))
        for j, slot in enumerate((2, 1, 0, 0)):
            faces.append((rings[-1][j], end, rings[-1][(j + 1) % 4]))
            slots.append(slot)
        faces.append(tuple(reversed(rings[0])))
        slots.append(0)
    rigid(rig, "CarmineAnime_Cheveux_Meches", points, faces, palette, slots)


def sculpter_proportions(objects):
    """Agrandir le portrait autour de la nuque, avec une transition sur le cou."""
    for obj in objects:
        for vertex in obj.data.vertices:
            x, y, z = vertex.co
            if z <= 1.49:
                continue
            neck = smoothstep((z - 1.49) / 0.037)
            # L'ampleur est répartie vers la nuque et les tempes. Conserver
            # le dégagement devant le nez pour la flèche lors de la décoche.
            vertex.co = (x * (1 + 0.51 * neck), y + (y + 0.092) * 0.32 * neck, z + (z - 1.495) * 0.56 * neck)
        obj.data.update()


def appliquer(rig):
    skin = next(o for o in rig.children if o.name.startswith("Peau ·"))
    eyes = next(o for o in rig.children if o.name.startswith("Yeux ·"))
    for obj in list(rig.children):
        if obj.name.startswith(("Cheveux ·", "Sourcils ·", "Cils ·")):
            bpy.data.objects.remove(obj, do_unlink=True)
    colors = {
        key: pigment(name, value)
        for key, name, value in (
            ("peau", "peau ambrée", "D39B70"),
            ("regard", "regard noisette", "50382D"),
            ("ambre", "ambre des yeux", "986936"),
            ("ivoire", "ivoire des yeux", "F5E6C9"),
            ("brun", "bois sombre", "41302F"),
            ("chatain", "châtain", "714B36"),
            ("reflet", "ambre des mèches", "9A6C48"),
        )
    }
    haircut(rig, skin, [colors["brun"], colors["chatain"], colors["reflet"]])
    skin_and_hands(skin, rig, colors["peau"])
    eyes_and_brows(rig, skin, eyes, colors)
    sculpter_proportions([skin, eyes, *[o for o in rig.children if o.name.startswith("CarmineAnime_")]])
