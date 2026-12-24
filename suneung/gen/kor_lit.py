"""국어 문학 — 저작권이 끝난 시·고전 시가와 새로 지은 소설·수필로 세트를 만든다."""
import os, re
from core import *

GEN = []
HERE = os.path.dirname(os.path.abspath(__file__))
SEC = {1: 60, 2: 80, 3: 105, 4: 135, 5: 170}
LAB = ['(가)', '(나)', '(다)']
# 운문 표현 특징: (선택지에 쓰는 말, 근거로 쓰는 말)
VA = {
    'rep': ('비슷한 말이나 문장 짜임을 되풀이하여 운율을 만들고 있다', '비슷한 말과 짜임이 되풀이된다'),
    'sym': ('처음과 끝을 비슷한 짜임으로 맞물리게 하여 시상을 마무리하고 있다', '처음과 끝이 비슷한 짜임으로 되어 있다'),
    'nat': ('자연물을 활용하여 화자의 정서나 생각을 드러내고 있다', '자연물에 화자의 마음이 담겨 있다'),
    'iro': ('속마음과 반대되는 말로 화자의 뜻을 강하게 드러내고 있다', '속마음과 반대로 말한다'),
    'pol': ('높임의 말씨를 써서 대상을 대하는 태도를 드러내고 있다', '높임의 말씨를 쓴다'),
    'imit': ('소리나 모양을 흉내 낸 말로 대상을 생생하게 나타내고 있다', '소리나 모양을 흉내 낸 말이 나온다'),
    'col': ('색채를 나타내는 말로 대상의 느낌을 또렷이 하고 있다', '색채를 나타내는 말이 나온다'),
    'addr': ('대상에게 말을 건네는 방식으로 화자의 마음을 전하고 있다', '대상을 부르거나 대상에게 말을 건넨다'),
    'will': ('단호한 말씨로 화자의 의지를 드러내고 있다', '다짐하는 말로 의지를 드러낸다'),
    'para': ('앞뒤가 어긋나 보이는 표현으로 깊은 뜻을 담아내고 있다', '겉으로 모순되어 보이는 표현이 있다'),
    'time': ('시간의 흐름이나 계절의 변화에 기대어 시상을 펼치고 있다', '시간을 나타내는 말이 시상을 이끈다'),
    'q': ('묻는 형식의 문장을 통해 화자의 생각이나 느낌을 강조하고 있다', '묻는 형식의 문장이 쓰였다'),
    'sense': ('여러 감각을 통해 대상을 또렷하게 그려 내고 있다', '감각적인 표현이 두드러진다')}
VN = {'rep': '비슷한 짜임의 되풀이', 'sym': '처음과 끝의 맞물림', 'nat': '자연물', 'iro': '반어', 'pol': '높임의 말씨', 'imit': '소리나 모양을 흉내 낸 말', 'col': '색채어', 'addr': '말을 건네는 방식', 'will': '단호한 의지의 말', 'para': '역설', 'time': '시간의 흐름', 'q': '묻는 형식의 문장', 'sense': '감각적인 표현'}
# 산문 서술 특징
PA = {
    'i1': ('작품 속의 ‘나’가 자신이 겪은 일과 느낌을 직접 들려주고 있다', '‘나’가 자신의 경험을 말한다'),
    'i1o': ('작품 속의 ‘나’가 곁에서 본 다른 인물의 모습을 전하고 있다', '‘나’가 다른 인물을 지켜본다'),
    'o3': ('작품 밖의 서술자가 인물의 행동과 사건을 전하고 있다', '서술자가 작품 밖에 있다'),
    'dial': ('인물 사이의 대화를 통해 관계와 상황을 드러내고 있다', '대화가 사건을 이끈다'),
    'inner': ('인물의 속마음을 직접 서술하여 갈등을 드러내고 있다', '인물의 속마음을 바로 알려 준다'),
    'obj': ('구체적인 사물에 뜻을 담아 주제를 드러내고 있다', '사물이 주제와 이어진다'),
    'past': ('지난 일을 떠올리는 내용을 넣어 현재의 상황과 이어 주고 있다', '지난 일을 떠올리는 부분이 있다'),
    'time': ('시간의 순서에 따라 사건을 차례로 전개하고 있다', '사건이 일어난 차례대로 이어진다'),
    'ed': ('서술자가 이야기에 끼어들어 사건이나 인물에 대한 판단을 드러내고 있다', '서술자가 자신의 판단을 말한다'),
    'refl': ('일상의 경험에서 얻은 깨달음을 삶의 태도로 넓혀 가고 있다', '경험에서 깨달음을 끌어낸다')}
