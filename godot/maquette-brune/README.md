# Maquette jouable de Brune

Importe ce dossier comme projet dans Godot 4.4.1 et lance-le avec F5. La scène `hameau.tscn` expose les maisons, la forge, la fontaine, le réseau de chemins et leurs dimensions dans l’éditeur.

- **ZQSD** ou **flèches** pour marcher. **Maj** bascule entre marche et course.
- **Clic droit maintenu** et mouvement horizontal pour pivoter à angle fixe. **Molette** pour régler le zoom. Commande validée pour cette maquette.
- La maquette s’ouvre à **55°**. **C** compare 55° et 65° au même zoom. **M** passe en vue de dessus à 90° puis retrouve l’angle choisi.
- **R** pour revenir au départ et remettre le compteur à zéro.
- **F4** pour placer Carmine et le garde à côté de Brom, sur le même plan. **R** restitue le cadrage précédent. **F3** affiche la collision de Carmine.
- **B** pour comparer la chaumière est d’origine à la version d’essai. Le gabarit à l’échelle a une emprise de 4,5 × 4 m, une porte de 2,40 m et un faîte à 5,25 m.

## Test nº 16 — Le village de Brune

[Ouvrir la maquette circulaire dans le navigateur](../../essais/village-circulaire-brune/) ou lancer `village_circulaire.tscn` avec **F6** dans Godot 4.4.1. La maquette s’ouvre à l’épaule de Carmine. Maintiens le **clic droit** pour orienter et incliner la caméra avec la souris. **C** compare la vue à l’épaule et les vues orthographiques à 55° et 65°. **G** affiche l’ensemble du village et restitue le zoom de jeu au retour. **F1** masque ou réaffiche l’aide. La page du test donne aussi accès à la partie modérateur du monde V1.

Depuis le départ au sud, suis le pavage jusqu’à la fontaine, puis prends le chemin du sud-est vers la forge. Le franchissement se fait par le parvis du côté de la place. Brom alterne des arrêts sous l’auvent, dans l’atelier, près du bois et sur le parvis. **F** l’arrête pour parler quand il est à portée et visible. Un second **F**, ou le départ de Carmine, le laisse reprendre son trajet. **T** lance le duel sur le passage qui longe la forge. Pour examiner les trois portes au sud, utilise **G** et tourne autour de la place au clic droit.

Les orientations et les emplacements du bâti se règlent dans `village_circulaire.tscn`. Le premier tronçon de chaque chemin est calculé dans l’axe réel de son seuil. Le parvis suit un contour asymétrique. Le même pavage irrégulier couvre la place et les courbes des chemins, jusqu’aux seuils. Les nuances, joints et éclats varient d’une pierre à l’autre. Le bassin est environ 40 % plus large que dans la version précédente. La disposition élargit les passages entre les groupes de maisons. Les lisières et les murets encadrent leurs parcelles. Le décor et les collisions du mobilier sont construits au chargement depuis ces gabarits. Les limites de déplacement couvrent 60 × 60 m de prairie. Le test utilise Carmine, Brom et le garde repère de la maquette à l’échelle.

