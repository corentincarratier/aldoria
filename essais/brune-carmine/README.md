# Version test nº 5 — Cour de Brune : caméra 3D rotative

L’essai se lance directement en mode modérateur. La caméra orthographique suit Carmine à 70°. Maintenir le clic droit et déplacer la souris horizontalement fait pivoter la vue. Elle garde son orientation au relâchement. Dans **Pause → Caméra orthographique**, comparer 90°, 80°, 70° et 60°, régler la sensibilité ou réinitialiser la vue.

- **ZQSD** ou les flèches déplacent Carmine par rapport à l’écran. **Espace** déclenche la roulade.
- **Clic gauche** utilise l’épée.
- **1** sélectionne Séisme, **2** Boule de feu et **3** Tornade. Maintenir la touche ou le bouton du sort pour viser, puis relâcher pour lancer.
- Trois mannequins permettent de comparer les touches sous différents angles. **Pause → Remettre les zones à zéro** les replace.

## Simulation et rendu

Le paquet temporaire injecte les adaptations de l’essai dans une copie de la V1. Les combats, les portées, les collisions et les trajectoires restent calculés dans le repère de la cour. La caméra Godot et la visée sur le plan du sol utilisent la même base orthographique. Les façades et les arbres deviennent progressivement translucides quand ils recouvrent Carmine. Les obstacles au sol conservent leurs collisions.

La scène reprend le modèle animé de [Carmine](../../assets/carmine-anime/), les modèles [Blender du fournil et de la halle](../../assets/brune-carmine/batiments.blend) et les pavés peints de la cour. À l’export, les bâtiments conservent leur géométrie et les couleurs de chaque matériau. La fontaine à quatre lobes, les arbres et les lanternes sont en volume. Le potager et ses bordures proviennent du sol peint.

Le dessin validé des plaques de Séisme échantillonne ce même sol. La Boule de feu carmin et l’entonnoir sombre de Tornade reprennent leurs dessins d’atelier, ancrés aux positions calculées par la V1. Le cercle au sol matérialise la portée de Tornade sous chaque angle. Ce choix reprend la méthode de Riot Games qui compare les contours visibles d’une compétence et sa zone d’effet. [La clarté dans League](https://www.leagueoflegends.com/fr-fr/news/dev/clarity-in-league/)

## Reconstruire et vérifier

Depuis la racine du dépôt, utiliser Python avec Pillow et NumPy, Blender, puis Godot 4.4.1 avec ses modèles d’export Web sans fils d’exécution.

```sh
GODOT=/chemin/vers/godot BLENDER=/chemin/vers/blender python3 essais/brune-carmine/camera-3d/construire.py
python3 -m http.server 8785
node essais/brune-carmine/verifier.cjs http://127.0.0.1:8785/
```

Le test utilise Playwright. Définir `CHROME` pour utiliser une installation locale de Chrome, `WEBKIT=1` pour utiliser WebKit et `ALDORIA_CAPTURES` pour enregistrer les captures dans un dossier existant.

La version 2D précédente reste récupérable au [commit ad868b6](https://github.com/corentincarratier/aldoria/tree/ad868b65c1e600c4e0bfc5cedc462e4d26155b47/essais/brune-carmine). L’essai 3D enregistre sa partie dans `user://aldoria_brune_camera_3d.json`.
