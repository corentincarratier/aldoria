@tool
extends Node3D

const FER := Color("#a9a7ad")
const OR := Color("#c29652")
const BOIS := Color("#875038")
const CUIR := Color("#583a2d")

func _ready() -> void:
	amenager_atelier()
	var bouclier := piece("Bouclier rond", Vector2(-1.98, 0.12))
	disque(bouclier, 0.35, 0.08, FER, 0)
	disque(bouclier, 0.31, 0.085, BOIS, -0.022)
	disque(bouclier, 0.105, 0.14, FER.darkened(0.22), -0.06)
	for i in range(10):
		var angle := TAU * i / 10
		var rivet := piece("Rivet", Vector2(-1.98, 0.12) + Vector2(cos(angle), sin(angle)) * 0.327, false)
		disque(rivet, 0.022, 0.025, FER.darkened(0.29), -0.045)

	var epee := piece("Épée", Vector2(-1.24, 0.64))
	barre(epee, Vector2.ZERO, Vector2(0,-0.23), 0.075, CUIR)
	barre(epee, Vector2(-0.15,-0.24), Vector2(0.15,-0.24), 0.063, OR)
	lame(epee, [Vector2(-0.092,-0.26),Vector2(0.092,-0.26),Vector2(0.077,-0.91),Vector2(0,-1.09),Vector2(-0.077,-0.91)])

	var lance := piece("Lance", Vector2(0, 1.13))
	barre(lance, Vector2(-1.32,0), Vector2(1.07,0), 0.07, BOIS)
	barre(lance, Vector2(0.93,0), Vector2(1.10,0), 0.125, OR)
	lame(lance, [Vector2(1.08,-0.04),Vector2(1.21,-0.12),Vector2(1.57,0),Vector2(1.21,0.12),Vector2(1.08,0.04)])

	var arc := piece("Arc", Vector2(1.08, 0.07))
	var courbe: Array[Vector2] = [Vector2(0.14,0.56),Vector2(0.16,0.41),Vector2(-0.06,0.28),
		Vector2(-0.14,0),Vector2(-0.06,-0.28),Vector2(0.16,-0.41),Vector2(0.14,-0.56)]
	tige(arc,courbe,0.073,BOIS)
	barre(arc,courbe.front(),courbe.back(),0.011,Color("#d4b487"))

	var baton := piece("Bâton", Vector2(1.73, 0))
	tige(baton,[Vector2(-0.08,-0.64),Vector2(0.05,-0.26),Vector2(-0.025,-0.05),Vector2(0.04,0.28)],0.09,BOIS)
	tige(baton,[Vector2(0.04,0.28),Vector2(-0.16,0.43),Vector2(-0.13,0.63),Vector2(0.05,0.70),
		Vector2(0.20,0.58),Vector2(0.18,0.43),Vector2(0.04,0.28)],0.085,BOIS)

	for i in range(2):
		var dague := piece("Dague courbe", Vector2(2.16 + i * 0.32, 0.48))
		barre(dague,Vector2.ZERO,Vector2(0,-0.20),0.063,CUIR)
		barre(dague,Vector2(-0.095,-0.20),Vector2(0.095,-0.20),0.052,OR)
		lame(dague,[Vector2(-0.057,-0.23),Vector2(0.062,-0.23),Vector2(0.057,-0.41),
			Vector2(-0.022,-0.56),Vector2(-0.14,-0.62),Vector2(-0.067,-0.48),Vector2(-0.05,-0.36)])

