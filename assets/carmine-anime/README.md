# Carmine animé

Proposition en discussion dans [le comparateur de l’atelier](../../essais/heros-carmin/nouvelle-generation/index.html). Le héros d’origine fournit la silhouette à lire de loin. Le [premier prototype articulé](../carmine-3d/sources/README.md) fournit les proportions du corps, les prises des mains et le temps de chaque geste. La fabrication repart de sa scène Blender.

## Rejouer ou reprendre le modèle

Dans Godot 4, importer le GLB et instancier `Carmine-anime.tscn` en gardant le chemin relatif vers le contrôleur commun `../carmine-3d/Carmine.gd`. Appeler `jouer("run")`, `jouer("sword")` ou `jouer("bow")` pour choisir le geste et l’équipement correspondant. Onze actions sont incorporées, dont `idle_bow`, `walk_bow` et `run_bow` pour le port de l’arc à la hanche. L’os Root porte le déplacement. Six os portent les plis et leur retard du haut du dos jusqu’à l’ourlet. Les prises incluent ce mouvement dans le GLB. La scène ajoute une brise en temps réel sur les deux lisières avec quatre clés de forme. Appeler `regler_vent(Vector2(x, z))` sur l’instance pour diriger le vent dans le monde, puis utiliser `brise_variable = true` pour rendre la main à la brise automatique. En roulade, les clés additionnelles reviennent à zéro. Le fichier Blender conserve les maillages, les matériaux, les poids et les courbes modifiables.

Pour reconstruire depuis la racine du dépôt avec Blender 4.5 LTS, conserver le fichier source `assets/carmine-3d/Carmine.blend` à son emplacement.

```sh
blender -b --python-exit-code 1 --python assets/carmine-anime/sources/construire.py
blender -b assets/carmine-anime/Carmine-anime.blend --python-exit-code 1 --python assets/carmine-anime/sources/verifier_poses.py -- --dense
blender -b assets/carmine-anime/Carmine-anime.blend --python-exit-code 1 --python assets/carmine-anime/sources/verifier_arc.py
```

`visage.py` construit les grandes masses de la tête, les paupières, les yeux ambrés et les mèches, puis prépare les mains pour les prises. `costume.py` construit l’habit et son drapé autour de l’armature. `prise_main.py` reconstruit la fermeture des doigts d’épée, `mains_arc.py` reprend les deux mains du tir et `arc_repos.py` conserve la corde côté hanche dans les trois allures. Les mains, les accessoires et la corde possèdent chacun leurs repères. Epic utilise des contrôles de prise indépendants pour que les mains retrouvent un accessoire après un changement de proportions. [Documentation d’Epic sur le transfert de prises](https://dev.epicgames.com/documentation/unreal-engine/animation-retargeting-in-unreal-engine)

`vent.py` fait passer une onde du rang supérieur au milieu, puis à l’ourlet. `ajuster_poses.py` dégage le tissu du nouvel habit et ajuste la hauteur de la roulade avant l’export. Les crédits du corps de base HM08 sont consignés dans [les sources anatomiques](../carmine-3d/sources/anatomie/SOURCES.md).

## Comparer à taille de jeu

Servir la racine en HTTP et ouvrir `essais/heros-carmin/nouvelle-generation/`. Le sélecteur « Côte à côte » propose les trois paires, avec les mêmes lumière, caméra et instant. « Taille du jeu » passe à 90°. Pour reconstruire la planche, installer Playwright et Pillow dans l’environnement de travail.

```sh
node essais/heros-carmin/nouvelle-generation/verifier-anime.cjs http://localhost:8517/essais/heros-carmin/nouvelle-generation/ /tmp/carmine-vues
python3 assets/carmine-anime/sources/planche.py /tmp/carmine-vues
```

Chez Valve, Jason Mitchell, Moby Francke et Dhabih Eng expliquent comment une silhouette reconnaissable et de grandes zones de valeurs distinctes aident à lire un personnage de loin. Ici, le brun de la chevelure, le rouge de la cape, le lin clair et le métal de l’épaule doivent rester distincts sur le plateau bleu, même quand les détails du visage disparaissent. [Illustrative Rendering in Team Fortress 2, Valve](https://cdn.akamai.steamstatic.com/apps/valve/2007/NPAR07_IllustrativeRenderingInTeamFortress2.pdf)

La course 2D est également livrée dans `course-2d.zip`. Elle contient huit orientations de huit images sur un fond transparent, plus la ressource SpriteFrames pour Godot 4. La caméra reste à 90°, le pivot se trouve au centre de chaque case de 96 × 96 pixels et le cycle dure 0,60 s. L’onde de la course boucle avec les os de cape. La brise latérale est prélevée à la même phase pour que le raccord soit continu.

[Comparaison des mains à l’épée](../../essais/heros-carmin/nouvelle-generation/prise-epee.webp) · [Port de l’arc](../../essais/heros-carmin/nouvelle-generation/arc-au-repos.webp)

Le film de 12 secondes reprend le même lecteur. Les quatre premières secondes montrent la course et le départ du pivot à la taille du jeu et à côté à l’agrandissement ×3. Les plans suivants montrent le repos de dos, puis le pivot et la retombée à caméra fixe. `FFMPEG_BIN` peut désigner l’exécutable FFmpeg avec l’encodeur libx264.

```sh
node essais/heros-carmin/nouvelle-generation/verifier-vent.cjs http://localhost:8517/essais/heros-carmin/nouvelle-generation/ essais/heros-carmin/nouvelle-generation/cape-au-vent.mp4
```

Sophie Brennan explique comment Insomniac a ajouté du mouvement perceptible au tissu avec des formes successives pendant le vol en hélicoptère de *Marvel’s Spider-Man*. Pour Carmine, deux formes déphasées font voyager un pli oblique, et deux autres soulèvent les lisières selon la direction du vent par rapport au torse. [Présentation de Sophie Brennan, GDC 2019, diapositives 63 à 72](https://media.gdcvault.com/gdc2019/presentations/Brennan_Sophie_Realtime_Cloth_Solutions.pdf)
