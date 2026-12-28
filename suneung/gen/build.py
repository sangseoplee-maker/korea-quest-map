"""2만 문항 만들기: 과목·학년마다 유형 비중과 난도 비율에 맞춰 뽑고, 문제 파일(q)과 정답 파일(a)로 나눠 쓴다.
사용: python3 build.py            전체(5과목을 나란히)
      python3 build.py kor 0.1    한 과목만, 10% 분량으로 시험"""
import sys, os, json, math, random, hashlib, base64, importlib, shutil, time
from concurrent.futures import ProcessPoolExecutor
from core import *
import bench, explain

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'app', 'data')
RAW = os.path.join(HERE, '..', 'build')
SEED = 20260724
CHUNK = 420
SCI_W = {1: 3, 2: 5, 3: 5, 4: 5, 5: 5, 6: 2}  # 모의고사 25문항의 영역별 수와 같은 비율
SOC_W = {1: 5, 2: 8, 3: 12, 4: 12, 5: 9, 6: 12, 7: 11, 8: 14, 9: 9, 10: 8}


def level_mix(s, g):
    k = {1: -.35, 2: 0, 3: .27}[g]; w = {i + 1: p * math.exp(k * (i - 2)) for i, p in enumerate(bench.LEVEL_MIX[s])}; t = sum(w.values()); return {a: b / t for a, b in w.items()}


def fit_levels(T, W, mix, rng, n=14):
    """수학 틀마다 난도가 어떻게 나오는지 조금 뽑아 보고, 전체 난도 비율이 목표에 가까워지게 틀의 비중을 고친다(원래 비중의 0.3~3배 안에서)."""
    import mathlib; pr = {}; base = dict(W)
    for t in T:
        c = Counter()
        for _ in range(n * 6):
            try: c[mathlib.make(t, rng, 'mc')['lv']] += 1
            except Reject: continue
            if sum(c.values()) >= n: break
        k = sum(c.values()) or 1; pr[t['id']] = {l: v / k for l, v in c.items()} or {t['lv']: 1}
    for _ in range(60):
        tot = sum(W.values()); have = {l: sum(W[i] * p.get(l, 0) for i, p in pr.items()) / tot for l in mix}; r = {l: (mix[l] / have[l]) ** .5 if have[l] else 1 for l in mix}
        for i, p in pr.items(): W[i] = min(max(W[i] * math.exp(sum(v * math.log(r[l]) for l, v in p.items())), base[i] * .3), base[i] * 3)


