extends Node3D

enum Phase { HORS_ESSAI, ATTENTE, PREPARATION, CHARGE, RECUPERATION }

const DELAI := 0.85
const PREPARATION := 0.8
const VITESSE_CHARGE := 11.0
const HAUTEUR_TIR := 1.05
const PORTEE_TIR := 18.0
const TEMPS_TRACE := 0.16

@onready var garde: CharacterBody3D = $Garde
@onready var silhouette: Node3D = $Garde/Silhouette
@onready var trajectoire: Node3D = $Trajectoire
@onready var trace: MeshInstance3D = $Trace
@onready var panneau: Control = $Interface/Panneau
@onready var etat: Label = $Interface/Panneau/Lignes/Etat
@onready var resultat: Label = $Interface/Panneau/Lignes/Resultat
@onready var depart_heros: Marker3D = $DepartHeros
@onready var depart_garde: Marker3D = $DepartGarde
@onready var fin_charge: Marker3D = $FinCharge
@onready var rayon: float = ($Garde/CollisionShape3D.shape as CapsuleShape3D).radius

var phase := Phase.HORS_ESSAI
var temps := 0.0
var trace_restante := 0.0
var touche := false
var dernier_tir_touche := false

func _ready() -> void:
	var debut := depart_garde.position
	var fin := fin_charge.position
	var delta := fin - debut
	trajectoire.position = (debut + fin) / 2.0 + Vector3.UP * 0.046
	trajectoire.rotation.y = atan2(delta.x,delta.z)
	var bande: BoxMesh = $Trajectoire/Bande.mesh
	bande.size = Vector3(2*rayon,0.012,delta.length())
	for extremite: MeshInstance3D in [$Trajectoire/Depart,$Trajectoire/Arrivee]:
		extremite.position.z = delta.length()*0.5 * (-1 if extremite.name == &"Depart" else 1)
		var disque := extremite.mesh as CylinderMesh
		disque.top_radius = rayon
		disque.bottom_radius = rayon
	quitter()

func actif() -> bool:
	return phase != Phase.HORS_ESSAI

func lancer() -> void:
	garde.position = depart_garde.position
	var axe := fin_charge.position - garde.position
	garde.rotation.y = atan2(-axe.x,-axe.z)
	garde.collision_layer = 4
	garde.show()
	panneau.show()
	trajectoire.hide()
	trace.hide()
	trace_restante = 0.0
	silhouette.rotation.x = 0.0
	touche = false
	dernier_tir_touche = false
	resultat.text = "Visée · aucun tir"
	phase = Phase.ATTENTE
	temps = DELAI
	etat.text = "Le garde se place au coin de la forge"

func quitter() -> void:
	phase = Phase.HORS_ESSAI
	garde.hide()
	garde.collision_layer = 0
	trajectoire.hide()
	trace.hide()
	panneau.hide()

func avancer(dt: float, heros: CharacterBody3D, ancien_heros: Vector3) -> void:
	if not actif():
		return
	if trace_restante > 0.0:
		trace_restante -= dt
		trace.visible = trace_restante > 0.0
	temps -= dt
	match phase:
		Phase.ATTENTE:
			if temps <= 0.0:
				phase = Phase.PREPARATION
				temps = PREPARATION
				silhouette.rotation.x = 0.20
				trajectoire.show()
				etat.text = "Préparation · le garde arme sa charge"
		Phase.PREPARATION:
			if temps <= 0.0:
				phase = Phase.CHARGE
				silhouette.rotation.x = -0.35
				trajectoire.hide()
				etat.text = "Charge"
		Phase.CHARGE:
			var avant := garde.position
			var destination := garde.position.move_toward(fin_charge.position,VITESSE_CHARGE*dt)
			var choc := garde.move_and_collide(destination-avant)
			detecter_impact(heros,ancien_heros,avant)
			if choc or garde.position.distance_squared_to(fin_charge.position)<0.0025:
				phase = Phase.RECUPERATION
				silhouette.rotation.x = 0.0
				etat.text = ("Charge subie" if touche else "Charge évitée") + "  ·  T pour rejouer"

func detecter_impact(heros: CharacterBody3D, ancien_heros: Vector3, ancien_garde: Vector3) -> void:
	if touche:
		return
	var forme: CapsuleShape3D = heros.get_node("CollisionShape3D").shape
	var depart := ancien_garde - ancien_heros
	var arrivee := garde.position - heros.position
	var point := Geometry2D.get_closest_point_to_segment(
		Vector2.ZERO,Vector2(depart.x,depart.z),Vector2(arrivee.x,arrivee.z))
	if point.length_squared() <= pow(rayon+forme.radius,2):
		touche = true
		etat.text = "Touché par la charge"

func point_vise(camera: Camera3D, curseur: Vector2) -> Vector3:
	return Plane(Vector3.UP,HAUTEUR_TIR).intersects_ray(
		camera.project_ray_origin(curseur),camera.project_ray_normal(curseur))

func tirer(heros: CharacterBody3D, camera: Camera3D, curseur: Vector2) -> void:
	if not actif():
		return
	var origine := heros.global_position + Vector3.UP*HAUTEUR_TIR
	var ligne := point_vise(camera,curseur) - origine
	if ligne.length_squared() < 0.0025:
		return
	var fin := origine + ligne.normalized()*PORTEE_TIR
	var requete := PhysicsRayQueryParameters3D.create(origine,fin,7,[heros.get_rid()])
	var impact := get_world_3d().direct_space_state.intersect_ray(requete)
	dernier_tir_touche = impact.get("collider") == garde
	if not impact.is_empty():
		fin = impact.position
	resultat.text = "Visée · garde touché" if dernier_tir_touche else "Visée · tir bloqué" if not impact.is_empty() else "Visée · tir manqué"
	trace.position = (origine+fin)/2.0
	trace.look_at(fin)
	(trace.mesh as BoxMesh).size.z = origine.distance_to(fin)
	trace.show()
	trace_restante = TEMPS_TRACE
