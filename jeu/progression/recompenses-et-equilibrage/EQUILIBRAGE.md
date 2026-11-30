# Difficulté et équilibrage — Partie M206–224

## Modes cibles Normal et Hardcore

**Conception validée. Mise en œuvre à venir.** Les deux modes partagent la difficulté fondamentale des combats et les règles de progression. Les statistiques des ennemis restent communes.

- **Normal.** Après sa mort, le héros revient à la dernière source. Il conserve son niveau, son expérience, ses compétences et son équipement.
- **Hardcore.** Une mort effective termine définitivement la tentative. La sauvegarde terminée interdit de reprendre la partie. Une nouvelle tentative commence au niveau 1.

### Effets qui empêchent une mort effective

Les objets et compétences qui empêchent une mort effective peuvent fonctionner en Hardcore avant son enregistrement. Une fois celle-ci enregistrée, la sauvegarde reste terminée. Le comportement exact du Collier du phénix, de Retour en arrière, de Dernier rempart et des autres effets concernés reste à définir.

### Modes historiques de la V1

Les règles Facile et Difficile restent jouables dans la V1 actuelle. À la création de partie, Facile applique 85 % des PV et 75 % des dégâts des ennemis et autorise la réinitialisation complète de l’arbre. Difficile applique 95 % des PV et 90 % des dégâts et demande confirmation des achats définitifs. Le retrait d’un nœud isolé est indisponible dans les deux cas. Le changement de mode passe par une nouvelle partie. [Règles V1](../../../godot/aldoria/v1/regles.js) · [Ressource d’équilibrage](../../../godot/aldoria/equilibrage/v1.tres)

## Paramètres provisoires

Godot transmet à la V1 la ressource `v1.tres`. Le seuil d’expérience exécuté dans ces sources est de **30 + 4 × niveau**. La formule **60 + 35 × niveau** était une proposition historique. [Ressource d’équilibrage](../../../godot/aldoria/equilibrage/v1.tres) · [Calcul du seuil](../../../godot/aldoria/v1/regles.js)

Reporter l’équilibrage général à une phase plus avancée. Garder des réglages jouables pour les dégâts, les PV, les résistances, les niveaux, l’expérience, les coûts des compétences, les recharges, les récompenses et les statistiques des classes, monstres et boss. Corriger les écarts qui empêchent de tester une mécanique. [Coûts et récompenses de progression](../PROGRESSION.md)

## Méthodes et ateliers

Augmenter la difficulté par les attaques, capacités et comportements des ennemis. Éviter l’ajustement automatique généralisé au niveau du héros. Favoriser plusieurs builds viables dont les avantages varient selon la situation. Évaluer la réactivité, l’impact perceptible des actions et la maîtrise du joueur.

Centraliser les réglages et consigner le terrain, les acteurs, le build, l’équipement, les paramètres et le résultat pour rejouer une comparaison. Utiliser les ateliers existants pour isoler une variation, puis rejouer la rencontre dans son contexte. [Atelier d’équilibrage](../../../essais/godot-brune/?equilibrage=1) · [Atelier des monstres](../../../essais/godot-brune/?monstres=1) · [Boss et arènes J159](../../entites/boss/BOSS.md#j159--concevoir-et-tester-le-boss-avec-son-arène)
