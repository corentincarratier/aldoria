# Atelier des monstres de Brune

Depuis le répertoire des essais, ouvrir la version 4. Le bouton **+** ajoute un loup. Choisir un profil de départ recharge ses statistiques V1. Changer seulement son apparence conserve la fiche. Modifier les attaques ou les comportements, puis lancer la rencontre. Avec Échap, rouvrir l’atelier pour examiner les choix, reprendre le combat ou relancer avec de nouveaux paramètres. Le pas à pas avance la simulation de 1/30 s. Les changements de fiche s’appliquent à la prochaine relance. Cocher **Commencer hors combat** pour observer le guet, la patrouille ou l’errance avant la détection du joueur. Une fiche fournie à une rencontre V1 peut utiliser ces routines et les transitions sans ouvrir l’éditeur.

## Duel du Lancier éteint

[Ouvrir le duel du lancier](https://corentincarratier.github.io/aldoria/essais/godot-brune/?monstres=1&profil=lancier) prépare le Combattant à l’épée. Le même profil est disponible sous **Profil de départ → Lancier éteint**. Il reprend les 210 PV, les 14 dégâts, la vitesse et la distance préférée de 110 à 170 unités du lancier V1. La fiche lui donne 5 % d’armure. Elle coche Défensif, Exploiter une ouverture, Garder ses distances et Observer les répétitions. L’Estoc a une fréquence ×2. Le Coup repoussant a une puissance ×0,7 et une recharge ×1,5.

Le Double estoc peut être équipé par d’autres fiches dans la bibliothèque. Les deux pointes partent sur l’axe annoncé à 0,30 s d’intervalle. Après la seconde, la récupération dure 0,70 s. Le joueur peut quitter le couloir à pied puis frapper de côté. L’équipe de Riot fait coïncider l’annonce au sol avec la zone touchée pour rendre l’esquive compréhensible. Le contour de Brune utilise ici la longueur et la largeur de la frappe. [Riot Games, Clarity in League](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/)

Le test navigateur `verifier-lancier.cjs` lance d’abord la fiche complète. Pour comparer précisément les trajectoires, il équipe ensuite le Double estoc seul. De face, les deux pointes touchent. De flanc, le combattant évite les deux et place un coup d’épée pendant la récupération. Dans un autre duel, un estoc réservé aux ouvertures répond à une frappe dans le vide uniquement quand « Exploiter une ouverture » est cochée. Une cible étourdie conserve son statut d’ouverture.

## Duel du Bastion

[Ouvrir le duel à l’épée](https://corentincarratier.github.io/aldoria/essais/godot-brune/?monstres=1&profil=bastion) ou sélectionner **Profil de départ → Bastion**. En groupe, il tient son poste derrière la première ligne. Approcher et frapper le grand bouclier. Il transmet 5 % des dégâts d’un coup ordinaire. Après 0,25 s d’appui, le Bastion écarte le bouclier pour armer son marteau. Son torse reste découvert pendant 0,85 s. Un coup d’épée ordinaire pendant ce geste le blesse et le laisse terminer sa riposte. La garde revient dès l’impact, même quand le marteau manque sa cible.

Dans l’export de Brune, le combattant a placé une deuxième frappe 0,90 s après la première, avec un impact du marteau à 1,10 s. Une frappe ordinaire a infligé environ 1,64 PV en garde et 32,84 PV pendant le geste dans ce duel. Après une roulade, un coup donné au tout premier pas de simulation suivant l’impact a de nouveau infligé 1,64 PV. Le test automatisé `node godot/partie-brune/verifier-bastion.cjs` reproduit ces deux cas et vérifie aussi le calme du Bastion avant la provocation. Les techniques de brise-garde de la V1 restent applicables.

Thomas Vasseur décrit comment il ajuste les poses clés d’une arme dans *Dead Cells* pour rendre le geste lisible à la vitesse du jeu. Sur le Bastion, on lit le début de l’ouverture au déplacement latéral du bouclier et sa fin au passage du marteau devant lui. Les deux pièces suivent la même horloge que la résolution des coups. [Thomas Vasseur, animation de Dead Cells](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-)

### Mesurer la fluidité du duel

Avec le profil Élevé, le banc `node godot/partie-brune/mesurer-bastion.cjs` lance un vrai duel de Brune, laisse le combattant au repos, puis maintient l’attaque à portée du bouclier pendant 7,2 secondes. Il rapporte la cadence du monde, le 95ᵉ percentile et l’intervalle maximal entre deux dessins. Les intervalles où le Bastion et le joueur reçoivent un coup sont aussi mesurés séparément. L’option `--logiciel` reproduit le parcours sur SwiftShader.

Sur un premier passage dans Chrome à 1000 × 720, l’export initial du Bastion donnait 30 FPS au repos et 27 en combat, avec une image de 361 ms. Sur le même parcours corrigé, on a relevé 60 FPS au repos et en combat, avec un maximum de 28 ms. Les chiffres varient avec la machine, le navigateur et son moteur de rendu. Dans *Factorio*, Kovarex décrit les à-coups que peut masquer un temps de calcul moyen satisfaisant. À Brune, la mesure conserve donc aussi le pire intervalle au moment précis où le bouclier s’ouvre. [Kovarex, The smooth FPS](https://www.factorio.com/blog/post/fff-70)

## Essayer la feinte et les renforts

- **Feinte.** Dans *Comportements → Combat*, coche **Feinte** sur un archer et équipe un tir. Observe l’armement, le retrait marqué « Feinte », puis la préparation du tir suivant. Le faux départ ne produit aucun projectile ni dégât. Le joueur peut garder sa parade ou son esquive pour la véritable attaque.
- **Appel de renforts.** Coche **Appel de renforts** sur un loup, ajoute un troll et lance la rencontre. Si le terrain s’y prête, le troll commence en retrait. Le loup annonce « Appel… ». Un coup qui l’interrompt pendant cette préparation coupe le signal. Sinon, l’allié répond « En renfort », rejoint à pied l’endroit d’où provenait le signal et cherche le joueur avec sa propre perception.
- Un appel peut mobiliser un seul allié vivant et disponible parmi les créatures déjà présentes. Les solitaires, les passifs et les boss gardent leur rôle. Les attaques qui suivent utilisent le plafond V1. Depuis la pause, *Observer les décisions* indique le nom de l’allié appelé ou la dernière feinte.

Pour cette première version, la feinte a six secondes de recharge. L’appel se prépare en 0,85 seconde, porte à 720 unités et se recharge en douze secondes. L’équipe de *League of Legends* adapte l’importance de ses signaux à la réaction attendue du joueur. À Brune, la rupture de la feinte se lit dans le retrait du geste. L’appel qui peut amener un deuxième adversaire dispose en plus d’un signal sonore. [Riot Games, Clarity in League](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/)

## Répartition des responsabilités

| Responsabilité | Entrée utilisée en jeu |
|---|---|
| Perception | `sees`, `los`, `hearNearby` et `perceiveCombat`. Les coups, tirs, esquives, soins par potion et sorts sont émis par les actions effectivement exécutées. |
| Mémoire | Chaque acteur conserve sa dernière position connue et au plus douze événements datés. Les habitudes expirent après cinq secondes. |
| Décision | `MonsterAI.decide` évalue les modules actifs au prochain changement de pas. `pickMove` contrôle les candidats, leur portée, la ligne de vue et leur recharge. |
| Navigation | `footwork` combine le pas, la formation et les contraintes de terrain. `enemyWalk` réutilise les collisions V1 et mémorise les détours, avec un maximum de 384 cellules examinées par recherche. |
| Exécution | `startAct`, `runAct` et `goAct` conservent les annonces, impacts, interruptions et récupérations. Un échec de charge au contact d’un obstacle peut laisser une ouverture. |
| Groupe | Le front et les flancs sont attribués parmi les chasseurs actifs. Les attaques individuelles et les bonds demandés par un hurlement partagent le plafond V1. |
| Phases | Une fiche peut activer une transition de PV et quatre transitions supplémentaires. Elles s’enchaînent dans l’ordre et attendent la fin de l’action. L’ouverture réutilise `stagger`. |
| Configuration | Les fiches JSON version 1 sont validées à l’import et au lancement. Un import rejeté laisse la rencontre en place. Les fiches ne modifient ni ET ni la ressource d’équilibrage. |

## Vérifications

- `node godot/partie-brune/verifier-feinte-renforts.cjs` sélectionne les deux modules dans l’atelier et joue les essais dans la cour exportée. Il contrôle la fausse préparation, le tir réel suivant, la marche du renfort vers la source de l’appel, son entrée en combat et un appel interrompu.

- `node godot/partie-brune/verifier-decisions.cjs` exerce le changement d’habitude, l’expiration et la taille de la mémoire, les rôles collectifs et deux transitions successives.
- `node godot/partie-brune/verifier-monstres.cjs` exerce l’export Web avec Playwright. Le parcours crée, duplique et supprime des monstres, change l’apparence, recharge une rencontre, refuse un JSON invalide, joue le groupe, vérifie la phase et consulte les décisions en pause.
- Le même parcours lance six formations, dont un loup contre l’arc puis contre la mêlée, deux et trois loups, deux archers et un troll avec un archer. Il contrôle les événements observés, l’invisibilité et le plafond de deux attaques. Les coûts affichés mesurent les pas de simulation hors rendu.
- Les essais de terrain chargent la cour, son rocher, la forêt, l’incendie, la rivière, le pont, le marais, le sable et la brume. Ils vérifient le chargement, les acteurs et l’avancement. L’efficacité tactique à long terme, la lisibilité de chaque combinaison visuelle et les performances sur mobile demandent une revue jouée.

Pour la lisibilité, l’équipe de Riot donne davantage de poids visuel et sonore aux actions qui appellent une réponse rapide. Dans Brune, une transition de phase ouvre une vulnérabilité, annoncée par un son et une indication au-dessus de l’acteur. Les explications détaillées sont accessibles en modérateur. [Riot Games, Clarity in League](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/)

Le loup dispose aussi des griffades, le troll d’un coup repoussant et l’archer de tirs rapide et chargé. Les trois nouvelles actions partagent une description utilisée pour la sélection, l’annonce visuelle et la résolution du coup. Leur puissance, leur portée et leur récupération sont réglables par fiche. Les combinaisons d’une arme humanoïde et d’une silhouette animale utilisent l’animation de cette silhouette. L’atelier fournit des profils expérimentaux. L’équilibrage final et l’intégration de nouveaux monstres dans les régions restent des décisions de conception séparées.

### Résultats de la revue sur l’export Web

Dans Chrome, un profil mixte a choisi la mêlée après les tirs répétés et le tir après les frappes d’épée. Le même sort a été observé deux fois. Après disparition silencieuse du joueur, la recherche a conservé la dernière position visible. Au contact du rocher de Brune, le troll a été sonné, puis sa navigation a trouvé un détour sans pénétrer dans le rocher. Dans un groupe de deux, la première mort a déclenché une phase de l’allié survivant ; la victoire a été attribuée après le second décès. Une fiche a également été chargée dans une rencontre du jeu hors atelier, où la perte d’un allié de sa faction a déclenché sa seconde phase.

Les vérifications locales ont couvert le paquet Web, les contrôles Chrome, le jeu natif macOS, les trois préréglages graphiques, les 38 régions et les 35 capacités du parcours de non-régression. Le contrôle F5 de l’éditeur Web a réussi dans le workflow Linux. Dans le navigateur local, le moteur de l’éditeur a signalé `ERR_CANT_CREATE` lors de ce contrôle. Ces essais ne mesurent pas la fluidité sur un téléphone physique.
