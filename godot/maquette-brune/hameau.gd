extends Node3D

const COTE := 32.0
const HAUTEUR_VUE := 16.0
const DISTANCE_CAMERA := 48.0
const VITESSE := 4.0
const INCLINAISON_INITIALE := deg_to_rad(55.0)
const INCLINAISON_HAUTE := deg_to_rad(65.0)
const VITESSE_ESQUIVE := 10.8
const DUREE_ESQUIVE := 0.24
const REPRISE_ESQUIVE := 0.9
const DISTANCE_SOURCE := 1.9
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
var angle := INCLINAISON_INITIALE
var vue_dessus := false
var lacet := 0.0
var zoom := HAUTEUR_VUE
var marche := 0.0
var direction_esquive := Vector3.ZERO
var temps_esquive := 0.0
var reprise_esquive := 0.0
var demande_esquive := false
var tir_demande := Vector2.INF
var fontaine_rejointe := false
var brom_rencontre := false

func _ready() -> void:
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

func _physics_process(dt: float) -> void:
	var axe := Input.get_vector("maquette_ouest","maquette_est","maquette_nord","maquette_sud")
	var direction := Vector3(axe.x,0,axe.y).rotated(Vector3.UP,lacet)
	var vitesse := VITESSE * (0.55 if Input.is_physical_key_pressed(KEY_SHIFT) else 1.0)
	reprise_esquive = maxf(0.0,reprise_esquive-dt)
	if demande_esquive and reprise_esquive <= 0.0:
		direction_esquive = direction.normalized() if direction.length_squared() > 0.01 else -joueur.basis.z
		temps_esquive = DUREE_ESQUIVE
		reprise_esquive = REPRISE_ESQUIVE
	demande_esquive = false
	if temps_esquive > 0.0:
		direction = direction_esquive
		vitesse = VITESSE_ESQUIVE * minf(1.0,temps_esquive/dt)
		temps_esquive -= dt
	joueur.velocity = direction * vitesse
	var ancien := joueur.position
	joueur.move_and_slide()
	marche += joueur.position.distance_to(ancien)
	if direction.length_squared() > 0.01:
		joueur.rotation.y = atan2(-direction.x,-direction.z)
	mesure.text = "%d × %d m  ·  Parcouru %.1f m  ·  Depuis le départ %.1f m" % [
		COTE,COTE,marche,joueur.position.distance_to(depart.position)]
	cadrer()
	duel.avancer(dt,joueur,ancien)
	if not duel.actif():
		actualiser_trajet()
	if tir_demande.is_finite():
		duel.tirer(joueur,camera,tir_demande)
		tir_demande = Vector2.INF

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_RIGHT:
		lacet = fposmod(lacet+event.relative.x*.008,TAU)
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			zoom = maxf(5.0,zoom/1.13)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			zoom = minf(45.0,zoom*1.13)
		elif event.button_index == MOUSE_BUTTON_LEFT and duel.actif():
			tir_demande = event.position
	if event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode == KEY_M:
			vue_dessus = not vue_dessus
			indiquer_inclinaison()
		elif event.physical_keycode == KEY_C:
			angle = INCLINAISON_HAUTE if angle == INCLINAISON_INITIALE else INCLINAISON_INITIALE
			vue_dessus = false
			indiquer_inclinaison()
		elif event.physical_keycode == KEY_B:
			comparer_chaumiere()
		elif event.physical_keycode == KEY_T:
			replacer_joueur(duel.depart_heros.position)
			joueur.rotation.y = -PI/2
			duel.lancer()
			panneau_trajet.hide()
		elif event.physical_keycode == KEY_F and not duel.actif() and proche_de(brom,DISTANCE_BROM):
			brom_rencontre = true
			parole_brom.show()
		elif event.physical_keycode == KEY_SPACE and duel.actif():
			demande_esquive = true
		elif event.physical_keycode == KEY_R:
			duel.quitter()
			replacer_joueur(depart.position)
			fontaine_rejointe = false
			brom_rencontre = false
			parole_brom.hide()
			panneau_trajet.show()
			actualiser_trajet()

func proche_de(repere: Node3D, distance: float) -> bool:
	var ecart := joueur.global_position - repere.global_position
	return Vector2(ecart.x,ecart.z).length_squared() <= distance * distance

func actualiser_trajet() -> void:
	if proche_de(fontaine,DISTANCE_SOURCE):
		fontaine_rejointe = true
	if proche_de(brom,DISTANCE_BROM):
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
	reprise_esquive = 0.0
	demande_esquive = false
	tir_demande = Vector2.INF

func comparer_chaumiere() -> void:
	var agrandir := not chaumiere_agrandie.visible
	var original: CollisionShape3D = chaumiere_originale.get_node("CollisionShape3D")
	var grand: CollisionShape3D = chaumiere_agrandie.get_node("CollisionShape3D")
	if agrandir:
		var taille: Vector3 = grand.shape.size * 0.5
		var centre := grand.global_position
		var ecart := joueur.global_position - centre
		var rayon: float = joueur.get_node("CollisionShape3D").shape.radius
		var distance := Vector2(maxf(0,absf(ecart.x)-taille.x),maxf(0,absf(ecart.z)-taille.z))
		if distance.length() <= rayon + 0.01:
			comparaison.text = "B · Recule un peu pour agrandir"
			return
	chaumiere_agrandie.visible = agrandir
	chaumiere_originale.visible = not agrandir
	grand.set_deferred("disabled",not agrandir)
	original.set_deferred("disabled",agrandir)
	comparaison.text = "B · Chaumière est agrandie" if agrandir else "B · Chaumière est d’origine"

func inclinaison_active() -> float:
	return PI/2 if vue_dessus else angle

func indiquer_inclinaison() -> void:
	indication_camera.text = "C · Comparer 55° / 65°  |  Vue %.0f°" % rad_to_deg(inclinaison_active())

func cadrer() -> void:
	camera.rotation = Vector3(-inclinaison_active(),lacet,0.0)
	camera.position = joueur.position + camera.basis.z * DISTANCE_CAMERA
	camera.size = zoom
