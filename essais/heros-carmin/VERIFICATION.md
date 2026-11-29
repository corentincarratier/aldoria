# Vérification de l’atelier

## Six attaches et essai sur le plateau bleu

Sur le trajet course, demi-tour et freinage, les six points cousus suivent exactement la nuque à 120 Hz. Entre les attaches, le bord s’écarte de 0,78 unité au maximum de l’ancienne couture. L’écart maximal entre les trajectoires des deux ourlets est de 0,28 unité, pour une excursion de 38 unités. Au freinage, l’ourlet est encore à 27 unités de son repos, puis revient à moins d’une unité. [Contrôle des attaches](verifier-attaches.mjs) · [Film comparatif](apercus/six-attaches.mp4)

Le test navigateur démarre une partie neuve dans Godot, change d’arme, fait courir et rouler le héros, compte la frappe puis suit la flèche de la main au projectile. Après rechargement, il compare la position et l’équipement, va au hameau puis revient par le passage sur le plateau bleu. [Parcours jouable](../heros-carmin-bleu/verifier.cjs)

## Pli de nuque et études du héros

Le contrôle du pli utilise le costume court précédent. Sur 180 combinaisons de pose, angle, échelle et ombre, tous les pixels extérieurs au col et à son bord anticrénelé restent identiques. Le contour extérieur reste identique lui aussi. À taille de jeu, le revers modifie 51 à 53 pixels au repos et 75 à 94 en course dans les vues mesurées. [Planche au repos et en course](apercus/pli-ivoire.webp)

La roulade de référence dure 0,70 s. La prise rapide conserve ses 44 unités, passe sur l’épaule à 0,209 s, sur le dos à 0,278 s, puis sur la botte à 0,372 s. La réception et le redressement se terminent à 0,58 s. Dans la prise continue, le marcheur repart à 7,13 s. Les vitesses d’étude gardent une distance de 44,16 unités par cycle de marche et de 52,80 par cycle de course. Le vérificateur mesure la position des semelles dans le repère du sol. [Contrôles du corps et des tenues](verifier-etude-corps.mjs)

Les prises comparent une faible tension, une tension intermédiaire et la pleine allonge. Le lâcher et le départ du projectile restent synchronisés avec les doigts. Les quatorze gestes de magie, d’impact et de contrôle sont échantillonnés à 120 Hz. Les contrôles suivent les appuis et la hauteur de réception, la direction de la poussée de Vague et de la libération de Boule de feu, la tenue de la pose gelée ainsi que le maintien au sol du corps effondré. [Gestes et réactions](verifier-etudes-gestes.mjs)

Le test des gestes armés couvre 13 392 poses, trois cadences et quatre orientations. Sur ses appuis, la dérive maximale mesurée est de 1,60 × 10⁻¹⁴ unité. Un balayage géométrique supplémentaire a couvert 28 136 poses à 120 Hz sous huit directions, dont les tirs à 0, 25 et 100 % de tension. Aucune intersection transversale de plus de 0,045 unité avec le costume ou la cape n’a été détectée pour les armes examinées. Les contacts voulus avec la main porteuse sont exclus. La prise courte aux dagues peut démarrer avec un pied déjà orienté vers une cible arrière. [Prises, cordes et appuis](verifier-etude-armes.mjs)

Le contrôle croise les triangles du tissu avec ceux du torse, de l’épaulière, des bras, des jambes et des équipements sur 2 357 poses, dont des attaques de côté, un tir vers l’arrière et des impacts superposés. Le tissu est simulé à 120 Hz et échantillonné à 30 images/s. Les contacts repérés avec le bras gauche pendant le slash latéral et avec le bassin à la fin du tir arrière ont été corrigés. Le contrôle dense du tissu pendant le tir couvre également 1 012 positions à 120 Hz. [Contrôle des contacts](verifier-contacts-etudes.mjs)

Dans Chromium, le lecteur a été parcouru sur écran de bureau et à 390 pixels de large. Le contrôle reproduit les arrêts, l’échelle, les neuf fonds, les quatre costumes, le réglage de tension et les deux niveaux d’impact sur un lancer en marche. Les deux versions se calent sur la même horloge jusque dans le dernier appui. Les planches obliques servent à examiner le visage et les garnitures. Le film et le lecteur de mouvement utilisent la caméra verticale. [Parcours du lecteur](verifier-lecteur-etudes.cjs) · [Film comparé](apercus/hero-etudes.mp4)