PAF = ['여러 인물이 번갈아 서술자가 되어 같은 사건을 서로 다르게 전하고 있다', '꿈과 현실을 오가는 짜임으로 신비로운 분위기를 만들고 있다', '편지를 주고받는 형식으로 인물의 갈등을 드러내고 있다', '서로 다른 곳에서 같은 때에 벌어지는 두 사건을 나란히 보여 주고 있다', '역사적 사실을 늘어놓아 인물의 업적을 기리고 있다']

# 그 작품에 없는 특징을 골랐을 때 들려줄 까닭
VX = {
    'rep': '비슷한 말이나 문장 짜임이 되풀이되는 곳이 없다.', 'sym': '처음과 끝의 짜임이 서로 다르다.', 'nat': '화자의 마음을 자연물에 기대어 나타내지 않았다.', 'iro': '겉으로 한 말과 속마음이 반대가 되는 곳이 없다.',
    'pol': '대상을 높이는 말씨를 쓰지 않았다.', 'imit': '소리나 모양을 흉내 낸 말이 나오지 않는다.', 'col': '색채를 나타내는 말이 나오지 않는다.', 'addr': '대상을 부르거나 대상에게 말을 건네는 곳이 없다.',
    'will': '굳은 다짐을 드러내는 단호한 말씨가 아니다.', 'para': '앞뒤가 어긋나 보이는 표현이 쓰이지 않았다.', 'time': '시간이나 계절이 바뀌는 흐름이 나타나지 않는다.', 'q': '묻는 형식의 문장이 쓰이지 않았다.', 'sense': '감각을 앞세운 묘사보다 생각이나 정서를 말하는 데 무게가 있다.'}
VAF = [('우스꽝스러운 말로 대상을 비웃으며 잘못을 꾸짖고 있다', '대상을 비웃거나 꾸짖는 태도가 아니다.'), ('역사 속의 인물을 차례로 불러내어 업적을 기리고 있다', '역사 속 인물의 업적을 기리는 내용이 없다.'), ('사물의 이름을 길게 늘어놓아 웃음을 자아내고 있다', '사물의 이름을 늘어놓아 웃음을 주는 곳이 없다.')]
PAX = ['한 서술자가 끝까지 이야기를 이끈다.', '꿈속의 일이 나오지 않고 현실의 일만 다룬다.', '편지가 오가는 장면이 없다.', '한 흐름의 이야기를 따라갈 뿐, 다른 곳의 사건을 함께 보여 주지 않는다.', '역사적 사실을 늘어놓거나 업적을 기리는 내용이 없다.']


def pno(p, x):
    out = 'o3' in p['yes']
    return {'i1': '이야기 속에 서술자 ‘나’가 나오지 않고, 작품 밖의 서술자가 전한다.', 'i1o': '이야기 속에 서술자 ‘나’가 나오지 않고, 작품 밖의 서술자가 전한다.' if out else '‘나’가 다른 인물을 지켜보고 전하는 글이 아니다.',
            'o3': '글 속의 ‘나’가 직접 말하고 있다.' if {'i1', 'i1o'} & {*p['yes']} else '글쓴이가 자기 생각을 직접 말하고 있다.', 'dial': '인물끼리 주고받는 대화가 이야기를 이끌지 않는다.', 'inner': '인물의 속마음을 바로 알려 주기보다 말과 행동으로 짐작하게 한다.' if out else '마음속 갈등을 드러내는 데 초점을 둔 글이 아니다.',
            'obj': '뜻을 담아 주제를 드러내는 중심 사물이 따로 없다.', 'past': '지난 일을 떠올리는 부분 없이 눈앞의 일이나 생각을 전한다.', 'time': '사건의 차례가 아니라 생각의 흐름을 따라 이어진다.' if p['kind'] == '수필' else '이야기가 사건이 일어난 차례대로만 이어지지 않는다.', 'ed': '서술자는 사건을 전할 뿐 자기 판단을 덧붙이지 않는다.' if out else '‘나’는 글 속의 인물이지, 이야기 밖에서 끼어드는 서술자가 아니다.', 'refl': '경험에서 교훈을 끌어내지 않고 인물의 상황을 보여 주는 데 그친다.' if p['kind'] != '수필' else '자신의 경험에서 깨달음을 끌어내는 흐름이 아니다.'}[x]


