import random, sys, importlib, time
from core import check, polish, Reject
from collections import Counter
m=importlib.import_module(sys.argv[1]); N=int(sys.argv[2]); s=sys.argv[1][:3]
show=sys.argv[3].split(',') if len(sys.argv)>3 else []
for fn,w,*_ in m.GEN:
    g=random.Random(3); ok=0; err=Counter(); fam=set(); last=None
    for i in range(N):
        try:
            r=fn(g)
            for it in (r if isinstance(r,list) else [r]):
                it=polish(dict(it,s=s,g=1)); e=check(it)
                if e: err[e]+=1
                else: ok+=1; fam.add(it['fam']); last=it
        except Reject: err['rej']+=1
        except AssertionError as e: err['A:'+str(e)[:60]]+=1
        except Exception as e:
            import traceback; err[repr(e)[:80]+traceback.format_exc().splitlines()[-3][-60:]]+=1
    if any(k!='rej' for k in err) or ok<N/4: print(fn.__name__,ok,dict(err))
    if fn.__name__ in show or 'all' in show:
        import re
        t=lambda x: re.sub(r'<[^>]+>',' ',str(x))
        print('■',fn.__name__,last['lv'],t(last.get('pas','')),t(last.get('fig',''))[:200],last['q'],last.get('box'),last['ch'],last['ans']+1,'\n  해설',last['sol'],'\n')
print(len(m.GEN),'틀')
