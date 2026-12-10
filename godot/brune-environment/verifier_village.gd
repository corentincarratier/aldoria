extends SceneTree

const Village = preload("res://village_circulaire.gd")
const Duel = preload("res://duel_forge.gd")
const Routine = preload("res://routine_brom.gd")

func _initialize() -> void:
	verifier.call_deferred()

func verifier() -> void:
	var scene: Village = preload("res://village_circulaire.tscn").instantiate()
	root.add_child(scene)
	await physics_frame
	await physics_frame

	assert(not scene.has_node("Terrain/Plage"))
	assert(scene.camera.projection == Camera3D.PROJECTION_PERSPECTIVE)
	assert(is_equal_approx(scene.camera.rotation.x, Village.TANGAGE_INITIAL))
	var joueur := scene.joueur
	for hauteur in [0.0, 1.7]:
		assert(scene.camera.is_position_in_frustum(joueur.position + Vector3.UP * hauteur))
	touche(scene, KEY_G)
	await physics_frame
	await physics_frame
	assert(scene.camera.projection == Camera3D.PROJECTION_ORTHOGONAL)
	assert(is_equal_approx(scene.camera.rotation.x, deg_to_rad(-55)))
	touche(scene, KEY_G)
	await physics_frame
	await physics_frame
	assert(scene.camera.projection == Camera3D.PROJECTION_PERSPECTIVE)
	var volume := joueur.get_node("CollisionShape3D") as CollisionShape3D
	var requete := PhysicsShapeQueryParameters3D.new()
	requete.shape = volume.shape
	requete.collision_mask = joueur.collision_mask
	requete.exclude = [joueur.get_rid()]

	for i in Village.BATIMENTS.size():
		var lot: Array = Village.BATIMENTS[i]
		var maison: Node3D = scene.get_node("Volumes").get_node(lot[0])
		var direction := maison.global_basis.z * float(lot[2])
		var chemin := scene.chemins[i]
		var sens := chemin.sample_baked(0.23) - chemin.sample_baked(0.0)
		assert(Vector2(direction.x, direction.z).dot(sens.normalized()) > 0.97, str([lot[0], direction, sens, maison.position]))
		if i == 9:
			var vers_fontaine := scene.fontaine.position - maison.position
			vers_fontaine.y = 0
			assert(direction.dot(vers_fontaine.normalized()) > 0.999)
		else:
			var corps := scene.chaumiere_agrandie if i == 5 else maison
			var porte := corps.get_node("Porte") as MeshInstance3D
			assert(is_equal_approx((porte.mesh as BoxMesh).size.y, 2.4))
			var murs := corps.get_node("CollisionShape3D") as CollisionShape3D
			assert(i == 2 or is_equal_approx((murs.shape as BoxShape3D).size.y, 3.5))
			var p := porte.global_position + direction * 0.65
			assert(intersections(joueur, requete, Vector3(p.x, 0, p.z)).is_empty(), lot[0])

	# Les chemins de façade rejoignent la place ou un axe principal.
	var decor = scene.get_node("Décor du village")
	verifier_placements_mobilier(scene, decor)
	for i in Village.BATIMENTS.size():
		var chemin := scene.chemins[i]
		var arrivee := chemin.sample_baked(chemin.get_baked_length())
		var raccord := false
		for axe in range(1 + scene.chemins.size() - Village.BATIMENTS.size()):
			if Geometry2D.is_point_in_polygon(arrivee, decor.empreintes[axe]):
				raccord = true
				break
		assert(raccord, str(Village.BATIMENTS[i][0]))

	# La fontaine texturée garde un cylindre au niveau de la place.
	var bassin := scene.fontaine.get_node("FontainePatinee") as Node3D
	var collision_bassin := bassin.get_node("Corps/Volume") as CollisionShape3D
	assert(bassin.get_meta("aldoria_asset") == "fontaine-patinee")
	assert(is_zero_approx(bassin.global_position.y))
	assert(is_equal_approx(bassin.scale.x, Village.ECHELLE_BASSIN))
	assert(is_equal_approx((collision_bassin.shape as CylinderShape3D).radius, 2.37))
	assert(not collision_bassin.disabled)
	assert((scene.fontaine.get_node("CollisionSud") as CollisionShape3D).disabled)
	var agencement := bassin.find_children("*surface*", "MeshInstance3D", true, false)
	assert(agencement.size() == 3)
	assert(agencement.all(func(eau): return eau.material_override is ShaderMaterial))
	var pierre_texturee := false
	for noeud in bassin.find_children("*", "MeshInstance3D", true, false):
		for index in noeud.mesh.get_surface_count():
			var matiere := noeud.get_active_material(index) as StandardMaterial3D
			if matiere and matiere.albedo_texture:
				pierre_texturee = true
	assert(pierre_texturee)
	var caisses := get_nodes_in_group("caisses_brune")
	assert(caisses.size() == 5)
	for caisse: StaticBody3D in caisses:
		var boite := caisse.get_child(0) as CollisionShape3D
		var requete_caisse := PhysicsShapeQueryParameters3D.new()
		requete_caisse.shape = boite.shape
		requete_caisse.transform = boite.global_transform
		requete_caisse.exclude = [caisse.get_rid()]
		requete_caisse.collision_mask = 3
		var contacts := scene.get_world_3d().direct_space_state.intersect_shape(requete_caisse, 1)
		assert(contacts.is_empty(), str([caisse.global_position, contacts]))

	# Le parcours de référence part avec Brom sous l’auvent. Ses déplacements sont éprouvés ensuite.
	scene.routine_brom.pause = 120.0
	Input.action_press("maquette_nord")
	for i in 235:
		await physics_frame
	Input.action_release("maquette_nord")
	assert(scene.fontaine_rejointe, str(joueur.position))
	var avant_orbite := scene.lacet
	var pivot := InputEventMouseMotion.new()
	pivot.relative = Vector2(158, 19)
	scene._unhandled_input(pivot)
	assert(scene.tangage == Village.TANGAGE_INITIAL)
	pivot.button_mask = MOUSE_BUTTON_MASK_RIGHT
	scene._unhandled_input(pivot)
	await physics_frame
	await physics_frame
	assert(not is_equal_approx(scene.lacet, avant_orbite))
	assert(is_equal_approx(scene.camera.rotation.x, Village.TANGAGE_INITIAL - 19 * 0.005))
	assert(absf(angle_difference(scene.camera.rotation.y, scene.lacet)) < 0.0001)

	var forge := scene.brom.get_parent_node_3d()
	var parvis := forge.to_global(Vector3(-0.95, -forge.position.y, -4.13))
	assert(intersections(joueur, requete, parvis).is_empty())
	for point: Vector3 in [Vector3(0.1, 0, 4.75), Vector3(4.0, 0, 4.7),
			Vector3(6.6, 0, 2.45), parvis]:
		assert(await marcher_vers(scene, point), str(point))
	touche(scene, KEY_F)
	assert(scene.brom_rencontre)
	assert(scene.parole_brom.visible)

	touche(scene, KEY_F4)
	await physics_frame
	assert(intersections(joueur, requete, joueur.position).is_empty())
	touche(scene, KEY_R)
	await physics_frame
	assert(joueur.position.is_equal_approx(scene.depart.position))

	# À l'arrêt, le tir atteint le garde, puis sa charge doit atteindre Carmine.
	touche(scene, KEY_T)
	await physics_frame
	await physics_frame
	var garde: CharacterBody3D = scene.duel.garde
	assert(scene.camera.projection == Camera3D.PROJECTION_PERSPECTIVE)
	assert(scene.camera.is_position_in_frustum(garde.position + Vector3.UP * 1.05))
	scene.duel.tirer(joueur, scene.camera, scene.camera.unproject_position(garde.position + Vector3.UP * 1.05))
	assert(scene.duel.dernier_tir_touche)
	for i in 155:
		await physics_frame
	assert(scene.duel.phase == Duel.Phase.RECUPERATION)
	assert(scene.duel.touche)
	touche(scene, KEY_T)
	var sud := Vector3.BACK.rotated(Vector3.UP, -scene.lacet)
	tenir_direction(sud)
	for i in 84:
		await physics_frame
	touche(scene, KEY_SPACE)
	await physics_frame
	await physics_frame
	assert(scene.temps_esquive > 0)
	tenir_direction(Vector3.ZERO)
	for i in 85:
		await physics_frame
	assert(scene.duel.phase == Duel.Phase.RECUPERATION)
	assert(not scene.duel.touche)

	touche(scene, KEY_R)
	await physics_frame
	var maison := scene.get_node("Volumes/Longère nord") as Node3D
	var dos := maison.position - maison.basis.z * 2.7
	joueur.position = Vector3(dos.x, 0, dos.z)
	scene.lacet = maison.rotation.y
	await physics_frame
	await physics_frame
	assert(scene.camera.position.y > 2.3, str(scene.camera.position))
	assert(scene.camera.is_position_in_frustum(joueur.position + Vector3.UP))
	touche(scene, KEY_R)
	await physics_frame
	await physics_frame
	assert(scene.camera.position.distance_to(joueur.position) > 4.0)
	for projection in [Camera3D.PROJECTION_ORTHOGONAL, Camera3D.PROJECTION_ORTHOGONAL, Camera3D.PROJECTION_PERSPECTIVE]:
		touche(scene, KEY_C)
		await physics_frame
		await physics_frame
		assert(scene.camera.projection == projection)
	await verifier_routine(scene, requete)
	print("VILLAGE_CIRCULAIRE_OK")
	quit()

