"""킬러 영어 265문항: 새로 쓴 추상 지문(eng_kill*.txt)마다 빈칸·함축·제목·요약·순서·삽입·무관·어휘를 낸다.
지문마다 문장별 우리말 해석(rd)과 낱말(vo)을 붙이고, 선택지마다 해석과 까닭을 따로 적는다."""
import re, glob, os, random, collections
from core import check
from killlib import cases, ka
HERE = os.path.dirname(os.path.abspath(__file__)); N = 265; NOFLIP = {'helping', 'poorer', 'place', 'stranger', 'contest', 'resemble', 'before', 'him', 'read', 'change', 'front', 'others', 'exactly_', 'suitcase', 'answers', 'begin', 'room', 'hidden', 'point', 'consistent', 'checked', 'thought', 'narrow', 'long', 'word', 'spoken', 'second', 'jobs', 'control', 'deny', 'fallen', 'river', 'enough', 'carry', 'played', 'measured', 'struggle'}
CI = '①②③④⑤'; MK = re.compile(r'\[([^\[\]|]+)\|([^\[\]|]+)\|([^\[\]]+)\]'); SL = re.compile(r'\{(\w):([^{}]+)\}')
TOPIC = {'언어·표현': '언어·의사소통', '경제·경영': '경제·소비', '사회·문화': '사회', '과학 철학': '과학', '법·제도': '사회', '심리·기억': '심리·행동', '예술·음악': '철학·윤리', '경제·사회': '경제·소비', '철학·지식': '철학·윤리', '역사·인식': '사회', '언어·번역': '언어·의사소통', '기술·인간': '기술·매체', '생물·진화': '과학', '창작·제약': '심리·행동', '경제·심리': '경제·소비', '정치·토론': '사회', '철학·정체성': '철학·윤리', '정보·사회': '기술·매체', '통계·인간': '과학', '공간·설계': '사회', '예측·사회': '사회', '윤리·판단': '철학·윤리', '생활·기술': '기술·매체', '놀이·규칙': '철학·윤리'}
HARD = {'빈칸 추론': '빈칸은 글쓴이의 핵심 주장을 추상적인 말로 바꾼 자리라, 지문에 나온 낱말을 그대로 옮긴 선택지가 오히려 오답이다.', '함축 의미 추론': '비유를 글자 그대로 읽게 만드는 선택지가 섞여 있다.', '글의 제목': '예로 든 소재를 앞세운 제목과 글쓴이의 주장을 담은 제목을 가려야 한다.', '요약문 완성': '(A)와 (B)가 모두 맞아야 하므로 한쪽만 맞는 선택지에 끌리기 쉽다.',
        '글의 순서': '세 단락이 모두 그럴듯하게 이어져 보여, 지시어와 연결어가 무엇을 받는지까지 따져야 한다.', '문장 삽입': '앞뒤가 그런대로 이어져 보이는 자리가 많아, 주어진 문장이 받을 말이 어디서 끝나는지 정확히 찾아야 한다.', '무관한 문장': '무관한 문장이 바로 앞의 낱말을 그대로 되풀이해 이어지는 것처럼 보인다.', '어휘': '밑줄 낱말을 반대말로 바꾸어도 그 문장만 보면 말이 되어서, 앞뒤 문장의 논리까지 보아야 한다.'}
