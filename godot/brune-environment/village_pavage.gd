extends RefCounted

const PAS_PAVE := Vector2(0.58, 0.49)
const JOINT := Color("#887b69")
const RAYON_CELLULE := 0.96

var empreintes: Array[PackedVector2Array] = []
var ancrages: Dictionary = {}
var alea := RandomNumberGenerator.new()

func construire(chemins: Array[Curve2D], largeurs: Array[float], place: PackedVector2Array, seuils: int) -> ArrayMesh:
	alea.seed = 60451
	var pavage := SurfaceTool.new()
	pavage.begin(Mesh.PRIMITIVE_TRIANGLES)
	var matiere := ShaderMaterial.new()
	matiere.shader = preload("res://village_pierre_sol.gdshader")
	pavage.set_material(matiere)
	paver_zone(pavage, place, Color("#918578"))
	for groupe: Vector2i in [Vector2i(seuils, chemins.size()), Vector2i(0, seuils)]:
		for i in range(groupe.x, groupe.y):
			var largeur_seuil := largeurs[i]
			if i < seuils:
				largeur_seuil = 2.36 if i == seuils - 1 else 1.18
			var contour := rive_chemin(chemins[i], largeurs[i], largeur_seuil)
			paver_zone(pavage, contour, Color("#8e8170"))
	return pavage.commit()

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
	var min_case := Vector2i((limites.position / PAS_PAVE).floor()) - Vector2i.ONE * 3
	var max_case := Vector2i((limites.end / PAS_PAVE).ceil()) + Vector2i.ONE * 3
	var hauteur_joint := 0.001 + empreintes.size() * 0.00006
	daller(pavage, contour, hauteur_joint, JOINT)
	for x in range(min_case.x, max_case.x + 1):
		for z in range(min_case.y, max_case.y + 1):
			var indice := Vector2i(x, z)
			for centre in centres_paves(indice):
				if not pres_du_contour(centre, contour, RAYON_CELLULE):
					continue
				var cellule := cellule_pave(indice, centre)
				var morceaux := Geometry2D.intersect_polygons(cellule, contour)
				for zone in empreintes:
					if morceaux.is_empty() or not pres_du_contour(centre, zone, RAYON_CELLULE):
						continue
					var reste: Array[PackedVector2Array] = []
					for morceau in morceaux:
						reste.append_array(Geometry2D.clip_polygons(morceau, zone))
					morceaux = reste
				for morceau in morceaux:
					pave(pavage, morceau, teinte)
	empreintes.append(contour)

func centres_paves(indice: Vector2i) -> PackedVector2Array:
	if ancrages.has(indice):
		return ancrages[indice]
	var valeurs := PackedVector2Array()
	var densite := bruit_pave(indice, 19)
	# L'espacement, la taille et la densité varient indépendamment sur le terrain.
	if densite > 0.115:
		var onde := Vector2(sin(indice.y * 0.31 + indice.x * 0.08), cos(indice.x * 0.27 - indice.y * 0.14))
		var decalage := Vector2(bruit_pave(indice, 5), bruit_pave(indice, 13)) - Vector2.ONE * 0.5
		var point := (Vector2(indice) + onde * 0.39 + decalage * 0.92) * PAS_PAVE
		valeurs.append(point)
		if densite > 0.86:
			var ecart := Vector2.from_angle(bruit_pave(indice, 36) * TAU) * 0.165
			valeurs[0] -= ecart * 0.5
			valeurs.append(point + ecart)
	ancrages[indice] = valeurs
	return valeurs

func bruit_pave(indice: Vector2i, graine: int) -> float:
	return float(hash(Vector3i(indice.x, indice.y, graine)) & 65535) / 65535.0

func cellule_pave(indice: Vector2i, centre: Vector2) -> PackedVector2Array:
	# La médiatrice entre deux centres définit leur joint commun à travers toutes les zones.
	var coins := PackedVector2Array([centre + Vector2(-1, -1), centre + Vector2(1, -1),
		centre + Vector2(1, 1), centre + Vector2(-1, 1)])
	for x in range(-3, 4):
		for z in range(-3, 4):
			for voisin in centres_paves(indice + Vector2i(x, z)):
				var axe := voisin - centre
				var distance := axe.length_squared()
				if distance > 3.5 or distance < 0.00001:
					continue
				var demi := distance * 0.5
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

static func pres_du_contour(p: Vector2, contour: PackedVector2Array, marge: float) -> bool:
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
	var couleur := teinte.lerp(Color("#685e52"), alea.randf_range(0.0, 0.32))
	var patine := alea.randf()
	if patine < 0.12:
		couleur = couleur.lerp(Color("#757c75"), 0.30)
	elif patine > 0.86:
		couleur = couleur.lerp(Color("#b4a089"), 0.31)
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
