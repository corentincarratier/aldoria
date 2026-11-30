extends "res://camera-3d/cour.gd"
## Le profil est un acteur de comparaison. Le héros et les règles V1 pilotent la partie.

const STUDIO = preload("res://studio/Humanoide.glb")
const CATEGORIES := ["morphologie", "visage", "coiffure", "barbe", "carnation",
	"vetement", "accessoire", "animation"]
const EMPLACEMENT := Vector3(7.5, 0, 5.1)
var personnage: Node3D
var lecteur: AnimationPlayer
var controle_web := false

func _ready() -> void:
	super._ready()
	var catalogue: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://studio/catalogue.json"))
	var profil: Dictionary = catalogue.profils.villageois
	var argument := ""
	if OS.has_feature("web"):
		var value = JavaScriptBridge.eval("new URLSearchParams(location.search).get('profil') || ''")
		argument = str(value)
	else:
		for value in OS.get_cmdline_user_args():
			if value.begins_with("--profil="):
				argument = FileAccess.get_file_as_string(value.trim_prefix("--profil="))
	if not argument.is_empty() and argument.length() <= 8192:
		var candidat = JSON.parse_string(argument)
		if profil_valide(candidat, catalogue):
			profil = candidat
	personnage = STUDIO.instantiate()
	personnage.position = EMPLACEMENT
	personnage.rotation.y = .65
	decor.add_child(personnage)
	composer(catalogue, profil)
	lecteur = personnage.find_children("*", "AnimationPlayer", true, false)[0]
	var geste: String = profil.animation
	var animation := lecteur.get_animation(geste).duplicate() as Animation
	for piste in animation.get_track_count():
		if animation.track_get_type(piste) != Animation.TYPE_POSITION_3D:
			continue
		if animation.track_get_path(piste).get_concatenated_subnames() != &"Root":
			continue
		for cle in animation.track_get_key_count(piste):
			var pos: Vector3 = animation.track_get_key_value(piste, cle)
			animation.track_set_key_value(piste, cle, Vector3(0, pos.y, 0))
	if catalogue.animation[geste].get("boucle", false):
		animation.loop_mode = Animation.LOOP_LINEAR
	var prises := AnimationLibrary.new()
	prises.add_animation(geste, animation)
	lecteur.add_animation_library(&"studio", prises)
	lecteur.play("studio/" + geste)
	if OS.has_feature("web"):
		controle_web = JavaScriptBridge.eval("new URLSearchParams(location.search).has('controle-camera')")
	if controle_web:
		var actifs: Array = []
		for node in personnage.find_children("*", "MeshInstance3D", true, false):
			if node.visible and (str(node.name).begins_with("Studio_") or node.name == &"Carmine_Sword"):
				actifs.append(str(node.name))
		JavaScriptBridge.eval("window.aldoriaStudioPret = " + JSON.stringify({
			"geste": geste, "actifs": actifs, "echelle": [personnage.scale.x, personnage.scale.y, personnage.scale.z],
		}))

func profil_valide(profil, catalogue: Dictionary) -> bool:
	if not profil is Dictionary or profil.get("version") != catalogue.version:
		return false
	for categorie in CATEGORIES:
		var choix = profil.get(categorie)
		if not choix is String or not catalogue[categorie].has(choix):
			return false
	return true

func composer(catalogue: Dictionary, profil: Dictionary) -> void:
	var dimensions: Array = catalogue.morphologie[profil.morphologie].echelle
	personnage.scale = Vector3(dimensions[0], dimensions[1], dimensions[2]) * .73
	var actifs := {}
	var masquables := {"Carmine_Bow": true, "Carmine_Arrow": true}
	var teintes := {}
	for categorie in CATEGORIES:
		var option: Dictionary = catalogue[categorie][profil[categorie]]
		teintes.merge(option.get("teintes", {}))
		for nom in option.get("objets", []):
			actifs[nom] = true
		for autre in catalogue[categorie].values():
			for nom in autre.get("objets", []):
				masquables[nom] = true
	var variations := {}
	var forme: float = catalogue.visage[profil.visage].forme
	var silhouette: String = catalogue.morphologie[profil.morphologie].get("forme", "")
	for node in personnage.find_children("*", "MeshInstance3D", true, false):
		var fragment := node as MeshInstance3D
		if masquables.has(str(fragment.name)):
			fragment.visible = actifs.has(str(fragment.name))
		for nom in ["Epaules", "Ventre"]:
			var index := fragment.find_blend_shape_by_name(nom)
			if index >= 0:
				fragment.set_blend_shape_value(index, 1.0 if nom == silhouette else 0.0)
		var carree := fragment.find_blend_shape_by_name("MachoireCarree")
		if carree >= 0:
			fragment.set_blend_shape_value(carree, maxf(0, forme))
			fragment.set_blend_shape_value(fragment.find_blend_shape_by_name("MachoireFine"), maxf(0, -forme / .7))
		for i in fragment.mesh.get_surface_count():
			var materiau := fragment.mesh.surface_get_material(i) as StandardMaterial3D
			if not materiau or not teintes.has(materiau.resource_name):
				continue
			if not variations.has(materiau):
				var variante := materiau.duplicate() as StandardMaterial3D
				variante.albedo_color = Color.html(teintes[materiau.resource_name])
				variations[materiau] = variante
			fragment.set_surface_override_material(i, variations[materiau])

func apply_frame(state: Dictionary, dt: float) -> void:
	super.apply_frame(state, dt)
	var orbite = state.get("orbite")
	if orbite is Dictionary:
		lecteur.speed_scale = 0.0 if orbite.hero.paused else 1.0
	else:
		super.apply_frame_v1(state, dt)

func sonder_rendu() -> void:
	super.sonder_rendu()
	if controle_web and decor.visible:
		var dimensions := get_viewport_rect().size
		var position_ecran := camera_3d.unproject_position(personnage.position) / dimensions
		JavaScriptBridge.eval("window.aldoriaStudioPose = " + JSON.stringify({
			"phase": lecteur.current_animation_position,
			"position": [position_ecran.x, position_ecran.y],
		}))
