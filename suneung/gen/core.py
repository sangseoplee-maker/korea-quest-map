"""출제 엔진 공통 부분: 문항 만들기 도구와 자동 검사."""
import re, random, hashlib
from collections import defaultdict, Counter

CIRC = '①②③④⑤'
KO = 'ㄱㄴㄷㄹㅁ'


def _unpar(w):
    """'아데닌(A)'처럼 풀이를 묶은 괄호는 조사를 고를 때 건너뛴다. '(가)'처럼 홀로 선 괄호는 그대로 둔다."""
    m = re.search(r'^(.*[^\s(])\([^()]*\)[\s\'"’”]*$', w, re.S)
    return m[1] if m else w


# 화학식은 우리말 이름으로 읽는다: Mg(마그네슘)은, H⁺(수소 이온)은
_CHEM = re.compile(r'(?:^|[^A-Za-z])(?:Zn|Mg|Fe|Ag|Al|Ca|Li|MgO|ZnO|Fe₂O₃|Al₂O₃|NaOH|KOH|NaCl)$|[⁺⁻]$')


def has_final(w):
    """마지막 글자 받침 여부(조사 고르기)."""
    w = re.sub(r'[\s\'"’”)\]$}]+$', '', _unpar(re.sub(r'<[^>]+>', '', str(w))))
    if not w:
        return False
    if _CHEM.search(w): return True
    c = w[-1]
    if '가' <= c <= '힣':
        return (ord(c) - 0xAC00) % 28 != 0
    if c.isdigit():
        return c in '013678'
    return c.lower() in 'lmnr'


def J(w, pair):
    """J('사과','을/를') → '사과를'"""
    a, b = pair.split('/')
    if pair == '으로/로':
        c = re.sub(r'<[^>]+>', '', str(w)).strip()[-1]
        rieul = ('가' <= c <= '힣' and (ord(c) - 0xAC00) % 28 == 8) or c in '178'
        return f'{w}{a if has_final(w) and not rieul else b}'
    return f'{w}{a if has_final(w) else b}'


class St:
    """참·거짓 두 벌을 가진 진술. why는 두 경우 모두에 통하는 근거."""
    __slots__ = ('k', 't', 'f', 'why', 'trap')

    def __init__(self, k, t, f, why, trap='내용 왜곡'):
        self.k, self.t, self.f, self.why, self.trap = k, t, f, why, trap


def pool(rows, prefix=''):
    return [St(f'{prefix}{i}', *r) for i, r in enumerate(rows)]


def pick(rng, seq, n):
    return rng.sample(list(seq), n)


def tf5(rng, sts, positive=True, must=None):
    """진술 5개로 5지선다. positive=True면 옳은 것 하나, 아니면 옳지 않은 것 하나."""
    sts = list(sts)
    if must is not None:
        rest = [s for s in sts if s.k != must.k]
        five = [must] + rng.sample(rest, 4)
    else:
        five = rng.sample(sts, 5)
    key = five[0]
    order = five[:]
    rng.shuffle(order)
    ch, why, trap = [], [], []
    for s in order:
        ok = (s is key) == positive
        ch.append(s.t if ok else s.f)
        why.append(s.why)
        trap.append('' if s is key else s.trap)
    return dict(ch=ch, ans=order.index(key), why=why, trap=trap, key=key.k)


COMBOS = [
    ['ㄱ', 'ㄴ', 'ㄱ, ㄷ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'],
    ['ㄱ', 'ㄷ', 'ㄱ, ㄴ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'],
    ['ㄴ', 'ㄷ', 'ㄱ, ㄴ', 'ㄱ, ㄷ', 'ㄱ, ㄴ, ㄷ'],
    ['ㄱ', 'ㄱ, ㄴ', 'ㄱ, ㄷ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'],
    ['ㄴ', 'ㄱ, ㄴ', 'ㄱ, ㄷ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'],
    ['ㄷ', 'ㄱ, ㄴ', 'ㄱ, ㄷ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'],
]
COMBO4 = ['ㄱ, ㄴ', 'ㄱ, ㄷ', 'ㄴ, ㄷ', 'ㄴ, ㄹ', 'ㄷ, ㄹ', 'ㄱ, ㄹ']


