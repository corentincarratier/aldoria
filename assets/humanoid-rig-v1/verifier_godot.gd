extends SceneTree
## Contrôle les imports natifs dans le moteur, sans modifier le projet courant.

const STEM := "Aldoria_Humanoid_Rig_V1"
const STATURES := {"Homme": 1.75, "Femme": 1.65, "Carmine": 1.70}
const EPSILON := 0.00025


func _initialize() -> void:
    var arguments := OS.get_cmdline_user_args()
    if arguments.size() != 1:
        push_error("Indiquer le répertoire absolu des assets après --.")
        quit(1)
        return
    var folder := arguments[0]
    var bone_map := ResourceLoader.load(folder.path_join("Aldoria_Humanoid_BoneMap.tres")) as BoneMap
    if not bone_map:
        push_error("BoneMap introuvable.")
        quit(1)
        return
    for variant in STATURES:
        if not check_import(folder.path_join("%s_%s.glb" % [STEM, variant]), STATURES[variant], bone_map):
            push_error("Import ou correspondance invalide pour " + variant)
            quit(1)
            return
        print("%s : %.2f m · Skeleton3D 70 os · BoneMap 56 correspondances · 14 attaches" % [variant, STATURES[variant]])
    quit()


func check_import(file: String, height: float, bone_map: BoneMap) -> bool:
    var importer := GLTFDocument.new()
    var state := GLTFState.new()
    if importer.append_from_file(file, state) != OK:
        return false
    var model := importer.generate_scene(state)
    var valid := check_scene(model, height, bone_map)
    model.free()
    return valid


func check_scene(model: Node, height: float, bone_map: BoneMap) -> bool:
    var skeletons := model.find_children("*", "Skeleton3D", true, false)
    var meshes := model.find_children("*", "MeshInstance3D", true, false)
    if skeletons.size() != 1 or meshes.size() != 1:
        return false
    var skeleton := skeletons[0] as Skeleton3D
    var mesh := meshes[0] as MeshInstance3D
    if skeleton.get_bone_count() != 70 or mesh.skin == null or mesh.skin.get_bind_count() != 70:
        return false
    var bounds := mesh.get_aabb()
    if absf(bounds.position.y) > EPSILON or absf(bounds.end.y - height) > EPSILON:
        return false
    var root_bone := skeleton.find_bone("Root")
    if root_bone < 0 or skeleton.get_bone_rest(root_bone).origin.length() > EPSILON:
        return false
    var toe := skeleton.find_bone("Toe.L")
    var foot := skeleton.find_bone("Foot.L")
    if toe < 0 or foot < 0 or skeleton.get_bone_global_rest(toe).origin.z <= skeleton.get_bone_global_rest(foot).origin.z:
        return false
    var profile := bone_map.profile
    var mapped := {}
    for index in profile.get_bone_size():
        var name := profile.get_bone_name(index)
        var bone := skeleton.find_bone(bone_map.get_skeleton_bone_name(name))
        if bone < 0 or mapped.has(bone):
            return false
        mapped[bone] = true
        var parent := profile.get_bone_parent(index)
        if not parent.is_empty() and skeleton.get_bone_parent(bone) != skeleton.find_bone(bone_map.get_skeleton_bone_name(parent)):
            return false
    for bone in skeleton.get_bone_count():
        if not mapped.has(bone) and not skeleton.get_bone_name(bone).begins_with("Socket_"):
            return false
    return mapped.size() == 56
