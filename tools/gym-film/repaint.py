"""After a change to the people only, renders just the part of a frame around them (and their reflection) and blends it into the
earlier frame. Set REUSE to the folder of the earlier frames and render.py and travel.py use this."""
import bpy,os,numpy as np
import gym
from mathutils import Vector as V
OLD=os.environ.get('REUSE'); WHO=('Man','Shirt','Shorts','Shoes','Quiff','Held','Clone')
def region(margin=.030):
    """The rectangle, in parts of the picture, that holds everybody who can be seen. None if nobody can."""
    sc=bpy.context.scene; C=sc.camera; dg=bpy.context.evaluated_depsgraph_get(); r=sc.render; pts=[]
    for o in bpy.data.objects:
        if o.type!='MESH' or o.hide_render or not o.name.startswith(WHO): continue
        m=o.evaluated_get(dg).data; p=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',p); p=p.reshape(-1,3)[::max(1,len(m.vertices)//3000)]; M=np.array(o.evaluated_get(dg).matrix_world); pts.append(p@M[:3,:3].T+M[:3,3])
    if not pts: return None
    p=np.concatenate(pts)
    if any(o.name.startswith('MirrorPanel') and not o.hide_render for o in bpy.data.objects): d=np.array(gym.D); p=np.concatenate([p,p-2*((p-np.array(gym.MIRROR))@d)[:,None]*d])
    q=np.array(C.evaluated_get(dg).matrix_world.inverted()); c=p@q[:3,:3].T+q[:3,3]; f=C.data.lens/C.data.sensor_width; front=c[:,2]<-.05; c=c[front]
    if not len(c): return None
    x=.5+f*c[:,0]/-c[:,2]; y=.5+f*(r.resolution_x/r.resolution_y)*c[:,1]/-c[:,2]; seen=(x>-.05)&(x<1.05)&(y>-.05)&(y<1.05)
    if not seen.any(): return None
    return max(0,x[seen].min()-margin),min(1,x[seen].max()+margin),max(0,y[seen].min()-margin*2),min(1,y[seen].max()+margin*1.8)
def load(p):
    i=bpy.data.images.load(p); i.colorspace_settings.name='Non-Color'; w,h=i.size; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h,w,4)
def frame(tmp,path,old):
    """Renders the current frame to path, reusing the picture old."""
    sc=bpy.context.scene; r=sc.render; g=region()
    if g is None: import shutil; shutil.copy(old,path); return 0
    r.use_border=True; r.use_crop_to_border=False; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=g; r.filepath=tmp; bpy.ops.render.render(write_still=True); r.use_border=False
    n,o=load(tmp),load(old); h,w=n.shape[:2]; e=max(6,w*.010)   # soft edge, except where the rectangle meets the edge of the picture
    ramp=lambda size,a,b:np.clip(np.minimum((np.arange(size)+.5-a*size-1.5)/e if a>0 else 9,(b*size-np.arange(size)-.5-1.5)/e if b<1 else 9)*np.ones(size),0,1)
    k=(ramp(h,g[2],g[3])[:,None]*ramp(w,g[0],g[1])[None])[...,None]; k=k*k*(3-2*k); out=o+(n-o)*k; out[...,3]=1
    i=bpy.data.images.new('out',w,h); i.colorspace_settings.name='Non-Color'; i.pixels.foreach_set(out.astype(np.float32).ravel()); i.filepath_raw=path+'.part.png'; i.file_format='PNG'; i.save(); bpy.data.images.remove(i); os.replace(path+'.part.png',path); return (g[1]-g[0])*(g[3]-g[2])
