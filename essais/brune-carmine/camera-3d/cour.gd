extends "res://jeu.gd"

const DECOR = preload("res://camera-3d/decor.gd")
const CARMINE = preload("res://carmine-anime/Carmine-anime.tscn")
const ECHELLE := 0.01
const DISTANCE := 19.0

@export var paves_seuls := false

var decor: Node3D
var camera_3d: Camera3D
var avatar: Node3D
var avatar_pos := Vector3.INF
var cap_marche := -PI/2
var prise := ""
var coup := 0
var cibles: Dictionary = {}
var racine := -1

func _ready() -> void:
	decor = DECOR.new()
	decor.paves_seuls = paves_seuls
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
	preparer_animations()
	super._ready()
	if OS.has_feature("web"):
		if JavaScriptBridge.eval("new URLSearchParams(location.search).has('controle-camera')"):
			RenderingServer.frame_pre_draw.connect(sonder_rendu)

func preparer_animations() -> void:
	var squelette: Skeleton3D = avatar.ossature
	racine = squelette.find_bone("Root")
	var repos := squelette.get_bone_rest(racine).origin
	var lecteur: AnimationPlayer = avatar.animation_player
	var originale := lecteur.get_animation_library(&"")
	var sur_place := AnimationLibrary.new()
	# Retirer la translation horizontale à la source, avant le mélange des poses.
	# Les prises de l’atelier gardent leurs pistes et la verticale reste animée.
	for nom in originale.get_animation_list():
		var animation := originale.get_animation(nom).duplicate() as Animation
		for piste in animation.get_track_count():
			if animation.track_get_type(piste) != Animation.TYPE_POSITION_3D:
				continue
			var chemin := animation.track_get_path(piste)
			if chemin.get_concatenated_subnames() != &"Root":
				continue
			for cle in animation.track_get_key_count(piste):
				var position: Vector3 = animation.track_get_key_value(piste, cle)
				animation.track_set_key_value(piste, cle, Vector3(repos.x,position.y,repos.z))
		sur_place.add_animation(nom, animation)
	lecteur.stop()
	lecteur.remove_animation_library(&"")
	lecteur.add_animation_library(&"", sur_place)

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

func sonder_rendu() -> void:
	if not decor.visible or web == null or prise.is_empty():
		return
	var sonde := camera_3d.unproject_position(avatar.position)
	var dimensions := get_viewport_rect().size
	var opacites: Array = decor.occultants.map(func(o): return o.opacite)
	var squelette: Skeleton3D = avatar.ossature
	var ecart := squelette.get_bone_pose_position(racine) - squelette.get_bone_rest(racine).origin
	web.courCameraDebug(JSON.stringify({"projection":[sonde.x/dimensions.x,sonde.y/dimensions.y],
		"opacites":opacites,"angle":roundi(-camera_3d.rotation_degrees.x),
		"fps":Engine.get_frames_per_second(),"animation":prise,
		"phase":avatar.animation_player.current_animation_position,
		"direction":PI/2-avatar.rotation.y,
		"ecartRacine":Vector2(ecart.x,ecart.z).length()}))

func animer_heros(hero: Dictionary) -> void:
	var position_hero := Vector3(hero.x,0,hero.y)*ECHELLE
	var deplacement := position_hero-avatar_pos if avatar_pos != Vector3.INF else Vector3.ZERO
	var mobile := deplacement.length() > .0005
	avatar_pos = position_hero
	avatar.position = position_hero
	var direction: float = hero.face
	if paves_seuls:
		if mobile:
			cap_marche = atan2(deplacement.z,deplacement.x)
		direction = cap_marche
	avatar.rotation.y = PI/2-direction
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
