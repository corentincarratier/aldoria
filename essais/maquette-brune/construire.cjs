const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const source = path.resolve(__dirname,'../../godot/maquette-brune');
const dossier = fs.mkdtempSync(path.join(os.tmpdir(),'aldoria-maquette-'));
const lire = (dir,nom) => fs.readFileSync(path.join(dir,nom),'utf8');
const ecrire = (nom,contenu) => fs.writeFileSync(path.join(dossier,nom),contenu);

try {
  for (const nom of ['hameau.gd','hameau.tscn','export_presets.cfg']) {
    fs.copyFileSync(path.join(source,nom),path.join(dossier,nom));
  }
  ecrire('project.godot',lire(source,'project.godot').replace('run/main_scene="res://hameau.tscn"','run/main_scene="res://lancement.tscn"'));
  ecrire('lancement.tscn','[gd_scene load_steps=2 format=3]\n[ext_resource type="Script" path="res://lancement.gd" id="1"]\n[node name="Lancement" type="Node"]\nscript = ExtResource("1")\n');
  ecrire('lancement.gd',lire(__dirname,'lancement.gd'));
  ecrire('surface_web.js',lire(path.resolve(source,'../aldoria'),'surface_web.js')+';\n'+lire(__dirname,'surface-maquette.js'));
  fs.mkdirSync(path.join(dossier,'v1'));
  ecrire('v1/scenario.js',lire(__dirname,'scenario.js'));
  for (const args of [['--editor','--import'],['--export-pack','Web',path.join(__dirname,'maquette.pck')]]) {
    const proc=spawnSync(process.env.GODOT||'godot',['--headless','--path',dossier,...args],{encoding:'utf8'});
    process.stdout.write(proc.stdout||'');
    process.stderr.write(proc.stderr||'');
    if(proc.status!==0)throw proc.error??new Error('Code de sortie Godot '+proc.status);
    if (/SCRIPT ERROR|Parse Error/.test(proc.stderr)) throw new Error('Le paquet Godot contient une erreur de script.');
  }
} finally {
  fs.rmSync(dossier,{recursive:true,force:true});
}