def bogi(rng, sts, truth=None):
    """진술 3개(ㄱㄴㄷ) 합답형. sts: [(글, 참거짓, 근거, 함정)]"""
    assert len(sts) == 3
    right = ', '.join(KO[i] for i, s in enumerate(sts) if s[1])
    cands = [c for c in COMBOS if right in c]
    assert cands, '모두 거짓인 조합'
    ch = rng.choice(cands)
    why, trap = [], []
    for c in ch:
        chosen = [KO.index(x) for x in c.split(', ')]
        bad = [i for i in range(3) if (i in chosen) != bool(sts[i][1])]
        if not bad:
            why.append(' '.join(f'{KO[i]}: {sts[i][2]}' for i in range(3)))
            trap.append('')
        else:
            why.append(' '.join(
                (f'{KO[i]}은 옳은데 빠졌다. ' if sts[i][1] else f'{KO[i]}은 옳지 않은데 골랐다. ') + sts[i][2]
                for i in bad))
            trap.append(sts[bad[0]][3] if len(sts[bad[0]]) > 3 else '자료 해석')
    return dict(ch=list(ch), ans=ch.index(right), why=why, trap=trap,
                box=[f'{KO[i]}. {s[0]}' for i, s in enumerate(sts)],
                sol=' '.join(f'{KO[i]}은 {"옳다" if s[1] else "옳지 않다"}. {s[2]}' for i, s in enumerate(sts)))


def bogi_from(rng, sts):
    """St 목록에서 3개를 뽑아 참·거짓을 섞어 ㄱㄴㄷ을 만든다."""
    three = rng.sample(sts, 3)
    pat = rng.choice([(1, 0, 0), (0, 1, 0), (0, 0, 1), (1, 1, 0), (1, 0, 1), (0, 1, 1), (1, 1, 1), (1, 0, 1), (0, 1, 1)])
    r = bogi(rng, [((s.t if p else s.f), bool(p), s.why, s.trap) for s, p in zip(three, pat)])
    r['key'] = '+'.join(sorted(s.k for s in three))
    return r


def shuffle_choices(rng, right, wrongs):
    """right=(글, 근거), wrongs=[(글, 근거, 함정)] 4개."""
    rows = [(right[0], right[1], '')] + [(w[0], w[1], w[2] if len(w) > 2 else '개념 혼동') for w in wrongs]
    assert len(rows) == 5, len(rows)
    rng.shuffle(rows)
    return dict(ch=[r[0] for r in rows], why=[r[1] for r in rows], trap=[r[2] for r in rows],
                ans=[r[2] for r in rows].index(''))


def table(head, rows, cap=''):
    h = ''.join(f'<th>{c}</th>' for c in head)
    b = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows)
    return (f'<p class="cap">{cap}</p>' if cap else '') + f'<table class="dt"><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table>'


# ── 벡터 도식 ────────────────────────────────────────────
def svg(w, h, body, label=''):
    return (f'<svg class="fig" viewBox="0 0 {w} {h}" role="img" aria-label="{label}">' + (body if isinstance(body, str) else ''.join(body)) + '</svg>')


def line(x1, y1, x2, y2, c='ax'):
    return f'<line class="{c}" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"/>'


def txt(x, y, s, a='middle', c=''):
    return f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{a}"{f" class={chr(34)}{c}{chr(34)}" if c else ""}>{s}</text>'


def path(pts, c='c1'):
    return f'<path class="{c}" d="M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + '"/>'


