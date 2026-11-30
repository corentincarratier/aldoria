# Aldoria Character Studio

[Ouvrir le studio dans l’espace concepteur](../../ateliers/?atelier=character-studio) · [Cour de Brune, test nº 11](cour/) · [Comparer les Carmine](../heros-carmin/nouvelle-generation/)

Choisir un profil ou composer un personnage. Glisser sur le plateau ou utiliser le curseur pour tourner à 360°. La vue à 90° reprend le cadrage orthographique et la taille du modèle dans la cour. **Enregistrer** mémorise le profil dans le navigateur. Le JSON peut être importé dans un autre navigateur ou transmis au constructeur Blender.

Les quatre profils de départ donnent des silhouettes à comparer en mouvement. Le villageois porte du lin et un bonnet, le chaudronnier un tablier et un marteau, le garde une épaulière et une épée, le mage une cape et un bâton. Dans la cour, le personnage apparaît près de Carmine à l’échelle du jeu et joue le geste choisi. Carmine reste le personnage contrôlé. La variante reprend le combat et les menus de la V1, les angles et la rotation du test nº 5, et les passages aller-retour entre la cour et le Hameau. Elle démarre en modérateur et utilise le créneau `user://aldoria_character_studio.json`.

Les visages, coiffures, barbes, vêtements et gestes sont des propositions de comparaison. La lecture des silhouettes et des prises reste à arbitrer ensemble à 90°. Le choix définitif du modèle de Carmine reste en discussion selon C23.

## Ressources et fabrication

Le [catalogue versionné](../../assets/character-studio/catalogue.json) décrit le profil JSON, les teintes, les morphologies, les modules et les prises. Le même GLB et le même catalogue alimentent le studio et Godot. Le prototype utilise le squelette de 64 os de [Carmine animé](../../assets/carmine-anime/), les vêtements et les prises Blender existants. La morphologie agit sur les proportions globales et sur les volumes du torse pour les épaules et le ventre. Les formes du visage ciblent la mâchoire. Les outils de métier suivent la main droite. Le salut, la forge, la veille et le rituel reprennent la posture de repos et ajoutent des poses clés. Le marteau n’est associé à aucun impact sur une enclume.

Depuis la racine, avec Blender 4.5, Godot 4.4.1 et son modèle d’export Web, Python, Pillow et NumPy :

```sh
"$BLENDER" -b assets/carmine-anime/Carmine-anime.blend --python-exit-code 1 \
  --python assets/character-studio/construire.py -- --rapport /tmp/aldoria-studio-qa.json
GODOT="$GODOT" BLENDER="$BLENDER" python3 essais/character-studio/cour/construire.py
python3 -m http.server 8796 --bind 127.0.0.1
```

Pour créer un personnage individuel, ajouter `--profil profil.json --sortie personnage.glb` à la première commande. Ajouter `--blend personnage.blend` pour conserver une scène éditable. L’omission du profil reconstruit la bibliothèque complète de l’atelier.

## Contrôles

Le constructeur bloque l’export si des os ou des prises attendus manquent, si les poids dépassent quatre influences normalisées ou si un personnage peut dépasser 30 000 triangles. La bibliothèque compte 20 048 triangles et le calcul donne au plus 17 338 triangles visibles pour une combinaison. Le rapport échantillonne 17 poses par prise. Il mesure les hauteurs de semelle, les raccords de pose, l’écart de la prise d’épée avec son repère dans la main et les croisements de surface sur trois paires outil-vêtement. Sur la bibliothèque standard, aucun croisement n’a été détecté pour ces trois paires aux poses échantillonnées. L’écart maximal mesuré pour le repère de l’épée est de 4,47 cm. La marche, la course et les quatre gestes de métier reviennent à leur pose initiale après compensation de la translation horizontale. Une mesure géométrique sur quelques poses ne couvre ni toutes les tenues et morphologies, ni le glissement des appuis au sol, ni le contact de chaque doigt. La validation visuelle doit également départager les volumes et les matières.

```sh
WEBKIT=1 node essais/character-studio/verifier-affichage.cjs http://127.0.0.1:8796/
node essais/character-studio/verifier.cjs http://127.0.0.1:8796/
```

Le contrôle utilise Playwright. `CHROME` accepte le chemin d’une installation Chrome locale, `WEBKIT=1` choisit WebKit et `ALDORIA_CAPTURES` désigne un dossier existant pour les captures.

## Références de Brune

Le menu Profil propose Brom et Carmine parmi les habitants et ouvre chacun avec le modèle animé de la maquette. Les cases agissent sur les primitives de chaque vêtement. Des volumes de mannequin articulés complètent les parties cachées du corps pour les essayages. La lecture conserve sa position pendant le changement de tenue.

La chemise de lin de Brom comprend un devant sous la bavette, les manches roulées et le col. Dans le profil Carmine, le choix « Chemise de Brom · lin écru » adapte ces mêmes pièces au torse et au squelette de Carmine. La cape et la veste se retirent séparément pour observer la coupe. Le choix de chemise accompagne le profil enregistré.
