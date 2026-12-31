"""Camera moves between the areas of the gym. Scrolling the home page plays them.
travel.py -- outdir width samples frames area:in|out ...   (ONLY="0 35" in the environment renders just those frames)
Each area is left past a dark pillar close to the lens and the next one is entered from behind the same pillar, so the light can change unseen."""
import bpy,os,sys,math,time
from mathutils import Vector as V, Quaternion
W=os.environ['W']; here=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,here); import gym, repaint
a=sys.argv[sys.argv.index('--')+1:]; OUT=W+'/'+a[0]; WD=int(a[1]); SM=int(a[2]); N=int(a[3]); ONLY=[int(x) for x in os.environ.get('ONLY','').split()]; os.makedirs(OUT,exist_ok=True)
src=open(here+'/stills.py',encoding='utf-8').read(); src=src[:src.index('for n in a[2:]')].replace("SC=float(a[0]); SM=int(a[1])","SC=1; SM=1"); ns={'__file__':here+'/stills.py','__name__':'stills'}; exec(compile(src,'stills','exec'),ns)
# Metres from the resting camera, in its own axes: right, up, forward. Then turn (degrees, + is right) and tilt.
OUTS=dict(hero=((1.9,.05,.5),16,0),scanner=((1.5,.12,.9),20,0),lockers=((2.3,0,.35),14,0),rack=((.35,.30,1.75),10,3),coach=((1.6,.05,-.3),-12,0))
INS=dict(scanner=((-1.5,.0,-.5),-16,0),lockers=((-2.3,.05,-.2),-14,0),rack=((-1.2,.35,-.9),-14,-4),coach=((-1.6,.1,.2),16,0),**{'room-dawn':((-1.6,.75,1.7),-20,-6)})
SIGN={('hero','out'):'Check-in',('scanner','in'):'Check-in',('scanner','out'):'Lockers',('lockers','in'):'Lockers',('lockers','out'):'Weights',('rack','in'):'Weights',('rack','out'):'Trainers',('coach','in'):'Trainers',('coach','out'):'Main floor',('room-dawn','in'):'Main floor'}
ASIDE={('rack','out'):2.0,('room-dawn','in'):-3.2,('coach','in'):-.5}   # pillars that would be seen from the resting camera wait this far to the side
def freeze():
    for o in bpy.data.objects:
        for d in (o,o.data,getattr(o.data,'shape_keys',None) if o.type=='MESH' else None):
            if d and getattr(d,'animation_data',None): d.animation_data.action=None
def pillar(C,p,q,lens,text):
    """Stands straight in front of a camera at p looking along q, wide enough to fill the picture."""
    f=q@V((0,0,-1)); rise=f.z/math.hypot(f.x,f.y); f.z=0; f.normalize(); r=V((f.y,-f.x,0)); dist=.5; mid=p.z+rise*(dist-.0025); w=dist*36/lens*1.42; c=p+f*(dist+.11); ang=math.atan2(r.y,r.x)
    blk=gym.plain('Pillar',(.004,.006,.012),.5,.2,.05,60); glow=gym.plain('PillarLed',(.03,.22,1),.5,emit=5)
    gym.box((w,.22,6),(c.x,c.y,2),blk,ang,.004,'Pillar')
    n0=set(bpy.data.objects); wh=gym.plain('PillarText',(.80,.88,1),.5,emit=1.5); t=c-f*.1125; gym.label(text,w*.068,wh,(t.x,t.y,mid+w*.02),(math.pi/2,0,ang)); bl=gym.plain('PillarBar',(.42,.85,.05),.5,emit=1.6); gym.box((w*.10,.003,w*.012),(t.x,t.y,mid-w*.055),bl,ang,0,'Pillar')
    for s in(-1,1): e=c+r*(s*(w/2+.004))+f*.02; gym.box((.006,.05,6),(e.x,e.y,2),glow,ang,0,'Pillar')
    return r,[o for o in bpy.data.objects if o.name.startswith('Pillar')]+[o for o in set(bpy.data.objects)-n0 if o.type=='FONT']
def move(name,way):
    sc=bpy.context.scene; C=sc.camera; freeze(); p0=C.location.copy(); q0=C.rotation_quaternion.copy(); (d,turn,tilt)=(OUTS if way=='out' else INS)[name]
    def at(k):   # k: 0 at rest, 1 at the pillar
        f=q0@V((0,0,-1)); f.z=0; f.normalize(); r=V((f.y,-f.x,0)); p=p0+r*d[0]*k+V((0,0,d[1]*k))+f*d[2]*k
        return p,Quaternion((0,0,1),-math.radians(turn)*k)@q0@Quaternion((1,0,0),math.radians(tilt)*k)
    if name=='lockers': bpy.data.materials['LockLime'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.021,.034,.075,1)   # dark until the visitor has registered, like .join-shade on the page
    p,q=at(1); side,post=pillar(C,p,q,C.data.lens,SIGN[name,way]); shift=ASIDE.get((name,way),0); home=[o.location.copy() for o in post]; focus=C.data.dof.focus_distance if C.data.dof.use_dof else 4; C.data.dof.use_dof=True; C.data.animation_data_clear(); C.rotation_mode='QUATERNION'; C.animation_data_clear()
    for i in range(-1,N+1):
        s=min(1.04,max(0,i/(N-1))); k=min(1.04,.3*s*s+.7*s*s*(3-2*min(1,s)))   # starts gently, slows a little at the sign
        if way=='in': j=N-1-i
        else: j=i
        p,q=at(k); C.location=p; C.rotation_quaternion=q; C.keyframe_insert('location',frame=1001+j); C.keyframe_insert('rotation_quaternion',frame=1001+j)
        C.data.dof.focus_distance=focus+(.5-focus)*min(1,k)**4; C.data.dof.keyframe_insert('focus_distance',frame=1001+j)   # focus is pulled to the sign
        if shift:
            for o,h in zip(post,home): o.location=h+side*shift*(1-min(1,k)); o.keyframe_insert('location',frame=1001+j)
    for x in [C,C.data]+(post if shift else []):
        for fc in x.animation_data.action.fcurves:
            for kp in fc.keyframe_points: kp.interpolation='LINEAR'
    gym.quality(SM,WD,WD*9//16); sc.render.film_transparent=False; s_=sc.render.image_settings; s_.file_format='PNG'; s_.color_mode='RGB'; s_.compression=30; t=time.time()
    for i in range(N):
        path=f'{OUT}/{name}-{way}-{i:03d}.png'
        if os.path.exists(path): continue
        near=(i if way=='out' else N-1-i)/(N-1); sc.render.use_motion_blur=near<.78   # The sign stays sharp.
        if ONLY and i not in ONLY: continue
        sc.frame_set(1001+i); tmp=OUT+f'/_{name}{way}.png'
        if repaint.OLD: repaint.frame(tmp,path,f'{repaint.OLD}/{name}-{way}-{i:03d}.png')
        else: sc.render.filepath=tmp; bpy.ops.render.render(write_still=True); os.replace(tmp,path)
    print('MOVED',name,way,round(time.time()-t),'s',flush=True)
def hero(): ns['fresh']()   # past the last frame he stands still with his hands free
ns['S']['hero']=hero
for job in a[4:]:
    name,way=job.split(':'); ns['shoot']=lambda n,*x:move(name,way)
    if name=='hero': hero(); bpy.context.scene.frame_set(393); move(name,way)
    elif name.startswith('room-'): ns['room'](name[5:])
    else: ns['S'][name]()
