# Historique

### Aldoria Character Studio

Le studio présente les trois mannequins RPG facettés. Le menu permet de retirer et remettre séparément la chemise, le pantalon et la veste ceinturée, au repos, en marche, en course ou pendant le salut. [Ouvrir le studio](ateliers/?atelier=character-studio)

Le mannequin féminin passe à 1,60 m. Le buste, la carrure et le bassin sont différenciés, et les trois vêtements suivent ces proportions.

Les genoux des trois mannequins gardent plus de volume en flexion. Le buste féminin est moins pointu, sur le corps comme sur les vêtements.

La veste et les manches sont ajustées pour le sprint sur les trois mannequins. Les appuis et les genoux de l’homme sont resserrés latéralement. Pendant le sprint, les pans avant du pourpoint se replient chacun vers l’extérieur quand la cuisse remonte. La ceinture suit la veste à la taille.

### Aldoria Environment Studio

La fontaine de grès patinée associe une pierre gris-beige mate, de petites fissures et des traces d’humidité au pied. [Voir la variante dans l’atelier](essais/environment-studio/?asset=fontaine-patinee)

L’espace concepteur donne accès au catalogue 3D des décors, à la comparaison des variantes et à l’assemblage de pièces exportables vers Godot. La perspective à la troisième personne en vue d’épaule devient la référence des nouvelles créations. La maquette à colombages de Brune permet de parcourir le village à cette échelle. [Ouvrir l’atelier](ateliers/?atelier=environment-studio)

Les maisons de Brune sont proposées en quatre palettes aux textures discrètes. Le veinage et les cernes des solives se lisent en gros plan dans l’Environment Studio. Le [test nº 16](essais/village-circulaire-brune/) permet de les voir en parcourant le village. L’[Atelier des matériaux et textures](ateliers/?atelier=materiaux) réunit les comparaisons de sentiers, pavés et tuiles.

Les façades, portes, fenêtres, murs, poutres, toits, cheminées et socles reprennent les finitions mates des maisons de Brune dans l’Environment Studio. Les textures de bois, de tuiles, d’enduit et de grès sont aussi consultables en gros plan. [Finitions de Brune](essais/materiaux/?matiere=bois-brune)

Les cernes des solives sont visibles sur les coupes des poutres isolées et des maisons de Brune. Le catalogue des maisons présente les quatre palettes validées. [Voir les poutres](essais/environment-studio/?asset=poutre-courte)

Les éléments de mobilier de Brune reprennent le veinage mat des maisons. Les tonneaux sont bombés au milieu, avec un couvercle rond encastré et deux cerclages continus. Les clous se lisent sur les deux faces des poteaux et le grès des socles présente un grain plus marqué. [Voir le tonneau](essais/environment-studio/?asset=tonneau)

Le banc de la place reprend les socles à deux étages et les ferrures rivetées des lampadaires. La maquette Godot utilise les mêmes bancs et lampadaires que le studio. Les lattes, les pieds et le dossier tournent ensemble autour du repère du banc. [Voir le banc](essais/environment-studio/?asset=banc)

Dans le Character Studio, retirer le tablier de Brom révèle sa chemise en lin. Carmine peut porter une coupe ajustée de cette même chemise pendant ses animations.

Dans le Character Studio, le menu Profil propose Brom et Carmine aux côtés du Villageois et du Chaudronnier. Leurs tenues, morphologies et animations peuvent être enregistrées, exportées et rechargées. Chaque pièce de leur tenue peut être retirée et remise pendant la prise en cours. La réduction de la tête de Brom passe de 8 % à 4 %.

### Version test nº 12 — Brune à l’échelle

Carmine, le garde et Brom respectent les nouvelles tailles de référence. Les murs, les toits, les portes et l’Arbre aux Étoiles suivent la même échelle. Brom a les jambes plus longues, une tête un peu plus petite et des facettes adoucies sur les cheveux et les bras. Son nom flottant a disparu. **F4** place les trois silhouettes côte à côte près de la forge. [Jouer au test](essais/proportions-brune/)

### Maquette jouable de Brune dans Godot

La fontaine de grès patinée prend place près de l’Arbre aux Étoiles. L’eau garde son mouvement et le bassin a une collision circulaire. [Jouer à Brune](essais/village-circulaire-brune/)

La maquette s’ouvre à 55°, l’angle retenu pour poursuivre le travail sur Brune.

