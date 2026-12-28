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


def read_syn():
    """eng_syn.txt: 문장 → [표시한 문장, ‘짚을 말|설명’, …]"""
    D, c = {}, None
    for l in open(os.path.join(HERE, 'eng_syn.txt'), encoding='utf8'):
        l = l.rstrip('\n')
        if l[:2] == '> ': c = [l[2:]]; k = re.sub(r'[_*]', '', l[2:]).replace(' / ', ' '); assert k not in D, k; D[k] = c
        elif l[:2] == '- ': assert '|' in l, l; c.append(l[2:])
    return D


TOK = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9,:]*[A-Za-z0-9])?|[^\sA-Za-z0-9]")  # 낱말·수·부호 하나씩
SAME = [{'he', 'she'}, {'his', 'her', 'him'}, {'himself', 'herself'}]
NUM = set('two three four five six seven eight nine ten eleven twelve'.split())
MON = set('january february march april may june july august september october november december'.split())
SYN = {}  # 뼈대 → [(표시한 문장, 풀이)], 'low' → 소문자로 나온 적이 있는 낱말


def bone(w):
    return next((f'~{i}' for i, s in enumerate(SAME) if w.lower() in s), '#' if w[0].isdigit() else '#n' if w in NUM else '@' if w[0].isupper() else w)


def syn(e):
    """구문 풀이. 똑같은 문장이 없으면 이름·날짜·수·대명사만 다른 문장을 찾아 그 말만 바꾼다"""
    if not SYN:
        Y = read_syn(); SYN.update(all=Y, low={w for k in Y for w in re.findall(r"\b[a-z]+", k)}, idx={})
        for k in Y: SYN['idx'].setdefault(tuple(map(bone, TOK.findall(k))), []).append(k)
    if e in SYN['all']: return SYN['all'][e]
    N = TOK.findall(e)
    for k in SYN['idx'].get(tuple(map(bone, N)), []):
        O = TOK.findall(k)
        if any(a != b and bone(a) == '@' and ({a.lower(), b.lower()} - MON) & SYN['low'] for a, b in zip(O, N)): continue  # 이름이 아닌 낱말이 다르면 다른 문장
        M, *P = SYN['all'][k]; i = -1
        def nx(m): nonlocal i; i += 1; return N[i]
        M = TOK.sub(lambda m: m[0] if m[0] in '_*/' else nx(m), M)
        assert re.sub(r'[_*]', '', M).replace(' / ', ' ') == e, (e, M)
        def fix(m):  # 풀이 속 영어 토막: 문장에서 같은 자리를 찾아 바꾼다
            W = TOK.findall(m[0]); L = [w.lower() for w in W]; o = [w.lower() for w in O]
            at = next((j for j in range(len(o) - len(L) + 1) if o[j:j + len(L)] == L), None)
            if at is None:
                D = {a.lower(): b for a, b in zip(O, N) if a != b}; S = {(x, D[x].lower()) for x in D if x in 'he she his her him himself herself'.split()}
                if S: D = {**({'he': 'she', 'his': 'her', 'him': 'her', 'himself': 'herself'} if S & {('he', 'she'), ('his', 'her'), ('him', 'her')} else {'she': 'he', 'herself': 'himself'}), **D}
                return TOK.sub(lambda q: (lambda b: b if not b or not q[0].isalpha() or bone(b) == '@' and b.lower() not in 'he she his her him' else b.capitalize() if q[0][0].isupper() else b.lower())(D.get(q[0].lower(), q[0])), m[0])
            R = iter(zip(W, N[at:])); return TOK.sub(lambda q: (lambda a, b: a if a.lower() == b.lower() else b if a[0].isupper() or bone(b) == '@' else b.lower())(*next(R)), m[0])
        return [M, *(re.sub(r"[A-Za-z0-9][A-Za-z0-9'’ ,-]*[A-Za-z0-9]|[A-Za-z]", fix, p) for p in P)]
    return []


