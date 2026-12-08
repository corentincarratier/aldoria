const fs = require('node:fs');
const os = require('node:os');
const {gzipSync} = require('node:zlib');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const unification = process.argv[2] === '--unification';
const base = path.join(__dirname, '../../godot/aldoria');
const engine = process.env.GODOT || 'godot';
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'aldoria-refonte-'));
const output = path.join(stage, 'refonte.pck');
function read(name) {return fs.readFileSync(path.join(base,name),'utf8')}
function write(name,content) {fs.writeFileSync(path.join(stage,name),content)}
function run(...args){
  const proc=spawnSync(engine,['--headless','--path',stage,...args],{stdio:'inherit'});
  if(proc.status!==0)throw proc.error??new Error('Godot a quitté avec le code '+proc.status);
}
try{
  const project=read('project.godot')
    .replace('res://jeu.tscn','res://dialogues_boot.tscn')
    .replace('aldoria-v1-godot',unification ? 'aldoria-unification' : 'aldoria-refonte-test9')
    .replace('enabled=PackedStringArray("res://addons/sols_web/plugin.cfg")','enabled=PackedStringArray()');
  write('project.godot',project);
  write('export_presets.cfg',read('export_presets.cfg'));
  write('dialogues_boot.gd',fs.readFileSync(path.join(__dirname,'dialogues_boot.gd')));
  write('dialogues_boot.tscn','[gd_scene load_steps=2 format=3]\n[ext_resource type="Script" path="res://dialogues_boot.gd" id="1"]\n[node name="Dialogues" type="Node"]\nscript = ExtResource("1")\n');
  write('jeu_dialogues.tscn',read('jeu.tscn').replace('res://jeu.gd','res://jeu_dialogues.gd'));
  write('jeu_dialogues.gd',read('jeu.gd')
    .replace(' = preload("res://archer/brune/archer.tscn")','')
    .replace('const EQUILIBRAGE = preload("res://equilibrage/v1.tres")','')
    .replace('acteur = portrait_scene.instantiate()','portrait_scene = load("res://archer/brune/archer.tscn")\n\tacteur = portrait_scene.instantiate()')
    .replace('EQUILIBRAGE.snapshot()','load("res://equilibrage/v1.tres").snapshot()'));
  fs.mkdirSync(path.join(stage,'v1'));
  for(const name of ['alchimie.js','competences.js','dialogues-brune.js','dialogues-catalogues.js','dialogues.js','interface.css','interface.html','regles.js','rendu-combat.js','rendu-acteurs.js'])
    write('v1/'+name,read('v1/'+name));
  run('--editor','--import');
  run('--export-pack','Web',output);
  fs.writeFileSync(path.join(__dirname,unification ? '../unification/unification.pck.gz' : 'refonte.pck.gz'),gzipSync(fs.readFileSync(output),{level:9}));
}finally{
  fs.rmSync(stage,{recursive:true,force:true});
}
