extends Marker3D
## Transform modifiable dans la scène. Une scène de bibliothèque peut remplacer la génération historique.
@export var remplacement: PackedScene

func placer(parent: Node3D) -> bool:
	if not remplacement:
		return false
	var asset := remplacement.instantiate() as Node3D
	if not asset:
		return false
	parent.add_child(asset)
	asset.global_transform = global_transform
	return true

func azimut() -> float:
	return global_rotation.y
