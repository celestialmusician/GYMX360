# encode.py -- name first last cropx cropw outw outh crf   (frames are 1600x900)
import bpy,os,sys,struct
W=os.environ['W']; a=sys.argv[sys.argv.index('--')+1:]; name=a[0]; f0,f1,cx,cw,ow,oh,crf=map(int,a[1:8]); src=os.environ.get('SRC',W+'/frames')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc=bpy.context.scene; r=sc.render; r.resolution_x,r.resolution_y=ow,oh; r.fps=24; sc.frame_start=1; sc.frame_end=abs(f1-f0)+1; fs=list(range(f0,f1+1)) if f1>=f0 else list(range(f0,f1-1,-1))   # first > last plays backwards
sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.sequencer_colorspace_settings.name='sRGB'
se=sc.sequence_editor_create(); st=se.strips.new_image('s',f'{src}/{f0:04d}.png',1,1,fit_method='ORIGINAL')
for f in fs[1:]: st.elements.append(f'{f:04d}.png')
st.frame_final_duration=len(fs); k=ow/cw; st.transform.scale_x=st.transform.scale_y=max(k,oh/900); st.transform.filter='NEAREST' if k==1 else 'AUTO'; st.transform.offset_x=round((800-(cx+cw/2))*k)
r.use_sequencer=True; i=r.image_settings; i.file_format='FFMPEG'; f=r.ffmpeg; f.format='MPEG4'; f.codec='H264'; f.audio_codec='NONE'; f.use_max_b_frames=False; f.constant_rate_factor='CUSTOM' if 'CUSTOM' in f.bl_rna.properties['constant_rate_factor'].enum_items else 'MEDIUM'
if hasattr(f,'custom_constant_rate_factor'): f.custom_constant_rate_factor=crf
else: f.constant_rate_factor={20:'HIGH',23:'MEDIUM',26:'LOW',29:'VERYLOW'}[min((20,23,26,29),key=lambda x:abs(x-crf))]
f.ffmpeg_preset='BEST'; f.gopsize=96; r.use_file_extension=False
os.makedirs(W+'/out',exist_ok=True); p=f'{W}/out/{name}.mp4'; r.filepath=p; bpy.ops.render.render(animation=True)
# Put the index at the front, so the browser can start before the whole file has arrived.
d=open(p,'rb').read(); at=0; b=[]
while at<len(d):
    n,t=struct.unpack('>I4s',d[at:at+8]); n=struct.unpack('>Q',d[at+8:at+16])[0] if n==1 else (n or len(d)-at); b.append((t,d[at:at+n])); at+=n
moov=bytearray(next(x for t,x in b if t==b'moov')); keep=[x for t,x in b if t not in(b'moov',b'free')]; order=[t for t,_ in b]
def shift(lo,hi,by):
    while lo<hi:
        n,t=struct.unpack('>I4s',moov[lo:lo+8])
        if t in(b'trak',b'mdia',b'minf',b'stbl'): shift(lo+8,lo+n,by)
        if t==b'stco':
            c=struct.unpack('>I',moov[lo+12:lo+16])[0]
            for j in range(c): q=lo+16+4*j; moov[q:q+4]=struct.pack('>I',struct.unpack('>I',moov[q:q+4])[0]+by)
        lo+=n
if order.index(b'moov')>order.index(b'mdat'):
    fr=sum(len(x) for t,x in b if t==b'free' and order.index(b'free')<order.index(b'mdat')); shift(8,len(moov),len(moov)-fr)
    open(p,'wb').write(keep[0]+bytes(moov)+b''.join(keep[1:]))
print('MP4',name,os.path.getsize(p)//1024,'KB',[t.decode() for t in order])