func verifier_routine(scene: Village, requete: PhysicsShapeQueryParameters3D) -> void:
	touche(scene, KEY_R)
	await physics_frame
	var routine := scene.routine_brom
	var corps := routine.corps
	routine.pause = 10.0
	await physics_frame
	var position_camera := scene.camera.position
	var derriere := scene.joueur.position.lerp(position_camera, 0.39)
	corps.global_position = Vector3(derriere.x, 0, derriere.z)
	await physics_frame
	await physics_frame
	assert(scene.camera.position.is_equal_approx(position_camera))
	routine.reinitialiser()
	await physics_frame
	var repere := corps.get_parent_node_3d().global_transform
	for lien: Vector2i in Routine.LIAISONS:
		var depart := repere * routine.navigation.get_point_position(lien.x)
		var arrivee := repere * routine.navigation.get_point_position(lien.y)
		var choc := KinematicCollision3D.new()
		if corps.test_move(Transform3D(corps.global_basis, depart), arrivee - depart, choc, 0.01):
			assert(false, str([lien, choc.get_collider()]))

	routine.alea.seed = 2458
	routine.reinitialiser()
	var visites: Array[int] = [0]
	var prochaine_visite := false
	var animation_marche := false
	for i in 2000:
		if routine.trajet.is_empty():
			if prochaine_visite:
				assert(routine.objectif != visites[-1])
				if visites.size() > 1:
					assert(routine.objectif != visites[-2])
				visites.append(routine.objectif)
				prochaine_visite = false
			if visites.size() == 5:
				break
			routine.pause = 0.0
		else:
			prochaine_visite = true
			animation_marche = animation_marche or routine.animation.current_animation == &"Marche"
		await physics_frame
	assert(visites.size() == 5 and animation_marche, str(visites))

	# Interrompre un déplacement pour parler, puis vérifier la reprise après F.
	routine.pause = 0.0
	for i in 32:
		await physics_frame
	assert(not routine.trajet.is_empty())
	var emplacement := Vector3.INF
	for cote: Vector3 in [Vector3.LEFT, Vector3.RIGHT, Vector3.FORWARD, Vector3.BACK]:
		var candidat := corps.global_position + cote * 1.18
		var hauteur := Vector3.UP * 1.18
		var rayon := PhysicsRayQueryParameters3D.create(candidat + hauteur, corps.global_position + hauteur, 1)
		var en_vue := scene.get_world_3d().direct_space_state.intersect_ray(rayon).is_empty()
		if en_vue and intersections(scene.joueur, requete, candidat).is_empty():
			emplacement = candidat
			break
	assert(emplacement.is_finite())
	scene.replacer_joueur(emplacement)
	touche(scene, KEY_F)
	assert(scene.parole_brom.visible and scene.brom_rencontre)
	var position_dialogue := corps.global_position
	for i in 55:
		await physics_frame
	assert(corps.global_position.is_equal_approx(position_dialogue))
	assert(routine.animation.current_animation == &"Repos")
	var modele := corps.get_node("Modele") as Node3D
	var face := Vector2(modele.global_basis.z.x, modele.global_basis.z.z).normalized()
	var vers_carmine := Vector2(emplacement.x - position_dialogue.x, emplacement.z - position_dialogue.z).normalized()
	assert(face.dot(vers_carmine) > 0.99)
	touche(scene, KEY_F)
	assert(not scene.parole_brom.visible)
	scene.replacer_joueur(scene.depart.position)
	for i in 65:
		await physics_frame
	assert(corps.global_position.distance_to(position_dialogue) > 0.20)
	print("ROUTINE_BROM_OK : ", visites)


