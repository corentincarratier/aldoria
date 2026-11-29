# Maquette jouable de Brune

Importe ce dossier comme projet dans Godot 4.4.1 et lance-le avec F5. La scène `hameau.tscn` expose les maisons, la forge, la fontaine, le réseau de chemins et leurs dimensions dans l’éditeur.

- **ZQSD** ou **flèches** pour marcher. **Maj** ralentit le pas.
- **Clic droit maintenu** pour tourner et incliner la caméra. **Molette** pour régler le zoom.
- **M** pour la vue de dessus. **R** pour revenir au départ et remettre le compteur à zéro.

Le terrain mesure 32 × 32 m, le personnage sert de repère à 1,72 m et le quadrillage est espacé de 2 m. La course de référence du prototype natif est de 4 m/s. Le compteur relève les mètres effectivement parcourus, y compris quand le personnage glisse le long d’un volume. Les mesures sont provisoires.

## Export Web

L’[essai Web](../../essais/maquette-brune/) joue dans le monde V1 en modérateur. La vue de dessus s’active avec **V** et **M** ouvre la carte du monde. La sortie est rejoint la Clairière du Saule. Le projet natif permet de continuer à placer les volumes dans Godot.

Depuis la racine du dépôt, avec Godot 4.4.1 et Playwright disponibles pour le test Web.

```sh
godot --headless --path godot/maquette-brune --fixed-fps 60 --quit-after 830 --script res://verifier.gd
node essais/maquette-brune/construire.cjs
python3 -m http.server 8793 --bind 127.0.0.1
node essais/maquette-brune/verifier.cjs http://127.0.0.1:8793/
```
