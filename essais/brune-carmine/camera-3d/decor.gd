extends Node3D

const SOL = preload("res://camera-3d/cour.webp")

var paves_seuls := false
var ombre: MeshInstance3D

var materiaux: Dictionary = {}
var occultants: Array[Dictionary] = []
var jet: MeshInstance3D
var gouttes: Array[MeshInstance3D] = []

func _ready() -> void:
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("#777c54")
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("#e2dfd1")
	environment.ambient_light_energy = 0.68
	var ambiance := WorldEnvironment.new()
	ambiance.environment = environment
	add_child(ambiance)

	var soleil := DirectionalLight3D.new()
	soleil.rotation_degrees = Vector3(-51, -36, 0)
	soleil.light_color = Color("#fff0d8")
	soleil.light_energy = 0.58
	soleil.shadow_enabled = not paves_seuls
	soleil.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	soleil.directional_shadow_max_distance = 34.0
	soleil.directional_shadow_fade_start = 0.83
	soleil.shadow_blur = 3.0
	add_child(soleil)

	if paves_seuls:
		installer_dallage()
		return

	var plan := PlaneMesh.new()
	plan.size = Vector2(16, 11)
	var sol := surface("#eae1cf")
	sol.albedo_texture = SOL
	sol.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	maillage(self, plan, Vector3(8, 0, 5.5), sol)
	var fond := PlaneMesh.new()
	fond.size = Vector2(70,70)
	var herbe := surface("#d7cbaf")
	herbe.albedo_texture = load("res://camera-3d/herbe.webp")
	herbe.uv1_scale = Vector3(23,23,1)
	herbe.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	maillage(self,fond,Vector3(8,-.012,5.5),herbe)

	var fournil: PackedScene = load("res://camera-3d/fournil.glb")
	var halle: PackedScene = load("res://camera-3d/halle.glb")
	batiment(fournil, Vector3(14.41, -.03, 1.55), .39, 0.0)
	batiment(halle, Vector3(14.88, -.04, 9.94), .38, 0.0)
	batiment(fournil, Vector3(5.60,-.03,1.26), .25, PI*.5)
	batiment(fournil, Vector3(2.32,-.03,9.57), .22, -PI*.5)
	fontaine(Vector3(1.75, 0, 1.94))
	for p in [Vector2(190,715),Vector2(490,226),Vector2(1150,140),Vector2(1325,970),
		Vector2(100,440),Vector2(363,922),Vector2(1362,226),Vector2(1465,868),
		Vector2(320,113),Vector2(720,91)]:
		arbre(Vector3(p.x, 0, p.y)*.01, p)
	for p in [Vector2(315,457),Vector2(483,686),Vector2(772,235),Vector2(1275,268),
		Vector2(1375,757),Vector2(1180,940),Vector2(635,1020),Vector2(657,310)]:
		lanterne(Vector3(p.x,0,p.y)*.01)
	for p in [Vector2(110,300),Vector2(102,779),Vector2(123,825),Vector2(760,106),
		Vector2(805,112),Vector2(1240,128),Vector2(1340,300),Vector2(1470,790),Vector2(1280,973)]:
		for i in range(4):
			caillou(self, Vector3(p.x*.01+i*.09,.11,p.y*.01 + sin(i*5.0)*.14),
				Vector3(.25,.2 + .028*i,.24), ["#697a38","#778949","#838e49","#526330"][i])

func installer_dallage() -> void:
	# Cinq largeurs de terrain remplissent la vue au-delà des limites jouables.
	var plan := PlaneMesh.new()
	plan.size = Vector2(80,55)
	var pierre := StandardMaterial3D.new()
	pierre.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	pierre.albedo_texture = load("res://camera-3d/paves-miroir.webp")
	pierre.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	pierre.uv1_scale = Vector3(2.5,2.5,1)
	maillage(self,plan,Vector3(8,0,5.5),pierre)
	# Une ombre de contact sur le plan évite une passe d’ombres dynamique.
	var gradient := Gradient.new()
	gradient.colors = PackedColorArray([Color(0.13,0.11,0.10,0.42),Color(0.13,0.11,0.10,0)])
	var texture := GradientTexture2D.new()
	texture.gradient = gradient
	texture.fill = GradientTexture2D.FILL_RADIAL
	texture.fill_from = Vector2(.5,.5)
	texture.fill_to = Vector2(.5,0)
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_texture = texture
	var contact := PlaneMesh.new()
	contact.size = Vector2(.77,.62)
	ombre = maillage(self,contact,Vector3.ZERO,mat)


