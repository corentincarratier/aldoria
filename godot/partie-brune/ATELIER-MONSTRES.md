# Atelier des monstres de Brune

Depuis le répertoire des essais, ouvrir la version 4. Le bouton **+** ajoute un loup. Choisir un profil de départ recharge ses statistiques V1. Changer seulement son apparence conserve la fiche. Modifier les attaques ou les comportements, puis lancer la rencontre. Avec Échap, rouvrir l’atelier pour examiner les choix, reprendre le combat ou relancer avec de nouveaux paramètres. Le pas à pas avance la simulation de 1/30 s. Les changements de fiche s’appliquent à la prochaine relance.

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

- `node godot/partie-brune/verifier-decisions.cjs` exerce le changement d’habitude, l’expiration et la taille de la mémoire, les rôles collectifs et deux transitions successives.
- `node godot/partie-brune/verifier-monstres.cjs` exerce l’export Web avec Playwright. Le parcours crée, duplique et supprime des monstres, change l’apparence, recharge une rencontre, refuse un JSON invalide, joue le groupe, vérifie la phase et consulte les décisions en pause.
- Le même parcours lance six formations, dont un loup contre l’arc puis contre la mêlée, deux et trois loups, deux archers et un troll avec un archer. Il contrôle les événements observés, l’invisibilité et le plafond de deux attaques. Les coûts affichés mesurent les pas de simulation hors rendu.
- Les essais de terrain chargent la cour, son rocher, la forêt, l’incendie, la rivière, le pont, le marais, le sable et la brume. Ils vérifient le chargement, les acteurs et l’avancement. L’efficacité tactique à long terme, la lisibilité de chaque combinaison visuelle et les performances sur mobile demandent une revue jouée.

Pour la lisibilité, l’équipe de Riot donne davantage de poids visuel et sonore aux actions qui appellent une réponse rapide. Dans Brune, une transition de phase ouvre une vulnérabilité, annoncée par un son et une indication au-dessus de l’acteur. Les explications détaillées sont accessibles en modérateur. [Riot Games, Clarity in League](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/)

Le loup dispose aussi des griffades, le troll d’un coup repoussant et l’archer de tirs rapide et chargé. Les trois nouvelles actions partagent une description utilisée pour la sélection, l’annonce visuelle et la résolution du coup. Leur puissance, leur portée et leur récupération sont réglables par fiche. Les combinaisons d’une arme humanoïde et d’une silhouette animale utilisent l’animation de cette silhouette. L’atelier fournit des profils expérimentaux. L’équilibrage final et l’intégration de nouveaux monstres dans les régions restent des décisions de conception séparées.
