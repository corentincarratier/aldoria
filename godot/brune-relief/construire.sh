#!/bin/sh
set -eu
ici=$(cd "$(dirname "$0")" && pwd)
projet=$(mktemp -d)
trap 'rm -rf "$projet"' EXIT
rsync -a --exclude=.godot "$ici/../maquette-brune/" "$projet/"
cp "$ici"/*.gd "$ici"/*.tscn "$projet/"
python3 "$ici/preparer.py" "$projet/hameau.gd"
sed -i.bak -e 's/res:\/\/hameau.tscn/res:\/\/epaule.tscn/' -e 's/aldoria-maquette-brune/aldoria-brune-relief/' "$projet/project.godot"
rm "$projet/project.godot.bak"
sed -i.bak 's/verifier.gd,outils/verifier.gd,tester.gd,outils/' "$projet/export_presets.cfg"
rm "$projet/export_presets.cfg.bak"
moteur=${GODOT:-godot}
"$moteur" --headless --path "$projet" --import
"$moteur" --headless --path "$projet" --fixed-fps 60 --quit-after 2400 --script res://tester.gd > "$projet/test.log" 2>&1
cat "$projet/test.log"
grep -qx RELIEF_OK "$projet/test.log"
if grep -q 'SCRIPT ERROR' "$projet/test.log"; then exit 1; fi
"$moteur" --headless --path "$projet" --export-pack Web "$ici/../../essais/brune-relief/brune.pck"
