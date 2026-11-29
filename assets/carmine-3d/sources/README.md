# Refaire Carmine

Le modèle est une proposition de l’atelier. Les entrées de confection sont le corps HM08, les patrons d’Aldoria et les échantillons de pose du studio existant.

## Reconstruire le modèle

Depuis la racine du dépôt, utiliser Blender 4.5 LTS avec Node.js disponible dans le PATH. La commande régénère le fichier Blender compressé et le GLB avec les prises et leurs textures incorporées.

```sh
blender -b --python-exit-code 1 --python assets/carmine-3d/sources/construire.py
```

- `anatomie.py` ajuste la morphologie, les mains et la tête. Le sous-dossier `anatomie/` contient le patron, les cartes et les crédits.
- `habit.py` coupe les vêtements sur le corps ajusté, construit les attaches, les accessoires et leurs matériaux.
- `echantillons.mjs` lit les prises et le drapé du Carmine actuel. `animation.py` construit l’armature, répartit les poids et crée les actions. La racine porte le déplacement horizontal.
- Dans le GLB, `Carmine_Sword`, `Carmine_Bow` et `Carmine_Arrow` sont trois accessoires indépendants. Les prises sont `idle`, `walk`, `run`, `turn`, `roll`, `sword`, `bow` et `cape`.
- Dans Godot 4, placer ensemble `Carmine.glb`, `Carmine.gd` et `Carmine.tscn`. Instancier la scène et appeler par exemple `jouer("bow")`. Dans Blender, utiliser l’éditeur d’actions pour reprendre une prise. L’arc et sa flèche sont masqués à l’ouverture du fichier de travail.

## Reprendre le lecteur et les mesures

Le comparateur réutilise les générateurs de triangles et le tissu de l’ancien modèle. Les deux maillages passent par la même caméra, la même lumière et le même moteur WebGL. Les poses et les accessoires du modèle actuel restent définis dans leur dossier historique.

La dépendance Web est Three.js r170, licence MIT. Le paquet local embarque le lecteur glTF et le rendu avec squelette afin que l’atelier fonctionne sur son propre hébergement. Pour reconstruire le paquet, installer `three@0.170.0` et esbuild dans un répertoire de travail temporaire. Régler NODE_PATH vers ses node_modules avant de lancer esbuild.

```sh
esbuild assets/carmine-3d/web/moteur-source.mjs --bundle --minify --format=esm --outfile=assets/carmine-3d/web/moteur.js
```

Le paquet versionné retire les espaces finaux des chaînes GLSL générées.

Servir le dépôt en HTTP puis rejouer le parcours ci-dessous avec Playwright et Chromium. Le second argument du vérificateur enregistre les vues et la course 2D. Pillow assemble ensuite la planche et les SpriteFrames. Définir CHROME_BIN pour utiliser une installation locale de Chrome.

```sh
node essais/heros-carmin/nouvelle-generation/verifier.cjs http://localhost:8507/essais/heros-carmin/nouvelle-generation/ /tmp/carmine-vues
python3 assets/carmine-3d/sources/precalcul.py /tmp/carmine-vues
node essais/heros-carmin/nouvelle-generation/mesurer.cjs http://localhost:8507/essais/heros-carmin/nouvelle-generation/ > /tmp/carmine-mesures.json
python3 assets/carmine-3d/sources/bilan.py /tmp/carmine-mesures.json
```

`verifier_import.gd` importe le GLB depuis le chemin absolu fourni après `--` dans Godot lancé en mode headless. Il contrôle les maillages skinnés et joue les huit animations.
