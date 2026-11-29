"""Armature en mètres, A-pose, face -Y. Les actions relisent les repères du studio Carmine."""
import json
import math
import os
from pathlib import Path
import subprocess

import bpy
from mathutils import Matrix, Quaternion, Vector

HERE = Path(__file__).resolve().parent
V = Vector
IDENTITY = Quaternion()
FPS = 100
FINGERS = ("Thumb", "Index", "Middle", "Ring", "Pinky")
SIDES = (("L", 1), ("R", -1))
GRIPS = {side: V((sign * .52, -.027, .968)) for side, sign in SIDES}
SWORD_PALM = V((-.512, -.027, .904))
BOW_NOCK = V((.52, .095, .968))
KEYS = {"idle":2.65, "walk":.96, "run":.60, "turn":2.48, "roll":.58, "sword":1.60, "bow":1.26, "cape":8.0}


def make_rig():
    arm = bpy.data.armatures.new("Carmine — squelette")
    rig = bpy.data.objects.new("Carmine_Rig", arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    def bone(name, head, tail, parent=None):
        b = arm.edit_bones.new(name)
        b.head, b.tail = head, tail
        if parent:
            b.parent = arm.edit_bones[parent]
        return b

    bone("Root",(0,0,0),(0,.1,0))
    bone("Hips",(0,0,.92),(0,0,1.055),"Root")
    bone("Spine",(0,0,1.055),(0,.005,1.27),"Hips")
    bone("Chest",(0,.005,1.27),(0,0,1.455),"Spine")
    bone("Neck",(0,0,1.455),(0,-.004,1.535),"Chest")
    bone("Head",(0,-.004,1.535),(0,-.004,1.75),"Neck")
    from anatomie import finger_guides
    guides = finger_guides()
    for side, s in SIDES:
        def chain(names, points, parent):
            for i, name in enumerate(names):
                full = f"{name}.{side}"
                bone(full,points[i],points[i+1],parent)
                parent = full
        chain(("Clavicle","UpperArm","Forearm","Hand"),
              [(s*.033,0,1.432),(s*.208,0,1.44),(s*.38,0,1.22),(s*.49,-.017,1.02),GRIPS[side]],"Chest")
        chain(("Thigh","Shin","Foot","Toe"),
              [(s*.093,0,.92),(s*.10,-.016,.51),(s*.10,0,.09),(s*.10,-.135,.036),(s*.10,-.20,.026)],"Hips")
        chain(("CapeTop","CapeMid","CapeHem"),
              [(s*.071,.075,1.48),(s*.146,.139,1.28),(s*.165,.166,1.078),(s*.180,.183,.895)],"Chest")
        for finger in FINGERS:
            chain([f"{finger}{i}" for i in (1,2,3)],guides[f"{finger}.{side}"],f"Hand.{side}")
    bone("Sword",GRIPS["R"],GRIPS["R"]+V((0,-.15,0)),"Hand.R")
    bone("Bow",GRIPS["L"],GRIPS["L"]+V((0,0,.15)),"Hand.L")
    bone("BowString",BOW_NOCK,BOW_NOCK+V((0,.06,0)),"Bow")
    for name, sign in (("BowTop",1),("BowBottom",-1)):
        tip = BOW_NOCK+V((0,0,sign*.625))
        bone(name,tip,tip+V((0,0,sign*.065)),"Bow")
    bone("Arrow",BOW_NOCK,BOW_NOCK+V((0,-.12,0)),"Root")
    bpy.ops.object.mode_set(mode="OBJECT")
    arm.display_type="OCTAHEDRAL"
    rig.show_in_front = False
    return rig


def bind_mesh(obj, rig, weights):
    """Poids par sommet, rappel sur le point monde, ou nom d'os pour une pièce rigide."""
    transform = obj.matrix_world.copy()
    names = set(rig.data.bones.keys())
    groups = {}
    def get_group(name):
        if name not in names:
            raise ValueError(f"{obj.name} : os inconnu {name}")
        if name not in groups:
            groups[name] = obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)
        return groups[name]
    if isinstance(weights,str):
        get_group(weights).add(list(range(len(obj.data.vertices))),1,"REPLACE")
    else:
        for vertex in obj.data.vertices:
            raw=weights(transform@vertex.co) if callable(weights) else weights[vertex.index]
            kept=sorted(((k,float(v)) for k,v in raw.items() if v>0),key=lambda item:-item[1])[:4]
            total=sum(w for _,w in kept)
            if total<=0:raise ValueError(f"{obj.name} : sommet sans poids {vertex.index}")
            for name,weight in kept:
                get_group(name).add([vertex.index],weight/total,"REPLACE")
    obj.parent=rig
    obj.matrix_world=transform
    modifier=obj.modifiers.new("Squelette de Carmine","ARMATURE")
    modifier.object=rig
    return obj


