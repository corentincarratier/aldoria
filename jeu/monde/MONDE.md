# Monde, biomes et environnement

**Révision O245–267.** Les orientations de cette partie sont validées. Les mentions de la V1 et des essais précisent ce qui existe déjà. Les règles à mettre en œuvre et les paramètres encore ouverts sont indiqués dans chaque rubrique.

## Régions et géographie

La carte de référence reste la [grille évolutive de 35 zones principales et ses lieux secrets](histoire-et-niveaux.md#monde-de-référence). Le nombre final de régions reste ouvert. Le [plan de la carte par biome](histoire-et-niveaux.md#plan-de-la-carte-par-biome-validé-le-28-novembre-à-compléter) conserve le détail des itinéraires et des rencontres. La refonte des transitions suit l’ordre de chantier fixé en [D46](../fondements/decisions-conception.md#d46-régions-et-transitions).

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

Réutiliser les propriétés physiques et élémentaires des matériaux selon [H121](../fondements/decisions-conception.md#h121-bibliothèque-de-matériaux-et-environnement). Réserver la destruction aux éléments dont le changement a un intérêt pour le joueur, avec les règles de persistance de [H122](../fondements/decisions-conception.md#h122-destruction-et-reconstruction). L’harmonisation des transitions à l’échelle du monde reste à développer. Croiser cette rubrique avec la partie N lorsqu’elle est disponible dans les références de conception.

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
