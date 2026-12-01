extends "res://hameau.gd"

const Decor = preload("res://village_decor.gd")
const RoutineBrom = preload("res://routine_brom.gd")
const FONTAINE_PATINEE := preload("res://bibliotheque/fontaine-patinee.tscn")
const ECHELLE_BASSIN := 0.92
const PARVIS := [
	Vector2(-7.009, -2.19), Vector2(-5.667, -3.79), Vector2(-2.739, -4.527),
	Vector2(0.189, -4.048), Vector2(3.117, -4.712), Vector2(5.679, -2.965),
	Vector2(6.472, -0.468), Vector2(6.045, 2.582), Vector2(5.313, 4.488),
	Vector2(2.568, 5.866), Vector2(-0.811, 5.817), Vector2(-3.996, 5.189),
	Vector2(-6.741, 3.455), Vector2(-7.253, 0.639),
]
const TANGAGE_INITIAL := deg_to_rad(-12.0)
const MAISONS_COLOMBAGES := {
	"Longère nord": &"Brun fumé et terre cuite",
	"Maison nord-ouest": &"Noyer et ardoise",
	"Maison près de la place": &"Chêne et prune",
	"Grande maison nord-est": &"Brun fumé et terre cuite",
	"Chaumière est": &"Chêne clair et mousse",
	"Chaumière sud-ouest": &"Noyer et ardoise",
	"Maison sud-ouest": &"Chêne clair et mousse",
	"Longère sud-est": &"Chêne et prune",
}

# Nom du bâti, avancement du seuil, signe du Z local de la façade et raccord à la place.
const BATIMENTS := [
	["Longère nord", 2.05, 1, Vector2(-5.911, -0.407)],
	["Maison nord-ouest", 1.95, 1, Vector2(-13.292, -6.803)],
	["Tour", 1.6, 1, Vector2(-5.057, -2.99)],
	["Maison près de la place", 2.0, 1, Vector2(2.385, -3.236)],
	["Grande maison nord-est", 2.5, 1, Vector2(5.008, -2.129)],
	["Chaumière est", 2.0, 1, Vector2(12.389, -4.368)],
	["Chaumière sud-ouest", 2.0, -1, Vector2(-5.972, 2.729)],
	["Maison sud-ouest", 1.9, -1, Vector2(-3.837, 4.513)],
	["Longère sud-est", 2.05, -1, Vector2(3.91, 4.944)],
	["Forge de Brom", 2.05, -1, Vector2(5.618, 1.069)],
]
@export var ombres_directionnelles := true
@export var bosquets_historiques := true
@export var contour_place := PackedVector2Array(PARVIS)
@export var palettes_maison: Dictionary = MAISONS_COLOMBAGES.duplicate()
var vue_village := false
var vue_epaule := true
var tangage := TANGAGE_INITIAL
var volume_camera := SphereShape3D.new()
var zoom_jeu := 16.0
var routine_brom: RoutineBrom
var chemins: Array[Curve2D] = []
var largeurs: Array[float] = []

