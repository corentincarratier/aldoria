extends SceneTree

func _initialize() -> void:
	call_deferred("check")

func check() -> void:
	var hero = load("res://assets/carmine-anime/Carmine-anime.tscn").instantiate()
	root.add_child(hero)
	print("Contrôles : ", hero.clavicule_g, ", ", hero.clavicule_d, ", pans ", hero.pans.size())
	if hero.clavicule_g < 0 or hero.clavicule_d < 0 or hero.pans.is_empty():
		if hero.ossature:
			print(hero.ossature.get_concatenated_bone_names())
		quit(1)
		return
	hero.jouer("idle")
	var sorties := []
	for x in [-1.0, 1.0]:
		hero.regler_vent(Vector2(x,0))
		for i in 60:
			hero._process(1.0 / 60.0)
		var panneau = hero.pans[0]
		var keys = hero.formes[0]
		sorties.append(panneau.get_blend_shape_value(keys[1]) - panneau.get_blend_shape_value(keys[0]))
	print("Inversion de vent sur la surface : ", sorties)
	hero.free()
	quit(0 if sorties[0]*sorties[1] < -0.45 else 1)
