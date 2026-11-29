extends Node3D

const COTE := 32.0
const HAUTEUR_VUE := 16.0
const DISTANCE_CAMERA := 48.0
const VITESSE := 4.0
const INCLINAISON_INITIALE := deg_to_rad(65.0)

@onready var joueur: CharacterBody3D = $Joueur
@onready var camera: Camera3D = $Camera3D
@onready var depart: Marker3D = $Repères/Depart
@onready var mesure: Label = $Interface/Mesure
var angle := INCLINAISON_INITIALE
var lacet := 0.0
var zoom := HAUTEUR_VUE
var marche := 0.0

func _ready() -> void:
	joueur.position = depart.position
	cadrer()
	associer_commandes()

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

func _physics_process(_dt: float) -> void:
	var axe := Input.get_vector("maquette_ouest","maquette_est","maquette_nord","maquette_sud")
	var direction := Vector3(axe.x,0,axe.y).rotated(Vector3.UP,lacet)
	var vitesse := VITESSE * (0.55 if Input.is_physical_key_pressed(KEY_SHIFT) else 1.0)
	joueur.velocity = direction * vitesse
	var ancien := joueur.position
	joueur.move_and_slide()
	marche += joueur.position.distance_to(ancien)
	if direction.length_squared() > 0.01:
		joueur.rotation.y = atan2(-direction.x,-direction.z)
	mesure.text = "%d × %d m  ·  Parcouru %.1f m  ·  Depuis le départ %.1f m" % [
		COTE,COTE,marche,joueur.position.distance_to(depart.position)]
	cadrer()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_RIGHT:
		lacet = fposmod(lacet+event.relative.x*.008,TAU)
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			zoom = maxf(5.0,zoom/1.13)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			zoom = minf(45.0,zoom*1.13)
	if event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode == KEY_M:
			angle = PI/2 if angle < PI/2 else INCLINAISON_INITIALE
		elif event.physical_keycode == KEY_R:
			joueur.position = depart.position
			joueur.velocity = Vector3.ZERO
			marche = 0.0

func cadrer() -> void:
	camera.rotation = Vector3(-angle,lacet,0.0)
	camera.position = joueur.position + camera.basis.z * DISTANCE_CAMERA
	camera.size = zoom
