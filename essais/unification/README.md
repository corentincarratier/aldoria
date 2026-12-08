# Aldoria — Unification · Test nº 17

Cette étape ouvre deux accès dans le portail d’origine. Unification affiche l’accueil V1 et lance la partie en modérateur. Sandbox ouvre la partie directement. Dans la pause, ses quatre raccourcis utilisent les transitions du jeu vers la Plaine de la Brune, la Clairière du Saule, le Marais des Brumes et le Hameau. Le mannequin, l’invincibilité, le niveau, la remise à zéro, les FPS et les outils de dialogue et d’alchimie viennent du mode modérateur V1.

## Comparaison des sources

| Référence | Ressources et état |
| --- | --- |
| V1 historique et interface officielle | `2bbd546` pour l’accueil et le portail. Illustration `godot/aldoria/v1/accueil/paysage.webp`, typographie, boutons et animations dans `accueil.css` et `accueil.js`. Le jeu public embarque l’instantané `essais/stable-v1`, dont le manifeste indique l’export `9da8bb4`. |
| Portail actuel | `db29755` pour le dernier catalogue de départ. Le test ajoute deux identifiants. Le style, les destinations et les favoris historiques sont réutilisés. |
| Refonte jouable | `a03a286` a intégré le test 9 dans main. Les dialogues, l’inventaire et la fabrication restent des fonctionnalités expérimentales conformément à la décision sur les conversations. Le nouveau paquet assemble ces sources partagées. |
| Refonte locale | Branche à `4123970`, branche distante à `ae7fd1e`. Les neuf fichiers modifiés et quinze images locales du carnet ont été préservés dans le dossier de restauration local. Leur intégration demande une comparaison et une décision de référence. |
| Personnage et environnement | Character Studio dans `assets/character-studio` et Environment Studio dans `assets/environment-studio`. Le mobilier validé a rejoint la bibliothèque en `2ff4d8a`. La fontaine en grès est dans l’atelier en `d776bc7` et dans la maquette native en `9e77c45`. Ces ressources natives restent disponibles dans leurs ateliers et leur maquette. La palette du jeu hybride vient du paquet V1. |

La caméra D47 validée le 1er décembre est la perspective à l’épaule, avec prise en compte des obstacles. La maquette `godot/brune-environment` permet d’en étudier le parcours. La V1 hybride et son paquet de régions restent le support de cet essai. Les raccourcis de commande suivent le jeu hybride actuel. Une scène native et le jeu hybride n’ont pas encore de contrat commun pour la visée, les collisions et les interactions à cette échelle.

Posila décrit comment Factorio dissocie la matière continue et les raccords du sol. Pour Aldoria, la proposition est de comparer chaque variante de sol sur le même trajet et aux mêmes points de transition, avec un état de jeu reproductible. Les variantes et leur validation restent dans les ateliers. [Posila, Concrete rendering](https://www.factorio.com/blog/post/fff-214)

## Construction et vérification

Utiliser Godot 4.4.1 depuis la racine du dépôt. Lancer `node essais/refonte/construire.cjs --unification` avec `GODOT` pointant sur l’exécutable, puis servir la racine en HTTP et lancer `node essais/unification/verifier-web.cjs`. Le parcours Playwright Chromium vérifie les deux modes, les quatre téléportations, le mannequin, le maintien d’un créneau officiel placé pour le test et la reprise de la progression expérimentale. La variable `RUNNER_TEMP` choisit le dossier des captures.

Le moteur et les régions du paquet Web V1 sont chargés en commun. Le paquet complémentaire est généré depuis les sources de `godot/aldoria`. Les profils écrivent dans `aldoria_unification.json` et `aldoria_sandbox.json`, avec des réglages et des clés Web isolés. Les raccourcis Sandbox pointent vers des régions existantes. La carte compacte, les scénarios reproductibles, l’intégration des créations natives, la portion Brune complète et les mesures sur Acer sont des travaux à venir.

## Restauration

La base de la branche est `9e77c454482de07ef6f1cbb5834a0145794058c6`. Au stade du brouillon, reprendre le jeu public ou l’ancien essai à leurs adresses historiques suffit. Pour restaurer le travail local de la refonte dans une nouvelle copie, récupérer `refs/heads/codex/refonte-test9` depuis `aldoria.bundle`, créer une copie de travail au commit `4123970`, puis y appliquer `git apply refonte.patch` et recopier `essais/refonte/carnet/` depuis la sauvegarde. La sauvegarde contient aussi une copie exacte des neuf fichiers suivis. Elle couvre les fichiers du disque et l’historique Git. Les données de navigateur restent dans leur profil d’origine.
