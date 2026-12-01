@tool
extends Node3D
## Finition locale d’une instance exportée par l’atelier, avec conservation du matériau source.
@export var teinte := Color.WHITE:
	set(valeur):
		teinte = valeur
		planifier()
@export_range(0.0, 1.0) var rugosite := 0.9:
	set(valeur):
		rugosite = valeur
		planifier()
@export_range(-1.0, 1.0) var metal := -1.0:
	set(valeur):
		metal = valeur
		planifier()

var originaux: Dictionary = {}
var planifie := false

func _ready() -> void:
	planifier()

func planifier() -> void:
	if not is_inside_tree() or planifie:
		return
	planifie = true
	appliquer.call_deferred()

func appliquer() -> void:
	planifie = false
	appliquer_aux_enfants(self)

func appliquer_aux_enfants(parent: Node) -> void:
	for noeud in parent.get_children():
		if noeud is MeshInstance3D and noeud.mesh:
			var prioritaire: Material = noeud.material_override
			for i in noeud.mesh.get_surface_count():
				var cle := [noeud.get_instance_id(), i]
				if not originaux.has(cle):
					originaux[cle] = prioritaire if prioritaire else noeud.get_active_material(i)
				var source: Material = originaux[cle]
				if source is StandardMaterial3D or source == null:
					var copie := source.duplicate() as StandardMaterial3D if source else StandardMaterial3D.new()
					copie.albedo_color *= teinte
					copie.roughness = rugosite
					if metal >= 0:
						copie.metallic = metal
					if noeud.material_override:
						noeud.material_override = null
					noeud.set_surface_override_material(i, copie)
		elif noeud is MultiMeshInstance3D and noeud.multimesh:
			var cle := noeud.get_instance_id()
			if not originaux.has(cle):
				originaux[cle] = noeud.material_override
			var source: Material = originaux[cle]
			if source is StandardMaterial3D:
				var copie := source.duplicate() as StandardMaterial3D
				copie.albedo_color *= teinte
				copie.roughness = rugosite
				if metal >= 0:
					copie.metallic = metal
				noeud.material_override = copie
		appliquer_aux_enfants(noeud)
