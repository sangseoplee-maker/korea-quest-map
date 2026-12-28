"""일반 문항의 해설을 두껍게 한다. 문항을 만든 뒤 저장할 때 붙이므로 문항 번호와 차례는 바뀌지 않는다.

rd(지문 풀이)의 줄: [구분, 글] 또는 [구분, 글, 소제목]. 한 칸짜리 [제목]은 (가)·(나)처럼 묶음의 이름이다.
"""
import os, re
from difflib import SequenceMatcher

HERE = os.path.dirname(os.path.abspath(__file__))


CK = {}  # 영어 읽기 선택지 → 우리말 뜻
CK_T = ('빈칸 추론', '글의 주제', '글의 제목', '함축 의미 추론', '장문 제목')  # 어휘·어법·요약문은 해석과 풀이에서 다룬다


def read_ck():
    if not CK:
        L = [l for l in open(os.path.join(HERE, 'eng_ck.txt'), encoding='utf8').read().strip().split('\n') if l[0] != '@']
        assert len(L) % 2 == 0 and len(set(L[::2])) == len(L) // 2; CK.update(zip(L[::2], L[1::2]))
    return CK


def eng(X):
    import eng_ko as K, eng_why as W, lis_ko as S
    n = 0; T = read_ck()
    for x in X:
        if x.get('scr') and not x.get('rd'): S.attach(x); n += 1
        if not x.get('rd') and not x.get('scr'):
            assert K.attach(x) or K.attach2(x) or K.attach3(x), x['fam']; n += 1
        if x['type'] in CK_T and not re.search('[가-힣]', x['ch'][0]): x['ck'] = [T[c] for c in x['ch']]; W.more(x)
    return n


# ── 국어 ──────────────────────────────
# 글에 없는 서술 방식을 골랐을 때: 그 방식이라면 무엇이 보여야 하는지 알려 준다
NOWAY = {
    '서로 맞서는 두 이론을 절충한 새로운 이론': '맞서는 두 이론을 합쳐 새 이론을 내놓았다면 글쓴이가 만든 새 이름이나 원리가 나와야 한다. 이 글은 이미 있는 이론과 원리를 설명할 뿐이다.',
    '글쓴이가 직접 겪은 일을 바탕으로': '글쓴이가 겪은 일이라면 ‘나는 ~했다’처럼 자신의 경험이 나와야 한다. 이 글에는 글쓴이의 경험이 나오지 않는다.',
    '대상이 쇠퇴한 까닭을 분석하고': '대상이 힘을 잃었다는 내용도, 되살릴 방안도 나오지 않는다.',
    '가상의 대화를 이어 가며': '주고받는 대화가 없고, 독자에게 행동을 바꾸라고 요구하는 말도 없다.',
    '여러 나라의 제도를 견주어': '나라마다 제도가 어떻게 다른지 견주는 부분도, 하나를 가장 낫다고 고르는 부분도 없다.',
    '특정한 견해를 처음부터 끝까지 옹호하며': '글쓴이가 한쪽 편을 들며 반론을 물리치는 글이 아니라, 내용을 차분히 설명하는 글이다.',
    '여러 해에 걸친 통계의 변화를 표로': '해마다 달라지는 통계나 표가 없고, 앞날을 내다보는 부분도 없다.'}
NOTALK = {
    '청중에게 유행하는 노래를': '노래를 들려주는 부분이 없다. 소리나 자료를 쓰더라도 내용을 설명하기 위한 것이다.', '앞선 발표자의 내용을 요약하여': '앞서 발표한 사람이나 그 내용을 요약하는 말이 나오지 않는다.',
    '전문가의 말을 외국어로': '외국어로 옮긴 말이 한 군데도 없다.', '자신의 실수를 사과하며': '사과하는 말도, 하던 말을 멈추는 부분도 없다.', '옛이야기를 길게 들려주어': '옛이야기가 나오지 않는다. 지금의 일과 자료로 이야기한다.', '용어의 뜻을 사전에서': '사전을 찾아 읽어 주는 부분이 없다.',
    '속담과 격언을 나란히': '속담이나 격언을 여러 개 늘어놓은 부분이 없다.', '두 전문가의 대담을': '전문가 두 사람이 주고받는 말이 나오지 않는다.', '역사적 사건을 시간 순서대로': '역사적 사건을 다루지 않는다. 지금 겪는 문제를 다룬다.',
    '낯선 용어의 뜻을 하나하나': '글의 첫머리는 용어 풀이가 아니라 상황이나 인사로 시작한다.', '상대의 주장을 인용한 뒤': '남의 주장을 옮겨 놓고 비꼬는 말투가 없다.', '가상의 인물이 나누는 대화로': '꾸며 낸 인물의 대화가 없고, 글쓴이가 직접 설명한다.'}
