"""Anatomie de Carmine. Z vers le haut, regard -Y, unités en mètres.

Sources des données CC0 dans anatomie/SOURCES.md. Le corps de confection
reste disponible sans Blender via reference_surface(). build(api) n'exporte
que la peau extérieure au costume et ses garnitures.
"""
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
import json
import math
import re
import zipfile

DATA = Path(__file__).resolve().with_name("anatomie")
DIGITS = ("Thumb", "Index", "Middle", "Ring", "Pinky")


def sub(a, b):
    return tuple(u-v for u, v in zip(a, b))


def dot(a, b):
    return sum(u*v for u, v in zip(a, b))


def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


def unit(v):
    length = math.sqrt(dot(v, v))
    return tuple(k/length for k in v)


def frame(along, across):
    a = unit(along)
    ortho = unit(sub(across, [d*dot(across, a) for d in a]))
    return (a, ortho, cross(a, ortho))


def map_segment(start, end, new_start, new_end, across, new_across):
    """Transforme par rotation et changement de longueur le long de l'os."""
    s, d = sub(end, start), sub(new_end, new_start)
    old, new = frame(s, across), frame(d, new_across)
    length = math.sqrt(dot(d,d)/dot(s,s))

    def place(p):
        rel = sub(p, start)
        coord = [dot(axis, rel) for axis in old]
        coord[0] *= length
        return tuple(new_start[i]+sum(coord[j]*new[j][i] for j in range(3)) for i in range(3))
    return place


def obj(text):
    vertices, uv, groups = [], [], defaultdict(list)
    group = "mesh"
    for line in text.splitlines():
        w = line.split()
        if not w:
            continue
        if w[0] == "v":
            vertices.append(tuple(map(float,w[1:4])))
        elif w[0] == "vt":
            uv.append(tuple(map(float,w[1:3])))
        elif w[0] == "g":
            group = w[1]
        elif w[0] == "f":
            groups[group].append(tuple(tuple(int(z)-1 if z else -1 for z in v.split("/")) for v in w[1:]))
    return vertices, uv, groups


def stature(z):
    levels = [(0,0),(.0719,.09),(.504,.51),(.9274,.92),(1.3907,1.44),
              (1.4949,1.496),(1.5907,1.591),(1.737,1.737)]
    for (lo, small),(hi,tall) in zip(levels,levels[1:]):
        if z <= hi:
            return small+(tall-small)*(z-lo)/(hi-lo)
    return z


def torso(p):
    x,y,z = p
    # Les clavicules sont un peu plus larges sous les deux manches.
    widen = 1+.075*math.exp(-((z-1.386)/.095)**2)
    return (x*widen,y+.023,stature(z))


def mapped_bone(bone):
    side = bone[-2:] if bone.endswith((".L",".R")) else ""
    prefix = bone[:-2] if side else bone
    finger = re.fullmatch(r"finger([1-5])-([1-3])",prefix)
    if finger:
        return DIGITS[int(finger[1])-1]+finger[2]+side
    for start, name in (("metacarpal","Hand"),("wrist","Hand"),("lowerarm","Forearm"),
                        ("upperarm","UpperArm"),("lowerleg","Shin"),("upperleg","Thigh"),
                        ("foot","Foot"),("toe","Foot"),("clavicle","Chest"),("shoulder","Chest")):
        if prefix.startswith(start):
            return name+(side if name!="Chest" else "")
    if prefix.startswith("neck"):
        return "Neck"
    if prefix.startswith(("spine","breast","pelvis","root")):
        return "Chest"
    return "Head"


