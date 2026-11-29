"""Génère les rendus zénithaux de l’atelier. Les distances sont en unités du studio carmin."""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

SCALE = 4
OUT = Path(__file__).resolve().parent.parent / "textures"


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


class Surface:
    def __init__(self, width, height, seed, periodic=False):
        self.width, self.height = width, height
        self.y, self.x = np.mgrid[:height * SCALE, :width * SCALE] / SCALE
        self.rng = np.random.default_rng(seed)
        self.periodic = periodic

    def noise(self, size):
        cols = max(3, round(self.width / size))
        rows = max(3, round(self.height / size))
        grid = self.rng.normal(0, 0.5, (rows, cols))
        return map_coordinates(grid, [self.y * rows / self.height, self.x * cols / self.width],
                               order=3, mode="grid-wrap")

    def blur(self, field, radius):
        horizontal = "wrap" if self.periodic else "nearest"
        return gaussian_filter(field, radius * SCALE, mode=("nearest", horizontal))

    def render(self, name, color, height, alpha, relief=1, *, version=1):
        dy, dx = np.gradient(self.blur(height, 0.19), 1 / SCALE)
        if self.periodic:
            dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * (SCALE / 2)
            dx = self.blur(dx, 0.19)
        dx *= relief
        dy *= relief
        # Éclairage diffus nord-ouest et occlusion locale dans les creux.
        light = (0.77 + 0.42 * dx + 0.48 * dy) / np.sqrt(1 + dx * dx + dy * dy)
        occlusion = np.clip((self.blur(height, 1.15) - height) * 0.13, 0, 0.22)
        shade = 0.54 + 0.60 * light - occlusion
        # Prolonge la couleur sous le contour transparent pour le filtrage 2D.
        rgba = np.dstack((np.clip(color * shade[..., None], 0, 255), alpha * 255)).astype(np.uint8)
        Image.fromarray(rgba).save(OUT / f"{name}-v{version}.webp", lossless=True, method=6)


def rgb(base, variation):
    return np.array(base) + variation[..., None] * np.array([1, 0.85, 0.68])


def scatter_pebbles(s, color, height, grit, count, exposure=1):
    x, y = s.x, s.y
    for _ in range(count):
        cx, cy = s.rng.uniform(0, s.width), s.rng.uniform(16, 100)
        rx = s.rng.uniform(0.42, 1.50) * s.rng.choice([1, 1.55], p=[0.87, 0.13])
        ry = rx * s.rng.uniform(0.42, 0.94)
        a = s.rng.uniform(0, np.pi)
        dx, dy = (x - cx + s.width / 2) % s.width - s.width / 2, y - cy
        d = np.hypot((dx * np.cos(a) + dy * np.sin(a)) / rx,
                     (dy * np.cos(a) - dx * np.sin(a)) / ry)
        pebble = smooth(1.08, 0.34, d + grit * 0.14) * exposure
        height += (0.16 + rx * 0.30) * pebble
        tint = np.array(s.rng.choice([[157, 136, 106], [173, 149, 116], [104, 95, 79]]))
        color += (rgb(tint, 7 * grit) - color) * pebble[..., None]


def sentier():
    s = Surface(176, 116, 411, periodic=True)
    x, y = s.x, s.y
    broad, grain, grit = (s.noise(size) for size in (22, 3.1, 0.72))
    angle = x * (2 * np.pi / s.width)
    center = 58 + 7 * np.sin(angle - 0.3) + 2.4 * np.sin(2 * angle + 1.1)
    width = 37 + 4 * np.sin(angle * 2 - 0.6) + 3 * np.cos(angle * 3)
    edge = width - abs(y - center) + 4.6 * broad + 3.2 * grain
    alpha = smooth(-6, 5, edge)
    packed = np.exp(-((y - center + 1.4 * broad) / 21) ** 2)
    ruts = np.exp(-((abs(y - center) - 12) / 4.4) ** 2)
    height = 0.6 * broad + (0.31 - 0.14 * packed) * grain - 0.34 * ruts
    height += grit * (0.10 - 0.06 * packed) + 0.5 * smooth(-3, 14, edge)
    tone = 12 * broad + 7 * grain + 4 * grit + 12 * packed - 4 * ruts
    color = rgb([130, 100, 67], tone)
    color += smooth(-4, 13, 12 - edge)[..., None] * np.array([-9, -2, 2])
    scatter_pebbles(s, color, height, grit, 136)
    s.render("sentier-terre", color, height, alpha)
    return s, color, height, alpha


