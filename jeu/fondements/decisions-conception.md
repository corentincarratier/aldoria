# Décisions de conception

## Refonte des conversations — profil test 9

Réglages provisoires du test 9. Les anciennes recettes à deux ingrédients demandent un second exemplaire du premier ingrédient. La mousse et la Tradescantia réapparaissent après 15 minutes de jeu et le soufre après 25 minutes. Le golem donne un métal. La recette de l’armure métallique ordinaire et les visuels des tenues restent à valider. Les quatre rares hérités sont conservés en attendant l’arbitrage et les anciens cadeaux de torche et d’épée céleste restent à relocaliser.

Le déplacement, le déroulement automatique des répliques et la sortie explicite remplacent la progression par F et l’interruption au premier déplacement mineur pour les échanges interactifs du profil. La Sorcière de l’Ouest conserve sa cabane au Marais des Brumes et ses issues existantes. Le seuil d’agacement et les durées de lecture sont provisoires et demandent un essai en jeu.

## Partie A — Identité et ambition du jeu

Les points A1 à A10 et [B11 à B22](../direction-artistique/REFERENCES-VISUELLES.md) ouvrent la révision des 500 décisions. Pour chaque point, la **conception** indique le choix du concepteur (validé, en discussion, en réserve, abandonné ou remplacé). Le **développement** indique l’état du travail concerné (à développer, en cours, en test, intégré, intégré et vérifié). Pour un principe éditorial, « intégré à la documentation » décrit uniquement son inscription dans les références. Pour le jeu, le périmètre figure à côté du statut.

### A1. Identité générale

**Conception** — Validé. **Développement** — En cours pour la V1.

Aldoria est un RPG d'action et d'aventure médiéval-fantastique en monde ouvert, en vue du dessus, dans lequel le joueur incarne un demi-dieu découvrant progressivement sa puissance.

Le joueur commence relativement faible et devient capable d’exploits extraordinaires. L’exploration libre, les combats exigeants et stratégiques, la diversité des builds et les interactions physiques et élémentaires forment une même expérience. Habitants et créatures réagissent aux actes du héros. Toute décision future se rapporte à cette définition.

### A2. Six piliers

**Conception** — Validé. **Développement** — Intégré à la documentation comme guide des propositions futures.

| Pilier | Ce que le joueur peut faire ou percevoir |
| --- | --- |
| Liberté | Choisir son chemin, ses combats, ses compétences, ses interactions et sa manière de progresser. |
| Montée en puissance | Ressentir l’écart entre le paysan inexpérimenté du début et le demi-dieu de la fin. |
| Profondeur des combats | Observer l’adversaire, maîtriser les commandes, choisir sa position et sa stratégie. |
| Cohérence du monde | Anticiper les interactions entre créatures, personnages, magie, matériaux et décors grâce à des règles cohérentes. |
| Conséquences des décisions | Retrouver les effets de ses actes dans ses relations, ses interactions ou certaines situations du monde. |
| Découverte et expérimentation | Trouver des secrets, essayer des compétences et des builds, comprendre comment leurs effets se combinent. |

### A3. Inspirations

**Conception** — Validé. **Développement** — Intégré à la documentation.

