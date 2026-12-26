"""킬러 문항 만들기: 전체 2만 문항의 5%인 1,000문항을 따로 낸다.
   python3 kill.py [과목…]  →  build/k_<과목>.json  (앱 데이터는 build.py write 가 붙인다)"""
import sys, json, random, collections, importlib, os
import killlib
from core import check
from killlib import KM, kpol, ka, build, Reject

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'build')
PLAN = dict(kor=265, math=176, eng=265, soc=147, sci=147)


def key(it): return (it['q'], str(it.get('box')), str(it.get('pas'))[:200], str(it.get('ch') or it.get('ans')), it.get('fig', '')[:400])


def math_bank(rng):
    for m in ('kill_math1', 'kill_math2', 'kill_math3'): importlib.import_module(m)
    out, seen = [], set()
    for t in KM:
        got = tries = 0; fams = collections.Counter(); cap = -(-t['n'] // 2) + 1
        while got < t['n']:
            tries += 1
            if tries > 60000: raise SystemExit(f"{t['id']}: {got}/{t['n']}에서 멈춤")
            try: it = kpol(dict(build(t, rng), s='math'))
            except Reject: continue
            k = it['q'] + str(it.get('box'))
            if k in seen or (fams[it['fam']] >= cap and tries < 8 * t['n']): continue
            e = check(it) or ka(it)
            if e: raise SystemExit(f"{t['id']}: {e}\n{it['q']}")
            seen.add(k); fams[it['fam']] += 1; got += 1; out.append(it)
    return out


def main(which):
    for s in which:
        rng = random.Random(20261226 + len(s) * 7); L = math_bank(rng) if s == 'math' else importlib.import_module('kill_' + s).bank(rng)
        assert len(L) == PLAN[s], (s, len(L), PLAN[s])
        old = {key(it) for it in json.load(open(os.path.join(OUT, s + '.json')))} if os.path.exists(os.path.join(OUT, s + '.json')) else set()
        ks = [key(it) for it in L]; assert len(set(ks)) == len(ks), '킬러끼리 겹침'; assert not old & set(ks), '기존 문항과 겹침'
        for it in L: it.setdefault('s', s)
        json.dump(L, open(os.path.join(OUT, f'k_{s}.json'), 'w'), ensure_ascii=False)
        c = collections.Counter(it['ans'] for it in L if it.get('ch')); print(s, len(L), '학년', dict(collections.Counter(it['g'] for it in L)), '정답 번호', [c[i] for i in range(5)], '단답', sum(1 for it in L if not it.get('ch')), '틀', len({it['tpl'] for it in L}))


if __name__ == '__main__': main(sys.argv[1:] or list(PLAN))
