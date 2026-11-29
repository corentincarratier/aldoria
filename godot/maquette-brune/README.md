# Maquette jouable de Brune

Importe ce dossier comme projet dans Godot 4.4.1 et lance-le avec F5. La scène `hameau.tscn` expose les maisons, la forge, la fontaine, le réseau de chemins et leurs dimensions dans l’éditeur.

- **ZQSD** ou **flèches** pour marcher. **Maj** ralentit le pas.
- **Clic droit maintenu** et mouvement horizontal pour pivoter à angle fixe. **Molette** pour régler le zoom.
- **M** pour alterner entre 65° et la vue de dessus à 90°. **R** pour revenir au départ et remettre le compteur à zéro.
- **B** pour comparer la chaumière est d’origine à la version d’essai. L’essai a une emprise de 4,5 × 4 m, une porte de 2 m et un faîte à 3,8 m.

Le terrain mesure 32 × 32 m, le personnage sert de repère à 1,72 m et le quadrillage est espacé de 2 m. La course de référence du prototype natif est de 4 m/s. Le compteur relève les mètres effectivement parcourus, y compris quand le personnage glisse le long d’un volume. Les mesures sont provisoires.

## Vérifier la scène

```sh
godot --headless --path godot/maquette-brune --fixed-fps 60 --quit-after 1000 --script res://verifier.gd
```
