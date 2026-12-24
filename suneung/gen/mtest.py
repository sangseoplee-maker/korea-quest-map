import random, sys, importlib, time
from multiprocessing import Pool
from mathlib import T, make
from core import check, Reject
from collections import Counter
for m in sys.argv[1].split(','): importlib.import_module(m)
N=int(sys.argv[2]) if len(sys.argv)>2 else 200
def run(k):
    t=T[k]; g=random.Random(k*7+1); ok=0; err=Counter(); t0=time.time()
    for i in range(N):
        try:
            it=make(t,g,'sa' if t['sa'] and i%3==0 else 'mc'); it.update(s='math',g=1)
            e=check(it)
            if e: err[e]+=1
            else: ok+=1
        except Reject: err['rej']+=1
        except AssertionError as e: err['ASSERT '+str(e)]+=1
        except Exception as e:
            import traceback; err[repr(e)[:80]+traceback.format_exc().splitlines()[-3][-60:]]+=1
    return t['id'],ok,dict(err),time.time()-t0
if __name__=='__main__':
    with Pool() as p:
        for id_,ok,err,dt in p.imap_unordered(run,range(len(T))):
            if ok<N/4 or any(k!='rej' for k in err) or dt>4: print(id_,ok,err,f'{dt:.1f}s')
    print(len(T))
