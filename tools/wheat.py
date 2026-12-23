import bpy, math, random, sys
from mathutils import Vector, Matrix
S=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=48; S.cycles.use_denoising=False
S.render.film_transparent=True; S.view_settings.view_transform='Standard'
S.cycles.max_bounces=4; S.cycles.transparent_max_bounces=4
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True
bg=[n for n in w.node_tree.nodes if n.type=='BACKGROUND'][0]; bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=.95
def mat(name,cols,scale=60,rough=.7):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; b=[n for n in N if n.type=='BSDF_PRINCIPLED'][0]
    oi=N.new('ShaderNodeObjectInfo'); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(*cols[0],1); r.color_ramp.elements[1].color=(*cols[-1],1)
    for i,c in enumerate(cols[1:-1]): e=r.color_ramp.elements.new((i+1)/(len(cols)-1)); e.color=(*c,1)
    no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; ad=N.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.7
    mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=.55
    L=nt.links; L.new(oi.outputs['Random'],mu.inputs[0]); L.new(no.outputs[0],ad.inputs[0]); L.new(mu.outputs[0],ad.inputs[2]); L.new(ad.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=rough; return m
MS=mat('stem',[(.38,.30,.09),(.62,.45,.17),(.74,.56,.25)],30)
MG=mat('grain',[(.46,.27,.08),(.66,.43,.15),(.80,.59,.27)],140)
MA=mat('awn',[(.66,.48,.20),(.84,.66,.36)],20)
ML=mat('leaf',[(.36,.29,.10),(.58,.44,.19),(.70,.56,.30)],40)
def grain():
    import bmesh
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=10,v_segments=8,radius=1)
    for v in bm.verts:
        z=v.co.z; k=(1-.45*max(0,z)**1.5); v.co.x*=.0024*k; v.co.y*=.0019*k; v.co.z=z*.0062
    me=bpy.data.meshes.new('g'); bm.to_mesh(me); me.materials.append(MG)
    for p in me.polygons:p.use_smooth=True
    return me
G=grain()
def curve(pts,rad,m,taper=True):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=1; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=rad*(1-.75*i/(len(pts)-1) if taper else 1)
    c.materials.append(m); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); return o
def ribbon(pts,wd,side,m):
    vs=[];fs=[]
    for i,p in enumerate(pts):
        t=i/(len(pts)-1); ww=wd*math.sin(math.pi*min(1,.18+t*.82))**.7; vs+= [tuple(p-side*ww),tuple(p+side*ww)]
        if i: k=2*i; fs.append((k-2,k-1,k+1,k))
    me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],fs); me.materials.append(m); o=bpy.data.objects.new('l',me); S.collection.objects.link(o)
def stalk(R,base,h,lean,az,M=None):
    M=M or Matrix.Identity(4); d=Vector((math.cos(az),math.sin(az),0)); pts=[]
    n=12; earL=R.uniform(.075,.105); nod=R.uniform(.05,.5)
    def P(t): return Vector(base)+Vector((0,0,1))*h*t*(1-.10*lean*t*t)+d*(lean*h*t*t*.42)
    pts=[M@P(i/n) for i in range(n+1)]; curve(pts,.0017,MS,False)
    # ear
    p0=P(1); dr=(P(1)-P(.96)).normalized(); cur=p0.copy(); k=R.randint(16,20); side0=dr.cross(Vector((R.random()-.5,R.random()-.5,.1))).normalized(); rot=M.to_3x3()
    for i in range(k):
        t=i/k; dr=(dr+d*nod*.045+Vector((0,0,-.012*nod))).normalized(); cur=cur+dr*earL/k; s=side0*(1 if i%2 else -1); up=dr.cross(side0).normalized()
        for j in (-1,0,1):
            ax=(dr*1.0+s*(.42 if j==0 else .26)+up*.42*j).normalized(); sz=(1-.45*abs(t-.42)**1.3)
            o=bpy.data.objects.new('g',G); S.collection.objects.link(o)
            q=(rot@ax).to_track_quat('Z','Y'); pos=M@(cur+s*.0030+up*.0021*j+ax*.0035); o.matrix_world=Matrix.Translation(pos)@q.to_matrix().to_4x4()@Matrix.Scale(sz,4)
            if j!=0 or i%3==0 or True:
                if R.random()<.62:
                    a=cur+ax*.009; L=R.uniform(.045,.078)*(1-.3*t); dd=(dr+s*.30+up*.24*j+Vector((R.uniform(-.1,.1),R.uniform(-.1,.1),0))).normalized()
                    curve([M@a,M@(a+dd*L*.5),M@(a+dd*L+d*.004)],.00032,MA)
    for _ in range(R.randint(1,3)):
        t=R.uniform(.25,.72); a=P(t); az2=R.uniform(0,6.28); dd=Vector((math.cos(az2),math.sin(az2),0)); L=R.uniform(.14,.24); q=[]
        for i in range(9):
            u=i/8; q.append(M@(a+dd*L*(u-.25*u*u)+Vector((0,0,1))*(L*.75*u-L*R.uniform(1.3,1.5)*u*u)))
        ribbon(q,R.uniform(.0028,.0046),rot@Vector((-dd.y,dd.x,R.uniform(-.6,.6))).normalized(),ML)
def clear():
    for o in list(S.objects):
        if o.type!='CAMERA': bpy.data.objects.remove(o)
    for c in list(bpy.data.curves): bpy.data.curves.remove(c)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co; cam.type='ORTHO'
mode=sys.argv[1]
if mode=='cards':
    S.render.resolution_x=512; S.render.resolution_y=1024; cam.ortho_scale=1.12; co.location=(0,-3,.55); co.rotation_euler=(math.pi/2,0,0)
    for v in range(4):
        clear(); R=random.Random(10+v)
        for i in range(15): stalk(R,(R.uniform(-.20,.20),R.uniform(-.09,.09),0),R.uniform(.74,.94),R.uniform(.0,.30),R.uniform(0,6.28))
        S.render.filepath=f'./card{v}.png'; bpy.ops.render.render(write_still=True)
else:
    S.render.resolution_x=S.render.resolution_y=1024; S.render.film_transparent=True; S.cycles.samples=40; T=1.6; cam.ortho_scale=T; co.location=(0,0,4); co.rotation_euler=(0,0,0)
    R=random.Random(5); n=230 if mode=='top' else 190
    for i in range(n):
        x,y=R.uniform(-T/2,T/2),R.uniform(-T/2,T/2); st=R.getstate(); h=R.uniform(.74,.92); az=R.uniform(0,6.28)
        tl=0 if mode=='top' else R.uniform(1.42,1.52); rz=R.gauss(.5,.55)
        for dx in (-T,0,T):
            for dy in (-T,0,T):
                X,Y=x+dx,y+dy
                if abs(X)>T/2+(.35 if mode=='top' else 1) or abs(Y)>T/2+(.35 if mode=='top' else 1): continue
                RR=random.Random(i); M=Matrix.Translation((X,Y,R.random()*0+ (0 if mode=='top' else .02+.05*((i*37)%19)/19)))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(tl,4,'Y')
                stalk(RR,(0,0,0),h,.12 if mode!='top' else .28,az,M)
    S.render.filepath=f'./{mode}.png'; bpy.ops.render.render(write_still=True)
