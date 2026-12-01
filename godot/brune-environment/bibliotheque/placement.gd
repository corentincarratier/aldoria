extends Marker3D
## Transform modifiable dans la scène. Une scène de bibliothèque peut remplacer la génération historique.
@export var remplacement: PackedScene

func placer(parent: Node3D, scene_par_defaut: PackedScene = null, correction_azimut := 0.0) -> bool:
	var scene := remplacement if remplacement else scene_par_defaut
	if not scene:
		return false
	var asset := scene.instantiate() as Node3D
	if not asset:
		return false
	parent.add_child(asset)
	var pose := global_transform
	if not remplacement and not is_zero_approx(correction_azimut):
		pose.basis = Basis(Vector3.UP, correction_azimut) * pose.basis
	asset.global_transform = pose
	return true

func azimut() -> float:
	return global_rotation.y
