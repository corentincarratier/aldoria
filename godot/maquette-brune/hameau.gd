extends Node3D

const HAUTEUR_VUE := 16.0
const DISTANCE_CAMERA := 48.0
const VITESSE_MARCHE := 1.85
const FOULEE_MARCHE := 1.15
const FOULEE_COURSE := 2.48
const VITESSE_COURSE := 5.0
const INCLINAISON_INITIALE := deg_to_rad(55.0)
const INCLINAISON_HAUTE := deg_to_rad(65.0)
const DISTANCE_ROULADE := 4.20
const DUREE_ROULADE := 33.0 / 60.0
const REPRISE_ESQUIVE := 0.9

const DISTANCE_BROM := 1.55

@onready var joueur: CharacterBody3D = $Joueur
@onready var camera: Camera3D = $Camera3D
@onready var depart: Marker3D = $Repères/Depart
@onready var mesure: Label = $Interface/Mesure
@onready var comparaison: Label = $Interface/Aide/Lignes/Comparaison
@onready var indication_camera: Label = $Interface/Aide/Lignes/Inclinaison
@onready var duel = $DuelForge
@onready var fontaine: StaticBody3D = $Volumes/Fontaine
@onready var brom: Node3D = $"Volumes/Forge de Brom/Brom"
@onready var panneau_trajet: PanelContainer = $Interface/Trajet
@onready var etape_trajet: Label = $Interface/Trajet/Lignes/Etape
@onready var parole_brom: Label = $Interface/Trajet/Lignes/Parole
@onready var chaumiere_originale: StaticBody3D = $"Volumes/Chaumière est/Originale"
@onready var chaumiere_agrandie: StaticBody3D = $"Volumes/Chaumière est/Agrandie"
var cote := 32.0
var distance_source := 1.9
var angle := INCLINAISON_INITIALE
var vue_dessus := false
var lacet := 0.0
var zoom := HAUTEUR_VUE
var cadrage_avant_statures := Vector2.INF
var marche := 0.0
var cap_deplacement := 0.0
var direction_esquive := Vector3.ZERO
var temps_esquive := 0.0
var reprise_esquive := 0.0
var course_active := false
var demande_esquive := false
var tir_demande := Vector2.INF
var fontaine_rejointe := false
var brom_rencontre := false

@onready var animation_carmine: AnimationPlayer = $Joueur/Carmine.find_children("*","AnimationPlayer",true,false)[0]

@onready var collision_joueur: CollisionShape3D = $Joueur/CollisionShape3D
var trace_hitbox: MeshInstance3D

func preparer_trace_hitbox() -> void:
	trace_hitbox = MeshInstance3D.new()
	var demi := (collision_joueur.shape as BoxShape3D).size * 0.5
	var ruban := ImmediateMesh.new()
	var couleur := StandardMaterial3D.new()
	couleur.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	couleur.albedo_color = Color(0.12, 1.0, 0.56)
	couleur.no_depth_test = true
	couleur.cull_mode = BaseMaterial3D.CULL_DISABLED
	couleur.render_priority = 1
	ruban.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP, couleur)
	for coin: Vector2 in [Vector2(-1,-1), Vector2(1,-1), Vector2(1,1), Vector2(-1,1), Vector2(-1,-1)]:
		for retrait: float in [0.0, 0.025]:
			ruban.surface_add_vertex(Vector3(coin.x*(demi.x-retrait), -demi.y+0.012, coin.y*(demi.z-retrait)))
	ruban.surface_end()
	trace_hitbox.mesh = ruban
	trace_hitbox.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	trace_hitbox.hide()
	collision_joueur.add_child(trace_hitbox)

func _ready() -> void:
	var animation_brom: AnimationPlayer = brom.get_node("Modele").find_children("*", "AnimationPlayer", true, false)[0]
	animation_brom.get_animation("Repos").loop_mode = Animation.LOOP_LINEAR
	animation_brom.play("Repos")
	preparer_trace_hitbox()
	animation_carmine.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	for prise in ["repos", "marche", "course"]:
		animation_carmine.get_animation(prise).loop_mode = Animation.LOOP_LINEAR
	animation_carmine.play("repos")
	joueur.position = depart.position
	cadrer()
	associer_commandes()
	actualiser_trajet()

