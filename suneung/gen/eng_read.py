"""영어 독해 — 지문 파일(eng_pas.txt)의 주석을 읽어 수능 20~24, 29~42번 유형을 만든다."""
import os, re
from core import *

GEN = []
SEC = {1: 60, 2: 80, 3: 105, 4: 135, 5: 170}
TAG = {'O': ('글의 내용과 반대이다.', '반대 진술'), 'N': ('글에 나오지 않는 내용이다.', '언급 없음'), 'S': ('글의 낱말이나 일부 내용만 가져왔을 뿐 중심 내용이 아니다.', '세부 정보 함정')}
MK = re.compile(r'\[([vg]):([^|\]]+)\|([^|\]]+)(?:\|([^\]]*))?\]')
plain = lambda s: MK.sub(lambda m: m[2], s)
AREA = {'문화사': '지리·문화', '심리': '심리·행동', '의사소통': '언어·의사소통', '환경': '환경·생태', '경제': '경제·소비', '지리': '지리·문화', '교육': '교육·학습', '과학': '과학', '기술': '기술·매체', '사회': '사회', '과학사': '과학', '관광': '지리·문화', '언어': '언어·의사소통', '문화': '지리·문화', '철학': '철학·윤리'}


def opts(s):
    out = []
    for x in s.split(';;'):
        x = x.strip(); m = re.search(r'\s#([ONS])$', x); out.append((x[:m.start()].strip(), m[1]) if m else (x, ''))
    return out


def load(fn='eng_pas.txt'):
    P, cur = [], None
    for raw in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), fn), encoding='utf-8'):
        t = raw.strip()
        if not t: continue
        if t[0] == '@':
            a = t[1:].split('|'); cur = dict(id=a[0], field=a[1], lv=int(a[2]), claim='c' in a[3], cr=a[4] if len(a) > 4 else '', S=[], B=[], I=[]); P.append(cur); continue
        m = re.match(r'([THGBUOIRMK]): (.*)', t)
        if not m: cur['S'].append([x.strip() for x in t.split(' || ')]); continue
        k, v = m[1], m[2]
        if k in 'TH' or k == 'G': cur[k] = opts(v)
        elif k == 'B': cur['B'].append(opts(v))
        elif k == 'U': o = opts(v); cur['U'] = (o[0][0], o[1:])
        elif k == 'O': a, b = v.rsplit('|', 1); cur['O'] = (a.strip(), int(b))
        elif k == 'I': a, b = v.split('|', 1); cur['I'].append((int(a), b.strip()))
        elif k == 'R': a, b = v.split('|', 1); cur['R'] = ([int(x) for x in a.split(',')], b.strip())
        elif k == 'M': o = opts(v); cur['M'] = (o[0][0], o[1:])
        else: cur['K'] = v
    return P


PS = load() + load('eng_pas2.txt') + load('eng_classic.txt')
GRADE = [0]  # build에서 학년을 넣으면 그 학년 수준의 지문만 고른다
LVG = {0: (1, 2, 3, 4), 1: (1, 2), 2: (1, 2, 3), 3: (2, 3, 4)}