def sentier_v2():
    s = Surface(176, 116, 729, periodic=True)
    x, y = s.x, s.y
    broad, clods, grain, grit = (s.noise(size) for size in (22, 7.4, 2.9, 0.68))
    angle = x * (2 * np.pi / s.width)
    center = 57 + 5.3 * np.sin(angle - 0.4) + 2.1 * np.sin(2 * angle + 0.8)
    offset = y - center
    # La largeur et la découpe des deux rives varient indépendamment.
    north = 32 + 4.9 * np.sin(3 * angle + 0.4) + 2.2 * np.cos(6 * angle - 0.3)
    south = 32 + 6.7 * np.cos(2 * angle - 0.8) + 3.1 * np.sin(5 * angle + 0.6)
    edge = np.minimum(north + offset, south - offset) + 7.8 * broad + 7.0 * clods + 2.4 * grain
    alpha = smooth(-4.9, 3.7, edge)
    compact_width = 19 + 1.6 * np.sin(2 * angle) + 1.5 * broad
    packed = smooth(-5.8, 6.8, compact_width - abs(offset + 2.7 * broad + 1.5 * clods))
    # Des irrégularités allongées dans le sens des pas modulent la bande tassée.
    sweep = s.noise(19) * 0.8 + s.noise(6.1) * 0.2
    wear = np.exp(-((offset + 3.9 + 2.7 * np.sin(angle * 2 + .7)) / 8.9) ** 2) * packed
    loose = 1 - packed
    height = 0.49 * broad + (0.28 * clods + 0.38 * grain + 0.115 * grit) * loose
    height += 0.065 * grain * packed + 0.037 * grit * packed - 0.63 * packed - 0.28 * wear
    height += 0.76 * smooth(-2, 12, edge)
    shoulder = rgb([125, 95, 66], 11 * broad + 13 * clods + 9 * grain + 5 * grit)
    worn = rgb([151, 116, 81], 9 * broad + 5 * sweep + 3.2 * grain + 2 * grit + 6 * wear)
    color = shoulder * loose[..., None] + worn * packed[..., None]
    crumble = smooth(2, -5, edge) * smooth(-0.6, 0.65, clods)
    color += crumble[..., None] * np.array([-8, -4, 1])
    scatter_pebbles(s, color, height, grit, 170, 0.19 + 0.81 * loose)
    s.render("sentier-terre", color, height, alpha, version=2)
    return s, color, height, alpha


