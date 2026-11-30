extends "res://hameau.gd"

const TANGAGE_INITIAL := deg_to_rad(-12.0)
var tangage := TANGAGE_INITIAL
var volume_camera := SphereShape3D.new()
var vue_epaule := true

func _ready() -> void:
	volume_camera.radius = 0.20
	super()
	indiquer_inclinaison()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_RIGHT:
		if vue_epaule and not vue_dessus and not cadrage_avant_statures.is_finite():
			tangage = clampf(tangage - event.relative.y * 0.005, deg_to_rad(-65.0), deg_to_rad(28.0))
	if event is InputEventKey and event.pressed and not event.echo:
		match event.physical_keycode:
			KEY_C:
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
			KEY_T:
				if vue_epaule and not vue_dessus:
					super(event)
					lacet = joueur.rotation.y
					return
			KEY_R:
				if vue_epaule and not cadrage_avant_statures.is_finite():
					tangage = TANGAGE_INITIAL
					lacet = 0.0
					joueur.rotation.y = 0.0
	super(event)
	indiquer_inclinaison()

func indiquer_inclinaison() -> void:
	var nom := "épaule"
	if vue_dessus or not vue_epaule or cadrage_avant_statures.is_finite():
		nom = "%.0f°" % rad_to_deg(inclinaison_active())
	indication_camera.text = "Modérateur · C : épaule / 55° / 65° · Vue " + nom

func cadrer() -> void:
	if vue_dessus or not vue_epaule or cadrage_avant_statures.is_finite():
		camera.projection = Camera3D.PROJECTION_ORTHOGONAL
		super()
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
	var fraction := espace.cast_motion(balayage)[0]
	var placement := bras * fraction
	# Près du mur, prendre de la hauteur pour garder les pieds dans le cadre.
	var hausse := clampf((2.9 - placement.length()) / 1.9, 0.0, 1.0)
	if hausse > 0.0:
		var hauteur := Vector3.UP * hausse * 2.8
		balayage.transform.origin = pivot + placement
		balayage.motion = hauteur
		placement += hauteur * espace.cast_motion(balayage)[0]
	camera.global_position = pivot + placement
	if hausse > 0.0:
		var cible := pivot + camera.basis.x * 0.18
		var orientation := Basis.looking_at(cible - camera.global_position, Vector3.UP)
		camera.basis = camera.basis.slerp(orientation, smoothstep(0.0, 0.5, hausse))
