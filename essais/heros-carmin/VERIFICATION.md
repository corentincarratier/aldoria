# Vérification de l’atelier

L’étude a démarré sur `66f10681`. La branche a ensuite intégré `ee2d97fa`, qui fusionne la PR [#125 sur les profils de présentation](https://github.com/corentincarratier/aldoria/pull/125). Les PR #64 (bestiaire) et #13 (prototype Roblox) portent sur d’autres sujets. Le diff de l’atelier est limité au costume, à sa présentation, à l’entrée du répertoire des essais et à la mémoire technique.

## Lecture et commandes

Chrome 158.0.8127.37 a ouvert le studio en HTTP à 1280 × 800 pixels CSS. Une seconde ouverture à 390 × 844 a servi à vérifier la disposition étroite. Le fichier HTML autonome a aussi été ouvert depuis le disque.

| Vérification | Résultat |
|---|---|
| Quinze séquences | Repos, marche, course, demi-tour et arrêt, deux tailles à l’épée, dagues, lance, deux tirs à l’arc, bâton, sort, parade, roulade et impact. Cinq phases distinctes rendues pour chaque séquence. Inspection d’une planche de 75 poses et production de la vidéo depuis le même rig. |
| Appuis et visée | Huit orientations de regard et huit directions de pas ont fourni huit rendus distincts dans chaque série. Le tir latéral conserve la visée pendant l’alternance des bottes. |
| Poignets et cape | Contrôle des poses au lâcher, au balayage, pendant les deux pivots du demi-tour et au passage sur l’épaule. L’arc a été décalé vers la joue pour dégager la main de corde. L’écartement des bras au repos a été repris pour mieux distinguer le cuir et le lin. |
| Équipement et transition | Les cinq armes et les mains libres produisent six rendus distincts au repos. Le bouclier apparaît sur la main secondaire. Sa commande se désactive pour la frappe lourde à deux mains. Les changements de prise utilisent une transition visuelle de 0,16 s. |
| Fonds | Les neuf échantillons ont été sélectionnés et la teinte libre a été changée. En comparaison, les neuf canevas transparents de la même image ont des pixels identiques. Seule la couleur derrière eux varie. |
| Taille et contraste | Captures [à ×1](apercus/taille-jeu.png), [à ×4](apercus/agrandi.png) et [sur les neuf fonds](apercus/neuf-fonds.png). À ×1, le volume carmin et le tranchant restent identifiables. Le motif d’ourlet et les doigts ouverts se distinguent surtout à l’agrandissement. |
| Transport | Pause stable, reprise, pas de 1/60 s, retour au début, curseur de position, vitesse ×0,25, bouclage et arrêt en fin de prise vérifiés. Rotation automatique, ombre et zoom ×1/×2/×4/×8 essayés. |
| Affichage étroit | À 390 px, les commandes passent sous la scène. Pas de débordement horizontal de la page. Les grandes cases à fort zoom restent consultables dans la zone de présentation. |
| Référence | Portrait officiel fixe et nouvelle pose à l’arc affichés côte à côte. L’origine du portrait est documentée ci-dessous. Aucun décor du monde n’entre dans les vues. |
| Chargement | Aucune erreur JavaScript non interceptée relevée pendant ces parcours. Le fichier autonome affiche ses neuf fonds et charge son image de comparaison depuis ses données embarquées. |

Pour répéter le contrôle d’interface, servir la racine du dépôt puis lancer `node essais/heros-carmin/verifier.cjs URL_DU_STUDIO` dans un environnement disposant de Playwright et de Chromium. Les contrôles du lecteur doivent être visibles pour cette commande.

## Flux de présentation et Godot

Quatre états produits par `aldoriaHost.tick(0)` dans l’export officiel de `ee2d97fa` ont été transmis au lecteur dans une page distincte. Le repos à l’arc a donné la phase 0, la charge partielle une pose de tir à 0,406, une roulade à moitié parcourue la phase 0,5 et une taille en récupération la phase 0,765. Les coordonnées et la visée proviennent de l’hôte. Les horloges de démonstration appartiennent au studio.

Un test séparé a figé l’état, l’équipement et la pose, puis remplacé les pièces de chevelure et d’épaule. Le dessin a changé. Revenir aux pièces de départ a restitué les mêmes pixels. Les données d’entrée ont gardé leur contenu initial.

Le fichier SpriteFrames et l’atlas ont été copiés dans un projet Godot 4.4.1 indépendant. Après import de l’atlas, les quinze pistes ont été chargées dans un AnimatedSprite2D. Les 180 textures de 128 × 128 ont été sélectionnées et lues, chacune contenant des pixels visibles. Ce contrôle couvre le chargement natif des ressources. Les essais en combat réel, lors des transitions de région et dans les versions distribuées restent à effectuer avant une éventuelle adoption.

## Performances du studio

Mesure sur Apple M1 Pro, Chrome 158 en mode headless, viewport 1280 × 800, DPR 1. Le lecteur jouait **Arc · tir en déplacement** en boucle. Pour chaque réglage, 240 rappels requestAnimationFrame ont été chronométrés après échauffement. Le temps de rappel comprend l’évaluation de pose, les appels Canvas et la mise à jour du lecteur. Le navigateur peut terminer des opérations graphiques en parallèle.

| Affichage | Médiane du rappel | 95e centile | Maximum | Cadence observée |
|---|---:|---:|---:|---:|
| Un fond, ×1 | 0,3 ms | 0,4 ms | 0,6 ms | 60,0 i/s |
| Un fond, ×4 | 0,2 ms | 0,4 ms | 1,3 ms | 60,0 i/s |
| Neuf fonds, ×1 | 0,2 ms | 0,3 ms | 0,4 ms | 60,0 i/s |
| Neuf fonds, ×4 | 0,2 ms | 0,4 ms | 0,5 ms | 60,0 i/s |

Le 99e centile des intervalles d’affichage est de 16,8 ms dans les quatre séries. Les mesures couvrent une machine et un navigateur. Le héros V1 est animé dans un sous-viewport Godot, puis transféré au jeu hybride. Chronométrer sa capture PNG dans le studio aurait mesuré seulement une copie d’image. La comparaison de coût entre les deux animations reste à faire sur un même parcours du jeu.


### Référence V1 au repos, arc équipé

`reference-v1.png` provient du sous-viewport transparent `PortraitArcher` de l’export Web officiel, exécuté depuis l’entrée racine du commit `66f10681e883ffd0d48cf516176497b4c965e972`. Dans une session locale isolée de Chrome, la pose portait les valeurs `bow=true`, `face=-π/2`, `pull=0`, `aiming=false`, `swing=0`, `roll=0` et `paused=false`. La copie du costume vers `aldoriaHost.archer` était terminée. Le monde et son interface ne font pas partie de cette surface. [Scène du sous-viewport](https://github.com/corentincarratier/aldoria/blob/66f10681e883ffd0d48cf516176497b4c965e972/godot/aldoria/jeu.tscn) · [Transfert de la pose](https://github.com/corentincarratier/aldoria/blob/66f10681e883ffd0d48cf516176497b4c965e972/godot/aldoria/jeu.gd) · [Réception du costume](https://github.com/corentincarratier/aldoria/blob/66f10681e883ffd0d48cf516176497b4c965e972/godot/aldoria/v1/hote.js)

Le canevas natif fait 96 × 96 pixels. Le jeu conserve l’ancrage (48, 48) et rend le portrait en 96 × 96 unités monde avant d’appliquer sa caméra. La taille réelle de référence est celle de la caméra à zoom 1, notamment pour un viewport de 1150 × 760 pixels CSS. Le zoom réel est adaptatif selon la fenêtre. La capture du sous-viewport est indépendante de ce zoom.

Le rendu du portrait dans son repère local fait face à l’est. Pour cette image, les pixels du costume ont été permutés d’un quart de tour vers le nord autour du centre, sans interpolation. Les pixels d’alpha > 0 occupent les colonnes 33–71 et les lignes 27–67 incluses. C’est une seule phase de respiration. Cette référence permet de comparer à équipement identique les poses statiques au repos. [Composition de l’archer et caméra du jeu](https://github.com/corentincarratier/aldoria/blob/66f10681e883ffd0d48cf516176497b4c965e972/godot/aldoria/v1/regles.js)
