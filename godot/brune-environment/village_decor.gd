extends Node3D
## Décor de la maquette. Les gros objets ont des collisions, les plantes et les pavés restent franchissables.

const BOIS := Color("#77462c")
const CHENE := Color("#af7243")
const PIERRE := Color("#9c917e")
const FER := Color("#434047")
const PLATRE := Color("#ddbf90")
const VITRE := Color("#38434a")
const Pavage = preload("res://village_pavage.gd")
const BANC = preload("res://bibliotheque/banc.tscn")
const LAMPADAIRE = preload("res://bibliotheque/lampadaire.tscn")
const CIBLE_LAMPADAIRES := Vector3(0.25, 0, 0.7)
const FinitionMobilier = preload("res://mobilier_finitions.gd")
const MaisonColombages = preload("res://colombages/maison-jeu.glb")
const TextureBois = preload("res://colombages/bois.png")
const PaletteColombages = preload("res://colombages/palette.gdshader")
const LARGEUR_SOCLE := 4.813
const PROFONDEUR_SOCLE := 4.439
const HAUTEUR_GABARIT := 3.5
const FAMILLES_COLOMBAGES := ["bois", "tuiles", "enduit", "pierre", "verre"]
const PALETTES_COLOMBAGES := {
	&"Chêne et prune": [],
	&"Noyer et ardoise": ["75503e", "405b76", "d2cbb0", "9d9c93", "6f8ea6"],
	&"Chêne clair et mousse": ["ad9163", "526c52", "dfcb9a", "bba78a", "54788d"],
	&"Brun fumé et terre cuite": ["504340", "ac5748", "d0b5a2", "b7a394", "6f829b"],
}
const TOITS := ["#485572", "#ae5644", "#82624c", "#b56343", "#943e36", "#ba7543",
	"#a75b46", "#536784", "#9d4642", "#813f39"]

var alea := RandomNumberGenerator.new()
var finitions := RandomNumberGenerator.new()
var formes: Dictionary
var lots: Dictionary = {}
var empreintes: Array[PackedVector2Array] = []
var materiau := StandardMaterial3D.new()
var finitions_colombages: Dictionary[StringName, ShaderMaterial] = {}

func _init() -> void:
	alea.seed = 1873
	finitions.seed = 74029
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
	formes.merge(FinitionMobilier.creer(rond))

func forme(type: StringName, p: Vector3, taille: Vector3, couleur: Color, orientation := Basis.IDENTITY) -> void:
	if not lots.has(type):
		lots[type] = []
	lots[type].append([Transform3D(orientation * Basis.from_scale(taille), p), couleur])

func boite(p: Vector3, taille: Vector3, couleur: Color, angle := 0.0) -> void:
	forme(&"boite", p, taille, couleur, Basis(Vector3.UP, angle))

func boite_bois(p: Vector3, taille: Vector3, couleur: Color, angle := 0.0) -> void:
	var types: Array[StringName] = [&"bois_x", &"bois_y", &"bois_z"]
	forme(types[taille.max_axis_index()], p, taille, couleur, Basis(Vector3.UP, angle))

func habiller_bois(element: MeshInstance3D, couleur: Color) -> void:
	var taille := (element.mesh as BoxMesh).size
	boite_bois(element.position, taille, couleur)
	element.hide()

func socle_pierre(p: Vector3, taille: Vector3, couleur: Color, angle: float) -> void:
	forme(&"pierre", p, taille, couleur, Basis(Vector3.UP, angle))

func poutre(a: Vector3, b: Vector3, epaisseur: float, couleur: Color, type := &"boite") -> void:
	var direction := (b - a).normalized()
	var perpendiculaire := Vector3.RIGHT if absf(direction.dot(Vector3.RIGHT)) < 0.95 else Vector3.FORWARD
	var z := perpendiculaire.cross(direction).normalized()
	var orientation := Basis(direction.cross(z), direction, z)
	forme(type, (a + b) * 0.5, Vector3(epaisseur, a.distance_to(b), epaisseur), couleur, orientation)

func installer(parent: Node3D) -> void:
	for type in lots:
		var poses: Array = lots[type]
		if parent != self or poses.size() < 160:
			installer_lot(parent, formes[type], poses)
			continue
		# La cime d’un arbre et le mobilier du bout du village ont des volumes visibles distincts.
		var secteurs: Dictionary[Vector2i, Array] = {}
		for pose in poses:
			var p: Vector3 = pose[0].origin
			var cle := Vector2i(floori(p.x / 12.0), floori(p.z / 12.0))
			if not secteurs.has(cle):
				secteurs[cle] = []
			secteurs[cle].append(pose)
		for secteur in secteurs.values():
			installer_lot(parent, formes[type], secteur)
	lots.clear()

