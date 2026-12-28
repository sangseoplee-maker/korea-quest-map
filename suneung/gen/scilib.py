"""통합과학 새 틀이 함께 쓰는 도구: 물음 꼴(합답형·학생 대화·계산·짝짓기·순서·옳지 않은 것)과 그림."""
import math, itertools
from core import *
from sci import S, AREA, ACH, SECS, Q, GEN as ALL

QS = '제시한 내용이 옳은 학생만을 있는 대로 고른 것은?'
CALC = {'계산 과정', '단위 환산', '비율·양 혼동', '비율·개수 혼동', '그래프 넓이', '그래프 기울기', '제곱 누락', '비례 관계', '분모 오류', '반비례 방향', '복합 조건'}


def f(x, n=4):
    """수를 보기 좋게: 1234.0 → 1,234"""
    x = round(x, n)
    return f'{int(x):,}' if x == int(x) else f'{x:,.{n}f}'.rstrip('0').rstrip('.')


def must(c, m='재계산 불일치'):
    assert c, m


def need(c):
    if not c: raise Reject


def sx(area, unit, name, lv, w=1.0, tip=''):
    """틀 하나를 등록한다. 함수가 돌려주는 것: st(ㄱㄴㄷ) · abc(학생 세 명) · tf(옳은/옳지 않은 것 하나) · mc(다섯 선택지)"""
    def deco(fn):
        def run(g):
            r = fn(g); l = r.get('lv', lv); it = {}
            if 'st' in r or 'abc' in r:
                P = pool(r.get('st') or r['abc']); b = bogi_from(g, P); ks = set(b['key'].split('+')); h = sum(s.trap in CALC for s in P if s.k in ks)
                l += (h >= 2) - (h == 0 and l >= 3 and not r.get('keep'))
                if 'abc' in r:
                    N = dict(zip(KO, 'ABC')); t = lambda s: re.sub(r'([ㄱㄴㄷ])(은|:|(?=,|$))', lambda m: N[m[1]] + ({'은': '는'}.get(m[2], m[2])), s)
                    ln = [f'<p>학생 {N[x[0]]}: {x[3:]}</p>' for x in b['box']]; it['dk'] = r.get('pas', '') + ''.join(sorted(x[8:] for x in ln)); r['pas'] = r.get('pas', '') + ''.join(ln)
                    b.update(ch=[t(c) for c in b['ch']], why=[t(x) for x in b['why']], sol=t(b['sol'])); b.pop('box')
            elif 'tf' in r:
                b = tf5(g, pool(r['tf']), not r.get('neg')); b['sol'] = b['why'][b['ans']]; b['key'] = b['key'] + ('n' if r.get('neg') else '')
            else: b = r['mc']
            l = max(1, min(5, l))
            it.update(tpl='s_' + fn.__name__, fam=f"s_{fn.__name__}_{r.get('v', 0)}_{b.get('key', r.get('k', 0))}", area=AREA[area], unit=unit, ach=ACH[area], type=r.get('type', name), lv=l, pt=1.5 if l <= 2 else 2 if l == 3 else 2.5, sec=SECS[l],
                      q=r['q'], fig=r.get('fig', ''), pas=r.get('pas', ''), form='객관식', ch=b['ch'], ans=b['ans'], why=b['why'], trap=b['trap'], key=r['key'], app=r['app'], sol=b.get('sol') or r.get('sol') or b['why'][b['ans']],
                      tip=tip or r.get('tip') or ('〈보기〉 하나를 확실히 판정하면 선택지 두세 개가 바로 지워진다.' if 'st' in r else '한 학생의 말만 확실히 판정해도 선택지가 두세 개 지워진다.' if 'abc' in r else '모르는 진술은 건너뛰고 확실한 것부터 지워 나간다.' if 'tf' in r else '단위를 적어 가며 계산하고, 어림한 값과 크기가 맞는지 확인한다.' if r.get('num') else '확실한 하나를 먼저 정하면 선택지가 줄어든다.'))
            if b.get('box'): it['box'] = b['box']
            if r.get('x'): it['cross'] = r['x']; it['type'] = '영역 융합'
            return it
        run.__name__ = fn.__name__
        ALL.append((run, w, area))
        return run
    return deco


