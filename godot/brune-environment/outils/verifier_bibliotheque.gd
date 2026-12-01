extends SceneTree

const Village = preload("res://village_circulaire.gd")
const Decor = preload("res://village_decor.gd")
const ASSETS := "res://bibliotheque/"
const CATALOGUE := "res://../../essais/environment-studio/catalogue.json"

func _initialize() -> void:
	executer.call_deferred()

func executer() -> void:
	verifier_mobilier()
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

func verifier_mobilier() -> void:
	var decor := Decor.new()
	decor.tonneau(Vector3.ZERO)
	assert(decor.lots[&"cerclage"].size() == 2 and not decor.lots.has(&"boite"))
	var cerclage: Mesh = decor.formes[&"cerclage"]
	assert(cerclage.get_faces().size() == 12 * 8 * 3)
	var douve: Mesh = decor.formes[&"douve"]
	var points := douve.get_faces()
	var rayon_max := 0.0
	var rayon_extremite := 0.0
	for point in points:
		var rayon := Vector2(point.x, point.z).length()
		rayon_max = maxf(rayon, rayon_max)
		if is_zero_approx(point.y) or is_equal_approx(point.y, douve.get_aabb().end.y):
			rayon_extremite = maxf(rayon, rayon_extremite)
	assert(rayon_max > rayon_extremite * 1.2)
	for i in 4:
		var couvercle: Mesh = decor.formes[StringName("couvercle_%s" % i)]
		var coupe := couvercle.get_aabb()
		assert(coupe.size.x > 0.08 and coupe.size.z > 0.24)
		assert(coupe.end.y < douve.get_aabb().end.y - 0.04)
	decor.lots.clear()
	decor.barriere([Vector3(-1, 0, 0), Vector3(1, 0, 0)])
	var clous: Array = decor.lots[&"boite"]
	assert(clous.size() == 8)
	for i in range(0, clous.size(), 2):
		var avant: Vector3 = clous[i][0].origin
		var arriere: Vector3 = clous[i + 1][0].origin
		assert(avant.is_equal_approx(Vector3(arriere.x, arriere.y, -arriere.z)))
	decor.lots.clear()
	decor.banc(Vector3.ZERO, 0)
	decor.lampadaire(Vector3(2, 0, 0))
	var socles: Array = decor.lots[&"pierre"]
	assert(socles.size() == 6)
	for i in [0, 2, 4]:
		var assise: Transform3D = socles[i][0]
		var couronnement: Transform3D = socles[i + 1][0]
		assert(Vector2(assise.origin.x, assise.origin.z).is_equal_approx(Vector2(couronnement.origin.x, couronnement.origin.z)))
		assert(assise.origin.y < couronnement.origin.y)
		assert(assise.basis.x.length() > couronnement.basis.x.length())
		assert(assise.basis.z.length() > couronnement.basis.z.length())
	for forme: StringName in [&"bois_x", &"bois_y", &"bois_z", &"bois_rond", &"pierre"]:
		var materiau: StandardMaterial3D = decor.formes[forme].surface_get_material(0)
		assert(materiau.albedo_texture.get_size() == Vector2(128, 128))
	decor.free()
	print("MOBILIER_OK cerclages=2 clous_barriere=8 socles=6 atlas=128×128")
