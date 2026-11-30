# Références visuelles d’Aldoria V1

Cette charte développe les points B11 à B22 de la révision. Elle accompagne [l’identité et les six piliers du jeu](../fondements/decisions-conception.md#partie-a--identité-et-ambition-du-jeu). Les statuts distinguent la décision du concepteur, les réalisations observables dans le dépôt et les travaux prévus.

## B11. Style graphique général

**Conception** — Validé. **Développement** — En cours dans les ateliers. L’application à tout le monde reste à développer.

**Médiéval-fantastique semi-réaliste et stylisé, avec une forte sensation de profondeur tridimensionnelle.** Un humain se reconnaît à son anatomie, sa silhouette et ses vêtements détaillés. Les créatures ont des proportions crédibles, les matériaux sont reconnaissables, les environnements naturels et la lumière cohérente. Les animations rendent les gestes crédibles. Les régions peuvent exprimer des ambiances fantastiques très différentes.

L’ancienne consigne des « ronds armés » est **remplacée**. Écarter le pixel art, le cartoon excessivement enfantin, le photoréalisme, les décors plats, les formes géométriques artificielles et les éléments dont le traitement rompt l’unité de la scène.

## B12. Volume et rendu vu du dessus

**Conception** — Validé. **Développement** — En test sur le corps et le costume en volume du studio carmin. À développer à l’échelle du monde.

La profondeur doit se percevoir en mouvement comme à l’arrêt sur les personnages, les monstres, les vêtements, les armes, les bâtiments, les arbres, les rochers, les reliefs et les effets magiques. Une façade ou une illustration plate ne suffit pas. Privilégier un véritable modèle 3D lorsqu’il apporte un bénéfice visuel ou technique. Une ressource rendue en 2D convient si elle conserve un volume convaincant et améliore les performances. Le résultat à l’échelle du jeu guide ce choix. Le gameplay en vue du dessus et la structure 2D de la V1 permettent ce travail sans prescrire de réécriture du moteur.

## B13. Caméra

**Conception** — Validé pour la caméra de référence. **Développement** — Intégré dans la vue de référence de la cour.

La caméra regarde le sol à **90°**, strictement à la verticale. Dans la cour, le puits se voit en cercle et le geste de l’archer se lit dans ses épaules et ses mains. [Cour de la source](../../essais/godot-brune/?atelier=1)

**Maquette Godot de Brune.** L’angle orthographique d’ouverture de 55° et la rotation sont validés et disponibles dans la maquette. La référence à 90° ci-dessus s’applique à la V1 publiée. [Portée de la décision D47](../fondements/decisions-conception.md#d47-caméra)

## B14. Proportions et échelle commune

**Conception** — Validé. **Développement** — En cours à partir du nouveau héros.

Le nouveau héros donne l’échelle. Construire progressivement autour de lui des proportions anatomiques communes au villageois, à l’archer, au guerrier et au magicien. À la verticale, silhouette, arme, accessoires et vêtements doivent permettre de reconnaître chacun. Un loup doit évoquer un véritable loup, un troll paraître naturellement imposant. Un dragon peut être gigantesque si son anatomie reste cohérente.

**Échelle de Brune — Validée.** Carmine mesure 1,70 m, un PNJ moyen 1,75 m et Brom 1,95 m. Une porte d’habitation mesure 2,40 m et une entrée de forge 3 m. Les murs des maisons mesurent 3,50 m, leur faîte 5 à 6 m et les arbres adultes 6 à 10 m. Brom garde ses épaules larges et sa carrure, avec des jambes allongées, une tête légèrement réduite et des facettes adoucies sur les cheveux et les bras. Son nom flottant est retiré. La réduction maximale de la tête est fixée à 4 %. Brom et Carmine servent de références habillables dans le Character Studio. **Développement** — Appliqué et mesuré dans la [maquette Godot de Brune](../../godot/maquette-brune/README.md).

## B15. Anatomie, mouvement et architecture

**Conception** — Validé. **Développement** — En test pour les gestes du héros en atelier. Les contrôles sur les créatures et le bâti restent à étendre.

- **Corps et mouvement.** Les humains et les créatures présentent une anatomie détaillée et plausible. À la course, le pied prend appui au sol sans glisser. Le buste et les appuis accompagnent la frappe. Une arme lourde donne à sentir son poids et son attaque se distingue d’une attaque légère.
- **Lecture des actions.** À la vitesse du combat, on doit reconnaître un estoc, l’armement puis le lâcher d’une flèche et la boule de feu elle-même.
- **Architecture.** Une maison doit sembler construite, utilisable et habitée. Ses matériaux correspondent à leur fonction.
- **Fantastique.** Les règles de mouvement et de construction laissent toute leur place aux dragons gigantesques, aux créatures extraordinaires, aux pouvoirs divins et aux magies qui déforment le temps.

## B16. Palettes des biomes

**Conception** — Validé. **Développement** — Intégré à la documentation. L’application cohérente aux biomes reste à développer.

| Biome | Couleurs de référence initiales |
| --- | --- |
| Hameau de Brune | `#8A7253`, `#B6A68A`, `#6C8153`, `#B9AE91`, `#743B36` |
| Forêt | `#263E2E`, `#46623B`, `#6F8247`, `#968362`, `#473B2F` |
| Marécage | `#303D35`, `#56634E`, `#7F8460`, `#4A625E`, `#665640` |
| Désert | `#B58C52`, `#D2AE6F`, `#E5C996`, `#9E5E3F`, `#79523D` |
| Montagnes enneigées | `#E5E9EC`, `#BBCAD3`, `#8396A7`, `#4A5C71`, `#686B73` |
| Volcan | `#25272A`, `#454044`, `#843D31`, `#D06A2D`, `#E9AD53` |
| Ville royale et château | `#484B56`, `#898A8D`, `#C2B49A`, `#8E343A`, `#BD9B56` |

Ces palettes donnent à chaque biome une ambiance dans la direction commune. Elles restent ouvertes à d’autres couleurs. Certaines régions doivent être chaleureuses et magnifiques, d’autres inquiétantes ou dangereuses. Éviter d’assombrir, griser ou désaturer systématiquement le monde.

## B17. Bibliothèque commune de matériaux

**Conception** — Validé, chantier prioritaire. **Développement** — À développer.

Commencer par inventorier les ressources d’Aldoria et repérer celles à conserver, adapter ou améliorer. La bibliothèque devra couvrir pierre, pavés, terre, herbe, sable, boue, neige, bois, métal, cuir, tissus et textiles, eau et lave. Un même matériau doit conserver son identité sur les personnages, bâtiments, décors et régions où il peut être réutilisé.

Donner aux chemins l’usure du passage, aux bâtiments des traces d’habitation et aux objets des traces d’usage. Éviter les raccords visibles, la répétition mécanique des textures, les angles excessivement géométriques et les surfaces uniformes.

Les propriétés physiques et les états temporaires de ces matériaux sont définis séparément de leur apparence. [Usages communs du monde, des sorts, des collisions et des ateliers en H121](../fondements/decisions-conception.md#h121-bibliothèque-de-matériaux-et-environnement)

## B18. Lumières et ombres

**Conception** — Validé. **Développement** — En cours pour les rendus existants. L’harmonisation du monde reste à développer.

Ancrer les personnages au sol et révéler le volume des arbres, maisons et rochers. La direction des ombres doit correspondre aux sources lumineuses. Privilégier une lumière naturelle et des ombres douces dans les zones ordinaires. Adapter le contraste aux grottes, aux régions dangereuses et aux ambiances particulières. Les flammes et les effets magiques lumineux peuvent éclairer les alentours lorsque les performances le permettent. Dans chaque ambiance, le joueur doit pouvoir identifier une menace à temps.

## B19. Effets visuels et lisibilité

**Conception** — Validé pour la hiérarchie et la fidélité des effets. **Développement** — En cours, avec des effets de référence déjà présents en atelier ou en jeu.

| Action | Intensité recherchée |
| --- | --- |
| Attaque ordinaire | Lisible, satisfaisante et maîtrisée |
| Sort courant | Modérée |
| Sort puissant | Importante |
| Attaque majeure de boss | Très importante |
| Compétence légendaire | Exceptionnelle |

Un effet spectaculaire doit rester compréhensible immédiatement. L’apparence du sort épouse exactement sa zone d’effet réelle. Le mouvement indique la trajectoire, la distance et l’instant de l’impact selon les règles du combat. Limiter les particules qui masquent un personnage ou un danger. Conserver les effets déjà validés. La piste d’une nouvelle mécanique d’attaque coordonnée est **abandonnée pour cette révision**.

Riot décrit comment la forme visible annonce la zone touchée et comment une action décisive attire davantage l’attention. Pour Prison de glace, comparer une cible juste à l’intérieur de la couronne et une autre juste à l’extérieur permet de juger si le joueur peut prévoir laquelle sera rabattue. [Riot Games, La clarté dans League](https://www.leagueoflegends.com/fr-fr/news/dev/clarity-in-league/) · [Méthode de vérification](../../METHODES-DEVELOPPEMENT.md)

## B20. Scène de référence pour le monde

**Conception** — Validé. **Développement** — À développer.

Réunir dans une future scène le nouveau héros, un villageois, un archer et un loup, près d’une maison, avec des pavés, de la terre, de l’herbe et des arbres. Examiner ensemble proportions, matériaux, perspective, lumières, ombres et niveau de détail. Présenter cette scène au concepteur et obtenir sa validation avant de généraliser la direction artistique à la carte entière.

## B21. Galerie et références artistiques

**Conception** — Validé pour la galerie et ses six références centrales. **Développement** — À développer pour la galerie. Les sources disponibles et les variantes en discussion sont recensées ci-dessous.

La future galerie officielle est prioritaire. L’enrichir progressivement dans les catégories personnages, créatures, armes, vêtements, textiles, matériaux, textures, bâtiments, végétation, sols, effets magiques et interfaces. Après validation, consigner l’élément, sa version identifiable, son lien et le détail à conserver. Privilégier les captures d’Aldoria lorsqu’elles montrent le choix retenu.

### Cour de Brune, version test 5

**Conception** — Le concepteur a retenu le village de la deuxième image et la maison au toit bleu comme références du décor sur le plan jouable actuel. Les charpentes légèrement courbes, les tuiles épaisses, la cheminée décentrée et les différences d'usage entre les bâtiments donnent son caractère au village. Carmine fixe l'échelle. Les pierres du Séisme et l'entonnoir sombre de la Tornade guident le choix des volumes et des contrastes de la place. *Dead Cells* reste une référence de méthode pour l'animation.

**Conception de la source** — Le concepteur a demandé une fontaine et une place composée autour des usages du village. La planche de fontaines fournie sert d'inspiration. L'essai retient le bassin à quatre lobes, la vasque, le jet central et quelques nénuphars visibles sur le modèle en bas à droite.

**Développement** — L'essai adapte le bronze de la source d'Aldoria et ses matières. Le concepteur a demandé le retrait de la rigole et un ancrage des bâtiments dans la terre. Le potager se rejoint par un passage sec. Les dalles suivent la courbe du bassin et changent de direction devant le fournil. Le talus et sa maçonnerie prolongent le flanc du four. Le nouveau sol est en essai dans la version test 5. [Carmine auprès de la fontaine](../../references/fontaine-brune-en-jeu.webp) · [Vue de la cour](../../references/cour-brune-carmine.webp) · [Essai jouable](../../essais/brune-carmine/)

**Bâtiments en essai** — Le concepteur demande des bâtiments propres à Brune, inspirés du village et de la maison bleue. Le fournil se reconnaît à son pignon étroit et au four rond qui déborde à gauche de la façade. La halle se reconnaît à sa galerie ouverte et à son toit à huit pans, surmonté d’un lanterneau. Les deux modèles sont à apprécier dans la cour jouable. [Vue à hauteur de jeu](../../references/batiments-brune-en-jeu.webp)

### Six références centrales désignées par le concepteur

Le nouveau héros guide proportions, anatomie, vêtements, niveau de détail et animations. Les cinq sorts guident la représentation des matières, du mouvement, de la magie et des interactions environnementales. La désignation artistique et le champ `official` du catalogue d’atelier répondent à deux questions distinctes. [Catalogue des variantes](../../essais/variantes-sortileges.js) · [Compétences de la V1](../../godot/aldoria/v1/competences.js)

| Référence | Source identifiable et portée de la validation |
| --- | --- |
| Nouveau héros | L’Aventurier carmin, étude `heros-carmin`. Le corps en volume, ses appuis, ses gestes et son costume servent de références. Les ports d’arme et les prises comparées restent en atelier. La révision exacte à figer pour la préproduction attend la validation du concepteur. [Studio](../../essais/heros-carmin/) · [Comparaison avec le héros actuellement jouable](../../essais/heros-carmin/apercus/comparaison-v1.png) |
| Séisme | `TE8`, **version 1 `originale` (« Originale »), référence artistique définitivement validée en G99**. Conserver les plaques de sol disjointes et leurs flancs visibles (dessin `fracture`). Le catalogue sert ce rendu par défaut et affiche encore « Non validé ». Sa synchronisation est un travail distinct. [Scène Séisme](../../essais/sortileges.html?scene=TE8&variante=originale) · [Identification et décision](../fondements/decisions-conception.md#g99-animations-et-références-officielles) |
| Tornade | `AI8`, version 1 `originale`, **officielle**. L’entonnoir historique de poussière sombre et dense jusqu’au sommet utilise le dessin `funnel`. [Scène Tornade](../../essais/sortileges.html?scene=AI8&variante=originale) |
| Prison de glace | `GL6`, version 2 `sillage`, **officielle**, « Glace qui fend le sol ». Conserver les sept crêtes, leur mouvement de rabattement et le gel. La version 1 « Pic d’origine » a été rejetée. [Scène Prison de glace](../../essais/sortileges.html?scene=GL6&variante=sillage) |
| Vague | `EW1` désigne la Vague actuelle dans la V1. L’ancien atelier montre le croissant d’eau sous `EA3`, version 1 `originale` par défaut. Dans la V1, `EA3` désigne désormais **Lame aqueuse**. Le relevé montre la lèvre claire qui avance sur le revers sombre. Le choix du rendu exact pour la galerie reste à confirmer. [Scène historique](../../essais/sortileges.html?scene=EA3&variante=originale) · [Relevé des sorts](../../essais/heros-carmin/RECHERCHE.md) |
| Faille spatiale | `SP`, référence identifiée par le concepteur en G99. L’ancien libellé « Faille temporelle » désignait cette téléportation de l’Assassin. Le catalogue présente la version 1 `originale` par défaut. La correction du nom ne valide aucune variante supplémentaire. [Scène Faille spatiale](../../essais/sortileges.html?scene=SP&variante=originale) |

### Références antérieures et usages conservés

- **Combat V1.** Conserver les silhouettes des projectiles, les ramifications de la foudre et le sens du balayage de mêlée. Pour une retouche, présenter l’action à taille et vitesse de jeu. Pour une recharge circulaire, montrer la compétence disponible puis à mi-recharge. [Essai des animations (archive)](https://github.com/corentincarratier/aldoria/blob/0e8d20072f3a86562d2bb19a2b74d999bd3926d9/essais/animations.html)
- **Sols et bâtiments.** La variante 2 « Terre fragmentée » garde ses bords irréguliers et ses plaques de terre de plus en plus espacées sur la neige. L’alignement route-pont, le pavage autour de la source, la terre des ruelles et le plancher sur pilotis avec escalier de la cabane restent des repères d’agencement. La place illustrée de Brune demeure une étude de décor. Les illustrations plates ne fixent plus le rendu final. [Terre fragmentée](../../references/terre-fragmentee.svg) · [Essai des décors (archive)](https://github.com/corentincarratier/aldoria/blob/0e8d20072f3a86562d2bb19a2b74d999bd3926d9/essais/decors.html) · [Place de Brune (archive)](https://github.com/corentincarratier/aldoria/blob/0e8d20072f3a86562d2bb19a2b74d999bd3926d9/essais/place-brune.html)
- **Effet complémentaire.** L’affaissement du sable reste un repère pour le mouvement de la matière. [Sables mouvants](../../essais/sortileges.html?sort=TE10)
- **Textiles de la cour.** La variante C « Textile » reste le témoin du costume de la cour, de sa cape carmin doublée de prune à ourlet brodé et du retard du tissu dans les virages. Dans cette étude, la cape courte attachée aux épaules retombe au repos, et les gardes reprennent les proportions et le traitement du tissu du héros de la cour. Le nouveau héros sert désormais de référence générale pour les proportions et les animations. [Cour et gardes](../../essais/godot-brune/?atelier=1) · [Appuis et virage](../../references/brune-appuis.webp)
- **Interfaces.** Game UI Database reste une source d’étude des HUD, menus et inventaires. Pour les silhouettes d’icônes, vérifier le rendu à la taille du HUD et conserver source, auteur, licence et adaptations dans les crédits. [Game UI Database](https://www.gameuidatabase.com/) · [Game-icons.net](https://game-icons.net/)
- **Anciennes pistes écartées.** Les packs pixel art Kenney Tiny Town et Tiny Dungeon sortent des références artistiques actives. Les ressources utilisées, les ateliers et l’historique restent accessibles. Les variantes en discussion restent disponibles pendant la comparaison.

### Accueils au clair de lune

La référence choisie montre deux menus sur la gauche devant la même citadelle lointaine. Le cadrage proposé en 16:9 reprend la lune dorée, les fenêtres du château, la maison et les sapins. Les crêtes ardoise restent en retrait et l’or désigne l’action prioritaire. Gwenaël Massé emploie des couleurs voisines pour étager un paysage extérieur et réserve des contrastes plus francs aux éléments que le joueur doit lire. Ce principe guide la séparation entre les reliefs et les commandes d’Aldoria. [Texte de Gwenaël Massé sur Dead Cells](https://www.gamedeveloper.com/production/art-design-deep-dive-giving-back-colors-to-cryptic-worlds-in-i-dead-cells-i-)

Le [paysage commun](../../godot/aldoria/v1/accueil/paysage.webp) est une adaptation réalisée avec ImageGen à partir de la capture préférée du concepteur. Les commandes et les étoiles filantes sont dessinées par le navigateur. Le concepteur a validé le rendu des deux accueils pour la publication de la V1.

Captures du navigateur en 1920 × 1080. [Accueil public](../../references/accueils/menu-public.png) · [Espace concepteur](../../references/accueils/espace-concepteur.png) · [Réglages](../../references/accueils/reglages.png)

## B22. Charte de création, comparaison et validation

**Conception** — Validé. **Développement** — Intégré aux instructions du projet. La conformité de chaque création s’évalue lors de son propre chantier. [Consignes permanentes](../../AGENTS.md#continuité-et-validation-des-créations)

**Continuité et réutilisation.** Avant toute création, rechercher ce qui existe déjà dans Aldoria. Examiner modèles, textures, matériaux, textiles, animations, effets visuels, personnages, créatures, bâtiments et interfaces. Appliquer la même démarche aux composants techniques, fonctions du code et systèmes de gameplay. Réutiliser ou adapter ce qui répond au besoin. Créer à partir des références validées uniquement lorsque l’existant ne suffit pas.

1. Respecter la direction artistique validée.
2. Respecter les proportions et la perspective communes.
3. Travailler à l’échelle réelle du jeu.
4. Présenter la création isolément sur différents fonds lorsque c’est pertinent.
5. L’évaluer aussi dans une scène représentative du jeu.
6. Pour une création animée, vérifier sa lecture en mouvement et en combat.
7. Respecter les collisions et les mécaniques existantes.
8. Préserver les performances.
9. Obtenir l’autorisation du concepteur avant de remplacer une création validée.
10. Conserver les variantes pendant leur comparaison.
11. Respecter les licences des ressources utilisées.
12. Attendre la validation du concepteur avant l’intégration en préproduction.
13. Attendre sa validation finale avant publication.

Le retrait d’une référence de la sélection active conserve les ressources utilisées, le fonctionnement des ateliers et l’historique du dépôt.

## Partie C — Personnage principal

B14 et B21 désignent l’Aventurier carmin comme modèle de travail pour les proportions, le vêtement et les animations. C23 précise à quel moment une version de ce modèle fera référence pour tout le jeu. Les mentions « en test » ci-dessous désignent les prises observables dans l’atelier. Leur présence dans le studio ne vaut pas validation définitive ni intégration jouable. [Studio carmin](../../essais/heros-carmin/README.md) · [Relevé des prises](../../essais/heros-carmin/VERIFICATION.md) · [Commandes et déplacements](../fondements/decisions-conception.md#partie-d--commandes-et-déplacements)

### C23. Apparence physique

**Conception** — Validé pour le choix du modèle de travail. Validation définitive en attente. **Développement** — En test dans le studio carmin. B21 désigne le héros comme guide artistique. La révision du modèle qui fera autorité pour le jeu reste à approuver.

Le nouveau héros carmin deviendra la référence artistique centrale d’Aldoria lorsqu’il aura été définitivement validé. Conserver une apparence humaine, une anatomie crédible et des proportions naturelles.

**Variante en discussion, prototype disponible.** L’[étude 3D de Carmine](../../essais/heros-carmin/nouvelle-generation/) compare un maillage humain habillé et animé dans Blender au patron de travail actuel, en vue verticale et sous des angles d’inspection. Le [dossier de fabrication](../../essais/heros-carmin/nouvelle-generation/methode.html) décrit les ressources réutilisables et le coût observé.

**Orientation retenue par le concepteur.** Carmine garde la direction cartoon animée du patron d’origine, avec des volumes légèrement cubiques. Reprendre les proportions debout, les articulations et les prises de main du prototype détaillé. La [proposition Carmine animé](../../essais/heros-carmin/nouvelle-generation/?comparaison=origine-anime) permet de juger cette combinaison. Le concepteur souhaite privilégier la lecture en 2D verticale. Sa planche de sprites sert de repère pour les grandes mèches, les bottes ramassées et le pan qui se soulève. Le visage reste cartoon avec des joues, des paupières et une mâchoire en volume. La cape garde le pli à la nuque et gagne un peu de longueur. Au repos, la corde de l’arc remonte côté corps entre la hanche et le bras porteur. La poignée suit la paume et le poignet prolonge l’avant-bras pour les deux armes. Le choix du modèle définitif reste en discussion.

Le [Character Studio](../../essais/character-studio/README.md) réutilise les proportions et le rig de Carmine animé comme base de travail pour les habitants. Le plateau et Brune permettent de comparer à 90° les silhouettes, les matières et les gestes de métier. Les profils d’essai accompagnent les variantes de Carmine dans la comparaison artistique.

### C24. Visage, cheveux et silhouette

**Conception** — Validé pour l’approfondissement du modèle. Traits définitifs en discussion. **Développement** — En test pour la silhouette et les cheveux du modèle actuel. À développer pour fixer le visage et la coiffure officiels.

Définir progressivement un visage officiel, une coiffure reconnaissable et une silhouette identifiable. Approfondir le modèle existant.

### C25. Tenue et vêtements

**Conception** — Validé. **Développement** — En test sur le costume du studio, notamment le cuir, le lin et les coutures de la cape.

Conserver une tenue médiévale-fantastique crédible, avec des matériaux, plis, coutures et attaches reconnaissables.

### C26. Cape et tissu

**Conception** — Validé. **Développement** — En test sur le drapé du studio. Les prises permettent de comparer le départ, la course, le pivot et le freinage.

Conserver et approfondir la physique du tissu. La cape accompagne les mouvements, les pivots, la course, les attaques et les arrêts avec une inertie naturelle.

### C27. Personnalisation

**Conception** — Validé pour le héros prédéfini. Apparences de classe en discussion. **Développement** — Intégré pour le héros prédéfini. À développer pour les déclinaisons qui seront retenues.

Le héros est prédéfini. Aucun éditeur complet de personnage n’est prévu. La personnalisation visuelle pourra dépendre des classes et spécialisations. Exemples en discussion : cape rouge pour le Combattant, verte pour le Druide, légèrement violette pour l’Archer. Les couleurs définitives et les règles concernant les builds hybrides restent à définir.

### C28. Repos

**Conception** — Validé pour le repos. Posture de combat distincte en réserve. **Développement** — En test pour les repos équipés. Les ports d’arme restent en comparaison.

Respiration légère, changements subtils d’appui, mouvements naturels des vêtements et positions adaptées aux armes. La posture de combat distincte est reportée.

### C29. Marche

**Conception** — Validé. **Développement** — En test dans le studio, où les pieds prennent appui dans le repère du sol.

Animation anatomiquement crédible. Appuis réels et absence de glissement des pieds.

### C30. Course

**Conception** — Validé. **Développement** — En test pour la locomotion, les appuis et le drapé du héros carmin.

Foulées naturelles, inclinaison du corps, mouvement des bras et de la cape. Animation adaptable à la vitesse réelle.

### C31. Roulade

**Conception** — Validé pour le geste et la réactivité. Durée en discussion. **Développement** — En test pour le geste sur l’épaule dans le studio. Le minutage de la prise d’atelier ne fixe pas celui du jeu.

Roulade rapide, réactive et anatomiquement identifiable. Le corps se regroupe, roule sur l’épaule et retrouve rapidement ses appuis. La durée exacte sera validée par les tests de gameplay.

### C32. Attaques

**Conception** — Validé. **Développement** — En test pour les prises à l’épée et à l’arc en déplacement. À développer pour couvrir chaque arme et raccorder les gestes du nouveau héros aux impacts du jeu.

Animations propres à chaque arme, avec préparation, contact et récupération synchronisés avec les règles du combat. Conserver la possibilité d’attaquer en mouvement.

### C33. Sorts

**Conception** — Validé. **Développement** — En test pour une prise de sort en atelier. À développer pour les gestes du nouveau héros propres à chaque sort et leur synchronisation en jeu.

Le corps du héros accompagne la magie. Prévoir des gestes adaptés au sort : frappe du sol pour Séisme, projection pour Vague, canalisation et libération pour le feu. Ne pas introduire systématiquement d’immobilisation, de délai supplémentaire ou de complexité inutile.

### C34. Dégâts et mort

**Conception** — Validé. **Développement** — En test pour la pose d’impact du studio. À développer pour la gamme complète des réactions du héros carmin. Les règles V1 traitent déjà les dégâts, les projections et plusieurs contrôles.

Prévoir des réactions corporelles adaptées aux dégâts, projections, étourdissements, gels et morts. Une attaque ordinaire ne doit pas automatiquement interrompre les déplacements, les attaques chargées ou les incantations du héros ou des monstres.

### C35. Évolution visuelle

**Conception** — Validé pour l’apparence humaine à tous les niveaux. Déclinaisons en discussion. **Développement** — Intégré pour le principe dans la documentation. À développer pour les variantes de classe ou d’équipement retenues.

Le héros conserve une apparence humaine pendant toute l’aventure. Pas de transformation physique divine liée au niveau. Les changements visuels peuvent être liés aux classes, aux spécialisations et aux équipements.

### C36. Armes et équipements

**Conception** — Validé pour les prises et les matières. Évolution et seuils en discussion. **Développement** — En test pour les prises et les armes du studio. À développer pour une éventuelle progression visuelle de l’équipement.

Dimensions crédibles, matériaux cohérents et prises anatomiques. Les armes doivent faire partie du corps animé. Une évolution visuelle de certains équipements selon la spécialisation est envisageable, par exemple un bâton plus élaboré en progressant dans la branche Magicien. Les seuils restent à définir.
