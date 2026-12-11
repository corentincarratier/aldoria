---
name: roblox-creature-design-ai
description: "Concevoir et tester des créatures Roblox, notamment loups : anatomie, rig, locomotion quadrupède, IA, télégraphie, attaques et comportement."
---

# roblox-creature-design-ai

Lire AGENTS.md, jeu/entites/monstres/BESTIAIRE.md et B15. Créer un modèle original Roblox ; commencer par silhouette et anatomie du loup, articulations et appuis, sans vieux modèles Aldoria. Vérifier de face, profil, arrière, puis à distance du joueur.
Construire rig quadrupède adapté, idle, marche/trot/course, alerte, anticipation, morsure, récupération, réaction et mort. Vérifier synchronisation des pattes, déplacement effectif, absence de glisse, orientation tête/tronc et appuis ; marqueur de contact lié à la fenêtre de dégâts.
IA serveur : patrouille, détection avec distance et visibilité, poursuite, attaque, récupération, désengagement. Recalcul de chemin limité, raycast, gestion des obstacles, stuck recovery et retour au territoire ; éviter boucles de pathfinding chaque frame. Dégâts serveur validés, cooldown, pas de coup sans signal lisible. Tester hors portée, derrière obstacle, en mouvement, parade, mort et plusieurs loups. Enregistrer vidéo et traces d'état ; corriger les défauts.
Pour un boss, lire J159 et tester avec son arène. Docs : https://create.roblox.com/docs/characters/pathfinding et https://create.roblox.com/docs/animation
