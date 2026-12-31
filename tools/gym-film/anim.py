# The performance: walk in, take a dumbbell, curl, flex. Every pose is solved here and written as keyframes.
import bpy, math, numpy as np
from mathutils import Vector as V, Matrix, Quaternion as Q
import gym
FPS=24; LOOP0=5.25; LOOP=9.5; INTRO_F=round(LOOP0*FPS); LOOP_F=round(LOOP*FPS)
R=math.radians; FWD=V((0,-1,0)); UP=V((0,0,1)); RT=V((-1,0,0))   # the body in its rest pose
def ss(a,b,x): x=min(1,max(0,(x-a)/(b-a))); return x*x*x*(x*(6*x-15)+10)
def mix(a,b,k): return a+(b-a)*k
def frame(x,n): # rotation with x as first axis and n (made square) as second
    x=x.normalized(); n=(n-x*n.dot(x)).normalized(); return Matrix((x,n,x.cross(n))).transposed()
def q_between(x0,n0,x1,n1): return (frame(x1,n1)@frame(x0,n0).transposed()).to_quaternion()
def axis(a,d): return Q(a,R(d))
def pchip(xs,ys,x):
    xs=np.array(xs,float); ys=np.array(ys,float); h=np.diff(xs); d=np.diff(ys)/h; m=np.zeros(len(xs)); 
    for i in range(1,len(xs)-1): m[i]=0 if d[i-1]*d[i]<=0 else 2*d[i-1]*d[i]/(d[i-1]+d[i])
    m[0]=d[0]; m[-1]=0 if abs(ys[-1]-ys[-2])<1e-9 or True else d[-1]
    if x<=xs[0]: return float(ys[0]+(x-xs[0])*m[0])
    if x>=xs[-1]: return float(ys[-1])
    i=int(np.searchsorted(xs,x)-1); t=(x-xs[i])/h[i]
    return float((2*t**3-3*t*t+1)*ys[i]+(t**3-2*t*t+t)*h[i]*m[i]+(-2*t**3+3*t*t)*ys[i+1]+(t**3-t*t)*h[i]*m[i+1])

class Body:
    def __init__(s,rig):
        s.rig=rig; s.b=rig.data.bones; s.order=[b for b in s.b if True]
        s.h={b.name:b.head_local.copy() for b in s.b}; s.R={b.name:b.matrix_local.copy() for b in s.b}
        s.Ri={k:m.inverted() for k,m in s.R.items()}
        s.keys={}; s.reset()
        s.arm={}
        for d in 'LR':
            sh,el,wr=s.h['upperarm01.'+d],s.h['lowerarm01.'+d],s.h['wrist.'+d]; u,f=(el-sh),(wr-el)
            idx,pk=s.h['finger2-1.'+d],s.h['finger5-1.'+d]; mid=s.h['finger3-1.'+d]; hd=(mid-wr).normalized(); lat=(pk-idx); lat=(lat-hd*lat.dot(hd)).normalized()
            n=hd.cross(lat); fold=(f-u.normalized()*f.dot(u.normalized())).normalized()
            tip=(s.b['finger3-2.'+d].head_local-mid).normalized(); th=s.h['finger1-3.'+d]-wr
            if n.dot(th)<0: n=-n   # palm side, where the thumb is
            s.arm[d]=dict(u=u.length,f=f.length,u0=u.normalized(),f0=f.normalized(),v0=fold,hd=hd,lat=lat,n=n,grip=(mid-wr)*.90+n*.034)
        s.leg={}
        for d in 'LR':
            hp,kn,an=s.h['upperleg01.'+d],s.h['lowerleg01.'+d],s.h['foot.'+d]; s.leg[d]=dict(t=(kn-hp).length,c=(an-kn).length,t0=(kn-hp).normalized(),c0=(an-kn).normalized())
    def reset(s): s.Q={}; s.M={}
    def head(s,n):
        p=s.b[n].parent
        return s.h[n].copy() if p is None else s.mat(p.name)@s.Ri[p.name]@s.h[n]
    def mat(s,n):
        if n in s.M: return s.M[n]
        p=s.b[n].parent
        if n=='root': m=Matrix.Translation(s.hip)@(s.Q['root'].to_matrix()@s.R[n].to_3x3()).to_4x4()
        elif n in s.Q: m=Matrix.Translation(s.head(n))@(s.Q[n].to_matrix()@s.R[n].to_3x3()).to_4x4()
        else: m=s.mat(p.name)@s.Ri[p.name]@s.R[n]
        s.M[n]=m; return m
    def set(s,n,q): s.Q[n]=q
    def bake(s,fr):
        for b in s.b:
            n=b.name
            if n not in s.Q: continue
            base=s.R[n] if b.parent is None else s.mat(b.parent.name)@s.Ri[b.parent.name]@s.R[n]
            B=base.inverted()@s.mat(n); s.keys.setdefault(n,{})[fr]=(B.to_translation(),B.to_quaternion())