def auto_skin(obj,rig,bones=None):
    if bones is None:
        bones=[b.name for b in rig.data.bones if b.name.split(".")[0] in
               ("Hips","Spine","Chest","Neck","Head","UpperArm","Forearm","Hand","Thigh","Shin","Foot","Toe")]
    segments=[(n,rig.matrix_world@rig.data.bones[n].head_local,rig.matrix_world@rig.data.bones[n].tail_local) for n in bones]
    def nearest(p):
        distances=[]
        for n,a,b in segments:
            axis=b-a
            u=max(0,min(1,(p-a).dot(axis)/axis.length_squared))
            distances.append(((p-a-u*axis).length,n))
        return {n:1/(.018+d)**5 for d,n in sorted(distances)[:3]}
    return bind_mesh(obj,rig,nearest)


def mirror(p):
    return V((-p[0],p[1],p[2]))


def orientation(axes):
    return Matrix([tuple(-mirror(axes[0])), tuple(mirror(axes[1])), tuple(mirror(axes[2]))]).transposed().to_quaternion().normalized()


def axis_frame(y,hint):
    """Repère orthonormal ; Y suit l'os, X est guidé par son côté."""
    y=y.normalized()
    x=hint-y*hint.dot(y)
    if x.length_squared<1e-8:
        helper=V((0,1,0)) if abs(y.y)<.85 else V((0,0,1))
        x=helper-y*helper.dot(y)
    x.normalize()
    return Matrix([tuple(x),tuple(y),tuple(x.cross(y))]).transposed().to_quaternion()


def prop_rotation(axis,span,kind):
    y=-mirror(axis).normalized()
    x=mirror(span) if kind=="sword" else y.cross(mirror(span))
    return axis_frame(y,x)


class Pose:
    """Matrices monde temporaires. Aucune dépendance au graphe Blender dans l'IK."""
    def __init__(self,rig):
        self.bones=rig.data.bones
        self.global_rot={}
        self.heads={}
        self.values={}

    def head(self,name):
        bone=self.bones[name]
        if not bone.parent:return bone.head_local.copy()
        parent=bone.parent.name
        return self.heads[parent]+self.global_rot[parent]@(bone.head_local-bone.parent.head_local)

    def set(self,name,rotation=None,head=None,scale=1):
        bone=self.bones[name]
        parent_rot=self.global_rot[bone.parent.name] if bone.parent else IDENTITY
        rest=bone.matrix_local.to_quaternion()
        origin=self.head(name)
        rot=rotation if rotation is not None else parent_rot
        pos=head if head is not None else origin
        local_basis=parent_rot@rest
        self.values[name]=((local_basis.inverted()@(pos-origin)),(local_basis.inverted()@rot@rest).normalized(),scale)
        self.global_rot[name]=rot
        self.heads[name]=pos

    def aim(self,name,target,roll):
        bone=self.bones[name]
        rest=bone.tail_local-bone.head_local
        # Conserver la direction latérale de la matière lors de la flexion.
        lateral=V((1,0,0))
        r=axis_frame(target-self.head(name),roll@lateral)@axis_frame(rest,lateral).inverted()
        self.set(name,r)

    def limb(self,upper,lower,end,pole,roll):
        base=self.head(upper)
        a,b=self.bones[upper].length,self.bones[lower].length
        target=end-base
        axis=target.normalized()
        reach=max(abs(a-b)+1e-5,min(a+b-1e-5,target.length))
        along=(a*a-b*b+reach*reach)/(2*reach)
        outside=pole-base-axis*(pole-base).dot(axis)
        if outside.length_squared<1e-8:outside=roll@V((0,-1,0))
        elbow=base+axis*along+outside.normalized()*math.sqrt(max(0,a*a-along*along))
        self.aim(upper,elbow,roll)
        self.aim(lower,base+axis*reach,roll)