def num(g, val, u, wr, sol, lo=None, n=4):
    """계산 결과를 고르는 다섯 선택지(작은 수부터). wr: [(틀린 값, 까닭, 함정)]"""
    must(val == val)
    seen = {f(val, n)}; rows = [(val, sol, '')]
    for v, w, t in wr:
        if f(v, n) in seen or (lo is None and v <= 0 < val) or (lo is not None and v < lo) or len(rows) == 5: continue
        seen.add(f(v, n)); rows.append((v, w, t))
    for k, nm in ((2, '두 배'), (.5, '절반'), (1.5, '1.5배'), (3, '세 배'), (4, '네 배'), (.25, '4분의 1'), (5, '다섯 배'), (10, '열 배')):
        if len(rows) == 5: break
        v = val * k
        if f(v, n) in seen or len(f(v, n)) > len(f(val, n)) + 2: continue
        seen.add(f(v, n)); rows.append((v, f'정답의 {nm}인 값이다. 식에 넣는 수나 단위를 하나 잘못 쓰면 이렇게 어긋난다. {sol}', '계산 과정'))
    need(len(rows) == 5); rows.sort(key=lambda r: r[0])
    return dict(ch=[(f'{f(r[0], n)} {u}' if u and u[0] not in '%℃:' and not '가' <= u[0] <= '힣' else f'{f(r[0], n)}{u}') for r in rows], ans=[r[2] for r in rows].index(''), why=[r[1] for r in rows], trap=[r[2] for r in rows], sol=sol)


def pair(g, labs, opts, right, why):
    """빈칸(㉠, ㉡, ㉢)에 알맞은 말을 짝지은 것. opts[i]는 i번째 빈칸 후보, right[i]는 정답 번호, why[i]는 근거."""
    allc = [c for c in itertools.product(*[range(len(o)) for o in opts]) if c != tuple(right)]; g.shuffle(allc)
    allc.sort(key=lambda c: sum(a != b for a, b in zip(c, right)) + g.random() * 1.5); rows = [tuple(right)] + allc[:4]; need(len(rows) == 5); rows.sort()
    j = lambda c: ', '.join(f'{l}: {o[i]}' for l, o, i in zip(labs, opts, c))
    bad = lambda c: ' '.join(w for w, a, b in zip(why, c, right) if a != b)
    return dict(ch=[j(c) for c in rows], ans=rows.index(tuple(right)), why=[' '.join(why) if c == tuple(right) else bad(c) for c in rows], trap=['' if c == tuple(right) else '짝 바꿈' for c in rows], sol=' '.join(why))


def match(g, labs, names, why):
    """A~C가 무엇인지 짝지은 것. names[i]가 labs[i]의 정답."""
    P = [p for p in itertools.permutations(range(len(names))) if p != tuple(range(len(names)))]; g.shuffle(P); rows = [tuple(range(len(names)))] + P[:4]; g.shuffle(rows)
    ok = tuple(range(len(names)))
    return dict(ch=[', '.join(f'{l}: {names[i]}' for l, i in zip(labs, p)) for p in rows], ans=rows.index(ok), why=[' '.join(why) if p == ok else ' '.join(w for w, a, b in zip(why, p, ok) if a != b) for p in rows], trap=['' if p == ok else '짝 바꿈' for p in rows], sol=' '.join(why))


def order(g, ev, why):
    """일어난 순서대로 늘어놓은 것. ev는 바른 순서의 사건. 돌려주는 값: (보기 상자 글, mc)"""
    L = ['(가)', '(나)', '(다)', '(라)', '(마)'][:len(ev)]; o = list(range(len(ev))); g.shuffle(o); need(o != sorted(o)); lab = {e: L[i] for i, e in enumerate(o)}
    right = tuple(range(len(ev))); P = [p for p in itertools.permutations(right) if p != right]; g.shuffle(P); P.sort(key=lambda p: sum(a != b for a, b in zip(p, right)) + g.random() * 2); rows = [right] + P[:4]; g.shuffle(rows)
    s = lambda p: ' → '.join(lab[e] for e in p)
    def bad(p):
        i = next(i for i, (a, b) in enumerate(zip(p, right)) if a != b); return f'{lab[p[i]]}보다 {lab[right[i]]}가 먼저이다. {why}'
    txt_ = ''.join(f'<p>{L[i]} {ev[e]}</p>' for i, e in enumerate(o))
    return txt_, dict(ch=[s(p) for p in rows], ans=rows.index(right), why=[f'{s(right)} 순이다. {why}' if p == right else bad(p) for p in rows], trap=['' if p == right else '순서 혼동' for p in rows], sol=f'{s(right)} 순이다. {why}')