def twist_split(b,d,name,q_from,q_to,k): b.set(name+'.'+d,q_from.slerp(q_to,k))

def solve_arm(b,d,chest,P,ik=None):
    """P: a abduct, f forward (deg), v fold direction, flex, tau (0 palm up, 90 neutral), w wrist bend, clav (raise, fwd)."""
    A=b.arm[d]; sg=1 if d=='R' else -1; lat=RT*sg
    cq=chest@axis(FWD,P['clav'][0]*sg)@axis(UP,-P['clav'][1]*sg)
    b.set('clavicle.'+d,cq); b.set('shoulder01.'+d,cq)
    a,f=R(P['a']),R(P['f'])
    u=(lat*math.sin(a)+FWD*math.sin(f)*math.cos(a)-UP*math.cos(f)*math.cos(a)); u=(chest@u).normalized(); v=chest@(FWD*P['v'][0]+lat*P['v'][1]+UP*P['v'][2]); v=(v-u*v.dot(u)).normalized()
    ph=R(P['flex']); sh=b.head('upperarm01.'+d)
    def hand_q(u,v,ph,tau,w):
        fo=u*math.cos(ph)+v*math.sin(ph); pal=-u*math.sin(ph)+v*math.cos(ph); med=fo.cross(pal)*(-1 if d=='R' else 1)
        n=pal*math.cos(R(tau))+med*math.sin(R(tau)); hd=fo*math.cos(R(w))+n*math.sin(R(w)); n=n*math.cos(R(w))-fo*math.sin(R(w)); return fo,pal,q_between(A['hd'],A['n'],hd,n)
    fo,pal,hq=hand_q(u,v,ph,P['tau'],P['w'])
    if ik and ik['k']>0:
        k=ik['k']; g=sh+u*A['u']+fo*A['f']+hq@A['grip']; hq=hq.slerp(ik['q'] if hq.dot(ik['q'])>=0 else -ik['q'],k); g=g.lerp(ik['p'],k)+UP*ik.get('up',0)
        w=g-hq@A['grip']; t=w-sh; L=min(t.length,(A['u']+A['f'])*.995); t.normalize(); c=(A['u']**2+L*L-A['f']**2)/(2*A['u']*L); pole=chest@(-FWD*.75+lat*.55-UP*.35); e0=u-t*u.dot(t); pole=(pole-t*pole.dot(t)).normalized(); pole=(e0.normalized() if e0.length>1e-3 else pole).lerp(pole,ss(0,.75,k)); pole=(pole-t*pole.dot(t)).normalized()
        el=sh+t*A['u']*c+pole*A['u']*math.sqrt(max(0,1-c*c)); w=sh+t*L; u=(el-sh).normalized(); fo=(w-el).normalized(); v=(fo-u*fo.dot(u)); v=v.normalized() if v.length>1e-4 else chest@FWD; ph=math.acos(max(-1,min(1,u.dot(fo)))); pal=-u*math.sin(ph)+v*math.cos(ph)
    qu=q_between(A['u0'],A['v0'],u,v); swing=(cq@A['u0']).rotation_difference(u)@cq
    b.set('upperarm01.'+d,swing.slerp(qu if swing.dot(qu)>=0 else -qu,.45)); b.set('upperarm02.'+d,qu)
    p0=-A['u0']*math.sin(math.acos(A['u0'].dot(A['f0'])))+A['v0']*A['u0'].dot(A['f0']); qf=q_between(A['f0'],p0,fo,pal)
    # forearm twist follows the hand
    hs=(hq@A['hd']).rotation_difference(fo)@hq; r=qf.inverted()@((qf@A['hd']).rotation_difference(fo)@qf); base=(qf@A['hd']).rotation_difference(fo)@qf
    rel=hs@base.inverted(); ax=rel.axis; an=rel.angle; an=an-2*math.pi if an>math.pi else an; an*= 1 if ax.dot(fo)>0 else -1
    b.set('lowerarm01.'+d,Q(fo,an*.22)@qf); b.set('lowerarm02.'+d,Q(fo,an*.62)@qf); b.set('wrist.'+d,hq); return hq,ph
