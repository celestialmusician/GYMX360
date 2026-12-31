"""What makes the lifter look like someone: a sleeveless training shirt cut from his own body shape, a head of real hair strands
(short sides, longer swept-back top) and a trimmed beard. wear() runs after look.dress()."""
import bpy,bmesh,os,math,numpy as np
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
import look
O=bpy.data.objects
def ss(a,b,x): x=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return x*x*(3-2*x)
MOVING=('bi_','fx','lat')   # shapes that belong to the movement, not to the body
def shape(man):
    """His body as it is in the rest pose, all shaping included."""
    n=len(man.data.vertices); K=man.data.shape_keys.key_blocks; base=np.empty(n*3); K[0].data.foreach_get('co',base); cur=base.copy(); t=np.empty(n*3)
    for k in K[1:]:
        if k.value and not k.name.startswith(MOVING): k.data.foreach_get('co',t); cur+=(t-base)*k.value
    return cur.reshape(-1,3)
def in_group(o,name):
    i=o.vertex_groups[name].index; return np.array([any(g.group==i for g in v.groups) for v in o.data.vertices])
def poly_dist(y,z,P):
    """Distance to a closed outline in the side view, positive inside."""
    P=np.array(P); Q=np.roll(P,-1,0); p=np.stack([y,z],-1)[:,None]; e=(Q-P)[None]; w=p-P[None]; t=np.clip((w*e).sum(-1)/(e*e).sum(-1),0,1); d=np.linalg.norm(w-e*t[...,None],axis=-1).min(1)
    a,b=P[None,:,1],Q[None,:,1]; zz=z[:,None]; x=P[None,:,0]+(zz-a)/np.where(b==a,1,b-a)*(Q[None,:,0]-P[None,:,0]); ins=(((a>zz)!=(b>zz))&(y[:,None]<x)).sum(1)%2==1
    return np.where(ins,d,-d)
def noise(p,f,seed=0):
    r=np.random.default_rng(seed); o=0
    for k in range(5): d=r.normal(size=3); d/=np.linalg.norm(d); o=o+np.sin(p@d*f*(1+.35*k)+r.uniform(0,6.3)+1.3*np.sin(p@np.roll(d,1)*f*.7+k))
    return o/5
# Outlines seen from his side: y is front to back, z is up (metres)
HAIRLINE=[(-.30,1.789),(-.150,1.789),(-.124,1.784),(-.111,1.764),(-.103,1.744),(-.097,1.722),(-.095,1.694),(-.080,1.690),(-.071,1.712),(-.062,1.729),(-.036,1.731),(-.016,1.713),(-.010,1.680),(.001,1.654),(.016,1.642),(.06,1.636),(.30,1.636),(.30,2.0),(-.30,2.0)]
BEARD=[(-.097,1.705),(-.080,1.700),(-.076,1.660),(-.074,1.632),(-.090,1.606),(-.120,1.588),(-.200,1.582),(-.200,1.664),(-.158,1.664),(-.147,1.656),(-.132,1.650),(-.112,1.664)]
def lips(p): return np.sqrt((p[:,0]/.031)**2+((p[:,2]-1.6385)/.0135)**2)-1
def hair_at(p): return poly_dist(p[:,1],p[:,2]+.004*np.cos(np.clip(np.abs(p[:,0])/.05,0,1.6)*2.0)-.002,HAIRLINE)
def beard_at(p): return np.minimum(poly_dist(p[:,1],p[:,2],BEARD),np.where(p[:,1]<-.13,lips(p)*.02,1))
def paint(man,cur):
    """Tells the skin where hair and beard grow, and where it should be smooth."""
    a=man.data.color_attributes.get('Grow') or man.data.color_attributes.new('Grow','FLOAT_COLOR','POINT'); c=np.zeros((len(cur),4)); c[:,0]=ss(-.003,.012,hair_at(cur))*(cur[:,2]>1.6); c[:,1]=ss(-.002,.012,beard_at(cur))*(cur[:,2]>1.55); c[:,2]=ss(1.56,1.62,cur[:,2]); c[:,3]=1; a.data.foreach_set('color',c.ravel())
def surface(man,cur,skip=()):
    body=in_group(man,'body'); 
    for s in skip: body&=~in_group(man,s)
    man.data.calc_loop_triangles(); t=np.empty(len(man.data.loop_triangles)*3,int); man.data.loop_triangles.foreach_get('vertices',t); t=t.reshape(-1,3); return t[body[t].all(1)]
