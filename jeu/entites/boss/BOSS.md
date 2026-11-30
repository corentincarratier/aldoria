# Boss et arènes — Partie J

## J150–155 — Identité et intelligence

**Validé.** Chaque boss possède une personnalité, une apparence, un classement de puissance, des dialogues et des attaques propres. Son intelligence fait l’objet d’un travail particulier selon les [règles de perception et d’adaptation](../monstres/BESTIAIRE.md#i132140--perception-et-adaptation). Garder Dark Souls et Elden Ring comme références. Terraria complète ces références pour la lisibilité des combats en 2D, les projectiles, la variété des attaques et les transitions de phase.

## J156–158 — Phases et transformations

**Validé.** Prévoir au moins deux phases pour chaque véritable boss. Une troisième est possible pour les boss majeurs. Chaque transition change la stratégie, le répertoire d’attaques ou le comportement de manière perceptible. Une hausse des dégâts et de la vitesse seule est insuffisante. Les attaques restent puissantes, variées et lisibles. Une transformation physique ou une modification temporaire du terrain peut matérialiser la transition si elle correspond à l’identité du boss.

**Existant.** Dans [regles.js](../../../godot/aldoria/v1/regles.js), la furie déclenche déjà des variantes comme le second rayon ou les projectiles supplémentaires. Les seuils de PV actuels sont des réglages de la V1. **À vérifier individuellement.** Pour chaque boss, identifier la décision de combat que le joueur doit changer entre deux phases.

## J159 — Concevoir et tester le boss avec son arène

**Règle permanente validée.** Concevoir, développer et tester chaque boss conjointement avec sa propre arène. Pour chaque phase, vérifier sur place les distances d’attaque, les possibilités de déplacement du héros et du boss, les obstacles et les interactions environnementales. Les dimensions de l’arène font partie de cette vérification. Le périmètre est la petite zone du combat. Le reste de la région, le biome et les monstres environnants peuvent être développés séparément.

## J160–165 — Progression et récompenses

**Validé.** Conserver les boss facultatifs et secrets. Adapter la récompense à la difficulté et à l’importance du combat. Écarter l’ajustement automatique généralisé de la puissance au niveau du héros. Au château, le héros affronte Gorvan, maître d’armes du roi. Le roi s’enfuit. Le Dévoreur reste un boss secret facultatif. Le déroulement du récit relève de [l’histoire et des niveaux](../../monde/histoire-et-niveaux.md).

**À définir par combat.** Fixer le répertoire définitif, l’arène et l’équilibrage individuel lors du chantier de chaque boss, en appliquant J159.
