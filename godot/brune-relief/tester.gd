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
	var glissement := InputEventMouseMotion.new()
	glissement.relative = Vector2(0, -400)
	scene._unhandled_input(glissement)
	assert(is_equal_approx(scene.tangage, scene.TANGAGE_INITIAL))
	glissement.button_mask = MOUSE_BUTTON_MASK_RIGHT
	scene._unhandled_input(glissement)
	scene.cadrer()
	assert(camera.rotation.x > 0.0 and camera.position.y >= 0.23)
	glissement.relative.y = 500
	scene._unhandled_input(glissement)
	scene.cadrer()
	assert(is_equal_approx(camera.rotation.x, deg_to_rad(-65.0)))
	await presser(KEY_R)
	assert(is_equal_approx(camera.rotation.x, scene.TANGAGE_INITIAL))
	await marcher(&"maquette_nord", 34)
	assert(scene.fontaine_rejointe)
	await marcher(&"maquette_est", 135)
	await presser(KEY_F)
	assert(scene.brom_rencontre and scene.parole_brom.visible)
	await presser(KEY_T)
	glissement.relative.y = 20
	scene._unhandled_input(glissement)
	scene.cadrer()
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
	scene.replacer_joueur(Vector3(-12.5, 0, -3.8))
	await marcher(&"maquette_sud", 93)
	assert(scene.joueur.position.z > 1.2)
	assert(absf(scene.joueur.position.y - 1.16) < 0.05)
	scene.replacer_joueur(Vector3(-10.2, 0, 2.5))
	await marcher(&"maquette_ouest", 30)
	assert(scene.joueur.position.x > -11.0 and scene.joueur.position.y < 0.05)
	Input.action_press(&"maquette_ouest")
	await presser(KEY_E)
	for i in 65:
		await physics_frame
	Input.action_release(&"maquette_ouest")
	assert(scene.joueur.position.x < -11.3)
	assert(absf(scene.joueur.position.y - 1.16) < 0.05)
	print("RELIEF_OK")
	quit()
