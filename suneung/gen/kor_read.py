"""국어 독서 — ① 두 글을 (가)(나)로 묶은 주제 통합 세트 ② 전공 분야를 깊이 다룬 단독 지문 세트"""
import re, os
from core import *

GEN = []
HERE = os.path.dirname(os.path.abspath(__file__))
SECS = {1: 50, 2: 75, 3: 105, 4: 135, 5: 170}
TR = {'반': '반대로 읽기', '주': '대상 혼동', '범': '범위 과장', '인': '인과 추론 오류'}
GNAME = {'philo': '서양 윤리 사상', 'know': '과학 철학', 'east': '동양 사상', 'art': '미술 이론', 'law': '민사법', 'econ': '경제 원리', 'media': '언론과 여론', 'bio': '생명 과학', 'phys': '반도체와 빛', 'comp': '정보 기술'}


FIELD = {'philo': '윤리학', 'know': '철학', 'east': '동양 철학', 'art': '예술', 'law': '법학', 'econ': '경제학', 'media': '사회·언론', 'bio': '의학·생명', 'phys': '공학', 'comp': '정보 공학'}


def load(fn='kor_pas.txt'):
    out, p = {}, None
    for ln in open(os.path.join(HERE, fn), encoding='utf8'):
        ln = ln.rstrip('\n')
        if not ln.strip(): continue
        if ln[0] == '@':
            i, grp, field, title, lv, fm = ln[1:].split('|')
            p = out[i] = dict(id=i, grp=grp, field=FIELD.get(grp, field), title=title, lv=int(lv), fm=fm.split(','), P=[], F=[], cs=[], Q=[])
        elif ln[:2] == 'P:': p['P'].append(ln[2:].strip())
        elif ln[:2] == 'F:':
            n, rest = ln[2:].strip().split('|', 1); t, tag = rest.rsplit('#', 1)
            p['F'].append((int(n), t.strip(), tag.strip()))
        elif ln[:2] == 'C:': p['cs'].append((ln[2:].strip(), []))
        elif ln[:2] == 'c:':
            t, w = ln[2:].split('::'); p['cs'][-1][1].append((t.strip(), w.strip()))
        elif ln[:2] == 'Q:': p['Q'].append((ln[2:].strip(), []))
        elif ln[:2] in ('+ ', '- '):
            x = [y.strip() for y in ln[2:].split('::')]; assert len(x) == (2 if ln[0] == '+' else 3), ln
            p['Q'][-1][1].insert(0, x) if ln[0] == '+' else p['Q'][-1][1].append(x)
        else: raise SystemExit('알 수 없는 줄: ' + ln[:40])
    return out


BR = re.compile(r'\[([^|\]]*)\|([^\]]*)\]')
tr = lambda s: br(s, 0)
fa = lambda s: br(s, 1)
WD = re.compile(r'«([^|»]*)\|([^|»]*)\|([^»]*)»')
PS = load()
DP = {**load('kor_deep1.txt'), **load('kor_deep2.txt')}
for _ln in open(os.path.join(HERE, 'kor_deep3.txt'), encoding='utf8'):
    _ln = _ln.strip()
    if _ln[0] == '@': _q = DP[_ln[1:]]
    elif _ln[0] == 'P': _q['P'].append(_ln[2:].strip())
    else: _n, _r = _ln[2:].strip().split('|', 1); _t, _g = _r.rsplit('#', 1); _q['F'].append((len(_q['P']), _t.strip(), _g.strip()))

