extends "res://hameau.gd"

const Decor = preload("res://village_decor.gd")
const RAYON_PLACE := 6.6
const ECHELLE_BASSIN := 1.5
const TANGAGE_INITIAL := deg_to_rad(-12.0)

# Nom du bâti, avancement du seuil, signe du Z local de la façade et raccord à la place.
const BATIMENTS := [
	["Longère nord", 2.05, 1, Vector2(-5.4, -1.6)],
	["Maison nord-ouest", 1.95, 1, Vector2(-3.8, -4.7)],
	["Tour", 1.6, 1, Vector2(-1.6, -5.7)],
	["Maison près de la place", 2.0, 1, Vector2(3.1, -4.8)],
	["Grande maison nord-est", 2.5, 1, Vector2(5.1, -3.2)],
	["Chaumière est", 2.0, 1, Vector2(5.7, -0.9)],
	["Chaumière sud-ouest", 2.0, -1, Vector2(-4.15, 3.5)],
	["Maison sud-ouest", 1.9, -1, Vector2(-0.82, 8.85)],
	["Longère sud-est", 2.05, -1, Vector2(-0.43, 7.65)],
	["Forge de Brom", 2.05, -1, Vector2(4.7, 3.8)],
]

var vue_village := false
var vue_epaule := true
var tangage := TANGAGE_INITIAL
var volume_camera := SphereShape3D.new()
var zoom_jeu := 16.0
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
	cote = 48.0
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
		var degagement := 4.5 if i == 9 else 2.4
		var depart_seuil := seuil + direction * (-0.12 if i == 9 else 0.19)
		ajouter_chemin(depart_seuil, direction * degagement, arrivee, (seuil - arrivee).normalized(), 2.1 if i == 9 else 1.65)
		if i == 9:
			decor.forge(volume)
		elif i == 2:
			decor.tour(volume)
		else:
			var corps := chaumiere_agrandie if i == 5 else volume
			decor.maison(corps, lot[2], i)
	ajouter_chemin(Vector2(-2.1, 24), Vector2(-2.7, -7.0), Vector2(0.35, 5.0), Vector2(-1.45, 6), 2.42)
	ajouter_chemin(Vector2(0.5, -24), Vector2(5.2, 9.0), Vector2(0.0, -5.4), Vector2(1.6, -5.5), 2.2)
	ajouter_chemin(Vector2(-24, 3.5), Vector2(8.5, -4.2), Vector2(-5.5, 0.75), Vector2(-5.9, -1.6), 2.15)
	decor.sol(chemins, largeurs, Vector2(fontaine.position.x, fontaine.position.z), RAYON_PLACE, BATIMENTS.size())
	decor.agrandir_fontaine(fontaine, ECHELLE_BASSIN)
	distance_source = 2.4
	# Les rochers conservent leurs volumes de collision existants.
	for i in range(1, 4):
		decor.rocher($Volumes.get_node("Rocher %d" % i))
	decor.arbre_des_etoiles(fontaine)
	for i in BATIMENTS.size():
		decor.caisses_du_bati($Volumes.get_node(BATIMENTS[i][0]), i)
	decor.mobilier()
	configurer_duel()
	zoom = zoom_jeu
	$Soleil.shadow_enabled = true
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
	indiquer_inclinaison()

func ajouter_chemin(debut: Vector2, depart_tangent: Vector2, fin: Vector2, fin_tangent: Vector2, largeur: float) -> void:
	var courbe := Curve2D.new()
	courbe.bake_interval = 0.22
	courbe.add_point(debut, Vector2.ZERO, depart_tangent)
	courbe.add_point(fin, fin_tangent)
	chemins.append(courbe)
	largeurs.append(largeur)

func configurer_duel() -> void:
	duel.depart_heros.position = Vector3(8.0, 0, 4.0)
	duel.depart_garde.position = Vector3(13.65, 0, 4.0)
	duel.fin_charge.position = Vector3(6.6, 0, 4.0)
	duel.tracer_charge()

func axe_statures() -> Vector3:
	return brom.get_parent_node_3d().global_basis.x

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
					zoom = 40.0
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
			KEY_R, KEY_T:
				quitter_vue_village()
		if event.keycode == KEY_F4:
			quitter_vue_village()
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
			camera.position = Vector3(0, 0, 0.8) + camera.basis.z * DISTANCE_CAMERA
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
	balayage.exclude = [joueur.get_rid()]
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