def source_frames():
    node=os.environ.get("CARMINE_NODE","node")
    encoded=subprocess.check_output([node,str(HERE/"echantillons.mjs")])
    return json.loads(encoded)


def fingers(pose, side, sign, occupied, pinch, kind):
    """Les trois phalanges rejoignent un point de la poignée, dans le repère de la main."""
    hand = pose.global_rot["Hand."+side]
    for index, finger in enumerate(FINGERS):
        keys = [f"{finger}{j}.{side}" for j in (1,2,3)]
        bones = [pose.bones[k] for k in keys]
        gripping = occupied or (pinch and finger in ("Thumb", "Index"))
        if not gripping:
            for key in keys:
                parent = pose.global_rot[pose.bones[key].parent.name]
                bend = Quaternion(V((0,sign,0)), .10 if finger != "Thumb" else .035)
                pose.set(key, parent @ bend)
            continue
        anchor = bones[0].head_local.copy()
        grip = GRIPS[side]
        thumb = finger == "Thumb"
        if pinch:
            target = grip + V((sign*(.002 if thumb else -.002),0,.002 if thumb else -.002))
        elif kind == "sword":
            # Du quillon vers le pommeau, les quatre coussinets occupent
            # quatre bagues distinctes. Le pouce arrive sur la face opposée.
            along = (-.055,-.063,-.039,-.015,.009)[index]
            radial = V((-.013,0,.006)) if thumb else V((.011,0,.007))
            target = V((SWORD_PALM.x,along,SWORD_PALM.z))+radial
        else:
            target = grip + V((-sign*.009, .006 if thumb else -.006, (.017 if thumb else .011-(index-1)*.011)))
        lengths = [bone.length for bone in bones]
        axis = (target-anchor).normalized()
        reach = min((target-anchor).length, sum(lengths)-.00001)
        target = anchor + axis*reach
        pole = V((sign*.55, -.9 if thumb else .3, -.6))
        pole = (pole-axis*pole.dot(axis)).normalized()
        points = [anchor, anchor+(target-anchor)/3+pole*.041, anchor+(target-anchor)*2/3+pole*.030, target]
        for _ in range(20):
            points[-1] = target
            for j in (2,1,0):
                points[j] = points[j+1]+(points[j]-points[j+1]).normalized()*lengths[j]
            points[0] = anchor
            for j in (0,1,2):
                points[j+1] = points[j]+(points[j+1]-points[j]).normalized()*lengths[j]
            if (points[-1]-target).length < .00005:
                break
        for j,key in enumerate(keys):
            direction = points[j+1]-points[j]
            original = bones[j].tail_local-bones[j].head_local
            pose.set(key,hand @ original.rotation_difference(direction))


