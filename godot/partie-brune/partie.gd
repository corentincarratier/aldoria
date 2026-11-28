extends "res://jeu.gd"

func _ready() -> void:
	inclinee = OS.get_cmdline_user_args().has("--inclinee")
	if OS.has_feature("web"):
		inclinee = JavaScriptBridge.eval("location.pathname.endsWith('/cour-inclinee.html') || new URLSearchParams(location.search).get('vue') === 'inclinee'")
	atelier_equilibrage = OS.get_cmdline_user_args().has("--equilibrage")
	if OS.has_feature("web"):
		atelier_equilibrage = JavaScriptBridge.eval("new URLSearchParams(location.search).get('equilibrage') === '1'")
	if atelier_equilibrage:
		inclinee = false
		save_file = "user://aldoria_brune_equilibrage.json"
	if inclinee:
		save_file = "user://aldoria_brune_inclinee.json"
	super._ready()
