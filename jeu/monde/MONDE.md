# Monde, biomes et environnement

**Révision N225–244 et O245–267.** Les orientations sont validées. Les mentions de la V1 et des essais précisent les réalisations disponibles. Les paramètres ouverts sont indiqués dans chaque rubrique.

## Partie N — Carte et monde ouvert

### Régions et géographie

Le monde s’organise en régions naturelles de formes et de dimensions variables. La grille historique de 35 zones et ses lieux secrets décrivent la V1 actuelle. Le découpage technique peut évoluer indépendamment des contours que le joueur perçoit. La taille finale du monde reste ouverte. Conserver les lieux et événements narratifs existants jusqu’à décision explicite. [Carte et itinéraires actuels](histoire-et-niveaux.md#monde-de-référence)

Laisser le joueur explorer librement selon le terrain, les passages et ses capacités. Donner aux chemins, reliefs et obstacles une géographie crédible. Prévoir des raccourcis, des grottes, des passages secrets et des lieux facultatifs. Permettre l’ajout progressif de régions.

### Raccords de régions

Concevoir les transitions avant de généraliser les nouveaux décors. Faire correspondre les chemins, les reliefs, les cours d’eau et les passages de part et d’autre. Viser des traversées fluides et prévoir le chargement progressif des régions et ses coûts. Tester des allers-retours, notamment le long d’une rivière et de ses franchissements. [Ordre du chantier D46](../fondements/decisions-conception.md#d46-régions-et-transitions)

### Carte du joueur

Conserver M pour ouvrir la carte générale. Révéler progressivement les régions explorées, les villages découverts, les sources, les lieux connus, les passages identifiés et leurs niveaux recommandés. Ces niveaux renseignent sur le danger et laissent l’accès dépendre des chemins, du terrain et des capacités. Préserver la découverte des secrets et prévoir des marqueurs personnalisés. La carte M existe en V1. La révélation progressive et les marqueurs restent à développer.

### Voyage rapide

Le voyage rapide entre sources découvertes est une piste pour un monde plus vaste. Sa mise en œuvre est reportée. Les conditions, les restrictions et les modalités restent ouvertes. La téléportation modérateur relève des outils de test.

### Dépendances du monde

Prévoir des états persistants compatibles avec les quêtes, les secrets, la réapparition des ennemis, les comportements des PNJ, les interactions élémentaires, les terrains interactifs et la reconstruction. Le [cycle jour-nuit O266](#o266--cycle-jour-nuit) fournit le temps commun du monde. Concevoir et tester chaque boss dans sa propre arène selon [J159](../entites/boss/BOSS.md#j159--concevoir-et-tester-le-boss-avec-son-arène).

## Partie O — Biomes et environnement

## Identité des biomes

Conserver les neuf environnements ci-dessous pour cette étape. Chacun a sa géographie, ses matériaux, sa végétation, son ambiance visuelle et ses particularités de jeu, dans la [direction artistique de Carmine](../direction-artistique/REFERENCES-VISUELLES.md). Les [palettes B16](../direction-artistique/REFERENCES-VISUELLES.md#b16-palettes-des-biomes) guident les couleurs.

| Environnement | Caractéristiques retenues |
| --- | --- |
| Plaines | Espace ouvert et liberté de déplacement |
| Forêts | Discrétion, végétation inflammable et embuscades |
| Marais | Boue, eau et passages surélevés |
| Déserts | Dunes, canyons et sables mouvants |
| Montagnes | Reliefs, falaises et passages étroits |
| Régions enneigées | Glace, neige profonde et météo particulière |
| Régions volcaniques | Lave, roche volcanique et dangers naturels |
| Littoraux | Plages, grottes et campements de pirates |
| Environnements souterrains | Exploration, obscurité et secrets |

[D45](../fondements/decisions-conception.md#d45-terrains) reste la référence pour les règles de déplacement et les interactions déjà définies. Les effets précis de chaque biome sur la difficulté restent à établir.

## Transitions et cohérence naturelle

**Conception validée.** Donner des transitions progressives aux biomes, des contours irréguliers aux reliefs et aux lisières, et une végétation diversifiée. Prolonger les rivières d’une région à l’autre. Adapter les chemins au terrain et rendre les traversées cohérentes avec les berges, le courant et le relief.

Réutiliser les propriétés physiques et élémentaires des matériaux selon [H121](../fondements/decisions-conception.md#h121-bibliothèque-de-matériaux-et-environnement). Réserver la destruction aux éléments dont le changement a un intérêt pour le joueur, avec les règles de persistance de [H122](../fondements/decisions-conception.md#h122-destruction-et-reconstruction). L’harmonisation des transitions à l’échelle du monde reste à développer. Appliquer les [raccords de régions définis dans la partie N](#raccords-de-régions).

## Environment Studio

**Conception validée. Travail futur à planifier.** Préparer un atelier interne de développement suivant la démarche d’[Aldoria Character Studio](../../essais/character-studio/README.md). Il servira à créer, comparer, configurer et réutiliser progressivement les arbres, rochers, falaises, végétaux, sols, matériaux, éléments naturels et accessoires environnementaux. Privilégier les ressources modulaires et compatibles. Conserver les ressources validées et réemployer les éléments existants chaque fois que possible.

## O266 — Cycle jour-nuit

**Conception validée. Travail futur.** Ce choix remplace le statut de piste du point 266. Utiliser une horloge commune pour les systèmes du monde qui dépendent du temps. Le cycle influencera progressivement l’éclairage, les activités des villageois, le comportement des créatures, les rencontres nocturnes, la réapparition des ennemis, le renouvellement des ressources et la [reconstruction des bâtiments](lieux/ARCHITECTURE.md#destruction-et-reconstruction).

La nuit doit rester parfaitement jouable. Assombrir modérément, refroidir les teintes, modifier les couleurs et utiliser des éclairages localisés. Le joueur doit pouvoir distinguer les chemins, ennemis, obstacles et éléments interactifs. Dans les combats nocturnes, la difficulté doit venir des rencontres et des comportements. Les [grottes et autres lieux volontairement obscurs](histoire-et-niveaux.md#grottes-et-lumière-validé) peuvent appliquer des règles d’éclairage propres.

**Paramètres à définir.** Durée du jour et de la nuit, rythme des activités, rencontres et renouvellements.

## Météo

**Conception validée. Travail futur.** Introduire progressivement la pluie, les orages, le brouillard et les chutes de neige selon les biomes. Ces phénomènes pourront interagir avec les propriétés élémentaires et physiques du terrain, par exemple via l’humidité, la conductivité électrique, l’accumulation de neige et la visibilité. Utiliser l’horloge commune du monde pour les systèmes météorologiques qui dépendent du temps.

Le [brouillard local déjà défini](../fondements/decisions-conception.md#le-jeu) garde ses règles de visibilité.

**Paramètres à définir.** Fréquences, conséquences précises et effets sur la difficulté.