KEY = {'빈칸 추론': ('빈칸 문장의 앞뒤에서 같은 뜻을 다른 말로 한 문장을 찾는다.', '빈칸을 우리말로 먼저 채워 본 다음 선택지를 읽는다.', '빈칸에 넣은 말이 글의 예에 모두 들어맞는지 하나씩 대 보자.'), '함축 의미 추론': ('비유의 낱말마다 글에서 가리키는 것을 하나씩 짝짓는다.', '밑줄 바로 앞 문장에서 비유가 대신하는 말을 찾아 적는다.', '비유를 글자 그대로 옮긴 선택지는 먼저 지우자.'), '글의 제목': ('글쓴이의 주장 한 문장과 같은 말을 하는 제목을 고른다.', '연결어(But, Yet, however) 뒤의 문장에 밑줄을 긋고 제목과 맞추어 본다.', '예로 든 소재만 나오는 제목, 방향이 반대인 제목부터 지우자.'), '요약문 완성': ('요약문은 글의 주장을 원인과 결과로 줄인 것이다.', '(A)와 (B)를 따로 떼어 하나씩 맞는지 확인한다.', '한쪽이라도 글과 어긋나면 그 선택지는 바로 지운다.'),
       '글의 순서': ('단락 첫머리의 지시어·연결어가 받을 말이 바로 앞 단락 끝에 있어야 한다.', '단락마다 첫 문장의 단서와 마지막 문장의 화제를 적어 짝을 맞춘다.', '순서를 정했으면 이어 붙인 자리 세 곳만 다시 읽어 확인하자.'), '문장 삽입': ('주어진 문장의 지시어가 받을 말이 바로 앞에 있어야 하고, 뒤 문장은 주어진 문장을 받아야 한다.', '주어진 문장에서 지시어와 연결어에 동그라미를 치고 앞에 나올 내용을 짐작한다.', '넣은 자리의 앞 문장과 뒤 문장을 이어 읽어 두 번 확인하자.'), '무관한 문장': ('글의 화제가 같아도 글쓴이가 하려는 말에 보탬이 되지 않으면 무관한 문장이다.', '문장마다 “이 문장이 무엇을 증명하는가”를 한 낱말로 적는다.', '낱말이 겹친다고 이어지는 것이 아니다. 그 문장을 빼고 앞뒤를 이어 읽어 보자.'), '어휘': ('밑줄 낱말을 반대말로 바꾸어 글의 논리와 견준다.', '밑줄마다 그 낱말의 근거가 되는 앞뒤 문장을 하나씩 찾는다.', '문장 하나만 보지 말고 앞 문장과의 관계(원인·대조·예)를 확인하자.')}
UNIT = {'빈칸 추론': '논리적 관계 파악', '함축 의미 추론': '맥락 파악', '글의 제목': '중심 내용 파악', '요약문 완성': '간접 쓰기', '글의 순서': '간접 쓰기', '문장 삽입': '간접 쓰기', '무관한 문장': '간접 쓰기', '어휘': '어휘와 어법'}


def clean(t): return SL.sub(r'\2', MK.sub(r'\1', t))
def cut(t): return [x.strip() for x in t.split(' || ')]


def load():
    P = []; p = o = None
    for f in sorted(glob.glob(os.path.join(HERE, 'eng_kill*.txt'))):
        for ln in open(f, encoding='utf-8'):
            ln = ln.rstrip('\n')
            if not ln.strip(): continue
            if ln[0] == '@': a, b = ln[1:].split('|'); p = dict(id=a, topic=TOPIC.get(b, b), S=[], B=[], R=None, I=[]); P.append(p); continue
            if ln.startswith('- '): o.append(cut(ln[2:])); continue
            k, v = ln.split(': ', 1); v = v.strip()
            if k == 's': a, b = cut(v); p['S'].append((a, b))
            elif k == 'W': p['W'] = [x.split('=', 1) for x in v.split('; ')]
            elif k in 'KFD': p[k] = v
            elif k in ('B1', 'B2'): o = []; g, n, w = [x.strip() for x in v.split(' | ')]; p['B'].append(dict(k=k[1], ko=g, ev=[int(x) for x in n.split(',')], w=w, o=o))
            elif k in 'UH': o = [cut(v)]; p[k] = o
            elif k == 'M': o = []; a, b, c, d = cut(v); p['M'] = dict(en=a, ko=b, ans=c.split('/'), w=d, o=o)
            elif k == 'R': x = v.split(' | '); p['R'] = ([int(n) for n in x[0].split(',')], x[1:])
            elif k == 'I': n, w = v.split(' | '); p['I'].append((int(n), w))
            elif k == 'X': n, r = v.split(' | ', 1); p['X'] = (int(n), *cut(r))
            else: raise SystemExit('모르는 줄 ' + ln[:60])
    return P


