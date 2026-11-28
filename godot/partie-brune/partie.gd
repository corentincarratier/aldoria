extends "res://jeu.gd"

func _ready() -> void:
	atelier_equilibrage = OS.get_cmdline_user_args().has("--equilibrage")
	if OS.has_feature("web"):
		atelier_equilibrage = JavaScriptBridge.eval("new URLSearchParams(location.search).get('equilibrage') === '1'")
	atelier_monstres = OS.get_cmdline_user_args().has("--monstres")
	if OS.has_feature("web"):
		atelier_monstres = JavaScriptBridge.eval("new URLSearchParams(location.search).get('monstres') === '1'")
	atelier_equilibrage = atelier_equilibrage or atelier_monstres
	if atelier_monstres:
		save_file = "user://aldoria_brune_monstres.json"
	elif atelier_equilibrage:
		save_file = "user://aldoria_brune_equilibrage.json"
	super._ready()