class Plot:
    """축이 있는 작은 그래프."""

    def __init__(s, x0, x1, y0, y1, w=300, h=200, pad=(38, 14, 34, 16)):
        s.r = (x0, x1, y0, y1)
        s.w, s.h, s.pad, s.b = w, h, pad, []

    def X(s, x):
        l, r = s.pad[0], s.w - s.pad[1]
        return l + (x - s.r[0]) / (s.r[1] - s.r[0]) * (r - l)

    def Y(s, y):
        t, b = s.pad[3], s.h - s.pad[2]
        return b - (y - s.r[2]) / (s.r[3] - s.r[2]) * (b - t)

    def axes(s, xl='', yl='', xt=(), yt=()):
        l, r, t, b = s.pad[0], s.w - s.pad[1], s.pad[3], s.h - s.pad[2]
        s.b += [line(l, b, r, b), line(l, b, l, t)]
        for v in xt:
            v, lab = v if isinstance(v, tuple) else (v, v)
            s.b += [line(s.X(v), b, s.X(v), b + 4), txt(s.X(v), b + 15, lab)]
        for v in yt:
            v, lab = v if isinstance(v, tuple) else (v, v)
            s.b += [line(l - 4, s.Y(v), l, s.Y(v)), txt(l - 6, s.Y(v) + 4, lab, 'end')]
        if xl: s.b.append(txt(r, s.h - 3, xl, 'end'))
        if yl: s.b.append(txt(l - 30 if l > 34 else 2, 11, yl, 'start'))
        return s

    def cross(s, xl='x', yl='y'):
        """원점을 지나는 두 축."""
        x0, y0 = s.X(0), s.Y(0)
        s.b += [line(s.pad[0] - 10, y0, s.w - 4, y0), line(x0, s.h - 8, x0, 6),
                txt(s.w - 6, y0 + 14, f'<tspan class="it">{xl}</tspan>', 'end'), txt(x0 + 10, 14, f'<tspan class="it">{yl}</tspan>'),
                txt(x0 - 8, y0 + 13, 'O')]
        return s

    def curve(s, f, a, b, c='c1', n=60):
        pts = []
        for i in range(n + 1):
            x = a + (b - a) * i / n
            y = f(x)
            if s.r[2] - .001 <= y <= s.r[3] + .001:
                pts.append((s.X(x), s.Y(y)))
            elif pts:
                s.b.append(path(pts, c)); pts = []
        if len(pts) > 1: s.b.append(path(pts, c))
        return s

    def poly(s, pts, c='c1'):
        s.b.append(path([(s.X(x), s.Y(y)) for x, y in pts], c)); return s

    def dot(s, x, y, lab='', dx=0, dy=-7, open_=False):
        s.b.append(f'<circle class="{"od" if open_ else "pd"}" cx="{s.X(x):.1f}" cy="{s.Y(y):.1f}" r="3"/>')
        if lab: s.b.append(txt(s.X(x) + dx, s.Y(y) + dy, lab))
        return s

    def seg(s, x1, y1, x2, y2, c='ds'):
        s.b.append(line(s.X(x1), s.Y(y1), s.X(x2), s.Y(y2), c)); return s

    def text(s, x, y, t, a='middle', dx=0, dy=0):
        s.b.append(txt(s.X(x) + dx, s.Y(y) + dy, t, a)); return s

    def out(s, label=''):
        return svg(s.w, s.h, ''.join(s.b), label)


def bars(cats, series, unit='', w=300, h=170, names=None):
    """묶은 막대그래프."""
    m = max(max(r) for r in series) * 1.15
    n, k = len(cats), len(series)
    gw = (w - 40) / n
    bw = min(26, gw * .7 / k)
    b = [line(34, h - 26, w - 6, h - 26), line(34, 12, 34, h - 26)]
    for i, c in enumerate(cats):
        cx = 34 + gw * (i + .5)
        b.append(txt(cx, h - 11, c))
        for j, r in enumerate(series):
            x = cx - bw * k / 2 + bw * j
            y = (h - 26) - (h - 50) * r[i] / m
            b.append(f'<rect class="b{j + 1}" x="{x:.1f}" y="{y:.1f}" width="{bw - 2:.1f}" height="{h - 26 - y:.1f}"/>')
            b.append(txt(x + bw / 2 - 1, y - 4, r[i]))
    b.append(txt(4, 10, f'({unit})', 'start') if unit else '')
    if names:
        x = w - sum(24 + 12 * len(v) for v in names)
        for j, v in enumerate(names):
            b.append(f'<rect class="b{j + 1}" x="{x}" y="2" width="9" height="9"/>' + txt(x + 13, 11, v, 'start')); x += 24 + 12 * len(v)
    return svg(w, h, ''.join(b), '막대그래프')