func installer_lot(parent: Node3D, maillage: Mesh, poses: Array) -> void:
	var instances := MultiMesh.new()
	instances.transform_format = MultiMesh.TRANSFORM_3D
	instances.use_colors = true
	instances.mesh = maillage
	instances.instance_count = poses.size()
	for i in poses.size():
		instances.set_instance_transform(i, poses[i][0])
		instances.set_instance_color(i, poses[i][1])
	var groupe := MultiMeshInstance3D.new()
	groupe.multimesh = instances
	groupe.material_override = maillage.surface_get_material(0) if maillage.surface_get_material(0) else materiau
	parent.add_child(groupe)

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

func maison_colombages(corps: Node3D, signe: int, palette: StringName) -> void:
	var gabarit := corps.get_node("CollisionShape3D") as CollisionShape3D
	var taille := (gabarit.shape as BoxShape3D).size
	var orientation := Basis.IDENTITY if signe == 1 else Basis(Vector3.UP, PI)
	var echelle := Vector3(taille.x / LARGEUR_SOCLE, taille.y / HAUTEUR_GABARIT, taille.z / PROFONDEUR_SOCLE)
	var modele := MaisonColombages.instantiate() as Node3D
	modele.name = palette
	modele.transform = Transform3D(orientation.scaled(echelle), gabarit.position - Vector3.UP * taille.y / 2.0)
	var maillage := modele as MeshInstance3D
	if maillage == null:
		maillage = modele.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
	if not finitions_colombages.has(palette):
		var finition := ShaderMaterial.new()
		finition.shader = PaletteColombages
		finition.set_shader_parameter("texture_bois", TextureBois)
		var teintes: Array = PALETTES_COLOMBAGES.get(palette, [])
		finition.set_shader_parameter("palette_originale", teintes.is_empty())
		for i in teintes.size():
			var teinte := Color.html(teintes[i])
			finition.set_shader_parameter(FAMILLES_COLOMBAGES[i], Vector3(teinte.r, teinte.g, teinte.b))
		finitions_colombages[palette] = finition
	maillage.material_override = finitions_colombages[palette]
	corps.add_child(modele)
	var mur := ^"Murs" if corps.has_node(^"Murs") else ^"Volume"
	for ancien: NodePath in [mur, ^"Toit", ^"Porte"]:
		var visuel := corps.get_node_or_null(ancien) as MeshInstance3D
		if visuel:
			visuel.hide()