FMT = {
    'def': '핵심 개념의 뜻을 밝히며 이론의 내용을 설명하고 있다', 'comp': '서로 다른 두 대상을 견주어 차이를 드러내고 있다', 'ex': '구체적인 사례를 들어 추상적인 내용을 이해하기 쉽게 풀어내고 있다',
    'hist': '생각이나 기술이 변화해 온 흐름을 시간의 앞뒤에 따라 설명하고 있다', 'cause': '어떤 현상이 일어나는 까닭을 원인과 결과의 관계로 밝히고 있다', 'class': '대상을 일정한 기준에 따라 종류를 나누어 설명하고 있다',
    'limit': '대상의 한계나 그에 대한 비판을 함께 제시하고 있다', 'analog': '친숙한 사물에 빗대어 견해를 설명하고 있다', 'quest': '당연하게 여기던 믿음에 물음을 던지며 논의를 이끌고 있다'}
NOT = ['서로 맞서는 두 이론을 절충한 새로운 이론을 제안하고 있다', '글쓴이가 직접 겪은 일을 바탕으로 대상의 의의를 밝히고 있다', '대상이 쇠퇴한 까닭을 분석하고 되살릴 방안을 내놓고 있다',
       '가상의 대화를 이어 가며 독자의 행동 변화를 요구하고 있다', '여러 나라의 제도를 견주어 가장 나은 제도를 고르고 있다', '특정한 견해를 처음부터 끝까지 옹호하며 반론을 차례로 물리치고 있다', '여러 해에 걸친 통계의 변화를 표로 정리하여 앞날을 내다보고 있다']
