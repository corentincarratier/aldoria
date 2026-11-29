extends Node

func _ready() -> void:
	if not ProjectSettings.load_resource_pack("/aldoria-v1.pck", false):
		JavaScriptBridge.eval("window.aldoriaDialoguesError('Le monde d’Aldoria n’a pas pu être ouvert.')")
		return
	var ids := FileAccess.open("res://.godot/uid_cache.bin", FileAccess.READ)
	if ids:
		for i in ids.get_32():
			var uid := ids.get_64()
			var path := ids.get_pascal_string()
			if not ResourceUID.has_id(uid):
				ResourceUID.add_id(uid, path)
	var scene := load("res://jeu_dialogues.tscn") as PackedScene
	add_child(scene.instantiate())
