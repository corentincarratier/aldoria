extends SceneTree

const DuelForge = preload("res://duel_forge.gd")

func _initialize() -> void:
	verifier.call_deferred()

func verifier() -> void:
	var scene = load("res://hameau.tscn").instantiate()
	root.add_child(scene)
	await physics_frame
	var p: CharacterBody3D = scene.joueur
	var depart: Vector3 = p.position
	assert(p.get_node("CollisionShape3D").shape is BoxShape3D)
	assert(not scene.trace_hitbox.visible)
	var touche_hitbox := InputEventKey.new()
	touche_hitbox.keycode = KEY_F3
	touche_hitbox.pressed = true
	scene._unhandled_input(touche_hitbox)
	assert(scene.trace_hitbox.visible)
	scene._unhandled_input(touche_hitbox)
	assert(not scene.trace_hitbox.visible)
	assert(scene.get_node("Volumes").get_child_count() == 14)
	assert(scene.get_node("Terrain/Sol").mesh.size == Vector3(32,0.2,32))
	assert(scene.camera.projection == Camera3D.PROJECTION_ORTHOGONAL)
	assert(is_equal_approx(scene.camera.basis.z.y,sin(deg_to_rad(55.0))))
	assert(scene.indication_camera.text.ends_with("55°"))
	await marcher(&"maquette_nord",180)
	var fontaine: StaticBody3D = scene.get_node("Volumes/Fontaine")
	assert(p.position.z < depart.z-2.0 and p.position.z > fontaine.position.z+1.2)
	print("Fontaine solide à ",p.position.z,". Départ à ",depart.z)
	await marcher(&"maquette_est",167)
	await marcher(&"maquette_sud",100)
	var forge: StaticBody3D = scene.get_node("Volumes/Forge de Brom")
	assert(absf(p.position.x-forge.position.x) < 2.0 and absf(p.position.z - (forge.position.z - 2.29)) < 0.02)
	print("Forge solide à ",p.position)
	await marcher(&"maquette_nord",53)
	await marcher(&"maquette_est",144)
	assert(p.position.x>14.0 and p.position.x<16.0)
	print("Sortie est atteinte. Distance parcourue : ",scene.marche)
	assert(await verifier_passages(scene))
	assert(await verifier_chaumiere(scene))
	var taille: float = scene.camera.size
	var molette := InputEventMouseButton.new()
	molette.button_index = MOUSE_BUTTON_WHEEL_UP
	molette.pressed = true
	Input.parse_input_event(molette)
	await physics_frame
	await physics_frame
	assert(scene.camera.size<taille)
	var zoom: float = scene.camera.size
	await presser(KEY_C)
	await verifier_orbite(scene,65.0,zoom)
	await presser(KEY_C)
	assert(scene.indication_camera.text.ends_with("55°"))
	await verifier_orbite(scene,55.0,zoom)
	await presser(KEY_M)
	await verifier_orbite(scene,90.0,zoom)
	await presser(KEY_M)
	assert(is_equal_approx(scene.camera.basis.z.y,sin(deg_to_rad(55.0))))
	await presser(KEY_C)
	assert(is_equal_approx(scene.camera.basis.z.y,sin(deg_to_rad(65.0))))
	assert(scene.camera.size == zoom)
	assert(await verifier_duel(scene,zoom))
	assert(await verifier_trajet(scene,zoom))
	assert(await verifier_statures(scene))
	print("MAQUETTE_GODOT_OK")
	quit()