func maison(corps: Node3D, signe: int, index: int) -> void:
	var mur: MeshInstance3D = corps.get_node("Murs" if corps.has_node("Murs") else "Volume")
	var dimensions: Vector3 = (mur.mesh as BoxMesh).size
	var p := mur.position
	var bas := p.y - dimensions.y / 2.0
	var x := dimensions.x / 2.0
	var z := dimensions.z / 2.0
	var avant := p.z + signe * (z + 0.04)
	var porte: MeshInstance3D = corps.get_node("Porte")
	var enduit := ShaderMaterial.new()
	enduit.shader = preload("res://village_enduit.gdshader")
	var nuance := PLATRE.lerp(Color("#c7b9a2"), 0.55 if index % 3 == 0 else 0.23)
	enduit.set_shader_parameter("chaux", nuance.darkened(0.034 * (index % 4)))
	mur.material_override = enduit
	habiller_bois(porte, BOIS.darkened(0.18))
	boite(Vector3(p.x, bas + 0.18, p.z), Vector3(dimensions.x + 0.075, 0.36, dimensions.z + 0.075), PIERRE.darkened(0.30))
	for face: int in [-1, 1]:
		var cote := Basis(Vector3.UP, face * PI * 0.5)
		var facade := Basis.IDENTITY if face == 1 else Basis(Vector3.UP, PI)
		assises(Transform3D(facade, Vector3(p.x, bas, p.z + face * (z + 0.042))), dimensions.x, 2, 0.18)
		assises(Transform3D(cote, Vector3(p.x + face * (x + 0.042), bas, p.z)), dimensions.z, 2, 0.18)
		boite(Vector3(p.x, bas + 0.362, p.z + face * (z + 0.04)), Vector3(dimensions.x, 0.064, 0.105), PIERRE.lightened(0.065))
		boite(Vector3(p.x + face * (x + 0.04), bas + 0.362, p.z), Vector3(0.105, 0.064, dimensions.z), PIERRE.lightened(0.065))
	for niveau: float in [bas + 0.41, p.y + 1.6]:
		for face: int in [-1, 1]:
			boite_bois(Vector3(0, niveau, p.z + face * z), Vector3(dimensions.x + 0.11, 0.15, 0.14), BOIS)
			boite_bois(Vector3(face * x, niveau, p.z), Vector3(0.14, 0.15, dimensions.z + 0.10), BOIS)
	for coin: int in [-1, 1]:
		for profondeur: int in [-1, 1]:
			boite_bois(Vector3(coin * x, p.y, p.z + profondeur * z), Vector3(0.20, 3.48, 0.20), BOIS)
		poutre(Vector3(coin * (x - 0.12), p.y + 1.52, avant),
			Vector3(coin * (x - 0.72), p.y + 0.77, avant), 0.13, CHENE, &"bois_y")
		var orientation := 0.0 if signe == 1 else PI
		var bois_fenetre := CHENE.lerp(Color("#746447"), 0.45 if index % 3 == 0 else 0.16)
		fenetre(Vector3(coin * x * 0.66, bas + 1.56, avant), orientation, index % 3 == 1, bois_fenetre)
		fenetre(Vector3(coin * x * 0.54, bas + 1.52, p.z - signe * (z + 0.05)), orientation + PI, false, bois_fenetre)
		for position_z: float in [-0.94, 0.94]:
			fenetre(Vector3(coin * (x + 0.045), bas + 1.62, position_z), coin * PI * 0.5, false, bois_fenetre)
		for y: float in [bas + 0.61, bas + 3.20]:
			forme(&"rond", Vector3(coin * x, y, avant + signe * 0.07), Vector3(0.040, 0.024, 0.040),
				BOIS.darkened(0.20), Basis(Vector3.RIGHT, PI * 0.5))
		poutre(Vector3(coin * x, p.y + 1.5, -z + 0.1),
			Vector3(coin * x, p.y + 0.50, -z + 0.66), 0.14, BOIS, &"bois_y")
		poutre(Vector3(coin * x, p.y + 1.5, z - 0.1),
			Vector3(coin * x, p.y + 0.50, z - 0.66), 0.14, BOIS, &"bois_y")
		boite_bois(Vector3(coin * x, p.y, 0), Vector3(0.13, 3.32, 0.14), BOIS)
		boite_bois(Vector3(coin * 0.55, bas + 1.2, avant), Vector3(0.14, 2.4, 0.21), CHENE)
	for i in range(-2, 3):
		var bois := CHENE.darkened(finitions.randf_range(0.17, 0.30))
		boite_bois(Vector3(i * 0.175, bas + 1.19, avant + signe * 0.025), Vector3(0.163, 2.38, 0.07), bois)
		var marque := finitions.randf_range(-0.035, 0.040)
		boite(Vector3(i * 0.175 + marque, bas + 1.22, avant + signe * 0.061),
			Vector3(0.009, finitions.randf_range(0.58, 1.20), 0.006), bois.darkened(0.12))
	for y: float in [bas + 0.46, bas + 1.87]:
		boite(Vector3(-0.268, y, avant + signe * 0.075), Vector3(0.337, 0.071, 0.028), FER)
		for x_clou: float in [-0.395, -0.225, -0.12]:
			forme(&"rond", Vector3(x_clou, y, avant + signe * 0.095), Vector3(0.028, 0.016, 0.028),
				FER.lightened(0.23), Basis(Vector3.RIGHT, PI * 0.5))
	boite(Vector3(0.32, bas + 1.02, avant + signe * 0.072), Vector3(0.125, 0.191, 0.025), FER)
	boite_bois(Vector3(0, bas + 2.47, avant), Vector3(1.25, 0.17, 0.25), BOIS)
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
			Vector3(cote * 0.67, bas + 2.69, butee + signe * 0.36), 0.11, BOIS, &"bois_y")
	boite_bois(Vector3(0, bas + 2.79 + casquette, butee), Vector3(0.10, 0.08, 0.92), CHENE)
	if index % 2 == 0:
		boite_bois(Vector3(0, bas + 2.58, avant + signe * 0.15), Vector3(0.278, 0.115, 0.038), BOIS)
		boite(Vector3(0, bas + 2.58, avant + signe * 0.174), Vector3(0.058, 0.058, 0.014), FER.lightened(0.29), 0.17)
	var sommet := toit.position.y + (toit.mesh as PrismMesh).size.y / 2.0
	var cheminee := Vector3(x * 0.47, sommet - 0.35, -signe * z * 0.47)
	for i in 4:
		boite(cheminee + Vector3.UP * i * 0.28, Vector3(0.59, 0.27, 0.63), PIERRE.lightened(0.045 * (i % 3)))
	boite(cheminee + Vector3.UP * 1.01, Vector3(0.73, 0.15, 0.76), PIERRE.lightened(0.19))
	boite(cheminee + Vector3.UP * 1.09, Vector3(0.39, 0.025, 0.40), FER)
	installer(corps)

func assises(pose: Transform3D, longueur: float, rangs: int, hauteur: float) -> void:
	var angle := atan2(pose.basis.z.x, pose.basis.z.z)
	for rang in rangs:
		var debut := -longueur * 0.5
		var fin := longueur * 0.5
		while debut < fin - 0.038:
			var reste := fin - debut
			var largeur := minf(reste, finitions.randf_range(0.24, 0.64))
			if reste - largeur < 0.13:
				largeur = reste
			var teinte := PIERRE.lerp(Color("#716354"), finitions.randf_range(0.04, 0.36))
			if finitions.randf() > 0.85:
				teinte = teinte.lightened(0.15)
			var epaisseur := finitions.randf_range(0.035, 0.063)
			boite(pose * Vector3(debut + largeur * 0.5, (rang + 0.5) * hauteur, 0),
				Vector3(largeur - 0.017, hauteur - 0.016, epaisseur), teinte, angle)
			debut += largeur

