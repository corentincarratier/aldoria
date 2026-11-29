"""Recompose l'export de Carmine avec Godot 4.4.1 et les sources partagées."""
import argparse
from base64 import b64encode
import os
from pathlib import Path
from shutil import copyfile
from subprocess import run
import sys
from tempfile import TemporaryDirectory

from peindre import ART, paint

here = Path(__file__).resolve().parent
repo = here.parents[1]
engine = os.environ.get("GODOT", "godot")


def replace(text, before, after):
    if text.count(before) != 1:
        raise ValueError(f"Point d'intégration introuvable ou ambigu : {before}")
    return text.replace(before, after)


def append(path, source):
    path.write_text(path.read_text() + "\n" + source.read_text())


def build(stage, output, artwork):
    # Assembler le même terrain, la même région et le même scénario que Brune.
    run([sys.executable, repo / "godot/partie-brune/preparer.py", stage], check=True)
    if artwork:
        # Les fichiers facultatifs reprennent les noms et repères des ressources
        # d'origine. Le compilateur et les scènes gardent les mêmes collisions.
        for directory, pattern in [("sols", "*.webp"), ("v1", "planches.json")]:
            for image in (artwork / directory).glob(pattern):
                target = stage / directory / image.name
                if not target.is_file():
                    raise ValueError(f"Ressource graphique inconnue : {image}")
                copyfile(image, target)
        for name in ("pas-brune", "prison-cristaux"):
            image = artwork / "art" / f"{name}.webp"
            if image.is_file():
                replace_image(stage / "v1/scenario.js", stage / "art" / image.name, image)

    with TemporaryDirectory(prefix="graphismes-brune-") as tmp:
        graphics = Path(tmp)
        paint(graphics, artwork)
        for name in ("cour-textile", "source-vivante"):
            image = graphics / f"{name}.webp"
            replace_image(stage / "v1/scenario.js", stage / "art" / image.name, image)
    region = stage / "cour-region.tscn"
    region.write_text(replace(region.read_text(), "Vector2(1.7857143, 1.9642857)",
                              "Vector2(0.89285715, 0.98214285)"))

    project = stage / "project.godot"
    project.write_text(replace(replace(project.read_text(), "res://lancement.tscn",
        "res://partie-carmine.tscn"), "aldoria-brune-partie", "aldoria-brune-carmine"))
    copyfile(here / "partie-carmine.tscn", stage / "partie-carmine.tscn")
    v1 = stage / "v1"
    scenario = v1 / "scenario.js"
    sign = "panneau-hameau.webp"
    sign_path = artwork / sign if artwork and (artwork / sign).is_file() else ART / sign
    script = replace(scenario.read_text(), "Object.entries({",
                     'Object.entries({"panneau":"' + image_uri(sign_path) + '",')
    script = replace(script, "function panneau(c,x,y,nom) {", """function panneau(c,x,y,nom) {
    if (nom === 'HAMEAU' && ready(images.panneau)) {
      c.drawImage(images.panneau, x-51, y-31, 102, 34);
      return;
    }""")
    script = replace(script, "c.drawImage(images.eau,f%12*116,Math.floor(f/12)*116,116,116,",
                     "const cell = images.eau.naturalWidth/12;\n    "
                     "c.drawImage(images.eau,f%12*cell,Math.floor(f/12)*cell,cell,cell,")
    scenario.write_text(script)
    append(scenario, here / "scenario.js")

    interface = v1 / "interface.html"
    html = interface.read_text()
    replacements = {
        '/*ALDORIA_EFFECTS*/': '/*ALDORIA_EFFECTS*/\n' + (here.parent / "matieres-sortileges.js").read_text(),
        '/*ALDORIA_GAME*/': (here / "personnage-jeu.js").read_text() + '\n/*ALDORIA_GAME*/',
        '/*ALDORIA_COMBAT_ART*/': (here / "rendu-sorts.js").read_text() + '\n/*ALDORIA_COMBAT_ART*/',
        '<canvas id="cv"></canvas>': '<canvas id="cv" tabindex="-1"></canvas>\n' + (here / "commandes.html").read_text(),
        '/*ALDORIA_HOME_CSS*/': '/*ALDORIA_HOME_CSS*/\n' + (here.parent / "heros-carmin-bleu/commandes.css").read_text(),
    }
    for before, after in replacements.items():
        html = replace(html, before, after)
    interface.write_text(html)

    rules = v1 / "regles.js"
    rules.write_text(replace(rules.read_text(), "label:'Se reposer à la source · <kbd>T",
                             "label:(z.id==='cour-brune'?'Se reposer à la fontaine':'Se reposer à la source')+' · <kbd>T"))

    combat = v1 / "rendu-combat.js"
    script = combat.read_text()
    for before, after in [
        ("AldoriaEffects.quake(c,f.x,f.y,f.a,f.t,f.dur)", "dessinerSeisme(c,f)"),
        ("AldoriaEffects.tornado(c,z.x,z.y,z.r,z.t,z.dur,z.vx)", "dessinerTornade(c,z,false)"),
        ("drawCharge(c);drawHero(c,p);", "drawCharge(c);drawHero(c,p);\n  for(const z of G.Z)if(z.tornado)dessinerTornade(c,z,true);"),
        ("if(f.type==='skillMotion')drawSkillMotion(c,f,k);", "if(f.type==='skillMotion'&&f.id!=='TE8'&&f.id!=='AI8')drawSkillMotion(c,f,k);")
    ]:
        script = replace(script, before, after)
    combat.write_text(script)

    for args in [["--editor", "--import"], ["--export-pack", "Web", output]]:
        run([engine, "--headless", "--path", stage, *args], check=True)


def image_uri(path):
    return "data:image/webp;base64," + b64encode(path.read_bytes()).decode("ascii")


def replace_image(scenario, original, image):
    scenario.write_text(replace(scenario.read_text(), image_uri(original), image_uri(image)))
    copyfile(image, original)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--graphismes", type=Path, help="Dossier facultatif contenant des matières et décors WebP de remplacement.")
    parser.add_argument("--sortie", type=Path, default=here / "brune.pck")
    args = parser.parse_args()
    with TemporaryDirectory(prefix="aldoria-brune-carmine-") as tmp:
        build(Path(tmp) / "projet", args.sortie.resolve(), args.graphismes)
