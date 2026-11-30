extends RefCounted

# Repères dans le plan local de la forge, indépendants de son azimut.
enum Repere { AUVENT, CARREFOUR, PLACE, BORD_SUD, BOIS, PASSAGE_BOIS, ATELIER }
const POINTS := [
	Vector2(-0.95, -2.99), Vector2(-0.28, -4.22), Vector2(-1.24, -5.70),
	Vector2(-2.80, -5.02), Vector2(2.50, -3.72), Vector2(1.55, -4.35),
	Vector2(-0.51, -1.45),
]
const LIAISONS := [
	Vector2i(Repere.AUVENT, Repere.CARREFOUR), Vector2i(Repere.AUVENT, Repere.ATELIER),
	Vector2i(Repere.CARREFOUR, Repere.PLACE), Vector2i(Repere.CARREFOUR, Repere.BORD_SUD),
	Vector2i(Repere.CARREFOUR, Repere.PASSAGE_BOIS), Vector2i(Repere.PLACE, Repere.BORD_SUD),
	Vector2i(Repere.PLACE, Repere.PASSAGE_BOIS), Vector2i(Repere.PASSAGE_BOIS, Repere.BOIS),
]
# Arrêt, point regardé, plage de pause en secondes, poids.
const ACTIVITES := [
	[Repere.AUVENT, Vector2(-0.38, -5.15), Vector2(4.0, 7.0), 3.0],
	[Repere.PLACE, Vector2(-0.6, -8.0), Vector2(2.8, 5.2), 2.0],
	[Repere.BORD_SUD, Vector2(-4.3, -6.5), Vector2(2.2, 4.5), 1.0],
	[Repere.BOIS, Vector2(2.65, -2.55), Vector2(3.2, 5.7), 2.0],
	[Repere.ATELIER, Vector2(0.95, -0.76), Vector2(4.0, 6.7), 2.0],
]
const VITESSE := 1.15
const FOULEE := 1.27
const TOLERANCE := 0.075

var alea := RandomNumberGenerator.new()
var corps: CharacterBody3D
var animation: AnimationPlayer
var forge: Node3D
var navigation := AStar3D.new()
var trajet := PackedVector3Array()
var recent: Array[int] = []
var origine: Transform3D
var correction_cap: float
var objectif := 0
var pause := 2.0
var blocage := 0.0
var regard := Vector2.ZERO

func _init(brom: CharacterBody3D, generateur: RandomNumberGenerator = null) -> void:
	corps = brom
	forge = corps.get_parent_node_3d()
	origine = corps.transform
	corps.collision_mask = 5
	var modele := corps.get_node("Modele") as Node3D
	correction_cap = atan2(modele.basis.z.x, modele.basis.z.z)
	animation = modele.find_children("*", "AnimationPlayer", true, false)[0]
	animation.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	animation.get_animation("Marche").loop_mode = Animation.LOOP_LINEAR
	if generateur == null:
		alea.randomize()
	else:
		alea = generateur
	for i in POINTS.size():
		var p: Vector2 = POINTS[i]
		navigation.add_point(i, Vector3(p.x, origine.origin.y, p.y))
	for lien: Vector2i in LIAISONS:
		navigation.connect_points(lien.x, lien.y)
	reinitialiser()

func reinitialiser() -> void:
	corps.transform = origine
	corps.velocity = Vector3.ZERO
	trajet.clear()
	recent.assign([0])
	objectif = 0
	regard = ACTIVITES[0][1]
	pause = alea.randf_range(3.0, 4.8)
	blocage = 0.0
	animer(0.0, 0.0)

func avancer(dt: float, suspendu: bool, interlocuteur: Node3D = null) -> void:
	if interlocuteur != null:
		var position_locale := forge.to_local(interlocuteur.global_position)
		orienter(Vector2(position_locale.x, position_locale.z), dt)
	if suspendu or interlocuteur != null:
		corps.velocity = Vector3.ZERO
		animer(dt, 0.0)
		return

	if trajet.is_empty():
		orienter(regard, dt)
		pause -= dt
		animer(dt, 0.0)
		if pause <= 0.0:
			choisir_activite()
		return

	var cible := trajet[0]
	var ecart := cible - corps.position
	if ecart.length() <= TOLERANCE:
		trajet.remove_at(0)
		if trajet.is_empty():
			var activite: Array = ACTIVITES[objectif]
			var duree: Vector2 = activite[2]
			pause = alea.randf_range(duree.x, duree.y)
			regard = activite[1]
		corps.velocity = Vector3.ZERO
		return

	var angle := orienter(Vector2(cible.x, cible.z), dt)
	if absf(angle) > 0.50:
		corps.velocity = Vector3.ZERO
		animer(dt, 0.0)
		return
	var avant := corps.global_position
	corps.velocity = forge.global_basis * ecart.normalized() * minf(VITESSE, ecart.length() / dt)
	corps.move_and_slide()
	var avance := corps.global_position.distance_to(avant)
	animer(dt, avance)
	blocage = blocage + dt if avance < dt * 0.16 else 0.0
	if blocage > 1.35:
		trajet.clear()
		blocage = 0.0
		pause = alea.randf_range(1.1, 2.6)
		regard = Vector2(cible.x, cible.z)

func choisir_activite() -> void:
	var candidats: Array[int] = []
	var poids := PackedFloat32Array()
	for i in ACTIVITES.size():
		if not recent.has(i):
			candidats.append(i)
			poids.append(ACTIVITES[i][3])
	objectif = candidats[alea.rand_weighted(poids)]
	recent.push_front(objectif)
	if recent.size() > 2:
		recent.pop_back()
	var depart := navigation.get_closest_point(corps.position)
	trajet = navigation.get_point_path(depart, ACTIVITES[objectif][0])
	if trajet.size() > 1 and corps.position.distance_to(trajet[0]) < 0.15:
		trajet.remove_at(0)
	var decalage := Vector3(alea.randf_range(-0.13, 0.13), 0.0, alea.randf_range(-0.11, 0.11))
	trajet[-1] += decalage
	blocage = 0.0

func orienter(cible: Vector2, dt: float) -> float:
	var direction := cible - Vector2(corps.position.x, corps.position.z)
	if direction.length_squared() < 0.0001:
		return 0.0
	var cap := atan2(direction.x, direction.y) - correction_cap
	corps.rotation.y = rotate_toward(corps.rotation.y, cap, 5.3 * dt)
	return angle_difference(corps.rotation.y, cap)

func animer(dt: float, distance: float) -> void:
	var prise := &"Marche" if distance > dt * 0.12 else &"Repos"
	if animation.current_animation != prise:
		animation.play(prise, 0.18)
	animation.advance(distance / FOULEE * animation.current_animation_length if prise == &"Marche" else dt)
