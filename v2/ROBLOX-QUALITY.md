# Aldoria Roblox — protocole multi-agents et qualité

Validé par le concepteur le 10 décembre 2026 pour la méthode de travail. Ne valide aucun choix artistique, moteur définitif, publication ou achat. Prototype privé distinct de Godot. Ne pas importer les anciens modèles 3D. Complète les skills Roblox existants (PR #208) sans les dupliquer.

## Organisation
Le coordinateur (Codex) lit AGENTS.md, le contexte de conception, les branches et PR ouvertes. Il découpe chaque tâche en livrables et attribue des responsabilités. Utiliser de vrais sous-agents dans des contextes séparés si le client les expose ; vérifier leur disponibilité avant de promettre une délégation. Sinon exécuter des passes distinctes, signaler explicitement l'absence de revue indépendante et ne pas simuler des agents. Aucun agent ne publie, n'achète, ne fusionne ni ne change une décision validée de sa propre initiative.

| Rôle | Mission | Livrable |
| --- | --- | --- |
| Coordinateur | périmètre, dépendances, intégration | plan, arbitrages, diff |
| Chercheur | références de première main et observation de jeux | sources datées, principes et limites |
| Directeur artistique | silhouette, proportions, palette, composition | variantes comparables |
| Animateur | rigs, poses, rythme, appuis, transitions | captures et séquences |
| Gameplay / Luau | combat, IA, réseau, architecture | code et tests |
| QA / performance | scénarios reproductibles, mesures, régressions | résultats bruts |
| Critique indépendant | examiner le résultat sans participer à sa création | défauts classés, verdict et corrections demandées |

Activer seulement les rôles utiles ; pour une création majeure, séparer au minimum auteur et critique. Chaque agent reçoit le même brief, les références validées, les fichiers autorisés et ses critères. Les agents d'analyse travaillent en lecture seule ; les auteurs ont des périmètres non chevauchants ou des worktrees distincts. Un seul opérateur modifie le lieu Studio à la fois. Le coordinateur intègre après revue. Pas de secrets, de comptes externes ni d'assets sans licence vérifiée.

## Cycle obligatoire
1. Définir l'action joueur et les conditions de réussite avant de coder.
2. Étudier des références ciblées, dont au moins une source de première main pour la conception. Distinguer vidéo, documentation et jeu réellement joué. Ne pas automatiser un jeu tiers contre ses règles.
3. Pour une création artistique majeure, proposer 2–3 variantes originales, même caméra, même éclairage, même échelle ; conserver les variantes jusqu'à validation. Ne pas multiplier les variantes pour un simple correctif.
4. Implémenter une tranche jouable isolée, avec état de départ sauvegardé.
5. Jouer dans Studio si accessible ; examiner console, captures et vidéo à vitesse réelle et ralentie pour les animations. Tester notamment anticipation/contact/récupération, appuis, intersections, synchronisation hitbox et transitions.
6. Remettre les preuves au critique, idéalement sans justification de l'auteur pour limiter le biais. Il évalue les critères et indique les défauts bloquants, majeurs ou mineurs.
7. Corriger, rejouer les mêmes scénarios et conserver les résultats avant/après. Répéter tant que les défauts majeurs sont corrigibles dans le périmètre ; si bloqué, livrer comme brouillon avec limites, pas comme terminé.
8. Présenter les variantes et preuves au concepteur ; aucune promotion publique sans validation explicite.

## Grille de qualité
Noter chaque axe pertinent de 0 à 4 (0 absent, 1 insuffisant, 2 fonctionnel mais fragile, 3 solide, 4 excellent étayé). N/A avec justification. Seuil expérimental : chaque axe pertinent >=3, aucun défaut bloquant/majeur ouvert. Les scores ne remplacent pas les preuves.
- Identité visuelle Roblox originale, cohérence avec Aldoria, silhouette lisible et proportions cohérentes.
- Animation : appuis, poids, anticipation, contact, récupération, transitions, absence de clipping gênant.
- Combat : réactivité, lisibilité, synchronisation dégâts, parade juste/hors fenêtre, contrôle joueur.
- Environnement : échelle, circulation, collisions, composition depuis caméra joueur.
- Technique : absence d'erreurs bloquantes, autorité serveur, robustesse et régression.
- Performance : mesures comparables avant/après, matériel et réglages précisés ; cible Acer selon mémoire technique, jamais de FPS inventé.
- Expérience : objectif compréhensible, feedback, envie de poursuivre ; tests humains privés volontaires si disponibles, aucune affirmation sans test.

## Régressions et apprentissage
Pour chaque modification concernée, vérifier lancement, déplacement/caméra, attaque/parade/esquive, loup et obstacles, collisions, interface, sauvegarde isolée et multijoueur si applicable. Tester cas normal, limite et erreur ; noter non exécuté si inaccessible. Aucun changement de sauvegarde V1.
Tenir un journal par tâche : identifiant, commit, contexte, reproduction, symptôme, cause vérifiée ou hypothèse, correction, preuve du retest, règle réutilisable. Ne promouvoir une technique dans la bibliothèque que si vérifiée ; référencer source et licence. Conserver les captures/vidéos dans un emplacement autorisé, lier depuis le rapport.
Tests humains : préparer un parcours sans guider le joueur, demander observations sur compréhension et plaisir, recueillir consentement et retours anonymisés ; aucun recrutement ni publication sans accord.

## Rapport de livraison
Brief ; agents réellement utilisés et limites ; références ; variantes ; diff ; tableau scénario / attendu / observé / preuve / statut ; mesures ; critique et corrections ; défauts restants ; décision attendue. Statuts : vérifié / échoué / non exécuté. Une revue documentaire n'est pas un test Studio.
