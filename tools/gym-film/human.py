# Builds the lifter (mesh, clothes, skin, rig) and saves human.blend
import bpy, os, sys, importlib, addon_utils
W=os.environ['W']
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
M='bl_ext.user_default.mpfb'
addon_utils.enable(M, default_set=True)
S=lambda n: importlib.import_module(M+'.services.'+n)
Hum=S('humanservice').HumanService; Tar=S('targetservice').TargetService
info=Tar.get_default_macro_info_dict()
info.update(gender=1.0, age=0.52, muscle=1.0, weight=0.56, proportions=1.0, height=0.58, cupsize=0.5, firmness=0.5)
info['race']=dict(asian=0.2, caucasian=0.55, african=0.25)
b=Hum.create_human(macro_detail_dict=info, feet_on_ground=True, scale=0.1)
b.name='Man'
def tgt(n,v,name=None): Tar.load_target(b, Tar.target_full_path(n), weight=v, name=name or n)
for side in 'lr':
    tgt(f'{side}-upperarm-muscle-incr',.75); tgt(f'{side}-upperarm-shoulder-muscle-incr',.95)
    tgt(f'{side}-lowerarm-muscle-incr',1.0); tgt(f'{side}-upperleg-muscle-incr',.45); tgt(f'{side}-lowerleg-muscle-incr',.6)
for n,v in dict(**{'torso-vshape-incr':.55,'torso-muscle-pectoral-incr':1.0,'torso-muscle-dorsi-incr':.75,'stomach-tone-incr':1.0,'head-square':.25,'chin-width-incr':.2,'neck-scale-horiz-incr':.35,'measure-waist-circ-decr':.25}).items():
    p=Tar.target_full_path(n); print(n,p); 
    if p: tgt(n,v)
# His face: strong jaw and cheekbones, straight nose, calm eyes
FACE={'head-fat-decr':.45,'head-oval':.30,'head-age-decr':.35,'head-scale-vert-incr':.22,'forehead-temple-incr':.15,'chin-bones-incr':.55,'chin-prominent-incr':.45,'chin-height-incr':.25,'chin-jaw-drop-decr':.15,
  'nose-scale-horiz-decr':.30,'nose-width3-decr':.35,'nose-point-width-decr':.30,'nose-hump-decr':.25,'nose-greek-incr':.15,'nose-point-up':.10,
  'mouth-scale-horiz-incr':.22,'mouth-lowerlip-volume-incr':.25,'mouth-upperlip-volume-incr':.15,'mouth-angles-up':.22,'mouth-cupidsbow-incr':.25,'eyebrows-trans-down':.25,'eyebrows-angle-up':.15}
PAIRS={'cheek-bones-incr':.55,'cheek-volume-decr':.40,'cheek-inner-decr':.25,'eye-scale-incr':.22,'eye-corner2-up':.30,'eye-bag-decr':.5,'eye-height2-decr':.15,'eye-trans-in':.08}
for n,v in FACE.items(): tgt(n,v)
for n,v in PAIRS.items():
    for side in 'lr': tgt(f'{side}-{n}',v)
print('KEYS',[k.name for k in b.data.shape_keys.key_blocks])
rig=Hum.add_builtin_rig(b,'default'); rig.name='Rig'
def add(p,t,sub=1): 
    o=Hum.add_mhclo_asset(W+'/data/'+p,b,asset_type=t,subdiv_levels=sub); return o
from glob import glob
add('sys/eyes/high-poly/high-poly.mhclo','Eyes',0).name='Eyes'
BROW=os.environ.get('BROW','012'); add(f'sys/eyebrows/eyebrow{BROW}/eyebrow{BROW}.mhclo','Eyebrows',0).name='Brows'
add('sys/hair/short04/short04.mhclo','Hair',0).name='Hair'
el=glob(W+'/data/sys/eyelashes/*/*.mhclo'); 
if el: add(os.path.relpath(el[0],W+'/data').replace('\\','/'),'Eyelashes',0).name='Lashes'
add('pants/clothes/mindfront_male_swimming_trunks_01/mindfront_male_swimming_trunks_01.mhclo','Clothes',2).name='Shorts'
add('sys/clothes/shoes06/shoes06.mhclo','Clothes',1).name='Shoes'
Hum.set_character_skin(W+'/data/skins/skins/toigo_light_skin_male_bronze/toigo_light_skin_male_bronze.mhmat',b,skin_type='MAKESKIN')
for o in bpy.data.objects: print(o.name,o.type,o.dimensions[:],[(m.name,m.type) for m in o.modifiers],[m.name for m in o.data.materials] if o.type=='MESH' else '')
for n in ('shoulder01.L','upperarm01.L','upperarm02.L','lowerarm01.L','lowerarm02.L','wrist.L','finger3-1.L','upperleg01.L','upperleg02.L','lowerleg01.L','lowerleg02.L','foot.L','toe1-1.L','spine05','spine01','neck01','head'):
    q=rig.data.bones.get(n); print(n,[round(x,3) for x in q.head_local],[round(x,3) for x in q.tail_local]) if q else print('no',n)
bpy.ops.wm.save_as_mainfile(filepath=os.environ.get('MAN',W+'/work/human.blend'),compress=False)