def load(fn):
    P, c = {}, None; mode = ''
    for ln in open(os.path.join(HERE, fn), encoding='utf8').read().split('\n'):
        if ln[:1] == '@':
            a = ln[1:].split('|'); c = P[a[0]] = dict(id=a[0], kind=a[1], title=a[2], lv=int(a[3]), cr=a[4] if len(a) > 4 else '', T=[], S=[], B='', b=[], Q=[]); mode = ''; continue
        if ln[:2] == 'T:': mode = 'T'; c['T'] = [ln[2:]]; continue
        m = re.match(r'([ASBbQ]): ?(.*)', ln)
        if m and mode != '' :
            k, v = m[1], m[2]; mode = 'x'
            if k == 'A': y, z = (v + ' ;').split(';')[:2]; c['yes'], c['may'] = y.split(), z.split()
            elif k == 'S': c['S'].append(v)
            elif k == 'B': c['B'] = v
            elif k == 'b': x, w = v.split('::'); c['b'].append((x.strip(), w.strip()))
            else: c['Q'].append((v, []))
            continue
        if ln[:2] in ('+ ', '- ') and mode == 'x':
            x = [y.strip() for y in ln[2:].split('::')]; c['Q'][-1][1].insert(0, x) if ln[0] == '+' else c['Q'][-1][1].append(x); continue
        if mode == 'T': c['T'].append(ln)
        elif mode == 'x' and ln.strip() and not c['b']: c['B'] += '\n' + ln.strip()
    for p in P.values(): p['T'] = '\n'.join(p['T']).strip()
    return P


V = load('kor_verse.txt')
R = load('kor_prose.txt')
if os.path.exists(os.path.join(HERE, 'kor_public.txt')):
    for _k, _p in load('kor_public.txt').items(): (V if _p['kind'] in ('현대시', '고전 시가') else R)[_k] = _p
ALL = {**V, **R}
for _p in ALL.values():
    if not _p['cr']: _p['cr'] = '자체 창작' if '창작' in _p['title'] else '옛이야기를 새로 풀어 씀' if '쓴 글' in _p['title'] else '저작권 보호 기간이 끝난 작품'
GOOD = '글의 내용과 맞는 설명이다.'
TR = {'S': ['시구의 의미 오해', '화자의 태도 왜곡', '반대로 뒤집기'], 'R': ['내용 왜곡', '인물의 태도 왜곡', '반대로 뒤집기']}
short = lambda p: re.sub(r' \((일부|일부, 현대어 풀이|현대어로 고쳐 쓴 글)\)|창작 \S*소설 |창작 수필 ', '', p['title'])


def base(kind, lv, q, b, **kw):
    lv = max(1, min(5, lv))
    return dict(tpl='l_' + kind, pt=3 if lv >= 4 else 2, lv=lv, sec=SEC[lv], q=q, ach='[12문학01-03]', form='객관식', ch=b['ch'], ans=b['ans'], why=b['why'], trap=b['trap'], **kw)


def mc(g, right, wrongs): return shuffle_choices(g, right, wrongs)


def pick(g, n): return g.sample(range(n), n)


def e_mean(g, ps, k, used):
    """구절의 의미·내용 이해"""
    p = ps[k]; vs = p['id'] in V; pos = g.random() < .35; ids = [i for i in pick(g, len(p['S'])) if (p['id'], i) not in used]; ids += [i for i in pick(g, len(p['S'])) if i not in ids]; ids = ids[:5]; key = ids[0]; used.add((p['id'], key))
    tr = TR['S' if vs else 'R']; rows = []
    for i in ids:
        s = p['S'][i]; ok = (i == key) == pos; rows.append((br(s, 0 if ok else 1), ((GOOD if p['kind'] in ('화법', '작문') else '작품의 흐름과 맞는 설명이다.') if ok else f'바르게 고치면 “{br(s, 0)}”이다.')))
    b = mc(g, rows[0], [(a, w, g.choice(tr) if pos else '맞는 설명을 틀렸다고 판단') for a, w in rows[1:]])
    tgt = (LAB[k] if len(ps) > 1 else '윗글'); q = f'{J(tgt, "을/를") if tgt == "윗글" else tgt + "를"} 이해한 내용으로 {"가장 적절한" if pos else "적절하지 않은"} 것은?'
    return base('mean', p['lv'] - (g.random() < .35), q, b, type='구절의 의미' if vs else '내용 이해', key='낱말의 사전 뜻보다 앞뒤 상황에서 맡은 구실을 본다.', app='선택지가 가리키는 구절을 찾아 앞뒤 두 줄을 함께 읽고, 정서의 방향(긍정·부정)부터 맞춘다.', sol=f'{CIRC[b["ans"]]} {rows[0][1]}', tip='선택지의 앞부분(구절)은 맞고 뒷부분(풀이)만 바꾼 함정이 많다.', v=f'{p["id"]}{key}{"t" if pos else "f"}')