func _ready() -> void:
	volume_camera.radius = 0.20
	$Terrain.queue_free()
	$Chemins.queue_free()
	$Limites.queue_free()
	for repere in $Repères.get_children():
		if repere != depart:
			repere.queue_free()
	cote = 60.0
	$"Volumes/Fontaine/Repère".hide()
	$"Volumes/Forge de Brom/Repère".hide()
	$"Volumes/Chaumière est/Repère".hide()
	var decor := Decor.new()
	decor.name = "Décor du village"
	add_child(decor)
	for i in BATIMENTS.size():
		var lot: Array = BATIMENTS[i]
		var volume: Node3D = $Volumes.get_node(lot[0])
		var centre := Vector2(volume.position.x, volume.position.z)
		var direction := Vector2(volume.basis.z.x, volume.basis.z.z) * float(lot[2])
		var seuil := centre + direction * float(lot[1])
		var arrivee: Vector2 = lot[3]
		var depart_seuil := seuil + direction * (-0.12 if i == 9 else 0.19)
		var degagement := minf(3.0, depart_seuil.distance_to(arrivee) * 0.49)
		ajouter_chemin(depart_seuil, direction * degagement, arrivee, (seuil - arrivee).normalized(), 2.1 if i == 9 else 1.65)
		if i == 9:
			decor.forge(volume)
		elif i == 2:
			decor.tour(volume)
		else:
			var palette: StringName = palettes_maison.get(lot[0], MAISONS_COLOMBAGES[lot[0]])
			var corps := chaumiere_agrandie if i == 5 else volume
			decor.maison_colombages(corps, lot[2], palette)
			if corps == chaumiere_agrandie:
				decor.maison_colombages(chaumiere_originale, lot[2], palette)
	ajouter_chemin(Vector2(1.897, 29.359), Vector2(-3.904, -8.61), Vector2(0.189, 5.005), Vector2(0.671, 7.38), 2.18)
	ajouter_chemin(Vector2(-0.299, -29.681), Vector2(-2.44, 13.53), Vector2(-1.153, -3.236), Vector2(1.171, -7.011), 1.92)
	ajouter_chemin(Vector2(-29.335, -4.712), Vector2(12.2, -2.276), Vector2(-5.667, -3.298), Vector2(-4.758, -5.781), 1.85)
	ajouter_chemin(Vector2(12.694, -4.405), Vector2(-3.172, -1.107), Vector2(4.947, -1.698), Vector2(1.586, -0.738), 1.72)
	decor.sol(chemins, largeurs, contour_place if contour_place.size() >= 3 else PackedVector2Array(PARVIS), BATIMENTS.size())
	installer_fontaine()
	distance_source = 3.08
	# Les rochers conservent leurs volumes de collision existants.
	for i in range(1, 4):
		decor.rocher($Volumes.get_node("Rocher %d" % i))
	decor.arbre_des_etoiles(fontaine)
	for i in BATIMENTS.size():
		decor.caisses_du_bati($Volumes.get_node(BATIMENTS[i][0]), i)
	decor.mobilier($"Mobilier éditable", bosquets_historiques)
	configurer_duel()
	zoom = zoom_jeu
	$Soleil.shadow_enabled = ombres_directionnelles
	$Soleil.directional_shadow_max_distance = 90.0
	$Soleil.shadow_opacity = 0.78
	$Soleil.light_energy = 0.81
	$Soleil.light_color = Color("#fff1da")
	var environnement: Environment = $WorldEnvironment.environment.duplicate()
	environnement.ambient_light_energy = 0.58
	environnement.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	var ciel := Sky.new()
	var lumiere_jour := ProceduralSkyMaterial.new()
	lumiere_jour.sky_top_color = Color("#6f9fb9")
	lumiere_jour.sky_horizon_color = Color("#dce8df")
	lumiere_jour.ground_horizon_color = lumiere_jour.sky_horizon_color
	lumiere_jour.ground_bottom_color = Color("#829369")
	ciel.sky_material = lumiere_jour
	environnement.sky = ciel
	environnement.background_mode = Environment.BG_SKY
	$WorldEnvironment.environment = environnement
	var aide := Label.new()
	aide.text = "G · Vue d’ensemble  |  F1 · Aide"
	var touches: Label = $Interface/Aide/Lignes/Touches
	touches.text = touches.text.replace("Clic droit maintenu · Orbite", "Clic droit + souris · Orienter la caméra")
	$Interface/Aide/Lignes.add_child(aide)
	super._ready()
	routine_brom = RoutineBrom.new(brom)
	indiquer_inclinaison()

func installer_fontaine() -> void:
	$"Volumes/Fontaine/Bassin".hide()
	for nom in ["CollisionEst", "CollisionOuest", "CollisionNord", "CollisionSud"]:
		var ancien := fontaine.get_node(nom) as CollisionShape3D
		ancien.disabled = true
	var modele := FONTAINE_PATINEE.instantiate() as Node3D
	modele.name = "FontainePatinee"
	modele.position.y = -fontaine.position.y
	modele.scale = Vector3.ONE * ECHELLE_BASSIN
	fontaine.add_child(modele)
	for noeud in modele.find_children("*surface*", "MeshInstance3D", true, false):
		var eau := noeud as MeshInstance3D
		var couleur := (eau.get_active_material(0) as StandardMaterial3D).albedo_color
		var matiere := ShaderMaterial.new()
		matiere.shader = preload("res://eau_fontaine.gdshader")
		matiere.set_shader_parameter("bassin_patine", true)
		matiere.set_shader_parameter("profond", couleur)
		matiere.set_shader_parameter("reflet", couleur.lightened(0.20))
		eau.material_override = matiere

func ajouter_chemin(debut: Vector2, depart_tangent: Vector2, fin: Vector2, fin_tangent: Vector2, largeur: float) -> void:
	var courbe := Curve2D.new()
	courbe.bake_interval = 0.22
	courbe.add_point(debut, Vector2.ZERO, depart_tangent)
	courbe.add_point(fin, fin_tangent)
	chemins.append(courbe)
	largeurs.append(largeur)

func configurer_duel() -> void:
	duel.depart_heros.position = Vector3(9.50, 0, 6.3)
	duel.depart_garde.position = Vector3(15.15, 0, 6.3)
	duel.fin_charge.position = Vector3(8.10, 0, 6.3)
	duel.tracer_charge()

func axe_statures() -> Vector3:
	return brom.get_parent_node_3d().global_basis.x

