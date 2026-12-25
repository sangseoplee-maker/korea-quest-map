"""미적분Ⅰ 더 넓힌 틀 — 교점의 개수로 정의된 함수, 관계식에서 함수 찾기, 넓이·움직임의 활용
(정답마다 다른 방법으로 한 번 더 계산해 맞는지 확인한다)"""
import math
from mathlib import *
from math8 import L_, I_, num, A1, A2, A3, LM, CT, DF, AP, IN, IA
G = '23'
SG, MS, CF, DR, CA, OM, CC = '부호', '항 누락', '공식 혼동', '발문 오독', '경우 누락', '계산 누락', '개념 혼동'
MM = '\\mathrm'
fp = 'f^{\\prime}'


def par(r, v='x'): return v if r == 0 else f'({lin(r, v)})'
def cub(lead, roots): 
    c = [lead]
    for r in roots: c = mul(c, [1, -r])
    return c
def roots_(cs, lo=-60, hi=60, n=4801):
    """부호 변화로 세는 서로 다른 실근의 개수(검산용, 중근은 극값으로 센다)"""
    xs = [lo + (hi - lo) * i / (n - 1) + 1e-7 * math.sqrt(2) for i in range(n)]; ys = [ev(cs, x) for x in xs]
    return sum(1 for a, b in zip(ys, ys[1:]) if a * b < 0)


# ── 교점의 개수로 정의된 함수 ─────────────────────────────
def cnt(g):
    """t에 따라 개수가 달라지는 상황 → (종류, 글, 끊기는 두 값, 개수 함수, 까닭)"""
    k = g.randrange(3)
    if k == 0:
        a = g.choice([1, 2, 3]); p, q = 0, a * a; c = lambda t: 0 if t < 0 else 2 if t == 0 else 4 if t < q else 3 if t == q else 2
        return k, f'곡선 $y=|x^2-{q}|$과 직선 $y=t$가 만나는 서로 다른 점의 개수를 $f(t)$', p, q, c, f'$t<0$이면 $0$, $t=0$이면 $2$, $0<t<{q}$이면 $4$, $t={q}$이면 $3$, $t>{q}$이면 $2$'
    if k == 1:
        a = g.choice([1, 2, 3, 4]); p, q = -2 * a, 2 * a; c = lambda t: 2 if abs(t) < q else 1 if abs(t) == q else 0
        return k, f'원 $x^2+y^2={2 * a * a}$와 직선 $y=x+t$가 만나는 서로 다른 점의 개수를 $f(t)$', p, q, c, f'원의 중심에서 직선까지의 거리는 $\\dfrac{{|t|}}{{\\sqrt2}}$이고 반지름의 길이는 ${R(2 * a * a)}$이다. 따라서 $f(t)$의 값은 $|t|<{q}$이면 $2$, $|t|={q}$이면 $1$, $|t|>{q}$이면 $0$'
    p, q = cset(g, range(-4, 6), 2); c = lambda t: 2 if (t - p) * (t - q) > 0 else 1 if (t - p) * (t - q) == 0 else 0
    if p + q == 0 or p * q == 0: raise Reject
    return k, f'$x$에 대한 이차방정식 $x^2-2tx{co(p + q, "t")}{co(-p * q, "")}=0$의 서로 다른 실근의 개수를 $f(t)$', p, q, c, f'판별식을 $D$라 하면 $\\dfrac D4=t^2{co(-(p + q), "t")}{co(p * q, "")}={par(p, "t")}{par(q, "t")}$이므로 $f(t)$의 값은 $t<{p}$ 또는 $t>{q}$이면 $2$, $t={p}$ 또는 $t={q}$이면 $1$, ${p}<t<{q}$이면 $0$'


@tpl(G, A1, LM, 3, '만나는 점의 개수로 정의된 함수의 극한', sa=True, w=1.3)
def limcount(g):
    k, D, p, q, c, why = cnt(g); e = Fr(1, 100); H = {'-': -e, '+': e, '0': 0}
    term = lambda a, s: f'f({a})' if s == '0' else f'\\displaystyle\\lim_{{t\\to{a}{s}}}f(t)'
    s1, s2 = g.choice(['-', '+', '0']), g.choice(['-', '+']); v = lambda a, s: c(a + H[s]); V = v(p, s1) + v(q, s2); T1, T2 = term(p, s1), term(q, s2); o = {'-': '+', '+': '-', '0': '+'}
    return O(locals(), v=k, lv=3 + (k == 2), q=r'실수 $t$에 대하여 @D라 할 때, $@{T1}+@{T2}$의 값은?', val=V, lo=0, w=[(v(p, s1) + v(q, o[s2]), f'$t={q}$에서 다가가는 방향을 반대로 보았다.', '좌우 혼동'), (v(p, o[s1]) + v(q, s2), f'$t={p}$에서 ' + ('함숫값 대신 우극한을 넣었다.' if s1 == '0' else '다가가는 방향을 반대로 보았다.'), '좌우 혼동'), (c(p) + c(q), '극한값 대신 함숫값을 넣었다.', CC), (v(p, s1) + c(q), f'$t={q}$에서의 극한값 대신 함숫값을 넣었다.', CC)],
             sol=r'@{why}이다. 따라서 $@{T1}=@{v1}$, $@{T2}=@{v2}$이고 합은 $@V$이다.'.replace('@{v1}', str(v(p, s1))).replace('@{v2}', str(v(q, s2))), key='개수가 달라지는 경계의 값을 먼저 찾고, 그 왼쪽과 오른쪽에서의 개수를 따로 센다.', app='직선이나 $t$의 값을 조금씩 움직이며 개수표를 만든다.')


@tpl(G, A1, CT, 4, '만나는 점의 개수로 정의된 함수와 연속', sa=True, w=1.2)
def contcount(g):
    k, D, p, q, c, why = cnt(g); s = g.choice([x for x in range(-3, 9) if x not in (p, q)]); V = (s - p) * (s - q); a = g.choice([1, 1, 2, 3]); V *= a; W = '최고차항의 계수가 $%d$인' % a
    return O(locals(), v=k, q=r'실수 $t$에 대하여 @D라 하자. @W 이차함수 $g(t)$에 대하여 함수 $f(t)g(t)$가 실수 전체의 집합에서 연속일 때, $g(@s)$의 값은?', val=V, lo=-999, w=[(a * (s + p) * (s + q), '두 인수의 부호를 반대로 썼다.', SG), (a * (s - p)**2, f'불연속인 점 $t={q}$를 빠뜨렸다.', CA), (a * (s - q)**2, f'불연속인 점 $t={p}$를 빠뜨렸다.', CA), ((s - p) * (s - q), '최고차항의 계수를 곱하지 않았다.', OM)],
             sol=r'@{why}이다. 함수 $f(t)$는 $t=@p,\; t=@q$에서만 불연속이므로 $f(t)g(t)$가 연속이려면 $g(@p)=0,\; g(@q)=0$이어야 한다. $g(t)=@{G_}$에서 $g(@s)=@V$이다.'.replace('@{G_}', ('' if a == 1 else str(a)) + par(p, 't') + par(q, 't')), key='불연속인 점에서 곱한 함수의 값이 0이면 곱은 그 점에서 연속이 된다.', app='먼저 $f(t)$가 끊기는 $t$의 값을 모두 찾는다.')


# ── 함수의 극한 ─────────────────────────────────────
@tpl(G, A1, LM, 3, '극한 조건으로 다항함수 찾기', sa=True, w=1.4)
def limform(g):
    f = g.randrange(4); c = g.choice([-2, -1, 1, 2, 3, 4])
    if f == 0:
        a, b = nz(g, -5, 5), nz(g, -6, 7); V = c**3 + a * c * c + b * c; e = 1e6; must(close(((e**3 + a * e * e + b * e) - e**3) / e**2, a, 1e-4))
        return O(locals(), v=0, q=r'다항함수 $f(x)$가 $\displaystyle\lim_{x\to\infty}\dfrac{f(x)-x^3}{x^2}=@a,\; \lim_{x\to0}\dfrac{f(x)}{x}=@b$를 만족시킬 때, $f(@c)$의 값은?', val=V, lo=-999, w=[(a * c * c + b * c, '삼차항 $x^3$을 빠뜨렸다.', MS), (c**3 + b * c * c + a * c, '두 극한값을 서로 바꾸어 계수로 넣었다.', CC), (c**3 + a * c * c + b, '일차항의 계수를 상수항으로 썼다.', CC)], sol=r'첫 번째 식에서 $f(x)=x^3@{ax}+px+q$이다. 두 번째 식에서 $q=0,\; p=@b$이므로 $f(x)=@E$이고 $f(@c)=@V$이다.'.replace('@{ax}', co(a, 'x^2')).replace('@E', P([1, a, b, 0])), key='$x\\to\\infty$인 극한으로 높은 차수의 계수를, $x\\to0$인 극한으로 낮은 차수의 계수를 정한다.', app='분자의 차수가 분모의 차수와 같아야 0이 아닌 값에 수렴한다.')
    if f == 1:
        p, k = nz(g, -3, 4), nz(g, -5, 6); r = p - k
        if c == p or r == 0: raise Reject
        V = (c - p)**2 * (c - r); X = par(p)
        return O(locals(), v=1, lv=4, q=r'최고차항의 계수가 $1$인 삼차함수 $f(x)$가 $\displaystyle\lim_{x\to@p}\dfrac{f(x)}{(@Y)^2}=@k$를 만족시킬 때, $f(@c)$의 값은?'.replace('@Y', lin(p)), val=V, lo=-999, w=[((c - p)**2 * (c + r), '나머지 인수의 부호를 반대로 썼다.', SG), ((c - p)**2 * (c - k), '극한값 $@k$를 그대로 근으로 보았다.', CC), ((c - p)**2 * k, '남은 일차식을 상수로 보았다.', MS)], sol=r'극한값이 있으려면 $f(x)$가 $(@Y)^2$을 인수로 가져야 한다. $f(x)=(@Y)^2(x+a)$라 하면 $@p+a=@k$에서 $a=@{mr}$이다. 따라서 $f(@c)=@V$이다.'.replace('@Y', lin(p)).replace('@{mr}', str(-r)), key='분모가 $(x-p)^2$이면 분자도 $(x-p)^2$을 인수로 가진다.', app='최고차항의 계수를 보고 남은 인수의 꼴을 정한다.')
    if f == 2:
        a, m = nz(g, -4, 5), g.randint(-6, 12); b = 2 * a; q = m - 1 - b; V = c * c + b * c + q
        if c == 1: raise Reject
        e = 1e7; must(abs(math.sqrt(e * e + b * e + q) - e - a) < 1e-2)
        return O(locals(), v=2, lv=4, q=r'최고차항의 계수가 $1$인 이차함수 $f(x)$가 $\displaystyle\lim_{x\to\infty}\left(\sqrt{f(x)}-x\right)=@a,\; f(1)=@m$을 만족시킬 때, $f(@c)$의 값은?', val=V, lo=-999, w=[(c * c + a * c + m - 1 - a, '유리화한 분모의 극한값 $2$를 놓쳐 일차항의 계수를 $@a$로 보았다.', OM), (c * c + b * c + m, '$f(1)$의 값을 상수항으로 썼다.', CC), (c * c - b * c + m - 1 + b, '일차항의 계수의 부호를 반대로 썼다.', SG)], sol=r'$f(x)=x^2+px+q$라 하면 유리화한 식의 극한값은 $\dfrac p2$이므로 $p=@b$이다. $f(1)=1+p+q=@m$에서 $q=@q$이다. 따라서 $f(@c)=@V$이다.', key='$\\sqrt{x^2+px+q}-x$의 극한값은 $\\dfrac p2$이다.', app='유리화한 뒤 분모와 분자를 $x$로 나눈다.')
    p, q, m = nz(g, -3, 4), nz(g, -6, 9), nz(g, -5, 6); V = (c - p)**2 + m * (c - p) + q
    if c == p: raise Reject
    E = P([1, m - 2 * p, p * p - m * p + q]); must(close((ev([1, m - 2 * p, p * p - m * p + q], p + 1e-6) - q) / 1e-6, m, 1e-3))
    return O(locals(), v=3, q=r'최고차항의 계수가 $1$인 이차함수 $f(x)$가 $\displaystyle\lim_{x\to@p}\dfrac{f(x)@{mq}}{@Y}=@m$을 만족시킬 때, $f(@c)$의 값은?'.replace('@{mq}', co(-q, '')).replace('@Y', lin(p)), val=V, lo=-999, w=[((c - p)**2 + m * (c - p) - q, '$f(@p)$의 값의 부호를 반대로 구했다.', SG), ((c - p)**2 + m * (c - p), '상수 $@q$를 더하지 않았다.', MS), (m * (c - p) + q, '이차항을 빠뜨렸다.', MS)], sol=r'분모가 0에 가까워지므로 $f(@p)=@q$이다. $f(x)@{mq}=(@Y)(x+a)$라 하면 $@p+a=@m$에서 $a=@A$이다. $f(x)=@E$이므로 $f(@c)=@V$이다.'.replace('@{mq}', co(-q, '')).replace('@Y', lin(p)).replace('@A', str(m - p)), key='극한값이 있고 분모가 0에 가까워지면 분자도 0에 가까워진다.', app='분자를 (분모의 인수)×(남은 일차식)으로 놓는다.')


def stepgraph(g):
    """끊어진 선분 그래프와 좌극한·우극한·함숫값"""
    xs = [-2, -1, 0, 1, 2, 3]; segs = [(xs[i], g.randint(0, 4), xs[i + 1], g.randint(0, 4)) for i in range(5)]; L, R_, V = {}, {}, {}
    for i in range(1, 5): x = xs[i]; L[x], R_[x] = segs[i - 1][3], segs[i][1]; V[x] = g.choice([L[x], R_[x]])
    pl = Plot(-2.4, 3.5, -.6, 4.8, 290, 190).cross()
    for a, b, c, d in segs: pl.poly([(a, b), (c, d)])
    for x in (-1, 0, 1, 2):
        for y in {L[x], R_[x]}: pl.dot(x, y, open_=(y != V[x]))
        pl.b.append(line(pl.X(x), pl.Y(0) - 3, pl.X(x), pl.Y(0) + 3))
        if x: pl.b.append(txt(pl.X(x), pl.Y(0) + 14, str(x).replace('-', '−')))
    for y in range(1, 5): pl.b.append(txt(pl.X(0) - 8, pl.Y(y) + 4, y, 'end'))
    return pl.out('끊어진 선분으로 이루어진 함수 y=f(x)의 그래프'), L, R_, V