CMP = {
    'philo': [('행위가 가져오는 결과를 옳고 그름의 기준으로 삼는다', 'util'), ('옳은 일을 옳다는 이유만으로 하려는 의지를 중시한다', 'kant'), ('어떤 사람이 되어야 하는지를 주된 물음으로 삼는다', 'virtue'), ('되풀이한 실천으로 바람직한 성품을 갖추게 된다고 본다', 'virtue'), ('이성에 따르는 활동이나 이성이 세운 법칙을 도덕의 바탕으로 삼는다', 'kant virtue'), ('관련된 모든 사람의 쾌락의 합을 헤아려야 한다고 본다', 'util'), ('조건이 붙지 않은 명령의 형식으로 도덕 법칙을 나타낸다', 'kant'), ('도덕적으로 바람직한 것이 무엇인지를 설명하려 한다', 'kant util virtue')],
    'know': [('사례가 쌓여도 일반적인 주장이 확실해지지 않는다는 점을 중요하게 다룬다', 'hume popper'), ('과학과 과학이 아닌 것을 가르는 기준을 제시한다', 'popper'), ('믿음의 바탕을 마음의 습관에서 찾는다', 'hume'), ('과학자들이 공유하는 이론과 방법의 묶음에 주목한다', 'kuhn'), ('과학의 역사에서 일어난 큰 변화를 설명하려 한다', 'kuhn'), ('지식이나 과학에 대한 흔한 생각을 다시 따져 본다', 'hume popper kuhn'), ('과학자가 자신의 추측을 반박하려고 애써야 한다고 본다', 'popper'), ('원인과 결과를 잇는 필연적인 힘을 관찰할 수 없다고 본다', 'hume')],
    'east': [('사람의 마음에 선을 향하는 성질이 있다고 본다', 'meng dasan'), ('사람이 선해지려면 노력이 필요하다고 본다', 'meng xun dasan'), ('본성을 그대로 따르면 사회가 어지러워진다고 본다', 'xun'), ('사람에게 선과 악을 스스로 고를 권한이 있음을 내세운다', 'dasan'), ('악의 까닭을 본래의 마음을 잃은 데에서 찾는다', 'meng'), ('예의를 옛 성인이 만들었다고 본다', 'xun'), ('본성을 이치로 풀이하는 견해에 의문을 품는다', 'dasan'), ('사물이나 동물에 빗대어 견해를 설명한다', 'meng xun dasan')],
    'art': [('한곳에 고정된 눈을 가정하고 화면을 짜는 방법이다', 'persp'), ('여러 방향에서 본 모습을 한 화면에 담는다', 'cubism'), ('빛에 따라 달라지는 색을 나타내는 데 힘쓴다', 'impress'), ('화면을 투명한 창으로 여기는 생각을 따른다', 'persp'), ('이전의 그림과 다른 방식으로 대상을 나타내려 한다', 'persp impress cubism'), ('실제 물건을 화면에 붙이는 기법을 쓴다', 'cubism'), ('시선과 평행선의 원리를 이용해 화면에 수학적 질서를 준다', 'persp'), ('순간순간 달라지는 모습을 붙잡으려 한다', 'impress')],
    'law': [('의사 표시가 서로 일치할 때 생기는 관계를 다룬다', 'contract'), ('손해를 배상할 책임이 언제 생기는지를 다룬다', 'tort product'), ('고의나 과실이 있어야 책임을 묻는 것을 원칙으로 한다', 'tort'), ('만든 사람에게 과실이 없더라도 배상하게 하는 제도를 다룬다', 'product'), ('제품의 결함을 책임을 따지는 핵심으로 본다', 'product'), ('취소할 수 있는 경우와 처음부터 무효인 경우를 구별한다', 'contract'), ('효력이나 책임이 인정되기 위한 조건을 밝힌다', 'contract tort product'), ('책임을 면할 수 있는 사정을 함께 제시한다', 'tort product')],
    'econ': [('값의 변화에 대한 민감도가 결과를 좌우한다고 설명한다', 'elastic taxinc'), ('당사자의 협상만으로 문제가 풀릴 수 있다는 견해를 소개한다', 'coase'), ('세금의 부담이 실제로 누구에게 돌아가는지를 따진다', 'taxinc'), ('판매 수입이 늘거나 주는 조건을 설명한다', 'elastic'), ('구체적인 수치를 들어 원리를 설명한다', 'elastic taxinc coase'), ('대가를 주고받지 않은 채 남에게 미치는 영향을 다룬다', 'coase'), ('시장을 떠나기 어려운 쪽이 더 큰 부담을 진다고 설명한다', 'taxinc'), ('대신 쓸 수 있는 상품이 많은지를 중요한 요인으로 든다', 'elastic')],
    'media': [('고립에 대한 두려움으로 사람들의 행동을 설명한다', 'spiral'), ('사람들이 어떤 문제를 중요하다고 여기게 되는지에 주목한다', 'agenda'), ('같은 사실을 나타내는 표현의 차이에 주목한다', 'framing'), ('언론이 사람들의 생각에 영향을 준다고 본다', 'spiral agenda framing'), ('한쪽의 목소리만 점점 더 크게 들리는 과정을 설명한다', 'spiral'), ('이익과 손실 앞에서 위험을 대하는 태도가 다르다고 설명한다', 'framing'), ('보도의 순위와 유권자가 여기는 중요도의 순위를 견준 연구를 소개한다', 'agenda'), ('사람들의 응답을 모은 연구 결과를 근거로 든다', 'agenda framing')],
    'bio': [('기억 세포가 하는 구실을 설명한다', 'immune vaccine'), ('이온의 이동으로 신호가 생기는 과정을 설명한다', 'neuron'), ('항원을 전하는 방법에 따라 종류를 나눈다', 'vaccine'), ('태어날 때부터 지닌 반응과 나중에 일어나는 반응을 구별한다', 'immune'), ('해롭지 않은 물질이나 자기 몸에 잘못 반응하는 경우를 다룬다', 'immune'), ('신호가 한 방향으로만 전달되는 까닭을 밝힌다', 'neuron'), ('세포의 작용을 바탕으로 원리를 설명한다', 'immune vaccine neuron'), ('단백질의 설계도를 세포에 넣는 방법을 다룬다', 'vaccine')],
    'phys': [('p형과 n형을 붙인 구조와 관련된 원리를 다룬다', 'pn solar led'), ('빛에너지를 전기 에너지로 바꾸는 장치를 설명한다', 'solar'), ('전류를 흘려 빛을 내는 장치를 설명한다', 'led'), ('띠 간격의 크기에 따라 달라지는 점을 설명한다', 'solar led'), ('교류를 직류로 바꾸는 데 쓰이는 소자를 설명한다', 'pn'), ('순수한 규소에 다른 원소를 넣었을 때의 변화를 설명한다', 'pn'), ('효율에 한계가 있는 까닭을 광자의 에너지로 설명한다', 'solar'), ('다른 조명과 견주어 장점을 밝힌다', 'led')],
    'comp': [('자료의 전체 길이를 줄이는 방법을 다룬다', 'huff'), ('자료에 여분의 비트를 덧붙이는 방법을 다룬다', 'parity'), ('정해진 사람만 자료를 읽을 수 있게 하는 방법을 다룬다', 'rsa'), ('자주 나오는 글자에 짧은 부호를 주는 원리를 이용한다', 'huff'), ('전송하는 동안 값이 바뀌었는지 알아내는 방법을 다룬다', 'parity'), ('글을 쓴 사람이 누구인지 확인하는 방법을 함께 다룬다', 'rsa'), ('방법의 원리와 함께 한계나 보완점을 설명한다', 'huff parity rsa'), ('큰 수를 두 소수로 나누기 어렵다는 사실을 이용한다', 'rsa')],
}
GROUPS = {}
for _p in [x for k, x in PS.items() if k not in DP]: GROUPS.setdefault(_p['grp'], []).append(_p['id'])
PAIRS = [(a, b) for ids in GROUPS.values() for i, a in enumerate(ids) for b in ids[i + 1:]]
MARK = 'ⓐⓑⓒⓓⓔ'
LAB = ['(가)', '(나)']
PS.update(DP)


