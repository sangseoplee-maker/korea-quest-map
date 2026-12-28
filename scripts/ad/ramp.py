# 그림자가 그림 가장자리에서 뚝 끊기지 않게 옅어지게 + 넓게 다시 찍은 모형을 제자리에: python3 ramp.py
from PIL import Image; import numpy as np,glob,os,shutil,sys
from concurrent.futures import ProcessPoolExecutor
def one(a):
    f,o=a; A=np.array(Image.open(f).convert('RGBA')).astype(float); h,w=A.shape[:2]; n=90
    rx=np.clip(np.minimum(np.arange(w),w-1-np.arange(w))/n,0,1); ry=np.clip(np.minimum(np.arange(h),h-1-np.arange(h))/n,0,1); r=rx[None]*ry[:,None]; r=r*r*(3-2*r)
    al=A[...,3]; k=np.clip((al-110)/90,0,1); A[...,3]=al*(k+(1-k)*r); Image.fromarray(A.round().astype('uint8'),'RGBA').save(o,quality=92,method=4)
if __name__=='__main__':
    J=[]
    for d in sys.argv[1:]:
        n=os.path.basename(d); O=os.environ.get('OUT','spin'); os.makedirs(O+'/'+n,exist_ok=True); J+=[(f,f'{O}/{n}/'+os.path.basename(f)) for f in sorted(glob.glob(d+'/*.webp'))]
    with ProcessPoolExecutor(2) as p: list(p.map(one,J,chunksize=8)); print(len(J))