def lint(P):
    for p in P:
        i = p['id']; n = len(p['S']); T = ' '.join(a for a, _ in p['S'])
        for k in 'WKFDUHMRX': assert p.get(k), (i, k)
        assert len(p['I']) >= 2 and p['B'] and 8 <= n <= 12, (i, n); m = MK.findall(T); assert len(m) >= 5, (i, 'V', len(m))
        assert len({a for a, _, _ in m}) == len(m), (i, 'V 겹침'); assert sum(a not in NOFLIP for a, _, _ in m) >= 2, (i, 'flip')
        for b in p['B']: assert len(b['o']) == 4 and all(len(x) == 3 for x in b['o']) and f"{{{b['k']}:" in T and all(1 <= e <= n for e in b['ev']), (i, 'B', b['k'])
        for k in 'UH': assert len(p[k]) == 5 and all(len(x) == 3 for x in p[k]), (i, k, [len(x) for x in p[k]])
        assert '{u:' in T, (i, 'u'); M = p['M']; assert len(M['o']) == 4 and all(len(x) == 2 and len(x[0].split('/')) == 2 for x in M['o']) and '(A)' in M['en'] and '(B)' in M['en'] and '(A)' in M['ko'], (i, 'M')
        c, w = p['R']; assert len(c) == 3 and len(w) == 3 and 0 < c[0] < c[1] < c[2] < n, (i, 'R', c); assert all(2 <= x[0] < n for x in p['I']), (i, 'I'); assert 2 <= p['X'][0] < n, (i, 'X')
        w = len(clean(T).split()); assert 120 <= w <= 215, (i, '낱말 수', w)
        for a, b in p['W']: assert a and b


def josa(w, a, b): c = ord(w[-1]); return w + (a if 0xAC00 <= c <= 0xD7A3 and (c - 0xAC00) % 28 else b)


