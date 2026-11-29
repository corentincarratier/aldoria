"""Patrons de Carmine. Unités en mètres, avant -Y, côté gauche +X.

Les panneaux partagent les mêmes repères UV que leurs garnitures. Les textures
de matière sont fabriquées ici puis empaquetées dans le .blend et le GLB.
"""
import math
import tempfile
import zlib
import struct
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

PI = math.pi
TAU = math.tau
SIN, COS = math.sin, math.cos
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def clamp(t):
    return min(1., max(0., t))


def smooth(t):
    t = clamp(t)
    return t*t*(3.-2.*t)


def blend(a, b, t):
    return a*(1.-t) + b*t


def palette():
    return {
        'lin': ('Lin écru', 'ddd0b1', 'linen', .83, 0),
        'ivoire': ('Revers ivoire', 'eadcbd', 'linen', .81, 0),
        'galon': ('Passepoil de lin', 'b6a07a', 'linen', .78, 0),
        'braies': ('Drap de serge', '4e4a52', 'wool', .93, 0),
        'carmin': ('Laine carmin', '973749', 'wool', .90, 0),
        'doublure': ('Revers grenat', '662737', 'wool', .89, 0),
        'broderie': ('Soie vieil or', 'd8aa65', 'linen', .58, .10),
        'cuir': ('Cuir de noyer', '70503e', 'leather', .65, 0),
        'cuirClair': ('Cuir fauve', '926444', 'leather', .62, 0),
        'semelle': ('Tranche cirée', '493939', 'leather', .70, 0),
        'laiton': ('Laiton martelé', 'b98a50', 'metal', .39, .63),
        'bronze': ('Bronze patiné', '856039', 'metal', .50, .55),
        'tranche': ('Arête polie', 'ddba79', 'metal', .32, .70),
        'acier': ('Acier bleui', '9aabb1', 'metal', .30, .76),
        'acierClair': ('Biseau de lame', 'c9d3d1', 'metal', .25, .80),
        'bois': ('If huilé', '936b49', 'wood', .50, 0),
        'aubier': ('Aubier blond', 'c59463', 'wood', .50, 0),
        'corde': ('Chanvre ciré', 'd4c19b', 'linen', .72, 0),
    }


def png(path, rgb):
    h,w,_ = rgb.shape
    def chunk(tag, data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
    raw = b''.join(b'\x00'+row.tobytes() for row in rgb)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',w,h,8,2,0,0,0))+
                     chunk(b'IDAT',zlib.compress(raw,8))+chunk(b'IEND',b''))


def materials():
    size = 192
    yy,xx = np.mgrid[:size,:size]*TAU/size
    rng = np.random.default_rng(1406)
    grain = rng.uniform(-1,1,(size,size))
    cloudy = .51*np.sin(xx*2+np.sin(yy*3))+.30*np.cos(yy*5+np.cos(xx*2))+.19*np.sin(xx*9-yy*3)
    warp = np.cos(24*xx+.32*np.sin(3*yy))
    weft = np.cos(24*yy+.35*np.sin(4*xx))
    heights = {
        'linen': .48*warp+.38*weft+.25*warp*weft*np.cos(12*(xx+yy))+.15*grain,
        'wool': .45*np.cos(23*xx+24*yy+.4*cloudy)+.34*np.cos(28*yy)+.23*grain,
        'leather': .65*np.tanh(1.9*grain)+.25*np.cos(12*xx+4*np.sin(8*yy))+.15*cloudy,
        'wood': .65*np.cos(9*xx+1.5*np.sin(2*yy)+.3*np.cos(yy))+.22*cloudy+.1*grain,
        'metal': .32*grain+.22*cloudy+.36*np.cos(44*xx+2*np.sin(yy)),
    }
    library = {}
    with tempfile.TemporaryDirectory(prefix='carmine-matieres-') as directory:
        def packed(name, pixels, noncolor=False):
            path=Path(directory)/(name+'.png')
            png(path,np.round(np.clip(pixels,0,1)*255).astype('uint8'))
            image=bpy.data.images.load(str(path));image.name=name
            if noncolor:image.colorspace_settings.name='Non-Color'
            image.pack()
            return image
        normals={}
        for family,h in heights.items():
            dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.30
            dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.30
            n=np.stack((-dx,dy,np.ones_like(dx)),axis=-1)
            n/=np.linalg.norm(n,axis=-1,keepdims=True)
            normals[family]=packed('Carmine_Normal_'+family,.5+.5*n,True)
        for key,(name,hexcolor,family,rough,metal) in palette().items():
            rgb=np.array([int(hexcolor[i:i+2],16)/255 for i in [0,2,4]])
            amplitude=.057 if family!='metal' else .021
            ink=(1+amplitude*heights[family]+(.025 if family!='metal' else .009)*cloudy)
            tex=packed('Carmine_'+key,rgb[None,None,:]*ink[:,:,None])
            mat=bpy.data.materials.new(name);mat.use_nodes=True
            mat.diffuse_color=(*rgb,1);mat.roughness=rough;mat.metallic=metal
            nodes=mat.node_tree.nodes;links=mat.node_tree.links
            bs=nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
            if family in ('wool','linen'):bs.inputs['Sheen Weight'].default_value=.20 if family=='wool' else .09
            base=nodes.new('ShaderNodeTexImage');base.image=tex;base.location=(-520,180)
            normal=nodes.new('ShaderNodeTexImage');normal.image=normals[family];normal.location=(-520,-140)
            bump=nodes.new('ShaderNodeNormalMap');bump.inputs['Strength'].default_value=.36 if family!='metal' else .15;bump.location=(-220,-100)
            links.new(base.outputs['Color'],bs.inputs['Base Color']);links.new(normal.outputs['Color'],bump.inputs['Color']);links.new(bump.outputs['Normal'],bs.inputs['Normal'])
            library[key]=mat
    return library


def blend_weights(a,b,t):
    t=clamp(t)
    return {k:v for k,v in ((a,1-t),(b,t)) if v>.000001}


def torso_weights(p):
    z=p.z
    if z<1.19:return blend_weights('Hips','Spine',smooth((z-.965)/.22))
    return blend_weights('Spine','Chest',smooth((z-1.19)/.16))


