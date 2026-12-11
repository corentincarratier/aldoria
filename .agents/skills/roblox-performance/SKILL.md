---
name: roblox-performance
description: "Mesurer et améliorer les performances Roblox : FPS, mémoire, rendu, physique, réseau, scripts et compatibilité mobile/PC faible."
---

# roblox-performance

Lire AGENTS.md et PROJECT_MEMORY.md. Le PC modeste reste un cas de test important. Fixer un profil matériel et résolution documentés ; ne pas promettre un FPS sans mesure.
Mesurer avant/après dans la même scène et trajet : FPS/temps de frame, mémoire, compte d'instances, activité script/physique et réseau selon outils disponibles. Utiliser Performance Stats, MicroProfiler, Script Performance et émulateur d'appareils lorsque accessibles. L'émulateur ne garantit pas les performances sur un téléphone réel.
Réduire travail par frame, déconnecter événements, limiter pathfinding/raycasts, utiliser collisions simples, maillages et matériaux réutilisés, StreamingEnabled si justifié, pooling des VFX si mesuré utile. Éviter les RemoteEvents trop fréquents et vérifier l'autorité serveur. Conserver lisibilité et cohérence visuelle ; comparer les images à qualité égale avant d'optimiser.
Scénarios : entrée village, combat avec loup, combo/parade, plusieurs ennemis, changement de zone et test multiclient. Noter matériel, paramètres, durée de mesure, avant/après et régressions ; vérifier absence d'erreurs. Si inaccessible, distinguer hypothèses et mesures à faire.
Docs : https://create.roblox.com/docs/performance-optimization et https://create.roblox.com/docs/studio/microprofiler
