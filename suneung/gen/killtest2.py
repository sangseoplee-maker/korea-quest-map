"""킬러 과학·사회·국어·영어 틀 시험: python3 killtest2.py kill_sci 40 [틀이름]"""
import sys, random, importlib, re, time, collections
from core import check, Reject
from killlib import kpol, ka
m = importlib.import_module(sys.argv[1]); N = int(sys.argv[2]); one = sys.argv[3] if len(sys.argv) > 3 else ''; rng = random.Random(3)
for t in m.KS:
    if one and t['id'] != one: continue
    seen = {}; rej = 0; t0 = time.time(); a = collections.Counter()
    for _ in range(N):
        try: it = kpol(m.item(t, t['f'](rng), rng, 1))
        except Reject: rej += 1; continue
        e = check(it) or ka(it)
        if e: print('!!', t['id'], e, it['q'][:80]); break
        seen[it['pas'] + it['fig'] + str(it['box'])] = it; a[it['ans']] += 1
    print(t['id'], '서로 다른', len(seen), '/', t['n'], '거름', rej, dict(a), round(time.time() - t0, 1))
    if one and seen:
        it = list(seen.values())[0]; c = lambda s: re.sub(r'<svg.*?</svg>', '[그림]', str(s)).replace('</li>', ' /').replace('<li>', ' • ')
        c = (lambda c0: lambda s: re.sub(r'<[^>]+>', ' ', c0(s)))(c)
        print(c(it['pas']), '\n', c(it['fig']), '\n', it['q'], '\n', '\n '.join(it.get('box') or []), '\n', it['ch'], it['ans'] + 1)
        for s in it['st']: print(' -', s[0], ':', c(s[1]))
        print(' H', it['hd'], '\n S', c(it['sol'])[:400])
