# Travailler sur Aldoria

## Routage obligatoire — deux structures (11 décembre 2026)

Le concepteur valide deux environnements indépendants : `godot/` (V1 existante, avec ses exports et ateliers historiques) et `roblox/` (nouvelle exploration privée). Les documents `jeu/` restent le contexte commun de l'univers ; les choix visuels et techniques Godot ne sont pas automatiquement des exigences Roblox. Pour Roblox, lire d'abord [roblox/AGENTS.md](roblox/AGENTS.md) : ses règles remplacent les consignes spécifiques Godot ci-dessous, notamment moteur, modèles, caméra, ateliers, exports et publication. Les règles communes de branches, préservation des travaux, validation et honnêteté des tests restent applicables. Pour Godot, lire [godot/AGENTS.md](godot/AGENTS.md) et conserver toutes les règles historiques ci-dessous. Ne jamais modifier les deux moteurs pour une tâche qui ne concerne qu'un seul.

La publication conserve le jeu Godot, l’atelier des sorts en modérateur et les versions numérotées de la cour de Brune. Ajouter chaque nouvelle variante jouable au répertoire `essais/index.html` avec le numéro suivant.

Ce fichier réunit les consignes communes à ChatGPT, à Codex et aux développeurs humains. Le dépôt GitHub [corentincarratier/aldoria](https://github.com/corentincarratier/aldoria) est l’unique référence commune pour le code, les ressources et les décisions de conception. GitHub Pages publie `main`. La version officielle jouable est le projet Godot `godot/aldoria/`. Pour une modification du jeu officiel, vérifie son export Web depuis la racine du site.

Quand le concepteur demande Godot, lance directement la scène jouable du projet ou de la maquette en cours dans le moteur Godot, comme pour un test. Mets la fenêtre de jeu au premier plan et laisse-la ouverte. Prépare une archive uniquement si le concepteur demande explicitement un fichier ou un téléchargement.

## Rôles et validation

- Le concepteur définit la vision d’Aldoria, valide les décisions de conception, choisit les variantes artistiques, arbitre les propositions contradictoires et autorise la publication finale.
- ChatGPT participe à la conception, analyse et critique les idées, propose des améliorations et prépare les consignes de développement. Il peut aussi intervenir sur le plan technique selon le contexte et les outils disponibles.
- Codex développe les fonctionnalités, modifie le code et les ressources, réalise les tests techniques, recherche et corrige les bugs et tient les documents de référence à jour en suivant les décisions validées.
- Les développeurs humains peuvent prendre part à chacune de ces activités. Ces rôles se complètent. Toute proposition reste en discussion jusqu’à sa validation explicite par le concepteur.

## Commencer une tâche

1. Vérifie `git status`, récupère les dernières branches avec `git fetch origin` et regarde les demandes de fusion ouvertes. Si l’une couvre déjà ta tâche, consulte son diff avant de continuer.
2. Pars de `origin/main` dans une branche dédiée, par exemple `codex/inventaire`. Chaque session simultanée utilise son propre dossier. Sur un même ordinateur, `git worktree add -b codex/inventaire ../aldoria-inventaire origin/main` en crée un sans déplacer le travail de l’autre session. Sur GitHub, crée la branche depuis le dernier commit de `main`.
3. Lis la rubrique pertinente de [la mémoire technique](PROJECT_MEMORY.md), les dernières entrées de [l’historique](CHANGELOG.md) et le [sommaire du code Godot](PROJECT_MEMORY.md#sommaire-du-code-godot). Repère la fonction, la scène ou le sélecteur concerné et lis son contexte. Une conversation ou une ancienne copie HTML peut décrire une autre version du jeu.

## Concevoir en développeur de jeux vidéo

Pars de ce que vit le joueur. Avant de proposer ou de modifier une animation, un combat, une mécanique, un décor, un son, une interface, une quête ou un pan de l’histoire, précise ce que le joueur doit pouvoir percevoir, décider ou faire dans une scène d’Aldoria. Appuie-toi sur les choix déjà validés pour le monde, les commandes et la direction artistique.

Pour chaque demande de conception ou de refonte, cherche et lis un texte de première main où la personne qui a créé un jeu explique comment elle a résolu un problème comparable. Commence par les [méthodes de développeurs](METHODES-DEVELOPPEMENT.md) et cherche d’autres écrits lorsque le sujet le demande. Dans la proposition ou le compte rendu, cite le texte utile, explique le choix de son auteur et dis ce que tu en retiens pour Aldoria. Inspire-toi de sa démarche en créant des personnages, des scènes et des ressources propres au jeu.

Avant de développer une nouveauté, relis les prochaines étapes validées qui touchent au même système. Identifie ce qu’elles devront partager et vérifie que le choix actuel leur laisse cette possibilité. Par exemple, pour un futur passage de glace sur une rivière, conserve une géométrie commune à l’eau visible, au courant et aux traversées. Consigne les dépendances utiles avec la décision concernée et garde les idées en discussion à leur statut actuel.

Pour un avis, décris une situation de jeu qui départagerait les options. Pour une réalisation, essaie la modification dans cette situation, à l’échelle et à la vitesse du jeu. Observe l’action du joueur et sa conséquence, ajuste ce qui se lit ou se joue mal et indique ce que tu as effectivement vérifié.

Pour le héros et ses animations, consulte les [décisions C23 à C36](jeu/direction-artistique/REFERENCES-VISUELLES.md#partie-c--personnage-principal). Pour un déplacement ou un combat, vérifie les [règles D37 à E73](jeu/fondements/decisions-conception.md#suite-de-la-révision-générale). Évalue les choix de combat selon leur réactivité, l’impact perceptible des actions et la maîtrise qu’ils donnent au joueur.

## Retrouver ou enregistrer une décision

Pour les règles, l’interface, le combat et les pistes à explorer, consulte [les décisions de conception](jeu/fondements/decisions-conception.md). Pour les niveaux, les étoiles, l’arbre et les spécialisations, consulte [Progression — L181–205](jeu/progression/PROGRESSION.md). Pour les modes, les résurrections et les paramètres, consulte [Équilibrage — M206–224](jeu/progression/recompenses-et-equilibrage/EQUILIBRAGE.md). Pour la carte, les transitions, les biomes, le cycle jour-nuit et la météo, consulte [Monde — N225–267](jeu/monde/MONDE.md). Pour les bâtiments et les villages, consulte [Architecture — P268–280](jeu/monde/lieux/ARCHITECTURE.md). Pour le récit principal et l’univers, consulte [Histoire et univers — Q281–299](jeu/narration/LORE.md). Le détail des itinéraires, des rencontres et de la progression se trouve dans [l’histoire et les niveaux](jeu/monde/histoire-et-niveaux.md). Garde les statuts du document et classe chaque décision dans la rubrique concernée. Une demande d’avis reste une discussion. « On garde ça » valide la décision. « Fais-le » demande sa mise en œuvre et sa vérification.

Pour une demande d’avis, donne ta recommandation et attends la décision du concepteur avant de modifier les fichiers. Lorsqu’il valide un choix, inscris-le sur ta branche dans le document correspondant, puis vérifie sa présence sur `main` après fusion. Si tu ne peux pas l’enregistrer sur GitHub, indique ce qui reste à reporter.

Pour les monstres et leur IA, consulter le [bestiaire](jeu/entites/monstres/BESTIAIRE.md). Pour le dressage et les invocations, consulter les [compagnons](jeu/entites/compagnons/COMPAGNONS.md). Pour toute création de boss, appliquer la [règle permanente J159 de conception et de test avec son arène](jeu/entites/boss/BOSS.md#j159--concevoir-et-tester-le-boss-avec-son-arène).

Réutiliser les systèmes existants lorsqu’ils permettent d’atteindre la qualité visée. Si leurs limites justifient une refonte importante, documenter ces limites, comparer la refonte à l’existant et vérifier le résultat avant intégration.

## Continuité et validation des créations

Pour toute tâche, pars de [l’identité et des six piliers d’Aldoria](jeu/fondements/decisions-conception.md#partie-a--identité-et-ambition-du-jeu). Pour la V1, applique la [charte artistique B11 à B22](jeu/direction-artistique/REFERENCES-VISUELLES.md). Pour la V1 cible, applique la [caméra perspective à la troisième personne en vue d’épaule](jeu/fondements/decisions-conception.md#d47-caméra). Vérifie le déplacement, la visée et la visibilité de Carmine après rotation, à hauteur de personnage et près des décors. Garde les anciennes vues orthographiques pour les essais historiques. Consulte [D48](jeu/fondements/decisions-conception.md#d48-raccourcis) avant de modifier l’annulation des sorts. Carmine fixe la direction artistique, les proportions et les animations. Consulte les références et leurs variantes avant de choisir une apparence.

Avant de créer une ressource ou d’écrire un système, cherche dans le dépôt les ressources, composants, fonctions et mécaniques qui répondent déjà au besoin. Réutilise-les ou adapte-les. Si une création est nécessaire, pars des références validées et applique les [règles de création et de comparaison](jeu/direction-artistique/REFERENCES-VISUELLES.md#b22-charte-de-création-comparaison-et-validation).

Compare les variantes dans l’atelier, à l’échelle du jeu, puis en situation représentative. Conserve les variantes en discussion et demande l’autorisation avant de remplacer une création validée. La première validation du concepteur ouvre la préproduction. Sa validation finale autorise la publication du paquet testé selon la procédure ci-dessous. Consigne séparément le statut de conception et l’état réel du développement.

## Concevoir et valider un sort dans l’atelier

L’atelier des sortilèges est la référence de conception. Avant de retoucher un sort ou une compétence, retrouver sa fiche et sa version officielle éventuelle dans le catalogue de l’atelier.

1. Conserver le rendu et le comportement de chaque version existante. Pour toute nouvelle proposition significative, ajouter une variante au même sort avec un identifiant permanent, le prochain numéro inédit et un nom descriptif. Une correction technique peut se faire dans la version concernée.
2. Rendre les versions sélectionnables sous le sort. Les rejouer dans la même situation et vérifier également la version de départ. Garder toutes les propositions encore en discussion.
3. Attendre la décision explicite du concepteur. En cas de validation, inscrire la variante retenue comme référence officielle et comme choix par défaut. Retirer les variantes rejetées ou remplacées. En cas de simple rejet, conserver le statut des survivantes. Garder les numéros attribués et vérifier les dépendances avant de supprimer une ressource.
4. Consigner la décision dans les documents de référence. L’équilibrage et le portage dans le jeu principal font chacun l’objet d’une demande spécifique.

Le format du catalogue est décrit dans la [mémoire technique](PROJECT_MEMORY.md#variantes-de-latelier-des-sortilèges). Les décisions du concepteur figurent dans les [décisions de conception](jeu/fondements/decisions-conception.md#atelier-des-sortilèges).

## Modifier et publier

- Pour les retouches de mobilier et de décor, publie d’abord la version validée dans l’atelier en ligne et vérifie son affichage public avant de publier la mise à jour de la maquette Godot jouable.
- Limite le diff aux fonctions et aux fichiers de ta tâche. Préserve les modifications locales d’autrui, les commandes, l’interface et les sauvegardes du joueur, sauf changement expressément demandé. Place les nouvelles ressources visuelles partagées dans `assets/` et justifie tout ajout de dépendance. Pour un travail en cours à partager, ouvre une demande de fusion en brouillon et indique les fonctions concernées.
- Avant la fusion, récupère à nouveau `origin/main`. Compare les changements arrivés depuis le départ avec `git diff HEAD...origin/main`, puis intègre-les sur ta branche avec `git merge origin/main`. Sur GitHub, compare les deux branches et actualise la branche de travail si la base a avancé. Relis aussi les nouvelles décisions dans les fichiers de contexte concernés.
- Si les deux tâches touchent la même fonction, combine leurs intentions et vérifie les deux comportements, même si Git fusionne le texte automatiquement. Si les décisions sont incompatibles, garde les deux versions sur leurs branches et demande quel comportement retenir.
- Vérifie le diff destiné à `main`. Pour un parcours Web modifié, rejoue-le avec Playwright. Pour du texte seul, vérifie le contenu, les liens et les repères concernés. Mets à jour `PROJECT_MEMORY.md` pour une décision technique durable et `CHANGELOG.md` pour un changement visible en jeu. Résume le changement et le test effectué dans la demande de fusion, puis fournis son lien au concepteur. La livraison passe par GitHub, sans manipulation de patch par le joueur.
- Envoie uniquement ta branche. Intègre la demande de fusion quand le résultat est vérifié. Si GitHub signale un conflit ou si `main` a avancé sur le même sujet, actualise la branche et reprends la vérification. N’envoie jamais directement sur `main`, ne force jamais un envoi et ne remplace jamais `aldoria.html` par une copie ancienne.

## De l’atelier à la V1 publique

Comparer les variantes dans l’atelier concerné. Après la première validation, figer l’export du jeu complet en préproduction. La promotion du paquet testé vers le canal public exige la validation finale du concepteur, la vérification de la reprise d’une ancienne partie et une demande de fusion dédiée. Pour une refonte de l’accueil, présenter les captures avant la fusion. [Procédure et manifestes](PROJECT_MEMORY.md#figer-et-promouvoir-un-export)

## Versions test

Construis les nouvelles versions test jouables dans Godot sur le gameplay partagé d’Aldoria V1 et publie leur export Web sous `essais/`. Le joueur doit pouvoir essayer la nouveauté avec les commandes, le combat, la progression, les menus et les déplacements entre régions de la V1. Un atelier de poses peut rester accessible en complément.

Toute nouvelle version test jouable doit proposer le mode modérateur par défaut dès son entrée principale, avec les outils de test et une sauvegarde distincte de la partie normale.

## Prototype Roblox distinct

Pour toute tâche Roblox, appliquer [le protocole multi-agents et qualité](v2/ROBLOX-QUALITY.md) en complément des consignes communes. Les règles de publication Godot ne s'appliquent pas à ce prototype privé : préserver intégralement la V1, ne pas réutiliser ses anciens modèles 3D, vérifier les outils réellement accessibles et garder la validation du concepteur. Utiliser les skills Roblox disponibles sans duplication.
