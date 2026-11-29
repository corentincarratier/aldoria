extends Node3D
## Associer Carmine.tscn à un personnage ou à une scène de présentation.
## La piste Root transporte le mouvement ; le noeud parent reste disponible au gameplay.

@export_enum("idle","walk","run","turn","roll","sword","bow","cape") var prise_initiale := "idle"
var animation_player: AnimationPlayer
var armes: Dictionary = {}

func _ready() -> void:
	for node in find_children("*", "", true, false):
		if node is AnimationPlayer:
			animation_player = node
		for tag in ["sword","bow","arrow"]:
			if node.name == "Carmine_" + tag.capitalize():
				armes[tag] = node
	jouer(prise_initiale)

func jouer(prise: String) -> bool:
	if animation_player == null or not animation_player.has_animation(prise):
		return false
	for tag in armes:
		armes[tag].visible = (prise not in ["roll", "bow"]) if tag == "sword" else prise == "bow"
	animation_player.play(prise)
	return true