func amenager_atelier() -> void:
	var pierre := Color("#a59478")
	var charbon := Color("#473934")
	# Les éléments longent la façade, hors de l’axe de la porte et du trajet vers Brom.
	for i in range(4):
		bloc(self, Vector3(0.92,0.17,0.67), Vector3(2.20,-1.24+i*0.17,-0.39), pierre.lightened(i*0.025))
	for cote in [-1,1]:
		bloc(self, Vector3(0.18,0.48,0.58), Vector3(2.20+cote*0.37,-0.55,-0.39), pierre)
	bloc(self, Vector3(0.58,0.19,0.40), Vector3(2.20,-0.63,-0.37), charbon)
	bloc(self, Vector3(0.90,0.19,0.65), Vector3(2.20,-0.24,-0.38), FER.darkened(0.65))
	for i in range(6):
		var braise := bloc(self, Vector3(0.075,0.05,0.085),
			Vector3(1.99+i*0.08,-0.512,-0.46+0.10*sin(i*2.4)), Color("#ec6b28"))
		var matiere := braise.material_override as StandardMaterial3D
		matiere.emission_enabled = true
		matiere.emission = Color("#ff711e")
	var lueur := OmniLight3D.new()
	add_child(lueur)
	lueur.position = Vector3(2.20,-0.43,-0.69)
	lueur.light_color = Color("#ff9c55")
	lueur.light_energy = 0.65
	lueur.omni_range = 1.8

	var enclume := Node3D.new()
	enclume.name = "Enclume sur billot"
	add_child(enclume)
	enclume.position = Vector3(-2.05,-0.79,-0.63)
	var billot := CylinderMesh.new()
	billot.top_radius = 0.24
	billot.bottom_radius = 0.29
	billot.height = 0.54
	billot.radial_segments = 10
	poser(enclume,billot,BOIS,Vector3(0,-0.28,0))
	bloc(enclume,Vector3(0.36,0.075,0.25),Vector3(0,0.03,0),charbon)
	bloc(enclume,Vector3(0.21,0.15,0.18),Vector3(0,0.13,0),FER.darkened(0.42))
	bloc(enclume,Vector3(0.55,0.09,0.22),Vector3(0.06,0.23,0),FER.darkened(0.27))

	var bac := Node3D.new()
	bac.name = "Bac de trempe"
	add_child(bac)
	bac.position = Vector3(1.30,-1.10,-0.36)
	bloc(bac,Vector3(0.47,0.07,0.43),Vector3(0,-0.11,0),pierre)
	for cote in [-1,1]:
		bloc(bac,Vector3(0.08,0.27,0.46),Vector3(cote*0.23,0,0),pierre)
		bloc(bac,Vector3(0.40,0.27,0.08),Vector3(0,0,cote*0.20),pierre)
	bloc(bac,Vector3(0.38,0.025,0.31),Vector3(0,0.045,0),Color("#477d78"))

func bloc(parent: Node3D, dimensions: Vector3, pos: Vector3, couleur: Color) -> MeshInstance3D:
	var modele := BoxMesh.new()
	modele.size = dimensions
	return poser(parent,modele,couleur,pos)

func piece(titre: String, pos: Vector2, fixer := true) -> Node3D:
	var support := Node3D.new()
	support.name = titre
	add_child(support, true)
	support.position = Vector3(pos.x,pos.y,0)
	if fixer:
		var fixation := BoxMesh.new()
		fixation.size = Vector3(0.055, 0.13, 0.13)
		poser(support, fixation, FER.darkened(0.45), Vector3(0, 0.045, 0.042))
	return support

func tige(support: Node3D, points: Array[Vector2], largeur: float, couleur: Color) -> void:
	for i in range(points.size()-1):
		barre(support,points[i],points[i+1],largeur,couleur)

func barre(support: Node3D, a: Vector2, b: Vector2, largeur: float, couleur: Color) -> void:
	var segment := BoxMesh.new()
	segment.size = Vector3(largeur,a.distance_to(b)+largeur*0.45,largeur*0.7)
	var centre := (a+b)*0.5
	var instance := poser(support,segment,couleur,Vector3(centre.x,centre.y,0))
	instance.rotation.z = (b-a).angle()-PI/2

func disque(support: Node3D, rayon: float, epaisseur: float, couleur: Color, profondeur: float) -> void:
	var cylindre := CylinderMesh.new()
	cylindre.top_radius = rayon
	cylindre.bottom_radius = rayon
	cylindre.height = epaisseur
	cylindre.radial_segments = 12
	poser(support,cylindre,couleur,Vector3(0,0,profondeur)).rotation.x = PI/2

func lame(support: Node3D, contour: PackedVector2Array) -> void:
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	var indices := Geometry2D.triangulate_polygon(contour)
	for i in range(0,indices.size(),3):
		for j in [0,2,1]:
			var point := contour[indices[i+j]]
			surface.add_vertex(Vector3(point.x,point.y,-0.025))
	surface.generate_normals()
	var instance := poser(support,surface.commit(),FER,Vector3.ZERO)
	(instance.material_override as StandardMaterial3D).cull_mode = BaseMaterial3D.CULL_DISABLED

func poser(support: Node3D, modele: Mesh, couleur: Color, pos: Vector3) -> MeshInstance3D:
	var objet := MeshInstance3D.new()
	var matiere := StandardMaterial3D.new()
	matiere.albedo_color = couleur
	objet.mesh = modele
	objet.material_override = matiere
	support.add_child(objet)
	objet.position = pos
	return objet
