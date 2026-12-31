# Final frames, picks up where it stopped. render.py -- first last
import bpy,os,sys,time
W=os.environ['W']; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import gym, repaint
a=[int(x) for x in sys.argv[sys.argv.index('--')+1:]]; bpy.ops.wm.open_mainfile(filepath=W+'/work/scene.blend'); gym.quality(20,1600,900); sc=bpy.context.scene; sc.render.image_settings.color_mode='RGB'; sc.render.image_settings.compression=30
os.makedirs(W+'/frames',exist_ok=True); t=time.time()
for f in range(a[0],a[1]+1):
    p=f'{W}/frames/{f:04d}.png'
    if os.path.exists(p): continue
    sc.frame_set(f); tmp=W+f'/frames/_tmp{os.getpid()}.png'
    if repaint.OLD: repaint.frame(tmp,p,f'{repaint.OLD}/{f:04d}.png')
    else: sc.render.filepath=tmp; bpy.ops.render.render(write_still=True); os.replace(tmp,p)
    print('DONE',f,round(time.time()-t),flush=True)
