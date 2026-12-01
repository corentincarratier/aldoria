extends RefCounted

const ATLAS = preload("res://colombages/mobilier-brune.png")
const DOUVES := 12
const HAUTEUR_TONNEAU := 0.76
const NIVEAU_CERCLE := 0.13
const LARGEUR_CERCLE := 0.058
const NIVEAU_COUVERCLE := 0.710
const RAYON_COUVERCLE := 0.231
const PROFIL_TONNEAU := [
	Vector2(0, 0.250), Vector2(0.13, 0.284), Vector2(0.25, 0.310),
	Vector2(0.38, 0.319), Vector2(0.51, 0.310), Vector2(0.63, 0.284), Vector2(0.76, 0.250),
]

static func creer(cylindre: CylinderMesh) -> Dictionary:
	var mat := StandardMaterial3D.new()
	mat.resource_name = "Mobilier de Brune"
	mat.albedo_texture = ATLAS
	mat.roughness = 0.94
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	var faces := BoxMesh.new().surface_get_arrays(0)
	var formes := {
		&"bois_x": bloc(faces, mat, 0), &"bois_y": bloc(faces, mat, 1),
		&"bois_z": bloc(faces, mat, 2), &"pierre": bloc(faces, mat, -1),
		&"bois_rond": rond(cylindre, mat), &"cerclage": cerclage(),
		&"douve": douve(mat),
		&"fond_tonneau": disque(contour(PROFIL_TONNEAU[0].y), 0.0, mat, PROFIL_TONNEAU[0].y),
	}
	var cercle := contour(RAYON_COUVERCLE)
	for i in 4:
		var bord := lerpf(-RAYON_COUVERCLE, RAYON_COUVERCLE, i / 4.0)
		var suivant := lerpf(-RAYON_COUVERCLE, RAYON_COUVERCLE, (i + 1) / 4.0)
		var bande := PackedVector2Array([Vector2(bord + 0.0015, -1), Vector2(suivant - 0.0015, -1),
			Vector2(suivant - 0.0015, 1), Vector2(bord + 0.0015, 1)])
		var planche := Geometry2D.intersect_polygons(cercle, bande)[0]
		formes[StringName("couvercle_%s" % i)] = disque(planche, NIVEAU_COUVERCLE, mat, RAYON_COUVERCLE)
	return formes

static func uv(atlas_zone: Vector2, position: Vector2) -> Vector2:
	return (atlas_zone + Vector2(2.5, 2.5) + position.clamp(Vector2.ZERO, Vector2.ONE) * 59.0) / 128.0

static func bloc(faces: Array, mat: Material, fil: int) -> ArrayMesh:
	var arrays := faces.duplicate()
	var sommets: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var normales: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
	var coords := PackedVector2Array()
	for i in sommets.size():
		var normale := normales[i].abs().max_axis_index()
		var axes := [(normale + 1) % 3, (normale + 2) % 3]
		var zone := Vector2(0, 64)
		if fil >= 0:
			zone = Vector2(64, 0) if fil == normale else Vector2.ZERO
			if fil != normale:
				axes = [fil, 3 - normale - fil]
		coords.append(uv(zone, Vector2(sommets[i][axes[0]], sommets[i][axes[1]]) + Vector2(0.5, 0.5)))
	return maillage(arrays, coords, mat)

static func rond(cylindre: CylinderMesh, mat: Material) -> ArrayMesh:
	var arrays := cylindre.surface_get_arrays(0)
	var sommets: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var normales: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
	var origine: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV]
	var coords := PackedVector2Array()
	var gauche := INF
	var droite := -INF
	for i in sommets.size():
		if absf(normales[i].y) < 0.5:
			gauche = minf(gauche, origine[i].x)
			droite = maxf(droite, origine[i].x)
	for i in sommets.size():
		var p := sommets[i]
		if absf(normales[i].y) > 0.5:
			coords.append(uv(Vector2(64, 0), Vector2(p.x, p.z) + Vector2(0.5, 0.5)))
		else:
			coords.append(uv(Vector2.ZERO, Vector2(p.y + 0.5, inverse_lerp(gauche, droite, origine[i].x))))
	return maillage(arrays, coords, mat)

static func maillage(arrays: Array, coords: PackedVector2Array, mat: Material) -> ArrayMesh:
	arrays[Mesh.ARRAY_TEX_UV] = coords
	arrays[Mesh.ARRAY_TANGENT] = null
	var resultat := ArrayMesh.new()
	resultat.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	resultat.surface_set_material(0, mat)
	return resultat

static func commencer_surface() -> SurfaceTool:
	var constructeur := SurfaceTool.new()
	constructeur.begin(Mesh.PRIMITIVE_TRIANGLES)
	constructeur.set_smooth_group(-1)
	return constructeur

