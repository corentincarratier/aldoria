# Aldoria Environment Studio

## Ouvrir l’atelier et la maquette

- Dans l’[espace concepteur](../../ateliers/?atelier=environment-studio), choisir **Aldoria Environment Studio**. En local, lancer `python3 -m http.server 8792` à la racine du dépôt puis ouvrir [l’atelier dans le portail local](http://127.0.0.1:8792/ateliers/?atelier=environment-studio).
- Dans **Godot 4.4.1**, importer [project.godot](../../godot/brune-environment/project.godot), ouvrir `village_circulaire.tscn` et appuyer sur **F6** ou **F5**. Jouer avec Carmine en **ZQSD** ou aux flèches. Maintenir le clic droit pour orienter le regard. **G** montre le plan du village, **F** parle à Brom et **F1** indique les commandes.
- Dans **Blender 4.3.2** ou une version plus récente compatible avec les sources, ajouter [ce dossier](blender/) dans **Preferences → File Paths → Asset Libraries**. Sélectionner la bibliothèque dans **Asset Browser**. Glisser une collection dans la scène. Pour éditer individuellement ses pièces, utiliser l’import **Append**, puis **Make Instances Real** si l’asset a été posé comme instance. Le dossier [sources](sources/) contient les fichiers de travail d’origine.

## Dans le studio

**Aperçu.** Choisir une fiche, faire tourner la caméra en glissant, déplacer son point de visée avec **Maj** et zoomer avec la molette. Les flèches et **+ / −** pilotent le canevas au clavier. Activer Carmine pour observer l’échelle de 1,70 m. Choisir la vue d’épaule pour contrôler les matériaux, les seuils et la profondeur des embrasures. **Comparer** place deux variantes dans deux panneaux qui partagent la caméra, l’éclairage et l’échelle.

**Assemblage.** Ajouter une fiche à la scène. Cocher une ou plusieurs pièces et modifier leur position, leur rotation ou leur échelle dans l’inspecteur. Les pas de 0,25 m et de 15° sont indépendants de la grille. Le magnétisme rapproche les extrémités compatibles à moins de 0,55 m. **Raccorder** amène la sélection au point compatible le plus proche. Faire pivoter la pièce pour présenter les connecteurs l’un à l’autre. **Miroir X** signe l’échelle locale sur X. Les cases permettent de transformer, dupliquer, teinter ou retirer plusieurs objets ensemble. La section **Variantes** remplace la pièce active en gardant sa transformation. **Annuler** et **Rétablir** prennent en charge ces modifications.

**Finitions.** Sélectionner un préréglage ou régler la teinte et la rugosité. Le studio applique une multiplication de couleur au matériau d’origine. Les matériaux standards et les lots correspondants gardent la finition à l’export Godot. Les shaders spécialisés de Godot gardent leurs propres paramètres dans l’inspecteur.

**Réutilisation.** Nommer la sélection et cliquer **Enregistrer**. Si aucune pièce n’est cochée, le studio prend toute la scène. L’assemblage devient une fiche locale que l’on peut ajouter à une autre composition. Le studio garde la scène, les assemblages et les favoris dans le stockage du navigateur. **Exporter Godot** écrit l’intégralité de la scène en `.tscn`. Déposer le fichier dans le projet Brune, puis ouvrir ou instancier cette scène dans l’éditeur. Les chemins `res://bibliotheque/…` désignent les scènes partagées. Dans l’éditeur Godot, remplacer un modèle complet en instanciant une variante sous le même parent et en reprenant sa transformation. Dans les placements de mobilier, utiliser directement le champ **Remplacement**.

## Dans Brune

Les maisons, la forge et la fontaine se déplacent sous **Volumes**. Le modèle à colombages de la bibliothèque se recale sur les volumes de collision existants au lancement. Les palettes de Brune restent associées aux placements du village. Le nœud **Mobilier éditable** contient les positions et rotations des bancs, lampadaires, tonneaux et de la charrette. Son champ **Remplacement** accepte une scène de la bibliothèque Godot. Les caisses attenantes continuent de suivre les bâtiments. Les clôtures, murets et essences sont aussi disponibles comme scènes indépendantes. Sous **Mobilier éditable**, déplacer les points des tracés des barrières et des murets. Le champ **Bosquets historiques** de la racine permet de désactiver le groupe d’arbres généré pour composer les plantations en scènes. Les bouquets historiques restent dans `village_decor.gd`. **Palettes maison** règle les quatre finitions Godot des habitations.

Les repères de banc et de lampadaire prennent par défaut les mêmes scènes que les fiches du studio. Le banc reprend le socle de grès à deux étages et la ferrure rivetée du lampadaire. Le même détail de matière est réutilisé à deux échelles, comme le revêtement et les détails de surface décrits par Posila pour Factorio. [Posila, Concrete rendering](https://www.factorio.com/blog/post/fff-214)

Le pavage historique suit les courbes des bâtiments et de la place. Éditer **Contour place** à la racine pour changer l’emprise pavée. Pour un tracé supplémentaire, glisser `bibliotheque/chemin-pave.tscn` dans le village et éditer sa **Curve3D**, sa largeur et sa graine. Le chemin produit des lots **MultiMesh** de 10 m à partir d’un pavé réel de la place. Le terrain porte les collisions de marche. Les lots de mobilier et de végétation les plus importants sont répartis par secteurs de 12 m. Pour le profil léger, décocher **Ombres directionnelles** à la racine du village. [Documentation Godot sur les MultiMesh](https://docs.godotengine.org/en/stable/tutorials/performance/using_multimesh.html)

## Conventions de production

- Une unité vaut un mètre. Godot et le Web utilisent Y vers le haut et X/Z au sol. Blender utilise Z vers le haut. Les pièces nouvellement produites ont leur origine au niveau d’appui, au milieu de leur emprise, et leur façade de référence vers +Z dans le catalogue. Consigner les orientations historiques différentes. L’échelle des modèles source reste conservée.
- Employer des identifiants pérennes en minuscules ASCII avec des tirets. Un identifiant vise une pièce, un assemblage ou une structure. Les dépendances du catalogue indiquent les pièces dont dérive un assemblage. Les exports destinés au jeu référencent les ressources partagées par chemin.
- Les marqueurs de raccord indiquent un type, une position et une direction de sortie. Faire coïncider deux positions avec des directions opposées. Vérifier le joint à l’échelle d’une maison. Ajouter les raccords de toiture, d’angle et d’ouverture en même temps que leurs gabarits.
- Garder les références et leurs états **Proposition**, **En développement**, **À tester**, **Validé** et **Obsolète** dans le catalogue. Renseigner une dérogation au statut initial dans la clé `statuts` de `catalogue-source.json`, par identifiant. Conserver l’identifiant et la source d’une référence validée. Créer un nouvel identifiant pour une modification significative.
- Réutiliser les surfaces et matériaux existants. Pour une nouvelle finition, dupliquer le matériau partagé et garder le même modèle. Les collisions des accessoires suivent leur usage. Vérifier les ouvertures et les passages après changement d’échelle.
- Examiner les coutures de matière et leur densité le long des parcours. Posila explique comment Wube a atténué la perception de la grille en travaillant le revêtement et les transitions à plusieurs échelles. À Brune, la place conserve ses pierres irrégulières et le générateur suit les courbes et des rives légèrement décalées. [Posila, Concrete rendering](https://www.factorio.com/blog/post/fff-214)

## Finitions des maisons de Brune

Les quatre palettes aux textures discrètes proviennent de [la source approuvée](sources/maisons-textures-discretes.blend). Ouvrir cette source en arrière-plan avec `blender -b assets/environment-studio/sources/maisons-textures-discretes.blend --python-exit-code 1 -P assets/environment-studio/texturer_maisons.py` pour reconstruire les quatre modèles et leurs atlas. Le modèle de référence et l’atlas linéaire sont partagés par les huit maisons du [village jouable](../../essais/village-circulaire-brune/).

## Mettre à jour la bibliothèque

1. Éditer une copie de la source ou une collection Blender et conserver les matériaux et les objets séparés quand ils doivent rester réutilisables.
2. Exécuter `blender -b --python-exit-code 1 -P assets/environment-studio/construire_blender.py`. Le script reconstruit l’Asset Browser et les GLB Blender destinés à Godot. Pour les décors générés par la maquette, réexporter auparavant avec `godot --path godot/brune-environment -s outils/extraire_bibliotheque.gd` en mode graphique. Le renderer factice ne restitue pas les transformations des lots MultiMesh.
3. Exécuter `python3 assets/environment-studio/construire_catalogue.py`. Il renseigne les bornes, dimensions, triangles et matériaux à partir du GLB et crée les scènes Godot qui référencent le modèle. Vérifier les nouveaux raccords et collisions dans Godot.
4. Mettre à jour la miniature WebP de la fiche dans `essais/environment-studio/miniatures`. Le script `node essais/environment-studio/verifier.cjs --miniatures` peut les regénérer avec Playwright et le serveur local. Une nouvelle exécution du script Blender les réutilise dans l’Asset Browser.
5. Les exports Web des décors procéduraux montrent des finitions statiques pour les shaders Godot spécialisés. La bibliothèque native garde l’eau animée, les collisions et les lots de la maquette.

[Inventaire et éléments manquants](INVENTAIRE.md) · [Rapport de vérification](VERIFICATION.md)
