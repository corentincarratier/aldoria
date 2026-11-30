"""Construire le paquet Godot de la variante Character Studio."""
from pathlib import Path
import shutil
import sys
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
CAMERA = ROOT / "essais/brune-carmine/camera-3d"
sys.path.insert(0, str(CAMERA))
from construire import build, edit


def variante(stage):
    cible = stage / "studio"
    cible.mkdir()
    for source in (HERE / "studio.gd", ROOT / "assets/character-studio/catalogue.json",
                   ROOT / "assets/character-studio/Humanoide.glb"):
        shutil.copyfile(source, cible / source.name)
    edit(stage / "camera-3d/jeu.tscn", [
        ("res://camera-3d/cour.gd", "res://studio/studio.gd"),
        ("aldoria_brune_camera_3d.json", "aldoria_character_studio.json"),
    ])
    with (stage / "camera-3d/cour.gd").open("a") as script:
        script.write("\nfunc apply_frame_v1(state: Dictionary, dt: float) -> void:\n\tsuper.apply_frame(state, dt)\n")
    edit(stage / "project.godot", [("aldoria-brune-camera-3d", "aldoria-character-studio")])
    edit(stage / "jeu.gd", [("graphismes-brune-camera.cfg", "graphismes-character-studio.cfg")])
    edit(stage / "cour-region.tscn", [
        ('"portals":[]', '"portals":[{"x":410,"y":750,"to":"2,6","at":{"x":606,"y":677},"label":"Rejoindre le Hameau de Brune"}]'),
    ])
    edit(stage / "v1/scenario.js", [("  aldoriaEssai.monde = () => {};\n", "")])
    edit(stage / "v1/regles.js", [
        ("return orbite.sol(mouse.x,mouse.y)", "if(G.zid==='cour-brune')return orbite.sol(mouse.x,mouse.y);\n  return{x:(mouse.x-G.viewX)/G.sc,y:(mouse.y-G.viewY)/G.sc}"),
        ("\n  ({x:mx,y:my}=orbite.direction(mx,my));", "\n  if(G.zid==='cour-brune')({x:mx,y:my}=orbite.direction(mx,my));"),
        ("({x:mx,y:my}=orbite.direction(mx,my));let a=", "if(G.zid==='cour-brune')({x:mx,y:my}=orbite.direction(mx,my));let a="),
        ("function useWorldMapPoint(e){\n  if(G.zid==='cour-brune')return;", "function useWorldMapPoint(e){"),
        ('href="../sortileges.html"', 'href="../../sortileges.html"'),
        ('href="../godot-brune/?equilibrage=1"', 'href="../../godot-brune/?equilibrage=1"'),
        ('href="../" target="_blank" rel="noopener">Versions de test',
         'href="../../" target="_blank" rel="noopener">Versions de test'),
        ("new URL('../../ateliers/?atelier=graphique',window.parent.location.href).href",
         'window.parent.aldoriaStudioRetour'),
    ])


if __name__ == "__main__":
    with TemporaryDirectory(prefix="aldoria-character-studio-") as work:
        build(Path(work) / "projet", HERE / "brune.pck", variante=variante)