def textof(g, pair, vocab):
    """지문 글. vocab이면 어휘 5개에 밑줄 표시를 한다."""
    spots, out = [], []
    for k, i in enumerate(pair):
        for a, para in enumerate(PS[i]['P']):
            spots += [(k, a, m.start(), m.groups()) for m in WD.finditer(para)]
    seen, use = set(), []
    for s in g.sample(spots, len(spots)):
        if s[3][0] not in seen and len(use) < 5: use.append(s); seen.add(s[3][0])
    use = sorted(use, key=lambda s: s[:3]) if vocab else []
    pos = {s[:3]: n for n, s in enumerate(use)}
    for k, i in enumerate(pair):
        ps = []
        for a, para in enumerate(PS[i]['P']):
            def rp(m):
                n = pos.get((k, a, m.start()))
                if n is not None: return f'<u>{MARK[n]}{m[1]}</u>'
                return m[1] if g.random() < .6 else m[2]
            ps.append(WD.sub(rp, para))
        out.append((LAB[k] + ' ' if len(pair) > 1 else '') + ps[0] + '\n' + '\n'.join(ps[1:]))
    return '\n\n'.join(out), use


def base(name, lv, q, b, **k):
    r = dict(tpl='k_' + name, type=k.pop('type'), lv=max(1, min(5, lv)), q=q, form='객관식', ch=b['ch'], ans=b['ans'], why=b['why'], trap=b['trap'], **k)
    r['pt'] = 3 if r['lv'] >= 4 else 2; r['sec'] = SECS[r['lv']]
    return r


