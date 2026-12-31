"""Pictures for the sections under the film, all taken in the same gym. stills.py -- scale samples shot..."""
import bpy,os,sys,math,random,time
from mathutils import Vector as V, Matrix
W=os.environ['W']; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import gym, look
from gym import box,beam,label,area,spot,plain,lathe,link,MAN,D,T
a=sys.argv[sys.argv.index('--')+1:]; SC=float(a[0]); SM=int(a[1]); O=bpy.data.objects
PEOPLE=('Man','Shirt','Shorts','Shoes','Quiff','Stubble','Brows','Lashes','Eyes')
def fresh():
    global O
    bpy.ops.wm.open_mainfile(filepath=W+'/work/scene.blend'); C=bpy.context.scene.camera; C.animation_data_clear(); O=bpy.data.objects; return bpy.context.scene,C
def cam(C,p,t,l,f=None,fs=2.0):
    C.location=p; C.rotation_mode='QUATERNION'; C.rotation_quaternion=(V(t)-V(p)).to_track_quat('-Z','Y'); C.data.lens=l; C.data.dof.use_dof=f is not None
    if f is not None: C.data.dof.focus_distance=(V(f)-V(p)).length; C.data.dof.aperture_fstop=fs
def hide(*pre):
    for o in O:
        if o.name.startswith(pre): o.hide_render=True
def people(on=False):
    for n in PEOPLE: O[n].hide_render=not on
def rackless():
    # hides the dumbbell rack: its frame, shelves and weights stand within this band in front of the mirror
    for o in O:
        if o.name.startswith(('db','Held')): o.hide_render=True; [setattr(c,'hide_render',True) for c in o.children]
        elif o.name.startswith('box') and o.type=='MESH':
            q=o.matrix_world.translation-MAN; s,d=q.dot(T),q.dot(D)
            if -1.3<s<1.9 and .2<d<1.0 and q.z<1.2: o.hide_render=True
def mirrorless():
    hide('Mirror','Seam','Led','RoomProbe')
    for o in O:   # and the frame around it
        if o.name.startswith('box') and abs((o.matrix_world.translation-gym.MIRROR).dot(D))<.12 and max(o.dimensions)>9: o.hide_render=True
def unlink_lights():
    if 'Fill' in O: bpy.data.objects.remove(O['Fill'])
    for o in O:
        if o.type=='LIGHT': o.light_linking.receiver_collection=None
def shoot(name,x=1600,y=900,film=False):
    sc=bpy.context.scene; gym.quality(SM,int(x*SC),int(y*SC)); sc.render.use_motion_blur=False; sc.render.film_transparent=film; s=sc.render.image_settings; s.file_format='PNG'; s.color_mode='RGBA' if film else 'RGB'
    if film: sc.use_nodes=False
    t=time.time(); sc.render.filepath=f'{W}/stills/{name}.png'; bpy.ops.render.render(write_still=True); print('SHOT',name,round(time.time()-t),flush=True)
def clone(frame,at,turn,size=1,shorts=None,tone=None,weights=False,flip=False,shirt=None):
    """A still copy of the lifter at some frame, put elsewhere in the room."""
    sc=bpy.context.scene; sc.frame_set(frame); dg=bpy.context.evaluated_depsgraph_get(); root=O['Rig'].pose.bones['root'].head; base=V((root.x,root.y,0)); out=[]
    face=O['Rig'].pose.bones['root'].matrix.to_3x3()
    M=Matrix.Translation(V(at))@Matrix.Rotation(turn,4,'Z')@Matrix.Diagonal((-size if flip else size,size,size,1))@Matrix.Translation(-base)
    for n in PEOPLE+(('Held','HeldL') if weights else ()):
        o=O[n]; e=o.evaluated_get(dg); m=bpy.data.meshes.new_from_object(e,depsgraph=dg); c=link(bpy.data.objects.new('Clone',m)); c.matrix_world=M@o.matrix_world
        for col,part in ((shorts,'Shorts'),(shirt,'Shirt'),(tone,'Man')):
            if col and n==part:
                q=m.materials[0].copy(); m.materials[0]=q
                if part=='Shorts': q.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*col,1)
                elif part=='Shirt': q.node_tree.nodes['Main'].outputs[0].default_value=(*col,1)
                else:
                    for k in q.node_tree.nodes:
                        if k.type=='HUE_SAT': k.inputs['Value'].default_value=col
        out.append(c)
    return out

