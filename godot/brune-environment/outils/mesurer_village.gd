extends SceneTree
## Mesure la scène complète en rendu natif pendant un parcours reproductible.
const Village = preload("res://village_circulaire.gd")
var intervalles: Array[float] = []
var appels: Array[int] = []
var primitives: Array[int] = []
var dernier := 0

func _initialize() -> void:
	mesurer.call_deferred()

func mesurer() -> void:
	assert(DisplayServer.get_name() != "headless")
	Engine.max_fps = 0
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	root.size = Vector2i(1280, 720)
	var brune: Village = preload("res://village_circulaire.tscn").instantiate()
	var args := OS.get_cmdline_user_args()
	brune.ombres_directionnelles = not args.has("--leger")
	root.add_child(brune)
	await process_frame
	brune.routine_brom.pause = 120.0
	for i in 45:
		await process_frame
	var depart := brune.joueur.global_position
	RenderingServer.frame_post_draw.connect(echantillon)
	if not await marcher_vers(brune, Vector3(0.067, 0, 3.58)):
		push_error("La mesure n’a pas atteint la fontaine.")
		quit(1)
		return
	assert(brune.fontaine_rejointe, str(brune.joueur.global_position))
	var forge := brune.brom.get_parent_node_3d()
	var parvis := forge.to_global(Vector3(-0.95, -forge.position.y, -4.13))
	for point: Vector3 in [Vector3(0.1, 0, 4.75), Vector3(4.0, 0, 4.7), Vector3(6.6, 0, 2.45), parvis]:
		if not await marcher_vers(brune, point):
			push_error("La mesure n’a pas atteint le point " + str(point))
			quit(1)
			return
	RenderingServer.frame_post_draw.disconnect(echantillon)
	assert(intervalles.size() > 25)
	for serie in [intervalles, appels, primitives]:
		serie.sort()
	var mediane := intervalles.size() / 2
	var p95 := floori(intervalles.size() * 0.95)
	print("BRUNE_MESURE ", JSON.stringify({
		"fenetre": str(root.size), "nombre": intervalles.size(), "distance_depart_arrivee_m": depart.distance_to(brune.joueur.global_position),
		"ombres": brune.ombres_directionnelles, "ms_image_mediane": intervalles[mediane], "ms_image_p95": intervalles[p95],
		"appels_mediane": appels[mediane], "appels_maximum": appels.back(),
		"primitives_mediane": primitives[mediane], "primitives_maximum": primitives.back()
	}))
	await RenderingServer.frame_post_draw
	for arg in args:
		if arg.ends_with(".png"):
			assert(root.get_texture().get_image().save_png(arg) == OK)
	quit()


func echantillon() -> void:
	var instant := Time.get_ticks_usec()
	if dernier > 0:
		intervalles.append((instant - dernier) / 1000.0)
		appels.append(int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)))
		primitives.append(int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)))
	dernier = instant

func marcher_vers(brune: Village, destination: Vector3) -> bool:
	var atteint := false
	for i in 340:
		var ecart := destination - brune.joueur.position
		atteint = ecart.length() < 0.16
		if atteint:
			break
		tenir_direction(ecart.normalized().rotated(Vector3.UP, -brune.lacet))
		await physics_frame
		await RenderingServer.frame_post_draw
	tenir_direction(Vector3.ZERO)
	return atteint

func tenir_direction(direction: Vector3) -> void:
	for paire in [[&"maquette_nord", -direction.z], [&"maquette_sud", direction.z],
			[&"maquette_ouest", -direction.x], [&"maquette_est", direction.x]]:
		if paire[1] > 0.01:
			Input.action_press(paire[0], paire[1])
		else:
			Input.action_release(paire[0])