func associer_commandes() -> void:
	for definition in [[&"maquette_nord",KEY_W,KEY_UP],[&"maquette_sud",KEY_S,KEY_DOWN],
			[&"maquette_ouest",KEY_A,KEY_LEFT],[&"maquette_est",KEY_D,KEY_RIGHT]]:
		if InputMap.has_action(definition[0]):
			continue
		InputMap.add_action(definition[0])
		for code in definition.slice(1):
			var touche := InputEventKey.new()
			touche.physical_keycode = code
			InputMap.action_add_event(definition[0],touche)

	for liaison in [[&"maquette_ouest", JOY_AXIS_LEFT_X, -1.0], [&"maquette_est", JOY_AXIS_LEFT_X, 1.0], [&"maquette_nord", JOY_AXIS_LEFT_Y, -1.0], [&"maquette_sud", JOY_AXIS_LEFT_Y, 1.0]]:
		var manche := InputEventJoypadMotion.new()
		manche.axis = liaison[1]
		manche.axis_value = liaison[2]
		InputMap.action_add_event(liaison[0], manche)
	associer_rotation(&"pivoter_gauche", KEY_J)
	associer_rotation(&"pivoter_droite", KEY_L)

func associer_rotation(nom: StringName, touche: Key) -> void:
	if not InputMap.has_action(nom):
		InputMap.add_action(nom)
		var evenement := InputEventKey.new()
		evenement.physical_keycode = touche
		InputMap.action_add_event(nom, evenement)

func _physics_process(dt: float) -> void:
	var axe := Input.get_vector("maquette_ouest","maquette_est","maquette_nord","maquette_sud")
	var direction := Vector3(axe.x,0,axe.y).rotated(Vector3.UP,lacet)
	var pivot := Input.get_axis("pivoter_droite", "pivoter_gauche")
	if temps_esquive <= 0.0:
		if absf(pivot) > 0.01:
			joueur.rotation.y += pivot * TAU * dt / 1.5
			cap_deplacement = joueur.rotation.y
			direction = -joueur.basis.z * axe.length()
		elif direction.length_squared() > 0.0001:
			var cible := atan2(-direction.x, -direction.z)
			var avance := direction.length()
			joueur.rotation.y = rotate_toward(joueur.rotation.y, cible, 10.0 * dt)
			if joueur.velocity.length_squared() < 0.001 or absf(angle_difference(cap_deplacement, cible)) > 2.7:
				cap_deplacement = cible
			else:
				cap_deplacement = rotate_toward(cap_deplacement, cible, 10.0 * dt)
			direction = Vector3.FORWARD.rotated(Vector3.UP, cap_deplacement) * avance
	var vitesse := VITESSE_COURSE if course_active else VITESSE_MARCHE
	reprise_esquive = maxf(0.0,reprise_esquive-dt)
	if demande_esquive and reprise_esquive <= 0.0:
		direction_esquive = direction.normalized() if direction.length_squared() > 0.01 else -joueur.basis.z
		animation_carmine.play("roulade", 0.055, animation_carmine.get_animation("roulade").length / DUREE_ROULADE)
		temps_esquive = DUREE_ROULADE
		cap_deplacement = atan2(-direction_esquive.x, -direction_esquive.z)
		reprise_esquive = REPRISE_ESQUIVE
	demande_esquive = false
	var en_roulade := temps_esquive > 0.0
	var pas_roulade := minf(temps_esquive, dt)
	if en_roulade:
		var debut := 1.0 - temps_esquive / DUREE_ROULADE
		temps_esquive = maxf(0.0, temps_esquive - pas_roulade)
		var fin := 1.0 - temps_esquive / DUREE_ROULADE
		var avance := distance_roulade(fin) - distance_roulade(debut)
		joueur.rotation.y = rotate_toward(joueur.rotation.y, cap_deplacement, 16.0 * dt)
		joueur.velocity = (direction_esquive * avance + direction * vitesse * (dt - pas_roulade)) / dt
	else:
		joueur.velocity = direction * vitesse
	var ancien := joueur.position
	joueur.move_and_slide()
	var distance_parcourue := joueur.position.distance_to(ancien)
	marche += distance_parcourue
	var prise := "repos"
	if joueur.position.distance_squared_to(ancien) > 0.000001:
		prise = "course" if course_active else "marche"
	if en_roulade:
		animation_carmine.advance(pas_roulade)
		if temps_esquive <= 0.0:
			prise = "repos" if axe.length_squared() < 0.001 else ("course" if course_active else "marche")
			animation_carmine.play(prise, 0.10)
			animation_carmine.advance(dt - pas_roulade)
	else:
		actualiser_animation(prise)
		if prise in ["marche", "course"]:
			var foulee := FOULEE_COURSE if course_active else FOULEE_MARCHE
			animation_carmine.advance(distance_parcourue / foulee * animation_carmine.current_animation_length)
		else:
			animation_carmine.advance(dt)

	mesure.text = "%d × %d m  ·  Parcouru %.1f m  ·  Depuis le départ %.1f m" % [
		cote,cote,marche,joueur.position.distance_to(depart.position)]
	cadrer()
	duel.avancer(dt,joueur,ancien)
	if not duel.actif():
		actualiser_trajet()
	if tir_demande.is_finite():
		duel.tirer(joueur,camera,tir_demande)
		tir_demande = Vector2.INF

