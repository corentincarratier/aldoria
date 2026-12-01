# Aldoria Character Studio

[Ouvrir le studio dans l’espace concepteur](../../ateliers/?atelier=character-studio)

L’atelier présente les trois modèles RPG facettés à leur stature de référence. Carmine mesure 1,70 m, l’homme 1,75 m et la femme 1,60 m. Sur le modèle féminin, la carrure est resserrée, le buste dessiné et le bassin élargi. Le sprint laisse davantage de place au balancier des bras. Les cases **Chemise**, **Pantalon**, **Veste et ceinture** et **Chaussures** commandent des pièces indépendantes. La tenue de chaque mannequin est mémorisée pendant la visite. La marche, le sprint et le salut restent accessibles pendant l’essayage. Pour tourner, faire glisser le modèle ou utiliser le curseur. La vue en jeu reprend le cadrage orthographique vertical.

## Ressources et export

Le [fichier Blender](../../assets/character-studio/rpg/Garde-robe.blend) contient les rigs et les vêtements. Chaque export GLB contient le mannequin, ses quatre pièces et ses trois prises. Les surfaces recouvertes par la chemise, le pantalon ou les chaussures sont masquées à l’essayage. Le retrait des chaussures révèle les pieds. La chemise et le pantalon partagent aussi une surface masquée dès que l’une des pièces est portée.

Le [script de confection](../../assets/character-studio/rpg/chaussures.py) ajuste chaque paire à la largeur du pied et à l’ourlet du pantalon. Pour régénérer les bottines dans le fichier Blender, exécuter ce script avant l’export.

Depuis la racine du dépôt, avec Blender 4.5.

```sh
"$BLENDER" -b assets/character-studio/rpg/Garde-robe.blend --python-exit-code 1 \
  --python assets/character-studio/rpg/exporter.py
"$BLENDER" -b assets/character-studio/rpg/Garde-robe.blend --python-exit-code 1 \
  --python assets/character-studio/rpg/verifier_sprint.py
python3 -m http.server 8796 --bind 127.0.0.1
WEBKIT=1 node essais/character-studio/verifier-affichage.cjs http://127.0.0.1:8796/
node essais/character-studio/verifier-tenue.cjs http://127.0.0.1:8796/
```

Le contrôle Playwright compare les seize combinaisons de vêtements pour chacun des trois mannequins et vérifie la rotation, l’animation et le retour à l’état initial. Le contrôle d’affichage passe par l’URL directe et le portail, y compris au chargement sans rappel d’animation et au redimensionnement. `CHROME` accepte le chemin d’une installation Chrome locale et `WEBKIT=1` utilise WebKit.

Le contrôle Blender vérifie les contacts entre la veste et les autres maillages par huitièmes d’image sur le cycle de sprint, y compris avec la peau entière visible. Il vérifie aussi que les pans ne se croisent pas entre eux au bassin et que la ceinture et la boucle restent devant le cuir. Il vérifie l’alternance et la direction des deux plis avant, leur absence au repos et à la marche, ainsi que la largeur des appuis et des genoux de l’homme.

## Cour de Brune, test nº 11

Le [test Godot nº 11](cour/) conserve les profils, les prises et le catalogue utilisés lors de sa publication. Le profil JSON du lien configure l’acteur d’essai, et la sauvegarde modérateur utilise `user://aldoria_character_studio.json`.

Pour reconstruire ce test avec Blender 4.5 et Godot 4.4.1 équipé du modèle d’export Web, Python, Pillow et NumPy.

```sh
"$BLENDER" -b assets/carmine-anime/Carmine-anime.blend --python-exit-code 1 \
  --python assets/character-studio/construire.py -- --rapport /tmp/aldoria-studio-qa.json
GODOT="$GODOT" BLENDER="$BLENDER" python3 essais/character-studio/cour/construire.py
node essais/character-studio/verifier.cjs http://127.0.0.1:8796/
```
