# Corps humanoïdes blancs V1

## Mannequin de confection de Carmine

Le [mannequin Blender V2](Aldoria_Carmine_Mannequin_V2.blend) et la [planche de face, trois quarts et profil](Aldoria_Carmine_Mannequin_V2.jpg) montrent Carmine en blanc mat et en T-pose. Les proportions suivent l’image du concepteur. La silhouette sous la cape et les bottes a été estimée. Le corps principal est fermé et la peau des mains relie chaque doigt à sa paume. Le corps et ses oreilles comptent 781 faces.

Dans l’Outliner, ouvrir l’œil de **Repères de coupe** pour afficher les courbes du col, de la carrure, de la taille, des hanches, des poignets et des chevilles. Les courbes suivent les sections du corps en pose de repos. Dupliquer une courbe et l’élargir selon l’aisance souhaitée pour tracer une pièce. L’armature de Carmine permet de vérifier ensuite le placement en pose.

### Marche, course et salut

Le [fichier d’animations V2](Aldoria_Carmine_Animations_V2.blend) contient la marche, la course et le salut sur ce mannequin. **Espace** lit l’enchaînement. Les repères de la chronologie ouvrent **Marche à l’image 1**, **Course à l’image 66** et **Salut à l’image 133**. Dans l’éditeur NLA, sélectionner une bande et appuyer sur **Tab** pour éditer son action.

Les doigts de la course forment un poing souple, avec une opposition du pouce et des axes de flexion propres à chaque phalange. Le coude plie dans son axe et le poignet prolonge l’avant-bras. En marche, le pied déroule du talon à l’avant-pied. En course, le bassin absorbe la réception puis remonte à la poussée et les deux pieds quittent le sol. Le salut commence et se termine dans la même pose. [Voir les trois mouvements](Aldoria_Carmine_Animations_V2.mp4)