def fingers(b,d,hq,curl,thumb=None):
    A=b.arm[d]; ax=A['hd'].cross(A['n']).normalized()  # turns the fingers towards the palm
    for i in range(2,6):
        c=curl*(1+.05*(i-3)); tot=0
        for j,k in ((1,.80),(2,1.12),(3,.72)): tot+=c*k; b.set(f'finger{i}-{j}.{d}',hq@Q(ax,R(tot)))
    t=curl if thumb is None else thumb
    r=Q(A['hd'],0); tax=(A['hd']*.80+A['lat']*-.1).normalized(); s=1 if tax.cross(A['lat']*-1).dot(A['n'])>0 else -1
    b.set('finger1-1.'+d,hq@Q(tax,R(t*.42*s))); b.set('finger1-2.'+d,hq@Q(tax,R(t*.62*s))@Q(ax,R(t*.25))); b.set('finger1-3.'+d,hq@Q(tax,R(t*.75*s))@Q(ax,R(t*.6)))
def solve_leg(b,d,ank,fq,kdir):
    G=b.leg[d]; hp=b.head('upperleg01.'+d); t=ank-hp; L=min(t.length,(G['t']+G['c'])*.9985); t.normalize(); c=(G['t']**2+L*L-G['c']**2)/(2*G['t']*L); k=(kdir-t*kdir.dot(t)).normalized(); kn=hp+t*G['t']*c+k*G['t']*math.sqrt(max(0,1-c*c)); an=hp+t*L
    side=RT if d=='R' else -RT; r=(b.Q['root']@RT); hinge=(kn-hp).cross(k).normalized(); h0=G['t0'].cross(FWD).normalized()
    qt=q_between(G['t0'],h0,kn-hp,hinge); qc=q_between(G['c0'],h0,an-kn,hinge); b.set('upperleg01.'+d,b.Q['root'].slerp(qt if b.Q['root'].dot(qt)>=0 else -qt,.75)); b.set('upperleg02.'+d,qt); b.set('lowerleg01.'+d,qc); b.set('lowerleg02.'+d,qc.slerp(fq if qc.dot(fq)>=0 else -fq,.12)); b.set('foot.'+d,fq)

# ------------------------------------------------------------------ the walk
PSI1=math.pi/2-gym.TH; A0=V((-2.95,-1.02,0)); A1=gym.MAN.copy(); H0=V((math.cos(R(4)),math.sin(R(4)),0))*3.2; H1=V((math.cos(PSI1),math.sin(PSI1),0))*2.6
def curve(t): return A0*(2*t**3-3*t*t+1)+H0*(t**3-2*t*t+t)+A1*(-2*t**3+3*t*t)+H1*(t**3-t*t)
_ts=np.linspace(0,1,400); _p=[curve(t) for t in _ts]; _s=np.concatenate([[0],np.cumsum([(b-a).length for a,b in zip(_p,_p[1:])])]); LEN=float(_s[-1])
def path(s):
    if s<0: h=H0.normalized(); return A0+h*s,math.atan2(h.y,h.x)
    if s>=LEN: h=H1.normalized(); return A1+h*(s-LEN),PSI1
    t=float(np.interp(s,_s,_ts)); d=curve(min(1,t+.002))-curve(max(0,t-.002)); return curve(t),math.atan2(d.y,d.x)