func fenetre(p: Vector3, angle: float, volets := false, teinte := CHENE) -> void:
	var t := Transform3D(Basis(Vector3.UP, angle), p)
	boite_bois(p, Vector3(0.89, 0.96, 0.175), BOIS.darkened(0.14), angle)
	for colonne: float in [-0.154, 0.154]:
		for rang: float in [-0.225, 0.0, 0.225]:
			var reflet := VITRE.lerp(Color("#617763"), finitions.randf_range(0.02, 0.33))
			boite(t * Vector3(colonne, rang, 0.096), Vector3(0.269, 0.20, 0.025), reflet, angle)
	for x: float in [-0.365, 0.0, 0.365]:
		boite_bois(t * Vector3(x, 0, 0.116), Vector3(0.075 if x else 0.041, 0.805, 0.063), teinte, angle)
	for y: float in [-0.388, -0.112, 0.112, 0.388]:
		boite_bois(t * Vector3(0, y, 0.116), Vector3(0.78, 0.059 if absf(y) > 0.2 else 0.032, 0.055), teinte, angle)
	boite(t * Vector3(0, -0.489, 0.081), Vector3(0.99, 0.113, 0.30), PIERRE, angle)
	boite(t * Vector3(0, -0.432, 0.092), Vector3(1.04, 0.034, 0.32), PIERRE.lightened(0.15), angle)
	if volets:
		for cote: int in [-1, 1]:
			for lame in 3:
				var x := cote * (0.488 + lame * 0.083)
				boite_bois(t * Vector3(x, 0.015, 0.087), Vector3(0.078, 0.77, 0.064), teinte.darkened(0.10 + lame * 0.04), angle)
			for y: float in [-0.21, 0.20]:
				boite_bois(t * Vector3(cote * 0.57, y, 0.126), Vector3(0.25, 0.065, 0.028), BOIS, angle)
				boite(t * Vector3(cote * 0.47, y, 0.145), Vector3(0.064, 0.041, 0.018), FER, angle)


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
	poutre(t * Vector3(0, haut + 0.045, ouest), t * Vector3(0, haut + 0.045, est), 0.16, CHENE, &"bois_y")
	for extremite: float in [ouest, est]:
		for cote: int in [-1, 1]:
			poutre(t * Vector3(0, haut, extremite),
				t * Vector3(cote * taille.x * 0.51, -haut, extremite), 0.125, CHENE, &"bois_y")
		poutre(t * Vector3(0, haut, extremite), t * Vector3(0, -haut, extremite), 0.13, BOIS, &"bois_y")
		poutre(t * Vector3(-taille.x * 0.48, -haut, extremite),
			t * Vector3(taille.x * 0.48, -haut, extremite), 0.13, BOIS, &"bois_y")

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
			boite_bois(Vector3(i * 1.3, 3.52, cote * 1.64), Vector3(0.36, 0.78, 0.37), CHENE)
			if i != 0:
				boite_bois(Vector3(cote * 1.63, 3.52, i * 1.26), Vector3(0.36, 0.78, 0.37), CHENE)
	for cote: int in [-1, 1]:
		boite_bois(Vector3(0, 3.52, cote * 1.64), Vector3(3.21, 0.19, 0.20), BOIS)
		boite_bois(Vector3(cote * 1.64, 3.52, 0), Vector3(0.20, 0.19, 3.21), BOIS)
	for h: float in [-2.79, -2.47, -2.15, -1.83, -1.51]:
		for x: float in [-0.57, 0.57]:
			boite(Vector3(x, h, 1.65), Vector3(0.20, 0.296, 0.16),
				PIERRE.lightened(finitions.randf_range(0.03, 0.18)))
	for i in 9:
		var angle := PI * (i + 0.5) / 9.0
		var rayon := Vector2.from_angle(angle) * 0.59
		forme(&"boite", Vector3(rayon.x, -1.35 + rayon.y, 1.675), Vector3(0.23, 0.17, 0.18),
			PIERRE.lightened(finitions.randf_range(0.06, 0.20)), Basis(Vector3.BACK, angle - PI * 0.5))
	for y: float in [-0.02, 1.6]:
		boite(Vector3(0.03, y, 1.68), Vector3(0.151, 0.49, 0.038), FER.darkened(0.43))
		boite(Vector3(0.03, y - 0.264, 1.68), Vector3(0.36, 0.071, 0.145), PIERRE.lightened(0.08))
		for x: float in [-0.105, 0.165]:
			boite(Vector3(x, y, 1.675), Vector3(0.08, 0.52, 0.118), PIERRE.lightened(0.07))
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
	habiller_bois(volume.get_node("LinteauForge0"), BOIS)
	volume.get_node("Auvent").material_override = surface(Color("#d4ae73"))
	couvrir(volume.get_node("Toit"), 9)
	for cote in [-1, 1]:
		boite(Vector3(cote * 2.76, -1.52, 0), Vector3(0.13, 0.42, 4.12), PIERRE)
		for z in [-1.96, 0.0, 1.96]:
			boite_bois(Vector3(cote * 2.75, -0.02, z), Vector3(0.14, 3.38, 0.18), BOIS)
		for y in [-0.75, 1.23]:
			boite_bois(Vector3(cote * 2.75, y, 0), Vector3(0.14, 0.18, 4.09), CHENE)
		poutre(Vector3(cote * 2.75, -0.76, 0), Vector3(cote * 2.75, 1.21, 1.73), 0.13, BOIS, &"bois_y")
	for x in [-2.57, 2.57]:
		boite_bois(Vector3(x, -0.18, -2.13), Vector3(0.22, 3.12, 0.21), BOIS)
		poutre(Vector3(x, 0.58, -2.13), Vector3(x * 0.79, 1.24, -2.13), 0.14, CHENE, &"bois_y")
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
		boite_bois(Vector3(cote * 1.58, -0.22, -2.83), Vector3(0.15, 3.06, 0.15), CHENE)
		collision(volume, Vector3(cote * 1.58, -0.22, -2.83), Vector3(0.15, 3.06, 0.15))
	boite_bois(Vector3(-2.01, -1.36, -3.52), Vector3(0.71, 0.78, 0.64), CHENE)
	boite(Vector3(-2.01, -0.91, -3.52), Vector3(0.48, 0.21, 0.34), FER)
	boite(Vector3(-2.02, -0.77, -3.52), Vector3(0.79, 0.10, 0.36), FER)
	collision(volume, Vector3(-2.01, -1.27, -3.52), Vector3(0.71, 0.96, 0.64))
	for i in 6:
		forme(&"bois_rond", Vector3(2.40 + 0.20 * (i % 3), -1.63 + 0.19 * floori(i / 3.0), -2.55),
			Vector3(0.19, 0.85, 0.19), CHENE.darkened(0.06 * (i % 4)), Basis(Vector3.RIGHT, PI / 2))
	for face: int in [-1, 1]:
		var cote := Basis(Vector3.UP, face * PI * 0.5)
		assises(Transform3D(cote, Vector3(face * 2.805, -1.73, 0)),
			4.0, 3, 0.141)
	for assise in 3:
		for i in range(-2, 3):
			var x := 0.94 + i * 0.143 + 0.03 * (assise % 2)
			boite(Vector3(x, -1.65 + 0.198 * assise, -1.323), Vector3(0.129, 0.177, 0.033),
				PIERRE.darkened(finitions.randf_range(0.10, 0.28)))
	# Enseigne suspendue au poteau. Aucun débord dans le passage à hauteur de marche.
	var enseigne := Vector3(2.23, 0.82, -2.33)
	boite_bois(enseigne + Vector3.UP * 0.33, Vector3(0.78, 0.087, 0.106), BOIS)
	for x: float in [-0.22, 0.21]:
		boite(enseigne + Vector3(x, 0.24, 0), Vector3(0.034, 0.22, 0.035), FER)
	boite_bois(enseigne, Vector3(0.59, 0.345, 0.097), BOIS.darkened(0.20))
	boite_bois(enseigne + Vector3.FORWARD * 0.06, Vector3(0.52, 0.276, 0.057), Color("#835746"))
	var fer_clair := Color("#cebb93")
	poutre(enseigne + Vector3(-0.109, -0.10, -0.096), enseigne + Vector3(0.075, 0.079, -0.096), 0.043, fer_clair)
	poutre(enseigne + Vector3(-0.019, 0.102, -0.105), enseigne + Vector3(0.126, -0.018, -0.105), 0.069, fer_clair)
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

	var pavage := Pavage.new()
	var pierres := MeshInstance3D.new()
	pierres.name = "Place et chemins pavés"
	pierres.mesh = pavage.construire(chemins, largeurs, place, seuils)
	empreintes = pavage.empreintes
	pierres.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(pierres)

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
	# Conserve la silhouette validée, indépendamment de la génération du mobilier.
	alea.state = -8983678131510600655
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

