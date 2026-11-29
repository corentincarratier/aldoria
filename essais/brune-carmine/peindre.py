"""Compose les couches du village sur le plan historique de la cour de Brune."""
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

from fontaine import water_atlas

ART = Path(__file__).resolve().parents[2] / "assets/brune-carmine"
RES = 2
WIDTH, HEIGHT = 896 * RES, 560 * RES
BICUBIC = Image.Resampling.BICUBIC
LANCZOS = Image.Resampling.LANCZOS


# Blocs entiers dans la planche de pavés, ramenée à 510 unités.
PAVERS = np.asarray([
        (4, 42, 113, 90), (113, 41, 207, 89), (207, 40, 290, 90), (289, 42, 418, 91),
        (146, 91, 245, 135), (244, 91, 354, 136), (353, 93, 465, 138),
        (10, 137, 97, 181), (96, 137, 202, 181), (201, 136, 300, 181),
        (298, 136, 414, 181), (414, 137, 509, 181),
        (55, 182, 157, 225), (156, 181, 255, 225), (255, 181, 363, 225),
        (2, 224, 108, 269), (107, 226, 208, 270), (207, 225, 312, 270), (312, 224, 404, 270),
        (151, 270, 252, 314), (252, 269, 350, 314), (351, 269, 451, 312),
        (104, 312, 203, 358), (201, 313, 312, 358),
        (57, 358, 156, 404), (155, 358, 258, 404), (257, 358, 357, 403),
        (204, 404, 311, 447), (311, 403, 425, 448), (58, 447, 157, 493),
        (156, 447, 260, 494), (260, 447, 368, 493),
], dtype='f')


def texture(source, size, coordinates):
    """Échantillonne les matières dans le sens de pose de chaque ouvrage."""
    tile = np.asarray(source.convert("RGB").resize(size, LANCZOS))
    w, h = size
    x, y = coordinates
    x = np.floor(x).astype(int) % (2 * w)
    y = np.floor(y).astype(int) % (2 * h)
    return Image.fromarray(tile[np.minimum(y, 2*h-1-y), np.minimum(x, 2*w-1-x)])


def mask(values):
    return Image.fromarray((np.clip(values, 0, 1) * 255).astype(np.uint8))


def place(floor, sprite, box, shadow_offset, softness):
    x, y, w, h = (round(v*RES) for v in box)
    sprite = sprite.convert("RGBA").resize((w, h), LANCZOS)
    # La lumière arrive du nord-ouest, commune au jardin et aux charpentes.
    shadow = Image.new("L", floor.size)
    dx, dy = shadow_offset
    shadow.paste(sprite.getchannel("A"), (x + round(dx*RES), y + round(dy*RES)))
    shade = Image.new("RGBA", floor.size, (48, 42, 51))
    shade.putalpha(shadow.filter(ImageFilter.GaussianBlur(softness*RES)).point(lambda a: int(a*.46)))
    floor.alpha_composite(shade)
    floor.alpha_composite(sprite, (x, y))