def e_expr(g, ps, k):
    """한 작품의 표현·서술 특징"""
    p = ps[k]; vs = p['id'] in V; D = VA if vs else PA; paf = [x for x in PAF if not (p['id'] == 'escape' and '편지' in x)]; pos = g.random() < .6 or len(p['yes']) < 4
    nx = (lambda a: VX[a]) if vs else (lambda a: pno(p, a))
    no = [a for a in D if a not in p['yes'] + p['may']]
    if not vs and 'i1' in p['yes']: no = [a for a in no if a != 'i1o']
    if pos:
        r = g.choice(p['yes']); w = [(D[a][0] + '.', nx(a), '표현 특징의 착각') for a in g.sample(no, min(len(no), 4 if vs else 3))]
        if len(w) < 4: w += [(x + '.', y, '표현 특징의 착각' if vs else '서술 특징의 착각') for x, y in g.sample(VAF if vs else [(x, PAX[PAF.index(x)]) for x in paf], 4 - len(w))]
        b = mc(g, (D[r][0] + '.', D[r][1] + '.'), w)
    else:
        x = g.choice(no) if vs or g.random() < .5 else None; r = x or 'x'; t = D[x][0] if x else g.choice(paf)
        b = mc(g, (t + '.', nx(x) if x else PAX[PAF.index(t)]), [(D[a][0] + '.', D[a][1] + '.', '맞는 설명을 틀렸다고 판단') for a in g.sample(p['yes'], 4)])
    tgt = LAB[k] if len(ps) > 1 else '윗글'
    return base('expr', p['lv'] - (g.random() < .5), f'{tgt}의 {"표현상" if vs else "서술상"} 특징으로 {"가장 적절한" if pos else "적절하지 않은"} 것은?', b, type='표현상의 특징' if vs else '서술상의 특징', key='선택지를 “방법”과 “효과”로 나누어 방법이 작품에 실제로 있는지부터 확인한다.', app='묻는 문장, 부르는 말, 되풀이되는 구절처럼 눈에 보이는 표지를 먼저 찾는다.' if vs else '서술자가 작품 안에 있는지 밖에 있는지, 속마음을 직접 말하는지부터 정한다.', sol=f'{CIRC[b["ans"]]} {b["why"][b["ans"]]}', tip='방법이 작품에 없으면 효과가 그럴듯해도 틀린 선택지이다.', v=f'{p["id"]}{r}{"t" if pos else "f"}')


def e_common(g, ps):
    """두 작품의 공통점"""
    a, c = ps[0], ps[1]; both = [x for x in a['yes'] if x in c['yes']]
    if not both: raise Reject
    w = []
    for x in g.sample(list(VA), len(VA)):
        na, nc = x not in a['yes'] + a['may'], x not in c['yes'] + c['may']
        if na or nc: w.append((x, na, nc))
    w.sort(key=lambda t: (t[1] and t[2]) + g.random() * .8); w = w[:4]
    if len(w) < 4: raise Reject
    r = g.choice(both)
    b = mc(g, (VA[r][0] + '.', f'(가)와 (나)는 모두 {VA[r][1]}.'), [(VA[x][0] + '.', (f'(가)와 (나) 모두에서 찾을 수 없다.' if na and nc else f'{"(나)" if na else "(가)"}에만 해당할 수 있고 {"(가)" if na else "(나)"}에는 없는 특징이다.'), '두 작품의 특징 혼동') for x, na, nc in w])
    return base('common', max(a['lv'], c['lv']) + (g.random() < .4), '(가)와 (나)의 공통점으로 가장 적절한 것은?', b, type='작품 비교', key='한 작품에만 있는 특징을 고르지 않도록 두 작품에서 각각 근거를 찾는다.', app='더 짧은 작품에서 먼저 확인하여 없는 특징을 지우고, 남은 선택지만 다른 작품에서 확인한다.', sol=f'{CIRC[b["ans"]]} (가)와 (나)는 모두 {VA[r][1]}.', tip='공통점 문항의 오답은 대개 한 작품에만 맞는 말이다.', v=r)