def q_form(g, pair):
    A, B = PS[pair[0]], PS[pair[1]]
    both = [f for f in A['fm'] if f in B['fm']]
    if both and g.random() < .6: f = g.choice(both); r = (f'(가)와 (나)는 모두 {FMT[f]}.', f'두 글 모두 이러한 방식을 쓴다. (가)는 {A["title"]}, (나)는 {B["title"]}{"을" if has_final(B["title"]) else "를"} 다루면서 이 방법으로 내용을 펼친다.')
    else:
        k = g.randrange(2); p = (A, B)[k]; f = g.choice(p['fm']); r = (f'{LAB[k]}는 {FMT[f]}.', f'{LAB[k]}는 {p["title"]}에 대해 이러한 방식으로 설명한다.')
    ws = [(f'{g.choice(["(가)는", "(나)는", "(가)와 (나)는 모두"])} {n}.', '이러한 서술은 글에서 찾아볼 수 없다.', '서술 방식 혼동') for n in g.sample(NOT, 4)]
    return base('form', 2, '(가)와 (나)의 서술 방식에 대한 설명으로 가장 적절한 것은?', shuffle_choices(g, r, ws), type='서술 방식', key='선택지를 “무엇을 / 어떻게 했다”로 나누어 글에서 하나씩 확인한다.', app='각 문단이 정의·사례·비교·한계 가운데 무엇을 맡는지 짧게 메모한다.', sol=r[0] + ' ' + r[1], tip='서술 방식 문제는 글을 다 읽은 직후 가장 먼저 푼다.', v=f)


def fst(pair, k, n):
    p = PS[pair[k]]; a, t, tag = p['F'][n]
    return St(f'{p["id"]}{n}', tr(t), fa(t), f'근거는 {LAB[k] + "의 " if len(pair) > 1 else ""}{a}문단이다. {tr(t)}', TR.get(tag, '내용 왜곡'))


def q_fact(g, pair, mode, used):
    ks = [0, 1] if mode == 2 else [mode]
    pool_ = [fst(pair, k, n) for k in ks for n in range(len(PS[pair[k]]['F']))]
    pos = g.random() < .45
    fresh = [s for s in pool_ if s.k not in used]
    key = g.choice(fresh or pool_); used.add(key.k)
    b = tf5(g, pool_, pos, key)
    one = len(pair) == 1; tgt = '윗글' if mode == 2 or one else LAB[mode]
    q = f'{tgt}의 내용과 일치하는 것은?' if pos and g.random() < .5 else f'{tgt}{"을" if tgt == "윗글" else "를"} 이해한 내용으로 {"가장 적절한" if pos else "적절하지 않은"} 것은?'
    lv = (sum(PS[pair[k]]['lv'] for k in ks) / len(ks)) - 1 + (mode == 2) * .5 + (key.trap in ('인과 추론 오류', '범위 과장')) * .6
    s = f'{CIRC[b["ans"]]} {key.why}' if pos else f'{CIRC[b["ans"]]}은 글의 내용과 다르다. {key.why}'
    return base('fact', round(lv + g.random() * .4 - .2), q, b, type='내용 이해', key='선택지의 핵심 낱말이 나온 문단으로 돌아가 한 낱말씩 견준다.', app='주체·방향(많다/적다, 앞/뒤)·범위(모두/일부)를 바꾼 선택지를 의심한다.', sol=s, tip='기억으로 고르지 말고 반드시 근거 문장에 손가락을 짚는다.', v=key.k + ('t' if pos else 'f') + str(mode))


def q_cmp(g, pair):
    rows = CMP[PS[pair[0]]['grp']]; rt, wr = [], []
    for n, (t, ids) in enumerate(rows):
        a, b = pair[0] in ids.split(), pair[1] in ids.split()
        S = {'a': f'(가)는 (나)와 달리 {t}.', 'b': f'(나)는 (가)와 달리 {t}.', 'ab': f'(가)와 (나)는 모두 {t}.'}
        c = 'ab' if a and b else 'a' if a else 'b' if b else ''
        w = {'ab': '이는 (가)와 (나) 모두에 해당한다.', 'a': '이는 (가)에만 해당한다.', 'b': '이는 (나)에만 해당한다.', '': '이는 (가)와 (나) 어느 쪽에도 해당하지 않는다.'}[c]
        if c: rt.append((n, S[c], w))
        wr.append((n, [S[x] for x in S if x != c], w))
    pos = g.random() < .6
    if pos:
        n, s, w = g.choice(rt); oth = g.sample([x for x in wr if x[0] != n], 4)
        b = shuffle_choices(g, (s, w), [(g.choice(x[1]), x[2], '공통점·차이점 혼동') for x in oth])
    else:
        n, s, w = g.choice(wr); s = g.choice(s); oth = [x for x in rt if x[0] != n]
        if len(oth) < 4: raise Reject
        b = shuffle_choices(g, (s, w), [(x[1], x[2] + ' 따라서 옳은 설명이다.', '공통점·차이점 혼동') for x in g.sample(oth, 4)])
    return base('cmp', 3 + (g.random() < .25), f'(가)와 (나)를 비교하여 이해한 내용으로 {"가장 적절한" if pos else "적절하지 않은"} 것은?', b, type='관점 비교', key='“모두”와 “달리”를 나누어, 각 글에 해당하는지 ○×로 표시한다.', app='선택지의 서술을 (가)에 먼저 대 보고, 남은 것만 (나)에 대 본다.', sol=f'{CIRC[b["ans"]]} {w}', tip='두 글이 같은 물음에 어떻게 답하는지 표로 정리하면 빠르다.', v=f'{n}{"t" if pos else "f"}')