def normals(cur,tri):
    f=np.cross(cur[tri[:,1]]-cur[tri[:,0]],cur[tri[:,2]]-cur[tri[:,0]]); n=np.zeros_like(cur)
    for k in range(3): np.add.at(n,tri[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def sow(cur,tri,nrm,want,count,rng):
    """Roots spread evenly over the part of the skin where want(p) is above a random number."""
    A=np.linalg.norm(np.cross(cur[tri[:,1]]-cur[tri[:,0]],cur[tri[:,2]]-cur[tri[:,0]]),axis=1); keep=(cur[tri].mean(1)[:,2]>1.55); A=A*keep; i=rng.choice(len(tri),count,p=A/A.sum()); u=rng.random((count,2)); fl=u.sum(1)>1; u[fl]=1-u[fl]; w=np.c_[1-u.sum(1),u]
    p=(cur[tri[i]]*w[...,None]).sum(1); n=(nrm[tri[i]]*w[...,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True); k=want(p)>rng.random(count); return p[k],n[k]
def strands(name,rig,pts,rad,tint,mat):
    """pts: strands x points x 3. Each strand is a thin three-sided tube that follows the head."""
    S,N,_=pts.shape; t=np.gradient(pts,axis=1); t/=np.maximum(np.linalg.norm(t,axis=2,keepdims=True),1e-9); a=np.cross(t,np.array([.3,.2,.93])); a/=np.maximum(np.linalg.norm(a,axis=2,keepdims=True),1e-9); b=np.cross(t,a)
    v=np.stack([pts+(a*math.cos(q)+b*math.sin(q))*rad[...,None] for q in(0,2.094,4.189)],2).reshape(-1,3); s=np.arange(S)[:,None,None]*N*3; r=np.arange(N-1)[None,:,None]*3; c=np.arange(3)[None,None]; d=(c+1)%3
    f=np.stack(np.broadcast_arrays(s+r+c,s+r+d,s+r+3+d,s+r+3+c),-1).reshape(-1,4); m=bpy.data.meshes.new(name); m.vertices.add(len(v)); m.vertices.foreach_set('co',v.ravel()); m.loops.add(f.size); m.loops.foreach_set('vertex_index',f.ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start',np.arange(len(f))*4); m.polygons.foreach_set('use_smooth',np.ones(len(f),bool)); m.update(calc_edges=True)
    at=m.attributes.new('Strand','FLOAT_COLOR','POINT'); q=np.zeros((S,N,3,4)); q[...,0]=tint[:,None,None]; q[...,1]=np.linspace(0,1,N)[None,:,None]; q[...,3]=1; at.data.foreach_set('color',q.ravel())
    if name in O: bpy.data.objects.remove(O[name])
    o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); m.materials.append(mat); o.parent=rig; o.parent_type='BONE'; o.parent_bone='head'; bpy.context.view_layer.update(); o.matrix_world=Matrix.Identity(4); return o   # rides on the head bone: nothing to bend, so it renders fast
def hair_mat(name,dark,light,rough=.60):
    m,t,p,N,L=look.nodes(name); a=N('Attribute',attribute_name='Strand'); s=N('SeparateColor'); L(a.outputs['Color'],s.inputs[0]); r=look.ramp(N,.1,1,(*dark,1),(*light,1)); L(s.outputs[0],r.inputs[0])
    k=N('MapRange'); k.inputs['To Min'].default_value=.35; k.inputs['To Max'].default_value=1.15; L(s.outputs[1],k.inputs['Value']); x=N('Mix',data_type='RGBA',blend_type='MULTIPLY'); x.inputs[0].default_value=1; L(r.outputs[0],x.inputs[6]); L(k.outputs[0],x.inputs[7]); L(x.outputs[2],p.inputs['Base Color']); p.inputs['Roughness'].default_value=rough; p.inputs['Specular IOR Level'].default_value=.10; return m
def hair(man,rig,cur,count=75000):
    rng=np.random.default_rng(7); tri=surface(man,cur,('ears',)); nrm=normals(cur,tri); tree=BVHTree.FromPolygons([V(p) for p in cur],[tuple(map(int,t)) for t in tri])
    top=lambda p:ss(1.778,1.808,p[:,2]+.10*np.clip(-(p[:,1]+.07),0,.03)); p,n=sow(cur,tri,nrm,lambda p:np.where(hair_at(p)+.002*noise(p,260,3)>0,.55+.45*top(p),0),count,rng); d=np.maximum(hair_at(p),0); S=len(p); N=8
    T=top(p); front=ss(-.055,-.135,p[:,1]); side=np.sign(p[:,0])
    short=.0022+.0125*ss(0,.075,d)*ss(1.66,1.775,p[:,2]); long=(.030+.030*front)*(1-.45*ss(.030,.066,np.abs(p[:,0])))*ss(-.002,.014,d); ln=(short*(1-T)+long*T)*rng.uniform(.72,1.08,S)
    # Tufts: strands that end close together
    c=rng.choice(S,min(S,520),replace=False); from_=p[c]; near=np.empty(S,int)
    for i in range(0,S,4000): near[i:i+4000]=((p[i:i+4000,None]-from_[None])**2).sum(-1).argmin(1)
    tuft=rng.normal(size=(len(c),3))*.15; tl=rng.uniform(.82,1.15,len(c)); ln*=1+(tl[near]-1)*T
    up=np.array([0,0,1.]); comb=np.array([-.30,1.,0]); comb/=np.linalg.norm(comb); fall=np.array([0,.55,-.80]); fall=fall-n*(n@fall)[:,None]; fall/=np.maximum(np.linalg.norm(fall,axis=1,keepdims=True),1e-6)
    P=np.empty((S,N,3)); P[:,0]=p-n*.0018; x=P[:,0].copy(); wild=rng.normal(size=(S,3))*.045; lay=rng.random(S)
    for j in range(1,N):
        s=(j-.5)/(N-1); q=(n*np.array([.45,.75,.75])+up*(.25+.75*front)[:,None]+np.array([0,-.25,0])*front[:,None])*(1-s)**1.1+(comb+up*(.30*front-.42*s)[:,None])*(.22+1.25*s)
        q+=tuft[near]*(.4+s)+wild; q/=np.linalg.norm(q,axis=1,keepdims=True); g=n*.35+fall+wild*.8; g/=np.linalg.norm(g,axis=1,keepdims=True); q=q*T[:,None]+g*(1-T)[:,None]; q/=np.linalg.norm(q,axis=1,keepdims=True); x=x+q*(ln/(N-1))[:,None]
        # draw the tips of a tuft together, then keep everything outside the skull
        goal=np.zeros((len(c),3)); np.add.at(goal,near,x); goal/=np.maximum(np.bincount(near,minlength=len(c)),1)[:,None]; x=x+(goal[near]-x)*(.22*s*T)[:,None]
        floor=.0006+T*lay*(.004+.010*s)*np.clip(ln/.03,0,1.2)
        for i in range(S):
            h,m,_,_=tree.find_nearest(V(x[i]))
            if h is None: continue
            e=(V(x[i])-h).dot(m)
            if e<floor[i]: x[i]+=np.array(m)*(floor[i]-e)
        P[:,j]=x
    rad=(np.linspace(1,.30,N)[None]*np.where(T>.5,.00030,.00024)[:,None]); print('hair strands',S)
    return strands('Quiff',rig,P,rad,np.clip(rng.normal(.4,.22,S)+.25*(tl[near]-1),0,1),hair_mat('HairStrand',(.0055,.0034,.0024),(.028,.015,.0085)))
def beard(man,rig,cur,count=190000):
    rng=np.random.default_rng(3); tri=surface(man,cur); nrm=normals(cur,tri); p,n=sow(cur,tri,nrm,lambda p:ss(-.001,.013,beard_at(p)+.002*noise(p,300,5))*.8*(p[:,2]<1.71),count,rng); S=len(p); fall=np.array([0,.10,-1.])
    fall=fall-n*(n@fall)[:,None]; q=n*.55+fall*.8+rng.normal(size=(S,3))*.22; q/=np.linalg.norm(q,axis=1,keepdims=True); ln=.0042*rng.uniform(.6,1.2,S); P=np.stack([p-n*.0009+q*(ln*s)[:,None]-n*(ln*.25*s*s)[:,None] for s in(0,.5,1)],1); print('beard strands',S)
    return strands('Stubble',rig,P,np.array([1,.8,.35])[None]*np.full((S,1),.00015),np.clip(rng.normal(.35,.2,S),0,1),hair_mat('BeardStrand',(.012,.0075,.005),(.045,.026,.016),.5))
# ---- the shirt
NECK_Z,ARM_Z=1.535,1.285
def cut(p):
    """How far a point of his body is inside the outline of the shirt, in metres. Zero is the seam."""
    x,y,z=np.abs(p[:,0]),p[:,1],p[:,2]; k=ss(-.075,.02,y); deep=.122*(1-k)+.070*k; e=np.where(z<NECK_Z,(np.sqrt((x/.082)**2+((z-NECK_Z)/deep)**2)-1)*.080,x-.082)   # neckline, lower at the front
    u=np.clip((NECK_Z+.01-z)/(NECK_Z+.01-ARM_Z),0,1.3); edge=.142+.012*k-.010*np.sin(np.pi*np.clip(u,0,1))+.115*np.clip(u,0,1.3)**4.5; a=np.where(z>ARM_Z-.03,edge-x,.1)   # armholes
    h=z-(1.000+.012*np.cos(np.clip(x/.17,0,1)*np.pi)+.0*y); return np.minimum(np.minimum(e,a),h)
def shirt(man,rig,cur,shorts):
    if 'Shirt' in O: bpy.data.objects.remove(O['Shirt'])
    o=man.copy(); o.data=man.data.copy(); o.name='Shirt'; bpy.context.scene.collection.objects.link(o); body=in_group(man,'body'); tri=surface(man,cur); skin=BVHTree.FromPolygons([V(p) for p in cur],[tuple(map(int,t)) for t in tri]); nr=normals(cur,tri)
    b=bmesh.new(); b.from_mesh(o.data); lc=b.verts.layers.float_vector.new('rest'); ln=b.verts.layers.float_vector.new('nrm'); b.verts.ensure_lookup_table()
    for i,v in enumerate(b.verts): v[lc]=cur[i]; v[ln]=nr[i]
    bmesh.ops.delete(b,geom=[v for i,v in enumerate(b.verts) if not body[i] or not(.90<cur[i][2]<1.62) or abs(cur[i][0])>.30],context='VERTS')
    bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=1,use_grid_fill=True)
    def field(): 
        f=cut(np.array([v[lc] for v in b.verts])); return np.where(np.abs(f)<.0016,0,f)
    b.verts.index_update(); f=field(); F={v:f[v.index] for v in b.verts}
    for e in b.edges[:]:
        p,q=e.verts
        if F[p]*F[q]<0: _,v=bmesh.utils.edge_split(e,p,F[p]/(F[p]-F[q])); F[v]=0
    for fc in b.faces[:]:
        z=[v for v in fc.verts if F[v]==0]
        if len(z)>=2 and any(F[v]>0 for v in fc.verts) and any(F[v]<0 for v in fc.verts):
            for i in range(len(z)):
                r=[w for w in z if w is not z[i] and not any(w in e.verts for e in z[i].link_edges)]
                if r:
                    try: bmesh.utils.face_split(fc,z[i],r[0])
                    except ValueError: pass
                    break
    bmesh.ops.delete(b,geom=[v for v in b.verts if F[v]<0],context='VERTS')
    # Only the piece around his chest is shirt
    s=min(b.verts,key=lambda v:(v[lc]-V((0,-.16,1.33))).length); seen={s}; todo=[s]
    while todo:
        for e in todo.pop().link_edges:
            for w in e.verts:
                if w not in seen: seen.add(w); todo.append(w)
    bmesh.ops.delete(b,geom=[v for v in b.verts if v not in seen],context='VERTS'); bmesh.ops.triangulate(b,faces=[x for x in b.faces if len(x.verts)>4]); b.verts.index_update(); b.verts.ensure_lookup_table()
    R=np.array([v[lc] for v in b.verts]); Nn=np.array([v[ln] for v in b.verts]); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True); E=np.array([[v.index for v in e.verts] for e in b.edges]); deg=np.bincount(E.ravel(),minlength=len(R))[:,None]; rim=np.array([v.is_boundary for v in b.verts])
    def soft(X,k,pin=None):
        s=np.zeros_like(X); np.add.at(s,E[:,0],X[E[:,1]]); np.add.at(s,E[:,1],X[E[:,0]]); Y=X+(s/deg-X)*k
        if pin is not None: Y[pin]=X[pin]
        return Y
    z=R[:,2]; gap=.0045+.009*ss(1.30,1.10,z)+.006*ss(1.10,.98,z)+.017*np.exp(-((z-1.165)/.075)**2); P=R+Nn*gap[:,None]
    dg=bpy.context.evaluated_depsgraph_get(); sh=shorts.evaluated_get(dg).to_mesh(); st=BVHTree.FromPolygons([v.co for v in sh.vertices],[tuple(q.vertices) for q in sh.polygons])
    def clear(P,k):
        for i in range(len(P)):
            for t,g in((skin,gap[i]*k),(st,.006)):
                if t is st and R[i][2]>1.10: continue
                h,n,_,d=t.find_nearest(V(P[i]))
                if h is not None and d<.08:
                    e=(V(P[i])-h).dot(n)
                    if e<g: P[i]+=np.array(n)*(g-e)
        return P
    for j in range(44):   # The cloth pulls straight over hollows such as the spine and the abs.
        P=soft(P,.6,rim)
        if j%5==4: P=clear(P,.8)
    a=np.arctan2(R[:,0],-(R[:,1]+.03)); low=ss(1.24,1.06,z); fold=.0030*low*np.sin(z*95+2.2*np.sin(a*2+.6)+1.5*noise(R,14,2))*(.5+.5*noise(R,11,8))+.0022*np.sin((z*.8+np.abs(R[:,0])*1.1)*70+2*noise(R,10,4))*ss(1.42,1.30,z)*ss(1.12,1.22,z)*ss(.06,.13,np.abs(R[:,0]))
    P=P+Nn*fold[:,None]; P=clear(P,.7); P=soft(P,.35,rim); P=clear(P,.7); shorts.evaluated_get(dg).to_mesh_clear()
    # Even seams: each edge is smoothed along itself, and the trim is measured from there
    be=np.array([[v.index for v in e.verts] for e in b.edges if e.is_boundary]); bd=np.maximum(np.bincount(be.ravel(),minlength=len(R)),1)[:,None]
    for j in range(14):
        s_=np.zeros_like(P); np.add.at(s_,be[:,0],P[be[:,1]]); np.add.at(s_,be[:,1],P[be[:,0]]); Y=P+(s_/bd-P)*(.62 if j%2==0 else -.42); P[rim]=Y[rim]
    P=clear(P,.7)
    for j in range(3):   # and the back hangs straight across from side to side
        lowb=np.flatnonzero((R[:,2]<1.13)&(P[:,1]>0)&(np.abs(P[:,0])<.12))
        for i in lowb:
            if abs(P[i,0])>.075: continue
            q=lowb[(np.abs(P[lowb,2]-P[i,2])<.012)]; P[i,1]=max(P[i,1],P[q,1].max()-.05*P[i,0]**2/.075-.0006)
        P=soft(P,.3)
    A,B_=P[be[:,0]],P[be[:,1]]; ab=B_-A; w=np.empty(len(P))
    for i in range(0,len(P),500): q=P[i:i+500,None]-A[None]; t=np.clip((q*ab).sum(-1)/np.maximum((ab*ab).sum(-1),1e-12),0,1); w[i:i+500]=np.linalg.norm(q-ab[None]*t[...,None],axis=-1).min(1)
    D=P-R; lay=[b.verts.layers.shape[k.name] for k in o.data.shape_keys.key_blocks]
    for i,v in enumerate(b.verts):
        for l in lay: v[l]=v[l]+V(D[i])
        v.co=v.co+V(D[i])
    ls=b.verts.layers.float.new('seam')
    for i,v in enumerate(b.verts): v[ls]=max(0,w[i])
    for q in b.faces: q.smooth=True; q.material_index=0
    b.to_mesh(o.data); b.free(); o.data.materials.clear(); o.data.materials.append(shirt_mat())
    for m in list(o.modifiers):
        if m.type=='MASK': o.modifiers.remove(m)
    t=o.modifiers.new('Cloth','SOLIDIFY'); t.thickness=.0026; t.offset=1; t.use_even_offset=False; t.use_rim=True; o.modifiers.move(o.modifiers.find('Cloth'),1); print('shirt points',len(R)); return o
COLOUR=dict(main=(.010,.060,.36),trim=(.36,.66,.02),print=(.80,.84,.90))
def shirt_mat():
    m,t,p,N,L=look.nodes('ShirtMat'); at=N('Attribute',attribute_name='rest'); se=N('Attribute',attribute_name='seam'); xyz=N('SeparateXYZ'); L(at.outputs['Vector'],xyz.inputs[0])
    def math_(op,a,b=None,clamp=False):
        n=N('Math',operation=op,use_clamp=clamp)
        for i,v in enumerate((a,b)):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: L(v,n.inputs[i])
        return n.outputs[0]
    def over(base,fac,col):
        x=N('Mix',data_type='RGBA'); L(fac,x.inputs[0])
        for i,v in((6,base),(7,col)):
            if isinstance(v,tuple): x.inputs[i].default_value=v
            else: L(v,x.inputs[i])
        return x.outputs[2]
    main=N('RGB'); main.label=main.name='Main'; main.outputs[0].default_value=(*COLOUR['main'],1); trim=N('RGB'); trim.label=trim.name='Trim'; trim.outputs[0].default_value=(*COLOUR['trim'],1); pr=N('RGB'); pr.label=pr.name='Print'; pr.outputs[0].default_value=(*COLOUR['print'],1)
    n=N('TexNoise',in_Scale=1400,in_Detail=1); L(at.outputs['Vector'],n.inputs['Vector']); mel=N('Mix',data_type='RGBA',blend_type='MULTIPLY'); mel.inputs[0].default_value=.35; L(main.outputs[0],mel.inputs[6]); L(n.outputs['Fac'],mel.inputs[7]); col=mel.outputs[2]
    # The name of the gym, between his shoulders and across his chest
    def logo(cx,cz,w,back):
        h=w*122/1212; u=math_('ADD',math_('DIVIDE',math_('SUBTRACT',xyz.outputs[0],cx),-w if back else w),.5); v=math_('ADD',math_('DIVIDE',math_('SUBTRACT',xyz.outputs[2],cz),h),.5); c=N('CombineXYZ'); L(u,c.inputs[0]); L(v,c.inputs[1]); i=N('TexImage',image=look.img(os.path.join(os.path.dirname(os.path.abspath(__file__)),'logo.png')),extension='CLIP'); L(c.outputs[0],i.inputs['Vector']); side=math_('GREATER_THAN' if back else 'LESS_THAN',xyz.outputs[1],-.02); sp=N('SeparateColor'); L(i.outputs['Color'],sp.inputs[0]); lime=math_('SUBTRACT',1.0,sp.outputs[0],True); return math_('MULTIPLY',i.outputs['Alpha'],side),lime
    for cx,cz,w,bk in((0,1.385,.240,True),(0,1.352,.185,False)):
        f,l=logo(cx,cz,w,bk); col=over(col,f,over(pr.outputs[0],l,trim.outputs[0]))
    edge=math_('LESS_THAN',se.outputs['Fac'],.0075); col=over(col,edge,trim.outputs[0]); L(col,p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=.78; p.inputs['Sheen Weight'].default_value=.25; p.inputs['Sheen Roughness'].default_value=.4; p.inputs['Specular IOR Level'].default_value=.25
    mp=N('Mapping'); mp.inputs['Scale'].default_value=(1,1,1.7); L(at.outputs['Vector'],mp.inputs['Vector']); f1=N('TexNoise',in_Scale=11,in_Detail=3,in_Distortion=1.2); L(mp.outputs[0],f1.inputs['Vector']); b1=N('Bump',in_Strength=.30,in_Distance=.010); L(f1.outputs['Fac'],b1.inputs['Height'])
    st=N('MapRange'); st.inputs['From Min'].default_value=.0065; st.inputs['From Max'].default_value=.0085; st.inputs['To Min'].default_value=1; st.inputs['To Max'].default_value=0; L(se.outputs['Fac'],st.inputs['Value']); b2=N('Bump',in_Strength=.6,in_Distance=.0014); L(st.outputs[0],b2.inputs['Height']); L(b1.outputs[0],b2.inputs['Normal'])
    b3=N('Bump',in_Strength=.20,in_Distance=.0005); L(n.outputs['Fac'],b3.inputs['Height']); L(b2.outputs[0],b3.inputs['Normal']); L(b3.outputs[0],p.inputs['Normal']); return m
def wear():
    global O; O=bpy.data.objects   # a file may have been opened since the import
    man,rig=O['Man'],O['Rig']; pose=rig.data.pose_position; rig.data.pose_position='REST'; bpy.context.view_layer.update(); cur=shape(man); paint(man,cur)
    shirt(man,rig,cur,O['Shorts']); hair(man,rig,cur); beard(man,rig,cur)
    if 'Hair' in O: bpy.data.objects.remove(O['Hair'])   # the old cap of flat hair
    g=bpy.data.collections.get('NoMirror')   # the things the lights of the room shine on
    for n in('Shirt','Quiff','Stubble'):
        if g and n not in g.objects: g.objects.link(O[n])
    rig.data.pose_position=pose; bpy.context.view_layer.update()