def e_differ(g, ps):
    """(가)는 ~, (나)는 ~ 비교"""
    a, c = ps[0], ps[1]
    oa = [x for x in a['yes'] if x not in c['yes'] + c['may']]; oc = [x for x in c['yes'] if x not in a['yes'] + a['may']]
    na = [x for x in VA if x not in a['yes'] + a['may']]; nc = [x for x in VA if x not in c['yes'] + c['may']]
    if not oa or not oc: raise Reject
    f = lambda x, y: f'(가)는 {VN[x]}{"을" if has_final(VN[x]) else "를"} 통해, (나)는 {VN[y]}{"을" if has_final(VN[y]) else "를"} 통해 시상을 드러낸다.'
    r = (g.choice(oa), g.choice(oc)); W = []
    for _ in range(80):
        k = g.randrange(3); x = (g.choice(na), g.choice(c['yes'])) if k == 0 else (g.choice(a['yes']), g.choice(nc)) if k == 1 else (g.choice(oc), g.choice(oa))
        if x == r or x[0] == x[1] or x in [y[0] for y in W]: continue
        if x[0] in a['may'] or x[1] in c['may']: continue
        bad = [f'(가)에는 {VN[x[0]]}{"이" if has_final(VN[x[0]]) else "가"} 없다.'] * (x[0] in na) + [f'(나)에는 {VN[x[1]]}{"이" if has_final(VN[x[1]]) else "가"} 없다.'] * (x[1] in nc)
        if bad: W.append((x, ' '.join(bad)))
        if len(W) == 4: break
    if len(W) < 4: raise Reject
    why = f'(가)는 {VA[r[0]][1]}. (나)는 {VA[r[1]][1]}.'
    b = mc(g, (f(*r), why), [(f(*x), w, '두 작품의 특징 바꿔치기') for x, w in W])
    return base('differ', max(a['lv'], c['lv']) + 1, '(가)와 (나)를 비교한 내용으로 가장 적절한 것은?', b, type='작품 비교', key='선택지마다 (가) 부분과 (나) 부분을 따로 떼어 참·거짓을 정한다.', app='확실히 아는 작품 쪽 절반만으로 먼저 지운 뒤, 남은 선택지의 나머지 절반을 확인한다.', sol=f'{CIRC[b["ans"]]} {why}', tip='절반만 맞는 선택지는 틀린 선택지이다.', v=f'{r[0]}{r[1]}')


def e_view(g, ps, k):
    """〈보기〉를 바탕으로 한 감상"""
    p = ps[k]; n = g.randrange(5); pos = g.random() < .3; rows = []
    for i in [n] + [i for i in range(5) if i != n]:
        t, w = p['b'][i]; ok = (i == n) == pos; rows.append((br(t, 0 if ok else 1), w))
    b = mc(g, rows[0], [(a, w, '〈보기〉의 관점 오해' if pos else '맞는 설명을 틀렸다고 판단') for a, w in rows[1:]])
    tgt = LAB[k] if len(ps) > 1 else '윗글'
    s = f'{CIRC[b["ans"]]} ' + ('' if pos else f'바르게 고치면 “{br(p["b"][n][0], 0)}”이다. ') + p['b'][n][1]
    return base('view', p['lv'] + (g.random() < .6), f'〈보기〉를 바탕으로 {tgt}{"를" if tgt != "윗글" else "을"} 감상한 내용으로 {"가장 적절한" if pos else "적절하지 않은"} 것은?', b, type='외적 준거에 따른 감상', box=p['B'], key='〈보기〉에서 작품을 보는 기준 두세 개를 먼저 뽑아 구절과 짝짓는다.', app='선택지마다 ① 구절이 작품에 있는가 ② 풀이가 〈보기〉와 어긋나지 않는가를 차례로 본다.', sol=s, tip='〈보기〉의 말을 그대로 옮겼더라도 구절과 짝이 맞지 않으면 틀린 선택지이다.', v=f'{p["id"]}{n}{"t" if pos else "f"}')