# Footfalls: (time of heel strike, distance along the path, foot)
STEP=.70; T0=.53; _m=int((LEN+.9)/STEP)+2
_pos=[LEN-.05-(j*STEP-(.12 if j else 0)) for j in range(_m)][::-1]
_t1=next(j for j,x in enumerate(_pos) if x>.25)     # first heel strike after the shot opens
ST=[[(j-_t1)*T0+.22+(.06 if j==_m-1 else 0),x,'R' if (_m-1-j)%2 else 'L'] for j,x in enumerate(_pos)]
ST.append([ST[-1][0]+.62,LEN,'R']); WALK_END=ST[-1][0]
def foot_rest(s,d,last):
    p,psi=path(s); lat=V((math.sin(psi),-math.cos(psi),0)); w=.155 if last else .085; toe=10 if last else 6
    return p+lat*(w if d=='R' else -w),psi+R(-toe if d=='R' else toe)
def foot_pose(b,d,pos,psi,pitch):
    """pitch>0: toes up, resting on the heel. pitch<0: heel up, resting on the ball."""
    q=Q(UP,psi+math.pi/2); a0=b.h['foot.'+d].copy(); a0.x=0; piv=V((0,.055 if pitch>0 else -.150,0)); qp=Q(V((1,0,0)),-R(pitch)); loc=piv+qp@(a0-piv); return pos+q@loc,q@qp
def feet(b,d,t):
    mine=[(i,x) for i,x in enumerate(ST) if x[2]==d]; cur=None; nxt=None
    for i,x in mine:
        if x[0]<=t: cur=(i,x)
        elif nxt is None: nxt=(i,x)
    last=lambda i:i>=len(ST)-2
    if cur is None: cur=(nxt[0]-2,[nxt[1][0]-2*T0,nxt[1][1]-2*STEP,d])
    i,x=cur; pos,psi=foot_rest(x[1],d,last(i)); pos=pos.copy()
    strike=lambda i:18 if not last(i) else (12 if i==len(ST)-2 else 3)
    if nxt is None: return foot_pose(b,d,pos,psi,strike(i)*(1-ss(0,.13,t-x[0])))
    other=ST[i+1][0] if 0<=i+1<len(ST) else x[0]+T0; off=other+.10; near=last(nxt[0]); up=48 if not (nxt[0]==len(ST)-1) else 30
    if t<off:
        if t<x[0]+.13: return foot_pose(b,d,pos,psi,strike(i)*(1-ss(0,.13,t-x[0])))
        return foot_pose(b,d,pos,psi,-up*ss(other-.16,off+.02,t))
    k=(t-off)/(nxt[1][0]-off); p1,psi1=foot_rest(nxt[1][1],d,near); a,_=foot_pose(b,d,pos,psi,-up*ss(other-.16,off+.02,off)); e,_=foot_pose(b,d,p1,psi1,strike(nxt[0]))
    m=k*k*(3-2*k)*.75+k*.25; pit=mix(-up,strike(nxt[0]),ss(0,.88,k)); q=Q(UP,mix(psi,psi1,m)+math.pi/2)@Q(V((1,0,0)),-R(pit)); z=mix(a.z,e.z,m)+.055*math.sin(math.pi*k)**1.0*(1-.45*k); return V((mix(a.x,e.x,m),mix(a.y,e.y,m),z)),q
_T=[x[0] for x in ST]; _S=[(ST[i][1]+ST[i-1][1])/2 if i else ST[0][1]-STEP/2 for i in range(len(ST))]
_T2=_T+[WALK_END+.28]; _S2=_S+[LEN]
# ------------------------------------------------------------------ the arms
HANG=dict(a=11,f=-3,v=(1,-.30,0),flex=17,tau=80,w=4,clav=(0,0))
REST=dict(a=13,f=2,v=(1,-.25,0),flex=20,tau=92,w=4,clav=(0,0))
TOP=dict(a=13,f=16,v=(1,-.02,0),flex=121,tau=0,w=12,clav=(2,2))
POSE=dict(a=80,f=10,v=(.16,-.30,1),flex=118,tau=0,w=20,clav=(5,2))
POSEL=dict(a=76,f=15,v=(.14,-.26,1),flex=121,tau=8,w=15,clav=(15,3))
def blend(a,b,k):
    o={}
    for x in a: o[x]=tuple(mix(p,q,k) for p,q in zip(a[x],b[x])) if isinstance(a[x],tuple) else mix(a[x],b[x],k)
    return o
