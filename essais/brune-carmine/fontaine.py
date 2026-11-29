"""Taille de la fontaine de Brune et animation de son eau, en vue de jeu."""
from base64 import b64decode
from io import BytesIO
import json
from math import cos, pi, sin, tau
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "assets/brune-carmine"
LANCZOS = Image.Resampling.LANCZOS
SIZE = 512
# Repères sur le bassin, normalisés pour la pose du sprite et pour l'eau.
NOZZLE = (.50, .396)
CUP = (.50, .401)
SPILLS = [((.377, .493), (.280, .631)), ((.624, .494), (.716, .615))]


def original_source():
    data = json.loads((ROOT / "godot/aldoria/v1/planches.json").read_text())
    atlas = Image.open(BytesIO(b64decode(data["architecture"].split(",")[1]))).convert("RGBA")
    side = atlas.width // 4
    return atlas.crop((0, side*3, side, side*4)).resize((192, 192), LANCZOS)


def source_sprite():
    original = original_source()
    y, x = np.mgrid[:SIZE, :SIZE] / (SIZE-1)
    stone = np.asarray(Image.open(ART/"pierre.webp").convert("L").resize((SIZE,SIZE)), dtype=float)
    grain = np.clip((stone-np.median(stone))*.20, -12, 12)
    image = Image.new("RGBA", (SIZE,SIZE))

    def layer(inside, color, relief=0):
        rgb = np.clip(np.array(color) + (np.broadcast_to(relief, x.shape))[:,:,None], 0, 255)
        paint = Image.fromarray(rgb.astype(np.uint8)).convert("RGBA")
        paint.putalpha(Image.fromarray(inside.astype(np.uint8)*255))
        image.alpha_composite(paint)

    def profile(cx, cy, rx, ry, lobes=0):
        dx, dy = (x-cx)/rx, (y-cy)/ry
        angle = np.arctan2(dy, dx)
        radius = np.hypot(dx, dy)
        if lobes == 4:
            a = (angle+pi/4)%(pi/2)-pi/4
            radius /= .45*np.cos(a)+np.sqrt(.55**2-(.45*np.sin(a))**2)
        elif lobes:
            radius /= 1+.023*np.cos(lobes*angle)
        radius += .003*np.sin(5*angle+.4) + .002*np.sin(11*angle-.7)
        return radius, angle

    def masonry(cx, cy, rx, ry, form, color, joints):
        r, a = profile(cx,cy,rx,ry,form)
        gy,gx = np.gradient(r)
        light = (-gx*.82-gy*.57) / np.maximum(np.hypot(gx,gy),.0001)
        side,_ = profile(cx,cy+.022,rx,ry,form)
        layer(side<=1, tuple(v-40 for v in color), 14*light+grain)
        blocks = (a/tau+.5)*joints+.08*np.sin(3*a)
        seam = np.clip(1-abs((blocks+.5)%1-.5)/.06,0,1)
        bevel = np.clip((r-.925)/.075,0,1)
        patina = 4*np.cos(np.floor(blocks)*2.4)
        layer(r<=1, color, grain+patina-24*seam+bevel*(22*light-8))
        return r

    r = masonry(.5,.506,.493,.465,4,(170,159,136),28)
    r = masonry(.5,.476,.468,.442,4,(211,199,166),28)
    layer(r<.884, (85,110,101), grain)
    water_pattern = original.crop((52,90,137,132)).convert("L").resize((SIZE,SIZE),LANCZOS)
    water_light = (np.asarray(water_pattern,dtype=float)-98)*.16
    depth = np.clip((r-.65)/.22,0,1)
    # La lumière réfractée se resserre au fond. Les deux trains de vagues
    # obliques se déforment avec la distance au jet.
    waves = np.sin(65*x+18*y+2.7*np.sin(29*y+7*x)) + np.sin(53*y-17*x+2*np.cos(26*x+5*y))
    glints = 18*np.exp(-10*(waves-.59)**2)
    rim_shadow = np.clip((r-.69)/.17,0,1) * np.clip(.45-(x-.5)-(y-.48),0,1)*44
    floor_light = water_light + depth*12 + glints + (x+y-.53)*9 - rim_shadow
    layer(r<.858, (45,147,147), floor_light)
    layer((r>.831)&(r<.858), (107,171,164), water_light*.6+depth*8-rim_shadow)
    # L'ombre de la vasque donne sa hauteur depuis la caméra verticale.
    shade,_ = profile(.545,.556,.21,.17)
    shadow = Image.fromarray(np.uint8(np.clip((1.16-shade)*3,0,1)*88))
    ink = Image.new("RGBA",image.size,(29,56,72))
    ink.putalpha(shadow.filter(ImageFilter.GaussianBlur(4)))
    image.alpha_composite(ink)
    masonry(.50,.577,.141,.104,8,(147,154,135),12)
    masonry(.50,.565,.123,.087,8,(177,177,151),8)
    # Empilement de sections du piédouche tourné. Les cannelures resserrées
    # au col rejoignent l'assise évasée sous la lèvre de la vasque.
    for cy,rad in ((.563,.108),(.550,.098),(.537,.088),(.524,.080),
                   (.511,.076),(.498,.079),(.485,.088),(.472,.106),(.459,.130)):
        stem,a = profile(.5,cy,rad,rad*.60,8)
        layer(stem<=1,(163,169,145),grain+np.cos(8*a)*7-17*np.sin(a)-12*np.cos(a))
    masonry(.50,.427,.193,.166,12,(177,177,147),12)
    cup = masonry(*CUP,.205,.173,12,(224,208,167),12)
    layer(cup<.872,(94,130,117),grain)
    layer(cup<.787,(57,157,156),water_light+glints*.6+10*cup-14*np.clip((.42-y)*8,0,1))
    for start,_ in SPILLS:
        groove,_ = profile(*start,.027,.018)
        layer(groove<1,(124,130,109),grain)
        layer(groove<.62,(73,152,149),water_light)
    # Conserver le bronze et la patine de la bouche de la source V1 (case 12).
    head = original.crop((78,36,115,70)).resize((53,48),LANCZOS)
    matte = Image.new("L",head.size)
    ImageDraw.Draw(matte).ellipse((1,1,51,46),fill=255)
    head.putalpha(matte.filter(ImageFilter.GaussianBlur(1)))
    image.alpha_composite(head,(round(NOZZLE[0]*SIZE)-26, round(NOZZLE[1]*SIZE)-34))
    leaves = [(.238,.425,.034,.2),(.276,.468,.022,1.3),(.225,.489,.019,2.4),
              (.604,.770,.027,1.6),(.652,.738,.034,-.8)]
    pen = ImageDraw.Draw(image)
    for cx,cy,rad,tilt in leaves:
        x0,y0,rr = cx*SIZE,cy*SIZE,rad*SIZE
        blade = [(x0,y0)]
        for a in np.linspace(tilt+.17,tilt+tau-.19,48):
            blade.append((x0+rr*cos(a),y0+rr*.83*sin(a)))
        pen.polygon([(x+1,y+2) for x,y in blade],fill=(39,103,94))
        pen.polygon(blade,fill=(106,147,86))
        pen.line(blade[24:37],fill=(166,183,109),width=2)
        for a in (tilt+2,tilt+3.1,tilt+4.4):
            pen.line((x0,y0,x0+rr*.73*cos(a),y0+rr*.65*sin(a)),fill=(126,162,95),width=1)
    return image