FLOW = ('작품의 흐름과 맞는 설명이다.', '글의 내용과 맞는 설명이다.')


def read_ev():
    """독서: 문단 제목과 비교 문항의 근거"""
    import kor_read as R
    H, C, c = {}, {}, None
    for ln in open(os.path.join(HERE, 'kor_ev_read.txt'), encoding='utf8'):
        ln = ln.strip()
        if ln[:1] == '@':
            c, *h = [x.strip() for x in ln[1:].split('|')]; assert len(h) == len(R.PS[c]['P']), c; H[c] = h
        elif ln:
            for m in re.finditer(r'c(\d)=(\d)(?:\|(.*?))?(?= c\d=|$)', ln):
                C[(c, int(m[1]))] = (int(m[2]), m[3].strip()) if m[3] else (lambda f: (f[0], R.tr(f[1])))(R.PS[c]['F'][int(m[2])])
    assert set(H) == set(R.PS), set(R.PS) ^ set(H)
    need = {(i, n) for rows in R.CMP.values() for n, (_, ids) in enumerate(rows) for i in ids.split()}
    assert need == set(C), need ^ set(C)
    return H, C


def order(ids, titles, topic):
    """묶음 지문의 (가)·(나) 차례를 문항의 topic으로 되찾는다."""
    if len(ids) == 1: return ids
    return ids if ' / '.join(titles(i) for i in ids) == topic else ids[::-1]


