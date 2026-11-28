"""Publier une entrée directe de la cour avec le paquet de cet export."""
from hashlib import sha256
from pathlib import Path
import sys

dossier = Path(sys.argv[1])
version = sha256((dossier / "index.pck").read_bytes()).hexdigest()[:16]
page = (dossier / "index.html").read_text()
appel = "engine.startGame({"
if page.count(appel) != 1:
    raise ValueError("Appel de démarrage Godot introuvable")
# Charger l'URL versionnée sous le nom de fichier attendu par Godot.
lancement = """function lancerCour(options) {
            return Promise.all([engine.init('index'), engine.preloadFile('index.pck?v=VERSION', 'index.pck')])
                .then(() => engine.start({...options, args:['--main-pack','index.pck']}));
        }
        lancerCour({"""
page = page.replace(appel, lancement.replace("VERSION", version))
page = page.replace("<title>Aldoria · Cour de Brune</title>", "<title>Aldoria · Cour de Brune en perspective</title>")
(dossier / "cour-inclinee.html").write_text(page)
