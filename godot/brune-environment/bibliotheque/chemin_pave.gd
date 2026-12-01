@tool
extends Path3D
## Génère un chemin praticable à partir d’une courbe libre sur le plan XZ.
const PAVE = preload("res://bibliotheque/pave.tscn")
const SECTION := 10.0
const LIMITE := 6000

@export_range(0.65, 8.0, 0.05, "suffix:m") var largeur := 1.9:
	set(valeur):
		largeur = clampf(valeur, 0.65, 8.0)
		planifier()
@export var graine := 60451:
	set(valeur):
		graine = valeur
		planifier()

var pave: Mesh
var lots: Dictionary[Vector2i, MultiMeshInstance3D] = {}
var planifie := false

func _ready() -> void:
	curve_changed.connect(planifier)
	planifier()

func planifier() -> void:
	if not is_inside_tree() or planifie:
		return
	planifie = true
	reconstruire.call_deferred()

func reconstruire() -> void:
	planifie = false
	for lot in lots.values():
		remove_child(lot)
		lot.queue_free()
	lots.clear()
	if not curve or curve.point_count < 2:
		return
	var longueur := curve.get_baked_length()
	if longueur < 0.03:
		return
	if not pave:
		var modele := PAVE.instantiate() as MeshInstance3D
		pave = modele.mesh
		modele.free()
	var alea := RandomNumberGenerator.new()
	alea.seed = graine
	var tailles := pave.get_aabb().size
	var centre := pave.get_aabb().get_center()
	var pas := tailles.z * 0.81
	var colonnes := maxi(1, roundi(largeur / (tailles.x * 0.81)))
	var rangs := mini(ceili(longueur / pas), LIMITE / colonnes)
	var poses: Dictionary[Vector2i, Array] = {}
	for rang in rangs:
		for colonne in colonnes:
			var d := minf(longueur, (rang + 0.21 + 0.42 * (colonne % 2)) * pas)
			var p := curve.sample_baked(d, true)
			var t := curve.sample_baked(minf(longueur, d + 0.12), true) - curve.sample_baked(maxf(0.0, d - 0.12), true)
			var lateral := Vector3(t.z, 0, -t.x).normalized()
			if lateral.is_zero_approx():
				continue
			var x := ((colonne + 0.5) / colonnes - 0.5) * largeur
			p += lateral * (x + sin(rang * 0.67) * 0.07 + alea.randf_range(-0.027, 0.027))
			var angle := atan2(t.x, t.z) + alea.randf_range(-0.085, 0.085)
			var echelle := Vector3(largeur / colonnes / tailles.x * alea.randf_range(0.80, 0.91),
				alea.randf_range(0.78, 1.19), alea.randf_range(0.65, 0.75))
			var base := Basis(Vector3.UP, angle) * Basis.from_scale(echelle)
			var secteur := Vector2i(floori(p.x / SECTION), floori(p.z / SECTION))
			if not poses.has(secteur):
				poses[secteur] = []
			poses[secteur].append(Transform3D(base, p - base * Vector3(centre.x, 0, centre.z)))
	for secteur in poses:
		var lot := MultiMesh.new()
		lot.transform_format = MultiMesh.TRANSFORM_3D
		lot.mesh = pave
		lot.instance_count = poses[secteur].size()
		for i in lot.instance_count:
			lot.set_instance_transform(i, poses[secteur][i])
		var noeud := MultiMeshInstance3D.new()
		noeud.multimesh = lot
		noeud.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(noeud)
		lots[secteur] = noeud