@lru_cache(maxsize=1)
def human():
    with zipfile.ZipFile(DATA / "hm08-source.zip") as arch:
        raw, uv, groups = obj(arch.read("base.obj").decode())
        for line in arch.read("caucasian-male-young.target").decode().splitlines():
            w=line.split()
            if w and w[0].isdigit():
                i=int(w[0]); raw[i]=tuple(v+float(d) for v,d in zip(raw[i],w[1:]))
        weights=json.loads(arch.read("default_weights.mhw"))["weights"]
    body=groups["body"]
    ids={c[0] for f in body for c in f}
    floor=min(raw[i][1] for i in ids)
    scale=1.737/(max(raw[i][1] for i in ids)-floor)
    def metric(p):
        return p[0]*scale,-p[2]*scale,(p[1]-floor)*scale
    points=list(map(metric,raw))
    joints={}
    for group, faces in groups.items():
        if group.startswith("joint-"):
            j={c[0] for f in faces for c in f}
            joints[group[6:]]=tuple(sum(points[i][k] for i in j)/len(j) for k in range(3))
    transforms={}
    guides={}
    for side, sign in (("L",1),("R",-1)):
        key=side.lower()+"-"
        arm, elbow, hand=[joints[key+joint] for joint in ("shoulder","elbow","hand")]
        hip,knee,foot=[joints[key+joint] for joint in ("upper-leg","knee","ankle")]
        new_arm=(sign*.208,0,1.44);new_elbow=(sign*.38,.008,1.22);new_hand=(sign*.49,-.017,1.02)
        new_hip=(sign*.093,0,.92);new_knee=(sign*.10,-.021,.51);new_foot=(sign*.10,0,.09)
        for name,a,b,c,d in (("UpperArm",arm,elbow,new_arm,new_elbow),("Forearm",elbow,hand,new_elbow,new_hand),
                             ("Thigh",hip,knee,new_hip,new_knee),("Shin",knee,foot,new_knee,new_foot)):
            transforms[name+"."+side]=map_segment(a,b,c,d,(0,1,0),(0,1,0))
        offset=sub(new_foot,foot)
        transforms["Foot."+side]=lambda p,offset=offset:tuple(a+b for a,b in zip(p,offset))
        mcp=joints[key+"finger-3-1"]
        across=sub(joints[key+"finger-5-1"],joints[key+"finger-2-1"])
        length=math.dist(hand,mcp)
        along=unit((sign*.46,-.12,-.87))
        palm=map_segment(hand,mcp,new_hand,tuple(x+length*d for x,d in zip(new_hand,along)),across,(sign*.08,1,-.06))
        transforms["Hand."+side]=palm
        for f,name in enumerate(DIGITS,1):
            guides[name+"."+side]=[palm(joints[f"{key}finger-{f}-{j}"]) for j in range(1,5)]
            for j in range(1,4):
                transforms[name+str(j)+"."+side]=palm
    mapped=[defaultdict(float) for _ in range(len(raw))]
    for name, entries in weights.items():
        target=mapped_bone(name)
        for idx,weight in entries:
            if idx in ids:
                mapped[idx][target]+=weight
    deformed=[]
    for i in range(max(ids)+1):
        total=sum(mapped[i].values())
        p=points[i]; xyz=[0,0,0]
        if total:
            for bone,w in mapped[i].items():
                moved=transforms.get(bone,torso)(p)
                for k in range(3):
                    xyz[k]+=moved[k]*w/total
            deformed.append(tuple(xyz))
        else:
            deformed.append(torso(p))
    return raw, metric, uv, body, deformed, mapped, guides


def reference_surface():
    """Corps complet et nu pour les vêtements, même morphologie que la peau."""
    _,_,_,faces,points,_,_=human()
    return points,[tuple(v[0] for v in face) for face in faces]


def finger_guides():
    """Thumb.L, Index.L… Pinky.R → [racine, phalange 2, phalange 3, bout]."""
    return human()[-1]


def fitted_proxy(label):
    """Un sommet du rajout se projette sur un triangle de la tête morphée."""
    raw, metric, *_=human()
    with zipfile.ZipFile(DATA/"hm08-source.zip") as arch:
        _,uv,groups=obj(arch.read(label+".obj").decode())
        attachment=arch.read(label+".mhclo").decode().splitlines()
    scales=[1,1,1]; rows=[]; reading=False
    for line in attachment:
        parts=line.strip().split()
        if not parts or parts[0].startswith("#"):
            continue
        if parts[0] in ("x_scale","y_scale","z_scale"):
            k="xyz".index(parts[0][0]);a,b=map(int,parts[1:3])
            scales[k]=abs(raw[a][k]-raw[b][k])/float(parts[3])
        elif parts[0]=="verts":
            reading=True
        elif not parts[0].isdigit():
            reading=False
        elif reading:
            if len(parts)==1:
                p=raw[int(parts[0])]
            else:
                ids=list(map(int,parts[:3]));weights=list(map(float,parts[3:6]));offset=list(map(float,parts[6:9]))
                p=tuple(sum(raw[i][k]*w for i,w in zip(ids,weights))+scales[k]*offset[k] for k in range(3))
            rows.append(torso(metric(p)))
    return rows,uv,[face for g in groups.values() for face in g]


