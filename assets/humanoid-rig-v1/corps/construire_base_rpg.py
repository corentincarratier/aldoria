"""Construit un gabarit humain neutre et facetté avec l'architecture Aldoria V1."""

from math import pi
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector

HERE = Path(__file__).resolve().parent
STEM = 'Aldoria_Humanoide_RPG_Base_V1'
sys.dont_write_bytecode = True
sys.path.insert(0,str(HERE.parent))
sys.path.insert(0,str(HERE))
from construire import collection, create_proxy, create_rig, material, presentation, save_glb, specifications, widget
from construire_mannequin_carmine import Mesh, finger, guides

HEIGHT = 1.70
SHOULDER_Z = 1.334
HEEL_Y, TOE_Y = .042, -.198
RING = ((0,-1),(.48,-.965),(.855,-.70),(.994,-.245),
        (.994,.23),(.86,.685),(0,1),(-.86,.685),
        (-.994,.23),(-.994,-.245),(-.855,-.70),(-.48,-.965))
ARM_SECTION = ((-.72,-.76),(-.21,-1),(.37,-.92),(1,-.59),
               (1,.56),(.37,.96),(-.28,1),(-1,.58))
LEG_SECTION = ((-.65,-1),(.52,-1),(1,-.58),(1,0),(1,.58),(.52,1),(-.57,1),(-1,0))
DIGITS = ('Index','Middle','Ring','Pinky')
VARIANT = ('Humanoide',HEIGHT,0,.191,.090,.881,(.23,.43,.58))


def skeleton():
    specs = specifications(HEIGHT,.191,.090,.881)

    def geometry(name, head, tail):
        parent,_,_,layer,deform,roll = specs[name]
        specs[name] = (parent,Vector(head),Vector(tail),layer,deform,roll)

    mids = ((.881,.008),(.956,.010),(1.075,.012),(1.201,.014),
            (1.373,.008),(1.430,.004),(HEIGHT,.012))
    for name,(z,y),(next_z,next_y) in zip(
            ('Hips','Spine','Chest','UpperChest','Neck','Head'),mids,mids[1:]):
        geometry(name,(0,y,z),(0,next_y,next_z))
    geometry('Jaw',(0,-.013,1.505),(0,-.074,1.457))
    for sign,side in ((1,'L'),(-1,'R')):
        def limb(name,head,tail):
            geometry(name+'.'+side,(head[0]*sign,*head[1:]),(tail[0]*sign,*tail[1:]))

        shoulder, elbow, wrist, palm = .191,.456,.672,.750
        limb('Clavicle',(.038,.004,1.336),(shoulder,0,SHOULDER_Z))
        limb('UpperArm',(shoulder,0,SHOULDER_Z),(elbow,.012,SHOULDER_Z))
        limb('Forearm',(elbow,.012,SHOULDER_Z),(wrist,0,SHOULDER_Z))
        limb('Hand',(wrist,0,SHOULDER_Z),(palm,0,SHOULDER_Z-.004))
        limb('Eye',(.045,-.061,1.549),(.045,-.089,1.549))
        limb('Thigh',(.091,.001,.881),(.099,-.022,.475))
        limb('Shin',(.099,-.022,.475),(.104,.002,.083))
        limb('Foot',(.104,.002,.083),(.110,-.139,.027))
        limb('Toe',(.110,-.139,.027),(.116,-.198,.016))
        for digit,base,spacing,length,fan in (
                ('Index',.746,-.025,.078,-.007),('Middle',.751,-.007,.086,0),
                ('Ring',.747,.011,.078,.003),('Pinky',.741,.033,.066,.012)):
            p = [(base+length*t,spacing+fan*t,SHOULDER_Z-.005-.006*t)
                 for t in (0,.43,.76,1)]
            for i,(a,b) in enumerate(zip(p,p[1:]),1):
                limb(digit+str(i),a,b)
        thumb = ((.704,-.039,1.326),(.727,-.066,1.315),
                 (.750,-.077,1.307),(.764,-.083,1.304))
        for i,(a,b) in enumerate(zip(thumb,thumb[1:]),1):
            limb('Thumb'+str(i),a,b)
        limb('Socket_Grip',(.719,0,1.316),(.719,-.045,1.316))
        limb('Socket_Spell',(.752,0,1.292),(.752,-.045,1.292))
        limb('Socket_Dagger',(.143,.020,.895),(.143,.020,.940))
    return specs


def section(mesh, z, width, depth, center, weights, hip=False):
    points = ((x*width,center+y*depth,z+(.032*abs(x) if hip else 0)) for x,y in RING)
    return mesh.ring(points,weights)


