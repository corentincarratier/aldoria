extends Node

func _ready() -> void:
	if not ProjectSettings.load_resource_pack("/aldoria-v1.pck"):
		JavaScriptBridge.eval("window.aldoriaCarteErreur('Le monde d’Aldoria n’a pas pu être chargé.')")
		return
	var ids := FileAccess.open("res://.godot/uid_cache.bin", FileAccess.READ)
	if ids:
		for i in ids.get_32():
			var uid := ids.get_64()
			var path := ids.get_pascal_string()
			if not ResourceUID.has_id(uid):
				ResourceUID.add_id(uid, path)
	var scene := load("res://jeu.tscn") as PackedScene
	if scene == null:
		JavaScriptBridge.eval("window.aldoriaCarteErreur('La scène principale est indisponible.')")
		return
	var jeu := scene.instantiate()
	jeu.save_file = "user://aldoria_carte_brune.json"
	add_child(jeu)
