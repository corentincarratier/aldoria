extends Node3D
## Décor de la maquette. Les gros objets ont des collisions, les plantes et les pavés restent franchissables.

const BOIS := Color("#77462c")
const CHENE := Color("#af7243")
const PIERRE := Color("#9c917e")
const FER := Color("#434047")
const PLATRE := Color("#ddbf90")
const VITRE := Color("#38434a")
const PAS_PAVE := Vector2(0.56, 0.47)
const JOINT := Color("#766956")
const TOITS := ["#485572", "#ae5644", "#82624c", "#b56343", "#943e36", "#ba7543",
	"#a75b46", "#536784", "#9d4642", "#813f39"]

var alea := RandomNumberGenerator.new()
var formes: Dictionary
var lots: Dictionary = {}
var empreintes: Array[PackedVector2Array] = []
var materiau := StandardMaterial3D.new()

func _init() -> void:
	alea.seed = 1873
	var rond := CylinderMesh.new()
	rond.radial_segments = 10
	rond.rings = 0
	rond.height = 1.0
	var feuille := SphereMesh.new()
	feuille.radial_segments = 7
	feuille.rings = 2
	feuille.height = 1.0
	var branche := CylinderMesh.new()
	branche.top_radius = 0.06
	branche.bottom_radius = 0.5
	branche.height = 1.0
	branche.radial_segments = 8
	branche.rings = 0
	formes = {&"boite": BoxMesh.new(), &"rond": rond, &"feuille": feuille, &"sapin": branche}
	materiau.vertex_color_use_as_albedo = true
	materiau.vertex_color_is_srgb = true
	materiau.roughness = 0.94

func forme(type: StringName, p: Vector3, taille: Vector3, couleur: Color, orientation := Basis.IDENTITY) -> void:
	if not lots.has(type):
		lots[type] = []
	lots[type].append([Transform3D(orientation * Basis.from_scale(taille), p), couleur])

func boite(p: Vector3, taille: Vector3, couleur: Color, angle := 0.0) -> void:
	forme(&"boite", p, taille, couleur, Basis(Vector3.UP, angle))

func poutre(a: Vector3, b: Vector3, epaisseur: float, couleur: Color, type := &"boite") -> void:
	var direction := (b - a).normalized()
	var perpendiculaire := Vector3.RIGHT if absf(direction.dot(Vector3.RIGHT)) < 0.95 else Vector3.FORWARD
	var z := perpendiculaire.cross(direction).normalized()
	var orientation := Basis(direction.cross(z), direction, z)
	forme(type, (a + b) * 0.5, Vector3(epaisseur, a.distance_to(b), epaisseur), couleur, orientation)

func installer(parent: Node3D) -> void:
	for type in lots:
		var instances := MultiMesh.new()
		instances.transform_format = MultiMesh.TRANSFORM_3D
		instances.use_colors = true
		instances.mesh = formes[type]
		instances.instance_count = lots[type].size()
		for i in lots[type].size():
			instances.set_instance_transform(i, lots[type][i][0])
			instances.set_instance_color(i, lots[type][i][1])
		var groupe := MultiMeshInstance3D.new()
		groupe.multimesh = instances
		groupe.material_override = materiau
		parent.add_child(groupe)
	lots.clear()

