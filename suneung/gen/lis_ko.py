"""영어 듣기 대본의 문장별 우리말 해석. 이름·요일·날짜·숫자를 자리로 바꾼 문장을 열쇠로 삼는다.

lis_ko.txt 의 꼴: '@대본'(문장)·'@선택지'(영어 선택지) 아래 영어 한 줄, 우리말 한 줄. 이름은 {N}·{N2}, 요일 {D}, 달 {M}, 수 {#}.
대본에 새 문장을 쓰면 build 가 "해석 없음"으로 멈추니 lis_ko.txt 에 두 줄을 보탠다.
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
NAME = dict(Amy='에이미', Emily='에밀리', Grace='그레이스', Julia='줄리아', Kate='케이트', Sarah='세라', Brian='브라이언', Daniel='대니얼', Jason='제이슨', Kevin='케빈', Peter='피터', Tom='톰')
DAY = dict(Monday='월요일', Tuesday='화요일', Wednesday='수요일', Thursday='목요일', Friday='금요일', Saturday='토요일', Sunday='일요일')
MON = {m: f'{i}월' for i, m in enumerate('January February March April May June July August September October November December'.split(), 1)}
CUT = re.compile(r'(?<=[.!?][”’])\s+(?=[A-Z“‘])|(?<=(?<!\bMr)(?<!\bMs)(?<!\bDr)(?<!\bMrs)[.!?])\s+(?=[A-Z“‘0-9])')
TOK = re.compile(r'\b(' + '|'.join(NAME) + r')\b|\b(' + '|'.join(DAY) + r')\b|\b(' + '|'.join(MON) + r') (?=\d)|(?<![\w.])(\d[\d,]*(?::\d\d)?)(?!\w)')


def cut(t):
    """줄을 문장으로 나눈다. a.m.·p.m. 뒤는 새 문장일 때만 끊는다."""
    return CUT.split(t)


def key(s):
    V, n = {}, [0, 0, 0, 0]
    def f(m):
        k = next(i for i, g in enumerate(m.groups()) if g); w = m[k + 1]
        for t, v in V.items():
            if v == (k, w) and k == 0: return t
        n[k] += 1; t = '{' + 'NDM#'[k] + (str(n[k]) if n[k] > 1 else '') + '}'; V[t] = (k, w); return t + (' ' if k == 2 else '')
    return TOK.sub(f, s), V


JOSA = {'은': '는', '이': '가', '을': '를', '과': '와', '이라는': '라는', '아': '야'}
_T = {}


def table():
    if not _T:
        L = open(os.path.join(HERE, 'lis_ko.txt'), encoding='utf8').read().split('\n@선택지\n'); a = L[0].split('\n')[1:]; b = L[1].strip().split('\n')
        assert len(a) % 2 == len(b) % 2 == 0; _T.update(zip(b[::2], b[1::2])); _T.update(zip(a[::2], a[1::2]))
    return _T


def one(s):
    """영어 한 문장(또는 낱말) → 우리말. 없으면 None"""
    T = table(); k, V = key(s); t = T.get(k); k = k if t else k[:1].lower() + k[1:] if any(o + k[:1].lower() + k[1:] in T for o in ORD) else k; p = next((p for p in ORD if (p + k) in T), None) if t is None else None
    if p: t = T[p + k].split(', ', 1)[1]  # 담화의 '첫째,'만 떼고 인용한 문장
    elif t is None and 'So, ' + k in T: t = T['So, ' + k].replace('그래서 ', '', 1)
    if t is None: return None
    for a, (c, w) in V.items():
        if c == 0:
            w = NAME[w]; e = (ord(w[-1]) - 0xAC00) % 28
            t = re.sub(re.escape(a) + r'(이라는|[은이을과아])(?=[\s,.!?])', lambda m: w + (m[1] if e else JOSA[m[1]]), t)
        elif c == 1: w = DAY[w]
        elif c == 2: w = MON[w]
        elif ':' in w: h, m = w.split(':'); t = t.replace(a + '시', f'{h}시 {int(m)}분')
        t = t.replace(a, w)
    assert '{' not in t, (s, t)
    return t


ORD = ('First, ', 'Second, ', 'Next, ', 'Finally, ')
QT = re.compile(r'“([^”]*[A-Za-z]{2}[^”]*)”')


def ko(t):
    """여러 문장을 한꺼번에. 하나라도 없으면 None"""
    r = [one(s) for s in cut(t.replace('\\$', '$'))]
    return r if all(r) else None


def more(x):
    """근거를 짧게만 적은 유형(할 일·금액·도표)에 대본의 해당 문장과 계산 과정을 보탠다."""
    S = [cut(t.replace('\\$', '$')) for _, t in x['scr']]; t, a = x['tpl'], x['ans']; q = lambda *L: ' '.join(f'“{s}”' for s in L)
    if t == 'l_todo_5':
        ask = next(s for L in S for s in L if s.startswith(('Someone has to', 'Could you'))); end = S[-2]
        ev = {'맡겠다고 한': f'{q(ask)}라는 말에 {q(" ".join(end))}라고 답했다.', '동생이': f'{q(S[3][1])}라고 묻자 {q(S[4][0])}라고 답했다.', '오늘 밤': f'{q(S[4][-1])}라고 말했다.', '상대방이 이미': f'{q(S[2][1])}라고 말했다.', '이미': f'{q(S[1][1])}라고 말했다.'}
        x['why'] = [f'{w} {next(e for k, e in ev.items() if k in w)}' for w in x['why']]; x['sol'] = x['why'][a]
    if t == 'l_price_6':
        m = re.match(r'(\d+)×(\d+) \+ (\d+)×(\d+) = (\d+)달러(?:, (.+?) → (\d+)달러)?', x['sol']); p, n, r, c, T, how, end = m.groups(); buy = [s for L in S for s in L if s.startswith(('I will take', 'Then I would like'))]; assert len(buy) == 2
        sol = f'{q(buy[0])} 한 개에 {p}달러이니 {p}×{n} = {int(p) * int(n)}달러이다. {q(buy[1])} 한 개에 {r}달러이니 {r}×{c} = {int(r) * int(c)}달러이다. 둘을 더하면 {T}달러이다.'
        if '쿠폰은' in how: sol += f' {q(next(s for L in S for s in L if "expired" in s))} 쿠폰을 쓸 수 없으니 이 값을 그대로 낸다.'
        elif how:
            e = next(s for L in S for s in L if re.search(r'percent off|dollars off|in total\.', s)); w = f'{T}달러에서 {how.replace(" 할인", "")}를 깎으면' if '할인' in how else f'{T}달러에 {how.split()[1]}를 더하면'
            sol += f' {q(e)} 그래서 {w} {end}달러이다.'
        assert x['why'][a] == x['sol']; x['sol'] = x['why'][a] = sol
    if t == 'l_tablepick_10':
        L = [S[3][0], S[5][0], S[7][0]]; sol = f'네 가지 조건에 모두 맞는다. 값은 {q(L[0])}, 크기나 성능은 {q(L[1])}, 색은 {q(L[2])}라고 했다. 마지막으로 {q(S[8][-1])}라는 물음에 {q(S[9][0])}라고 답했다.'
        assert x['why'][a] == x['sol']; x['sol'] = x['why'][a] = sol


def attach(x):
    """듣기 문항에 대본 해석(rd: 줄마다 문장별 우리말)과 선택지 뜻(ck)을 붙이고, 해설 속 영어 인용에도 뜻을 단다."""
    rd = [ko(t) for _, t in x['scr']]; assert all(rd), ('해석 없음', [s for _, t in x['scr'] for s in cut(t.replace('\\$', '$')) if not one(s)])
    x['rd'] = rd; miss = []
    if x['tpl'] == 'l_purpose_1':  # 문장이 'a.m.'에서 잘린 인용은 온전한 문장으로, 부탁이 목적이면 부탁하는 문장으로
        m = QT.search(x['sol']); L = cut(x['scr'][0][1])
        if m[1] not in L:
            full = next(s for s in L if s.startswith(m[1])); ask = next((s for s in L if s.startswith('We ask ')), None) if '요청' in x['ch'][x['ans']] else None
            x['sol'], x['why'] = x['sol'].replace(m[1], ask or full), [w.replace(m[1], ask or full) for w in x['why']]
    more(x)
    if x['tpl'] == 'l_longset_16': strip = lambda w: re.sub(r' \([가-힣 ]+\)$', '', w); x['sol'], x['why'] = strip(x['sol']), [strip(w) for w in x['why']]  # 뜻은 ck 로 옮긴다
    if x['tpl'][2:8] in ('shortr', 'longr_', 'situat'):  # 같은 인용을 다섯 번 되풀이하지 않게 틀린 선택지에서는 뺀다. 인용은 정답 풀이에 있다.
        x['why'] = [w if i == x['ans'] else re.sub(r'마지막 말 “[^”]*”에', '마지막 말에', re.sub(r' 상황의 마지막 문장은 “[^”]*”이다\.', ' 상황에서 바라는 것과 맞지 않는다.', w)) for i, w in enumerate(x['why'])]
    def g(m):
        if re.search('[가-힣]', m[1]): return m[0]
        k = ko(m[1])
        if not k: miss.append(m[1]); return m[0]
        return f'{m[0]}({" ".join(k)})'
    x['sol'], x['why'] = QT.sub(g, x['sol']), [QT.sub(g, w) for w in x['why']]
    if all(re.match('[A-Za-z]', c) for c in x['ch']) and not x['ch'][0].startswith('Model'):
        ck = [ko(c) for c in x['ch']]; miss += [c for c, k in zip(x['ch'], ck) if not k]; x['ck'] = [' '.join(k or []) for k in ck]
    if x['tpl'] in ('l_longset_17', 'l_mention_8'):
        w = x['ck'][x['ans']]; assert x['why'][x['ans']] == x['sol'] and re.fullmatch('(담화|대화)에 나오지 않는다.', x['sol']), x['sol']
        x['sol'] = x['why'][x['ans']] = f'‘{w}’{"은" if (ord(w[-1]) - 0xAC00) % 28 else "는"} {x["sol"]} 나머지 네 가지는 모두 나온다.'
    assert not miss, ('뜻 없음', miss)