def make_bank(s, g, n, bank):
    """한 과목·한 학년을 n문항 채운다. 꾸러미 = [(함수, 비중, 몫 이름)]"""
    rng = random.Random(f'{SEED}{s}{g}')
    parts = []  # (몫, 문항 수, [(함수, 비중)])
    if s == 'math':
        import mathlib; T = [t for m in ('math1', 'math2', 'math3', 'math4', 'math5', 'math6', 'math7', 'math8', 'math9', 'math10', 'math11', 'math12', 'math13', 'math14') for t in importlib.import_module(m).T]; seen = set(); T = [t for t in T if str(g) in str(t['gr']) and not (t['id'] in seen or seen.add(t['id']))]
        aw = Counter(t['area'] for t in T); nsa = round(n * 9 / 30); W = {t['id']: t['w'] / math.sqrt(aw[t['area']]) for t in T}; fit_levels(T, W, level_mix(s, g), rng); w = lambda t: W[t['id']]
        f = lambda t, k: (lambda r: mathlib.make(t, r, k))
        parts = [('단답형', nsa, [(f(t, 'sa'), w(t)) for t in T if t['sa']]), ('객관식', n - nsa, [(f(t, 'mc'), w(t)) for t in T])]
    elif s == 'eng':
        import eng_listen, eng_read, eng_info; eng_read.GRADE[0] = g; nl = round(n * 17 / 45)
        parts = [('듣기', nl, [(f, w) for f, w, _ in eng_listen.GEN]), ('독해', n - nl, [(f, w) for f, w, _ in eng_read.GEN + eng_info.GEN if w])]
    elif s == 'kor':
        import kor_read, kor_lit, kor_lang; kor_read.GRADE[0] = kor_lit.GRADE[0] = g; a, b = round(n * 20 / 45), round(n * 15 / 45)
        parts = [('독서', a, [(kor_read.read_set, 1)]), ('문학', b, [(f, w) for f, w, _ in kor_lit.GEN]), ('언어·화법·작문', n - a - b, [(f, w) for f, w, _ in kor_lang.GEN])]
    else:
        if s == 'sci':
            for m in ('sci2', 'sci3', 'sci4', 'sci5', 'sci6'): importlib.import_module(m)  # 불러오면 sci.GEN에 더해진다
        if s == 'soc': importlib.import_module('soc2')
        G = importlib.import_module(s).GEN; c = Counter()
        for _, w, a in G: c[a] += w
        A = {a: (SOC_W if s == 'soc' else SCI_W)[a] for a in c}; q = bench._largest(n, A)
        parts = [(a, q[a], [(f, w) for f, w, b in G if b == a]) for a in sorted(c)]
    mix = level_mix(s, g); need = {l: p * n for l, p in mix.items()}; got = Counter(); fams = Counter(); pos = Counter(); grps = Counter(); K = {'math': 9, 'kor': 8}.get(s, 5)
    for name, quota, gens in parts:
        tot = sum(w for _, w in gens); want = [quota * w / tot for _, w in gens]; have = [0] * len(gens); dead = Counter(); made = 0
        while made < quota:
            live = [i for i in range(len(gens)) if dead[i] < 6]
            if not live: raise SystemExit(f'문항 부족: {s}{g} {name} {made}/{quota}')
            i = max(live, key=lambda i: (want[i] - have[i]) / max(want[i], .1) + rng.random() * .05); C = []
            for t in range(70):
                try: r = gens[i][0](rng)
                except Reject: continue
                rs = [polish(dict(x, s=s, g=g)) for x in (r if isinstance(r, list) else [r])]; full = len(rs); rs = [x for x in rs if bank.fresh(x)]
                if not rs or full > 2 and len(rs) < 3 and t < 45: continue  # 한 지문에 딸린 문항이 거의 다 나온 묶음은 되도록 피한다
                C.append((sum((need[x['lv']] - got[x['lv']]) / need[x['lv']] - .22 * fams[x['fam']] - (4 * (pos[x['ans']] / max(1, pos['n']) - .2) if 'ch' in x else 0) for x in rs) / len(rs) - 1.5 * (1 - len(rs) / full), rng.random(), rs))
                if len(C) >= K: break
            if not C: dead[i] += 1; continue
            rs = max(C, key=lambda c: c[:2])[2][:quota - made]; k = 0; gid = rs[0].get('grp')
            if gid:
                grps[gid] += 1
                for x in rs: x['grp'] = f'{gid}_{grps[gid]}'
            for x in rs:
                x['part'] = name
                if bank.add(x): k += 1; got[x['lv']] += 1; fams[x['fam']] += 1; pos[x['ans'] if 'ch' in x else 'sa'] += 1; pos['n'] += 'ch' in x
            if k: made += k; have[i] += k
            else: dead[i] += 1
    return got


ORDER = ['s', 'g', 'fam', 'tpl', 'area', 'unit', 'type', 'pt', 'lv', 'sec', 'q', 'ans', 'sol', 'key', 'app', 'tip', 'form', 'pas', 'box', 'fig', 'ch', 'why', 'trap', 'wr', 'scr', 'no', 'grp', 'topic', 'cr', 'src_id', 'part', 'cross']


def one(arg):
    s, scale = arg; t = time.time(); bank = Bank(); info = {}
    for g in (1, 2, 3): info[g] = dict(make_bank(s, g, round(bench.GRADE_Q[s][g] * scale), bank))
    os.makedirs(RAW, exist_ok=True)
    p = os.path.join(RAW, f'{s}.json')
    with open(p + '.tmp', 'w', encoding='utf8') as f:
        json.dump([{k: x[k] for k in ORDER if x.get(k) not in (None, '', [])} for x in bank.items], f, ensure_ascii=False)
    os.replace(p + '.tmp', p)  # 과목을 나란히 만들 때 쓰다 만 파일을 읽지 않게
    return s, len(bank.items), info, round(time.time() - t, 1)


# ── 앱 파일로 쓰기 ─────────────────────────────
class Tab:
    def __init__(self): self.ix, self.S = {}, []
    def __call__(self, v):
        if isinstance(v, list): return [self(x) for x in v]
        if not isinstance(v, str): v = str(v)
        if v not in self.ix: self.ix[v] = len(self.S); self.S.append(v)
        return self.ix[v]


def hid(t, n=7):
    return base64.b32encode(hashlib.md5(t.encode()).digest())[:n].decode().lower()


def dump(path, o):
    with open(path, 'w', encoding='utf8') as f: json.dump(o, f, ensure_ascii=False, separators=(',', ':'))


