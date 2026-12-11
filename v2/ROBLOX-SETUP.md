# Configuration Roblox Studio — Aldoria (Mac)

Le prototype Roblox est isolé de la V1 Godot. Ne pas importer les anciens modèles 3D ; aucune collection, aucun achat, aucune publication ne fait partie de cette configuration.

## Trois outils

- MCP Roblox Studio : intégré à la version récente de Studio. Ouvrir Assistant > … > Manage MCP Servers, activer Enable Studio as MCP server, puis Quick Connect > Codex CLI (ou ChatGPT/codex suivant la version). Redémarrer le client. Indicateur vert = connexion établie.
- Animation Editor : intégré à Studio, ouvrir un rig de test et l'éditeur depuis les outils Avatar/animation. Vérifier qu'une pose locale peut être prévisualisée.
- Creator Store / Toolbox : intégré à Studio. Ouvrir Toolbox depuis les outils Studio. Vérifier la recherche sans insérer de ressources pour le moment.

Si Quick Connect ne configure pas Codex, vérifier `codex mcp list` sur le Mac. Si Roblox_Studio est absent et le binaire existe, utiliser :
```sh
codex mcp add Roblox_Studio -- /Applications/RobloxStudio.app/Contents/MacOS/StudioMCP
```
Ne pas ajouter de doublon ou modifier les autres serveurs. L'activation côté Studio reste nécessaire. Le plugin officiel facultatif de Roblox fournit aussi une procédure de configuration : `codex plugin marketplace add Roblox/roblox-studio-agent-plugin`, puis /plugins et nouvelle session. Ne pas installer les deux voies en double.

## Skills

Les sept dossiers `.agents/skills/roblox-*/SKILL.md` sont découverts automatiquement depuis le dépôt par Codex. Ouvrir une nouvelle session depuis le dossier Aldoria après récupération de la branche si nécessaire. Pour vérifier, demander à Codex d'énumérer les sept skills et d'invoquer explicitement roblox-research-playtesting.

## Test de connexion, sans développement de la maquette

1. Créer une Baseplate privée non publiée et identifier explicitement cette instance.
2. Lire l'arbre de la scène, prendre une capture initiale, puis lancer Play et arrêter Play.
3. Vérifier le retour console et, si disponibles, les outils de capture et d'input.
4. Vérifier l'accès à Animation Editor et à Toolbox, sans téléchargement d'asset ni publication.
5. Consigner ce qui a réellement réussi et les blocages. Ne pas prétendre avoir testé les jeux publics par ce moyen.

Références : https://create.roblox.com/docs/studio/mcp ; https://github.com/Roblox/roblox-studio-agent-plugin ; https://create.roblox.com/docs/animation/editor ; https://create.roblox.com/docs/projects/assets/toolbox ; https://learn.chatgpt.com/docs/build-skills .
