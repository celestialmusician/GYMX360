# The room: rubber floor, slanted mirror wall, dumbbell rack, equipment, haze and lights.
import bpy, os, math, random
from mathutils import Vector, Matrix
from look import nodes, ramp, img
W=os.environ['W']; C=bpy.context
TH=math.radians(44)                       # how far the mirror is turned from the camera
D=Vector((math.sin(TH),math.cos(TH),0))   # the way he faces, into the mirror
T=Vector((math.cos(TH),-math.sin(TH),0))  # his right, along the mirror
MAN=Vector((.42,0,0)); MIRROR=MAN+D*1.27
def link(o): C.scene.collection.objects.link(o); return o
def mesh(name,v,f,mat=None,smooth=False):
    m=bpy.data.meshes.new(name); m.from_pydata(v,[],f); m.update()
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    if mat: m.materials.append(mat)
    return m
def box(size,at=(0,0,0),mat=None,rot=0,bevel=.004,name='box'):
    x,y,z=[s/2 for s in size]
    v=[(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)]
    o=link(bpy.data.objects.new(name,mesh(name,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mat)))
    o.location=at; o.rotation_euler[2]=rot
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=2
    return o
def beam(a,b,w,h,mat,bevel=.004):
    a,b=Vector(a),Vector(b); o=box((w,h,(b-a).length),(a+b)/2,mat,bevel=bevel); o.rotation_mode='QUATERNION'; o.rotation_quaternion=(b-a).to_track_quat('Z','Y'); return o
def lathe(name,prof,mats,seg=40):
    # prof: (x along the axis, radius, material index)
    v=[];f=[];mi=[]
    for x,r,_ in prof:
        for s in range(seg): a=2*math.pi*s/seg; v.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(len(prof)-1):
        for s in range(seg): n=(s+1)%seg; f.append((i*seg+s,i*seg+n,(i+1)*seg+n,(i+1)*seg+s)); mi.append(prof[i+1][2])
    m=mesh(name,v,f,None,False)
    for a in mats: m.materials.append(a)
    m.polygons.foreach_set('material_index',mi); m.polygons.foreach_set('use_smooth',[True]*len(f)); m.set_sharp_from_angle(angle=math.radians(35)); return m
def plain(name,col,rough=.5,metal=0,bump=0,scale=300,emit=0):
    m,t,p,N,L=nodes(name); p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    if emit: p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=emit
    if bump:
        c=N('TexCoord'); n=N('TexNoise',in_Scale=scale,in_Detail=3); L(c.outputs['Object'],n.inputs['Vector']); b=N('Bump',in_Strength=bump,in_Distance=.001); L(n.outputs['Fac'],b.inputs['Height']); L(b.outputs[0],p.inputs['Normal'])
        s=N('TexNoise',in_Scale=7,in_Detail=5); L(c.outputs['Object'],s.inputs['Vector']); r=N('MapRange'); r.inputs['To Min'].default_value=rough*.75; r.inputs['To Max'].default_value=min(1,rough*1.3); L(s.outputs['Fac'],r.inputs['Value']); L(r.outputs[0],p.inputs['Roughness'])
    return m