func surface(teinte: String) -> StandardMaterial3D:
	if not materiaux.has(teinte):
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(teinte)
		mat.roughness = 0.91
		materiaux[teinte] = mat
	return materiaux[teinte]

func maillage(parent: Node3D, volume: Mesh, pos: Vector3, mat: Material) -> MeshInstance3D:
	var objet := MeshInstance3D.new()
	objet.mesh = volume
	objet.material_override = mat
	objet.position = pos
	parent.add_child(objet)
	return objet

func boite(parent: Node3D, pos: Vector3, taille: Vector3, teinte: String) -> MeshInstance3D:
	var forme := BoxMesh.new()
	forme.size = taille
	return maillage(parent, forme, pos, surface(teinte))

func cylindre(parent: Node3D, pos: Vector3, bas: float, haut: float, h: float, teinte: String, faces := 10) -> MeshInstance3D:
	var forme := CylinderMesh.new()
	forme.bottom_radius = bas
	forme.top_radius = haut
	forme.height = h
	forme.radial_segments = faces
	forme.rings = 0
	return maillage(parent, forme, pos, surface(teinte))

func caillou(parent: Node3D, pos: Vector3, dimensions: Vector3, teinte: String) -> MeshInstance3D:
	var forme := SphereMesh.new()
	forme.radial_segments = 7
	forme.rings = 3
	var node := maillage(parent, forme, pos, surface(teinte))
	node.scale = dimensions
	return node

func batiment(modele: PackedScene, pos: Vector3, taille: float, angle: float) -> void:
	var node := modele.instantiate() as Node3D
	node.position = pos
	node.scale = Vector3.ONE * taille
	node.rotation.y = angle
	add_child(node)
	inscrire_occultant(node)

func arbre(pos: Vector3, graine: Vector2) -> void:
	var arbre_node := Node3D.new()
	arbre_node.position = pos
	arbre_node.rotation.y = graine.x
	add_child(arbre_node)
	var h := 1.22 + fposmod(graine.y,.38)
	cylindre(arbre_node, Vector3(0,h*.48,0),.142,.077,h,"#63462d",7)
	for i in range(4):
		var a := i*TAU/3.0
		var centre := Vector3(cos(a)*.28,h+sin(i*2.4)*.12,sin(a)*.29)
		if i == 3:
			centre = Vector3(-.04,h+.42,.03)
		caillou(arbre_node, centre, Vector3(.88,.79,.89),
			["#587343","#708746","#7c924e","#688345"][i])
	inscrire_occultant(arbre_node)

func lanterne(pos: Vector3) -> void:
	var poteau := Node3D.new()
	poteau.position = pos
	add_child(poteau)
	boite(poteau,Vector3(0,.56,0),Vector3(.085,1.12,.085),"#61402d")
	boite(poteau,Vector3(.13,1.07,0),Vector3(.33,.063,.068),"#67452e")
	boite(poteau,Vector3(.235,.94,0),Vector3(.118,.16,.118),"#e2ad5c")
	cylindre(poteau,Vector3(.235,1.042,0),.113,.028,.075,"#403a35",4).rotation.y = PI/4
	boite(poteau,Vector3(.235,.845,0),Vector3(.14,.044,.14),"#433a32")
	for x in [-.059,.059]:
		for z in [-.059,.059]:
			boite(poteau,Vector3(.235+x,.94,z),Vector3(.023,.17,.023),"#4a3a32")