# ── 문항 은행 ────────────────────────────────────────────
class Reject(Exception):
    pass


def plain(s):
    return re.sub(r'\s+', '', re.sub(r'<[^>]+>', '', str(s)))


REQ = ['s', 'g', 'fam', 'tpl', 'area', 'unit', 'type', 'pt', 'lv', 'sec', 'q', 'ans', 'sol', 'key', 'app', 'tip']


def check(it):
    """자동 검사. 문제가 있으면 이유를 돌려준다."""
    for k in REQ:
        if it.get(k) in (None, ''):
            return f'빠진 칸 {k}'
    if it.get('ch'):
        if len(it['ch']) != 5: return '선택지 5개 아님'
        if len({plain(c) for c in it['ch']}) != 5: return '선택지 중복'
        if not 0 <= it['ans'] <= 4: return '정답 범위'
        if len(it.get('why') or []) != 5 or any(not w for w in it['why']): return '선택지 해설 누락'
        if len(it.get('trap') or []) != 5: return '함정 누락'
        if it['trap'][it['ans']]: return '정답에 함정 표시'
    else:
        if not (isinstance(it['ans'], int) and 0 <= it['ans'] <= 999): return '단답 범위'
        if not it.get('wr'): return '단답 대표 오답 누락'
        if any(int(w[0]) == it['ans'] for w in it['wr']): return '단답 오답이 정답과 같음'
    if not 1 <= it['lv'] <= 5: return '난도 범위'
    if it['unit'] == it['type']: return '유형과 단원이 같음'
    blob = ' '.join(str(it.get(k, '')) for k in ('q', 'pas', 'box', 'ch', 'sol', 'why', 'key', 'app', 'tip')).replace('\\\\$', '').replace('\\$', '')
    if re.search(r'\bNone\b(?! of)|\bnan\b|\{[a-z_]+\}(?!\))|undefined|Fraction\(', re.sub(r'\$[^$]*\$', '', blob)): return '깨진 글'
    if blob.count('$') % 2: return '수식 짝 안 맞음'
    if it.get('s') == 'math' and re.search(r'@[A-Za-z{!+*&]', blob + str(it.get('fig', '')) + str(it.get('wr', ''))): return '안 채워진 값'
    return ''


class Bank:
    def __init__(self):
        self.items, self.sig, self.rej = [], set(), Counter()

    def add(self, it):
        e = check(it)
        if e:
            self.rej[(it.get('tpl'), e)] += 1
            return False
        h = self.same(it)
        if h in self.sig:
            self.rej[(it['tpl'], '같은 문항')] += 1
            return False
        self.sig.add(h)
        self.items.append(it)
        return True

    def fresh(self, it): return self.same(it) not in self.sig

    @staticmethod
    def same(it):
        """같은 문제인지 가리는 값: 지문·발문·보기·그림과 정답 글을 견준다(오답 숫자나 선택지 순서만 다르면 같은 문제로 본다)."""
        box, ch = it.get('box', ''), it.get('ch') or []
        ans = plain(ch[it['ans']]) if ch else ''
        if isinstance(box, list) and box and all(re.match(r'[ㄱ-ㅎ]\. ', b) for b in box): box = sorted(b[3:] for b in box); ans = ''  # 〈보기〉 진술의 순서만 바꾼 것
        if it.get('s') == 'math' and not re.search('[가-힣]', ans): ans = ''  # 수학은 묻는 것이 같으면 답도 하나이다
        body = plain(it.get('dk') or it.get('pas', '')) + plain(it['q']) + plain(box) + plain(it.get('fig', '')) + '|' + ans + plain(it.get('scr', ''))
        return hashlib.md5(body.encode()).hexdigest()

    @staticmethod
    def key(it):
        body = plain(it.get('dk') or it.get('pas', '')) + plain(it['q']) + plain(it.get('box', '')) + plain(it.get('fig', '')) + '|'.join(sorted(plain(c) for c in it.get('ch', []))) + plain(it.get('scr', ''))
        return hashlib.md5(body.encode()).hexdigest()