def q_case(g, pair, k, used=()):
    p = PS[pair[k]]; ci = g.choice([i for i in range(len(p['cs'])) if i not in used] or [0]); box, cs = p['cs'][ci]; n = g.randrange(5); pos = g.random() < .4
    sts = [St(f'{i}', tr(t), fa(t), w, '사례 적용 오류') for i, (t, w) in enumerate(cs)]
    b = tf5(g, sts, pos, sts[n])
    s = f'{CIRC[b["ans"]]} ' + ('' if pos else '바르게 고치면 “' + sts[n].t + '”이다. ') + sts[n].why
    tgt = LAB[k] + '를' if len(pair) > 1 else '윗글을'
    if not isinstance(used, tuple): used.add(ci)
    return base('case', p['lv'] + (g.random() < .45) - (g.random() < .15), f'{tgt} 바탕으로 〈보기〉를 이해한 내용으로 {"가장 적절한" if pos else "적절하지 않은"} 것은?', b, type='사례 적용', box=box, key='〈보기〉의 사례에서 글의 개념에 해당하는 부분을 먼저 짝짓는다.', app='개념의 조건을 하나씩 〈보기〉에 대어 보고, 하나라도 어긋나면 지운다.' if not re.search(r'[0-9]{2}', box) else '글에 나온 관계(비례·반비례·더하기·빼기)를 식으로 옮긴 뒤 〈보기〉의 수를 넣는다.', sol=s, tip='〈보기〉를 읽을 때 옆에 글의 용어를 바로 적어 둔다.', v=f'{p["id"]}{ci}{n}{"t" if pos else "f"}')


def q_infer(g, p):
    n = g.randrange(len(p['Q'])); q, rows = p['Q'][n]
    b = shuffle_choices(g, tuple(rows[0]), [tuple(r) for r in rows[1:]])
    return base('infer', p['lv'] - (g.random() < .3), q, b, type='추론', key='묻는 까닭이나 결과와 직접 이어지는 문장을 글에서 두 군데 이상 찾는다.', app='선택지를 “글의 내용 + 새로운 결론”으로 나누어, 앞부분이 글과 어긋나면 바로 지운다.', sol=f'{CIRC[b["ans"]]} {rows[0][1]}', tip='글에 나온 낱말이 많이 보이는 선택지일수록 방향이 뒤집히지 않았는지 살핀다.', v=f'{n}')


