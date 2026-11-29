# Travailler sur Aldoria

La publication conserve le jeu Godot, l’atelier des sorts en modérateur et les versions numérotées de la cour de Brune. Ajouter chaque nouvelle variante jouable au répertoire `essais/index.html` avec le numéro suivant.

Ces consignes s’appliquent à Claude et à ChatGPT. Le dépôt GitHub `corentincarratier/aldoria` contient la version de référence du jeu. GitHub Pages publie `main`. La version officielle jouable est le projet Godot `godot/aldoria/`. Pour une modification du jeu officiel, vérifie son export Web depuis la racine du site.

## Commencer une tâche

1. Vérifie `git status`, récupère les dernières branches avec `git fetch origin` et regarde les demandes de fusion ouvertes. Si l’une couvre déjà ta tâche, consulte son diff avant de continuer.
2. Pars de `origin/main` dans une branche dédiée, par exemple `claude/personnage` ou `codex/inventaire`. Chaque session simultanée utilise son propre dossier. Sur un même ordinateur, `git worktree add -b codex/inventaire ../aldoria-inventaire origin/main` en crée un sans déplacer le travail de l’autre session. Sur GitHub, crée la branche depuis le dernier commit de `main`.
3. Lis la rubrique pertinente de [la mémoire technique](PROJECT_MEMORY.md), les dernières entrées de [l’historique](CHANGELOG.md) et le [sommaire du code](CLAUDE.md#sommaire-aldoria). Une conversation ou une ancienne copie HTML peut décrire une autre version du jeu.

## Concevoir en développeur de jeux vidéo

Pour ChatGPT comme pour Claude, pars de ce que vit le joueur. Avant de proposer ou de modifier une animation, un combat, une mécanique, un décor, un son, une interface, une quête ou un pan de l’histoire, précise ce que le joueur doit pouvoir percevoir, décider ou faire dans une scène d’Aldoria. Appuie-toi sur les choix déjà validés pour le monde, les commandes et la direction artistique.

Pour chaque demande de conception ou de refonte, cherche et lis un texte de première main où la personne qui a créé un jeu explique comment elle a résolu un problème comparable. Commence par les [méthodes de développeurs](METHODES-DEVELOPPEMENT.md) et cherche d’autres écrits lorsque le sujet le demande. Dans la proposition ou le compte rendu, cite le texte utile, explique le choix de son auteur et dis ce que tu en retiens pour Aldoria. Inspire-toi de sa démarche en créant des personnages, des scènes et des ressources propres au jeu.

Avant de développer une nouveauté, relis les prochaines étapes validées qui touchent au même système. Identifie ce qu’elles devront partager et vérifie que le choix actuel leur laisse cette possibilité. Par exemple, pour un futur passage de glace sur une rivière, conserve une géométrie commune à l’eau visible, au courant et aux traversées. Consigne les dépendances utiles avec la décision concernée et garde les idées en discussion à leur statut actuel.

Pour un avis, décris une situation de jeu qui départagerait les options. Pour une réalisation, essaie la modification dans cette situation, à l’échelle et à la vitesse du jeu. Observe l’action du joueur et sa conséquence, ajuste ce qui se lit ou se joue mal et indique ce que tu as effectivement vérifié.

## Retrouver ou enregistrer une décision

Pour les règles, l’interface, le combat et les pistes à explorer, consulte [les décisions de conception](decisions-conception.md). Pour le monde, le récit et la progression, consulte [l’histoire et les niveaux](histoire-et-niveaux.md). Garde les statuts du document et classe chaque décision dans la rubrique concernée. Une demande d’avis reste une discussion. « On garde ça » valide la décision. « Fais-le » demande sa mise en œuvre et sa vérification.

Les versions de référence partagées sont sur GitHub. Si une conversation Claude a déjà modifié sa copie, compare les deux versions, puis reporte uniquement les passages concernés sur ta branche. Une fois la fusion faite, utilise le document de `main` pour actualiser la copie du projet Claude si tu y as accès. Si d’autres entrées y ont changé entre-temps, intègre-les avant de la remplacer.

## Continuité et validation des créations

Pour toute tâche, pars de [l’identité et des six piliers d’Aldoria](decisions-conception.md#partie-a--identité-et-ambition-du-jeu). Pour la V1, applique la [charte artistique B11 à B22](REFERENCES-VISUELLES.md). La vue de référence est verticale à 90°. Le nouveau héros guide les proportions et les animations. Consulte les références et leurs variantes avant de choisir une apparence.

Avant de créer une ressource ou d’écrire un système, cherche dans le dépôt les ressources, composants, fonctions et mécaniques qui répondent déjà au besoin. Réutilise-les ou adapte-les. Si une création est nécessaire, pars des références validées et applique les [règles de création et de comparaison](REFERENCES-VISUELLES.md#b22-charte-de-création-comparaison-et-validation).

Compare les variantes dans l’atelier, à l’échelle du jeu, puis en situation représentative. Conserve les variantes en discussion et demande l’autorisation avant de remplacer une création validée. La première validation du concepteur ouvre la préproduction. Sa validation finale autorise la publication du paquet testé selon la procédure ci-dessous. Consigne séparément le statut de conception et l’état réel du développement.

## Concevoir et valider un sort dans l’atelier

Pour Codex, ChatGPT et Claude, l’atelier des sortilèges est la référence de conception. Avant de retoucher un sort ou une compétence, retrouver sa fiche et sa version officielle éventuelle dans le catalogue de l’atelier.

1. Conserver le rendu et le comportement de chaque version existante. Pour toute nouvelle proposition significative, ajouter une variante au même sort avec un identifiant permanent, le prochain numéro inédit et un nom descriptif. Une correction technique peut se faire dans la version concernée.
2. Rendre les versions sélectionnables sous le sort. Les rejouer dans la même situation et vérifier également la version de départ. Garder toutes les propositions encore en discussion.
3. Attendre la décision explicite du concepteur. En cas de validation, inscrire la variante retenue comme référence officielle et comme choix par défaut. Retirer les variantes rejetées ou remplacées. En cas de simple rejet, conserver le statut des survivantes. Garder les numéros attribués et vérifier les dépendances avant de supprimer une ressource.
4. Consigner la décision dans les documents de référence. L’équilibrage et le portage dans le jeu principal font chacun l’objet d’une demande spécifique.

Le format du catalogue est décrit dans la [mémoire technique](PROJECT_MEMORY.md#variantes-de-latelier-des-sortilèges). Les décisions du concepteur figurent dans les [décisions de conception](decisions-conception.md#atelier-des-sortilèges).

## Modifier et publier

- Limite le diff aux fonctions et aux fichiers de ta tâche. Préserve les modifications locales d’autrui et les sauvegardes du joueur. Pour un travail en cours à partager, ouvre une demande de fusion en brouillon et indique les fonctions concernées.
- Avant la fusion, récupère à nouveau `origin/main`. Compare les changements arrivés depuis le départ avec `git diff HEAD...origin/main`, puis intègre-les sur ta branche avec `git merge origin/main`. Sur GitHub, compare les deux branches et actualise la branche de travail si la base a avancé. Relis aussi les nouvelles décisions dans les fichiers de contexte concernés.
- Si les deux tâches touchent la même fonction, combine leurs intentions et vérifie les deux comportements, même si Git fusionne le texte automatiquement. Si les décisions sont incompatibles, garde les deux versions sur leurs branches et demande quel comportement retenir.
- Vérifie le diff destiné à `main` et le parcours concerné. Mets à jour `PROJECT_MEMORY.md` pour une décision technique durable et `CHANGELOG.md` pour un changement visible en jeu. Dans la demande de fusion, résume le changement et le test effectué.
- Envoie uniquement ta branche. Intègre la demande de fusion quand le résultat est vérifié. Si GitHub signale un conflit ou si `main` a avancé sur le même sujet, actualise la branche et reprends la vérification. N’envoie jamais directement sur `main`, ne force jamais un envoi et ne remplace jamais `aldoria.html` par une copie ancienne.

## De l’atelier à la V1 publique

Comparer les variantes dans l’atelier concerné. Après la première validation, figer l’export du jeu complet en préproduction. La promotion du paquet testé vers le canal public exige la validation finale du concepteur, la vérification de la reprise d’une ancienne partie et une demande de fusion dédiée. Pour une refonte de l’accueil, présenter les captures avant la fusion. [Procédure et manifestes](PROJECT_MEMORY.md#figer-et-promouvoir-un-export)

## Versions test

Construis les nouvelles versions test jouables dans Godot sur le gameplay partagé d’Aldoria V1 et publie leur export Web sous `essais/`. Le joueur doit pouvoir essayer la nouveauté avec les commandes, le combat, la progression, les menus et les déplacements entre régions de la V1. Un atelier de poses peut rester accessible en complément.

Toute nouvelle version test jouable doit proposer le mode modérateur par défaut dès son entrée principale, avec les outils de test et une sauvegarde distincte de la partie normale.
