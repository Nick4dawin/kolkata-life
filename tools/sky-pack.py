# turns the raw numbers of sky-bake.mjs into the pictures the game loads: python tools/sky-pack.py <folder> [folder for the pictures]
# clouds-a.jpg: light from the left, from the right, from above. clouds-b.jpg: light from behind, distance, how solid. Needs numpy and Pillow
import sys,json,os,numpy as np; from PIL import Image
src=sys.argv[1]; dst=sys.argv[2] if len(sys.argv)>2 else 'public/sky'; W,H=json.load(open(src+'/size.json')); A,B=[np.fromfile(f'{src}/sky{i}.raw',np.float32).reshape(H,W,4)[::-1] for i in (0,1)]; os.makedirs(dst,exist_ok=True)
a=A[...,3:4]; pm=np.concatenate([A[...,:3],B[...,:2],a],2)
# give the empty sky next to a cloud the cloud's own colours, so edges stay clean when the picture is scaled
def blur(x,n):
    for _ in range(2):
        for ax,wrap in ((0,False),(1,True)):
            p=np.pad(x,[(n,n) if i==ax else (0,0) for i in range(3)],mode='wrap' if wrap else 'edge'); c=np.cumsum(p,ax,dtype=np.float64); c=np.concatenate([np.zeros_like(np.take(c,[0],ax)),c],ax); x=((np.take(c,range(2*n+1,c.shape[ax]),ax)-np.take(c,range(0,c.shape[ax]-2*n-1),ax))/(2*n+1)).astype(np.float32)
    return x
acc=pm.copy(); 
for n,k in ((1,.05),(4,.01),(16,.002),(64,.0004)): acc+=blur(pm,n)*k
c=acc[...,:5]/np.maximum(acc[...,5:6],1e-6)
q=lambda x:Image.fromarray((np.clip(x,0,1)*255+.5).astype(np.uint8))
for n,x in (('a',c[...,:3]),('b',np.concatenate([c[...,3:5],a],2))):
    for s,k in (('',1),('-s',2)):
        i=q(x); i=i if k==1 else i.resize((W//k,H//k),Image.LANCZOS); i.save(f'{dst}/clouds-{n}{s}.jpg',quality=88,subsampling=0,optimize=True,progressive=True); print(n+s,i.size,os.path.getsize(f'{dst}/clouds-{n}{s}.jpg')//1024,'KB')

i=q(np.fromfile(src+'/high.raw',np.float32).reshape(1024,1024,4)[::-1][...,:3]); i.save(dst+'/high.jpg',quality=84,subsampling=0,optimize=True,progressive=True); print('high',os.path.getsize(dst+'/high.jpg')//1024,'KB')
