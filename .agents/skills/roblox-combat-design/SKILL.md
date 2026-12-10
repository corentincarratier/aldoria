---
name: roblox-combat-design
description: "Concevoir et tester les combats Roblox : épée, combos, parade, esquive, hitboxes, réactivité, feedback et autorité serveur."
---

# roblox-combat-design

Lire AGENTS.md, jeu/fondements/decisions-conception.md D37–E73 et METHODES-DEVELOPPEMENT.md. Les commandes et la caméra Roblox sont des variantes à valider.
Définir l'expérience joueur et les états idle, anticipation, attaque active, récupération, garde/parade, esquive et interruption. Définir les fenêtres en temps mesuré et non en nombre de frames. Prévoir buffer d'entrée limité, priorités et règles d'annulation explicites. Synchroniser impacts et sons aux marqueurs d'animation ; vérifier en vitesse normale.
Serveur : valider distance, direction, état, cooldown et cadence des RemoteEvents ; ne jamais accepter les dégâts calculés par le client. Utiliser raycasts ou overlap queries filtrées, dédupliquer chaque cible par coup. Visualiser les hitboxes en mode test ; exclure les alliés si prévu. Client : feedback réactif sans autorité sur les dégâts.
Tester contre cible immobile puis loup : touche à portée, rate hors portée, parade bien/mal timée, enchaînement, interruption, spam, mort/réapparition. Faire un test à deux clients et sous latence si accessible. Enregistrer résultats et vidéos/captures ; corriger avant livraison. Ne pas modifier le gameplay V1.
Méthode : poses clés de Dead Cells, buffer de Celeste, clarté de League (METHODES-DEVELOPPEMENT.md). Docs : https://create.roblox.com/docs/scripting/security/server-side-detection et https://create.roblox.com/docs/studio/testing-modes