func verifier_placements_mobilier(scene: Village, decor: Node3D) -> void:
	var mobilier := scene.get_node("Mobilier éditable")
	for entree: Array in [["Bancs", "banc"], ["Lampadaires", "lampadaire"]]:
		var instances: Array[Node3D] = []
		for objet in decor.get_children():
			if objet.scene_file_path == "res://bibliotheque/%s.tscn" % entree[1]:
				instances.append(objet)
		var reperes := mobilier.get_node(entree[0]).get_children()
		assert(instances.size() == reperes.size(), entree[0])
		for i in instances.size():
			var objet := instances[i]
			var repere: Node3D = reperes[i]
			assert(objet.global_position.is_equal_approx(repere.global_position))
			assert(objet.find_children("*", "CollisionShape3D", true, false).size() == 1)
			if entree[1] == "banc":
				assert(objet.global_basis.is_equal_approx(repere.global_basis))
			else:
				var zero: float = decor.angle_lampadaire(Vector3.ZERO)
				var vers_place: float = decor.angle_lampadaire(repere.global_position)
				assert(is_zero_approx(angle_difference(objet.global_rotation.y + zero, vers_place)))


func intersections(joueur: CharacterBody3D, requete: PhysicsShapeQueryParameters3D, p: Vector3) -> Array:
	var volume := joueur.get_node("CollisionShape3D") as CollisionShape3D
	requete.transform = Transform3D(Basis.IDENTITY, p + volume.position)
	return joueur.get_world_3d().direct_space_state.intersect_shape(requete, 1)

func touche(scene: Village, code: Key) -> void:
	var touche_clavier := InputEventKey.new()
	touche_clavier.keycode = code
	touche_clavier.physical_keycode = code
	touche_clavier.pressed = true
	scene._unhandled_input(touche_clavier)

func marcher_vers(scene: Village, destination: Vector3) -> bool:
	for i in 175:
		var ecart := destination - scene.joueur.position
		if ecart.length() < 0.16:
			tenir_direction(Vector3.ZERO)
			return true
		tenir_direction(ecart.normalized().rotated(Vector3.UP, -scene.lacet))
		await physics_frame
	tenir_direction(Vector3.ZERO)
	return false

func tenir_direction(direction: Vector3) -> void:
	for paire in [[&"maquette_nord", -direction.z], [&"maquette_sud", direction.z],
			[&"maquette_ouest", -direction.x], [&"maquette_est", direction.x]]:
		if paire[1] > 0.01:
			Input.action_press(paire[0], paire[1])
		else:
			Input.action_release(paire[0])
