extends SceneTree

const Village = preload("res://village_circulaire.gd")
const ASSETS := "res://bibliotheque/"
const CATALOGUE := "res://../../essais/environment-studio/catalogue.json"

func _initialize() -> void:
	executer.call_deferred()

func executer() -> void:
	var catalogue: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(CATALOGUE))
	var ids := {}
	var triangle_total := 0
	for fiche: Dictionary in catalogue.assets:
		assert(not ids.has(fiche.id), fiche.id)
		ids[fiche.id] = true
		assert(fiche.triangles > 0 and fiche.dimensions.size() == 3, fiche.id)
		triangle_total += int(fiche.triangles)
		var partie := load(fiche.godot) as PackedScene
		assert(partie, fiche.id)
		var asset := partie.instantiate()
		assert(asset.get_meta("aldoria_asset") == fiche.id, fiche.id)
		asset.free()
	for matiere: Dictionary in catalogue.materiaux:
		assert(load(ASSETS + "materiaux/" + matiere.id + ".tres") is StandardMaterial3D)
	var chemin := preload("res://bibliotheque/chemin-pave.tscn").instantiate()
	root.add_child(chemin)
	await process_frame
	await process_frame
	var total := 0
	for lot: MultiMeshInstance3D in chemin.get_children():
		total += lot.multimesh.instance_count
	assert(total >= 24 and total <= 60, str(total))
	assert(chemin.get_child_count() < total)
	var lots := chemin.get_child_count()
	chemin.largeur = 3.8
	await process_frame
	await process_frame
	var large := 0
	for lot: MultiMeshInstance3D in chemin.get_children():
		large += lot.multimesh.instance_count
	assert(large > total)
	chemin.queue_free()
	print("BIBLIOTHEQUE_OK scènes=%s matériaux=%s triangles_catalogue=%s pavés=%s lots=%s" %
		[ids.size(), catalogue.materiaux.size(), triangle_total, total, lots])
	var args := OS.get_cmdline_user_args()
	if not args.is_empty():
		var exporte := load(args[0]) as PackedScene
		assert(exporte)
		var montage := exporte.instantiate()
		root.add_child(montage)
		await process_frame
		assert(montage.get_child_count() == 3)
		var miroir := montage.get_node("Objet2") as Node3D
		assert(miroir.basis.determinant() < 0 and miroir.position.x > 1)
		var visuel := miroir.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
		assert(is_equal_approx((visuel.get_active_material(0) as StandardMaterial3D).roughness, 0.91))
		print("ASSEMBLAGE_WEB_OK instances=3 miroir=true finition=true")
		montage.queue_free()
	quit()
