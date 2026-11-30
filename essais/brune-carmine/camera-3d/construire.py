"""Assemble l'export Web de la cour 3D avec la simulation de la V1."""
import argparse
from base64 import b64encode
import os
from pathlib import Path
from shutil import copyfile
from subprocess import run
import sys
from tempfile import TemporaryDirectory

here = Path(__file__).resolve().parent
repo = here.parents[2]
sys.path.insert(0, str(here.parent))
from PIL import Image, ImageOps
import numpy as np
from peindre import ART, HEIGHT, RES, WIDTH, colour, compose_floor, stonework, wash


def edit(path, replacements):
    text = path.read_text()
    for before, after in replacements:
        if text.count(before) != 1:
            raise ValueError(f"{path.name} : point d'intégration introuvable ou ambigu : {before}")
        text = text.replace(before, after)
    path.write_text(text)


def composer_paves(target):
    rng = np.random.default_rng(72804)
    y, x = np.ogrid[:HEIGHT, :WIDTH]
    patine = wash(rng, 66)
    finesse = wash(rng, 5)
    with Image.open(ART / "paves.webp") as source:
        pierre, bord, _ = stonework(source, x / RES, y / RES, rng, finesse, parvis=False)
    joint = np.clip((1.45 - bord) / 1.45, 0, 1)
    pierre += (8 * patine + 2 * finesse - 29 * joint)[:, :, None]
    pierre = colour(pierre * 0.80 + [19, 22, 25]).resize((1024, 704), Image.Resampling.LANCZOS)
    pierre.save(target / "cour.webp", quality=90)
    double = Image.new("RGB", (2048, 1408))
    double.paste(pierre, (0, 0))
    double.paste(ImageOps.mirror(pierre), (1024, 0))
    double.paste(ImageOps.flip(pierre), (0, 704))
    double.paste(pierre.rotate(180), (1024, 704))
    double.save(target / "paves-miroir.webp", quality=90)


