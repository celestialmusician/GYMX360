"""Cutouts for the last section of the home page. duo.py -- outdir scale samples name:frame:angle:lens:up[:tone:shorts r,g,b:shirt r,g,b] ..."""
import bpy,os,sys,math
W=os.environ['W']; here=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,here); a=sys.argv[sys.argv.index('--')+1:]
src=open(here+'/stills.py',encoding='utf-8').read(); src=src[:src.index('for n in a[2:]')].replace("a=sys.argv[sys.argv.index('--')+1:]; SC=float(a[0]); SM=int(a[1])",f"SC={float(a[1])}; SM={int(a[2])}").replace("{W}/stills/",'{W}/'+a[0]+'/'); exec(compile(src,'stills','exec'))
def figure(name,frame,ang,lens,up,tone=None,col=None,shirt=None):
    sc,C=fresh(); unlink_lights(); sc.frame_set(frame); keep=set(PEOPLE)|{'Held','HeldL'}|{c.name for n in('Held','HeldL') for c in O[n].children}
    for o in O:
        if o.type in('MESH','FONT','CURVE') and o.name not in keep: o.hide_render=True
        if o.type=='LIGHT': o.data.energy=0
    for n in('Haze',): 
        if n in O: O[n].hide_render=True
    if col: O['Shorts'].data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*col,1)
    if shirt:   # his partner: another shirt with dark letters and blue edges, and black hair
        n=O['Shirt'].data.materials[0].node_tree.nodes; n['Main'].outputs[0].default_value=(*shirt,1); n['Print'].outputs[0].default_value=(.010,.018,.07,1); n['Trim'].outputs[0].default_value=(.010,.10,.62,1)
        for k in O['Man'].data.materials[0].node_tree.nodes:
            if k.type=='MIX' and abs(k.inputs[7].default_value[0]-.020)<1e-4: k.inputs[7].default_value=(.004,.003,.003,1)
    if tone:
        for k in O['Man'].data.materials[0].node_tree.nodes:
            if k.type=='HUE_SAT': k.inputs['Value'].default_value=tone
    p=O['Rig'].pose.bones['spine01'].head; m=V((p.x,p.y,1.3)); A=math.radians(ang); f=D*math.cos(A)+T*math.sin(A); s=T*math.cos(A)-D*math.sin(A)   # f: towards the camera, s: to its side
    sc.world.node_tree.nodes['Background'].inputs[1].default_value=.3
    area('K',m+f*1.6+s*1.7+V((0,0,1.0)),m,95,.4,(1,.92,.82)); area('F',m+f*2-s*2.2,m,14,.9,(.75,.87,1)); area('R1',m-f*1.0+s*1.7+V((0,0,.6)),m,110,.35,(.85,1,.55)); area('R2',m-f*.8-s*1.7+V((0,0,.7)),m,150,.35,(.6,.75,1))
    cam(C,m+f*4.2+V((0,0,up+.05)),m+V((0,0,up)),lens); shoot(name,1300,1400,True)
for q in a[3:]:
    q=q.split(':'); figure(q[0],int(q[1]),float(q[2]),float(q[3]),float(q[4]),float(q[5]) if len(q)>5 and q[5] else None,tuple(map(float,q[6].split(','))) if len(q)>6 else None,tuple(map(float,q[7].split(','))) if len(q)>7 else None)