def sample_pose(rig,s,name,scale,rest_fabric):
    pose=Pose(rig)
    root=mirror(s["root"])*scale
    hips=orientation(s["hips"]["axes"])
    chest=orientation(s["chest"]["axes"])
    head=orientation(s["head"]["axes"])
    hip_pos=mirror(s["hips"]["p"])*scale+hips@V((0,0,.92-28.45*scale))
    ankles=[]
    for (side,sign),leg in zip(SIDES,s["legs"]):
        foot=orientation(leg["foot"]["axes"])
        # La même position de contact reçoit le pied de la nouvelle morphologie.
        offset=V((sign*(.10-5.65*scale),0,.09-2.7*scale))
        ankle=mirror(leg["ankle"])*scale+foot@offset
        ankles.append((ankle,foot))
        if name!="roll":
            legbase=hip_pos+hips@V((sign*.093,0,0))
            delta=legbase-ankle
            length=rig.data.bones["Thigh."+side].length+rig.data.bones["Shin."+side].length-.00005
            ceiling=ankle.z+math.sqrt(max(.0001,length*length-delta.x**2-delta.y**2))
            hip_pos.z=min(hip_pos.z,ceiling)
    pose.set("Root",IDENTITY,root)
    pose.set("Hips",hips,hip_pos)
    pose.set("Spine",hips.slerp(chest,.56))
    pose.set("Chest",chest)
    if name=="roll":
        # L'occiput du modèle anatomique dépasse celui du témoin stylisé.
        # La tête se rentre du côté haut lorsque l'épaule opposée prend appui.
        t=s["t"]
        tuck=max(0.,min(1.,(t-.132)/.055,(.310-t)/.055))
        tuck=tuck*tuck*(3-2*tuck)
        head=head@Quaternion(V((0,1,0)),.66*tuck)@Quaternion(V((1,0,0)),.42*tuck)
    pose.set("Neck",chest.slerp(head,.65 if name=="roll" else .53))
    pose.set("Head",head)
    prop=s.get("prop")
    kind=prop["kind"] if prop else ""
    grip_rot=prop_rotation(prop["axis"],prop["span"],kind) if prop else None
    draw=(prop.get("draw") or 0) if prop else 0
    # Déterminer les deux points de préhension avant de placer les avant-bras.
    grip=None
    if prop:
        occupied=1 if kind=="sword" else 0
        side=SIDES[occupied][0]
        pose.set("Clavicle."+side,chest)
        grip=pose.head("UpperArm."+side)+mirror(V(prop["grip"])-V(s["arms"][occupied]["base"]))* .0245
    axis=mirror(prop["axis"]).normalized() if prop else V((0,-1,0))
    nock=grip-axis*(.122+.445*draw) if kind=="bow" else None
    for i,(side,sign) in enumerate(SIDES):
        suf="."+side
        pose.set("Clavicle"+suf,chest)
        arm=s["arms"][i]
        shoulder=pose.head("UpperArm"+suf)
        pole=shoulder+mirror(V(arm["elbow"])-V(arm["base"]))* .026
        occupied=(kind=="sword" and i==1) or (kind=="bow" and i==0)
        pinch=kind=="bow" and i==1 and arm.get("pinch",False) and prop.get("arrow") is not None
        if pinch:
            # L’arc suit la longueur réelle du bras gauche. L’encoche et
            # la main de traction partent de la poignée réellement atteinte.
            nock=pose.head("Bow")-axis*(.122+.445*draw)
        if occupied or pinch:
            hand_rotation=grip_rot if occupied else axis_frame(mirror(V(arm["tip"])-V(arm["wrist"])),chest@V((0,1,0)))@axis_frame(GRIPS[side]-rig.data.bones["Hand"+suf].head_local,V((0,1,0))).inverted()
            socket=grip if occupied else nock
            anatomical_socket=SWORD_PALM if occupied and kind=="sword" else GRIPS[side]
            wrist=socket-hand_rotation@(anatomical_socket-rig.data.bones["Hand"+suf].head_local)
        else:
            wrist=shoulder+mirror(V(arm["wrist"])-V(arm["base"]))* .0252
            hand_rotation=None
            if name!="roll":
                # La main humaine se prolonge de 18 cm après le poignet.
                # Son axe s'appuie sur la phalange distale du majeur.
                direction=mirror(V(arm["tip"])-V(arm["wrist"])).normalized()
                low=max(0.,min(1.,(hip_pos.z+.27-wrist.z)/.20))
                low=low*low*(3-2*low)
                local=hips.inverted()@(wrist-hip_pos)
                local.x=sign*max(sign*local.x, (.332 if name in ("walk","run") else .258)*low)
                local.y-=.040*low
                wrist=hip_pos+hips@local
                heading=chest.inverted()@direction
                heading.x+=low*(sign*max(sign*heading.x,.09)-heading.x)
                palm_axis=rig.data.bones["Middle3"+suf].tail_local-rig.data.bones["Hand"+suf].head_local
                hand_rotation=axis_frame(chest@heading,chest@V((1,0,0)))@axis_frame(palm_axis,V((1,0,0))).inverted()
        pose.limb("UpperArm"+suf,"Forearm"+suf,wrist,pole,chest)
        if hand_rotation is None:
            pose.aim("Hand"+suf,pose.head("Hand"+suf)+mirror(V(arm["tip"])-V(arm["wrist"])),chest)
        else:pose.set("Hand"+suf,hand_rotation)
        fingers(pose,side,sign,occupied,pinch,kind)
        leg=s["legs"][i]
        ankle,foot=ankles[i]
        base=pose.head("Thigh"+suf)
        knee_hint=base+mirror(V(leg["knee"])-V(leg["hip"]))*scale
        pose.limb("Thigh"+suf,"Shin"+suf,ankle,knee_hint,hips)
        pose.set("Foot"+suf,foot)
        pose.set("Toe"+suf,foot)
    for i,(side,_) in enumerate(SIDES):
        # La direction de chaque étage reprend le solveur de tissu original.
        # La coupe de repos conserve sa forme propre dans le repère thoracique.
        for j,bone in enumerate(("CapeTop","CapeMid","CapeHem")):
            key=bone+"."+side
            ia,ib=(0,4,6)[j]+i,(4,6,8)[j]+i
            original=mirror(V(rest_fabric[ib])-V(rest_fabric[ia])).normalized()
            measured=chest.inverted()@mirror(V(s["fabric"][ib])-V(s["fabric"][ia])).normalized()
            rest=rig.data.bones[key].tail_local-rig.data.bones[key].head_local
            swing=original.rotation_difference(measured)
            # La cape de confection est plus longue que le patron d'atelier.
            # Elle garde du poids en course, avec le retard propre à chaque rang.
            if name in ("run","cape"):
                swing=IDENTITY.slerp(swing,.48)
            local=swing@rest
            if name=="run":
                local.y=max(local.y,rest.length*.30)
                local.z=min(local.z,-rest.length*.57)
            target=chest@local
            if name=="run" and target.z > -.68*target.length:
                horizontal=V((target.x,target.y,0)).normalized()
                target=rest.length*(horizontal*math.sqrt(1-.68**2)-V((0,0,.68)))
            pose.aim(key,pose.head(key)+target,chest)
            if j==0 and name=="run":
                pose.set(key,pose.global_rot[key],pose.head(key)+chest@V((0,.046,0)))
    # Les os hors équipement ont une échelle positive très petite, qui est
    # un canal glTF standard. Aucun script de visibilité n'est requis au jeu.
    sword_origin=pose.head("Sword")+grip_rot@(SWORD_PALM-GRIPS["R"]) if kind=="sword" else None
    pose.set("Sword",head=sword_origin,scale=1 if kind=="sword" else .00001)
    pose.set("Bow",scale=1 if kind=="bow" else .00001)
    for b,sign in (("BowTop",1),("BowBottom",-1)):
        pos=pose.head(b)+(grip_rot@V((0,-.01,-sign*.04))*draw if kind=="bow" else V((0,0,0)))
        pose.set(b,head=pos)
    loose=prop.get("arrow") if kind=="bow" else None
    # La corde prend appui sur l’arme effectivement atteinte après IK.
    if kind=="bow":nock=pose.head("BowString")-axis*(.445*draw)
    pose.set("BowString",head=nock if kind=="bow" else None)
    if loose:
        pos=nock
        pose.set("Arrow",grip_rot,pos)
    else:pose.set("Arrow",IDENTITY,root,scale=.00001)
    return pose