def curve(points):
    """Ligne continue passant par les points de chantier (repère 896 × 560)."""
    knots = np.array([points[0], *points, points[-1]], dtype=float)
    t = np.linspace(0, 1, 21, endpoint=False)[:, None]
    line = []
    for a, b, c, d in zip(knots, knots[1:], knots[2:], knots[3:]):
        line.extend(.5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    return np.array([*line, points[-1]])


def colour(values):
    return Image.fromarray(np.clip(values, 0, 255).astype(np.uint8), 'RGB')


def field(points, blur):
    """Emprise peinte en coordonnées de la cour, y compris à travers le bord."""
    canvas = Image.new("L", (WIDTH, HEIGHT))
    outline = curve([points[-1], *points, points[0], points[1]])[21:-21]
    ImageDraw.Draw(canvas).polygon([tuple(p*RES) for p in outline], fill=255)
    return np.asarray(canvas.filter(ImageFilter.GaussianBlur(blur*RES)), dtype=np.float32)/255


def wash(rng, spacing):
    # Une gamme de grandes et petites touches continues sur la cour entière.
    grid = rng.random((round(HEIGHT/(spacing*RES))+2, round(WIDTH/(spacing*RES))+2))
    image = Image.fromarray(np.uint8(grid*255)).resize((WIDTH, HEIGHT), BICUBIC)
    return np.asarray(image, dtype=np.float32)/255-.5


def stonework(material, x, y, rng, brush, parvis=True):
    """Échantillonner des blocs peints complets, leur chanfrein et leur patine.

    Les coordonnées de la carrière sont rapportées à 510 unités. Une assise
    change de largeur à chaque pierre et suit la pente de la place.
    """
    image = np.asarray(material.convert('RGB').resize((510, 510), LANCZOS).filter(ImageFilter.GaussianBlur(.7)), dtype='f')
    u = x-.17*y+2.8*np.sin(y/22+x/71)+.84*brush
    # Les lits se courbent autour de l'ancienne place et se détendent au seuil.
    v = y+.165*x+6.3*np.sin(x/129+y/133)+2.0*np.sin(x/54-y/104)+.52*np.sin(x/21+y/59)+.93*brush
    # Le fontainier a posé des couronnes concentriques autour de la source.
    # À la sortie du parvis commence le chantier rectiligne de la place.
    dx, dy = x-98, (y-99)*1.05
    radial = np.hypot(dx, dy)
    apron = (radial < 84) if parvis else False
    u = np.where(apron, np.arctan2(dy, dx)*77, u)
    v = np.where(apron, radial+82+brush*.46, v)
    rows = [int(v.min())-3]
    last_row = v.max()+1
    while rows[-1] < last_row:
        rows.append(rows[-1]+rng.uniform(8.8, 14.7))
    row_id = np.searchsorted(rows, v)-1
    left = np.zeros(v.shape, dtype='f')
    across = left.copy()
    sample_id = np.zeros(v.shape, dtype=int)
    value = left.copy()
    pit = left.copy()
    for j in range(len(rows)-1):
        active = row_id == j
        if not np.any(active):
            continue
        run = u[active]
        joints = [run.min()-rng.uniform(3, 18)]
        last_joint = run.max()+1
        while joints[-1] < last_joint:
            joints.append(joints[-1]+rng.uniform(12, 29))
        joints = np.asarray(joints)
        which = np.searchsorted(joints, run)-1
        left[active] = joints[which]
        across[active] = np.diff(joints)[which]
        sample_id[active] = rng.integers(0, len(PAVERS), len(joints))[which]
        value[active] = rng.uniform(-4, 4, len(joints))[which]
        pit[active] = rng.uniform(-.19, .19, len(joints))[which]
    rows = np.asarray(rows)
    h = np.diff(rows)[row_id]
    s = (u-left)/across
    t = (v-rows[row_id])/h
    sx, sy, ex, ey = np.moveaxis(PAVERS[sample_id], -1, 0)
    stone = image[np.minimum((sy+(ey-sy)*t).astype(int), 509), np.minimum((sx+(ex-sx)*s).astype(int), 509)]
    # Les ombres ocres dans l'échantillon passent au gris du calcaire local.
    lum = stone@np.array([.28, .55, .17], dtype='f')
    stone = (stone*.55+lum[:, :, None]*.45)*[.90, .94, .97]+[11, 10, 7]
    stone += value[:, :, None]
    # Quelques pierres fendues en place. La cassure tourne sur sa propre
    # dalle, avec une lèvre éclairée, et disparaît sous le sable avec elle.
    split = (pit > .168)&(s > .08)&(s < .94)
    line = (t-.25-.35*s-.08*np.sin(s*11+value)-.05*np.sin(s*25+value)) * h
    stone += (split*(-13*np.exp(-(line/.24)**2)+6*np.exp(-((line+.44)/.30)**2)))[:, :, None]
    distance = np.minimum(np.minimum(s, 1-s)*across, np.minimum(t, 1-t)*h)
    return stone, distance, pit


def court_ground(art, plate, x, y):
    rng = np.random.default_rng(72804)
    broad = wash(rng, 66)
    patches = wash(rng, 19)
    chips = wash(rng, 3)
    grit = wash(rng, .9)
    brush = patches+chips*.66+grit*.25
    outline = [(23, 64), (48, 37), (93, 28), (132, 33), (159, 51), (170, 86), (159, 126),
             (168, 155), (201, 189), (244, 206), (303, 202), (363, 192), (418, 184),
             (486, 191), (551, 205), (607, 199), (660, 178), (698, 154), (737, 129),
             (761, 106), (797, 87), (838, 95), (857, 122), (847, 151), (810, 168),
             (774, 192), (741, 225), (735, 254), (758, 288), (773, 325), (760, 368),
             (773, 401), (808, 426), (854, 446), (885, 473), (888, 520), (866, 554),
             (810, 552), (780, 531), (757, 489), (727, 457), (689, 438), (639, 427),
             (593, 432), (531, 445), (468, 441), (402, 431), (345, 424), (289, 427),
             (240, 441), (202, 442), (161, 429), (105, 415), (73, 394), (61, 374),
             (68, 346), (91, 322), (114, 294), (121, 260), (117, 229), (106, 201),
             (92, 176), (76, 154), (49, 144), (27, 125), (20, 96)]
    yard = field(outline, 10)
    # L'usure suit la traversée et les accès historiques. Les rangs du potager
    # et la maçonnerie de la limite ouest restent peints d'un seul tenant.
    routes = art('traces').convert('RGB').resize((WIDTH, HEIGHT), LANCZOS)
    traffic = np.asarray(ImageChops.lighter(*routes.split()[:2]).filter(
        ImageFilter.GaussianBlur(14*RES)), dtype='f')/255
    mottled = yard+.26*patches+.13*chips+.035*grit
    gardenway = np.exp(-((x-(357-.52*(y-99)-.002*(y-99)**2))/11.5)**2)
    gardenway *= np.clip((y-87)/20, 0, 1)*np.clip((219-y)/22, 0, 1)
    path = mask(np.maximum((mottled-.26)/.41, gardenway*(.65+.46*chips)))
    # Répartir les pigments du sol à l'échelle du terrain, à celle des touffes
    # et à celle du gravier. Deux sens de brosse évitent les bandes en miroir.
    soil = art('terre').convert('L')
    def pigment(material, size, coords):
        lum = np.asarray(texture(material, size, coords).convert('L'), dtype='f')
        return lum-np.median(lum)
    earth_mark = pigment(soil, (169, 154), ((x+.29*y)*RES, (y-.33*x)*RES))
    grass = art('herbe')
    g1 = np.asarray(texture(grass, (191, 187), ((x+.41*y+4*patches)*RES, (y-.27*x)*RES)), dtype='f')
    g2 = np.asarray(texture(grass, (149, 161), ((y-.49*x)*RES, (x+.13*y+6*patches)*RES)), dtype='f')
    cover = np.clip(.52+patches*2.4+broad*1.05, 0, 1)[:, :, None]
    moss = g1*cover+g2*(1-cover)
    moss_lum = moss@np.array([.27, .58, .15], dtype='f')
    moss = (moss*.76+moss_lum[:, :, None]*.24)*[.83, .86, .84]+[8, 7, 9]
    moss += (6*broad+3*chips)[:, :, None]
    dirt_value = 13*broad+9*patches+4*chips+earth_mark*.42+4*grit
    scuff = plate.crop((int(.41*WIDTH), int(.55*HEIGHT), int(.54*WIDTH), int(.64*HEIGHT)))
    scratches = pigment(scuff, (145, 104), ((x-.18*y)*RES, (y+.24*x)*RES))
    dirt = np.array([164, 144, 116])+(dirt_value+.59*scratches)[:, :, None]*[1.08, 1, .88]
    base = Image.composite(colour(dirt), colour(moss), path)
    # La planche fournit les vraies fleurs, feuilles et roches de lisière.
    # Leur transition dans la prairie suit la matière végétale déjà peinte.
    rgb = np.asarray(plate, dtype='f')
    greenery = np.clip((rgb[:, :, 1]-rgb[:, :, 0]+8)/22, 0, 1)
    planting = field([(185, -22), (700, -22), (673, 52), (631, 97), (578, 110),
                    (409, 109), (347, 105), (297, 97), (247, 100), (203, 89)], 6)
    border = np.maximum(np.clip((19-x)/12, 0, 1), np.clip((12-y)/10, 0, 1))
    wall = field([(-16, -16), (178, -16), (182, 10), (106, 22), (60, 34),
                (23, 60), (17, 135), (20, 186), (-15, 198)], 3)
    flowers = field([(836, 81), (873, 70), (886, 97), (885, 145),
                   (857, 163), (826, 148), (827, 125)], 4)
    protected = np.maximum.reduce([planting, wall, flowers, np.broadcast_to(border, yard.shape)])
    grass_merge = greenery*np.clip(1.15-yard*1.35, 0, 1)*.92
    # Conserver les inclusions de vraies pierres peintes côté prairie. Le sable
    # qui les entoure se retrouve dans les joints de la partie maçonnée.
    face = np.clip((rgb[:, :, 2]-rgb[:, :, 0]+86)/31, 0, 1)*np.clip((rgb[:, :, 0]-123)/38, 0, 1)
    bank = np.exp(-((yard-.48)/.30)**2)
    native = np.maximum.reduce([protected, grass_merge, face*bank*.92])
    base = Image.composite(plate, base, mask(native*(1-gardenway*.82)))
    terrace = field([(705, 97), (722, 92), (745, 85), (763, 74), (805, 78), (844, 91),
                   (857, 110), (854, 124), (839, 129), (820, 126), (805, 130),
                   (784, 135), (765, 132), (749, 123), (731, 111)], 3.0)
    turf = np.clip(.60-.42*yard+.38*patches+.15*chips, .1, 1)
    loam = colour(dirt*np.array([.82, .87, .85]))
    shoulder = Image.composite(colour(moss), loam, mask(turf))
    base = Image.composite(shoulder, base, mask(terrace*(1-flowers*.85)))
    stone, edge, pit = stonework(art('paves'), x, y, rng, brush)
    stone += (11*broad+6*patches+2.6*grit)[:, :, None]
    stone += np.array([6, 4, 0])
    # Un revers de sable et d'herbe s'avance en petites langues entre les
    # assises. Les blocs encore entiers se lisent à travers l'usure.
    loss = 1.16*patches+.78*broad+.85*traffic
    verges = 1-yard
    swept = np.exp(-((x-403)/175)**2-((y-(314+.16*(x-403)))/43)**2)
    wheels = np.exp(-((x-647)/97)**2-((y-(382+.40*(x-647)))/25)**2)
    footing = np.exp(-((x-829)/58)**2-((y-120)/27)**2)
    burial = np.maximum(0, loss-.46)**1.4*2.1+verges*2.5
    burial += np.maximum(0, (swept*1.2+wheels*.85+footing*.52+patches*.68+broad*.36-.42))*8.7
    erosion = yard+.36*patches+.20*chips+pit
    island = np.clip((erosion-.38)*3.1+.05*edge, 0, 1)
    exposed = np.clip((edge-burial+.75+chips*.65)*1.15, 0, 1)
    dust = np.clip(.09+np.maximum(loss-.17, 0)*.23+verges*.18, 0, .55)
    floor = Image.composite(colour(stone), base, mask(island*exposed*(1-dust)*(1-protected)*(1-terrace)))
    return floor.convert('RGBA')


def slab(floor, material, samples, corners, rng, shade=1.0):
    """Poser la face peinte entière dans le sens d'une marche ou d'un mur."""
    a, b, c, d = rng.choice(samples)
    p, q, end, r = np.asarray(corners)*RES
    axes = np.column_stack((q-p, r-p))
    low = np.floor(np.min(corners, axis=0)*RES).astype(int)
    high = np.ceil(np.max(corners, axis=0)*RES).astype(int)+1
    size = high-low
    y, x = np.mgrid[:size[1], :size[0]]
    u, v = np.linalg.solve(axes, np.stack((x+low[0]-p[0], y+low[1]-p[1])).reshape(2, -1)).reshape(2, *x.shape)
    # L'inversion bilinéaire respecte aussi la rive extérieure des voussoirs.
    base_u, base_v = u, v
    bend_u, bend_v = np.linalg.solve(axes, end-q-r+p)
    for _ in range(3):
        product = u*v
        u, v = base_u-bend_u*product, base_v-bend_v*product
    stone = material[np.clip((b+v*(d-b)).astype(int), 0, 509), np.clip((a+u*(c-a)).astype(int), 0, 509)]
    tone = stone@np.array([.28, .55, .17])
    surface = (stone*.64+tone[:, :, None]*.36)*shade
    # Une petite épaufrure sur les angles laisse le mortier entre deux blocs.
    dist = np.minimum(np.minimum(u, 1-u)*np.linalg.norm(q-p), np.minimum(v, 1-v)*np.linalg.norm(r-p))
    keep = mask(dist+.65-np.maximum(0, .9-np.minimum(u, 1-u)*12)*.7)
    floor.paste(colour(surface), tuple(low), keep)


def foundations(floor, art):
    rng = Random(6014)
    ashlar = np.asarray(art('paves').convert('RGB').resize((510, 510), LANCZOS), dtype='f')
    blocks = np.asarray(art('pierre').convert('RGB').resize((510, 510), LANCZOS), dtype='f')
    wall_faces = [(93, 0, 296, 97), (160, 95, 416, 198), (79, 198, 331, 305),
                (3, 306, 159, 398), (233, 305, 442, 400), (84, 399, 236, 509)]
    # La pente du jardin se termine en un petit épaulement sous le four.
    # Le muret disparaît dans le talus au nord-ouest et s'interrompt à la porte.
    bank = curve([(725, 105), (731, 107), (741, 112), (751, 119), (762, 127), (776, 132),
                (786, 132), (797, 130), (804, 130), (813, 130)])
    face = Image.new('RGBA', floor.size)
    ink = ImageDraw.Draw(face)
    bottom = [(x*RES, (y+3.2)*RES) for x, y in bank]
    ink.line(bottom, fill=(60, 53, 41, 100), width=4*RES, joint='curve')
    floor.alpha_composite(face.filter(ImageFilter.GaussianBlur(1.7*RES)))
    distance = np.r_[0, np.cumsum(np.hypot(*np.diff(bank, axis=0).T))]
    joints = [0]
    while joints[-1] < distance[-1]-1:
        joints.append(min(distance[-1], joints[-1]+rng.uniform(8, 14)))
    for left, right in zip(joints, joints[1:]):
        if right-left < 1: continue
        a = bank[np.searchsorted(distance, left+.22)]
        b = bank[np.searchsorted(distance, right-.2)]
        strength = min(1, (left+6)/19)
        depth = 4.8*strength
        slab(floor, blocks, wall_faces, [a, b, b+[0, depth], a+[0, depth]], rng, .76)
        back = np.array([.9, -4.4*strength])
        slab(floor, ashlar, PAVERS, [a+back, b+back, b, a], rng, 1.03)
    # Les deux pierres qui prolongent la marche sont taillées dans la même
    # teinte que le soubassement. La deuxième est à fleur du pavement.
    tangent = np.array([.929, -.37])
    normal = np.array([.37, .929])
    nose = np.array([823, 129])
    def point(u, v):
        return nose+u*tangent+v*normal
    for v1, v2, joints in [(-2., 3.8, [-14, 1, 13]), (3.8, 8.4, [-15, -4, 12])]:
        for a, b in zip(joints, joints[1:]):
            slab(floor, ashlar, PAVERS, [point(a+.09, v1), point(b-.09, v1), point(b-.25, v2), point(a+.25, v2)], rng, 1.045)
    # Une seule bordure de voussoirs en harmonie avec les autres pierres.
    count = 27
    for i in range(count):
        a = i*tau/count+.003
        b = (i+1)*tau/count-.003
        inner, outer = 38.1, rng.uniform(44.3, 46.1)
        corners = [(98+r*cos(t), 99+r*sin(t)) for r, t in [(inner, b), (inner, a), (outer, a), (outer, b)]]
        slab(floor, ashlar, PAVERS, corners, rng, 1.04)


def verge(floor, art):
    # Groupes botaniques dessinés là où le balai et les roues passent rarement.
    # Les feuilles partagent les ombres et les verts de la prairie environnante.
    rng = Random(4127)
    grass = np.array(art('herbe').convert('RGB').resize((32, 32)))
    ink = ImageDraw.Draw(floor)
    for cx, cy, spread, count in [(159, 145, 8, 7), (190, 183, 10, 6), (313, 198, 11, 8),
           (421, 183, 11, 6), (587, 202, 13, 9), (691, 161, 9, 7), (744, 112, 5, 6),
           (755, 119, 4, 5), (769, 127, 2.4, 4), (848, 123, 3.4, 5), (854, 129, 3, 5),
           (765, 384, 12, 6), (729, 455, 8, 8), (524, 444, 12, 8), (276, 424, 9, 6),
           (92, 319, 8, 6), (810, 535, 3, 5), (854, 536, 4, 3)]:
        for _ in range(count):
            px = cx+rng.uniform(-spread, spread)
            py = cy+rng.uniform(-spread*.45, spread*.45)
            rgb = grass[rng.randrange(32), rng.randrange(32)].astype(float)
            shade = tuple(np.uint8(rgb*[.65, .73, .75]+[6, 4, 8]))
            tip = tuple(np.uint8(np.clip(rgb*.89+[17, 15, 15], 0, 255)))
            for _ in range(rng.randint(3, 6)):
                root = np.array([px+rng.uniform(-1.3, 1.3), py+rng.uniform(-.8, .8)])
                dx, dy = rng.uniform(-2.8, 2.8), rng.uniform(.9, 3.4)
                blade = [tuple(root*RES), tuple((root+[dx*.32-.40, -dy*.60])*RES),
                       tuple((root+[dx, -dy])*RES), tuple((root+[.5, .12])*RES)]
                ink.polygon(blade, fill=shade)
                ink.line(blade[1:3], fill=tip, width=1)


def set_building(floor, art, name, box):
    sprite = art(name)
    source = Path(sprite.filename)
    receiver = source.with_name('assise-'+name+'.png')
    if not receiver.is_file():
        # Les sprites de remplacement peuvent fournir leur propre passe ou
        # utiliser l'ombre de l'atelier.
        place(floor, sprite, box, (3.7, 4.4), 2.1)
        return
    maps = Image.open(receiver).convert('RGB')
    x, y, w, h = (round(n*RES) for n in box)
    # La passe Blender conserve un champ de 248 pixels sur le modèle ainsi
    # qu'une marge de chaque côté pour toute l'ombre portée.
    pad = (maps.width-248)//2
    pad_x, pad_y = round(w*pad/248), round(h*pad/(maps.height-2*pad))
    area = (x-pad_x, y-pad_y, x+w+pad_x, y+h+pad_y)
    shadow, soil, buried = maps.resize((w+2*pad_x, h+2*pad_y), LANCZOS).split()
    bed = floor.crop(area).convert('RGB')
    darkened = colour(np.asarray(bed, dtype='f')*[.54, .57, .64])
    floor.paste(darkened, area, shadow)
    inset = (pad_x, pad_y, pad_x+w, pad_y+h)
    obj = sprite.convert('RGBA').resize((w, h), LANCZOS)
    # Le sol donne sa couleur aux quelques centimètres de maçonnerie
    # exposés à la boue. La partie sous le niveau du terrain est masquée.
    gravel = np.asarray(bed.crop(inset), dtype='f')
    stone = np.asarray(obj.convert('RGB'), dtype='f')
    patina = colour(.50*stone+.35*gravel+[9, 8, 6])
    tinted = Image.composite(patina, obj.convert('RGB'), soil.crop(inset)).convert('RGBA')
    tinted.putalpha(ImageChops.subtract(obj.getchannel('A'), buried.crop(inset)))
    floor.alpha_composite(tinted, (x, y))


def cart_tracks(floor):
    # Deux traces de roues rejoignent l'aire de déchargement de la halle.
    # Elles se perdent en revenant dans l'espace de combat.
    track = curve([(410, 342), (490, 335), (563, 349), (635, 379), (700, 415),
                   (745, 443), (755, 482), (755, 513), (767, 536), (800, 549)])
    normal = np.gradient(track, axis=0)
    normal = np.column_stack((-normal[:, 1], normal[:, 0]))/np.hypot(*normal.T)[:, None]
    coat = Image.new("RGBA", floor.size)
    ink = ImageDraw.Draw(coat)
    for side in (-1, 1):
        for i in range(1, len(track)):
            u = i/(len(track)-1)
            pressure = min(1,u*6,(1-u)*12)*(.48+.52*sin(u*pi*2.6)**2)
            pos = track[i-1:i+1]+side*normal[i-1:i+1]*(5.1+.35*sin(u*tau))
            ink.line([tuple(p*RES) for p in pos],fill=(109,79,54,round(48*pressure)),width=3*RES)
    floor.alpha_composite(coat.filter(ImageFilter.GaussianBlur(.72*RES)))


def clear_old_frontages(floor):
    # Dans le fond peint, l'escalier à l'ouest et la toile rayée au sud
    # appartenaient aux anciens bâtiments. Raccorder les parvis sous les modèles.
    for outline, offset in [
        ([(735, 82), (799, 82), (799, 102), (793, 110), (733, 110)], (-14, 30)),
        ([(834, 449), (861, 440), (870, 422), (885, 419), (891, 431),
          (889, 470), (884, 509), (865, 511), (849, 497), (835, 498)], (0, -57)),
    ]:
        cut = Image.new("L", floor.size)
        ImageDraw.Draw(cut).polygon([(x*RES, y*RES) for x, y in outline], fill=255)
        cut = cut.filter(ImageFilter.GaussianBlur(1.5*RES))
        x, y, right, bottom = cut.getbbox()
        dx, dy = (n*RES for n in offset)
        sample = floor.crop((x+dx, y+dy, right+dx, bottom+dy))
        floor.paste(sample, (x,y), cut.crop((x,y,right,bottom)))


def compose_floor(art, path, volumes=True):
    y, x = np.ogrid[:HEIGHT, :WIDTH]
    x, y = x / RES, y / RES
    # Le fond est une composition continue : potager au nord, place calcaire,
    # anciennes briques, dalles de drainage et soubassements en lisière.
    backdrop = art("place-des-jardins")
    floor = backdrop.convert("RGB").resize((WIDTH, HEIGHT), LANCZOS)
    if Path(backdrop.filename).resolve() == (ART / "place-des-jardins.webp").resolve():
        clear_old_frontages(floor)
    floor = court_ground(art,floor,x,y)
    foundations(floor,art)
    cart_tracks(floor)

    herbs = art("vegetation")
    # Les plantations se concentrent aux abords habités.
    # Le milieu de la place est réservé à la lecture des gardes et de la magie.
    for x, y, w, h, angle in [(748, 104, 23, 17, -23), (849, 109, 19, 14, 14),
                              (862, 116, 12, 10, -46), (761, 510, 21, 16, 18),
                              (722, 96, 12, 10, 38), (730, 98, 16, 12, -25),
                              (738, 104, 10, 8, -72), (743, 103, 8, 7, 28)]:
        plant = herbs.rotate(angle, BICUBIC, expand=True)
        place(floor, plant, (x, y, w, h), (1.1, 1.3), 1.1)
    # Le four s'ouvre sur la place et la table de pesée longe les ornières.
    if volumes:
        set_building(floor,art,"maison",(744,13,124,124))
        set_building(floor,art,"halle",(766,444,129,105))
    verge(floor,art)
    # La margelle reste nette à la résolution du sol. Seule l'eau bouge.
    if volumes:
        place(floor, art("source"), (56, 61, 84, 76), (2, 3), 1.8)
    floor.convert("RGB").save(path, "WEBP", quality=92, method=4)


def paint(dest, overrides=None):
    def art(name):
        filename = name + ".webp"
        alternate = overrides / filename if overrides else None
        return Image.open(alternate if alternate and alternate.is_file() else ART / filename)

    compose_floor(art, dest / "cour-textile.webp")
    water_atlas(dest / "source-vivante.webp", art("source"))
