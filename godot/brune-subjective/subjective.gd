extends "res://hameau.gd"

const HAUTEUR_YEUX := 1.59
const REGARD_INITIAL := -0.09
var subjective := true
var regard := REGARD_INITIAL

func _ready() -> void:
	super()
	indiquer_inclinaison()

func vue_interieure() -> bool:
	return subjective and not vue_dessus and not cadrage_avant_statures.is_finite()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_RIGHT and vue_interieure():
		regard = clampf(regard - event.relative.y * 0.004, -1.35, 1.35)
	if event is InputEventKey and event.pressed and not event.echo:
		match event.physical_keycode:
			KEY_C:
				if subjective:
					subjective = false
					angle = INCLINAISON_INITIALE
				elif angle == INCLINAISON_INITIALE:
					angle = INCLINAISON_HAUTE
				else:
					subjective = true
				vue_dessus = false
				indiquer_inclinaison()
				return
			KEY_R:
				regard = REGARD_INITIAL
				if not cadrage_avant_statures.is_finite():
					lacet = 0.0
			KEY_T:
				super(event)
				if vue_interieure():
					lacet = joueur.rotation.y
					regard = REGARD_INITIAL
				indiquer_inclinaison()
				return
	super(event)
	indiquer_inclinaison()

func indiquer_inclinaison() -> void:
	var mode := "subjective" if vue_interieure() else "%.0f°" % rad_to_deg(inclinaison_active())
	indication_camera.text = "Modérateur · C : subjective / 55° / 65° · Vue " + mode

func cadrer() -> void:
	var interieur := vue_interieure()
	$Joueur/Carmine.visible = not interieur
	if not interieur:
		camera.projection = Camera3D.PROJECTION_ORTHOGONAL
		super()
		return
	if InputMap.has_action("pivoter_gauche"):
		var pivot := Input.get_axis("pivoter_droite", "pivoter_gauche")
		lacet += pivot * TAU * get_physics_process_delta_time() / 1.5
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.near = 0.04
	camera.fov = clampf(72.0 * sqrt(zoom / HAUTEUR_VUE), 45.0, 95.0)
	camera.global_position = joueur.global_position + Vector3.UP * HAUTEUR_YEUX
	camera.rotation = Vector3(regard, lacet, 0.0)