def e_infer(g, ps, k):
    p = ps[k]
    if not p['Q']: raise Reject
    n = g.randrange(len(p['Q'])); q, rows = p['Q'][n]; b = mc(g, tuple(rows[0]), [tuple(r) for r in rows[1:]])
    if len(ps) > 1: q = q.replace('윗글', LAB[k])
    return base('infer', p['lv'] + 1, q, b, type='추론적 감상', key='구절의 앞뒤 사건과 인물이 알고 있는 내용을 기준으로 까닭을 헤아린다.', app='글에 없는 사실을 덧붙인 선택지, 사건의 순서를 바꾼 선택지를 먼저 지운다.', sol=f'{CIRC[b["ans"]]} {rows[0][1]}', tip='그럴듯한 추측이라도 글에서 근거를 짚을 수 없으면 답이 아니다.', v=f'{p["id"]}{n}')


GRADE = [0]
LVG = {0: (1, 5), 1: (1, 3), 2: (2, 4), 3: (2, 5)}
USE = Counter()


def least(g, xs, tag):
    m = min(USE[(GRADE[0], tag, x)] for x in xs); x = g.choice([x for x in xs if USE[(GRADE[0], tag, x)] == m]); USE[(GRADE[0], tag, x)] += 1
    return x


def finish(g, qs, ps):
    n = len(ps); note = lambda p: f'\n― {short(p)}' + (' ' + re.search(r'\([^)]*(?:일부|쓴 글|풀이)[^)]*\)', p['title'])[0] if re.search(r'\([^)]*(?:일부|쓴 글|풀이)[^)]*\)', p['title']) else '')
    pas = '\n\n'.join((LAB[i] + '\n' if n > 1 else '') + p['T'] + note(p) for i, p in enumerate(ps))
    pid = '+'.join(p['id'] for p in ps); grp = f'kl{g.randrange(10**9):09d}'; unit = ' · '.join(dict.fromkeys(p['kind'] for p in ps)); cr = ' / '.join(dict.fromkeys(p['cr'] for p in ps))
    for q in qs:
        v = q.pop('v'); q.update(pas=pas, area='문학', unit=unit, topic=' / '.join(short(p) for p in ps), grp=grp, fam=f'kl_{q["tpl"][2:]}_{v if q["tpl"] not in ("l_common", "l_differ") else "+".join(sorted(p["id"] for p in ps)) + v}', dk=pid, src_id=pid)
        if cr: q['cr'] = cr
    return qs


def verse_set(g):
    lo, hi = LVG[GRADE[0]]; C = [k for k, p in V.items() if lo <= p['lv'] <= hi]; a = least(g, C, 'v')
    for _ in range(30):
        c = least(g, [x for x in C if x != a], 'v2'); ps = [V[a], V[c]]; used = set()
        try: qs = [e_common(g, ps), e_mean(g, ps, 0, used), e_mean(g, ps, 1, used), e_view(g, ps, g.randrange(2))]
        except Reject: continue
        if g.random() < .5:
            try: qs.append(e_differ(g, ps))
            except Reject: pass
        return finish(g, qs, ps)
    raise Reject


def verse_one(g):
    lo, hi = LVG[GRADE[0]]; ps = [V[least(g, [k for k, p in V.items() if lo <= p['lv'] <= hi], 'v1')]]
    return finish(g, [e_expr(g, ps, 0), e_mean(g, ps, 0, set()), e_view(g, ps, 0)], ps)


def prose_set(g):
    lo, hi = LVG[GRADE[0]]; ps = [R[least(g, [k for k, p in R.items() if lo <= p['lv'] <= hi], 'r')]]; used = set()
    qs = [e_expr(g, ps, 0), e_mean(g, ps, 0, used), e_view(g, ps, 0)]
    if ps[0]['Q'] and g.random() < .8: qs.insert(2, e_infer(g, ps, 0))
    if g.random() < .3: qs.insert(2, e_mean(g, ps, 0, used))
    return finish(g, qs, ps)


GEN += [(verse_set, 4, '문학'), (verse_one, 1.5, '문학'), (prose_set, 4.5, '문학')]