func surface(col: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.roughness = 0.91
	return mat

func collision(parent: Node3D, p: Vector3, taille: Vector3, angle := 0.0) -> StaticBody3D:
	var obstacle := StaticBody3D.new()
	obstacle.collision_mask = 0
	obstacle.position = p
	obstacle.rotation.y = angle
	var volume := CollisionShape3D.new()
	var forme_collision := BoxShape3D.new()
	forme_collision.size = taille
	volume.shape = forme_collision
	obstacle.add_child(volume)
	parent.add_child(obstacle)
	return obstacle

func maison(corps: Node3D, signe: int, index: int) -> void:
	var mur: MeshInstance3D = corps.get_node("Murs" if corps.has_node("Murs") else "Volume")
	var dimensions: Vector3 = (mur.mesh as BoxMesh).size
	var p := mur.position
	var bas := p.y - dimensions.y / 2.0
	var x := dimensions.x / 2.0
	var z := dimensions.z / 2.0
	var avant := p.z + signe * (z + 0.04)
	var porte: MeshInstance3D = corps.get_node("Porte")
	mur.material_override = surface(PLATRE.darkened(0.03 * (index % 4)))
	porte.material_override = surface(BOIS.darkened(0.18))
	boite(Vector3(p.x, bas + 0.18, p.z), Vector3(dimensions.x + 0.10, 0.36, dimensions.z + 0.1), PIERRE)
	for niveau: float in [bas + 0.41, p.y + 1.6]:
		for face: int in [-1, 1]:
			boite(Vector3(0, niveau, p.z + face * z), Vector3(dimensions.x + 0.11, 0.15, 0.14), BOIS)
			boite(Vector3(face * x, niveau, p.z), Vector3(0.14, 0.15, dimensions.z + 0.10), BOIS)
	for coin: int in [-1, 1]:
		for profondeur: int in [-1, 1]:
			boite(Vector3(coin * x, p.y, p.z + profondeur * z), Vector3(0.20, 3.48, 0.20), BOIS)
		poutre(Vector3(coin * (x - 0.12), p.y + 1.52, avant),
			Vector3(coin * (x - 0.72), p.y + 0.77, avant), 0.13, CHENE)
		fenetre(Vector3(coin * x * 0.65, bas + 1.56, avant), signe)
		fenetre(Vector3(coin * x * 0.54, bas + 1.52, p.z - signe * (z + 0.05)), -signe)
		for position_z: float in [-0.94, 0.94]:
			var cote := Vector3(coin * (x + 0.07), bas + 1.62, position_z)
			boite(cote, Vector3(0.16, 0.99, 0.87), BOIS)
			boite(cote + Vector3(0.08 * coin, 0.03, 0), Vector3(0.05, 0.72, 0.64), VITRE)
			boite(cote + Vector3(0.11 * coin, 0.03, 0), Vector3(0.06, 0.74, 0.065), CHENE)
		poutre(Vector3(coin * x, p.y + 1.5, -z + 0.1),
			Vector3(coin * x, p.y + 0.50, -z + 0.66), 0.14, BOIS)
		poutre(Vector3(coin * x, p.y + 1.5, z - 0.1),
			Vector3(coin * x, p.y + 0.50, z - 0.66), 0.14, BOIS)
		boite(Vector3(coin * x, p.y, 0), Vector3(0.13, 3.32, 0.14), BOIS)
		boite(Vector3(coin * 0.55, bas + 1.2, avant), Vector3(0.14, 2.4, 0.21), CHENE)
	for i in range(-2, 3):
		boite(Vector3(i * 0.175, bas + 1.19, avant + signe * 0.025), Vector3(0.163, 2.38, 0.07), CHENE.darkened(0.23 + 0.035 * (i % 3)))
	boite(Vector3(0, bas + 2.47, avant), Vector3(1.25, 0.17, 0.25), BOIS)
	boite(Vector3(0, bas + 0.035, avant + signe * 0.19), Vector3(1.30, 0.07, 0.53), PIERRE)
	forme(&"feuille", Vector3(0.32, bas + 1.02, avant + signe * 0.088), Vector3.ONE * 0.09, Color("#d5a660"))
	var toit: MeshInstance3D = corps.get_node("Toit")
	couvrir(toit, index)
	var butee := avant + signe * 0.32
	var casquette := 0.31 if index % 3 == 1 else 0.24
	for cote: int in [-1, 1]:
		var pente := Basis(Vector3.BACK, -cote * casquette / 0.70)
		forme(&"boite", Vector3(cote * 0.36, bas + 2.76 + casquette * 0.5, butee),
			Vector3(0.79, 0.11, 0.84), Color(TOITS[index]), pente)
		poutre(Vector3(cote * 0.58, bas + 2.15, avant),
			Vector3(cote * 0.67, bas + 2.69, butee + signe * 0.36), 0.11, BOIS)
	boite(Vector3(0, bas + 2.79 + casquette, butee), Vector3(0.10, 0.08, 0.92), CHENE)
	var sommet := toit.position.y + (toit.mesh as PrismMesh).size.y / 2.0
	var cheminee := Vector3(x * 0.47, sommet - 0.35, -signe * z * 0.47)
	for i in 4:
		boite(cheminee + Vector3.UP * i * 0.28, Vector3(0.59, 0.27, 0.63), PIERRE.lightened(0.045 * (i % 3)))
	boite(cheminee + Vector3.UP * 1.01, Vector3(0.73, 0.15, 0.76), PIERRE.lightened(0.19))
	boite(cheminee + Vector3.UP * 1.09, Vector3(0.39, 0.025, 0.40), FER)
	installer(corps)

func fenetre(p: Vector3, sens: int) -> void:
	boite(p, Vector3(0.87, 0.95, 0.19), BOIS)
	boite(p + Vector3(0, 0, sens * 0.106), Vector3(0.67, 0.73, 0.045), VITRE)
	for pente in [-1, 1]:
		poutre(p + Vector3(-0.31, -pente * 0.34, sens * 0.145),
			p + Vector3(0.31, pente * 0.34, sens * 0.145), 0.045, CHENE)
	boite(p + Vector3(0, -0.50, sens * 0.079), Vector3(1.02, 0.15, 0.31), PIERRE)

func couvrir(toit: MeshInstance3D, index: int) -> void:
	var taille: Vector3 = (toit.mesh as PrismMesh).size
	var couleur := Color(TOITS[index])
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://village_tuiles.gdshader")
	mat.set_shader_parameter("terre_cuite", couleur)
	mat.set_shader_parameter("pente", Vector2(taille.x / 2, taille.y))
	toit.material_override = mat
	var t := toit.transform
	var ouest := -taille.z * 0.51
	var est := taille.z * 0.51
	var haut := taille.y * 0.5
	poutre(t * Vector3(0, haut + 0.045, ouest), t * Vector3(0, haut + 0.045, est), 0.16, CHENE)
	for extremite: float in [ouest, est]:
		for cote: int in [-1, 1]:
			poutre(t * Vector3(0, haut, extremite),
				t * Vector3(cote * taille.x * 0.51, -haut, extremite), 0.125, CHENE)
		poutre(t * Vector3(0, haut, extremite), t * Vector3(0, -haut, extremite), 0.13, BOIS)
		poutre(t * Vector3(-taille.x * 0.48, -haut, extremite),
			t * Vector3(taille.x * 0.48, -haut, extremite), 0.13, BOIS)

func tour(volume: Node3D) -> void:
	boite(Vector3(0, -3.064, 1.79), Vector3(1.30, 0.07, 0.52), PIERRE)
	volume.get_node("Volume").material_override = surface(PIERRE)
	var toit: MeshInstance3D = volume.get_node("Toit")
	toit.material_override = surface(CHENE)
	for rang in range(1, 16):
		var h := -3.1 + 0.38 * rang
		for i in range(-2, 3):
			var a := i * 0.61 + 0.15 * (rang % 2)
			var col := PIERRE.lightened(alea.randf_range(-0.10, 0.14))
			for cote in [-1, 1]:
				if h > -0.75 or cote == -1 or absf(a) > 0.76:
					boite(Vector3(a, h, cote * 1.61), Vector3(0.59, 0.35, 0.09), col)
				boite(Vector3(cote * 1.61, h, a), Vector3(0.09, 0.35, 0.59), col)
	for i in [-1, 0, 1]:
		for cote: int in [-1, 1]:
			boite(Vector3(i * 1.3, 3.52, cote * 1.64), Vector3(0.36, 0.78, 0.37), CHENE)
			if i != 0:
				boite(Vector3(cote * 1.63, 3.52, i * 1.26), Vector3(0.36, 0.78, 0.37), CHENE)
	for cote: int in [-1, 1]:
		boite(Vector3(0, 3.52, cote * 1.64), Vector3(3.21, 0.19, 0.20), BOIS)
		boite(Vector3(cote * 1.64, 3.52, 0), Vector3(0.20, 0.19, 3.21), BOIS)
	installer(volume)

func forge(volume: Node3D) -> void:
	var pierre := surface(Color("#ac937b"))
	for nom in ["FondForge0", "PiedroitForge0", "PiedroitForge1", "Cheminée"]:
		volume.get_node(nom).material_override = pierre
	retailler_forge(volume, "FondForge0", Vector3(0, 0, 0.95), Vector3(5.5, 3.5, 2.2))
	retailler_forge(volume, "PiedroitForge0", Vector3(-2.11, 0, -1.1), Vector3(1.28, 3.5, 1.9))
	retailler_forge(volume, "PiedroitForge1", Vector3(2.11, 0, -1.1), Vector3(1.28, 3.5, 1.9))
	retailler_forge(volume, "LinteauForge0", Vector3(0, 1.5, -1.72), Vector3(2.95, 0.5, 0.66))
	volume.get_node("Armes au mur").position = Vector3(0, -0.40, -0.22)
	volume.get_node("LinteauForge0").material_override = surface(BOIS)
	volume.get_node("Auvent").material_override = surface(Color("#d4ae73"))
	couvrir(volume.get_node("Toit"), 9)
	for cote in [-1, 1]:
		boite(Vector3(cote * 2.76, -1.52, 0), Vector3(0.13, 0.42, 4.12), PIERRE)
		for z in [-1.96, 0.0, 1.96]:
			boite(Vector3(cote * 2.75, -0.02, z), Vector3(0.14, 3.38, 0.18), BOIS)
		for y in [-0.75, 1.23]:
			boite(Vector3(cote * 2.75, y, 0), Vector3(0.14, 0.18, 4.09), CHENE)
		poutre(Vector3(cote * 2.75, -0.76, 0), Vector3(cote * 2.75, 1.21, 1.73), 0.13, BOIS)
	for x in [-2.57, 2.57]:
		boite(Vector3(x, -0.18, -2.13), Vector3(0.22, 3.12, 0.21), BOIS)
		poutre(Vector3(x, 0.58, -2.13), Vector3(x * 0.79, 1.24, -2.13), 0.14, CHENE)
	boite(Vector3(0.95, -1.32, -0.76), Vector3(0.93, 0.86, 1.09), PIERRE)
	boite(Vector3(0.95, -0.88, -0.76), Vector3(0.81, 0.12, 0.91), FER)
	collision(volume, Vector3(0.95, -1.30, -0.76), Vector3(0.93, 0.90, 1.09))
	lueur(volume, Vector3(0.95, -0.70, -0.91), 0.48, Color("#ff963a"))
	lueur(volume, Vector3(1.10, -0.72, -0.81), 0.27, Color("#ffd996"))
	var feu := OmniLight3D.new()
	feu.position = Vector3(0.95, -0.54, -1.04)
	feu.light_color = Color("#ffad62")
	feu.light_energy = 1.25
	feu.omni_range = 3.0
	volume.add_child(feu)
	for cote in [-1, 1]:
		boite(Vector3(cote * 1.58, -0.22, -2.83), Vector3(0.15, 3.06, 0.15), CHENE)
		collision(volume, Vector3(cote * 1.58, -0.22, -2.83), Vector3(0.15, 3.06, 0.15))
	boite(Vector3(-2.01, -1.36, -3.52), Vector3(0.71, 0.78, 0.64), CHENE)
	boite(Vector3(-2.01, -0.91, -3.52), Vector3(0.48, 0.21, 0.34), FER)
	boite(Vector3(-2.02, -0.77, -3.52), Vector3(0.79, 0.10, 0.36), FER)
	collision(volume, Vector3(-2.01, -1.27, -3.52), Vector3(0.71, 0.96, 0.64))
	for i in 6:
		forme(&"rond", Vector3(2.40 + 0.20 * (i % 3), -1.63 + 0.19 * floori(i / 3.0), -2.55),
			Vector3(0.19, 0.85, 0.19), CHENE.darkened(0.06 * (i % 4)), Basis(Vector3.RIGHT, PI / 2))
	installer(volume)

func retailler_forge(parent: Node3D, nom: String, p: Vector3, taille: Vector3) -> void:
	var element := parent.get_node(nom) as MeshInstance3D
	var volume := parent.get_node("Collision" + nom) as CollisionShape3D
	var bloc := BoxMesh.new()
	bloc.size = taille
	var boite_collision := BoxShape3D.new()
	boite_collision.size = taille
	element.mesh = bloc
	element.position = p
	volume.shape = boite_collision
	volume.position = p

func lueur(parent: Node3D, p: Vector3, taille: float, couleur := Color("#ffc66b")) -> void:
	var globe := MeshInstance3D.new()
	var cristal := SphereMesh.new()
	cristal.radial_segments = 5
	cristal.rings = 2
	globe.mesh = cristal
	var mat := surface(couleur)
	mat.emission_enabled = true
	mat.emission = couleur
	mat.emission_energy_multiplier = 0.65
	globe.material_override = mat
	globe.position = p
	globe.scale = Vector3(taille * 0.64, taille, taille * 0.64)
	parent.add_child(globe)

func sol(chemins: Array[Curve2D], largeurs: Array[float], place: PackedVector2Array, seuils: int) -> void:
	var prairie := MeshInstance3D.new()
	prairie.name = "Prairie"
	var plateau := PlaneMesh.new()
	plateau.size = Vector2(180, 180)
	prairie.mesh = plateau
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://village_herbe.gdshader")
	prairie.material_override = mat
	add_child(prairie)
	for signe in [-1, 1]:
		collision(self, Vector3(signe * 30.5, 1.5, 0), Vector3(1, 3, 62))
		collision(self, Vector3(0, 1.5, signe * 30.5), Vector3(62, 3, 1))

	var pavage := SurfaceTool.new()
	pavage.begin(Mesh.PRIMITIVE_TRIANGLES)
	pavage.set_material(materiau)
	paver_zone(pavage, place, Color("#918578"))
	for groupe: Vector2i in [Vector2i(seuils, chemins.size()), Vector2i(0, seuils)]:
		for i in range(groupe.x, groupe.y):
			var largeur_seuil := largeurs[i]
			if i < seuils:
				largeur_seuil = 2.36 if i == seuils - 1 else 1.18
			var contour := rive_chemin(chemins[i], largeurs[i], largeur_seuil)
			paver_zone(pavage, contour, Color("#8e8170"))
	var pierres := MeshInstance3D.new()
	pierres.name = "Place et chemins pavés"
	pierres.mesh = pavage.commit()
	pierres.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(pierres)

func rive_chemin(courbe: Curve2D, largeur: float, seuil: float) -> PackedVector2Array:
	var longueur := courbe.get_baked_length()
	var rangs := ceili(longueur / 0.64)
	var gauche := PackedVector2Array()
	var droite := PackedVector2Array()
	for i in range(rangs + 1):
		var d := longueur * i / rangs
		var point := courbe.sample_baked(d)
		var tangent := courbe.sample_baked(minf(longueur, d + 0.16)) - courbe.sample_baked(maxf(0.0, d - 0.16))
		var normale := tangent.orthogonal().normalized()
		var demi := lerpf(seuil, largeur, smoothstep(0.0, 1.45, d)) * 0.5
		var variation := sin(i * 2.37) * minf(0.085, d * 0.08)
		gauche.append(point + normale * (demi + variation))
		droite.append(point - normale * (demi - variation * 0.62))
	droite.reverse()
	gauche.append_array(droite)
	return gauche

func paver_zone(pavage: SurfaceTool, contour: PackedVector2Array, teinte: Color) -> void:
	var limites := Rect2(contour[0], Vector2.ZERO)
	for point in contour:
		limites = limites.expand(point)
	var min_case := Vector2i((limites.position / PAS_PAVE).floor()) - Vector2i.ONE
	var max_case := Vector2i((limites.end / PAS_PAVE).ceil()) + Vector2i.ONE
	var hauteur_joint := 0.001 + empreintes.size() * 0.00006
	daller(pavage, contour, hauteur_joint, JOINT)
	for x in range(min_case.x, max_case.x + 1):
		for z in range(min_case.y, max_case.y + 1):
			var indice := Vector2i(x, z)
			var centre := ancrage_pave(indice)
			if not pres_du_contour(centre, contour, 0.55):
				continue
			# Quelques pierres manquent et laissent affleurer le lit de pose.
			if bruit_pave(indice, 19) < 0.045:
				continue
			var cellule := cellule_pave(indice, centre)
			var morceaux := Geometry2D.intersect_polygons(cellule, contour)
			for zone in empreintes:
				if morceaux.is_empty() or not pres_du_contour(centre, zone, 0.62):
					continue
				var reste: Array[PackedVector2Array] = []
				for morceau in morceaux:
					reste.append_array(Geometry2D.clip_polygons(morceau, zone))
				morceaux = reste
			for morceau in morceaux:
				pave(pavage, morceau, teinte)
	empreintes.append(contour)

func ancrage_pave(indice: Vector2i) -> Vector2:
	var variation := Vector2(bruit_pave(indice, 5), bruit_pave(indice, 13))
	return (Vector2(indice) + (variation - Vector2.ONE * 0.5) * 0.94) * PAS_PAVE

func bruit_pave(indice: Vector2i, graine: int) -> float:
	return float(hash(Vector3i(indice.x, indice.y, graine)) & 65535) / 65535.0

func cellule_pave(indice: Vector2i, centre: Vector2) -> PackedVector2Array:
	# La médiatrice entre deux centres définit leur joint commun à travers toutes les zones.
	var coins := PackedVector2Array([centre + Vector2(-1, -1), centre + Vector2(1, -1),
		centre + Vector2(1, 1), centre + Vector2(-1, 1)])
	for x in range(-2, 3):
		for z in range(-2, 3):
			if x == 0 and z == 0:
				continue
			var axe := ancrage_pave(indice + Vector2i(x, z)) - centre
			var demi := axe.length_squared() * 0.5
			var coupe := PackedVector2Array()
			for i in coins.size():
				var a := coins[i]
				var b := coins[(i + 1) % coins.size()]
				var da := (a - centre).dot(axe) - demi
				var db := (b - centre).dot(axe) - demi
				if da <= 0.0:
					coupe.append(a)
				if (da <= 0.0) != (db <= 0.0):
					coupe.append(a.lerp(b, da / (da - db)))
			coins = coupe
	return coins


func pres_du_contour(p: Vector2, contour: PackedVector2Array, marge: float) -> bool:
	if Geometry2D.is_point_in_polygon(p, contour):
		return true
	for i in contour.size():
		var a := contour[i]
		var b := contour[(i + 1) % contour.size()]
		if Geometry2D.get_closest_point_to_segment(p, a, b).distance_squared_to(p) < marge * marge:
			return true
	return false

func pave(outil: SurfaceTool, cellule: PackedVector2Array, teinte: Color) -> void:
	if cellule.size() < 3:
		return
	if Geometry2D.is_polygon_clockwise(cellule):
		cellule.reverse()
	var empreinte := Geometry2D.offset_polygon(cellule, -alea.randf_range(0.013, 0.032), Geometry2D.JOIN_SQUARE)
	var couleur := teinte.lerp(Color("#685f52"), alea.randf_range(0.0, 0.42))
	var h := alea.randf_range(0.008, 0.023)
	for bord in empreinte:
		var coins := PackedVector2Array()
		for i in bord.size():
			var a := bord[i]
			var b := bord[(i + 1) % bord.size()]
			var chanfrein := minf(0.30, alea.randf_range(0.022, 0.069) / maxf(a.distance_to(b), 0.001))
			coins.append(a.lerp(b, chanfrein))
			if a.distance_squared_to(b) > 0.08 and alea.randf() < 0.12:
				coins.append(a.lerp(b, 0.43))
				coins.append(a.lerp(b, 0.52).lerp(bord[(i + 2) % bord.size()], 0.10))
				coins.append(a.lerp(b, 0.60))
			coins.append(b.lerp(a, chanfrein))
		var sommet := PackedVector2Array()
		var centre := Vector2.ZERO
		for coin in coins:
			centre += coin
		centre /= coins.size()
		for coin in coins:
			sommet.append(coin.move_toward(centre, 0.007))
		daller(outil, sommet, h, couleur)
		for i in coins.size():
			var j := (i + 1) % coins.size()
			var ombre := couleur.darkened(0.13)
			pave_face(outil, [sommet[i], coins[i], coins[j]], [h, 0.004, 0.004], ombre)
			pave_face(outil, [sommet[i], coins[j], sommet[j]], [h, 0.004, h], ombre)

func pave_face(outil: SurfaceTool, points: Array[Vector2], hauteurs: Array[float], col: Color) -> void:
	for i in 3:
		outil.set_normal(Vector3.UP)
		outil.set_color(col)
		outil.add_vertex(Vector3(points[i].x, hauteurs[i], points[i].y))

func daller(outil: SurfaceTool, contour: PackedVector2Array, hauteur: float, col: Color) -> void:
	for i in Geometry2D.triangulate_polygon(contour):
		var p := contour[i]
		outil.set_normal(Vector3.UP)
		outil.set_color(col)
		outil.add_vertex(Vector3(p.x, hauteur, p.y))


func rocher(volume: Node3D) -> void:
	var bloc := volume.get_node("Volume") as MeshInstance3D
	var taille := (bloc.mesh as BoxMesh).size
	bloc.hide()
	forme(&"feuille", Vector3(-0.15, -taille.y * 0.08, 0.04), taille * Vector3(0.94, 1.16, 0.89),
		Color("#918478"), Basis(Vector3.UP, 0.49))
	forme(&"feuille", Vector3(taille.x * 0.29, -taille.y * 0.21, 0.09), taille * Vector3(0.52, 0.66, 0.62),
		Color("#ada08d"), Basis(Vector3.UP, -0.18))
	installer(volume)

func agrandir_fontaine(fontaine: Node3D, facteur: float) -> void:
	var bassin = fontaine.get_node("Bassin")
	bassin.construire(false)
	bassin.scale = Vector3(facteur, 1.65, facteur)
	for nom in ["CollisionEst", "CollisionOuest", "CollisionNord", "CollisionSud"]:
		var volume := fontaine.get_node(nom) as CollisionShape3D
		var cylindre := volume.shape.duplicate() as CylinderShape3D
		cylindre.radius *= facteur
		cylindre.height *= bassin.scale.y
		var p := volume.position
		volume.position = Vector3(p.x * facteur, -fontaine.position.y + cylindre.height * 0.5, p.z * facteur)
		volume.shape = cylindre

func arbre_des_etoiles(fontaine: Node3D) -> void:
	var tronc: MeshInstance3D = fontaine.get_node("Tronc de l’Arbre aux Étoiles")
	var cime: MeshInstance3D = fontaine.get_node("Cime de l’Arbre aux Étoiles")
	tronc.hide()
	cime.hide()
	var pied := Vector3(-4.82, -fontaine.position.y, 0.87)
	fontaine.get_node("CollisionTronc").position = pied + Vector3.UP * 2.3
	var noeud := pied + Vector3(-0.14, 2.65, 0.12)
	poutre(pied, pied + Vector3(0.27, 1.5, 0), 0.88, BOIS, &"rond")
	poutre(pied + Vector3(0.27, 1.3, 0), noeud, 0.60, CHENE, &"rond")
	forme(&"rond", pied + Vector3.UP * 0.03, Vector3(2.15, 0.085, 1.89), Color("#69774c"))
	for i in 7:
		var angle := i * TAU / 7.0
		var branche := Vector3(cos(angle), 0, sin(angle))
		poutre(pied + Vector3.UP * 0.19, pied + branche * 1.02 + Vector3.UP * 0.055, 0.22, BOIS, &"rond")
		var sommet := noeud + branche * alea.randf_range(1.05, 2.32) + Vector3.UP * alea.randf_range(1.8, 2.62)
		poutre(noeud, sommet, 0.31, CHENE, &"rond")
		for grappe in 5:
			var a := angle + TAU * grappe / 5.0
			var ecart := Vector3(cos(a) * 0.53, alea.randf_range(-0.15, 0.62), sin(a) * 0.55)
			var teinte := Color("#774d8d").lerp(Color("#b98bc0"), alea.randf_range(0.0, 0.75))
			var echelle := alea.randf_range(0.83, 1.15)
			forme(&"feuille", sommet + ecart, Vector3(1.47, 1.08, 1.38) * echelle, teinte, Basis(Vector3.UP, a))
		if i % 2 == 0:
			etoile(fontaine, sommet + branche * 1.27 + Vector3.UP * 0.76, angle)
	for i in 5:
		var angle := TAU * i / 5.0
		var p := pied + Vector3(cos(angle) * 0.63 - 0.16, 5.80 + 0.31 * sin(angle), sin(angle) * 0.65)
		forme(&"feuille", p, Vector3(1.51, 1.15, 1.44), Color("#9865ad").lightened(0.08 * (i % 3)))

	etoile(fontaine, pied + Vector3(0.58, 4.76, 2.03), 0.38)
	installer(fontaine)

func etoile(parent: Node3D, p: Vector3, angle: float) -> void:
	var etoile_mesh := MeshInstance3D.new()
	var mat := surface(Color("#ffe5a0"))
	mat.emission_enabled = true
	mat.emission = Color("#ffc269")
	mat.emission_energy_multiplier = 1.2
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var dessin := SurfaceTool.new()
	dessin.begin(Mesh.PRIMITIVE_TRIANGLES)
	dessin.set_material(mat)
	for axe in [0.0, PI * 0.5]:
		var orientation := Basis(Vector3.UP, axe)
		for profondeur in [-0.08, 0.08]:
			for i in 8:
				dessin.add_vertex(orientation * Vector3(0, 0, profondeur))
				for j in [i, i + 1]:
					var a: float = j * TAU / 8.0
					var rayon := 0.28 if j % 2 == 0 else 0.088
					dessin.add_vertex(orientation * Vector3(sin(a) * rayon, cos(a) * rayon, 0))

	dessin.generate_normals()
	etoile_mesh.mesh = dessin.commit()
	etoile_mesh.position = p
	etoile_mesh.rotation.y = angle
	parent.add_child(etoile_mesh)

func mobilier() -> void:
	for p: Vector3 in [Vector3(-7.07, 0, 2.422), Vector3(4.032, 0, -4.281), Vector3(6.155, 0, 7.034),
			Vector3(-2.312, 0, 9.187), Vector3(0.738, 0, -9.571), Vector3(9.339, 0, -4.65)]:
		lampadaire(p)
	banc(Vector3(-3.959, 0, 3.677), 0.32)
	banc(Vector3(-3.178, 0, -2.953), -0.21)
	banc(Vector3(5.337, 0, 0.085), 1.37)
	barriere([Vector3(-20.6, 0, 5.559), Vector3(-20.856, 0, 9.125), Vector3(-18.684, 0, 10.909), Vector3(-15.793, 0, 11.155)])
	barriere([Vector3(-11.011, 0, 14.919), Vector3(-9.266, 0, 16.383), Vector3(-5.911, 0, 16.014)])
	barriere([Vector3(8.79, 0, 17.723), Vector3(12.914, 0, 17.858), Vector3(14.756, 0, 15.657)])
	barriere([Vector3(20.136, 0, 4.144), Vector3(22.454, 0, 3.16), Vector3(22.759, 0, 0.577)])
	muret(Vector2(-19.697, -6.68), Vector2(-16.037, -7.356))
	muret(Vector2(-5.301, -6.188), Vector2(-3.532, -6.434))
	muret(Vector2(0.677, -6.372), Vector2(1.714, -6.188))
	muret(Vector2(3.849, -5.942), Vector2(6.167, -6.532))
	muret(Vector2(12.694, -7.111), Vector2(16.354, -6.459))
	potager(Vector3(-14.756, 0, 13.086))
	charrette(Vector3(15.073, 0, 8.756), 0.23)
	for p: Vector3 in [Vector3(15.561, 0, 3.984), Vector3(16.354, 0, 3.566), Vector3(-9.449, 0, -5.819),
			Vector3(4.191, 0, -7.578), Vector3(-19.087, 0, 9.913), Vector3(20.661, 0, 4.009)]:
		tonneau(p)
	foret()
	for p: Vector3 in [Vector3(-8.9, 0, 4.39), Vector3(-7.741, 0, -2.129), Vector3(7.997, 0, -9.14),
			Vector3(6.96, 0, -1.76), Vector3(8.607, 0, 4.329), Vector3(-15.061, 0, 4.205),
			Vector3(-4.935, 0, 9.925), Vector3(3.117, 0, 7.649), Vector3(11.779, 0, 9.556),
			Vector3(-4.813, 0, -13.224), Vector3(-9.937, 0, 15.583), Vector3(14.463, 0, 14.107),
			Vector3(0.86, 0, 21.487), Vector3(-8.961, 0, -18.611), Vector3(-22.259, 0, 4.636),
			Vector3(19.709, 0, 13.984), Vector3(-21.771, 0, 11.524), Vector3(13.243, 0, 15.337)]:
		bouquet(p)
	for p: Vector3 in [Vector3(-1.6, 0, 7.1), Vector3(1.38, 0, 7.05), Vector3(2.4, 0, 5.85),
			Vector3(-2.39, 0, 8.44), Vector3(1.82, 0, 10.77), Vector3(-3.85, 0, 11.6),
			Vector3(4.65, 0, 7.0), Vector3(4.65, 0, 9.4), Vector3(-6.3, 0, 6.05),
			Vector3(-8.0, 0, 2.95), Vector3(-7.74, 0, 5.38), Vector3(-6.85, 0, -3.2),
			Vector3(7.5, 0, -2.95), Vector3(6.95, 0, 2.65), Vector3(6.7, 0, 4.65),
			Vector3(-3.9, 0, -4.95), Vector3(2.55, 0, -6.68), Vector3(-13.0, 0, 7.3),
			Vector3(15.85, 0, 8.4), Vector3(15.65, 0, -5.3), Vector3(-16.8, 0, -9.0),
			Vector3(-8.9, 0, 17.9), Vector3(9.8, 0, 18.9), Vector3(-1.2, 0, 18.5)]:
		bouquet(p, true)
	installer(self)

func muret(debut: Vector2, fin: Vector2) -> void:
	var direction := (fin - debut).normalized()
	var angle := atan2(-direction.y, direction.x)
	var longueur := debut.distance_to(fin)
	var nombre := ceili(longueur / 0.56)
	var largeur := longueur / nombre
	for rang in 2:
		var decalage := 0.0 if rang == 0 else -0.5
		for i in range(nombre + rang):
			var a := maxf(0.0, i + decalage)
			var b := minf(float(nombre), i + 1.0 + decalage)
			var p := debut + direction * largeur * (a + b) * 0.5
			var pierre := PIERRE.lerp(Color("#635c54"), alea.randf_range(0.13, 0.44))
			boite(Vector3(p.x, 0.13 + rang * 0.24, p.y), Vector3((b - a) * largeur - 0.027, 0.24, 0.47), pierre, angle)
	var milieu := (debut + fin) * 0.5
	collision(self, Vector3(milieu.x, 0.23, milieu.y), Vector3(longueur, 0.46, 0.48), angle)

func foret() -> void:
	# Les bosquets encadrent les constructions. Leurs clairières laissent lire les routes.
	var bosquets := [
		[Vector2(-25.8, -20.15), Vector2(-23.7, -25.5), Vector2(-21.0, -21.8),
			Vector2(-19.1, -26.8), Vector2(-17.2, -22.9), Vector2(-15.6, -19.5), Vector2(-13.2, -24.8)],
		[Vector2(-11.1, -27.1), Vector2(-8.8, -22.3), Vector2(-5.65, -26.4),
			Vector2(-4.1, -20.0), Vector2(-8.7, -17.9)],
		[Vector2(3.35, -25.8), Vector2(5.1, -21.15), Vector2(7.63, -27.1),
			Vector2(9.4, -23.6), Vector2(11.25, -19.4), Vector2(13.45, -24.1)],
		[Vector2(16.2, -27.0), Vector2(18.9, -23.15), Vector2(21.3, -26.15),
			Vector2(21.45, -19.7), Vector2(25.15, -23.8), Vector2(26.56, -18.5), Vector2(22.7, -15.25)],
		[Vector2(-26.1, -13.1), Vector2(-23.9, -10.0), Vector2(-27.2, 1.3),
			Vector2(-24.4, 5.65), Vector2(-25.35, 10.4), Vector2(-21.9, 15.9)],
		[Vector2(25.7, -10.8), Vector2(27.1, -6.75), Vector2(25.55, 2.66),
			Vector2(27.6, 7.75), Vector2(23.95, 10.9), Vector2(21.1, 15.6)],
		[Vector2(-17.4, 20.25), Vector2(-14.35, 23.6), Vector2(-8.4, 22.05),
			Vector2(8.15, 23.15), Vector2(13.5, 21.3), Vector2(18.4, 19.65)],
	]
	for bosquet: Array in bosquets:
		for p: Vector2 in bosquet:
			sapin(Vector3(p.x, 0, p.y), alea.randf_range(3.25, 6.65))
	for p: Vector3 in [Vector3(-20.2, 0, -13.4), Vector3(6.72, 0, -16.15), Vector3(-13.9, 0, 18.8),
			Vector3(16.95, 0, 12.35), Vector3(20.8, 0, -6.4), Vector3(-18.3, 0, 2.2),
			Vector3(3.8, 0, 15.85), Vector3(-4.1, 0, 15.36)]:
		feuillu(p, alea.randf_range(2.55, 4.0))

func sapin(p: Vector3, hauteur: float) -> void:
	poutre(p, p + Vector3.UP * hauteur * 0.56, hauteur * 0.10, BOIS.darkened(0.16), &"rond")
	collision(self, p + Vector3.UP * 0.62, Vector3(0.48, 1.25, 0.48))
	var angle := alea.randf() * TAU
	for i in 4:
		var niveau := i / 3.0
		var diametre := hauteur * lerpf(0.58, 0.25, niveau)
		var vert := Color("#455638").lerp(Color("#74874a"), 0.55 * niveau + alea.randf_range(0.0, 0.28))
		forme(&"sapin", p + Vector3.UP * hauteur * (0.34 + 0.159 * i),
			Vector3(diametre, hauteur * 0.39, diametre), vert, Basis(Vector3.UP, angle + i * 0.25))


func lampadaire(p: Vector3) -> void:
	boite(p + Vector3.UP * 0.13, Vector3(0.43, 0.26, 0.42), PIERRE)
	boite(p + Vector3.UP * 1.18, Vector3(0.19, 2.2, 0.20), BOIS)
	boite(p + Vector3(0.22, 2.18, 0), Vector3(0.65, 0.13, 0.16), BOIS)
	poutre(p + Vector3(0, 1.85, 0), p + Vector3(0.43, 2.14, 0), 0.09, CHENE)
	boite(p + Vector3(0.49, 1.80, 0), Vector3(0.30, 0.08, 0.29), FER)
	boite(p + Vector3(0.49, 2.05, 0), Vector3(0.33, 0.085, 0.31), FER)
	lueur(self, p + Vector3(0.49, 1.926, 0), 0.26)
	collision(self, p + Vector3.UP * 0.65, Vector3(0.40, 1.30, 0.39))

func banc(p: Vector3, angle: float) -> void:
	var t := Transform3D(Basis(Vector3.UP, angle), p)
	for x in [-0.69, 0.69]:
		boite(t * Vector3(x, 0.25, 0), Vector3(0.17, 0.51, 0.43), BOIS, angle)
		boite(t * Vector3(x, 0.48, -0.20), Vector3(0.14, 0.86, 0.11), BOIS, angle)
	for z in [-0.18, 0.0, 0.18]:
		boite(t * Vector3(0, 0.48, z), Vector3(1.83, 0.094, 0.16), CHENE, angle)
	for y in [0.68, 0.87]:
		boite(t * Vector3(0, y, -0.22), Vector3(1.82, 0.16, 0.09), CHENE, angle)
	collision(self, p + Vector3.UP * 0.45, Vector3(1.83, 0.90, 0.52), angle)

func barriere(points: Array[Vector3]) -> void:
	for p in points:
		boite(p + Vector3.UP * 0.43, Vector3(0.17, 0.86, 0.17), BOIS)
	for i in range(points.size() - 1):
		var a := points[i]
		var b := points[i + 1]
		for hauteur in [0.29, 0.62]:
			poutre(a + Vector3.UP * hauteur, b + Vector3.UP * (hauteur + 0.035 * (i % 2)), 0.115, CHENE)
		var cap := atan2(b.x - a.x, b.z - a.z)
		collision(self, (a + b) / 2.0 + Vector3.UP * 0.43, Vector3(0.18, 0.86, a.distance_to(b)), cap)

func caisses_du_bati(batiment: Node3D, index: int) -> void:
	# Les ancrages laissent 40 cm entre le bord des caisses et le soubassement.
	var ancrages := {0: Vector2(-3.76, -0.75), 2: Vector2(-1.04, 2.30),
		4: Vector2(-2.30, 3.24), 8: Vector2(1.92, -2.81), 9: Vector2(3.47, 2.05)}
	if not ancrages.has(index):
		return
	var ancrage: Vector2 = ancrages[index]
	var p := batiment.to_global(Vector3(ancrage.x, 0, ancrage.y))
	p.y = 0.0
	caisse(p, batiment.rotation.y)

func caisse(p: Vector3, angle: float) -> void:
	var pose := Transform3D(Basis(Vector3.UP, angle), p)
	var cote := 0.59
	boite(pose * (Vector3.UP * 0.28), Vector3(cote, 0.56, cote), BOIS, angle)
	for i in 3:
		var h := 0.096 + i * 0.18
		var teinte := CHENE.darkened(0.08 + i * 0.025)
		for signe in [-1, 1]:
			boite(pose * Vector3(0, h, signe * 0.302), Vector3(0.61, 0.166, 0.034), teinte, angle)
			boite(pose * Vector3(signe * 0.302, h, 0), Vector3(0.034, 0.166, 0.57), teinte.darkened(0.06), angle)
	for x in [-0.20, 0.0, 0.20]:
		boite(pose * Vector3(x, 0.566, 0), Vector3(0.192, 0.027, 0.62), CHENE, angle)
	for sens in [-1, 1]:
		var z: float = sens * 0.326
		for x in [-0.255, 0.255]:
			boite(pose * Vector3(x, 0.28, z), Vector3(0.064, 0.55, 0.024), BOIS, angle)
		poutre(pose * Vector3(-0.22, 0.10, z), pose * Vector3(0.22, 0.46, z), 0.036, BOIS)
	collision(self, pose * (Vector3.UP * 0.28), Vector3(0.64, 0.57, 0.65), angle).add_to_group("caisses_brune")

func tonneau(p: Vector3) -> void:
	forme(&"rond", p + Vector3.UP * 0.38, Vector3(0.58, 0.76, 0.58), CHENE)
	for hauteur in [0.16, 0.61]:
		forme(&"rond", p + Vector3.UP * hauteur, Vector3(0.611, 0.06, 0.611), FER)
	collision(self, p + Vector3.UP * 0.38, Vector3(0.57, 0.76, 0.57))

func potager(p: Vector3) -> void:
	boite(p + Vector3.UP * 0.10, Vector3(3.35, 0.21, 2.48), Color("#655039"))
	for cote in [-1, 1]:
		boite(p + Vector3(cote * 1.74, 0.17, 0), Vector3(0.15, 0.32, 2.57), BOIS)
		boite(p + Vector3(0, 0.17, cote * 1.27), Vector3(3.62, 0.32, 0.15), BOIS)
	for x in range(-3, 4):
		for z in [-0.76, 0.0, 0.76]:
			var plante := p + Vector3(x * 0.42, 0.27, z)
			if z > 0.5:
				forme(&"feuille", plante, Vector3(0.27, 0.25, 0.25), Color("#d57f3e"))
			for dx in [-0.075, 0.075]:
				forme(&"feuille", plante + Vector3(dx, 0.09, 0), Vector3(0.18, 0.25, 0.20), Color("#769652").lightened(alea.randf_range(0, 0.19)), Basis(Vector3.FORWARD, dx * 6))
	collision(self, p + Vector3.UP * 0.17, Vector3(3.60, 0.34, 2.65))

func charrette(p: Vector3, angle: float) -> void:
	var t := Transform3D(Basis(Vector3.UP, angle), p)
	boite(t * Vector3(0, 0.65, 0), Vector3(1.18, 0.15, 1.88), BOIS, angle)
	for signe in [-1, 1]:
		boite(t * Vector3(signe * 0.56, 0.87, 0), Vector3(0.14, 0.36, 1.74), CHENE, angle)
		poutre(t * Vector3(signe * 0.49, 0.60, 0.48), t * Vector3(signe * 0.54, 0.25, 1.85), 0.12, BOIS)
		var moyeu := t * Vector3(signe * 0.70, 0.54, -0.09)
		for i in 12:
			var a: float = TAU * i / 12.0
			var b := TAU * (i + 1) / 12.0
			var bord := t.basis * Vector3(0, cos(a), sin(a)) * 0.46
			var suivant := t.basis * Vector3(0, cos(b), sin(b)) * 0.46
			poutre(moyeu + bord, moyeu + suivant, 0.105, FER)
			if i % 2 == 0:
				poutre(moyeu, moyeu + bord, 0.061, CHENE)
		forme(&"rond", moyeu, Vector3(0.20, 0.20, 0.20), CHENE, t.basis * Basis(Vector3.FORWARD, PI / 2.0))
	for z in [-0.52, 0.34]:
		boite(t * Vector3(0, 0.95, z), Vector3(0.94, 0.45, 0.71), Color("#bc944a"), angle)
		for x in [-0.27, 0.27]:
			boite(t * Vector3(x, 1.186, z), Vector3(0.035, 0.025, 0.72), BOIS, angle)
	collision(self, t * Vector3(0, 0.51, 0), Vector3(1.54, 1.02, 1.85), angle)

func feuillu(p: Vector3, hauteur: float) -> void:
	var noeud := p + Vector3(0.08, hauteur * 0.53, 0)
	poutre(p, noeud, hauteur * 0.11, BOIS, &"rond")
	collision(self, p + Vector3.UP * 0.75, Vector3(0.42, 1.5, 0.42))
	for i in 5:
		var a := i * TAU / 5.0
		var branche := Vector3(cos(a), 0, sin(a)) * hauteur * 0.22
		var cime := p + Vector3.UP * hauteur * (0.78 + 0.09 * (i % 3)) + branche
		poutre(noeud, cime, hauteur * 0.065, BOIS, &"rond")
		forme(&"feuille", cime, Vector3(0.46, 0.53, 0.53) * hauteur,
			Color("#717d43").lightened(alea.randf_range(-0.1, 0.21)), Basis(Vector3.UP, a))

func bouquet(p: Vector3, ras := false) -> void:
	for contour in empreintes:
		if pres_du_contour(Vector2(p.x, p.z), contour, 0.63 if ras else 0.66):
			return
	for i in (9 if ras else 7):
		var base := p + Vector3(alea.randf_range(-0.46, 0.46), 0.0, alea.randf_range(-0.43, 0.43))
		var hauteur := alea.randf_range(0.058, 0.135) if ras else alea.randf_range(0.12, 0.24)
		var orientation := alea.randf() * TAU
		var sommet := base + Vector3(cos(orientation) * 0.06, hauteur, sin(orientation) * 0.06)
		var vert := Color("#647d45").lightened(alea.randf_range(0.03, 0.15))
		poutre(base, sommet, 0.012, vert.darkened(0.06))
		for sens in [-1, 1]:
			var angle: float = orientation + sens * 1.15
			var feuille := Vector3(cos(angle), 0.32, sin(angle)) * 0.077
			forme(&"feuille", base.lerp(sommet, 0.43 + 0.11 * sens) + feuille * 0.5,
				Vector3(0.145, 0.03, 0.055), vert, Basis(Vector3.UP, -angle) * Basis(Vector3.BACK, 0.36))
		if ras or i % 2 == 0:
			var col := Color("#e6d5aa") if i < 4 else Color("#bc858e")
			for petale in 5:
				var a := orientation + TAU * petale / 5.0
				var p_petale := sommet + Vector3(cos(a) * 0.031, 0.004, sin(a) * 0.031)
				forme(&"feuille", p_petale, Vector3(0.046, 0.019, 0.029), col, Basis(Vector3.UP, -a))
			forme(&"feuille", sommet + Vector3.UP * 0.013, Vector3(0.034, 0.028, 0.034), Color("#d4a449"))
