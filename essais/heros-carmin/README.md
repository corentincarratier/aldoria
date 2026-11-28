# L’aventurier carmin

[Ouvrir le studio publié](https://aldoria-atelier-carmin.fairloon6.chatgpt.site) · [Voir les quinze mouvements en vidéo](apercus/mouvements.mp4) · [Références et licences](RECHERCHE.md) · [Résultats des essais](VERIFICATION.md)

Ce héros brun sert de base de travail pour la future personnalisation. La cape carmin descend depuis le col et prolonge le mouvement du buste au freinage. [Examiner le demi-tour dans le studio](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=turn) · [Voir les deux études côte à côte](apercus/avant-apres.mp4)

En regardant un tir de dessus, on doit pouvoir suivre l’avancée de la poignée, le recul de la corde puis l’ouverture de la main au lâcher. Le studio s’ouvre sur fond blanc, au repos, avec l’épée, à ×4. **Zoom ×1 · Jeu** restitue l’échelle de la V1 pour les dimensions de la fenêtre.

![Le héros sur fond blanc à quatre fois la taille du jeu](apercus/agrandi.png)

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

## Sources et articulation

Le [patron SVG](../../assets/heros-carmin/pieces.svg) contient les bottes, le corps habillé, les manches, les brassards, les mains fermée et ouverte, l’épaule, le crâne, les cheveux, les armes, le bouclier et le patron de cape. Le groupe de repos permet de l’ouvrir directement dans un éditeur vectoriel. Le devant est dirigé vers −y. Le point (0, 0) de chaque arme est sa prise. La corde et la flèche utilisent la position de la main à chaque pose.

Le [lecteur de pose](../../assets/heros-carmin/pose.js) accepte une observation de présentation. `readV1(state, equipment, observation)` lit le champ `face` (radians du jeu, est = 0), la roulade restante, la charge et sa tension, ou la phase de mêlée. L’appelant fournit l’équipement visible. Il peut compléter l’observation avec la direction réellement parcourue, le cycle des appuis, le lâcher de corde et l’impact reçu. Le placement à la position monde appartient à l’appelant. Le costume ne lit ni n’écrit la sauvegarde.

Les [séquences de démonstration](sequences.js) tiennent l’horloge de l’atelier. Les deux tailles à l’épée reprennent les poses et les fenêtres de balayage de Brune (0,36 et 0,78 s). L’arc et le bâton reprennent les charges de base de 0,6 et 1,1 s, suivies du lâcher. Dans la V1 officielle, les armes de mêlée résolvent le contact au clic. L’adaptateur entre directement en pose de contact puis suit les 0,18 s de geste. L’armé préalable visible dans la boucle des dagues ou de la lance sert à examiner le mouvement. La parade, le lancer générique et l’impact sont des études de poses. La roulade V1 de 0,22 s est entourée d’une impulsion et d’une réception dans le lecteur.

Les mains et les armes partagent la prise calculée à l’extrémité de l’avant-bras. Les genoux relient les chevilles au bassin. Un pied posé garde son point de contact au sol jusqu’au lever, tandis que le buste avance au-dessus de lui. L’atelier conserve ce déplacement dans un repère monde et cadre la caméra sur le personnage. [Squelette et appuis](../../assets/heros-carmin/squelette.js)

Trois attaches suivent le col, douze points mobiles portent le reste de la cape. Le modèle horizontal représente le tombé du dos par une forme de repos et projette l’étoffe dans la vue de dessus. Les accélérations et les pivots déplacent les plis et l’ourlet brodé. La lecture à pas fixe de 1/120 s permet de retrouver la même pose en revenant au curseur. [Simulation de la cape](../../assets/heros-carmin/cape.js) · [Lecture des prises](prise.js)

La [composition du personnage](../../assets/heros-carmin/rendu.js) prépare les pièces rigides une fois. Un canevas transparent reçoit la pose complète avant son affichage sur les fonds.

## Ressource Godot

Copier ensemble [carmin.tres](../../assets/heros-carmin/godot/carmin.tres) et [atlas.png](../../assets/heros-carmin/godot/atlas.png) dans le projet de destination, puis assigner le fichier `.tres` à la propriété `sprite_frames` d’un `AnimatedSprite2D` centré. L’atlas contient 12 poses par séquence, en cases de 128 × 128 à pivot (64, 64). Les pistes font face au nord, à l’exception des orientations successives du demi-tour. Les armes et leurs phases y sont précomposées. Le SVG et le rig restent les sources pour changer l’équipement, la visée et les appuis séparément.

Pour régénérer l’atlas depuis le dépôt servi en HTTP, exécuter `node essais/heros-carmin/exporter-godot.cjs URL_DU_STUDIO DOSSIER_DE_SORTIE` avec Playwright et Chromium disponibles. La variable `CHROME_BIN` peut désigner un navigateur installé.

## Provenance et statut

Les tracés du nouveau costume, des armes et de la cape ont été écrits en SVG avec Codex pour Aldoria. Les poses et le moteur de dessin ont été réalisés en code. La production des images finales repose sur le rendu de ces sources. Les références externes sont des études visuelles, sans ressource tierce incorporée. Les courbes de taille viennent du code d’Aldoria et la comparaison utilise son portrait officiel. Le dépôt ne déclare pas de licence générale pour les ressources du jeu. Cette proposition conserve les droits du projet et n’ajoute aucune licence publique sur ses personnages. La [recherche](RECHERCHE.md) distingue les ressources librement adaptables des références uniquement consultées.

L’étude vit dans un atelier de présentation indépendant, à côté de la V1. Son adoption comme direction artistique et son intégration jouable restent à décider après observation.