def floor_mat():
    m,t,p,N,L=nodes('Floor'); c=N('TexCoord')
    # Rubber with blue and grey flecks, all from noise.
    v=N('TexVoronoi',in_Scale=95,feature='F1'); L(c.outputs['Object'],v.inputs['Vector'])
    dot=ramp(N,.10,.16,(1,1,1,1),(0,0,0,1)); L(v.outputs['Distance'],dot.inputs[0])
    pick=N('SeparateColor'); L(v.outputs['Color'],pick.inputs[0]); on=N('Math',operation='GREATER_THAN'); on.inputs[1].default_value=.62; L(pick.outputs[0],on.inputs[0])
    k=N('Math',operation='MULTIPLY'); L(on.outputs[0],k.inputs[0]); L(dot.outputs[0],k.inputs[1])
    fc=N('Mix',data_type='RGBA'); fc.inputs[6].default_value=(.10,.13,.19,1); fc.inputs[7].default_value=(.02,.09,.40,1); g=N('Math',operation='GREATER_THAN'); g.inputs[1].default_value=.6; L(pick.outputs[1],g.inputs[0]); L(g.outputs[0],fc.inputs[0])
    big=N('TexNoise',in_Scale=1.3,in_Detail=8); L(c.outputs['Object'],big.inputs['Vector'])
    br=N('TexBrick'); br.offset=0; br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=1; br.inputs['Row Height'].default_value=1; br.inputs['Mortar Size'].default_value=.007; br.inputs['Mortar Smooth'].default_value=.6; br.inputs['Color1'].default_value=(.013,.016,.024,1); br.inputs['Color2'].default_value=(.017,.020,.030,1); br.inputs['Mortar'].default_value=(.002,.002,.003,1); L(c.outputs['Object'],br.inputs['Vector'])
    mx=N('Mix',data_type='RGBA'); L(k.outputs[0],mx.inputs[0]); L(br.outputs[0],mx.inputs[6]); L(fc.outputs[2],mx.inputs[7]); L(mx.outputs[2],p.inputs['Base Color'])
    r=N('MapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=.16; r.inputs['To Max'].default_value=.42; L(big.outputs['Fac'],r.inputs['Value']); L(r.outputs[0],p.inputs['Roughness'])
    gr=N('TexNoise',in_Scale=260,in_Detail=2); L(c.outputs['Object'],gr.inputs['Vector']); b=N('Bump',in_Strength=.10,in_Distance=.001); L(gr.outputs['Fac'],b.inputs['Height']); b2=N('Bump',in_Strength=.6,in_Distance=.003,invert=True); L(br.outputs['Fac'],b2.inputs['Height']); L(b.outputs[0],b2.inputs['Normal']); L(b2.outputs[0],p.inputs['Normal'])
    return m
def wall_mat():
    m,t,p,N,L=nodes('Wall'); c=N('TexCoord'); n=N('TexNoise',in_Scale=1.6,in_Detail=12,in_Roughness=.65); L(c.outputs['Object'],n.inputs['Vector'])
    r=ramp(N,.3,.75,(.012,.018,.040,1),(.035,.048,.090,1)); L(n.outputs['Fac'],r.inputs[0]); L(r.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.75
    b=N('Bump',in_Strength=.35,in_Distance=.02); L(n.outputs['Fac'],b.inputs['Height']); L(b.outputs[0],p.inputs['Normal']); return m
def dumbbell_mesh(kg,mats):
    s=(kg/20)**(1/3); R=.082*s; Lh=.078*s; h=.067
    pr=[(-h-Lh,0,0)]
    for sg in(-1,1):
        q=[(h,.0155,1),(h,R*.55,0),(h+.002,R*.86,0),(h+.010,R,0),(h+Lh-.010,R,0),(h+Lh-.002,R*.90,0),(h+Lh,R*.86,0),(h+Lh,R*.70,2),(h+Lh-.004,R*.68,2),(h+Lh-.004,R*.30,2),(h+Lh-.004,0,2)]
        if sg<0: left=[(-x,r,m) for x,r,m in q][::-1]
        else: right=q
    # material index belongs to the segment that ends at the point
    left=[(x,r,(left[i-1][2] if i else 2)) for i,(x,r,m) in enumerate(left)]
    grip=[(-.045,.0165,1),(0,.0175,1),(.045,.0165,1)]
    return lathe('DB%d'%kg,left+grip+right,mats,44)
def label(txt,size,mat,at,rot,parent=None):
    cu=bpy.data.curves.new('t','FONT'); cu.body=txt; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=.0006; cu.materials.append(mat); o=link(bpy.data.objects.new('t',cu)); o.parent=parent; o.location=at; o.rotation_euler=rot; return o
def area(name,at,to,power,size,col=(1,1,1),sy=None,spread=180):
    l=bpy.data.lights.new(name,'AREA'); l.energy=power; l.size=size; l.color=col; l.spread=math.radians(spread)
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=link(bpy.data.objects.new(name,l)); o.location=at; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(to)-Vector(at)).to_track_quat('-Z','Y'); return o
def spot(name,at,to,power,angle,col,r=.08,blend=.35):
    l=bpy.data.lights.new(name,'SPOT'); l.energy=power; l.color=col; l.spot_size=math.radians(angle); l.spot_blend=blend; l.shadow_soft_size=r; l.volume_factor=1.9
    o=link(bpy.data.objects.new(name,l)); o.location=at; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(to)-Vector(at)).to_track_quat('-Z','Y'); return o