def kor(X):
    import kor_ev as V, kor_lit as L, kor_lang as G, kor_read as R
    E = V.load(); ALL = {**L.ALL, **G.TK}; bad = V.check(E, ALL); assert not bad, bad[:5]
    H, C = read_ev(); LB = ['(가)', '(나)', '(다)']; n = 0
    say = {k: v for k, v in [(t, (gp, i)) for gp, rows in R.CMP.items() for i, (t, _) in enumerate(rows)]}
    vn = {v: k for k, v in L.VN.items()}
    for x in X:
        ar = x['area']
        if ar == '언어' or x.get('st'): continue
        why, old = list(x['why']), list(x['why']); ids = x['src_id'].split('+'); two = len(ids) > 1
        if ar == '독서':
            ids = order(ids, lambda i: R.PS[i]['title'], x['topic']); assert ' / '.join(R.PS[i]['title'] for i in ids) == x['topic'], x['fam']; rd = []
            for k, i in enumerate(ids):
                if two: rd.append([f'{LB[k]} {R.PS[i]["title"]}'])
                rd += [[f'{a}문단', ' '.join(R.tr(t) for p, t, _ in R.PS[i]['F'] if p == a), h] for a, h in enumerate(H[i], 1)]
            for j, w in enumerate(why):
                if w.startswith('이러한 서술은 글에서'): why[j] = next(v for k, v in NOWAY.items() if k in x['ch'][j])
                elif x['tpl'] == 'k_cmp':
                    t = re.sub(r'^\((가|나)\)(는 \((가|나)\)와 달리|와 \(나\)는 모두) ', '', x['ch'][j]).rstrip('.'); gp, r = say[t]; own = R.CMP[gp][r][1].split()
                    ev = [f'{LB[k]} {C[(i, r)][0]}문단: {C[(i, r)][1]}' for k, i in enumerate(ids) if i in own]
                    why[j] = w + ' ' + (' '.join(ev) or f'이 글에 나오지 않는 ‘{R.PS[own[0]]["title"]}’에 대한 설명이다.')
        else:
            tk = ar in ('화법', '작문')
            if not tk: ids = order(ids, lambda i: L.short(ALL[i]), x['topic'])
            rd = []
            for k, i in enumerate(ids):
                if two: rd.append([f'{LB[k]} {L.short(ALL[i])}'])
                rd += [list(r) for r in E[i]['R']]
            kind = x['tpl'][2:]
            for j, w in enumerate(why):
                c = x['ch'][j]
                if kind == 'mean':
                    ev = next(E[i]['S'][m] for i in ids for m, s in enumerate(ALL[i]['S']) if c in (L.br(s, 0), L.br(s, 1)))
                    why[j] = ev if w in FLOW else f'{w} {ev}'
                elif kind == 'way':
                    a = next((a for a, (t, _) in G.TA.items() if t + '.' == c), None)
                    why[j] = f'{w} 본문의 “{E[ids[0]]["X"][a]}”에서 볼 수 있다.' if a else next(v for k, v in NOTALK.items() if c.startswith(k))
                elif kind == 'expr':
                    a = next((a for D in (L.VA, L.PA) for a, (t, u) in D.items() if t + '.' == c and w == u + '.'), None); hit = [E[i]['X'][a] for i in ids if a and a in E[i]['X'] and (not two or LB[ids.index(i)] in x['q'])]
                    if hit: why[j] = f'{w} 본문의 “{hit[0]}”에서 볼 수 있다.'
                elif kind == 'common':
                    a = next(a for a, (t, _) in L.VA.items() if t + '.' == c); ev = [f'{LB[k]}의 “{E[i]["X"][a]}”' for k, i in enumerate(ids) if a in E[i]['X']]
                    if j == x['ans']: why[j] = f'{w} {", ".join(ev)}에서 볼 수 있다.'
                    elif len(ev) == 1: k = 0 if ev[0][1] == '가' else 1; why[j] = f'{ev[0]}에서는 볼 수 있지만, {LB[1 - k]}에는 없는 특징이다.'
                elif kind == 'differ':
                    ab = [vn[re.sub(r'[을를]$', '', s)] for s in re.match(r'\(가\)는 (.+?) 통해, \(나\)는 (.+?) 통해', c).groups()]; ev = [f'{LB[k]}의 “{E[i]["X"][a]}”' if a in E[i]['X'] else '' for k, (i, a) in enumerate(zip(ids, ab))]
                    if j == x['ans']: why[j] = f'{w} {", ".join(e for e in ev if e)}에서 볼 수 있다.'
                    elif sum(map(bool, ev)) == 1: k = 0 if ev[0] else 1; why[j] = f'{w} {ev[k]} 같은 말이 있으니 {["앞", "뒷"][k]}부분만 맞는 설명이다.' if f'{LB[k]}에는' not in w else w
        a = x['ans']
        if why[a] != old[a]: assert old[a] in x['sol'], (x['fam'], x['sol'], old[a]); x['sol'] = x['sol'].replace(old[a], why[a], 1)
        x['why'], x['rd'] = why, rd; n += 1
    return n


def math(X):
    """유형마다 ‘왜 이렇게 풀까’ 글(gd)을 붙인다. 글은 math_gd.txt: 물음에 맞는 정규식(?…)이 먼저, 없으면 ‘기억할 것’이 같거나 가장 비슷한 글"""
    R, K, n = {}, {}, 0
    for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'math_gd.txt'), encoding='utf8'):
        if l[0] == '#': continue
        t, k, g = l.rstrip('\n').split('\t')
        if k[0] == '?': R.setdefault(t, []).append((re.compile(k[1:]), g))
        else: K.setdefault(t, {})[k] = g
    for x in X:
        t = x['tpl'][2:]; z = f"{x['q']} ¦ {x['sol']}".replace('dfrac', 'frac')
        for s in ('$', '\\mathrm', '\\displaystyle', '\\,', '\\;'): z = z.replace(s, '')
        z = re.sub(r'\s+', ' ', z); k = re.sub(r'-?\d+', '#', x['key']); D = K.get(t, {}); g = next((g for r, g in R.get(t, []) if r.search(z)), None) or D.get(k)
        if not g and D:
            r, b = max((SequenceMatcher(None, a, k).ratio(), a) for a in D)
            if r > .8: g = D[b]
        if g: x['gd'] = g; n += 1
    return n


FN = dict(eng=eng, kor=kor, math=math)


def run(s, X):
    return FN[s](X) if s in FN else 0