def boue_sur_sentiers(sentiers):
    catalogue = json.loads((OUT.parent / "catalogue.json").read_text())
    materiau = next(m for m in catalogue["materiaux"] if m["id"] == "sentier-terre")
    boue = materiau["etatsTemporaires"]["boue"]
    placement = boue["placementEssai"]

    s = Surface(176, 152, 329)
    x, y = s.x - 88, s.y - 76
    large, mottes, grain, grains_fins = (s.noise(size) for size in (22, 7.6, 2.85, 0.72))
    # Même empreinte de terrain meuble pour les deux sentiers de l'essai.
    u, v = (x + 0.24 * y) / 57, (y + 10 - 5 * np.sin(x / 24)) / 48
    theta = np.arctan2(v, u)
    rive = 1 + 0.11 * np.sin(3 * theta + 0.6) + 0.08 * np.cos(5 * theta - 1.2)
    rive += 0.035 * np.sin(9 * theta + 0.8)
    bord = (rive - np.hypot(u, v)) * 49 + 7 * large + 4.5 * mottes + 2.2 * grain
    alpha = smooth(-4.6, 7.8, bord)
    humide = smooth(-4.6, 26, bord)
    detrempe = smooth(5, 23, bord)

    # Des sillons évasés et des creux de pas déforment la surface et repoussent les mottes.
    relief = np.zeros_like(x)
    compression = np.zeros_like(x)
    for cx, cy, longueur, largeur, phase in [(-11, -12, 53, 4.3, 0.4), (9, 13, 48, 5.4, 2.1),
                                              (-30, 0, 23, 2.6, 3.1)]:
        axe = cy + .08 * (x - cx) + 3.7 * np.sin((x - cx) / 13 + phase) + 1.9 * large
        distance = abs(y - axe) / (largeur + 1.6 * mottes)
        fin = smooth(1, .35, abs(x - cx) / longueur) * detrempe
        creux = smooth(1.3, .15, distance) * fin
        levre = np.exp(-((distance - 1.17 - .19 * grain) / .29) ** 2) * fin
        relief += -1.5 * creux + (.79 + .52 * mottes) * levre
        compression = np.maximum(compression, creux)

    for cx, cy, angle in [(-38, 4, .22), (-23, -3, -.21), (-4, 9, .39),
                          (12, -6, -.19), (28, 8, .14), (38, -12, .32)]:
        dx, dy = x - cx, y - cy
        pas_x = dx * np.cos(angle) + dy * np.sin(angle)
        pas_y = dy * np.cos(angle) - dx * np.sin(angle)
        trace = np.minimum(np.hypot((pas_x - 2) / 4.8,pas_y / 3.2),
                           np.hypot((pas_x + 4) / 2.7,pas_y / 2.6)) + .23 * grain
        empreinte = smooth(1.2,.48,trace) * detrempe
        rebord = np.exp(-((trace - 1.06) / .2) ** 2) * detrempe
        relief += -1.18 * empreinte + .5 * rebord
        compression = np.maximum(compression, empreinte)

    lumieres = smooth(.1, .58, mottes + .44 * grain) * detrempe
    relief += (1.05 * mottes + .56 * grain + .13 * grains_fins) * humide * (1 - .64 * compression)
    dy, dx = np.gradient(s.blur(relief, .35), 1 / SCALE)
    incidence = smooth(.06, .48, .42 * dx + .48 * dy)
    luisance = incidence * (.45 * lumieres + .55 * compression)
    sediment = rgb([128, 99, 67], 10 * large + 12 * mottes + 7 * grain)

    for numero, (sec, albedo, hauteur, masque) in enumerate(sentiers, start=1):
        # Échantillonner les pigments et le relief du vrai module, au même endroit qu'en jeu.
        px = (x + placement["x"] - 1.9 * dy * detrempe) % sec.width
        py = y + sec.height / 2 + placement["decalageY"] - 2.3 * dx * detrempe
        coord = [np.clip(py * SCALE, 0, sec.height * SCALE - 1), px * SCALE]
        couverture = map_coordinates(masque, coord, order=1, mode="grid-wrap") * ((py >= 0) & (py < sec.height))
        base = np.stack([map_coordinates(channel, coord, order=1, mode="grid-wrap")
                         for channel in np.moveaxis(albedo, -1, 0)], axis=-1)
        deforme = map_coordinates(hauteur, coord, order=1, mode="grid-wrap") * couverture
        color = base * couverture[..., None] + sediment * (1 - couverture[..., None])
        color *= (1 - .20 * humide - .08 * compression)[..., None]
        color += (mottes * 6 * detrempe + luisance * 31)[..., None] * np.array([1, .94, .81])
        height = deforme * (1 - .55 * compression) + relief
        nom, version = Path(boue["textures"][str(numero)]).stem.rsplit("-v", 1)
        s.render(nom, color, height, alpha, relief=.89, version=int(version))


def paves():
    s = Surface(176, 116, 819, periodic=True)
    x, y = s.x, s.y
    broad, warp, grain, grit = (s.noise(size) for size in (24, 6, 2.2, 0.67))
    angle = x * (2 * np.pi / s.width)
    center = 57 + 3.1 * np.sin(angle + 0.8)
    edge = 39 - abs(y - center) + 2 * warp + 3.1 * broad
    alpha = smooth(-3.4, 0.3, edge)
    color = rgb([102, 88, 70], 13 * broad + 10 * grain + 9 * grit)
    height = 0.23 * warp + 0.15 * grit
    wx, wy = x + 2.5 * warp + 1.4 * broad, y + 2.6 * s.noise(9)
    nearest = np.full(x.shape, np.inf)
    second = nearest.copy()
    levels = np.zeros(x.shape)
    palette = np.zeros((*x.shape, 3))
    fracture = np.zeros(x.shape)
    plateau = np.zeros(x.shape)
    for row, count in enumerate((12, 11, 13, 12, 11, 13, 12)):
        spacing = s.width / count
        for col in range(count):
            cx = (col + row % 2 * 0.53) * spacing + s.rng.uniform(-3.1, 3.1)
            cy = 20 + 12.5 * row + s.rng.uniform(-3.1, 3.1)
            dx = (wx - cx + s.width / 2) % s.width - s.width / 2
            dy = wy - cy
            d = np.hypot(dx, dy * s.rng.uniform(0.94, 1.07))
            closer = d < nearest
            second = np.where(closer, nearest, np.minimum(second, d))
            nearest = np.minimum(nearest, d)
            tint = s.rng.choice([[151, 146, 131], [133, 137, 132], [165, 153, 135],
                                 [137, 128, 114], [154, 152, 143], [144, 144, 132]])
            palette[closer] = tint + s.rng.uniform(-9, 9)
            levels[closer] = s.rng.uniform(0.85, 1.78)
            slope = s.rng.uniform(-0.093, 0.093)
            plateau[closer] = (dx * slope + dy * s.rng.uniform(-0.09, 0.09))[closer]
            if s.rng.random() < 0.42:
                line = dy - 2 + s.rng.uniform(-1.4, 1.4) * dx + 0.78 * grain
                chip = np.exp(-(line / 0.30) ** 2) * np.exp(-((dx - 2) / 3.6) ** 2)
                fracture[closer] = chip[closer]
            else:
                fracture[closer] = 0
    joint = second - nearest - 0.37 * grit
    rim = smooth(0.6, 4.0, joint)
    # Les pavés de rive disparaissent progressivement dans les accotements.
    stone = smooth(0.52, 1.27, joint) * smooth(0.1, 4.5, edge)
    face = palette + (9 * warp + 7 * grain + 6 * grit - 11 * fracture)[..., None]
    color += (face - color) * stone[..., None]
    height += stone * (0.42 + rim * (levels + plateau - 0.23 * fracture))
    s.render("route-pavee", color, height, alpha, relief=0.89)