def torso(mesh):
    # Du bassin à la nuque : le volume de la cage varie continûment.
    rows = (
        (.824,.151,.091,.010,(('Hips',1),)),
        (.895,.161,.101,.016,(('Hips',1),)),
        (.950,.144,.093,.017,(('Hips',.64),('Spine',.36))),
        (1.000,.135,.086,.013,(('Spine',1),)),
        (1.064,.143,.092,.008,(('Spine',.70),('Chest',.30))),
        (1.134,.163,.104,.010,(('Chest',1),)),
        (1.203,.178,.105,.012,(('Chest',.55),('UpperChest',.45))),
        (1.257,.179,.095,.013,(('UpperChest',1),)),
        (1.370,.166,.077,.012,(('UpperChest',1),)),
        (1.386,.094,.069,.009,(('UpperChest',.55),('Neck',.45))),
        (1.404,.058,.052,.007,(('Neck',1),)),
        (1.438,.054,.047,.005,(('Neck',.45),('Head',.55))),
    )
    rings = [section(mesh,*row,hip=i==0) for i,row in enumerate(rows)]
    for i,(a,b) in enumerate(zip(rings,rings[1:])):
        opening=(2,3,4,7,8,9) if i==7 else ()
        mesh.join(a,b,opening)
    previous = rings[-1]
    # Menton court, pommettes et crâne ovale. La face reste anonyme.
    for i,(z,w,d,y) in enumerate(((1.427,.063,.050,-.023),(1.452,.092,.075,-.019),
                                  (1.484,.109,.089,-.012),(1.530,.118,.100,-.005),
                                  (1.559,.116,.107,.002),(1.592,.116,.104,.008),
                                  (1.631,.107,.094,.013),(1.671,.087,.078,.014),
                                  (HEIGHT,.051,.056,.014))):
        points = []
        for x,depth in RING:
            frontal = (.011 if i in (3,4) and x==0 and depth<0 else 0)
            points.append((x*w,y+depth*d-frontal,z))
        ring = mesh.ring(points,(('Head',1),))
        mesh.join(previous,ring)
        previous=ring
    mesh.cap(previous)
    return rings


def arm(mesh, torso_rings, side, sign):
    arc=(2,3,4,5) if sign==1 else (10,9,8,7)
    previous=[torso_rings[7][i] for i in arc]+[torso_rings[8][i] for i in reversed(arc)]
    rows=(
        (.220,.002,.065,.067,(('Clavicle',.40),('UpperArm',.60))),
        (.252,.004,.063,.062,(('UpperArm',1),)),
        (.314,.006,.053,.052,(('UpperArm',1),)),
        (.421,.011,.040,.042,(('UpperArm',1),)),
        (.456,.012,.039,.037,(('UpperArm',.5),('Forearm',.5))),
        (.489,.011,.045,.041,(('Forearm',1),)),
        (.542,.008,.047,.044,(('Forearm',1),)),
        (.628,.002,.034,.031,(('Forearm',1),)),
        (.672,0,.028,.025,(('Forearm',.55),('Hand',.45))),
    )
    for x,y,width,height,weights in rows:
        new=mesh.ring(((x*sign,y+a*width,SHOULDER_Z+b*height) for a,b in ARM_SECTION),
                      tuple((b+'.'+side,w) for b,w in weights))
        mesh.join(previous,new)
        previous=new
    return previous


def palm(mesh,rig,wrist,side,sign):
    def row(xs,ys,half,weights):
        approx=(.66,.91,1,.91,.67)
        positions=[(i,-1) for i in range(5)]+[(i,1) for i in reversed(range(5))]
        return mesh.ring(((sign*xs[i],ys[i],SHOULDER_Z-.004+direction*approx[i]*half)
                          for i,direction in positions),weights)

    palm_weight=(('Hand.'+side,1),)
    wrist_weight=(('Hand.'+side,.83),('Forearm.'+side,.17))
    widths=(-1,-.5,0,.5,1)
    base=row([.691]*5,[.031*t for t in widths],.022,wrist_weight)
    mid=row([.721]*5,[.040*t for t in widths],.020,palm_weight)
    tip=row([.742,.747,.750,.742,.730],[-.037,-.016,.002,.023,.040],.014,palm_weight)
    seams=(0,1,3,4,5,6,8,9,10)
    for i,(start,end) in enumerate(zip(seams,seams[1:])):
        mesh.faces.append((wrist[i],wrist[(i+1)%8],*[base[j%10] for j in range(end,start-1,-1)]))
    mesh.join(base,mid,(9,))
    mesh.join(mid,tip)
    finger(mesh,rig,'Thumb','.'+side,[base[9],base[0],mid[0],mid[9]],width_scale=.78)
    for i,name in enumerate(DIGITS):
        finger(mesh,rig,name,'.'+side,[tip[i],tip[i+1],tip[8-i],tip[9-i]],width_scale=.70,first_fraction=.60)