func distance_roulade(t: float) -> float:
	# Courbe de translation du bassin de la prise Blender, appliquée au corps physique.
	return DISTANCE_ROULADE * (0.43 * smoothstep(0.015, 0.425, t) + 0.57 * smoothstep(0.21, 1.0, t))

func actualiser_animation(prise: String) -> void:
	var precedente := animation_carmine.current_animation
	if precedente in ["salut", "vent"] and prise == "repos" and animation_carmine.is_playing():
		return
	if precedente == prise:
		return
	var duree := 0.20 if prise == "repos" else 0.16
	var phase := 0.0
	var enjambee := precedente in ["marche", "course"] and prise in ["marche", "course"]
	if enjambee:
		phase = animation_carmine.current_animation_position / animation_carmine.current_animation_length
	animation_carmine.play(prise, duree)
	if enjambee:
		animation_carmine.seek(phase * animation_carmine.get_animation(prise).length)

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("basculer_course"):
		course_active = not course_active
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_RIGHT:
		lacet = fposmod(lacet-event.relative.x*.008,TAU)
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			zoom = maxf(5.0,zoom/1.13)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			zoom = minf(45.0,zoom*1.13)
		elif event.button_index == MOUSE_BUTTON_LEFT and duel.actif():
			tir_demande = event.position
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_F3:
			trace_hitbox.visible = not trace_hitbox.visible
		elif event.keycode == KEY_F4:
			comparer_statures()
		elif event.physical_keycode == KEY_M:
			vue_dessus = not vue_dessus
			indiquer_inclinaison()
		elif event.physical_keycode == KEY_C:
			angle = INCLINAISON_HAUTE if angle == INCLINAISON_INITIALE else INCLINAISON_INITIALE
			vue_dessus = false
			indiquer_inclinaison()
		elif event.physical_keycode == KEY_B:
			comparer_chaumiere()
		elif event.physical_keycode == KEY_T:
			quitter_comparaison_statures()
			replacer_joueur(duel.depart_heros.position)
			joueur.rotation.y = -PI/2
			duel.lancer()
			panneau_trajet.hide()
		elif event.physical_keycode == KEY_F and not duel.actif() and peut_parler_a_brom():
			brom_rencontre = true
			parole_brom.show()
		elif event.physical_keycode == KEY_SPACE:
			demande_esquive = true
		elif event.physical_keycode in [KEY_H, KEY_V] and not duel.actif() and animation_carmine.current_animation != "roulade":
			animation_carmine.play("salut" if event.physical_keycode == KEY_H else "vent", 0.16)
		elif event.physical_keycode == KEY_R:
			quitter_comparaison_statures()
			duel.quitter()
			replacer_joueur(depart.position)
			fontaine_rejointe = false
			brom_rencontre = false
			parole_brom.hide()
			panneau_trajet.show()
			actualiser_trajet()

