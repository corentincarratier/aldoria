"""Compose les couches du village sur le plan historique de la cour de Brune."""
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageStat

ART = Path(__file__).resolve().parents[2] / "assets/brune-carmine"
RES = 2
WIDTH, HEIGHT = 896 * RES, 560 * RES
BICUBIC = Image.Resampling.BICUBIC
LANCZOS = Image.Resampling.LANCZOS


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


def cut_faces(material, rng):
    """Prélever le dessus des blocs sans dupliquer leurs joints sur les pavés."""
    faces = []
    average = ImageStat.Stat(material).mean[:3]
    width, height = min(27, material.width), min(18, material.height)
    for _ in range(48):
        candidates = []
        for _ in range(6):
            sx = rng.randrange(max(1, material.width-width))
            sy = rng.randrange(max(1, material.height-height))
            chip = material.crop((sx, sy, sx+width, sy+height))
            sample = ImageStat.Stat(chip)
            score = sum(sample.stddev) + sum(abs(a-b) for a, b in zip(average, sample.mean))*.24
            candidates.append((score, chip))
        faces.append(min(candidates, key=lambda pair: pair[0])[1])
    return faces


def set_stone(floor, faces, corners, rng):
    """Pose un éclat de la matière dans une pierre taillée, à la lumière du jardin."""
    points = [(round(x*RES), round(y*RES)) for x, y in corners]
    left = min(x for x, _ in points)
    top = min(y for _, y in points)
    width = max(x for x, _ in points)-left+1
    height = max(y for _, y in points)-top+1
    local = [(x-left, y-top) for x, y in points]
    chip = rng.choice(faces).resize((width, height), BICUBIC)
    chip = ImageEnhance.Brightness(chip).enhance(rng.uniform(.97, 1.07))
    red, green, blue = ImageStat.Stat(chip).mean[:3]
    ink = ImageDraw.Draw(floor)
    ink.polygon([(x+1, y+2) for x, y in points],
                fill=(int(red*.77), int(green*.76), int(blue*.75)))
    shape = Image.new("L", (width, height))
    ImageDraw.Draw(shape).polygon(local, fill=255)
    floor.paste(chip, (left, top), shape)
    # Les facettes orientées au nord-ouest accrochent la lumière.
    for start, end in zip(points, points[1:]+points[:1]):
        dx, dy = end[0]-start[0], end[1]-start[1]
        if dx-dy > 1:
            ink.line((start, end), fill=(min(255, int(red+12)), min(255, int(green+11)),
                                          min(255, int(blue+10))), width=1)


def lay_roads(floor, art, stone, earth, x, y):
    rng = Random(3572)
    dirt = texture(art("terre"), (315, 307), ((x+.07*y)*RES, (y-.08*x)*RES))
    shoulders = ImageChops.lighter(stone.filter(ImageFilter.MaxFilter(13)), earth)
    shoulders = shoulders.filter(ImageFilter.GaussianBlur(3*RES)).point(lambda a: int(a*.67))
    floor = Image.composite(dirt, floor, shoulders)
    paving = cut_faces(art("paves").convert("RGB"), rng)
    coping = cut_faces(art("pierre").convert("RGB"), rng)
    route = stone.resize((896, 560), LANCZOS)

    # Les lits de pierre gardent leur propre assise aux virages. Sélectionner
    # des pierres entières sur le tracé laisse la terre entrer entre les rives.
    row = -84
    while row < 565:
        height = rng.uniform(4.9, 7.6)
        col = rng.uniform(-15, 0)
        while col < 896:
            width = rng.uniform(8.2, 15.8)
            if 202 < col < 246 and 295 < row < 358:
                width *= .78
            cx = int(col+width/2)
            cy = int(row+height/2 + .085*cx + 2.3*sin(cx/34 + row/58))
            reach = np.hypot(cx-98, cy-99)
            if 0 <= cx < 896 and 0 <= cy < 560 and reach > 77 and route.getpixel((cx, cy)) > 100:
                # Au croisement, les pierres plus petites raccommodent le passage usé.
                gap = rng.uniform(.3, .85)
                cut = rng.uniform(.9, 1.85)
                w, h = width-gap, height-gap
                facets = [(cut,0), (w-cut*.6,0), (w,cut), (w,h-cut),
                          (w-cut,h), (cut*.7,h), (0,h-cut), (0,cut*.7)]
                verts = []
                for u, v in facets:
                    px = col+u
                    py = row+v + .085*px + 2.3*sin(px/34 + row/58)
                    verts.append((px+rng.uniform(-.33,.33), py+rng.uniform(-.25,.25)))
                set_stone(floor, paving, verts, rng)
            col += width
        row += height

    # Des voussoirs de largeurs différentes contournent la margelle.
    radius = 37.4
    for depth in (6.5, 7.5, 6.7, 7.1, 7.7, 4.5):
        count = round(tau*(radius+depth/2) / (12 if depth > 5 else 15))
        angles = np.linspace(0, tau, count+1) + rng.uniform(0, .2)
        angles[1:-1] += [rng.uniform(-.022, .022) for _ in range(count-1)]
        for start, end in zip(angles[:-1], angles[1:]):
            inner, outer = radius+.35, radius+depth-.26
            middle = (start+end)/2
            px, py = round(98+outer*cos(middle)), round(99+outer*sin(middle))
            if route.getpixel((px, py)) < 80 and radius > 70:
                continue
            start += .005
            end -= .005
            corners = [(inner+1,start), (outer-1,start), (outer,start+.015),
                       (outer,middle), (outer,end-.016), (outer-1,end),
                       (inner+1,end), (inner,end-.012), (inner,middle), (inner,start+.015)]
            verts = [(98+r*cos(a), 99+r*sin(a)) for r, a in corners]
            set_stone(floor, coping if depth == 4.5 else paving, verts, rng)
        radius += depth
    return floor


