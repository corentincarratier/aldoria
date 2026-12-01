"""Reconstruit le petit paquet de l’essai avec Godot 4.4.1 et les sources V1."""
from argparse import ArgumentParser
import json
import os
from pathlib import Path
from shutil import copyfile
from subprocess import run
from tempfile import TemporaryDirectory

here = Path(__file__).resolve().parent
v1 = here.parents[1] / "godot/aldoria"
engine = os.environ.get("GODOT", "godot")
parser = ArgumentParser(description=__doc__)
parser.add_argument("--sentiers", action="store_true", help="Exporter l’essai comparatif des sentiers.")
sentiers = parser.parse_args().sentiers
essai = here.parent / "sentiers-carmin" if sentiers else here
pack = "sentiers.pck" if sentiers else "bleu.pck"
with TemporaryDirectory() as tmp:
    stage = Path(tmp)
    for source in (here / "godot").glob("*"):
        if source.suffix in {".gd", ".tscn"}:
            content = source.read_text()
            if sentiers and source.name == "bleu.gd":
                content = content.replace(
                    '"user://aldoria_carmin_bleu.json"',
                    '"user://aldoria_carmin_boue.json" if JavaScriptBridge.eval("window.boueSentiersActive") '
                    'else "user://aldoria_carmin_sentiers.json"',
                )
                content = content.replace("Le plateau bleu", "L’essai des sentiers")
            (stage / source.name).write_text(content)
    project = (v1 / "project.godot").read_text().replace("res://jeu.tscn", "res://bleu.tscn").replace("aldoria-v1-godot", "aldoria-carmin-bleu")
    project = project.replace('enabled=PackedStringArray("res://addons/sols_web/plugin.cfg")','enabled=PackedStringArray()')
    if sentiers:
        project = project.replace("aldoria-carmin-bleu", "aldoria-carmin-sentiers")
    (stage / "project.godot").write_text(project)
    copyfile(v1 / "export_presets.cfg", stage / "export_presets.cfg")
    (stage / "v1").mkdir()
    (stage / "regions").mkdir()
    regions = json.loads((v1 / "regions/index.json").read_text())
    regions["carmin"] = "res://plateau.tscn"
    (stage / "regions/index.json").write_text(json.dumps(regions))
    html = (v1 / "v1/interface.html").read_text()
    script = (here / "commandes.js").read_text()
    controls = (here / "commandes.html").read_text()
    css = (here / "commandes.css").read_text()
    if sentiers:
        scenario = [(essai / f"{nom}.js").read_text() for nom in ("boue", "scenario", "mannequins")]
        script = "\n".join([script, *scenario])
        controls = controls.replace("Au nord, F pour rejoindre le hameau", '<span id="repere-sentiers">V1 au nord · V2 au sud</span>')
        controls = controls.replace("</span>\n</div>", '</span><a href="../materiaux/?matiere=sentier-terre" target="_top">Atelier</a>\n</div>')
        css += "\n.outils-carmin a{color:#f6e4b5;font-size:14px;padding:4px}"
    for token, value in [
        ("/*ALDORIA_GAME*/", script + "\n/*ALDORIA_GAME*/"),
        ('<canvas id="cv"></canvas>', '<canvas id="cv" tabindex="-1"></canvas>' + controls),
        ("/*ALDORIA_HOME_CSS*/", "/*ALDORIA_HOME_CSS*/\n" + css),
    ]:
        if html.count(token) != 1:
            raise ValueError(token)
        html = html.replace(token, value)
    (stage / "v1/interface.html").write_text(html)
    if not sentiers:
        copyfile(here / "scenario.js", stage / "v1/scenario.js")
    for args in [["--editor", "--import"], ["--export-pack", "Web", str(essai / pack)]]:
        run([engine, "--headless", "--path", tmp, *args], check=True)