func fontaine(pos: Vector3) -> void:
	var node := Node3D.new()
	node.position = pos
	add_child(node)
	var surface_tool := SurfaceTool.new()
	surface_tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	const SECTIONS := 48
	for i in range(SECTIONS):
		var a := TAU*i/SECTIONS
		var b := TAU*(i+1)/SECTIONS
		var exterieur_a := Vector3(cos(a),0,sin(a))*(.69+.085*cos(a*4))
		var exterieur_b := Vector3(cos(b),0,sin(b))*(.69+.085*cos(b*4))
		var haut := Vector3.UP*.23
		var interieur_a := exterieur_a*.83+haut
		var interieur_b := exterieur_b*.83+haut
		for sommet in [exterieur_a,exterieur_a+haut,exterieur_b+haut,
			exterieur_a,exterieur_b+haut,exterieur_b,
			exterieur_a+haut,interieur_a,interieur_b,
			exterieur_a+haut,interieur_b,exterieur_b+haut,
			interieur_a,interieur_a-haut*.77,interieur_b-haut*.77,
			interieur_a,interieur_b-haut*.77,interieur_b]:
			surface_tool.add_vertex(sommet)
	surface_tool.generate_normals()
	var pierre := surface("#a49479")
	pierre.cull_mode = BaseMaterial3D.CULL_DISABLED
	maillage(node,surface_tool.commit(),Vector3.ZERO,pierre)
	cylindre(node,Vector3.UP*.096,.61,.61,.02,"#609d98",32)
	cylindre(node,Vector3.UP*.31,.122,.084,.59,"#8e795c",12)
	cylindre(node,Vector3.UP*.52,.09,.255,.15,"#807866",16)
	cylindre(node,Vector3.UP*.603,.207,.207,.018,"#91c9bd",16)
	jet=cylindre(node,Vector3.UP*.73,.024,.016,.24,"#aadad1",7)
	for i in range(12):
		gouttes.append(caillou(node,Vector3.ZERO,Vector3(.038,.068,.038),"#a1d4cf"))

func inscrire_occultant(node: Node3D) -> void:
	var meshs := node.find_children("*","MeshInstance3D",true,false)
	var bounds := AABB()
	var init := false
	for mesh in meshs:
		var box: AABB = mesh.global_transform * mesh.get_aabb()
		bounds = bounds.merge(box) if init else box
		init = true
	occultants.append({"meshs":meshs,"box":bounds,"opacite":1.0,"fondus":[]})

func image(camera: Camera3D, hero: Vector3, dt: float, temps: float) -> void:
	if ombre:
		ombre.position = hero + Vector3(.08,.006,.06)
		return
	var regard := hero + Vector3.UP*.58
	var depart := camera.project_ray_origin(camera.unproject_position(regard))
	for objet in occultants:
		var obstrue: bool = objet.box.intersects_segment(depart,regard) != null
		var alpha: float = move_toward(objet.opacite,.26 if obstrue else 1.0,dt*(4.7 if obstrue else 3.5))
		if is_equal_approx(alpha,objet.opacite):
			continue
		objet.opacite = alpha
		if objet.fondus.is_empty():
			for mesh in objet.meshs:
				var fondus: Array[StandardMaterial3D] = []
				for i in mesh.mesh.get_surface_count():
					var mat: StandardMaterial3D = mesh.get_active_material(i)
					var fondu := mat.duplicate() as StandardMaterial3D
					fondu.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
					fondus.append(fondu)
				objet.fondus.append(fondus)
		for index in objet.meshs.size():
			var mesh: MeshInstance3D = objet.meshs[index]
			var solide: bool = alpha >= .999
			var fondu_mats: Array = objet.fondus[index]
			for i in fondu_mats.size():
				var fondu: StandardMaterial3D = fondu_mats[i]
				fondu.albedo_color.a = alpha
				if mesh.material_override:
					# Les arbres utilisent un matériau partagé de primitive.
					mesh.material_override = null
				mesh.set_surface_override_material(i, fondu)
				fondu.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED if solide else BaseMaterial3D.TRANSPARENCY_ALPHA
			mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if solide else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	jet.scale.y = .94 + .17*sin(temps*8.0)
	for i in gouttes.size():
		var k := fposmod(temps*1.25+i*.247,1)
		var a := i*.82
		gouttes[i].position = Vector3(cos(a)*k*.48,.12+.62*(1-k)+.64*k*(1-k),sin(a)*k*.48)

func construire_cible() -> Node3D:
	var cible := Node3D.new()
	cylindre(cible,Vector3.UP*.08,.27,.245,.16,"#695644")
	cylindre(cible,Vector3.UP*.48,.069,.058,.82,"#674632",7)
	boite(cible,Vector3(0,.66,0),Vector3(.58,.075,.081),"#85613a")
	var bouclier := cylindre(cible,Vector3(0,.58,.09),.222,.23,.088,"#b58246",10)
	bouclier.rotation.x = PI/2
	var cible_rouge := cylindre(cible,Vector3(0,.58,.14),.135,.135,.014,"#984d34",10)
	cible_rouge.rotation.x = PI/2
	var coeur := cylindre(cible,Vector3(0,.58,.154),.064,.064,.014,"#e7c582",10)
	coeur.rotation.x = PI/2
	caillou(cible,Vector3.UP*.91,Vector3(.23,.24,.21),"#b19362")
	return cible