def write_action(rig,name,frames,seconds):
    action=bpy.data.actions.new(name)
    action.use_fake_user=True
    slot=action.slots.new("OBJECT",rig.name)
    layer=action.layers.new("Pose")
    strip=layer.strips.new(type="KEYFRAME")
    bag=strip.channelbag(slot,ensure=True)
    for bone in rig.data.bones:
        key=bone.name
        records=[]
        prev=None
        for frame,p in frames:
            t,q,scale=p.values[key]
            q=q.copy()
            if prev is not None:q.make_compatible(prev)
            prev=q
            records.append((frame,tuple(t),tuple(q),(scale,)*3))
        for prop,column,identity in (("location",1,(0,0,0)),("rotation_quaternion",2,(1,0,0,0)),("scale",3,(1,1,1))):
            pointer=f'pose.bones["{key}"].{prop}'
            for idx,neutral in enumerate(identity):
                coords=[(r[0],r[column][idx]) for r in records]
                if max(v for _,v in coords)-min(v for _,v in coords)<1e-7:
                    coords=coords[:1]
                curve=bag.fcurves.new(pointer,index=idx)
                curve.group=bag.groups.get(key) or bag.groups.new(key)
                curve.keyframe_points.add(len(coords))
                curve.keyframe_points.foreach_set("co",[v for pair in coords for v in pair])
                for point in curve.keyframe_points:point.interpolation="LINEAR"
                curve.update()
    action.use_frame_range=True
    action.frame_start=0
    action.frame_end=round(seconds*FPS)
    action["source"]="assets/heros-carmin · poses de l’atelier à 120 Hz"
    action["duration_seconds"]=seconds
    return action


