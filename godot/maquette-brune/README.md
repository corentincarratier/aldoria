# Maquette jouable de Brune

Importe ce dossier comme projet dans Godot 4.4.1 et lance-le avec F5. La scène `hameau.tscn` expose les maisons, la forge, la fontaine, le réseau de chemins et leurs dimensions dans l’éditeur.

- **ZQSD** ou **flèches** pour marcher. **Maj** ralentit le pas.
- **Clic droit maintenu** et mouvement horizontal pour pivoter à angle fixe. **Molette** pour régler le zoom. Commande validée pour cette maquette.
- La maquette s’ouvre à **55°**. **C** compare 55° et 65° au même zoom. **M** passe en vue de dessus à 90° puis retrouve l’angle choisi.
- **R** pour quitter l’essai, revenir au départ et remettre le compteur à zéro.
- **B** pour comparer la chaumière est d’origine à la version d’essai. L’essai a une emprise de 4,5 × 4 m, une porte de 2 m et un faîte à 3,8 m.

Le terrain mesure 32 × 32 m, le personnage sert de repère à 1,72 m et le quadrillage est espacé de 2 m. La course de référence du prototype natif est de 4 m/s. Le compteur relève les mètres effectivement parcourus, y compris quand le personnage glisse le long d’un volume. Les mesures sont provisoires.

Les petites maisons mesurent de 4,2 à 4,5 m de large et les longères environ 6 m. La grande maison atteint 4,7 m au faîte et la tour 6,35 m. Les portes d’habitation font 2 m de haut. L’entrée de la forge mesure 1,55 × 2,25 m.

## Découvrir Brune

Depuis le départ, rejoins la fontaine à côté de l’Arbre aux Étoiles, contourne le bassin et gagne l’auvent de la forge à l’est de la place. Approche-toi de Brom et appuie sur **F** pour lui parler. **R** relance ce parcours. Utilise **M** et **C** pour comparer la lecture du trajet aux trois inclinaisons.

Dans l’éditeur, les bâtiments se déplacent sous `Volumes`. Brom et l’auvent suivent la forge. L’arbre suit la fontaine.

## Comparer la visée et l’esquive

- **T** lance ou relance la charge au coin de la forge. Le garde et le héros repartent des mêmes positions.
- **Clic gauche** pour tirer. Le panneau indique si le tir touche le garde, rencontre un obstacle ou manque sa cible.
- **Espace** avec une direction pour esquiver. La bande orange indique la trajectoire du garde pendant sa préparation.

Fais un passage à 55°, change avec **C**, puis relance avec **T** à 65°. Le cadrage garde la même taille orthographique et le même azimut. Les tirs laissent le garde poursuivre la charge pour que les deux passages restent comparables.

## Vérifier la scène

```sh
godot --headless --path godot/maquette-brune --fixed-fps 60 --quit-after 3000 --script res://verifier.gd
```