def toiture():
    s = Surface(144, 108, 601)
    x, y = s.x, s.y
    broad, grain, grit = (s.noise(size) for size in (22, 3.0, 0.68))
    left = 11 + 0.55 * np.sin(y * 0.24)
    right = 133 + 0.52 * np.sin(y * 0.2)
    lip = 97 + 0.65 * np.cos(x * 0.52) + 0.26 * broad
    top = 10 + 0.45 * np.sin(x * 0.19)
    alpha = smooth(-0.35, 0.5, np.minimum.reduce([x - left, right - x, lip - y, y - top]))
    color = rgb([78, 47, 33], grit * 5)
    height = (lip - y) * 0.24 + 1.4
    # La première rangée posée est celle de l’égout. Chaque rang suivant recouvre la tête du précédent.
    for row in reversed(range(8)):
        y0 = 6 + 10.8 * row
        boundaries = np.arange(-5, 155, 11.9) + (row % 2) * 5.75
        boundaries += s.rng.uniform(-0.75, 0.75, size=len(boundaries))
        for x0, x1 in zip(boundaries[:-1], boundaries[1:]):
            y1 = min(97.7, y0 + 17.7 + s.rng.uniform(-1.3, 1.55))
            bend = 0.35 * np.sin((y - y0) * 0.22 + s.rng.uniform(0, 6))
            u = np.clip((x - x0 + bend) / (x1 - x0), 0, 1)
            v = np.clip((y - y0) / (y1 - y0), 0, 1)
            bottom = y1 - y - 0.48 * np.cos(u * 2 * np.pi) + 0.45 * grain
            side = np.minimum(x - x0 + bend, x1 - x - bend) - 0.25
            tile = smooth(-0.38, 0.28, np.minimum.reduce([side, y - y0, bottom]))
            roll = np.maximum(0, np.sin(np.pi * (u * 0.78 + 0.17))) ** 1.8
            thickness = 0.60 + 1.85 * roll + v * 0.52 + 0.10 * grain
            thickness *= smooth(-0.24, 0.63, bottom)
            tint = s.rng.choice([[158, 85, 59], [173, 96, 68], [146, 74, 56],
                                 [173, 106, 74], [155, 78, 55], [140, 76, 62]])
            patina = 10 * broad + 8 * grain + 5 * grit - 9 * (1 - roll)
            patina += 4 * smooth(1.4, 0.35, bottom)
            underlip = smooth(-1.4, -0.25, bottom) * (1 - smooth(-0.23, 0.32, bottom))
            color *= 1 - 0.24 * (underlip * smooth(-0.7, 0.4, side))[..., None]
            color += (rgb(tint, patina) - color) * tile[..., None]
            height += (thickness + (lip - y) * 0.24 + 1.5 - height) * tile
    eave = smooth(2.1, 0.25, lip - y)
    color *= 1 - eave[..., None] * 0.20
    s.render("pan-tuiles", color, height, alpha, relief=0.86)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    boue_sur_sentiers((sentier(), sentier_v2()))
    paves()
    toiture()
