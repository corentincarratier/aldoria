extends "res://hameau.gd"

const Decor = preload("res://village_decor.gd")
const RAYON_PLACE := 6.45

# Nom du bâti, avancement du seuil, signe du Z local de la façade et raccord à la place.
const BATIMENTS := [
	["Longère nord", 2.05, 1, Vector2(-5.4, -1.6)],
	["Maison nord-ouest", 1.95, 1, Vector2(-3.8, -4.7)],
	["Tour", 1.6, 1, Vector2(-1.6, -5.7)],
	["Maison près de la place", 2.0, 1, Vector2(3.1, -4.8)],
	["Grande maison nord-est", 2.5, 1, Vector2(5.1, -3.2)],
	["Chaumière est", 2.0, 1, Vector2(5.7, -0.9)],
	["Chaumière sud-ouest", 2.0, -1, Vector2(-4.8, 3.9)],
	["Maison sud-ouest", 1.9, -1, Vector2(-2.6, 7.4)],
	["Longère sud-est", 2.05, -1, Vector2(-1.3, 7.3)],
	["Forge de Brom", 2.05, -1, Vector2(4.7, 3.8)],
]

var vue_village := false
var zoom_jeu := 19.0
var chemins: Array[Curve2D] = []
var largeurs: Array[float] = []

func _ready() -> void:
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
		ajouter_chemin(seuil - direction * 0.28, direction * degagement, arrivee, (seuil - arrivee).normalized(), 2.1 if i == 9 else 1.65)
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
	decor.sol(chemins, largeurs, RAYON_PLACE)
	# Les rochers conservent leurs volumes de collision existants.
	for i in range(1, 4):
		decor.rocher($Volumes.get_node("Rocher %d" % i))
	decor.arbre_des_etoiles(fontaine)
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
	$WorldEnvironment.environment = environnement
	var aide := Label.new()
	aide.text = "G · Vue d’ensemble  |  F1 · Aide"
	$Interface/Aide/Lignes.add_child(aide)
	super._ready()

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
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_F1:
			$Interface/Aide.visible = not $Interface/Aide.visible
			return
		if event.physical_keycode == KEY_G:
			if vue_village:
				quitter_vue_village()
			else:
				zoom_jeu = zoom
				zoom = 40.0
				vue_village = true
			return
		if event.physical_keycode in [KEY_R, KEY_T, KEY_F4] or event.keycode == KEY_F4:
			quitter_vue_village()
	super._unhandled_input(event)

func quitter_vue_village() -> void:
	if vue_village:
		vue_village = false
		zoom = zoom_jeu

func cadrer() -> void:
	super.cadrer()
	if vue_village:
		camera.position = Vector3(0, 0, 0.8) + camera.basis.z * DISTANCE_CAMERA