@tpl(G, A1, LM, 3, '그래프와 바꾸어 놓은 변수의 극한', w=1.2)
def limshift(g):
    fig, L, R_, F0 = stepgraph(g); f = g.randrange(3); D = r'$-2\le x\le3$에서 정의된 함수 $y=f(x)$의 그래프가 그림과 같다. '; lim = lambda a, s, b: f'\\displaystyle\\lim_{{x\\to{a}{s}}}{b}'; K = '안쪽의 식을 $t$로 놓고 $t$가 어느 쪽에서 다가가는지 정한다.'
    if f == 0:
        a, b = g.choice([-1, 0, 1]), g.choice([-1, 1, 2]); s = g.choice('+-'); r = '-' if s == '+' else '+'; m = -a; X, Y = (L, R_) if s == '+' else (R_, L); V = X[m] + R_[b]
        if X[m] == Y[m]: raise Reject
        return O(locals(), v=0, fig=fig, q=D + '$' + lim(a, s, 'f(-x)') + '+' + lim(b, '+', 'f(x)') + '$의 값은?', val=V, lo=0, w=[(Y[m] + R_[b], '$-x$로 바꾸면 다가가는 방향이 뒤집히는 것을 놓쳤다.', '좌우 혼동'), ((R_ if s == '+' else L)[a] + R_[b], '$f(-x)$를 $f(x)$로 읽었다.', DR), (X[m] + L[b], '$x=@b$에서 왼쪽에서 다가간 값을 읽었다.', '좌우 혼동')], sol=r'$-x=t$라 하면 $x\to@a@s$일 때 $t\to@m@r$이므로 첫 번째 극한값은 $@{v1}$이다. 두 번째 극한값은 $@{v2}$이므로 합은 $@V$이다.'.replace('@{v1}', str(X[m])).replace('@{v2}', str(R_[b])), key=K, app='$-x$를 넣으면 왼쪽과 오른쪽이 서로 바뀐다.')
    if f == 1:
        a, b = g.choice([(a, b) for a in range(-3, 4) for b in range(-3, 4) if b and a + b in (-1, 0, 1, 2) and a != a + b]); m = a + b; s = g.choice('+-'); X, Y = (R_, L) if s == '+' else (L, R_); c = g.choice([-1, 0, 1, 2]); V = X[m] + F0[c]; E = f'f(x{co(b, "")})'
        if X[m] == Y[m] or c == m: raise Reject
        return O(locals(), v=1, lv=2, fig=fig, q=D + '$' + lim(a, s, E) + f'+f({c})$의 값은?', val=V, lo=0, w=[(Y[m] + F0[c], '다가가는 방향을 반대로 읽었다.', '좌우 혼동')] + ([(((R_ if s == '+' else L)[a]) + F0[c], '$f(x)$의 극한값을 읽었다.', DR)] if a in L else []) + [(F0[m] + F0[c], '극한값 대신 함숫값을 읽었다.', CC), (X[m] + (L[c] if L[c] != F0[c] else R_[c]), '$f(@c)$를 읽을 때 속이 빈 점의 높이를 읽었다.', '그래프 해석')], sol=r'$x@{bb}=t$라 하면 $x\to@a@s$일 때 $t\to@m@s$이므로 극한값은 $@{v1}$이다. $f(@c)=@{v2}$이므로 합은 $@V$이다.'.replace('@{bb}', co(b, '')).replace('@{v1}', str(X[m])).replace('@{v2}', str(F0[c])), key=K, app='평행이동해도 다가가는 방향은 바뀌지 않는다.')
    a = g.choice([-1, 1]); s = g.choice('+-'); X, Y = (R_, L) if s == '+' else (L, R_); m = -a; r = '-' if s == '+' else '+'; V = X[a] * Y[m]
    if X[m] == Y[m] or X[a] == 0: raise Reject
    return O(locals(), v=2, lv=4, fig=fig, q=D + '$' + lim(a, s, 'f(x)f(-x)') + '$의 값은?', val=V, lo=0, w=[(X[a] * X[m], '$f(-x)$에서 다가가는 방향이 뒤집히는 것을 놓쳤다.', '좌우 혼동'), (X[a]**2, '$f(-x)$를 $f(x)$로 읽었다.', DR), (F0[a] * F0[m], '극한값 대신 함숫값을 곱했다.', CC), (X[a] + Y[m], '두 극한값을 곱하지 않고 더했다.', DR)], sol=r'$x\to@a@s$일 때 $f(x)$의 극한값은 $@{v1}$이다. $-x=t$라 하면 $t\to@m@r$이므로 $f(-x)$의 극한값은 $@{v2}$이다. 곱은 $@V$이다.'.replace('@{v1}', str(X[a])).replace('@{v2}', str(Y[m])), key=K, app='두 함수의 극한값을 따로 읽은 뒤 곱한다.')