def compose_floor(art, path):
    y, x = np.ogrid[:HEIGHT, :WIDTH]
    x, y = x / RES, y / RES
    stone, earth, _ = art("traces").convert("RGB").resize((WIDTH, HEIGHT), BICUBIC).split()
    # Le fond est une composition continue : potager au nord, place calcaire,
    # anciennes briques, dalles de drainage et soubassements en lisière.
    floor = art("place-des-jardins").convert("RGB").resize((WIDTH, HEIGHT), LANCZOS)
    pixels = np.asarray(floor, dtype=float)
    # Refroidir les demi-teintes de la pierre et enrichir les verts du potager.
    green = np.clip((pixels[:,:,1]-pixels[:,:,0]+30)/49, 0, 1)
    grass = texture(art("herbe"), (312, 289), ((x+.18*y)*RES, (y-.18*x)*RES))
    floor = Image.composite(grass, floor, mask(green*.16))
    pixels = np.asarray(floor, dtype=float)
    pixels[:,:,0] -= green*7 + 2
    pixels[:,:,1] += green*4
    pixels[:,:,2] += 6 - green*2
    floor = Image.fromarray(np.uint8(np.clip(pixels, 0, 255)))
    floor = lay_roads(floor, art, stone, earth, x, y).convert("RGBA")

    herbs = art("vegetation")
    # Trois plantations entretenues : margelle, jardin de la maison et halle.
    # Le milieu de la place est réservé à la lecture des gardes et de la magie.
    for x, y, w, h, angle in [(27, 124, 18, 14, -12), (33, 135, 10, 8, 32),
                              (748, 104, 23, 17, -23), (849, 109, 19, 14, 14),
                              (862, 116, 12, 10, -46), (761, 510, 21, 16, 18)]:
        plant = herbs.rotate(angle, BICUBIC, expand=True)
        place(floor, plant, (x, y, w, h), (1.1, 1.3), 1.1)
    place(floor, art("maison"), (751, 20, 111, 111), (4, 5), 2.6)
    place(floor, art("halle"), (767, 448, 128, 103), (4, 5), 2.8)
    # La margelle reste nette à la résolution du sol. Seule l'eau bouge.
    place(floor, art("source"), (56, 61, 84, 76), (2, 3), 1.8)
    floor.convert("RGB").save(path, "WEBP", quality=92, method=4)


def compose_water(source, path):
    atlas = Image.new("RGBA", (116*12, 116*10))
    well = source.convert("RGB").resize((84, 76), LANCZOS)
    pixels = np.asarray(well, dtype=float)
    # La corde, le seau et les pierres restent secs, même lorsque deux ondes
    # se croisent. Le masque suit la matière de l'image de remplacement.
    water = mask((pixels[:,:,2]-pixels[:,:,0]-6)/18)
    aperture = Image.new("L", (116, 116))
    aperture.paste(water, (16, 20))
    for i in range(120):
        ripple = Image.new("RGBA", (232, 232))
        ink = ImageDraw.Draw(ripple)
        for ring in range(3):
            phase = (i/120 + ring/3) % 1
            size = 4 + phase*25
            x, y = 61+sin(ring*2.1)*3, 56+cos(ring*2.1)*3
            bounds = tuple(round(p*2) for p in (x-size, y-size*.86, x+size, y+size*.86))
            ink.arc(bounds, 145+ring*46, 264+ring*36,
                    fill=(173, 222, 209, round(110*sin(pi*phase))), width=2)
        frame = ripple.resize((116, 116), LANCZOS)
        frame.putalpha(ImageChops.multiply(frame.getchannel("A"), aperture))
        atlas.paste(frame, (i%12*116, i//12*116))
    atlas.save(path, "WEBP", lossless=True, method=4)


def paint(dest, overrides=None):
    def art(name):
        filename = name + ".webp"
        alternate = overrides / filename if overrides else None
        return Image.open(alternate if alternate and alternate.is_file() else ART / filename)

    compose_floor(art, dest / "cour-textile.webp")
    compose_water(art("source"), dest / "source-vivante.webp")
