# Cour de Brune — Bibliothèque graphique

L’étude se lance depuis l’Atelier graphique ou le catalogue des versions test. Carmine commence à l’épée. Les boutons Épée et Arc sélectionnent l’arme et les emplacements 1 et 2 proposent Séisme et Tornade. Le menu Pause donne accès aux outils de modération habituels.

## Ressources de la cour

La cour reprend le village médiéval et la maison au toit bleu retenus par le concepteur. L'ardoise, la lucarne de travers et la cheminée décentrée distinguent la maison du nord. L'auvent rayé et les tuiles de terre cuite signalent la halle au sud. Le puits porte un seau et une pierre de réparation. Un potager et des reprises de briques situent les surfaces les plus travaillées en bordure du terrain de combat. [Vue de la cour tirée du jeu](../../references/cour-brune-carmine.webp)

Les [ressources WebP](../../assets/brune-carmine/) proviennent de planches et d'un fond de cour créés avec ImageGen à partir des références choisies par le concepteur. Le masque `traces.webp` donne l'emprise des passages. Le compositeur taille les pavés dans les matières, pose chaque pierre entière et dessine des rangs concentriques autour de la source. Les fondations, l'orientation de la lumière et les plantations sont placées à l'échelle du plan. L'atlas animé apporte les rides de surface sur l'eau. Le scénario attache le panneau du Hameau au point de passage.

À la vitesse du jeu, le joueur doit distinguer les plaques du Séisme sur le chemin et suivre la Tornade devant le potager. Riot décrit comment l'équipe réserve les contrastes les plus marqués aux actions importantes. Cette méthode a guidé les essais de la cour avec les deux sorts de référence. [Riot Games, *Clarity in League*](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/)

## Export de l’étude

Installer Pillow et NumPy, puis utiliser Godot 4.4.1 et son modèle Web sans fils d’exécution.

```sh
GODOT=/chemin/vers/godot python3 essais/brune-carmine/construire.py
```

L’option `--graphismes` permet de fournir un dossier de WebP de remplacement portant les mêmes noms. Les textures de régions sous `sols/`, les planches d’acteurs et de décor dans `v1/planches.json` et les planches de gardes et de cristaux sous `art/` sont également remplaçables. Conserver les repères et les cases d’atlas des ressources d’origine. Le script réalise exclusivement le paquet de cette étude.

Le test navigateur `verifier.cjs` utilise le module Playwright. Servir la racine du dépôt par HTTP et passer l’adresse de cette racine en argument. Définir `WEBKIT=1` pour le parcours WebKit.
