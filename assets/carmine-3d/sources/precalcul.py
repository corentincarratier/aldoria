"""Assemble les vues et SpriteFrames à partir des prises du lecteur WebGL.
python precalcul.py <répertoire des PNG créés par verifier.cjs> (Pillow).
"""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from shutil import copyfile
import sys
from PIL import Image, ImageDraw, ImageFont

base=Path(__file__).resolve().parents[1]
web=base.parents[1]/'essais/heros-carmin/nouvelle-generation'
images=Path(sys.argv[1])
views=[('trois','Trois quarts'),('face','Face'),('dos','Dos'),('profil','Profil'),
       ('dessus','Verticale · 90°'),('visage','Visage'),('habit','Vêtements et métal'),('mains','Main et poignée'),('arc','Arc en tension')]
def font(size):
    for path in ['/System/Library/Fonts/Supplemental/Arial.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if Path(path).exists():
            return ImageFont.truetype(path,size)
    return ImageFont.load_default(size=size)
tile=420
sheet=Image.new('RGB',(tile*3,3*(tile+42)), '#f8f6f1')
draw=ImageDraw.Draw(sheet)
for i,(name,label) in enumerate(views):
    x=(i%3)*tile
    y=(i//3)*(tile+42)
    picture=Image.open(images/(name+'.png')).convert('RGB')
    sheet.paste(picture.resize((tile,tile),Image.Resampling.LANCZOS),(x,y))
    draw.text((x+12,y+tile+6),label,font=font(23),fill='#283439')
sheet.save(web/'planche.webp',quality=91,method=6)
# Les deux lectures de la même image, une à sa taille CSS et une agrandie au plus proche.
pair=Image.open(images/'duo.png').convert('RGB')
w,h=pair.size
comp=Image.new('RGB',(680,393),'#637c94')
d=ImageDraw.Draw(comp)
for i,label in enumerate(['Carmine actuel','Prototype 3D']):
    cx,cy=int(w*(.25+.5*i)),h//2
    frame=pair.crop((cx-58,cy-39,cx+58,cy+67))
    comp.paste(frame,(170+i*340-58,12))
    comp.paste(frame.resize((290,265),Image.Resampling.NEAREST),(25+i*340,112))
    d.text((15+i*340,366),label,fill='white',font=font(18))
comp.save(web/'comparaison-jeu.webp',lossless=True)
copyfile(images/'course.png',base/'course.png')
# L’orientation est décrite par le mouvement apparent du personnage, haut de l’écran = nord.
directions=['nord','nord-est','est','sud-est','sud','sud-ouest','ouest','nord-ouest']
with Image.open(base/'course.png') as img:
    assert img.size==(768,768) and img.mode=='RGBA'
    for y in range(8):
        for x in range(8):
            box=img.crop((x*96,y*96,(x+1)*96,(y+1)*96)).getchannel('A').getbbox()
            assert box and min(box[:2])>1 and max(box[2:])<95, (x,y,box)
text=['[gd_resource type="SpriteFrames" load_steps=66 format=3]',
      '[ext_resource type="Texture2D" path="course.png" id="planche"]']
for y in range(8):
    for x in range(8):
        text.append(f'[sub_resource type="AtlasTexture" id="f_{y}_{x}"]\natlas = ExtResource("planche")\nregion = Rect2({96*x}, {96*y}, 96, 96)')
animations=[]
for y,name in enumerate(directions):
    frames=', '.join('{"duration": 1.0, "texture": SubResource("f_%s_%s")}'%(y,x) for x in range(8))
    animations.append('{"frames": ['+frames+'], "loop": true, "name": &"'+name+'", "speed": 13.333333}')
text.append('[resource]\nanimations = ['+',\n'.join(animations)+']')
with ZipFile(base/'course-2d.zip','w',compression=ZIP_DEFLATED) as z:
    z.write(base/'course.png','course.png')
    z.writestr('course.tres','\n\n'.join(text)+'\n')
    z.writestr('UTILISATION.txt','Copier les deux fichiers dans le même dossier du projet Godot 4. Assigner course.tres à un AnimatedSprite2D centré. Les huit directions ont huit images chacune. Un cycle dure 0,60 seconde.\n')
