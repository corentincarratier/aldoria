extends Node3D

const COTE := 32.0
const HAUTEUR_VUE := 16.0
const DISTANCE_CAMERA := 48.0
const VITESSE := 4.0
const ECHELLE_V1 := Vector2(0.02, COTE / 1100.0)

@export var exploration_native := true
@onready var joueur: CharacterBody3D = $Joueur
@onready var camera: Camera3D = $Camera3D
@onready var depart: Marker3D = $Repères/Depart
@onready var mesure: Label = $Interface/Mesure
var angle := deg_to_rad(65.0)
var lacet := 0.0
var zoom := HAUTEUR_VUE
var marche := 0.0

func _ready() -> void:
	$Interface.visible = exploration_native
	$Limites/Sorties.process_mode = Node.PROCESS_MODE_INHERIT if exploration_native else Node.PROCESS_MODE_DISABLED
	joueur.position = depart.position
	cadrer(joueur.position,angle,lacet,zoom)
	if exploration_native:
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
	if not exploration_native:
		return
	var axe := Input.get_vector("maquette_ouest","maquette_est","maquette_nord","maquette_sud")
	var direction := Vector3(axe.x,0,axe.y).rotated(Vector3.UP,lacet)
	var vitesse := VITESSE * (0.55 if Input.is_physical_key_pressed(KEY_SHIFT) else 1.0)
	joueur.velocity = direction * vitesse
	var ancien := joueur.position
	joueur.move_and_slide()
	marche += joueur.position.distance_to(ancien)
	if direction.length_squared() > 0.01:
		joueur.rotation.y = atan2(-direction.x,-direction.z)
	mesure.text = "32 × 32 m  ·  Parcouru %.1f m  ·  Depuis le départ %.1f m" % [marche,joueur.position.distance_to(depart.position)]
	cadrer(joueur.position,angle,lacet,zoom)

func _unhandled_input(event: InputEvent) -> void:
	if not exploration_native:
		return
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_RIGHT:
		lacet = fposmod(lacet+event.relative.x*.008,TAU)
		angle = clampf(angle-event.relative.y*.006,deg_to_rad(30),PI/2)
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			zoom = maxf(5.0,zoom/1.13)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			zoom = minf(45.0,zoom*1.13)
	if event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode == KEY_M:
			angle = PI/2 if angle < PI/2 else deg_to_rad(65.0)
		elif event.physical_keycode == KEY_R:
			joueur.position = depart.position
			joueur.velocity = Vector3.ZERO
			marche = 0.0

func cadrer(cible: Vector3, inclinaison: float, rotation_y: float, taille: float) -> void:
	camera.rotation = Vector3(-inclinaison,rotation_y,0.0)
	camera.position = cible + camera.basis.z * DISTANCE_CAMERA
	camera.size = taille

func monde_v1(point: Vector2) -> Vector3:
	return Vector3(point.x*ECHELLE_V1.x-COTE/2,0,point.y*ECHELLE_V1.y-COTE/2)

func deplacement_v1(avant: Vector2, apres: Vector2) -> Vector2:
	joueur.position = monde_v1(avant)
	var mouvement := monde_v1(apres)-joueur.position
	for _tentative in 2:
		var choc := joueur.move_and_collide(mouvement)
		if not choc:
			break
		mouvement = choc.get_remainder().slide(choc.get_normal())
	return Vector2(joueur.position.x+COTE/2,joueur.position.z+COTE/2)/ECHELLE_V1
