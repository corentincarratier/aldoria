# Cour de Brune — Bibliothèque graphique

L’étude se lance depuis l’Atelier graphique ou le catalogue des versions test. Carmine commence à l’épée. Les boutons Épée et Arc sélectionnent l’arme et les emplacements 1 et 2 proposent Séisme et Tornade. Le menu Pause donne accès aux outils de modération habituels.

## Ressources de la cour

Les nouvelles matières et les décors se trouvent dans [assets/brune-carmine](../../assets/brune-carmine/). Le masque de la route et des sentiers est dans `traces.webp`. Le compositeur place les deux bâtiments et la source sur les emprises de la cour historique. La scène et le scénario de Brune continuent de fournir les obstacles, la position des gardes et les passages. Les calques de la cour peuvent être recomposés indépendamment de ces données.

Les images ont été produites avec ImageGen intégré. La planche des matières demandait une herbe courte, des pavés calcaires usés, de la terre tassée et de la maçonnerie, vus à la verticale. La planche de décor prenait les deux références du concepteur comme inspiration pour les tuiles épaisses, les égouts de toit en bois, la pierre claire et les accents ambrés. Elle demandait des sprites originaux à 90° pour une maison à tuiles bleues, une halle en terre cuite, une source ronde et un groupe de feuillage bas. Le compositeur répartit le feuillage, oriente le pavage autour de la source et ajoute des ondulations à l’eau.

## Export de l’étude

Installer Pillow et NumPy, puis utiliser Godot 4.4.1 et son modèle Web sans fils d’exécution.

```sh
GODOT=/chemin/vers/godot python3 essais/brune-carmine/construire.py
```

L’option `--graphismes` permet de fournir un dossier de WebP de remplacement portant les mêmes noms. Les textures de régions sous `sols/`, les planches d’acteurs et de décor dans `v1/planches.json` et les planches de gardes et de cristaux sous `art/` sont également remplaçables. Conserver les repères et les cases d’atlas des ressources d’origine. Le script réalise exclusivement le paquet de cette étude.

Le test navigateur `verifier.cjs` utilise le module Playwright. Servir la racine du dépôt par HTTP et passer l’adresse de cette racine en argument. Définir `WEBKIT=1` pour le parcours WebKit.