def curl(k,ks=None):
    p=blend(HANG,TOP,k); p['tau']=mix(80,0,min(1,max(0,k/.9))**.9); p['f']=mix(-3,2,ss(0,.6,k))+13*ss(.62,1,k); return p
def rep(t,a): # one curl starting at a: up, squeeze, slower down
    return ss(a+.10,a+1.0,t)-ss(a+1.14,a+2.12,t)
# The film is cut into clips that meet in two poses, so the page can play them in any order:
#   A = standing, a dumbbell in each hand.  B = standing, hands free.
#   walk (to A), curl (A to A, two reps), down (A to B, puts the pair back), flex (B to B). "up" is "down" played backwards.
REP=2.25; CURL_F=108; DOWN_F=58; FLEX_F=102
C0=INTRO_F; D0=C0+CURL_F; X0=D0+DOWN_F; END=X0+FLEX_F
CLIPS=dict(walk=(0,C0),curl=(C0,D0),down=(D0,X0),flex=(X0,END))
PICK0,GRAB,LIFT,UPR=WALK_END-.25,WALK_END+.62,WALK_END+.82,LOOP0-.04
KEEP=int((PICK0-.05)*FPS)-1    # up to here the walk is the same as in the first cut
LATE=.05                       # the left hand follows the right a touch later
def wob(t,h,ph): return math.sin(2*math.pi*(t-LOOP0)*h/LOOP+ph)
def swell(x,n): return .5-.5*math.cos(2*math.pi*n*x)    # starts and ends still, so clips join without a jerk
SQ=dict(a=74,f=14,v=(.15,-.26,1),flex=118,tau=4,w=17,clav=(15,3))

def act_at(fr):
    """Everything the performance needs at one frame, apart from the walk."""
    t=fr/FPS; o=dict(k=0,pose=0,lean=0,peek=0,tilt=0,sway=0,breath=0,grab={},busy={},empty=0,arc={},open={},load=0,pulse=0,look=0)
    if fr<C0:
        fade=1-ss(KEEP/FPS,LOOP0-.05,t); o['breath']=wob(t,3,0)*fade; o['sway']=wob(t,1,.6)*fade; o['look']=2*wob(t,2,1)*fade; o['finger']=5*wob(t,1,2)*fade
        o['lean']=ss(PICK0-.05,GRAB-.08,t)-ss(LIFT+.05,UPR-.05,t); o['load']=ss(LIFT,LIFT+.4,t)
        for d,e in(('R',0),('L',LATE)):
            g,l=GRAB+e,LIFT+e; u=UPR; o['grab'][d]=ss(PICK0+.05+e,g,t)-ss(l,u,t); o['busy'][d]=ss(g+.04,g+.24,t); o['empty']=1-ss(GRAB,LIFT+.4,t)
            o['arc'][d]=(.10*math.sin(math.pi*min(1,max(0,(t-PICK0-.05-e)/(g-PICK0-.05-e)))) if t<g else 0)+(.085*math.sin(math.pi*min(1,max(0,(t-l)/(u-l)))) if t>l else 0)
            o['open'][d]=ss(PICK0+.1+e,g-.25,t)-ss(g-.06,g+.05,t); o.setdefault('grip',{})[d]=ss(g-.06,g+.13,t)
        return o
    o['finger']=0
    if fr<D0:
        x=t-C0/FPS; o['k']=rep(x,0)+rep(x,REP); o['breath']=swell(x/REP,1); o['sway']=math.sin(2*math.pi*x/(2*REP))*swell(x/(2*REP),1); o['peek']=ss(.45,.95,x)-ss(1.5,2.1,x)-.8*(ss(REP+.45,REP+.95,x)-ss(REP+1.5,REP+2.1,x)); o['load']=1
        o['busy']=o['grip']=dict(R=1,L=1); return o
    if fr<=X0:
        x=t-D0/FPS; T=DOWN_F/FPS; g0=1.04; o['lean']=ss(.06,g0-.02,x)-ss(g0+.22,T-.06,x); o['breath']=.6*swell(x/T,1); o['load']=1-ss(g0-.2,g0+.05,x); o['empty']=ss(g0,g0+.6,x)
        for d,e in(('R',0),('L',LATE)):
            g=g0+e; o['grab'][d]=ss(.12+e,g,x)-ss(g+.24,T-.04,x); o['busy'][d]=1-ss(g-.02,g+.10,x); o.setdefault('grip',{})[d]=1-ss(g+.04,g+.22,x)
            o['arc'][d]=(.105*math.sin(math.pi*min(1,max(0,(x-.12-e)/(g-.12-e)))) if x<g else 0)+(.10*math.sin(math.pi*min(1,max(0,(x-g-.24)/(T-.04-g-.24)))) if x>g+.24 else 0)
            o['open'][d]=ss(g+.06,g+.26,x)-ss(g+.5,T-.1,x)
        return o
    x=t-X0/FPS; T=FLEX_F/FPS; o['empty']=1; o['pose']=ss(.12,1.30,x)-ss(3.0,T-.08,x); o['breath']=swell(x/T,1); o['busy']=o['grip']=dict(R=0,L=0)
    hold=ss(1.2,1.5,x)-ss(2.8,3.05,x); o['pulse']=hold*(.5-.5*math.cos(2*math.pi*(x-1.2)/.8)); o['peek']=(ss(1.0,1.4,x)-ss(1.75,2.1,x))-.9*(ss(1.85,2.25,x)-ss(2.65,3.05,x)); o['tilt']=math.sin(math.pi*min(1,max(0,(x-.9)/2.4))*2)*hold
    return o