Jason Zirpolo construit la course en partant du bassin et du contre-balancement des bras, puis affine les mains et les doigts. Insomniac faisait défiler un repère de sol à la vitesse prévue pour vérifier les appuis de ses boucles sur place. Pour Carmine, les cycles Blender restent sur place et la vidéo avance le rig au rythme de chaque cycle sur des traits de sol fixes. [Jason Zirpolo sur la course](https://www.gamedeveloper.com/art/animating-the-run-cycle) · [Le Walk Guide de Ratchet & Clank](https://www.gamedeveloper.com/programming/giving-life-to-ratchet-clank-enabling-complex-character-animations-by-streamlining-processes)

Le contrôle à chaque demi-image vérifie les contacts, les doigts et les intersections des mains avec le corps. La dérive longitudinale maximale sur les appuis est de 0,25 mm en marche et de 1,87 mm en course, sur sol plat avec le déplacement de référence.

```sh
rig_dir="$PWD/assets/humanoid-rig-v1/corps"
blender -b --python-exit-code 1 --python "$rig_dir/construire_mannequin_carmine.py"
blender -b --python-exit-code 1 --python "$rig_dir/animer_mannequin_carmine.py"
blender -b "$rig_dir/Aldoria_Carmine_Animations_V2.blend" --python-exit-code 1 --python "$rig_dir/verifier_animations_carmine.py"
blender -b "$rig_dir/Aldoria_Carmine_Animations_V2.blend" --python-exit-code 1 --python "$rig_dir/apercu_animations_carmine.py"
```

La [scène de confection précédente](Aldoria_Carmine_Mannequin_V1.blend) et les [premières actions](Aldoria_Carmine_Animations_V1.blend) restent consultables.

## Étude du visage de Carmine

Le [visage Blender](Aldoria_Carmine_Visage_V1.blend) s’ouvre en gros plan sur le mannequin blanc. La [planche](Aldoria_Carmine_Visage_V1.jpg) montre de face, de trois quarts et de profil les joues anguleuses, les paupières, les sourcils inclinés, la petite bouche et le relief de la cicatrice gauche. Les yeux reposent sur deux os distincts. La collection **Visage de Carmine** contient les deux yeux, les sourcils et la cicatrice comme maillages sélectionnables. Le [fichier animé](Aldoria_Carmine_Visage_V1_Anime.blend) reprend la marche, la course et le salut V2 avec ce visage.

Satoru Takizawa explique que les grands yeux de The Wind Waker ont mené Nintendo à donner plus de variété aux yeux et à la bouche. Ici, les yeux et les sourcils portent l’expression de départ et les yeux sont orientables indépendamment. Riot insiste sur la ressemblance du modèle vu à petite taille. Valve utilise des ombres et des contours éclairés pour faire lire les volumes. Ici, les traits principaux sont dans la géométrie et la planche utilise une lumière latérale sur un matériau blanc commun. [Nintendo](https://iwataasks.nintendo.com/interviews/wiiu/wind-waker/0/2/) · [Riot Games](https://www.riotgames.com/en/artedu/character-art) · [Valve](https://cdn.steamstatic.com/apps/valve/2007/NPAR07_IllustrativeRenderingInTeamFortress2.pdf)

Le contrôle Blender a vérifié la rotation d’un œil indépendamment de l’autre, la géométrie et les poids sous le col, puis les trois actions V2 avec la nouvelle tête. La prise de travail porte sur les volumes blancs et une expression de repos.

```sh
blender -b --python-exit-code 1 --python assets/humanoid-rig-v1/corps/construire_visage_carmine.py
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

## Base humanoïde neutre pour le RPG

La [scène Blender](Aldoria_Humanoide_RPG_Base_V1.blend) présente un corps blanc de
1,70 m en T-pose, avec des proportions adultes stylisées et une tête ovale
simplifiée. Cette proposition sert à comparer la silhouette et à préparer la
confection. L’armature utilise la hiérarchie Aldoria V1 avec des pivots adaptés
au nouveau corps. Elle porte 55 os déformants, 14 attaches et les contrôleurs IK/FK
des bras et des jambes.

Activez l’œil de `Rig_Humanoide` dans l’Outliner pour voir l’armature. La scène
s’ouvre à l’image 0. La marche, la course et le salut commencent aux images 1,
66 et 133. Les actions sont éditables dans le NLA. Les guides de coupe marquent
le col, la carrure, la taille et les extrémités des manches et des jambes.

L’ombrage à plat et le modificateur **Triangulation visible** donnent au corps
ses facettes. Les 862 quadrilatères du maillage de travail permettent de reprendre
les volumes et les boucles aux articulations. Le modificateur produit 1 774
triangles en lecture et peut être désactivé pour la retouche.

Jan Rosales explique le rôle des boucles d’articulation et de la pose neutre dans
la déformation d’un personnage de jeu. Paige Carter montre dans *Inside Hades*
comment la silhouette et les proportions sont adaptées à la vue du jeu. Pour
Aldoria, ces démarches se traduisent par des boucles aux coudes, genoux et doigts,
et un contrôle de la silhouette en mouvement sous la caméra orthographique à 55°.
[Jan Rosales, Game Developer](https://www.gamedeveloper.com/programming/demystifying-3d-character-rigging-for-games) ·
[Paige Carter, Supergiant Games](https://www.youtube.com/watch?v=cYJ6d1ifSqA)

La [planche](Aldoria_Humanoide_RPG_Base_V1.jpg) montre les volumes de face,
de profil et l’armature. Le [GLB de liaison](Aldoria_Humanoide_RPG_Base_V1.glb)
conserve la T-pose et 70 os compatibles avec le BoneMap. Les trois actions de
contrôle sont dans le fichier Blender.

Pour régénérer les trois fichiers, lancer Blender en arrière-plan avec
`--python construire_base_rpg.py`. Pour contrôler les contacts et les mains
aux images et demi-images, ouvrir ce fichier avec Blender en arrière-plan et
exécuter `--python verifier_animations_carmine.py`.

### Sprint

La bande **Course**, à l’image 66, contient le sprint de la base neutre. Le cycle
dure 18 images à 30 i/s. Chaque appui prend cinq images. Après la réception sur
l’avant-pied, la jambe pousse vers l’arrière et les orteils plient jusqu’au
décollement du talon. Deux boucles supplémentaires par genou étalent la flexion
et conservent le volume autour du pli arrière.

Les bras balancent en opposition avec les jambes. Le buste penche de 11,2 à
13,6° vers l’avant. La jambe arrière se replie plus tôt et l’écart longitudinal
entre les chevilles reste inférieur à 0,72 m. La hauteur du bassin varie de
3,7 mm entre les images 81 et 82.

La [vidéo de contrôle](Aldoria_Humanoide_RPG_Base_V1_Course.mp4) compare la
marche à 0,63 m/s et le sprint à 4,32 m/s au même cadrage. Elle montre aussi
le sprint à 55° et un gros plan sur les pieds. La dérive d’appui maximale est
de 1,72 mm aux demi-images. Les contrôles vérifient le raccord de boucle, la
flexion des orteils, les bras en opposition et les intersections des mains et
des jambes. La vitesse indiquée correspond au déplacement dans l’atelier.

Jason Zirpolo construit le mouvement du bassin avant de reprendre les jambes,
le buste puis les bras. Les mesures de Milan Čoh et de ses collègues montrent
l’importance de la poussée et des contacts brefs pendant un sprint. Le réglage
d’Aldoria transpose ces principes à ses proportions et à son rythme.
[Jason Zirpolo, Game Developer](https://www.gamedeveloper.com/art/animating-the-run-cycle) ·
[Milan Čoh et al., Kinesiology](https://ojs.srce.hr/index.php/kinesiology/article/view/5579)

Rejouer le rendu avec Blender en arrière-plan sur le fichier de la base RPG et
`--python apercu_course_rpg.py`.

## Trois corps RPG animés

La [scène Blender](Aldoria_Corps_RPG_Animes.blend) présente côte à côte trois
bases blanches et facettées. Le gabarit homme de 1,75 m a les épaules et le
buste plus larges. Le gabarit femme de 1,65 m a une carrure plus étroite,
une taille plus marquée et un bassin plus large en proportion. Carmine
conserve le gabarit neutre de 1,70 m. Chaque corps est lié à une armature
éditable qui partage la hiérarchie des 55 os déformants.

Les repères de la chronologie ouvrent la T-pose à l’image 0, la marche à 1,
le sprint à 66 et le salut à 133. Les actions de marche et de sprint de
Carmine reprennent les matrices de la version retenue. Les deux autres
armatures rejouent les mêmes cycles à leur stature. Le dégagement du bras
au sprint est adapté au bassin du gabarit femme.

L’avant-bras droit pivote pour présenter la paume à la personne saluée.
Le mouvement du poignet bascule la main de côté. La
[planche générée par Blender](Aldoria_Corps_RPG_Animes.jpg) montre les trois
paumes à la même image. La méthode de Jason Zirpolo consiste à réutiliser
l’armature de référence et à vérifier les poses. Ici, les pivots sont
recalés sur chaque morphologie et la lisibilité du salut est vérifiée de
face. [Jason Zirpolo, Game Developer](https://www.gamedeveloper.com/art/animating-the-run-cycle)

Pour régénérer la scène et la planche, lancer Blender avec
`--python construire_corps_animes.py`. Le script
`verifier_animations_carmine.py` contrôle les statures, la hiérarchie, les
appuis et l’orientation de la paume sur les trois gabarits.