## Cape portée au pied de la nuque

L’ouverture mesurée entre les deux bouts de la couture passe de 6,322 à 7,104 unités. Les deux rangées suivantes passent de 7,483 à 8,663 et de 9,648 à 11,569 unités. À la naissance du grand pan, la largeur passe de 12,80 à 15,80, soit un gain de 23 %. L’ampleur nominale de l’ourlet reste de 17,50 unités. Dans la vue de dos à taille de jeu, la largeur visible juste sous les cheveux passe de 13,5 à 16,5 pixels au repos. En course, la médiane passe de 11 à 13 pixels à mains nues et à l’épée.

Le contrôle retrouve les faces du col de la tunique dans le costume dessiné. À chaque pas de 1/120 s, les dix points de couture et les neuf sommets intercalaires de l’étoffe restent à moins de 0,000001 unité de ces faces. Le contrôle des triangles de tissu et des broderies sur 3 389 poses couvre la course, les deux entrées en roulade, la frappe, le tir et le pivot. Il ne relève aucune traversée du torse, des épaules ni du bassin sur ces poses. Les deux bords latéraux peuvent glisser sur le costume pendant le balancement des bras. À taille de jeu et de dos, on peut suivre le bord carmin sous les cheveux, puis le lin clair qui se découvre quand la manche avance. La comparaison à 24 s oppose le premier col de nuque à la coupe élargie. Les deux versions partagent la pose, l’échelle et l’instant de la foulée. [Film à partir du repos](apercus/cape-en-mouvement.mp4?v=nuque-elargie#t=24) · [Contrôle géométrique](verifier-volume.mjs)

Un buste de confection plus large exerce le patron sur 121 poses en translation et en rotation. Son encolure mesure 8,10 unités entre les extrémités, contre 7,10 sur le héros. Le haut du pan passe de 15,80 à 26 unités et la chute mesurée près du milieu du pan passe de 22,96 à 31,18 unités. Le test vérifie aussi que modifier uniquement l’ampleur de l’ourlet laisse l’encolure et la carrure à leur place. Les deux patrons rendent chacun 252 triangles, broderies comprises. [Planche des deux coupes](guide-capes.html#porteurs)

## Étude précédente des coutures sur les deux épaules

Sur la version précédente, les points du bord de cape dérivaient jusqu’à 4,91 unités sur le cuir gauche et 7,14 sur le lin droit pendant la course à l’épée. Dans le demi-tour, ces écarts atteignaient 10,26 et 7,03 unités. Dans cette étude, le contrôle suivait cinq points de matière sur chaque épaule, repérés dans les triangles du costume réellement dessinés. À chaque pas de 1/120 s, il comparait le bord de cape à ces points ainsi que leur déplacement depuis l’image précédente. L’écart restait inférieur à 0,000001 unité. Le milieu et l’ourlet conservaient leur inertie pendant le pivot et le freinage.

À taille de jeu, le contact visible entre le carmin et la manche droite passe de 60 à 72 images sur les 72 instants du cycle échantillonnés à 120 Hz, à mains nues et à l’épée. Dans la vue de dos, les coutures avancent en sens opposés pendant 67 de ces pas. À 0,50 s dans la boucle de course, la manche de lin progresse vers l’avant, avec le tissu carmin continu depuis la nuque jusqu’à sa couture. Cette prise de l’attache aux épaules a servi de référence pour la comparaison avec le col à la nuque. [Même foulée dans le lecteur](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=run&weapon=sword&face=0&zoom=4&t=0.50#lecteur)

## Port de l’épée et trajet de la cape

Au repos, la projection de la garde à la pointe passe de 8,84 à 12,89 pixels à l’échelle du jeu. Sur un cycle de marche, elle passe de 9,20–11,05 à 13,04–14,72 pixels. La poignée conserve sa position au repos. En marche avant, la main s’écarte de 2,8 unités pour dégager le tibia. Un pas latéral du côté armé fait passer la garde devant le genou. Sur la frappe sur place, l’axe et la prise concordent avec la version précédente entre 0,25 et 1,25 s, retour haut compris. La piste des appuis est commune au trajet à mains nues jusqu’au freinage. Le test contrôle les deux bottes posées, la vitesse nulle et l’épée en main durant le repos final. [Contrôle du corps](verifier-volume.mjs) · [Trajet à l’épée](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=cape-study&zoom=1#lecteur)

Le contrôle géométrique à 120 Hz ne relève plus d’intersection entre l’épée et les jambes pendant la marche simple et le trajet de la cape dans les huit directions testées. La frappe déjà approuvée conserve ses poses actives. Dans sa variante en marche, la garde et le départ de lame chevauchent brièvement le tibia droit au retour, visible au ralenti vers 1,24 s. [Examiner ce passage](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=sword-walk&zoom=4&t=1.24#lecteur)

Lors d’une accélération contrôlée de 0 à 88 unités/s en 0,20 s, les deux plis suivis près du col atteignent la moitié de leur déplacement après 0,06 et 0,08 s. Le milieu y arrive à 0,33 s, puis l’ourlet à 0,49 s. Dans la prise à l’épée, la cape reste ouverte pendant le demi-tour. Entre 6,16 et 6,34 s, après l’arrêt du bassin, le milieu se déplace encore de 9,1 unités et le bord libre de 11,3 dans le repère du thorax. Au repos, son frémissement vertical reste inférieur à un pixel de jeu. [Film et script de la passe](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/#cape-vive)

## Repos équipés et grand slash

Le contrôle compare la main et l’axe de la lame des deux extrémités de la frappe au repos équipé, puis vérifie la montée à 0,44 s, le retour haut à 1,16 s et la position finale. La rotation déplace le bassin, le genou et la main libre entre la montée et la fin du balayage. Les contrôles d’appuis et de prises sont rejoués sur les huit directions du pas dans la version en mouvement. [Contrôle des poses](verifier-volume.mjs)

Au repos, la poignée se trouve à 23,7 unités du sol. Elle atteint 45,1 près de l’épaule à 0,44 s, revient à 28,0 à 1,16 s puis descend à 23,6 à 1,50 s. Entre la montée et la fin du balayage, le bassin tourne d’environ 40° et le thorax de 85°. À 30° de vue, 61 % de la silhouette de la main gauche reste visible sur l’arc au repos.

Le test du studio suit les liens publiés vers les deux repos, les lectures normale et ralentie et l’arrêt sur le retour haut. Il charge et lit également la vidéo depuis la section dédiée. [Lecteur et film](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/#frappe)

Pour le col, les mêmes fenêtres sous les cheveux ont été relues sur trois rendus de la même pose, avec la cape retirée, avec l’ancienne cape et avec la nouvelle. En vue nord au zoom ×9, la surface carmin visible au repos passe de 556 à 1 509 pixels côté cuir et de 1 216 à 1 647 côté lin dans ces fenêtres. Les dix coutures gardent leur position dans le repère du thorax. Le test vérifie que chaque triangle du col ou du dos reste à l’extérieur de la coque pendant les gestes. Le gros plan du film reprend le fond bleu de la capture annotée. [Comparer le col au repos et en course](apercus/col-avant-apres.webp)

## Six ports, roulade et course

Le lecteur parcourt les six propositions et les dix-sept séquences précédentes. Le contrôle de la galerie lit douze portraits, tourne les six poses de 180°, vérifie que les douze images changent puis ouvre la pose choisie à partir de son nom sur un écran de 390 px. Le lecteur de roulade annonce 0,70 s.

Le contrôle du corps vérifie la longueur des segments et les surfaces porteuses aux nouvelles clés. Pendant une foulée à mains nues, à l’épée et à l’arc, il mesure le déplacement de chaque épaule, coude et poignet relativement au corps. Les six ports gardent leur main sur la poignée. Pendant la frappe, le tir, la roulade et le demi-tour, le contrôle à 120 Hz vérifie la position du drapé et de ses ornements par rapport au plan de contact de l’épaulière. [Test des volumes](verifier-volume.mjs) · [Test du studio](verifier.cjs)

À l’échelle du jeu, deux appuis opposés ont été relus pour trois orientations d’affichage (0°, 90° et 180°), à mains nues puis avec chaque arme. La cape masque parfois les bottes à pleine course. Le coude libre et le déplacement latéral du buste permettent encore de suivre l’alternance. Les poses du tir et de la frappe ont été revues sous deux angles opposés. Un contrôle d’intersection des triangles de la coque avec les brassards, mains, armes et corde a parcouru les gestes équipés à 120 Hz.

Les attaches du manteau restent fixes dans le repère de confection. Dans le virage, les sommets libres entre les attaches, au milieu du dos et à l’ourlet s’écartent de leur position au repos d’environ 3, 16 et 30 unités respectivement à 4,75 s. Après le freinage, on peut avancer image par image à partir de 6,24 s pour suivre la retombée. [Arrêt dans le virage](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=take&t=4.75) · [Après le freinage](https://aldoria-atelier-carmin.fairloon6.chatgpt.site/?animation=take&t=6.24)

## Prises et appuis en mouvement

Le contrôle à 120 Hz porte sur 6 544 poses équipées, réparties entre cinq séquences et huit directions du pas. La paume coïncide avec la poignée de l’arme. Les deux bras gardent leurs longueurs. Pendant la prise de corde du tir en marche, les doigts, la corde et l’encoche coïncident. Après le lâcher à 1,20 s, le contrôle retrouve la flèche sur sa trajectoire indépendante du marcheur. L’écart maximal d’un contact de semelle entre deux images d’appui atteint moins de 0,000001 unité. Les chevilles suivent exactement la piste à mains nues à la même distance parcourue.

Le [film comparatif](apercus/armes-en-marche.mp4) montre la frappe en avant et le tir latéral, à vitesse normale puis à mi-vitesse. La caméra et les marques au sol restent fixes dans chaque prise.

## Mesures de la première étude équipée

À l’échelle de jeu dans Chrome 158 sur M1 Pro, 242 images du héros, cape et ombre comprises, ont été comparées pixel par pixel à la lecture des deux mêmes séquences depuis une planche précalculée. Les 242 comparaisons RGBA sont identiques pour l’orientation testée. Le tableau donne le 95e percentile du temps CPU de dessin du héros. Le coût de la commande de dessin d’une image exclut la présentation finale par le GPU.

| Mode de dessin | Épée | Arc |
|---|---:|---:|
| Calcul du volume dans l’atelier | 5,1 ms | 5,2 ms |
| Lecture d’une image précalculée | 0,2 ms | 0,1 ms |
| Calcul du volume, CPU Chrome ralenti ×4 | 18,1 ms | 17,7 ms |
| Lecture d’une image, CPU Chrome ralenti ×4 | 0,2 ms | 0,2 ms |

Les deux planches rectangulaires à 60 images/s occupent ensemble 19,62 Mio en RGBA pour cette seule orientation. Le détourage, la cadence d’animation et le chargement par tenue sont donc des paramètres de production à mesurer. Le ralentissement logiciel s’applique au poste de développement. Une mesure du jeu complet sur le PC cible reste nécessaire, en particulier au premier combat et aux transitions.

## Corps à mains nues

Le studio et les captures utilisent le même squelette, le même costume et le même drap. La prise dure 8,60 s. Le film de 25,80 s contient 1 548 images à 60 i/s, avec une seconde lecture agrandie à demi-vitesse. Les deux bandes montrent huit arrêts chacune. [Prise](apercus/prise-mains-nues.mp4) · [Marche](apercus/marche-mains-nues.png) · [Roulade](apercus/roulade-mains-nues.png)

| Arrêt dans le studio | Observation |
|---|---|
| Marche, 0,24 s | La main gauche passe entièrement sous l’épaule. À 0,36 s elle ressort et la droite disparaît. Le tampon de profondeur a été contrôlé des deux côtés en tournant le costume. |
| Prise continue, 4,56 s | Sur la première image suivant le départ du pivot, les lignes d’épaules et de hanches tournent déjà. L’avant-pied gauche conserve son contact dans le monde jusqu’à la fin du demi-tour. |
| Roulade, 0,48 puis 0,60 s | L’épaule droite touche le sol à 0,48 s. Le haut du dos le touche à 0,60 s, les deux chevilles sont au-dessus du bassin et les barrettes des semelles deviennent visibles. La hanche porte le corps à 0,69 s et la botte droite à 0,78 s. |
| Prise continue, 6,16 à 6,45 s | La trajectoire du bassin est arrêtée. L’ourlet poursuit son déplacement puis se rabat. Après la roulade les deux pieds retrouvent un appui stable. |

Le contrôle du squelette parcourt 7 896 poses sur quatre directions. Il vérifie les longueurs, les phases de suspension, le pivot, l’altitude du point de contact du costume et les appuis de réception. Le contrôle d’interface couvre les seize séquences du studio, les neuf fonds, huit visées et huit directions de déplacement. Exécuter `node essais/heros-carmin/verifier-volume.mjs` et le contrôle Playwright `verifier.cjs` depuis le dépôt servi en HTTP.

## Étude équipée précédente

La deuxième étude reprend la première proposition de la PR #126 et la base officielle `09d6d0d5`, qui intègre le travail natif de la PR #127. Le comparatif vidéo utilise la première proposition de cette même branche à gauche et la révision à droite. Les deux prises ont le même angle, la même échelle et la même chronologie. [Comparatif de six mouvements](apercus/avant-apres.mp4)

## Lecture et commandes

Chrome 158.0.8127.37 a ouvert le studio en HTTP à 1280 × 800 pixels CSS. Une seconde ouverture à 390 × 844 a servi à vérifier la disposition étroite. Le fichier HTML autonome a aussi été ouvert depuis le disque.

| Vérification | Résultat |
|---|---|
| Quinze séquences | Repos, marche, course, demi-tour et arrêt, deux tailles à l’épée, dagues, lance, deux tirs à l’arc, bâton, sort, parade, roulade et impact. Cinq phases distinctes rendues pour chaque séquence. Inspection des prises de marche, demi-tour et estoc. Le film complet contient 821 images produites avec le même squelette que le studio. |
| Appuis et visée | Huit orientations de regard et huit directions de pas ont fourni huit rendus distincts dans chaque série. Le pied posé garde sa position en coordonnées monde. En vue de dessus, le buste masque brièvement la botte qui passe sous lui. |
| Poignets et cape | Contrôle des poses au lâcher, au balayage, pendant les deux pivots du demi-tour et au passage sur l’épaule. À l’estoc, les deux gants se lisent sur le fût au contact. Sur le demi-tour, l’ourlet poursuit visiblement sa course après le freinage. |
| Équipement et transition | Les cinq armes et les mains libres produisent six rendus distincts au repos. Le bouclier apparaît sur la main secondaire. Sa commande se désactive pour la frappe lourde à deux mains. Les changements de prise utilisent une transition visuelle de 0,16 s. |
| Fonds | Les neuf échantillons ont été sélectionnés et la teinte libre a été changée. En comparaison, les neuf canevas transparents de la même image ont des pixels identiques. Seule la couleur derrière eux varie. |
| Taille et contraste | Captures [à ×1](apercus/taille-jeu.png), [à ×4](apercus/agrandi.png) et [sur les neuf fonds](apercus/neuf-fonds.png). À ×1, le volume carmin et le tranchant restent identifiables. Le motif d’ourlet et les doigts ouverts se distinguent surtout à l’agrandissement. |
| Transport | Pause stable, reprise, pas de 1/60 s, retour au début, curseur de position, vitesse ×0,25, bouclage et arrêt en fin de prise vérifiés. Rotation automatique, ombre et zoom ×1/×2/×4/×8 essayés. |
| Affichage étroit | À 390 px, les commandes passent sous la scène. Pas de débordement horizontal de la page. Les grandes cases à fort zoom restent consultables dans la zone de présentation. |
| Référence | Portrait officiel fixe et nouvelle pose à l’arc affichés côte à côte. L’origine du portrait est documentée ci-dessous. Aucun décor du monde n’entre dans les vues. |
| Chargement | Aucune erreur JavaScript non interceptée relevée pendant ces parcours. Le fichier autonome affiche ses neuf fonds et charge son image de comparaison depuis ses données embarquées. |

Pour répéter le contrôle d’interface, servir la racine du dépôt puis lancer `node essais/heros-carmin/verifier.cjs URL_DU_STUDIO` dans un environnement disposant de Playwright et de Chromium. Les contrôles du lecteur doivent être visibles pour cette commande.

## Articulations et inertie

Le contrôle numérique parcourt 30 920 poses des quinze séquences sur huit directions. Il mesure les longueurs de chaque bras et de chaque jambe, la coïncidence entre cheville et appui et le déplacement du pied posé. Glissement maximal mesuré pendant un appui continu : 0 unité. Les trois attaches du col gardent leur position locale. Entre 2,36 et 2,52 secondes du demi-tour, le personnage est arrêté et un point de l’ourlet se déplace encore de 4,90 unités sur un axe local. La lecture continue et le retour arrière donnent le même état du tissu à l’instant contrôlé.

Exécuter `node essais/heros-carmin/verifier-articulations.mjs` pour répéter ces mesures.

## Flux de présentation et Godot

Quatre états produits par `aldoriaHost.tick(0)` dans l’export officiel de `09d6d0d5` ont été transmis au lecteur dans une page distincte. Le repos à l’arc a donné la phase 0, la charge partielle une pose de tir à 0,406, une roulade à moitié parcourue la phase 0,5 et une taille en récupération la phase 0,765. Les coordonnées et la visée proviennent de l’hôte. Les horloges de démonstration appartiennent au studio.

Un test séparé a figé l’état, l’équipement et la pose, puis remplacé les pièces de chevelure et d’épaule. Le dessin a changé. Revenir aux pièces de départ a restitué les mêmes pixels. Les données d’entrée ont gardé leur contenu initial.

Le fichier SpriteFrames et l’atlas ont été copiés dans un projet Godot 4.4.1 indépendant. Après import de l’atlas, les quinze pistes ont été chargées dans un AnimatedSprite2D. Les 180 textures de 128 × 128 ont été sélectionnées et lues, chacune contenant des pixels visibles. Ce contrôle couvre le chargement natif des ressources. Les essais en combat réel, lors des transitions de région et dans les versions distribuées restent à effectuer avant une éventuelle adoption.

## Performances du studio

Mesure sur Apple M1 Pro, Chrome 158 en mode headless, viewport 1280 × 800, DPR 1. Le lecteur jouait **Arc · tir en déplacement** en boucle. Pour chaque réglage, 240 rappels requestAnimationFrame ont été chronométrés après échauffement. Le temps de rappel comprend l’évaluation de pose, les appels Canvas et la mise à jour du lecteur. Le navigateur peut terminer des opérations graphiques en parallèle.

| Affichage | Médiane du rappel | 95e centile | Maximum | Cadence observée |
|---|---:|---:|---:|---:|
| Un fond, ×1 | 0,3 ms | 0,4 ms | 0,6 ms | 60,0 i/s |
| Un fond, ×4 | 0,2 ms | 0,3 ms | 0,4 ms | 60,0 i/s |
| Neuf fonds, ×1 | 0,3 ms | 0,3 ms | 0,4 ms | 60,0 i/s |
| Neuf fonds, ×4 | 0,2 ms | 0,3 ms | 0,4 ms | 60,0 i/s |

Le 99e centile des intervalles d’affichage est de 16,8 ms dans les quatre séries. Les mesures couvrent une machine et un navigateur. Le héros V1 est animé dans un sous-viewport Godot, puis transféré au jeu hybride. Chronométrer sa capture PNG dans le studio aurait mesuré seulement une copie d’image. La comparaison de coût entre les deux animations reste à faire sur un même parcours du jeu.


### Référence V1 au repos, arc équipé

`reference-v1.png` provient du sous-viewport transparent `PortraitArcher` de l’export Web officiel, exécuté depuis l’entrée racine du commit `66f10681e883ffd0d48cf516176497b4c965e972`. Dans une session locale isolée de Chrome, la pose portait les valeurs `bow=true`, `face=-π/2`, `pull=0`, `aiming=false`, `swing=0`, `roll=0` et `paused=false`. La copie du costume vers `aldoriaHost.archer` était terminée. Le monde et son interface ne font pas partie de cette surface. [Scène du sous-viewport](https://github.com/corentincarratier/aldoria/blob/66f10681e883ffd0d48cf516176497b4c965e972/godot/aldoria/jeu.tscn) · [Transfert de la pose](https://github.com/corentincarratier/aldoria/blob/66f10681e883ffd0d48cf516176497b4c965e972/godot/aldoria/jeu.gd) · [Réception du costume](https://github.com/corentincarratier/aldoria/blob/66f10681e883ffd0d48cf516176497b4c965e972/godot/aldoria/v1/hote.js)

Le canevas natif fait 96 × 96 pixels. Le jeu conserve l’ancrage (48, 48) et rend le portrait en 96 × 96 unités monde avant d’appliquer sa caméra. La taille réelle de référence est celle de la caméra à zoom 1, notamment pour un viewport de 1150 × 760 pixels CSS. Le zoom réel est adaptatif selon la fenêtre. La capture du sous-viewport est indépendante de ce zoom.

Le rendu du portrait dans son repère local fait face à l’est. Pour cette image, les pixels du costume ont été permutés d’un quart de tour vers le nord autour du centre, sans interpolation. Les pixels d’alpha > 0 occupent les colonnes 33–71 et les lignes 27–67 incluses. C’est une seule phase de respiration. Cette référence permet de comparer à équipement identique les poses statiques au repos. [Composition de l’archer et caméra du jeu](https://github.com/corentincarratier/aldoria/blob/66f10681e883ffd0d48cf516176497b4c965e972/godot/aldoria/v1/regles.js)