def perform(rig,held,man):
    b=Body(rig); sk={'bi_R':{},'bi_L':{},'fx':{}}; H={}
    for d,o in zip('RL',held):
        M=o.matrix_world.copy(); A=b.arm[d]; hx=(M.to_3x3()@V((1,0,0))).normalized()
        H[d]=dict(o=o,p=M.to_translation(),r=M.to_quaternion(),q=q_between(A['hd'],A['lat'],-UP,-hx),keys={},late=0 if d=='R' else LATE)   # hand over the handle, thumb forward
    for fr in range(END+1):
        t=fr/FPS; b.reset(); c=act_at(fr)
        s=pchip(_T2,_S2,t); p,psi=path(s); lat=V((math.sin(psi),-math.cos(psi),0)); fw=V((math.cos(psi),math.sin(psi),0))
        walk=1-ss(WALK_END-.45,WALK_END+.15,t)
        i=max([j for j,x in enumerate(ST) if x[0]<=t],default=0); u=min(1,(t-ST[i][0])/((ST[i+1][0] if i+1<len(ST) else ST[i][0]+T0)-ST[i][0])); lead=1 if ST[i][2]=='R' else -1
        ph=math.cos(math.pi*u)*lead  # +1 right heel strikes, -1 left heel strikes
        bob=-math.cos(2*math.pi*u); sway=math.sin(math.pi*u)*lead
        k,pose,lean,breath,shift,pulse=c['k'],c['pose'],c['lean'],c['breath'],c['sway'],c['pulse']; eff=max(k,pose)
        b.hip=b.h['root'].copy(); hz=b.h['root'].z-.022*walk-.010+.017*bob*walk-.075*lean-.004*k+.006*pose
        b.hip=p+lat*(sway*.024*walk+.007*shift*(1-walk))-fw*(.045*lean+.014*k-.010*pose)+UP*hz; b.hip-=fw*b.h["root"].y
        yaw=Q(UP,psi+math.pi/2); X=V((1,0,0)); Y=V((0,1,0))
        pel=yaw@axis(UP,6*ph*walk)@axis(Y,-3.2*sway*walk+.5*shift*(1-walk))@axis(X,(3*walk+27*lean-1.5*eff))
        b.set('root',pel)
        tw=-11*ph*walk-4*c['tilt']; bend=2*walk+19*lean-4*k-7*pose-1.5*pulse+.7*breath*(1-walk); side=2.4*sway*walk-.6*shift*(1-walk)+1.6*c['tilt']
        for j,nm in enumerate(('spine05','spine04','spine03','spine02','spine01')):
            f=(j+1)/5; b.set(nm,pel@axis(UP,tw*f)@axis(Y,side*f)@axis(X,bend*f))
        chest=b.Q['spine01']
        # Head: watches the way, the dumbbells, then himself in the mirror, with looks at each arm
        pk=c['peek']; hy=-15*pk+c['look']; hd=4*walk+25*lean-2+8*abs(pk)*(1-pose)-3*pose-1.5*pulse
        hq=yaw@axis(UP,hy+(6*walk))@axis(X,hd)
        for nm,f in (('neck01',.3),('neck02',.5),('neck03',.7),('head',1)): b.set(nm,chest.slerp(hq if chest.dot(hq)>=0 else -hq,f))
        sw={ 'R':ph,'L':-ph }
        def stroll(d):
            x=sw[d]; P=dict(REST); P['f']=-3-21*x; P['flex']=24-13*x+4; P['a']=14; P['clav']=(0,-3*x); return P
        phs={}
        for d in 'RL':
            h=H[d]; A=b.arm[d]
            r=blend(REST,stroll(d),walk)
            if fr<C0:
                if c['empty']<1: r=blend(REST,HANG,1-c['empty'])
            else:
                kk=k if d=='R' else (rep(t-C0/FPS-.03,0)+rep(t-C0/FPS-.03,REP) if fr<D0 else 0); r=blend(curl(kk),REST,c['empty']); r=blend(r,SQ if d=='R' else POSEL,pose); r['flex']+=5*pulse; r['clav']=(r['clav'][0]+1.5*pulse,r['clav'][1])
            w=c['grab'].get(d,0); r['clav']=(r['clav'][0]+.5*breath,r['clav'][1]+7*w)
            ik=dict(k=w,p=h['p'],q=h['q'],up=c['arc'].get(d,0)) if w>0 else None
            q,ph_=solve_arm(b,d,chest,r,ik); phs[d]=ph_; g_=c.get('grip',{}).get(d,0)
            fingers(b,d,q,mix(mix(36+(c['finger'] if d=='R' else 0),66,g_),82,pose)-16*c['open'].get(d,0))
            hm=b.mat('wrist.'+d); g=hm.to_translation()+q@A['grip']; rot=q@h['q'].inverted()@h['r']; kk=c['busy'].get(d,0)
            h['keys'][fr]=(h['p'].lerp(g,kk),h['r'].slerp(rot if rot.dot(h['r'])>=0 else -rot,kk))
            if 0<kk<1: print('hold',d,fr,'blend',round(kk,2),'gap mm',round((g-h['p']).length*1000,1))
        for d in 'RL':
            a,fq=feet(b,d,t); kd=(fw*.93+(lat if d=='R' else -lat)*.18).normalized(); solve_leg(b,d,a,fq,kd)
            pit=(fq@FWD).z
            if pit<-.02:  # toes stay flat while the heel lifts
                fl=Q(UP,math.atan2((fq@FWD).y,(fq@FWD).x)+math.pi/2)
                for j in range(1,6):
                    if f'toe{j}-1.{d}' in b.b: b.set(f'toe{j}-1.{d}',fq.slerp(fl,.8))
        b.bake(fr)
        fl=lambda x:ss(35,125,math.degrees(x)); ld=.12*c['load']; m=.72+.42*pose+.10*pulse; ml=.6+.12*c['load']+.5*pose+.10*pulse
        sk['bi_R'][fr]=ld+fl(phs['R'])*m; sk['bi_L'][fr]=ld+fl(phs['L'])*ml; sk['fx'][fr]=.18*k+.85*pose+.12*pulse
    # ---- write keyframes
    act=bpy.data.actions.new('Man'); rig.animation_data_create().action=act
    def write(ac,path_,idx,data,grp=None):
        fc=ac.fcurves.new(path_,index=idx,action_group=grp) if grp else ac.fcurves.new(path_,index=idx); ks=sorted(data); fc.keyframe_points.add(len(ks)); co=np.empty(len(ks)*2); co[0::2]=ks; co[1::2]=[data[x] for x in ks]; fc.keyframe_points.foreach_set('co',co); fc.keyframe_points.foreach_set('interpolation',[1]*len(ks)); fc.update()
    def quats(d,i):
        prev=None; o={}
        for f in sorted(d):
            q=d[f][1].copy()
            if prev is not None and prev.dot(q)<0: q.negate()
            o[f]=q; prev=q
        return o
    for nm,d in b.keys.items():
        rig.pose.bones[nm].rotation_mode='QUATERNION'; qs=quats(d,0)
        for i in range(4): write(act,f'pose.bones["{nm}"].rotation_quaternion',i,{f:qs[f][i] for f in qs},nm)
        if nm=='root':
            for i in range(3): write(act,f'pose.bones["{nm}"].location',i,{f:d[f][0][i] for f in d},nm)
    for d in 'RL':
        o,hk=H[d]['o'],H[d]['keys']; a2=bpy.data.actions.new(o.name); o.animation_data_create().action=a2; o.rotation_mode='QUATERNION'; qs=quats(hk,0)
        for i in range(3): write(a2,'location',i,{f:hk[f][0][i] for f in hk})
        for i in range(4): write(a2,'rotation_quaternion',i,{f:qs[f][i] for f in qs})
        o.animation_data.action_slot=a2.slots[0]
    K=man.data.shape_keys; a3=bpy.data.actions.new('Muscle'); K.animation_data_create().action=a3
    for n_,d in sk.items(): write(a3,f'key_blocks["{n_}"].value',0,d)
    for o,a in((rig,act),(K,a3)): o.animation_data.action_slot=a.slots[0]
    sc=bpy.context.scene; sc.frame_start=0; sc.frame_end=END
    cam=sc.camera; p0=cam.location.copy(); ax=cam.rotation_quaternion@V((0,0,1))
    for f in range(0,121,4): cam.location=p0+ax*.34*(1-ss(0,5,f/24))+V((-.10,0,0))*(1-ss(0,5,f/24)); cam.keyframe_insert('location',frame=f)
    print('CLIPS',CLIPS,'KEEP',KEEP)
    print('WALK_END',round(WALK_END,2),'GRAB',round(GRAB,2),'LEN',round(LEN,2),'steps',[(round(x[0],2),round(x[1],2),x[2]) for x in ST],'frames',sc.frame_end+1)

