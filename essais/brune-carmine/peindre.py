"""Compose les couches du village sur le plan historique de la cour de Brune."""
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageStat

from fontaine import water_atlas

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
    bedding = floor.copy()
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
            if 0 <= cx < 896 and 0 <= cy < 560 and reach > 55 and route.getpixel((cx, cy)) > 100:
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
    radius = 39.5
    for depth in (9.0, 5.5):
        count = round(tau*(radius+depth/2) / (12 if depth > 5 else 15))
        angles = np.linspace(0, tau, count+1) + rng.uniform(0, .2)
        angles[1:-1] += [rng.uniform(-.022, .022) for _ in range(count-1)]
        for start, end in zip(angles[:-1], angles[1:]):
            inner, outer = radius+.35, radius+depth-.26
            middle = (start+end)/2
            start += .005
            end -= .005
            corners = [(inner+1,start), (outer-1,start), (outer,start+.015),
                       (outer,middle), (outer,end-.016), (outer-1,end),
                       (inner+1,end), (inner,end-.012), (inner,middle), (inner,start+.015)]
            verts = [(98+r*cos(a), 99+r*sin(a)) for r, a in corners]
            set_stone(floor, coping if depth == 5.5 else paving, verts, rng)
        radius += depth
    # Au débouché de la place, le sable recouvre les pavés entre les ornières.
    crossing = np.exp(-((x-456)/219)**2-((y-333)/69)**2)
    luma = np.asarray(floor.convert("L"),dtype=float)
    chipped = np.clip((170-luma)/36,0,1)
    worn = np.clip(.08+crossing*(.34+.35*chipped+.16*np.sin(x/47+y/32)),0,.84)
    return Image.composite(bedding,floor,mask(worn))


