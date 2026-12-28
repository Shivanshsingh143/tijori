# Draws src/art/jewel.webp with Blender (pip install bpy). Only needed to change the picture; build.py uses the finished one.
# Run: python3 jewel.py 1300 1184 150 /absolute/path/out.png   then crop it and save it as WebP.
import bpy,math,sys
from mathutils import Vector,Matrix
W,H,SPP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;col=sc.collection
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
gold=mat('gold',Base_Color=(.95,.47,.115,1),Metallic=1,Roughness=.17)
dia=mat('dia',Base_Color=(1,1,1,1),Roughness=0,IOR=2.2,Transmission_Weight=1)
eme=mat('eme',Base_Color=(.02,.70,.30,1),Roughness=0,IOR=1.75,Transmission_Weight=1,Specular_Tint=(.12,.75,.42,1))
def mesh(n,v,f,m,smooth=False):
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.materials.append(m);me.update()
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return me
def put(me,M):
    o=bpy.data.objects.new(me.name,me);o.matrix_world=M;col.objects.link(o);return o
rnd=lambda a:1.0
def pear(a): # tip up at a=90deg
    s=math.sin(a);return 1+ (max(0,s)**7)*.62
def gem(n,out,m,N=16,table=.56,h=.34,d=.80,step=False):
    v=[];f=[]
    def ring(r,z,off=0,c=N):
        i=len(v)
        for k in range(c):
            a=2*math.pi*(k+off)/c;R=out(a)*r;v.append((R*math.cos(a),R*math.sin(a),z))
        return i
    t=ring(table,h,0,N//2);s=ring(.80,h*.62,.5,N//2);g=ring(1,.03,0);g2=ring(1,-.03,0);p=ring(.52,-d*.5,.5,N//2)
    cu=len(v);v.append((0,0 if out is rnd else .05,-d));n2=N//2
    f.append([t+k for k in range(n2)])
    for k in range(n2):
        k1=(k+1)%n2;km=(k-1)%n2
        f.append([t+k,s+k,t+k1])                        # star
        f.append([t+k,s+km,g+2*k,s+k])                  # kite
        f.append([s+k,g+2*k,g+2*k+1]);f.append([s+k,g+2*k+1,g+(2*k+2)%N])
        f.append([g2+2*k,p+k,g2+2*k+1][::-1]);f.append([g2+2*k+1,p+k,g2+(2*k+2)%N][::-1])
        f.append([g2+2*k,p+km,p+k][::-1]) ;f.append([p+km,cu,p+k][::-1])
    for k in range(N): f.append([g+k,g2+k,g2+(k+1)%N,g+(k+1)%N])
    me=mesh(n,v,f,m);
    import bmesh;b=bmesh.new();b.from_mesh(me);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free();return me
def tube(n,out,r,rad,m,z=0,N=72,q=12):
    P=[Vector((out(2*math.pi*k/N)*r*math.cos(2*math.pi*k/N),out(2*math.pi*k/N)*r*math.sin(2*math.pi*k/N),z)) for k in range(N)];v=[];f=[]
    for k in range(N):
        T=(P[(k+1)%N]-P[k-1]).normalized();B=Vector((0,0,1));Q=T.cross(B)
        for j in range(q):
            a=2*math.pi*j/q;v.append(P[k]+(Q*math.cos(a)+B*math.sin(a)*1.5)*rad)
    for k in range(N):
        for j in range(q): f.append([k*q+j,((k+1)%N)*q+j,((k+1)%N)*q+(j+1)%q,k*q+(j+1)%q])
    return mesh(n,v,f,m,True)
def ball(r):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=1);o=bpy.context.object;me=o.data;me.materials.append(gold)
    for p in me.polygons:p.use_smooth=True
    bpy.data.objects.remove(o);return me
SP=ball(1);RG=gem('rd',rnd,dia);RB=tube('rb',rnd,1.09,.135,gold);PG=gem('pr',pear,eme,N=24,table=.6);PB=tube('pb',pear,1.06,.075,gold);LK=tube('lk',rnd,1,.28,gold,N=28,q=8);PO=tube('po',pear,1.0,.03,gold)
import random;random.seed(4)
def at(x,y,z=0,s=1,rot=0,tx=0,ty=0): return Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z')@Matrix.Rotation(tx,4,'X')@Matrix.Rotation(ty,4,'Y')@Matrix.Scale(s,4)
def stone(x,y,s,rot=0):
    M=at(x,y,0,s,rot,random.uniform(-.10,.10),random.uniform(-.10,.10));put(RG,M);put(RB,M)
    for k in range(4):
        a=math.pi/4+k*math.pi/2;put(SP,M@Matrix.Translation((math.cos(a)*.98,math.sin(a)*.98,.13))@Matrix.Scale(.15,4))