class SkinFloor:
    """Altitude des sommets pondérés, calculée avant l'écriture de l'action."""
    def __init__(self, rig, objects):
        import numpy as np
        grouped = {}
        count = 0
        for obj in objects:
            matrix = rig.matrix_world.inverted() @ obj.matrix_world
            group_names = {g.index:g.name for g in obj.vertex_groups}
            for vertex in obj.data.vertices:
                point = matrix @ vertex.co
                for group in vertex.groups:
                    name = group_names[group.group]
                    if group.weight <= 0 or name not in rig.data.bones:
                        continue
                    offset = point-rig.data.bones[name].head_local
                    grouped.setdefault(name, []).append((count, *offset, group.weight))
                count += 1
        self.count = count
        self.parts = []
        for name, vertices in grouped.items():
            arr = np.array(vertices)
            self.parts.append((name, arr[:,0].astype('intp'), np.ascontiguousarray(arr[:,1:4]), arr[:,4]))

    def minimum(self, pose):
        import numpy as np
        z = np.zeros(self.count)
        for name, ids, offsets, weights in self.parts:
            up = pose.global_rot[name].to_matrix()[2]
            z[ids] += (offsets[:,0]*up.x+offsets[:,1]*up.y+offsets[:,2]*up.z+pose.heads[name].z)*weights
        return float(z.min())


def shift_height(pose, dz):
    v = V((0,0,dz))
    for name in pose.heads:
        pose.heads[name] = pose.heads[name] + v
    location, rotation, scale = pose.values["Root"]
    pose.values["Root"] = (location + pose.bones["Root"].matrix_local.to_quaternion().inverted() @ v, rotation, scale)