def material(name, texture, roughness, cutoff=None, normal=None, specular=.35):
    import bpy
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    shader=nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value=roughness
    shader.inputs["Specular IOR Level"].default_value=specular

    def image_node(path, space):
        image=bpy.data.images.load(str(DATA/path),check_existing=True)
        image.colorspace_settings.name=space
        image.pack()
        node=nodes.new("ShaderNodeTexImage")
        node.image=image
        node.extension="EXTEND"
        return node

    diffuse=image_node(texture,"sRGB")
    links.new(diffuse.outputs["Color"],shader.inputs["Base Color"])
    if cutoff is not None:
        mat.surface_render_method='DITHERED'
        alpha=diffuse.outputs["Alpha"]
        if cutoff!="blend":
            gate=nodes.new("ShaderNodeMath")
            gate.operation="GREATER_THAN"
            gate.inputs[1].default_value=cutoff
            links.new(alpha,gate.inputs[0])
            alpha=gate.outputs[0]
        links.new(alpha,shader.inputs["Alpha"])
    if normal:
        relief=image_node(normal,"Non-Color")
        normal_map=nodes.new("ShaderNodeNormalMap")
        normal_map.inputs["Strength"].default_value=.38
        links.new(relief.outputs["Color"],normal_map.inputs["Color"])
        links.new(normal_map.outputs["Normal"],shader.inputs["Normal"])
    return mat


def surface(name, coords, texcoords, faces, mat):
    """Conserve les coutures UV aux coins des quads et retire les points cachés."""
    import bpy
    ids=sorted({corner[0] for f in faces for corner in f})
    local={old:new for new,old in enumerate(ids)}
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([coords[i] for i in ids],[],[[local[q[0]] for q in f] for f in faces])
    mesh.update()
    uv=mesh.uv_layers.new(name="UVMap")
    for poly,face in zip(mesh.polygons,faces):
        poly.use_smooth=True
        for loop,corner in zip(poly.loop_indices,face):
            uv.data[loop].uv=texcoords[corner[1]]
    obj_=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj_)
    mesh.materials.append(mat)
    return obj_,ids


def visible_skin(p):
    x,y,z=p
    # Les clavicules et le sternum restent continus jusque sous la pointe du V.
    if z>1.305 and abs(x)<.107+.055*min(1,max(0,(z-1.31)/.14)):
        return True
    # Couper les deux avant-bras en amont de la lèvre des brassards.
    return abs(x)>.40 and z<1.091 and (abs(x)-.49)*.48+(1.02-z)*.85>-.052


def sculpt_hair(p,zmax):
    x,y,z=p
    # Élever le volume supérieur vers la raie et rabattre la mèche frontale
    # vers la droite de Carmine. Les racines aux tempes restent ancrées.
    t=min(1,max(0,(z-1.60)/(zmax-1.60)))
    fore=min(1,max(0,(-y-.024)/.092))
    fringe=math.exp(-((x+.023)/.039)**2)*fore**3*math.exp(-((z-1.67)/.044)**2)
    displaced=z+(1.76-zmax)*t-.012*fringe
    return (x-.008*t*fore,y-.003*t*fore-.003*fringe,displaced)


def build(api):
    """Peau, paupières, iris, sourcils et coiffure attachés au même squelette."""
    _,_,uv,faces,points,weights,_=human()
    revealed=[f for f in faces if any(visible_skin(points[v[0]]) for v in f)]
    skin,ids=surface("Peau · visage, encolure et mains",points,uv,revealed,
                     material("Peau · ocre rosé","peau.jpg",.53))
    limited=[]
    for i in ids:
        strongest=sorted(weights[i].items(),key=lambda pair:-pair[1])[:4]
        total=sum(w for _,w in strongest)
        limited.append({bone:w/total for bone,w in strongest} if total else {"Head":1})
    api.weight(skin,limited)

    eyes=material("Iris · noisette","iris.jpg",.24)
    brows=material("Sourcils · brun chaud","sourcils.png",.76,"blend")
    lashes=material("Cils · brun fumé","cils.png",.78,"blend",specular=.11)
    haircut=material("Cheveux · châtain sombre","cheveux.png",.67,.37,"meches-normales.png",.085)
    for group,name,mat in (("high-poly","Yeux · cornées et iris",eyes),
                           ("eyebrow001","Sourcils · implantation",brows),
                           ("eyelashes01","Cils · paupières",lashes),
                           ("short02","Cheveux · raie et mèches rabattues",haircut)):
        coords,uv,faces=fitted_proxy(group)
        if group=="eyebrow001":
            # L'épaisseur des follicules maintient le poil devant le derme
            # lorsque la tête tourne sur le haut du cou.
            coords=[(x*1.0018,y-.00072,z+.00030) for x,y,z in coords]
        if group=="eyelashes01":
            # La longueur des cils supérieurs et inférieurs se resserre au ras des paupières.
            y0=-.109; z0=1.630
            coords=[(x,y0+.966*(y-y0),z0+.958*(z-z0)) for x,y,z in coords]
        if group=="high-poly":
            # La coque externe se trouve sur l'îlot transparent de l'atlas HM08.
            # Le vernis PBR de l'iris la remplace sans superposition transparente.
            faces=[f for f in faces if not all(uv[v[1]][0]>.84 and uv[v[1]][1]<.16 for v in f)]
        if group=="short02":
            top=max(z for x,y,z in coords)
            coords=[sculpt_hair(p,top) for p in coords]
        accessory,_=surface(name,coords,uv,faces,mat)
        api.bind(accessory,"Head")
        if group=="short02":
            combed_locks(api,accessory,skin)