# ---- the shots
def scanner():
    sc,C=fresh(); people(); rackless(); mirrorless(); unlink_lights()
    P=V((.62,-1.9,0)); blk=plain('Gloss',(.006,.008,.014),.18,0,.05,300); lime=O and bpy.data.materials['Lime']; steel=bpy.data.materials['Steel']; glow=plain('Pad2',(.03,.22,1),.4,emit=2.2); lg=plain('LimeGlow',(.42,.85,.05),.4,emit=7); w=bpy.data.materials['LedWhite']
    box((.10,.10,.98),P+V((0,.03,.49)),steel,0,.012); hd=box((.30,.045,.42),P+V((0,-.02,1.17)),blk,0,.02,'Term'); hd.rotation_euler=(math.radians(-14),0,0)
    fr=box((.315,.03,.435),P+V((0,.004,1.166)),steel,0,.02,'TermBack'); fr.rotation_euler=hd.rotation_euler
    ring=link(bpy.data.objects.new('Ring',lathe('Ring',[(-.004,.079,0),(.004,.079,0),(.004,.084,0),(-.004,.084,0),(-.004,.079,0)],[glow],64)))
    ring.parent=hd; ring.rotation_euler=(0,0,math.pi/2); ring.location=(0,-.0235,-.03)
    # gate: two glass wings with a lit edge
    gl,t,p,N,L=look.nodes('Glass'); p.inputs['Base Color'].default_value=(.2,.35,.7,1); p.inputs['Roughness'].default_value=.05; p.inputs['Alpha'].default_value=.16; gl.surface_render_method='BLENDED'
    for x in(-1.25,1.25+.62): pass
    for x,s in((-.62,1),(-2.02,-1)):
        box((.16,.95,1.02),(x,-1.15,.51),blk,0,.02); box((.03,.93,.012),(x,-1.15,1.026),lg,0,0); box((.52*1,.012,.86),(x-s*.34,-1.15,.53),gl,0,.004); box((.52,.014,.01),(x-s*.34,-1.15,.965),lg,0,0)
    area('TK',P+V((-.9,-1.5,2.2)),P+V((0,0,1.15)),26,.5,(.85,.92,1)); area('TR',P+V((1.0,.5,1.7)),P+V((0,0,1.1)),45,.3,(.35,.55,1))
    cam(C,P+V((-.62,-1.34,1.40)),P+V((-.27,0,1.12)),44,P+V((0,-.03,1.17)),1.6); shoot('scanner')