func verifier_statures(scene: Node3D) -> bool:
	var zoom: float = scene.zoom
	var lacet: float = scene.lacet
	scene.comparer_statures()
	await physics_frame
	await physics_frame
	assert(scene.duel.garde.visible and not scene.duel.actif())
	assert(scene.brom.find_children("*", "Label3D", true, false).is_empty())
	var sol: MeshInstance3D = scene.get_node("Terrain/Sol")
	var niveau := sol.global_position.y + sol.mesh.get_aabb().end.y
	for acteur: Node3D in [scene.joueur, scene.brom, scene.duel.garde]:
		assert(is_equal_approx(acteur.global_position.y, niveau))
		assert(is_equal_approx(acteur.global_position.z, scene.brom.global_position.z))
	var carmine := charger_pose_repos(scene.joueur, "repos")
	var brom := charger_pose_repos(scene.brom, "Repos")
	var garde: MeshInstance3D = scene.duel.garde.get_node("Silhouette/Casque")
	var hauteur_garde := garde.global_position.y + garde.mesh.get_aabb().end.y - niveau
	assert(absf(carmine.x - niveau) < 0.003 and absf(carmine.y - carmine.x - 1.70) < 0.003)
	assert(absf(brom.x - niveau) < 0.003 and absf(brom.y - brom.x - 1.95) < 0.003)
	assert(is_equal_approx(hauteur_garde, 1.75))
	var joueur: CharacterBody3D = scene.joueur
	var vers_brom: Vector3 = scene.brom.global_position - joueur.global_position
	var contact := KinematicCollision3D.new()
	assert(joueur.test_move(joueur.global_transform, vers_brom, contact))
	assert(contact.get_collider() == scene.brom)
	print("Statures mesurées dans Godot %.3f m (Carmine), %.3f m (garde), %.3f m (Brom)" %
		[carmine.y - carmine.x, hauteur_garde, brom.y - brom.x])
	await presser(KEY_R)
	assert(not scene.duel.garde.visible and is_equal_approx(scene.zoom, zoom) and is_equal_approx(scene.lacet, lacet))
	return true

func charger_pose_repos(acteur: Node3D, prise: String) -> Vector2:
	var animation: AnimationPlayer = acteur.find_children("*", "AnimationPlayer", true, false)[0]
	animation.play(prise)
	animation.seek(0.0, true)
	return mesurer_silhouette(acteur)

func verifier_trajet(scene: Node3D, zoom: float) -> bool:
	for angle: float in [55.0,65.0,90.0]:
		await presser(KEY_R)
		assert(scene.joueur.position.is_equal_approx(scene.depart.position))
		assert(is_equal_approx(scene.camera.basis.z.y,sin(deg_to_rad(angle))))
		assert(scene.camera.size == zoom)
		assert(scene.panneau_trajet.visible and scene.etape_trajet.text == "Rejoins la fontaine")
		await presser(KEY_F)
		assert(not scene.brom_rencontre and not scene.parole_brom.visible)
		await marcher(&"maquette_nord",34)
		assert(scene.fontaine_rejointe and scene.etape_trajet.text == "Rejoins Brom à la forge")
		await marcher(&"maquette_est",135)
		assert(scene.etape_trajet.text == "F · Parler à Brom")
		await presser(KEY_F)
		assert(scene.brom_rencontre and scene.parole_brom.visible)
		await marcher(&"maquette_ouest",32)
		assert(not scene.parole_brom.visible and scene.etape_trajet.text.begins_with("Trajet terminé"))
		print("Trajet à %.0f° : départ, passage à la fontaine, dialogue avec Brom et retour vérifiés" % angle)
		if angle == 55.0:
			await presser(KEY_C)
		elif angle == 65.0:
			await presser(KEY_M)
	await presser(KEY_R)
	return true

func verifier_duel(scene: Node3D, zoom: float) -> bool:
	var duel: DuelForge = scene.duel
	var joueur: CharacterBody3D = scene.joueur
	var camera: Camera3D = scene.camera
	scene.lacet = 0.0
	for angle: float in [65.0,55.0]:
		await presser(KEY_T)
		assert(duel.phase == DuelForge.Phase.ATTENTE)
		assert(joueur.position.is_equal_approx(duel.depart_heros.position))
		assert(duel.garde.position.is_equal_approx(duel.depart_garde.position))
		assert(camera.size == zoom)
		assert(is_equal_approx(camera.basis.z.y,sin(deg_to_rad(angle))))
		var cible := duel.garde.global_position + Vector3.UP * DuelForge.HAUTEUR_TIR
		await cliquer(camera.unproject_position(cible), MOUSE_BUTTON_RIGHT)
		assert(not duel.dernier_tir_touche)
		await cliquer(camera.unproject_position(cible))
		assert(duel.dernier_tir_touche)
		await cliquer(camera.unproject_position(cible + Vector3.FORWARD * 2.0))
		assert(not duel.dernier_tir_touche)
		for _i in 150:
			await physics_frame
		assert(duel.phase == DuelForge.Phase.RECUPERATION and duel.touche)
		assert(duel.etat.text.begins_with("Charge subie"))

		await presser(KEY_T)
		assert(joueur.position.is_equal_approx(duel.depart_heros.position))
		for _i in 85:
			await physics_frame
		assert(duel.phase == DuelForge.Phase.PREPARATION and duel.trajectoire.visible)
		Input.action_press(&"maquette_nord")
		await presser(KEY_SPACE)
		Input.action_release(&"maquette_nord")
		for _i in 70:
			await physics_frame
		assert(joueur.position.z < duel.depart_heros.position.z - 2.2)
		assert(duel.phase == DuelForge.Phase.RECUPERATION and not duel.touche)
		assert(duel.etat.text.begins_with("Charge évitée"))
		assert(camera.size == zoom)
		print("Forge à %.0f° : visée, tir manqué, charge subie et esquive vérifiés au même zoom" % angle)
		if angle == 65.0:
			await presser(KEY_C)
	await presser(KEY_R)
	assert(not duel.actif() and not duel.garde.visible)
	return true