| Jeu | Ce que l’équipe y étudie |
| --- | --- |
| Dark Souls | Difficulté, boss, secrets et satisfaction de la victoire. |
| Elden Ring | Exploration libre, diversité des builds et découverte. |
| The Legend of Zelda: Breath of the Wild | Interactions physiques et élémentaires avec l’environnement. |
| League of Legends | Visée, sortilèges et lisibilité des combats. |
| Path of Exile | Profondeur de l’arbre de compétences. |
| Baldur’s Gate 3 | Dialogues, choix et conséquences. |
| Hades | Fluidité, dynamisme et réactivité des combats. |
| Dead Cells | Animations, poses clés et lisibilité des actions. Le décor de la cour de Brune suit les références du village et de la maison au toit bleu retenues en [B21](../direction-artistique/REFERENCES-VISUELLES.md#cour-de-brune-version-test-5). |
| The Witcher 3 | Ambiance médiéval-fantastique et personnalité des créatures. |

Ces jeux fournissent des méthodes de conception. Leur sélection ne crée aucune obligation de copier leurs mécaniques, leurs interfaces ou leur direction artistique.

### A4. Prise en main et maîtrise

**Conception** — Validé. **Développement** — En cours pour le parcours du joueur.

**Facile à prendre en main, difficile à maîtriser.** Le début introduit progressivement commandes et mécaniques. Difficulté et profondeur stratégique augmentent au fil du parcours. Aucun public démographique précis n’est défini.

### A5. Durée visée

**Conception** — Validé. **Développement** — À développer et à mesurer sur des parcours complets.

| Parcours | Objectif indicatif |
| --- | --- |
| Histoire principale | 5 à 10 heures |
| Exploration approfondie | 10 à 20 heures |
| Complétion, secrets et découverte approfondie | 20 à 40 heures |

Ces objectifs évolutifs remplacent la cible unique de 5 à 15 heures. La durée réelle reste à mesurer. Du contenu futur pourra dépasser ces fourchettes. La qualité prime sur le temps passé. Écarter les tâches répétitives, le remplissage et les contraintes qui allongeraient artificiellement la partie.

### A6. Ambition de la V1

**Conception** — Validé. **Développement** — En cours pour la V1. Les distributions téléchargeables Windows, macOS et Linux restent à développer.

La V1 est conçue comme un jeu complet, autonome et abouti, avec son identité, son histoire complète, sa progression, ses combats, ses régions, ses créatures et ses interactions. Godot reste le moteur de référence. La structure 2D et le gameplay en vue du dessus accueillent une direction artistique donnant une véritable sensation de volume tridimensionnel. La qualité du contenu prime sur la quantité que peuvent produire de grands studios.

La V1 reste prioritaire. La V2 sera un projet indépendant, entièrement en 3D et à la première personne. Préserver cette indépendance lors des développements futurs.

### A7. Différenciation face aux autres RPG — point supprimé

**Conception** — Abandonné. **Développement** — Intégré à la documentation par le retrait de cet objectif.

Le numéro reste réservé. Le concepteur cherche un jeu intéressant, cohérent, amusant et fidèle à sa vision. Se distinguer de la concurrence ne justifie aucune obligation de fonctionnalité.

### A8. Liberté d’exploration

**Conception** — Validé. **Développement** — En cours pour le monde ouvert et ses régions.

Un niveau recommandé renseigne le joueur sur le danger. Il peut entrer plus tôt dans une région si les chemins, le terrain et ses capacités le permettent. La puissance des ennemis, les obstacles naturels et les dangers environnementaux donnent du relief à cette liberté. Les monstres des dernières régions doivent être sensiblement plus puissants que ceux du départ. Éviter les barrières fondées sur le seul niveau du joueur et l’adaptation automatique généralisée des ennemis à ce niveau.

### A9. Sentiment de progression

**Conception** — Validé. **Développement** — En cours pour la progression du héros.

Le paysan inexpérimenté découvre progressivement ses pouvoirs de demi-dieu. Revenir au début du jeu doit rendre ses progrès perceptibles. Un loup ordinaire devient beaucoup plus facile à vaincre, tout en restant dangereux si le joueur se montre inattentif. Cette vulnérabilité tient à la part humaine du héros.

### A10. Rejouabilité et difficultés

**Conception** — Validé pour la rejouabilité et la cible Normal / Hardcore. **Développement** — En cours pour la diversité des parcours. À développer pour les deux modes cibles.

La variété des builds, des classes et spécialisations, les secrets, les choix narratifs, les relations, les façons d’explorer et de combattre donnent envie de recommencer. Le joueur reste libre de s’en tenir à une partie.

| Mode cible | Conséquence d’une mort effective |
| --- | --- |
| Normal | Expérience principale. Le héros peut mourir et réapparaît selon le système de réapparition prévu. Sa partie continue sans remise à zéro complète. |
| Hardcore | La tentative prend définitivement fin. Pour rejouer, il faut commencer une nouvelle partie depuis zéro, au niveau 1. La progression de la tentative terminée ne permet pas de la reprendre. |

**En discussion** — Équilibrage, sauvegardes, succès, réinitialisation des compétences et interaction avec les capacités ou objets de résurrection. Le principe de la mort définitive est validé. Son articulation avec ces systèmes reste à décider.

**Ancienne cible Facile / Difficile. Conception** — Remplacé. **Développement** — Intégré dans les règles actuelles de la V1. À la création de partie, Facile applique 85 % des PV et 75 % des dégâts des ennemis et permet la réinitialisation complète de l’arbre. Difficile applique 95 % des PV et 90 % des dégâts et demande confirmation des achats définitifs. Aucun des deux ne permet de retirer une compétence isolée. Changer de mode passe par une nouvelle partie. Ces réglages décrivent l’existant et ne fixent aucun paramètre de Normal ou Hardcore. [Règles V1](../../godot/aldoria/v1/regles.js) · [Paramètres](../../godot/aldoria/equilibrage/v1.tres)

## Suite de la révision générale

Après les parties A et B, les points 23 à 73 couvrent le [personnage principal (C23–C36)](../direction-artistique/REFERENCES-VISUELLES.md#partie-c--personnage-principal), les [commandes et déplacements (D37–D49)](#partie-d--commandes-et-déplacements) et le [système de combat (E50–E73)](#partie-e--système-de-combat). La décision indique la cible. La mention de développement précise séparément ce qui existe dans la V1, ce qui s’essaie dans un atelier et ce qui reste à réaliser. [Écarts avec le code actuel](../../PROJECT_MEMORY.md#commandes-terrains-et-combat-dans-les-sources-v1)

Les points suivants couvrent les [armes et équipements (F74–F87)](#partie-f--armes-et-équipements), les [sorts et compétences (G88–G102)](#partie-g--sorts-et-compétences) et la [magie et les interactions élémentaires (H103–H122)](#partie-h--magie-et-interactions-élémentaires).

### Atelier de production des habitants

**Conception** — Chantier lancé. Silhouettes, matières et prises définitives à arbitrer. **Développement** — Générateur et scène de comparaison en test.

Comparer le villageois, le forgeron, le garde et le mage près de Carmine, depuis la vue à 90°, d’abord à l’arrêt puis au moment des gestes. Observer si le bonnet, le tablier, l’épaulière et le bâton lisent comme des repères de métier. Le test concerne la production des habitants. La décision C27 sur le héros prédéfini continue de s’appliquer. [Atelier et cour](../../essais/character-studio/README.md)

## Partie D — Commandes et déplacements

### D37. Déplacements

**Conception** — Validé. **Développement** — Intégré pour les déplacements au clavier et la normalisation des diagonales. À développer pour la personnalisation des commandes.

Conserver ZQSD par défaut. Permettre au joueur de personnaliser ses commandes. Normaliser les déplacements diagonaux. Ne pas réintroduire le déplacement à la souris.

### D38. Souris

**Conception** — Validé. **Développement** — Intégré pour la visée, les attaques et les interfaces de la V1.

Conserver la souris pour la visée, les attaques et les interfaces.

### D39. Orientation

**Conception** — Validé. **Développement** — Intégré pour la visée indépendante du déplacement en attaque. À développer pour l’orientation naturelle hors combat lorsque la souris est active.

Dissocier la direction du déplacement et celle de la visée pendant les attaques. Hors combat, le héros regarde naturellement dans sa direction de déplacement. Les rotations du corps doivent rester crédibles. Le [test nº 8](../../essais/paves-camera/) applique cette orientation au modèle de Carmine et conserve le dernier cap à l’arrêt. Le curseur détermine la visée.

### D40. Vitesse

**Conception** — Validé à titre provisoire. **Développement** — Intégré pour la vitesse actuelle. À réexaminer après les premiers décors et régions refondus.

Conserver provisoirement la vitesse actuelle. La réévaluer après la refonte des décors et des premières régions.

### D41. Course

**Conception** — Validé pour la course ordinaire et le bonus des voies aménagées. Réglage en discussion. **Développement** — Intégré pour le déplacement et le bonus sur routes pavées. À développer pour le système d’énergie de D43.

Le déplacement normal correspond principalement à une course naturelle. Conserver le bonus de vitesse sur les routes et les pavés, à rééquilibrer si nécessaire. Ne pas ajouter actuellement de sprint manuel. L’énergie destinée aux roulades ne doit pas être consommée par le déplacement normal.

### D42. Discrétion

**Conception** — Validé pour la réaction à une attaque. Les deux ou trois flèches sont un repère d’essai. **Développement** — Intégré pour la discrétion, la forêt, les bruits et la poursuite. À développer et à tester pour le rapprochement selon l’espèce, le terrain et les tirs répétés.

Conserver la discrétion et l’avantage fourni par les forêts. Cependant, empêcher les archers et les magiciens de rester indétectables en attaquant continuellement. Lorsqu’un projectile touche un ennemi :

- La victime réagit rapidement.
- Elle cherche l’origine de l’attaque ou engage sa poursuite.
- Les ennemis proches peuvent être alertés.
- Les attaques répétées facilitent fortement la localisation du héros.
- La réaction dépend des sens, de l’intelligence et du tempérament des créatures.

Objectif de conception : dans une rencontre ordinaire, un archer caché ne devrait généralement pouvoir tirer que deux ou trois flèches avant qu’un adversaire ne soit quasiment à son contact. Ce nombre constitue une cible de comportement à tester, pas une téléportation forcée ni un compteur universel ignorant la distance et les obstacles.

### D43. Roulade et énergie

**Conception** — Validé pour l’énergie de roulade. Les valeurs de prototype et la régénération restent expérimentales. Les autres usages sont en réserve. **Développement** — Intégré pour la roulade universelle. À développer dans la V1 pour la réserve, son coût et son remboursement. La démonstration citée ne vaut pas intégration au jeu.

Conserver une roulade universelle accessible à toutes les classes. Introduire un futur système d’énergie. Premières valeurs de référence pour le prototype :

- Réserve : 100 points.
- Coût d’une roulade : 25 points.
- Récupération lors d’une esquive parfaite : 15 points.

Ces valeurs ont été appréciées par le concepteur dans la démonstration. Elles constituent une base expérimentale, pas un équilibrage définitif. Lorsque l’énergie est insuffisante, le joueur ne peut plus effectuer de roulade. Il peut néanmoins continuer à courir et à se déplacer normalement. L’énergie se régénère selon des modalités restant à définir.

Le Voleur pourra éventuellement améliorer sa mobilité, sa réserve énergétique, sa récupération ou son coût de roulade grâce à ses compétences. Dans un premier temps, l’énergie concerne uniquement les roulades. Son utilisation pour les parades ou les autres actions physiques reste une piste ultérieure.

### D44. Collisions

**Conception** — Validé. **Développement** — Intégré pour les collisions du décor et des projectiles. À vérifier obstacle par obstacle lors de la refonte.

Faire correspondre les collisions aux obstacles visibles. Éviter les murs invisibles, les angles bloquants et les projectiles traversant sans justification des obstacles solides. Les exceptions doivent correspondre à une propriété explicite de la compétence concernée.

### D45. Terrains

**Conception** — Validé pour la matrice et l’exception des téléportations véritables. Les cases « À préciser » et la traversée des murs restent en discussion. **Développement** — Intégré pour une partie des ralentissements, du courant et des blocages. À développer pour appliquer l’ensemble de la matrice et distinguer les téléportations.

Nouvelle référence officielle :

| Terrain | Déplacement | Roulades et ruées |
|---|---|---|
| Routes et pavés | Bonus de vitesse | Autorisées |
| Plaine | Normal | Autorisées |
| Forêt | Ralenti | Interdites |
| Marais | Ralenti | Interdites |
| Boue | Ralenti | Interdites |
| Sable | Légèrement ralenti | Interdites |
| Eau | Ralenti et entraîné par le courant | Interdites |
| Sables mouvants | Ralenti | Interdites |
| Neige superficielle | Normal | À préciser |
| Neige profonde | Ralenti | À préciser |
| Glace | Glissement et inertie | À préciser |
| Lave | Dégâts extrêmement élevés | À préciser |

Les véritables compétences de téléportation constituent une exception aux restrictions de déplacement des terrains. Elles peuvent ignorer les restrictions de la forêt, du marais, de la boue, du sable, de l’eau et des sables mouvants, sous réserve d’une destination valide et des règles propres au sort. La traversée des murs solides reste à définir séparément.

Ne pas confondre une ruée physique, un déplacement rapide et une véritable téléportation magique. Les créatures subissent également les propriétés des terrains, sauf exceptions cohérentes avec leur nature. Les terrains particuliers doivent généralement occuper certaines portions des régions plutôt que ralentir systématiquement toute l’exploration.

Ils doivent créer des possibilités stratégiques pour le héros et les monstres. Exemples : repousser un adversaire dans la boue, profiter du courant d’une rivière, exploiter la glace ou menacer un personnage à proximité de la lave.

### D46. Régions et transitions

**Conception** — Validé pour l’ordre du chantier. Taille finale du monde en discussion. **Développement** — Intégré pour la grille actuelle et ses passages. À développer pour la refonte des transitions. L’extension reste envisagée.

Les 35 zones principales actuelles ne constituent plus une limite définitive. Elles représentent une base évolutive, susceptible d’être fortement modifiée. L’agrandissement du monde est envisagé. La refonte des transitions doit intervenir avant la généralisation des nouveaux décors à toute la carte. Ordre de développement validé pour ce chantier :

1. Terminer le héros.
2. Créer la bibliothèque commune de matériaux.
3. Créer les premiers éléments de décor et définir leur échelle.
4. Repenser les régions et leurs transitions.
5. Créer une première zone complète de référence.
6. Valider les déplacements entre plusieurs zones.
7. Étendre progressivement le nouveau système au monde.

Aucun nombre définitif de régions supplémentaires n’est fixé.

### D47. Caméra

**Conception** — Validé pour la verticale, le suivi et la stabilité de la visée. Distance finale en discussion. **Développement** — Intégré pour le suivi et le calcul de visée avant secousse. À tester pour la distance dans la future scène de référence.

Conserver une vue strictement verticale à 90 degrés. La caméra suit naturellement le héros, avec fluidité et réactivité. Les secousses et les déplacements de caméra ne doivent pas perturber la visée. La distance définitive sera validée dans la future scène graphique de référence.

**Maquette Godot de Brune** — L’angle d’ouverture de la maquette est fixé à 55° par le concepteur. Elle permet de comparer 65° et 90° au même zoom. Le concepteur a validé la rotation au clic droit maintenu avec mouvement horizontal pour cette maquette. La référence de la V1 reste à 90°.

Le [référentiel d’échelle de Brune](../direction-artistique/REFERENCES-VISUELLES.md#b14-proportions-et-échelle-commune) sert à comparer les personnages et les bâtiments sous les angles de jeu.

### D48. Raccourcis

**Conception** — Validé pour les raccourcis de référence. Ergonomie de 1–4 et fonction de A en discussion. **Développement** — Intégré pour les commandes principales et le menu sur E. À développer pour la personnalisation intégrale.

Conserver actuellement :

- ZQSD : déplacement.
- Souris : visée.
- Clic gauche : attaque de base.
- Clic droit : annulation de la visée.
- Maj : discrétion.
- Espace : roulade.
- F : interaction et dialogue.
- E : menu du personnage.
- M : carte.
- T : dépense des étoiles près d’une source.
- Échap : pause.

Le menu E conserve les onglets Profil, Inventaire, Arbre et Bestiaire. Supprimer à terme la touche I dédiée à l’inventaire. Les touches 1, 2, 3 et 4 restent provisoirement les raccourcis des compétences, mais leur ergonomie devra être revue. La touche A pourra recevoir une fonction spécifique ultérieurement. Aucune nouvelle attribution définitive n’est encore décidée.

L’intégralité des raccourcis doit pouvoir être personnalisée.

### D49. Manette

**Conception** — Validé pour le périmètre V1. **Développement** — Intégré à la documentation. Aucun chantier manette prévu pour la V1.

La compatibilité manette n’est pas prévue. Ne pas la développer ni la considérer comme un objectif de la V1.

## Partie E — Système de combat

Trois principes validés guident les futures décisions de combat.

| Principe | Ce que le joueur doit ressentir |
| --- | --- |
| Réactivité | Les commandes répondent rapidement et clairement. |
| Impact | Les attaques transmettent leur poids, leur vitesse et leur puissance. |
| Maîtrise | Les décisions et l’habileté du joueur lui permettent de surmonter des adversaires puissants. |

### E50. Attaques de base

**Conception** — Validé. **Développement** — Intégré pour les attaques ordinaires et les compétences équipées. Leur usage dépend du build.

Conserver les attaques ordinaires comme un élément important du combat. Certains builds, notamment Magicien ou Voleur, peuvent toutefois privilégier fortement leurs compétences. Ne pas imposer la même proportion d’attaques de base à toutes les classes.

### E51. Attaques chargées

**Conception** — Validé. **Développement** — Intégré pour la charge et ses indicateurs actuels. À développer pour la refonte des indicateurs de tirs et de sorts.

Conserver le système de charge pour l’arc (F75). Le bâton suit désormais F76. Refondre ultérieurement les indicateurs de visée des tirs immédiats, précis et puissants, ainsi que ceux des sorts.

### E52. Attaques en mouvement

**Conception** — Validé. Ralentissements provisoires. **Développement** — Intégré pour les attaques en mouvement et la charge de l’arc et du bâton.

Conserver la possibilité de combattre en se déplaçant. Les ralentissements actuels de l’arc et du bâton restent des références provisoires. F76 retire la charge du futur bâton et laisse ouvert le mouvement pendant le geste. Une immobilisation ne doit intervenir que lorsqu’elle fait partie des règles explicites d’une compétence.

### E53. Vitesse d’attaque et charge de l’arc

**Conception** — Validé pour le rythme des armes et la progression de précision de l’arc. Courbes intermédiaires de l’arc, dispersion et vitesse du projectile en discussion. **Développement** — Intégré pour la charge actuelle en deux phases. À développer pour la nouvelle relation entre tension, portée, dégâts et précision.

Conserver les différences de rythme entre les armes, puis les rééquilibrer. Pour l’arc :

- Un tir non chargé possède une portée faible.
- Un tir non chargé inflige peu de dégâts.
- Plus la corde est tendue, plus la portée augmente.
- La puissance augmente avec la charge.
- La précision progresse de 36 % à charge nulle jusqu’à 100 % à charge maximale.
- Une augmentation de la vitesse du projectile avec la tension peut être testée.

Éviter un cône initial excessivement large. La valeur de 36 % représente une précision initiale normalisée et non un angle de 36 degrés. La conversion exacte entre précision et dispersion angulaire devra être définie et testée. Les valeurs intermédiaires ne sont pas définitivement équilibrées. L’attaque de base du bâton au clic est défini en [F76](#f76-bâton-magique).

### E54. Portées

**Conception** — Validé. **Développement** — À développer pour le rééquilibrage général. Les portées actuelles servent de point de comparaison.

Rééquilibrer ultérieurement toutes les portées d’armes et de compétences. Le rendu visuel doit toujours correspondre à la portée réelle.

### E55. Dégâts

**Conception** — Validé. **Développement** — Intégré pour les types de dégâts, les défenses et les rapports élémentaires existants. À développer pour approfondir les résistances et avantages.

Conserver la distinction entre dégâts physiques, magiques et élémentaires. Développer ultérieurement les résistances et les avantages correspondants. Éviter de rendre une classe inutile face à un adversaire sans justification particulière.

### E56. Critiques

**Conception** — Validé. **Développement** — Intégré pour les critiques probabilistes et certains contres critiques explicites. Les récompenses propres aux futures parades restent à développer.

Les coups critiques reposent principalement sur les statistiques et les probabilités. Des critiques garantis peuvent récompenser certaines actions maîtrisées, comme une riposte après une bonne parade.

### E57. Recul

**Conception** — Validé. **Développement** — Intégré pour la projection, le poids et la collision dans le recul existant. L’animation reste à évaluer pour chaque impact.

Le recul doit correspondre à une projection physique animée. Tenir compte du poids des créatures et des obstacles. Ne pas téléporter les adversaires lors d’un impact.

### E58. Hitstop

**Conception** — Validé pour un essai indépendant. Adoption du micro-arrêt en discussion. **Développement** — À développer et à évaluer dans un atelier. Le gel général précédemment retiré reste écarté.

Le gel général du jeu précédemment supprimé ne doit pas être réintroduit automatiquement. Tester ultérieurement un micro-arrêt visuel localisé dans un atelier indépendant. Préserver les commandes, les déplacements et la fluidité. Conserver cette mécanique uniquement si les tests démontrent son intérêt.

### E59. Secousses de caméra

**Conception** — Validé. **Développement** — Intégré pour les secousses existantes et leur séparation du calcul de visée. À développer pour le réglage d’intensité ou de désactivation.

Réserver les effets importants aux attaques puissantes, explosions, séismes et événements majeurs. Prévoir un réglage d’intensité ou de désactivation. Ne jamais perturber la précision de la visée.

### E60. Esquive parfaite

**Conception** — Validé pour la menace réelle et la récompense privilégiée. Fenêtre et protection en discussion. **Développement** — Intégré pour la détection d’une esquive précise au moment d’un coup. À développer pour la récompense en énergie, la protection spécifique et le signal audiovisuel prévu.

Une roulade réalisée avec un timing particulièrement précis au moment d’une attaque permet d’éviter l’impact. Seule l’esquive parfaite pourra bénéficier d’une protection temporaire permettant d’éviter un coup qui aurait autrement touché le héros. Prévoir un signal visuel et sonore identifiable. La récupération d’énergie constitue la récompense privilégiée pour les premiers prototypes.

La fenêtre temporelle exacte et la protection doivent être définies par les tests. Ne pas permettre de déclencher une esquive parfaite sans menace réelle.

### E61. Parade

**Conception** — Validé pour la priorité à la parade active. Refonte des passifs en discussion. **Développement** — Intégré pour la coexistence actuelle de la commande active et des parades probabilistes. À développer pour la révision des passifs.

Privilégier les décisions et la maîtrise du joueur. Les parades automatiques aléatoires sont jugées insatisfaisantes. La nouvelle orientation consiste à privilégier la parade active et à revoir les compétences passives correspondantes. Les passifs pourront améliorer une parade réalisée par le joueur plutôt que parer automatiquement à sa place.

La refonte exacte des compétences existantes sera décidée lors des parties consacrées aux classes et aux compétences.

### E62. Parade parfaite

**Conception** — Validé pour la distinction entre classes. Détail par arme et spécialisation en discussion. **Développement** — Intégré pour la parade précise actuelle. À développer pour ses conditions de classe et d’équipement.

Réserver la parade physique et la parade parfaite aux classes appropriées. Notamment Combattant, Guerrier, Paladin, Voleur et Assassin, selon leurs armes et spécialisations. Le Magicien et l’Archer ne doivent pas disposer de la même maîtrise de la parade physique. Une parade parfaite peut ouvrir une opportunité de riposte.

### E63. Brise-garde

**Conception** — Validé. **Développement** — Intégré pour la garde, le brise-garde et les ouvertures existantes. À développer pour distinguer visuellement les quatre états dans toutes les rencontres concernées.

Certaines attaques lourdes et compétences doivent pouvoir briser les gardes. Distinguer clairement, visuellement :

- Un adversaire en garde.
- Une attaque parée.
- Une garde brisée.
- Une fenêtre de vulnérabilité.

### E64. Riposte

**Conception** — Validé. **Développement** — Intégré pour des contres du héros et des ripostes ennemies. À approfondir pour la lecture des ouvertures.

Conserver et approfondir les contre-attaques fondées sur de véritables ouvertures. Le joueur doit également pouvoir reconnaître les ripostes ennemies.

### E65. Combos

**Conception** — Validé. **Développement** — Intégré pour des enchaînements d’attaques et d’effets. À développer pour la variété des combinaisons par classe et par rencontre.

Les combos doivent être adaptés aux classes. Le Combattant peut disposer de combinaisons physiques. Le Magicien peut combiner ses sorts. Éviter qu’une combinaison optimale soit répétée pendant toute l’aventure. La variété des monstres, des résistances, des terrains, des comportements et des situations doit rendre différentes combinaisons pertinentes.

Un griffon, un golem, une meute de loups et un boss de glace ne doivent pas être combattus systématiquement de la même manière.

### E66. Attaques dans le dos

**Conception** — Validé. Attribution détaillée en discussion. **Développement** — À développer pour l’attribution par classe. La V1 possède déjà des capacités spécifiques d’attaque dans le dos.

Réserver principalement les bonus d’attaque dans le dos aux classes et spécialisations qui les justifient, notamment Voleur et Assassin. Ne pas donner systématiquement ce bonus à toutes les classes.

### E67. Effet de surprise

**Conception** — Validé pour l’abandon des bonus génériques de surprise. **Développement** — À développer pour leur retrait du calcul de dégâts. Les valeurs fixes de l’ancienne consigne et le calcul effectivement exécuté sont distingués dans la mémoire technique.

Abandonner les bonus génériques de dégâts liés à l’absence de détection. Cela concerne notamment les anciens dégâts fixes de 100 à l’arc et 140 au bâton sur une cible qui n’a pas détecté le héros. La discrétion conserve ses avantages de positionnement et de détection. La précision et la puissance des tirs chargés restent indépendantes de cette suppression.

Ne pas supprimer par erreur les compétences spécifiques d’Assassin, les attaques dans le dos ou les critiques garantis explicitement prévus par une compétence.

### E68. Interruptions

**Conception** — Validé. **Développement** — Intégré pour plusieurs interruptions explicites. À développer pour harmoniser les contrôles et prévenir les enchaînements d’immobilisations.

Distinguer les dégâts ordinaires des véritables effets de contrôle. Un coup ordinaire ne doit pas systématiquement interrompre une attaque chargée, un déplacement ou une incantation. Les étourdissements, gels, déséquilibres et autres contrôles possédant explicitement cette propriété peuvent interrompre une action. Éviter les immobilisations infinies. [G102 précise quand une interruption consomme la recharge du sort](#g102-annulation-et-interruption).

### E69. Lisibilité des attaques

**Conception** — Validé. **Développement** — Intégré pour les phases des attaques ordinaires de la V1. La lisibilité reste à vérifier par ennemi.

Chaque attaque ennemie doit présenter des phases compréhensibles de préparation, d’impact et de récupération. Privilégier la lisibilité des animations. Un adversaire peut être imprévisible dans ses choix, mais ses gestes doivent rester compréhensibles.

### E70. Invulnérabilité

**Conception** — Validé pour l’abandon de la protection systématique. Les protections propres aux compétences restent en discussion. **Développement** — À développer pour la roulade ordinaire. L’invulnérabilité actuelle reste active dans le code.

Supprimer à terme l’invulnérabilité systématique de la roulade ordinaire. Une roulade ordinaire permet d’éviter une attaque en se déplaçant réellement hors de sa trajectoire. Une esquive parfaite peut bénéficier d’une protection spécifique. Les autres compétences d’intangibilité ou d’invulnérabilité devront être réévaluées individuellement.

Éviter toute combinaison permettant de devenir continuellement intouchable.

### E71. Combat contre plusieurs adversaires

**Conception** — Validé pour le réexamen du plafond. Réglages par rencontre en discussion. **Développement** — Intégré pour le plafond actuel de deux attaquants ordinaires. À développer et tester pour la pression adaptée aux rencontres.

Réexaminer la limite actuelle de deux ennemis ordinaires attaquant simultanément. Ne pas définir immédiatement une nouvelle limite universelle. Adapter le nombre d’attaquants aux espèces, aux comportements et aux rencontres. La priorité est d’éviter des ennemis excessivement passifs.

Les adversaires doivent chercher des ouvertures, se déplacer, prendre des positions intéressantes et exercer une pression crédible. Préserver également des situations de combat réalisables.

### E72. Combats entre factions

**Conception** — En réserve pour les affrontements spontanés. Rencontres scénarisées conservées. **Développement** — À développer ultérieurement pour un éventuel système général. Les raids de village sont intégrés.

Reporter le développement d’un système général de combats spontanés entre factions. Cette idée pourra devenir pertinente lorsque le monde sera plus vaste. Ne pas supprimer les rencontres scénarisées déjà existantes, notamment les attaques de villages.

### E73. Tir ami

**Conception** — Validé pour les règles de tir ami et l’immunité actuelle des armuriers. Conséquences narratives en discussion. **Développement** — Intégré pour les coups de base et les projectiles sur les villageois et pour l’immunité des armuriers. À développer pour couvrir les sorts et attaques de zone.

Nouvelles règles officielles de conception :

- Les attaques de base du héros peuvent blesser les villageois.
- Ses projectiles peuvent les blesser.
- Ses sorts et attaques de zone peuvent également les blesser.
- Le héros ne peut pas blesser ses propres compagnons.
- Les ennemis ne peuvent pas blesser leurs propres alliés.
- Les armuriers restent immunisés et ne peuvent pas être tués pour le moment.

Les conséquences narratives, l’honneur et la réputation seront définis ultérieurement. Une autre solution concernant les armuriers pourra être envisagée plus tard.

## Partie F — Armes et équipements

### F74. Épée

**Conception** — Validé. L’ancienne règle de recul est remplacée. **Développement** — Balayage intégré. Recul des coups légers à modifier.

L’épée est l’arme polyvalente du corps à corps. Son poids, sa parade et ses attaques puissantes aident le joueur à tenir plusieurs adversaires de front. Elle est plus lente que les dagues. Réserver le recul aux attaques lourdes et aux compétences qui l’annoncent explicitement. Aujourd’hui, même une frappe légère à l’épée demande un recul de 90 unités.

### F75. Arc

**Conception** — Validé selon E51 à E54. **Développement** — Charge intégrée. Courbes de tension à rééquilibrer.

En tendant la corde, l’Archer gagne de la portée, de la puissance et de la précision, de 36 % à 100 % pour cette dernière. Un ennemi qui comble la distance doit le mettre en danger. Les portées et la conversion de la précision en dispersion restent à tester. [Charge de l’arc en E53](#e53-vitesse-dattaque-et-charge-de-larc)

### F76. Bâton magique

**Conception** — Attaque de base validée. Réglages et contraintes de mouvement en discussion. **Développement** — À développer. La V1 utilise encore la charge de l’arc.

Un clic gauche déclenche une boule magique sans charge préalable. Un intervalle obligatoire sépare deux attaques, quelle que soit la vitesse des clics. La portée, les dégâts et la cadence restent à équilibrer. Le projectile pourra prendre l’apparence de la magie maîtrisée. Réserver les lasers aux compétences particulières. Le ralentissement de l’ancienne charge cesse d’être une contrainte de conception. La liberté de mouvement pendant le geste reste à déterminer.

### F77. Dagues

**Conception** — Validé. **Développement** — Frappes rapides intégrées. Équilibrage à poursuivre.

Le Voleur et l’Assassin exploitent la mobilité, les critiques et les attaques dans le dos. Les dagues permettent de se replacer entre les coups. Face à plusieurs adversaires de front, le balayage de l’épée reste plus adapté.

### F78. Armes disponibles

**Conception** — Cinq armes validées. Autres familles en réserve. **Développement** — Les cinq armes figurent dans l’armurerie de la V1.

L’épée, l’arc, le bâton, les dagues et la lance constituent la sélection actuelle. La lance se débloque avec le Lancier (`VL1`). Marteau, hache et grande épée restent des pistes lointaines.

### F79. Boucliers et équipements défensifs

**Conception** — Orientations par classe validées. **Développement** — Parades présentes dans la V1. Spécialisations défensives à développer.

Le Combattant pare avec son arme. Le Guerrier garde une orientation offensive, avec parade et riposte. Le Paladin pourra se spécialiser dans l’épée et le bouclier physique. Le Voleur pare rapidement avec ses dagues. Le Lancier se défend avec sa lance. Le Magicien dispose de protections magiques. L’Archer se protège par la mobilité et la maîtrise des distances.

### F80. Armures

**Conception** — Orientation validée. Gestion détaillée des pièces écartée pour le moment. **Développement** — Protections de classe à approfondir.

L’armure traduit la classe et la spécialisation du héros. Écarter pour l’instant l’inventaire séparé de casques, bottes, plastrons et gants.

### F81. Accessoires

**Conception** — Orientation validée. Effets en Hardcore en discussion. **Développement** — Collier du phénix intégré. Règles Hardcore à définir.

Privilégier les objets rares qui ont une histoire et un usage identifiable. Le Collier du phénix, remis par la sorcière dans la V1, se consume lorsqu’il relève le héros. Son interaction avec la mort définitive reste ouverte. [Difficultés en A10](#a10-rejouabilité-et-difficultés)

### F82. Changement d’arme

**Conception** — Validé. Réexamen possible si le monde s’agrandit considérablement. **Développement** — Armurerie de village intégrée.

Le joueur change d’arme auprès d’un armurier. Son choix l’engage pour le combat à venir. Le changement instantané d’arme pendant l’affrontement reste écarté.

### F83. Armuriers

**Conception** — Enrichissement prévu. Évolutions visuelles possibles. **Développement** — Armuriers et immunité intégrés. Personnalisation à développer.

Donner à chaque armurier une personnalité perceptible dans ses dialogues, sa forge et ses animations. Certains pourront proposer des évolutions visuelles des armes. L’immunité des armuriers s’applique conformément à [E73](#e73-tir-ami).

### F84. Amélioration des équipements

**Conception** — Orientation validée. **Développement** — Évolutions par maîtrise à développer.

Faire évoluer l’équipement avec la maîtrise d’une classe. Écarter la gestion complexe de matériaux et de niveaux d’équipement. Une évolution esthétique peut rester purement visuelle.

### F85. Rareté

**Conception** — Orientation validée. **Développement** — Principe de sélection des futurs objets intégré à la documentation.

Réserver les objets exceptionnels à des découvertes qui justifient leur place dans le monde. Écarter le classement généralisé par rareté et la distribution aléatoire de butin.

### F86. Armes légendaires

**Conception** — Chantier reporté. Épée céleste en réserve. **Développement** — Développement différé.

L’épée céleste sort des projets actifs. Seule une réouverture explicite du sujet par le concepteur permet de la proposer à nouveau ou d’en commencer le développement.

### F87. Apparence

**Conception** — Identité humaine validée. **Développement** — Études visuelles en atelier. Équipement par spécialisation à approfondir.

Les armes, les protections et les vêtements peuvent évoluer avec la classe ou la spécialisation. Même lorsqu’il découvre ses pouvoirs, le héros conserve une apparence humaine, sans transformation divine systématique. [Évolution visuelle en C35](../direction-artistique/REFERENCES-VISUELLES.md#c35-évolution-visuelle)

## Partie G — Sorts et compétences

### G88. Organisation des sortilèges

**Conception** — Fiche de référence validée. **Développement** — Descriptions, règles, paramètres et versions répartis entre plusieurs sources. Données communes à compléter.

Chaque fiche rassemble la description du sort, son animation, ses dégâts, sa portée, sa zone d’effet, ses effets, sa recharge, ses conditions de lancement et ses interactions. Faire lire au jeu et aux ateliers les mêmes données chaque fois qu’ils décrivent le même comportement.

### G89. Visée

**Conception** — Validé. **Développement** — Maintien, relâchement et annulation intégrés. Concordance de la géométrie à vérifier par sort.

Maintenir la touche pour viser, la relâcher pour lancer et utiliser le clic droit pour annuler. L’indicateur doit montrer exactement la zone, la trajectoire ou la cible réellement affectée. Pour un essai de Prison de glace, placer un garde de chaque côté de la limite visible et vérifier lequel est atteint au relâchement. [Méthode de comparaison](../../METHODES-DEVELOPPEMENT.md#comment-savoir-si-un-sort-touche-)

### G90. Incantations

**Conception** — Augmentation retenue pour certains sorts puissants. Durées expérimentales approuvées pour essai. **Développement** — Incantations existantes. Nouveaux réglages à tester.

Distinguer la visée, l’incantation, le lancement et la récupération dans la fiche et dans l’atelier. Les valeurs de la dernière colonne sont des repères expérimentaux.

| Sort | Incantation actuelle en V1 | Incantation à essayer |
| --- | --- | --- |
| Faille spatiale (`SP`) | Instantanée | Instantanée |
| Prison de glace (`GL6`) | 0,4 s | 0,4 à 0,6 s |
| Séisme (`TE8`) | 0,5 s | 0,5 à 0,8 s |
| Météore (`MA4`) | 0,6 s | 1 à 1,5 s |
| Annihilation (`DS2`) | 1 s | 2 à 3 s |

### G91. Recharges

**Conception** — Principe validé. Plages indicatives. **Développement** — Recharges individuelles intégrées. Équilibrage à poursuivre.

Évaluer la puissance, les contraintes de lancement et l’utilité de chaque sort. Les intervalles de 3 à 8, 8 à 15, 15 à 30 et 30 à 60 secondes servent de repères pour les essais. Une compétence puissante peut garder une recharge courte si ses autres contraintes le justifient.

### G92. Emplacements

**Conception** — Quatre actifs validés. Cinquième emplacement en réserve. **Développement** — Quatre emplacements intégrés. La sélection se fait à la source. La restriction pendant un affrontement reste à vérifier.

Le joueur prépare quatre compétences actives. Il ne doit pas pouvoir modifier librement cette sélection pendant le combat. Un cinquième emplacement, éventuellement réservé à une compétence particulière, reste une piste future.

### G93. Compétences actives

**Conception** — Orientation validée. **Développement** — Utilités présentes dans la V1. Critère à appliquer à chaque nouvelle fiche.

Donner à chaque capacité un rôle identifiable en situation de jeu, qu’il s’agisse de dégâts, de défense, de contrôle, de déplacement, d’une interaction avec le décor ou de la préparation d’une combinaison. Éviter les capacités redondantes.

### G94. Compétences passives

**Conception** — Orientation validée. Vol et lévitation du mage en réserve. **Développement** — Bonus statistiques intégrés. Nouvelles interactions à étudier.

Conserver les bonus statistiques utiles et privilégier les passifs qui changent une décision de jeu, par exemple la mobilité du Voleur, la traversée d’un terrain ou la maîtrise d’un élément. Un mage pourrait un jour voler ou léviter pour échapper à certaines contraintes du sol. Cette piste est reportée.

### G95. Améliorations

**Conception** — Orientation validée. **Développement** — Des améliorations existent dans l’arbre. À approfondir par sort.

Privilégier une amélioration qui transforme les propriétés du sort ou la manière de s’en servir. L’augmentation des dégâts reste une possibilité parmi ces choix.

### G96. Exclusions

**Conception** — Validé. **Développement** — Exclusions présentes. Lisibilité des incompatibilités à vérifier dans les fiches.

Une exclusion se justifie lorsqu’elle crée un choix stratégique. Expliquer au joueur les incompatibilités avant qu’il s’engage. Préserver la possibilité de construire des parcours hybrides.

### G97. Secrets

**Conception** — Validé. **Développement** — Compétences cachées intégrées. Indices à prévoir dans le monde.

Les compétences secrètes gardent leur mystère. Les dialogues, les descriptions et les indices environnementaux doivent permettre au joueur d’en découvrir la piste.

### G98. Légendaires

**Conception** — Accomplissement validé. Conditions spéciales proposées. Boss de la Destruction en discussion. **Développement** — Prérequis actuels de l’arbre en vigueur.

Un objet caché, un lieu précis ou une victoire contre un boss pourraient conditionner l’accès à une compétence légendaire. L’idée de vaincre un boss particulier pour accéder à la Magie de destruction attend une nouvelle validation. L’arbre actuel donne à `DS1` les prérequis `MA6`, `FE10` et `FO9`.

### G99. Animations et références officielles

**Conception** — Séisme définitivement validé sur le plan artistique. Tornade et Prison de glace officielles. Nom de Faille spatiale confirmé. **Développement** — Rendus présents en atelier. Statut de Séisme à synchroniser dans le catalogue exécutable.

Pour **Séisme (`TE8`)**, conserver la **version 1 `originale`**, nom affiché « Originale ». Les plaques de sol se disjoignent et leurs flancs deviennent visibles. L’atelier utilise le dessin `fracture`. Il sert cette unique version par défaut avec `official: null`. La mise à jour de ce champ relève d’un chantier technique distinct. [Scène Séisme](../../essais/sortileges.html?scene=TE8&variante=originale) · [Dessin retenu à la révision examinée](https://github.com/corentincarratier/aldoria/blob/c48e07a74f8075c870b4aec24136f78cbb7f6f67/essais/matieres-sortileges.js#L150)

**Tornade (`AI8`)** garde la version 1 `originale`, « Entonnoir de poussière sombre ». **Prison de glace (`GL6`)** garde la version 2 `sillage`, « Glace qui fend le sol ». La référence précédemment appelée « Faille temporelle » est **Faille spatiale (`SP`)**. Son identification ne confère pas de statut officiel à une variante. Toute nouvelle proposition suit la comparaison dans l’atelier. L’équilibrage et le portage gardent leurs validations propres. [Galerie B21](../direction-artistique/REFERENCES-VISUELLES.md#b21-galerie-et-références-artistiques)

### G100. Équilibrage

**Conception** — Méthode validée. **Développement** — Centralisation partielle. Équilibrage définitif à venir.

Centraliser les paramètres et comparer les compétences en atelier sur les mêmes cibles, aux mêmes distances et dans les mêmes conditions. L’équilibrage final dépendra aussi des classes, des monstres, des prochaines règles de combat et des interactions élémentaires.

### G101. Combinaisons

**Conception** — Orientation validée. **Développement** — Synergies à approfondir.

Permettre aux sorts de se préparer ou de se renforcer mutuellement par leurs propriétés élémentaires. Un effet naturel comme le gel de l’eau doit pouvoir résulter de règles communes sans exiger un nœud d’arbre pour chaque combinaison. [Pistes H120](#h120-combinaisons-élémentaires)

### G102. Annulation et interruption

**Conception** — Règles validées. Précision de E68. **Développement** — Annulation de visée intégrée. Engagement de la recharge au début de l’incantation à développer.

Le moment décisif est l’entrée effective en incantation ou, pour un sort instantané, le lancement. Appliquer les règles suivantes à la recharge du sort visé.

- Clic droit pendant la visée → aucune recharge.
- Roulade ou ruée annulant la préparation avant le lancement, tant que l’incantation n’a pas commencé → aucune recharge.
- Cible invalide avant le lancement et avant toute incantation → aucune recharge.
- Incantation effectivement commencée → recharge engagée.
- Interruption de cette incantation par un véritable contrôle → recharge consommée normalement.
- Cible devenue invalide pendant l’incantation → recharge consommée.
- Sort déjà lancé → recharge normale.
- Coup ordinaire → aucune interruption systématique de l’incantation.

Conserver la cible choisie. Si elle devient invalide, la compétence ne se transfère pas automatiquement sur un autre adversaire. [Écarts avec la V1](../../PROJECT_MEMORY.md#armes-sorts-et-interactions-élémentaires-dans-la-v1)

## Partie H — Magie et interactions élémentaires

### H103. Feu

**Conception** — Identité offensive validée. **Développement** — Dégâts, brûlures et incendies intégrés.

Le feu inflige des dégâts, prolonge la menace par la brûlure et peut embraser le décor. La propagation donne une conséquence visible au lieu d’impact. [Incendies et matériaux en H118](#h118-propagation-du-feu)

### H104. Eau

**Conception** — Polyvalence validée. Extinction et humidification à étudier. **Développement** — Branche Eau présente. États des surfaces à développer.

L’eau peut infliger des dégâts, soigner, contrôler ou projeter les adversaires. Elle doit aussi permettre de modifier le terrain et de préparer une combinaison, par exemple en éteignant des flammes ou en humidifiant une surface.

### H105. Terre

**Conception** — Défense, dégâts et contrôle du terrain validés. Obstacles temporaires prévus. **Développement** — Branche Terre présente. Murs physiques à développer.

Un mur temporaire doit pouvoir fermer un passage. Les collisions, les projectiles et les décisions de déplacement des ennemis doivent reconnaître l’obstacle pendant sa présence et le passage libre après sa disparition.

### H106. Air

**Conception** — Mobilité et contrôle des distances validés. Interactions avec les nuages proposées. **Développement** — Branche Air présente. Interactions à étudier.

Les projections et la perturbation des ennemis permettent au mage d’air de choisir la distance. Étudier l’effet du vent sur la propagation des flammes et sur la dispersion de la brume, de la fumée ou des nuages de poison.

### H107. Glace

**Conception** — Identité de contrôle et principe de friction validés. **Développement** — Ralentissements et gel présents. Surfaces glissantes à approfondir.

Le mage de glace tient les ennemis à distance en les ralentissant ou en les immobilisant. La mobilité reste la spécialité du mage d’air. Une surface gelée peut faire glisser les acteurs qui la traversent, même lorsqu’ils ne subissent aucun dégât direct du sort.

### H108. Foudre

**Conception** — Identité validée. Conductivité à approfondir. **Développement** — Branche Foudre présente. Propagation dans l’eau à développer.

Une magie rapide et spectaculaire, qui étourdit et menace particulièrement les groupes par ses dégâts de zone et sa propagation électrique. [Premiers essais de conductivité en H116](#h116-conductivité-électrique)

### H109. Magma

**Conception** — Orientation validée. Recharges à équilibrer par sort. **Développement** — Branche Magma et lave présentes. Réglages à approfondir.

Le magma est puissant, lent et exigeant. Ses dégâts massifs, ses coulées et ses zones persistantes peuvent interdire un passage et justifier une longue recharge. La lave naturelle reste extrêmement dangereuse. Une coulée créée par un sort a une durée et des paramètres propres.

### H110. Brume

**Conception** — Orientation validée. Synergies avec l’Assassin à approfondir. **Développement** — Branche Brume présente. Comportements à approfondir.

Jouer sur les sens par l’illusion, les hallucinations et la dissimulation pour modifier les réactions adverses. Éviter l’invisibilité permanente qui permettrait d’attaquer sans réaction. Appliquer les règles de discrétion et de surprise. [D42](#d42-discrétion) · [E67](#e67-effet-de-surprise)

### H111. Temps

**Conception** — Magie exceptionnelle validée. Interactions et Hardcore en discussion. **Développement** — Branche temporelle et Retour en arrière présents en V1.

Étudier les conséquences sur les déplacements, les projectiles, les recharges, les compagnons et les phénomènes environnementaux. Le sort Retour en arrière (`TM3`) demande une décision spécifique pour le Hardcore. Faille spatiale (`SP`) relève de l’Espace.

### H112. Destruction

**Conception** — Identité de fin de jeu validée. **Développement** — Branche et Annihilation présentes. Contraintes à rééquilibrer.

Réserver à cette voie une puissance exceptionnelle avec des contraintes d’incantation et de recharge adaptées. Les autres compétences doivent conserver leur utilité en fin de jeu.

### H113. Autres magies

**Conception** — Approfondissement des voies existantes retenu. Lumière et gravité en réserve. **Développement** — Voies et compétences existantes recensées dans l’arbre.

Approfondir notamment la Nature, les Ténèbres, l’Espace et le Sang. Leur organisation dans l’arbre pourra évoluer. La Lumière, la gravité et les autres voies envisagées restent non prioritaires.

### H114. Forces et faiblesses

**Conception** — Refonte ultérieure validée. Relations à redéfinir. **Développement** — Table actuelle intégrée à la V1.

De nombreuses créatures n’auront aucun élément associé. Définir les rapports élémentaires lors du travail conjoint sur les sorts, les magies et les monstres. L’attribution d’un type à toutes les espèces est écartée. [Table actuellement exécutée](../../PROJECT_MEMORY.md#armes-sorts-et-interactions-élémentaires-dans-la-v1)

### H115. Résistances individuelles

**Conception** — Profils individuels prévus. Passifs du héros proposés. Valeurs et immunités en discussion. **Développement** — Modèle individuel à approfondir en complément de la table V1.

Une créature pourra résister à une attaque ou y être vulnérable indépendamment de son élément, y compris si elle n’en possède aucun. Étudier les passifs qui protègent le héros contre l’élément de sa spécialisation, par exemple la foudre, la glace ou le feu. Chaque éventuelle immunité devra être justifiée pour la créature ou le passif concerné.

### H116. Conductivité électrique

**Conception** — Propagation dans l’eau et protection du groupe du lanceur retenues pour les sorts du héros. Étendue en discussion. **Développement** — À développer et à tester.

Le héros et ses compagnons restent à l’abri de ses propres sorts électriques. Une électrification d’origine ennemie demeure dangereuse. Commencer par une propagation limitée dont le joueur peut voir la frontière. La distance exacte et la possibilité d’atteindre toute une rivière dans une région restent à arbitrer.

### H117. Gel de l’eau

**Conception** — Traversée temporaire validée. Eaux profondes proposées. Dégel en discussion. **Développement** — À développer sur la géométrie commune de l’eau, du courant et des traversées.

Sur la portion gelée, le joueur trouve un sol praticable, sans ralentissement aquatique ni entraînement par le courant. Le glissement de la glace s’applique. Confirmer lors de la conception des terrains si des eaux profondes normalement infranchissables deviennent traversables par le gel. Fixer ensuite la durée, les conditions de fonte et le sort d’un acteur encore sur la glace quand elle disparaît.

### H118. Propagation du feu

**Conception** — Réutilisation des incendies validée. Réactions matérielles à approfondir. **Développement** — Propagation de proche en proche entre bois intégrée. Extension à développer.

Partir des incendies existants. La propagation future dépendra des matériaux et des conditions de l’environnement. Le bois, la végétation, la pierre et l’eau doivent pouvoir réagir différemment à une même flamme.

### H119. Réactions en chaîne

**Conception** — Orientation validée. **Développement** — À approfondir au-delà de la propagation actuelle des incendies.

Relier les réactions des créatures, des sorts et des décors. Une chaîne doit pouvoir se terminer. Prévenir les boucles infinies et les propagations incontrôlables qui dégraderaient les performances.

### H120. Combinaisons élémentaires

**Conception** — Règles communes retenues. Dix pistes d’étude. Modalités ouvertes. **Développement** — Système commun à développer.

Décrire les interactions par des propriétés partagées. Les associations suivantes constituent le programme d’étude.

| Rencontre | Réaction envisagée |
| --- | --- |
| Eau et foudre | Électrification |
| Eau et glace | Gel |
| Feu et eau | Extinction ou vapeur |
| Feu et air | Propagation des flammes |
| Feu et glace | Fonte |
| Air et brume | Dispersion |
| Eau et terre | Boue |
| Glace et attaque lourde | Fracture |
| Terre et feu | Magma |
| Foudre et matériau conducteur | Propagation électrique |

### H121. Bibliothèque de matériaux et environnement

**Conception** — Structure et usages communs validés. **Développement** — Bibliothèque commune à développer selon B17.

Distinguer ce qui donne son apparence à une ressource, ses propriétés physiques et les états temporaires qui l’affectent. Prévoir l’inflammabilité, la conductivité, la friction, la solidité, la possibilité de geler et les réactions aux différents éléments. Le monde, les sorts, les collisions et les ateliers doivent consulter les mêmes données. Établir la bibliothèque avant de généraliser les interactions. [Bibliothèque visuelle en B17](../direction-artistique/REFERENCES-VISUELLES.md#b17-bibliothèque-commune-de-matériaux)

### H122. Destruction et reconstruction

**Conception** — Conséquences persistantes et reconstruction future retenues. Délai indicatif. **Développement** — Forêts brûlées persistantes. État durable des maisons et réparation à développer.

Conserver les traces qui comptent pour l’exploration, notamment une forêt brûlée ou un passage secret déjà ouvert. Les phénomènes magiques temporaires expirent normalement à la fin prévue. La destruction reste sélective et préserve les éléments indispensables à la progression.

Les villageois pourront reconstruire une maison incendiée après **environ une journée de jeu**. Prévoir des états de bâtiment, un délai mesuré dans le temps du monde et des animations de réparation. Une simulation complète du chantier est superflue. Cette durée dépend du futur cycle jour-nuit. [Cycle jour-nuit validé en O266](../monde/MONDE.md#o266--cycle-jour-nuit)

## Parties I à K — Références de conception

| Décisions | Source principale |
| --- | --- |
| I123–149 | [Bestiaire et intelligence des monstres](../entites/monstres/BESTIAIRE.md) |
| J150–165 | [Boss et arènes](../entites/boss/BOSS.md) |
| K166–180 | [Compagnons, dressage et invocations](../entites/compagnons/COMPAGNONS.md) |

## Parties O à Q — Références de conception

| Décisions | Source principale |
| --- | --- |
| O245–267 | [Monde, biomes et environnement](../monde/MONDE.md) |
| P268–280 | [Architecture et villages](../monde/lieux/ARCHITECTURE.md) |
| Q281–299 | [Histoire et univers](../narration/LORE.md) |

À la clôture de la partie AB, reprendre les renvois entre rubriques et harmoniser les statuts. Vérifier en particulier les dépendances de la partie O avec la partie N, la portée des décisions de caméra et les écarts entre les décisions validées, la V1 et les essais.

## Affichage de la V1

[Validé] Godot reste le moteur de la V1, avec pour objectif des versions téléchargeables Windows, macOS et Linux. Le joueur peut réduire le coût du dessin en gardant les zones de danger, les projectiles et les gestes de combat lisibles. Riot réserve les accents visuels aux événements qui demandent une réaction. Pour Aldoria, la réduction des particules porte donc sur la poussière de roulade. [Riot Games, La clarté dans League](https://www.leagueoflegends.com/fr-fr/news/dev/clarity-in-league/)

La carte suit la marche du héros, y compris aux passages entre régions. Les collisions et les ralentissements du terrain s’appliquent. Le HUD reste masqué et le combat suspendu.

**[Validé] Progression et carte, 28 novembre 2026.** La fin de campagne demande un build de haut niveau. Réglage initial : niveau 50 recommandé pour Gorvan, 55 pour le Dévoreur. Chaque niveau rapporte une étoile. La carte prend le premier plan et masque les commandes de combat.

> **[Validé]** indique un choix demandé ou validé par le concepteur. **[Proposition]** indique une idée en discussion, à valider par le concepteur. **[Plus tard]** indique un choix prévu.
> **27 novembre 2026 : refonte en monde ouvert.** Les entrées sur la campagne, les étapes, la préparation, la vague unique et les anciens boss (Seren, Brann, Kael) ne s'appliquent plus. Le monde, les zones et l'histoire sont dans « histoire-et-niveaux » (v14). Une contradiction réelle oppose deux règles applicables incompatibles. Une règle validée peut rester à développer. Une idée pour plus tard reste en réserve et une question ouverte demande un arbitrage.

## Le jeu
- **Monde ouvert [Validé].** Le joueur peut aller partout où le décor et les collisions le permettent. La carte (M) suit sa position sur une grille de 5 × 7 zones, complétée par les lieux secrets.
- **Combat et monde [Validé].** Le rythme mêle les différents aspects du combat. Les interactions physiques et élémentaires suivent les principes A1 et A2.
- **Zones et entrées** [Validé le 28 novembre] : le monde reste découpé en zones (pas de défilement continu), mais les entrées de chaque zone sont **beaucoup plus larges et ouvertes** pour donner l'impression d'un monde ouvert. La carte actuelle compte **5 cases de large sur 7 de haut** (35 zones principales). D46 ouvre sa refonte et son agrandissement. Détail dans « histoire-et-niveaux ».
- **Accueil** [Validé] : « Continuer la partie » ou « Nouvelle partie » (avec confirmation de perte des données), puis directement sur la carte ; tout tient dans l'écran.
- **Terrain** : les obstacles bloquent les déplacements (et les tirs, sauf l'eau).
  - **Forêt.** La V1 ralentit les acteurs au sol et favorise la discrétion. L’ancienne liste citait Charge, Éclair, Frappe dans le dos, Flèche de recul et les bonds, plongeons ou charges ennemis. Pour chaque compétence, identifier la nature du mouvement selon D45. Les anciennes consignes distinguaient les ruées et une roulade possible en forêt. D45 interdit désormais les deux et traite à part les véritables téléportations. Le réglage historique du ralentissement ordinaire est de −20 %.
  - **Passages et terrains.** Le blocage commun des ruées et des téléportations dans l’eau, la boue, les marécages et les sables mouvants décrit encore le code. D45 le remplace comme cible. Les ponts secs restent praticables.
  - **Boue, marais et sables mouvants** [Validé le 28 novembre] : une créature au sol y marche au ralenti. Le héros ne peut ni rouler avec Espace ni utiliser une ruée. Les ennemis, y compris les loups, ne peuvent ni bondir ni charger. Une roulade ou un bond en cours s’arrête au contact du terrain. Le sort Sables mouvants crée ce même terrain pendant cinq secondes, y compris sous son lanceur et sur un chemin. Les créatures en vol survolent la zone. Le ralentissement actuel du marais est de 55 % pour le héros et de 60 % pour les alliés et les ennemis. Toute future zone naturelle de sables mouvants suit cette règle.
- **Forces et faiblesses des éléments.** Les anciennes consignes retenaient le feu contre la glace et la plante, l’eau contre le feu et la foudre contre la terre. Elles proposaient aussi l’eau contre la terre, la foudre contre l’eau, la glace contre l’air et la plante, la terre contre la glace et l’air contre la plante. La table exécutée donne notamment l’avantage à la glace contre le feu. H114 reporte la définition des nouveaux rapports au travail sur les sorts et les monstres. [Table V1 et multiplicateurs](../../PROJECT_MEMORY.md#armes-sorts-et-interactions-élémentaires-dans-la-v1)
- **Le feu brûle** : brûlure de 2 s, Brûlure FE4, le héros n'est pas blessé. [Validé] **Seuls les sorts de feu** enflamment forêts et maisons. Le feu gagne les bois en contact à vitesse de marche (200) et dure 10 à 12 s ; ensuite les arbres carbonisés **restent dans la sauvegarde** et ne cachent ni ne ralentissent plus.
- **Forêt et vision** [Validé] : un ennemi à l'orée garde toute sa vue ; le héros en forêt est moins détectable. Les ennemis au fond d'un bois sont **masqués** (bestiaire compris) jusqu'au soupçon ou à la détection.
- **Brouillard** [Validé] : clair, percé par le héros proche et par les flammes, indépendant de la torche.
- **Commandes et inventaire.** Les affectations de référence figurent en D48. E regroupe les quatre onglets du personnage. Les étoiles se dépensent uniquement près d’une source. L’armurier du village assure le changement d’arme.
  - Après l’essai du déplacement au clic droit et de l’attaque sur Espace, le déplacement au clavier ZQSD est confirmé pour la V1. L’essai souris est clos.
  - F permet notamment de parler, d’interagir avec une source, un coffre ou un armurier et de faire avancer un dialogue. T ouvre la dépense des étoiles près d’une source.
  - [Hypothèse prise] La torche est permanente : on l'allume et l'éteint dans l'inventaire.
- **Esquive universelle.** La roulade courte, dirigée par le mouvement et accompagnée de poussière, reste commune aux classes. La protection systématique de 0,3 s appartient à la V1 actuelle. Pour la cible, voir D43, E60 et E70.
- **Suivi de caméra** [Proposition de cadrage dans le plan du sol, sous réserve du suivi et de la visée définis en D47] : elle suit le héros avec une légère avance vers le curseur ; des flèches au bord de l'écran montrent les ennemis qui te chassent hors champ. L'ancienne vue d'ensemble (V) et la mini-carte sont remplacées par la carte M.
- Les **sons** décrits auparavant ne sont pas dans le code actuel.

## Ennemis : peu nombreux, coriaces, imprévisibles
- **Beaucoup moins d'ennemis, durs à tuer** [Validé] : 2 à 4 ennemis par zone.
- **Jeu plus facile au début, difficulté croissante** [Validé, remplace les PV « environ 240 pour un Éteint du départ »] : chaque zone a un **niveau recommandé, affiché sur la carte** sous son nom et à l'entrée de la zone.
  - Paliers recommandés : voir [Histoire et niveaux](../monde/histoire-et-niveaux.md). Sur la carte, le niveau est vert si tu l'as atteint, orange s'il te manque 1 ou 2 niveaux, rouge au-delà.
  - **PV des ennemis** [Repères provisoires, voir I123–131] : un ennemi ordinaire a environ **100 à 110 PV**, une brute (troll) **600 à 800 PV**. [Proposition] Éteint 120, lancier et pillard 110, sorcier 95, archère 90, loup 85, chauve-souris 45, Brak 450, brute et griffon 800, golem 850 (avant le multiplicateur du mode historique Facile, ×0,85). +3 % de PV et +7 % de dégâts par niveau de zone ; dégâts de base à 60 % ; +15 % d'XP par niveau. Exemple historique en Facile : Éteint 102 PV au Bois de Saule, 135 à la Citadelle ; brute de la Plaine 781. Boss : 70 % de leurs PV et 75 % de leurs dégâts (Morwen environ 1 300 PV, Orvain environ 2 900).
- **Détection** [Validé, remplace le cône de vision] : un ennemi te repère dans une zone autour de lui, **qui n'est pas montrée au joueur** et qui dépend de l'ennemi (courte pour une brute, longue pour les loups). Trois distances :
  - normale : il te repère si tu marches normalement ;
  - discrète : plus courte, il te repère même en discrétion (Maj) ;
  - tout près : il te repère même invisible (assassin, Élixir d'ombre).
  - En forêt, la distance normale est réduite. Quand un compagnon est tué sans qu'il t'ait vu, les ennemis proches sont **alertés** et repèrent de plus loin (×1,4).
  - [Proposition] Valeurs (normale, discrète, tout près) : Éteint 260/105/45, archère 340/130/50, loup 440/210/80, brute 220/90/45, boss environ 420/200/75. Un « ? » au-dessus de la tête montre qu'il te soupçonne (environ 0,5 s avant de te repérer). Les rochers coupent la vue, sauf tout près.
- **Discrétion (Maj)** [Validé] : tu avances plus lentement (−45 %) et les ennemis te repèrent de moins loin.
- **Indicateur « caché »** [Validé] : un petit œil barré au-dessus du héros quand il est caché. [Proposition] Il s'affiche en forêt, en discrétion (Maj) et quand tu es invisible.
- **Cible et poursuite [Validé].** Dans les règles V1, un ennemi touché peut engager la poursuite ou passer en recherche si le brouillard ou l’invisibilité lui masque le héros. Pour les tirs depuis une cachette, D42 précise la recherche de l’origine du tir ou la poursuite selon la créature, la distance et les obstacles. Quand il perd le héros de vue derrière un obstacle, un ennemi doté du trait « prudent » recule s’il est sérieusement blessé. Dans les autres cas, il cherche le héros à la dernière position où il l’a vu. Si le héros devient invisible (Ombre du Voleur, Élixir d’ombre), l’ennemi cherche à l’endroit de sa disparition puis retourne à son poste.
- **Surprise générique [Remplacé par E67].** Les 100 dégâts à l’arc, 140 au bâton et les multiplicateurs de premier coup appartiennent aux anciennes consignes. La discrétion conserve ses avantages de placement et de détection.
- **Pas de schéma évident** [Validé]. [Proposition] Comment c'est fait :
  - chaque ennemi a plusieurs coups et en choisit un au hasard pondéré, en évitant de répéter le même ; il peut aussi ne rien faire ;
  - le temps de préparation de chaque coup est tiré au hasard ; les combos ont 2 à 4 coups, avec des pauses irrégulières ;
  - **feintes** : il prépare un coup, puis l'annule pour un autre ou recule ;
  - **visée** sur ta position future avec une avance variable (parfois pile sur toi, parfois là où tu vas) ;
  - il **attend parfois la fin de ton esquive** avant de frapper ;
  - il se déplace autour de toi (approche, contournement, pas de côté, recul) sans rythme fixe ;
  - la V1 limite actuellement les attaquants ordinaires simultanés à deux, hors boss. E71 prévoit le réexamen de ce plafond selon la rencontre.
  - Les coups restent lisibles dans l'animation (arme levée, arc tendu, élan, fissures au sol, ombres des rochers), sans zone rouge.
  - **Coups esquivables, même au corps à corps** [Validé : trop durs à éviter quand on n'est pas archer]. [Proposition] Préparation d'au moins 0,3 à 0,4 s pour chaque coup (0,7 s pour un coup lourd), coups des combos espacés de 0,3 à 0,55 s, riposte après une garde en 0,3 s ; un **anneau orange puis rouge** entoure l'ennemi qui prépare un coup ; l’ancienne proposition de recharge à 1 s reste un repère historique. D43 et E60 laissent ouverts les réglages de la future roulade.
- [Proposition] Les ennemis :
  - **Éteint** (épée) : coup rapide, combo, coup lourd qui étourdit, garde qui pare de face puis riposte.
  - **Lancier éteint** : garde ses distances, transperce en ligne, bondit, balaie autour de lui quand tu es trop près.
  - **Archère des brumes** : retient sa flèche plus ou moins longtemps, éventail avec parfois un trou, flèche qui ralentit, recule d'un bond.
  - **Loup cendré** (meute) : morsures, bonds ; le hurlement fait bondir toute la meute en même temps, de plusieurs côtés.
  - **Sorcier de cendre** : orbes qui tournent avant de filer droit, mines qui attendent un temps variable puis foncent, se téléporte quand tu t'approches.
  - **Brute** : coup lourd, onde de choc au sol, rocher lancé là où tu vas, charge qui te suit mais qui l'assomme si elle percute un obstacle.
  - **Ombre** : presque invisible ; réapparaît sur ton flanc ou dans ton dos (pas toujours au même endroit), écran de fumée.
  - **Chauve-souris** (grottes) : vol erratique et plongeons.
  - **Golem de cristal** : ligne de pics qui sortent du sol en se tordant vers toi.
  - **Griffon des cimes** (élite) : plongeons, griffures en série, rafale qui repousse.
- [Proposition] **Boss** (furie sous 50 % de PV : coups plus rapides et attaques en plus) :
  - **Morwen** : orbes, mines, brume qui blesse, doubles de brume (les doubles n'ont pas d'ombre).
  - **Varek** : ruées en chaîne (1 à 4), garde et riposte, épée lancée qui revient ; en furie, ses ruées laissent une trace qui frappe une seconde fois.
  - **Ignar** : marteau, onde de choc, enclumes lancées, failles de lave qui se ramifient.
  - **Vesna** : murs de glace, sol gelé, pics de glace, orbes ; accompagnée d'un griffon.
  - **Brak**, chef des pillards (élite) : grande épée, charge, coup au sol.
  - **Orvain** : pluie d'étoiles à des moments décalés, rayon qui tourne et peut changer de sens (deux rayons en furie), combos, rappel d'Éteints.

## Progression : niveaux, étoiles, villages
- **Niveaux** [Validé] : combattre donne de l'XP. **Chaque niveau gagné donne 1 étoile** (1 point d'arbre). [Proposition] XP pour passer au niveau suivant : 60 + 35 × niveau.
- **Finir une zone donne des étoiles** [Validé]. [Proposition] Zone libérée (tous ses ennemis vaincus) : +1 étoile ; zone de boss : +3.
- **Coffres cachés** [Validé] : peu nombreux ; torche, étoiles supplémentaires, plans de potions.
- Remplace les 3 étoiles par étape (terminer, plus de 50 % de PV, sans perdre de PV), qui ne s'appliquent plus.
- **Arbre et étoiles [Validé].** E ouvre partout le menu du personnage (inventaire, profil, arbre de compétences et bestiaire). Les étoiles se dépensent uniquement près d’une source. T permet d’y dépenser les étoiles à la source. Les maisons des villages restent du décor.
- **Armurier dans chaque village** [Validé le 27 novembre] : voir Combat de base, « Changer d'arme ». **Brom** au Hameau de Brune, **Hilde** à Bourg-Lanterne.
- **Défendre un village** [Validé] : à Bourg-Lanterne, des pillards attaquent les villageois. Si tous survivent, les villageois offrent une étoile.
  - [Proposition] Deux vagues (3 pillards et une archère, puis 2 pillards, une archère et Brak, le chef). Les pillards visent les villageois et ne s'en prennent au héros que s'il les frappe (la règle de poursuite s’applique alors). Les villageois fuient quand un pillard approche. Sans aide, un premier villageois tombe en une vingtaine de secondes. Récompense : +1 étoile pour la zone libérée, +1 si personne n'est tombé. Un villageois tombé ne revient pas.
  - [Hypothèse prise] Hilde, l'armurière, ne compte pas parmi les 6 villageois à protéger : les pillards l'ignorent, et on ne peut pas lui parler pendant l'attaque.

## Tir ami [Validé] et réputation [Idée pour plus tard]
- Tu peux blesser et tuer les villageois. Les effets sur la réputation restent une piste reportée, tout comme la réaction de Katniss sous le seuil de 25. Le lien entre honneur et réputation reste ouvert.
- [Idée pour plus tard] Réputation de 0 à 100, départ à 50 ; −2 par coup (au plus une fois par seconde et par villageois), −15 par villageois tué. Un villageois blessé par toi te fuit 4 s. Un villageois tué ne revient pas. Le traitement actuel des villageois couvre les attaques de base et les projectiles. E73 l’étend aux sorts et attaques de zone.
- [Validé en E73 pour le moment] Les **armuriers ne peuvent pas être blessés** (ils arrêtent le tir et protestent, sans perte de réputation) : sinon, en tuer un priverait le village de tout changement d'arme pour le reste de la partie.

## Mode test [Validé]
- Les essais Godot démarrent dans une partie modérateur qui conserve le gameplay de la V1. La nouveauté se teste avec les règles ordinaires du jeu.
- Le mode concepteur ouvre la V1 complète de préproduction depuis l’[espace concepteur](../../ateliers/). La partie de test a son propre fichier. L’accueil public propose Continuer la partie, Nouvelle partie et Réglages.
- Une création se compare d’abord dans son atelier. Après une première validation, elle peut entrer en préproduction. Seule la validation finale du concepteur autorise la promotion de cet export vers la V1 publique.
- Étoiles illimitées et bouton « Tout débloquer » dans l'arbre. [Proposition] Toutes les zones sont visibles sur la carte. Dans la pause : invincibilité, +5 niveaux, soin complet, remise à zéro des zones. Les boutons concepteur de l'arbre (secrets, +10 points) n'apparaissent plus qu'en mode test.
- En mode test aussi, les étoiles se dépensent uniquement près d’une source.
- **Pas de téléportation pour le moment** [Validé le 27 novembre, remplace « un clic sur la carte te téléporte »] : personne ne peut se téléporter d'une zone à l'autre, même en mode test ; on voyage à pied par les chemins. Les capacités de combat Frappe de l'ombre et Faille spatiale (déplacements courts dans la zone) ne sont pas concernées.

## Atelier des sortilèges

**Boule de feu (FE2) — Officiel dans l’atelier.** Le 29 novembre 2026, le concepteur retient la version 2 « Cœur doré et flammes carmin » (`carmin`). Son projectile au cœur doré, aux flammes carmin facettées et aux braises carrées devient la référence et se lance par défaut. La version 1 « Originale » est retirée du sélecteur.

**Séisme (TE8).** Le concepteur a définitivement retenu la version 1 `originale`. Le catalogue de l’atelier affiche encore cette version par défaut comme « Non validé ». [Identification du rendu et suivi de la synchronisation en G99](#g99-animations-et-références-officielles)

**Tornade (AI8) — Officiel.** Le concepteur valide explicitement l’entonnoir historique de poussière sombre et dense jusqu’au sommet (dessin `funnel` de `f7c35c4`). Il se lance par défaut. Les autres propositions sont rejetées.

**[Validé]** L’atelier sert de référence pour le geste, le projectile, l’impact, les effets au sol, les zones et le comportement de chaque sort. Une nouvelle proposition significative s’ajoute sous le sort et conserve les versions déjà essayables. Le concepteur peut en garder plusieurs en comparaison. Lui seul décide de leur validation, de leur remplacement ou de leur retrait. La référence officielle reste proposée par défaut pendant les essais ultérieurs. L’équilibrage et l’intégration dans Godot restent des décisions distinctes.

**[Validé le 28 novembre 2026]** Pour Prison de glace (`GL6`), la version 2 « Glace qui fend le sol » (`sillage`) est officielle. Les sept crêtes, le rabattement et le gel actuels sont la référence. Le concepteur a rejeté la version 1 « Pic d’origine » et l’a retirée de l’atelier.

## Dialogues [Validé]
- Des dialogues entre le héros et les villageois, et entre le héros et les boss.
- [Proposition] Fenêtre en bas de l'écran avec portrait ; F ou Espace pour continuer, Échap pour passer ; le jeu s'arrête pendant le dialogue. Les villageois se parlent avec F. Chaque boss parle à la rencontre, lance une réplique en bulle quand il entre en furie, et dit une dernière phrase en tombant. Le chef des pillards parle avant la seconde vague.

## Boss qui changent le terrain [Validé]
- Des capacités de boss qui modifient le décor : arène qui enferme le boss et le héros, murs de glace, zones qui restent environ 10 s et ralentissent.
- [Proposition] Réalisé ainsi :
  - **Varek** : *cercle du duel*, un anneau de lames qui l'enferme avec toi pendant 15 s (dès la fin de son dialogue, puis de temps en temps) ; rien n'entre ni ne sort, les tirs non plus.
  - **Vesna, la Reine de Givre** (nouvelle boss facultative du Pic des Corbeaux) : murs de glace de 10 s, placés au hasard (dans ton dos, à côté de toi, ou deux murs en couloir) ; sol gelé de 10 s qui ralentit de 45 % ; lignes de pics de glace.
  - **Morwen** : brume sur tout le marais pendant 10 s ; tu ne vois plus qu'autour de toi.
  - **Ignar** : ses failles laissent des flaques de lave pendant 8 à 11 s.
  - **Orvain** : une étoile sur deux reste fichée dans le sol 9 à 12 s et bloque le passage.

## Vie, défense et récupération
- Le héros a **trois barres** : PV, **défense** et **défense magique** (20 de base + 2,5 par point de « % de défense »).
- **Aucune régénération de base des PV**. La régénération vient du Druide, du Paladin et de l'Eau.
- [Proposition] Changements pour le monde ouvert :
  - les **barres de défense** se rechargent hors combat (aucun ennemi ne te chasse et aucun coup reçu depuis 5 s) ;
  - les **sources** des villages rendent PV, défenses et potions, et deviennent ton point de retour ; **c'est aussi le seul endroit où l'on dépense les étoiles** [Validé] ;
  - si tu tombes, tu te relèves à la dernière source ; tu gardes niveau, étoiles et objets ; les ennemis encore debout dans la zone récupèrent leurs PV ;
  - les potions se rechargent à la source (et non plus à chaque combat).

## Combat de base
- **Attaque de base au clic gauche** [Validé], plus d'attaque automatique.
  - **Charge.** La V1 actuelle fait d’abord converger le cône de visée, puis renforce le tir. La vitesse d’attaque accélère la convergence. La charge laisse actuellement 70 % de la vitesse de déplacement à l’arc et 25 % au bâton. Ces ralentissements sont provisoires (E52). La refonte de l’arc est définie en E53 et F75. Le remplacement de la charge du bâton est validé en F76.
  - **Anciens repères de réglage.** Le cône de ±32°, les temps de visée de 0,6 s (arc) ou 1,1 s (bâton), puis 0,8 s ou 1,3 s pour le tir puissant, et les coefficients de dégâts ×0,85, ×1,35 et ×2,4 étaient des propositions de comparaison. Les anciennes références de conception étaient de 550 pour l’arc et 420 pour le bâton, avec un gain maximal de 12 %. Voir E53–E54 pour les paramètres à tester et la mémoire technique pour les formules exécutées.
  - **Tir puissant.** L’arrêt au premier ennemi reste la décision historique validée sur la pénétration du tir. Le bonus fixe contre une cible qui n’a pas vu le héros est abandonné (E67).
  - **Vitesse des armes.** Les rythmes restent distincts (E53, F74–F77). Repères actuels de base en secondes entre les coups ou tirs : arc 0,25, bâton 0,7, épée 0,9 et dagues 0,25. La cadence du futur bâton au clic reste à équilibrer.
  - **Balayage de l’épée.** Le coup peut atteindre plusieurs ennemis devant le héros. F74 remplace l’ancienne consigne qui repoussait systématiquement chaque cible touchée. La V1 transmet encore un recul de 90.
  - **Attaques de base plus fortes pour toutes les armes** [Validé]. [Proposition] Épée ×2,4 par coup, dagues ×1,6 par coup. Sur la durée, les dagues font environ 40 % de dégâts en plus que l'épée, sans recul.
- **Armes principales** [Validé] : l'arc (Archer), l'épée (Combattant) et les dagues (Voleur). Si tu prends aussi de la magie, tu gardes ton arme, et chaque coup ajoute des **dégâts magiques de ton élément** en plus des dégâts physiques. [Proposition] Ces dégâts magiques valent 45 % du coup : brûlure si c'est du feu, avec les forces et faiblesses des éléments.
- **Cinq armes (F78).** Épée du Combattant, arc de l’Archer, bâton du Magicien ou du Druide, dagues du Voleur et lance du Lancier. Le bâton reste accessible dès la classe Magicien, avant l’apprentissage d’un élément. Sans élément, la référence antérieure prévoyait des dégâts moindres. Pour un Druide sans autre magie, son élément est la plante. Le fouet, les fioles comme arme et la hache de départ restent écartés. L’ancienne charge partagée avec l’arc et les propositions de dégâts du bâton (+50 à +60 %, ou +10 % sans élément, par rapport à une flèche) sont des repères historiques. F76 définit la prochaine attaque et rouvre son équilibrage.
- **Changer d'arme** [Validé le 27 novembre, remplace « maintenir A + molette », qui remplaçait la touche R] : on ne change d'arme **que chez l'armurier d'un village** (Brom au Hameau de Brune, Hilde à Bourg-Lanterne, repérés par ⚒). F près de lui ouvre l'armurerie : les cinq armes, avec « Équipée », « Prendre » ou « Pas apprise ». L’arme reste équipée ailleurs. L’ancien rappel envisagé sur A ne fixe aucune nouvelle attribution (D48).
  - [Hypothèse prise] Ta toute première arme se prend seule quand tu apprends ta première classe. Ensuite, apprendre une nouvelle classe ne change plus ton arme : un message t'envoie chez l'armurier.
- **4 emplacements** pour les capacités actives [Validé], touches 1 à 4 à titre provisoire (D48), chacune avec un temps de recharge.
- **Visée des compétences** [Validé] : maintenir la touche affiche la zone, la trajectoire ou la cible sous la souris ; **relâcher la touche lance** ; **clic droit annule** (comme dans League of Legends). [Proposition] Les compétences sans cible (renforcements, sorts autour de soi) partent tout de suite.
- **Portée des tirs du héros** [Repères antérieurs, à rééquilibrer selon E54] : attaque de base à distance 550 (au départ du prototype : 400) ; projectiles des sorts environ 1,7 fois plus loin ; sorts de zone lançables 1,45 fois plus loin.
- **Sorts canalisés.** La V1 utilise 0,7 s pour Pluie mortelle, 0,6 s pour Météore, 0,5 s pour Séisme, 0,4 s pour Prison de glace et 1 s pour Annihilation. [Incantations proposées pour les essais en G90](#g90-incantations)
- **Sacoche de potions** (Alchimiste) : 3 emplacements, 4 avec Sacoche élargie. [Validé] Deux potions secrètes, préparables seulement avec leur plan trouvé dans un coffre : [Proposition] **Élixir d'ombre** et **Tonique des étoiles**.
- Principe : surtout des **passifs** ; capacités actives rares (environ 20 % des nœuds). **Légendaires secrets** affichés « ??? ». **Compétences à exclusion** inchangées.

## Apparence des personnages et créatures

**[Validé]** La V1 adopte un style médiéval-fantastique semi-réaliste et stylisé, en vue verticale à 90°, avec une forte sensation de volume 3D. La silhouette humaine, les vêtements, les gestes et l’arme permettent de reconnaître les rôles. Les « ronds armés » sont une ancienne convention remplacée. [Charte et références B11 à B22](../direction-artistique/REFERENCES-VISUELLES.md)

- Les **non-humains ont leur vraie silhouette** (loup, troll pour la brute et le golem de cristal, griffon, oiseau pour les chauves-souris…).
- [Proposition] Le **héros** porte la cape carmin dans l’étude actuelle. Les couleurs par classe (C27) restent en discussion. Le costume sans couronne reste proposé. Il prend l'arme de sa classe principale, et une seconde s'il développe une deuxième classe.
- [Proposition] La proposition de boss à taille humaine, avec couronne, aura et barre de vie nommée, s’apprécie selon la nature de chaque boss et les proportions définies en B14.
- Les armuriers tiennent un marteau, avec ⚒ au-dessus de la tête.

## Statistiques du personnage
- PV max, régénération (Druide, Paladin, Eau) ; défense et défense magique ; dégâts de mêlée, à distance, magiques (et par élément) ; portée ; vitesse d'attaque et de déplacement ; esquive, parade, critique ; temps de recharge.

## Points de compétence
- Des points fixes (les étoiles) plutôt que de l'or. On commence à **0 point**.
- [Historique v12] **Coût selon le type** : passif, amélioration, entrée de branche ou potion = 1 ; capacité active = 2 ; compétence clé = 3 ; légendaire = 5. L'arbre complet coûte 311 points.

## Archive de l’arbre v12 (198 compétences, 311 points)
Les descriptions et coûts de cette section documentent la v12. Pour les compétences actuelles, consulter le [catalogue de la V1](../../godot/aldoria/v1/competences.js).

- **Druide** : régénération, nature, défense et défense magique. Pont vers le Paladin et le Dresseur, prolongé par l'Alchimiste.
  - **Enfant de la forêt** : en forêt, il n'est plus ralenti, régénère 2 % de ses PV par seconde et fait +15 % de dégâts.
  - **Alchimiste** : sacoche de potions (Fiole explosive, Potion de soin, Potion de mort, Potion purifiante) ; passifs Sacoche élargie, Distillation, Transmutation, Pierre philosophale. Plus les deux potions secrètes à plans (voir Combat de base).
- **Combattant** : un tronc long (Grand slash, Cri de guerre, Parade, Riposte, **Dos à la roche**), puis :
  - Paladin : tank et régénération (demande aussi un nœud de Druide). Légendaire secret : **Immortel**.
  - Guerrier : gros dégâts. Tout au bout, **Anti-magie** (aucun point en Magicien ni en Druide, qui sont ensuite bloqués).
- **Voleur** : un tronc long (dont **Ombre des bois**), puis :
  - Assassin : poison, coup fatal, ombre, vitesse. Légendaire secret : **Faille spatiale**.
  - Dresseur (demande aussi un nœud de Druide) : Loup, puis Loup alpha (côté ours, **Meute sauvage**) et Lien animal (côté oiseau tonnerre) ; voie de l'ours jusqu'à **Fenrir**, voie de l'oiseau jusqu'à **Hræsvelg**, **Dragon** (Wyverne + Incinération).
- **Archer** : **Longue vue**, **Flèche perçante**, **Pointe lestée** ; côté Puissance **Tir lourd** (pendant 8 s : +100 % de dégâts, −30 % de vitesse d'attaque) et **Tireur embusqué** ; côté Agilité vitesse, flèches multiples, **Flèche de recul** [Validé, remplace Roulade : une grosse flèche qui fait de lourds dégâts au premier ennemi et te projette en arrière ; recharge 7 s], Lecture des trajectoires.

### Magicien
- **Prison de glace [Validé]**. Sept crêtes de glace fendent le sol depuis les bords de la zone, ramènent les ennemis au centre puis les gèlent. La V1 reprend les cristaux agrandis de l’atelier.
- **Tronc** : Attaque magique, Esprit vif et Esprit affûté, Concentration, Puissance arcanique, Barrière arcanique, Éveil élémentaire.
- **4 éléments de base** :
  - Terre : Pics de roche, Sables mouvants, Séisme, **Maître des roches** ;
  - Feu : Aura de feu, Boule de feu (enflamme forêts et maisons), **Brûlure**. Un mage de feu éclaire les grottes sans torche ;
  - Eau : Source de vie, soins reçus, Vague, et **Pluie mortelle** (après Marée, coût 2 : canalise 0,7 s puis une pluie de lances d'eau tombe 3 s sur la zone visée) ;
  - Air : Maelstrom, Bourrasque, Tornade, Balle de vent, Œil du cyclone.
- **Éléments supérieurs** : **Foudre (il faut l'air ET la brume)**, Glace (de l'eau), Magma (Sol en fusion, Peau de lave, Météore, Roche ardente, Éruption, **Coulée de lave** : cône de lave qui reste 4 s au sol et brûle), Brume.
- **Tornade de feu** : lien entre Aura de feu et Maelstrom.
- **Magies secrètes** : Magie temporelle (au bout de la Glace), Magie de destruction (Incinération + Éruption + Dieu de l'orage).

## Idées et travaux reportés

- **Épée céleste [Réserve, F86].** L’idée d’une épée à portée accrue projetant une onde est archivée. Attendre que le concepteur rouvre le sujet avant de la proposer ou de la développer.
- **Design combat [À développer].** Les règles validées de résistance, de faiblesse élémentaire, de garde réussie et de brise-garde restent applicables. Leurs distinctions seront approfondies lors du travail sur le combat.

## Questions ouvertes
- **Zones cachées** [Plus tard] : où les placer sur les bords, et quels boss cachés.
- **Multijoueur** [Plus tard, piste notée le 27 novembre] : coopération à 2 joueurs en ligne (l'hôte fait tourner le monde, l'ami le rejoint), à envisager seulement quand le jeu solo sera stable ; d'ici là, le jeu en équipe passe par les compagnons (`COMP`, `makeAllies`). Pistes : pas de pause partagée (un dialogue, l'arbre ou l'armurerie ne bloquent que celui qui les ouvre), étoiles et niveaux propres à chacun, ennemis à environ +60 % de PV, sauvegarde de l'hôte inchangée. À trancher : discrétion à deux, focus permanent et adaptation du nombre d’attaquants en coopération (voir E71), cercle du duel de Varek, partage des coffres, de la réputation et du mode de difficulté (ancienne mention Facile/Difficile remplacée en A10).
- Ancienne question sur la réapparition des ennemis, tranchée pour les populations ordinaires en [I144](../entites/monstres/BESTIAIRE.md#i144--renouvellement-des-populations). La fréquence reste à équilibrer.
- Les ennemis qui te chassent doivent-ils te suivre dans la zone voisine ?
- Avec seulement deux sources (Hameau, Bourg-Lanterne), faut-il ajouter une source plus loin (par exemple la cabane de la Côte, ou près de la Caldeira) pour ne pas obliger à de longs allers-retours en fin de partie ?
- Valider ou modifier les propositions ci-dessus (sources, recharge des défenses, valeurs de détection et de charge, table des éléments, détails de l'attaque du bourg et des dialogues).
- Le feu a-t-il un élément supérieur à lui seul ? D'autres légendaires secrets (Archer, Druide…) ?

La maquette de l’arbre et les prototypes historiques du monde ouvert et de la campagne figurent dans les [archives des prototypes](../../archives/prototypes.md).

- **Tutoriel** [Validé le 27 novembre] : au début d'une nouvelle partie, une fenêtre propose « Oui, explique-moi » ou « Passer le tutoriel ». L'explication tient en quatre lignes : ZQSD pour se déplacer ; clic gauche pour attaquer ; on gagne des étoiles en montant de niveau et en trouvant des coffres ; les étoiles débloquent des compétences (T, près de la source), qu'on lance avec 1, 2, 3 et 4. Pas de tutoriel en mode test.
- **Bords des zones et ouvertures** [Validé le 27 novembre] : on ferme les bords avec des décors variés (falaises, bois épais, rivière ou mer, palissade, amas de rochers pointus), pas avec une rangée de cailloux identiques. Une route mène à chaque ouverture, sans marque au sol. Si l'ouverture est plus large que prévu, ce n'est pas grave : on passe n'importe où dans l'ouverture et on réapparaît au même niveau de l'autre côté. Exemple : au Hameau de Brune, la sortie nord fait environ 300 de large entre la falaise et le bois.

- **Bords des zones et ouvertures** [Validé le 27 novembre] : on ferme les bords avec des décors variés (falaises, bois épais, rivière ou mer avec une plage, amas de rochers pointus), pas avec une rangée de cailloux identiques, ni avec des lignes droites : chaque bord a une forme irrégulière, une plage ou une lisière s'arrondit, une falaise s'abaisse en éboulis près d'une ouverture au lieu d'être coupée net. Pas de palissade comme bord. Une route mène à chaque ouverture, sans marque au sol. Si l'ouverture est plus large que prévu, ce n'est pas grave : on passe n'importe où dans l'ouverture et on réapparaît au même niveau de l'autre côté. Exemple : au Hameau de Brune, la sortie nord fait environ 300 de large entre la falaise et le bois.


## Aldoria V2 : projet 3D distinct [Validé le 28 novembre 2026]

- La version 2D actuellement jouable reste la **V1**, prioritaire. Continuer son développement normalement, sans la convertir en 3D, sans modifier sa publication ni ses sauvegardes. La clé historique `aldoria-v2` désigne une version de format de sauvegarde 2D, pas le futur jeu 3D.
- La **V2** sera un véritable jeu 3D à la première personne, développé beaucoup plus tard. Direction proposée : fantasy médiévale stylisée, non photoréaliste, avec combats en temps réel, liberté de build, environnement interactif et exploration. Conserver les concepts, pas nécessairement leur implémentation technique.
- Roblox est une piste privilégiée pour expérimenter, Godot et un moteur web restent des options. Aucun moteur définitif, budget, publication publique ou calendrier n'est arrêté. Favoriser ressources gratuites/licences vérifiées, outils IA déjà disponibles et GitHub comme référence commune. L'utilisateur autorise l'usage de son ordinateur pour Roblox Studio, pas pour modifier la V1.
- [Proposition] La sélection du 28 novembre (réactions élémentaires eau/feu/glace/foudre, combat technique et IA, HUD, arbre et builds, exploration, météo, villages et réputation, quêtes, profil/carte/bestiaire, équipement, compagnons, art/audio, rejouabilité, coopération, paramètres et outils concepteur) constitue un catalogue de pistes à préciser individuellement, pas un ordre de réalisation ni une validation de leurs paramètres.
- [Validé] Une petite expérience de test 3D indépendante est autorisée : Hameau de Brune simplifié, forêt, rivière, première personne, combat, sort de feu et interactions élémentaires, premiers ennemis et HUD. Aucun effet sur le code, la publication ou la progression de la V1. La V2 complète reste reportée.

### Accessibilité matérielle d’Aldoria 3D

**Conception** — Validé par le concepteur le 30 novembre 2026. L’accessibilité matérielle est une priorité de développement de la V2 et l’Acer du concepteur est la machine de référence. **Développement** — Priorité consignée, configuration de l’exemplaire et performances à vérifier.

Évaluer le coût des choix de rendu et de simulation au fil du développement pour que le joueur puisse explorer, lire les actions des personnages et réagir en combat avec une cadence régulière sur cette machine.

| Résolution de rendu | Qualité graphique | Cible provisoire sur l’Acer |
| --- | --- | --- |
| 1280 × 720 (720p) | Faible | 60 FPS |
| 1600 × 900 | Faible à moyenne | 30–60 FPS |
| 1920 × 1200 | Moyenne | 30 FPS |

Ces cibles sont indicatives, à vérifier en jeu et à réévaluer à partir des mesures. Leur atteinte dépendra du contenu et des réglages testés. [Vérification du matériel et protocole de mesure](../../PROJECT_MEMORY.md#mesures-de-performance-daldoria-3d)

## Atelier des monstres et profils de référence

**[Validé]** Dans l’atelier, le Lancier éteint reprend son apparence V1. Il combat à la pointe et offre son flanc pendant le Double estoc. Ses deux frappes partagent un axe fixe, avec 0,30 s entre elles et 0,70 s de récupération. La case « Exploiter une ouverture » reconnaît aussi une frappe de mêlée engagée que le monstre vient de voir.

**[Validé]** Le Bastion est un profil expérimental de l’atelier. Il tient l’arrière, garde son bouclier levé et riposte au coup reçu. Le joueur peut le blesser pendant son geste. La garde se referme à l’impact du marteau.

**[Validé]** La feinte et l’appel de renforts sont attribuables séparément à chaque monstre dans l’atelier.

**[Validé]** Le loup, le troll et l’archer servent de profils de travail. L’apparence, les comportements, les capacités et le répertoire d’attaques se règlent séparément. Les fiches créées en modérateur restent des essais jusqu’à leur intégration explicite dans le monde.

**[Proposition]** À Brune, comparer deux loups puis trois : celui de front occupe la cible, les autres cherchent ses flancs et les survivants redistribuent les rôles. Comparer ensuite un troll et un archer près du pont du Gué. Les choix observés et leurs causes se consultent en pause. La version actuelle de l’atelier limite à deux les ennemis ordinaires qui attaquent simultanément. La cible pour les rencontres futures est définie en E71. Les seuils, répertoires et pondérations des profils restent expérimentaux.

## Dialogues et interactions avec les PNJ

Pour l’essai Godot, une interaction ordinaire commence avec F. Aaron et son interlocuteur se tournent l’un vers l’autre. Les réponses s’affichent dans la bulle d’Aaron avant la réaction du PNJ. Les commandes volontaires sont neutralisées pendant cette interaction et la simulation continue. Une agression peut interrompre la conversation. Les exercices de Brom rendent les commandes au joueur après l’instruction.

L’essai utilise la santé, les victoires et les morts attribuées au joueur comme conditions narratives. Les réponses de Katniss conservent le parcours B4, C4, D1, E3, F2, G1. L’alliance secrète de la Sorcière reste cachée au joueur jusqu’à son arrivée éventuelle au château. Les suites proposées, les conditions secrètes locales, le délai de 90 secondes pour la patience du village et les valeurs de combat des alliées sont des paramètres d’essai. La potion est la potion de soin V1, appliquée immédiatement à 40 % des PV de base.

Jon Ingold et Joseph Humfrey ont rendu les rencontres urbaines facultatives dans *80 Days*, après avoir observé que l’équipe passait les scènes imposées. L’essai conserve cette liberté pour les conversations de village et réserve l’initiative du PNJ à la rencontre de Katniss. [Retour de développement d’inkle](https://www.gamedeveloper.com/business/postmortem-inkle-s-i-80-days-i-)
