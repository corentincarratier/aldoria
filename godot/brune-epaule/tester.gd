extends "res://verifier.gd"

func verifier() -> void:
	var scene = load("res://epaule.tscn").instantiate()
	root.add_child(scene)
	await physics_frame
	await physics_frame
	var camera: Camera3D = scene.camera
	assert(camera.projection == Camera3D.PROJECTION_PERSPECTIVE)
	for hauteur in [0.0, 1.7]:
		assert(camera.is_position_in_frustum(scene.joueur.position + Vector3.UP * hauteur))
	await marcher(&"maquette_nord", 34)
	assert(scene.fontaine_rejointe)
	await marcher(&"maquette_est", 135)
	await presser(KEY_F)
	assert(scene.brom_rencontre and scene.parole_brom.visible)
	await presser(KEY_T)
	var garde: Node3D = scene.duel.garde
	var cible := garde.position + Vector3.UP
	assert(camera.is_position_in_frustum(cible))
	await cliquer(camera.unproject_position(cible))
	assert(scene.duel.dernier_tir_touche)
	for i in 150:
		await physics_frame
	assert(scene.duel.touche)
	await presser(KEY_T)
	for i in 85:
		await physics_frame
	Input.action_press(&"maquette_ouest")
	await presser(KEY_SPACE)
	Input.action_release(&"maquette_ouest")
	for i in 75:
		await physics_frame
	assert(scene.duel.phase == DuelForge.Phase.RECUPERATION and not scene.duel.touche)
	await presser(KEY_R)
	assert(not scene.duel.actif())
	scene.joueur.position = Vector3(12.9, 0, 4.2)
	scene.cadrer()
	var pivot: Vector3 = scene.joueur.position + Vector3.UP * 1.12
	assert(camera.position.y > pivot.y + 1.0)
	assert(camera.position.z < 5.3)
	await presser(KEY_R)
	assert(camera.position.distance_to(scene.joueur.position) > 4.0)
	print("EPAULE_OK")
	quit()