func mobilier(placements: Node3D, arbres: bool) -> void:
	for repere in placements.get_node("Lampadaires").get_children():
		# La scène du studio conserve l’angle du modèle extrait à l’origine.
		repere.placer(self, LAMPADAIRE, angle_lampadaire(repere.global_position) - angle_lampadaire(Vector3.ZERO))
	for repere in placements.get_node("Bancs").get_children():
		repere.placer(self, BANC)
	for ligne in placements.get_node("Barrières").get_children():
		var points: Array[Vector3] = []
		for repere: Marker3D in ligne.get_children():
			points.append(repere.global_position)
		if points.size() > 1:
			barriere(points)
	for ligne in placements.get_node("Murets").get_children():
		if ligne.get_child_count() == 2:
			var a: Vector3 = ligne.get_child(0).global_position
			var b: Vector3 = ligne.get_child(1).global_position
			muret(Vector2(a.x, a.z), Vector2(b.x, b.z))
	for repere in placements.get_node("Potagers").get_children():
		if not repere.placer(self):
			potager(repere.global_position)
	for repere in placements.get_node("Charrettes").get_children():
		if not repere.placer(self):
			charrette(repere.global_position, repere.azimut())
	for repere in placements.get_node("Tonneaux").get_children():
		if not repere.placer(self):
			tonneau(repere.global_position)
	if arbres:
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
	if longueur < 0.1:
		return
	var nombre := ceili(longueur / 0.56)
	var largeur := longueur / nombre
	for rang in 2:
		var decalage := 0.0 if rang == 0 else -0.5
		for i in range(nombre + rang):
			var a := maxf(0.0, i + decalage)
			var b := minf(float(nombre), i + 1.0 + decalage)
			var p := debut + direction * largeur * (a + b) * 0.5
			var pierre := PIERRE.lerp(Color("#635c54"), alea.randf_range(0.13, 0.44))
			socle_pierre(Vector3(p.x, 0.13 + rang * 0.24, p.y), Vector3((b - a) * largeur - 0.027, 0.24, 0.47), pierre, angle)
	for i in nombre:
		var pierre := PIERRE.lightened(finitions.randf_range(-0.02, 0.14))
		var p := debut + direction * largeur * (i + 0.5)
		var cap := angle + finitions.randf_range(-0.053, 0.053)
		socle_pierre(Vector3(p.x, 0.488, p.y), Vector3(largeur - 0.027, 0.090, 0.512), pierre, cap)
	var milieu := (debut + fin) * 0.5
	collision(self, Vector3(milieu.x, 0.23, milieu.y), Vector3(longueur, 0.46, 0.48), angle)