def write(s):
    items = json.load(open(os.path.join(RAW, f'{s}.json'), encoding='utf8')); explain.run(s, items); os.makedirs(OUT, exist_ok=True); files = 0; kill = {}; kp = os.path.join(RAW, f'k_{s}.json')
    if os.path.exists(kp):
        for x in json.load(open(kp, encoding='utf8')):
            kill.setdefault(x['g'], []).append(x)
            if s == 'eng': explain.syn_rd(x)
    for g in (1, 2, 3):
        X = [x for x in items if x['g'] == g]; rng = random.Random(f'{s}{g}o'); U = {}
        for i, x in enumerate(X): U.setdefault(x.get('grp') or f'_{i}', []).append(x)
        us = list(U.values()); rng.shuffle(us); us.sort(key=lambda u: (str(u[0]['area']), str(u[0]['unit']) if s in ('soc', 'sci', 'math') else '', u[0].get('no', 0)))
        chunks = [[]]
        for u in us:
            if len(chunks[-1]) + len(u) > CHUNK: chunks.append([])
            chunks[-1] += u
        K = kill.get(g, []); K.sort(key=lambda x: (str(x['area']), str(x['unit']), str(x.get('src_id', '')), x['fam']))  # 킬러는 늘 꼬리에 따로 붙인다: 앞 문항의 차례와 파일이 그대로 남는다
        for i in range(0, len(K), CHUNK): chunks.append(K[i:i + CHUNK])
        a, un, ty, fm, gr = Tab(), Tab(), Tab(), Tab(), Tab(); C = dict(a=[], u=[], t=[], f=[], l=[], p=[], s=[], n=[], r=[], m=[], i=[]); sz = []
        for ci, ch in enumerate(chunks):
            q, an = Tab(), Tab(); Q, An = [], []
            for x in ch:
                C['a'].append(a(x['area'])); C['u'].append(un(x['unit'])); C['t'].append(ty(x['type'])); C['f'].append(fm(x['fam'])); C['l'].append(x['lv']); C['p'].append(int(x['pt'] * 2)); C['s'].append(x['sec']); C['n'].append(x.get('no', 0)); C['r'].append(gr(x['grp']) + 1 if x.get('grp') else 0); C['m'].append(0 if 'ch' in x else 1); C['i'].append(hid(Bank.key(dict(x, dk=x.get('src_id')) if s == 'kor' and x.get('grp') else x) + str(g)))
                o = dict(q=q(x['q']))
                for k in ('pas', 'box', 'fig', 'ch', 'cr', 'topic'):
                    if x.get(k): o[k] = q(x[k])
                if x.get('scr'): o['scr'] = [[w, q(t)] for w, t in x['scr']]
                if x.get('cross'): o['x'] = 1
                Q.append(o); y = dict(ans=x['ans'], sol=an(x['sol']), key=an(x['key']), app=an(x['app']), tip=an(x['tip']))
                if 'ch' in x: y.update(why=an(x['why']), trap=an(x['trap']))
                else: y['wr'] = [[v, an(w)] for v, w in x['wr']]
                for k in ('hd', 'gd'):
                    if x.get(k): y[k] = an(x[k])
                for k in ('st', 'rd', 'vo'):
                    if x.get(k): y[k] = an([[c for c in r if c] for r in x[k]])
                if x.get('ck'): y['ck'] = an(x['ck'])
                An.append(y)
            dump(os.path.join(OUT, f'q-{s}{g}-{ci}.json'), dict(S=q.S, I=Q)); dump(os.path.join(OUT, f'a-{s}{g}-{ci}.json'), dict(S=an.S, I=An)); sz.append(len(ch)); files += 2
        assert len(set(C['i'])) == len(X) + len(K), '번호가 겹침'
        dump(os.path.join(OUT, f'm-{s}{g}.json'), dict(s=s, g=g, n=len(X), N=len(X) + len(K), size=sz, area=a.S, unit=un.S, type=ty.S, fam=[hid(f, 6) for f in fm.S], **{'c_' + k: v for k, v in C.items()})); files += 1
    return files


if __name__ == '__main__':
    subs = [x for x in sys.argv[1:] if x.isalpha()] or list(bench.EXAM); scale = next((float(x) for x in sys.argv[1:] if not x.isalpha()), 1)
    if len(subs) == 5 and scale == 1 and os.path.isdir(OUT):
        for f in os.listdir(OUT):
            if f[:2] in ('q-', 'a-', 'm-'): os.remove(os.path.join(OUT, f))
    with ProcessPoolExecutor(5) as ex:
        for r in ex.map(one, [(s, scale) for s in subs]): print(*r)
        if scale == 1: print('파일', sum(ex.map(write, subs))); import cards; print('개념 카드', len(cards.build()))
