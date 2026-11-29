extends "../carmine-3d/Carmine.gd"
## Ajouter du vent dans le monde du jeu avec regler_vent(Vector2(x, z)).
## La magnitude règle la force. Les formes sont cousues aux mêmes points que la cape animée.

@export var brise_variable := true
@export var vent_monde := Vector2(0.75, 0.15)
var temps_air := 0.0
var direction_amortie := Vector2.ZERO
var ossature: Skeleton3D
var clavicule_g := -1
var clavicule_d := -1
var pans: Array[MeshInstance3D] = []
var formes: Array[PackedInt32Array] = []
const FORMES := [&"VentGauche", &"VentDroite", &"PliA", &"PliB"]

func _ready() -> void:
	super()
	for nom in ["idle", "walk", "run", "cape", "idle_bow", "walk_bow", "run_bow"]:
		if animation_player and animation_player.has_animation(nom):
			animation_player.get_animation(nom).loop_mode = Animation.LOOP_LINEAR
	for node in find_children("*", "", true, false):
		if node is Skeleton3D:
			ossature = node
		if node is MeshInstance3D and node.mesh:
			var indices := PackedInt32Array()
			for nom in FORMES:
				indices.append(node.find_blend_shape_by_name(nom))
			if not indices.has(-1):
				pans.append(node)
				formes.append(indices)
	if ossature:
		clavicule_g = ossature.find_bone("UpperArm.L")
		clavicule_d = ossature.find_bone("UpperArm.R")

func _validate_property(property: Dictionary) -> void:
	if property.name == "prise_initiale":
		property.hint_string = "idle,walk,run,turn,roll,sword,bow,cape,idle_bow,walk_bow,run_bow"

func jouer(prise: String) -> bool:
	if not super(prise):
		return false
	if prise.ends_with("_bow"):
		for tag in armes:
			armes[tag].visible = tag == "bow"
	return true

func regler_vent(nouveau: Vector2) -> void:
	brise_variable = false
	vent_monde = nouveau.limit_length(1.0)

func _process(delta: float) -> void:
	if clavicule_g < 0 or clavicule_d < 0:
		return
	temps_air += delta
	var angle := 0.5 + 1.92 * sin(0.76 * temps_air + 0.25) + 0.64 * sin(0.38 * temps_air - 1.2)
	var pression := 0.64 + 0.22 * sin(1.43 * temps_air - 0.5) + 0.13 * cos(2.31 * temps_air + 0.3)
	var cible := Vector2.from_angle(angle) * pression if brise_variable else vent_monde.limit_length(1.0)
	direction_amortie = direction_amortie.lerp(cible, 1.0 - exp(-7.0 * delta))
	var axe := ossature.get_bone_global_pose(clavicule_g).origin - ossature.get_bone_global_pose(clavicule_d).origin
	axe = ossature.global_transform.basis * axe
	var transversal := direction_amortie.dot(Vector2(axe.x, axe.z).normalized())
	var prise := animation_player.current_animation
	var force := direction_amortie.length() if prise != "roll" else 0.0
	var vague := force * (0.93 if prise in ["run", "run_bow", "cape"] else 0.76)
	var phase := 3.6 * temps_air + 0.49 * sin(1.07 * temps_air)
	var poids := PackedFloat32Array([minf(1.0, 0.13 * force + maxf(0, -transversal)), minf(1.0, 0.13 * force + maxf(0, transversal)), vague * sin(phase), vague * cos(phase)])
	for i in pans.size():
		for k in FORMES.size():
			pans[i].set_blend_shape_value(formes[i][k], 0.0 if prise == "roll" else poids[k])
