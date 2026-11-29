extends SceneTree

func _initialize() -> void:
	verifier.call_deferred()

func verifier() -> void:
	var scene = load("res://hameau.tscn").instantiate()
	root.add_child(scene)
	await physics_frame
	var p: CharacterBody3D = scene.joueur
	var depart: Vector3 = p.position
	assert(scene.get_node("Volumes").get_child_count() == 14)
	assert(scene.get_node("Terrain/Sol").mesh.size == Vector3(32,0.2,32))
	assert(scene.camera.projection == Camera3D.PROJECTION_ORTHOGONAL)
	await marcher(&"maquette_nord",180)
	var fontaine: StaticBody3D = scene.get_node("Volumes/Fontaine")
	assert(p.position.z < depart.z-2.0 and p.position.z > fontaine.position.z+1.2)
	print("Fontaine solide à ",p.position.z,". Départ à ",depart.z)
	await marcher(&"maquette_est",134)
	await marcher(&"maquette_sud",100)
	var forge: StaticBody3D = scene.get_node("Volumes/Forge de Brom")
	assert(absf(p.position.x-forge.position.x) < 0.5 and p.position.z < forge.position.z-1.4)
	print("Forge solide à ",p.position)
	await marcher(&"maquette_nord",53)
	await marcher(&"maquette_est",144)
	assert(p.position.x>14.0 and p.position.x<16.0)
	print("Sortie est atteinte. Distance parcourue : ",scene.marche)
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
	await verifier_orbite(scene,65.0,zoom)
	var dessus := InputEventKey.new()
	dessus.physical_keycode = KEY_M
	dessus.pressed = true
	Input.parse_input_event(dessus)
	await physics_frame
	await physics_frame
	await verifier_orbite(scene,90.0,zoom)
	print("MAQUETTE_GODOT_OK")
	quit()

func verifier_chaumiere(scene: Node3D) -> bool:
	var p: CharacterBody3D = scene.joueur
	var agrandie: StaticBody3D = scene.chaumiere_agrandie
	var origine: StaticBody3D = scene.chaumiere_originale
	var toiture: MeshInstance3D = agrandie.get_node("Toit")
	assert((agrandie.get_node("CollisionShape3D").shape as BoxShape3D).size == Vector3(4.5,2.55,4.0))
	assert(is_equal_approx(toiture.position.y + toiture.mesh.get_aabb().end.y,3.8))
	assert(agrandie.get_node("Porte").mesh.size.y == 2.0)
	assert(agrandie.visible and not origine.visible)
	p.global_position = agrandie.global_position + Vector3(0,0,3.25)
	await marcher(&"maquette_nord",32)
	assert(absf(p.global_position.z - agrandie.global_position.z - 2.32)<0.025)
	await basculer_chaumiere()
	assert(origine.visible and not agrandie.visible)
	await marcher(&"maquette_nord",32)
	assert(absf(p.global_position.z - origine.global_position.z - 1.42)<0.025)
	await basculer_chaumiere()
	assert(origine.visible)
	await marcher(&"maquette_sud",23)
	await basculer_chaumiere()
	assert(agrandie.visible and not origine.visible)
	print("Chaumière : proportions, collisions et bascule vérifiées à 65°")
	return true

func basculer_chaumiere() -> void:
	var touche := InputEventKey.new()
	touche.physical_keycode = KEY_B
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
	souris.button_mask = MOUSE_BUTTON_MASK_RIGHT
	souris.relative = Vector2(125,90)
	Input.parse_input_event(souris)
	await physics_frame
	await physics_frame
	assert(camera.basis.x.distance_to(axe_avant)>0.5)
	assert(is_equal_approx(camera.basis.z.y,sin(deg_to_rad(degres))))
	assert(camera.size == zoom)
	print("Orbite à %.0f°, inclinaison et zoom stables" % degres)

func marcher(action: StringName,duree: int) -> void:
	Input.action_press(action)
	for _i in duree:
		await physics_frame
	Input.action_release(action)