class Part:
    """Des pièces d'un même patron dans un seul objet exportable."""
    def __init__(self, name, weights):
        self.name=name;self.weights=weights
        self.verts=[];self.groups=[];self.faces=[];self.uv=[];self.surfaces=[];self.smooth=[]
    def vertex(self,p,w=None):
        p=Vector(p);self.verts.append(tuple(p));w=self.weights if w is None else w
        self.groups.append(w(p) if callable(w) else {w:1.} if isinstance(w,str) else w)
        return len(self.verts)-1
    def face(self,ids,mat,uv=None,smooth_face=True):
        self.faces.append(ids);self.surfaces.append(mat);self.smooth.append(smooth_face)
        if uv is None:
            a,b,c=(Vector(self.verts[i]) for i in ids[:3])
            norm=(b-a).cross(c-a)
            skip=max(range(3),key=lambda k:abs(norm[k]))
            ax=[k for k in range(3) if k!=skip]
            uv=[(self.verts[i][ax[0]]*8,self.verts[i][ax[1]]*8) for i in ids]
        self.uv.append(uv)
    def grid(self,rows,mat,closed=False,w=None,repeat=(3.,5.),reverse=False,smooth_face=True):
        """Une grille (axe longitudinal, axe transversal) avec couture UV unique."""
        inds=[[self.vertex(p,w(j,i,p) if w else None) for i,p in enumerate(row)] for j,row in enumerate(rows)]
        nr,nc=len(rows)-1,len(rows[0]);nf=nc if closed else nc-1
        for j in range(nr):
            for i in range(nf):
                k=(i+1)%nc
                ids=[inds[j][i],inds[j][k],inds[j+1][k],inds[j+1][i]]
                uv=[(i/nf*repeat[0],j/nr*repeat[1]),((i+1)/nf*repeat[0],j/nr*repeat[1]),((i+1)/nf*repeat[0],(j+1)/nr*repeat[1]),(i/nf*repeat[0],(j+1)/nr*repeat[1])]
                self.face(ids[::-1] if reverse else ids,mat(j,i) if callable(mat) else mat,uv[::-1] if reverse else uv,smooth_face)
        return inds
    def tube(self,path,radius,mat,sides=7,weights=None,loop=False):
        path=[Vector(p) for p in path];n=len(path);rows=[];previous=None
        for i,p in enumerate(path):
            a=path[(i-1)%n] if i or loop else p
            b=path[(i+1)%n] if i<n-1 or loop else p
            direction=(b-a).normalized();basis=previous or (X if abs(direction.x)<.80 else Y)
            u=(basis-direction*direction.dot(basis)).normalized();v=direction.cross(u);previous=u
            rad=radius[i] if isinstance(radius,list) else radius
            rows.append([p+rad*(u*COS(TAU*k/sides)+v*SIN(TAU*k/sides)) for k in range(sides)])
        if loop:rows.append(rows[0])
        self.grid(rows,mat,True,(lambda j,i,p: weights[j%n]) if weights else None,repeat=(1,max(1,n/3)))
    def ellipsoid(self,center,axes,mat,lat=7,lon=14):
        origin=Vector(center);a,b,c=[Vector(x) for x in axes]
        rings=[]
        for j in range(lat+1):
            v=-PI/2+PI*(.001+.998*j/lat)
            rings.append([origin+a*(COS(v)*COS(TAU*i/lon))+b*(COS(v)*SIN(TAU*i/lon))+c*SIN(v) for i in range(lon)])
        self.grid(rings,mat,True)
    def emit(self,api,lib,role=None):
        if not self.faces:return None
        mesh=bpy.data.meshes.new(self.name+' · patron');mesh.from_pydata(self.verts,[],self.faces);mesh.update()
        obj=bpy.data.objects.new(self.name,mesh);bpy.context.collection.objects.link(obj)
        keys=list(dict.fromkeys(self.surfaces))
        for key in keys:mesh.materials.append(lib[key])
        uv=mesh.uv_layers.new(name='Patron')
        for poly,mat,coords,smooth_face in zip(mesh.polygons,self.surfaces,self.uv,self.smooth):
            poly.material_index=keys.index(mat);poly.use_smooth=smooth_face
            for li,coord in zip(poly.loop_indices,coords):uv.data[li].uv=coord
        if role:obj['carmine_accessory']=role
        if all(w==self.groups[0] for w in self.groups) and len(self.groups[0])==1:
            api.bind(obj,next(iter(self.groups[0])))
        else:api.weight(obj,self.groups)
        return obj


class Pattern:
    def __init__(self,api):
        self.parts=[];self.api=api
        import anatomie
        verts,faces=anatomie.reference_surface()
        self.skin=BVHTree.FromPolygons(verts,faces)
        self.vertices=[Vector(p) for p in verts];self.triangles=faces
        self.normals=[Vector((0,0,0)) for p in verts]
        for face in faces:
            normal=(self.vertices[face[1]]-self.vertices[face[0]]).cross(self.vertices[face[2]]-self.vertices[face[0]])
            for i in face:self.normals[i]+=normal
        for n in self.normals:n.normalize()
    def part(self,name,weight):
        part=Part(name,weight);self.parts.append(part);return part
    def radius(self,c,d,fallback):
        if self.skin:
            hit,_,_,length=self.skin.ray_cast(c,d,fallback*1.7+.035)
            if hit is not None and fallback*.43<length<fallback*1.7:return length
        return fallback
    def shell(self,c,d,fallback,extra):
        return c+d*(self.radius(c,d,fallback)+extra)


def polar(a):return Vector((SIN(a),-COS(a),0.))


def ellipse_radius(a,width,depth):
    return 1/math.sqrt((SIN(a)/width)**2+(COS(a)/depth)**2)


def sleeve_basis(sign,axis):
    axis=axis.normalized()
    outside=(sign*X-axis*axis.dot(sign*X)).normalized()
    return outside,axis.cross(outside).normalized()


