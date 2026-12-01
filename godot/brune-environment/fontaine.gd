@tool
extends MeshInstance3D
## Décor de la source. Les quatre cercles du bassin correspondent aux collisions du hameau.

const PAS := 96
const RAYON := 0.60
const DECALAGE := 0.47
const PIERRE := Color("#dbca9e")
const PAVE := Color("#a69782")
const FEUILLE := Color("#789552")

var surface: SurfaceTool

func _ready() -> void:
	construire()

func construire(parvis := true) -> void:
	var modele := ArrayMesh.new()
	var matiere := StandardMaterial3D.new()
	matiere.vertex_color_use_as_albedo = true
	matiere.vertex_color_is_srgb = true
	matiere.roughness = 0.92
	commencer(matiere)
	if parvis:
		# Trois assises de pavés décalés autour du bassin.
		for rang in range(3):
			var nombre := 24 + 6 * rang
			for i in range(nombre):
				var angle := TAU * (i + 0.5 * (rang % 2)) / nombre
				var nuance := PAVE.darkened(0.12 + 0.10 * sin(i * 2.41 + rang))
				var rayon := 0.89 + 0.24 * rang
				secteur(rayon, rayon + 0.235, angle, angle + TAU / nombre - 0.007, 0.055, nuance)
	var pierre := PIERRE if parvis else Color("#b5a58b")
	# Profil extérieur, chanfrein supérieur et paroi intérieure du bassin.
	profil([Vector2(0.95,0.052),Vector2(1,0.09),Vector2(0.99,0.23),
		Vector2(1,0.255),Vector2(0.977,0.29),Vector2(0.864,0.29),
		Vector2(0.842,0.26),Vector2(0.842,0.16)], true, pierre)
	profil([Vector2(0.28,0.20),Vector2(0.30,0.26),Vector2(0.22,0.31),
		Vector2(0.18,0.43),Vector2(0.28,0.46),Vector2(0.36,0.54),
		Vector2(0.415,0.63),Vector2(0.424,0.68),Vector2(0.40,0.71),
		Vector2(0.367,0.70),Vector2(0.353,0.63)], false, pierre)
	if not parvis:
		for i in 26:
			var a := TAU * i / 26.0 + 0.023 * sin(i * 2.37)
			var b := a + 0.008
			var joint := pierre.darkened(0.27)
			quad(bord(Vector2(0.872, 0.2907), a, true), bord(Vector2(0.977, 0.2907), a, true),
				bord(Vector2(0.977, 0.2907), b, true), bord(Vector2(0.872, 0.2907), b, true), joint, Vector3.UP)
	profil([Vector2(0.078,0.64),Vector2(0.086,0.69),Vector2(0.052,0.75),
		Vector2(0.042,0.765),Vector2(0.001,0.765)], false, Color("#936d48"))
	for i in range(7):
		var coin := Vector3(-0.63,0.219,0.03) if i < 4 else Vector3(0.14,0.219,0.69)
		var centre := coin + Vector3(cos(i * 2.3),0,sin(i * 2.3)) * 0.086
		for j in range(10):
			var a := i + j * 0.57
			face(centre, centre + polaire(0.053,a,0), centre + polaire(0.053,a+0.57,0), FEUILLE.lightened(0.04*(i%3)), Vector3.UP)
	surface.commit(modele)

	var eau := ShaderMaterial.new()
	eau.shader = preload("res://eau_fontaine.gdshader")
	commencer(eau)
	disque(0.85,0.215,true)
	disque(0.357,0.666,false)
	surface.commit(modele)

	commencer(matiere)
	for i in range(3):
		var axe := polaire(1, -PI/2 + i * TAU/3, 0)
		var points := PackedVector3Array()
		for j in range(17):
			var t := j / 16.0
			points.append(axe * lerpf(0.36,0.76,t) + Vector3.UP * (0.69 + 0.18*t - 0.655*t*t))
		jet(points,0.017)
	var panache := PackedVector3Array()
	for j in range(12):
		var t := j / 11.0
		panache.append(Vector3(0.014*t*t,0.76+0.31*t,0.008*t))
	jet(panache,0.019)
	surface.commit(modele)
	mesh = modele

func commencer(matiere: Material) -> void:
	surface = SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	surface.set_material(matiere)

func polaire(r: float, a: float, h: float) -> Vector3:
	return Vector3(r*cos(a),h,r*sin(a))

func lobe(a: float) -> float:
	var delta := wrapf(a + PI/4, 0, PI/2) - PI/4
	return DECALAGE*cos(delta) + sqrt(RAYON*RAYON - pow(DECALAGE*sin(delta),2))

func bord(p: Vector2, a: float, trefle: bool) -> Vector3:
	return polaire(p.x * (lobe(a) if trefle else 1.0), a, p.y)

func profil(points: Array[Vector2], trefle: bool, couleur: Color) -> void:
	for i in range(PAS):
		var a := TAU*i/PAS
		var b := TAU*(i+1)/PAS
		var teinte := couleur.darkened(0.033 * (1 + sin(floori(i/4.0)*2.47)))
		for j in range(points.size()-1):
			var p := points[j]
			var q := points[j+1]
			var normale := polaire(q.y-p.y,(a+b)*0.5,p.x-q.x)
			quad(bord(p,a,trefle),bord(p,b,trefle),bord(q,b,trefle),bord(q,a,trefle),teinte,normale)

func secteur(r: float, s: float, a: float, b: float, h: float, c: Color) -> void:
	var coin := polaire(r,a,h)
	var bout := polaire(s,a,h)
	var exterieur := polaire(s,b,h)
	var interieur := polaire(r,b,h)
	quad(coin,bout,exterieur,interieur,c,Vector3.UP)
	quad(bout,exterieur,exterieur-Vector3.UP*0.025,bout-Vector3.UP*0.025,c.darkened(0.16),polaire(1,(a+b)/2,0))

func disque(r: float, h: float, trefle: bool) -> void:
	for i in range(PAS):
		var p := Vector2(r,h)
		face(Vector3.UP*h,bord(p,TAU*i/PAS,trefle),bord(p,TAU*(i+1)/PAS,trefle),Color.WHITE,Vector3.UP)

func jet(points: PackedVector3Array, rayon: float) -> void:
	for i in range(points.size()-1):
		var axe := (points[i+1]-points[i]).normalized()
		var u := axe.cross(Vector3.RIGHT).normalized()
		var v := axe.cross(u)
		for j in range(6):
			var a := TAU*j/6
			var b := TAU*(j+1)/6
			var n := u*cos(a)+v*sin(a)
			var m := u*cos(b)+v*sin(b)
			quad(points[i]+rayon*n,points[i]+rayon*m,points[i+1]+rayon*m,points[i+1]+rayon*n,Color("#b9efeb"),n+m)

func quad(a: Vector3,b: Vector3,c: Vector3,d: Vector3,teinte: Color,n: Vector3) -> void:
	face(a,b,c,teinte,n)
	face(a,c,d,teinte,n)

func face(a: Vector3,b: Vector3,c: Vector3,teinte: Color,direction: Vector3) -> void:
	var normale := (c-a).cross(b-a).normalized()
	var inverse := normale.dot(direction) < 0
	if inverse:
		normale = -normale
	for sommet in [a,c if inverse else b,b if inverse else c]:
		surface.set_color(teinte)
		surface.set_normal(normale)
		surface.add_vertex(sommet)
