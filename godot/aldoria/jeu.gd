extends Node2D

@export var portrait_scene: PackedScene = preload("res://archer/brune/archer.tscn")
@export var save_file := "user://aldoria_v1_godot.json"
var atelier_monstres := false
var atelier_equilibrage := false
const EQUILIBRAGE = preload("res://equilibrage/v1.tres")
const SOURCE := "res://v1/"
var region_paths: Dictionary
var graphics_file := "user://graphismes.cfg"
var graphics := ConfigFile.new()
var slots: Dictionary = {}
var region_id := ""
var region: Node2D
var web
var web_save
var desktop
var awaiting_frame := false
var elapsed := 0.0
var bow_active := false
var capture_pending := false
var surface_portrait: Sprite2D
var acteur
var etait_en_visee := false
var last_pos := Vector2.INF
var outfit_time := 0.0

func _ready() -> void:
	var portrait: SubViewport = $PortraitArcher
	portrait.world_2d = World2D.new()
	acteur = portrait_scene.instantiate()
	portrait.add_child(acteur)
	acteur.set_physics_process(false)
	acteur.collision_layer = 0
	acteur.collision_mask = 0
	region_paths = JSON.parse_string(FileAccess.get_file_as_string("res://regions/index.json"))
	var args := OS.get_cmdline_user_args()
	var sandbox := args.has("--aldoria-sandbox")
	var unification := args.has("--aldoria-unification")
	if sandbox or unification:
		graphics_file = "user://graphismes_sandbox.cfg" if sandbox else "user://graphismes_unification.cfg"
	graphics.load(graphics_file)
	var free_conversation := sandbox or unification or args.has("--refonte-test9")
	var dialogues := free_conversation or OS.get_cmdline_user_args().has("--dialogues-pnj")
	var preproduction := OS.has_feature("web") and OS.get_cmdline_user_args().has("--preproduction")
	var partie_officielle := false
	if not dialogues and not preproduction and OS.has_feature("web") and save_file == "user://aldoria_v1_godot.json":
		var adresse = JavaScriptBridge.get_interface("location")
		if adresse != null:
			partie_officielle = "partie=officielle" in str(adresse.search).trim_prefix("?").split("&")
	if sandbox:
		save_file = "user://aldoria_sandbox.json"
	elif unification:
		save_file = "user://aldoria_unification.json"
	elif dialogues:
		save_file = "user://aldoria_refonte_test9.json" if free_conversation else "user://aldoria_dialogues_pnj.json"
	elif preproduction:
		save_file = "user://aldoria_preproduction.json"
	elif partie_officielle:
		save_file = "user://aldoria_officielle.json"
	if FileAccess.file_exists(save_file):
		var saved = JSON.parse_string(FileAccess.get_file_as_string(save_file))
		if saved is Dictionary:
			slots = saved
	var ancien_test := ""
	if preproduction and not slots.has("aldoria-test"):
		# Une ancienne partie de test pouvait être lancée depuis les deux accueils.
		for ancien in ["user://aldoria_officielle.json", "user://aldoria_v1_godot.json"]:
			if FileAccess.file_exists(ancien):
				var contenu = JSON.parse_string(FileAccess.get_file_as_string(ancien))
				if contenu is Dictionary and contenu.get("aldoria-test") is String:
					var test = JSON.parse_string(contenu["aldoria-test"])
					if test is Dictionary and test.get("test") == true and test.has("zone"):
						ancien_test = contenu["aldoria-test"]
						break
	var definitions := {}
	for id in region_paths:
		var model = load(region_paths[id]).instantiate()
		definitions[id] = model.definition()
		model.free()
	var settings := {"sandbox":sandbox, "unification":unification, "alchemy":free_conversation, "dialogues":dialogues, "freeConversation":free_conversation, "preproduction":preproduction, "ancienTest":ancien_test, "graphics":graphics.get_value("affichage", "options", {}), "balance":EQUILIBRAGE.snapshot(), "monsterWorkshop":atelier_monstres, "workshop":atelier_equilibrage, "regions":definitions, "saves":slots, "moderator":not partie_officielle, "officielle":partie_officielle, "webSlot":save_file if OS.has_feature("web") else ""}
	var html := FileAccess.get_file_as_string(SOURCE + "interface.html")
	html = html.replace("/*ALDORIA_PLANCHES*/", "window.aldoriaPlanches=" + FileAccess.get_file_as_string(SOURCE + "planches.json") + ";")
	var scenario := SOURCE + "scenario.js"
	if FileAccess.file_exists(scenario):
		html = html.replace("/*ALDORIA_SCENARIO*/", FileAccess.get_file_as_string(scenario))
	var includes := {"PREFERENCES":"accueil/preferences.js","HOME":"accueil/accueil.js","HOME_CSS":"accueil/accueil.css","SPELL_GEOMETRY":"geometrie-sorts.js","VISUAL":"presentation.js","EFFECTS":"effets.js","ICE_ART":"prison-rendu.js","MONSTERS":"monstres.js","MONSTER_EDITOR":"atelier-monstres.js","PRISON":"prison.js","CSS":"interface.css","HOST":"hote.js","SKILLS":"competences.js","ILLUSTRATIONS":"illustrations.js","ART":"personnages.js","TERRAIN_ART":"rendu-terrain.js","ACTOR_ART":"rendu-acteurs.js","COMBAT_ART":"rendu-combat.js","DIALOGUES_BRUNE":"dialogues-brune.js","DIALOGUES_CATALOGUES":"dialogues-catalogues.js","DIALOGUES":"dialogues.js","ALCHEMY":"alchimie.js","GAME":"regles.js"}
	for key in includes:
		html = html.replace("/*ALDORIA_" + key + "*/", FileAccess.get_file_as_string(SOURCE + includes[key]))
	var paysage := SOURCE + "accueil/paysage.webp"
	if FileAccess.file_exists(paysage + ".source"):
		paysage += ".source"
	html = html.replace('url("paysage.webp")', 'url("data:image/webp;base64,' + Marshalls.raw_to_base64(FileAccess.get_file_as_bytes(paysage)) + '")')
	html = html.replace("/*ALDORIA_SETTINGS*/", "window.aldoriaSettings=" + JSON.stringify(settings).replace("<", "\\u003c") + ";")
	if OS.has_feature("web"):
		JavaScriptBridge.eval(FileAccess.get_file_as_string("res://surface_web.js"), true)
		web = JavaScriptBridge.get_interface("AldoriaGodot")
		web_save = JavaScriptBridge.create_callback(_on_web_save)
		web.mount(html, web_save)
		if web.canCopyPortrait():
			get_viewport().transparent_bg = true
			surface_portrait = Sprite2D.new()
			surface_portrait.centered = false
			surface_portrait.texture = portrait.get_texture()
			add_child(surface_portrait)
	elif ClassDB.class_exists("WebView"):
		desktop = ClassDB.instantiate("WebView")
		desktop.full_window_size = true
		desktop.transparent = true
		desktop.forward_input_events = false
		desktop.url = ""
		desktop.html = html
		desktop.ipc_message.connect(receive)
		add_child(desktop)
	else:
		var message := Label.new()
		message.text = "Pour jouer dans cet éditeur, ouvre le projet de bureau avec Godot WRY inclus.\nLa copie en ligne est aussi jouable sur la page d’Aldoria."
		add_child(message)
		set_process(false)

