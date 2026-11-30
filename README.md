# Aldoria

[Jouer à Aldoria sur Godot](https://corentincarratier.github.io/aldoria/). La partie se conserve dans ce navigateur. [Ouvrir la version HTML historique](https://corentincarratier.github.io/aldoria/aldoria.html?version=html).

[Ouvrir l’espace concepteur et les ateliers](https://corentincarratier.github.io/aldoria/ateliers/) ou [jouer en préproduction](https://corentincarratier.github.io/aldoria/ateliers/?atelier=concepteur). Les versions jouées en préproduction et en public suivent la [procédure de promotion](PROJECT_MEMORY.md#figer-et-promouvoir-un-export).

[Consulter la conception du jeu par thème](jeu/README.md).

## Travailler depuis plusieurs ordinateurs

Avec Git et un compte GitHub ayant accès au dépôt, clone le projet avec `git clone https://github.com/corentincarratier/aldoria.git`, puis entre dans le dossier avec `cd aldoria`. Pour développer la V1, ouvre [le projet Godot](godot/aldoria/project.godot) avec Godot 4.4.1. L’exécution sur bureau utilise l’extension Godot WRY incluse dans le [paquet de bureau](essais/godot-v1/Aldoria-Godot.zip). Les tests Web utilisent Node.js LTS et Playwright. Le [workflow de la V1](.github/workflows/aldoria-godot.yml) donne les versions des outils et les commandes de construction et de test.

ChatGPT, Codex et les développeurs humains travaillent à partir du même dépôt. Chaque tâche part de la dernière version de `main`, sur sa propre branche. Deux sessions simultanées utilisent deux dossiers de travail. Les rôles et les étapes de création, de synchronisation et de fusion sont dans [AGENTS.md](AGENTS.md).

Pour reprendre une tâche sur un autre ordinateur, enregistre et pousse d’abord les changements sur sa branche. Sur le second ordinateur, récupère la branche avec `git fetch origin`, sélectionne-la avec `git switch <branche>`, puis lance `git pull --ff-only`. La demande de fusion regroupe le travail en cours et les vérifications.

Le [sommaire du code](PROJECT_MEMORY.md#sommaire-du-code-godot) oriente vers les sources. Pour préparer un changement, consulte les [décisions de conception](jeu/fondements/decisions-conception.md), [l’histoire et les niveaux](jeu/monde/histoire-et-niveaux.md), les [références visuelles](jeu/direction-artistique/REFERENCES-VISUELLES.md) et les [méthodes de développement](METHODES-DEVELOPPEMENT.md).
