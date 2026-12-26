"""킬러 문항(최고난도) 공통 도구. 보통 문항과 따로 두고, 해설을 단계별(st)로 자세히 적는다.

st = [[단계 제목, 본문(, 그림)], …]   차례대로 읽으면 혼자서도 따라올 수 있게 쓴다
rd = [[왼쪽, 오른쪽], …]              지문 풀어 읽기: 영어는 [문장, 우리말], 국어는 [문단, 요지]
vo = [[낱말, 뜻], …]                  어려운 낱말
hd = '…'                             왜 어려운가 / 어디서 막히나"""
import re, random
from itertools import combinations
from mathlib import *
from mathlib import S as _S

KM = []  # 수학 틀 (함수, 학년, 영역, 단원, 이름, 문항 수)
CAN = re.compile('견주어 처음으로 달라지는|조건에 맞지 않는 값이다\\. 이 값이')  # 틀에 박힌 해설은 킬러에서 금지


def kill(g, area, unit, name, n, w=1):
    def deco(f):
        KM.append(dict(f=f, g=g, area=area, unit=unit, name=name, n=n, id=f.__name__)); return f
    return deco


def Z(L, x):
    """@a 표기를 값으로 바꾼다(목록 안까지)"""
    if isinstance(x, str): return x if x.startswith('<svg') else _S(x, L)
    if isinstance(x, (list, tuple)): return type(x)(Z(L, y) for y in x)
    return x


def Q(L, **r):
    """틀의 결과: 글자마다 @이름을 채운다. w = [(값, 까닭, 함정)]"""
    L = dict(L); return {k: (Z(L, v) if k not in ('val', 'tex') else v) for k, v in r.items()}


def build(t, rng, sa=None):
    """틀 → 문항. 서로 다른 오답 4개의 까닭이 모두 있으면 객관식도 만들 수 있다."""
    r = t['f'](rng); val = r['val']; tx = r.get('tex') or (lambda v: F(v)); fmt = lambda v: v if isinstance(v, str) else f'${tx(v)}$'
    seen, W = {fmt(val)}, []
    for v, why, *tr in r['w']:
        if CAN.search(why): raise AssertionError('틀에 박힌 해설 ' + t['id'])
        if isinstance(v, (int, Fr)) and (r.get('pos') and v <= 0): continue
        if fmt(v) not in seen: seen.add(fmt(v)); W.append((v, why, tr[0] if tr else '경우 누락'))
    num = isinstance(val, (int, Fr)); it = dict(tpl='k_' + t['id'], fam=f"k_{t['id']}_{r.get('v', 0)}", area=t['area'], unit=t['unit'], type=t['name'], g=t['g'], lv=5, kl=1, q=r['q'], fig=r.get('fig', ''), box=r.get('box', ''), pas=r.get('pas', ''),
        st=[list(x) for x in r['st']], hd=r['hd'], key=r['key'], app=r['app'], sol=r['sol'], tip=r.get('tip') or KT[len(r['q']) % len(KT)], pt=4)
    can = num and Fr(val).denominator == 1 and 0 <= val <= 999 and not r.get('tex'); ws = [w for w in W if isinstance(w[0], (int, Fr)) and Fr(w[0]).denominator == 1 and 0 <= w[0] <= 999]
    if sa is None: sa = len(W) < 4 or (can and len(ws) > 1 and rng.random() < .5)
    if sa:
        if not can or not ws: raise Reject
        it.update(ans=int(val), wr=[[int(w[0]), w[1]] for w in ws[:4]], sec=480, form='단답형'); return it
    if len(W) < 4: raise Reject
    if len(W) > 4 and all(isinstance(w[0], (int, Fr)) for w in W) and num:  # 정답 번호가 한쪽으로 몰리지 않게 오답을 고른다
        tgt = rng.randrange(5); W = min((list(c) for c in combinations(W, 4)), key=lambda c: (abs(sum(w[0] < val for w in c) - tgt), rng.random()))
    rows = [(val, r['sol'], '')] + W[:4]
    if all(isinstance(x[0], (int, Fr)) for x in rows): rows.sort(key=lambda x: x[0])
    else: rng.shuffle(rows)
    it.update(ch=[fmt(x[0]) for x in rows], why=[x[1] for x in rows], trap=[x[2] for x in rows], sec=420, form='객관식'); it['ans'] = [x[2] for x in rows].index(''); return it


KT = ['조건마다 번호를 매기고, 쓴 조건은 지워 가자. 끝까지 남은 조건이 있으면 그것이 답을 가르는 조건이다.',
      '2분 안에 첫 식이 나오지 않으면 표시하고 넘어갔다가, 다른 문항을 모두 확인한 뒤 돌아오자.',
      '구한 값을 처음 조건에 다시 넣어 확인하자. 최고난도 문항의 오답은 대부분 걸러야 할 경우를 남긴 것이다.',
      '그림을 크게 그리고 움직이는 것과 멈춰 있는 것을 다른 색으로 표시하면 경우가 보인다.',
      '경우를 나누기 전에 “무엇이 바뀌면 상황이 달라지는가”를 한 줄로 적어 보자.']


def kpol(it):
    """polish가 손대지 않는 칸(단계·어려운 까닭)의 조사를 맞춘다"""
    from core import polish, fixjosa, split_tex
    it = polish(it); f = lambda t: fixjosa(split_tex(t) if it.get('s') == 'math' else t)
    it['st'] = [[f(x[0]), f(x[1]), *x[2:]] for x in it['st']]; it['hd'] = f(it['hd'])
    if it.get('wr'): it['wr'] = [[v, f(w)] for v, w in it['wr']]
    return it


def ka(it):
    """킬러 문항만의 검사"""
    if len(it.get('st') or []) < 3: return '단계 부족'
    n = sum(len(re.sub(r'<svg.*?</svg>|<[^>]+>', '', x[1])) for x in it['st'])
    if n < 160: return f'해설이 짧음 {n}'
    if not it.get('hd'): return '어려운 까닭 없음'
    b = ' '.join(x[0] + ' ' + x[1] for x in it['st']) + it['hd'] + ' '.join(it.get('why') or []) + ' '.join(str(w[1]) for w in it.get('wr') or [])
    if CAN.search(b): return '틀에 박힌 해설'
    if b.count('$') % 2: return '수식 짝'
    if it.get('s') == 'math' and re.search(r'@[A-Za-z{!+*&]', b): return '안 채워진 값'
    if re.search(r'\bNone\b(?! of)|\bnan\b|Fraction\(', re.sub(r'\$[^$]*\$', '', b)): return '깨진 글'
    for x in (it.get('why') or []):
        if len(re.sub(r'<[^>]+>', '', x)) < 12: return '선택지 해설이 짧음: ' + x
    return ''


def par(r, v='x'): return v if r == 0 else f'({lin(r, v)})'
def cases(rows): return '<ul class="cs">' + ''.join(f'<li>{r}</li>' for r in rows) + '</ul>'
def fig(s): return s.replace('class="fig"', 'class="fig sm"', 1)