static func face(outil: SurfaceTool, points: PackedVector3Array, coords := PackedVector2Array()) -> void:
	for i in range(1, points.size() - 1):
		for index: int in [0, i, i + 1]:
			if not coords.is_empty():
				outil.set_uv(coords[index])
			outil.add_vertex(points[index])

static func rayon(angle: float, y: float, r: float) -> Vector3:
	return Vector3(sin(angle) * r, y, cos(angle) * r)

static func contour(r: float) -> PackedVector2Array:
	var polygone := PackedVector2Array()
	for i in DOUVES:
		var point := rayon((i - 0.5) * TAU / DOUVES, 0, r)
		polygone.append(Vector2(point.x, point.z))
	return polygone

static func disque(polygone: PackedVector2Array, y: float, mat: Material, r: float) -> ArrayMesh:
	if Geometry2D.is_polygon_clockwise(polygone):
		polygone.reverse()
	var points := PackedVector3Array()
	var coords := PackedVector2Array()
	for point in polygone:
		points.append(Vector3(point.x, y, point.y))
		coords.append(uv(Vector2.ZERO, Vector2(point.y, point.x) / (2 * r) + Vector2(0.5, 0.5)))
	var outil := commencer_surface()
	outil.set_material(mat)
	face(outil, points, coords)
	outil.generate_normals()
	return outil.commit()

static func douve(mat: Material) -> ArrayMesh:
	var outil := commencer_surface()
	outil.set_material(mat)
	outil.set_smooth_group(0)
	var a := -PI / DOUVES
	var b := PI / DOUVES
	for i in range(PROFIL_TONNEAU.size() - 1):
		var bas: Vector2 = PROFIL_TONNEAU[i]
		var haut: Vector2 = PROFIL_TONNEAU[i + 1]
		var u0 := bas.x / HAUTEUR_TONNEAU
		var u1 := haut.x / HAUTEUR_TONNEAU
		face(outil, [rayon(a, bas.x, bas.y), rayon(a, haut.x, haut.y), rayon(b, haut.x, haut.y), rayon(b, bas.x, bas.y)],
			[uv(Vector2.ZERO, Vector2(u0, 0)), uv(Vector2.ZERO, Vector2(u1, 0)),
				uv(Vector2.ZERO, Vector2(u1, 1)), uv(Vector2.ZERO, Vector2(u0, 1))])
	var r: float = PROFIL_TONNEAU[-1].y
	outil.set_smooth_group(-1)
	var interieur := RAYON_COUVERCLE - 0.002
	var gauche := rayon(a, HAUTEUR_TONNEAU, interieur)
	var droite := rayon(b, HAUTEUR_TONNEAU, interieur)
	var zone := Vector2(64, 0)
	face(outil, [rayon(a, HAUTEUR_TONNEAU, r), gauche, droite, rayon(b, HAUTEUR_TONNEAU, r)],
		[uv(zone, Vector2(0, 0.34)), uv(zone, Vector2(0, 0.66)), uv(zone, Vector2(1, 0.66)), uv(zone, Vector2(1, 0.34))])
	face(outil, [gauche, rayon(a, NIVEAU_COUVERCLE - 0.015, interieur),
			rayon(b, NIVEAU_COUVERCLE - 0.015, interieur), droite],
		[uv(Vector2.ZERO, Vector2(0.99, 0)), uv(Vector2.ZERO, Vector2(0.89, 0)),
			uv(Vector2.ZERO, Vector2(0.89, 1)), uv(Vector2.ZERO, Vector2(0.99, 1))])
	outil.generate_normals()
	return outil.commit()

static func rayon_du_tonneau(y: float) -> float:
	for i in range(1, PROFIL_TONNEAU.size()):
		var haut: Vector2 = PROFIL_TONNEAU[i]
		var bas: Vector2 = PROFIL_TONNEAU[i - 1]
		if y <= haut.x:
			return lerpf(bas.y, haut.y, inverse_lerp(bas.x, haut.x, y))
	return PROFIL_TONNEAU[-1].y

static func cerclage() -> ArrayMesh:
	var constructeur := commencer_surface()
	for i in DOUVES:
		var a := (i - 0.5) * TAU / DOUVES
		var b := (i + 0.5) * TAU / DOUVES
		var points_a := coins_du_cercle(a)
		var points_b := coins_du_cercle(b)
		for cote in 4:
			var suivant := (cote + 1) % 4
			face(constructeur, [points_a[cote], points_a[suivant], points_b[suivant], points_b[cote]])
	constructeur.generate_normals()
	return constructeur.commit()

static func coins_du_cercle(angle: float) -> PackedVector3Array:
	var h := LARGEUR_CERCLE * 0.5
	var bas := rayon_du_tonneau(NIVEAU_CERCLE - h)
	var haut := rayon_du_tonneau(NIVEAU_CERCLE + h)
	return PackedVector3Array([rayon(angle, -h, bas + 0.014), rayon(angle, h, haut + 0.014),
		rayon(angle, h, haut - 0.006), rayon(angle, -h, bas - 0.006)])