Le premier trajet mène du départ à la fontaine, repérable à l’Arbre aux Étoiles, puis à Brom devant l’auvent de la forge. La touche F permet de lui parler à proximité. Les bâtiments restent des volumes éditables.

La touche T lance un essai au coin de la forge. Le garde annonce sa charge au sol, le clic gauche teste la visée et Espace permet d’esquiver dans la direction choisie. Le même essai peut être rejoué à 55° et à 65°.

Le hameau carré s’explore à pied entre des volumes simples, avec un quadrillage et des distances en mètres. Le clic droit maintenu avec un mouvement horizontal fait tourner la caméra orthographique à l’inclinaison choisie. La touche C compare 55° et 65° avec le même zoom, réglable à la molette. Les colliders Godot délimitent les maisons, la fontaine, la forge et le rivage. Les maisons, les longères, la forge et la tour ont des volumes distincts à l’échelle du héros. La touche B permet de retrouver le premier gabarit de la chaumière est. [Projet Godot](godot/maquette-brune/)
### Version test nº 11 — Aldoria Character Studio

Le menu de l’espace concepteur donne un accès direct au studio. Sur les écrans Retina, l’aperçu 3D garde sa place pendant l’animation et le redimensionnement de la fenêtre. Le personnage apparaît dès le chargement du modèle, même si Safari ouvre l’onglet en arrière-plan. [Ouvrir le studio](ateliers/?atelier=character-studio)

Le studio assemble en 3D des morphologies, visages, coiffures, barbes, carnations, tenues et accessoires sur le rig de Carmine animé. Quatre profils de métier et leurs gestes servent de point de départ. Les compositions peuvent être sauvegardées ou échangées en JSON. Dans la cour de Brune, le profil choisi apparaît à côté de Carmine dans une partie modérateur indépendante. L’apparence définitive des personnages reste à valider. [Studio et fabrication](essais/character-studio/README.md)

### Version test 9 — Dialogues, carnet et fabrication

Le profil expérimente aussi le carnet en parchemin, les récoltes ponctuelles, les butins persistants et les préparations de 4,5 secondes à la forge et en alchimie.

Le premier lot local expérimente le déplacement pendant les échanges, la progression des répliques fondée sur leur longueur, les bulles blanches, la sortie près des réponses et les paroles ambiantes de Brom et du Vieux Fou. La Sorcière de l’Ouest réagit à l’accumulation de certaines réponses. Les contrôles Node passent et Chromium vérifie le parcours des ateliers et la reprise de l’armure sauvegardée. [Essai jouable](essais/refonte/)

### Version test nº 8 — Terrain pavé à 65°

Un terrain couvert de pavés permet de tester les déplacements de Carmine et la rotation de la caméra orthographique à 65°. Le mode modérateur s’ouvre directement et possède son propre créneau de sauvegarde. Carmine s’oriente dans le sens de son déplacement et garde son dernier cap à l’arrêt. [Essai jouable](essais/paves-camera/)

### Version test nº 5 — Cour de Brune : caméra 3D rotative

Le personnage avance sans saut au raccord des boucles de marche et de course.

La cour de Brune s’ouvre en modérateur avec une caméra orthographique à 70°. Le clic droit maintenu fait tourner la caméra. Le menu Pause compare quatre inclinaisons et règle la sensibilité. Carmine dispose de l’épée, de Séisme, de Boule de feu et de Tornade dès le départ. Trois mannequins permettent de tester la visée, les déplacements relatifs à la caméra et la lisibilité des sorts. [Essai jouable](essais/brune-carmine/)

L’atelier accueille [Carmine animé](essais/heros-carmin/nouvelle-generation/?mode=anime), une proposition aux volumes taillés pour la vue du dessus. Sa cape allongée prend le vent et sa course existe aussi en sprites transparents. On peut comparer sa silhouette, sa cape et ses gestes à ceux du Carmine d’origine et du prototype détaillé.

Dans la [cour de Brune jouable](essais/brune-carmine/), le terrain entre la fontaine et le potager est sec. Des assises de calcaire relient le bassin, le fournil et la halle. Le sable gagne les joints dans les passages fréquentés. Le fournil prend place dans un talus soutenu par un muret, et sa marche se prolonge dans la ruelle. [Vue de la cour](references/cour-brune-carmine.webp) · [Les seuils en jeu](references/batiments-brune-en-jeu.webp)

