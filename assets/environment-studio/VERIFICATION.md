# Vérification du 1er décembre 2026

## Atelier Web

Chromium et WebKit ont ouvert l’atelier depuis l’espace concepteur. Le parcours couvre la comparaison des maisons, la vue d’épaule avec Carmine, la grille, la recherche, les favoris, le remplacement d’une pièce, l’accrochage de deux poutres, le miroir, l’historique, la finition, la sauvegarde et le rechargement. L’export TSCN a été ouvert dans Godot, où les trois instances, le miroir et la rugosité ont été vérifiés. À 390 px, la page s’affiche sans débordement horizontal. Les 37 miniatures proviennent du rendu 3D de leur fiche.

## Blender

Blender 4.3.2 a rouvert les sept fichiers de bibliothèque. Le contrôle a compté 37 collections marquées comme assets, chacune avec des maillages et une miniature, et neuf matériaux marqués réutilisables. Les sources de la fontaine ont été copiées à l’identique. Leur version d’origine est plus récente que celle de Blender utilisée pour exporter les aperçus.

## Godot et Brune

Godot 4.4.1 a instancié les 37 scènes du catalogue et chargé les neuf matériaux. Le chemin de démonstration a produit 42 pavés dans deux lots, avec davantage d’instances après élargissement de la courbe.

Le test du village a parcouru Brune avec Carmine en perspective, du départ jusqu’à la fontaine puis à la forge. Il a vérifié la visibilité du personnage, la prise en compte des obstacles par la caméra, les dégagements aux seuils, les collisions du bassin et des caisses, le dialogue avec Brom, son déplacement et le duel. Les captures natives à la fontaine et devant la forge ont servi à examiner les proportions et la lecture du chemin.

## Performances du village complet

Mesure native sur Apple M1 Pro, Godot 4.4.1, rendu Compatibility à 1 280 × 720, sans synchronisation verticale. Le parcours traverse la place et rejoint le parvis de la forge par le sud-est. Le programme relève le temps entre deux images rendues et les compteurs globaux du moteur. Les conditions de charge et le nombre d’images diffèrent entre les relevés. Les compteurs de rendu donnent la comparaison la plus directe.

| Profil | Images relevées | Appels de rendu médians | Primitives médianes | Temps médian | P95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lots globaux, ombres directionnelles | 65 | 1 505 | 948 945 | 85,8 ms | 197,2 ms |
| Lots par secteur, ombres directionnelles | 124 | 601 | 394 608 | 41,4 ms | 70,7 ms |
| Lots par secteur, ombres directionnelles désactivées | 193 | 296 | 178 641 | 47,4 ms | 56,2 ms |

Les lots sectorisés réduisent les appels de rendu médians d’environ 60 % dans le profil avec ombres. Le profil léger réduit encore les appels de 51 %. Le temps d’image médian du profil léger dépasse celui du profil standard sur ces relevés. Les temps d’image restent élevés pour une cible de 30 images/s. La cadence sur une machine modeste, les gains d’éventuels niveaux de détail et le budget de rendu du village restent à vérifier.

## Rejouer les contrôles

Depuis la racine du dépôt, avec Playwright au navigateur souhaité et Godot dans le PATH.

```sh
python3 -m http.server 8792 --bind 127.0.0.1
node essais/environment-studio/verifier.cjs
node essais/environment-studio/verifier.cjs --webkit
godot --headless --path godot/brune-environment --editor --import --quit
godot --headless --path godot/brune-environment -s outils/verifier_bibliotheque.gd
godot --headless --path godot/brune-environment --fixed-fps 60 --quit-after 4400 -s verifier_village.gd
godot --path godot/brune-environment -s outils/mesurer_village.gd
godot --path godot/brune-environment -s outils/mesurer_village.gd -- --leger
```
