"""수학 출제 공통: 수식 표기, 객관식/단답형 만들기."""
from fractions import Fraction as Fr
from math import gcd, isqrt, comb, perm, factorial
from core import Reject, shuffle_choices, table, Plot, svg, line, txt, path

T = []  # (함수, 학년들, 단답 가능, 비중)
SEC = {1: 45, 2: 95, 3: 170, 4: 270, 5: 420}
FILL = ['마지막 정리에서 계수 하나를 잘못 옮겼을 때 나오는 값이다. 구한 값을 처음 조건에 넣으면 성립하지 않는다.',
        '중간 식의 부호를 한 번 놓쳤을 때 나오는 값이다. 조건에 다시 대입해 확인하면 걸러진다.',
        '필요한 경우를 하나 빠뜨렸을 때 나오는 값이다. 경우를 나눈 기준을 다시 본다.',
        '구하라는 값이 아니라 풀이 중간에 나온 수를 답으로 고른 경우다. 발문의 마지막 줄을 다시 읽는다.']


def F(x, d=True):
    x = Fr(x)
    if x.denominator == 1: return str(x.numerator)
    s = '-' if x < 0 else ''
    return f'{s}\\{"dfrac" if d else "frac"}{{{abs(x.numerator)}}}{{{x.denominator}}}'


def sq(n):
    """n = a²b → (a, b)"""
    a, b, k = 1, n, 2
    while k * k <= b:
        while b % (k * k) == 0: b //= k * k; a *= k
        k += 1
    return a, b


def R(n, c=1):
    """c√n (유리수 계수 가능)"""
    a, b = sq(n); c = Fr(c) * a
    if b == 1: return F(c)
    s = '-' if c < 0 else ''
    c = abs(c)
    num = ('' if c.numerator == 1 else str(c.numerator)) + f'\\sqrt{{{b}}}'
    return s + (num if c.denominator == 1 else f'\\dfrac{{{num}}}{{{c.denominator}}}')


def co(c, v, first=False):
    c = Fr(c)
    if c == 0: return ''
    s = '-' if c < 0 else ('' if first else '+')
    a = abs(c)
    if v and a == 1: return s + v
    return s + F(a, False) + v


def P(cs, v='x'):
    """[a,b,c] → ax²+bx+c"""
    n = len(cs) - 1; out = ''
    for i, c in enumerate(cs):
        k = n - i
        out += co(c, '' if k == 0 else v if k == 1 else f'{v}^{k}' if k < 10 else f'{v}^{{{k}}}', out == '')
    return out or '0'


def ev(cs, x):
    r = 0
    for c in cs: r = r * x + c
    return r


def dv(cs):
    n = len(cs) - 1
    return [c * (n - i) for i, c in enumerate(cs[:-1])] or [0]


def mul(a, b):
    r = [0] * (len(a) + len(b) - 1)
    for i, x in enumerate(a):
        for j, y in enumerate(b): r[i + j] += x * y
    return r


def add(a, b):
    n = max(len(a), len(b)); a = [0] * (n - len(a)) + list(a); b = [0] * (n - len(b)) + list(b)
    return [x + y for x, y in zip(a, b)]


def integ(cs, a, b):
    n = len(cs)
    G = [Fr(c) / (n - i) for i, c in enumerate(cs)] + [0]
    return ev(G, Fr(b)) - ev(G, Fr(a))


def M(s): return f'${s}$'


def nz(rng, a, b, ex=(0,)):
    while True:
        v = rng.randint(a, b)
        if v not in ex: return v


def tpl(grades, area, unit, lv, name, sa=False, w=1.0, tip=''):
    """문항 틀 등록. 함수는 dict(q,val,wrong,sol,...)을 돌려준다."""
    def deco(f):
        T.append(dict(f=f, gr=grades, area=area, unit=unit, lv=lv, name=name, sa=sa, w=w, tip=tip, id=f.__name__))
        return f
    return deco


TIPS = {1: '쉬운 문항일수록 부호와 계산을 한 번 더 확인하고 바로 넘어가자.',
        2: '공식을 쓰기 전에 조건을 먼저 식으로 옮겨 적으면 계산 실수가 크게 준다.',
        3: '조건이 두 개면 식도 두 개가 나와야 한다. 아직 쓰지 않은 조건이 없는지 살피자.',
        4: '그래프나 표로 상황을 그린 뒤 경우를 나누자. 2분 안에 방향이 안 보이면 표시하고 넘어갔다가 돌아오자.',
        5: '최고난도 문항이다. 다른 문항을 모두 확인한 뒤 남은 시간에 조건 하나하나가 무엇을 막는지 따져 보자.'}