def lockers():
    sc,C=fresh(); people(); rackless(); mirrorless(); unlink_lights(); hide('Haze','Clone')
    navy=plain('LockNavy',(.012,.035,.16),.36,.35,.12,240); lime=plain('LockLime',(.40,.68,.03),.36,.2,.12,240); dark=bpy.data.materials['Steel']; white=bpy.data.materials['White']; X0,Y0=-2.4,-3.0; w,h=.46,.62
    box((8,.06,3),(0,Y0+.62,1.5),bpy.data.materials['Wall'],0,0); n=1
    for r in range(3):
        for c in range(11):
            x=X0+c*w; z=.16+h/2+(2-r)*h; me=lime if (r,c)==(1,7) else navy; dr=box((w-.014,.03,h-.014),(x,Y0,z),me,0,.006,'Door'); box((w,.5,h),(x,Y0+.27,z),dark,0,0)
            for k in range(4): box((.16,.006,.009),(x,Y0-.0155,z+h/2-.10-k*.024),dark,0,0)
            box((.022,.03,.10),(x+w/2-.055,Y0-.025,z-.02),bpy.data.materials['Chrome'],0,.004); label(str(n+7),.075,white if me is navy else bpy.data.materials['Rubber'],(x-w/2+.09,Y0-.0165,z-h/2+.075),(math.pi/2,0,0)); n+=1
    box((5.2,.34,.05),(-.2,Y0-.95,.46),bpy.data.materials['Pad'],0,.02); [box((.06,.28,.44),(x,Y0-.95,.22),dark,0,.004) for x in(-2.2,0,1.9)]
    q=gym.dumbbell_mesh(20,[bpy.data.materials[k] for k in('Rubber','Chrome','Blue')])
    for x,yy in((.95,-.42),(1.25,-.62)): o=link(bpy.data.objects.new('D',q)); o.location=(x,Y0+yy,.083); o.rotation_euler=(0,0,1.2+yy)
    box((8,.05,.03),(0,Y0-.1,2.16),bpy.data.materials['LedWhite'],0,0,'LedL')
    area('LK',(-.6,-5.6,3.0),(.4,Y0,1.0),130,.6,(.82,.90,1)); area('LW',(1.9,-4.6,2.4),(.9,Y0,1.1),60,.35,(1,.86,.68)); area('LB',(-3.6,-3.6,1.6),(0,Y0,.9),70,.3,(.3,.5,1))
    cam(C,(-1.35,-6.0,1.32),(-.02,Y0,1.02),40,(.9,Y0,1.1),2.8); shoot('lockers')
HOUR=dict(night=dict(win=(.06,.13,.42),we=.6,sh=(.28,.45,1),se=2600,world=.13,tube=0,led=9,key=0),
          dawn=dict(win=(1,.50,.20),we=3.4,sh=(1,.58,.26),se=9500,world=.20,tube=0,led=3,key=40),
          day=dict(win=(.80,.90,1),we=6.5,sh=(.92,.96,1),se=9500,world=.62,tube=3,led=0,key=120),
          dusk=dict(win=(.30,.13,.62),we=.8,sh=(.55,.30,.95),se=2600,world=.16,tube=16,led=13,key=170))
