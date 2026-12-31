# Saves a web picture. picture.py -- src out outw outh quality alpha(0 or 1) [x y w h of the part to keep]
import bpy,sys,os,numpy as np
a=sys.argv[sys.argv.index('--')+1:]
i=bpy.data.images.load(os.path.abspath(a[0])); i.alpha_mode='STRAIGHT'; w,h=i.size; ow,oh,q,al=map(int,a[2:6]); px=np.empty(w*h*4,np.float32); i.pixels.foreach_get(px); px=px.reshape(h,w,4)[::-1]
if len(a)>6: x,y,cw,ch=map(int,a[6:10]); px=px[y:y+ch,x:x+cw]
o=bpy.data.images.new('o',px.shape[1],px.shape[0],alpha=bool(al)); o.pixels.foreach_set(px[::-1].ravel().astype(np.float32)); o.scale(ow,oh); s=bpy.context.scene.render.image_settings; s.file_format='WEBP'; s.quality=q; s.color_mode='RGBA' if al else 'RGB'
o.filepath_raw=os.path.abspath(a[1]); o.file_format='WEBP'; o.save(quality=q); print('WEBP',os.path.basename(a[1]),os.path.getsize(a[1])//1024,'KB')