def combed_locks(api,cap,skin):
    """Plaquer les mèches issues de la raie sur les volumes du crâne et des tempes."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    def tree(ob):
        return BVHTree.FromPolygons([v.co for v in ob.data.vertices],
                                    [list(p.vertices) for p in ob.data.polygons])
    hair=tree(cap)
    flesh=tree(skin)
    center=Vector((0,-.027,1.632))
    vertices=[]; uvs=[]; quads=[]

    def project(direction):
        d=direction.normalized()
        start=center+d*.33
        for hull in (hair,flesh):
            hit=hull.ray_cast(start,-d,.302)
            if hit[0] is not None:
                return hit[0]
        return center+d*.1

    def direction_at(phi,theta):
        return Vector((.094*math.sin(theta)*math.sin(phi),
                       -.118*math.sin(theta)*math.cos(phi),.123*math.cos(theta)))

    def rim(phi):
        # Suivre le vrai bord de la coiffure autour du pavillon. La peau de
        # l’oreille reste en dehors de la nappe peignée.
        pitch=.53
        while pitch<2.26:
            ray=direction_at(phi,pitch).normalized()
            hit=hair.ray_cast(center+ray*.33,-ray,.273)
            if hit[0] is None:
                break
            pitch+=.026
        return pitch-.038

    across,along=72,16
    for side in (-1,1):
        rims=[rim(side*math.pi*i/across) for i in range(across+1)]
        for j in range(along+1):
            t=j/along; q=1-t
            for i in range(across+1):
                u=i/across
                arch=math.sin(math.pi*u)
                root=Vector((.029+.004*math.sin(7*u)+.004*arch,-.106+.171*u,1.731+.015*arch))
                phi=side*math.pi*u
                fringe=.042*math.cos(u*math.pi*9+.58)*max(0,1-u*4)**2
                browline=1.195+.75*math.sin(math.pi*u*.5)+fringe
                theta=min(rims[i]-.012,browline)
                end=center+direction_at(phi,theta)
                bend1=root+Vector((side*(.034 if side<0 else .016)*arch,-.018*arch,.025))
                bend2=end+Vector((-side*.018*arch,-.011*arch,.025))
                guide=root*q**3+bend1*3*q*q*t+bend2*3*q*t*t+end*t**3
                ray=(guide-center).normalized()
                p=project(ray)
                # Même onde sur le relief et la texture : une mèche se divise en
                # fibres sans tracer un bord opaque par-dessus sa voisine.
                wave=21*u+.66*math.sin(16*u+2.6*t)+.32*math.sin(29*u-2.1*t)+.42*math.sin(9*u-3.4*t)
                rib=(.5+.5*math.cos(2*math.pi*wave))**1.5
                ease=math.sin(math.pi*t)**.52
                volume=.00075+.0015*ease*arch+.00059*rib*ease*(.71+.29*math.cos(u*17-3*t))
                vertices.append(tuple(p+ray*volume))
                uvs.append((u,t))
                now=len(vertices)-1
                if j and i:
                    quad=(now-across-2,now-across-1,now,now-1)
                    if side==1:
                        quad=tuple(reversed(quad))
                    quads.append(tuple((v,v) for v in quad))
    mat=material("Mèches · fibres de châtain","fibre.png",.65,.36,specular=.10)
    obj_,_=surface("Cheveux · raie, vagues et pointes",vertices,uvs,quads,mat)
    api.bind(obj_,"Head")