def share():
    """필자의 주장(20번)은 지문이 적어 먼저 만드는 학년이 다 써 버린다. 세 학년이 고르게 갖도록 나눈다."""
    C = sorted((x for x in PS if x['claim']), key=lambda x: x['lv']); n = len(C) // 3; one = [x for x in C if x['lv'] <= 2][:n]; rest = [x for x in C if x not in one]
    return {**{x['id']: 1 for x in one}, **{x['id']: 2 for x in rest[:len(rest) // 2]}, **{x['id']: 3 for x in rest[len(rest) // 2:]}}


CLAIM = share()


def pickv(g, p):
    """문장마다 표현을 하나 고른다. 돌려주는 값: 문장 목록, 표현 번호."""
    c = [g.randrange(len(s)) for s in p['S']]; return [s[i] for s, i in zip(p['S'], c)], ''.join(map(str, c))


def tagwhy(tag, right):
    a, b = TAG[tag or 'N']; return f'{a} {right}', b


def rd(no, name, dl, w, tip, need=lambda p: True):
    def deco(fn):
        def run(g):
            p = g.choice([x for x in PS if need(x) and x['lv'] in LVG[GRADE[0]]]); S, code = pickv(g, p); x = fn(g, p, S); b = x['b']; lv = max(1, min(5, p['lv'] + dl + x.get('dl', 0)))
            return dict(tpl=f'r_{fn.__name__}', fam=f'r_{fn.__name__}_{p["id"]}_{x.get("v", "")}', area='독해', unit=name, topic=AREA[p['field']], ach='[10공영1-02]', type=name, form='객관식', no=x.get('no', no), lv=lv, pt=3 if lv >= 4 else 2, sec=SEC[lv], q=x['q'], pas=x['pas'], box=x.get('box', ''), ch=b['ch'], ans=b['ans'], why=b['why'], trap=b['trap'], sol=x.get('sol') or p['K'], key=x['key'], app=x['app'], tip=tip, src_id=p['id'], psg=p['id'] + code, **({'cr': p['cr'] + ' 발췌·다듬음'} if p['cr'] else {}))
        run.__name__ = fn.__name__; GEN.append((run, w, '독해')); return run
    return deco


def fromopts(g, o, K):
    r = o[0][0]; return shuffle_choices(g, (r, K), [(a, *tagwhy(t, K)) for a, t in o[1:]])


@rd(20, '필자의 주장', -1, .9, 'should, must, 명령문처럼 행동을 권하는 문장이 주장이다.', lambda p: p['claim'] and GRADE[0] in (0, CLAIM[p['id']]))
def claim(g, p, S):
    return dict(q='다음 글에서 필자가 주장하는 바로 가장 적절한 것은?', pas=plain(' '.join(S)), b=fromopts(g, p['G'], p['K']), key='통념을 소개한 뒤 필자가 권하는 행동을 찾는다.', app='명령문, should, So 뒤를 먼저 읽고 앞부분으로 확인한다.')


@rd(22, '글의 요지', -1, 1, '구체적인 예는 요지를 받치는 근거이다. 예를 묶는 한 문장을 찾는다.')
def gist(g, p, S):
    return dict(q='다음 글의 요지로 가장 적절한 것은?', pas=plain(' '.join(S)), b=fromopts(g, p['G'], p['K']), key='통념과 반대되는 설명, 예시 뒤의 정리 문장을 잇는다.', app='However, Yet, But 뒤와 마지막 두 문장을 견준다.')


@rd(23, '글의 주제', 0, 1, '너무 넓거나 너무 좁은 선택지를 먼저 지운다.')
def topic(g, p, S):
    return dict(q='다음 글의 주제로 가장 적절한 것은?', pas=plain(' '.join(S)), b=fromopts(g, p['T'], p['K']), key='되풀이되는 낱말 두 개를 묶으면 주제가 된다.', app='무엇에 대해(소재), 무엇을 말하는지(방향)를 한 구절로 적는다.')


@rd(24, '글의 제목', 0, 1, '제목은 주제를 비유나 물음으로 바꾸어 나타내기도 한다.')
def title(g, p, S):
    return dict(q='다음 글의 제목으로 가장 적절한 것은?', pas=plain(' '.join(S)), b=fromopts(g, p['H'], p['K']), key='주제를 먼저 우리말로 정리한 뒤 비유로 나타낸 제목과 맞추어 본다.', app='선택지의 방향(긍정·부정)이 글과 같은지부터 확인한다.')


@rd(21, '함축 의미 추론', 1, 1, '밑줄의 뜻은 글의 중심 내용으로 바꾸어 말한 것이다.')
def imply(g, p, S):
    u, o = p['U']; t = plain(' '.join(S)); i = t.lower().find(u.lower())
    if i < 0: raise Reject
    k = f'밑줄 친 부분은 “{o[0][0]}”라는 뜻이다. ' + p['K']
    return dict(q='밑줄 친 부분이 다음 글에서 의미하는 바로 가장 적절한 것은?', pas=t[:i] + f'<u>{t[i:i+len(u)]}</u>' + t[i+len(u):], b=shuffle_choices(g, (o[0][0], k), [(a, *tagwhy(t_, k)) for a, t_ in o[1:]]), sol=k, key='비유 표현을 글의 중심 내용에 대응시킨다.', app='밑줄 앞뒤 문장에서 같은 뜻의 쉬운 말을 찾는다.')


@rd(29, '어법', 1, 1.1, '밑줄마다 무엇을 묻는지(수 일치, 준동사, 접속사, 관계사)를 먼저 정한다.')
def grammar(g, p, S): return under(g, p, S, 'g')


@rd(30, '어휘', 1, 1.1, '낱말을 반대말로 바꾸어 넣어 보고 글의 흐름과 맞는지 확인한다.')
def vocab(g, p, S): return under(g, p, S, 'v')


GF = [(r'\b(?:when|because|although|while|if|since|until|once)\b(?= (?:the|a|an|we|they|you|people|it|others|children|each|every|someone|farmers|doctors|he|she)\b)', '뒤에 주어와 동사를 갖춘 절이 이어지는 접속사'), (r'(?<=\b(?:can|may) )(?!not|be|have|even|also|seem\b)[a-z]{3,}\b', '조동사 뒤의 동사원형'), (r'(?<=\bwill )(?!not|be|have)[a-z]{3,}\b', '조동사 뒤의 동사원형'), (r'(?<=\bshould )(?!not|be|therefore|have)[a-z]{3,}\b', '조동사 뒤의 동사원형'), (r'(?<=\bof )(?!feeling|building|clothing|nothing|something|housing|meaning)[a-z]{3,}ing\b', '전치사 뒤의 동명사'), (r'\b(?:their|its)\b', '앞에 나온 명사의 수에 맞는 소유격'), (r'\b(?:is|are|was|were)\b', '주어의 수와 때에 맞는 be동사'), (r'(?<=more )than\b', '비교급과 짝을 이루는 접속사')]
ANT = dict(x.split('/') for x in 'small/large large/small old/new new/old first/last last/first same/different different/same early/late hard/easy easy/hard good/bad better/worse worse/better bad/good simple/complex long/short longer/shorter short/long fast/slow faster/slower slowly/quickly quickly/slowly best/worst full/empty empty/full rich/poor cheap/expensive expensive/cheap young/old deep/shallow high/low always/never never/always often/rarely rarely/often started/stopped begin/end begins/ends began/ended failed/succeeded fail/succeed lost/found lose/gain easily/hardly true/false right/wrong wrong/right likely/unlikely real/imaginary safe/dangerous larger/smaller smaller/larger open/close opened/closed finished/started finish/start remember/forget remembered/forgot local/global public/private outside/inside added/removed hidden/visible clear/unclear important/trivial useful/useless enjoy/dislike natural/artificial perfect/flawed'.split())


def addmk(g, S, kind, need):
    """밑줄이 모자라면 뚜렷한 자리(접속사·조동사 뒤 원형·반대말이 있는 낱말)를 옳은 밑줄로 더한다. (이 밑줄은 틀린 답으로 쓰지 않는다)"""
    c = []
    for i, s in enumerate(S):
        busy = [m.span() for m in MK.finditer(s)]; found = []
        if kind == 'g': found = [(m.span(), m[0], '-', w) for r, w in GF for m in re.finditer(r, s, re.I)]
        else: found = [(m.span(), m[0], ANT[m[0]], '') for m in re.finditer(r"\b[a-z]+\b", s) if m[0] in ANT]
        c += [(i, sp, a, b, w) for sp, a, b, w in found if not any(x <= sp[0] < y or x < sp[1] <= y for x, y in busy)]
    g.shuffle(c); S = S[:]; use = set(); n = 0; ws = set()
    for i, sp, a, b, w in c:
        if n >= need: break
        if i in use or (w and w in ws) or a.lower() in ws or any(m[1] == kind for m in MK.finditer(S[i])) and n < need - 1 and g.random() < .7: continue
        use.add(i); ws |= {w or a, a.lower()}; n += 1; S[i] = S[i][:sp[0]] + f'[{kind}:{a}|~{b}|{w}]' + S[i][sp[1]:]
    if n < need: raise Reject
    return S


def under(g, p, S, kind):
    have = sum(m[1] == kind for s in S for m in MK.finditer(s)); S = addmk(g, S, kind, max(5 - have, 0))
    ms = [(i, m) for i, s in enumerate(S) for m in MK.finditer(s) if m[1] == kind]
    if len(ms) < 5: raise Reject
    use = sorted(g.sample(range(len(ms)), 5)); bad = g.choice([j for j, u in enumerate(use) if not ms[u][1][3].startswith('~')]); n = -1; k = -1; info = []; out = []
    for s in S:
        def rep(m):
            nonlocal n, k
            if m[1] != kind: return m[2]
            n += 1
            if n not in use: return m[2]
            k += 1; w = m[3] if k == bad else m[2]; info.append((m[2], m[3].lstrip('~'), m[4] or '', w)); return f'{CIRC[k]} <u>{w}</u>'
        out.append(MK.sub(rep, s))
    r, w, why, _ = info[bad]
    if kind == 'g':
        k_ = f'{CIRC[bad]} {w}(×) → {r}(○). 판단 기준은 “{why}”이다.'; wh = [k_ if i == bad else f'{CIRC[i]} {x[0]}: 바르다. 판단 기준은 “{x[2]}”이다.' for i, x in enumerate(info)]; q = '다음 글의 밑줄 친 부분 중, 어법상 틀린 것은?'; key = '틀린 자리: ' + why; app = '문장의 주어와 동사를 먼저 표시하고 밑줄의 역할을 정한다.'
    else:
        k_ = f'{CIRC[bad]} {w}(×) → {r}(○). 글의 흐름과 반대 방향의 낱말이다. {p["K"]}'; wh = [k_ if i == bad else f'{CIRC[i]} {x[0]}: 앞뒤 흐름에 맞는다. 반대 방향의 말({x[1]})을 넣으면 글의 뜻이 어긋난다.' for i, x in enumerate(info)]; q = '다음 글의 밑줄 친 부분 중, 문맥상 낱말의 쓰임이 적절하지 않은 것은?'; key = '글의 중심 내용과 반대되는 방향의 낱말을 찾는다.'; app = '밑줄마다 반대말을 떠올려 어느 쪽이 글의 주장과 맞는지 견준다.'
    return dict(v=f'{r}', q=q, pas=' '.join(out), b=dict(ch=[f'{CIRC[i]} {x[3]}' for i, x in enumerate(info)], ans=bad, why=wh, trap=['' if i == bad else ('어법 규칙 혼동' if kind == 'g' else '문맥 방향 오해') for i in range(5)]), sol=k_, key=key, app=app)


@rd(31, '빈칸 추론', 1, 2.2, '빈칸이 있는 문장과 같은 말을 하는 문장이 글 안에 반드시 있다.')
def blank(g, p, S):
    o = g.choice(p['B']); t = plain(' '.join(S)); hit = [(x, t.lower().find(x.lower())) for x in o[0][0].split(' || ')]; hit = [h for h in hit if h[1] >= 0]
    if not hit: raise Reject
    r, i = hit[0]; k = f'빈칸에 들어갈 말은 “{r}”이다. ' + p['K']; n = len(r.split())
    return dict(v=o[0][0][:24], no=g.choice([31, 32] if n < 6 else [33, 34]), dl=0 if n < 6 else 1, q='다음 빈칸에 들어갈 말로 가장 적절한 것은?', pas=t[:i] + '<span class="bl"></span>' + t[i+len(r):], b=shuffle_choices(g, (r[0].lower() + r[1:] if not r.startswith('“') else r, k), [(a[0].lower() + a[1:] if not a.startswith('“') else a, *tagwhy(tt, k)) for a, tt in o[1:]]), sol=k, key='빈칸 앞뒤에서 되풀이되는 생각을 찾아 그 말을 넣는다.', app='빈칸 문장이 결론인지 예시인지 정한 뒤 근거 문장에 밑줄을 긋는다.')


@rd(35, '무관한 문장', 0, 1, '같은 낱말이 나와도 화제의 방향이 다르면 무관한 문장이다.')
def odd(g, p, S):
    s, n = p['O']; T = [plain(x) for x in S]; T.insert(n - 1, s); lo, hi = max(1, n - 5), min(n - 1, len(T) - 5)
    if lo > hi: raise Reject
    a = g.randint(lo, hi); k = n - 1 - a; out = [(CIRC[i - a] + ' ' if a <= i < a + 5 else '') + x for i, x in enumerate(T)]; why = f'{CIRC[k]}은 글의 화제에서 벗어난 문장이다. ' + p['K']
    return dict(q='다음 글에서 전체 흐름과 관계 없는 문장은?', pas=' '.join(out), b=dict(ch=[CIRC[i] for i in range(5)], ans=k, why=[why if i == k else '앞 문장의 내용을 이어받아 글의 중심 내용을 뒷받침한다.' for i in range(5)], trap=['' if i == k else '흐름 파악 부족' for i in range(5)]), sol=why, key='첫 문장들에서 화제를 정하고 그 화제를 벗어난 문장을 찾는다.', app='의심되는 문장을 빼고 앞뒤가 자연스럽게 이어지는지 확인한다.')


ORD = ['(A)-(C)-(B)', '(B)-(A)-(C)', '(B)-(C)-(A)', '(C)-(A)-(B)', '(C)-(B)-(A)']


@rd(36, '글의 순서', 1, 1.8, '지시어와 연결어(However, These, In return)가 무엇을 받는지 찾는다.')
def order(g, p, S):
    (a, b, c), why = p['R']; T = [plain(x) for x in S]; bl = [T[a-1:b-1], T[b-1:c-1], T[c-1:]]; ans = g.randrange(5); lab = re.findall(r'\((.)\)', ORD[ans]); D = {l: ' '.join(x) for l, x in zip(lab, bl)}; k = f'{ORD[ans]}의 순서가 알맞다. {why}'
    return dict(no=g.choice([36, 37]), q='주어진 글 다음에 이어질 글의 순서로 가장 적절한 것은?', box=' '.join(T[:a-1]), pas='\n'.join(f'({l}) {D[l]}' for l in 'ABC'), b=dict(ch=ORD[:], ans=ans, why=[k if i == ans else f'({re.findall("[(](.)[)]", x)[0]})로 시작하면 주어진 글과 이어지지 않거나 지시어가 받을 말이 없다. {why}' if x[1] != lab[0] else f'첫 단락은 맞지만 뒤의 두 단락의 순서가 바뀌었다. {why}' for i, x in enumerate(ORD)], trap=['' if i == ans else '연결 단서 놓침' for i in range(5)]), sol=k, key='각 단락 첫 문장의 연결어와 지시어가 가리키는 말을 찾는다.', app='주어진 글의 마지막 말과 가장 가까운 단락을 먼저 고른다.')


def gapwhy(T, x, k):
    h = lambda t: ' '.join(t.split()[:6]).rstrip('.,;') + ('…' if len(t.split()) > 6 else '')
    r = f'앞 문장 “{h(T[x-1])}”과 뒤 문장 “{h(T[x])}”이 바로 이어진다.' if x < len(T) else f'앞 문장 “{h(T[x-1])}”으로 글이 마무리된다.'
    return r + f' 주어진 문장이 받을 내용은 {CIRC[k]} 앞에 있다.'


@rd(38, '문장 삽입', 1, 1.8, '주어진 문장의 연결어와 지시어로 앞뒤 내용을 미리 짐작한다.')
def insert(g, p, S):
    n, why = g.choice(p['I']); T = [plain(x) for x in S]; s = T.pop(n - 1); gaps = list(range(1, len(T))); right = n - 1; near = sorted([x for x in gaps if x != right], key=lambda x: abs(x - right))[:5]; use = sorted([right] + g.sample(near, 4)); k = use.index(right); out = []
    for i, x in enumerate(T):
        if i in use: out.append(f'( {CIRC[use.index(i)]} )')
        out.append(x)
    if len(T) in use: out.append(f'( {CIRC[use.index(len(T))]} )')
    w = f'주어진 문장은 {CIRC[k]}에 들어가야 한다. {why}'
    return dict(v=n, no=g.choice([38, 39]), q='글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?', box=s, pas=' '.join(out), b=dict(ch=[CIRC[i] for i in range(5)], ans=k, why=[w if i == k else gapwhy(T, use[i], k) for i in range(5)], trap=['' if i == k else '연결 단서 놓침' for i in range(5)]), sol=w, key='주어진 문장의 지시어·연결어가 받는 말이 바로 앞에 와야 한다.', app='앞뒤 문장 사이에 논리가 끊긴 곳을 먼저 찾는다.')


@rd(40, '요약문 완성', 0, 1, '요약문을 먼저 읽고 (A), (B)에 들어갈 말의 방향을 정한다.')
def summary(g, p, S):
    s, o = p['M']; r = o[0][0].split('/'); f = s.replace('(A)', '<b class="ab">(A)</b>').replace('(B)', '<b class="ab">(B)</b>'); k = f'요약문은 “{s.replace("(A)", r[0]).replace("(B)", r[1])}”가 된다. ' + p['K']; j = lambda x: ' …… '.join(x.split('/'))
    def w(a, t):
        x = a.split('/'); e = [f'({l}) {v}' for l, v, c in zip('AB', x, r) if v != c]; return (f'{", ".join(e)} 부분이 글의 내용과 맞지 않는다. ' + k, TAG[t or 'N'][1])
    return dict(q='다음 글의 내용을 한 문장으로 요약하고자 한다. 빈칸 (A), (B)에 들어갈 말로 가장 적절한 것은?', pas=plain(' '.join(S)), box=f, b=shuffle_choices(g, (j(o[0][0]), k), [(j(a), *w(a, t)) for a, t in o[1:]]), sol=k, key='글의 중심 내용을 두 낱말로 줄인다.', app='(A)와 (B) 가운데 확실한 쪽부터 정해 선택지를 줄인다.')
