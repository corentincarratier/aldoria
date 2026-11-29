extends Node

func _ready() -> void:
	# Le paquet V1 fournit le jeu et ses régions. Les quelques ressources de cet
	# essai ont priorité, notamment son interface et sa région de départ.
	if not ProjectSettings.load_resource_pack("/aldoria-v1.pck"):
		JavaScriptBridge.eval("window.erreurCarmin('Le monde d’Aldoria n’a pas pu être ouvert.')")
		return
	# Godot lit le cache UID du paquet principal avant _ready. En montant la V1
	# à chaud, enregistrer aussi les références de ses scènes et de ses textures.
	var ids := FileAccess.open("res://.godot/uid_cache.bin", FileAccess.READ)
	if ids:
		for i in ids.get_32():
			var uid := ids.get_64()
			var path := ids.get_pascal_string()
			if not ResourceUID.has_id(uid):
				ResourceUID.add_id(uid, path)
	if not ProjectSettings.load_resource_pack("/bleu.pck"):
		JavaScriptBridge.eval("window.erreurCarmin('Le plateau bleu n’a pas pu être ouvert.')")
		return
	var monde: PackedScene = load("res://jeu.tscn")
	var partie = monde.instantiate()
	partie.save_file = "user://aldoria_carmin_bleu.json"
	add_child(partie)
