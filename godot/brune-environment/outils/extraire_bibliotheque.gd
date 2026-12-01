extends SceneTree
## Extrait les ressources de la maquette sans éditer les scènes de jeu.
const Decor = preload("res://village_decor.gd")
const Pavage = preload("res://village_pavage.gd")
const DOSSIER := "res://bibliotheque/"
const WEB := "../../essais/environment-studio/modeles/"

func _initialize() -> void:
	extraire.call_deferred()

func extraire() -> void:
	var village := preload("res://village_circulaire.tscn").instantiate()
	root.add_child(village)
	await physics_frame
	for entree: Array in [
		["forge", "Forge de Brom", Vector3.UP * 1.75, ["Brom", "Repère"]],
		["fontaine-brune", "Fontaine", Vector3.UP * village.fontaine.position.y, []],
		["arbre-etoiles", "Fontaine", Vector3(4.82, village.fontaine.position.y, -0.87), []],
		["tour", "Tour", Vector3.UP * 3.1, []],
		["rocher", "Rocher 1", Vector3.UP * 0.5, []],
	]:
		var source: Node3D = village.get_node("Volumes").get_node(entree[1])
		var copie := Node3D.new()
		if source is StaticBody3D:
			var corps := StaticBody3D.new()
			corps.name = "Corps"
			corps.collision_layer = source.collision_layer
			corps.collision_mask = source.collision_mask
			copie.add_child(corps)
		var parent := copie.get_child(0) if copie.get_child_count() else copie
		for enfant: Node in source.get_children():
			if enfant.name in entree[3] or enfant is Label3D or enfant is CharacterBody3D:
				continue
			var lequel: String = entree[0]
			var bassin := enfant.name == &"Bassin" or String(enfant.name).begins_with("Collision") and enfant.name != &"CollisionTronc"
			if lequel == "fontaine-brune" and not bassin:
				continue
			if lequel == "arbre-etoiles" and (bassin or not (enfant.visible or enfant is CollisionShape3D)):
				continue
			parent.add_child(enfant.duplicate(0), true)
		(parent as Node3D).position = entree[2]
		enregistrer(entree[0], copie)
	for entree: Array in [
		["caisse", "caisse", [Vector3.ZERO, 0.0]], ["tonneau", "tonneau", [Vector3.ZERO]],
		["banc", "banc", [Vector3.ZERO, 0.0]], ["lampadaire", "lampadaire", [Vector3.ZERO]],
		["barriere", "barriere", [[Vector3(-1, 0, 0), Vector3(1, 0, 0)] as Array[Vector3]]],
		["muret", "muret", [Vector2(-1, 0), Vector2(1, 0)]],
		["charrette", "charrette", [Vector3.ZERO, 0.0]], ["sapin", "sapin", [Vector3.ZERO, 3.0]],
		["feuillu", "feuillu", [Vector3.ZERO, 2.7]], ["bouquet", "bouquet", [Vector3.ZERO]],
	]:
		var decor := Decor.new()
		decor.callv(entree[1], entree[2])
		decor.installer(decor)
		decor.set_script(null)
		enregistrer(entree[0], decor)
	var recette := Pavage.new()
	recette.alea.seed = 60451
	var outil := SurfaceTool.new()
	outil.begin(Mesh.PRIMITIVE_TRIANGLES)
	var pierre := StandardMaterial3D.new()
	pierre.vertex_color_use_as_albedo = true
	pierre.vertex_color_is_srgb = true
	pierre.roughness = 0.94
	outil.set_material(pierre)
	recette.pave(outil, recette.cellule_pave(Vector2i.ZERO, Vector2.ZERO), Color("#918578"))
	var pave := MeshInstance3D.new()
	pave.mesh = outil.commit()
	enregistrer("pave", pave)
	quit()

func posseder(noeud: Node, proprietaire: Node) -> void:
	for enfant in noeud.get_children():
		enfant.owner = proprietaire
		posseder(enfant, proprietaire)

func enregistrer(id: String, asset: Node3D) -> void:
	var selection := OS.get_cmdline_user_args()
	if not selection.is_empty() and id not in selection:
		asset.free()
		return
	asset.name = id.replace("-", "_").to_pascal_case()
	asset.set_meta("aldoria_asset", id)
	assert(DisplayServer.get_name() != "headless", "L’export des MultiMesh exige le moteur graphique.")
	posseder(asset, asset)
	var paquet := PackedScene.new()
	assert(paquet.pack(asset) == OK)
	assert(ResourceSaver.save(paquet, DOSSIER + id + ".tscn") == OK)
	var visuel := Node3D.new()
	visuel.name = asset.name
	exporter_visuel(asset, visuel, Transform3D.IDENTITY)
	var document := GLTFDocument.new()
	var etat := GLTFState.new()
	assert(document.append_from_scene(visuel, etat) == OK)
	assert(document.write_to_filesystem(etat, ProjectSettings.globalize_path("res://" + WEB + id + ".glb")) == OK)
	visuel.free()
	asset.free()
	print(id)

func exporter_visuel(noeud: Node3D, visuel: Node3D, amont: Transform3D) -> void:
	if not noeud.visible:
		return
	var pose := amont * noeud.transform
	if noeud is MeshInstance3D and noeud.mesh:
		var copie := MeshInstance3D.new()
		copie.name = noeud.name
		copie.mesh = noeud.mesh
		copie.material_override = noeud.material_override
		var materiau_shader := noeud.material_override is ShaderMaterial
		for s in noeud.mesh.get_surface_count():
			materiau_shader = materiau_shader or noeud.mesh.surface_get_material(s) is ShaderMaterial
		if materiau_shader:
			var maillage := ArrayMesh.new()
			for s in noeud.mesh.get_surface_count():
				maillage.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, noeud.mesh.surface_get_arrays(s))
				var source: Material = noeud.material_override if noeud.material_override else noeud.mesh.surface_get_material(s)
				if source is ShaderMaterial:
					var mat := StandardMaterial3D.new()
					mat.albedo_color = Color("#508f9b") if noeud.name == &"Bassin" else Color("#837057")
					mat.vertex_color_use_as_albedo = true
					source = mat
				maillage.surface_set_material(s, source)
			copie.mesh = maillage
			copie.material_override = null
		visuel.add_child(copie, true)
		copie.transform = pose
	elif noeud is MultiMeshInstance3D:
		var lot: MultiMesh = noeud.multimesh
		var finition := noeud.material_override as StandardMaterial3D
		for i in lot.instance_count:
			var copie := MeshInstance3D.new()
			copie.mesh = lot.mesh
			var mat := finition.duplicate() as StandardMaterial3D if finition else StandardMaterial3D.new()
			mat.albedo_color = lot.get_instance_color(i)
			mat.vertex_color_use_as_albedo = false
			copie.material_override = mat
			visuel.add_child(copie)
			copie.transform = pose * lot.get_instance_transform(i)
	for enfant in noeud.get_children():
		if enfant is Node3D:
			exporter_visuel(enfant, visuel, pose)
