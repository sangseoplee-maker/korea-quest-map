"""개념 카드: 문항의 핵심 문장(key)을 단원별로 모으고, 직접 쓴 보충 개념과 자주 빠지는 함정을 더한다."""
import json, os, re
from collections import Counter, defaultdict, OrderedDict
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', 'build'); OUT = os.path.join(HERE, '..', 'app', 'data')


def extra():
    D = defaultdict(list); k = None
    for ln in open(os.path.join(HERE, 'cards_extra.txt'), encoding='utf8'):
        ln = ln.strip()
        if ln.startswith('@'): k = tuple(ln[1:].split('|'))
        elif ln and ln[0] != '#': t, b = ln.split(': ', 1); D[k].append([t, b])
    return D


def build():
    E, C, used = extra(), [], set()
    for s in ('kor', 'math', 'eng', 'soc', 'sci'):
        X = json.load(open(os.path.join(RAW, f'{s}.json'), encoding='utf8')); W = 'type' if s == 'eng' else 'unit'; U = OrderedDict()
        for x in sorted(X, key=lambda x: (str(x['area']), x[W])): U.setdefault((x['area'], '지문 읽는 법' if x['area'] == '독서' else x[W]), []).append(x)
        for (area, unit), xs in U.items():
            if ' · ' in unit: continue
            pts = [list(p) for p in E.get((s, unit), [])]; used.add((s, unit)); K = Counter()
            for x in xs:
                for part in ([x['key']] if s in ('math', 'kor', 'eng') else re.split(r' / ', x['key'])): K[re.sub(r'^(\([가-라]\)|갑|을|병|정|[A-D])(은|는)? (?=[가-힣])', '', part).strip()] += 1
            seen = {p[0] for p in pts}
            for k, c in K.most_common():
                if len(pts) >= 14: break
                if c < max(2, len(xs) * .012) and s != 'soc': continue
                if s == 'eng' and re.search(r'\d', k): continue
                m = re.match(r'^([^$“:]{2,24}): (.+)$', k); p = [m[1], m[2]] if m else ['', k]
                if p[0] and p[0] in seen: continue
                seen.add(p[0]); pts.append(p)
            if not pts: pts = [['', t] for t, _ in Counter(x['tip'] for x in xs).most_common(2)]
            T = Counter(t for x in xs for t in x.get('trap', []) if t)
            C.append(dict(s=s, a=area, u=unit, g=sorted({x['g'] for x in xs}), p=pts, t=[t for t, _ in T.most_common(3)], n=len(xs)))
    miss = set(E) - used
    assert not miss, miss
    json.dump(C, open(os.path.join(OUT, 'cards.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    return C


if __name__ == '__main__':
    C = build(); print(len(C), '장', sum(len(c['p']) for c in C), '개념', os.path.getsize(os.path.join(OUT, 'cards.json')) // 1024, 'KB')
    for c in C:
        if c['u'] in ('행복의 의미', '정규분포', '지불할 금액', '철학', '빈칸 추론', '행복의 조건', '음운의 변동'): print(c['s'], c['u'], c['t']); [print('   -', p) for p in c['p'][:14]]