func _on_web_save(args: Array) -> void:
	receive(str(args[0]))

func receive(message: String) -> void:
	var packet = JSON.parse_string(message)
	if not packet is Dictionary:
		return
	if packet.get("type") == "frame":
		awaiting_frame = false
		apply_frame(packet.state, packet.dt)
	elif packet.get("type") == "graphics" and packet.get("value") is Dictionary:
		graphics.set_value("affichage", "options", packet.value)
		if graphics.save(graphics_file) != OK:
			push_warning("Écriture des paramètres graphiques impossible.")
		elif OS.has_feature("web") and JavaScriptBridge.has_method("force_fs_sync"):
			JavaScriptBridge.call("force_fs_sync")
	elif packet.get("type") == "save" and packet.get("key") in ["aldoria-v2","aldoria-test","aldoria-audio-muted"]:
		slots[packet.key] = packet.value
		var temp := save_file + ".tmp"
		var file := FileAccess.open(temp, FileAccess.WRITE)
		if file == null:
			push_warning("Sauvegarde indisponible.")
			return
		file.store_string(JSON.stringify(slots))
		file.close()
		if DirAccess.rename_absolute(temp, save_file) != OK:
			push_warning("Écriture de la sauvegarde impossible.")
		elif OS.has_feature("web") and JavaScriptBridge.has_method("force_fs_sync"):
			JavaScriptBridge.call("force_fs_sync")

func _process(delta: float) -> void:
	if web != null:
		var result = web.tick(delta)
		if result is String and not result.is_empty():
			var state = JSON.parse_string(result)
			if state is Dictionary:
				apply_frame(state, delta)
	elif desktop != null:
		elapsed += delta
		if not awaiting_frame or elapsed > 0.30:
			var dt := minf(elapsed,0.05)
			elapsed = 0.0
			awaiting_frame = true
			desktop.eval("if(window.aldoriaHost?.advance)ipc.postMessage(JSON.stringify({type:'frame',dt:%s,state:aldoriaHost.tick(%s)}))" % [dt,dt])