def q_word(g, use):
    k = g.randrange(5); pos = g.random() < .35
    ch, why, trap = [], [], []
    for i, s in enumerate(use):
        w0, w1, w2 = s[3]; good = (i == k) == pos
        ch.append(f'{MARK[i]}: {w1 if good else w2}')
        why.append(f'{MARK[i]} ‘{w0}’ 자리에 ‘{w1}’을 넣으면 뜻이 통하고, ‘{w2}’을 넣으면 뜻이 달라진다.'.replace(f'‘{w1}’을', f'‘{J(w1, "’을/’를")}').replace(f'‘{w2}’을', f'‘{J(w2, "’을/’를")}'))
        trap.append('' if i == k else '어휘의 문맥적 의미')
    b = dict(ch=ch, ans=k, why=why, trap=trap)
    return base('word', 1 + (g.random() < .35), f'문맥상 ⓐ~ⓔ와 바꿔 쓰기에 {"가장 적절한" if pos else "적절하지 않은"} 것은?', b, type='어휘', key='바꾼 말을 원래 문장에 넣어 앞뒤 뜻이 그대로인지 읽어 본다.', app='낱말의 사전 뜻보다 함께 쓰인 말(무엇을 / 무엇에)을 먼저 본다.', sol=f'{CIRC[k]} {why[k]}', tip='어휘 문제는 지문을 읽는 도중에 바로 풀면 시간을 아낄 수 있다.', v='|'.join(s[3][0] for s in use) + str(k))


GRADE = [0]
# 학년별 (주제 통합 지문의 평균 난도 범위, 단독 심화 지문의 비율, 단독 지문의 난도)
LVG = {0: ((1, 9), .5, (1, 9)), 1: ((1, 3.4), .4, (1, 4)), 2: ((2.4, 4), .55, (1, 5)), 3: ((3, 9), .72, (4, 5))}
USE = Counter()


def least(g, xs, tag):
    """덜 쓴 지문부터 고르게 돌려 쓴다."""
    m = min(USE[(GRADE[0], tag, x)] for x in xs); x = g.choice([x for x in xs if USE[(GRADE[0], tag, x)] == m]); USE[(GRADE[0], tag, x)] += 1
    return x


def finish(g, qs, pair, pas):
    pid = '+'.join(sorted(pair)); grp = f'kr{g.randrange(10**9):09d}'
    for q in qs:
        v = q.pop('v'); q.update(pas=pas, area='독서', unit=PS[pair[0]]['field'], topic=' / '.join(PS[i]['title'] for i in pair), grp=grp, fam=f'kr_{pid}_{q["tpl"][2:]}_{v}', dk=pid, src_id=pid)
    return qs


def pair_set(g):
    (lo, hi), _, _ = LVG[GRADE[0]]
    pair = least(g, [p for p in PAIRS if lo <= (PS[p[0]]['lv'] + PS[p[1]]['lv']) / 2 <= hi], 'p'); pair = pair if g.random() < .5 else pair[::-1]
    pas, use = textof(g, pair, True); used = set()
    n = g.choice([4, 5, 5]); k = g.randrange(2)
    qs = [q_fact(g, pair, k, used), q_cmp(g, pair), q_case(g, pair, 1 - k), q_word(g, use)]
    if n == 5: qs.insert(0, q_form(g, pair)) if g.random() < .45 else qs.insert(1, q_fact(g, pair, g.choice([1 - k, 2]), used)) if g.random() < .6 else qs.insert(3, q_case(g, pair, k))
    return finish(g, qs, pair, pas)


def deep_set(g):
    _, _, (lo, hi) = LVG[GRADE[0]]
    i = least(g, [k for k, p in DP.items() if lo <= p['lv'] <= hi], 'd'); p = DP[i]
    pas, use = textof(g, (i,), True); used, uc = set(), set()
    qs = [q_fact(g, (i,), 0, used), q_infer(g, p), q_case(g, (i,), 0, uc), q_word(g, use)]
    if len(p['cs']) > 1: qs.insert(3, q_case(g, (i,), 0, uc))
    if len(qs) < 5 or g.random() < .5: qs.insert(1, q_fact(g, (i,), 0, used))
    return finish(g, qs, (i,), pas)


def read_set(g):
    return deep_set(g) if g.random() < LVG[GRADE[0]][1] else pair_set(g)


GEN.append((read_set, 1, '독서'))