def fill(bank, gens, quota, seed, base, cap=None, max_try=60):
    """gens: [(함수, 비중)] — 비중대로 돌며 quota개를 채운다. 함수는 rng를 받아 문항(또는 문항 목록)을 준다."""
    rng = random.Random(seed)
    n0 = len(bank.items)
    tot = sum(w for _, w in gens)
    want = {i: quota * w / tot for i, (_, w) in enumerate(gens)}
    got = Counter()
    dead = set()
    made = 0
    fam_n = Counter()
    while made < quota:
        live = [i for i in want if i not in dead]
        if not live:
            raise SystemExit(f'문항 부족: {base} {made}/{quota}')
        i = max(live, key=lambda i: (want[i] - got[i]) / max(want[i], .1) + rng.random() * .05)
        ok = False
        for _ in range(max_try):
            try:
                r = gens[i][0](rng)
            except Reject:
                continue
            rs = r if isinstance(r, list) else [r]
            rs = [dict(base, **x) for x in rs]
            if cap and any(fam_n[x['fam']] >= cap for x in rs):
                continue
            if len(rs) > quota - made:
                rs = rs[: quota - made]
            k = 0
            for x in rs:
                if bank.add(x):
                    k += 1; fam_n[x['fam']] += 1
            if k:
                made += k; got[i] += k; ok = True
                break
        if not ok:
            dead.add(i)
    return bank.items[n0:]


def bogi4(rng, rows):
    """〈보기〉 네 개 중 옳은 두 개 고르기. rows: [(글, 참거짓, 근거, 함정)] 참 2개·거짓 2개"""
    assert len(rows) == 4 and sum(bool(r[1]) for r in rows) == 2
    rows = list(rows)
    rng.shuffle(rows)
    right = ', '.join(KO[i] for i, r in enumerate(rows) if r[1])
    keep = rng.sample([c for c in COMBO4 if c != right], 4)
    ch = [c for c in COMBO4 if c == right or c in keep]
    why, trap = [], []
    for c in ch:
        idx = [KO.index(x) for x in c.split(', ')]
        bad = [i for i in idx if not rows[i][1]]
        if not bad:
            why.append(' '.join(f'{KO[i]}: {rows[i][2]}' for i in idx)); trap.append('')
        else:
            why.append(' '.join(f'{KO[i]}은 옳지 않다. {rows[i][2]}' for i in bad)); trap.append(rows[bad[0]][3])
    return dict(ch=ch, ans=ch.index(right), why=why, trap=trap, box=[f'{KO[i]}. {r[0]}' for i, r in enumerate(rows)],
                sol=' '.join(f'{KO[i]}은 {"옳다" if r[1] else "옳지 않다"}. {r[2]}' for i, r in enumerate(rows)))


# ── [참|거짓] 표기 풀기 + 바로 뒤 조사 맞추기 ─────────────────
_BR = re.compile(r'\[([^|\]]*)\|([^\]]*)\](?:(을|를|은|는|이|가|과|와|으로|로)(?=[\s,.?!’”]|$|만 |도 |서 ))?')
_JP = {'을': '을/를', '를': '을/를', '은': '은/는', '는': '은/는', '이': '이/가', '가': '이/가', '과': '과/와', '와': '과/와', '으로': '으로/로', '로': '으로/로'}


def br(t, side):
    """side 0 = 참, 1 = 거짓"""
    return _BR.sub(lambda m: J(m[side + 1], _JP[m[3]]) if m[3] else m[side + 1], t)


# ── 숫자·식·영문·기호 뒤 조사 자동 맞춤 ─────────────────────
UNIT = {'m': 0, 'cm': 0, 'mm': 0, 'km': 0, 'kg': 1, 'g': 1, 'mg': 1, 'L': 0, 'mL': 0, 'J': 2, 'kJ': 2, 'N': 1, 'V': 0, 'A': 0, 'W': 0, 'kW': 0, 's': 0, 'mol': 2, 'M': 0, 'Pa': 2, 'hPa': 2, 'Hz': 0, 'K': 1, 'nm': 0}