def curve(points):
    """Ligne continue passant par les points de chantier (repère 896 × 560)."""
    knots = np.array([points[0], *points, points[-1]], dtype=float)
    t = np.linspace(0,1,21,endpoint=False)[:,None]
    line = []
    for a,b,c,d in zip(knots,knots[1:],knots[2:],knots[3:]):
        line.extend(.5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    return np.array([*line,points[-1]])


def roadbed(art, existing, x, y):
    # Une seule place de terre battue relie les façades. Le gazon gagne sur
    # ses bords. Les plantations et les seuils restent à leur échelle peinte.
    relief = np.asarray(existing.convert("L").filter(ImageFilter.GaussianBlur(17*RES)), dtype=float)
    undulation = 7*np.sin(x/42+y/36) + 4*np.sin(y/15-x/31) + (relief-130)*.15
    def clearing(cx, cy, rx, ry):
        return (1-np.hypot((x-cx)/rx,(y-cy)/ry))*min(rx,ry)
    patch = np.maximum.reduce([clearing(418,324,310,118),clearing(663,378,200,84),
                               clearing(760,290,67,169),clearing(148,211,61,152),
                               clearing(820,483,110,76)])
    patch += undulation
    warp = (x + 9*np.sin(y/32))*RES, (y + 6*np.sin(x/44))*RES
    grass = texture(art("herbe"), (227,195), warp)
    # Écarter les grands tessons de l'échantillon de terre pour l'aire balayée.
    earth_sample = art("terre").convert("RGB")
    w,h = earth_sample.size
    clean_clay = earth_sample.crop((0,0,max(1,w//2),max(1,h//2)))
    earth = texture(clean_clay,(177,149),((x-.36*y)*RES,(y+.32*x)*RES))
    # Réemployer une petite surface piétinée de la place : petits cailloux,
    # éraflures, passages polis, à la même échelle que les seuils.
    historical = existing.resize((896,560),LANCZOS)
    scuffs = historical.crop((331,315,465,390))
    exposed = texture(scuffs,(237,163),warp)
    variation = np.clip(.62+.12*np.sin(x/66+y/44),0,1)
    earth = Image.composite(exposed,earth,mask(variation))
    rotated = texture(art("herbe"),(171,161),((y+.23*x)*RES,(x-.21*y)*RES))
    grass = Image.composite(grass,rotated,mask(.5+.30*np.sin(x/63-y/39)))
    grass = ImageEnhance.Color(grass).enhance(.76)
    meadow = np.asarray(grass,dtype=float)*(.76+(relief/255)*.29)[:,:,None]
    meadow += [0, 3, 10]
    earth = np.asarray(earth,dtype=float)*(.86+relief[:,:,None]*.0011)
    earth += [-2, 5, 13]
    grass = Image.fromarray(np.uint8(np.clip(meadow,0,255)))
    dirt = Image.fromarray(np.uint8(np.clip(earth,0,255)))
    rock = np.asarray(existing.convert("L"),dtype=float)-relief
    ground = Image.composite(dirt,grass,mask((patch+9+rock*.67)/19))
    # Les pierres déjà enfouies affleurent surtout le long des limites de la
    # place et dans le passage qui monte à la maison. La terre occupe le centre.
    pigment = np.asarray(existing,dtype=float)
    limestone = np.clip((pigment[:,:,2]-pigment[:,:,0]+91)/30,0,1)
    fringe = np.exp(-((patch-5)/32)**2)
    footpath = np.exp(-((x-760-(y-200)*.26)/26)**2-((y-195)/93)**2)
    ground = Image.composite(existing,ground,mask(limestone*np.maximum(fringe,footpath)*.91))
    # Les abords architecturaux et le potager raccordent cette aire aux murs.
    top = (y-111-12*np.sin(x/56)+undulation)/48
    edges = np.minimum((x-12)/23, (896-x)/22)
    market_threshold = np.hypot((x-828)/95,(y-505)/70)
    retain = np.minimum(np.minimum(top,edges),(market_threshold-.65)*2.3)
    ground = Image.composite(ground,existing,mask(retain))
    return ground


def watercourse(floor):
    # Trop-plein à ras du sol : le seuil de la fontaine donne le point de départ,
    # et la dernière pierre livre l'eau à la première rangée du potager.
    bed = curve([(136,98),(150,99),(170,96),(195,87),(224,75),
                 (258,71),(287,72),(311,66),(333,56),(349,53)])
    line = [tuple(v*RES) for v in bed]
    ink = ImageDraw.Draw(floor)
    for w,col in [(6.3,(118,114,92)),(5.2,(190,183,151)),(3.3,(83,116,109)),
                  (2.0,(103,148,137))]:
        ink.line(line, fill=col, width=round(w*RES), joint="curve")
    # Les joints des deux rives s'alternent. Des dalles à fleur d'eau laissent
    # passer le pied au parvis et à l'entrée des cultures.
    dist = np.r_[0,np.cumsum(np.hypot(*np.diff(bed,axis=0).T))]
    def station(d):
        i = min(np.searchsorted(dist,d),len(bed)-2)
        tangent = bed[i+1]-bed[i]
        tangent /= np.linalg.norm(tangent)
        return bed[i],tangent,np.array([-tangent[1],tangent[0]])
    for side in (-1,1):
        for d in np.arange(3+side,dist[-1],11.7):
            pos,_,n = station(d)
            ink.line([tuple((pos+n*side*r)*RES) for r in (1.7,2.9)],fill=(123,122,99),width=1)
    for d in (7,13.2,35,161,167,192):
        pos,t,n = station(d)
        corners = [tuple((pos+t*u+n*v)*RES) for u,v in
                   [(-2.6,-4), (2.1,-4.2),(2.8,-3.1),(2.7,3.7),(-2.0,4.1),(-2.8,3)]]
        ink.polygon(corners,fill=(177,170,144))
        ink.line(corners[:2],fill=(212,202,170),width=2)
        ink.line(corners[3:5],fill=(111,114,96),width=2)


def cart_tracks(floor):
    # Deux traces de roues rejoignent l'aire de déchargement de la halle.
    # Elles se perdent en revenant dans l'espace de combat.
    track = curve([(410,342),(490,335),(563,349),(635,379),(700,415),
                   (745,443),(755,482),(755,513),(767,536),(800,549)])
    normal = np.gradient(track,axis=0)
    normal = np.column_stack((-normal[:,1],normal[:,0]))/np.hypot(*normal.T)[:,None]
    coat = Image.new("RGBA",floor.size)
    ink = ImageDraw.Draw(coat)
    for side in (-1,1):
        for i in range(1,len(track)):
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


def compose_floor(art, path):
    y, x = np.ogrid[:HEIGHT, :WIDTH]
    x, y = x / RES, y / RES
    stone, earth, _ = art("traces").convert("RGB").resize((WIDTH, HEIGHT), BICUBIC).split()
    # Le fond est une composition continue : potager au nord, place calcaire,
    # anciennes briques, dalles de drainage et soubassements en lisière.
    backdrop = art("place-des-jardins")
    floor = backdrop.convert("RGB").resize((WIDTH, HEIGHT), LANCZOS)
    if Path(backdrop.filename).resolve() == (ART / "place-des-jardins.webp").resolve():
        clear_old_frontages(floor)
    floor = roadbed(art,floor,x,y)
    floor = lay_roads(floor, art, stone, earth, x, y).convert("RGBA")
    watercourse(floor)
    cart_tracks(floor)

    herbs = art("vegetation")
    # Les plantations se concentrent aux abords habités.
    # Le milieu de la place est réservé à la lecture des gardes et de la magie.
    for x, y, w, h, angle in [(748, 104, 23, 17, -23), (849, 109, 19, 14, 14),
                              (862, 116, 12, 10, -46), (761, 510, 21, 16, 18)]:
        plant = herbs.rotate(angle, BICUBIC, expand=True)
        place(floor, plant, (x, y, w, h), (1.1, 1.3), 1.1)
    # Le four s'ouvre sur la place et la table de pesée longe les ornières.
    place(floor, art("maison"), (744, 13, 124, 124), (3.7, 4.4), 2.0)
    place(floor, art("halle"), (766, 444, 129, 105), (3.7, 4.4), 2.1)
    # La margelle reste nette à la résolution du sol. Seule l'eau bouge.
    place(floor, art("source"), (56, 61, 84, 76), (2, 3), 1.8)
    floor.convert("RGB").save(path, "WEBP", quality=92, method=4)


def paint(dest, overrides=None):
    def art(name):
        filename = name + ".webp"
        alternate = overrides / filename if overrides else None
        return Image.open(alternate if alternate and alternate.is_file() else ART / filename)

    compose_floor(art, dest / "cour-textile.webp")
    water_atlas(dest / "source-vivante.webp", art("source"))
