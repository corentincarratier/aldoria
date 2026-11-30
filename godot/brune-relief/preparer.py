"""Ajoute la physique verticale à la copie du hameau utilisée par le test."""
from pathlib import Path
import sys

source = Path(sys.argv[1])
script = source.read_text()
changes = {
    "\tvar ancien := joueur.position": """	var ancienne_hauteur := vitesse_verticale
	if saut_demande and joueur.is_on_floor() and not en_roulade:
		ancienne_hauteur = 6.0
	saut_demande = false
	joueur.velocity.y = ancienne_hauteur - 11.0 * dt
	var ancien := joueur.position""",
    "\tjoueur.move_and_slide()": """	joueur.move_and_slide()
	vitesse_verticale = joueur.velocity.y
	if joueur.is_on_floor() or joueur.is_on_ceiling():
		vitesse_verticale = 0.0""",
    "\tjoueur.position = position_depart": """	vitesse_verticale = 0.0
	saut_demande = false
	joueur.position = position_depart""",
}
for old, new in changes.items():
    if script.count(old) != 1:
        raise SystemExit(f"Point d’intégration introuvable ou ambigu : {old}")
    script = script.replace(old, new)
source.write_text(script + "\nvar vitesse_verticale := 0.0\nvar saut_demande := false\n")