class Mk:
    def __init__(self, p, rng): self.p, self.r = p, rng; self.E = [clean(a) for a, _ in p['S']]; self.Ko = [b for _, b in p['S']]; self.base = [['글의 뼈대 잡기', f"{p['K']}" + cases(p['F'].split(' → '))]]
    def item(self, ty, no, v, q, ans, sol, why, trap, st, ch, **x):
        k = KEY[ty]; p = self.p
        return dict(s='eng', tpl='k_eng_' + UNIT[ty][0] + ty.replace(' ', ''), fam=f"k_{ty.replace(' ', '')}_{p['id']}_{v}", area='독해', unit=UNIT[ty], type=ty, pt=3, lv=5, kl=1, sec=150, form='객관식', q=q, ch=ch, ans=ans, why=why, trap=trap, sol=sol, key=k[0], app=k[1], tip=k[2], hd=f"{p['D']} {HARD[ty]}", st=self.base + st, rd=x.pop('rd', None) or [[a, b] for a, b in zip(self.E, self.Ko)], vo=p['W'], no=no, topic=p['topic'], src_id='k_' + p['id'], part='독해', **x)
    CNT = collections.Counter()
    def pick(self, ops, f):
        self.r.shuffle(ops); s = min(ops, key=lambda x: self.CNT[f(x)]); self.CNT[f(s)] += 1; return s
    def ev(self, ns): return cases([f'{n}번 문장: “{self.E[n - 1]}”<br>→ {self.Ko[n - 1]}' for n in ns])
    def mix(self, right, wrong):
        o = list(wrong); self.r.shuffle(o); a = self.pick(list(range(5)), lambda x: x); o.insert(a, right); return o, a
    @staticmethod
    def tg(w): return '반대 진술' if re.search('반대이다|정반대|반박|반대와|부정한다|비판', w) else '같은 낱말 함정' if re.search('글자 그대로|읽었다|읽은 오답|떠올', w) else '언급 없음'
    def lure(self, w, name=lambda x: f'“{x[0]}”({x[1]})', why=lambda x: x[2]):
        b = next((x for x in w if self.tg(why(x)) == '반대 진술'), None) or next((x for x in w if self.tg(why(x)) == '같은 낱말 함정'), w[0])
        return ['가장 끌리기 쉬운 오답 살피기', f'{name(b)}<br>{why(b)}']
    def five(self, o, ans):
        why = [f'“{en}” ({ko})<br>{w}' for en, ko, w in o]; return why, ['' if i == ans else self.tg(x[2]) for i, x in enumerate(o)]
    def blank(self, b):
        k = b['k']; right = re.search(r'\{%s:([^{}]+)\}' % k, ' '.join(a for a, _ in self.p['S'])).group(1); R = [right, b['ko'], b['w']]; o, a = self.mix(R, b['o']); why, tr = self.five(o, a); at = next(i for i, (e, _) in enumerate(self.p['S']) if f'{{{k}:' in e)
        T = ' '.join(clean(re.sub(r'\{%s:[^{}]+\}' % k, '<span class="bl"></span>', e)) for e, _ in self.p['S'])
        return self.item('빈칸 추론', 31 + self.r.randrange(4), 'b' + k, '다음 빈칸에 들어갈 말로 가장 적절한 것은?', a, f'빈칸에 들어갈 말은 “{right}”({b["ko"]})이다. {b["w"]}', why, tr,
                         [['빈칸 문장 읽기', f'빈칸은 {at + 1}번 문장에 있다. 우리말로 옮기면 “{self.Ko[at]}”이다. 이 가운데 ‘{b["ko"]}’에 해당하는 말이 비어 있다.'], ['근거 문장 찾기', self.ev(b['ev']) + b['w']], self.lure(b['o'])], [x[0] for x in o], pas=T)
    def imply(self):
        ph = re.search(r'\{u:([^{}]+)\}', ' '.join(a for a, _ in self.p['S'])).group(1); o, a = self.mix(self.p['U'][0], self.p['U'][1:]); why, tr = self.five(o, a); at = next(i for i, (e, _) in enumerate(self.p['S']) if '{u:' in e); R = self.p['U'][0]
        T = ' '.join(clean(re.sub(r'\{u:([^{}]+)\}', r'<u>\1</u>', e)) for e, _ in self.p['S'])
        return self.item('함축 의미 추론', 21, 'u', '밑줄 친 부분이 다음 글에서 의미하는 바로 가장 적절한 것은?', a, f'밑줄 친 부분은 “{R[0]}”({R[1]})라는 뜻이다. {R[2]}', why, tr,
                         [['밑줄 문장 옮기기', self.ev([at + 1])], ['비유 풀기', R[2]], self.lure(self.p['U'][1:])], [x[0] for x in o], pas=T)
    def title(self):
        o, a = self.mix(self.p['H'][0], self.p['H'][1:]); why, tr = self.five(o, a); R = self.p['H'][0]
        return self.item('글의 제목', 24, 'h', '다음 글의 제목으로 가장 적절한 것은?', a, f'제목은 “{R[0]}”({R[1]})가 알맞다. {R[2]}', why, tr, [['주장과 제목 맞추어 보기', f'글쓴이의 주장: {self.p["K"]}<br>제목: {R[0]} ({R[1]})<br>{R[2]}'], self.lure(self.p['H'][1:])], [x[0] for x in o], pas=' '.join(self.E))
    def summary(self):
        M = self.p['M']; o, a = self.mix(['/'.join(M['ans']), M['w']], M['o']); j = lambda s: ' …… '.join(s.split('/')); full = M['en'].replace('(A)', f"<b>{M['ans'][0]}</b>").replace('(B)', f"<b>{M['ans'][1]}</b>")
        return self.item('요약문 완성', 40, 'm', '다음 글의 내용을 한 문장으로 요약하고자 한다. 빈칸 (A), (B)에 들어갈 말로 가장 적절한 것은?', a, f"(A)에는 {M['ans'][0]}, (B)에는 {M['ans'][1]}가 들어간다. {M['w']}", [f'{j(x[0])}: {x[1]}' for x in o], ['' if i == a else self.tg(x[1]) for i, x in enumerate(o)],
                         [['요약문 옮기기', f'“{M["ko"]}”<br>(A)와 (B)에 어떤 말이 와야 하는지 우리말로 먼저 정한다.'], ['빈칸 채우기', f'{M["w"]}<br>완성된 요약문: {full}'], self.lure(M['o'], lambda x: j(x[0]), lambda x: x[1])], [j(x[0]) for x in o], pas=' '.join(self.E), box=M['en'].replace('(A)', '<b class="ab">(A)</b>').replace('(B)', '<b class="ab">(B)</b>'))
    def order(self):
        c, W = self.p['R']; E = self.E; n = len(E); parts = [(c[0], c[1]), (c[1], c[2]), (c[2], n)]; CH = ['ACB', 'BAC', 'BCA', 'CAB', 'CBA']; a = self.pick(list(range(5)), lambda x: x); true = CH[a]; lab = {true[i]: parts[i] for i in range(3)}; f = lambda s: '-'.join(f'({x})' for x in s)
        first = [E[parts[i][0]] for i in range(3)]; why = []
        for i, x in enumerate(CH):
            if i == a: why.append(f'주어진 글 → ({true[0]}): {W[0]}<br>({true[0]}) → ({true[1]}): {W[1]}<br>({true[1]}) → ({true[2]}): {W[2]}'); continue
            j = next(t for t in range(3) if x[t] != true[t]); pre = '주어진 글' if j == 0 else f'({x[j - 1]})'; bad = true.index(x[j]); why.append(f'{pre} 뒤에 ({x[j]})를 놓을 수 없다. ({x[j]})의 첫 문장 “{first[bad]}” 앞에 와야 할 내용이 아직 나오지 않았다. {W[bad]}')
        self.sw = W
        return self.item('글의 순서', 36 + self.r.randrange(2), 'o', '주어진 글 다음에 이어질 글의 순서로 가장 적절한 것은?', a, f'{f(true)}의 순서가 알맞다. {self.p["K"]}', why, ['' if i == a else '연결 단서 놓침' for i in range(5)],
                         [['단락마다 첫 문장의 단서 찾기', cases([f'({true[i]}) “{first[i]}”<br>→ {W[i]}' for i in range(3)])], ['이어 붙여 확인하기', f'주어진 글 → {" → ".join(f"({x})" for x in true)}의 차례로 읽으면 글의 뼈대와 맞는다. 아래 문장별 해석은 이 순서대로 적은 것이다.']], [f(x) for x in CH], pas='\n'.join(f'({x}) ' + ' '.join(E[slice(*lab[x])]) for x in 'ABC'), box=' '.join(E[:c[0]]))
    def insert(self, z):
        n, w = self.p['I'][z]; E = self.E; rest = E[:n - 1] + E[n:]; ko = self.Ko[:n - 1] + self.Ko[n:]; L = len(rest); lo = max(1, n - 1 - 4); hi = min(L - 5, n - 2) if L - 5 >= lo else lo; ops = [s for s in range(lo, max(lo, hi) + 1) if s <= n - 1 <= s + 4 and s + 4 <= L]
        if not ops: raise SystemExit(f"{self.p['id']} I {n}")
        s = self.pick(ops, lambda s: n - 1 - s); a = n - 1 - s; body = []
        for i, t in enumerate(rest):
            body.append(t); g = i + 1 - s
            if 0 <= g <= 4: body.append(f'( {CI[g]} )')
        why = []
        for g in range(5):
            at = s + g; f = f'앞은 “{ko[at - 1]}”' + (f', 뒤는 “{ko[at]}”이다. ' if at < L else '이고 글이 여기서 끝난다. ')
            why.append(f'{f}{w}' if g == a else f + ('주어진 문장이 받을 말이 아직 다 나오지 않았다.' if g < a else '주어진 문장이 받을 내용에서 이미 다음 이야기로 넘어간 뒤이다.'))
        return self.item('문장 삽입', 38 + self.r.randrange(2), f'i{n}', '글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?', a, f'주어진 문장은 {CI[a]}에 들어가야 한다. {w}', why, ['' if g == a else '연결 단서 놓침' for g in range(5)],
                         [['주어진 문장에서 단서 찾기', f'“{E[n - 1]}”<br>→ {self.Ko[n - 1]}<br>{w}'], ['앞뒤 문장과 이어 보기', f'{CI[a]}의 앞 문장은 “{ko[n - 2]}”이고, ' + (f'뒤 문장은 “{ko[n - 1]}”이다. 주어진 문장을 사이에 넣으면 앞의 말을 받고 뒤로 이어진다.' if n - 1 < L else '여기가 글의 끝이다.')]], list(CI), pas=' '.join(body), box=E[n - 1])
    def odd(self):
        n, en, ko, w = self.p['X']; E = self.E; T = [(a, b, 0) for a, b in zip(E, self.Ko)]; T.insert(n, (en, ko, 1)); ops = [s for s in range(1, len(T) - 4) if s <= n <= s + 4] or [len(T) - 5]; s = self.pick(ops, lambda s: n - s); a = n - s; assert 0 <= a <= 4, (self.p['id'], 'X')
        body = ' '.join((f'{CI[i - s]} ' if 0 <= i - s <= 4 else '') + t[0] for i, t in enumerate(T)); why = []
        for g in range(5):
            t = T[s + g]; pv = next(T[i][1] for i in range(s + g - 1, -1, -1) if not T[i][2])
            why.append(f'{CI[g]} “{t[1]}” ' + (f'{w}' if g == a else f'앞의 “{pv}”에 이어지는 말로, 글의 흐름에 꼭 필요하다.'))
        nx = T[n + 1][1] if n + 1 < len(T) else ''
        return self.item('무관한 문장', 35, 'x', '다음 글에서 전체 흐름과 관계 없는 문장은?', a, f'{CI[a]}은 흐름에서 벗어난 문장이다. {w}', why, ['' if g == a else '흐름 파악 부족' for g in range(5)],
                         [['문장마다 하는 일 적기', cases([f'{CI[g]} {T[s + g][1]}' for g in range(5)])], ['빼고 이어 읽기', f'{CI[a]}을 빼면 앞의 “{T[n - 1][1]}”에서 뒤의 “{nx}”로 바로 이어진다. {w}']], list(CI), pas=body, rd=[[x, y] for x, y in zip(E, self.Ko)] + [[en, ko + ' (흐름과 관계없는 문장)']])
    def vocabs(self, k):
        T = ' '.join(a for a, _ in self.p['S']); M = MK.findall(T); fl = [i for i, m in enumerate(M) if m[0] not in NOFLIP]; self.r.shuffle(fl); out = []
        for x in fl[:k]:
            oth = [i for i in range(len(M)) if i != x]; use = self.pick([sorted(self.r.sample(oth, 4) + [x]) for _ in range(12)], lambda u: u.index(x)); a = use.index(x); c = iter(range(len(M)))
            def rep(m):
                i = next(c); return f'{CI[use.index(i)]} <u>{m.group(2) if i == x else m.group(1)}</u>' if i in use else m.group(1)
            body = SL.sub(r'\2', MK.sub(rep, T)); W = [M[i] for i in use]; at = next(i for i, (e, _) in enumerate(self.p['S']) if f'[{M[x][0]}|{M[x][1]}|' in e)
            why = [f'{CI[g]} {m[1]}(×) → {m[0]}(○). {m[2]}.' if g == a else f'{CI[g]} {m[0]}: 맞게 쓰였다. {m[2]}.' for g, m in enumerate(W)]
            out.append(self.item('어휘', 30, f'v{x}', '다음 글의 밑줄 친 부분 중, 문맥상 낱말의 쓰임이 적절하지 않은 것은?', a, f'{CI[a]} {M[x][1]}를 {M[x][0]}로 바꾸어야 한다. {M[x][2]}.', why, ['' if g == a else '문맥 방향 오해' for g in range(5)],
                                 [['낱말마다 지켜야 할 방향', f'글쓴이의 주장은 “{self.p["K"]}”이다. 밑줄 다섯 개가 모두 이 주장을 돕는 쪽이어야 한다.'], ['틀린 낱말이 있는 문장 읽기', f'{at + 1}번 문장이다. 원래는 “{self.E[at]}”<br>→ {self.Ko[at]}<br>{M[x][1]}를 넣으면 뜻이 거꾸로 되어 앞뒤가 맞지 않는다.'], ['앞뒤 문장과 견주기', (f'앞 문장: {self.Ko[at - 1]}<br>' if at else '') + (f'뒤 문장: {self.Ko[at + 1]}<br>' if at + 1 < len(self.Ko) else '') + f'{M[x][2]}. 그래서 {M[x][0]}가 맞다.']], [f'{CI[g]} {m[1] if g == a else m[0]}' for g, m in enumerate(W)], pas=body))
        return out


