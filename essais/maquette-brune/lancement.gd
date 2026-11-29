extends Node

const HAMEAU := preload("res://hameau.tscn")
var maquette: Node3D
var afficher: JavaScriptObject
var deplacer: JavaScriptObject

func _ready() -> void:
	if not ProjectSettings.load_resource_pack("/aldoria-v1.pck"):
		erreur("Le monde V1 est indisponible.")
		return
	var ids := FileAccess.open("res://.godot/uid_cache.bin",FileAccess.READ)
	if ids:
		for i in ids.get_32():
			var uid := ids.get_64()
			var chemin := ids.get_pascal_string()
			if not ResourceUID.has_id(uid):
				ResourceUID.add_id(uid,chemin)
	if not ProjectSettings.load_resource_pack("/maquette.pck"):
		erreur("La maquette de Brune est indisponible.")
		return
	maquette = HAMEAU.instantiate()
	maquette.exploration_native = false
	maquette.visible = false
	add_child(maquette)
	maquette.joueur.collision_mask = 1
	var fenetre := JavaScriptBridge.get_interface("window")
	afficher = JavaScriptBridge.create_callback(afficher_hameau)
	deplacer = JavaScriptBridge.create_callback(deplacer_heros)
	fenetre.bruneAfficher = afficher
	fenetre.bruneDeplacer = deplacer
	var jeu_scene := load("res://jeu.tscn") as PackedScene
	if jeu_scene == null:
		erreur("La scène V1 est indisponible.")
		return
	var jeu := jeu_scene.instantiate()
	jeu.save_file = "user://aldoria_maquette_brune.json"
	add_child(jeu)

func erreur(message: String) -> void:
	JavaScriptBridge.get_interface("window").bruneErreur(message)

func afficher_hameau(args: Array) -> void:
	maquette.visible = bool(args[0])
	if not maquette.visible:
		return
	var position_hero: Vector3 = maquette.monde_v1(Vector2(args[1],args[2]))
	maquette.joueur.position = position_hero
	var cap: Vector2 = Vector2(cos(args[3]),sin(args[3])) * maquette.ECHELLE_V1
	maquette.joueur.rotation.y = atan2(-cap.x,-cap.y)
	maquette.cadrer(position_hero,args[4],args[5],args[6])

func deplacer_heros(args: Array) -> void:
	var p: Vector2 = maquette.deplacement_v1(Vector2(args[0],args[1]),Vector2(args[2],args[3]))
	var resultat: JavaScriptObject = args[4]
	resultat.x = p.x
	resultat.y = p.y
