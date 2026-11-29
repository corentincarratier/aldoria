# Cour de Brune — Bibliothèque graphique

L’étude se lance depuis l’Atelier graphique ou le catalogue des versions test. Carmine commence à l’épée. Les boutons Épée et Arc sélectionnent l’arme et les emplacements 1 et 2 proposent Séisme et Tornade. Le menu Pause donne accès aux outils de modération habituels.

## Ressources de la cour

La cour reprend le village médiéval et la maison au toit bleu retenus par le concepteur. Au nord-est, le four rond et la cheminée en briques marquent le fournil. Au sud-est, les poteaux de la halle dégagent la vue sur les étals et les sacs de grain. La fontaine à quatre lobes mène au potager par une rigole affleurante. Les pavés usés se perdent dans la terre battue au milieu de la place, puis les traces des charrettes conduisent au seuil de la halle. [Vue de la cour tirée du jeu](../../references/cour-brune-carmine.webp)

La dernière reprise utilise les [matières présentes dans le projet](../../assets/brune-carmine/). Le masque `traces.webp` règle l'emprise des chemins. Les textures de terre et d'herbe ainsi que les petites pierres de l'ancien fond composent la nouvelle place. Le panneau du Hameau reste attaché au portail du scénario.

La planche de fontaines fournie par le concepteur a guidé les proportions de la vasque et le choix du jet. Le [dessin de la fontaine](fontaine.py) associe la pierre de Brune au mascaron en bronze et à l'eau de la source de la V1. Pour recalculer le sprite de référence, lancer `python3 essais/brune-carmine/fontaine.py`. L'export recalcule la boucle du jet, les deux retombées et les ondes, tout en gardant la pierre dans la couche fixe. [Capture animée en jeu](../../references/fontaine-brune-en-jeu.webp)

À la vitesse du jeu, le joueur doit distinguer les plaques du Séisme sur le chemin et suivre la Tornade devant le potager. Riot décrit comment l'équipe réserve les contrastes les plus marqués aux actions importantes. Cette méthode a guidé les essais de la cour avec les deux sorts de référence. [Riot Games, *Clarity in League*](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/)

## Modèles des bâtiments

Le [fichier Blender des deux bâtiments](../../assets/brune-carmine/batiments.blend) contient une scène par modèle. Chaque scène conserve ses pièces de charpente, ses tuiles en relief, ses matériaux, sa lumière et sa caméra orthographique. Le four du boulanger s’ouvre sur le chemin. La toile du côté ouest de la halle abrite les sacs à la pesée. [Les deux approches avec Carmine](../../references/batiments-brune-en-jeu.webp)

Pour retoucher un bâtiment dans Blender 4.2, sélectionner sa scène, modifier le modèle et lancer le rendu avec F12. Enregistrer le résultat au format WebP RGBA dans `assets/brune-carmine/maison.webp` ou `halle.webp`, puis reconstruire le paquet avec la commande ci-dessous. Les obstacles relèvent du scénario de Brune.

Riot explique comment une silhouette se reconnaît d’abord à un trait dominant. Pour ces deux lieux, le premier essai en mouvement a porté sur le grand pignon du fournil et le double niveau du toit de la halle. Les couleurs et les petits objets viennent ensuite. [Riot Games, *Clarity in League*](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/)

## Export de l’étude

Installer Pillow et NumPy, puis utiliser Godot 4.4.1 et son modèle Web sans fils d’exécution.

```sh
GODOT=/chemin/vers/godot python3 essais/brune-carmine/construire.py
```

L’option `--graphismes` permet de fournir un dossier de WebP de remplacement portant les mêmes noms. Les textures de régions sous `sols/`, les planches d’acteurs et de décor dans `v1/planches.json` et les planches de gardes et de cristaux sous `art/` sont également remplaçables. Conserver les repères et les cases d’atlas des ressources d’origine. Le script réalise exclusivement le paquet de cette étude.

Le test navigateur `verifier.cjs` utilise le module Playwright. Servir la racine du dépôt par HTTP et passer l’adresse de cette racine en argument. Définir `WEBKIT=1` pour le parcours WebKit.
