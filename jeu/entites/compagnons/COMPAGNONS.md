# Compagnons, dressage et invocations — Partie K

## K166–175 — Branche Dresseur et compagnons

**Validé.** Conserver la branche Dresseur et son répertoire : Loup et évolution Loup alpha, Ours, Sanglier, Troll, Oiseau tonnerre, Griffon, Wyverne, Dragon, Fenrir et Hræsvelg. Donner à chacun une identité, un rôle stratégique et des capacités spécifiques. Les compagnons légendaires doivent rester difficiles à obtenir.

**Existant.** Dans [regles.js](../../../godot/aldoria/v1/regles.js), le catalogue `COMP` distingue par exemple la provocation de l’Ours, la régénération du Troll et l’attaque à distance de la Wyverne. Dans `makeAllies`, Y9 renforce le Loup et YF le transforme en Fenrir. **Travaux futurs.** Approfondir les déblocages, évolutions et synergies lors de la refonte de [l’arbre de compétences](../../../godot/aldoria/v1/competences.js).

## K176–177 — Commandes et intelligence

**Validé pour la refonte du Dresseur.** Approfondir les commandes. Adapter les décisions de chaque compagnon à son espèce et à son rôle, en réutilisant les [comportements des monstres sauvages](../monstres/BESTIAIRE.md) pertinents. Le compagnon doit laisser le passage au héros.

## K178 — Mort et réinvocation

**Existant.** La boucle des compagnons dans `regles.js` fixe le délai de retour à dix secondes et le décompte avec le temps simulé. À son terme, le compagnon retrouve ses PV et rejoint le héros.

**Décision validée.** La mort reste temporaire. Allonger nettement le délai et conserver le temps restant en cas de changement de compagnon, de région ou de rechargement de la sauvegarde. Ces opérations ne doivent pas permettre de contourner l’attente. **Premier essai à réaliser.** 120 secondes de jeu actif. La durée définitive et l’interaction avec les sources restent à équilibrer.

## K179 — Un seul compagnon actif

**Décision validée, à développer.** Le joueur peut débloquer plusieurs compagnons et choisit lequel l’accompagne. Un seul est actif à la fois. Aujourd’hui, `makeAllies` instancie chaque entrée débloquée et le bonus Y5 dépend du nombre d’alliés vivants. Réexaminer ces compétences lors de la refonte de l’arbre.

## K180 — Interactions avec les PNJ

**Validé.** Selon [E73](../../fondements/decisions-conception.md#partie-e--système-de-combat), le héros ne peut pas blesser ses propres compagnons. **Reporté.** Les réactions particulières des PNJ et leurs conséquences narratives seront étudiées ultérieurement.