func foret() -> void:
	alea.state = -8179835877555953567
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


func angle_lampadaire(p: Vector3) -> float:
	var direction := CIBLE_LAMPADAIRES - p
	return atan2(-direction.z, direction.x)


func socle_etage(p: Vector3, angle: float, echelle := Vector3.ONE) -> void:
	socle_pierre(p + Vector3.UP * 0.075 * echelle.y, Vector3(0.41, 0.15, 0.39) * echelle, PIERRE.darkened(0.15), angle)
	socle_pierre(p + Vector3.UP * 0.181 * echelle.y, Vector3(0.36, 0.085, 0.35) * echelle, PIERRE, angle)


func ferrure_poteau(t: Transform3D, hauteur: float, taille: Vector3) -> void:
	forme(&"boite", t * Vector3(0, hauteur, 0), taille, FER, t.basis)
	for cote: float in [-1, 1]:
		forme(&"rond", t * Vector3(cote * (taille.x * 0.5 + 0.01), hauteur, 0),
			Vector3(0.035, 0.020, 0.035), FER.lightened(0.22), t.basis * Basis(Vector3.BACK, PI * 0.5))


func lampadaire(p: Vector3) -> void:
	var angle := angle_lampadaire(p)
	var t := Transform3D(Basis(Vector3.UP, angle), p)
	socle_etage(p, angle)
	boite_bois(t * Vector3(0, 1.18, 0), Vector3(0.19, 2.2, 0.20), BOIS, angle)
	boite_bois(t * Vector3(0, 2.294, 0), Vector3(0.224, 0.076, 0.235), CHENE.darkened(0.20), angle)
	boite_bois(t * Vector3(0.22, 2.182, 0), Vector3(0.68, 0.12, 0.145), CHENE.darkened(0.17), angle)
	poutre(t * Vector3(0, 1.80, 0), t * Vector3(0.44, 2.14, 0), 0.082, BOIS, &"bois_y")
	for hauteur: float in [0.27, 1.81, 2.12]:
		ferrure_poteau(t, hauteur, Vector3(0.21, 0.043, 0.218))
	for x: float in [-0.032, 0.032]:
		boite_bois(t * Vector3(x, 1.24 + x * 2.1, 0.102), Vector3(0.007, 0.85, 0.006), CHENE.darkened(0.23), angle)
	boite(t * Vector3(0.505, 2.085, 0), Vector3(0.037, 0.117, 0.037), FER, angle)
	boite(t * Vector3(0.505, 2.025, 0), Vector3(0.319, 0.044, 0.305), FER, angle)
	boite(t * Vector3(0.505, 1.765, 0), Vector3(0.268, 0.065, 0.258), FER, angle)
	for dx: float in [-1, 1]:
		for dz: float in [-1, 1]:
			poutre(t * Vector3(0.505 + dx * 0.114, 1.784, dz * 0.110),
				t * Vector3(0.505 + dx * 0.137, 2.017, dz * 0.127), 0.021, FER)
	lueur(self, t * Vector3(0.505, 1.902, 0), 0.243)
	collision(self, p + Vector3.UP * 0.65, Vector3(0.40, 1.30, 0.39))

