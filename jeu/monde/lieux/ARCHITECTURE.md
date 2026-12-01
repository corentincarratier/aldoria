# Architecture et villages

**Révision P268–280.** Les orientations décrites ici sont validées. La maquette de Brune sert à vérifier l’échelle et les références du bâti. Les comportements étendus des villageois, les intérieurs et la reconstruction restent des travaux futurs.

## Proportions et références de Brune

Appliquer le [référentiel d’échelle B14](../../direction-artistique/REFERENCES-VISUELLES.md#b14-proportions-et-échelle-commune) et la direction artistique de Carmine. Le tableau ci-dessous extrait les cotes utiles de B14. La [maquette Godot de Brune](../../../godot/maquette-brune/README.md#échelle-vérifiée) conserve les mesures réalisées dans la scène et permet de comparer les silhouettes et les passages.

| Élément | Proportion de référence |
| --- | --- |
| Carmine | 1,70 m |
| PNJ moyen | 1,75 m |
| Brom | 1,95 m |
| Porte d’habitation | 2,40 m |
| Entrée de forge | 3 m |
| Murs des habitations | 3,50 m |
| Faîte des habitations | 5 à 6 m |

Les bâtiments doivent paraître crédibles, habités et conçus pour leur usage. Préserver les références validées de la fontaine, de la forge et des bâtiments du [Hameau de Brune](../histoire-et-niveaux.md#étape-1--hameau-de-brune-validé-jouable). La disposition et les proportions sont observables dans la maquette. La V1 possède déjà son Hameau jouable.

## Bibliothèque modulaire

[Aldoria Environment Studio](../../../essais/environment-studio/) catalogue les pièces, assemblages et structures. Commencer par les sources existantes et vérifier les raccords à l’échelle de Carmine en vue d’épaule. Les variantes des références validées restent des ressources distinctes. [Sources, conventions et vérification](../../../assets/environment-studio/README.md)

Commencer par les murs. Ajouter selon les besoins des portes, fenêtres, toitures, poutres, charpentes, fondations et accessoires architecturaux. Les composants réutilisables doivent permettre de varier les bâtiments avec une production progressive. Réemployer la bibliothèque de [matériaux B17](../../direction-artistique/REFERENCES-VISUELLES.md#b17-bibliothèque-commune-de-matériaux) et les propriétés communes de [H121](../../fondements/decisions-conception.md#h121-bibliothèque-de-matériaux-et-environnement).

## Diversité architecturale

Adapter le bâti au biome, aux ressources disponibles et à sa fonction. Conserver les maisons sur pilotis dans les marais. Les habitations, forges, boutiques, tavernes, fortifications et châteaux doivent avoir des silhouettes reconnaissables. Varier les volumes au sein d’un village.

## Villages vivants

Donner à chaque village une architecture, des habitants, des activités, une ambiance, une organisation géographique et des particularités narratives propres. Prévoir progressivement le travail, le repos, les déplacements, les conversations et les réactions des villageois aux événements, puis relier ces comportements au [cycle jour-nuit](../MONDE.md#o266--cycle-jour-nuit).

Conserver les [sources, Arbres aux Étoiles, armuriers et forges](../histoire-et-niveaux.md#les-villages--source-arbre-et-armurier-validé-le-27-novembre) selon les décisions déjà enregistrées. Les interactions existantes de Brune donnent un premier exemple de parcours entre la fontaine et Brom.

## Intérieurs

**Réalisation reportée.** Prévoir des intérieurs pour une sélection de tavernes, boutiques, châteaux, habitations importantes et lieux liés aux quêtes. Étudier un masquage progressif du toit ou des éléments qui occultent le héros. Vérifier la lisibilité dans la [caméra de référence à l’épaule](../../fondements/decisions-conception.md#d47-caméra), en pivotant autour du bâtiment.

## Destruction et reconstruction

Appliquer [H122](../../fondements/decisions-conception.md#h122-destruction-et-reconstruction) pour sélectionner les bâtiments destructibles et conserver des états cohérents et persistants. Prévoir des états intermédiaires ou des animations simples de réparation. **Paramètre provisoire.** Pour une maison incendiée, le délai indicatif fixé par H122 est d’environ une journée de jeu, mesurée par l’horloge commune.
