"""킬러 틀 시험: python3 killtest.py kill_math1 [번] [보기]"""
import sys, importlib, random, time
from collections import Counter
from core import *
import killlib
m = importlib.import_module(sys.argv[1]); n = int(sys.argv[2]) if len(sys.argv) > 2 else 60; show = sys.argv[3] if len(sys.argv) > 3 else ''
for t in killlib.KM:
    if show and show != t['id']: continue
    rng = random.Random(7); ok, bad, sig, kinds, t0 = 0, Counter(), set(), Counter(), time.time(); last = None
    for _ in range(n):
        try: it = killlib.kpol(dict(killlib.build(t, rng), s='math'))
        except Reject: bad['거름'] += 1; continue
        e = check(it) or killlib.ka(it)
        if e: bad[e] += 1; continue
        ok += 1; sig.add(Bank.same(it)); kinds[it['form']] += 1; last = it
    print(f"{t['g']} {t['id']:12s} 서로 다른 {len(sig):3d}/{t['n']} {dict(kinds)} {dict(bad)} {time.time() - t0:.1f}s")
    if show:
        print('Q', last['q'], last.get('box', ''), '| 답', last['ans'], last.get('ch', '')); print('S', last['sol']); [print(' -', x[0], ':', x[1]) for x in last['st']]; print('W', last.get('wr') or [w for w, t in zip(last['why'], last['trap']) if t])
