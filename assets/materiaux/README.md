# Matériaux d’Aldoria · Études V1

Le [catalogue](catalogue.json) est la source des fiches de l’[atelier](../../essais/materiaux/). L’identifiant du matériau reste stable. Une révision ajoute une entrée numérotée dans `versions` et un nouveau fichier de texture. Une validation explicite s’applique à une seule version. Les trois études V1 et le sentier V2 portent le statut « Non validé ».

Chaque version décrit son **apparence** et son emprise en unités du studio carmin. Les champs **propriétés physiques** et **états temporaires** appartiennent au matériau et sont encore vides. Cette séparation suit [H121](../../decisions-conception.md#h121-bibliothèque-de-matériaux-et-environnement) et laisse au monde et aux sorts des identifiants communs lorsqu’ils exploiteront ces données.

## Refaire un rendu

Avec Python 3 et les paquets NumPy, SciPy et Pillow, lancer depuis le dépôt `python3 assets/materiaux/sources/generer.py`. Utiliser les mêmes graines pour retoucher la composition V1 et changer le suffixe de sortie pour une nouvelle version. Le script reconstruit les couleurs, les hauteurs et le masque avant de calculer l’ombre locale et la lumière diffuse de nord-ouest. Les scènes utilisent une projection verticale à 90°.

- **Sentier de terre.** Une bande compacte atténue le grain et le relief. Les nuances et les bords suivent des champs de bruit à plusieurs échelles. Les cailloux émergent du champ de hauteur. Les champs sont périodiques sur la longueur.
- **Sentier V2.** La bande plus lisse, légèrement en creux et plus claire, a moins de cailloux. Les deux rives varient indépendamment et concentrent les mottes. L’emprise et le raccord longitudinal sont les mêmes qu’en V1.
- **Boue des sentiers.** La recette reprend les grains, les cailloux et la lumière du sentier. L’eau trouble occupe des creux irréguliers et le masque alpha délimite la zone détrempée de l’essai jouable.
- **Route pavée.** Des cellules de Voronoï déformées donnent à chaque pierre un contour, un biseau, une pente et une teinte. Des empreintes irrégulières creusent certains pavés. La distribution des centres et le relief se raccordent dans le sens de la route.
- **Pan de toiture.** Les tuiles sont profilées et composées de l’égout vers le haut du pan. Les ombres courtes et le bord inférieur épaissi font lire le recouvrement. Le pan est une pièce isolée.

Les textures WebP RGBA sont exportées sans perte à quatre texels par unité de jeu. Elles sont utilisables comme sprites 2D ou comme surfaces répétées pour les sols. L’éclairage est précalculé dans les aperçus. Les champs de hauteur et les couleurs restent disponibles dans la recette pour un futur export de cartes séparées. Les deux sols ne se répètent que sur un axe. La répétition du même module révèle le rythme de son contour sur une longue distance. Les raccords latéraux ou les virages demanderont des pièces distinctes après validation.

## Références et lecture à l’échelle du jeu

Le [studio carmin](../../essais/heros-carmin/) fournit le corps, le costume et l’échelle du repère affiché. Le rendu d’essai reprend sa projection verticale, son traitement mat et ses petites ombres d’appui. La poussière dense de [Tornade AI8 V1](../../essais/sortileges.html?scene=AI8&variante=originale) guide les nuances de terre. Les flancs disjoints de [Séisme TE8 V1](../../essais/sortileges.html?scene=TE8&variante=originale) et les facettes irrégulières de [Pics de roche TE3](../../essais/sortileges.html?scene=TE3&variante=originale) guident les joints et les volumes minéraux. Les variations du héros et de la pierre ont servi au même travail sur les tuiles.

Les crêtes de [Prison de glace GL6 V2](../../essais/sortileges.html?scene=GL6&variante=sillage) éclairent le traitement futur des arêtes cristallines. La profondeur violette de [Faille spatiale SP](../../essais/sortileges.html?scene=SP&variante=originale) reste une référence pour les matières magiques. Le croissant d’eau de l’[atelier historique](../../essais/sortileges.html?scene=EA3&variante=originale) se trouve sous `EA3`, où il porte le nom de Vague. Le catalogue actuel de compétences associe `EW1` à Vague et `EA3` à Lame aqueuse. La lèvre claire et le revers sombre du croissant servent de repères pour l’eau, dont le rendu exact reste à confirmer.

Gwenaël Massé étage les décors extérieurs de *Dead Cells* avec des couleurs voisines et utilise le contraste pour détacher le danger. Riot Games réserve les signaux les plus forts à ce qui demande une réaction immédiate. À l’échelle du jeu, les grains et la patine des études passent au second plan. Testez la lecture des appuis et de la silhouette carmin sur les deux sols, puis masquez le héros pour comparer les joints et les bords. [Gwenaël Massé sur les décors de Dead Cells](https://www.gamedeveloper.com/production/art-design-deep-dive-giving-back-colors-to-cryptic-worlds-in-i-dead-cells-i-) · [Riot Games sur la clarté dans League](https://www.leagueoflegends.com/fr-fr/news/dev/clarity-in-league/)

L’atelier utilise un repère nominal de 1 pixel CSS par unité au zoom ×1. Le studio carmin ajuste également son échelle écran à la fenêtre. L’essai Web montre des ressources 2D statiques. Leur comportement dans une scène Godot reste à éprouver lors d’une future intégration.
