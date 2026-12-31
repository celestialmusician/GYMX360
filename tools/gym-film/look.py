# Materials for the lifter. look(man objects) is used by every render script.
import bpy, os
W=os.environ['W']
def nodes(name):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear()
    out=t.nodes.new('ShaderNodeOutputMaterial'); p=t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(p.outputs[0],out.inputs[0])
    def N(kind,**k):
        n=t.nodes.new('ShaderNode'+kind)
        for a,v in k.items():
            if a.startswith('in_'): n.inputs[a[3:].replace('_',' ')].default_value=v
            else: setattr(n,a,v)
        return n
    return m,t,p,N,(lambda a,b:t.links.new(a,b))
def img(path,data=False):
    i=bpy.data.images.load(path,check_existing=True)
    if data: i.colorspace_settings.name='Non-Color'
    return i
def ramp(N,a,b,ca=(0,0,0,1),cb=(1,1,1,1)):
    r=N('ValToRGB'); e=r.color_ramp.elements; e[0].position,e[1].position=a,b; e[0].color,e[1].color=ca,cb; return r
def skin():
    m,t,p,N,L=nodes('Skin')
    base=N('TexImage',image=img(W+'/data/skins/skins/toigo_light_skin_male_bronze/young_lightskinned_male_diffuse_Bronze.png'))
    tone=N('Mix',data_type='RGBA',blend_type='MULTIPLY'); tone.inputs[0].default_value=1; tone.inputs[7].default_value=(.50,.37,.30,1)
    hs=N('HueSaturation',in_Saturation=.84,in_Value=1.0); L(base.outputs[0],tone.inputs[6]); L(tone.outputs[2],hs.inputs['Color'])
    # Procedural noise: mottling in the colour, sweat in the roughness, pores and veins in the bump.
    co=N('TexCoord'); mot=N('TexNoise',in_Scale=9,in_Detail=6); L(co.outputs['Object'],mot.inputs['Vector'])
    mm=N('Mix',data_type='RGBA',blend_type='OVERLAY'); mm.inputs[0].default_value=.22; L(hs.outputs[0],mm.inputs[6]); L(mot.outputs['Fac'],mm.inputs[7]); 
    # Close-cut hair and beard darken the skin below the strands (outfit.py says where)
    gr=N('Attribute',attribute_name='Grow'); gs=N('SeparateColor'); L(gr.outputs['Color'],gs.inputs[0]); grain=N('TexNoise',in_Scale=900,in_Detail=1); L(co.outputs['Object'],grain.inputs['Vector']); last=mm.outputs[2]
    for i,(k,c) in enumerate(((.93,(.020,.014,.011,1)),(.66,(.050,.034,.028,1)))):
        a=N('Math',operation='MULTIPLY'); a.inputs[1].default_value=k; L(gs.outputs[i],a.inputs[0]); g=N('MapRange'); g.inputs['From Min'].default_value=.3; g.inputs['From Max'].default_value=.6; g.inputs['To Min'].default_value=.75; L(grain.outputs['Fac'],g.inputs['Value']); a2=N('Math',operation='MULTIPLY'); L(a.outputs[0],a2.inputs[0]); L(g.outputs[0],a2.inputs[1])
        x=N('Mix',data_type='RGBA'); L(a2.outputs[0],x.inputs[0]); L(last,x.inputs[6]); x.inputs[7].default_value=c; last=x.outputs[2]
    L(last,p.inputs['Base Color'])
    r=N('MapRange'); r.inputs['To Min'].default_value=.34; r.inputs['To Max'].default_value=.56; L(mot.outputs['Fac'],r.inputs['Value']); rf=N('Math',operation='MULTIPLY_ADD'); L(gs.outputs[2],rf.inputs[0]); rf.inputs[1].default_value=.10; L(r.outputs[0],rf.inputs[2]); L(rf.outputs[0],p.inputs['Roughness'])
    nm=N('NormalMap',in_Strength=1.7); nt=N('TexImage',image=img(W+'/data/skins/skins/mindfront_skin_male_african_middleage/skin_male_african_middleage_NRM.png',True)); L(nt.outputs[0],nm.inputs['Color']); ns=N('MapRange'); ns.inputs['To Min'].default_value=1.7; ns.inputs['To Max'].default_value=.55; L(gs.outputs[2],ns.inputs['Value']); L(ns.outputs[0],nm.inputs['Strength'])   # a smooth face, a rugged body
    pores=N('TexNoise',in_Scale=420,in_Detail=2); L(co.outputs['Object'],pores.inputs['Vector'])
    b1=N('Bump',in_Strength=.12,in_Distance=.001); L(pores.outputs['Fac'],b1.inputs['Height']); L(nm.outputs[0],b1.inputs['Normal'])
    L(b1.outputs[0],p.inputs['Normal'])
    p.inputs['Subsurface Weight'].default_value=.07; p.inputs['Subsurface Radius'].default_value=(1,.35,.18); p.inputs['Subsurface Scale'].default_value=.012
    p.inputs['Specular IOR Level'].default_value=.55; p.inputs['Coat Weight'].default_value=.08; p.inputs['Coat Roughness'].default_value=.25
    dull=N('Math',operation='SUBTRACT'); dull.inputs[0].default_value=1; L(gs.outputs[0],dull.inputs[1])   # no shine between the hairs
    for k in('Specular IOR Level','Coat Weight'): q=N('Math',operation='MULTIPLY'); L(dull.outputs[0],q.inputs[0]); q.inputs[1].default_value=p.inputs[k].default_value; L(q.outputs[0],p.inputs[k])
    return m
