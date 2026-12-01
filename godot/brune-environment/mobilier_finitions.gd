extends RefCounted

const ATLAS = preload("res://colombages/mobilier-brune.png")

static func creer(cylindre: CylinderMesh) -> Dictionary:
	var mat := StandardMaterial3D.new()
	mat.resource_name = "Mobilier de Brune"
	mat.albedo_texture = ATLAS
	mat.roughness = 0.94
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	var faces := BoxMesh.new().surface_get_arrays(0)
	return {
		&"bois_x": bloc(faces, mat, 0), &"bois_y": bloc(faces, mat, 1),
		&"bois_z": bloc(faces, mat, 2), &"pierre": bloc(faces, mat, -1),
		&"bois_rond": rond(cylindre, mat), &"cerclage": cerclage(),
	}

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

static func cerclage() -> ArrayMesh:
	var constructeur := SurfaceTool.new()
	constructeur.begin(Mesh.PRIMITIVE_TRIANGLES)
	constructeur.set_smooth_group(-1)
	# Twelve facets line up with the staves. The outer face clears their corners.
	for i in 12:
		var a := (i - 0.5) * TAU / 12.0
		var b := (i + 0.5) * TAU / 12.0
		var points_a := coins_du_cercle(a)
		var points_b := coins_du_cercle(b)
		for cote in 4:
			var suivant := (cote + 1) % 4
			for point in [points_a[cote], points_a[suivant], points_b[cote],
					points_b[cote], points_a[suivant], points_b[suivant]]:
				constructeur.add_vertex(point)
	constructeur.generate_normals()
	return constructeur.commit()

static func coins_du_cercle(angle: float) -> PackedVector3Array:
	var rayon := Vector3(sin(angle), 0, cos(angle))
	var haut := Vector3.UP * 0.5
	return PackedVector3Array([rayon * 0.320 - haut, rayon * 0.320 + haut,
		rayon * 0.303 + haut, rayon * 0.303 - haut])