func cliquer(position: Vector2, bouton: MouseButton = MOUSE_BUTTON_LEFT) -> void:
	var clic := InputEventMouseButton.new()
	clic.button_index = bouton
	clic.position = position
	clic.pressed = true
	Input.parse_input_event(clic)
	await physics_frame
	await physics_frame
	clic.pressed = false
	Input.parse_input_event(clic)
	await physics_frame

func verifier_passages(scene: Node3D) -> bool:
	var p: CharacterBody3D = scene.joueur
	var volumes := scene.get_node("Volumes")
	var nord: StaticBody3D = volumes.get_node("Longère nord")
	var maison: StaticBody3D = volumes.get_node("Maison nord-ouest")
	var tour: StaticBody3D = volumes.get_node("Tour")
	var forge: StaticBody3D = volumes.get_node("Forge de Brom")
	var longere_sud: StaticBody3D = volumes.get_node("Longère sud-est")
	var chaumiere_sud: StaticBody3D = volumes.get_node("Chaumière sud-ouest")
	var maison_sud: StaticBody3D = volumes.get_node("Maison sud-ouest")
	for batiment in [nord,maison,tour,longere_sud,chaumiere_sud,maison_sud,
			volumes.get_node("Maison près de la place"),volumes.get_node("Grande maison nord-est")]:
		var forme: BoxShape3D = batiment.get_node("CollisionShape3D").shape
		var murs: BoxMesh = batiment.get_node("Volume").mesh
		assert(forme.size == murs.size)
		assert(is_equal_approx(batiment.get_node("Porte").mesh.size.y, 2.4))
		if batiment != tour:
			var toit: MeshInstance3D = batiment.get_node("Toit")
			assert(is_equal_approx(murs.size.y, 3.5))
			assert(toit.global_position.y + toit.mesh.get_aabb().end.y >= 5.0)
			assert(toit.global_position.y + toit.mesh.get_aabb().end.y <= 6.0)
	var cime: MeshInstance3D = scene.fontaine.get_node("Cime de l’Arbre aux Étoiles")
	assert(is_equal_approx(cime.global_position.y + cime.mesh.get_aabb().end.y, 7.0))
	assert(forge.get_node("LinteauForge0").position.y + forge.position.y - 0.25 == 3.0)
	assert(tour.get_node("Volume").mesh.size.y > 6.0)
	assert(nord.get_node("Volume").mesh.size.x > maison.get_node("Volume").mesh.size.x)

	# Les deux ruelles gardent une largeur de passage au-delà du diamètre du héros.
	for voisins in [[longere_sud,forge,5.5,10.1],[chaumiere_sud,maison_sud,5.5,10.1]]:
		var gauche: StaticBody3D = voisins[0]
		var droite: StaticBody3D = voisins[1]
		var bord_gauche: float = gauche.position.x + gauche.get_node("CollisionShape3D").shape.size.x/2.0
		var bord_droit: float = droite.position.x - (5.5 if droite == forge else droite.get_node("CollisionShape3D").shape.size.x)/2.0
		assert(bord_droit-bord_gauche >= 1.2)
		p.position = Vector3((bord_gauche+bord_droit)/2.0,0,voisins[2])
		await marcher(&"maquette_sud",80)
		assert(p.position.z > voisins[3])
	print("Gabarits des bâtiments et passage dans les deux ruelles vérifiés")
	return true