def ground_roll(pose, body, cloth):
    """Le corps touche par sa surface réelle. Les trois articulations du drap plient au sol."""
    shift_height(pose, .0015-body.minimum(pose))
    if not cloth or cloth.minimum(pose) >= .001:
        return
    keys = [f"{joint}.{side}" for side,_ in SIDES for joint in ("CapeTop","CapeMid","CapeHem")]
    original = {key:pose.global_rot[key].copy() for key in keys}
    # Les coutures restent sur le thorax. Le tissu a une épaisseur et ses
    # sommets latéraux peuvent atteindre le sol avant l'axe de l'articulation.
    def pose_at(margin):
        for key in keys:
            bone = pose.bones[key]
            start = pose.head(key)
            delta = original[key] @ (bone.tail_local-bone.head_local)
            elevation = max(delta.z, min(bone.length*.995, margin-start.z))
            if elevation > delta.z+1e-7:
                horizontal = V((delta.x,delta.y,0))
                if horizontal.length < 1e-6:
                    horizontal = V((0,1,0))
                length = math.sqrt(max(0.,bone.length**2-elevation**2))
                corrected = horizontal.normalized()*length+V((0,0,elevation))
                rotation = delta.rotation_difference(corrected) @ original[key]
            else:
                rotation = original[key]
            pose.set(key, rotation)
        return cloth.minimum(pose)
    lo,hi = 0.,.35
    if pose_at(lo) >= .001:
        return
    if pose_at(hi) >= .001:
        for _ in range(10):
            mid = (lo+hi)/2
            if pose_at(mid) < .001:
                lo = mid
            else:
                hi = mid
        pose_at(hi)


def make_actions(rig):
    data=source_frames()
    bpy.context.scene.render.fps=FPS
    bpy.context.scene.render.fps_base=1
    rig.animation_data_create()
    actions={}
    base=data["takes"]["idle"]["frames"][0]["fabric"]
    meshes = [obj for obj in rig.children if obj.type=="MESH" and not obj.get("carmine_accessory")]
    cape = [obj for obj in meshes if obj.name.startswith(("Carmine_Cape","Carmine_Ourlet_et_broderie"))]
    body_floor = SkinFloor(rig,[obj for obj in meshes if obj not in cape]) if meshes else None
    cape_floor = SkinFloor(rig,cape) if cape else None
    for name,take in data["takes"].items():
        frames=[]
        launch=None
        for s in take["frames"]:
            pose=sample_pose(rig,s,name,data["scale"],base)
            if name=="roll" and body_floor:
                ground_roll(pose,body_floor,cape_floor)
            if name=="bow":
                if abs(s["t"]-.83)<1e-7:
                    launch=(pose.heads["Arrow"].copy(),pose.global_rot["Arrow"].copy())
                elif launch and s["t"]>.83:
                    position,rotation=launch
                    since=s["t"]-.83
                    position=position+rotation@V((0,-1,0))*(350*data["scale"]*min(.16,since))
                    pose.set("Arrow",rotation,position,scale=1 if since<.16-1e-8 else .00001)
            frames.append((s["t"]*FPS,pose))
        if name in ("idle","walk","run"):
            # Fin du cycle : même pose du corps, translation physique conservée.
            for bone,channels in frames[0][1].values.items():
                if bone!="Root":frames[-1][1].values[bone]=channels
        actions[name]=action=write_action(rig,name,frames,take["duration"])
        track=rig.animation_data.nla_tracks.new()
        track.name=name
        track.strips.new(name,0,action)
        track.mute=True
    rig.animation_data.action=actions["idle"]
    bpy.context.scene.frame_start=0
    bpy.context.scene.frame_end=round(KEYS["idle"]*FPS)
    bpy.context.scene.frame_set(0)
    return actions


