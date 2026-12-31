"""pack.py -- frames-folder out-folder   Packs the camera moves of travel.py into the files that scrolling plays (see tour.js).
A pack is: length of the header (4 bytes), the header (JSON), then every frame as a WebP picture.
Header: w, h: size of a picture. full: width of the whole frame at that height. size: bytes of each picture. x: left edge of each picture
in the whole frame. move: how far the view shifts from each frame to the next, so the page can draw positions in between.
Runs with normal Python, numpy and Pillow."""
import sys,io,json,struct,os,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
src,out=sys.argv[-2:]; N=36; LEG=2*N
LEGS=[('hero','scanner'),('scanner','lockers'),('lockers','rack'),('rack','coach'),('coach','room-dawn')]
NAMES=[f'{n}-{w}-{i:03d}.png' for a,b in LEGS for n,w in ((a,'out'),(b,'in')) for i in range(N)]
SPOT=dict(zip(('hero','scanner','lockers','rack','coach','room-dawn'),(.7375,.734,.735,.3,.68,.55)))   # what has to stay in view, as in Circuit.jsx
PACKS={'travel':(720,1,54),'travel-s':(480,1,60),'travel-phone':(560,.72,58)}   # height, share of the width, quality
ease=lambda v:(lambda t:t*t*(3-2*t))(min(1,max(0,v)))
def left(i,part):
    a,b=LEGS[i//LEG]; p=i%LEG/(LEG-1); edge=lambda s:min(1-part,max(0,s-part/2)); e=ease(p); h=ease(1-abs(2*p-1))
    x=edge(SPOT[a])*(1-e)+edge(SPOT[b])*e; return x*(1-h)+(1-part)/2*h
def shift(A,B):
    """Shift of the view between two frames in parts of the frame: phase correlation, kept only if it really makes them more alike."""
    h,w=A.shape; win=np.outer(np.hanning(h),np.hanning(w)); fa,fb=(np.fft.rfft2((X-X.mean())*win) for X in(A,B)); c=fa.conj()*fb; r=np.fft.irfft2(c/(np.abs(c)+1e-3*np.abs(c).max()),(h,w))
    err=lambda dx,dy:np.mean((np.roll(A,(dy,dx),(0,1))[abs(dy):h-abs(dy) or None,abs(dx):w-abs(dx) or None]-B[abs(dy):h-abs(dy) or None,abs(dx):w-abs(dx) or None])**2)
    e0=err(0,0); best=(e0,0,0); R=r.copy()
    for _ in range(6):
        y,x=np.unravel_index(R.argmax(),R.shape); R[max(0,y-2):y+3,max(0,x-2):x+3]=-9; dy=y-h if y>h//2 else y; dx=x-w if x>w//2 else x
        if abs(dx)<w//5 and abs(dy)<h//5:
            for ax in(-1,0,1):
                for ay in(-1,0,1): best=min(best,(err(dx+ax,dy+ay),dx+ax,dy+ay))
    e,dx,dy=best
    if e>e0*.93: return 0,0,e0,e0
    f=lambda m,z,p:0 if m-2*z+p<=1e-12 else max(-.5,min(.5,.5*(m-p)/(m-2*z+p)))   # finer than a pixel
    return (dx+f(err(dx-1,dy),e,err(dx+1,dy)))/w,(dy+f(err(dx,dy-1),e,err(dx,dy+1)))/h,e0,e
def grey(n): return np.asarray(Image.open(f'{src}/{n}').convert('L').resize((480,270),Image.BOX),np.float32)/255
with ThreadPoolExecutor(6) as ex:
    G=list(ex.map(grey,NAMES)); M=list(ex.map(lambda i:shift(G[i],G[i+1]) if (i+1)%LEG else (0,0,0,0),range(len(NAMES)-1)))+[(0,0,0,0)]
    big=[i for i in range(len(M)) if (i+1)%LEG]; print('frames with a shift',sum(1 for m in M if m[0] or m[1]),'of',len(M),' difference left',round(sum(M[i][3] for i in big)/sum(M[i][2] for i in big),2))
    print('shift in thousandths of the width:',' '.join(str(round(m[0]*1000)) for m in M))
    for name,(h,part,q) in PACKS.items():
        full=round(h*16/9); w=int(full*part/2)*2 if part<1 else full
        def one(i):
            x=left(i,part); im=Image.open(f'{src}/{NAMES[i]}').convert('RGB'); W,H=im.size
            if (w,h)!=(W,H): im=im.resize((w,h),Image.LANCZOS,(x*W,0,min(W,x*W+w/full*W),H))
            b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=5); return b.getvalue(),round(x,5)
        R=list(ex.map(one,range(len(NAMES)))); head=json.dumps(dict(w=w,h=h,full=full,size=[len(b) for b,_ in R],x=[x for _,x in R],move=[[round(m[0],5),round(m[1],5)] for m in M]),separators=(',',':')).encode()
        with open(f'{out}/{name}.pack','wb') as f: f.write(struct.pack('<I',len(head))+head); [f.write(b) for b,_ in R]
        print(name,f'{w}x{h}',os.path.getsize(f'{out}/{name}.pack')//1024,'KB, largest picture',max(len(b) for b,_ in R)//1024,'KB')