def one(g, right, wrongs, k=None):
    """알맞은 것 하나 고르기. right=(글, 근거), wrongs=[(글, 근거, 함정)] 4개 이상"""
    w = g.sample(wrongs, 4); b = shuffle_choices(g, right, w); b['sol'] = right[1]
    if k is not None: b['key'] = k
    return b


# ── 그림 ──
def rect(x, y, w, h, c='bx', rx=0): return f'<rect class="{c}" x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}"{f" rx={chr(34)}{rx}{chr(34)}" if rx else ""}/>'
def circ(x, y, r, c='od'): return f'<circle class="{c}" cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/>'


def arrow(x1, y1, x2, y2, c='ax', h=7):
    """화살표(머리는 채운 세모)"""
    a = math.atan2(y2 - y1, x2 - x1); p = lambda t, d: (x2 - d * math.cos(a + t), y2 - d * math.sin(a + t)); (ax, ay), (bx, by) = p(.42, h), p(-.42, h)
    return line(x1, y1, x2 - h * .7 * math.cos(a), y2 - h * .7 * math.sin(a), c) + f'<path class="pd" d="M{x2:.1f} {y2:.1f}L{ax:.1f} {ay:.1f}L{bx:.1f} {by:.1f}Z"/>'


def box(x, y, w, h, t, c='bx', rx=6):
    ls = t.split('\n'); y0 = y + h / 2 + 4.5 - (len(ls) - 1) * 7.5
    return rect(x, y, w, h, c, rx) + ''.join(txt(x + w / 2, y0 + i * 15, s) for i, s in enumerate(ls))


def lines(xs, series, xl, yl, names=None, yt=(), xt=None, y0=None, y1=None, w=300, h=180, dots=True, pad=(42, 14, 34, 18)):
    """꺾은선 그래프. series 최대 4개(두꺼운 두 색, 실선, 점선). names는 선 끝에 적는다."""
    al = [v for s in series for v in s]; lo = min(al) if y0 is None else y0; hi = max(al) if y1 is None else y1; hi += (hi - lo) * .08 or 1
    p = Plot(xs[0], xs[-1] + (xs[-1] - xs[0]) * (.12 if names else .03), lo, hi, w, h, pad); p.axes(xl, yl, xs if xt is None else xt, yt)
    for i, s in enumerate(series):
        c = ('c1', 'c2', 'ax', 'ds')[i]; p.poly(list(zip(xs, s)), c)
        if dots:
            for x, y in zip(xs, s): p.b.append(circ(p.X(x), p.Y(y), 2.4, 'pd'))
        if names: p.text(xs[-1], s[-1], names[i], 'start', dx=6, dy=4)
    return p


def pie(parts, r=62, w=280, h=150):
    """원그래프: [(이름, 비율)]"""
    t = sum(v for _, v in parts); a = -math.pi / 2; cx, cy = 80, h / 2; b = []
    for i, (n, v) in enumerate(parts):
        d = 2 * math.pi * v / t; x1, y1, x2, y2 = cx + r * math.cos(a), cy + r * math.sin(a), cx + r * math.cos(a + d), cy + r * math.sin(a + d)
        b.append(f'<path class="{("sh0", "bx", "ob2", "rm", "sab")[i % 5]}" d="M{cx} {cy}L{x1:.1f} {y1:.1f}A{r} {r} 0 {int(d > math.pi)} 1 {x2:.1f} {y2:.1f}Z"/>')
        b += [rect(168, 22 + i * 24, 11, 11, ('sh0', 'bx', 'ob2', 'rm', 'sab')[i % 5]), txt(186, 32 + i * 24, f'{n}', 'start')]; a += d
    return svg(w, h, ''.join(b), '원그래프')


def hbars(rows, unit='', w=310, lab=92, m=None):
    """가로 막대: [(이름, 값)]"""
    m = m or max(v for _, v in rows) * 1.22; h = 16 + len(rows) * 26
    return svg(w, h, ''.join(txt(lab - 6, 20 + i * 26, n, 'end') + rect(lab, 7 + i * 26, max(1, (w - lab - 8) * v / m), 17, 'b1') + txt(lab + (w - lab - 8) * v / m + 5, 20 + i * 26, f'{f(v)}{unit}', 'start') for i, (n, v) in enumerate(rows)), '가로 막대그래프')
