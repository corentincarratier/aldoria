const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const source = path.join(__dirname,'../../godot/aldoria');
const projet = fs.mkdtempSync(path.join(os.tmpdir(),'aldoria-carte-'));
const lire = nom => fs.readFileSync(path.join(source,nom),'utf8');
const ecrire = (nom,texte) => fs.writeFileSync(path.join(projet,nom),texte);

try {
  ecrire('project.godot',lire('project.godot')
    .replace('res://jeu.tscn','res://carte.tscn')
    .replace('aldoria-v1-godot','aldoria-carte-brune')
    .replace('enabled=PackedStringArray("res://addons/sols_web/plugin.cfg")','enabled=PackedStringArray()'));
  ecrire('export_presets.cfg',lire('export_presets.cfg'));
  ecrire('carte.tscn','[gd_scene load_steps=2 format=3]\n[ext_resource type="Script" path="res://carte.gd" id="1"]\n[node name="Carte" type="Node"]\nscript = ExtResource("1")\n');
  fs.copyFileSync(path.join(__dirname,'carte.gd'),path.join(projet,'carte.gd'));
  fs.mkdirSync(path.join(projet,'v1'));
  fs.copyFileSync(path.join(__dirname,'scenario.js'),path.join(projet,'v1/scenario.js'));
  for (const args of [['--editor','--import'],['--export-pack','Web',path.join(__dirname,'carte.pck')]]) {
    const run = spawnSync(process.env.GODOT||'godot',['--headless','--path',projet,...args],{stdio:'inherit'});
    if (run.status!==0) throw run.error ?? new Error('Code de sortie Godot '+run.status);
  }
} finally {
  fs.rmSync(projet,{recursive:true,force:true});
}
