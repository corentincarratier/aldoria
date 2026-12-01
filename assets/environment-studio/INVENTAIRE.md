# Inventaire des ressources environnementales

Les fiches de [catalogue.json](../../essais/environment-studio/catalogue.json) donnent les chemins, dimensions, triangles, matériaux, raccords, collisions et variantes. Elles couvrent 37 modèles et 9 finitions. Les exportations de lancement sont en **Proposition** ou **À tester** selon leur origine. La référence du village conserve ses choix artistiques existants.

| Origine examinée | Ressources retrouvées | Destination |
| --- | --- | --- |
| Kit architectural Blender jeu | Cheminée, mur avec auvent, porte sous arche, deux fenêtres, toit à pignon et trois poutres | Neuf fiches et collections Blender avec GLB séparés |
| Maison à colombages Blender, solives alignées | Façades sur rue et arrière, murs latéraux, toiture, cheminée, soubassement et seuil | Cinq collections d’assemblage et maison complète |
| Études Blender de la maison | Sans débords, poteaux droits, mat, étude avec Carmine et bois détaillé | Sans débords comparée dans l’atelier. Autres études repérées dans le dossier Aldoria, conservées comme sources de travail |
| Maison à colombages de la maquette | Export avec couleurs par sommet, texture de bois et quatre palettes Godot | Modèle commun du village dans `bibliotheque/modeles`. Fiche du modèle mat en catalogue |
| Fontaine Blender | Bassin, vasques, cascades, fanions, version abîmée et comparatif | Deux variantes séparées, sources originales conservées |
| Brune circulaire locale | Forge, bassin, Arbre aux Étoiles, tour, rochers, mobilier, barrières, murets, arbres et fleurs | Scènes Godot extraites et collections Blender issues des GLB d’aperçu |
| Pavage du village et du parvis | Pavés chanfreinés et polygonaux, chemins courbes, terre et herbe | Pavé du village réutilisé dans le générateur. Procédure complète de la place préservée |
| `main` · Atelier graphique et cour de Brune | Fournil et halle Blender, WebP de décor, plans et atlas de fontaine | Fournil et halle importés. Rendus, masques et atlas disponibles dans leur atelier d’origine |
| `main` · Maquette Godot `godot/maquette-brune` | Hameau carré, bassin procédural, gabarits, collisions et duel | Version historique et sources conservées. Copie circulaire locale privilégiée |
| `main` · Studio des personnages et études Carmine | Modèles, tenues, gestes et références d’échelle | Carmine réemployé pour le repère à 1,70 m |
| `main` · V1, illustrations et ateliers de sols | Décors hybrides, atlas d’architecture, objets, paysages et matières | Sources répertoriées. Les images et recettes conservent leur usage dans le rendu V1 |
| Test 16 · branche `codex/brune-village-circulaire` | Disposition du village, pavage, forge, végétation et routine de Brom | Comparé aux sources locales plus récentes. Le travail de validation du test 16 continue dans sa demande de fusion |
| Branches `codex/brune-fontaine-vive`, `codex/brune-maisons-remodelees`, `codex/cour-decors-v1`, `codex/decors-monde-v1` | Fontaine et cour, fournil, halle, décors 2D et cabane sur pilotis | Sources 3D du fournil et de la halle intégrées. Fonds historiques et cabane répertoriés |
| Branches `codex/atelier-materiaux`, `codex/paves-camera-65`, `codex/carmine-orientation-paves`, `codex/chemins-relief-matieres` | Études de sentier, pavage et tuiles, relief, textures et variantes historiques | Références antérieures conservées. Pour le placement 3D, reprise des géométries du village |

## Éléments à compléter selon les besoins du monde

- **Architecture.** Murs droits ou d’angle, façades à ouvertures interchangeables, volets détachables, pignons et charpentes par pans, planchers, plafonds, escaliers, colonnes, balcons, pilotis et fortifications. Des arches et auvents existent déjà dans les assemblages. Les rendre autonomes en conservant leurs proportions.
- **Mobilier.** Coffres, tables, chaises, tabourets, étagères, paniers, sacs, torches, cordes et roues autonomes. Extraire si besoin les lanternes, enseignes, outils et piles de bois présents dans les décors.
- **Structures extérieures.** Puits, ponts, portails, étals autonomes, abreuvoirs, statues et monuments régionaux.
- **Sols.** Dalles autonomes, bordures et transitions terre/pierre, intersections, marches non intégrées à une fondation et variantes de pavés. Les virages sont déjà pris en charge par la courbe Godot.
- **Nature.** Buissons, champignons, racines indépendantes, souches, bois mort, falaises, talus, végétation aquatique et collections par biome.
- **Matières.** Terre, sable, tissu, cuir et chaume prêts à l’emploi comme matériaux de bibliothèque. Les études de terre et les surfaces de tissu existantes restent consultables dans leurs sources.
- **Bâtiments.** Taverne, boutique, écurie, grange, fortifications, château et assemblages régionaux. Reprendre les longères de Brune pour définir un kit de pièces raccordables. Vérifier au jeu les seuils, les angles et les toits avant validation.
