"""영어 지문의 우리말 해석(eng_ko1~6.txt)을 문항에 잇는다. 문항은 문장마다 표현을 하나씩 골라 만들었으므로, 문항에 남은 낱말로 어느 표현이 쓰였는지 되짚는다."""
import glob, os, re
import eng_read as R

HERE = os.path.dirname(os.path.abspath(__file__))
words = lambda t: re.findall(r"[a-z0-9]+", re.sub(r'<[^>]+>', ' ', t).lower().replace('’', "'"))


def load():
    D, cur = {}, None
    for f in sorted(glob.glob(os.path.join(HERE, 'eng_ko[0-9].txt'))):
        for raw in open(f, encoding='utf-8'):
            t = raw.strip()
            if not t: continue
            if t[0] == '@': cur = D.setdefault(t[1:], dict(S=[], O='', W=[])); assert not cur['S'], t
            elif t[:2] == 'O ': cur['O'] = t[2:]
            elif t[:2] == 'W ': cur['W'] = [[y.strip() for y in x.split('=', 1)] for x in t[2:].split(';')]
            else: cur['S'].append([x.strip() for x in t.split(' || ')])
    return D


KO = load()
PS = {p['id']: p for p in R.PS}


def check():
    assert set(KO) == set(PS), set(KO) ^ set(PS)
    for i, p in PS.items():
        k = KO[i]; assert len(k['S']) == len(p['S']), (i, len(k['S']), len(p['S']))
        for n, (a, b) in enumerate(zip(p['S'], k['S'])):
            assert len(a) == len(b), (i, n, len(a), len(b))
            for x, y in zip(a, b): r = len(y) / len(R.plain(x)); assert .28 < r < .95, (i, n, round(r, 2), y)
        assert k['O'] and 7 <= len(k['W']) <= 11 and all(len(w) == 2 and re.search('[가-힣]', w[1]) for w in k['W']), i
        text = ' '.join(R.plain(x) for s in p['S'] for x in s).lower()
        for w, _ in k['W']:
            c = [t for t in re.findall(r'[a-z]+', w.lower()) if len(t) > 3 and t not in ('give', 'have', 'oneself', 'jury')]  # 글에는 바뀐 꼴로 나온다
            for t in c: assert t[:max(4, len(t) - 3)] in text, (i, w, t)
    return len(KO), sum(len(k['S']) for k in KO.values())


def attach(x):
    """지문 문항 하나에 문장별 해석(rd)과 낱말(vo)을 붙인다."""
    i = str(x.get('src_id') or ''); p, k = PS.get(i), KO.get(i)
    if not p or not k: return False
    have = set(words(' '.join(str(x.get(c, '')) for c in ('box', 'pas')))); seq = ' '.join(words(' '.join(str(x.get(c, '')) for c in ('box', 'pas')))); rd = []
    for a, b in zip(p['S'], k['S']):
        T = [R.plain(t) for t in a]
        def fit(t):
            w = words(t); return sum(q in seq for q in (' '.join(w[j:j + 3]) for j in range(max(1, len(w) - 2)))) / max(1, len(w) - 2) + sum(q in have for q in w) / len(w) / 100
        j = max(range(len(T)), key=lambda n: fit(T[n])); rd.append([T[j], b[j]])
    if x['type'] == '무관한 문장': s, n = p['O']; rd.insert(n - 1, [s, k['O'] + ' (글의 흐름과 관계없는 문장)'])
    x['rd'], x['vo'] = rd, k['W']
    return True


if __name__ == '__main__': print(*check())
