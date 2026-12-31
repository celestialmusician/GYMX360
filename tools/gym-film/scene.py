import bpy,os,sys,math,time
W=os.environ['W']; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import look, gym, anim, fixlat, outfit
def face_light():
    # Opens up the shadows in his face. It shines on him only, so the room stays as it is.
    from mathutils import Vector as V
    c=bpy.data.collections.new('OnlyHim')
    for n in('Man','Shirt','Shorts','Quiff','Stubble','Brows','Lashes','Eyes'): c.objects.link(bpy.data.objects[n])
    gym.area('Fill',gym.MAN+gym.D*1.15+gym.T*.25+V((0,0,1.62)),gym.MAN+V((0,0,1.60)),FILL,.5,(1,.93,.86)); bpy.data.objects['Fill'].data.volume_factor=0; bpy.data.objects['Fill'].light_linking.receiver_collection=c
FILL=float(os.environ.get('FILL',6))
bpy.ops.wm.open_mainfile(filepath=W+'/work/human.blend'); look.dress(); held=gym.build(); bpy.context.view_layer.update()
rig,man=bpy.data.objects['Rig'],bpy.data.objects['Man']; print('root',rig.data.bones['root'].head_local, rig.location, rig.rotation_euler)
anim.muscles(man,rig); anim.perform(rig,held,man); fixlat.add(rig,man,anim.X0+44); outfit.wear(); face_light(); bpy.ops.wm.save_as_mainfile(filepath=W+'/work/scene.blend')