func apply_frame(state: Dictionary, dt: float) -> void:
	$Monde.visible = state.get("active", false)
	if not $Monde.visible or float(state.get("w",0)) <= 0 or float(state.get("h",0)) <= 0:
		return
	var next_id := str(state.zone)
	if next_id != region_id:
		if not region_paths.has(next_id):
			return
		if region != null:
			$Monde.remove_child(region)
			region.queue_free()
		region_id = next_id
		region = load(region_paths[region_id]).instantiate()
		$Monde.add_child(region)
		transmettre_sol()
		last_pos = Vector2.INF
	var ratio := get_viewport_rect().size / Vector2(state.w,state.h)
	$Monde.position = Vector2(state.x,state.y) * ratio
	$Monde.scale = Vector2(state.zoom,state.zoom) * ratio
	update_archer(state, dt)

func transmettre_sol() -> void:
	var sol: Sprite2D = region.get_node("Sol")
	if sol.texture == null:
		return
	var donnees := PackedByteArray()
	var format_image := "image/webp"
	# Dans le projet source, transmettre directement le fichier choisi dans la scène.
	var fond: String = region.image_du_sol
	if FileAccess.file_exists(fond):
		donnees = FileAccess.get_file_as_bytes(fond)
	elif FileAccess.file_exists(fond + ".source"):
		donnees = FileAccess.get_file_as_bytes(fond + ".source")
	# L’export Godot peut contenir uniquement la texture importée.
	if donnees.is_empty():
		var image := sol.texture.get_image()
		if image == null:
			return
		if image.is_compressed() and image.decompress() != OK:
			return
		donnees = image.save_png_to_buffer()
		format_image = "image/png"
	if donnees.is_empty():
		return
	var t := sol.transform
	var rect := sol.get_rect()
	var parametres := [t.x.x, t.x.y, t.y.x, t.y.y, t.origin.x, t.origin.y, rect.position.x, rect.position.y, rect.size.x, rect.size.y]
	var source := "data:" + format_image + ";base64," + Marshalls.raw_to_base64(donnees)
	if web != null:
		web.terrain(region_id, source, JSON.stringify(parametres))
	elif desktop != null:
		desktop.eval("window.aldoriaHost?.terrain(%s,%s,%s)" % [JSON.stringify(region_id),JSON.stringify(source),JSON.stringify(parametres)])
	sol.hide()

func update_archer(state: Dictionary, dt: float) -> void:
	var pos := Vector2(state.px, state.py) * 0.60
	var distance := Vector2.ZERO
	if last_pos.is_finite() and last_pos.distance_to(pos) < 45.0:
		distance = pos - last_pos
	elif acteur.has_method("reset_pose"):
		acteur.position = pos
		acteur.reset_pose()
	last_pos = pos
	bow_active = true
	acteur.modulate = Color(state.get("heroTint", "#ffffff"))
	acteur.body.equipped_bow = state.bow
	acteur.slashing = not state.bow and state.get("swing", 0.0) > 0.0
	acteur.heavy = state.get("heavy", false)
	acteur.attack_phase = float(state.get("swing", 0.0))
	if dt <= 0.0 or state.paused:
		etait_en_visee = false
		return
	acteur.position = pos
	acteur.facing = state.face
	acteur.charging = state.aiming
	acteur.draw_weight = state.pull
	acteur.roll_left = state.roll * acteur.ROLL_TIME
	acteur.release_left = 0.16 if etait_en_visee and not acteur.charging else maxf(0.0, acteur.release_left - dt)
	etait_en_visee = acteur.charging
	acteur.update_pose(dt, distance / dt)
	var viewport_transform := Transform2D(-acteur.facing, Vector2.ZERO)
	viewport_transform.origin = Vector2(48,48) - viewport_transform * pos
	$PortraitArcher.canvas_transform = viewport_transform
	outfit_time += dt
	# Au repos seul le souffle varie. La simulation des appuis continue à chaque tick.
	var cadence := 24.0
	if state.get("lowPresentation", false) and distance.is_zero_approx() and not acteur.charging and not acteur.slashing and acteur.roll_left <= 0 and acteur.release_left <= 0:
		cadence = 12.0
	if outfit_time >= 1.0 / cadence and not capture_pending:
		outfit_time = 0.0
		capture_pending = true
		$PortraitArcher.render_target_update_mode = SubViewport.UPDATE_ONCE
		RenderingServer.frame_post_draw.connect(send_archer, CONNECT_ONE_SHOT)

func send_archer() -> void:
	capture_pending = false
	if not bow_active:
		return
	if surface_portrait != null:
		if web.copyPortrait():
			return
		# Le navigateur ne fournit pas une image avec transparence.
		surface_portrait.queue_free()
		surface_portrait = null
		get_viewport().transparent_bg = false
	var pixels: Image = $PortraitArcher.get_texture().get_image()
	if pixels == null:
		return
	if pixels.get_format() != Image.FORMAT_RGBA8:
		pixels.convert(Image.FORMAT_RGBA8)
	var data := Marshalls.raw_to_base64(pixels.get_data())
	if web != null:
		web.outfit(data)
	elif desktop != null:
		desktop.eval("window.aldoriaHost?.outfit('%s')" % data)

func _exit_tree() -> void:
	if web != null:
		web.close()