func banc(p: Vector3, angle: float) -> void:
	var t := Transform3D(Basis(Vector3.UP, angle), p)
	for x: float in [-0.69, 0.69]:
		var pied := Transform3D(t.basis, t * Vector3(x, 0, -0.01))
		socle_etage(pied.origin, angle, Vector3(0.73, 0.64, 0.99))
		boite_bois(pied * Vector3(0, 0.30, 0), Vector3(0.154, 0.32, 0.224), BOIS, angle)
		ferrure_poteau(pied, 0.174, Vector3(0.177, 0.035, 0.245))
		poutre(t * Vector3(x, 0.22, -0.125), t * Vector3(x, 0.939, -0.243), 0.112, BOIS.darkened(0.07), &"bois_y")
		poutre(t * Vector3(x, 0.22, 0.035), t * Vector3(x, 0.433, 0.223), 0.058, CHENE.darkened(0.15), &"bois_y")
	boite_bois(t * Vector3(0, 0.267, -0.042), Vector3(1.48, 0.084, 0.087), BOIS, angle)
	for z: float in [-0.167, 0.0, 0.167]:
		var nuance := CHENE.darkened(finitions.randf_range(0.05, 0.20))
		boite_bois(t * Vector3(0, 0.478, z), Vector3(1.82, 0.078, 0.153), nuance, angle)
		boite(t * Vector3(finitions.randf_range(-0.2, 0.26), 0.519, z + 0.019),
			Vector3(finitions.randf_range(0.50, 0.88), 0.004, 0.009), nuance.darkened(0.13), angle)
		for x: float in [-0.69, 0.69]:
			forme(&"rond", t * Vector3(x, 0.522, z), Vector3(0.035, 0.014, 0.035), FER)
	for y: float in [0.681, 0.854]:
		boite_bois(t * Vector3(0, y, -0.212 - (y - 0.681) * 0.17), Vector3(1.82, 0.141, 0.071),
			CHENE.darkened(finitions.randf_range(0.065, 0.20)), angle)
		for x: float in [-0.69, 0.69]:
			forme(&"rond", t * Vector3(x, y, -0.170 - (y - 0.681) * 0.17), Vector3(0.041, 0.015, 0.041),
				FER, t.basis * Basis(Vector3.RIGHT, PI * 0.5))
	collision(self, p + Vector3.UP * 0.45, Vector3(1.83, 0.90, 0.52), angle)


func barriere(points: Array[Vector3]) -> void:
	for i in points.size():
		var p := points[i]
		var tangente := points[mini(i + 1, points.size() - 1)] - points[maxi(i - 1, 0)]
		var orientation := atan2(-tangente.z, tangente.x)
		var t := Transform3D(Basis(Vector3.UP, orientation), p)
		boite_bois(p + Vector3.UP * 0.42, Vector3(0.17, 0.83, 0.17), BOIS, orientation)
		boite_bois(p + Vector3.UP * 0.854, Vector3(0.214, 0.061, 0.208), CHENE.darkened(0.09), orientation + 0.07)
		boite_bois(p + Vector3.UP * 0.887, Vector3(0.159, 0.034, 0.155), BOIS.lightened(0.12), orientation + 0.07)
		for hauteur: float in [0.29, 0.62]:
			for cote: float in [-1, 1]:
				boite(t * Vector3(0, hauteur, cote * 0.092), Vector3(0.042, 0.039, 0.016), FER, orientation)
	for i in range(points.size() - 1):
		var a := points[i]
		var b := points[i + 1]
		for hauteur in [0.29, 0.62]:
			poutre(a + Vector3.UP * hauteur, b + Vector3.UP * (hauteur + 0.035 * (i % 2)), 0.115, CHENE, &"bois_y")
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
	boite_bois(pose * (Vector3.UP * 0.28), Vector3(cote, 0.56, cote), BOIS, angle)
	for i in 3:
		var h := 0.096 + i * 0.18
		var teinte := CHENE.darkened(finitions.randf_range(0.075, 0.27))
		for signe in [-1, 1]:
			boite_bois(pose * Vector3(0, h, signe * 0.302), Vector3(0.61, 0.166, 0.034), teinte, angle)
			boite_bois(pose * Vector3(signe * 0.302, h, 0), Vector3(0.034, 0.166, 0.57), teinte.darkened(0.06), angle)
			boite(pose * Vector3(finitions.randf_range(-0.12, 0.10), h + 0.042, signe * 0.321),
				Vector3(finitions.randf_range(0.18, 0.42), 0.008, 0.008), teinte.darkened(0.19), angle)
	for x: float in [-0.20, 0.0, 0.20]:
		boite_bois(pose * Vector3(x, 0.566, 0), Vector3(0.192, 0.027, 0.62),
			CHENE.darkened(finitions.randf_range(0.05, 0.18)), angle)
	for sens in [-1, 1]:
		var z: float = sens * 0.326
		for x: float in [-0.255, 0.255]:
			boite_bois(pose * Vector3(x, 0.28, z), Vector3(0.064, 0.55, 0.024), BOIS, angle)
			for y: float in [0.085, 0.268, 0.462]:
				forme(&"rond", pose * Vector3(x, y, z + sens * 0.018), Vector3(0.027, 0.012, 0.027),
					FER.lightened(0.08), pose.basis * Basis(Vector3.RIGHT, PI * 0.5))
		poutre(pose * Vector3(-0.22, 0.10, z), pose * Vector3(0.22, 0.46, z), 0.036, BOIS, &"bois_y")
		var flanc: float = sens * 0.323
		boite_bois(pose * Vector3(flanc, 0.408, 0), Vector3(0.020, 0.064, 0.216), BOIS.darkened(0.27), angle)
		for extremite: float in [-0.085, 0.085]:
			boite(pose * Vector3(flanc + sens * 0.012, 0.408, extremite), Vector3(0.035, 0.063, 0.044), FER, angle)
		boite(pose * Vector3(flanc + sens * 0.025, 0.404, 0), Vector3(0.021, 0.019, 0.158), FER, angle)
	collision(self, pose * (Vector3.UP * 0.28), Vector3(0.64, 0.57, 0.65), angle).add_to_group("caisses_brune")

