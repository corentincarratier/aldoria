# Corps humanoïdes blancs V1

## Mannequin de confection de Carmine

Le [mannequin Blender](Aldoria_Carmine_Mannequin_V1.blend) et la [planche de face, trois quarts et profil](Aldoria_Carmine_Mannequin_V1.jpg) montrent Carmine en blanc mat et en T-pose. Les proportions sont relevées d’après l’image du concepteur. La coupe pose une tête large à pans plats sur un cou court et donne au torse une carrure plus large que la taille. La cape et les bottes masquent une partie de la silhouette sur l’image. Leur volume est interprété ici comme un corps à habiller, avec un pied large et une cheville définie.

Dans l’Outliner, ouvrir l’œil de **Repères de coupe** pour afficher les courbes du col, de la carrure, de la taille, des hanches, des poignets et des chevilles. Ces courbes suivent les sections du corps en pose de repos. Dupliquer une courbe et l’élargir selon l’aisance souhaitée pour tracer une pièce. L’armature de Carmine permet de vérifier ensuite le placement en pose. Le maillage comporte 947 faces et un corps principal fermé, avec des doigts et des oreilles en volumes distincts. La vérification couvre la flexion du coude en FK et les cibles des mains et des pieds en IK.

Le [fichier d’animations](Aldoria_Carmine_Animations_V1.blend) contient la marche, la course et le salut de la main sur ce mannequin. **Espace** lit l’enchaînement. Les repères de la chronologie ouvrent **Marche à l’image 1**, **Course à l’image 66** et **Salut à l’image 133**. La marche et la course sont des boucles sur place. Les cibles des pieds sont animées en IK et les bras en FK. Dans l’éditeur NLA, sélectionner une bande et appuyer sur **Tab** pour éditer son action. Le [clip vidéo](Aldoria_Carmine_Animations_V1.mp4) montre le résultat avec un déplacement de présentation pour la marche et la course.

Pour régénérer les actions de Blender depuis la racine du dépôt.

```sh
blender -b --python-exit-code 1 --python assets/humanoid-rig-v1/corps/animer_mannequin_carmine.py
```

Thomas Vasseur décrit comment les volumes 3D simples de Dead Cells facilitent l’ajout d’une pièce d’armure. Ici, les pans plats et les contours de coupe fournissent la surface d’appui et les lignes de départ des vêtements. [Retour de Thomas Vasseur](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-)

Pour reconstruire depuis la scène stylisée voisine.

```sh
blender -b --python-exit-code 1 --python assets/humanoid-rig-v1/corps/construire_mannequin_carmine.py
```

## Variante stylisée d’après Carmine

Le [fichier Blender des corps stylisés](Aldoria_Corps_Stylises_V1.blend) et les rendus [de face](Aldoria_Corps_Stylises_V1.jpg) et [à 55°](Aldoria_Corps_Stylises_V1_55.jpg) présentent l’étude d’après l’image de Carmine fournie par le concepteur. La tête occupe environ un cinquième de la stature. Le volume de la mâchoire, le buste plus court, les avant-bras, les mains et les pieds reprennent les proportions de la référence. La chemise, la cape, les bottes et la coiffure restent à part de cette étude de corps blanc.

Les trois tailles restent 1,75 m, 1,65 m et 1,70 m. Les os sont recalés sur les nouveaux volumes dans cette scène, avec les mêmes noms, hiérarchie et contrôleurs V1. La flexion FK du coude et les cibles IK des mains et des pieds ont été vérifiées sur les nouveaux corps. Les actions et les exports V1 du rig d’origine conservent leur pose de repos propre.

Pour reconstruire avec le fichier des corps blancs voisin.

```sh
blender -b --python-exit-code 1 --python assets/humanoid-rig-v1/corps/styliser_corps.py
```

## Première étude de proportions

Le [fichier Blender](Aldoria_Corps_Humanoides_V1.blend) montre les trois corps en T-pose au sol. Le [rendu de face](Aldoria_Corps_Humanoides_V1.jpg) compare leurs proportions à la même échelle.

| Corps | Stature | Envergure | Proportions proposées |
| --- | ---: | ---: | --- |
| Homme | 1,75 m | 1,782 m | Épaules larges, membres légèrement plus pleins |
| Femme | 1,65 m | 1,623 m | Épaules plus étroites, différence plus marquée entre la taille et le bassin |
| Carmine | 1,70 m | 1,717 m | Épaules intermédiaires, taille plus resserrée |

Chaque maillage a un matériau blanc mat uni, 13 524 sommets et jusqu’à quatre influences normalisées par sommet. Le corps est lié au rig qui porte son nom. Pour afficher les os, activer les superpositions de la vue 3D et l’œil du rig dans l’Outliner. La portée de l’essai couvre les proportions et une flexion FK du coude sur chaque corps. Les poids constitueront un point de départ pour les poses extrêmes et l’habillage.

Les trois corps reprennent la géométrie MakeHuman CC0 déjà utilisée dans le projet pour Carmine. Les sources communes sont dans [l’anatomie de Carmine](../../carmine-3d/sources/anatomie/SOURCES.md). La [cible anatomique féminine complémentaire](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets/macrodetails/caucasian-female-young.target) provient de la même révision et porte sa déclaration CC0. Les hauteurs, largeurs et articulations sont recalées dans Blender sur les trois rigs Aldoria. Dans la production de Dead Cells, Thomas Vasseur partait d’une planche de référence commune pour construire le corps et le squelette ensemble. Ici, la comparaison à échelle commune sert à juger les volumes avant la création de la tenue. [Retour de Thomas Vasseur](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-)

Pour reconstruire depuis la racine du dépôt avec Blender 4.3 ou ultérieur.

```sh
blender -b --python-exit-code 1 --python assets/humanoid-rig-v1/corps/construire_corps.py
```