def water_atlas(path, source):
    # Même case de destination que Brune. Les filets sont calculés en double
    # résolution et composés par le jeu sur la pierre immobile.
    cell = 232
    atlas = Image.new("RGBA",(12*cell,10*cell))
    def point(p):
        return ((16+84*p[0])*2,(20+76*p[1])*2)
    def segment(a,b):
        return (*point(a),*point(b))
    def ellipse(p,rx,ry):
        return segment((p[0]-rx,p[1]-ry),(p[0]+rx,p[1]+ry))
    def ring(draw,impact,radius,phase):
        for i in range(2):
            k=(phase+i*.5)%1
            r=radius*(.2+k*.8)
            draw.arc(ellipse(impact,r,r*.64),18+i*130,188+i*125,
                     fill=(198,239,222,round(115*sin(pi*k))),width=2)
    # Les ondulations sont limitées à l'eau du sprite fourni à l'export.
    rgb = np.asarray(source.convert("RGB").resize((168,152),LANCZOS),dtype=float)
    pool = np.clip((np.minimum(rgb[:,:,1],rgb[:,:,2])-rgb[:,:,0]-9)/22,0,1)
    aperture = Image.new("L",(cell,cell))
    aperture.paste(Image.fromarray(np.uint8(pool*255)),(32,40))
    for index in range(120):
        phase = index/120
        frame = Image.new("RGBA",(cell,cell))
        surface = ImageDraw.Draw(frame)
        for i,(_,impact) in enumerate(SPILLS):
            ring(surface,impact,.082,phase*5+i*.31)
        ring(surface,(NOZZLE[0],NOZZLE[1]+.045),.076,phase*6)
        frame.putalpha(ImageChops.multiply(frame.getchannel("A"),aperture))
        pen = ImageDraw.Draw(frame)
        for i,(start,end) in enumerate(SPILLS):
            def fall(u):
                return (start[0]+(end[0]-start[0])*u,
                        start[1]+(end[1]-start[1])*u-.042*sin(pi*u))
            curve=[point(fall(j/12)) for j in range(13)]
            pen.line(curve,fill=(43,139,150,212),width=5)
            pen.line(curve,fill=(145,211,207,222),width=3)
            for j in range(3):
                t=(phase*8+j/3+i*.2)%1
                pen.line(segment(fall(t),fall(min(1,t+.12))),fill=(223,247,235,230),width=2)
            pen.ellipse(ellipse(end,.016,.008),fill=(210,242,229,180))
        # Un faisceau sort d'une seule bouche, s'élargit en haut et retombe
        # dans la vasque. La phase des gouttes reste continue à la boucle.
        center_x = NOZZLE[0]-.012+.004*sin(tau*phase*3)
        apex = NOZZLE[1]-.272-.009*sin(tau*phase*4)
        jet_shape = [(NOZZLE[0]-.011,NOZZLE[1]),(center_x-.010,apex+.075),
                     (center_x-.022,apex+.038),(center_x-.014,apex+.011),
                     (center_x,apex),(center_x+.020,apex+.022),
                     (center_x+.024,apex+.052),(center_x+.012,apex+.087),
                     (NOZZLE[0]+.012,NOZZLE[1])]
        pen.polygon([point(q) for q in jet_shape],fill=(99,195,211,207))
        pen.line([point((NOZZLE[0]-.004,NOZZLE[1])),point((center_x-.005,apex+.079)),
                  point((center_x-.011,apex+.031))],fill=(216,248,242,239),width=2)
        for j in range(9):
            u=(phase*(4+j%3)+j*.381966)%1
            spread=.014 + j*.0028
            dx=spread*sin(j*2.4)-.010
            lift=.258+.025*cos(j*3.1)
            jet=[]
            for k in range(17):
                v=k/16
                jet.append(point((NOZZLE[0]+dx*v,NOZZLE[1]-lift*v+.004*v*sin(tau*(v*1.4-phase*4)+j))))
            pen.line(jet,fill=(105+j*6,191+j*4,197+j*3,135),width=2)
            # Gouttes accélérées par la chute, visibles de part et d'autre du jet.
            p=(NOZZLE[0]+dx*(1+2*u),NOZZLE[1]-lift+(lift+.045)*u*u)
            pen.line(segment(p,(p[0]-.001,p[1]+.008+u*.008)),fill=(223,249,237,218),width=2)
        # Le filet éclairé se lit par-dessus la brume des gouttelettes. Les
        # pointes de l'écume retombent à des instants différents autour de lui.
        pen.line([point((NOZZLE[0]-.003,NOZZLE[1])),point((center_x-.004,apex+.088)),
                  point((center_x-.011,apex+.048))],fill=(207,244,240,235),width=2)
        for j in range(5):
            u=(phase*5+j*.21)%1
            crest=(center_x+.022*cos(j*2.35)*(1+u),apex+.028+.066*u*u)
            pen.line(segment(crest,(crest[0],crest[1]+.009)),fill=(224,246,250,210),width=2)
        atlas.paste(frame,(index%12*cell,index//12*cell))
    atlas.save(path,"WEBP",lossless=True,method=4)


if __name__ == "__main__":
    source_sprite().save(ART/"source.webp","WEBP",quality=95,method=6)