def leg(mesh,hip,crotch,side,sign):
    arc=(0,1,2,3,4,5,6) if sign==1 else (0,11,10,9,8,7,6)
    previous=[hip[i] for i in arc]+[crotch]
    rows=(
        (.786,.091,.008,.074,.086,(('Hips',.22),('Thigh',.78))),
        (.720,.100,.006,.071,.082,(('Thigh',1),)),
        (.595,.101,-.008,.061,.071,(('Thigh',1),)),
        (.519,.101,-.017,.051,.057,(('Thigh',1),)),
        (.498,.101,-.015,.051,.060,(('Thigh',.76),('Shin',.24))),
        (.475,.101,-.010,.051,.061,(('Thigh',.52),('Shin',.48))),
        (.452,.101,-.013,.051,.059,(('Thigh',.24),('Shin',.76))),
        (.430,.101,-.016,.049,.055,(('Shin',1),)),
        (.350,.104,.008,.058,.063,(('Shin',1),)),
        (.250,.104,.015,.048,.052,(('Shin',1),)),
        (.124,.102,.008,.036,.041,(('Shin',1),)),
        (.083,.104,.002,.038,.053,(('Shin',.54),('Foot',.46))),
        (.060,.107,-.048,.051,.090,(('Foot',1),)),
        (.023,.112,-.078,.065,.117,(('Foot',1),)),
        (0,.112,-.078,.060,.120,(('Foot',1),)),
    )
    knee_blend = {.430: .32, .452: .41, .498: .59, .519: .68}
    ankle=None
    for z,x,y,width,depth,weights in rows:
        ring=[]
        for a,b in LEG_SECTION:
            p=(sign*(x+a*width),y+b*depth,z)
            mapped=tuple((bone+'.'+side,w) for bone,w in weights)
            # Répartit la flexion sur les boucles arrière et les côtés du genou.
            if z in knee_blend:
                back = (b+1)*.5
                thigh = back*knee_blend[z] + (1-back)*(weights[0][1] if weights[0][0]=='Thigh' else 0)
                mapped=(('Thigh.'+side,thigh),('Shin.'+side,1-thigh))
            if p[1]<-.132 and z<.065:
                t=min(1,(-p[1]-.132)/.065)
                mapped=(('Foot.'+side,1-t),('Toe.'+side,t))
            ring.append(mesh.node(p,mapped))
        mesh.join(previous,ring)
        previous=ring
        if z==.083:
            ankle=ring
    mesh.cap(previous)
    return ankle


def ear(mesh,sign):
    profile=((-1,-.56),(-.49,-1),(.68,-.76),(1,.21),(.61,1),(-.41,.84))
    a=mesh.ring(((sign*.105,.004+y*.014,1.540+z*.027) for y,z in profile),(('Head',1),))
    b=mesh.ring(((sign*.130,.006+y*.013,1.539+z*.022) for y,z in profile),(('Head',1),))
    c=mesh.ring(((sign*.122,.006+y*.007,1.539+z*.013) for y,z in profile),(('Head',1),))
    mesh.cap(a)
    mesh.join(a,b)
    mesh.join(b,c)
    mesh.cap(c)


def make_body(rig,group,white):
    mesh=Mesh()
    rings=torso(mesh)
    center=mesh.node((0,.024,.809),(('Hips',1),))
    loops={'Col':rings[10],'Carrure':rings[8],'Taille':rings[3],'Hanches':rings[1]}
    for sign,side in ((1,'L'),(-1,'R')):
        wrist=arm(mesh,rings,side,sign)
        palm(mesh,rig,wrist,side,sign)
        loops['Poignet.'+side]=wrist
        loops['Cheville.'+side]=leg(mesh,rings[0],center,side,sign)
        ear(mesh,sign)
    body=mesh.solid('Corps blanc • Base RPG',group,rig,white)
    facets=body.modifiers.new('Triangulation visible','TRIANGULATE')
    facets.quad_method='FIXED_ALTERNATE'
    facets.ngon_method='BEAUTY'
    guides(mesh,loops,rig)
    return body


def animation(scene,rig, *, markers=True):
    from animer_mannequin_carmine import CLIPS_RPG,FPS,action
    scene.render.fps=FPS
    scene.frame_start=0
    scene.frame_end=205
    rig['appui_talon_y']=HEEL_Y
    rig['appui_avant_pied_y']=TOE_Y
    rig['aisance_bras_deg']=5.0
    for side in ('L','R'):
        rig.pose.bones['IK_Leg.'+side]['IK_FK']=1.0
    rig.update_tag()
    clips=[(label,start,repeat,*action(rig,label,duration,course_rpg=True))
           for label,duration,start,repeat in CLIPS_RPG]
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    track=rig.animation_data.nla_tracks.new()
    track.name='Vérification • marche, course et salut'
    if markers:
        scene.timeline_markers.new('T-pose',frame=0)
    for label,start,repeat,act,slot in clips:
        strip=track.strips.new(label,start,act)
        strip.name=label
        if slot is not None:
            strip.action_slot=slot
        strip.repeat=repeat
        strip.extrapolation='NOTHING'
        if markers:
            scene.timeline_markers.new(label,frame=start)
    scene.frame_set(0)


