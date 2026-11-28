extends Resource
## Données de référence utilisées par les règles V1 et l’atelier de Brune.
@export var central: Dictionary
@export var enemies: Dictionary
@export var spells: Dictionary

func snapshot() -> Dictionary:
	return {"central": central, "enemies": enemies, "spells": spells}
