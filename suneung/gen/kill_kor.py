"""킬러 국어 265문항: 독서 120(새 긴 지문 12편), 문학 65(작품 묶음 13개), 언어 80(여러 조건을 한꺼번에 따지는 문법).
지문·진술·까닭은 kor_kill1~4.txt(독서), kor_kill5~6.txt(문학)에 손으로 적어 두고, 여기서는 문항 꼴과 단계별 해설을 만든다."""
import re, os, glob, collections
from core import check, bogi4, CIRC
from killlib import cases, ka
import kor_lit as KL
from kill_kor_lang import lang

HERE = os.path.dirname(os.path.abspath(__file__)); N = 265
UL = ['동시 배당', '이시 배당', '승자의 저주', '투표의 역설', '보어 효과', '그 결과 헤모글로빈의 절반을 잃은 중독 환자는 헤모글로빈의 절반을 잃은 빈혈 환자보다 훨씬 위험하다', '핵생성', '지구의 하루와 달의 한 달이 같아져', '에일리어싱', '틀의 수를 늘렸는데 부재가 오히려 늘어나는 일',
      '피타고라스 콤마', '우리가 정말로 염려하는 것은 동일성이 아니라 심리적 이어짐이다', '마음이 곧 이', '처음 한 번만 많은 양을 먹여 정상 상태의 농도에 바로 이르게 하고, 그다음부터는 제거되는 만큼만 채워 주는 방법']
LURE = ['두 상황 바꿔치기', '두 개념 바꿔치기', '예외 놓침', '한도 놓침', '서술자와 작가 혼동', '한쪽만 맞음', '공통점·차이점 혼동', '한 단계 빠뜨림', '순서 혼동', '비례 관계 오해', '대상 혼동', '조건 바꿔치기', '조건 놓침', '반대로 읽기', '관점 오해', '시구의 의미 오해', '화자의 태도 왜곡', '인물의 태도 왜곡', '인과 추론 오류']
cut = lambda t: [x.strip() for x in t.split(' || ')]


def load():
    P = []; p = c = q = None
    for f in sorted(glob.glob(os.path.join(HERE, 'kor_kill*.txt'))):
        for no, ln in enumerate(open(f, encoding='utf-8'), 1):
            ln = ln.rstrip('\n')
            if not ln.strip(): continue
            if ln[0] == '@':
                a = ln[1:].split('|'); lit = a[0].startswith('l_'); p = dict(id=a[0], lit=lit, S=[], C=[], T=[], F=[], Q=[]); P.append(p)
                if lit: p['w'] = a[1].split(',')
                else: p['unit'], p['topic'] = a[1:3]
                continue
            m = re.match(r'(\w): (.*)', ln); assert m, (f, no, ln[:50]); k, v = m[1], m[2]; x = cut(v)
            if k == 'p': p['S'].append(x); assert len(x) == 2, (f, no)
            elif k == 'D': p['D'] = v
            elif k in 'TF': p[k].append(x); assert len(x) == (3 if k == 'T' else 4) - p['lit'], (f, no, len(x))
            elif k == 'C': c = dict(box=x[0], note=x[1].split(' / '), t=[], f=[]); p['C'].append(c); assert len(x) == 2, (f, no)
            elif k in 'tf': c[k].append(x); assert len(x) == (2 if k == 't' else 3), (f, no, len(x))
            elif k == 'Q': a, b = v.split('|'); q = dict(type=a, q=b, w=[], b='', h=''); p['Q'].append(q)
            elif k in 'hb': q[k] = v
            elif k == 'r': q['r'] = x; assert len(x) == 2, (f, no)
            elif k == 'w': q['w'].append(x); assert len(x) == 3, (f, no)
            else: raise SystemExit(f'모르는 줄 {f}:{no}')
    return P


def lint(P):
    for p in P:
        i = p['id']; assert p.get('D') and len(p['T']) >= 5 and len(p['F']) >= 5, i
        assert len(p['C']) == (1 if p['lit'] else 2) and len(p['Q']) == (1 if p['lit'] else 3), (i, len(p['C']), len(p['Q']))
        for c in p['C']: assert len(c['t']) == 5 and len(c['f']) == 5 and len(c['note']) >= 2, (i, len(c['t']), len(c['f']))
        for q in p['Q']: assert len(q['w']) == 4 and q['h'], (i, q['q'])
        if not p['lit']:
            n = sum(len(a) for a, _ in p['S']); assert len(p['S']) == 5 and 1150 <= n <= 1900, (i, len(p['S']), n)
            for x in p['T'] + p['F']: assert all(1 <= int(t) <= 5 for t in x[1].split(',')), (i, x[0])