func peut_parler_a_brom() -> bool:
	if not super.peut_parler_a_brom():
		return false
	var hauteur := Vector3.UP * 1.18
	var rayon := PhysicsRayQueryParameters3D.create(joueur.global_position + hauteur, brom.global_position + hauteur, 1)
	return get_world_3d().direct_space_state.intersect_ray(rayon).is_empty()

func _physics_process(dt: float) -> void:
	var interlocuteur: Node3D = joueur if parole_brom.visible and peut_parler_a_brom() else null
	var suspendu: bool = duel.actif() or cadrage_avant_statures.is_finite()
	routine_brom.avancer(dt, suspendu, interlocuteur if not suspendu else null)
	super._physics_process(dt)
	if parole_brom.visible:
		etape_trajet.text = "Brom · F pour terminer"

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_RIGHT and epaule_active():
		tangage = clampf(tangage - event.relative.y * 0.005, deg_to_rad(-65.0), deg_to_rad(28.0))
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_F1:
			$Interface/Aide.visible = not $Interface/Aide.visible
			return
		match event.physical_keycode:
			KEY_G:
				if vue_village:
					quitter_vue_village()
				else:
					zoom_jeu = zoom
					zoom = 45.0
					vue_village = true
				indiquer_inclinaison()
				return
			KEY_C:
				quitter_vue_village()
				if vue_epaule:
					vue_epaule = false
					angle = INCLINAISON_INITIALE
				elif angle == INCLINAISON_INITIALE:
					angle = INCLINAISON_HAUTE
				else:
					vue_epaule = true
				vue_dessus = false
				indiquer_inclinaison()
				return
			KEY_F:
				if parole_brom.visible:
					parole_brom.hide()
					return
			KEY_R:
				quitter_vue_village()
				routine_brom.reinitialiser()
			KEY_T:
				quitter_vue_village()
				parole_brom.hide()
		if event.keycode == KEY_F4:
			quitter_vue_village()
			parole_brom.hide()
			routine_brom.reinitialiser()
	super._unhandled_input(event)
	if event is InputEventKey and event.pressed:
		if event.physical_keycode == KEY_R and epaule_active():
			lacet = 0.0
			tangage = TANGAGE_INITIAL
			joueur.rotation.y = 0.0
		elif event.physical_keycode == KEY_T and epaule_active():
			lacet = joueur.rotation.y
			tangage = TANGAGE_INITIAL
		indiquer_inclinaison()

func quitter_vue_village() -> void:
	if vue_village:
		vue_village = false
		zoom = zoom_jeu

func epaule_active() -> bool:
	return vue_epaule and not vue_village and not vue_dessus and not cadrage_avant_statures.is_finite()

func indiquer_inclinaison() -> void:
	var vue := "Épaule" if epaule_active() else "%.0f°" % rad_to_deg(inclinaison_active())
	indication_camera.text = "C · Changer de vue  |  " + vue

func cadrer() -> void:
	if not epaule_active():
		camera.projection = Camera3D.PROJECTION_ORTHOGONAL
		super.cadrer()
		if vue_village:
			camera.position = Vector3(0, 0, 0.0) + camera.basis.z * DISTANCE_CAMERA
		return

	if InputMap.has_action("pivoter_gauche") and absf(Input.get_axis("pivoter_droite", "pivoter_gauche")) > 0.01:
		lacet = joueur.rotation.y
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.fov = 55.0
	camera.near = 0.05
	camera.rotation = Vector3(tangage, lacet, 0)
	var pivot := joueur.global_position + Vector3.UP * 1.12
	var recul := clampf(zoom * 0.30, 2.7, 9.0)
	var bras := camera.basis.z * recul + camera.basis.x * 0.64
	bras.y = maxf(bras.y, 0.24 - 1.12)
	var balayage := PhysicsShapeQueryParameters3D.new()
	balayage.shape = volume_camera
	balayage.transform.origin = pivot
	balayage.motion = bras
	balayage.collision_mask = 3
	balayage.exclude = [joueur.get_rid(), (brom as CharacterBody3D).get_rid()]
	var espace := get_world_3d().direct_space_state
	var placement := bras * espace.cast_motion(balayage)[0]
	# Quand le mur prend la place du recul, le cadrage se relève dans l’espace libre.
	var hausse := clampf((2.9 - placement.length()) / 1.9, 0.0, 1.0)
	if hausse > 0.0:
		balayage.transform.origin = pivot + placement
		balayage.motion = Vector3.UP * hausse * 2.8
		placement += balayage.motion * espace.cast_motion(balayage)[0]
	camera.global_position = pivot + placement
	if hausse > 0.0:
		var cible := pivot + camera.basis.x * 0.18
		var orientation := Basis.looking_at(cible - camera.global_position, Vector3.UP)
		camera.basis = camera.basis.slerp(orientation, smoothstep(0.0, 0.5, hausse))