def muscles(man,rig):
    """Adds the shapes his arms, chest and back take when he tightens them."""
    b=Body(rig); K=man.data.shape_keys; n=len(man.data.vertices); base=np.empty(n*3); mixd=man.evaluated_get(bpy.context.evaluated_depsgraph_get())
    # current shape = basis plus all shaping keys
    K.key_blocks[0].data.foreach_get('co',base); base=base.reshape(-1,3); cur=base.copy(); tmp=np.empty(n*3)
    for k in K.key_blocks[1:]: k.data.foreach_get('co',tmp); cur+=(tmp.reshape(-1,3)-base)*k.value
    def key(name,off): 
        k=man.shape_key_add(name=name,from_mix=False); k.slider_max=2; k.data.foreach_set('co',(base+off).ravel()); k.value=0
    def bump(c,ax,out,al,ar,amp,power=2):
        d=cur-np.array(c); along=d@np.array(ax); side=np.linalg.norm(d-np.outer(along,ax),axis=1); face=(d-np.outer(along,ax))@np.array(out); g=np.exp(-(along/al)**2-(side/ar)**4)*(1/(1+np.exp(-(face-.004)/.009))); return g[:,None]*np.array(out)*amp
    fx=np.zeros_like(cur)
    for d in 'LR':
        A=b.arm[d]; sh,el,wr=b.h['upperarm01.'+d],b.h['lowerarm01.'+d],b.h['wrist.'+d]; u,v,f=A['u0'],A['v0'],A['f0']
        c=sh.lerp(el,.60)+v*.012
        o=bump(c,u,v,.050,.072,.040)+bump(sh.lerp(el,.50)-v*.010,u,-v,.075,.075,.008)+bump(el.lerp(wr,.25),f,v,.06,.06,.007)
        key('bi_'+d,o); out=V((1 if d=='L' else -1,0,0)); fx+=bump(sh+out*.02+V((0,0,-.02)),V((0,0,1)),(out+V((0,0,.6))).normalized(),.07,.09,.007)
        fx+=.35*bump((out*.155+V((0,.03,1.27))),V((0,0,1)),(out*.9+V((0,.45,0))).normalized(),.10,.10,.012)
    key('fx',fx)
