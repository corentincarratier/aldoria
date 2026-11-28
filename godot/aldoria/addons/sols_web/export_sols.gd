@tool
extends EditorPlugin

class SolsWeb extends EditorExportPlugin:
	func _get_name() -> String:
		return "AldoriaSolsWeb"

	func _export_file(path: String, _type: String, features: PackedStringArray) -> void:
		if path == "res://v1/accueil/paysage.webp" or (features.has("web") and path.begins_with("res://sols/") and path.ends_with(".webp")):
			add_file(path + ".source", FileAccess.get_file_as_bytes(path), false)

var sols := SolsWeb.new()

func _enter_tree() -> void:
	add_export_plugin(sols)

func _exit_tree() -> void:
	remove_export_plugin(sols)
