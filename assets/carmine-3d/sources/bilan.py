"""Actualise les chiffres mesurés dans la fiche de l’atelier."""
from pathlib import Path
import json
import re
import struct
import sys
from html import escape

dir=Path(__file__).resolve().parents[1]
site=dir.parents[1]/'essais/heros-carmin/nouvelle-generation'
bench=json.loads(Path(sys.argv[1]).read_text())
glb=(dir/'Carmine.glb').read_bytes()
g=json.loads(glb[20:20+struct.unpack_from('<I',glb,12)[0]])
accessors=g['accessors']
tri=sum(accessors[p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
nodes=len(g['skins'][0]['joints'])
def fmt(n):
    return f'{n:,.0f}'.replace(',',' ')
def size(n):
    return (f'{n/(1024**2):.2f} Mio' if n>=1048576 else f'{n/1024:.0f} Kio').replace('.',',')
def source_size():
    # Chargement du héros actuel sur le plateau, ressources partagées comprises.
    start=dir.parents[1]/'essais/heros-carmin-bleu/personnage.js'
    seen=set()
    def visit(p):
        p=p.resolve()
        if p in seen:return
        seen.add(p)
        if p.suffix=='.js':
            for s in re.findall(r"""(?:from\s*|new URL\()['"]([^'"]+)['"]""",p.read_text()):
                visit(p.parent/s)
    visit(start)
    return sum(p.stat().st_size for p in seen)
stats=bench['data']
names=[('actuel','Modèle actuel dans le comparateur WebGL'),('nouveau','Prototype GLB dans le même comparateur'),('studio2d','Modèle actuel dans son moteur Canvas 2D'),('atlas','Une image de la course précalculée, Canvas 2D')]
def ms(v):return f'{v:.1f}'.replace('.',',')+' ms'
rows=''.join(f'<tr><th scope="row">{label}</th><td>{ms(stats[id]["median"])}</td><td>{ms(stats[id]["p95"])}</td></tr>' for id,label in names)
page=(site/'methode.html').read_text()
def block(name,html):
    global page
    page,n=re.subn(f'<!--{name}-->.*?<!--/{name}-->',lambda _:f'<!--{name}-->{html}<!--/{name}-->',page,flags=re.S)
    assert n==1,name
block('chronos',rows)
block('taille',f'<p>Le GLB pèse <strong>{size(len(glb))}</strong> avec {fmt(tri)} triangles, toutes armes comprises, {nodes} os, {len(g["materials"])} matériaux et {len(g["animations"])} animations. La scène Blender compressée pèse {size((dir/"Carmine.blend").stat().st_size)}. Le lecteur 3D emploie {size((dir/"web/moteur.js").stat().st_size)} de moteur JavaScript partagé entre ses deux vues.</p><p>Le héros actuel du plateau bleu charge {size(source_size())} de dessin SVG et de modules JavaScript, avant compression HTTP. Sa pose de course observée dans le comparateur comporte {fmt(bench["trianglesTemoin"])} triangles. La planche de course précalculée occupe {size((dir/"course.png").stat().st_size)} pour 64 images transparentes.</p>')
block('machine',f'<p>Chromium {escape(bench["ua"].split("Chrome/")[-1].split(".")[0])}, {escape(bench["gpu"])}, une surface de 800 × 480 pixels à densité 1. Caméra verticale, échelle du jeu, un héros en course. Pour chaque méthode, {stats["nouveau"]["n"]} images chronométrées après chauffe, avec lecture d’un pixel à la fin du dessin. Le 95ᵉ centile indique le temps sous lequel se terminent 95 % des images.</p>')
(site/'methode.html').write_text(page)