func verifier_chaumiere(scene: Node3D) -> bool:
	var p: CharacterBody3D = scene.joueur
	var agrandie: StaticBody3D = scene.chaumiere_agrandie
	var origine: StaticBody3D = scene.chaumiere_originale
	var toiture: MeshInstance3D = agrandie.get_node("Toit")
	assert((agrandie.get_node("CollisionShape3D").shape as BoxShape3D).size == Vector3(4.5,3.5,4.0))
	assert(is_equal_approx(toiture.position.y + toiture.mesh.get_aabb().end.y,5.25))
	assert(is_equal_approx(agrandie.get_node("Porte").mesh.size.y, 2.4))
	assert(agrandie.visible and not origine.visible)
	p.global_position = agrandie.global_position + Vector3(0,0,3.25)
	await marcher(&"maquette_nord",32)
	assert(absf(p.global_position.z - agrandie.global_position.z - 2.24)<0.025)
	await presser(KEY_B)
	assert(origine.visible and not agrandie.visible)
	await marcher(&"maquette_nord",32)
	assert(absf(p.global_position.z - origine.global_position.z - 1.34)<0.025)
	await presser(KEY_B)
	assert(origine.visible)
	await marcher(&"maquette_sud",23)
	await presser(KEY_B)
	assert(agrandie.visible and not origine.visible)
	print("Chaumière : proportions, collisions et bascule vérifiées à 55°")
	return true

func presser(code: Key) -> void:
	var touche := InputEventKey.new()
	touche.physical_keycode = code
	touche.pressed = true
	Input.parse_input_event(touche)
	await physics_frame
	touche.pressed = false
	Input.parse_input_event(touche)
	await physics_frame

func verifier_orbite(scene: Node3D, degres: float, zoom: float) -> void:
	var camera: Camera3D = scene.camera
	var axe_avant := camera.basis.x
	assert(is_equal_approx(camera.basis.z.y,sin(deg_to_rad(degres))))
	var souris := InputEventMouseMotion.new()
	souris.relative = Vector2(125,90)
	for bouton in [0, MOUSE_BUTTON_MASK_MIDDLE]:
		souris.button_mask = bouton
		Input.parse_input_event(souris)
		await physics_frame
		await physics_frame
		assert(camera.basis.x.is_equal_approx(axe_avant))
	souris.button_mask = MOUSE_BUTTON_MASK_RIGHT
	Input.parse_input_event(souris)
	await physics_frame
	await physics_frame
	assert(is_equal_approx(axe_avant.signed_angle_to(camera.basis.x, Vector3.UP), -1.0))
	assert(is_equal_approx(camera.basis.z.y,sin(deg_to_rad(degres))))
	assert(camera.size == zoom)
	print("Orbite à %.0f°, inclinaison et zoom stables" % degres)

func marcher(action: StringName,duree: int) -> void:
	Input.action_press(action)
	for _i in roundi(duree * 4.0 / preload("res://hameau.gd").VITESSE_MARCHE):
		await physics_frame
	Input.action_release(action)

# Applique les liaisons du squelette aux sommets pour mesurer la pose rendue.
func mesurer_silhouette(acteur: Node3D) -> Vector2:
	var resultat := Vector2(INF, -INF)
	for instance: MeshInstance3D in acteur.find_children("*", "MeshInstance3D", true, false):
		if not instance.is_visible_in_tree() or instance.skin == null:
			continue
		var squelette: Skeleton3D = instance.get_node(instance.skeleton)
		var skin := instance.skin
		var matrices: Array[Transform3D] = []
		for liaison in skin.get_bind_count():
			var os := squelette.find_bone(skin.get_bind_name(liaison))
			if os == -1:
				os = skin.get_bind_bone(liaison)
			matrices.append(squelette.global_transform * squelette.get_bone_global_pose(os) * skin.get_bind_pose(liaison))
		for surface in range(instance.mesh.get_surface_count()):
			var arrays := instance.mesh.surface_get_arrays(surface)
			var points: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
			var os: PackedInt32Array = arrays[Mesh.ARRAY_BONES]
			var poids: PackedFloat32Array = arrays[Mesh.ARRAY_WEIGHTS]
			if os.is_empty():
				continue
			@warning_ignore("integer_division")
			var influences := poids.size() / points.size()
			for i in points.size():
				var sommet := Vector3.ZERO
				for j in influences:
					var index := i * influences + j
					if poids[index] > 0.0:
						sommet += (matrices[os[index]] * points[i]) * poids[index]
				resultat.x = minf(resultat.x, sommet.y)
				resultat.y = maxf(resultat.y, sommet.y)
	return resultat