def build(stage, output, paves=False, variante=None):
    run([sys.executable, repo / "godot/partie-brune/preparer.py", stage], check=True)
    target = stage / "camera-3d"
    target.mkdir()
    if paves:
        composer_paves(target)
    else:
        run([os.environ.get("BLENDER", "blender"), "-b", ART / "batiments.blend", "--python",
             here / "batiments.py", "--", target], check=True)
        compose_floor(lambda name: Image.open(ART / (name + ".webp")), target / "cour.webp", volumes=False)
        copyfile(ART / "herbe.webp", target / "herbe.webp")

    for name in ("cour.gd", "decor.gd", "jeu.tscn", "orbite.js", "scenario.js"):
        copyfile(here / name, target / name)
    if paves:
        edit(target / "jeu.tscn", [
            ('save_file = "user://aldoria_brune_camera_3d.json"',
             'save_file = "user://aldoria_paves_camera.json"\npaves_seuls = true')
        ])
    for directory, model in (("carmine-anime", "Carmine-anime"), ("carmine-3d", "Carmine")):
        dest = stage / directory
        dest.mkdir()
        for extension in (("glb", "tscn", "gd") if directory == "carmine-anime" else ("gd",)):
            name = f"{model}.{extension}"
            copyfile(repo / "assets" / directory / name, dest / name)

    # Injecter les points d'intégration dans le projet temporaire de l'essai.
    edit(stage / "project.godot", [
        ("res://lancement.tscn", "res://camera-3d/jeu.tscn"),
        ("aldoria-brune-partie", "aldoria-paves-camera" if paves else "aldoria-brune-camera-3d"),
    ])
    scene = stage / "cour-region.tscn"
    edit(scene, [
        ('"portals":[{"x":410,"y":750,"to":"2,6","at":{"x":606,"y":677},"label":"Rejoindre le Hameau de Brune"}]', '"portals":[]'),
        ('"tag":"Deux gardes royaux dans la cour de la source."', '"tag":"Terrain d’entraînement de la caméra."'),
    ])
    if paves:
        edit(scene, [
            ('"n":"Cour de Brune"', '"n":"Terrain pavé"'),
            ('"fountain":{"x":175,"y":265}, "foes":[["garde",1],["garde_lance",1]],', '"foes":[],'),
        ])
    v1 = stage / "v1"
    with (v1 / "scenario.js").open("a") as stream:
        stream.write("\n" + (target / "scenario.js").read_text())
        if paves:
            stream.write("""
aldoriaEssai.terrain = zone => zone.id === 'cour-brune';
aldoriaEssai.rencontre = zone => zone.id === 'cour-brune' ? [] : null;
""")
    css = """
:root,html,body,#scr-game{background:transparent;color-scheme:dark}
#camera-help{position:absolute;right:14px;top:54px;pointer-events:none;background:#1c211bd9;color:#fff1ce;padding:.35rem .65rem;border-radius:6px}
#camera-options{margin:.7rem 0;border:1px solid var(--line);border-radius:8px;padding:.65rem}
#camera-options fieldset{display:flex;gap:.65rem;flex-wrap:wrap;border:0;margin:0;padding:0}
#camera-options label{display:inline-flex;align-items:center;gap:.35rem;margin:.3rem 0}
"""
    ateliers = here.parent.parent
    terrain_url = "data:image/webp;base64," + b64encode((target / "cour.webp").read_bytes()).decode()
    orbite = (target / "orbite.js").read_text().replace("/*SOL_COUR*/", terrain_url)
    if paves:
        orbite = orbite.replace("/*ANGLE_INITIAL*/70", "65").replace("/*PAVES_SEULS*/false", "true")
    edit(v1 / "interface.html", [
        ('<canvas id="cv"></canvas>', '<canvas id="cv" tabindex="0" aria-label="Cour de Brune"></canvas>\n<div id="camera-help" aria-hidden="true">Clic droit + souris · Tourner</div>'),
        ("/*ALDORIA_HOME_CSS*/</style>", f"/*ALDORIA_HOME_CSS*/{css}</style>"),
        ("/*ALDORIA_EFFECTS*/", "/*ALDORIA_EFFECTS*/\n" + (ateliers / "matieres-sortileges.js").read_text()),
        ("/*ALDORIA_ICE_ART*/", "/*ALDORIA_ICE_ART*/\n" + (ateliers / "variantes-sortileges.js").read_text()),
        ("/*ALDORIA_GAME*/", "/*ALDORIA_GAME*/\n" + orbite),
    ])
    edit(v1 / "regles.js", [
        ("return{x:(mouse.x-G.viewX)/G.sc,y:(mouse.y-G.viewY)/G.sc}", "return orbite.sol(mouse.x,mouse.y)"),
        ("if(keys.has('KeyW')||settings.alchemy&&keys.has('KeyZ')||keys.has('ArrowUp'))", "if(keys.has('KeyW')||keys.has('KeyZ')||keys.has('ArrowUp'))"),
        ("if(!settings.alchemy&&keys.has('KeyA')||settings.alchemy&&keys.has('KeyQ')||keys.has('ArrowLeft'))", "if(keys.has('KeyA')||keys.has('KeyQ')||keys.has('ArrowLeft'))"),
        ("'KeyW','KeyA','KeyS','KeyD'", "'KeyW','KeyZ','KeyA','KeyQ','KeyS','KeyD'"),
        ("  const ml=Math.hypot(mx,my);", "  ({x:mx,y:my}=orbite.direction(mx,my));\n  const ml=Math.hypot(mx,my);"),
        ("let a=Math.hypot(mx,my)>0.1?Math.atan2(my,mx):p.face;", "({x:mx,y:my}=orbite.direction(mx,my));let a=Math.hypot(mx,my)>0.1?Math.atan2(my,mx):p.face;"),
        ("addEventListener('pointerdown',e=>{if(e.button===2&&(G?.skillAim||G?.alchemyAim)){G.skillAim=null;G.alchemyAim=null;e.preventDefault()}},true);", ""),
        ('if(b&&e.button===0){beginAim', 'if(b&&e.button===0){cv.focus({preventScroll:true});beginAim'),
        ("function useWorldMapPoint(e){", "function useWorldMapPoint(e){\n  if(G.zid==='cour-brune')return;"),
        ("    goHome()\n  }\n  if(m==='respawn')",
         "    window.top.location.href=new URL('../../ateliers/?atelier=graphique',window.parent.location.href).href;\n  }\n  if(m==='respawn')"),
        ("<h2>Pause</h2><details>", "<h2>Pause</h2>${orbite.reglages()}<details>"),
        ("  persist()}\nfunction tryPass", "  persist();ajouterMannequins()}\nfunction tryPass"),
    ])
    edit(v1 / "rendu-combat.js", [
        ("function draw(){\n  const l=G.l,p=G.p;", "function draw(){\n  if(G.zid==='cour-brune'){orbite.dessiner(cx);return}\n  const l=G.l,p=G.p;"),
    ])
    edit(stage / "jeu.gd", [
        ('const GRAPHICS_FILE := "user://graphismes.cfg"', 'const GRAPHICS_FILE := "user://graphismes-paves-camera.cfg"' if paves else 'const GRAPHICS_FILE := "user://graphismes-brune-camera.cfg"'),
    ])
    edit(stage / "surface_web.js", [
        ("    terrain(id,source,placement){", "    courCameraDebug(state){window.bruneCameraGodot=JSON.parse(state);},\n    terrain(id,source,placement){"),
    ])
    if variante is not None:
        variante(stage)
    # Le moteur est le même que celui de l'export Brune existant.
    for args in (["--editor", "--import"], ["--export-pack", "Web", output]):
        run([os.environ.get("GODOT", "godot"), "--headless", "--path", stage, *args], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--paves", action="store_true", help="Assembler le terrain pavé à 65°.")
    parser.add_argument("--sortie", type=Path)
    args = parser.parse_args()
    output = args.sortie or ((here.parent.parent / "paves-camera" if args.paves else here.parent) / "brune.pck")
    with TemporaryDirectory(prefix="aldoria-brune-camera-") as tmp:
        build(Path(tmp) / "projet", output.resolve(), args.paves)