def fixp(it):
    """영어 낱말 뒤의 조사: 소리로 정할 수 없으므로 '을(를)' 꼴 대신 낱말의 끝소리를 어림해 고른다."""
    def f(m):
        w, j = m.group(1), m.group(2); c = bool(re.search(r'(?:[lmn]|ng|[lmn]e|[^aeiouy\W](?:ck|k|p|t)|[aeiou](?:ck|p|t|k))$', w)) and not re.search(r'(?:te|ke|pe)$', w); l = bool(re.search(r'le?$', w))
        return w + {'를': '을' if c else '를', '가': '이' if c else '가', '로': '로' if l or not c else '으로'}[j]
    r = lambda t: re.sub(r'([A-Za-z]{2,})(를|가|로)(?=[ .,])', f, t) if isinstance(t, str) else [r(x) for x in t]
    for k in ('sol', 'why', 'st'): it[k] = r(it[k])
    return it


def bank(rng):
    P = load(); lint(P); must, extra = [], []
    for p in P:
        m = Mk(p, rng); must += [m.blank(b) for b in p['B']] + [m.imply(), m.title(), m.summary(), m.order(), m.insert(0), m.insert(1), m.odd()]; v = m.vocabs(4); must += v[:2]; extra.append(v[2:])
    print('지문', len(P), '기본', len(must), '여분', sum(map(len, extra)))
    i = 0; rng.shuffle(extra)
    while len(must) < N and any(extra):
        if extra[i % len(extra)]: must.append(extra[i % len(extra)].pop())
        i += 1
    must = must[:N]; Q = {1: 79, 2: 80, 3: len(must) - 159}; by = collections.defaultdict(list)
    for it in must: by[it['src_id']].append(it)
    turn = []  # 한 지문의 문항을 세 학년에 나누어, 한 학년 안에서 같은 지문이 덜 겹치게 한다
    for k in by: rng.shuffle(by[k]); turn += by[k]
    left = dict(Q)
    for i, it in enumerate(turn): g = max(left, key=lambda x: left[x] / Q[x] + (0.001 if x == i % 3 + 1 else 0)); left[g] -= 1; it['g'] = g
    for it in must:
        fixp(it); e = check(it) or ka(it); assert not e, (e, it['fam'])
    return must


KS = []
if __name__ == '__main__':
    import sys
    P = load(); lint(P); print(len(P), [(p['id'], len(clean(' '.join(a for a, _ in p['S'])).split())) for p in P])