func tonneau(p: Vector3) -> void:
	for i in FinitionMobilier.DOUVES:
		var angle := i * TAU / FinitionMobilier.DOUVES
		forme(&"douve", p, Vector3.ONE, CHENE.darkened(finitions.randf_range(0.075, 0.25)), Basis(Vector3.UP, angle))
	var hauteur: float = FinitionMobilier.HAUTEUR_TONNEAU
	var niveau: float = FinitionMobilier.NIVEAU_CERCLE
	var inverse := Basis(Vector3.RIGHT, PI)
	forme(&"cerclage", p + Vector3.UP * niveau, Vector3.ONE, FER)
	forme(&"cerclage", p + Vector3.UP * (hauteur - niveau), Vector3.ONE, FER, inverse)
	forme(&"fond_tonneau", p, Vector3.ONE, BOIS.darkened(0.23), inverse)
	forme(&"fond_tonneau", p + Vector3.UP * (FinitionMobilier.NIVEAU_COUVERCLE - 0.006),
		Vector3(0.94, 1, 0.94), BOIS.darkened(0.28))
	for i in 4:
		forme(StringName("couvercle_%s" % i), p, Vector3.ONE, CHENE.darkened(finitions.randf_range(0.10, 0.24)))
	collision(self, p + Vector3.UP * 0.38, Vector3(0.57, 0.76, 0.57))

func potager(p: Vector3) -> void:
	boite(p + Vector3.UP * 0.10, Vector3(3.35, 0.21, 2.48), Color("#655039"))
	for cote in [-1, 1]:
		boite_bois(p + Vector3(cote * 1.74, 0.17, 0), Vector3(0.15, 0.32, 2.57), BOIS)
		boite_bois(p + Vector3(0, 0.17, cote * 1.27), Vector3(3.62, 0.32, 0.15), BOIS)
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
	boite_bois(t * Vector3(0, 0.65, 0), Vector3(1.18, 0.15, 1.88), BOIS, angle)
	for signe in [-1, 1]:
		for h: float in [0.755, 0.91, 1.04]:
			boite_bois(t * Vector3(signe * 0.56, h, 0), Vector3(0.115, 0.125, 1.74),
				CHENE.darkened(finitions.randf_range(0.065, 0.19)), angle)
		for z: float in [-0.74, 0.57]:
			boite_bois(t * Vector3(signe * 0.629, 0.908, z), Vector3(0.053, 0.43, 0.13), BOIS, angle)
		poutre(t * Vector3(signe * 0.49, 0.60, 0.48), t * Vector3(signe * 0.54, 0.25, 1.85), 0.12, BOIS, &"bois_y")
		var moyeu := t * Vector3(signe * 0.70, 0.54, -0.09)
		for i in 12:
			var a: float = TAU * i / 12.0
			var b := TAU * (i + 1) / 12.0
			var bord := t.basis * Vector3(0, cos(a), sin(a)) * 0.46
			var suivant := t.basis * Vector3(0, cos(b), sin(b)) * 0.46
			poutre(moyeu + bord, moyeu + suivant, 0.105, FER)
			if i % 2 == 0:
				poutre(moyeu, moyeu + bord, 0.061, CHENE, &"bois_y")
		forme(&"bois_rond", moyeu, Vector3(0.20, 0.20, 0.20), CHENE, t.basis * Basis(Vector3.FORWARD, PI / 2.0))
	for z in [-0.52, 0.34]:
		boite(t * Vector3(0, 0.95, z), Vector3(0.94, 0.45, 0.71), Color("#bc944a"), angle)
		for x in [-0.27, 0.27]:
			boite_bois(t * Vector3(x, 1.186, z), Vector3(0.035, 0.025, 0.72), BOIS, angle)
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
		if Pavage.pres_du_contour(Vector2(p.x, p.z), contour, 0.63 if ras else 0.66):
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