def render_sheet(scene,body,rig):
    stage=bpy.data.collections['Planche de présentation']
    labels={'Titre':'ALDORIA / BASE HUMANOÏDE RPG','Information':'1,70 m / T-POSE',
            'Homme':'FACE','Femme':'PROFIL','Carmine':'ARMATURE',
            'Légende':'BLANC MAT   /   FACETTES VISIBLES   /   ARTICULATIONS IK-FK','Vue':''}
    for obj in stage.objects:
        if obj.name in labels:
            obj.data.body=labels[obj.name]
            obj.hide_render=False
            if obj.name in ('Homme','Femme','Carmine'):
                obj.data.materials[0]=bpy.data.materials['Titres']
        if obj.name.startswith(('Axe','Graduation','Ligne ')) and obj.name!='Ligne 0':
            obj.hide_render=True
        if obj.name in ('Trait du titre','Trait inférieur','Ligne 0'):
            obj.hide_render=False
    scene.camera.data.ortho_scale=6.27
    output=collection('Corps et armature • aperçu')
    graph=bpy.context.evaluated_depsgraph_get()
    mesh=bpy.data.meshes.new_from_object(body.evaluated_get(graph))
    body.hide_render=True
    for name,x,angle in (('Face',-1.96,0),('Profil',0,pi/2)):
        copy=bpy.data.objects.new(name,mesh)
        output.objects.link(copy)
        copy.location.x=x
        copy.rotation_euler.z=angle
    bones=create_proxy(output,rig,VARIANT)
    bones.location.x=1.96
    scene.render.filepath='//'+STEM+'.jpg'
    bpy.ops.render.render(write_still=True)


def create_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.name='Aldoria • Base humanoïde RPG'
    scene.unit_settings.system='METRIC'
    scene.unit_settings.length_unit='METERS'
    scene.world=bpy.data.worlds.new('Studio neutre')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.084,.108,.142,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.36
    shapes=collection('Formes des contrôleurs')
    shapes.hide_render=True
    widgets={'Root':widget(shapes,'Anneau au sol',.18,plane='XY'),
             'Arm':widget(shapes,'Cible main',.043,plane='XY',count=8),
             'Leg':widget(shapes,'Cible pied',.057,count=8),
             'Pole':widget(shapes,'Pôle',.023,plane='XY',count=4)}
    group=collection('Humanoïde • corps et armature')
    rig=create_rig(group,VARIANT,skeleton(),widgets)
    body=make_body(rig,group,material('Blanc mat',(.82,.82,.82)))
    animation(scene,rig)
    stage=collection('Planche de présentation')
    presentation(stage,scene)
    scene.camera.data.ortho_scale=3.8
    for obj in stage.objects:
        if obj.type=='FONT' or obj.name.startswith(('Axe','Trait','Ligne ')):
            obj.hide_render=True
    rig.show_in_front=True
    rig.hide_set(True)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=body
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                view=space.region_3d
                view.view_location=(0,0,.87)
                view.view_rotation=Quaternion((0,0,1),-.18) @ Quaternion((1,0,0),pi/2)
                view.view_distance,view.view_perspective=3.45,'ORTHO'
                space.overlay.show_floor=False
                space.overlay.show_axis_x=space.overlay.show_axis_y=False
                space.overlay.show_cursor=False
                space.shading.color_type='MATERIAL'
    guide=bpy.data.texts.new('Base humanoïde RPG')
    guide.write('Gabarit anonyme en T-pose à l’image 0.\n'
                'Affichez l’armature dans l’Outliner pour la voir à travers le corps.\n'
                'Marche : image 1 ; course : 66 ; salut : 133. Les actions sont éditables dans le NLA.\n'
                'Désactivez le modificateur Triangulation visible pour éditer les boucles en quadrilatères.\n')
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
    scene.cycles.use_denoising=True
    scene.render.resolution_x,scene.render.resolution_y=1920,920
    scene.render.image_settings.file_format='JPEG'
    scene.render.image_settings.quality=94
    scene.render.filepath='//'+STEM+'.jpg'
    return scene, rig, body, widgets


def main():
    scene, rig, body, _ = create_scene()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(STEM+'.blend')),compress=True)
    if "--save-only" not in sys.argv:
        save_glb(rig,body,HERE/(STEM+'.glb'))
        render_sheet(scene,body,rig)


if __name__=='__main__':
    main()