def make(t, rng, kind):
    """틀 t로 객관식(mc) 또는 단답형(sa) 문항을 만든다."""
    r = t['f'](rng)
    val = r['val']
    lv = max(1, min(5, r.get('lv', t['lv'])))
    it = dict(tpl='m_' + t['id'], fam=f"m_{t['id']}_{r.get('v', 0)}", area=t['area'], unit=t['unit'], type=t['name'],
              lv=lv, q=r['q'], sol=r['sol'], key=r['key'], app=r['app'], tip=t['tip'] or TIPS[lv], fig=r.get('fig', ''), box=r.get('box', ''))
    num = isinstance(val, (int, Fr))
    if kind == 'sa':
        if not (num and Fr(val).denominator == 1 and 0 <= val <= 999): raise Reject
        val = int(val)
        wr, seen = [], {val}
        for v, why, *_ in r['wrong']:
            if isinstance(v, (int, Fr)) and Fr(v).denominator == 1 and 0 <= v <= 999 and int(v) not in seen:
                seen.add(int(v)); wr.append([int(v), why])
        if not wr: raise Reject
        it.update(ans=val, wr=wr[:4], pt=3 if lv <= 2 else 4, sec=int(SEC[lv] * 1.1), form='단답형')
        return it
    tex = r.get('tex') or (lambda v: F(v))
    fmt = lambda v: v if isinstance(v, str) else M(tex(v))
    seen, ws = {fmt(val)}, []
    cand = []
    for v, why, *tr in r['wrong']:
        if fmt(v) not in seen: seen.add(fmt(v)); cand.append((v, why, tr[0] if tr else '계산 과정'))
    srt = num and all(isinstance(c[0], (int, Fr)) for c in cand) and not r.get('nosort') and 'ord' not in r
    if num:
        step = r.get('step') or (Fr(1, Fr(val).denominator) if Fr(val).denominator > 1 else (1 if abs(val) < 30 else 2 if abs(val) < 80 else 5 if abs(val) < 300 else 10))
        ks = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]; rng.shuffle(ks); ks.sort(key=abs)
        fill = [(v, FILL[i % 4], '계산 실수') for i, v in enumerate(v for v in (val + k * step for k in ks) if fmt(v) not in seen and not (val >= 0 and v < r.get('lo', 0)))]
    if srt:  # 정답 번호가 가운데로 몰리지 않게 작은 오답과 큰 오답의 수를 고른다
        lo, hi = [c for c in cand if c[0] < val], [c for c in cand if c[0] > val]; fl, fh = [c for c in fill if c[0] < val], [c for c in fill if c[0] > val]; opt = []
        for t in range(5):
            if len(lo) + len(fl) >= t and len(hi) + len(fh) >= 4 - t: opt.append((t, min(len(lo), t) + min(len(hi), 4 - t)))
        if not opt: raise Reject
        top = max(o[1] for o in opt); t = rng.choices([o[0] for o in opt], [1 if o[1] >= min(top, 2) else .12 for o in opt])[0]
        ws = (lo + fl)[:t] + (hi + fh)[:4 - t]
    else:
        ws = cand[:4]
        if len(ws) < 4:
            if not num: raise Reject
            ws += fill[:4 - len(ws)]
    if len(ws) < 4: raise Reject
    rows = [(val, r['sol'], '')] + ws
    if num and all(isinstance(x[0], (int, Fr)) for x in rows) and not r.get('nosort'):
        rows.sort(key=lambda x: r['ord'](x[0]) if 'ord' in r else x[0])
    else: rng.shuffle(rows)
    it.update(ch=[fmt(x[0]) for x in rows], why=[x[1] for x in rows], trap=[x[2] for x in rows])
    it['ans'] = [x[2] for x in rows].index('')
    it.update(pt=2 if lv == 1 else 3 if lv == 2 or (lv == 3 and rng.random() < .35) else 4, sec=SEC[lv], form='객관식')
    return it


def close(a, b, e=1e-6): return abs(float(a) - float(b)) < e


def must(c):
    if not c: raise AssertionError('독립 재계산 불일치')