def tail(w):
    """마지막 소리의 받침: 0 없음, 1 있음, 2 ㄹ, None 모름"""
    w = _unpar(re.sub(r'<[^>]+>', '', w)).rstrip(' ’”)]\'"')
    if not w: return None
    if _CHEM.search(w): return 1
    if w[-1] == '$':
        t = w[:-1]; t = t[t.rfind('$') + 1:].strip()
        if re.search(r'mathrm\{+[A-Z][^$]*\^\{?\d?[+-]\}*$', t): return 1
        while True:
            n = re.sub(r'(\\,|\\;|\\!|\\ |\\right|\\left)$', '', t).rstrip()
            if n == t: break
            t = n
        m = re.search(r'\\d?frac\{([^{}]*)\}\{[^{}]*\}$', t)
        if m: return tail('$' + m[1] + '$')
        if re.search(r'\\d?frac\{', t) and t.endswith('}') and not re.search(r'[\^_]\{[^{}]*\}$|\\sqrt\{[^{}]*\}$|(rm|text|bar|line)\{[^{}]*\}$', t): return None
        if re.search(r'\^\{?2\}?$', t): return 1
        if re.search(r'\^\{?\\circ\}?$|\\circ$|\\%$', t): return 0
        if re.search(r'\\(pi|theta|alpha|beta|infty|sigma)$', t): return 0
        if re.search(r'\\right[)\]|.]$', t): return tail('$' + re.sub(r'\\right[)\]|.]$', '', t) + '$')
        if t[-1:] in (')', ']') and len(t) > 1: return tail('$' + t[:-1] + '$')
        t = re.sub(r'[})\]|]+$', '', t)
        if not t: return None
        if t[-1].isdigit(): return tail(re.search(r'[0-9.,]+$', t)[0])
        if t[-1].isalpha() and ord(t[-1]) < 128: return int(t[-1] in 'mnMN') or (2 if t[-1] in 'lL' else 0)
        return tail(t) if '가' <= t[-1] <= '힣' else None
    c = w[-1]
    if '가' <= c <= '힣': f = (ord(c) - 0xAC00) % 28; return 0 if f == 0 else 2 if f == 8 else 1
    if c.isdigit(): return {'0': 1, '1': 2, '3': 1, '6': 1, '7': 2, '8': 2}.get(c, 0)
    if c in '%℃°': return 0
    if 'ㄱ' <= c <= 'ㅎ' or '㉠' <= c <= '㉭' or 'ㅏ' <= c <= 'ㅣ': return (2 if c in 'ㄹ㉣' else 1) if not 'ㅏ' <= c <= 'ㅣ' else 0
    if '㉮' <= c <= '㉻': return 0
    if '①' <= c <= '⑨': return tail(str(ord(c) - 0x245F))
    if 'ⓐ' <= c <= 'ⓚ': return 0
    m = re.search(r'(^|[\s0-9/·(])([A-Za-z]+)$', w)
    if m:
        a = m[2]
        if a in UNIT and re.search(r'[0-9/·$]\s?' + a + '$', w): return UNIT[a]
        if len(a) == 1 or a.isupper(): return 1 if a[-1] in 'MNmn' else 2 if a[-1] in 'Ll' else 0
    return None


_JX = re.compile(r'(?<=[0-9A-Za-z$%℃°㉠-㉻①-⑨ⓐ-ⓩㄱ-ㅣ’”)\]>])(을|를|은|는|이|가|과|와|으로|로)(?=[ ,.?!…\n]|$|의 )')

_JL = re.compile(r'(?<=[0-9A-Za-z$%])(이라|라)(고)?(?= )')


def fixjosa(t):
    if '<svg' in t: return t
    def q(m):
        k = tail(t[:m.start()] if t[m.start() - 1] == '$' else t[max(0, m.start() - 90):m.start()])
        return m[0] if k is None else ('이라' if k else '라') + (m[2] or '')
    t = _JL.sub(q, t)
    def r(m):
        k = tail(t[max(0, m.start() - 90):m.start()] if '$' not in t[m.start() - 1:m.start()] else t[:m.start()])
        if k is None: return m[1]
        a, b = _JP[m[1]].split('/')
        return (b if k in (0, 2) else a) if a == '으로' else (a if k else b)
    return _JX.sub(r, t)


