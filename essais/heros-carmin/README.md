# L’aventurier carmin

## Études du héros en volume

Dans le [lecteur du héros](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/#etudes), **Avant / après** lance les deux prises sur une horloge commune. La plus courte conserve sa pose d’arrivée. Le comparatif des roulades parcourt ainsi 44 unités de chaque côté, et la nouvelle prise achève son redressement à 0,58 s. Pour les sorts et les contrôles ajoutés, la légende de gauche identifie le lancer ou l’impact générique qui existait dans le studio. Le réglage **Comparer les fonds** rejoue une pose identique sur neuf couleurs.

Le pli ivoire est une finition du patron court. Les deux bandes du revers suivent les triangles de l’étoffe depuis la couture en nuque. La [planche du col](apercus/pli-ivoire.webp) isole cette finition sur le costume précédent. Le lecteur permet ensuite de l’essayer avec le visage approfondi et les études de matières. Les fermaux et les teintures utilisent les pièces du même corps. La classe et la couleur sont des choix de présentation.

Le geste en volume se compose autour de la locomotion. Les pas conservent leurs cibles dans le monde. Les prises d’arme utilisent les poignets du squelette et l’arc reçoit une tension de 0 à 1. La cadence d’étude s’applique aux cycles de marche ou de course. Les six lanceurs ont chacun une partition de poses et peuvent se jouer sur place, en marchant ou en courant. Une couche d’impact agit sur la pose en cours. Le recul, la projection, le gel et l’effondrement disposent de leur propre trajectoire. Leurs repères temporels servent à la présentation dans cet atelier.

Pour retrouver une pose, les liens reconnaissent `etude=1`, `animation`, `col=plie`, `duo=1`, `t` (secondes), `zoom`, `rate`, `face` et `travel` (degrés), `style`, `charge` (0–100), `pace`, `gait` et `impact`. Au repos ou en course, `weapon` accepte aussi les dagues et le bâton. [Matières](../../assets/heros-carmin/materiaux.js) · [Mouvements équipés](../../assets/heros-carmin/gestes-armes.js) · [Gestes du lanceur et réactions](../../assets/heros-carmin/etudes-gestes.js)


Le studio s’ouvre sur le héros brun debout à mains nues, sur fond blanc à ×4, cape et ombre visibles. **Zoom ×1 · Jeu** reprend l’échelle de la V1 pour les dimensions de la fenêtre. [Ouvrir l’atelier](https://aldoria-atelier-carmin.fairloon6.chatgpt.site)

## Script de la cape en mouvement

**Repos et marche.** Garde la main d’épée près de la cuisse. Relève un peu la pointe pour laisser voir davantage d’acier depuis la caméra du jeu. Raccorde ce port détendu à la montée du grand slash et à la descente qui suit son retour haut.

**Départ et course.** Ouvre le col de chaque côté de la nuque, juste sous les cheveux. Donne de la largeur aux premiers plis sur le haut du dos. Laisse la manche glisser sous l’étoffe quand une épaule avance. L’ourlet reçoit l’impulsion après le haut du pan. [Voir l’attache au repos](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=idle&face=0&zoom=4&t=0#lecteur) · [Adapter le patron à un autre porteur](guide-capes.html)

**Demi-tour et freinage.** Garde les attaches sur le costume. Le bord extérieur poursuit sa course pendant que le bord intérieur se replie. Quand les bottes s’arrêtent, laisse l’ourlet dépasser le corps, revenir et se poser sur le dos. Montre le trajet entier à caméra fixe et à taille de jeu, puis rejoue-le agrandi à mi-vitesse. [Voir le film et le trajet dans l’atelier](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/#cape-vive)

## Adapter le patron

Le [guide de confection](guide-capes.html) présente la coupe, les sources et les gestes qui servent à la vérifier. Dans le code, créer un état de tissu par instance du personnage. `createDrape()` utilise les mesures du héros. Un autre porteur fournit ses dimensions, exprimées dans le repère local du haut du dos, et sa fonction de contact.

| Mesure du patron | Héros | Gabarit large de l’essai |
| --- | ---: | ---: |
| Demi-angle de l’attache arrière, `neckArcDegrees` | 84° | 60° |
| Largeur entre les extrémités de l’attache, `neckWidth` | 7,10 | 8,10 |
| Profondeur postérieure du col, `neckDepth` | 3,00 | 4,00 |
| Hauteur du col, `neckHeight` | 2,15 | 3,00 |
| Largeur du haut du pan, `upperWidth` | 15,80 | 26,00 |
| Largeur nominale de l’ourlet, `hemWidth` | 17,50 | 21,00 |
| Longueur libre, `length` | 23,50 | 32,00 |
| Profondeur du dos, `backDepth` | 5,30 | 6,00 |

Pour un autre personnage, définir son relief dans `contacts(pose)`. La fonction `upperHeight(x, y)` donne la hauteur locale de la surface porteuse sous le col. La fonction `backClearance(side, u)` indique l’espace occupé par le dos selon la position latérale et la distance vers l’ourlet. Le champ facultatif `rearDepth(x, z)` décrit le relief d’une bosse ou d’un baudrier au dos. Une armure peut ajouter des plans de contact. La pose fournit l’origine et l’orientation du haut du dos via `point(x, y, z)`, avec l’axe Y dirigé vers l’arrière et Z vers le haut. Le mouvement du porteur fournit l’horloge, la position, la vitesse et la phase de locomotion.

Initialiser le tissu avec la pose de départ et un pas nul. Puis appeler `stepDrape(tissu, pose, 1 / 120)` à chaque pas de simulation. `drapeFaces(tissu, dessinerTriangle)` émet les faces colorées dans le monde. Les dimensions changent la coupe et les longueurs de repos des mailles. Le second gabarit exerce le même calcul sur un buste de confection animé, dépourvu de bras. [Exemple complet et contrôles](verifier-volume.mjs) · [Solveur et patron](../../assets/heros-carmin/drape.js)

## Repos équipés et grand slash

À l’épée, le héros porte la poignée près de la cuisse. La lame descend et rentre légèrement vers le corps. À l’arc, le poignet bas accompagne l’inclinaison du bois. Les entrées directes ouvrent le nouveau repos au zoom du jeu. Le sélecteur de zoom permet ensuite de lire les prises en détail. [Repos à l’épée](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=idle&weapon=sword&zoom=1#lecteur) · [Repos à l’arc](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=idle&weapon=bow&zoom=1#lecteur)

La prise à caméra fixe montre la montée, le balayage du corps, le retour de la main au-dessus de son point de départ et la descente au repos. Le film présente le geste à vitesse normale puis agrandi au ralenti. L’arrêt sur le retour haut et le gros plan du col permettent d’examiner les deux passages séparément. [Film complet](apercus/grand-slash.mp4) · [Jouer à taille de jeu](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=sword&zoom=1&rate=1#lecteur) · [Jouer au ralenti](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=sword&zoom=4&rate=0.5#lecteur)

## Comparer les ports et les mouvements

Les trois ports de chaque arme se lisent côte à côte à taille de jeu, puis agrandis. Le curseur tourne les six propositions ensemble. Un clic sur le nom d’un port l’ouvre dans le lecteur, où il est possible de tourner, d’enlever la cape ou de changer le fond. La galerie conserve les six propositions de la première comparaison. [Comparer les six propositions](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/#ports)

La roulade traverse les mêmes 44 unités en 0,70 s. À partir de la poussée, on peut arrêter le lecteur sur l’épaule à 0,278 s, sur le dos à 0,353 s et près du premier retour au pied à 0,455 s. Le comparatif rejoue la prise précédente de 1,12 s sous le même angle. [Voir les films](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/#mouvements) · [Comparer les roulades](apercus/roulades-comparees.mp4) · [Course, roulade, frappe et tir](apercus/mouvements-revises.mp4)

## Première étude du corps à mains nues

La prise de 8,60 s enchaîne le repos, le départ, la marche, la course, le demi-tour sur le pied gauche, le freinage, la roulade sur l’épaule droite et le retour au repos. Le film la montre à taille de jeu puis à ×3 et à la moitié de sa vitesse. Les bandes utilisent le même angle de 75°, le même agrandissement et une croix fixe au sol. [Film](apercus/prise-mains-nues.mp4) · [Huit poses de marche](apercus/marche-mains-nues.png) · [Huit poses de roulade](apercus/roulade-mains-nues.png)

Sous le lecteur, quatre arrêts ouvrent directement la phase à examiner. Les commandes **Cape carmin** et **Ombre portée** permettent d’isoler le corps sur la même image. [Marche, main gauche au passage](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=walk&t=0.24) · [Début du pivot](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=take&t=4.5567) · [Cape après l’arrêt](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=take&t=6.28) · [Semelles au-dessus du bassin](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=roll&t=0.353)

Les genoux rejoignent les chevilles par deux segments de longueur fixe. Une main basse disparaît sous chaque surface qui la recouvre dans la projection verticale. La pose entière tourne dans l’espace pendant la roulade et son point le plus bas suit le sol. La lumière oblique projette les triangles du costume et du tissu. Les crampons, la fibule et le dessin des cheveux appartiennent au costume, indépendamment de la piste de mouvement. [Locomotion](../../assets/heros-carmin/locomotion.js) · [Costume](../../assets/heros-carmin/costume-volume.js) · [Drapé](../../assets/heros-carmin/drape.js) · [Rendu](../../assets/heros-carmin/volume.js)

Les études d’armes antérieures restent accessibles dans les commandes de présentation. Les ressources Godot décrites plus bas proviennent de cette étude antérieure. [Références des mouvements](RECHERCHE.md) · [Contrôles des poses](VERIFICATION.md)

## Épée et arc sur le corps en volume

Dans les deux prises, la caméra fixe laisse le héros traverser des repères au sol. À l’épée, la main droite suit la poignée pendant la frappe et le retour en garde. À l’arc, la main gauche porte la poignée et la droite ramène la corde près de la joue. Au lâcher, la flèche poursuit sa course pendant que l’archer termine son pas latéral. Choisir **Zoom ×1 · Jeu** pour juger la silhouette, puis **×0,5** ou l’avance d’une image pour examiner une prise. [Frappe en marchant](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=sword-walk) · [Tir en marchant](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=strafe) · [Film comparatif](apercus/armes-en-marche.mp4)

## De la silhouette au costume

Les [trois silhouettes de recherche](apercus/silhouettes.svg) ont permis d’essayer une cape enveloppante, des pans anguleux et un pan court décalé. La première étude retenait le pan court. La révision allonge le dos, resserre le col et ouvre le bas en plusieurs plis. Une seule tenue a été développée pour concentrer les retouches sur les poses. L’épaule gauche porte une protection de cuir. À droite, le lin plus clair permet de retrouver la main qui tient la lame.

Le dessin est construit dans le plan horizontal. Le sommet du crâne couvre une partie du buste, un nez en raccourci indique l’avant et les bottes émergent selon l’appui. Le centre du crâne se trouve un peu en avant du pivot, les deux épaules à environ 25 unités l’une de l’autre. La longueur visible des avant-bras varie avec le raccourci. À ×1, la doublure prune dégage le bord de cape sur blanc et le large pan rouge en maintient la lecture sur anthracite.

Les grandes faces mates du cuir viennent de l’observation des plaques de Séisme et des Pics de roche. Le pli maître de la cape reprend la courbe interrompue de Vague. L’acier reçoit deux plans de valeurs distinctes. Une petite reprise brodée en fil ocre suit la déformation de l’ourlet. Le [relevé des sept sorts en mouvement](apercus/sept-sorts.jpg) complète la [recherche sur les artistes, les ressources et les méthodes](RECHERCHE.md).

## Utiliser le studio

- **Vue seule** centre le héros sur la couleur choisie. Les neuf échantillons et le sélecteur libre changent le fond.
- **Comparer les fonds** répète les mêmes pixels sur neuf surfaces. À la première ouverture, le studio choisit un zoom qui permet de voir les neuf cases. Les deux modes mémorisent ensuite leur zoom pendant la visite.
- **Visée** tourne le regard. **Direction du pas** règle le déplacement par rapport à la visée. Le tir en déplacement prépare un pas latéral de 90° quand le réglage est à zéro.
- La barre de lecture permet de chercher une pose, ralentir à ×0,25 ou ×0,5, boucler, revenir au début et avancer de 1/60 s. Les mouvements réduits du système ouvrent le studio en pause.
- **Comparer avec le héros officiel** affiche la pose de repos à l’arc des deux costumes sur le fond choisi. Les deux images ont le même pivot, la même orientation et la même échelle. La référence V1 est une capture fixe de son sous-viewport. [Voir la comparaison](apercus/comparaison-v1.png)

## Sources des études de gestes équipés

Le [patron SVG](../../assets/heros-carmin/pieces.svg) contient les bottes, le corps habillé, les manches, les brassards, les mains fermée et ouverte, l’épaule, le crâne, les cheveux, les armes, le bouclier et le patron de cape. Le groupe de repos permet de l’ouvrir directement dans un éditeur vectoriel. Le devant est dirigé vers −y. Le point (0, 0) de chaque arme est sa prise. La corde et la flèche utilisent la position de la main à chaque pose.

Le [lecteur de pose](../../assets/heros-carmin/pose.js) accepte une observation de présentation. `readV1(state, equipment, observation)` lit le champ `face` (radians du jeu, est = 0), la roulade restante, la charge et sa tension, ou la phase de mêlée. L’appelant fournit l’équipement visible. Il peut compléter l’observation avec la direction réellement parcourue, le cycle des appuis, le lâcher de corde et l’impact reçu. Le placement à la position monde appartient à l’appelant. Le costume ne lit ni n’écrit la sauvegarde.

Les [séquences de démonstration](sequences.js) tiennent l’horloge de l’atelier. Les deux tailles à l’épée reprennent les poses et les fenêtres de balayage de Brune (0,36 et 0,78 s). L’arc et le bâton reprennent les charges de base de 0,6 et 1,1 s, suivies du lâcher. Dans la V1 officielle, les armes de mêlée résolvent le contact au clic. L’adaptateur entre directement en pose de contact puis suit les 0,18 s de geste. L’armé préalable visible dans la boucle des dagues ou de la lance sert à examiner le mouvement. La parade, le lancer générique et l’impact sont des études de poses. La roulade V1 de 0,22 s est entourée d’une impulsion et d’une réception dans le lecteur.

Les mains et les armes partagent la prise calculée à l’extrémité de l’avant-bras. Les genoux relient les chevilles au bassin. Un pied posé garde son point de contact au sol jusqu’au lever, tandis que le buste avance au-dessus de lui. L’atelier conserve ce déplacement dans un repère monde et cadre la caméra sur le personnage. [Squelette et appuis](../../assets/heros-carmin/squelette.js)

Dans cette première étude à plat, trois attaches suivent le col et douze points mobiles portent le reste de la cape. Le modèle horizontal représente le tombé du dos par une forme de repos et projette l’étoffe dans la vue de dessus. Les accélérations et les pivots déplacent les plis et l’ourlet brodé. La lecture à pas fixe de 1/120 s permet de retrouver la même pose en revenant au curseur. [Simulation de la cape](../../assets/heros-carmin/cape.js) · [Lecture des prises](prise.js)

La [composition du personnage](../../assets/heros-carmin/rendu.js) prépare les pièces rigides une fois. Un canevas transparent reçoit la pose complète avant son affichage sur les fonds.

## Ressource Godot de l’étude équipée

Copier ensemble [carmin.tres](../../assets/heros-carmin/godot/carmin.tres) et [atlas.png](../../assets/heros-carmin/godot/atlas.png) dans le projet de destination, puis assigner le fichier `.tres` à la propriété `sprite_frames` d’un `AnimatedSprite2D` centré. L’atlas contient 12 poses par séquence, en cases de 128 × 128 à pivot (64, 64). Les pistes font face au nord, à l’exception des orientations successives du demi-tour. Les armes et leurs phases y sont précomposées. Le SVG et le rig restent les sources pour changer l’équipement, la visée et les appuis séparément.

Pour régénérer l’atlas depuis le dépôt servi en HTTP, exécuter `node essais/heros-carmin/exporter-godot.cjs URL_DU_STUDIO DOSSIER_DE_SORTIE` avec Playwright et Chromium disponibles. La variable `CHROME_BIN` peut désigner un navigateur installé.

## Provenance et statut

Les tracés du nouveau costume, des armes et de la cape ont été écrits en SVG avec Codex pour Aldoria. Les poses et le moteur de dessin ont été réalisés en code. La production des images finales repose sur le rendu de ces sources. Les références externes sont des études visuelles, sans ressource tierce incorporée. Les courbes de taille viennent du code d’Aldoria et la comparaison utilise son portrait officiel. Le dépôt ne déclare pas de licence générale pour les ressources du jeu. Cette proposition conserve les droits du projet et n’ajoute aucune licence publique sur ses personnages. La [recherche](RECHERCHE.md) distingue les ressources librement adaptables des références uniquement consultées.

L’étude vit dans un atelier de présentation indépendant, à côté de la V1. Le concepteur a désigné le nouveau héros comme référence pour les proportions, l’anatomie, les vêtements, le niveau de détail et les animations. La révision à figer et son intégration jouable attendent une validation distincte. [Références centrales de la V1](../../jeu/direction-artistique/REFERENCES-VISUELLES.md#six-références-centrales-désignées-par-le-concepteur)
