# Vérification des accueils d’Aldoria

Les captures montrent les composants interactifs de la branche dans Chrome, à 1920 × 1080. Le résumé du Clan des Pins provient d’une partie difficile créée pendant le test. Les profils de navigateur utilisés pour les essais sont temporaires.

[Menu public](menu-public.png) · [Espace concepteur](espace-concepteur.png) · [Réglages](reglages.png)

| Contrôle | Observation |
| --- | --- |
| Dimensions | Dans Chrome et WebKit, les trois commandes publiques et les six du portail restent visibles à gauche en 1280 × 720, 1366 × 768, 1920 × 1080, 2560 × 1440, 2560 × 1600 et 3840 × 2160. Les deux écrans utilisent le même WebP de 22 198 octets avec un cadrage proportionnel. |
| Chargement | L’ouverture du portail crée zéro cadre de jeu et ne demande aucun fichier WASM ou PCK. Un clic ouvre l’environnement choisi. La préférence système de mouvement réduit arrête les étoiles filantes. |
| Partie publique | Continuer est désactivé sur un nouveau profil. Nouvelle partie propose la difficulté et ouvre le tutoriel. Après un trajet vers le Clan des Pins, le menu affiche la sauvegarde. L’annulation de l’écrasement et la reprise conservent la progression et le mode difficile. |
| Compatibilité des sauvegardes | Une session de l’ancien export public a créé une partie joueur et une partie test. Sur la même origine, après retrait des copies localStorage dans ce profil jetable, la nouvelle version a repris les deux depuis IndexedDB. Après une sauvegarde en préproduction, le contenu de `aldoria_officielle.json` était identique octet pour octet. |
| Préproduction | Une ancienne copie Web de test au niveau 12 avec 31 étoiles a été reprise. Les 38 régions sont disponibles. Après passage dans la Grotte des Vents et rechargement, la position de test est conservée. Les anciennes clés joueur et test sont restées identiques. |
| Préférences | Le profil Normal puis le plafond à 30 donnent une qualité personnalisée. Le son coupé au portail est repris par le public. Un ancien ConfigFile Faible a été lu par le portail et le jeu en l’absence de miroir Web. Un passage à Normal depuis le portail a écrit la valeur 0,85 dans le fichier au lancement suivant. |
| Navigation | Les quatre ateliers se chargent depuis le portail, puis le lien de retour ramène à ses six commandes. Les quatre favoris numérotés ont aussi été ouverts directement. L’atelier des sorts indique la version 2 officielle de Prison de glace. Dans le studio carmin, le zoom ×1, le fond personnalisé et la comparaison des fonds fonctionnent. |
| Navigateurs | Le parcours de la branche a tourné dans Google Chrome, WebKit et Safari natif 26.6.2 sur macOS. Safari a ouvert la nouvelle partie facile, le tutoriel, la confirmation, la reprise, le mode concepteur et les quatre ateliers. Les contrôles Chrome et WebKit n’ont relevé aucune exception JavaScript ni ressource du jeu en erreur. |
| Fluidité | Sur ce Mac, quatre ouvertures par version en Chrome local, par ordre alterné, avec profils neufs et polices distantes désactivées. Le 95e percentile des intervalles entre images sur 90 images d’accueil se situe entre 16,7 et 16,8 ms sur la branche. L’ouverture jusqu’au menu a pris de 1,24 à 1,55 s contre 1,42 à 3,77 s pour le témoin. Ce relevé mesure le poste local. |
| Publication | Les sept empreintes SHA-256 de chaque manifeste concordent. Un essai de la procédure avec deux versions distinctes a remplacé la seule préproduction en conservant les empreintes du stable. Une tentative de promotion avec un fichier modifié après création du manifeste a échoué avant toute écriture dans le stable. |

L’export de référence a été construit sur GitHub à partir de la révision des sources `931eb56`, puis enregistré dans `9da8bb4`. La branche propose le même PCK pour les deux premiers instantanés. La validation graphique porte sur leur présentation. Les promotions suivantes suivent la [procédure du dépôt](../../PROJECT_MEMORY.md#figer-et-promouvoir-un-export).