def verify_rig(rig, actions):
    """Évalue les actions réellement écrites, avec les transformations finales de Blender."""
    def check(condition, message):
        if not condition:
            raise ValueError(message)

    check(set(KEYS) == set(actions), "Jeu d'actions incomplet")
    check(len(rig.data.bones) == 64, "Armature incomplète")
    for name, action in actions.items():
        check(abs(action.frame_range[1]/FPS-KEYS[name]) < .0001, f"Durée incorrecte : {name}")
    scene = bpy.context.scene
    prior = rig.animation_data.action, scene.frame_current, scene.frame_subframe
    def select(name, t):
        rig.animation_data.action = actions[name]
        frame = t*FPS
        scene.frame_set(math.floor(frame), subframe=frame-math.floor(frame))

    bones = rig.pose.bones
    report = {"bones":len(bones),"durations":dict(KEYS)}
    try:
        loop_error = 0.
        for name in ("idle","walk","run"):
            select(name,0)
            first = {b.name:(b.head-bones["Root"].head,b.tail-bones["Root"].head) for b in bones}
            select(name,KEYS[name])
            for b in bones:
                for point, start in zip((b.head,b.tail),first[b.name]):
                    loop_error=max(loop_error,(point-bones["Root"].head-start).length)
        check(loop_error<.0001, "La boucle des poses et des accessoires ne ferme pas")
        report["boucles_erreur_m"] = round(loop_error,7)
        select("bow",.83)
        nock = bones["BowString"].head.copy()
        pinch = max((nock-bones[f+"3.R"].tail).length for f in ("Thumb","Index"))
        bow_gap = (nock-bones["Arrow"].head).length
        draw = (nock-bones["Bow"].head).length
        check(pinch < .006 and bow_gap < .0001 and .55 < draw < .58, "Corde, flèche et doigts au lâcher")
        select("bow",.93)
        flight = (bones["Arrow"].head-nock).length
        check(1.04<flight<1.07, "Avance de la flèche à 100 ms")
        report.update(pince_m=round(pinch,4),encoche_m=round(bow_gap,6),allonge_m=round(draw,3),vol_100ms_m=round(flight,3))
        select("sword",.60)
        sword = bones["Sword"]
        axis = (sword.tail-sword.head).normalized()
        radius = max(((bones[f+"3.R"].tail-sword.head).cross(axis)).length for f in FINGERS)
        check(radius < .015, "Les doigts quittent la poignée d'épée")
        levels=[(bones[f+"3.R"].tail-sword.head).dot(axis) for f in FINGERS[1:]]
        steps=[a-b for a,b in zip(levels,levels[1:])]
        check(min(steps)>.021 and max(steps)<.027, "Les quatre doigts se superposent sur le cuir")
        report["etagement_doigts_m"] = [round(gap,3) for gap in steps]
        report["rayon_prise_epee_m"] = round(radius,4)
        select("roll",0)
        start = bones["Root"].head.copy()
        select("roll",KEYS["roll"])
        distance = (bones["Root"].head-start).xy.length
        check(1.31 < distance < 1.34, "Distance de roulade")
        report["roulade_m"] = round(distance,3)
        # Vérification indépendante sur le maillage évalué et ses poids Blender.
        meshes=[obj for obj in rig.children if obj.type=="MESH" and not obj.get("carmine_accessory")]
        if meshes:
            import numpy as np
            dep=bpy.context.evaluated_depsgraph_get()
            buffers={obj:np.empty(len(obj.data.vertices)*3,np.float32) for obj in meshes}
            floor=[]
            for frame in range(59):
                select("roll",frame/FPS)
                for obj,buffer in buffers.items():
                    obj.evaluated_get(dep).data.vertices.foreach_get("co",buffer)
                floor.append(min(float(buffer[2::3].min()) for buffer in buffers.values()))
            check(min(floor)>-.002 and max(floor)<.005,"Le volume habillé perd le sol de la roulade")
            report["sol_roulade_m"]=[round(min(floor),4),round(max(floor),4)]
        for t in (.16,.42):
            select("run",t)
            fall = bones["CapeTop.L"].head.z-bones["CapeHem.L"].tail.z
            check(fall > .29, "Ourlet de course remonté sur les épaules")
        select("cape",6.16)
        start = bones["CapeHem.L"].tail-bones["Root"].head
        select("cape",6.50)
        settling = (bones["CapeHem.L"].tail-bones["Root"].head-start).length
        check(settling>.07, "Le pan ne retombe pas après le freinage")
        report["ourlet_au_freinage_m"] = round(settling,3)
    finally:
        rig.animation_data.action=prior[0]
        scene.frame_set(prior[1],subframe=prior[2])
    return report