Pour distinguer les accès du décor, Gwenaël Massé règle d’abord la lisibilité des collisions et des voies de progression dans *Dead Cells*. Brune applique ce principe avec un pavage clair continu, des clôtures en retrait des seuils et un contraste réservé à la source, à l’Arbre aux Étoiles et au foyer. [Retour d’expérience de Gwenaël Massé](https://www.gamedeveloper.com/production/art-design-deep-dive-giving-back-colors-to-cryptic-worlds-in-i-dead-cells-i-)

Travis McIntosh décrit la gestion de plusieurs types de cadrage dans *Uncharted 3*. À Brune, la vue de suivi sert à marcher et à viser. Le cadrage d’ensemble reste accessible le temps d’inspecter les toitures et les chemins. Près d’un mur, le recul de la caméra se réduit et la vue se relève. [Présentation de Travis McIntosh](https://www.naughtydog.com/blog/naughty_dog_at_gdc_2012)

Charles Lefebvre décrit comment *Assassin’s Creed Origins* assigne aux habitants des objectifs liés à leurs activités. Brom reprend ce principe à l’échelle de sa forge avec quelques lieux, une durée de pause variable et la mémoire des deux derniers choix. [Retour d’expérience d’Ubisoft](https://news.ubisoft.com/en-us/article/1fBJdvSr4f7pMNH3EQ8Z2Y/assassins-creed-origins-building-living-worlds-through-artificial-intelligence)

Vérification et export depuis la racine du dépôt.

```sh
godot --headless --path godot/maquette-brune --fixed-fps 60 --quit-after 4400 --script res://verifier_village.gd
godot --headless --path godot/maquette-brune --export-pack Web "$PWD/essais/village-circulaire-brune/brune.pck"
python3 -m http.server 8796 --bind 127.0.0.1
```

## Échelle vérifiée

| Élément | Maquette d’origine | Maquette à l’échelle |
| --- | --- | --- |
| Carmine au début du repos | 1,740 m | 1,700 m |
| Garde, repère du PNJ moyen | 1,660 m | 1,750 m |
| Brom au début du repos | 1,953 m | 1,950 m |
| Porte d’habitation | 2,00 m | 2,40 m |
| Entrée de la forge | 2,25 m | 3,00 m libres sous le linteau |
| Murs d’habitation | 2,55 à 3,20 m | 3,50 m |
| Faîte des habitations | 3,80 à 4,70 m | 5,15 à 5,70 m |
| Arbre aux Étoiles | 3,42 m | 7,00 m |

Le terrain mesure 32 × 32 m et le quadrillage est espacé de 2 m. La tour et l’ancienne chaumière appelée par **B** servent de repères à part. L’ouverture de la forge forme une alcôve dans le volume de la maquette. Le garde sert de repère dimensionnel avec sa silhouette de test.

Les mesures de Carmine et Brom utilisent les sommets déformés par le squelette au début de leur animation de repos. L’animation fait varier légèrement la position du sommet de la tête. La retouche de Brom allonge les jambes depuis les chevilles, conserve la largeur d’épaules et réduit graduellement la tête jusqu’à 4 %. Le lissage des normales cible le chignon, l’arrière et le sommet des cheveux et les avant-bras. Les matériaux, les poids de skin et les prises Repos et Marche sont conservés. Le nom flottant a été retiré. Le panneau de trajet conserve l’invite **F**.

Thomas Vasseur décrit comment il éprouve les poses de son rig à la taille réellement affichée dans *Dead Cells*. Pour Brune, cela se traduit par une vérification au zoom et à l’inclinaison de jeu, complétée par la comparaison côte à côte à 55° et 65°. [Retour d’expérience de Thomas Vasseur](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-)

## Découvrir Brune

Depuis le départ, rejoins la fontaine à côté de l’Arbre aux Étoiles, contourne le bassin et gagne l’auvent de la forge à l’est de la place. Approche-toi de Brom et appuie sur **F** pour lui parler. **R** relance ce parcours. Utilise **M** et **C** pour comparer la lecture du trajet aux trois inclinaisons.

Dans l’éditeur, les bâtiments se déplacent sous `Volumes`. Brom et l’auvent suivent la forge. L’arbre suit la fontaine.

## Comparer la visée et l’esquive

- **T** lance ou relance la charge au coin de la forge. Le garde et le héros repartent des mêmes positions.
- **Clic gauche** pour tirer. Le panneau indique si le tir touche le garde, rencontre un obstacle ou manque sa cible.
- **Espace** avec une direction pour esquiver. La bande orange indique la trajectoire du garde pendant sa préparation.

Fais un passage à 55°, change avec **C**, puis relance avec **T** à 65°. Le cadrage garde la même taille orthographique et le même azimut. Les tirs laissent le garde poursuivre la charge pour que les deux passages restent comparables.

## Vérifier la scène

```sh
godot --headless --path godot/maquette-brune --fixed-fps 60 --quit-after 5200 --script res://verifier.gd
```


## Export Web du test

Le [test nº 12](../../essais/proportions-brune/) s’ouvre directement avec les commandes de comparaison et de combat disponibles. Il fonctionne sans sauvegarde et utilise le moteur Web déjà distribué avec la cour de Brune. La maquette conserve son parcours et son duel natifs. Les menus, la progression et les traversées du monde V1 appartiennent à la [partie modérateur de la V1](../../essais/godot-brune/).

Pour reconstruire le paquet de la maquette avec les modèles importés et le gabarit Web Godot 4.4.1 installé, exécuter `godot --headless --path godot/maquette-brune --export-pack Web /chemin/vers/le/depot/essais/proportions-brune/brune.pck`. Servir le dépôt par HTTP pour ouvrir la page d’essai.

La retouche de Brom peut être reproduite avec `python outils/retoucher_brom.py /chemin/vers/le/Brom.glb-source Brom.glb` depuis ce dossier, avec NumPy. Le fichier d’entrée est celui de la copie locale de la maquette avant le test nº 12.
