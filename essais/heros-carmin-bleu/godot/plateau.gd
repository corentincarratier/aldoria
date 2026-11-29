extends Node2D

func definition() -> Dictionary:
	return {
		"n": "Plateau bleu", "k": "plain", "hidden": 1, "lvl": 1, "tier": 1,
		"theme": ["#637c94", "#637c94"], "foes": [], "ter": {},
		"portals": [{"x": 800, "y": 125, "to": "2,6", "at": {"x": 630, "y": 700}, "label": "Rejoindre le hameau", "stairs": 1}]
	}