CREW=dict(night=(),dawn=('a','b'),day=('c',),dusk=('a','b','c','d','e'))
def room(which):
    sc,C=fresh(); rackless(); mirrorless(); unlink_lights(); h=HOUR[which]
    M=bpy.data.materials; em=lambda n,s,c=None:[setattr(M[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'],'default_value',s)]+([setattr(M[n].node_tree.nodes['Principled BSDF'].inputs[k],'default_value',(*c,1)) for k in('Emission Color','Base Color')] if c else [])
    em('Window',h['we'],h['win']); em('LedWhite',h['tube'] or .02); em('LedBlue',h['led'] or .02); sc.world.node_tree.nodes['Background'].inputs[1].default_value=h['world']
    for o in list(O):
        if o.type=='LIGHT':
            if o.name.startswith('Shaft'): o.data.energy=h['se']; o.data.color=h['sh']
            else: o.data.energy=0
    if h['key']:
        for x,y in((-3.4,1.0),(-.4,1.6),(1.8,.2)): area('Tu',(x,y,3.3),(x,y+.3,0),h['key'],1.4,(.86,.93,1),.25)
    # rack along the back, plates and a platform, so the wide view is full
    ms={k:gym.dumbbell_mesh(k,[M['Rubber'],M['Chrome'],M['Blue']]) for k in(14,20,26)}
    for i,(z,k) in enumerate(((.36,26),(.66,20),(.96,14))):
        box((4.6,.30,.05),(1.7,5.5+i*.2,z-.09),M['Lime'] if i==2 else M['Blue'],0,.004)
        for j in range(17): o=link(bpy.data.objects.new('D',ms[k])); o.location=(-.42+j*.265,5.5+i*.2,z+.015); o.rotation_euler=(0,0,math.pi/2)
    for x in(-.6,1.7,4.0): box((.06,.8,1.0),(x,5.8,.5),M['Steel'],0,.004)
    pw={'a':(150,(-1.0,1.15,0),R(-15),1.0,(.35,.55,.03),1.0,True,False,(.030,.034,.045)),'b':(335,(1.35,2.6,0),R(35),.97,(.05,.05,.06),1.5,False,True,(.42,.45,.50)),'c':(176,(.35,.35,0),R(-62),1.03,(.012,.09,.45),.75,True,False,(.030,.034,.045)),'d':(40,(-3.3,.9,0),R(5),1.0,(.30,.31,.34),1.25,False,False,(.010,.060,.36)),'e':(205,(2.9,3.0,0),R(-100),.98,(.30,.02,.03),.9,True,True,(.42,.45,.50))}
    for q in CREW[which]: clone(*[pw[q][k] for k in range(9)])
    people(); hide('Held'); cam(C,(1.05,-4.5,1.45),(-.70,3.0,1.18),28,(-.3,1.2,1.1),2.8); shoot('room-'+which)
R=math.radians
def coach():
    sc,C=fresh(); mirrorless(); rackless(); unlink_lights(); sc.frame_set(300); p=O['Rig'].pose.bones['spine01'].head.copy()
    area('CK',p+D*1.8+T*1.5+V((0,0,1.0)),p,60,.5,(1,.88,.76)); area('CB',p-D*1.0-T*1.4+V((0,0,.7)),p,60,.35,(.35,.55,1)); cam(C,p+D*2.5-T*1.05+V((0,0,-.02)),p+T*.56+V((0,0,.02)),50,p,1.6); shoot('coach')
def grip():
    sc,C=fresh(); mirrorless(); hide('Seam'); sc.frame_set(147); p=O['Held'].matrix_world.translation.copy(); q=O['HeldL'].matrix_world.translation.copy(); m=(p+q)/2
    area('GK',m+D*1.6+T*1.2+V((0,0,.9)),m,46,.35,(1,.9,.8)); area('GB',m+D*.2-T*1.7+V((0,0,.5)),m,60,.3,(.3,.52,1)); hide('Haze'); cam(C,m+D*1.75+T*.55+V((0,0,.10)),m-D*.1+V((0,0,-.03)),62,p,1.8); shoot('grip')
def rackrow():
    sc,C=fresh(); people(); sc.frame_set(10); q=MAN+D*.56+T*.35; cam(C,(q-D*.95-T*1.35+V((0,0,1.02))),(q+T*.5+V((0,0,.80))),50,(q-T*.25+V((0,0,.92))),1.6); shoot('rack')
def disc():
    sc,C=fresh(); 
    for o in O:
        if o.type in('MESH','FONT'): o.hide_render=True
    h=O['Held']; h.hide_render=False; [setattr(c,'hide_render',False) for c in h.children]; h.animation_data_clear(); h.location=(0,-2,1); h.rotation_mode='XYZ'; h.rotation_euler=(0,0,math.pi/2); unlink_lights()
    for o in O:
        if o.type=='LIGHT': o.data.energy=0
    area('A',(0,-5,1.2),(0,-2,1),60,2.5); area('B',(0,-4,4),(0,-2,1),30,2); C.data.type='ORTHO'; cam(C,(0,-4,1),(0,-2,1),50); C.data.ortho_scale=.172; shoot('disc',512,512,True)
S=dict(scanner=scanner,lockers=lockers,coach=coach,grip=grip,rack=rackrow,disc=disc)
for n in a[2:]: room(n[5:]) if n.startswith('room-') else S[n]()