def cloth():
    m,t,p,N,L=nodes('ShortsMat'); co=N('TexCoord'); w=N('TexNoise',in_Scale=900,in_Detail=1); L(co.outputs['Object'],w.inputs['Vector'])
    p.inputs['Base Color'].default_value=(.008,.014,.048,1); p.inputs['Roughness'].default_value=.72; p.inputs['Sheen Weight'].default_value=.12
    f=N('TexNoise',in_Scale=14,in_Detail=4); L(co.outputs['Object'],f.inputs['Vector'])
    b=N('Bump',in_Strength=.35,in_Distance=.006); L(f.outputs['Fac'],b.inputs['Height']); b2=N('Bump',in_Strength=.15,in_Distance=.0006); L(w.outputs['Fac'],b2.inputs['Height']); L(b.outputs[0],b2.inputs['Normal']); L(b2.outputs[0],p.inputs['Normal'])
    return m
def dress():
    o=bpy.data.objects; man=o['Man']; s=skin()
    for i in range(len(man.data.materials)): man.data.materials[i]=s
    if 'Sub' not in man.modifiers: man.modifiers.new('Sub','SUBSURF'); man.modifiers['Sub'].levels=man.modifiers['Sub'].render_levels=1
    man.data.polygons.foreach_set('use_smooth',[True]*len(man.data.polygons))
    sh=o['Shorts']; sm=sh.modifiers.get('Soft') or sh.modifiers.new('Soft','SMOOTH'); sm.factor=.5; sm.iterations=9; dp=sh.modifiers.get('Loose') or sh.modifiers.new('Loose','DISPLACE'); dp.strength=.024; dp.mid_level=0; sh.modifiers.move(sh.modifiers.find('Soft'),1); sh.modifiers.move(sh.modifiers.find('Loose'),2); sh.data.materials.clear(); sh.data.materials.append(cloth())
    for n in ('Hair','Brows','Lashes'):
        if n in o:
            for m in o[n].data.materials:
                m.surface_render_method='DITHERED'
                for q in m.node_tree.nodes:
                    if q.type=='BSDF_PRINCIPLED' and n!='Lashes':
                        c=q.inputs['Base Color']; t=m.node_tree
                        if c.is_linked: x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(.16,.13,.12,1); src=c.links[0].from_socket; t.links.new(src,x.inputs[6]); t.links.new(x.outputs[2],c)
                        q.inputs['Specular IOR Level'].default_value=.25; q.inputs['Roughness'].default_value=.62
