"""Dimensionner le tampon WebGL du jeu hybride avant le démarrage du moteur."""
from pathlib import Path
import sys

page = Path(sys.argv[1])
html = page.read_text()
anchor = 'const engine = new Engine(GODOT_CONFIG);'
assert html.count(anchor) == 1, "Initialisation de l’export Godot introuvable"
# L’atelier de poses utilise toute la fenêtre Godot. Dans le jeu hybride,
# le canevas de l’interface 2D possède son propre tampon et suit la taille CSS.
setup = """// WebKit conserve la voie RGBA : la copie directe WebGL vers Canvas 2D
// peut provoquer une alerte native lors du premier portrait.
if (navigator.vendor !== 'Apple Computer, Inc.' && new URLSearchParams(location.search).get('atelier') !== '1') {
    const surface = document.getElementById('canvas');
    GODOT_CONFIG.canvasResizePolicy = 0;
    surface.dataset.portrait = 'true';
    surface.width = surface.height = 96;
    surface.style.opacity = '0';
    document.body.style.backgroundColor = '#0b0a0f';
    surface.style.width = '100vw';
    surface.style.height = '100%';
    surface.style.position = 'fixed';
    surface.style.inset = '0';
}
"""
page.write_text(html.replace(anchor, setup + anchor))