L’[atelier de Carmine](essais/heros-carmin/nouvelle-generation/) accueille un prototype Blender articulé. Huit prises, des vues libres à 360°, les gros plans et le mode côte à côte permettent de le juger à la même échelle que le personnage actuel. Les sources, le GLB et un exemple précalculé de course sont téléchargeables.

Dans la [cour jouable de Brune](essais/brune-carmine/), un fournil à pignon d’ardoise borde le potager. Son four en briques donne sur la place. Au bout des ornières, la halle ouverte abrite les étals sous un toit de terre cuite à huit pans. [Les deux bâtiments en jeu](references/batiments-brune-en-jeu.webp)
### Version test 6 — Dialogues et interactions avec les PNJ

L’essai Godot ajoute des conversations en temps réel dans le monde, les catalogues des habitants, les trente absurdités du Vieux Fou, les exercices de Brom et les rencontres de Katniss et de la Sorcière de l’Ouest. Le mode modérateur offre les raccourcis de recette, et la partie utilise son propre créneau.

Dans la [version test 5](essais/brune-carmine/), la fontaine de Brune a un bassin à quatre lobes, une vasque sur pied et un jet animé. Une rigole relie son parvis au potager. La terre battue et les traces des charrettes dessinent le passage jusqu’à la halle. Carmine peut se reposer au bord du bassin. [Fontaine en jeu](references/fontaine-brune-en-jeu.webp)

La [cour de Brune de la version test 5](essais/brune-carmine/) ouvre sur une place de village aux pavés usés. La maison d’ardoise à lucarne, la halle à auvent rayé, le potager et la margelle réparée donnent chacun un repère à Carmine. Les plaques de Séisme reprennent les pierres du nouveau sol. [Vue d’ensemble](references/cour-brune-carmine.webp)

La [version test 5 — Cour de Brune : Carmine](essais/brune-carmine/) retrouve le plan jouable de Brune avec de nouveaux sols, deux toitures, une source animée et de la végétation. L’essai s’ouvre en modérateur avec l’épée, l’arc, Séisme et Tornade. Il est également accessible dans l’Atelier graphique sous « Cour de Brune — Bibliothèque graphique ».