def outfit(cut):
    def dress_weights(p):
        w=torso_weights(p)
        if p.z<1.035:
            side='.L' if p.x>0 else '.R'
            share=.995*smooth((1.035-p.z)/.085)
            w=blend_weights('Hips','Thigh'+side,share)
        return w
    trousers=[BVHTree.FromPolygons(p.verts,p.faces) for p in cut.parts if p.name.startswith('Carmine_Braies')]
    tunic=cut.part('Carmine_Tunique',dress_weights)
    count=72
    angles=[TAU*i/count for i in range(count)]
    table=[(.707,.232,.150),(.716,.231,.149),(.730,.229,.147),(.762,.222,.142),
           (.812,.212,.139),(.863,.202,.135),(.922,.194,.131),(.964,.180,.13),
           (.990,.167,.118),(1.017,.163,.115),(1.045,.167,.116),(1.060,.184,.137),
           (1.096,.179,.13),(1.15,.175,.13),(1.22,.184,.137),(1.28,.204,.139),
           (1.34,.206,.132),(1.39,.207,.122),(1.43,.212,.105)]
    def section(z,rx,ry,a):
        skirt=clamp((1.01-z)/.29)
        hem=clamp((.89-z)/.18)
        slit=max(0,1-abs(SIN(a))/.11)**1.75*(1 if COS(a)>0 else .45)
        h=z+hem*(.12*slit+.008*COS(3*a+.5)+.006*SIN(7*a))-.011*max(0,-COS(a))*hem
        c=Vector((0,0,h));d=polar(a)
        radius=ellipse_radius(a,rx,ry)
        if z>.915 and z<1.43:
            body_r=cut.radius(c,d,radius)
            allowance=(.009+.009*skirt+.008*max(0,1-abs(1.065-z)/.045))
            radius=blend(radius,max(radius,body_r+allowance),smooth((z-.915)/.06))
        if z<.985:
            # Les deux cuisses forment une enveloppe plus pleine qu'un simple
            # ovale, surtout devant le genou. Les godets restent hors des braies.
            sk=max(0.,min(1.,(.985-z)/.23))
            radius=max(radius,1/((abs(SIN(a))/(rx+.014*sk))**3+
                                 (abs(COS(a))/(ry+.019*sk))**3)**(1/3))
            for probe in trousers:
                for offset in [-.08,0,.08]:
                    ray=polar(a+offset)
                    hit=probe.ray_cast(c+.55*ray,-ray,.90)[0]
                    if hit is not None:radius=max(radius,(hit-c).dot(d)+.019+.006*sk)
        # Godets et fronces suivent des lignes obliques propres au corps du vêtement.
        folds=(.0065*skirt+.0035)*(COS(10*a+.7*SIN(3*a)+2.6*(z-1))+.48*COS(16*a-2.3*z))
        folds+=.004*math.exp(-((z-1.083-.017*SIN(3*a))/.028)**2)*COS(7*a)
        # Poches de lin qui s'évasent vers le baudrier et se résorbent sous
        # les côtes, et plis longs des pans suspendus à la ceinture.
        drape=math.exp(-((z-1.095)/.09)**2)
        folds+=drape*(.006*COS(8*a+4*(z-1.03))+.004*COS(13*a-7*(z-1.10)))
        folds+=.004*skirt*COS(7*a+2.1*skirt)
        return c+d*(radius+folds)
    coarse=table
    table=[]
    for p,q in zip(coarse,coarse[1:]):
        n=max(1,math.ceil((q[0]-p[0])/.027))
        for step in range(n):table.append(tuple(blend(x,y,step/n) for x,y in zip(p,q)))
    table.append(coarse[-1])
    rows=[[section(z,rx,ry,a) for a in angles] for z,rx,ry in table]
    # La gorge avant descend en V, les épaules gardent une pente continue jusqu'à la manche.
    collar=[]
    for a in angles:
        f=max(0,COS(a));x=.084*SIN(a)
        y=-.064*COS(a)-.052*f**6
        z=1.493-.12*f**7-.009*max(0,-COS(a))
        collar.append(Vector((x,y,z)))
    shoulder=rows[-1]
    crown=[]
    for i,a in enumerate(angles):
        p=shoulder[i].lerp(collar[i],.33)
        p.z+=.029*abs(SIN(a))**1.5
        crown.append(p)
    rows.extend([crown,[crown[i].lerp(collar[i],.77) for i in range(count)],collar])
    # Deux pans indépendants du bas de robe, fendus devant et derrière.
    # Chaque couture de recouvrement suit la cuisse de son propre côté.
    waist_row=next(i for i,(z,rx,ry) in enumerate(table) if abs(z-1.045)<.0001)
    for half,side in [(0,'.L'),(1,'.R')]:
        idx=[(half*count//2+i)%count for i in range(count//2+1)]
        lengths=[[r[i] for i in idx] for r in rows[:waist_row+1]]
        def skirt_weights(j,i,p,side=side):
            return blend_weights('Hips','Thigh'+side,.995*smooth((1.035-p.z)/.085))
        tunic.grid(lengths,lambda j,i:'galon' if j==0 else 'lin',w=skirt_weights,repeat=(4,2.6))
    tunic.grid(rows[waist_row:],'lin',True,repeat=(8,3.8))
    tunic.tube(collar,.0038,'ivoire',8,loop=True)
    for j in [1,2]:
        for half,side in [(0,'.L'),(1,'.R')]:
            path=[rows[j][(half*count//2+i)%count] for i in range(count//2+1)]
            tunic.tube(path,.0017,'galon',5,[{'Thigh'+side:1.}]*len(path))
    for i in range(0,count,2):
        p,q=rows[2][i],rows[2][(i+1)%count]
        tunic.tube([p.lerp(q,.1)+polar(angles[i])*.0012,p.lerp(q,.54)+polar(angles[i])*.0012],.0009,'ivoire',5)
    front=BVHTree.FromPolygons(tunic.verts,tunic.faces)
    def chest_face(x,z,front_side=True):
        side=-1 if front_side else 1
        hit=front.ray_cast(Vector((x,side*.6,z)),Vector((0,-side,0)),1.)[0]
        return hit.y if hit is not None else side*(.095+.016*max(0,(1.43-z)/.4))
    collar_lace=cut.part('Carmine_Laçage',torso_weights)
    for sign in [-1,1]:
        edge=[]
        for i in range(13):
            t=i/12;x=sign*(.009+.039*t);z=1.358+.081*t
            edge.append(Vector((x,chest_face(x,z)-.0025,z)))
        collar_lace.tube(edge,.0021,'galon')
    for z,width in [(1.372,.0135),(1.395,.021),(1.418,.03)]:
        p=Vector((-width,chest_face(-width,z)-.005,z))
        q=Vector((width,chest_face(width,z+.007)-.005,z+.007))
        collar_lace.tube([p,p.lerp(q,.5)-.001*Y,q],.0021,'cuirClair')
    # Empiècement enveloppant de l'encolure au deltoïde. Le tissu doit rester
    # au-dessus de la clavicule, y compris sur l'épaule sans métal.
    for sign,side in [(1,'.L'),(-1,'.R')]:
        def shoulder_weights(p,side=side):
            return blend_weights('Chest','UpperArm'+side,smooth((abs(p.x)-.105)/.155))
        yoke=cut.part('Carmine_Empiècement'+side,shoulder_weights)
        source={}
        def inner(p):
            return .071+.073*smooth((1.475-p.z)/.16)*smooth(abs(p.y)/.070)
        inside=[lambda p:sign*p.x-inner(p),lambda p:.324-sign*p.x,
                lambda p:p.z-1.278,lambda p:1.525-p.z]
        def clip(poly,test):
            result=[]
            for (previous,np),(current,nc) in zip(poly[-1:]+poly[:-1],poly):
                a,b=test(previous),test(current)
                if (a>=0)!=(b>=0):
                    t=a/(a-b)
                    result.append((previous.lerp(current,t),np.lerp(nc,t).normalized()))
                if b>=0:result.append((current,nc))
            return result
        for face in cut.triangles:
            poly=[(cut.vertices[i],cut.normals[i]) for i in face]
            if any(max(test(p) for p,n in poly)<0 for test in inside):continue
            for test in inside:
                if not poly:break
                poly=clip(poly,test)
            if len(poly)<3:continue
            ids=[]
            for p,n in poly:
                key=tuple(round(v,6) for v in p)
                if key not in source:
                    border=smooth((abs(p.x)-inner(p))/.027)
                    allowance=.005+.010*smooth((abs(p.x)-.10)/.15)
                    allowance+=.0027*COS(p.y*58+p.z*20)*smooth((abs(p.x)-.13)/.13)
                    pt=p+n*allowance
                    if abs(p.y)>.036 and border<1:
                        sy=-1 if p.y<0 else 1
                        body_face=front.ray_cast(Vector((p.x,sy*.65,p.z)),Vector((0,-sy,0)),1.)[0]
                        if body_face is not None:
                            pt.y=blend(body_face.y-sy*.003,pt.y,border)
                    source[key]=yoke.vertex(pt)
                ids.append(source[key])
            if len(set(ids))>=3:yoke.face(ids,'lin')
    upper=[front]+[BVHTree.FromPolygons(p.verts,p.faces) for p in cut.parts if p.name.startswith('Carmine_Empiècement')]
    def chest_face(x,z,front_side=True):
        side=-1 if front_side else 1
        hits=[tree.ray_cast(Vector((x,side*.65,z)),Vector((0,-side,0)),1.)[0] for tree in upper]
        depths=[h.y for h in hits if h is not None]
        if depths:return min(depths) if front_side else max(depths)
        return side*.11
    # Baudrier continu sur chaque face jusqu'au sommet de l'épaule gauche.
    band=cut.part('Carmine_Baudrier',torso_weights)
    def beltline(t):
        return (-.143+.285*t,1.038+.421*t)
    for front_side in [True,False]:
        side=-1 if front_side else 1;rows_s=[]
        for j in range(39):
            x,z=beltline(j/38);row=[]
            for lateral in [-.020,-.017,0.,.017,.020]:
                xx=x+lateral*.87;zz=z-lateral*.49
                yy=chest_face(xx,zz,front_side)+side*(.003+.0017*(1-abs(lateral)/.02))
                row.append(Vector((xx,yy,zz)))
            rows_s.append(row)
        band.grid(rows_s,lambda j,i:'cuir' if i in [0,3] else 'cuirClair',reverse=not front_side,repeat=(.27,4))
        for k in [0,4]:band.tube([r[k] for r in rows_s],.0018,'cuir',5)
        for j in range(1,37,2):
            p=rows_s[j][1]+side*.001*Y;q=rows_s[j+1][1]+side*.001*Y
            band.tube([p,p.lerp(q,.64)],.0009,'galon',5)
        if front_side:
            for t in [.71,.76]:
                x,z=beltline(t)
                ends=[]
                for s in [-.019,-.016,.016,.019]:
                    xx=x+s*.88;zz=z-s*.5;ends.append((xx,chest_face(xx,zz)-.009,zz))
                band.tube(ends,.0038,'laiton',8)
    belt=cut.part('Carmine_Ceinture','Hips')
    beltrows=[]
    for z,relief in [(1.009,.002),(1.013,.006),(1.020,.005),(1.050,.006),(1.056,.002)]:
        r=[]
        for a in angles:
            base=section(z,.168,.12,a)
            r.append(base+polar(a)*(.006+relief)+Z*(.007*SIN(a-.3)))
        beltrows.append(r)
    belt.grid(beltrows,lambda j,i:'cuir' if j in [0,3] else 'cuirClair',True,repeat=(6,.42))
    for j in [1,3]:belt.tube(beltrows[j],.0016,'galon',5,loop=True)
    # Boucle forgée et ardillon.
    py=min(v.y for v in beltrows[2])-.008;xc=-.021;zc=1.030
    outline=[(-.030,-.016),(-.024,-.022),(.022,-.022),(.030,-.013),(.030,.013),(.023,.022),(-.023,.022),(-.030,.014)]
    belt.tube([(xc+x,py,zc+z) for x,z in outline],.004,'laiton',9,loop=True)
    belt.tube([(xc-.025,py-.002,zc),(xc+.023,py-.004,zc-.003)],.0027,'tranche',7)
    # Petite bourse de voyage, rabattue contre la hanche droite.
    bourse=cut.part('Carmine_Bourse','Hips')
    cx,cy=-.162,-.071
    rings=[]
    for z,w,d in [(.897,.031,.022),(.902,.041,.032),(.912,.048,.039),(.943,.049,.042),(.969,.042,.035),(.980,.032,.026)]:
        rings.append([Vector((cx+w*SIN(a),cy-d*COS(a),z+.002*SIN(a*3))) for a in angles[::3]])
    bourse.grid(rings,'cuir',True);bourse.tube(rings[-2],.003,'cuirClair',7,loop=True)
    flap=[]
    for z,w,y in [(.934,.031,-.115),(.941,.040,-.119),(.965,.044,-.115),(.978,.037,-.104),(.982,.027,-.086)]:
        flap.append([(cx+w*s,y-.006*(1-s*s),z+.002*s*s) for s in [-1,-.75,-.5,-.25,0,.25,.5,.75,1]])
    bourse.grid(flap,'cuirClair',repeat=(.6,.4))
    bourse.ellipsoid((cx, -.123, .947),(.005*X,.0023*Y,.005*Z),'laiton')
    for sign in [-1,1]:
        x=cx+sign*.02
        ring=tuple(min(beltrows[2][:count//4]+beltrows[2][-count//4:],key=lambda p:abs(p.x-x)))
        bourse.tube([(x,cy-.003,.971),(x,blend(cy,ring[1],.5),.996),(x,ring[1]+.002,1.025)],.004,'cuirClair')
    return tunic


def extremities(cut):
    for sign,side in [(1,'.L'),(-1,'.R')]:
        shoulder=Vector((sign*.208,0,1.44));elbow=Vector((sign*.38,0,1.22));wrist=Vector((sign*.49,-.012,1.02))
        thigh=Vector((sign*.093,.002,.92));knee=Vector((sign*.10,-.014,.51));ankle=Vector((sign*.10,.002,.09))
        upper='UpperArm'+side;fore='Forearm'+side;thigh_b='Thigh'+side;shin='Shin'+side;foot='Foot'+side
        def arm_weights(p):
            q=(p-elbow).dot((wrist-shoulder).normalized())
            return blend_weights(upper,fore,smooth((q+.05)/.10))
        sleeve=cut.part('Carmine_Manche'+side,arm_weights)
        def limbrow(center,axis,rx,ry,loose,pleat,n=32):
            out,front=sleeve_basis(sign,axis);pts=[]
            for i in range(n):
                a=TAU*i/n;d=out*COS(a)+front*SIN(a)
                r=1/math.sqrt((COS(a)/rx)**2+(SIN(a)/ry)**2)
                extra=loose+pleat*(.63*COS(7*a+.72*center.z*9)+.37*COS(11*a-3*center.z))
                pts.append(cut.shell(center,d,r,extra))
            return pts
        rows=[]
        for t,rx,ry,slack,pleat in [
            (.20,.068,.067,.008,.002),(.24,.065,.064,.011,.002),(.37,.060,.058,.013,.004),(.56,.053,.054,.015,.004),
            (.69,.051,.050,.013,.003),(.76,.05,.051,.017,.005),(.82,.047,.050,.010,.004),
            (.88,.047,.049,.018,.005),(.97,.046,.045,.014,.005),(1.0,.046,.045,.012,.004)]:
            rows.append(limbrow(shoulder.lerp(elbow,t),elbow-shoulder,rx,ry,slack,pleat))
        for t,rx,ry,slack,pleat in [(.07,.046,.044,.015,.003),(.13,.047,.046,.012,.005),
             (.20,.045,.045,.015,.003),(.30,.044,.042,.011,.003),(.52,.037,.035,.009,.003),
             (.75,.031,.030,.006,.002),(.87,.029,.028,.005,.001)]:
            rows.append(limbrow(elbow.lerp(wrist,t),wrist-elbow,rx,ry,slack,pleat))
        sleeve.grid(rows,'lin',True,repeat=(3.1,4.8))
        bracer=cut.part('Carmine_Brassard'+side,fore);rows=[]
        for t,rx,slack in [(.17,.049,.024),(.19,.049,.026),(.22,.049,.023),(.29,.048,.021),
             (.39,.044,.017),(.55,.041,.015),(.72,.036,.013),(.85,.032,.011),(.89,.032,.014),(.91,.03,.011)]:
            c=elbow.lerp(wrist,t)
            rows.append(limbrow(c,wrist-elbow,rx,rx*.94,slack,0))
        bracer.grid(rows,lambda j,i:'semelle' if j in [0,2,7] else 'cuirClair' if j in [1,3,8] else 'cuir',True,repeat=(2.3,1.5))
        for j in [1,3,7]:bracer.tube(rows[j],.0022,'cuirClair',6,loop=True)
        for k in [2,30]:
            path=[rows[j][k] for j in range(2,len(rows)-1)]
            bracer.tube(path,.0014,'galon',5)
        for j in [3,6]:
            p=rows[j][0]
            bracer.ellipsoid(p,(.003*X,.0038*Y,.0038*Z),'laiton',5,9)
        def leg_weights(p):
            return blend_weights(shin,thigh_b,smooth((p.z-.445)/.14))
        trousers=cut.part('Carmine_Braies'+side,leg_weights)
        rlegs=[]
        for z,rx,ry,slack in [(.377,.049,.050,-.014),(.392,.053,.054,-.015),(.412,.055,.057,-.012),
            (.43,.058,.059,-.006),(.44,.058,.059,.003),(.47,.059,.060,.015),(.49,.056,.057,.012),(.515,.060,.060,.012),
            (.54,.061,.064,.013),(.575,.063,.069,.013),(.62,.070,.075,.012),(.70,.078,.082,.014),
            (.78,.081,.087,.014),(.88,.085,.094,.016),(.96,.09,.093,.013)]:
            c=knee.lerp(thigh,(z-.51)/.41) if z>=.51 else ankle.lerp(knee,(z-.09)/.42)
            row=[]
            for a in [TAU*i/32 for i in range(32)]:
                d=polar(a);r=ellipse_radius(a,rx,ry)
                extra=slack+.004*COS(6*a+z*11)+.003*SIN(10*a-z*3)
                row.append(cut.shell(c,d,r,extra))
            rlegs.append(row)
        trousers.grid(rlegs,'braies',True,repeat=(4,5))
        boot=cut.part('Carmine_Botte'+side,lambda p:blend_weights(foot,shin,smooth((p.z-.066)/.082)))
        # Contour dissymétrique et talon carré. L'avant-pied s'évase avant de rejoindre la pointe.
        sole=[(0,-.169),(.026,-.161),(.045,-.139),(.054,-.099),(.051,-.066),(.045,-.036),
              (.040,.011),(.037,.052),(.029,.063),(.011,.068),(-.021,.066),(-.036,.058),
              (-.040,.039),(-.039,.004),(-.043,-.044),(-.053,-.084),(-.054,-.118),(-.044,-.147),(-.024,-.165)]
        if sign<0:sole=[(-x,y) for x,y in reversed(sole)]
        shoe=[]
        for z,ext,l,tipoff in [(.005,1.00,1.00,0),(.014,1.018,1.014,0),(.023,1.025,1.014,0),
                (.029,.995,.995,0),(.040,.97,.98,.002),(.057,.94,.91,.008),(.085,.85,.71,.024),
                (.111,.77,.48,.048),(.137,.74,.39,.068)]:
            path=[]
            for x,y in sole:
                toe=clamp((-y-.025)/.14);h=z-tipoff*toe
                path.append(Vector((ankle.x+x*ext,ankle.y+y*l+.004*(1-l),h)))
            shoe.append(path)
        inds=boot.grid(shoe,lambda j,i:'semelle' if j<2 else 'cuirClair' if j==2 else 'cuir',True,repeat=(3.2,1.25))
        boot.face(inds[0][::-1],'semelle');boot.face(inds[-1],'cuir')
        boot.tube(shoe[2],.0020,'cuirClair',6,loop=True)
        for j in [4,5]:
            p=shoe[j]
            boot.tube([p[k]+Vector((0,-.0008,.001)) for k in [16,17,18,0,1,2,3]],.0012,'galon',5)
        shaft=[]
        for z,rx,ry,offset in [(.073,.037,.047,.004),(.123,.043,.048,.006),(.157,.044,.047,.008),
            (.179,.046,.049,.013),(.19,.047,.050,.008),(.208,.048,.051,.009),(.246,.050,.054,.008),
            (.30,.055,.058,.009),(.35,.059,.064,.010),(.391,.060,.063,.013),
            (.400,.061,.063,.014),(.405,.063,.065,.016),(.423,.063,.065,.013),(.432,.061,.063,.011)]:
            c=ankle.lerp(knee,(z-.09)/.42);row=[]
            for ai in range(32):
                a=TAU*ai/32;d=polar(a);r=ellipse_radius(a,rx,ry)
                p=cut.shell(c,d,r,offset)
                p.z+=clamp((z-.355)/.075)*(.016*COS(a)-.011*SIN(a)*sign)
                p.y-=clamp((.185-z)/.09)*.012
                row.append(p)
            shaft.append(row)
        boot.grid(shaft,lambda j,i:'cuirClair' if j in [9,11,12] else 'semelle' if j==10 else 'cuir',True,repeat=(3.3,3.8))
        for j in [9,11,13]:boot.tube(shaft[j],.0020,'cuirClair',6,loop=True)
        tongue=[]
        for z,y,wide in [(.053,-.099,.027),(.061,-.090,.029),(.082,-.064,.030),
                         (.114,-.054,.030),(.148,-.055,.029),(.165,-.056,.026)]:
            row=[]
            for k in range(11):
                f=-1+2*k/10
                row.append(Vector((ankle.x+wide*f,ankle.y+y+.010*f*f,z-.006*f*f)))
            tongue.append(row)
        boot.grid(tongue,'cuir',repeat=(.45,1.15))
        for k in [0,10]:boot.tube([r[k] for r in tongue],.0016,'cuirClair',6)
        # Patte de serrage autour du haut de tige; la courte boucle est du
        # côté extérieur, loin du trajet de l'autre chaussure pendant le pas.
        strip=[];basis=shaft[8]
        for lower in [-.016,-.013,.002,.004]:
            strip.append([p+(polar(TAU*k/32)*.0017)+Z*lower for k,p in enumerate(basis)])
        boot.grid(strip,lambda j,i:'semelle' if j!=1 else 'cuirClair',True,repeat=(3,.15))
        k=6 if sign>0 else 26;p=strip[1][k]
        outer=polar(TAU*k/32);along=Vector((COS(TAU*k/32),SIN(TAU*k/32),0))
        corners=[p+outer*.002+along*x+Z*z for x,z in [(-.009,-.008),(.009,-.008),(.009,.011),(-.009,.011)]]
        boot.tube(corners,.0017,'laiton',7,loop=True)
        for sign_seam in [-1,1]:
            k=7 if sign_seam<0 else 25
            boot.tube([r[k] for r in shaft[2:]],.0018,'cuirClair',6)


def shoulder_plate(cut):
    def effective(p):
        # Le bord intérieur reste posé sur la sangle de l'épaule.
        return blend_weights('Chest','UpperArm.L',.36+.64*smooth((p.x-.112)/.13))
    plate=cut.part('Carmine_Epaulière',effective)
    center=Vector((.211,.002,1.424))
    def point(a,v):
        # Une calotte forgée se prolonge davantage vers le bras et s'échancre au cou.
        rad=SIN(v*PI*.5)
        inside=clamp(-COS(a));outer=clamp(COS(a))
        return center+Vector((.113*rad*COS(a)+.006*rad**2,.109*rad*SIN(a),
              .103*COS(v*PI*.50)-.014*v-.015*outer*v+.033*inside*v-.007*SIN(a)*v))
    angles=[TAU*i/40 for i in range(40)]
    rows=[[point(a,v) for a in angles] for v in [.013,.10,.24,.43,.61,.75,.83,.863,.93,.976,1]]
    ids=plate.grid(rows,lambda j,i:'bronze' if j in [6,9] else 'tranche' if j==7 else 'laiton',True,reverse=True,repeat=(3.8,1.4))
    plate.face(ids[0],'laiton')
    for j,r,m in [(7,.0028,'tranche'),(10,.0045,'bronze')]:
        plate.tube(rows[j],r,m,8,loop=True)
    # Lame de protection articulée sous le bord fuyant, sur le seul versant extérieur.
    skirt=[]
    for v in [0,.12,.70,.88,1.]:
        row=[]
        for i in range(29):
            a=-1.28+2.56*i/28
            edge=SIN(PI*i/28)**.68
            p=point(a,.94)+Vector((.014*v*COS(a)+.007*v,.006*v*SIN(a),-(.008+.033*edge)*v))
            row.append(p)
        skirt.append(row)
    plate.grid(skirt,lambda j,i:'tranche' if j==2 else 'bronze' if j==3 else 'laiton',reverse=True,repeat=(1.7,.4))
    for a in [-2.10,-1.14,-.35,.69,1.6,2.45]:
        p=point(a,.86)+Vector((.002*COS(a),.002*SIN(a),.002))
        plate.ellipsoid(p,(.0055*X,.0055*Y,.0031*Z),'tranche',5,9)
    # Fibule losangée, arête saillante et gravure en chevron.
    a0=-1.56;corners=[point(a0,.19),point(a0+.39,.39),point(a0,.58),point(a0-.39,.39)]
    corners=[p+.0035*Z for p in corners];peak=point(a0,.39)+.009*Z
    ix=[plate.vertex(p) for p in corners];j=plate.vertex(peak)
    for i in range(4):plate.face([ix[i],ix[(i+1)%4],j],'tranche' if i in [0,3] else 'bronze',smooth_face=False)
    for s in [-1,1]:
        path=[point(a0+s*(.62-.31*v),.25+.43*v)+.0027*Z for v in [i/8 for i in range(9)]]
        plate.tube(path,.0015,'bronze',6)


def cloak(cut):
    # Ouverture au creux de la nuque. Six points du rang intérieur suivent Chest;
    # les intercalaires sont déjà influencés par le côté souple du patron.
    cols=36;anchor_columns=[0,8,14,22,28,36]
    shoulders=[cut.skin]+[BVHTree.FromPolygons(p.verts,p.faces) for p in cut.parts
                           if p.name.startswith('Carmine_Empiècement') or p.name=='Carmine_Tunique']
    def outside_back(p,margin):
        for tree in shoulders:
            if tree is None:continue
            skin=tree.ray_cast(Vector((p.x,.50,p.z)),-Y,.85)[0]
            if skin is not None:p.y=max(p.y,skin.y+margin)
        return p
    def crown(s):
        a=1.42*s
        return outside_back(Vector((.089*SIN(a),.070*COS(a)+.011,1.496-.019*abs(s)**1.6)),.008)
    def rim(s):
        return outside_back(Vector((.165*s-.004*s**7,.150-.064*abs(s)**1.75,
                                    1.411+.049*abs(s)**1.7)),.014)
    def panel(s,t):
        root=rim(s);ease=t*t*(3-2*t)
        width=.168+.056*SIN(PI*t*.76)+.009*t-.022*t**4
        x=width*s+(1-s*s)*(.012*SIN(PI*t*1.2)-.007*t**2)
        fold=SIN(PI*(2.45*s+.16*t+.11*SIN(PI*s)))*(.007+.025*SIN(PI*t*.83))
        crease=.004*COS(16*s-2*t)*SIN(PI*t)
        y=root.y+(.059+.012*(1-s*s))*SIN(PI*t*.74)+.012*t+fold*smooth(t/.24)+crease
        z=root.z-(.526-.033*abs(s)**3)*t+.012*COS(7*s+.7)*t**3+.021*abs(s)**6*t**4
        return Vector((x,y,z))
    def cloak_weights(s,z,anchor=False):
        if anchor:return {'Chest':1.}
        left=.5+.5*math.tanh(s*2.7)
        if z>1.427:
            follow=.18+.82*smooth((1.493-z)/.066)
            weights={'Chest':1-follow,'CapeTop.L':follow*left,'CapeTop.R':follow*(1-left)}
        else:
            # Chaque côté partage ses rangs entre les deux os voisins.
            if z>=1.28:
                a,b='CapeTop','CapeMid';f=.16*smooth((1.426-z)/.146)
            elif z>1.08:
                a,b='CapeTop','CapeMid';f=.16+.75*smooth((1.28-z)/.20)
            else:
                a,b='CapeMid','CapeHem';f=.06+.94*smooth((1.08-z)/.17)
            weights={a+'.L':(1-f)*left,a+'.R':(1-f)*(1-left),b+'.L':f*left,b+'.R':f*(1-left)}
        return {k:v for k,v in weights.items() if v>1e-6}
    cape=cut.part('Carmine_Cape','Chest')
    xs=[-1+2*i/cols for i in range(cols+1)]
    fractions=[j/24 for j in range(25)]
    shell=[[panel(s,t) for s in xs] for t in fractions]
    weights=lambda j,i,p:cloak_weights(xs[i],p.z)
    cape.grid(shell,'carmin',w=weights,repeat=(3.2,4.6))
    lining=[[p-Vector((0,.0026,0)) for p in row] for row in shell]
    cape.grid(lining,'doublure',w=weights,reverse=True,repeat=(3.2,4.6))
    # Densité de maillage commune à l'envers et à l'endroit; même flexion de l'ourlet.
    for i in [0,cols]:
        cape.grid([[row[i],inside[i]] for row,inside in zip(shell,lining)],'doublure',
          w=lambda j,k,p,i=i:cloak_weights(xs[i],p.z))
    cape.grid([shell[-1],lining[-1]],'doublure',w=weights)
    detail=cut.part('Carmine_Ourlet_et_broderie','Chest')
    def patch(s,t):
        return panel(s,t)+.0015*Y
    def fabric_strip(s0,s1,t0,t1,mat):
        coordinates=[s0+(s1-s0)*i/max(1,math.ceil((s1-s0)*cols/2)) for i in range(max(1,math.ceil((s1-s0)*cols/2))+1)]
        points=[[patch(s,t) for s in coordinates] for t in [t0,t1]]
        detail.grid(points,mat,w=lambda j,i,p:cloak_weights(coordinates[i],p.z),repeat=(3,.05))
    fabric_strip(-1,1,.965,.993,'doublure')
    for left,right in [(-.97,-.70),(-.68,-.42),(-.40,-.14),(.13,.39),(.41,.67),(.69,.97)]:
        fabric_strip(left,right,.925,.935,'broderie')
    for side in [-1,1]:
        seam=[patch(.983*side,t) for t in fractions]
        detail.tube(seam,.0013,'doublure',6,[cloak_weights(.983*side,p.z) for p in seam])
    # Petit losange brodé décentré, repris du carmin d'atelier.
    motif=[(-.42,.72),(-.335,.68),(-.25,.72),(-.335,.76)]
    for k,p0 in enumerate(motif):
        p1=motif[(k+1)%len(motif)];pts=[];wg=[]
        for i in range(9):
            u=i/8;s=blend(p0[0],p1[0],u);t=blend(p0[1],p1[1],u)
            p=patch(s,t);pts.append(p);wg.append(cloak_weights(s,p.z))
        detail.tube(pts,.0029,'broderie',7,wg)
    collar=cut.part('Carmine_Col_ivoire_six_attaches','Chest')
    sides=[]
    for u in [0,.16,.37,.60,.84,.94,1]:
        row=[]
        for s in xs:
            p=crown(s).lerp(rim(s),u)
            p.y+=SIN(PI*u)*(.014+.004*COS(s*10))*(.6+.4*(1-s*s))
            p.z+=SIN(PI*u)*(.015+.003*COS(s*10))
            p=outside_back(p,.009+.003*SIN(PI*u))
            row.append(p)
        sides.append(row)
    def foldweight(j,i,p):return cloak_weights(xs[i],p.z,j==0 and i in anchor_columns)
    collar.grid(sides,lambda j,i:'galon' if j==4 else 'ivoire',w=foldweight,repeat=(3.2,.60))
    collar.tube(sides[-1],.0028,'ivoire',7,[foldweight(6,i,p) for i,p in enumerate(sides[-1])])
    collar.tube(sides[0],.0023,'galon',7,[foldweight(0,i,p) for i,p in enumerate(sides[0])])
    for i in anchor_columns:
        s=xs[i];p=crown(s);u=Vector((COS(1.42*s),-.55*SIN(1.42*s),0))
        collar.tube([p-.003*u+.0015*Z,p+.003*u+.0015*Z],.0013,'broderie',5,[{'Chest':1.}]*2)
    return cape


def armament(cut):
    grip=Vector((-.52,-.027,.968));blade_axis=-Y;crossbar=X;thick=Z
    sword=cut.part('Carmine_Sword','Sword')
    def local(s,a=0,h=0):return grip+s*blade_axis+a*crossbar+h*thick
    def rings(part,profile,mat,n=12):
        line=[]
        for dist,w,h in profile:
            line.append([local(dist,w*COS(i*TAU/n),h*SIN(i*TAU/n)) for i in range(n)])
        ix=part.grid(line,mat,True,repeat=(1.1,3))
        part.face(ix[0][::-1],mat(0,0) if callable(mat) else mat);part.face(ix[-1],mat(0,0) if callable(mat) else mat)
    rings(sword,[(-.083,.022,.017),(-.081,.024,.019),(-.074,.026,.021),(-.062,.020,.016),(-.058,.014,.012)],'bronze',12)
    rings(sword,[(-.059,.017,.013),(-.051,.016,.013),(.048,.017,.013),(.055,.018,.014),(.063,.018,.014)],'cuir')
    # Lanière hélicoïdale sur le bois de la poignée, bloquée par deux viroles.
    path=[]
    for i in range(121):
        f=i/120;a=TAU*7*f
        path.append(local(blend(-.051,.051,f),.016*COS(a),.013*SIN(a)))
    sword.tube(path,.0016,'cuirClair',6)
    for s in [-.054,.055]:rings(sword,[(s-.0025,.0175,.0145),(s+.0025,.0175,.0145)],'laiton')
    quillons=[]
    for i in range(19):
        u=-1+2*i/18;s=.066+.016*abs(u)**1.4-.006*SIN(u*PI)**2
        r=.007+.006*(1-abs(u))+.002*abs(u)**4
        quillons.append([local(s+r*COS(a),u*.108,.0075*SIN(a)*(1-.18*abs(u))) for a in [TAU*k/8 for k in range(8)]])
    ix=sword.grid(quillons,'laiton',True);sword.face(ix[0][::-1],'bronze');sword.face(ix[-1],'tranche')
    for s in [-1,1]:sword.ellipsoid(local(.082,.106*s),(.006*X,.007*Y,.005*Z),'tranche')
    # Arête médiane et deux biseaux longitudinaux, pointe effilée vue sous tous les angles.
    profiles=[(.069,.023,.0048),(.087,.026,.0052),(.127,.025,.0054),(.184,.023,.005),
              (.57,.019,.0044),(.74,.0145,.0037),(.818,.010,.0027),(.884,.0007,.0006)]
    blade=[]
    for s,w,h in profiles:
        blade.append([local(s,a*w,b*h) for a,b in [(1,0),(.70,.73),(0,1),(-.70,.73),(-1,0),(-.70,-.73),(0,-1),(.70,-.73)]])
    sword.grid(blade,lambda j,i:'acierClair' if i in [0,3,4,7] else 'acier',True,repeat=(1,6),smooth_face=False)
    return sword


def ranged(cut):
    grip=Vector((.52,-.027,.968))
    bow=cut.part('Carmine_Bow','Bow');arcres=16
    def ang(k):return TAU*k/arcres
    for sign,bone in [(1,'BowTop'),(-1,'BowBottom')]:
        limb=[]
        profile=[(0,.000,.015,.014),(.064,.000,.014,.015),(.119,.004,.016,.015),
           (.177,.012,.019,.013),(.245,.030,.020,.011),(.33,.064,.018,.009),
           (.409,.101,.016,.0075),(.487,.137,.012,.0065),(.54,.149,.010,.0065),
           (.573,.145,.007,.006),(.602,.129,.006,.005),(.625,.122,.005,.004)]
        for z,y,width,depth in profile:
            limb.append([grip+Vector((width*COS(ang(k)),y+depth*SIN(ang(k)),sign*z)) for k in range(arcres)])
        def w(z):return blend_weights('Bow',bone,smooth((abs(z-grip.z)-.27)/.355))
        ids=bow.grid(limb,lambda j,i:'aubier' if SIN(ang(i))<-.58 else 'bois',True,
                  w=lambda j,i,p:w(p.z),reverse=sign<0,repeat=(.44,4.2))
        bow.face(ids[-1] if sign>0 else ids[-1][::-1],'bronze')
        for j in [2,8,10]:
            bow.tube(limb[j],.0021,'corde' if j==10 else 'cuir',6,[w(p.z) for p in limb[j]],True)
        # Tronçon droit subdivisé; chacun de ses sommets reste sur le segment
        # entre l'encoche et la poupée sous toutes les translations d'armement.
        nock=Vector((.52,.095,.968));tip=nock+sign*.625*Z
        line=[nock.lerp(tip,i/10) for i in range(11)]
        cordweights=[blend_weights('BowString',bone,i/10) for i in range(11)]
        bow.tube(line,.0017,'corde',6,cordweights)
    handle=[]
    for i in range(122):
        t=i/121;a=t*TAU*11
        handle.append(grip+Vector((.0152*COS(a),.0142*SIN(a),blend(-.067,.067,t))))
    bow.tube(handle,.003,'cuir',7)
    arrow=cut.part('Carmine_Arrow','Arrow');nock=Vector((.52,.095,.968))
    arrow.tube([nock,nock-.056*Y,nock-.712*Y],[.0039,.0036,.0036],'aubier',9)
    point=[]
    for s,w,h in [(.705,.0048,.0048),(.723,.0054,.0049),(.731,.014,.0035),(.745,.015,.0035),(.792,.0005,.0005)]:
        point.append([nock-s*Y+w*COS(a)*X+h*SIN(a)*Z for a in [TAU*k/4 for k in range(4)]])
    arrow.grid(point,'acier',True,smooth_face=False)
    for i in range(3):
        a=TAU*i/3+.15;d=X*COS(a)+Z*SIN(a);e=Z*COS(a)-X*SIN(a)
        feather=[]
        for s,extent in [(.013,.014),(.024,.017),(.048,.016),(.079,.010),(.106,.0038)]:
            feather.append([nock-s*Y+d*.0037,nock-s*Y+d*extent+e*(.002*SIN(PI*s/.106))])
        arrow.grid(feather,'doublure' if i else 'ivoire')
    return bow,arrow


def build(api):
    lib=materials();cut=Pattern(api)
    extremities(cut);outfit(cut);shoulder_plate(cut);cloak(cut);armament(cut);ranged(cut)
    roles={'Carmine_Sword':'sword','Carmine_Bow':'bow','Carmine_Arrow':'arrow'}
    for part in cut.parts:
        part.emit(api,lib,roles.get(part.name))
