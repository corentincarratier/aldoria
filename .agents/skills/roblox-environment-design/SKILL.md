---
name: roblox-environment-design
description: "Créer et évaluer des environnements Roblox : maisons, forge, village de Brune, végétation, terrain, lumière, composition et collisions."
---

# roblox-environment-design

Lire AGENTS.md, jeu/monde/lieux/ARCHITECTURE.md, REFERENCES-VISUELLES.md B14–B17 et MONDE.md selon la zone. Conserver les intentions de Brune, mais ne pas réutiliser les anciens modèles 3D. Proportions Godot comme comparaison, pas conversion aveugle en studs.
Construire une petite scène test avec une maison, une porte utilisable, un chemin et quelques arbres. Définir échelle à partir du rig réel ; comparer deux ou trois silhouettes de toiture/façade, palette, matériau et éclairage. Utiliser Terrain et pièces/meshes adaptés ; éviter empilement de primitives sans intention, textures répétitives, raccords abrupts et accessoires sans fonction.
Tester traversée, rotation caméra, visibilité de l’entrée, collision avec murs et mobilier, pont, pente, vue de loin et de près. Capturer depuis la caméra de jeu en éclairage stable puis varier si nécessaire. Vérifier budget de géométrie, collisions simples, réutilisation modulaire et performances.
Ne pas créer de collection d'assets tant que le concepteur ne le demande pas. Les assets tiers nécessitent provenance et droits vérifiés, inspection des scripts et dépendances avant insertion ; aucun achat ni publication non autorisés.
Sources : raccords de terrain de Factorio et contraste de Dead Cells, METHODES-DEVELOPPEMENT.md. Docs : https://create.roblox.com/docs/parts et https://create.roblox.com/docs/environment/terrain