La [version test 5](essais/heros-carmin-bleu/) ouvre le plateau bleu avec le héros carmin, son épée et son arc. Le [film du pli](essais/heros-carmin/#couture) compare les dix attaches précédentes à la nouvelle couture à six points sur le même départ, le même virage et le même freinage.

L’[atelier du héros carmin](essais/heros-carmin/#etudes) compare le pli ivoire à la nuque, le repos, les études de classe et deux rythmes de roulade. Le lecteur propose la tension variable de l’arc, les dagues, le bâton, six gestes de magie et huit réactions corporelles. Une prise à caméra fixe montre la course, la roulade, la frappe et le tir.

Dans l’[atelier du héros carmin](essais/heros-carmin/#cape-vive), la cape naît au bas de la nuque avec une encolure plus large sous les cheveux. Le film la compare au premier col de nuque, au repos et en course. Un [guide de confection](essais/heros-carmin/guide-capes.html) explique comment reprendre le patron sur une autre morphologie.

Dans l’[atelier carmin](essais/heros-carmin/#cape-vive), la cape est cousue sur le cuir de l’épaule gauche et sur la manche droite. Une comparaison de la course vue de dos montre comment chaque épaule emporte le tissu pendant la foulée.

La V1 propose Continuer la partie, Nouvelle partie et Réglages devant la citadelle au clair de lune. L’[espace concepteur](ateliers/) rassemble les quatre ateliers et la préproduction jouable. Graphismes, Audio et Commandes partagent le même volet sur les deux accueils.

Dans l’[atelier carmin](essais/heros-carmin/#cape-vive), la pointe de l’épée se relève au repos et à la marche. Une prise à caméra fixe suit la cape depuis le premier pas jusqu’au demi-tour et au freinage. Le film rejoue le même trajet au ralenti pour suivre les plis des épaules à l’ourlet.

Dans l’[atelier carmin](essais/heros-carmin/#frappe), les repos à l’épée et à l’arc ont été repris. Le grand slash engage les appuis, le bassin et le buste avant un retour haut de la main. Le film le montre à vitesse normale et au ralenti, avec un gros plan de la cape entre la nuque et les épaules.

Dans l’[atelier carmin](essais/heros-carmin/#ports), six propositions permettent de comparer le port de l’épée et de l’arc au repos. La roulade parcourt sa distance en 0,70 s. Les deux bras accompagnent la course, le col de la cape suit les changements d’allure et le tissu contourne l’épaulière. Deux films montrent les gestes et comparent la roulade à la précédente.

Dans Safari, la poussière de la Tornade officielle conserve son aspect sombre jusqu’en haut de l’entonnoir.

Dans l’atelier du héros carmin, la frappe à l’épée et le tir à l’arc se jouent en marchant à caméra fixe. Les repères au sol et le [film au ralenti](essais/heros-carmin/apercus/armes-en-marche.mp4) permettent de suivre les bottes et les prises des mains.

L’atelier artistique présente le héros brun à mains nues, avec une marche sur huit poses, une course avec suspension et une roulade sur l’épaule. La prise continue et les deux bandes sont accessibles dans le studio.

Dans l’atelier, [Tornade](essais/sortileges.html?sort=AI8) porte la mention « Officiel ». Son entonnoir historique de poussière sombre reste le seul dessin proposé.

Dans le profil de comparaison, l’épée prend l’apparence d’une massue et le projectile S4 change de couleur. La partie conserve l’arme équipée et ses caractéristiques.

Dans l’[atelier des sortilèges](essais/sortileges.html?sort=GL6), chaque sort regroupe ses versions. On peut les rejouer seules ou en comparer deux en même temps. Pour Prison de glace, la version 2 « Glace qui fend le sol » porte la mention « Officiel » et se lance par défaut. Le « Pic d’origine » a été retiré de l’atelier.

Le profil visuel témoin permet de comparer le même combat avec un autre portrait et d’autres cristaux. La secousse de caméra préserve la direction de visée et le bestiaire enregistre les rencontres à toutes les cadences de dessin.

Pendant la charge d’un tir, l’archer conserve 70 % de sa vitesse de marche et le porteur du bâton 25 %.

Au Hameau de Brune, Gaspard indique où mènent les trois routes pavées qui partent de la source.

La première touche déclenche le flash et le passage du panneau de vie en combat avec moins de retard, sur le jeu officiel et dans Brune.

La cour de Brune suit le réglage de cadence choisi. En qualité Élevée, elle peut dépasser 30 FPS. Le flash du Bastion touché à l’épée et celui du joueur touché au marteau sont calculés sur la silhouette entière.

Le flash et le halo qui signalent un coup au but se dessinent désormais sur une petite surface autour de la cible. Cela réduit la saccade à l’impact pour les armes de mêlée et les projectiles, dans le jeu officiel et dans Brune.

Le [Lancier éteint](essais/godot-brune/?monstres=1&profil=lancier) rejoint l’atelier avec son apparence de la V1. Son Double estoc frappe deux fois dans la direction annoncée. Un pas de côté ouvre le flanc. Tout monstre équipé d’« Exploiter une ouverture » peut aussi réagir à un coup de mêlée engagé qu’il vient de voir.

Le [Bastion](essais/godot-brune/?monstres=1&profil=bastion) est disponible dans l’atelier des monstres. En retrait derrière son bouclier, il attend que tu le frappes. Son marteau s’arme lentement et sa garde revient à l’impact.

Le jeu Web réduit le travail graphique derrière le canevas de combat. En mode concepteur, Pause → Graphismes → Afficher les FPS indique la cadence mesurée du monde et le temps moyen entre ses dessins.

Dans la version test 4 de Brune, un monstre peut feinter une attaque ou appeler un allié proche. Le faux coup laisse le temps de conserver sa parade. Interrompre l’appel avant son signal empêche le renfort de partir.

La cour d’entraînement reprend les sols, les maisons et la source animée du Hameau dans les trois essais.

La [version test 4 de Brune](essais/godot-brune/?monstres=1) permet de créer, dupliquer et sauvegarder une rencontre de un à six monstres. Choisis une apparence, des comportements, des attaques et une éventuelle seconde phase. Rejoue la rencontre près du pont, dans le marais ou au milieu d’un incendie, puis examine en pause les observations et les décisions de chaque adversaire.

L’adresse publique du jeu devient `godot-v1/`. Les anciens favoris officiels y conduisent automatiquement.

Graphismes accessibles depuis l’accueil et la pause. Faible, Normal et Élevé ajustent la résolution du monde, le plafond de dessin, la poussière de roulade et les ombres de contact. Chaque option peut être modifiée séparément.

Un monstre qui pare une attaque ordinaire de face bloque le coup et son effet élémentaire. Une véritable brise-garde ouvre une vulnérabilité pour les coups suivants.

L’eau, la boue, les marécages et les sables mouvants bloquent les ruées et les téléportations de combat. Les ponts restent praticables.

Les impacts à l’épée et les coups critiques laissent la simulation et le déplacement avancer à chaque image. Le recul, le son et les effets de touche signalent toujours le contact.

Dans l’[atelier d’équilibrage](essais/godot-brune/?equilibrage=1), joue un Archer, un Combattant ou un Magicien face au même troll dans la cour de Brune. Choisis le niveau, les sorts, les PV, les dégâts et les récompenses, puis compare le temps, les coups reçus et les PV restants à l’issue de chaque duel.

L’Arbre aux Étoiles intègre Villageois et les voies Dresseur, Alchimiste et Lancier. Les quatre écoles primaires commencent chacune par deux sorts, avec les améliorations en dérivation. De nouveaux sorts jouables prolongent les voies combattant, druide, brume et foudre, ainsi que les magies secrètes. La recherche après perte de vue, les collisions de projection et l’effet du temps sur les projectiles s’appliquent en combat. Les niveaux demandent moins d’expérience et les nœuds profonds davantage d’étoiles.

La [cour de Brune](essais/index.html) propose deux essais en vue du dessus. La version 1 ouvre la cour d’entraînement et la version 2 lance une partie modérateur.

Aldoria ouvre désormais la V1 Godot depuis le lien officiel. Le menu joueur reprend la sauvegarde HTML du navigateur à la première ouverture. L’accès direct aux essais conserve la partie modérateur.

Dans l’arbre de la V1, les capacités secrètes apparaissent quand leurs conditions sont remplies. Les liens d’amélioration sont en pointillé. Grande explosion se débloque depuis Boule de feu et Magicien donne immédiatement accès au bâton.

Prison de glace utilise en combat les sept crêtes qui fendent le sol dans la V1 publique et les versions Godot. L’arbre montre le sillage agrandi choisi dans l’atelier.

Dans l’atelier, Prison de glace ouvre sur le sillage agrandi. Chaque démonstration attend le chargement de la planche des personnages de Brune.

L’atelier des sorts présente l’archer à cape brodée et le garde au bouclier de Brune.

En mode modérateur, le menu Pause du jeu principal ouvre l’atelier des sorts dans un nouvel onglet. La partie reste en pause pendant les essais.

- Atelier des sorts, Prison de glace. Le sélecteur GL6 permet de rejouer ensemble les pics d’origine et un essai de crêtes de glace qui fendent le sol jusqu’aux cibles. Dans cette variante, les pics sont désormais 80 % plus hauts et le sillon 80 % plus large.

Les sentiers rejoignent les cinq ponts auparavant isolés. Au Gué de la Brune, le chemin aborde désormais le pont depuis deux berges opposées.

- Copie Godot et cour de Brune : la tornade parcourt sa trajectoire pendant cinq secondes et ralentit les ennemis rencontrés. Les fissures du Séisme marquent son rayon autour du lanceur. La vérification navigateur joue les deux sorts au clavier contre les gardes. La Prison de glace de la cour se referme aussi sur les ennemis des 38 régions. Les gants suivent la poignée de chaque arme et les états de combat restent lisibles sur la neige.

Dans la copie Godot, les sols de Brune suivent le sens de la matière. Les pavés royaux sont posés en assises décalées, les accès aux maisons sont usés et la forge conserve sa réserve de charbon et de bois. Le camp côtier étend son filet sur le sable. Les roches ordinaires reprennent la géologie locale et les cristaux conservent leurs emplacements particuliers.

La direction artistique peinte de la cour de Brune couvre les 38 régions de la copie Godot. Maisons sur pilotis, forges, sources, forêts, marais, côtes, neiges et salles royales suivent les emplacements du monde. Les boss, les compagnons et la faune ont leurs silhouettes de jeu et de bestiaire. Le personnage animé garde ses armes de classe et peut combattre en mouvement.

La cour de Brune ouvre sur une partie complète en mode modérateur. Les gardes utilisent les règles de combat de la V1. L’archer commence avec quatre compétences équipées, peut se reposer à la fontaine, apprendre des compétences et rejoindre le monde par le panneau du Hameau.

Dans l’essai Godot de Brune, le héros respire au repos, marche, court, vise en se déplaçant et roule sur l’épaule. La botte d’appui reste sur son pavé pendant un tir à contresens. J déclenche une frappe rapide et K une frappe lourde vers le curseur. La lame touche les cibles et les gardes au passage du tranchant.

Dans la copie Godot, le terrain de la Plaine du Fleuve et des autres régions reste visible sous les personnages dans le navigateur.

Dans la cour Godot, les bottes, les épaules et les armes changent de pose avec chaque appui de l’archer et des deux gardes. Prison de glace retrouve sa couronne de quatorze cristaux. Les pavés se soulèvent et givrent à leur passage, puis se remettent en place. La touche 2 permet de viser et de relâcher le sort.

Une copie de la V1 permet d’explorer le monde et de tester la progression dans Godot. Elle s’ouvre en modérateur et propose aussi les parties faciles et difficiles depuis l’accueil. Ses sauvegardes sont indépendantes de celles de la V1 HTML.

Les rivières se traversent à la nage et leur courant entraîne le héros hors des ponts. Les ours savent nager. Les chiens et les loups cherchent un pont proche pour poursuivre le héros. Le bond du loup dure environ 0,7 s sur sol ferme. Les hauts-fonds côtiers restent franchissables.

La boue, les marais et le sort Sables mouvants ralentissent les personnages au sol et bloquent les roulades, les bonds et les ruées. Un chemin sec permet d’esquiver. L’effet du sort dure cinq secondes et touche aussi son lanceur.

La cour de Brune a un essai Godot 2D en mode modérateur. L’archer alterne les appuis, peut viser en courant et lâcher la flèche en changeant de direction. Deux cibles enregistrent les impacts. La pause permet de rejouer au ralenti ou de replacer l’archer et les cibles.

À la source de Brune, le héros, le garde au bouclier et le lancier alternent leurs appuis. La cape brodée est plus courte et suit le demi-tour avec retard. Six lames de glace recourbées convergent vers les cibles et creusent chacune leur sillon.

La cour modérateur de Brune adopte la cape brodée de la variante C pour le héros et deux gardes assortis. La marche, la course, la glissade et le tir ont leurs propres poses. Prison de glace fait surgir une couronne de griffes qui soulèvent les bords des pavés et laissent des sillons givrés. Le givre gagne les vêtements et les armes des gardes au moment de leur immobilisation. Après Séisme, les pavés retombent et les jointures se referment. L’eau circule dans tout le bassin et la scène est cadencée à 30 images par seconde.

Dans la cour de la source, la visée reprend les portées et les formes du combat d’Aldoria. Les deux gardes contournent le puits et se répartissent autour de l’archer. Leurs pas et leurs frappes utilisent les animations de Bleed.

La cour de la source propose un essai modérateur en vue verticale avec tir à l’arc articulé, fontaine animée, Prison de glace, Séisme et Tornade contre deux adversaires.

Le Hameau de Brune a son essai modérateur en vue de jeu. L’archer peut circuler sur la place illustrée, utiliser la source, parler aux habitants et tirer sur deux cibles.

Atelier des sortilèges — le Bouclier sacré déploie des vitraux qui encaissent le coup du côté touché. Le combattant lève un cor, les soins ont un calice et une fleur, les arcs se bandent en visée, les ombres laissent une silhouette et le temps marque les ennemis. Les flèches et les fioles ont des impacts distincts.

Atelier modérateur des sortilèges — les 35 compétences actives et les six potions se rejouent à vitesse de combat. La vague roule avec son écume, la tornade soulève la poussière, le bouclier du paladin réagit aux coups et la magie du temps suspend le sable autour des ennemis.

La carte d’Aldoria reprend les décors de l’essai. Les rues pavées s’ouvrent sur la source du Hameau, deux ruelles desservent les bâtiments, et les chemins suivent les courbes du relief jusqu’aux ponts. La cabane du marais repose sur pilotis.

Atelier des sorts (essai modérateur) — Charge traverse le terrain, Tourbillon frappe au passage de l’épée et Prison de glace rassemble les ennemis avant le gel. Séisme, Racines, Pics de roche, Sables mouvants, Météore, Coulée de lave et Nuage de fumée ont chacun leur matière. Les traits de lancement sont réservés au vent et à la foudre.

En mode test (concepteur), cliquer ou toucher un point de la carte y téléporte le héros, y compris dans une autre zone.

Arbre aux Étoiles : chemin doré, prérequis nommés, coût restant, apprentissage du parcours à la source et démonstrations des capacités actives.

Aux Monts du Givre et à l’entrée sud du Pic des Corbeaux, la terre ocre se déchire en plaques asymétriques dans la neige.

Au Confluent, la route de l’est rejoint l’axe de la chaussée. Sur la Route des Saules, le sentier se raccorde sous les pavés.

Sur les deux chemins enneigés, la terre se fragmente progressivement en plaques espacées.

Falaises striées, forêts aux contours irréguliers et routes enneigées au tracé progressivement effacé. Les sentiers du marais sont élargis à 76 px et permettent de marcher à vitesse normale.

Campagne V1 : intégration des rencontres, des étendards de chefs, du dernier assaut des boss et du bestiaire d’observation, avec les effectifs ajustés de l’essai.

Déplacements ennemis : détours autour des obstacles. Essai des rencontres : effectifs ordinaires réduits d’environ 20 %.

Correction d’un écran noir au Clan des Pins lors du dessin de la hache du garde orc.

Essai de la plage : les pirates contournent le joueur et occupent des angles distincts avant de frapper. Les archers se répartissent à distance.

Les 35 compétences actives bénéficient d’animations de combat. Les projectiles, arcs de mêlée, éclairs et impacts élémentaires reprennent le rendu de l’essai validé.

Passages élargis, crique du Titan accessible par la mer, Clan des Pins, routes royales pavées (+15 % de vitesse) et sentiers praticables dans le marais.

La carte suit la marche du héros, y compris aux passages entre régions. Les collisions et les ralentissements du terrain s’appliquent. Le HUD reste masqué et le combat suspendu.

Le Château du Roi recommande le niveau 50 et le Dévoreur le niveau 55. La courbe d’XP permet de préparer un build avant Gorvan. Gorvan entre en furie à 65 % de PV et enchaîne 3 à 4 ruées sous 30 %. La carte masque le HUD et suspend le combat.

## 28 novembre 2026

Essai des rencontres : postes des gardes, flancs pirates et territoires des sangliers. Les chefs portent un étendard. Suppression des variantes rares et de leur mention au bestiaire.

Combat : parade précise sur R, esquive parfaite, interruptions et brise-garde, vulnérabilité, collisions, interception de projectiles, hitstop et ralenti de victoire. HUD de boss, alerte de PV, effets, recharge et réglage d’opacité. Mannequin DPS accessible en pause du mode concepteur.

Correction de l’Arbre aux Étoiles vide à la source et dans le journal.

Accueil : la citadelle épouse désormais la crête rocheuse, avec un donjon, une enceinte étagée et des fenêtres éclairées.

Nouvel habillage au clair de lune pour l’accueil, le HUD, le journal et l’arbre. Les médaillons de compétences reprennent la couleur de leur classe. Les commandes sont accessibles depuis un volet à l’accueil.

Le HUD centré occupe moins de hauteur pour mieux voir les ennemis qui arrivent du sud.

Le HUD de combat est centré. Les compétences rondes affichent leur recharge, puis viennent la jauge d’esquive, les PV et les deux défenses. La jauge se vide à la roulade et se remplit en 1,4 seconde. Les impacts directs font rougir la cible, les PV perdus restent brièvement dorés et un son signale la charge maximale de l’arc et du bâton.

## 27 novembre 2026

Import du prototype Aldoria et configuration du projet pour Claude Code.

Passage à la version en monde ouvert : 15 zones et carte (M), Bourg-Lanterne à défendre, réputation, dialogues, mode test (concepteur). Nouvelle sauvegarde `aldoria-v2` : une partie de l'ancienne version n'est pas reprise.

L'Arbre aux Étoiles (T) ne s'ouvre plus qu'auprès d'une source (Hameau de Brune, Bourg-Lanterne). On ne change plus d'arme avec A + molette : un armurier par village (Brom au Hameau, Hilde à Bourg-Lanterne) propose les armes apprises. L'arme reste celle qu'on a tant qu'on ne passe pas chez lui.

Mode test : le clic sur la carte ne téléporte plus. Personne ne peut se téléporter d'une zone à l'autre pour le moment.

Les compétences se visent en maintenant leur icône ou la touche 1 à 4. Relâcher lance la compétence, un clic droit annule la visée.

La visée dessine le couloir, le cône ou la surface d'effet du sort. L'arbre reste fixe, son panneau latéral défile et le déplacement du graphe ne sélectionne plus ses textes. Suppression du rappel d'armurier sur A (AZERTY).

Correction du suivi caméra lorsque la souris est déjà active au premier affichage ou que le héros se déplace brusquement.

Les impacts directs éclairent brièvement la cible. Les critiques ont un éclat doré et les coups absorbés par l’armure du héros un éclat bleu. Les repoussements s’animent avec une décélération et suivent les collisions du décor.

Forêts : seuls les sorts de feu les enflamment. L'incendie gagne les bois en contact à vitesse de marche, dure 10 à 12 s, puis les arbres carbonisés restent dans la sauvegarde : ils ne cachent plus et ne ralentissent plus. Un ennemi qui ne se doute de rien est masqué au fond d'un bois (bestiaire compris) jusqu'au soupçon ou à la détection ; à l'orée, il garde sa vue et reste visible. Le brouillard est plus clair, percé par le joueur proche et les flammes, sans lien avec la torche. Les coffres cachés sont sous un bois ou dans un cercle de rochers ouvert dont les rochers bloquent la vue.

E ouvre le menu Profil, Inventaire, Arbre et Bestiaire. Les fiches des créatures se révèlent à la première observation. La carte reste sur M et Pause est le seul bouton en haut à droite.

E ouvre le profil. La carte répond à la lettre M sur AZERTY et QWERTY. Les armes, compétences, impacts et menus ont des effets sonores, désactivables dans Pause.

Étape 1, Hameau de Brune : trois routes pavées partent de la source vers le nord, l'ouest et l'est. Le village a dix maisons différentes, une forge, deux nouveaux villageois (Gaspard, Lise), des rochers pointus et des bords variés (falaise, bois, palissade, rivière). On peut sortir n'importe où dans une ouverture.

Une nouvelle partie propose un court tutoriel : déplacement, attaque, étoiles et compétences.

Hameau de Brune : Brom travaille sous l'auvent de sa forge. Les bords suivent des formes irrégulières : plage arrondie vers le village au sud, lisière des bois découpée, falaise qui s'abaisse en éboulis avant la route ; la palissade est remplacée par un bois.

Le menu Pause (Échap) permet de passer en plein écran et de revenir à la fenêtre.

Le profil affiche la vitesse d’attaque de l’arme équipée en attaques par seconde, bonus et Tir lourd compris.

## 28 novembre 2026

Nouvelle carte : 5 colonnes sur 7 rangées, 35 zones, avec le Hameau de Brune en bas au centre. Les entrées entre zones sont beaucoup plus larges. À l'est, la route tourne vers le nord et mène à une forêt dense, au Hameau des Pins et aux monts gelés ; l'est du Hameau mène aussi à une plage avec un camp de pirates, où le sable ralentit. À l'ouest, une plaine avec des chiens, une rivière franchie par un pont, puis le marais de la sorcière : on peut l'appeler, répondre à ses questions, la combattre, ou obtenir le collier du phénix (relève une fois avec tous les PV). Au nord, une longue vallée de rivières qui se rejoignent, un désert (cactus qui piquent, scorpions, momies, esprits), un canyon, un volcan, des villages (Bourg-Lanterne attaqué par les pillards, Fin-de-Route avec Katniss, Gale et Pita), la ville du roi aux murailles percées de deux portes, et le château. Si ton honneur (la réputation) est inférieur à 25 en arrivant à Fin-de-Route, Katniss t'attaque. Cachés : une grotte dans la forêt du Hameau des Pins, une grotte dans les falaises, un passage discret au fond du volcan vers un lac de lave et le coffre de l'épée céleste (son effet n'est pas encore là), un trou vers le boss le plus dur, et une montagne que l'on n'atteint qu'en esquivant par-dessus la mer depuis la plage. Dans la ville, le roi se cache derrière son trône et fuit si on s'approche ; son maître d'armes se bat à sa place.

La carte (M) devient un parchemin dessiné à la main : montagnes, forêts, villages, rivières et noms de lieux.

Le héros commence avec une nouvelle histoire (sa mère tuée par le roi). Une ancienne sauvegarde garde ton niveau, tes étoiles, ton arbre et tes objets, mais la position et la progression des zones repartent du Hameau.


## Essai souris en mode modérateur

L’essai à la souris démarre via « Jouer en mode modérateur », avec invincibilité activée et outils accessibles par Échap.

Dans l’essai souris, Espace déclenche l’attaque de base. La roulade est suspendue.

Essai souris : attaquer avec Espace conserve la destination choisie au clic droit pendant la charge et au relâchement.
