# Aldoria Humanoid Rig V1

Scène Blender de référence avec trois armatures indépendantes, visibles côte à côte en T-pose. Homme 1,75 m, Femme 1,65 m et Carmine 1,70 m. La taille se mesure du sol au sommet de l’os Head. Blender utilise Z vers le haut et −Y vers l’avant. Chaque GLB ramène le personnage à l’origine du sol, avec Y vers le haut et +Z vers l’avant dans Godot.

## Poser et équiper

Sélectionner le rig dans l’Outliner, puis passer en **Pose Mode**. Les collections d’os sont dans l’onglet **Armature Data**. En FK, tourner directement les os de la collection **FK**. Sélectionner une cible `IK_Arm.L/R` ou `IK_Leg.L/R`, puis dans la barre latérale **N → Item → Properties** régler `IK_FK` à 1. Déplacer et tourner la cible. Déplacer son `Pole_*` pour orienter le coude ou le genou. Le réglage est indépendant pour chaque membre et peut être animé. Le passage entre deux poses différentes exige d’aligner les cibles et les rotations FK à la main. Le rig s’ouvre en FK. La légère flexion en profondeur fixe le sens de résolution des coudes et genoux.

La collection **Attaches** révèle 14 os d’équipement. Utiliser un parent de type Bone dans Blender ou `BoneAttachment3D` dans Godot. `Socket_Grip.L/R` et `Socket_Spell.L/R` suivent les paumes. Les dagues, l’épée, l’arc, la lance, le bouclier, le carquois, la cape, le collier et le casque disposent d’attaches dédiées. Le Y local des prises paume et sort pointe vers l’avant en T-pose. Contrôler l’orientation du modèle équipé à la première pose de prise.

## Démonstration des articulations

Ouvrir [la scène de démonstration](Aldoria_Humanoid_Rig_V1_Articulations.blend). La touche **Espace** lit les trois actions de l’image 1 à 49. À l’image 25, l’homme salue en tournant l’épaule et le coude en FK, la femme ferme les doigts et Carmine descend son bassin de 20,5 cm avec les pieds maintenus par leurs cibles IK. En FK on tourne les os dans l’ordre de la chaîne. En IK on place la cible, puis on règle son pôle pour orienter le pli du coude ou du genou. Le fichier maître reste la référence pour habiller les gabarits en T-pose.

Pour régénérer la démonstration et son [rendu](Aldoria_Humanoid_Rig_V1_Articulations.jpg), lancer `blender -b --python-exit-code 1 --python assets/humanoid-rig-v1/demontrer.py`. Le script utilise le fichier maître voisin.

## Blender et Godot

Le nom des os communs suit le [Carmine animé du dépôt](../carmine-anime/). Les trois segments de colonne sont `Spine → Chest → UpperChest`. Le visage ajoute mâchoire et yeux. Chaque main comporte cinq chaînes de trois phalanges. Les 55 os déformants sont joints à `Root` et aux 14 attaches, soit 70 os exportés. Les gabarits facettés ont des poids rigides et montrent l’effet du rig. Ils servent de témoins techniques pour préparer un maillage de personnage.

Les GLB livrés contiennent le gabarit et le squelette en pose de repos. Les contraintes et les contrôleurs IK restent dans le fichier Blender. Pour livrer une animation IK, échantillonner le résultat évalué sur les os du squelette d’export avant l’export GLB. Les trois variantes partagent les mêmes noms et parents. Leur longueur d’os change avec la morphologie. Pour partager une bibliothèque dans Godot, attribuer [Aldoria_Humanoid_BoneMap.tres](Aldoria_Humanoid_BoneMap.tres) au squelette dans les réglages avancés d’import, puis contrôler les appuis et les prises sur chaque corps. Le rig de Carmine animé a une autre pose de repos et ses propres os de cape et équipement. Ses clips ont besoin d’un retargeting. [Documentation Godot](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/retargeting_3d_skeletons.html)

Thomas Vasseur fixe les poses clés avant d’enrichir les transitions de Dead Cells. Ici, le contrôle repose sur des poses de travail courtes pour le pied planté et la main portée au buste. [Retour de Thomas Vasseur](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-)

Pour reconstruire la scène, les exports et la planche depuis la racine du dépôt.

```sh
blender -b --python-exit-code 1 --python assets/humanoid-rig-v1/construire.py
```

## Vérifier

Depuis la racine, le script Blender contrôle le fichier enregistré, les poses FK/IK, les pôles, les doigts, le suivi des prises, les appuis plantés et la hiérarchie du GLB. Le second script charge les trois GLB dans Godot et vérifie l’échelle, les joints du skin et la correspondance avec le profil humanoïde.

```sh
rig_dir="$PWD/assets/humanoid-rig-v1"
blender -b "$rig_dir/Aldoria_Humanoid_Rig_V1.blend" --python-exit-code 1 --python "$rig_dir/verifier.py"
godot --headless --path godot/aldoria --script "$rig_dir/verifier_godot.gd" -- "$rig_dir"
```