def ul(t):
    for w in UL: t = re.sub(r'([㉠㉡])' + re.escape(w), lambda m: f'<u>{m[0]}</u>', t)
    assert not re.search(r'(?<!<u>)[㉠㉡]', t), t[:80]; return t


SENT = re.compile(r'(?<=[.?])\s+(?=[^\s])')
bg = lambda t: {t[i:i + 2] for i in range(len(t) - 1) if ' ' not in t[i:i + 2]}


class Mk:
    CNT = collections.Counter()
    def __init__(self, p, rng):
        self.p, self.r, self.sp = p, rng, {}
        if p['lit']:
            W = [KL.ALL[k] for k in p['w']]; two = len(W) > 1; self.W = W
            self.pas = '\n\n'.join((f'({"가나"[i]})\n' if two else '') + w['T'] + f'\n― {w["title"]}' for i, w in enumerate(W)); sh = [KL.short(w) for w in W]
            self.rd = [[(f'({"가나"[i]}) ' if two else '') + sh[i], w['B'].replace('\n', ' ')] for i, w in enumerate(W)]
            self.meta = dict(area='문학', part='문학', unit=W[0]['kind'] if len({w['kind'] for w in W}) == 1 else ' · '.join(sorted({w['kind'] for w in W})), topic=' / '.join(sh), cr='저작권 보호 기간이 끝난 작품', ach='[12문학01-03]')
        else:
            self.pas = '\n'.join(ul(a) for a, _ in p['S']); self.rd = [[f'{i}문단', b] for i, (_, b) in enumerate(p['S'], 1)]
            self.meta = dict(area='독서', part='독서', unit=p['unit'], topic=p['topic'], ach='[12독작01-02]')

    def mix(self, rows):  # rows[0]이 정답. 정답 번호가 한쪽으로 몰리지 않게 자리를 고른다
        o = rows[1:]; self.r.shuffle(o); s = list(range(5)); self.r.shuffle(s); a = min(s, key=lambda x: self.CNT[x]); self.CNT[a] += 1; o.insert(a, rows[0]); return o, a

    RK = collections.Counter()
    def split(self, T, F):  # 정답 하나가 늘 가장 긴 선택지가 되지 않게, 정답으로 쓸 진술 둘(맞는 것·틀린 것)을 길이 차례가 고르게 퍼지도록 고른다
        n = lambda x: len(x[0]); best = None
        for i in range(len(T)):
            for j in range(len(F)):
                fs = [x for k, x in enumerate(F) if k != j][:4]; ts = [x for k, x in enumerate(T) if k != i][:4]; a = sum(n(x) > n(T[i]) for x in fs); b = sum(n(x) > n(F[j]) for x in ts); c = (self.RK['p', a] + self.RK['n', b], self.r.random())
                if best is None or c < best[0]: best = (c, a, b, T[i], fs, F[j], ts)
        _, a, b, *z = best; self.RK['p', a] += 1; self.RK['n', b] += 1; return z

    def memo(self, k, T, F):
        if k not in self.sp: self.sp[k] = self.split(T, F)
        return self.sp[k]

    def quote(self, n, s):  # 근거 문단에서 진술과 가장 많이 겹치는 문장을 찾아 보여 준다
        out = []
        for i in n.split(','):
            i = int(i); S = SENT.split(re.sub(r'[㉠㉡]', '', self.p['S'][i - 1][0])); b = bg(s); out.append((i, max(S, key=lambda x: len(b & bg(x)) / (len(bg(x)) + 12) ** .5)))
        return ' / '.join(f'{i}문단 “{t}”' for i, t in out)

    def item(self, kind, ty, q, o, a, st, key, app, tip, sec, hd2, **x):
        return dict(self.meta, s='kor', tpl=f'k_kor_{"lit" if self.p["lit"] else "read"}_{kind}', fam=f'k_{self.p["id"]}_{kind}', type=ty, pt=3, lv=5, kl=1, sec=sec, form='객관식', q=q, pas=self.pas, ch=[r[0] for r in o], ans=a, why=[r[1] for r in o], trap=['' if i == a else r[2] for i, r in enumerate(o)],
                    sol=f'{CIRC[a]} {o[a][1]}', key=key, app=app, tip=tip, hd=f"{self.p['D']} {hd2}", st=st, rd=self.rd, grp='k_' + self.p['id'], src_id='k_' + self.p['id'], **x)

    @staticmethod
    def lure(o, a, pos):
        w = [(i, r) for i, r in enumerate(o) if i != a]
        if pos: i, r = min(w, key=lambda x: (LURE.index(x[1][2]) if x[1][2] in LURE else 99, -len(x[1][1]))); return ['가장 끌리기 쉬운 오답', f'{CIRC[i]} “{r[0]}”<br>{r[1]}<br>이 오답에 걸렸다면 ‘{r[2]}’에 해당한다.']
        i, r = max(w, key=lambda x: len(x[1][1])); return ['맞는 말인데 틀린 것으로 보기 쉬운 선택지', f'{CIRC[i]} “{r[0]}”<br>{r[1]}<br>익숙하지 않은 말로 바꾸어 놓아 틀려 보이지만 근거가 분명하다.']

    def fact(self, pos):
        p = self.p; L = p['lit']; y = lambda x: (x[0], x[-1], '맞는 설명을 틀렸다고 판단', x[1]); n = lambda x: (x[0], x[-2], x[-1], x[1])
        tr, fs, fr, ts = self.memo('fact', p['T'], p['F']); rows = ([y(tr)] + [n(x) for x in fs]) if pos else ([n(fr)] + [y(x) for x in ts]); o, a = self.mix(rows)
        if L: q = f'{"(가)와 (나)" if len(self.W) > 1 else "윗글"}에 대한 {"설명" if len(self.W) > 1 else "이해"}으로 {"가장 적절한" if pos else "적절하지 않은"} 것은?'.replace('이해으로', '이해로'); q = q
        else: q = f'윗글의 내용과 {"일치하는" if pos else "일치하지 않는"} 것은?'
        why = [r[1] if L else f'{r[3].replace(",", "·")}문단을 보자. {r[1]}' for r in o]; o = [(r[0], w, r[2], r[3]) for r, w in zip(o, why)]
        ev = None if L else ['선택지마다 근거 문장 찾기', cases([f'{CIRC[i]} {self.quote(r[3], r[0] + r[1])}' for i, r in enumerate(o)])]
        st = [['무엇을 묻는지 정하기', ('맞는 것 하나를 고르는 문제이다. 네 개는 글에 나온 낱말을 쓰면서 관계를 뒤집거나 대상을 바꾸어 놓았다.' if pos else '틀린 것 하나를 고르는 문제이다. 네 개는 글의 내용을 다른 말로 바꾼 것이므로, 낱말이 낯설다는 이유로 고르면 안 된다.') + (' 구절이 나오면 반드시 앞뒤 행이나 문장을 함께 읽는다.' if L else ' 선택지를 읽을 때마다 몇 문단의 이야기인지 먼저 적는다.')], *([ev] if ev else []),
              ['정답 확인하기', f'{CIRC[a]} “{o[a][0]}”<br>{o[a][1]}<br>따라서 {"글과 맞는 것은 이것뿐이다" if pos else "글과 어긋나는 것은 이것이다"}.'], self.lure(o, a, pos)]
        ty = ('작품 비교' if len(self.W) > 1 else '내용 이해') if L else '내용 이해'
        return self.item('fact' + '+-'[not pos], ty, q, o, a, st, '선택지의 낱말이 아니라 낱말 사이의 관계(누가, 무엇을, 언제)를 글과 맞추어 본다.', '선택지마다 근거가 있는 자리를 찾아 ○·×를 적고, 근거를 대지 못한 것만 다시 읽는다.', '맞는 낱말로 틀린 관계를 만든 선택지가 가장 많다. 주어와 서술어를 짝지어 확인하자.', 130 if L else 140, '선택지 다섯 개가 모두 글에 나온 말로 되어 있어, 관계까지 확인해야 갈린다.')

    def case(self, k, pos):
        p = self.p; L = p['lit']; c = p['C'][k]; y = lambda x: (x[0], x[1], '맞는 설명을 틀렸다고 판단'); n = lambda x: tuple(x); tr, fs, fr, ts = self.memo(k, c['t'], c['f']); rows = ([y(tr)] + [n(x) for x in fs]) if pos else ([n(fr)] + [y(x) for x in ts]); o, a = self.mix(rows)
        tg = ('(가)와 (나)를' if len(self.W) > 1 else '윗글을') if L else ''; q = f'〈보기〉를 {"참고하여 " + tg + " 감상한" if L else "윗글에 적용하여 이해한"} 내용으로 {"가장 적절한" if pos else "적절하지 않은"} 것은?' if L else f'윗글을 바탕으로 〈보기〉를 이해한 내용으로 {"가장 적절한" if pos else "적절하지 않은"} 것은?'
        st = [['〈보기〉를 표로 정리하기' if not L else '〈보기〉에서 잣대 뽑기', ('〈보기〉의 인물과 수를 글의 개념에 하나씩 짝지으면 아래와 같다. 선택지를 읽기 전에 여기까지 끝내 두어야 한다.' if not L else '〈보기〉는 작품을 읽는 잣대이다. 잣대의 말과 작품의 구절을 이렇게 짝지을 수 있다.') + cases(c['note'])],
              ['정답 확인하기', f'{CIRC[a]} “{o[a][0]}”<br>{o[a][1]}'], self.lure(o, a, pos)]
        return self.item(f'case{k}' + '+-'[not pos], '외적 준거에 따른 감상' if L else '사례 적용', q, o, a, st, '〈보기〉의 말과 작품의 구절이 서로 맞는지, 구절의 뜻 자체가 맞는지 두 번 확인한다.' if L else '〈보기〉의 대상을 글의 개념에 먼저 짝지은 뒤에 선택지를 읽는다.',
                         '선택지를 ‘구절’과 ‘해석’으로 끊어, 해석이 〈보기〉의 어느 말에 기대고 있는지 적는다.' if L else '계산이나 짝짓기가 필요한 문항은 선택지마다 새로 셈하지 말고 표 하나를 만들어 모두 답한다.', '〈보기〉에 나온 말을 썼다고 맞는 감상은 아니다. 작품의 상황과 맞아야 한다.' if L else '조건이 하나라도 다르면 결론이 뒤집힌다. 〈보기〉의 단서 조항(단, …)을 꼭 읽자.', 150 if L else 180, '〈보기〉의 잣대를 작품의 구절마다 다시 대어 보아야 한다.' if L else '글의 원리를 새로운 상황에 옮겨 스스로 결론을 만들어야 한다.', box=c['box'])

    def multi(self, k):
        c = self.p['C'][k]; y = lambda x: (x[0], True, x[1], '맞는 설명을 틀렸다고 판단'); n = lambda x: (x[0], False, x[1], x[2]); R = [y(x) for x in self.r.sample(c['t'], 2)] + [n(x) for x in self.r.sample(c['f'], 2)]
        for _ in range(60):
            b = bogi4(self.r, R)
            if self.CNT[b['ans']] <= min(self.CNT[i] for i in range(5)) + 1: break
        self.CNT[b['ans']] += 1; o = [(x, w, t) for x, w, t in zip(b['ch'], b['why'], b['trap'])]; a = b['ans']; J = {r[0]: r for r in R}
        L = [(s.split('. ', 1)[0], J[s.split('. ', 1)[1]]) for s in b['box']]
        st = [['〈보기〉를 표로 정리하기', '〈보기〉의 대상과 수를 글의 개념에 하나씩 짝지으면 아래와 같다.' + cases(c['note'])], ['ㄱ~ㄹ을 하나씩 가리기', cases([f'{z} {"○" if r[1] else "×"} {r[2]}' for z, r in L])], ['정답 확인하기', f'옳은 것은 {o[a][0]}이다. 하나라도 틀린 것이 들어간 선택지는 바로 지운다. 확실한 것 하나를 먼저 정하면 남는 선택지가 두셋으로 준다.']]
        return self.item(f'multi{k}', '사례 적용', '윗글을 바탕으로 〈보기〉의 상황을 이해할 때, 옳은 것만을 고른 것은?', o, a, st, '확실히 판단할 수 있는 것부터 정하고, 그것이 없는 선택지를 지운다.', 'ㄱ~ㄹ을 차례대로 풀지 말고 계산이 필요 없는 것부터 가린다.', '두 개를 확실히 정하면 답이 나온다. 네 개를 모두 풀었는지로 불안해하지 말자.', 180, '네 진술을 모두 스스로 판정해야 해서 하나만 흔들려도 답이 바뀐다.', box=c['box'] + '<br><br>' + '<br>'.join(b['box']))

    def ques(self, k):
        z = self.p['Q'][k]; L = self.p['lit']; o, a = self.mix([(z['r'][0], z['r'][1], '')] + [tuple(x) for x in z['w']]); neg = '적절하지 않은' in z['q']; ty = {'추론': '추론', '관점': '관점 비교'}.get(z['type'], z['type'])
        q = z['q'] if not L else ('' if len(self.W) > 1 else '윗글에서 ' if not z['q'].startswith('이 글') else '') + z['q']
        st = [['문제의 열쇠 찾기', z['h']], ['정답 확인하기', f'{CIRC[a]} “{o[a][0]}”<br>{o[a][1]}'], self.lure(o, a, not neg)]
        x = dict(box=z['b']) if z['b'] else {}
        return self.item(f'q{k}', ty, q, o, a, st, '글에 바로 적혀 있지 않은 결론은, 적혀 있는 두 문장을 이어서 만든다.' if not L else '한 구절의 뜻은 작품 전체의 상황 안에서 정해진다.', '물음에 나온 말의 앞뒤 문장에 밑줄을 긋고, 까닭과 결과를 화살표로 이어 본다.' if not L else '구절 앞뒤에서 상황이 어떻게 바뀌는지 적은 다음 선택지를 읽는다.', '그럴듯하지만 글에 없는 까닭을 댄 선택지를 조심하자. 근거 문장을 짚을 수 없으면 답이 아니다.', 150 if not L else 130, '답이 글에 그대로 적혀 있지 않아 두 곳의 내용을 이어야 한다.' if not L else '한쪽 뜻만 살린 풀이가 모두 그럴듯하게 들린다.', **x)


