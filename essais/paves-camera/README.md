# Version test nº 8 — Terrain pavé à 65°

Le terrain démarre à **65°** en mode modérateur. Déplace Carmine avec **ZQSD** et maintiens le **clic droit** pour faire tourner la caméra. Le comparateur dans **Pause → Caméra orthographique** propose 90°, 80°, 70°, 65° et 60°. Carmine regarde dans le sens de son déplacement et garde sa dernière orientation à l’arrêt. Le curseur dirige les attaques et les sorts. Le terrain est vide au départ. Le menu Pause permet d’ajouter un mannequin pour essayer l’épée et les trois sorts.

Le sol est formé d’un seul plan texturé et se prolonge hors de la zone jouable. Carmine a une ombre de contact et le moteur évite de produire une carte d’ombres. La texture reprend les blocs peints de Brune. Wube décrit le problème des grilles visibles sur les grands sols de *Factorio*. Ici, les assises et la patine sont composées dans une texture qui se prolonge aux limites de la vue. [Wube, Concrete rendering](https://www.factorio.com/blog/post/fff-214)

Le test emploie le créneau `user://aldoria_paves_camera.json`. Pour reconstruire l’export depuis la racine du dépôt, utiliser Godot 4.4.1 avec les modèles Web sans fils d’exécution, Python, Pillow et NumPy.

```sh
GODOT=/chemin/vers/godot python3 essais/brune-carmine/camera-3d/construire.py --paves
python3 -m http.server 8785
node essais/paves-camera/verifier.cjs http://127.0.0.1:8785/
```

[Capture à 65°](../../references/terrain-pave-65.webp)