@tpl(G, A1, LM, 4, '좌표평면 위의 길이와 극한', sa=True)
def limlen(g):
    f = g.randrange(2)
    if f == 0:
        k, a = g.randint(1, 9), g.randint(1, 6); V = Fr(k, 2) - a; X = co(k, 'x', True); t = 1e8; must(abs(math.sqrt((t - a)**2 + k * t) - t - float(V)) < 1e-3)
        return O(locals(), v=0, q=r'곡선 $y=\sqrt{@X}$ 위의 점 $\mathrm{P}(t,\sqrt{@T})$와 점 $\mathrm{A}(@a,0)$에 대하여 $\displaystyle\lim_{t\to\infty}\left(\overline{\mathrm{AP}}-t\right)$의 값은?'.replace('@T', co(k, 't', True)), val=V, lo=-99, w=[(Fr(k, 2), '점 $\\mathrm{A}$를 원점으로 보았다.', DR), (Fr(k, 2) + a, '$(t-@a)^2$을 전개할 때 부호를 잘못 썼다.', SG), (k - 2 * a, '유리화한 뒤 분모의 극한값 $2$로 나누지 않았다.', OM)], sol=r'$\overline{\mathrm{AP}}^2=(t-@a)^2+@T=t^2@B@C$이다. $\sqrt{t^2@B@C}-t$를 유리화하면 극한값은 $\dfrac{@N}{2}$이다. 답은 $@V$이다.'.replace('@T', co(k, 't', True)).replace('@B', co(k - 2 * a, 't')).replace('@C', co(a * a, '')).replace('@N', str(k - 2 * a)), key='두 점 사이의 거리를 $t$의 식으로 나타낸 뒤 유리화한다.', app='$\\sqrt{t^2+pt+q}-t$의 극한값은 $\\dfrac p2$이다.')
    a, m = g.choice([1, 4]), g.randint(1, 7); V = 4 * (1 + m * m) // a; t = 1e10; must(abs(math.sqrt((1 + m * m) * (m * m + 4 * a * t)) / a / math.sqrt(t) - math.sqrt(V)) < 1e-3)
    return O(locals(), v=1, q=r'양의 실수 $t$에 대하여 곡선 $y=@E$과 직선 $y=@M+t$가 만나는 두 점을 $\mathrm{A, B}$라 할 때, $\displaystyle\lim_{t\to\infty}\dfrac{\overline{\mathrm{AB}}}{\sqrt t}$의 값은?'.replace('@E', co(a, 'x^2', True)).replace('@M', co(m, 'x', True)), val=V, tex=lambda v: R(v), step=max(1, V // 5), lo=1, w=[(4 // a, '두 점의 $x$좌표의 차만 구했다.', MS), (4 * V, '근의 차를 두 배로 셈했다.', OM), (V * a * a if a > 1 else 1 + m * m, '이차항의 계수로 나누지 않았다.' if a > 1 else '$\\sqrt{4t}$를 $\\sqrt t$로 썼다.', OM), (4 * m * m // a, '$\\sqrt{1+m^2}$ 대신 기울기 $m$을 곱했다.', CF)],
             sol=r'두 점의 $x$좌표는 이차방정식 $@Q-@M-t=0$의 두 근이므로 그 차는 $@D$이다. 직선의 기울기가 $@m$이므로 $\overline{\mathrm{AB}}$는 이 값의 $\sqrt{@{om}}$배이다. $\sqrt t$로 나누면 극한값은 $@L$이다.'.replace('@Q', co(a, 'x^2', True)).replace('@M', co(m, 'x', True)).replace('@D', f'\\dfrac{{\\sqrt{{{m * m}+{4 * a}t}}}}{{{a}}}' if a > 1 else f'\\sqrt{{{m * m}+4t}}').replace('@{om}', str(1 + m * m)).replace('@L', R(V)), key='기울기가 $m$인 직선 위의 두 점 사이의 거리는 $x$좌표의 차의 $\\sqrt{1+m^2}$배이다.', app='두 근의 차는 판별식으로 바로 구한다.')


# ── 함수의 연속 ─────────────────────────────────────
@tpl(G, A1, CT, 3, '곱해서 주어진 연속함수의 함숫값', sa=True, w=1.2)
def contmul(g):
    f = g.randrange(3); p = nz(g, -3, 4); X = lin(p)
    if f == 0:
        k = nz(g, -6, 8); r = p - k; a, b = -(p + r), p * r; V = a + b; E = P([1, 0, 0]) + '+ax+b'
        if r == p: raise Reject
        must(ev([1, a, b], p) == 0 and close(ev([1, a, b], p + 1e-6) / 1e-6, k, 1e-3))
        return O(locals(), v=0, q=r'실수 전체의 집합에서 연속인 함수 $f(x)$가 모든 실수 $x$에 대하여 $(@X)f(x)=x^2+ax+b$를 만족시키고 $f(@p)=@k$일 때, 두 상수 $a,b$에 대하여 $a+b$의 값은?', val=V, lo=-999, w=[(-a + b, '$a$의 부호를 반대로 구했다.', SG), (a - b, '$b$의 부호를 반대로 구했다.', SG), (a, '$a$의 값만 구했다.', DR), (b, '$b$의 값만 구했다.', DR)], sol=r'$x=@p$를 넣으면 오른쪽 식이 0이므로 $x^2+ax+b=(@X)(x+c)$이고 $f(x)=x+c$이다. $f(@p)=@p+c=@k$에서 $c=@{mr}$이다. 전개하면 $a=@a,\; b=@b$이고 합은 $@V$이다.'.replace('@{mr}', str(-r)), key='$x\\ne p$일 때의 식을 구한 뒤 연속임을 이용해 $f(p)$를 극한값으로 구한다.', app='양변에 $x=p$를 넣은 식과 극한값, 두 조건을 쓴다.')
    if f == 1:
        d = g.randint(1, 6); c = d * d - p; m = g.choice([1, 2, 3, 4]); V = Fr(m, 2 * d); must(close(m * (math.sqrt(p + 1e-5 + c) - d) / 1e-5, V, 1e-3)); M_ = '' if m == 1 else str(m); B = f'{M_}\\sqrt{{x{co(c, "")}}}-{m * d}'
        return O(locals(), v=1, q=r'$x>@{lo_}$에서 연속인 함수 $f(x)$가 $(@X)f(x)=@B$를 만족시킬 때, $f(@p)$의 값은?'.replace('@{lo_}', str(-c)), val=V, lo=0, w=[(Fr(m, d), '유리화한 분모의 극한값 $@{dd}$를 $@d$로 썼다.'.replace('@{dd}', str(2 * d)), OM), (Fr(1, 2 * d) if m > 1 else Fr(1, d * d), '분자의 계수를 빠뜨렸다.' if m > 1 else '분모를 제곱했다.', OM), (0, '$x=@p$를 바로 넣어 0으로 보았다.', CC), (2 * d, '분모와 분자를 뒤집었다.', OM)], sol=r'$x\ne@p$일 때 $f(x)=\dfrac{@B}{@X}=\dfrac{@m}{\sqrt{x@C}+@d}$이다. $f(x)$가 $x=@p$에서 연속이므로 $f(@p)=\dfrac{@m}{@d+@d}=@V$이다.'.replace('@C', co(c, '')), key='나눌 수 없는 점에서의 함숫값은 극한값과 같다.', app='근호가 있으면 유리화하여 약분한다.')
    q = g.choice([x for x in range(-3, 5) if x not in (p, 0)]); r = -(p + q); a, b = p * q + p * r + q * r, -p * q * r; V = p - r; W = q - r
    if a == 0 or b == 0 or p > q or r in (p, q): raise Reject
    s = g.choice([0, 1]); val = V if s == 0 else V + W; must(ev([1, 0, a, b], p) == 0 == ev([1, 0, a, b], q))
    return O(locals(), v=2, lv=4, q=r'실수 전체의 집합에서 연속인 함수 $f(x)$가 모든 실수 $x$에 대하여 $@{L1}@{L2}f(x)=x^3+ax+b$를 만족시킬 때, '.replace('@{L1}', par(p)).replace('@{L2}', par(q)) + ('$f(@p)$의 값은?' if s == 0 else '$f(@p)+f(@q)$의 값은?') + ' (단, $a,b$는 상수이다.)', val=val, lo=-99, w=[(p + r if s == 0 else p + q + 2 * r, '남은 근의 부호를 반대로 썼다.', SG), (0, '$x=@p$를 넣어 바로 0으로 보았다.', CC), (W if s == 0 else V, '$f(@q)$의 값을 답했다.' if s == 0 else '$f(@p)$의 값만 구했다.', DR), (a + b, '$a+b$의 값을 답했다.', DR)], sol=r'오른쪽 식은 $x=@p,\; x=@q$에서 0이고 $x^2$의 계수가 0이므로 나머지 한 근은 $@r$이다. $f(x)=@Z$이므로 구하는 값은 $@{val}$이다.'.replace('@Z', lin(r)), key='왼쪽의 인수는 오른쪽의 인수이기도 하다.', app='이차항의 계수가 0이면 세 근의 합이 0인 꼴로 인수분해된다.')


@tpl(G, A1, CT, 3, '절댓값·제곱을 붙인 함수의 연속', sa=True)
def contabs(g):
    f = g.randrange(2); p = nz(g, -3, 4); m = g.choice([-3, -2, -1, 2, 3]); b = g.randint(-6, 6); Rv = m * p + b; A = r'\begin{cases}x+a&(x<@p)\\@L&(x\ge@p)\end{cases}'.replace('@L', P([m, b])).replace('@p', str(p))
    if Rv == 0: raise Reject
    a1, a2 = Rv - p, -Rv - p
    if f == 0:
        must(abs(p + a2) == abs(Rv))
        return O(locals(), v=0, q=r'함수 $f(x)=@A$에 대하여 함수 $f(x)$는 $x=@p$에서 불연속이고 함수 $|f(x)|$는 실수 전체의 집합에서 연속일 때, 상수 $a$의 값은?', val=a2, lo=-99, w=[(a1, '$f(x)$가 연속이 되는 값을 구했다.', DR), (-Rv + p, '이항할 때 부호를 바꾸지 않았다.', SG), (-Rv, '$x=@p$를 $x+a$에 넣지 않았다.', MS)], sol=r'$|f(x)|$가 연속이려면 $|@p+a|=|@{Rv}|$이다. $f(x)$는 불연속이므로 $@p+a=@N$이다. 따라서 $a=@{a2}$이다.'.replace('@N', str(-Rv)), key='$|f(x)|$가 연속이면 좌극한과 우극한의 절댓값이 같다.', app='두 값이 같은 경우와 부호만 다른 경우로 나누고 조건에 맞는 쪽을 고른다.')
    V = a1 + a2; pr = a1 * a2; k = g.randrange(2); val = V if k == 0 else pr
    return O(locals(), v=1, q=r'함수 $f(x)=@A$에 대하여 함수 $\{f(x)\}^2$이 실수 전체의 집합에서 연속이 되도록 하는 모든 상수 $a$의 값의 ' + ('합은?' if k == 0 else '곱은?'), val=val, lo=-999, w=[(a1, '두 값 가운데 $f(x)$가 연속이 되는 값만 구했다.', CA), (a2, '두 값 가운데 하나만 구했다.', CA), (pr if k == 0 else V, '합과 곱을 바꾸어 구했다.', DR), (-val, '부호를 반대로 썼다.', SG)], sol=r'$x=@p$에서 연속이려면 $(@p+a)^2=(@{Rv})^2$이다. $@p+a=\pm@{ab}$에서 $a=@{a1}$ 또는 $a=@{a2}$이다. 구하는 값은 $@{val}$이다.'.replace('@{ab}', str(abs(Rv))), key='제곱한 함수가 연속이면 좌극한과 우극한의 제곱이 같다.', app='제곱을 풀면 값이 두 개 나온다.')


# ── 미분계수와 도함수 ──────────────────────────────────
@tpl(G, A2, DF, 3, '거듭제곱의 합과 곱으로 된 함수의 미분계수', sa=True, w=1.2)
def powsum(g):
    f = g.randrange(4)
    if f == 0:
        n = g.randint(6, 20); V = n * (n + 1) // 2; must(V == sum(range(1, n + 1)))
        return O(locals(), v=0, lv=2, q=r'함수 $f(x)=x+x^2+x^3+\cdots+x^{@n}$에 대하여 $@f(1)$의 값은?'.replace('@f', fp), val=V, lo=1, w=[(n, '$f(1)$의 값을 구했다.', DR), (n * (n - 1) // 2, '마지막 항의 도함수를 빠뜨렸다.', MS), (n * (n + 1), '자연수의 합의 공식에서 $2$로 나누지 않았다.', OM)], sol=r'$@f(x)=1+2x+3x^2+\cdots+@nx^{@m}$이므로 $@f(1)=1+2+\cdots+@n=\dfrac{@n\times@k}{2}=@V$이다.'.replace('@f', fp).replace('@m', str(n - 1)).replace('@k', str(n + 1)), key='$x^n$의 도함수는 $nx^{n-1}$이다.', app='$x=1$을 넣으면 계수의 합만 남는다.')
    if f == 1:
        n = g.randint(4, 9); a = g.choice([2, 3]); V = (a**n - 1) // (a - 1); must(V == sum(a**i for i in range(n)))
        if V > 999: raise Reject
        return O(locals(), v=1, q=r'함수 $f(x)=x+\dfrac{x^2}{2}+\dfrac{x^3}{3}+\cdots+\dfrac{x^{@n}}{@n}$에 대하여 $@f(@a)$의 값은?'.replace('@f', fp), val=V, lo=1, w=[((a**(n + 1) - 1) // (a - 1), '항의 개수를 하나 많게 셌다.', '세기 실수'), (V - 1, '첫째항의 도함수 $1$을 빠뜨렸다.', MS), (a**n, '마지막 항만 계산했다.', MS)], sol=r'$@f(x)=1+x+x^2+\cdots+x^{@m}$이므로 $@f(@a)$는 첫째항이 $1$, 공비가 $@a$인 등비수열의 첫째항부터 제$@n$항까지의 합이다. $\dfrac{@a^{@n}-1}{@a-1}=@V$이다.'.replace('@f', fp).replace('@m', str(n - 1)), key='항마다 미분하면 분모가 약분되어 등비수열의 합이 된다.', app='항의 개수가 몇 개인지 먼저 센다.')
    if f == 2:
        n = g.randint(5, 30); c = g.choice([1, 2, 3, 5]); L = n + c; V = n; must(close(((1 + 1e-6)**n + c * (1 + 1e-6) - 1 - c) / 1e-6, L, 1e-2)); C, D = co(c, 'x'), str(c + 1)
        return O(locals(), v=2, q=r'$\displaystyle\lim_{x\to1}\dfrac{x^n@C-@D}{x-1}=@L$일 때, 자연수 $n$의 값은?', val=V, lo=1, w=[(L, '일차항의 미분계수 $@c$를 빼지 않았다.', MS), (L - c - 1, '$x^n$의 도함수에 $1$을 더해 셈했다.', OM), (L + c, '부호를 반대로 처리했다.', SG)], sol=r'$f(x)=x^n@C$라 하면 $f(1)=@D$이므로 극한값은 $@f(1)$이다. $@f(x)=nx^{n-1}+@c$에서 $n+@c=@L$이다. 따라서 $n=@V$이다.'.replace('@f', fp), key='극한식을 미분계수의 정의로 읽는다.', app='분자가 $f(x)-f(1)$ 꼴이 되도록 $f(x)$를 정한다.')
    n = g.randint(4, 6); k = g.randint(1, n); V = math.prod(k - i for i in range(1, n + 1) if i != k); must(close((math.prod(k + 1e-6 - i for i in range(1, n + 1))) / 1e-6, V, 1e-2)); E = ''.join(f'(x-{i})' for i in range(1, n + 1)); Q = r'\times'.join(f'({k - i})' if k < i else str(k - i) for i in range(1, n + 1) if i != k)
    return O(locals(), v=3, lv=4, q=r'함수 $f(x)=@E$에 대하여 $@f(@k)$의 값은?'.replace('@f', fp), val=V, lo=-999, w=[(-V, '음수인 인수의 개수를 잘못 셌다.', SG), (0, '$f(@k)$의 값을 구했다.', DR), (factorial(n - 1) if abs(V) != factorial(n - 1) else factorial(n), '인수의 절댓값을 $1$부터 차례로 곱했다.', '세기 실수')], sol=r'곱의 미분법으로 전개한 항 가운데 $(x-@k)$를 미분한 항만 $x=@k$에서 0이 아니다. $@f(@k)=@Q=@V$이다.'.replace('@f', fp), key='$f(x)=(x-k)g(x)$이면 $f^{\\prime}(k)=g(k)$이다.', app='$(x-k)$만 지우고 나머지 인수에 $k$를 넣는다.')


@tpl(G, A2, DF, 4, '절댓값이 있는 인수와 미분가능성', sa=True)
def absfac(g):
    f = g.randrange(2)
    if f == 0:
        a, b = cset(g, range(-5, 7), 2); s = g.randrange(2); V = -(a + b) if s == 0 else a * b; E = P([1, -(a + b), a * b])
        if a + b == 0 or a * b == 0: raise Reject
        return O(locals(), v=0, q=r'함수 $f(x)=|@E|(x+k)$가 미분가능하지 않은 점의 개수가 $1$이 되도록 하는 모든 상수 $k$의 값의 ' + ('합은?' if s == 0 else '곱은?'), val=V, lo=-99, w=[(a + b if s == 0 else -V, '$k$의 부호를 반대로 구했다.', SG), (-a, '두 경우 가운데 하나만 구했다.', CA), (-b, '두 경우 가운데 하나만 구했다.', CA), (a * b if s == 0 else -(a + b), '합과 곱을 바꾸어 구했다.', DR)], sol=r'$|@E|=|@A@B|$이므로 $f(x)$는 $x=@a,\; x=@b$에서만 미분가능하지 않을 수 있다. $x+k$가 $@X$ 또는 $@Y$이면 그 점에서는 제곱이 되어 미분가능하다. 따라서 $k=@m$ 또는 $k=@n$이고 구하는 값은 $@V$이다.'.replace('@A', par(a)).replace('@B', par(b)).replace('@X', lin(a)).replace('@Y', lin(b)).replace('@m', str(-a)).replace('@n', str(-b)), key='$|x-a|(x-a)$는 $x=a$에서 미분가능하다.', app='절댓값 안의 근과 같은 근을 가진 인수를 곱하면 꺾인 점이 사라진다.')
    p, r = nz(g, -4, 5), nz(g, -5, 6); c = g.choice([x for x in range(-3, 5) if x != p]); a, b = -(p + r), p * r; m = ev([1, a, b], c); V = a * b if abs(a * b) < 40 and a else a + b; ab = V == a * b and a
    if r == p or m == 0 or a == 0 or a * b == a + b: raise Reject
    return O(locals(), v=1, q=r'함수 $f(x)=(x^2+ax+b)|@X|$가 실수 전체의 집합에서 미분가능하고 $f(@c)=@{fc}$일 때, 두 상수 $a,b$에 대하여 '.replace('@X', lin(p)).replace('@{fc}', str(m * abs(c - p))) + ('$ab$' if ab else '$a+b$') + '의 값은?', val=V, lo=-999, w=[(-V if ab else b - a, '$a$의 부호를 반대로 구했다.', SG), (a + b if ab else a * b, '합과 곱을 바꾸어 구했다.', DR), (a, '$a$의 값만 구했다.', DR), (b, '$b$의 값만 구했다.', DR)], sol=r'$x=@p$에서 미분가능하려면 $x^2+ax+b$가 $@X$를 인수로 가져야 한다. $x^2+ax+b=(@X)(x-t)$라 하면 $f(@c)=(@d)(@c-t)\times@e=@{fc}$에서 $t=@r$이다. $a=@a,\; b=@b$이므로 구하는 값은 $@V$이다.'.replace('@X', lin(p)).replace('@d', str(c - p)).replace('@e', str(abs(c - p))).replace('@{fc}', str(m * abs(c - p))), key='$g(x)|x-p|$가 $x=p$에서 미분가능하려면 $g(p)=0$이어야 한다.', app='먼저 $x=p$를 근으로 넣어 인수를 하나 정한다.')


@tpl(G, A2, DF, 3, '두 함수의 극한 조건과 곱의 미분', sa=True)
def fgrel(g):
    f = g.randrange(3); p = nz(g, -3, 4); a, b, c, d = nz(g, -4, 6), nz(g, -4, 6), nz(g, -4, 6), nz(g, -4, 6); X = lin(p); L = lambda F_, u: f'\\displaystyle\\lim_{{x\\to{p}}}\\dfrac{{{F_}(x){co(-u, "")}}}{{{X}}}'
    if f == 0:
        V = a * d + b * c; A, B = L('f', a), L('g', c)
        return O(locals(), v=0, q=r'두 다항함수 $f(x), g(x)$가 $@A=@b,\; @B=@d$를 만족시킨다. 함수 $h(x)=f(x)g(x)$에 대하여 $h^{\prime}(@p)$의 값은?', val=V, lo=-999, w=[(b * d, '두 미분계수를 곱했다.', CF), (a * b + c * d, '함숫값과 미분계수의 짝을 잘못 지었다.', CF), (-a * d - b * c, '$f(@p),\\; g(@p)$의 값의 부호를 반대로 읽었다.', SG), (b + d, '두 미분계수를 더했다.', CF)], sol=r'분모가 0에 가까워지므로 $f(@p)=@a,\; g(@p)=@c$이고 $@f(@p)=@b,\; g^{\prime}(@p)=@d$이다. $h^{\prime}(@p)=@f(@p)g(@p)+f(@p)g^{\prime}(@p)=@!b\times@!c+@!a\times@!d=@V$이다.'.replace('@f', fp), key='$\\{f(x)g(x)\\}^{\\prime}=f^{\\prime}(x)g(x)+f(x)g^{\\prime}(x)$이다.', app='극한식 하나에서 함숫값과 미분계수를 모두 읽는다.')
    if f == 1:
        V = 2 * a * b; A = L('f', a)
        return O(locals(), v=1, q=r'다항함수 $f(x)$가 $@A=@b$를 만족시킬 때, 함수 $y=\{f(x)\}^2$의 $x=@p$에서의 미분계수는?', val=V, lo=-999, w=[(a * b, '같은 함수를 두 번 곱했으므로 항이 두 개라는 것을 놓쳤다.', MS), (b * b, '미분계수를 제곱했다.', CF), (2 * b, '함숫값 $f(@p)$를 곱하지 않았다.', MS), (-V, '$f(@p)$의 부호를 반대로 읽었다.', SG)], sol=r'$f(@p)=@a,\; @f(@p)=@b$이다. $\{f(x)f(x)\}^{\prime}=2f(x)@f(x)$이므로 구하는 값은 $2\times@!a\times@!b=@V$이다.'.replace('@f', fp), key='$\\{f(x)\\}^2$은 $f(x)f(x)$로 보고 곱의 미분법을 쓴다.', app='극한식에서 $f(p)$와 $f^{\\prime}(p)$를 먼저 읽는다.')
    s, m = a, b; k = nz(g, -3, 4); t = g.choice([2, 3]); G_ = f'g(x)=x^{t}{co(k, "")}'; gv, gd = p**t + k, t * p**(t - 1); V = m * gv + s * gd
    if gv == 0: raise Reject
    A = L('f', s)
    return O(locals(), v=2, q=r'다항함수 $f(x)$가 $@A=@m$을 만족시킨다. 함수 $@{G_}$에 대하여 $\displaystyle\lim_{h\to0}\dfrac{f(@p+h)g(@p+h)-f(@p)g(@p)}{h}$의 값은?', val=V, lo=-999, w=[(m * gd, '두 미분계수를 곱했다.', CF), (m * gv, '$f(@p)g^{\\prime}(@p)$를 더하지 않았다.', MS), (m * gv - s * gd, '두 항을 더하지 않고 뺐다.', SG), (s * gv, '함숫값끼리 곱했다.', CC)], sol=r'구하는 값은 함수 $f(x)g(x)$의 $x=@p$에서의 미분계수이다. $f(@p)=@s,\; @f(@p)=@m,\; g(@p)=@{gv},\; g^{\prime}(@p)=@{gd}$이므로 $@!m\times@!{gv}+@!s\times@!{gd}=@V$이다.'.replace('@f', fp), key='극한식이 곱한 함수의 미분계수의 정의임을 알아본다.', app='$f(x)g(x)$를 한 함수로 보면 식이 간단해진다.')


@tpl(G, A2, DF, 4, '도함수와의 관계식으로 함수 찾기', sa=True, w=1.2)
def dfind(g):
    f = g.randrange(3); a, b = nz(g, -4, 5), g.randint(-5, 7); c = g.choice([-2, -1, 1, 2, 3])
    if f == 0:
        E = P([2, 3 * a, a * a + 2 * b, a * b]); V = c * c + a * c + b; must(mul([1, a, b], [2, a]) == [2, 3 * a, a * a + 2 * b, a * b])
        return O(locals(), v=0, q=r'최고차항의 계수가 양수인 다항함수 $f(x)$가 모든 실수 $x$에 대하여 $f(x)@f(x)=@E$를 만족시킬 때, $f(@c)$의 값은?'.replace('@f', fp), val=V, lo=-999, w=[(c * c - a * c + b, '일차항의 계수의 부호를 반대로 구했다.', SG), (c * c + a * c + a * b, '상수항을 $@f(0)$으로 나누지 않았다.'.replace('@f', fp), OM), (2 * c + a, '$@f(@c)$의 값을 구했다.'.replace('@f', fp), DR)], sol=r'$f(x)$를 $n$차라 하면 왼쪽은 $2n-1$차이므로 $n=2$이고 최고차항의 계수는 $1$이다. $f(x)=x^2+px+q$를 넣어 계수를 견주면 $3p=@A,\; p^2+2q=@B$에서 $p=@a,\; q=@b$이다. 따라서 $f(@c)=@V$이다.'.replace('@A', str(3 * a)).replace('@B', str(a * a + 2 * b)), key='먼저 양변의 차수를 견주어 $f(x)$의 차수를 정한다.', app='높은 차수의 계수부터 차례로 비교한다.')
    if f == 1:
        k = a * a - 4 * b; V = c * c + a * c + b; m = 2 + a
        if k == 0: raise Reject
        return O(locals(), v=1, q=r'최고차항의 계수가 양수인 이차함수 $f(x)$가 모든 실수 $x$에 대하여 $\{@f(x)\}^2=4f(x)@K$를 만족시키고 $@f(1)=@m$일 때, $f(@c)$의 값은?'.replace('@f', fp).replace('@K', co(k, '')), val=V, lo=-999, w=[(c * c + a * c - b, '상수항의 부호를 반대로 구했다.', SG), (c * c + m * c + b, '$@f(1)$의 값을 일차항의 계수로 썼다.'.replace('@f', fp), CC), (c * c + a * c + k, '$@k$를 상수항으로 썼다.', CC)], sol=r'$f(x)=px^2+qx+r$라 하면 이차항에서 $4p^2=4p$이므로 $p=1$이다. $@f(1)=2+q=@m$에서 $q=@a$이고, 상수항에서 $q^2=4r@K$이므로 $r=@b$이다. 따라서 $f(@c)=@V$이다.'.replace('@f', fp).replace('@K', co(k, '')), key='항등식이므로 같은 차수의 계수가 서로 같다.', app='이차항, 일차항, 상수항의 순서로 견준다.')
    k = -(3 + a); must(3 + 2 * k + a == k); V = c**3 + k * c * c + a * c + b
    return O(locals(), v=2, q=r'다항함수 $f(x)$가 $f(x)=x^3+@f(1)x^2@A@B$를 만족시킬 때, $f(@c)$의 값은?'.replace('@f', fp).replace('@A', co(a, 'x')).replace('@B', co(b, '')), val=V, lo=-999, w=[(c**3 - k * c * c + a * c + b, '$@f(1)$의 부호를 반대로 구했다.'.replace('@f', fp), SG), (c**3 + (3 + a) * c * c * 1 + a * c + b if k != 3 + a else c**3, '$@f(1)$이 들어 있는 항을 미분하지 않았다.'.replace('@f', fp), MS), (c**3 + a * c + b, '$@f(1)x^2$ 항을 빠뜨렸다.'.replace('@f', fp), MS)], sol=r'$@f(1)=k$라 하면 $@f(x)=3x^2+2kx@S$이다. $x=1$을 넣으면 $k=3+2k@S$이므로 $k=@k$이다. 따라서 $f(@c)=@V$이다.'.replace('@f', fp).replace('@S', co(a, '')), key='$f^{\\prime}(1)$은 상수이므로 한 문자로 놓고 미분한다.', app='미분한 식에 $x=1$을 넣어 상수에 대한 방정식을 만든다.')


# ── 도함수의 활용 ────────────────────────────────────
@tpl(G, A2, AP, 4, '삼차함수의 그래프의 대칭', sa=True, w=1.3)
def cubsym(g):
    f = g.randrange(3); s = g.choice([1, 2, 3])
    if f == 0:
        m = g.randint(-3, 3); a, b, c = -3 * m, 3 * m * m - 3 * s * s, g.randint(-5, 5); E = P([1, a, b, c]); u, v = m - s, m + s; yu, yv = ev([1, a, b, c], u), ev([1, a, b, c], v); V = -2 * s * s; must(Fr(yv - yu, v - u) == V)
        return O(locals(), v=0, q=r'함수 $f(x)=@E$의 그래프에서 극대인 점을 $\mathrm{A}$, 극소인 점을 $\mathrm{B}$라 할 때, 직선 $\mathrm{AB}$의 기울기는?', val=V, lo=-99, w=[(-V, '극댓값과 극솟값의 차의 부호를 반대로 보았다.', SG), (yv - yu, '$x$좌표의 차로 나누지 않았다.', OM), (Fr(yv - yu, s), '$x$좌표의 차를 절반만 셌다.', OM), (0, '두 점에서 접선의 기울기가 0이므로 직선의 기울기도 0이라고 보았다.', CC)], sol=r'$@f(x)=3@A@B$이므로 $x=@u$에서 극대, $x=@v$에서 극소이다. $\mathrm{A}(@u,@{yu}),\; \mathrm{B}(@v,@{yv})$이므로 기울기는 $\dfrac{@{yv}-@!{yu}}{@v-@!u}=@V$이다.'.replace('@f', fp).replace('@A', par(u)).replace('@B', par(v)), key='극값을 갖는 두 점의 좌표를 구해 기울기를 계산한다.', app='극대인 점이 왼쪽, 극소인 점이 오른쪽이면 기울기는 음수이다.')
    if f == 1:
        k = g.choice([1, 2]); m = -2 * k * s**3; q = g.choice([x for x in range(1, 6) if x != s]); V = k * q**3 - 3 * k * s * s * q; must(k * s**3 - 3 * k * s**3 == m)
        return O(locals(), v=1, q=r'삼차함수 $f(x)$가 모든 실수 $x$에 대하여 $f(-x)=-f(x)$를 만족시키고, $x=@s$에서 극솟값 $@m$을 가질 때, $f(@q)$의 값은?', val=V, lo=-999, w=[(k * q**3 + 3 * k * s * s * q, '일차항의 계수의 부호를 반대로 구했다.', SG), (k * q**3, '일차항을 빠뜨렸다.', MS), (-m, '극댓값을 답했다.', DR), (q**3 - 3 * s * s * q if k > 1 else q**3 - s * s * q, '최고차항의 계수를 $1$로 보았다.' if k > 1 else '$@f(@s)=0$에서 $3$을 빠뜨렸다.'.replace('@f', fp), CN_)], sol=r'그래프가 원점에 대하여 대칭이므로 $f(x)=ax^3+bx$이다. $@f(@s)=0$에서 $b=@Ba$이고, $f(@s)=@m$에서 $a=@k$이다. $f(x)=@E$이므로 $f(@q)=@V$이다.'.replace('@f', fp).replace('@B', str(-3 * s * s)).replace('@E', P([k, 0, -3 * k * s * s, 0])), key='$f(-x)=-f(x)$인 삼차함수는 홀수 차수의 항만 가진다.', app='미지수가 두 개로 줄어드므로 극값 조건 두 개로 정해진다.')
    p, c = nz(g, -3, 4), nz(g, -6, 9); k = -3 * s * s; q = g.choice([x for x in range(-3, 6) if x not in (p, p + s, p - s)]); V = (q - p)**3 + k * (q - p) + c; M_ = 2 * s**3 + c
    return O(locals(), v=2, q=r'최고차항의 계수가 $1$인 삼차함수 $f(x)$가 다음 조건을 만족시킬 때, $f(@q)$의 값은?', box=[r'(가) 모든 실수 $x$에 대하여 $f(@p+x)+f(@{pm})=@{cc}$이다.'.replace('@{pm}', f'{p}-x').replace('@{cc}', str(2 * c)), r'(나) 함수 $f(x)$는 $x=@{ps}$에서 극소이다.'.replace('@{ps}', str(p + s))], val=V, lo=-999, w=[((q - p)**3 + k * (q - p) + 2 * c, '조건 (가)의 오른쪽 값을 $2$로 나누지 않았다.', OM), ((q - p)**3 + k * (q - p), '상수 $@c$를 더하지 않았다.', MS), ((q - p)**3 - k * (q - p) + c, '일차항의 계수의 부호를 반대로 구했다.', SG), (q**3 + k * q + c, '그래프의 대칭의 중심을 원점으로 보았다.', CC)], sol=r'조건 (가)에서 그래프는 점 $(@p,@c)$에 대하여 대칭이므로 $f(x)=@X^3+k@X@C$로 놓을 수 있다. 조건 (나)에서 $3\times@s^2+k=0$이므로 $k=@k$이다. 따라서 $f(@q)=@V$이다.'.replace('@X', par(p)).replace('@C', co(c, '')), key='$f(p+x)+f(p-x)=2c$이면 그래프는 점 $(p,c)$에 대하여 대칭이다.', app='대칭의 중심을 원점처럼 보면 홀수 차수의 항만 남는다.')


CN_ = '조건 누락'


@tpl(G, A2, AP, 4, '사차함수의 극값과 실근의 개수', sa=True, w=1.2)
def quart4(g):
    f = g.randrange(3)
    if f == 0:
        a, k, b = g.choice([1, 2, 3]), g.choice([1, 2, 3, 4]), g.randint(-5, 9); V = k * a**5; E = P([k, 0, -2 * k * a * a, 0, b])
        if a == 3 and k > 1: raise Reject
        return O(locals(), v=0, q=r'함수 $f(x)=@E$의 그래프에서 극값을 갖는 세 점을 꼭짓점으로 하는 삼각형의 넓이는?', val=V, lo=1, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (k * a**4, '밑변의 길이를 곱하지 않고 높이만 구했다.', DR), (Fr(V, 2), '밑변의 길이를 $@a$로 보았다.', OM)], sol=r'$@f(x)=@{fk}x(x+@a)(x-@a)$이므로 $x=0$에서 극대, $x=\pm@a$에서 극소이다. 극댓값은 $@b$, 극솟값은 $@{mn}$이므로 밑변의 길이는 $@{ta}$, 높이는 $@{h}$이다. 넓이는 $\dfrac12\times@{ta}\times@{h}=@V$이다.'.replace('@f', fp).replace('@{fk}', str(4 * k)).replace('@{mn}', str(b - k * a**4)).replace('@{ta}', str(2 * a)).replace('@{h}', str(k * a**4)), key='극값을 갖는 $x$의 값에서 함숫값을 구해 세 점의 좌표를 정한다.', app='짝수 차수의 항만 있으면 그래프는 $y$축에 대하여 대칭이다.')
    p, q = sorted([-g.choice([1, 2]), g.choice([1, 2, 3])]); 
    if p + q == 0 or (p, q) == (-2, 3): raise Reject
    C = [3, -4 * (p + q), 6 * p * q, 0, 0]; vp, vq = ev(C, p), ev(C, q); hi, lo_ = max(vp, vq), min(vp, vq); E = P(C)
    if f == 1:  # f(x)=k 의 서로 다른 네 실근: hi<k<0
        V = -hi - 1; cn = sum(1 for k in range(lo_ - 5, 6) if roots_(C[:4] + [-k], -5, 6, 881) == 4 and k not in (0, hi)); must(cn == V)
        if V < 1: raise Reject
        return O(locals(), v=1, q=r'방정식 $@E=k$가 서로 다른 네 실근을 갖도록 하는 정수 $k$의 개수는?', val=V, lo=1, w=[(-lo_ - 1, '두 극솟값 가운데 작은 쪽까지 셌다.', CC), (V + 2, '경계의 값까지 셌다.', '경계'), (V + 1, '경계의 값 하나를 넣어 셌다.', '경계')], sol=r'$f(x)=@E$라 하면 $@f(x)=12x@A@B$이다. 극댓값은 $f(0)=0$, 극솟값은 $f(@p)=@{vp},\; f(@q)=@{vq}$이다. 직선 $y=k$와 네 점에서 만나려면 $@{hi}<k<0$이므로 정수 $k$는 $@V$개이다.'.replace('@f', fp).replace('@A', par(p)).replace('@B', par(q)), key='두 극솟값 가운데 큰 쪽과 극댓값 사이에서 네 점과 만난다.', app='그래프의 골 두 개와 봉우리 하나의 높이를 먼저 적는다.')
    V = -lo_; x0 = p if vp == lo_ else q; must(min(ev(C, i / 50) for i in range(-400, 401)) >= lo_ - 1e-9)
    return O(locals(), v=2, lv=3, q=r'모든 실수 $x$에 대하여 부등식 $@E+k\ge0$이 성립하도록 하는 실수 $k$의 최솟값은?', val=V, lo=0, w=[(-hi, '두 극솟값 가운데 큰 쪽을 최솟값으로 보았다.', CC), (0, '$x=0$에서 최소라고 보았다.', CC), (lo_, '$k$의 부호를 반대로 구했다.', SG)], sol=r'$f(x)=@E$라 하면 $@f(x)=12x@A@B$이고 극솟값은 $f(@p)=@{vp},\; f(@q)=@{vq}$이다. 최솟값은 $@{lo_}$이므로 $k\ge@V$이다.'.replace('@f', fp).replace('@A', par(p)).replace('@B', par(q)), key='사차함수의 최솟값은 극솟값 가운데 가장 작은 값이다.', app='극소인 점이 두 개이면 두 값을 모두 구해 견준다.')


@tpl(G, A2, AP, 4, '구간의 끝에 따라 달라지는 최댓값', sa=True)
def maxint(g):
    f = g.randrange(2)
    if f == 0:
        p, d = g.choice([1, 2]), g.choice([1, 2, 3]); q = p + 2 * d; s = p + 3 * d; c = g.randint(-6, 6); C = [1, -3 * (p + q) // 2, 3 * p * q, c]
        if (p + q) % 2: raise Reject
        E = P(C); M_, m_ = ev(C, p), ev(C, q); V = s; must(ev(C, s) == M_ and all(ev(C, i * s / 200) <= M_ + 1e-9 for i in range(201)) and ev(C, s + .01) > M_)
        return O(locals(), v=0, q=r'닫힌구간 $[0,a]$에서 함수 $f(x)=@E$의 최댓값이 $f(@p)$가 되도록 하는 실수 $a$의 최댓값은?', val=V, lo=1, w=[(q, '극소가 되는 $x$의 값을 답했다.', CC), (p, '극대가 되는 $x$의 값을 답했다.', DR), (s + d, '극대에서 극소까지의 거리만큼 더 나아간 값을 구했다.', OM)], sol=r'$@f(x)=3@A@B$이므로 $x=@p$에서 극대이고 극댓값은 $@{M_}$이다. $f(x)=@{M_}$을 풀면 $(@X)^2(@Y)=0$이므로 $x=@s$에서 함숫값이 다시 $@{M_}$이 된다. 따라서 $@p\le a\le@s$이고 최댓값은 $@V$이다.'.replace('@f', fp).replace('@A', par(p)).replace('@B', par(q)).replace('@X', lin(p)).replace('@Y', lin(s)), key='극댓값과 같은 함숫값을 다시 갖는 $x$의 값을 찾는다.', app='극대인 점은 중근이 되므로 나머지 한 근만 구하면 된다.')
    k = g.choice([1, 2, 3]); b = g.randint(-6, 12); lo_, hi = g.choice([(-1, 2), (1, 4), (-1, 4), (0, 3)]); C = [k, -3 * k, 0, b]; vs = [ev(C, x) for x in ([lo_, hi] + [x for x in (0, 2) if lo_ < x < hi])]; M_, m_ = max(vs), min(vs); V = k + b; h = [u - b for u in vs]; hM, hm = max(h) // k, min(h) // k; fine = [ev(C, lo_ + (hi - lo_) * i / 300) for i in range(301)]; must(close(max(fine), M_, 1e-6) and min(fine) >= m_ - 1e-9)
    if V == 0: raise Reject
    return O(locals(), v=1, q=r'닫힌구간 $[@{lo_},@{hi}]$에서 함수 $f(x)=ax^3-3ax^2+b$의 최댓값이 $@{M_}$, 최솟값이 $@{m_}$일 때, 두 상수 $a,b$에 대하여 $a+b$의 값은? (단, $a>0$)', val=V, lo=-99, w=[(k - b if b else 2 * k, '$b$의 부호를 반대로 구했다.', SG), (b, '$b$의 값만 구했다.', DR), (k + M_ if M_ != b else k + m_, '최댓값을 $b$로 보았다.' if M_ != b else '최솟값을 $b$로 보았다.', CC)], sol=r'$@f(x)=3ax(x-2)$이다. 구간의 양 끝과 극값을 견주면 최댓값은 $@A$, 최솟값은 $@B$이다. $@A=@{M_},\; @B=@{m_}$에서 $a=@k,\; b=@b$이고 합은 $@V$이다.'.replace('@f', fp).replace('@A', co(hM, 'a', True) + ('+b' if hM else 'b')).replace('@B', co(hm, 'a', True) + ('+b' if hm else 'b')), key='닫힌구간에서는 극값과 양 끝의 함숫값을 모두 견준다.', app='$a>0$이므로 $a$의 계수만 보고 크기를 정할 수 있다.')


@tpl(G, A2, AP, 4, '최대·최소의 활용(넓이·부피·이익)', sa=True, w=1.4)
def optgeo(g):
    f = g.randrange(4)
    if f == 0:
        k = g.choice([1, 2, 3]); a = 3 * k; V = 2 * k**3; pl = Plot(-.6, a + .5, -.4, a * a / 4 * 1.12, 240, 170).cross(); t = 1.7 * k; h = t * (a - t); pl.curve(lambda x: x * (a - x), 0, a).poly([(0, 0), (t, h), (t, 0)], 'c2').dot(t, h, 'P', 9).text(t, 0, 'H', dy=14).text(a, 0, a, dy=14); fig = pl.out('포물선 위의 점 P에서 x축에 내린 수선의 발 H와 삼각형 OHP'); must(close(max((i / 1000 * a)**2 * (a - i / 1000 * a) / 2 for i in range(1001)), V, 1e-3))
        return O(locals(), v=0, fig=fig, q=r'그림과 같이 곡선 $y=x(@a-x)$ 위의 점 $\mathrm{P}(t,t(@a-t))$ $(0<t<@a)$에서 $x$축에 내린 수선의 발을 $\mathrm{H}$라 할 때, 삼각형 $\mathrm{OHP}$의 넓이의 최댓값은? (단, $\mathrm{O}$는 원점이다.)', val=V, lo=0, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (Fr(a**3, 16), '곡선의 꼭짓점에서 최대라고 보았다.', CC), (2 * k, '최대가 되는 $t$의 값을 답했다.', DR)], sol=r'넓이는 $S(t)=\dfrac12t^2(@a-t)$이고 $S^{\prime}(t)=\dfrac32t(@m-t)$이다. $t=@m$에서 최대이고 최댓값은 $\dfrac12\times@m^2\times@k=@V$이다.'.replace('@m', str(2 * k)), key='넓이를 한 문자의 식으로 나타내고 미분한다.', app='문자의 범위를 먼저 정한다.')
    if f == 1:
        k = g.choice([2, 4, 6, 8, 10]); S_ = 3 * k * k; V = k**3 // 2
        return O(locals(), v=1, q=r'밑면이 정사각형이고 뚜껑이 없는 직육면체 모양의 상자를 만들려고 한다. 상자의 겉넓이가 $@{S_}\;\mathrm{cm}^2$일 때, 이 상자의 부피의 최댓값은 몇 $\mathrm{cm}^3$인가? (단, 재료의 두께는 생각하지 않는다.)', val=V, lo=1, w=[(k**3, '높이를 밑면의 한 변의 길이와 같다고 보았다.', CC), (k, '최대가 되는 밑면의 한 변의 길이를 답했다.', DR), (Fr(S_ * k, 4), '옆면의 넓이를 구할 때 밑면의 넓이를 빼지 않았다.', MS)], sol=r'밑면의 한 변의 길이를 $x$, 높이를 $h$라 하면 $x^2+4xh=@{S_}$이다. 부피는 $x^2h=\dfrac{@{S_}x-x^3}{4}$이고 도함수는 $x=@k$에서 0이 된다. 이때 $h=@h$이므로 최댓값은 $@V$이다.'.replace('@h', str(k // 2)), key='겉넓이 조건으로 높이를 없애 부피를 한 문자의 식으로 만든다.', app='뚜껑이 없으므로 정사각형은 하나만 센다.')
    if f == 2:
        x0 = g.choice([4, 5, 6, 8, 10]); b = g.choice([3, 6, 9]); fx = g.choice([10, 20, 30, 50]); a = g.choice([x for x in range(3, 13, 3) if x < 2 * x0]); p = 3 * x0 * x0 - 2 * a * x0 + b; V = (p - b) * x0 - x0**3 + a * x0 * x0 - fx; C = P([1, -a, b, fx])
        if p <= b or V <= 0 or V > 999: raise Reject
        h = lambda x: p * x - ev([1, -a, b, fx], x); must(max(range(0, 60), key=h) == x0 and h(x0) == V)
        return O(locals(), v=2, q=r'어느 공장에서 하루에 어떤 제품 $x$개를 만드는 데 드는 비용이 $@C$만 원이고, 이 제품은 한 개에 $@p$만 원씩 모두 팔린다고 한다. 하루 이익이 최대일 때의 이익은 몇 만 원인가? (단, 이익은 판매 금액에서 비용을 뺀 값이다.)', val=V, lo=0, w=[(x0, '이익이 최대가 되는 제품의 개수를 답했다.', DR), (V + fx, '고정 비용 $@{fx}$만 원을 빼지 않았다.', MS), (p * x0, '판매 금액을 답했다.', DR)], sol=r'이익은 $@G$이다. 미분하면 $@H$이고 $x>0$에서 $x=@{x0}$일 때 0이 되며, 그 앞뒤에서 부호가 양에서 음으로 바뀐다. 최대 이익은 $@V$만 원이다.'.replace('@G', P([-1, a, p - b, -fx])).replace('@H', P([-3, 2 * a, p - b])), key='이익을 개수에 대한 식으로 나타내고 미분한다.', app='개수가 아니라 이익을 묻는지 확인한다.')
    k = g.choice([1, 2, 3]); a = 3 * k; V = 32 * k**3; pl = Plot(-a * 1.15, a * 1.15, -a * a * .08, a * a * 1.12, 250, 180).cross(); t = 1.3 * k; h = a * a - t * t; pl.curve(lambda x: a * a - x * x, -a, a).poly([(-a, 0), (-t, h), (t, h), (a, 0)], 'c2').text(-a, 0, 'A', dy=14).text(a, 0, 'B', dy=14).dot(t, h, 'C', 10).dot(-t, h, 'D', -10); fig = pl.out('포물선과 x축 위의 두 점 A, B, 포물선 위의 두 점 C, D로 만든 사다리꼴')
    must(close(max((a + t_ / 1000 * a) * (a * a - (t_ / 1000 * a)**2) for t_ in range(1001)), V, 1e-3))
    return O(locals(), v=3, fig=fig, q=r'그림과 같이 곡선 $y=@{sa}-x^2$이 $x$축과 만나는 두 점을 $\mathrm{A, B}$라 하자. 이 곡선 위의 두 점 $\mathrm{C, D}$에 대하여 사각형 $\mathrm{ABCD}$가 $x$축과 평행한 변 $\mathrm{CD}$를 갖는 사다리꼴일 때, 이 사다리꼴의 넓이의 최댓값은? (단, 두 점 $\mathrm{C, D}$의 $y$좌표는 양수이다.)'.replace('@{sa}', str(a * a)), val=V, lo=1, w=[(2 * V, '사다리꼴의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (a**3, '두 점 $\\mathrm{C, D}$가 꼭짓점에 모일 때 최대라고 보았다.', CC), (8 * k * k, '최대가 될 때의 높이를 답했다.', DR)], sol=r'$\mathrm{C}(t,@{sa}-t^2)$ $(0<t<@a)$이라 하면 넓이는 $S(t)=\dfrac12(@{ta}+2t)(@{sa}-t^2)=(@a+t)^2(@a-t)$이다. $S^{\prime}(t)=(@a+t)(@a-3t)$이므로 $t=@k$에서 최대이고 최댓값은 $@V$이다.'.replace('@{sa}', str(a * a)).replace('@{ta}', str(2 * a)), key='점의 좌표를 한 문자로 나타내 넓이를 식으로 쓴다.', app='$y$축에 대하여 대칭임을 이용하면 문자가 하나로 줄어든다.')


@tpl(G, A2, AP, 3, '기울기로 정해지는 접선', sa=True, w=1.2)
def tanpar(g):
    f = g.randrange(3)
    if f == 0:
        s, b, c = g.choice([1, 2, 3]), g.randint(-6, 6), g.randint(-5, 7); m = 3 * s * s + b; E = P([1, 0, b, c]); i1, i2 = c - 2 * s**3, c + 2 * s**3; V = 4 * s**3; must(i2 - i1 == V and ev([1, 0, b, c], s) - m * s == i1)
        if m == 0: raise Reject
        return O(locals(), v=0, q=r'곡선 $y=@E$의 접선 중에서 기울기가 $@m$인 두 직선의 $y$절편의 차는? (단, 큰 값에서 작은 값을 뺀다.)', val=V, lo=1, w=[(2 * s**3, '두 접선 가운데 하나의 $y$절편만 상수항과 견주었다.', CA), (2 * s, '두 접점의 $x$좌표의 차를 답했다.', DR), (abs(ev([1, 0, b, c], s) - ev([1, 0, b, c], -s)), '두 접점의 $y$좌표의 차를 답했다.', DR)], sol=r'$y^{\prime}=@D=@m$에서 $x=\pm@s$이다. $x=@s$에서의 접선의 $y$절편은 $@{i1}$, $x=-@s$에서의 접선의 $y$절편은 $@{i2}$이므로 차는 $@V$이다.'.replace('@D', P([3, 0, b])), key='기울기가 주어지면 도함수의 값이 그 기울기가 되는 접점부터 찾는다.', app='삼차함수에서는 기울기가 같은 접선이 두 개 나올 수 있다.')
    if f == 1:
        p, b, c = nz(g, -3, 3), g.randint(-5, 9), g.randint(-6, 6); C = [1, -3 * p, b, c]; m = b - 3 * p * p; y = ev(C, p); V = y - m * p; E = P(C); must(V == c + p**3)
        return O(locals(), v=1, q=r'곡선 $y=@E$의 접선 중에서 기울기가 최소인 접선의 $y$절편은?', val=V, lo=-99, w=[(m, '기울기의 최솟값을 답했다.', DR), (y, '접점의 $y$좌표를 답했다.', DR), (c, '곡선의 $y$절편을 답했다.', DR), (c - p**3, '접점의 $x$좌표의 부호를 반대로 구했다.', SG)], sol=r'$y^{\prime}=@D=3@X^2@M$이므로 $x=@p$에서 기울기가 최소이고 그 값은 $@m$이다. 접점은 $(@p,@y)$이므로 접선은 $y=@T$이고 $y$절편은 $@V$이다.'.replace('@D', P([3, -6 * p, b])).replace('@X', par(p)).replace('@M', co(m, '')).replace('@T', P([m, V]) if m else str(V)), key='접선의 기울기는 도함수의 값이므로 도함수가 최소가 되는 $x$를 찾는다.', app='이차식인 도함수를 완전제곱 꼴로 고친다.')
    p, d = g.randint(-2, 3), g.choice([1, 2, 3]); u, v = p - d, p + d; b, c = g.randint(-5, 9), g.randint(-6, 6); C = [1, -3 * p, b, c]; E = P(C); m = ev(dv(C), u); must(m == ev(dv(C), v)); V = v
    if p == 0 or u == 0: raise Reject
    return O(locals(), v=2, q=r'곡선 $y=@E$ 위의 서로 다른 두 점 $\mathrm{A, B}$에서의 접선이 서로 평행하다. 점 $\mathrm{A}$의 $x$좌표가 $@u$일 때, 점 $\mathrm{B}$의 $x$좌표는?', val=V, lo=-99, w=[(-u, '두 점이 $y$축에 대하여 대칭이라고 보았다.', CC), (p, '기울기가 최소가 되는 점의 $x$좌표를 답했다.', DR), (3 * p - u, '두 근의 합을 $x^2$의 계수로 구했다.', OM), (m, '접선의 기울기를 답했다.', DR)], sol=r'$y^{\prime}=@D$이고 두 점에서의 값이 서로 같으므로 두 $x$좌표의 합은 $@{sp}$이다. $@{sp}-@!u=@V$이다.'.replace('@D', P([3, -6 * p, b])).replace('@{sp}', str(2 * p)), key='접선이 평행하면 도함수의 값이 같다.', app='이차방정식의 두 근의 합을 이용하면 기울기를 구하지 않아도 된다.')


@tpl(G, A2, AP, 4, '두 함수의 값의 크기 비교와 부등식', sa=True)
def twoineq(g):
    f = g.randrange(2)
    if f == 0:
        a = g.choice([1, 2]); p, c = nz(g, -4, 5), g.randint(-6, 9); M_ = c; mn = -a**4; V = M_ - mn; E, H = P([1, 0, -2 * a * a, 0, 0]) + '+k', P([-1, 2 * p, c - p * p]); must(min(ev([1, 0, -2 * a * a, 0, 0], i / 100) for i in range(-300, 301)) + V >= max(ev([-1, 2 * p, c - p * p], i / 100) for i in range(-600, 701)) - 1e-6)
        return O(locals(), v=0, q=r'두 함수 $f(x)=@E,\; g(x)=@H$가 있다. 임의의 두 실수 $x_1, x_2$에 대하여 부등식 $f(x_1)\ge g(x_2)$가 성립하도록 하는 실수 $k$의 최솟값은?', val=V, lo=-99, w=[(M_, '함수 $f(x)$가 $x=0$에서 최소라고 보았다.', CC), (M_ + mn, '$f(x)$의 최솟값의 부호를 반대로 썼다.', SG), (-mn, '$g(x)$의 최댓값을 0으로 보았다.', MS)], sol=r'$f(x)$의 최솟값이 $g(x)$의 최댓값 이상이면 된다. $@f(x)=4x(x+@a)(x-@a)$이므로 $f(x)$의 최솟값은 $f(\pm@a)=k@{mm}$이고, $g(x)=-@X^2@C$의 최댓값은 $@c$이다. $k@{mm}\ge@c$에서 $k\ge@V$이다.'.replace('@f', fp).replace('@{mm}', co(mn, '')).replace('@X', par(p)).replace('@C', co(c, '')), key='서로 다른 $x$의 값에서 견주므로 최솟값과 최댓값을 견준다.', app='같은 $x$에서 비교하는 문제와 뜻이 다름을 확인한다.')
    p, q = g.choice([(1, 2), (1, 3), (2, 3), (1, 1), (2, 2)]); s = g.randint(-4, 6); C = [2, -3 * (p - 0) * 1, 0, 0]; r = p  # h=2x³-3px² → 최소 x=p: -p³
    b1, b2, d1 = g.randint(-4, 5), g.randint(-4, 5), g.randint(-6, 6); F_ = [2, b1, b2, d1]; H_ = [b1 + 3 * p, b2]; V = p**3 - d1
    if H_[0] == 0 or b1 == 0: raise Reject
    must(close(min(ev([2, -3 * p, 0, d1], i / 200) for i in range(0, 1200)), -p**3 + d1, 1e-3)); E, H = P(F_), P(H_ + [0]) + '-k'
    return O(locals(), v=1, q=r'$x\ge0$인 모든 실수 $x$에 대하여 부등식 $@E\ge@H$가 성립하도록 하는 실수 $k$의 최솟값은?', val=V, lo=-99, w=[(-d1, '$x=0$에서 최소라고 보았다.', CC), (-V, '$k$의 부호를 반대로 구했다.', SG), (p**3, '상수항 $@{d1}$을 빠뜨렸다.' if d1 else '극솟값을 다시 확인한다.', MS)], sol=r'한쪽으로 모아 $h(x)=@T+k$라 하면 $h^{\prime}(x)=6x(x-@p)$이므로 $x\ge0$에서 $x=@p$일 때 최소이다. 최솟값 $h(@p)=k@N\ge0$에서 $k\ge@V$이다.'.replace('@T', P([2, -3 * p, 0, d1])).replace('@N', co(d1 - p**3, '')), key='두 식의 차를 한 함수로 놓고 그 최솟값이 0 이상이 되게 한다.', app='$x\\ge0$이라는 범위에서 최솟값을 찾는다.')


@tpl(G, A2, AP, 2, '위로 던진 물체의 움직임', sa=True)
def throwup(g):
    f = g.randrange(3); t0 = g.choice([1, 2, 3, 4]); v0 = 10 * t0; h0 = g.choice([0, 5, 10, 15, 20, 25, 40, 45, 60]); H = f'h={"" if not h0 else str(h0) + "+"}{v0}t-5t^2'; D = r'지면으로부터 @{hs} 위로 던진 물체의 $t$초 후의 높이를 $h$ m라 하면 $@H$이다. '.replace('@{hs}', '높이가 $%d$ m인 곳에서 초속 $%d$ m로 똑바로' % (h0, v0) if h0 else '초속 $%d$ m로 똑바로' % v0)
    D = D.replace('지면으로부터 초속', '지면에서 초속')
    if f == 0:
        V = h0 + 5 * t0 * t0; return O(locals(), v=0, q=D + '이 물체가 가장 높이 올라갔을 때의 지면으로부터의 높이는 몇 m인가?', val=V, lo=1, w=[(V - h0 if h0 else V * 2, '처음 높이를 더하지 않았다.' if h0 else '떨어지는 거리까지 더했다.', MS), (h0 + v0 * t0, '$5t^2$을 빼지 않았다.', MS), (t0, '가장 높이 올라갈 때까지 걸린 시간을 답했다.', DR)], sol=r'속도는 $\dfrac{dh}{dt}=@{v0}-10t$이고 $t=@{t0}$일 때 0이 된다. 이때의 높이는 $@V$ m이다.', key='가장 높은 곳에서 속도는 0이다.', app='위치를 미분하면 속도이다.')
    if f == 1:
        r = isqrt(v0 * v0 + 20 * h0)
        if r * r != v0 * v0 + 20 * h0 or not h0: raise Reject
        V = -r; T1 = Fr(v0 + r, 10); return O(locals(), v=1, lv=3, q=D + '이 물체가 지면에 떨어지는 순간의 속도는 몇 m/초인가?', val=V, lo=-99, w=[(-v0, '처음 높이로 되돌아온 순간의 속도를 구했다.', CC), (r, '떨어지는 방향의 속도가 음수임을 놓쳤다.', SG), (0, '지면에 닿으면 속도가 0이라고 보았다.', CC)], sol=r'$h=0$에서 $t^2-@at-@b=0$이고 $t>0$이므로 $t=@{T1}$이다. 속도는 $@{v0}-10t$이므로 $@{v0}-@c=@V$ (m/초)이다.'.replace('@a', str(2 * t0)).replace('@b', str(h0 // 5)).replace('@c', F(10 * T1)), key='지면에 떨어지는 순간은 높이가 0인 때이다.', app='먼저 시각을 구한 뒤 속도의 식에 넣는다.')
    k = g.choice([x for x in range(0, t0)]); y = h0 + v0 * k - 5 * k * k; V = 2 * (t0 - k)
    if not k: raise Reject
    return O(locals(), v=2, lv=3, q=D + '이 물체의 높이가 $@y$ m 이상인 시간은 몇 초 동안인가?', val=V, lo=1, w=[(t0 - k, '올라가는 동안의 시간만 셌다.', CA), (k, '처음으로 그 높이에 이르는 시각을 답했다.', DR), (2 * t0 - k, '다시 그 높이로 내려오는 시각을 답했다.', DR)], sol=r'$@R\ge@y$를 정리하면 $(t-@k)(t-@m)\le0$이므로 $@k\le t\le@m$이다. 따라서 $@V$초 동안이다.'.replace('@R', H[2:]).replace('@m', str(2 * t0 - k)), key='높이의 조건을 이차부등식으로 바꾸어 푼다.', app='가장 높은 때를 가운데에 두고 앞뒤로 같은 시간이다.')


@tpl(G, A2, AP, 4, '실근의 개수가 달라지는 값과 삼차함수', sa=True, w=1.1)
def gtjump(g):
    s = g.choice([1, 2, 3]); d = 4 * s**3; m = g.randint(-9, 9); M_ = m + d; f = g.randrange(2); q = g.choice([-2, -1, 1, 2, 4, 5]); D = '최고차항의 계수가 $1$인 삼차함수 $f(x)$에 대하여 방정식 $f(x)=t$의 서로 다른 실근의 개수를 $g(t)$라 하자. 함수 $g(t)$는 $t=@m,\\; t=@{M_}$에서만 불연속이고 '
    if f == 0:
        r = 3 * s; V = q * q * (q - r) + M_
        if q in (0, r): raise Reject
        must(ev([1, -r, 0, M_], 2 * s) == m)
        return O(locals(), v=0, lv=5, q=D + r'$f(0)=f(p)=@{M_}$ $(p>0)$일 때, $f(@q)$의 값은?', val=V, lo=-999, w=[(q * q * (q - r) + m, '극댓값과 극솟값을 바꾸어 썼다.', CC), (q * (q - r)**2 + M_, '극대인 점을 $x=p$로 보았다.', CC), (q * q * (q - 2 * s) + M_, '극소가 되는 $x$의 값을 $p$로 보았다.', CC), (q * q * (q + r) + M_, '$p$의 부호를 반대로 썼다.', SG)], sol=r'불연속인 두 값은 극솟값 $@m$과 극댓값 $@{M_}$이다. $f(0)=f(p)$가 극댓값이고 $p>0$이므로 $f(x)-@!{M_}=x^2(x-p)$이다. 이 함수는 $x=\dfrac{2p}3$에서 극소이고 극댓값과 극솟값의 차는 $\dfrac{4p^3}{27}=@d$이므로 $p=@r$이다. 따라서 $f(@q)=@V$이다.', key='직선 $y=t$와의 교점의 개수는 극값에서 바뀐다.', app='극댓값을 한 번 더 갖는 점까지의 거리는 극대와 극소 사이 거리의 $\\dfrac32$배이다.')
    c = g.randint(-3, 4); mid = Fr(m + M_, 2); V = (q - c)**3 - 3 * s * s * (q - c) + (m + M_) // 2
    if (m + M_) % 2 or q in (c, c + s, c - s) or c == 0: raise Reject
    return O(locals(), v=1, lv=5, q=D + r'$f(x)$는 $x=@{cs}$에서 극대일 때, $f(@q)$의 값은?'.replace('@{cs}', str(c - s)), val=V, lo=-999, w=[((q - c)**3 - 3 * s * s * (q - c), '극댓값과 극솟값의 평균을 더하지 않았다.', MS), ((q - c + 2 * s)**3 - 3 * s * s * (q - c + 2 * s) + (m + M_) // 2, '극소인 점을 극대인 점으로 보았다.', CC), ((q - c)**3 + 3 * s * s * (q - c) + (m + M_) // 2, '일차항의 부호를 반대로 구했다.', SG)], sol=r'극솟값은 $@m$, 극댓값은 $@{M_}$이다. 극대와 극소인 $x$의 값의 차를 $2k$라 하면 최고차항의 계수가 $1$이므로 극값의 차는 $4k^3=@d$이고 $k=@s$이다. 극소인 $x$의 값은 $@{c2}$이고 그래프의 대칭의 중심은 점 $(@c,@{mid})$이다. $f(x)=@X^3-@T@X@C$이므로 $f(@q)=@V$이다.'.replace('@{c2}', str(c + s)).replace('@X', par(c)).replace('@T', str(3 * s * s)).replace('@C', co(mid, '')), key='최고차항의 계수가 $1$인 삼차함수의 극값의 차는 극값을 갖는 두 $x$의 값의 차로 정해진다.', app='극대와 극소인 점의 가운데 점을 중심으로 식을 세운다.')


# ── 부정적분과 정적분 ──────────────────────────────────
@tpl(G, A3, IN, 3, '구간을 옮기고 이어 붙이는 정적분', sa=True, w=1.3)
def intshift(g):
    f = g.randrange(3); a, b, c = g.choice([1, 2, 3]) * 3, g.randint(-4, 4) * 2, g.randint(-5, 6); C = [a, b, c]; E = P(C)
    if f == 0:
        k, u, w_ = nz(g, -4, 5), g.randint(-2, 2), g.choice([1, 2, 3]); lo_, hi = u + k, u + w_ + k; V = integ(C, u, u + w_); must(close(num(lambda x: ev(C, x - k), lo_, hi), V))
        return O(locals(), v=0, q=r'함수 $f(x)=@E$에 대하여 $@I$의 값은?'.replace('@I', I_(lo_, hi, f'f(x{co(-k, "")})')), val=V, lo=-999, w=[(integ(C, lo_, hi), '$f(x@K)$를 $f(x)$로 보고 계산했다.'.replace('@K', co(-k, '')), DR), (integ(C, lo_ + k, hi + k), '구간을 옮기는 방향을 반대로 했다.', SG), (ev(C, u + w_) - ev(C, u), '적분하지 않고 함숫값의 차를 구했다.', CF)], sol=r'$y=f(x@K)$의 그래프는 $y=f(x)$의 그래프를 $x$축의 방향으로 $@k$만큼 평행이동한 것이다. 따라서 주어진 값은 $@J$와 같고 $@V$이다.'.replace('@K', co(-k, '')).replace('@J', I_(u, u + w_, 'f(x)')), key='그래프와 구간을 함께 평행이동하면 정적분의 값은 같다.', app='식을 전개하지 말고 구간을 옮긴다.')
    if f == 1:
        n = g.randint(3, 8); V = integ(C, 0, n); T = lambda i: I_(i, i + 1, 'f(x)'); S1 = T(0) + '+' + T(1) + r'+\cdots+' + T(n - 1); must(sum(integ(C, i, i + 1) for i in range(n)) == V)
        return O(locals(), v=1, lv=2, q=r'함수 $f(x)=@E$에 대하여 $@{S1}$의 값은?', val=V, lo=-999, w=[(integ(C, 0, n - 1), '마지막 구간을 빠뜨렸다.', '세기 실수'), (integ(C, 0, 1) * n, '모든 구간에서 정적분의 값이 같다고 보았다.', CC), (sum(ev(C, i) for i in range(1, n + 1)), '적분하지 않고 함숫값을 더했다.', CF)], sol=r'이웃한 구간의 정적분을 이으면 $@J$이다. 부정적분에 $x=@n$을 넣으면 값은 $@V$이다.'.replace('@J', I_(0, n, 'f(x)')), key='$\\displaystyle\\int_a^cf(x)\\,dx+\\int_c^bf(x)\\,dx=\\int_a^bf(x)\\,dx$이다.', app='구간이 이어지는지 확인하고 한 번에 계산한다.')
    p, q = g.randint(1, 5), g.randint(-3, 6); n = g.randint(4, 10); an = [p, p + q] ; V = sum(integ([2 * p, q], i, i + 1) for i in range(1, n + 1)); X = P([2 * p, q]); must(V == p * n * (n + 1) + (p + q) * n - 0 * n)
    return O(locals(), v=2, lv=3, q=r'자연수 $n$에 대하여 $a_n=\displaystyle\int_n^{n+1}(@X)\,dx$라 할 때, $\displaystyle\sum_{k=1}^{@n}a_k$의 값은?', val=V, lo=-999, w=[(integ([2 * p, q], 0, n), '적분 구간을 $0$부터 $@n$까지로 보았다.', DR), (integ([2 * p, q], 1, n), '마지막 구간을 빠뜨렸다.', '세기 실수'), (sum(2 * p * i + q for i in range(1, n + 1)), '적분하지 않고 함숫값을 더했다.', CF)], sol=r'$\displaystyle\sum_{k=1}^{@n}a_k=@J$이다. 부정적분은 $@G$이므로 값은 $@V$이다.'.replace('@J', I_(1, n + 1, f'({X})')).replace('@G', P([p, q, 0])), key='이어지는 구간의 정적분을 하나로 합친다.', app='$k=1$일 때의 아래끝과 $k=n$일 때의 위끝을 확인한다.')


@tpl(G, A3, IN, 3, '곱의 미분법을 거꾸로 쓰는 정적분', sa=True, w=1.2)
def intprod(g):
    f = g.randrange(3); a, b = g.choice([(0, 1), (0, 2), (1, 2), (1, 3), (-1, 2), (0, 3), (-2, 1)]); fa, fb = nz(g, -4, 6), nz(g, -4, 7); D = r'미분가능한 함수 $f(x)$가 $f(@a)=@{fa},\; f(@b)=@{fb}$를 만족시키고 $@f(x)$가 연속일 때, '.replace('@f', fp)
    if fa == fb: raise Reject
    if f == 0:
        V = b * fb - a * fa
        return O(locals(), v=0, q=D + '$' + I_(a, b, r'\{f(x)+x@f(x)\}'.replace('@f', fp)) + '$의 값은?', val=V, lo=-99, w=[(fb - fa, '$x$를 곱하지 않고 함숫값의 차만 구했다.', MS), (b * fb + a * fa if a else (b + 1) * fb, '아래끝에서의 값을 빼지 않았다.' if a else '위끝의 값을 하나 크게 넣었다.', SG), (b * fa - a * fb, '두 끝의 함숫값을 바꾸어 넣었다.', CC)], sol=r'$\{xf(x)\}^{\prime}=f(x)+x@f(x)$이므로 정적분의 값은 $@b\times@!{fb}-@!a\times@!{fa}=@V$이다.'.replace('@f', fp), key='피적분함수가 어떤 곱의 도함수인지 알아본다.', app='$f(x)$의 식을 몰라도 양 끝의 값만으로 구할 수 있다.')
    if f == 1:
        V = fb * fb - fa * fa
        if V == 0: raise Reject
        return O(locals(), v=1, q=D + '$' + I_(a, b, '2f(x)' + fp + '(x)') + '$의 값은?', val=V, lo=-999, w=[(2 * (fb - fa), '$f(x)$를 상수처럼 보고 함숫값의 차만 구했다.', CF), ((fb - fa)**2, '차를 제곱했다.', CF), (-V, '위끝과 아래끝을 바꾸어 넣었다.', SG), (2 * V, '계수 $2$를 한 번 더 곱했다.', OM)], sol=r'$[\{f(x)\}^2]^{\prime}=2f(x)@f(x)$이므로 정적분의 값은 $\{f(@b)\}^2-\{f(@a)\}^2=@!{fb}^2-@!{fa}^2=@V$이다.'.replace('@f', fp), key='$\\{f(x)\\}^2$의 도함수는 $2f(x)f^{\\prime}(x)$이다.', app='곱의 미분법에서 같은 함수를 두 번 곱한 경우이다.')
    ga, gb = nz(g, -4, 5), nz(g, -4, 5); V = fb * gb - fa * ga; K = nz(g, -6, 9)
    if ga == gb or V == K: raise Reject
    Z = V - K
    return O(locals(), v=2, lv=4, q=r'두 다항함수 $f(x), g(x)$가 $f(@a)=@{fa},\; f(@b)=@{fb},\; g(@a)=@{ga},\; g(@b)=@{gb}$를 만족시키고 $@I=@K$일 때, $@J$의 값은?'.replace('@I', I_(a, b, fp + '(x)g(x)')).replace('@J', I_(a, b, 'f(x)g^{\\prime}(x)')), val=Z, lo=-999, w=[(K - V, '두 정적분의 합에서 빼는 순서를 바꾸었다.', SG), (V, '주어진 정적분의 값을 빼지 않았다.', MS), (V + K, '주어진 정적분의 값을 빼지 않고 더했다.', SG)], sol=r'$\{f(x)g(x)\}^{\prime}=@f(x)g(x)+f(x)g^{\prime}(x)$이므로 두 정적분의 합은 $f(@b)g(@b)-f(@a)g(@a)=@V$이다. 따라서 구하는 값은 $@V-@!K=@Z$이다.'.replace('@f', fp), key='두 정적분을 더하면 곱의 도함수의 정적분이 된다.', app='하나를 알면 나머지는 양 끝의 함숫값으로 구한다.')


@tpl(G, A3, IN, 4, '정적분이 들어 있는 등식에서 함수 찾기', sa=True, w=1.3)
def selfint(g):
    f = g.randrange(3)
    if f == 0:
        p, b = nz(g, -3, 4) * 3, g.randint(-6, 8); k = 2 * (Fr(p, 3) + b); c = g.choice([-2, -1, 2, 3])  # f=px²+kx+b, k=∫0^1 f = p/3+k/2+b
        V = p * c * c + k * c + b
        if k == 0 or k.denominator > 1: raise Reject
        must(integ([p, k, b], 0, 1) == k); A = co(p, 'x^2', True)
        return O(locals(), v=0, q=r'다항함수 $f(x)$가 $f(x)=@A+x\displaystyle\int_0^1f(t)\,dt@B$를 만족시킬 때, $f(@c)$의 값은?'.replace('@B', co(b, '')), val=V, lo=-999, w=[(p * c * c - k * c + b, '정적분의 값의 부호를 반대로 구했다.', SG), (p * c * c + k + b, '정적분의 값에 $x$를 곱하지 않았다.', MS), (p * c * c + (Fr(p, 3) + b) * c + b, '적분할 때 $kx$ 항을 빠뜨렸다.', MS), (k, '정적분의 값을 답했다.', DR)], sol=r'$\displaystyle\int_0^1f(t)\,dt=k$라 하면 $f(x)=@A+kx@B$이다. $k=@{p3}+\dfrac k2@B$에서 $k=@k$이다. 따라서 $f(@c)=@V$이다.'.replace('@B', co(b, '')).replace('@{p3}', F(Fr(p, 3))), key='위끝과 아래끝이 상수인 정적분은 상수이므로 한 문자로 놓는다.', app='놓은 식을 다시 적분해 문자에 대한 방정식을 만든다.')
    if f == 1:
        a, p, c = nz(g, -3, 4), g.choice([1, 2, 3]), g.choice([-2, -1, 1, 2, 3, 4])  # x f(x) = 2a' x³ + b x² + ∫1^x f → f' = 6a'x+2b
        q = nz(g, -4, 5); f1 = 2 * p + q; K = f1 - 3 * p - 2 * q; F_ = [3 * p, 2 * q, K]; V = ev(F_, c); must(close(c * ev(F_, c) - (2 * p * c**3 + q * c * c), float(integ(F_, 1, c)), 1e-6)); A = P([2 * p, q, 0, 0]); 
        if c == 1: raise Reject
        return O(locals(), v=1, lv=5, q=r'다항함수 $f(x)$가 모든 실수 $x$에 대하여 $xf(x)=@A+\displaystyle\int_1^xf(t)\,dt$를 만족시킬 때, $f(@c)$의 값은?', val=V, lo=-999, w=[(ev([3 * p, 2 * q, 0], c), '적분 상수를 빠뜨렸다.', MS), (ev([3 * p, 2 * q, f1], c), '$f(1)$의 값을 적분 상수로 썼다.', CC), (ev([6 * p, 2 * q], c), '$@f(@c)$의 값을 답했다.'.replace('@f', fp), DR)], sol=r'양변에 $x=1$을 넣으면 $f(1)=@{f1}$이다. 양변을 미분하면 $f(x)+x@f(x)=@D+f(x)$이므로 $@f(x)=@H$이다. $f(x)=@N+C$이고 $f(1)=@{f1}$에서 $C=@K$이다. 따라서 $f(@c)=@V$이다.'.replace('@f', fp).replace('@D', P([6 * p, 2 * q, 0])).replace('@H', P([6 * p, 2 * q])).replace('@N', P([3 * p, 2 * q, 0])), key='위끝이 $x$인 정적분은 미분하면 피적분함수가 된다.', app='미분한 식과, 위끝과 아래끝을 같게 한 식 두 개를 쓴다.')
    a, b = nz(g, -3, 4), nz(g, -4, 5); u = nz(g, -2, 3); k = -(u**3 + a * u * u + b * u); C = [3, 2 * a, b]; V = k + ev(C, u) if g.random() < .5 else None
    c = g.choice([-1, 1, 2]); V = k + ev(C, c); must(integ(C, u, u) == 0 and ev([1, a, b, k], u) == 0); E = P([1, a, b, 0]) + '+k'
    return O(locals(), v=2, lv=3, q=r'다항함수 $f(x)$가 모든 실수 $x$에 대하여 $\displaystyle\int_{@u}^xf(t)\,dt=@E$를 만족시킬 때, $k+f(@c)$의 값은? (단, $k$는 상수이다.)', val=V, lo=-999, w=[(ev(C, c) - k, '$k$의 부호를 반대로 구했다.', SG), (ev(C, c), '$k$의 값을 더하지 않았다.', DR), (k + ev([1, a, b, 0], c), '미분하지 않고 오른쪽 식에 바로 넣었다.', CF)], sol=r'양변에 $x=@u$를 넣으면 왼쪽이 0이므로 $k=@k$이다. 양변을 미분하면 $f(x)=@D$이고 $f(@c)=@y$이다. 합은 $@V$이다.'.replace('@D', P(C)).replace('@y', str(ev(C, c))), key='위끝과 아래끝이 같으면 정적분의 값은 0이다.', app='$x$에 아래끝을 넣은 식과 양변을 미분한 식을 함께 쓴다.')


@tpl(G, A3, IN, 3, '정적분 조건 두 개로 정하는 함수', sa=True)
def twocond(g):
    f = g.randrange(2)
    if f == 0:
        a, b = nz(g, -5, 6), nz(g, -5, 6); u = g.choice([1, 2, 3]); I1, I2 = integ([a, b], -u, u), integ([a, b, 0], -u, u); c = g.choice([-3, -2, 2, 3, 4]); V = a * c + b
        return O(locals(), v=0, q=r'일차함수 $f(x)$가 $@I=@{I1},\; @J=@{I2}$를 만족시킬 때, $f(@c)$의 값은?'.replace('@I', I_(-u, u, 'f(x)')).replace('@J', I_(-u, u, 'xf(x)')), val=V, lo=-999, w=[(b * c + a, '기울기와 $y$절편을 바꾸어 썼다.', CC), (-a * c + b, '기울기의 부호를 반대로 구했다.', SG), (a * c + 2 * u * b, '상수항을 적분 구간의 길이로 나누지 않았다.', OM)], sol=r'$f(x)=px+q$라 하면 첫 번째 정적분은 $@{tu}q$, 두 번째 정적분은 $@T p$이다. $q=@b,\; p=@a$이므로 $f(@c)=@V$이다.'.replace('@{tu}', str(2 * u)).replace('@T ', F(Fr(2 * u**3, 3))), key='구간이 원점에 대하여 대칭이면 홀수 차수의 항은 0이 된다.', app='첫 번째 조건은 상수항만, 두 번째 조건은 일차항만 남긴다.')
    a, b = nz(g, -4, 5) * 2, nz(g, -6, 7); u, v = g.choice([(1, 2), (1, 3), (2, 3), (1, -1)]); C = [3, a, b]; I1, I2 = integ(C, 0, u), integ(C, 0, v); V = a + b if g.random() < .5 else ev(C, 1); s = V == a + b
    must(close(num(lambda x: ev(C, x), 0, u), I1))
    return O(locals(), v=1, q=r'함수 $f(x)=3x^2+ax+b$가 $@I=@{I1},\; @J=@{I2}$를 만족시킬 때, '.replace('@I', I_(0, u, 'f(x)')).replace('@J', I_(0, v, 'f(x)')) + ('두 상수 $a,b$에 대하여 $a+b$의 값은?' if s else '$f(1)$의 값은? (단, $a,b$는 상수이다.)'), val=V, lo=-999, w=[((Fr(a, 2) + b) + (0 if s else 3), '$ax$를 적분할 때 $2$로 나누지 않았다.', OM), (b - a + (0 if s else 3), '$a$의 부호를 반대로 구했다.', SG), (a + b + 3 if s else a + b, '이차항의 계수까지 더했다.' if s else '이차항의 계수를 더하지 않았다.', DR)], sol=r'$\displaystyle\int_0^kf(x)\,dx=k^3+\dfrac a2k^2+bk$이다. $k=@u$와 $k=@v$를 넣은 두 식을 연립하면 $a=@a,\; b=@b$이다. 구하는 값은 $@V$이다.', key='정적분의 값마다 미지수에 대한 식이 하나씩 나온다.', app='부정적분을 먼저 써 두고 위끝만 바꾸어 넣는다.')


@tpl(G, A3, IN, 3, '도함수가 주어진 함수의 결정', sa=True, w=1.2)
def findf2(g):
    f = g.randrange(3)
    if f == 0:
        p = g.choice([1, 2, 3]); m, n = g.choice([2, 4, 6]), nz(g, -3, 6); y0 = g.randint(-5, 9); q = p + g.choice([1, 2, 3]); k2 = Fr(m * p * p, 2) + y0 - n * p; V = n * q + k2; D = r'\begin{cases}@M&(x<@p)\\@n&(x>@p)\end{cases}'.replace('@M', co(m, 'x', True)).replace('@p', str(p)).replace('@n', str(n)); must(close(y0 + num(lambda x: m * x, 0, p) + n * (q - p), V))
        return O(locals(), v=0, q=r'실수 전체의 집합에서 연속인 함수 $f(x)$의 도함수가 $@f(x)=@D$이고 $f(0)=@{y0}$일 때, $f(@q)$의 값은?'.replace('@f', fp), val=V, lo=-999, w=[(n * q + y0, '$x=@p$에서 연속이 되도록 적분 상수를 다시 정하지 않았다.', CN_), (Fr(m * q * q, 2) + y0, '$x>@p$인 범위에서도 처음 식을 썼다.', CA), (n * (q - p) + Fr(m * p * p, 2), '$f(0)$의 값을 더하지 않았다.', MS)], sol=r'$x<@p$일 때 $f(x)=@A@Y$이므로 $x=@p$에서의 값은 $@{yp}$이다. $x>@p$일 때 $f(x)=@N+C$이고 $x=@p$에서 연속이므로 $C=@{k2}$이다. 따라서 $f(@q)=@V$이다.'.replace('@A', co(Fr(m, 2), 'x^2', True)).replace('@Y', co(y0, '')).replace('@{yp}', F(Fr(m * p * p, 2) + y0)).replace('@N', co(n, 'x', True)), key='구간마다 적분 상수가 다르므로 연속 조건으로 이어 준다.', app='값을 아는 쪽부터 차례로 이어 간다.')
    if f == 1:
        a, b = nz(g, -4, 5), g.randint(-5, 6); C = [1, a, b, 0]; k = g.randint(-6, 7); u, v = 0, nz(g, -2, 3); c = g.choice([x for x in (-1, 1, 2, 3) if x != v]); y1 = ev(C, v) + k; V = ev(C, c) + k; Dq = f'3x^2{co(2 * a, "x")}+m'
        return O(locals(), v=1, q=r'곡선 $y=f(x)$ 위의 임의의 점 $(x,f(x))$에서의 접선의 기울기가 $@{Dq}$이다. 이 곡선이 두 점 $(0,@k),\; (@v,@{y1})$을 지날 때, $f(@c)$의 값은? (단, $m$은 상수이다.)', val=V, lo=-999, w=[(ev([1, a, -b, k], c), '$m$의 부호를 반대로 구했다.', SG), (ev([1, a, 0, k], c), '$m$이 들어 있는 항을 빠뜨렸다.', MS), (ev([1, 2 * a, b, k], c), '이차항을 적분할 때 $2$로 나누지 않았다.', OM), (V - k, '적분 상수를 더하지 않았다.', MS)], sol=r'$f(x)=@G+mx+C$이고 $f(0)=@k$에서 $C=@k$이다. $f(@v)=@{y1}$에서 $m=@b$이다. 따라서 $f(@c)=@V$이다.'.replace('@G', P([1, a, 0, 0])), key='접선의 기울기는 도함수이므로 적분하면 함수가 된다.', app='지나는 점마다 식이 하나씩 나온다.')
    p, q = g.choice([1, 2, 3]), nz(g, -4, 5); K = g.randint(-5, 8); c = g.choice([-2, -1, 2, 3])  # F = x f − 2p x³ − q x² → f' = 6p x + 2q
    f1 = 3 * p + 2 * q + K; V = ev([3 * p, 2 * q, K], c); G_ = P([-2 * p, -q, 0, 0]); FF = [p, q, K]; must(all(close(ev([p, q, K, 5], x + 1e-6) - ev([p, q, K, 5], x), 1e-6 * ev([3 * p, 2 * q, K], x), 1e-9) for x in (0, 1, 2)))
    return O(locals(), v=2, lv=4, q=r'다항함수 $f(x)$의 한 부정적분 $F(x)$에 대하여 $F(x)=xf(x)@{G2}$이고 $f(1)=@{f1}$일 때, $f(@c)$의 값은?'.replace('@{G2}', G_), val=V, lo=-999, w=[(ev([3 * p, 2 * q, f1], c), '$f(1)$의 값을 적분 상수로 썼다.', CC), (ev([3 * p, 2 * q, 0], c), '적분 상수를 더하지 않았다.', MS), (ev([6 * p, 2 * q], c), '$@f(@c)$의 값을 답했다.'.replace('@f', fp), DR)], sol=r'양변을 미분하면 $f(x)=f(x)+x@f(x)@H$이므로 $@f(x)=@D$이다. $f(x)=@N+C$이고 $f(1)=@{f1}$에서 $C=@K$이다. 따라서 $f(@c)=@V$이다.'.replace('@f', fp).replace('@H', P([-6 * p, -2 * q, 0])).replace('@D', P([6 * p, 2 * q])).replace('@N', P([3 * p, 2 * q, 0])), key='$F^{\\prime}(x)=f(x)$를 이용해 양변을 미분한다.', app='미분하면 양변의 $f(x)$가 지워지는지 살핀다.')


@tpl(G, A3, IN, 3, '구간마다 식이 다른 함수의 정적분', sa=True)
def intpw(g):
    f = g.randrange(2)
    if f == 0:
        p = g.choice([1, 2]); a, b = g.choice([2, 4, 6]), g.randint(-4, 5); n = nz(g, -3, 3); y = a * p + b; m = y - n * p; hi = p + g.choice([1, 2, 3]); V = integ([a, b], 0, p) + integ([n, m], p, hi); A = r'\begin{cases}@A&(x<@p)\\@B&(x\ge@p)\end{cases}'.replace('@A', P([a, b])).replace('@B', P([n]) + 'x+k' if abs(n) > 1 else ('-' if n < 0 else '') + 'x+k').replace('@p', str(p))
        return O(locals(), v=0, q=r'실수 전체의 집합에서 연속인 함수 $f(x)=@A$에 대하여 $@I$의 값은? (단, $k$는 상수이다.)'.replace('@I', I_(0, hi, 'f(x)')), val=V, lo=-999, w=[(integ([a, b], 0, hi), '전체 구간에서 첫 번째 식을 썼다.', CA), (integ([a, b], 0, p) + integ([n, 0], p, hi), '상수 $k$를 빠뜨렸다.', MS), (integ([n, m], 0, hi), '전체 구간에서 두 번째 식을 썼다.', CA), (integ([n, m], p, hi), '두 번째 구간의 값만 구했다.', DR)], sol=r'$x=@p$에서 연속이므로 $@y=@{np}+k$에서 $k=@m$이다. 정적분을 $x=@p$에서 나누면 $@{i1}+@!{i2}=@V$이다.'.replace('@{np}', str(n * p)).replace('@{i1}', F(integ([a, b], 0, p))).replace('@!{i2}', f'({F(integ([n, m], p, hi))})' if integ([n, m], p, hi) < 0 else F(integ([n, m], p, hi))), key='식이 바뀌는 곳에서 구간을 나누어 적분한다.', app='연속 조건으로 상수를 먼저 정한다.')
    a, c = g.choice([1, 2, 3]), g.choice([1, 2, 3, 4]); b = c + g.choice([0, 1, 2]); V = Fr(a * a + b * b, 2) + Fr((a + c)**2 + (b - c)**2, 2); must(close(num(lambda x: abs(x) + abs(x - c), -a, 0) + num(lambda x: abs(x) + abs(x - c), 0, c) + (num(lambda x: abs(x) + abs(x - c), c, b) if b > c else 0), V))
    return O(locals(), v=1, q=r'$\displaystyle\int_{-@a}^{@b}(|x|+|x-@c|)\,dx$의 값은?', val=V, lo=0, w=[(abs(integ([2, -c], -a, b)), '절댓값 기호를 그대로 벗기고 적분했다.', CF), (Fr(a * a + b * b, 2), '$|x-@c|$를 적분하지 않았다.', MS), (Fr((a + b)**2, 2) + Fr((a + c)**2 + (b - c)**2, 2), '$|x|$의 그래프를 한 직선으로 보았다.', CC)], sol=r'두 함수의 그래프는 꺾인 직선이므로 삼각형의 넓이로 구한다. $|x|$의 정적분은 $@A$, $|x-@c|$의 정적분은 $@B$이다. 합은 $@V$이다.'.replace('@A', F(Fr(a * a + b * b, 2))).replace('@B', F(Fr((a + c)**2 + (b - c)**2, 2))), key='절댓값이 있는 함수는 절댓값 안이 0이 되는 곳에서 나눈다.', app='꺾인 직선이면 삼각형의 넓이로 계산하는 것이 빠르다.')


# ── 정적분의 활용 ────────────────────────────────────
@tpl(G, A3, IA, 4, '두 그래프로 둘러싸인 넓이', sa=True, w=1.3)
def areatwo(g):
    f = g.randrange(3)
    if f == 0:
        a, b = g.randint(-3, 5), g.randint(-3, 5); w_ = Fr(a + b, 2); 
        if a + b not in (2, 4, 6) or a == b: raise Reject
        V = Fr(2 * (a + b)**3, 48); must(close(num(lambda x: -x * x + b * x - (x * x - a * x), 0, float(w_)), V)); A, B = P([1, -a, 0]), P([-1, b, 0])
        return O(locals(), v=0, lv=3, q=r'두 곡선 $y=@A$와 $y=@B$로 둘러싸인 부분의 넓이는?', val=V, lo=0, w=[(V / 2, '이차항의 계수의 차를 $1$로 보았다.', OM), (2 * V, '교점의 $x$좌표를 잘못 구해 두 배로 셈했다.', OM), (Fr(w_**2), '세제곱 대신 제곱을 계산했다.', CF)], sol=r'두 곡선의 교점은 $x=0,\; x=@{w_}$이다. 넓이는 $\displaystyle\int_0^{@{w_}}(-2x^2+@{ab}x)\,dx=@V$이다.'.replace('@{ab}', str(a + b)), key='두 식의 차를 교점 사이에서 적분한다.', app='$\\dfrac{|a|}{6}(\\beta-\\alpha)^3$에서 $a$는 두 이차항의 계수의 차이다.')
    if f == 1:
        a, k, m = g.choice([1, 2]), g.choice([1, 2]), nz(g, -4, 4); V = Fr(k * a**4, 2); n = m + k * a * a; must(close(2 * num(lambda x: n * x - (k * x**3 + m * x), 0, a), V))
        if n == 0: raise Reject
        A, B = P([k, 0, m, 0]), co(n, 'x', True)
        return O(locals(), v=1, lv=3, q=r'곡선 $y=@A$와 직선 $y=@B$로 둘러싸인 두 부분의 넓이의 합은?', val=V, lo=0, w=[(V / 2, '두 부분 가운데 한쪽의 넓이만 구했다.', CA), (0, '두 부분의 정적분의 값이 서로 지워진다고 보았다.', CC), (2 * V, '한쪽의 넓이를 네 번 더했다.', OM)], sol=r'교점은 $x=-@a,\; 0,\; @a$이고 두 부분은 원점에 대하여 대칭이다. 넓이의 합은 $2\displaystyle\int_0^{@a}(@D)\,dx=@V$이다.'.replace('@D', P([-k, 0, k * a * a, 0])), key='위아래가 바뀌는 곳에서 구간을 나누고 넓이를 더한다.', app='원점에 대하여 대칭이면 한쪽만 구해 두 배 한다.')
    k = g.choice([1, 2, 3, 6]); V = Fr(k * k, 3); X = 'x^2' if k == 1 else f'\\dfrac{{1}}{{{k}}}x^2'; must(close(2 * num(lambda x: x - x * x / k, 0, k), V)); pl = Plot(-.25 * k, 1.35 * k, -.25 * k, 1.35 * k, 210, 210).cross(); pl.curve(lambda x: x * x / k, 0, 1.16 * k).curve(lambda x: math.sqrt(k * x), 0, 1.33 * k, 'c2', 120).seg(0, 0, 1.25 * k, 1.25 * k); fig = pl.out('함수 y=f(x)의 그래프와 역함수의 그래프, 직선 y=x')
    return O(locals(), v=2, fig=fig, q=r'함수 $f(x)=@X$ $(x\ge0)$의 역함수를 $g(x)$라 할 때, 두 곡선 $y=f(x),\; y=g(x)$로 둘러싸인 부분의 넓이는?', val=V, lo=0, w=[(V / 2, '직선 $y=x$의 한쪽 넓이만 구했다.', CA), (Fr(k * k, 2), '곡선을 빼지 않고 삼각형의 넓이만 구했다.', MS), (Fr(k * k, 6) * 4, '한쪽의 넓이를 네 배 했다.', OM)], sol=r'두 곡선은 직선 $y=x$에 대하여 대칭이고 교점의 $x$좌표는 $0,\; @k$이다. 넓이는 $2\displaystyle\int_0^{@k}\left(x-@X\right)dx=@V$이다.', key='역함수의 그래프와의 넓이는 직선 $y=x$로 나누어 두 배 한다.', app='역함수의 식을 구하지 않아도 된다.')


@tpl(G, A3, IA, 3, '넓이가 주어졌을 때 상수 구하기', sa=True, w=1.2)
def areacond(g):
    f = g.randrange(3)
    if f == 0:
        a, k = g.choice([1, 2, 3, 4, 5, 6]), g.choice([1, 2, 3]); S_ = Fr(k * a**3, 6); V = a; E = f'{co(k, "x", True)}(x-a)'
        return O(locals(), v=0, q=r'곡선 $y=@E$와 $x$축으로 둘러싸인 부분의 넓이가 $@{S_}$일 때, 양수 $a$의 값은?', val=V, lo=1, w=[(a**3, '세제곱근을 구하지 않았다.', OM), (Fr(a**3, 6), '$a^3$과 넓이의 관계식을 잘못 풀었다.', OM), (2 * a, '넓이의 공식에서 분모 $6$을 $48$로 셈했다.', OM), (a + 1, FILL, OM)], sol=r'교점은 $x=0,\; x=a$이므로 넓이는 $\dfrac{@{kk}a^3}{6}$이다. $a^3=@{a3}$에서 $a=@V$이다.'.replace('@{kk}', '' if k == 1 else str(k)).replace('@{a3}', str(a**3)), key='이차함수의 그래프와 $x$축으로 둘러싸인 넓이는 $\\dfrac{|a|}{6}(\\beta-\\alpha)^3$이다.', app='넓이는 양수이므로 $x$축 아래쪽이면 부호를 바꾼다.')
    if f == 1:
        a = g.choice([1, 2, 3, 4, 6]); S_ = Fr(a**4, 12); V = a; must(close(-num(lambda x: x * x * (x - a), 0, a), S_, 1e-6))
        return O(locals(), v=1, q=r'곡선 $y=x^2(x-a)$와 $x$축으로 둘러싸인 부분의 넓이가 $@{S_}$일 때, 양수 $a$의 값은?', val=V, lo=1, w=[(a * a, '네제곱근을 구할 때 제곱근만 구했다.', OM), (2 * a, '넓이의 식에서 분모를 잘못 정리했다.', OM), (a + 1, FILL, OM)], sol=r'교점은 $x=0,\; x=a$이고 그 사이에서 $y\le0$이다. 넓이는 $\displaystyle\int_0^a(ax^2-x^3)\,dx=\dfrac{a^4}{12}$이므로 $a^4=@{a4}$, $a=@V$이다.'.replace('@{a4}', str(a**4)), key='$x$축에 접하는 점과 만나는 점 사이를 적분한다.', app='접하는 점에서는 그래프가 $x$축을 지나가지 않는다.')
    b, d = g.randint(-3, 4), g.choice([1, 2, 3, 4, 5]); m = b + d; S_ = Fr(d**3, 6); V = m; X = P([1, b, 0])
    if V <= 0: raise Reject
    must(close(num(lambda x: m * x - x * x - b * x, 0, d), S_))
    return O(locals(), v=2, lv=4, q=r'곡선 $y=@X$와 직선 $y=mx$로 둘러싸인 부분의 넓이가 $@{S_}$일 때, 상수 $m$의 값은? (단, $m>@b$)', val=V, lo=1, w=[(d, '교점의 $x$좌표를 답했다.', DR), (b - d if b - d > 0 else d + 2 * abs(b) + 1, '교점의 $x$좌표에서 일차항의 계수를 반대로 처리했다.', SG), (V + 1, FILL, OM)], sol=r'교점은 $x=0,\; x=m@B$이므로 넓이는 $\dfrac{(m@B)^3}{6}$이다. $(m@B)^3=@{d3}$에서 $m@B=@d$이므로 $m=@V$이다.'.replace('@B', co(-b, '')).replace('@{d3}', str(d**3)), key='교점의 $x$좌표를 $m$으로 나타내면 넓이도 $m$의 식이 된다.', app='넓이의 공식을 쓰면 적분을 하지 않아도 된다.')


@tpl(G, A3, IA, 3, '도형을 나누는 곡선과 넓이의 비', sa=True)
def areasq(g):
    f = g.randrange(2)
    if f == 0:
        n = g.choice([2, 3, 4]); a = g.choice([2, 3, 4, 6] if n == 2 else [2, 3, 4]); S1 = Fr(a * a, n + 1); S2 = a * a - S1; V = S2 - S1; X = 'x^%d' % n if a == 1 else '\\dfrac{x^%d}{%d}' % (n, a**(n - 1)); must(close(num(lambda x: x**n / a**(n - 1), 0, a), S1))
        pl = Plot(-.15 * a, 1.2 * a, -.15 * a, 1.2 * a, 210, 200).cross(); pl.poly([(0, a), (a, a), (a, 0)]).curve(lambda x: x**n / a**(n - 1), 0, a, 'c2'); pl.text(a, 0, 'A', dy=14).text(a, a, 'B', dx=9, dy=-4).text(0, a, 'C', dx=-9, dy=4).text(.42 * a, .62 * a, 'P', dy=0).text(.8 * a, .2 * a, 'Q', dy=0); fig = pl.out('정사각형 OABC를 곡선이 위쪽 부분 P와 아래쪽 부분 Q로 나눈 그림')
        return O(locals(), v=0, fig=fig, q=r'그림과 같이 네 점 $\mathrm{O}(0,0),\; \mathrm{A}(@a,0),\; \mathrm{B}(@a,@a),\; \mathrm{C}(0,@a)$를 꼭짓점으로 하는 정사각형을 곡선 $y=@X$이 두 부분 $P, Q$로 나눌 때, ($P$의 넓이)$-$($Q$의 넓이)의 값은?', val=V, lo=0, w=[(S1, '$Q$의 넓이를 답했다.', DR), (S2, '$P$의 넓이를 답했다.', DR), (a * a, '정사각형의 넓이를 답했다.', DR)], sol=r'$Q$의 넓이는 $\displaystyle\int_0^{@a}@X\,dx=@{S1}$이고 $P$의 넓이는 $@{aa}-@{S1}=@{S2}$이다. 차는 $@V$이다.'.replace('@{aa}', str(a * a)), key='한쪽 넓이를 정적분으로 구하고 전체에서 뺀다.', app='곡선이 정사각형의 두 꼭짓점을 지나는지 확인한다.')
    a, k = g.choice([1, 2, 3]), g.choice([2, 3, 4, 5]); r = Fr(2, 3 * k - 1) if False else None; h = k * a * a; S1 = Fr(a**3 * 2, 3); V = Fr(a * h) - Fr(a**3, 3); T_ = a * h
    S_low = Fr(a**3, 3); rt = (T_ - S_low) / S_low; must(close(num(lambda x: x * x, 0, a), S_low)); V = rt
    return O(locals(), v=1, q=r'네 직선 $x=0,\; x=@a,\; y=0,\; y=@h$로 둘러싸인 직사각형을 곡선 $y=x^2$이 두 부분으로 나눈다. 곡선의 위쪽 부분의 넓이는 아래쪽 부분의 넓이의 몇 배인가?', val=V, lo=1, w=[(3 * k, '아래쪽 넓이에 대한 직사각형 전체의 넓이의 비를 구했다.', DR), (2, '곡선이 직사각형의 꼭짓점을 지난다고 보았다.', CC), (k, '두 도형의 높이의 비를 구했다.', DR)], sol=r'아래쪽 넓이는 $\displaystyle\int_0^{@a}x^2\,dx=@L$이고 직사각형의 넓이는 $@{T_}$이다. 위쪽 넓이는 $@U$이므로 $@V$배이다.'.replace('@L', F(S_low)).replace('@U', F(T_ - S_low)), key='전체 넓이에서 정적분으로 구한 넓이를 뺀다.', app='비를 구할 때는 어느 쪽을 기준으로 하는지 확인한다.')


@tpl(G, A3, IA, 3, '변화하는 빠르기와 양의 계산', sa=True)
def tank(g):
    f = g.randrange(2)
    if f == 0:
        a, b, c = g.choice([1, 2]), g.choice([2, 4, 6]), g.randint(1, 9); T_ = g.choice([2, 3, 4, 5]); w0, out_ = g.choice([10, 20, 30, 50, 100]), g.randint(1, 9); I = integ([3 * a, b, c], 0, T_); V = w0 + I - out_ * T_; E = P([3 * a, b, c], 't')
        if V > 999 or V < 1: raise Reject
        return O(locals(), v=0, q=r'물이 $@{w0}$ L 들어 있는 물탱크에 물을 넣기 시작한 지 $t$분 후에 1분마다 $(@E)$ L의 빠르기로 물이 들어오고, 동시에 1분마다 $@{out_}$ L의 일정한 빠르기로 물이 빠져나간다. 물을 넣기 시작한 지 $@{T_}$분 후 물탱크에 들어 있는 물의 양은 몇 L인가? (단, 물은 넘치지 않는다.)', val=V, lo=1, w=[(w0 + I, '빠져나간 물의 양을 빼지 않았다.', MS), (I - out_ * T_, '처음에 들어 있던 물의 양을 더하지 않았다.', MS), (w0 + ev([3 * a, b, c], T_) - out_, '빠르기에 시각을 넣은 값만 더했다.', CF)], sol=r'들어온 물의 양은 $\displaystyle\int_0^{@{T_}}(@E)\,dt=@I$ (L)이고 빠져나간 물의 양은 $@{out_}\times@{T_}=@O$ (L)이다. 남은 물의 양은 $@{w0}+@I-@O=@V$ (L)이다.'.replace('@I', F(I)).replace('@O', str(out_ * T_)), key='빠르기를 시간에 대하여 적분하면 양이 된다.', app='처음의 양, 들어온 양, 나간 양을 나누어 적는다.')
    p = g.choice([2, 3, 4, 5, 6]); w0 = g.choice([10, 20, 30, 50]); q = g.choice([1, 2, 3]); V = w0 + q * p * p; T2 = 2 * p; E = P([-2 * q, 2 * q * p], 't'); must(close(w0 + num(lambda t: -2 * q * t + 2 * q * p, 0, p), V))
    return O(locals(), v=1, q=r'어느 배터리에 전기가 $@{w0}$ kWh 남아 있다. 이 배터리를 충전하면서 사용하기 시작한 지 $t$시간 후 남은 전기의 양의 변화율이 $@E$ (kWh/시간)일 때, 남은 전기의 양은 최대 몇 kWh인가? (단, $0\le t\le@{T2}$)', val=V, lo=1, w=[(V - w0, '처음에 남아 있던 양을 더하지 않았다.', MS), (p, '양이 최대가 되는 시각을 답했다.', DR), (w0 + 2 * q * p, '변화율의 최댓값을 더했다.', CC), (w0, '처음과 나중의 양이 같으므로 최댓값도 같다고 보았다.', CC)], sol=r'변화율은 $t<@p$이면 양수, $t>@p$이면 음수이므로 $t=@p$일 때 양이 최대이다. 최댓값은 $@{w0}+\displaystyle\int_0^{@p}(@E)\,dt=@{w0}+@G=@V$이다.'.replace('@G', str(q * p * p)), key='변화율이 양에서 음으로 바뀌는 때에 양이 최대가 된다.', app='변화율이 아니라 변화율을 적분한 양을 묻는다.')


@tpl(G, A3, IA, 4, '속도와 위치, 방향이 바뀌는 순간', sa=True, w=1.2)
def motion2(g):
    f = g.randrange(3); a, b = cset(g, range(1, 6), 2); v_ = lambda t: 3 * (t - a) * (t - b)
    if (a + b) % 2 and f != 2: raise Reject
    C = [3, -3 * (a + b), 3 * a * b]; X = [1, Fr(-3 * (a + b), 2), 3 * a * b, 0]; xa, xb = ev(X, a), ev(X, b); E = P(C, 't'); D = r'원점을 출발하여 수직선 위를 움직이는 점 $\mathrm{P}$의 시각 $t\;(t\ge0)$에서의 속도가 $v(t)=@E$이다. '
    if f == 0:
        V = xb; return O(locals(), v=0, lv=3, q=D + r'점 $\mathrm{P}$가 두 번째로 운동 방향을 바꾸는 순간의 위치는?', val=V, lo=-99, w=[(xa, '첫 번째로 방향을 바꾸는 순간의 위치를 구했다.', DR), (xa + abs(xb - xa), '위치가 아니라 움직인 거리를 구했다.', CC), (b, '방향을 바꾸는 시각을 답했다.', DR), (xb - xa, '첫 번째로 방향을 바꾼 뒤의 위치의 변화량을 구했다.', DR)], sol=r'$v(t)=3(t-@a)(t-@b)$이므로 두 번째로 방향을 바꾸는 시각은 $t=@b$이다. 위치는 $\displaystyle\int_0^{@b}v(t)\,dt=@V$이다.', key='속도의 부호가 바뀌는 순간 운동 방향이 바뀐다.', app='위치는 속도를 그대로, 거리는 속도의 절댓값을 적분한다.')
    if f == 1:
        V = xa + (xa - xb); must(close(num(lambda t: abs(v_(t)), 0, a) + num(lambda t: abs(v_(t)), a, b), V, 1e-6))
        return O(locals(), v=1, q=D + r'점 $\mathrm{P}$가 출발한 후 두 번째로 운동 방향을 바꿀 때까지 움직인 거리는?', val=V, lo=1, w=[(xb, '움직인 거리가 아니라 위치를 구했다.', CC), (xa, '첫 번째로 방향을 바꿀 때까지의 거리만 구했다.', CA), (xa - xb, '첫 번째로 방향을 바꾼 뒤의 거리만 구했다.', CA)], sol=r'방향을 바꾸는 시각은 $t=@a,\; t=@b$이다. $t=@a$까지 양의 방향으로 $@{xa}$만큼, $t=@b$까지 음의 방향으로 $@W$만큼 움직이므로 거리는 $@V$이다.'.replace('@W', F(xa - xb)), key='움직인 거리는 속도의 절댓값을 적분한 값이다.', app='방향이 바뀌는 시각마다 위치를 적어 두면 편하다.')
    m, n = g.choice([1, 2, 3, 4]), g.choice([1, 2, 3]); k = 2 * m; V = n * m * m; E = f'{2 * n * m}-{2 * n}t'; s0 = g.choice([0, 5, 10, 20]); s1 = s0 + V
    return O(locals(), v=2, lv=3, q=r'시각 $t=0$일 때의 위치가 $@{s0}$이고 수직선 위를 움직이는 점 $\mathrm{P}$의 시각 $t\;(t\ge0)$에서의 속도가 $v(t)=@E$이다. 출발한 후 점 $\mathrm{P}$의 위치가 다시 $@{s0}$이 될 때까지 움직인 거리는?', val=2 * V, lo=0, w=[(V, '한쪽 방향으로 움직인 거리만 구했다.', CA), (0, '위치의 변화량을 거리로 보았다.', CC), (2 * V + s0 if s0 else 4 * V, '처음 위치까지 더했다.' if s0 else '거리를 두 번 더했다.', CC), (k, '다시 돌아오는 시각을 답했다.', DR)], sol=r'$v(t)=0$에서 $t=@m$일 때 방향을 바꾼다. 그때까지 움직인 거리는 $\displaystyle\int_0^{@m}(@E)\,dt=@V$이고, 되돌아오는 거리도 같으므로 모두 $@W$이다.'.replace('@W', str(2 * V)), key='처음 위치로 돌아오면 가는 거리와 오는 거리가 같다.', app='위치의 변화량은 0이지만 움직인 거리는 0이 아니다.')
