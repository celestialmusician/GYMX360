"""Test pictures of the lifter alone in a plain studio, standing in his rest pose. portrait.py -- out.png size samples view..."""
import bpy,os,sys,math,numpy as np
from mathutils import Vector as V
W=os.environ['W']; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import look,gym
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.open_mainfile(filepath=os.environ.get('MAN',W+'/work/human.blend')); look.dress()
try: import outfit; outfit.wear()
except ModuleNotFoundError: pass
sc=bpy.context.scene; S=int(a[1]); rig=bpy.data.objects['Rig']; hd=rig.data.bones['head'].head_local; print('HEAD',hd[:],rig.data.bones['head'].tail_local[:])
w=sc.world or bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.25,.32,.5,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
gym.grade=lambda:None; c=bpy.data.objects.new('C',bpy.data.cameras.new('C')); sc.collection.objects.link(c); sc.camera=c; c.rotation_mode='QUATERNION'
VIEW=dict(face=(0,0,'h'),three=(38,.02,'h'),side=(88,.0,'h'),rear=(150,.12,'h'),top=(20,.45,'h'),front=(0,0,'b'),backq=(145,0,'b'),back=(180,0,'b'),sideb=(90,0,'b'))
ims=[]
for n in a[3:]:
    ang,up,k=VIEW[n]; A=math.radians(ang); m=V((0,hd.y-.03,hd.z+.095)) if k=='h' else V((0,0,1.22)); f=V((math.sin(A),-math.cos(A),0)); s=V((math.cos(A),math.sin(A),0)); dist=1.5 if k=='h' else 3.6; q=dist/1.5
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
    gym.area('K',m+(f*1.1+s*.9+V((0,0,.6)))*q,m,34*q*q,.5*q,(1,.93,.85)); gym.area('F',m+(f*1.2-s*1.1)*q,m,8*q*q,.7*q,(.7,.84,1)); gym.area('R',m+(-f*.9-s*.9+V((0,0,.6)))*q,m,40*q*q,.4*q,(.6,.75,1)); gym.area('R2',m+(-f*.9+s*1.0+V((0,0,.6)))*q,m,30*q*q,.4*q,(1,1,1))
    c.location=m+f*dist+V((0,0,up)); c.rotation_quaternion=(m-c.location).to_track_quat('-Z','Y'); c.data.lens=135 if k=='h' else 85
    gym.quality(int(a[2]),S,S); sc.render.use_motion_blur=False; sc.view_settings.exposure=.2; sc.render.filepath=W+f'/port/_{os.getpid()}.png'; bpy.ops.render.render(write_still=True); i=bpy.data.images.load(sc.render.filepath); ims.append(np.array(i.pixels[:],np.float32).reshape(S,S,4)); bpy.data.images.remove(i); os.remove(sc.render.filepath)
o=np.concatenate(ims,1); q=bpy.data.images.new('o',o.shape[1],S); q.pixels=o.ravel(); q.filepath_raw=W+'/port/'+a[0]; q.file_format='PNG'; q.save(); print('OK')