def build():
    random.seed(4); sc=C.scene
    steel=plain('Steel',(.02,.022,.028),.38,.6,.15,200); chrome=plain('Chrome',(.75,.77,.8),.16,1,.05,600); rubber=plain('Rubber',(.012,.012,.014),.48,0,.35,420)
    blue=plain('Blue',(.012,.10,.62),.35,.1,.1,250); lime=plain('Lime',(.38,.66,.03),.4,0,.1,250); pad=plain('Pad',(.014,.016,.022),.42,0,.4,160); white=plain('White',(.8,.82,.86),.5); wall=wall_mat()
    ledb=plain('LedBlue',(.03,.22,1),.5,emit=9); ledw=plain('LedWhite',(.86,.93,1),.5,emit=14)
    # Floor
    f=link(bpy.data.objects.new('Floor',mesh('Floor',[(-14,-12,0),(14,-12,0),(14,16,0),(-14,16,0)],[(0,1,2,3)],floor_mat())))
    # A matt twin of the floor that only the mirror sees: shine is worked out for the camera, not for the mirror
    f2=link(bpy.data.objects.new('FloorTwin',f.data.copy())); f2.location.z=-.002; m2=f.data.materials[0].copy(); m2.name='FloorMatt'; f2.data.materials[0]=m2; m2.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.04; f2.visible_camera=False; f.hide_probe_plane=True
    # Mirror wall: five panels, thin seams, light strips above and below
    mm,t,p,N,L=nodes('Mirror'); p.inputs['Base Color'].default_value=(.86,.90,.92,1); p.inputs['Metallic'].default_value=1; p.inputs['Roughness'].default_value=.0
    ang=-TH; z0,z1=.16,2.72
    c=MIRROR+T*(-1.1); c.z=(z0+z1)/2; box((10.2,.006,z1-z0),c,mm,ang,0,'MirrorPanel')
    for i in range(-4,4): q=MIRROR+T*(i*1.46-.38)-D*.004; box((.007,.004,z1-z0),(q.x,q.y,(z0+z1)/2),steel,ang,0,'Seam')
    mid=MIRROR+T*(-1.1); box((10.4,.12,4.2),(*(mid+D*.075).xy,2.1),wall,ang,0,'MirrorWall')
    for z,h in((z0-.03,.045),(z1+.03,.045)): box((10.3,.04,h),(*(mid-D*.004).xy,z),steel,ang,.003)
    box((10.3,.02,.018),(*(mid-D*.03).xy,z1+.062),ledb,ang,0,'Led')
    pl=bpy.data.lightprobes.new('MirrorProbe','PLANE'); po=link(bpy.data.objects.new('MirrorProbe',pl)); po.location=(*(MIRROR+T*(-.9)-D*.03).xy,1.45); po.rotation_mode='QUATERNION'; po.rotation_quaternion=(-D).to_track_quat('Z','Y'); po.scale=(5.2,5.2,1); pl.influence_distance=.6; pl.clip_start=.02
    # Dumbbell rack, facing him
    def at(side,depth,z): q=MAN+T*side+D*depth; return Vector((q.x,q.y,z))
    TI=[(.42,.34),(.56,.62),(.68,.90)]  # depth from him, height
    a,b=-1.02,1.62
    for s in(a,(a+b)/2,b):
        beam(at(s,.34,.05),at(s,.84,.98),.06,.05,steel); beam(at(s,.86,.03),at(s,.86,.98),.06,.05,steel); beam(at(s,.28,.03),at(s,.90,.03),.07,.05,steel)
    dbm=[rubber,chrome,blue]; ms={k:dumbbell_mesh(k,dbm) for k in(10,12,14,16,18,20,22,24,26,28,30,32)}
    HELD=None; HELDL=None
    for ti,(dep,z) in enumerate(TI):
        for off,h in((-.075,-.012),(.075,.014)):
            beam(at(a-.02,dep+off,z-.098+h),at(b+.02,dep+off,z-.098+h),.028,.045,steel,.006)
        box((b-a+.05,.012,.05),(*at((a+b)/2,dep-.13,0).xy,z-.10),lime if ti==2 else blue,ang,.002)
        n=12; kg=[(24,26,28,30),(16,18,20,22),(14,20,16,12)][ti]
        for i in range(n):
            s=a+.13+i*(b-a-.26)/(n-1); k=kg[min(3,i*4//n)]
            mine=ti==2 and abs(s-.21)<.115 and HELD is None
            k=20 if mine else k; left=ti==2 and i==3   # the pair he takes: one at each side
            o=link(bpy.data.objects.new('Held' if mine else 'HeldL' if left else 'db',ms[k])); o.rotation_mode='QUATERNION'
            q=Matrix((D,-T,Vector((0,0,1)))).transposed().to_quaternion(); o.rotation_quaternion=q @ Vector((1,0,0)).rotation_difference(Vector((1,0,.09)).normalized()); o.location=at(s,dep,z-.098+.02+.082*(k/20)**(1/3))
            if mine: HELD=o
            if left: HELDL=o
            sgk=(k/20)**(1/3); e=.067+.078*sgk-.003
            for sg in(1,-1): label(str(k),.048*sgk,white,(sg*e,0,0),(math.pi/2,0,sg*math.pi/2),o)
    # Behind: power rack, bench, plates, bag. They sit out of focus.
    def plate(at_,r,w,mat): 
        o=link(bpy.data.objects.new('plate',lathe('pl',[(-w,.025,0),(-w,r*.35,0),(-w*.5,r*.4,0),(-w*.5,r*.82,0),(-w,r*.86,0),(-w,r*.97,0),(-w*.8,r,0),(w*.8,r,0),(w,r*.97,0),(w,r*.86,0),(w*.5,r*.82,0),(w*.5,r*.4,0),(w,r*.35,0),(w,.025,0)],[mat],48))); o.location=at_; return o
    def power(x,y,rot=0):
        o0=set(bpy.data.objects)
        for i in(-.62,.62):
            for j in(-.6,.6): beam((i,j,0),(i,j,2.35),.075,.075,steel,.008)
            beam((i,-.75,.04),(i,.75,.04),.075,.075,steel); beam((i,-.6,2.31),(i,.6,2.31),.075,.075,blue)
        beam((-.62,-.6,2.31),(.62,-.6,2.31),.075,.075,blue); beam((-.62,.6,2.31),(.62,.6,2.31),.05,.05,chrome)
        bar=link(bpy.data.objects.new('bar',lathe('bar',[(-1.1,0,0),(-1.1,.025,0),(-.68,.025,0),(-.68,.014,0),(.68,.014,0),(.68,.025,0),(1.1,.025,0),(1.1,0,0)],[chrome],20))); bar.location=(0,-.68,1.32)
        for s in(-1,1):
            plate((s*.74,-.68,1.32),.225,.028,blue); plate((s*.80,-.68,1.32),.225,.022,rubber); plate((s*.85,-.68,1.32),.16,.018,lime)
            box((.05,.14,.05),(s*.62,-.66,1.29),steel)
        box((.32,1.25,.07),(0,-.25,.45),pad,bevel=.02); box((.08,1.0,.06),(0,-.25,.38),steel); 
        for y_ in(-.75,.3): box((.45,.06,.06),(0,y_,.03),steel); box((.06,.06,.36),(0,y_,.2),steel)
        M=Matrix.Translation((x,y,0))@Matrix.Rotation(rot,4,'Z')
        for o in set(bpy.data.objects)-o0: o.matrix_world=M@o.matrix_basis
    power(-2.55,3.6,.35); power(-5.4,4.6,.35)
    for i in range(3): 
        x=-.75; beam((x,6.2,0),(x,6.2,1.3),.07,.07,steel) if i==0 else None
    for z in(.35,.75,1.12):
        for s in(-1,1): q=plate((-.75+s*.12,6.0,z),.225,.03,[blue,rubber,lime][int(z*3)%3]); q.rotation_euler[2]=math.pi/2
    # Back wall with tall windows
    Y=8.2; xs=[(-9,-7.4),(-6.0,-4.4),(-3.0,-1.4),(0,1.6)]
    glow=plain('Window',(.45,.66,1),.6,emit=3.6)
    box((24,.3,1.5),(0,Y,.75),wall,0,0); box((24,.3,1.4),(0,Y,4.6),wall,0,0)
    prev=-12
    for x0,x1 in xs+[(12,12)]: box((x0-prev,.3,2.6),((x0+prev)/2,Y,2.7),wall,0,0); prev=x1
    for x0,x1 in xs:
        box((x1-x0,.02,2.4),((x0+x1)/2,Y+.1,2.7),glow,0,0)
        for k in range(1,3): box((.05,.08,2.4),(x0+(x1-x0)*k/3,Y,2.7),steel,0,0)
        for z in(2.1,2.7,3.3): box((x1-x0,.08,.05),((x0+x1)/2,Y,z),steel,0,0)
    lw=box((.3,20,5),(-7.2,-2,2.5),wall,0,0,'LeftWall')
    # What the mirror sees behind him: another rack and tall light strips
    power(-4.6,-.9,math.pi/2+.2); power(-5.6,-4.2,math.pi/2)
    for y in(-7,-4.6,-2.2,.2,2.6): box((.03,.05,3.2),(-7.02,y,1.9),ledb if y in(-4.6,.2) else ledw,0,0,'Strip')
    box((24,.3,5),(0,-9,2.5),wall,0,0)
    # Ceiling: beams and light tubes
    for y in(-1,1.4,3.8,6.2): box((24,.16,.28),(0,y,3.75),steel,0,0)
    for x,y in((-3.4,1.2),(-3.4,4.4),(-.6,2.6),(-.6,5.6),(1.6,-1.8),(-2,-3.5),(3,-4.5),(.6,-5.5)): box((.07,1.7,.05),(x,y,3.35),ledw,0,0,'Tube')
    # Lights. All soft-edged, so shadows are soft.
    area('Key',(-2.0,-1.1,3.2),MAN+Vector((0,0,1.2)),105,.7,(1,.88,.74))
    area('Top',(*(MAN+D*.35+T*.1).xy,3.3),MAN+Vector((0,0,.9)),95,.55,(1,.92,.84),spread=120)
    area('Rim',(*(MAN+T*2.3-D*.4).xy,2.5),MAN+Vector((0,0,1.25)),190,.4,(.40,.62,1))
    area('Kick',(-2.6,2.3,2.0),MAN+Vector((0,0,1.1)),110,.8,(.35,.55,1))
    for i,(x0,x1) in enumerate(xs[1:]): spot('Shaft%d'%i,((x0+x1)/2,Y-.4,3.7),((x0+x1)/2+1.3,2.0,0),5200,13,(.60,.78,1),.06,.2)
    glass=bpy.data.collections.new('NoMirror')
    for o in sc.collection.objects:
        if o.type in('MESH','FONT') and not o.name.startswith('MirrorPanel'): glass.objects.link(o)
    for n_ in('Man','Shorts','Shoes','Hair','Brows','Lashes','Eyes'): 
        if n_ not in glass.objects: glass.objects.link(bpy.data.objects[n_])
    for o in sc.collection.objects:
        if o.type=='LIGHT': o.light_linking.receiver_collection=glass
    # The same dark room as seen from inside, so the mirror's floor matches the real one
    sp=bpy.data.lightprobes.new('RoomProbe','SPHERE'); so=link(bpy.data.objects.new('RoomProbe',sp)); so.location=(-1.5,-1.5,1.7); sp.influence_type='BOX'; sp.influence_distance=9; sp.falloff=.1; sp.clip_start=.1; sp.clip_end=40
    # Room light from the HDRI. Red and blue are swapped, which puts the photographed gym in the brand colours.
    w=bpy.data.worlds.new('Room'); sc.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear()
    n=lambda k:t.nodes.new('ShaderNode'+k); e=n('TexEnvironment'); e.image=img(W+'/dl/hdri/gym.hdr'); mp=n('Mapping'); tc=n('TexCoord'); mp.inputs['Rotation'].default_value[2]=math.radians(200)
    s=n('SeparateColor'); j=n('CombineColor'); bg=n('Background'); bg.inputs[1].default_value=.30; o=n('OutputWorld'); l=t.links.new
    l(tc.outputs['Generated'],mp.inputs[0]); l(mp.outputs[0],e.inputs[0]); l(e.outputs[0],s.inputs[0]); l(s.outputs[0],j.inputs[2]); l(s.outputs[1],j.inputs[1]); l(s.outputs[2],j.inputs[0]); l(j.outputs[0],bg.inputs[0]); l(bg.outputs[0],o.inputs[0])
    # Haze that catches the light, thickened unevenly with noise
    hz=bpy.data.materials.new('Haze'); hz.use_nodes=True; t=hz.node_tree; t.nodes.clear(); n=lambda k:t.nodes.new('ShaderNode'+k); o=n('OutputMaterial'); v=n('VolumeScatter'); v.inputs['Color'].default_value=(.75,.85,1,1); v.inputs['Anisotropy'].default_value=.62
    tc=n('TexCoord'); ns=n('TexNoise'); ns.inputs['Scale'].default_value=.55; ns.inputs['Detail'].default_value=3; r=n('MapRange'); r.inputs['From Min'].default_value=.35; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=.003; r.inputs['To Max'].default_value=.016
    t.links.new(tc.outputs['Object'],ns.inputs['Vector']); t.links.new(ns.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],v.inputs['Density']); t.links.new(v.outputs[0],o.inputs['Volume'])
    hb=box((18,14.5,4),(-1,1,2.01),hz,0,0,'Haze')
    # Camera
    cam=bpy.data.cameras.new('Cam'); co=link(bpy.data.objects.new('Cam',cam)); sc.camera=co; co.location=(0,-4.75,1.32); co.rotation_mode='QUATERNION'; co.rotation_quaternion=(Vector((-.30,0,1.10))-co.location).to_track_quat('-Z','Y'); cam.lens=35; cam.dof.use_dof=True; cam.dof.focus_distance=4.75; cam.dof.aperture_fstop=1.4
    return HELD,HELDL

def grade():
    # Bloom, cool shadows with warm skin, and darker corners
    sc=C.scene; sc.use_nodes=True; t=sc.node_tree; t.nodes.clear(); n=lambda k:t.nodes.new('CompositorNode'+k); l=t.links.new
    rl=n('RLayers'); g=n('Glare'); g.glare_type='BLOOM'; g.quality='MEDIUM'
    for a,v in(('Threshold',1.6),('Strength',.22),('Size',.55)):
        if a in g.inputs: g.inputs[a].default_value=v
    cb=n('ColorBalance'); cb.correction_method='LIFT_GAMMA_GAIN'; cb.lift=(.985,.995,1.03); cb.gamma=(.985,.99,1.015); cb.gain=(1.05,1.01,.97)
    import numpy as np
    r=sc.render; w,h=r.resolution_x,r.resolution_y; y,x=np.mgrid[0:h,0:w]; d=np.hypot((x/w-.56)*1.0,(y/h-.5)*.86); k=np.clip((d-.30)/.42,0,1); k=1-.42*k*k*(3-2*k)
    im=bpy.data.images.new('Vignette',w,h,float_buffer=True); px=np.ones((h,w,4),np.float32); px[...,:3]=k[...,None]; im.pixels.foreach_set(px.ravel()); im.pack(); v=n('Image'); v.image=im; m=n('MixRGB'); m.blend_type='MULTIPLY'; o=n('Composite')
    l(rl.outputs[0],g.inputs[0]); l(g.outputs[0],cb.inputs['Image']); l(cb.outputs[0],m.inputs[1]); l(v.outputs[0],m.inputs[2]); l(m.outputs[0],o.inputs[0])

def quality(samples=32,x=1280,y=720):
    sc=C.scene; r=sc.render; r.engine='BLENDER_EEVEE_NEXT'; r.resolution_x,r.resolution_y=x,y; r.fps=24
    e=sc.eevee; e.taa_render_samples=samples; e.use_raytracing=True; e.ray_tracing_options.resolution_scale='1'; e.use_fast_gi=True; e.fast_gi_method='AMBIENT_OCCLUSION_ONLY' if 0 else 'GLOBAL_ILLUMINATION'; e.fast_gi_distance=1.5
    e.use_shadows=True; e.shadow_ray_count=2; e.shadow_step_count=6; e.volumetric_tile_size='8'; e.volumetric_samples=64; e.use_volumetric_shadows=True; e.volumetric_start=.5; e.volumetric_end=16
    r.use_motion_blur=True; r.motion_blur_shutter=.4; e.motion_blur_steps=1; e.motion_blur_max=48
    sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast'; sc.view_settings.exposure=.25; grade()
