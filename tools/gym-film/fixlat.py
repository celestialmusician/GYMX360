"""Pose correction: with the arms up, the sides of his chest follow the ribs, not the arms."""
import bpy, numpy as np
from mathutils import Vector as V
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
PROFILE=((-.40,-.34,-.28,-.22,-.16,-.12,-.08),(.165,.168,.181,.196,.205,.206,.206))
def add(rig,man,frame,show=False):
    sc=bpy.context.scene; sc.frame_set(frame); bpy.context.view_layer.update(); me=man.data; n=len(me.vertices); K=me.shape_keys
    base=np.empty(n*3); K.key_blocks[0].data.foreach_get('co',base); base=base.reshape(-1,3); cur=base.copy(); t=np.empty(n*3)
    for k in K.key_blocks[1:]:
        if k.value: k.data.foreach_get('co',t); cur+=(t.reshape(-1,3)-base)*k.value
    names=[g.name for g in man.vertex_groups]; bones={b.name:b for b in rig.data.bones}; use=[i for i,x in enumerate(names) if x in bones and bones[x].use_deform]; col={g:j for j,g in enumerate(use)}
    W=np.zeros((n,len(use)))
    for v in me.vertices:
        for g in v.groups:
            if g.group in col: W[v.index,col[g.group]]=g.weight
    W/=np.maximum(W.sum(1,keepdims=True),1e-9); B=np.array([np.array(rig.pose.bones[names[g]].matrix@bones[names[g]].matrix_local.inverted()) for g in use]); nm=[names[g] for g in use]
    h=np.c_[cur,np.ones(n)]; M0=np.einsum('vb,bij->vij',W,B); now=np.einsum('vij,vj->vi',M0,h)[:,:3]
    P=rig.pose.bones; mid=np.array(P['spine02'].head); up=np.array([0,0,1.]); sL,sR=np.array(P['upperarm01.L'].head),np.array(P['upperarm01.R'].head); lat=sL-sR; half=np.linalg.norm(lat)/2; lat/=2*half; cen=(sL+sR)/2; shz=cen[2]
    d=now-cen; l=d@lat; al=np.abs(l); z=now[:,2]-shz    # sideways and height, measured from between his shoulders
    print('half shoulder',round(half,3)); body=cur[:,2]>.9
    for q in np.arange(-.42,0,.03): k=body&(np.abs(z-q)<.015)&(al<.45); print('height',round(q,2),'widest torso',round(float(al[k].max()),3) if k.any() else None)
    # His lats spread: the side of the chest fills out to a full curve instead of a straight pull towards the arm
    zz=np.arange(-.42,-.10,.02); wd=np.array([al[body&(np.abs(z-q)<.014)&(al<.24)].max() for q in zz]); wd=np.convolve(np.pad(wd,1,'edge'),[.25,.5,.25],'valid'); w=np.interp(z,zz,wd); lim=np.interp(z,PROFILE[0],PROFILE[1])
    grow=np.maximum(0,lim/w-1); band=ss(-.40,-.30,z)*(1-ss(-.135,-.085,z)); off=(np.sign(l)*al*grow*ss(.42,1,al/w)*band*body*(al<w*1.03))[:,None]*lat
    e=np.empty(len(me.edges)*2,int); me.edges.foreach_get('vertices',e); e=e.reshape(-1,2); deg=np.bincount(e.ravel(),minlength=n)[:,None]
    for _ in range(6): s=np.zeros((n,3)); np.add.at(s,e[:,0],off[e[:,1]]); np.add.at(s,e[:,1],off[e[:,0]]); off=.45*off+.55*s/np.maximum(deg,1)
    loc=np.linalg.solve(M0[:,:3,:3],off[:,:,None])[:,:,0]
    print('lat fix, largest move mm',round(np.linalg.norm(off,axis=1).max()*1000),'points',int((np.linalg.norm(off,axis=1)>.002).sum()))
    q=man.shape_key_add(name='lat',from_mix=False); q.slider_min=0; q.slider_max=1; q.data.foreach_set('co',(base+loc).ravel()); q.value=0
    ac=K.animation_data.action; src=next(f for f in ac.fcurves if f.data_path=='key_blocks["fx"].value')
    import anim; fc=ac.fcurves.new('key_blocks["lat"].value'); fr=range(anim.END+1); fc.keyframe_points.add(len(fr)); co=np.empty(len(fr)*2); co[0::2]=fr; co[1::2]=[anim.act_at(f)['pose'] for f in fr]; fc.keyframe_points.foreach_set('co',co); fc.keyframe_points.foreach_set('interpolation',[1]*len(fr)); fc.update()