_REL = re.compile(r'[=<>]|\\\\(?:le|ge|ne|in|subset)(?![a-z])')


def split_tex(t):
    """식 여러 개를 쉼표로 이어 쓴 수식을 나눈다($a=1, b=2$ → $a=1$, $b=2$). 휴대폰에서 등호 뒤가 아니라 쉼표 뒤에서 줄이 바뀌게 한다."""
    if ',' not in t or '<svg' in t: return t
    p = t.split('$')
    if len(p) % 2 == 0 or '\\$' in t: return t
    for i in range(1, len(p), 2):
        u, d, cut, k = p[i], 0, [], 0
        if '\\begin' in u or '\\left' in u or ',' not in u: continue
        while k < len(u):
            c = u[k]
            if c in '{([': d += 1
            elif c in '})]': d -= 1
            elif c == ',' and d == 0 and u[k - 1:k] != '\\':
                m = re.match(r',(?:\\[;,]| )*', u[k:]); cut.append((k, k + m.end())); k += m.end(); continue
            k += 1
        if not cut or d: continue
        q = [u[a:b] for a, b in zip([0] + [c[1] for c in cut], [c[0] for c in cut] + [len(u)])]
        ds = '\\displaystyle' if u.startswith('\\displaystyle') else ''
        if all(_REL.search(x) for x in q): p[i] = '$, $'.join(x if x.startswith('\\displaystyle') else ds + x for x in q)
    return '$'.join(p)


# 영어는 유형 이름이 곧 단원 이름이었다. 유형을 묶는 단원을 따로 두어 두 칸이 같은 말이 되지 않게 한다.
_ENG = {'듣기 중심 내용 파악': '목적 파악,의견 파악,요지 파악,담화의 주제', '듣기 세부 정보 파악': '그림 내용 일치,할 일 파악,지불할 금액,이유 파악,언급 유무,내용 불일치,도표 정보 파악,세부 언급 파악', '듣기 알맞은 응답': '짧은 대화의 응답,긴 대화의 응답,상황에 적절한 말',
        '중심 내용 파악': '필자의 주장,글의 요지,글의 주제,글의 제목', '맥락 파악': '글의 목적,심경 변화,함축 의미 추론', '세부 내용 파악': '도표 이해,인물 내용 일치,안내문 내용 일치,안내문 내용 불일치', '어휘와 어법': '어법,어휘', '논리적 관계 파악': '빈칸 추론',
        '간접 쓰기': '무관한 문장,글의 순서,문장 삽입,요약문 완성', '장문 이해': '장문 제목,장문 어휘,이야기 순서,지칭 추론,이야기 내용 일치'}
ENG_UNIT = {t: u for u, ts in _ENG.items() for t in ts.split(',')}
KOR_TYPE = {'문장의 짜임': '문장 구조의 분석', '한글 맞춤법': '맞춤법에 맞는 문장', '띄어쓰기': '띄어쓰기의 판단', '표준 발음': '발음의 판단', '높임 표현': '높임의 대상'}


def label(it):
    """모든 문항에 난도·유형·단원을 따로 표시하도록, 유형과 단원이 같은 말인 것을 바로잡는다."""
    if it.get('s') == 'eng': it['unit'] = ENG_UNIT[it['type']]
    elif it.get('s') == 'kor' and it['type'] == it['unit']: it['type'] = KOR_TYPE[it['type']]
    return it


def polish(it):
    f = lambda v: fixjosa(split_tex(v) if it.get('s') == 'math' else v) if isinstance(v, str) else [f(x) for x in v] if isinstance(v, list) else v
    for k in ('q', 'pas', 'box', 'ch', 'why', 'sol', 'key', 'app', 'tip', 'wr'):
        if it.get(k) and (k != 'pas' or it.get('s') in ('soc', 'sci', 'math')): it[k] = f(it[k])
    return label(it)
