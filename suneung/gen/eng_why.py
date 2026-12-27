"""영어 읽기 오답의 까닭을 구체적으로 한다. ‘글의 일부만 가져왔다’, ‘글과 반대이다’로 끝내지 않고 글의 어느 문장 때문인지 짚는다.

eng_opp.txt: 글의 내용과 반대인 선택지마다 어긋나는 문장(우리말 해석)을 사람이 읽고 골라 적은 표. 한 줄 = 선택지<탭>문장(<탭>다른 판의 문장).
"""
import os, re
from difflib import SequenceMatcher

HERE = os.path.dirname(os.path.abspath(__file__))
O, N, S = '글의 내용과 반대이다.', '글에 나오지 않는 내용이다.', '글의 낱말이나 일부 내용만 가져왔을 뿐 중심 내용이 아니다.'
STOP = set("""a an the of to in on at for with and or but not no is are was were be been being it its they them their we our us you your he his she her i my me
this that these those there who what which when how why where whether than more most less least as by from into about over under up out off so too very can could
may might must should will would do does did have has had make makes made making people person way ways thing things one ones others other another all every any some
never always only just if then need needs reason reasons best good much many like new time first give take want wants know learn become without right method methods kind kinds place places part parts use using used show shows""".split())
_T = {}


def table():
    if not _T:
        for l in open(os.path.join(HERE, 'eng_opp.txt'), encoding='utf8'):
            e, *k = l.rstrip('\n').split('\t'); assert k and e not in _T, e; _T[e] = k
    return _T


def stem(w):
    w = re.sub(r"'s?$", '', w.lower().replace('’', "'"))
    for a in ('ing', 'ied', 'ies', 'ed', 'es', 's'):
        if w.endswith(a) and len(w) - len(a) >= 3: return w[:-3] + 'y' if a in ('ied', 'ies') else w[:-len(a)].rstrip('e')
    return w.rstrip('e')


def bag(s): return {stem(w): w for w in re.findall(r"[A-Za-z][A-Za-z'’]*", s) if w.lower() not in STOP and len(w) > 2}


def cite(k): return re.sub(r'\.$', '', re.sub('[“”]', lambda m: '‘' if m[0] == '“' else '’', k))


def opposite(x, e):
    """고른 문장이 이 문항의 글에 있으면 그것, 없으면(표현만 바꾼 판) 가장 닮은 문장"""
    ko = [l[1] for l in x['rd']]
    for k in table().get(e, ()):
        if k in ko: return k
    r = max(((SequenceMatcher(None, a, k).ratio(), a) for k in table().get(e, ()) for a in ko), default=(0, ''))
    return r[1] if r[0] >= .5 else None


def more(x):
    """맨 앞의 갈래 이름은 그대로 두고 그 뒤에 근거를 끼운다."""
    n = 0
    for i, w in enumerate(x['why']):
        if i == x['ans']: continue
        e = x['ch'][i]; t = None
        if w.startswith(O):
            k = opposite(x, e); t = f'글에는 “{cite(k)}”라고 나온다.' if k else None; h = O
        elif w.startswith((S, N)):
            B = bag(e); G = [bag(l[0]) for l in x['rd']]  # 글에서 드문 낱말이 겹칠수록 높은 점수
            c, l = max(((sum(1 / sum(s in g for g in G) for s in B if s in q), l) for q, l in zip(G, x['rd'])), key=lambda a: a[0]); h = S if w.startswith(S) else N
            T = bag(l[0]); W = [T[s] for s in B if s in T and len(T[s]) > 4]
            if h == S and c > .34: t = f'글에 “{cite(l[1])}”라는 문장이 있어 눈에 익을 뿐이다.'
            elif W:  # 겹치는 낱말이 글 곳곳에 나오면 한 문장을 짚어도 까닭이 되지 않는다
                if h == S: t = f'글에 여러 번 나오는 낱말({", ".join(W[:2])})을 써서 눈에 익을 뿐이다.'
                else: t = f'같은 낱말({", ".join(W[:2])})이 글에 나오지만, 이런 내용은 말하지 않는다.'
        if t: x['why'][i] = f'{h} {t}{w[len(h):]}'; n += 1
    return n
