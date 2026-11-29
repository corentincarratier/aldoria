"""Reconstruit le petit paquet de l’essai avec Godot 4.4.1 et les sources V1."""
import json
import os
from pathlib import Path
from shutil import copyfile
from subprocess import run
from tempfile import TemporaryDirectory

here = Path(__file__).resolve().parent
v1 = here.parents[1] / "godot/aldoria"
engine = os.environ.get("GODOT", "godot")
with TemporaryDirectory() as tmp:
    stage = Path(tmp)
    for source in (here / "godot").glob("*"):
        if source.suffix in {".gd", ".tscn"}:
            copyfile(source, stage / source.name)
    project = (v1 / "project.godot").read_text().replace("res://jeu.tscn", "res://bleu.tscn").replace("aldoria-v1-godot", "aldoria-carmin-bleu")
    project = project.replace('enabled=PackedStringArray("res://addons/sols_web/plugin.cfg")','enabled=PackedStringArray()')
    (stage / "project.godot").write_text(project)
    copyfile(v1 / "export_presets.cfg", stage / "export_presets.cfg")
    (stage / "v1").mkdir()
    (stage / "regions").mkdir()
    regions = json.loads((v1 / "regions/index.json").read_text())
    regions["carmin"] = "res://plateau.tscn"
    (stage / "regions/index.json").write_text(json.dumps(regions))
    html = (v1 / "v1/interface.html").read_text()
    for token, value in [
        ("/*ALDORIA_GAME*/", (here / "commandes.js").read_text() + "\n/*ALDORIA_GAME*/"),
        ('<canvas id="cv"></canvas>', '<canvas id="cv" tabindex="-1"></canvas>' + (here / "commandes.html").read_text()),
        ("/*ALDORIA_HOME_CSS*/", "/*ALDORIA_HOME_CSS*/\n" + (here / "commandes.css").read_text()),
    ]:
        if html.count(token) != 1:
            raise ValueError(token)
        html = html.replace(token, value)
    (stage / "v1/interface.html").write_text(html)
    copyfile(here / "scenario.js", stage / "v1/scenario.js")
    for args in [["--editor", "--import"], ["--export-pack", "Web", str(here / "bleu.pck")]]:
        run([engine, "--headless", "--path", tmp, *args], check=True)