def halo(x,y,s,n=22): # pear emerald in a ring of small diamonds
    M=at(x,y,0,s);put(PG,M);put(PB,M)
    L=[];K=720;O=1.27
    pts=[]
    for k in range(K+1):
        a=2*math.pi*k/K+math.pi/2;R=pear(a)+.27;pts.append((R*math.cos(a),R*math.sin(a)))
    d=[0]
    for i in range(K):d.append(d[-1]+math.dist(pts[i],pts[i+1]))
    j=0;rr=d[-1]/n/2*.90
    for i in range(n):
        t=d[-1]*i/n
        while d[j+1]<t:j+=1
        stone(x+pts[j][0]*s,y+pts[j][1]*s,rr*s)
    return rr
# neckline: a deep, soft V
X,Y=4.15,6.3
def curve(t): # 0 centre .. 1 top
    x=X*math.sin(t*math.pi/2)**.92 if t>0 else 0; return Vector((x,Y*(t**1.75)))
pts=[curve(i/4000) for i in range(4001)];ln=[0]
for i in range(4000):ln.append(ln[-1]+(pts[i+1]-pts[i]).length)
def along(s):
    import bisect;i=min(3999,bisect.bisect_left(ln,s));p=pts[i];q=pts[min(4000,i+3)]-pts[max(0,i-3)];return p,math.atan2(q.y,q.x)
# graduated stones, then fine chain
s=.36;r=.30;k=0
while r>.10:
    s+=r*1.2;p,a=along(s)
    for sg in(1,-1):
        stone(sg*p.x,p.y,r,0)
    s+=r*1.2;
    pj,_=along(s+.028)
    for sg in(1,-1):put(SP,at(sg*pj.x,pj.y,-.02,.045))
    s+=.056;r*=.905;k+=1
i=0
while s<ln[-1]-.02:
    s+=.074;p,a=along(s)
    for sg in(1,-1):
        M=Matrix.Translation((sg*p.x,p.y,0))@Matrix.Rotation(a if sg>0 else math.pi-a,4,'Z')@Matrix.Rotation(math.pi/2*(i%2)*.8,4,'X')@Matrix.Diagonal((.068,.044,.044,1));put(LK,M)
    i+=1
stone(0,.03,.35)
put(SP,at(0,-.44,0,.065));halo(0,-1.92,.80,n=24)
# matching earrings, hanging in the space inside the neckline
for sg in(1,-1):
    x=sg*1.12;stone(x,5.05,.27);put(SP,at(x,4.70,0,.05));stone(x,4.50,.15);put(SP,at(x,4.29,0,.045));halo(x,3.42,.44,n=20)
# light: softboxes seen only in reflections
def box(loc,size,e,c=(1,1,1),look=(0,2,0)):
    L=bpy.data.lights.new('a','AREA');L.shape='RECTANGLE';L.size,L.size_y=size;L.energy=e;L.color=c;o=bpy.data.objects.new('a',L);o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;col.objects.link(o)
box((-7,9,9),(5,5),620);box((8,5,8),(2.2,8),420,(1,.95,.86));box((0,-6,8),(9,1.5),260,(1,.9,.75));box((0,3,14),(2,2),150);box((-9,-1,3),(1.2,8),300)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=5;rp=nt.nodes.new('ShaderNodeValToRGB');e=rp.color_ramp.elements;e[0].position=.42;e[0].color=(.012,.02,.018,1);e[1].position=.60;e[1].color=(1,.96,.9,1);nt.links.new(tc.outputs['Generated'],nz.inputs['Vector']);nt.links.new(nz.outputs[0],rp.inputs[0]);nt.links.new(rp.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=1.05
cam=bpy.data.cameras.new('c');cam.lens=85;co=bpy.data.objects.new('c',cam);co.location=(0,1.75,27.5);col.objects.link(co);sc.camera=co;cam.sensor_width=36
sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=SPP;cy.use_denoising=True;cy.max_bounces=14;cy.transmission_bounces=12;cy.caustics_refractive=False;cy.caustics_reflective=False;cy.sample_clamp_indirect=6
sc.render.film_transparent=True;sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.view_settings.view_transform='Standard';sc.render.filepath=OUT
bpy.ops.render.render(write_still=True)
