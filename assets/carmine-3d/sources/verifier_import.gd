extends SceneTree
## godot --headless --path <projet temporaire> --script verifier_import.gd -- /chemin/Carmine.glb

var squelette: Skeleton3D
var lecteur: AnimationPlayer
var geometries := 0
var deformables := 0

func inspecter(noeud: Node) -> void:
	if noeud is Skeleton3D:
		squelette = noeud
	if noeud is AnimationPlayer:
		lecteur = noeud
	if noeud is MeshInstance3D and noeud.mesh:
		geometries += 1
		if noeud.skin:
			deformables += 1
	for enfant in noeud.get_children():
		inspecter(enfant)

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1:
		printerr("Indiquer le chemin absolu du GLB.")
		quit(1)
		return
	var document := GLTFDocument.new()
	var state := GLTFState.new()
	if document.append_from_file(args[0], state) != OK:
		quit(1)
		return
	var modele := document.generate_scene(state)
	root.add_child(modele)
	inspecter(modele)
	var good := squelette != null and lecteur != null and deformables > 0
	if good:
		for id in ["idle","walk","run","turn","roll","sword","bow","cape"]:
			if not lecteur.has_animation(id):
				good = false
				continue
			lecteur.play(id)
			lecteur.seek(lecteur.get_animation(id).length * 0.53, true)
			lecteur.advance(0.01)
		print(squelette.get_bone_count(), " os ; ", deformables, "/", geometries, " maillages liés ; ", lecteur.get_animation_list())
	modele.free()
	quit(0 if good else 1)