IRR = dict(**{'break': 'broke broken', 'try': 'tried tries'}, steal='stole stolen', give='gave given', take='took taken', hold='held', leave='left', tear='tore torn', run='ran', ring='rang rung', freeze='froze frozen', fall='fell fallen', keep='kept', tell='told', find='found', make='made', go='went gone', come='came', get='got', bring='brought', think='thought', buy='bought', pay='paid', say='said', see='saw seen', stand='stood', lose='lost', speak='spoke spoken', write='wrote written', wear='wore worn', catch='caught', teach='taught', feel='felt', build='built', send='sent', spend='spent', grow='grew grown', know='knew known', throw='threw thrown', draw='drew drawn', blow='blew blown', fly='flew flown', begin='began begun', drink='drank drunk', sing='sang sung', swim='swam swum', drive='drove driven', rise='rose risen', ride='rode ridden', choose='chose chosen', forget='forgot forgotten', hide='hid hidden', bite='bit bitten', eat='ate eaten', lie='lay lain lying', lay='laid', sell='sold', sit='sat', win='won', shake='shook shaken', shrink='shrank shrunk', cry='cried cries', dry='dried dries', fry='fried', die='dying', tie='tying', misunderstand='misunderstood', understand='understood', overcome='overcame', become='became', withdraw='withdrew', stick='stuck', strike='struck', bend='bent', lend='lent', mean='meant', meet='met', lead='led', feed='fed', bear='bore born', be='is are was were been being am ’s ’re', have='has had having', do='does did done', oneself='myself yourself himself herself itself ourselves themselves', one='my your his her its our their')


def in_text(w, t):
    """낱말이나 숙어가 글에 (활용한 꼴로라도) 나오는가"""
    f = lambda y: len(y) < 2 and y != 'a' or y in ('a', 'b', 'sb', 'sth', 'something', 'someone') or any(re.search(r'(?<![a-z])' + re.escape(z), t) for z in [y[:max(3, len(y) - 2)] if len(y) > 3 else y, *IRR.get(y, '').split()])
    return all(f(y) for y in re.findall('[a-z]+', w.lower().replace('-ing', '')))


def syn_rd(x):
    if x.get('rd') and not x.get('scr'): x['rd'] = [[*r[:2], *syn(re.sub(r'<[^>]+>', '', r[0]).strip())] for r in x['rd']]  # 구문·문법 풀이(15낱말 이상 긴 문장)


def eng(X):
    import eng_ko as K, eng_why as W, lis_ko as S
    n = 0; T = read_ck()
    for x in X:
        if x.get('scr') and not x.get('rd'): S.attach(x); n += 1
        if not x.get('rd') and not x.get('scr'):
            assert K.attach(x) or K.attach2(x) or K.attach3(x), x['fam']; n += 1
        if x['type'] in CK_T and not re.search('[가-힣]', x['ch'][0]): x['ck'] = [T[c] for c in x['ch']]; W.more(x)
        if not x.get('scr') and x.get('vo'): t = re.sub('<[^>]+>', '', ' '.join([*(r[0] for r in x['rd']), x['pas'] if isinstance(x.get('pas'), str) else '', *x['ch']])).lower(); x['vo'] = [w for w in x['vo'] if in_text(w[0], t)]
        syn_rd(x)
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
    n += gram([x for x in X if x['area'] == '언어' and not x.get('st')])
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
    for l in open(os.path.join(HERE, 'math_gd.txt'), encoding='utf8'):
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


