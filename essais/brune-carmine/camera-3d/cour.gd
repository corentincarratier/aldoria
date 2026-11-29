extends "res://jeu.gd"

const DECOR = preload("res://camera-3d/decor.gd")
const CARMINE = preload("res://carmine-anime/Carmine-anime.tscn")
const ECHELLE := 0.01
const DISTANCE := 19.0

var decor: Node3D
var camera_3d: Camera3D
var avatar: Node3D
var avatar_pos := Vector3.INF
var prise := ""
var coup := 0
var cibles: Dictionary = {}
var instrumenter := false

func _ready() -> void:
	decor = DECOR.new()
	add_child(decor)
	camera_3d = Camera3D.new()
	camera_3d.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera_3d.keep_aspect = Camera3D.KEEP_HEIGHT
	camera_3d.far = 65.0
	camera_3d.current = true
	add_child(camera_3d)
	avatar = CARMINE.instantiate()
	avatar.scale = Vector3.ONE*.73
	decor.add_child(avatar)
	super._ready()
	if OS.has_feature("web"):
		instrumenter = JavaScriptBridge.eval("new URLSearchParams(location.search).has('controle-camera')")

func apply_frame(state: Dictionary, dt: float) -> void:
	$Monde.hide()
	var orbite = state.get("orbite")
	decor.visible = orbite is Dictionary
	camera_3d.current = decor.visible
	if not decor.visible:
		return
	var focus := Vector3(orbite.x,0,orbite.y)*ECHELLE
	camera_3d.rotation = Vector3(-deg_to_rad(orbite.angle),orbite.lacet,0)
	camera_3d.position = focus+camera_3d.basis.z*DISTANCE
	camera_3d.size = orbite.hauteur*ECHELLE
	animer_heros(orbite.hero)
	actualiser_cibles(orbite.cibles)
	decor.image(camera_3d,avatar.position,dt,orbite.t)
	if instrumenter and web != null:
		var sonde := camera_3d.unproject_position(avatar.position)
		var dimensions := get_viewport_rect().size
		var opacites: Array = decor.occultants.map(func(o): return o.opacite)
		web.courCameraDebug(JSON.stringify({"projection":[sonde.x/dimensions.x,sonde.y/dimensions.y],
			"opacites":opacites,"angle":orbite.angle,"fps":Engine.get_frames_per_second(),
			"animation":prise}))

func animer_heros(hero: Dictionary) -> void:
	var position_hero := Vector3(hero.x,0,hero.y)*ECHELLE
	var mobile := avatar_pos != Vector3.INF and avatar_pos.distance_to(position_hero) > .0005
	avatar_pos = position_hero
	avatar.position = position_hero
	avatar.rotation.y = PI/2-hero.face
	avatar.animation_player.speed_scale = 0.0 if hero.paused else 1.0
	var geste := "idle"
	if hero.roll > 0:
		geste = "roll"
	elif hero.swinging:
		geste = "sword"
	elif mobile:
		geste = "walk" if hero.slow else "run"
	if prise != geste or (geste == "sword" and hero.swing != coup):
		avatar.jouer(geste)
		prise = geste
	coup = hero.swing
	# Les boucles de présentation peuvent inclure une translation du squelette.
	# Dans la cour, la position de V1 fait autorité, y compris pendant la roulade.
	if avatar.ossature:
		var racine: int = avatar.ossature.find_bone("Root")
		if racine >= 0:
			var pose: Vector3 = avatar.ossature.get_bone_pose_position(racine)
			var repos: Vector3 = avatar.ossature.get_bone_rest(racine).origin
			pose.x = repos.x
			pose.z = repos.z
			avatar.ossature.set_bone_pose_position(racine,pose)

func actualiser_cibles(etat: Array) -> void:
	var actifs := {}
	for cible in etat:
		var id := str(cible.id)
		if not cibles.has(id):
			var node: Node3D = decor.construire_cible()
			decor.add_child(node)
			cibles[id] = node
		cibles[id].position = Vector3(cible.x,0,cible.y)*ECHELLE
		cibles[id].rotation.y = PI/2-cible.face
		actifs[id] = true
	for id in cibles.keys():
		if not actifs.has(id):
			cibles[id].queue_free()
			cibles.erase(id)
