extends "res://duel_forge.gd"

func point_vise(camera: Camera3D, curseur: Vector2) -> Vector3:
	var origine := camera.project_ray_origin(curseur)
	var fin := origine + camera.project_ray_normal(curseur) * camera.far
	var heros: CharacterBody3D = get_parent().joueur
	var rayon_vue := PhysicsRayQueryParameters3D.create(origine, fin, 7, [heros.get_rid()])
	var impact := get_world_3d().direct_space_state.intersect_ray(rayon_vue)
	return impact.get("position", fin)
