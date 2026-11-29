"""Compose les couches visuelles sur le plan historique de la cour de Brune."""
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

ART = Path(__file__).resolve().parents[2] / "assets/brune-carmine"
RES = 2
WIDTH, HEIGHT = 896 * RES, 560 * RES
BICUBIC = Image.Resampling.BICUBIC
LANCZOS = Image.Resampling.LANCZOS


def texture(source, size, shift=(0, 0), coordinates=None):
    """Répète le motif avec réflexion, pour joindre ses bords sans coupure."""
    tile = np.asarray(source.convert("RGB").resize(size, LANCZOS))
    w, h = size
    x,y = coordinates if coordinates is not None else np.ogrid[:HEIGHT,:WIDTH][::-1]
    x = (x.astype(int) + shift[0]) % (2*w)
    y = (y.astype(int) + shift[1]) % (2*h)
    x = np.minimum(x, 2*w-1-x)
    y = np.minimum(y, 2*h-1-y)
    return Image.fromarray(tile[y, x])


def ambient(seed):
    rng = Random(seed)
    light = Image.new("L", (13, 8))
    light.putdata([rng.randrange(40, 207) for _ in range(13*8)])
    return light.resize((WIDTH, HEIGHT), BICUBIC).filter(ImageFilter.GaussianBlur(33))


def groundcover(floor, source, x, y, size, rng):
    width = round(size*rng.uniform(.66,1.3))
    plant = source.resize((width,size), LANCZOS).rotate(rng.randrange(360), BICUBIC, expand=True)
    plant = ImageEnhance.Brightness(plant).enhance(rng.uniform(.77,1.05))
    opacity = rng.uniform(.55,.88)
    plant.putalpha(plant.getchannel("A").point(lambda a: round(a*opacity)))
    floor.alpha_composite(plant, (x-plant.width//2,y-plant.height//2))


def compose_floor(art, path):
    rng = Random(6132)
    stone, earth, _ = art("traces").convert("RGB").resize((WIDTH, HEIGHT), BICUBIC).split()
    grass = art("herbe")
    variation = ambient(185)
    meadow = Image.composite(texture(grass,(520,488)), texture(grass.rotate(90),(455,520),(172,93)), variation)
    meadow = Image.composite(ImageEnhance.Brightness(meadow).enhance(1.09),
                             ImageEnhance.Brightness(meadow).enhance(.91), variation)
    dirt = texture(art("terre"),(490,470),(59,187))
    shoulder = ImageChops.lighter(stone, earth).filter(ImageFilter.MaxFilter(19)).filter(ImageFilter.GaussianBlur(7))
    floor = Image.composite(dirt, meadow, shoulder)
    stonework = art("paves")
    y,x = np.ogrid[:HEIGHT,:WIDTH]
    paving = texture(stonework,(231,250),(165,19),(x+.31*y,y-.31*x))
    # Dans la place ronde, les rangs tournent autour de la source.
    dx,dy = x/RES-98, y/RES-99
    distance = np.hypot(dx,dy)
    angle = np.arctan2(dy,dx)/tau+.5
    rings = texture(stonework,(245,248),coordinates=(angle*980,distance*RES))
    round_plaza = Image.fromarray(np.uint8(np.clip((89-distance)/22,0,1)*255))
    paving = Image.composite(rings,paving,round_plaza)
    # Une bordure de pierre souligne les fondations et la forme de la place.
    rim = stone.filter(ImageFilter.MinFilter(13)).filter(ImageFilter.GaussianBlur(2))
    edging = texture(art("pierre"),(147,131),(13,25))
    floor = Image.composite(edging, floor, stone)
    floor = Image.composite(paving, floor, rim).convert("RGBA")

    greens = ImageEnhance.Color(art("vegetation").convert("RGBA")).enhance(.73)
    cover = ambient(736)
    for _ in range(425):
        x,y = rng.randrange(WIDTH),rng.randrange(HEIGHT)
        density = cover.getpixel((x,y))
        if shoulder.getpixel((x,y)) > 80 or rng.randrange(255) > density:
            continue
        size = round(rng.uniform(4, 10+density/22)*RES)
        groundcover(floor, greens, x, y, size, rng)
    for x,y,size in [(743,77,15),(855,110,16),(756,500,16),(869,546,14),
                     (34,165,13),(160,162,12),(270,358,10),(724,400,14)]:
        groundcover(floor, greens, x*RES, y*RES, size*RES, rng)

    for name, box in [("maison",(751,17,111,103)), ("halle",(758,442,151,105))]:
        x,y,w,h = (v*RES for v in box)
        prop = ImageEnhance.Color(art(name).convert("RGBA")).enhance(.82).resize((w,h), LANCZOS)
        shadow = Image.new("L", floor.size)
        shadow.paste(prop.getchannel("A"), (x+8,y+10))
        shade = Image.new("RGBA",floor.size,(35,36,24,0))
        shade.putalpha(shadow.filter(ImageFilter.GaussianBlur(9)).point(lambda a: int(a*.54)))
        floor.alpha_composite(shade)
        floor.alpha_composite(prop, (x,y))
    floor.convert("RGB").save(path, "WEBP", quality=91, method=4)


def compose_water(source, path):
    # L'animation conserve les 120 cases de l'atlas et le centre de collision
    # historique, x=98, y=99 dans la cour. La compensation 84×76 rend le puits
    # circulaire après le passage du fond 896×560 au repère 1600×1100.
    atlas = Image.new("RGBA", (116*12,116*10))
    well = source.convert("RGBA").resize((84,76),LANCZOS)
    base = Image.new("RGBA",(116,116))
    shade = Image.new("L",base.size)
    shade.paste(well.getchannel("A"), (19,24))
    shadow = Image.new("RGBA",base.size,(43,39,27,0))
    shadow.putalpha(shade.filter(ImageFilter.GaussianBlur(4)).point(lambda a:int(a*.44)))
    base.alpha_composite(shadow)
    base.alpha_composite(well,(16,20))
    for i in range(120):
        frame = base.copy()
        ripple = Image.new("RGBA",(232,232))
        ink = ImageDraw.Draw(ripple)
        for ring in range(3):
            phase = (i/120+ring/3)%1
            size = 4+phase*23
            x,y = 58+sin(ring*2.1)*2,58+cos(ring*2.1)*2
            bounds = tuple(round(p*2) for p in (x-size,y-size*.86,x+size,y+size*.86))
            ink.arc(bounds,199+ring*32,282+ring*27,fill=(174,217,214,round(49*sin(pi*phase))),width=2)
        frame.alpha_composite(ripple.resize(frame.size,LANCZOS))
        atlas.paste(frame,(i%12*116,i//12*116))
    atlas.save(path,"WEBP",quality=86,method=4)


def paint(dest, overrides=None):
    def art(name):
        filename = name + ".webp"
        alternate = overrides / filename if overrides else None
        return Image.open(alternate if alternate and alternate.is_file() else ART / filename)

    compose_floor(art,dest / "cour-textile.webp")
    compose_water(art("source"),dest / "source-vivante.webp")