func comparer_statures() -> void:
	if not cadrage_avant_statures.is_finite():
		cadrage_avant_statures = Vector2(lacet, zoom)
	duel.quitter()
	var ligne: Vector3 = brom.global_position
	var axe := axe_statures()
	var azimut := atan2(axe.z, -axe.x)
	replacer_joueur(ligne + axe * 1.35)
	joueur.rotation.y = azimut
	duel.garde.global_position = ligne + axe * 2.7
	duel.garde.rotation.y = azimut
	duel.silhouette.rotation.x = 0.0
	duel.garde.show()
	panneau_trajet.show()
	lacet = azimut + PI
	zoom = 6.5
	vue_dessus = false
	indiquer_inclinaison()
	cadrer()

func axe_statures() -> Vector3:
	return Vector3.LEFT

func quitter_comparaison_statures() -> void:
	if cadrage_avant_statures.is_finite():
		lacet = cadrage_avant_statures.x
		zoom = cadrage_avant_statures.y
		cadrage_avant_statures = Vector2.INF

func proche_de(repere: Node3D, distance: float) -> bool:
	var ecart := joueur.global_position - repere.global_position
	return Vector2(ecart.x,ecart.z).length_squared() <= distance * distance

func peut_parler_a_brom() -> bool:
	return proche_de(brom, DISTANCE_BROM)

func actualiser_trajet() -> void:
	if proche_de(fontaine,distance_source):
		fontaine_rejointe = true
	if peut_parler_a_brom():
		etape_trajet.text = "Brom" if parole_brom.visible else "F · Parler à Brom"
		return
	parole_brom.hide()
	if not fontaine_rejointe:
		etape_trajet.text = "Rejoins la fontaine"
	elif not brom_rencontre:
		etape_trajet.text = "Rejoins Brom à la forge"
	else:
		etape_trajet.text = "Trajet terminé · R pour recommencer"

func replacer_joueur(position_depart: Vector3) -> void:
	joueur.position = position_depart
	joueur.velocity = Vector3.ZERO
	marche = 0.0
	temps_esquive = 0.0
	animation_carmine.play("repos")
	reprise_esquive = 0.0
	demande_esquive = false
	tir_demande = Vector2.INF

func comparer_chaumiere() -> void:
	var agrandir := not chaumiere_agrandie.visible
	var original: CollisionShape3D = chaumiere_originale.get_node("CollisionShape3D")
	var grand: CollisionShape3D = chaumiere_agrandie.get_node("CollisionShape3D")
	if agrandir:
		var requete := PhysicsShapeQueryParameters3D.new()
		requete.shape = grand.shape
		requete.transform = grand.global_transform
		requete.collision_mask = joueur.collision_layer
		requete.margin = 0.01
		if not get_world_3d().direct_space_state.intersect_shape(requete, 1).is_empty():
			comparaison.text = "B · Recule un peu pour agrandir"
			return
	chaumiere_agrandie.visible = agrandir
	chaumiere_originale.visible = not agrandir
	grand.set_deferred("disabled",not agrandir)
	original.set_deferred("disabled",agrandir)
	comparaison.text = "B · Chaumière est agrandie  |  F4 · Statures" if agrandir else "B · Chaumière est d’origine  |  F4 · Statures"

func inclinaison_active() -> float:
	return PI/2 if vue_dessus else angle

func indiquer_inclinaison() -> void:
	indication_camera.text = "C · Comparer 55° / 65°  |  Vue %.0f°" % rad_to_deg(inclinaison_active())

func cadrer() -> void:
	camera.rotation = Vector3(-inclinaison_active(),lacet,0.0)
	camera.position = joueur.position + camera.basis.z * DISTANCE_CAMERA
	camera.size = zoom
