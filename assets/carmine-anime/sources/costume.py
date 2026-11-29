"""Troisième patron de Carmine, pour Blender 4.5.5.

Les points d'appui proviennent de la tenue de référence en A-pose. Les surfaces
visibles, leurs pans biseautés et les armes sont construits dans ce module.
"""

from math import sin, cos, pi, tau, atan2
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def clamp(x):
    return min(1, max(0, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def blend(a, b, t):
    return a * (1 - t) + b * t


def between(a, b, t):
    return {k: v for k, v in [(a, 1 - t), (b, t)] if v > 1e-7}


def weights(obj, v):
    return {obj.vertex_groups[g.group].name: g.weight for g in v.groups if g.weight > 0}


def sample(obj, i):
    v = obj.data.vertices[i]
    return v.co.copy(), weights(obj, v)


def hsv_linear(s):
    x = int(s, 16) / 255
    return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4


def colours():
    choices = {
        "lin": ("Lin crème", "ecd5a9", 0.87, 0),
        "ivoire": ("Ivoire du revers", "fff0cc", 0.82, 0),
        "bord": ("Galon de lin", "cfb78a", 0.88, 0),
        "braies": ("Braies d’ardoise", "55515b", 0.90, 0),
        "cuir": ("Cuir brun", "7e513d", 0.74, 0),
        "cuir2": ("Cuir fauve", "a26b47", 0.68, 0),
        "noir": ("Tranche de cuir", "473339", 0.85, 0),
        "carmin": ("Drap carmin", "9d2d42", 0.91, 0),
        "grenat": ("Envers bordeaux", "651f35", 0.93, 0),
        "or": ("Épaulière en laiton", "d9a45a", 0.52, 0.30),
        "bronze": ("Laiton vieilli", "a87940", 0.60, 0.27),
        "soie": ("Brodé d’ocre", "e8ba73", 0.70, 0.08),
        "acier": ("Acier gris bleu", "9baeb0", 0.37, 0.51),
        "fil": ("Biseau d’acier", "d4ded9", 0.33, 0.49),
        "if": ("Bois d’if", "a87948", 0.74, 0),
        "corde": ("Corde de chanvre", "e4cfaa", 0.85, 0),
    }
    out = {}
    for key, (name, h, rough, metal) in choices.items():
        m = bpy.data.materials.new("Animé · " + name)
        rgba = tuple(hsv_linear(h[i : i + 2]) for i in (0, 2, 4)) + (1,)
        m.diffuse_color = rgba
        m.roughness = rough
        m.metallic = metal
        m.use_nodes = True
        bs = m.node_tree.nodes.get("Principled BSDF")
        bs.inputs["Base Color"].default_value = rgba
        bs.inputs["Roughness"].default_value = rough
        bs.inputs["Metallic"].default_value = metal
        bs.inputs["Specular IOR Level"].default_value = 0.30
        out[key] = m
    return out


class Surface:
    def __init__(self, name, bone="Chest"):
        self.name = name
        self.bone = bone
        self.coords = []
        self.weights = []
        self.polys = []
        self.colors = []
        self.smooth = []
        self.wind_shapes = {}

    def vert(self, p, w=None):
        self.coords.append(tuple(p))
        w = self.bone if w is None else w
        self.weights.append({w: 1.0} if isinstance(w, str) else w)
        return len(self.coords) - 1

    def face(self, inds, color, soft=False):
        self.polys.append(tuple(inds))
        self.colors.append(color)
        self.smooth.append(soft)

    def grid(self, data, color, closed=False, reverse=False, soft=False):
        rows = [[self.vert(p, w) for p, w in row] for row in data]
        n = len(data[0])
        for j in range(len(rows) - 1):
            for i in range(n if closed else n - 1):
                k = (i + 1) % n
                inds = [rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i]]
                self.face(inds[::-1] if reverse else inds, color(j, i) if callable(color) else color, soft)
        return rows

    def rod(self, points, radius, mat, ws=None, faces=6, closed=False):
        path = [Vector(p) for p in points]
        n = len(path)
        rows = []
        basis = None
        for i, p in enumerate(path):
            r = radius[i] if isinstance(radius, list) else radius
            axis = (path[(i + 1) % n] if i < n - 1 or closed else p) - (
                path[(i - 1) % n] if i or closed else p
            )
            axis.normalize()
            if basis is None:
                basis = X if abs(axis.x) < 0.85 else Y
            basis = (basis - axis * axis.dot(basis)).normalized()
            b = axis.cross(basis)
            rows.append(
                [
                    (p + r * (basis * cos(tau * k / faces) + b * sin(tau * k / faces)), ws[i] if ws else None)
                    for k in range(faces)
                ]
            )
        if closed:
            rows.append(rows[0])
        ids = self.grid(rows, mat, True)
        if not closed:
            self.face(ids[0][::-1], mat)
            self.face(ids[-1], mat)

    def emit(self, rig, mats):
        mesh = bpy.data.meshes.new(self.name + " · coupe animée")
        mesh.from_pydata(self.coords, [], self.polys)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        keys = list(dict.fromkeys(self.colors))
        for k in keys:
            mesh.materials.append(mats[k])
        for poly, k, sm in zip(mesh.polygons, self.colors, self.smooth):
            poly.material_index = keys.index(k)
            poly.use_smooth = sm
        groups = {}
        for i, ws in enumerate(self.weights):
            for name, v in ws.items():
                if name not in groups:
                    if name not in rig.data.bones:
                        raise ValueError("Os absent " + name)
                    groups[name] = obj.vertex_groups.new(name=name)
                groups[name].add([i], v, "REPLACE")
        obj.parent = rig
        mod = obj.modifiers.new("Armature", "ARMATURE")
        mod.object = rig
        if self.wind_shapes:
            obj.shape_key_add(name="Basis", from_mix=False)
            for label, offsets in self.wind_shapes.items():
                shape = obj.shape_key_add(name=label, from_mix=False)
                shape.slider_min = -1 if label.startswith("Pli") else 0
                for point, offset in zip(shape.data, offsets):
                    point.co += offset
        return obj

    def tree(self):
        return BVHTree.FromPolygons(self.coords, self.polys)


def chest(z):
    if z < 1.19:
        return between("Hips", "Spine", smooth((z - 0.965) / 0.22))
    return between("Spine", "Chest", smooth((z - 1.19) / 0.16))


def grid_from(obj, n, rr, cc, start, transform):
    result = []
    for j in rr:
        row = []
        for k in cc:
            p, w = sample(obj, start + j * n + k)
            row.append((transform(p, j, k), w))
        result.append(row)
    return result


def cut_ring(row, dilation, center=None):
    center = center or sum((p for p, w in row), Vector((0, 0, 0))) / len(row)
    return [(center + (p - center) * dilation, w) for p, w in row]


def shell_width(p, factor, depth):
    return Vector((p.x * factor, p.y * depth, p.z))


def garments(old):
    made = []

    def part(name, bone="Chest"):
        p = Surface(name, bone)
        made.append(p)
        return p

    tunic = part("Carmine_Tunique")
    src = old[tunic.name]
    rings = [0, 1, 2, 5, 9, 12, 14, 16, 17]
    cols = [0, 2, 5, 9, 14, 18, 22, 27, 31, 34, 36]
    for side in range(2):

        def skirt(p, j, k):
            a = atan2(p.x, -p.y)
            amount = smooth((1.035 - p.z) / 0.30)
            octagon = 1 + 0.10 * (1 - max(abs(sin(a)), abs(cos(a)))) * amount
            return Vector(
                (
                    p.x * octagon * (1 + 0.055 * amount),
                    p.y * octagon * (1 + 0.06 * amount),
                    p.z + 0.010 * amount * (1.0 - abs(sin(2 * a))),
                )
            )

        surface = grid_from(src, 37, rings, cols, 666 * side, skirt)
        tunic.grid(surface, lambda j, i: "bord" if j == 0 else "lin")
        # Ourlet retourné, avec épaisseur de silhouette sur les pans ouverts.
        row = surface[0]
        inside = [(Vector((p.x * 0.973, p.y * 0.968, p.z + 0.008)), w) for p, w in row]
        tunic.grid([inside, row], "bord")
        for k in [0, -1]:
            edge = [row[k] for row in surface[:5]]
            tunic.grid([edge, [(p * 0.998 + Vector((0, 0.002, 0)), w) for p, w in edge]], "bord")
    start = 1332
    # Le dernier rang du corsage est la découpe du col, suivie dans l'archive
    # des passepoils et des points de fil qui ne sont pas repris dans ce patron.
    body_count = 22
    c = [0, 3, 7, 12, 18, 24, 29, 33, 36, 39, 43, 48, 54, 60, 65, 69]
    rows = sorted(
        set([0, 2, 5, 8, 11, 14, 17, body_count - 4, body_count - 3, body_count - 2, body_count - 1])
    )
    rows = [r for r in rows if 0 <= r < body_count]

    def torso(p, j, k):
        a = atan2(p.x, -p.y)
        q = 0.65 + 0.35 * sin(a) ** 2
        gain = (0.018 + 0.045 * max(0, 1 - abs(p.z - 1.31) / 0.22)) * q if j < body_count - 3 else 0
        v = shell_width(p, 1 + gain, 1 + gain * 0.72)
        if j < body_count - 3:
            # Les rayons latéraux de l'ancien plastron pouvaient atteindre
            # le bras à travers l'emmanchure. La manche en assure le volume.
            v.x = max(-0.221, min(0.221, v.x))
        return v

    body = grid_from(src, 72, rows, c, start, torso)
    tunic.grid(body, "lin", True)
    collar = body[-1]
    tunic.rod([p for p, w in collar], 0.004, "ivoire", [w for p, w in collar], 5, True)
    yokes = []
    for s in [".L", ".R"]:
        # La jonction de manche suit le deltoïde anatomique et ferme l'emmanchure
        # dans les grands gestes. Le profil seul conserve son raccord fin.
        o = old["Carmine_Empiècement" + s]
        y = part(o.name)
        for v in o.data.vertices:
            y.vert(v.co, weights(o, v))
        for f in o.data.polygons:
            y.face(f.vertices, "lin", True)
        yokes.append(y)
        for base, n, rs, col, scale in [
            ("Carmine_Manche", 32, [0, 1, 3, 5, 7, 9, 11, 13, 16], "lin", 1.20),
            ("Carmine_Braies", 32, [0, 1, 3, 5, 6, 8, 10, 12, 14], "braies", 1.00),
            ("Carmine_Brassard", 32, [0, 1, 2, 4, 6, 7, 8, 9], "cuir", 1.10),
        ]:
            o = old[base + s]
            p = part(o.name)
            cc = [0, 3, 7, 9, 13, 16, 19, 23, 25, 29]
            lines = grid_from(o, n, rs, cc, 0, lambda v, j, k: v)
            # Le volume ample s'arrête au revers du brassard. Le lin rentre
            # dans le cuir au lieu de traverser ses grandes faces biseautées.
            lines = [
                cut_ring(
                    row, scale if not base.endswith("Manche") else blend(scale, 0.82, smooth((rs[i] - 9) / 4))
                )
                for i, row in enumerate(lines)
            ]
            if base.endswith("Brassard"):
                # Un seul revers fort en haut du canon. Le bord du poignet
                # garde son rayon d'origine pour laisser les deux prises libres.
                lines = [cut_ring(row, k) for row, k in zip(lines, (1.08, 1.14, 1.13, 1.08, 1.04, 1, 1, 1))]
                p.grid(
                    lines, lambda j, i: "noir" if j in [0, 5] else "cuir2" if j in [1, 6] else "cuir", True
                )
            else:
                p.grid(lines, col, True, soft=base.endswith("Braies"))
    trees = [tunic.tree()] + [p.tree() for p in yokes]

    def sewn(x, z, side=-1):
        hits = []
        for tree in trees:
            v = tree.ray_cast(Vector((x, side * 0.65, z)), Vector((0, -side, 0)), 1.0)[0]
            if v is not None:
                hits.append(v.y)
        return (min(hits) if side < 0 else max(hits)) if hits else side * 0.10

    harness = part("Carmine_Baudrier")
    # Recoupe le baudrier sur chaque triangle du plastron. La même arête,
    # les mêmes poids et la même flexion empêchent les découpes au sternum.
    from mathutils.geometry import tessellate_polygon

    for source in [tunic] + yokes:
        polys, inks, soft = source.polys, source.colors, source.smooth
        source.polys = []
        source.colors = []
        source.smooth = []
        for face, ink, sm in zip(polys, inks, soft):
            points = [Vector(source.coords[k]) for k in face]
            for tri in tessellate_polygon([points]):
                source.face([face[k] for k in tri], ink, sm)

    def mix_node(a, b, t):
        p, w = a
        q, v = b
        names = w.keys() | v.keys()
        return p.lerp(q, t), {k: blend(w.get(k, 0), v.get(k, 0), t) for k in names}

    def clip(poly, field):
        out = []
        for a, b in zip(poly[-1:] + poly[:-1], poly):
            va, vb = field(a[0]), field(b[0])
            if (va >= 0) != (vb >= 0):
                out.append(mix_node(a, b, va / (va - vb)))
            if vb >= 0:
                out.append(b)
        return out

    origin = Vector((-0.152, 0, 1.006))
    direction = Vector((0.3, 0, 0.46)).normalized()
    normal = Vector((direction.z, 0, -direction.x))

    def axis(p):
        return (p - origin).dot(direction)

    def lateral(p):
        return (p - origin).dot(normal)

    for side in [-1, 1]:
        for source in [tunic] + yokes:
            for face in source.polys:
                corners = [Vector(source.coords[k]) for k in face]
                if all(v.y * side <= 0.021 for v in corners):
                    continue
                for tri in tessellate_polygon([corners]):
                    poly = [(corners[k], source.weights[face[k]]) for k in tri]
                    for k, test in enumerate(
                        [
                            lambda p: axis(p),
                            lambda p: 0.545 - axis(p),
                            lambda p: lateral(p) + 0.032,
                            lambda p: 0.032 - lateral(p),
                            lambda p: side * p.y - 0.020,
                        ]
                    ):
                        if not poly:
                            break
                        poly = clip(poly, test)
                    if len(poly) < 3:
                        continue
                    for lo, hi, material in [
                        (-0.032, -0.027, "cuir2"),
                        (-0.027, 0.028, "cuir"),
                        (0.028, 0.032, "cuir2"),
                    ]:
                        strip = clip(clip(poly, lambda p: lateral(p) - lo), lambda p: hi - lateral(p))
                        if len(strip) < 3:
                            continue
                        ids = [harness.vert(p + side * 0.0056 * Y, w) for p, w in strip]
                        harness.face(ids, material)
        if side < 0:
            for t in [0.70, 0.76]:
                row = []
                for v in [-0.027, -0.01, 0.01, 0.027]:
                    q = origin + direction * (0.54 * t) + normal * v
                    row.append(Vector((q.x, sewn(q.x, q.z) - 0.011, q.z)))
                harness.rod(row, 0.0037, "or", [chest(p.z) for p in row], 5)
    laces = part("Carmine_Laçage")
    for z, width in [(1.386, 0.019), (1.411, 0.029)]:
        a = Vector((-width, sewn(-width, z) - 0.006, z))
        b = Vector((width, sewn(width, z + 0.004) - 0.006, z + 0.004))
        laces.rod([a, b], 0.003, "cuir2", [chest(z), chest(z + 0.004)], 5)
    belt = part("Carmine_Ceinture", "Hips")
    bsrc = old[belt.name]
    rows = grid_from(
        bsrc,
        72,
        [0, 1, 3, 4],
        c,
        0,
        lambda p, j, k: Vector((p.x * 1.055, p.y * 1.06, 1.029 + (p.z - 1.029) * 1.28)),
    )
    belt.grid(rows, lambda j, i: "noir" if j == 0 else "cuir" if j == 1 else "cuir2", True)
    for edge in [rows[0], rows[-1]]:
        turn = [(Vector((p.x * 0.87, p.y * 0.86, p.z)), w) for p, w in edge]
        belt.grid([edge, turn], "cuir", True)
    y = min(p.y for p, w in rows[1]) - 0.005
    border = [
        (-0.037, -0.022),
        (-0.030, -0.028),
        (0.028, -0.028),
        (0.035, -0.022),
        (0.035, 0.021),
        (0.029, 0.027),
        (-0.030, 0.027),
        (-0.037, 0.020),
    ]
    belt.rod([Vector((-0.018 + x, y, 1.030 + z)) for x, z in border], 0.005, "or", faces=6, closed=True)
    belt.rod([(-0.050, y - 0.002, 1.030), (0.009, y - 0.004, 1.029)], 0.0032, "bronze", faces=5)
    bag = part("Carmine_Bourse", "Hips")
    cx, cy = -0.202, 0.051
    outline = [(-0.80, -1), (0.62, -1), (1, -0.70), (1, 0.58), (0.63, 1), (-0.65, 1), (-1, 0.63), (-1, -0.63)]
    rows = []
    for z, w, d in [
        (0.935, 0.029, 0.020),
        (0.943, 0.038, 0.028),
        (0.976, 0.043, 0.032),
        (1.001, 0.037, 0.028),
        (1.011, 0.026, 0.024),
    ]:
        rows.append([(Vector((cx + x * w, cy + y * d, z)), None) for x, y in outline])
    ids = bag.grid(rows, "cuir", True)
    bag.face(ids[0][::-1], "noir")
    bag.face(ids[-1], "cuir2")
    flap = []
    for z, w, d in [
        (0.967, 0.022, 0.035),
        (0.974, 0.037, 0.036),
        (0.994, 0.037, 0.032),
        (1.006, 0.029, 0.015),
        (1.012, 0.023, 0.002),
    ]:
        flap.append([(Vector((cx + w * s, cy - d + 0.004 * abs(s), z)), None) for s in [-1, -0.74, 0.74, 1]])
    bag.grid(flap, "cuir2")
    bag.rod([(cx, cy - 0.037, 0.978), (cx, cy - 0.041, 0.978)], 0.005, "or", faces=8)
    return made


def footwear(side):
    s = 1 if side == ".L" else -1
    p = Surface("Carmine_Botte" + side)
    foot = "Foot" + side
    shin = "Shin" + side

    def skin(z):
        return between(foot, shin, smooth((z - 0.069) / 0.082))

    shape = [
        (-0.58, -1),
        (0.55, -1),
        (0.90, -0.82),
        (1, -0.47),
        (0.84, -0.12),
        (0.73, 0.65),
        (0.52, 0.92),
        (-0.53, 0.92),
        (-0.72, 0.66),
        (-0.74, -0.05),
        (-1, -0.43),
        (-1, -0.72),
    ]
    if s < 0:
        shape = [(-x, y) for x, y in reversed(shape)]
    rows = []
    for z, wide, advance, heel, drop in [
        (0.009, 0.057, 0.175, 0.071, 0),
        (0.018, 0.060, 0.176, 0.073, 0),
        (0.031, 0.059, 0.174, 0.072, 0),
        (0.037, 0.057, 0.169, 0.069, 0),
        (0.063, 0.055, 0.159, 0.064, 0.005),
        (0.102, 0.049, 0.119, 0.058, 0.031),
        (0.133, 0.046, 0.074, 0.054, 0.037),
    ]:
        row = []
        for x, y in shape:
            toe = clamp((-y - 0.15) / 0.85)
            at = Vector((s * 0.10 + x * wide * 1.08, y * (advance if y < 0 else heel), z - drop * toe))
            row.append((at, skin(at.z)))
        rows.append(row)
    ids = p.grid(rows, lambda j, i: "noir" if j < 2 else "cuir2" if j == 2 else "cuir", True)
    p.face(ids[0][::-1], "noir")
    p.face(ids[-1], "cuir")
    calf = []
    for z, rx, ry in [
        (0.086, 0.048, 0.059),
        (0.120, 0.053, 0.060),
        (0.167, 0.059, 0.062),
        (0.199, 0.059, 0.065),
        (0.244, 0.066, 0.071),
        (0.326, 0.073, 0.078),
        (0.371, 0.078, 0.077),
        (0.376, 0.087, 0.089),
        (0.400, 0.089, 0.091),
        (0.414, 0.081, 0.084),
    ]:
        y = -0.012 if z < 0.14 else -0.004
        row = []
        for k in range(12):
            a = tau * k / 12
            vv = Vector(
                (
                    s * 0.10 + rx * sin(a) * 1.08,
                    y - ry * cos(a) * 1.04,
                    z + smooth((z - 0.36) / 0.065) * (0.013 * cos(a) - 0.007 * s * sin(a)),
                )
            )
            row.append((vv, skin(vv.z)))
        calf.append(row)
    # Le revers sombre, large et biseauté porte toute la silhouette du mollet.
    p.grid(calf, lambda j, i: "noir" if j >= 7 else "cuir2" if j == 6 else "cuir", True)
    return p


def plate():
    p = Surface("Carmine_Epaulière")
    # Calotte brisée en quatre niveaux et deux lames, large sur le deltoïde;
    # des pans amples interceptent la lumière réelle de la scène.
    center = Vector((0.213, -0.003, 1.423))

    def sample_plate(a, v):
        r = sin(v * pi * 0.5)
        # Profil intermédiaire entre carré à coins coupés et coupole.
        octagon = 1 + 0.24 * (1 - max(abs(cos(a)), abs(sin(a))))
        pos = center + Vector(
            (
                0.135 * r * cos(a) * octagon,
                0.128 * r * sin(a) * octagon,
                0.111 * cos(v * pi * 0.5)
                - 0.015 * v
                - 0.023 * max(0, cos(a)) * v
                + 0.028 * max(0, -cos(a)) * v,
            )
        )
        return pos, between("Chest", "UpperArm.L", 0.36 + 0.64 * smooth((pos.x - 0.111) / 0.135))

    ang = [tau * i / 12 + pi / 12 for i in range(12)]
    rings = [[sample_plate(a, v) for a in ang] for v in [0.16, 0.39, 0.63, 0.80, 0.865, 0.93, 1.0]]
    ids = p.grid(rings, lambda j, i: "bronze" if j == 4 else "or", True, reverse=True)
    p.face(ids[0], "or")
    under = [(q - Vector((0.006 * cos(a), 0.006 * sin(a), 0.003)), w) for (q, w), a in zip(rings[-1], ang)]
    p.grid([rings[-1], under], "bronze", True, True)
    lames = []
    for v in [0, 0.18, 0.78, 1]:
        row = []
        for i in range(11):
            a = blend(-1.46, 1.46, i / 10)
            q, w = sample_plate(a, 0.92)
            q += Vector((0.018 * v * cos(a), 0.009 * v * sin(a), -(0.019 + 0.028 * sin(pi * i / 10)) * v))
            row.append((q, w))
        lames.append(row)
    p.grid(lames, lambda j, i: "bronze" if j == 2 else "or", reverse=True)
    # Une seule fibule en losange reprend le signe d'épaule du Carmine d'origine.
    diamond = [
        sample_plate(-1.57, 0.22),
        sample_plate(-1.0, 0.45),
        sample_plate(-1.57, 0.65),
        sample_plate(-2.15, 0.45),
    ]
    verts = [p.vert(q + 0.004 * Z, w) for q, w in diamond]
    q, w = sample_plate(-1.57, 0.43)
    mid = p.vert(q + 0.010 * Z, w)
    for i in range(4):
        p.face((verts[i], verts[(i + 1) % 4], mid), "soie" if i in [0, 1] else "or")
    return p


def drape(old):
    cape = Surface("Carmine_Cape")
    trim = Surface("Carmine_Ourlet_et_broderie")
    collar = Surface("Carmine_Col_ivoire_six_attaches")
    src = old[cape.name]
    xs = [-1, -0.84, -0.67, -0.50, -0.43, -0.33, -0.23, -0.16, 0, 0.18, 0.35, 0.51, 0.68, 0.84, 1]
    ys = [0, 0.085, 0.21, 0.35, 0.51, 0.67, 0.71, 0.75, 0.79, 0.85, 0.917, 0.935, 0.968, 1]

    def remap(p, t, s):
        u = smooth(t)
        # Allonge la chaîne de dos en conservant la largeur et le rang d’appui.
        extension = smooth((t - 0.13) / 0.87)
        broad = (0.028 * sin(pi * t * 0.74) + 0.026 * u) * s
        pleat = 0.023 * cos(s * 7.5 + 0.45 * t) * sin(pi * t) ** 0.86
        return Vector(
            (
                p.x + broad,
                p.y + 0.031 * sin(pi * t * 0.72) + 0.034 * u + pleat + 0.030 * extension,
                p.z
                + 0.041 * u
                - 0.012 * (1 - s * s) * u
                + 0.014 * cos(s * 7 + 0.42 * t) * sin(pi * t)
                - 0.064 * extension,
            )
        )

    def on(s, t):
        # Interpolation bilinéaire du patron physique sous le nouveau contour.
        a = clamp((s + 1) / 2) * 36
        b = clamp(t) * 24
        i = min(35, int(a))
        j = min(23, int(b))
        fx = a - i
        fy = b - j
        nodes = [
            (i, j, (1 - fx) * (1 - fy)),
            (i + 1, j, fx * (1 - fy)),
            (i, j + 1, (1 - fx) * fy),
            (i + 1, j + 1, fx * fy),
        ]
        v = Vector((0, 0, 0))
        weights_out = {}
        for x, y, k in nodes:
            q, g = sample(src, y * 37 + x)
            v += q * k
            for bn, w in g.items():
                weights_out[bn] = weights_out.get(bn, 0) + k * w
        return remap(v, t, s), {bn: w for bn, w in weights_out.items() if w > 1e-7}

    outer = [[on(s, t) for s in xs] for t in ys]
    inner = [[(q - Vector((0, 0.006, 0)), w) for q, w in row] for row in outer]
    # Les quatre clés sont définies sur le patron à plat, avant assemblage.
    # Une doublure, une tranche ou un fil au même endroit du patron reçoit
    # ainsi exactement la même translation, malgré son décalage dans l'espace.
    wind_names = ("VentGauche", "VentDroite", "PliA", "PliB")
    offsets = {}
    for j, t in enumerate(ys):
        # Le haut du drap suit principalement l'armature lors d'un demi-tour.
        # L'amplitude du vent se libère après le coude, jusqu'aux deux lisières.
        free = smooth((t - 0.02) / 0.98) * (0.27 + 0.73 * smooth((t - 0.33) / 0.55))
        for i, s in enumerate(xs):
            deltas = []
            for sign in (-1, 1):
                edge = ((1 + sign * s) / 2) ** 1.35
                deltas.append(Vector((sign * 0.089, 0.052, 0.037)) * free * (0.075 + 0.925 * edge))
            # Les phases d'une même onde oblique autorisent une progression
            # continue dans les deux sens lorsque le vent change de direction.
            phase = tau * (0.90 * t + 0.32 * s)
            normal = Vector((0.006 * s, 0.022, 0.009)) * free * (0.67 + 0.33 * s * s)
            deltas.extend((normal * sin(phase), normal * cos(phase)))
            for fabric in (outer, inner):
                offsets[tuple(fabric[j][i][0])] = deltas
    midpoint = (xs.index(-0.33), ys.index(0.75))

    def emit(part, triangle, color):
        part.face([part.vert(p, w) for p, w in triangle], color)

    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            v = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            # La broderie est une partie du tissu, avec les mêmes quatre
            # sommets et la même diagonale sur l'endroit comme sur l'envers.
            crest = midpoint in v and min(t[0] for t in v) >= midpoint[0] - 1
            if crest:
                c = v.index(midpoint)
                v = v[c:] + v[:c]
                triangles = [(0, 1, 3), (1, 2, 3)]
            else:
                triangles = [(0, 1, 2), (0, 2, 3)]
            for k, idx in enumerate(triangles):
                exterior = [outer[v[ii][1]][v[ii][0]] for ii in idx]
                inside = [inner[v[ii][1]][v[ii][0]] for ii in reversed(idx)]
                emit(cape, inside, "grenat")
                if crest and k == 0:
                    center, a, b = exterior

                    def inset(vertex):
                        pa, wa = center
                        pb, wb = vertex
                        pos = pa.lerp(pb, 0.54)
                        offsets[tuple(pos)] = [
                            a.lerp(b, 0.54) for a, b in zip(offsets[tuple(pa)], offsets[tuple(pb)])
                        ]
                        return pos, {
                            key: blend(wa.get(key, 0), wb.get(key, 0), 0.54) for key in wa.keys() | wb.keys()
                        }

                    aa, bb = inset(a), inset(b)
                    emit(cape, [center, aa, bb], "carmin")
                    emit(trim, [aa, a, b], "soie")
                    emit(trim, [aa, b, bb], "soie")
                elif ys[j] == 0.917 and (xs[i + 1] <= -0.16 or xs[i] >= 0.18):
                    emit(trim, exterior, "soie")
                else:
                    emit(cape, exterior, "grenat" if ys[j] == 0.968 else "carmin")
    for i in [0, -1]:
        cape.grid([[a[i], b[i]] for a, b in zip(outer, inner)], "grenat")
    cape.grid([outer[-1], inner[-1]], "grenat")
    for piece in (cape, trim):
        piece.wind_shapes = {
            name: [offsets[point][k] for point in piece.coords] for k, name in enumerate(wind_names)
        }
    oc = old[collar.name]
    ct = [0, 4, 8, 11, 14, 18, 22, 25, 28, 32, 36]

    def fold(p, j, k):
        f = j / 6
        s = k / 18 - 1
        return p + Vector((0, 0.0025 * sin(f * pi), 0.003 * sin(pi * f) * (1 - s * s)))

    collarrows = grid_from(oc, 37, [0, 1, 3, 4, 5, 6], ct, 0, fold)
    collar.grid(collarrows, lambda j, i: "bord" if j == 3 else "ivoire")
    edge = collarrows[-1]
    collar.grid([edge, [(p - 0.003 * Y - 0.0018 * Z, w) for p, w in edge]], "bord")
    return [cape, trim, collar]


def weapons():
    # Chaque arme conserve l'origine et les axes locaux du squelette détaillé.
    g = Vector((-0.52, -0.027, 0.968))

    def local(d, x, h):
        return g - d * Y + x * X + h * Z

    sword = Surface("Carmine_Sword", "Sword")

    def diamond_ring(s, w, h):
        return [
            (local(s, w * x, h * y), None)
            for x, y in [
                (1, 0),
                (0.68, 0.78),
                (0, 1),
                (-0.68, 0.78),
                (-1, 0),
                (-0.68, -0.78),
                (0, -1),
                (0.68, -0.78),
            ]
        ]

    hilt = [
        diamond_ring(s, x, y)
        for s, x, y in [
            (-0.088, 0.017, 0.013),
            (-0.078, 0.026, 0.021),
            (-0.064, 0.025, 0.018),
            (-0.057, 0.016, 0.014),
            (-0.047, 0.017, 0.014),
            (0.044, 0.019, 0.015),
            (0.057, 0.018, 0.014),
            (0.064, 0.020, 0.016),
        ]
    ]
    ids = sword.grid(hilt, lambda j, i: "or" if j in [0, 1, 2, 6] else "cuir2" if j == 3 else "cuir", True)
    sword.face(ids[0][::-1], "bronze")
    qs = []
    for x, d, r in [
        (-0.113, 0.088, 0.005),
        (-0.102, 0.082, 0.009),
        (-0.064, 0.073, 0.009),
        (0, 0.064, 0.013),
        (0.064, 0.073, 0.009),
        (0.102, 0.082, 0.009),
        (0.113, 0.088, 0.005),
    ]:
        qs.append([(local(d + r * cos(tau * i / 6), x, 0.009 * sin(tau * i / 6)), None) for i in range(6)])
    h = sword.grid(qs, "or", True)
    sword.face(h[0][::-1], "bronze")
    sword.face(h[-1], "or")
    blade = [
        diamond_ring(s, x, y)
        for s, x, y in [
            (0.069, 0.029, 0.006),
            (0.094, 0.032, 0.006),
            (0.17, 0.029, 0.006),
            (0.60, 0.022, 0.0045),
            (0.765, 0.016, 0.004),
            (0.823, 0.011, 0.003),
            (0.884, 0.0007, 0.0006),
        ]
    ]
    sword.grid(blade, lambda j, i: "fil" if i in [0, 3, 4, 7] else "acier", True)
    bow = Surface("Carmine_Bow", "Bow")
    g = Vector((0.52, -0.027, 0.968))
    for sign, bone in [(1, "BowTop"), (-1, "BowBottom")]:
        stock = []
        for z, y, w, d in [
            (0, 0, 0.017, 0.016),
            (0.069, 0, 0.017, 0.017),
            (0.120, 0.004, 0.020, 0.014),
            (0.215, 0.021, 0.023, 0.013),
            (0.343, 0.071, 0.020, 0.011),
            (0.447, 0.120, 0.016, 0.009),
            (0.53, 0.147, 0.012, 0.008),
            (0.56, 0.147, 0.010, 0.007),
            (0.602, 0.128, 0.007, 0.005),
            (0.625, 0.122, 0.005, 0.004),
        ]:
            pos = g + Vector((0, y, sign * z))
            weight = between("Bow", bone, smooth((z - 0.27) / 0.355))
            stock.append(
                [(pos + w * cos(tau * k / 8) * X + d * sin(tau * k / 8) * Y, weight) for k in range(8)]
            )
        ix = bow.grid(
            stock, lambda j, i: "cuir" if j == 0 else "or" if j in [1, 7] else "if", True, reverse=sign < 0
        )
        bow.face(ix[-1] if sign > 0 else ix[-1][::-1], "bronze")
        nock = Vector((0.52, 0.095, 0.968))
        tip = nock + sign * 0.625 * Z
        bow.rod(
            [nock.lerp(tip, k / 6) for k in range(7)],
            0.00225,
            "corde",
            [between("BowString", bone, k / 6) for k in range(7)],
            5,
        )
    arrow = Surface("Carmine_Arrow", "Arrow")
    start = Vector((0.52, 0.095, 0.968))
    arrow.rod([start, start - 0.714 * Y], 0.0042, "if", faces=6)
    head = [
        [(start - s * Y + w * cos(k * pi / 2) * X + h * sin(k * pi / 2) * Z, None) for k in range(4)]
        for s, w, h in [
            (0.705, 0.005, 0.005),
            (0.731, 0.018, 0.004),
            (0.745, 0.014, 0.004),
            (0.792, 0.0006, 0.0007),
        ]
    ]
    arrow.grid(head, "acier", True)
    for a in [0, tau / 3, 2 * tau / 3]:
        d = X * cos(a) + Z * sin(a)
        arrow.grid(
            [
                [(start - s * Y + 0.003 * d, None), (start - s * Y + w * d, None)]
                for s, w in [(0.012, 0.017), (0.038, 0.019), (0.109, 0.004)]
            ],
            "ivoire" if not a else "carmin",
        )
    return [sword, bow, arrow]


def appliquer(rig):
    """Remplace seulement les pièces de costume sur la scène de travail chargée."""
    old = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH" and o.name.startswith("Carmine_")}
    expected = {"Carmine_Cape", "Carmine_Bow", "Carmine_Tunique", "Carmine_Empiècement.L"}
    if not expected <= old.keys():
        raise ValueError("Charger le Carmine.blend détaillé avant de reconstruire la tenue.")
    parts = garments(old) + [footwear(".L"), footwear(".R"), plate()] + drape(old) + weapons()
    mats = colours()
    replaced = {p.name for p in parts}
    if replaced != set(old):
        raise ValueError(f"Pièces de référence inattendues : {sorted(set(old) ^ replaced)}")
    for o in old.values():
        bpy.data.objects.remove(o, do_unlink=True)
    for p in parts:
        obj = p.emit(rig, mats)
        if p.name in ["Carmine_Sword", "Carmine_Bow", "Carmine_Arrow"]:
            obj["carmine_accessory"] = p.name.split("_")[-1].lower()
    return [bpy.data.objects[p.name] for p in parts]