def bank(rng):
    P = load(); lint(P); out = []; Mk.CNT.clear(); Mk.RK.clear(); rd = [p for p in P if not p['lit']]; lt = [p for p in P if p['lit']]
    for i, p in enumerate(rd):  # 한 지문 10문항: 고1 3, 고2 3, 고3 4 — 같은 학년 안에서는 진술이 겹치지 않는다
        m = Mk(p, rng); x, y = (0, 1) if i % 2 else (1, 0)
        sets = {1: [m.case(x, True), m.fact(i % 2 == 0), m.ques(0)], 2: [m.case(x, False), m.fact(i % 2 == 1), m.ques(1)], 3: [m.case(y, True), m.case(y, False), m.ques(2), m.multi(x)]}
        for g, L in sets.items():
            for it in L: it['g'] = g; out.append(it)
    Q = {1: 79 - 36, 2: 80 - 36, 3: 106 - 48}; L = []
    for i, p in enumerate(lt):
        m = Mk(p, rng); five = [m.case(0, True), m.case(0, False), m.ques(0), m.fact(True), m.fact(False)]
        for g, it in zip([(3, 1, 2, 3, 1), (2, 3, 1, 2, 3), (1, 2, 3, 3, 2), (3, 1, 3, 1, 2)][i % 4], five): it['g'] = g; L.append(it)
    c = collections.Counter(it['g'] for it in L); need = {g: Q[g] - c[g] for g in Q}; assert sum(need.values()) == N - len(out) - len(L) == 80, need
    out += L + lang(rng, need, Mk.CNT)
    for it in out: e = check(it) or ka(it); assert not e, (e, it['fam'], it['q'])
    return out


KS = []
if __name__ == '__main__': P = load(); lint(P); print(len(P), [(p['id'], sum(len(a) for a, _ in p['S'])) for p in P if not p['lit']])