def gram(X):
    """국어 언어(문법): gram_ex.txt의 개념 글(gd)·푸는 차례(rd)·헷갈리기 쉬운 곳(hd)에, 문항에 나온 낱말·문장의 풀이(gram_words.txt)를 붙인다"""
    from core import J as J0, CIRC
    import kor_lang as G
    J = lambda w, pair: w + pair.split('/')[0] if re.search('[ㄱ-ㅎ]’$', w) else J0(re.sub(r'-(?=’$)', '', w), pair).replace('’', '-’', 1) if w.endswith('-’') else J0(w, pair)  # ‘-ㄹ’이, ‘깊-’은
    D, W, c = exdata('gram_ex.txt'), {}, None
    for l in open(os.path.join(HERE, 'gram_words.txt'), encoding='utf8'):
        l = l.rstrip('\n')
        if l[:2] == '# ' or not l: continue
        if l[:3] == '## ': c = W[l[3:]] = {}; continue
        k, *v = l.split('|')
        if c is W.get('뜻'): k, v = (k, v[0]), v[1:]
        assert k not in c, l; c[k] = v
    # 자료와 풀이의 짝이 빠짐없이 맞는지
    for name, L in dict(음운=[w[0] for w in G.PH], 발음=[w[0] for w in G.PR], 형성=[w[0] for v in G.WF.values() for w in v], 대등=[w[0] for w in G.CJ['대등하게 이어진 문장']], 종속=[w[0] for w in G.CJ['종속적으로 이어진 문장']], 성분=[w[0] for v in G.CF.values() for w in v], 생략=[w[0] for v in G.OM.values() for w in v],
                        겹문장=[w[0] for w in G.NS], 높임=[w[0] for w in G.HN], 피동=[w[0] for v in dict(G.PC).values() for w in v], 맞춤법=[w[0] for w in G.SP], 띄어쓰기=[w[0] for w in G.SW], 뜻=[(w, m) for w, v in G.MN.items() for m, _ in v], **{k: [w[1][1:-1] for w in v] for k, v in G.SN.items() if k != '서술절'}).items(): assert set(L) == set(W[name]), (name, set(L) ^ set(W[name]))
    PH = {w[0]: w for w in G.PH}; FIN = ['', *'ㄱㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', *'ㄷㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', *'ㅁㅂ', 'ㅂㅅ', *'ㅅㅆㅇㅈㅊㅋㅌㅍㅎ']; INI, MID = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
    ph = lambda s: [y for ch in s for i in [ord(ch) - 0xAC00] for y in [*INI[i // 588].replace('ㅇ', ''), MID[i % 588 // 28], *FIN[i % 28]]]
    CL = {w[0]: (k, w[1][1:-1]) for k, v in G.SN.items() for w in v}; MO = {m[0]: m for m in G.MO}; N = lambda j: CIRC[j]

    def clause(s):
        """안긴절이 든 문장 → [소제목, 풀이]"""
        k, z = CL[s]; h = f'‘{z}’ {k}'
        if k == '서술절': t = s[:s.index(z)].strip(); return h, f'주어처럼 보이는 말이 ‘{t}’과 ‘{z.split()[0]}’ 둘이다. 절을 나타내는 표지는 없고, ‘{z}’ 전체가 {J("‘" + t + "’", "을/를")} 설명한다.'.replace(f'‘{t}’과', J(f'‘{t}’', '과/와'))
        b, *r = W[k][z]
        if k == '명사절': return h, f'‘{b}’라는 문장에 {J("‘" + r[0] + "’", "이/가")} 붙어 명사처럼 쓰였다. {r[1]} 구실을 한다.'
        if k == '관형절': return h, f'풀면 ‘{b}’라는 문장이다. {J("‘" + r[0] + "’", "이/가")} 붙어 뒤의 명사 {J("‘" + r[1] + "’", "을/를")} 꾸민다.'
        if k == '부사절': return h, f'‘{b}’라는 문장에 {J("‘" + r[0] + "’", "이/가")} 붙어 {J("‘" + r[1] + "’", "을/를")} 꾸민다. ‘어떻게’에 대한 답이 된다.'
        return h, f'‘{r[0]}’의 내용인 {J("‘" + b + "’", "을/를")} 옮기며 ‘{"라고" if z.endswith("이라고") else "고"}’를 붙였다.'

    def joined(s):
        if s in CL: return clause(s)
        k = '대등' if s in W['대등'] else '종속'; b = W[k][s][0]
        return ('대등하게 이어진 문장', f'앞뒤를 바꾼 ‘{b}’도 뜻이 같다. 두 절의 무게가 같다.') if k == '대등' else ('종속적으로 이어진 문장', f'앞뒤를 바꾼 ‘{b}’는 뜻이 다르다. 앞 절이 뒤 절에 매여 있다.')

    def rows(x):
        t, C, bx = x['tpl'][2:], x['ch'], x.get('box') or ''; five = lambda f: ([['보기', *f(bx)[::-1]]] if bx else []) + [[N(j), *f(c)[::-1]] for j, c in enumerate(C)]
        if t in ('phtype', 'phexp', 'phcount'):
            L = [re.match(r'‘?([가-힣 ]+)', c)[1] for c in C]; R = []
            for w in L:
                p = PH[w][1]; a, b = ph(w), ph(p); s = W['음운'][w][0]
                if t == 'phcount': assert len(b) - len(a) == G.net(PH[w]), w; s += f' 음운은 {len(a)}개({", ".join(a)})에서 {len(b)}개({", ".join(b)})가 되었다.' if len(a) != len(b) else f' 음운은 {len(a)}개({", ".join(a)})이고, 바뀐 뒤에도 {len(b)}개({", ".join(b)})이다.'
                R.append([w, s, f'[{p}]'])
            return R
        if t == 'pron': D = {w[0]: w[1] for w in G.PR}; return [[w, W['발음'][w][0], f'[{D[w]}]'] for w in (c.split('[')[0] for c in C)]
        if t == 'wform': return [[w, W['형성'][w][1], W['형성'][w][0]] for w in dict.fromkeys(w for c in C for w in c.split(', '))]
        if t == 'clause': return five(clause)
        if t == 'struct': return [[N(j), *joined(re.match('“(.+?)”', c)[1])[::-1]] for j, c in enumerate(C)]
        if t == 'cfun':
            K = {w[0]: k for k, v in G.CF.items() for w in v}; return five(lambda s: (f'‘{W["성분"][s][0]}’', f'이 물음의 답이 ‘{re.search(r"\[(.+?)\]", s)[1]}’ 부분이다. 그래서 {K[s]}로 쓰였다.'))
        if t == 'omit':
            K = {w[0]: (k, w[1]) for k, v in G.OM.items() for w in v}

            def f(s):
                k, w = K[s]; b = W['생략'][s][0]
                if k == '없음': return f'‘{b}’', f'절만으로 온전한 문장이다. {J("‘" + w + "’", "을/를")} 되돌려 넣을 자리가 없다.'
                w = '그날에' if w == '날에' else w; assert w in b, (b, w); return f'‘{b}’', f'꾸밈을 받는 말을 되돌려 넣은 문장이다. 여기에서 ‘{w}’가 {k}이다.'.replace(f'‘{w}’가', J(f'‘{w}’', '이/가'))
            return five(f)
        if t == 'nested':
            a, b = W['겹문장'][bx]; cs = next(n[3] for n in G.NS if n[0] == bx); assert re.sub(r'[][{}]', '', b) == bx, bx
            return [['서술어', '서술어마다 짝이 되는 주어이다.' + (' 괄호 안의 주어는 되풀이를 피하려고 생략된 말이다.' if '(' in a else ''), a.replace(' - ', '–')], ['묶기', '작은 절은 대괄호로, 그 절을 품은 큰 절은 중괄호로 묶었다.' if '{' in b else '안긴절을 대괄호로 묶었다. 두 절은 서로 품지 않고 나란히 안겨 있다.', b]] + [[k, dict(명사절=f'명사형 어미가 붙었고, 문장에서 {r}로 쓰였다.', 관형절=f'{J("‘" + r + "’", "을/를")} 꾸민다. ' + ('꾸밈을 받는 말의 내용을 풀어 준 절이라 생략된 성분이 없다.' if o == '없음' else f'절 안에서는 {J(o, "이/가")} 생략되었다.'), 부사절=f'{J("‘" + r + "’", "을/를")} 꾸민다.', 서술절='표지 없이 절 전체가 주어를 설명한다.', 인용절='말이나 생각을 옮긴 절이고, 끝에 ‘고’가 붙었다.')[k], f'‘{z}’'] for z, k, r, o in cs]
        if t == 'honor': H = {h[0]: h[1] for h in G.HN}; return [[N(j), W['높임'][c][0], ', '.join(f'{n} {"+" if v == "+" else "−"}' for n, v in zip(('주체', '객체', '상대'), H[c]))] for j, c in enumerate(C)]
        if t == 'passive': K = {w[0]: k for k, v in dict(G.PC).items() for w in v}; return [[N(j), W['피동'][c][0], K[c]] for j, c in enumerate(C)]
        if t in ('spell', 'space'):
            Z = W['맞춤법' if t == 'spell' else '띄어쓰기']; K = {v: d[0] for d in (G.SP if t == 'spell' else G.SW) for v in d[:2]}
            return [[N(j), Z[K[c]][1], (lambda a: f'{a[0]} (○), {a[1]} (×)' if len(a) > 1 else a[0])(Z[K[c]][0].split(' / '))] for j, c in enumerate(C)]
        if t == 'sense':
            w = re.search('‘(.+?)’', x['q'])[1]; K = {e + '.': m for m, es in G.MN[w] for e in es}; return five(lambda s: (K[s], W['뜻'][(w, K[s])][0]))
        s, m, n, free, real = MO[bx]; ms = m.split('/'); wd, i = [], 0
        for e in bx.rstrip('.').split():
            j = ms[i:]; tail = next((y for y in ('이', '가', '은', '는', '을', '를') if len(e) > 1 and e.endswith(y) and y in j and e[:-1] in (''.join(j[:1]), ''.join(j[:2]))), None)
            wd += [e[:-1], tail] if tail else [e]; i += (len(j[:j.index(tail)]) + 1) if tail else 1
        assert len(wd) == n, (bx, wd, n); st = next(y for y in real if y not in free); q = lambda L: ', '.join(L); qq = lambda L: q(f'‘{y}’' for y in L); dep = [y for y in ms if y not in free]; fo = [y for y in ms if y not in real]
        return [['형태소', f'더 쪼개면 뜻이 사라질 때까지 나누면 {len(ms)}개이다. 용언 {J("‘" + wd[-1] + "’", "은/는")} 어간 ‘{st}-’와 어미 {q(f"‘-{y}{chr(8209) if y != ms[-1] else chr(32)}’".replace(" ’", "’").replace(chr(8209), "-") for y in ms[ms.index(st) + 1:])}로 나뉜다.' + (' ‘강물’은 한 단어이지만 뜻을 지닌 ‘강’과 ‘물’로 나뉜다.' if '강' in ms else ''), ' / '.join(ms)], ['단어', f'조사는 앞말에서 떼어 따로 세고, 용언은 어간과 어미를 합쳐 하나로 세면 {n}개이다.', ' / '.join(wd)],
                ['자립', f'홀로 쓰일 수 있는 형태소이다. 나머지 {qq(dep)}는 의존 형태소이다.'.replace(f'{qq(dep)}는', J(qq(dep), '은/는')), q(free)], ['실질', f'실제의 뜻을 지닌 형태소이다. 나머지 {qq(fo)}는 문법의 일만 하는 형식 형태소이다. {J("어간 ‘" + st + "-’", "은/는")} 홀로 쓰이지 못하지만 실질 형태소이다.'.replace(f'{qq(fo)}는', J(qq(fo), '은/는')), q(real)]]
    n = 0
    for x in X:
        z = f"{x['q']} ¦ {x['key']}"; c = next(b for b in D[x['tpl']] if not b['re'] or b['re'].search(z)); x['gd'], x['hd'], x['rd'] = c['gd'].replace('\\n', '\n'), c['hd'], [list(r) for r in c['rd']] + rows(x); n += 1
    return n


def exdata(f):
    """data_ex.txt(사회)·sci_ex.txt(과학): 자료 문항 틀마다 개념 글(gd)·자료 읽는 법(rd)·헷갈리기 쉬운 곳(hd)·이름마다의 풀이(nm). 정규식이 있는 글이 먼저다"""
    D, c = {}, None
    for l in open(os.path.join(HERE, f), encoding='utf8'):
        l = l.rstrip('\n')
        if l[:2] == '# ' or not l: continue
        if l[:3] == '## ': c = dict(re=None, gd='', rd=[], hd='', nm={}); D.setdefault(l[3:], []).append(c)
        elif l[0] == '?': c['re'] = re.compile(l[2:])
        elif l[0] == '@': c['gd'] = l[2:]
        elif l[0] == 'r': c['rd'].append(l[2:].split('|', 1))
        elif l[0] == '=': k, v = l[2:].split('|', 1); c['nm'][k] = v
        elif l[0] == '!': c['hd'] = l[2:]
    return D


def asof(x):
    """자료에 나온 (가)·(나)나 A·B가 무엇인지 [표지, 이름, 덧붙일 말]"""
    t, P = x['tpl'], re.findall(r'<p>\((.)\) (.+?)\.</p>', x.get('pas') or '')
    if t == 's_climate':
        two = re.match(r's_climate_(.+?)-(.+?)_', x['fam']).groups(); s = ' '.join(x['why']) + x['sol']; hit = next((l, n) for l in 'AB' for n in two if f'{l}는 {n}이다' in s)
        oth = two[1 - two.index(hit[1])]; return sorted([(*hit, ''), ('AB'.replace(hit[0], ''), oth, '')])
    if t == 's_hazard':
        from soc2 import HZ
        return [(f'({l})', next(n for n, h in HZ.items() if h['a'] in a), '') for l, a in re.findall(r'\((가|나)\)는 (.+?)\.', x['pas'])]
    if t == 's_rightcase':
        from soc2 import CASES
        return [(f'({l})', next(r for c, r, _ in CASES if c == a), '') for l, a in P]
    if t == 's_lens':
        from soc2 import TOPIC, VIEWP
        V = {q: VIEWP[i] + ' 관점' for T in TOPIC.values() for i, q in enumerate(T)}; return [(l, V[q], '') for l, q in re.findall(r'<td>(.)</td><td>(.+?)</td>', x['fig'])]
    if t == 's_faith':
        R = [re.findall(r'<td>(.+?)</td>', r) for r in re.findall(r'<tr>(.+?)</tr>', x['fig'])]; R = [r for r in R if len(r) == 4 and re.search('교$', r[0])]; V = lambda s: int(s) if s.isdigit() else 0
        return [(f'{l}국', *(lambda m: (m[0], f'{m[0]} 신자가 {m[i + 1]}%로 가장 많다. '))(max(R, key=lambda r: V(r[i + 1])))) for i, l in enumerate('ABC')]


def data(X, f='sci_ex.txt'):
    """사회의 자료 문항과 과학 문항(s_*)에 개념·자료 읽는 법·헷갈리기 쉬운 곳을 붙인다"""
    D, n = exdata(f), 0
    for x in X:
        B = D.get(x['tpl'])
        if not B: continue
        z = f"{x['q']} ¦ {x['key']} ¦ {x.get('pas') or ''}"; c = next((b for b in B if not b['re'] or b['re'].search(z)), None)
        if not c: continue
        x['gd'], x['rd'] = c['gd'], ([[l, h + c['nm'][m], m] for l, m, h in asof(x)] if c['nm'] else []) + [list(r) for r in c['rd']]; n += 1
        if c['hd']: x['hd'] = c['hd']
        if not x['rd']: del x['rd']
    return n


def soc(X):
    """사회: 자료 문항은 data(), 개념 문항은 soc_ex.txt로 단서 풀이(rd)·개념들의 차이(gd)를 붙이고, 선택지 까닭은 ‘왜 그 개념의 특징인지’로 바꾼다"""
    from core import J
    from soc_db import GROUPS
    E, g = {}, None
    for l in open(os.path.join(HERE, 'soc_ex.txt'), encoding='utf8'):
        l = l.rstrip('\n')
        if l[:2] == '# ' or not l: continue
        if l[:3] == '## ': g = E[l[3:]] = dict(gd='', m={})
        elif l[0] == '@': g['gd'] = l[2:]
        elif l[0] == '=': c = g['m'][l[2:]] = dict(e='', c=[], a=[])
        elif l[0] == 'e': c['e'] = l[2:]
        elif l[0] == 'c': c['c'].append(l[2:].split('|', 1))
        elif l[0] == 'a': c['a'].append(l[2:])
    K = {(gi, m): d['k'] if d['k'].endswith('.') else J(d['k'], '을/를') + ' 뜻한다.' for gi, D in GROUPS.items() for m, d in D['m'].items()}
    AT = {c: (gi, m, i) for gi, D in GROUPS.items() for m, d in D['m'].items() for i, c in enumerate(d['c'])}
    clue = lambda k: J(f'“{k}”', '이라는/라는') + ' 말을 눈여겨본다.'; n = data(X, 'data_ex.txt')
    for x in X:
        if not x['tpl'].startswith('c_'): continue
        P = [re.match(r'(?:(\([가-다]\)|[갑을병]|[ABC])(?::| ) ?)?(.+)$', p).groups() for p in re.findall(r'<p>(.+?)</p>', x['pas'])]
        P = [(l if c in AT else '', c if c in AT else f'{l} {c}') for l, c in P]; H = [(l, *AT[c]) for l, c in P]; gs = list(dict.fromkeys(h[1] for h in H)); kind = x['tpl'].rsplit('_', 1)[1]
        x['gd'] = '\n'.join(E[gi]['gd'] for gi in gs); x['rd'] = []
        for l, gi, m, i in H: k, w = E[gi]['m'][m]['c'][i]; x['rd'].append([l or ('주장' if GROUPS[gi].get('who') == 'thinker' else '자료'), f'{clue(k)} {w} {E[gi]["m"][m]["e"]}', m])
        S = []
        for l, gi, m, i in H:
            is_ = [f'{J(l, "은/는")} {m}이다.', f'{J(l, "은/는")} {J(m, "과/와")} 관련된다.'] if l else []
            k, w = E[gi]['m'][m]['c'][i]
            for s in is_:
                for a, r in zip(GROUPS[gi]['m'][m]['a'], E[gi]['m'][m]['a']): S.append((f'{s} {J(m, "은/는")} {a}.', f'{s} {J(m, "은/는")} {a}. {r}'))
                for m2, d in GROUPS[gi]['m'].items():
                    if m2 != m: S += [(f'“{a}”는 {m2}에 대한 설명이다. {s} {K[(gi, m)]}', f'“{a}”는 {m2}에 대한 설명이다. {r} {s[:-2] + "므로" if s.endswith("이다.") else s[:-3] + "되므로"} 맞지 않는다.') for a, r in zip(d['a'], E[gi]['m'][m2]['a'])]
            if kind == 'match': S += [(f'{J(m2, "이/가")} 아니라 {m}이다. {K[(gi, m)]}', f'{J(m2, "이/가")} 아니라 {m}이다. {l}의 {clue(k)} {w}') for m2 in GROUPS[gi]['m']]
        def sub(t):
            for a, b in S: t = t.replace(a, b)
            return t
        if kind == 'which':
            _, gi, m, i = H[0]; k, w = E[gi]['m'][m]['c'][i]; own = f'{clue(k)} {w}'
            for j, c in enumerate(x['ch']):
                if j == x['ans']: x['why'][j] = x['sol'] = f'{own} {K[(gi, m)]}'
                else: x['why'][j] = f'{x["why"][j]} {J(c, "이라면/라면")} “{E[gi]["m"][c]["c"][0][0]}” 같은 말이 나온다.'
        else: x['why'] = [sub(w) for w in x['why']]; x['sol'] = sub(x['sol'])
        n += 1
    return n


FN = dict(eng=eng, kor=kor, math=math, soc=soc, sci=data)


def run(s, X):
    return FN[s](X) if s in FN else 0
