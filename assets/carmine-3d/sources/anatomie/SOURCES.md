# Anatomie de Carmine

Les maillages de base et les cartes UV proviennent de MakeHuman Community. Les auteurs crédités dans les fichiers sont Data Collection AB, Joel Palmius et Jonas Hauquier. L’équipe a publié ces données sous CC0 1.0 en septembre 2020. La déclaration est conservée dans les OBJ et les MHClO. Le texte de CC0 accompagne les fichiers dans `CC0.txt`. [Licence des données](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md) · [Catalogue officiel des ressources](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)

## Géométrie

`hm08-source.zip` conserve les données originales pour reconstruire la morphologie et adapter les pièces dans Blender. Les fichiers de la première liste viennent du [dépôt MakeHuman à la révision a8bc2d54](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data).

| Nom dans l’archive de Carmine | Emplacement d’origine sous `makehuman/data` |
|---|---|
| base.obj | 3dobjs/base.obj |
| caucasian-male-young.target | targets/macrodetails/caucasian-male-young.target |
| default_weights.mhw | rigs/default_weights.mhw |
| high-poly.obj, high-poly.mhclo | eyes/high-poly/ |

Les fichiers `short02.obj`, `short02.mhclo`, `eyebrow001.obj`, `eyebrow001.mhclo`, `eyelashes01.obj` et `eyelashes01.mhclo` viennent des répertoires `hair/short02/`, `eyebrows/eyebrow001/` et `eyelashes/eyelashes01/` de l’[archive officielle des ressources CC0](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip).

`anatomie.py` applique le morphotype, recale les grands segments osseux et les paumes sur le squelette du projet, conserve les poids des doigts et découpe la peau au-dessous de la tunique et des brassards. Les iris, sourcils et racines de cheveux épousent le visage par les liaisons barycentriques d’origine. Le volume et la frange de la coiffure ont été reformés pour Carmine. Le peigne à deux versants est construit dans le repère anatomique du crâne.

## Textures incorporées

Les dimensions indiquées sont celles des images de travail livrées. Le filtre de réduction des textures est Lanczos.

| Fichier | Origine et préparation |
|---|---|
| peau.jpg | Archive CC0, `skins/young_caucasian_male/young_lightskinned_male_diffuse.png`. RVB, saturation à 85 %, qualité JPEG 88, chrominance 4:4:4, 2048 × 2048. |
| iris.jpg | Dépôt à la révision ci-dessus, `eyes/materials/brown_eye.png`. La saturation rouge de l’iris est recentrée vers la noisette, tandis que le blanc de l’œil conserve sa couleur. RVB, JPEG 90, 512 × 512. La cornée vide du dessin d’origine est retirée et le relief de l’œil est éclairé par la matière PBR. |
| cheveux.png | Archive CC0, `hair/short02/short02_diffuse.png`. Alpha d’origine, 1024 × 1024. Les composantes RVB deviennent `0.77L+8, 0.55L+5, 0.44L+4` avec L la luminance en niveaux de gris sur 255. |
| meches-normales.png | Archive CC0, `hair/short02/short02_normal.png`. Carte tangentielle RVB, 512 × 512. |
| sourcils.png | Archive CC0, `eyebrows/eyebrow001/eyebrow001.png`. Pigmentation brun chaud, poils plus clairs et affinés en bordure. RGBA, 512 × 512. |
| cils.png | Archive CC0, `eyelashes/eyelashes01/eyelashes01.png`. Pigmentation brun fumé, alpha à 84 %, RGBA, 512 × 512. |
| fibre.png | Dessin original des fibres de Carmine, sur 1024 × 512 pixels. La carte suit les deux nappes sculptées depuis leur raie, avec des fibres individuelles, un assombrissement à la racine et des pointes de longueurs différentes. |

Pour reconstruire avec les données livrées, lancer `construire.py` dans Blender 4.5 LTS depuis le répertoire parent de ces sources.
