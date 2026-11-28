extends SceneTree


func _initialize() -> void:
	verifier.call_deferred()


func verifier() -> void:
	change_scene_to_file("res://lancement.tscn")
	var poses := OS.get_cmdline_user_args().has("--atelier")
	var scene := "res://cour.tscn" if poses else "res://partie.tscn"
	var limite := 30 if poses else 0
	for i in 30:
		await process_frame
		if current_scene and current_scene.scene_file_path == scene:
			print("Cadence moteur ", scene, " : ", Engine.max_fps)
			if Engine.max_fps != limite:
				push_error("Plafond attendu : %s, obtenu : %s" % [limite, Engine.max_fps])
				quit(1)
			else:
				quit()
			return
	push_error("Scène de Brune introuvable : " + scene)
	quit(1)
