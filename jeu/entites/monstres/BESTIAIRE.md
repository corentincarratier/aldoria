# Bestiaire et intelligence des monstres — Partie I

## I123–131 — Identité et fiche d’espèce

**Validé.** Privilégier des ennemis exigeants dont les différences changent les décisions du joueur. Pour chaque espèce, constituer progressivement une fiche avec les rubriques suivantes.

| Rubrique | Contenu attendu |
| --- | --- |
| Identité | Identifiant stable, nom, description et classement de puissance |
| Corps | Anatomie, apparence et animations |
| Comportement | Tempérament, intelligence, conduite en combat et hors combat |
| Milieu | Habitat et répartition géographique |
| Combat | Attaques, capacités, résistances et faiblesses propres à l’espèce |
| Équilibrage | Statistiques et récompenses |

**Calendrier.** La création des espèces et leur refonte approfondie interviendront principalement après la refonte de la carte. Les statistiques actuelles servent de valeurs de travail.

## I132–140 — Perception et adaptation

**Validé, à approfondir.** L’IA est une priorité qualitative. Le joueur doit pouvoir reconnaître, pendant le combat, le moment où sa tactique habituelle cesse de fonctionner. Si le héros pare régulièrement, un adversaire capable de l’apprendre peut amorcer une attaque, provoquer une parade prématurée, puis frapper pendant l’ouverture observée. Un loup peut apprendre une habitude simple. Un humain expérimenté ou un boss peut l’interpréter plus finement. Les sens, l’intelligence et le tempérament déterminent ce que chacun perçoit et en fait.

Limiter l’information aux indices perceptibles. Exclure la lecture des commandes ou des recharges du héros et la connaissance permanente de sa position. Varier les décisions et éviter l’attente passive d’un tour d’attaque. Approfondir les champs de perception, la détection, la poursuite après contact, la recherche après perte de vue, la fuite, la retraite tactique, les réactions aux blessures, les feintes et les appels de renforts. Appliquer conjointement D42, E67, E68, E69 et E71 dans les [règles de déplacement et de combat](../../fondements/decisions-conception.md#suite-de-la-révision-générale).

## I141–143 — Meutes, alliés et factions

**Validé.** Coordonner les alliés selon leur nature et leur intelligence. Leur placement, les obstacles et les voies d’approche doivent leur permettre de maintenir une pression crédible. **Existant.** La V1 limite à deux les attaquants ordinaires simultanés. **À tester.** Réexaminer cette limite par rencontre conformément à E71. Les affrontements spontanés entre factions restent reportés selon E72.

## I144 — Renouvellement des populations

**Validé pour un développement ultérieur.** Animaux ordinaires et certains groupes humains peuvent revenir après un délai en temps du jeu. Un camp de pirates détruit peut ainsi se reformer quelques journées plus tard ailleurs sur la même plage. Choisir un emplacement compatible avec l’habitat et hors de la vue du héros. Boss et monstres uniques restent définitivement vaincus. Récompenses uniques et étoiles de libération sont attribuées une seule fois. Conserver ces états à travers les sauvegardes et prévoir le futur cycle jour-nuit. **À équilibrer.** La fréquence de renouvellement reste ouverte.

## I145–148 — Espèces et terrains

**Validé, à développer.** Prévoir des créatures neutres et un comportement propre aux espèces volantes. Appliquer les propriétés physiques du terrain selon les capacités de déplacement et les exceptions de chaque espèce. La Wyverne et l’Oiseau tonnerre auront aussi des formes sauvages hostiles, indépendantes des [compagnons apprivoisés](../compagnons/COMPAGNONS.md). Leur implantation géographique est reportée.

## I149 — Bestiaire du joueur et atelier

**Existant.** Dans [regles.js](../../../godot/aldoria/v1/regles.js), `bestiaryContents` présente les espèces rencontrées, les gestes et faiblesses découverts, puis les statistiques de base après une victoire. [monstres.js](../../../godot/aldoria/v1/monstres.js) définit les profils du loup, du troll et de l’archer, ainsi que des modules d’observation, de meute, de feinte et de renfort. [L’atelier](../../../godot/aldoria/v1/atelier-monstres.js) ajoute notamment le Bastion et le Lancier et permet de rejouer des rencontres avec des fiches configurables.

**Suite validée.** Approfondir la découverte progressive du bestiaire et garder l’atelier comme outil de conception et de vérification. Comparer les cinq profils dans une même situation, par exemple face aux parades répétées, puis vérifier que leurs réactions divergent de façon perceptible. Réutiliser l’architecture modulaire lorsqu’elle satisfait ces essais. Une refonte partielle ou complète est admise si les tests démontrent sa nécessité.
