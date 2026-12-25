"""고1 공통수학2 넓힌 틀"""
import re
from mathlib import *
from itertools import permutations, product, combinations
from core import J
B1, B2, B3 = '도형의 방정식', '집합과 명제', '함수와 그래프'
SG, MS, CF, DR = '부호', '항 누락', '공식 혼동', '발문 오독'
pt = lambda n, x, y: f'\\mathrm{{{n}}}({F(x)},{F(y)})'
PY = [(3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 15, 17), (15, 8, 17), (6, 8, 10), (8, 6, 10)]


def fr(k, D, q=0):
    """k/(x-p)+q"""
    return f'{"-" if k < 0 else ""}\\dfrac{{{abs(k)}}}{{{D}}}{co(q, "")}'


def sq(c, x='a'): return f'{x}^2' if c == 0 else f'({x}{co(-c, "")})^2'


def ln(a, b, c):
    """ax+by+c=0"""
    return P([a, 0]).replace('+0', '') * bool(a) + (co(b, 'y', not a)) + co(c, '') + '=0'


@tpl('1', B1, '평면좌표', 2, '삼각형의 무게중심', sa=True)
def centroid(g):
    f = g.choice([1, 2]); a, b = [(g.randint(-6, 7), g.randint(-6, 7)) for _ in range(2)]; c = tuple(3 * g.randint(-2, 3) - a[i] - b[i] for i in (0, 1)); gx, gy = Fr(a[0] + b[0] + c[0], 3), Fr(a[1] + b[1] + c[1], 3)
    if max(map(abs, c)) > 9 or (b[0] - a[0]) * (c[1] - a[1]) == (c[0] - a[0]) * (b[1] - a[1]): raise Reject
    A, B, C, G_ = pt('A', *a), pt('B', *b), pt('C', *c), pt('G', gx, gy)
    if f == 1:
        V = sum(c); return O(locals(), v=1, q=r'두 점 $@A, @B$와 점 $\mathrm{C}(a,b)$를 꼭짓점으로 하는 삼각형의 무게중심이 $@{G_}$일 때, $a+b$의 값은?', val=V, lo=-99, w=[(int(2 * (gx + gy)) - sum(a) - sum(b), '세 좌표의 합을 3이 아니라 2로 나눈다고 보았다.', CF), (int(3 * (gx + gy)) + sum(a) + sum(b), '두 점의 좌표를 옮길 때 부호를 바꾸지 않았다.', SG), (int(gx + gy), '무게중심의 좌표의 합을 답했다.', DR)], sol=r'$@p+a=3\times@!{gx}$에서 $a=@x$, $@r+b=3\times@!{gy}$에서 $b=@y$이다. 합은 $@V$이다.'.replace('@p', F(a[0] + b[0])).replace('@r', F(a[1] + b[1])).replace('@x', F(c[0])).replace('@y', F(c[1])), key='무게중심의 좌표는 세 꼭짓점의 좌표의 평균이다.', app='$x$좌표와 $y$좌표를 따로 계산한다.')
    m = lambda p, q: (Fr(p[0] + q[0], 2), Fr(p[1] + q[1], 2)); L, M_, N = pt('L', *m(a, b)), pt('M', *m(b, c)), pt('N', *m(c, a)); V = gx + gy
    return O(locals(), v=2, lv=3, q=r'삼각형 $\mathrm{ABC}$의 세 변 $\mathrm{AB, BC, CA}$의 중점이 각각 $@L, @{M_}, @N$이다. 삼각형 $\mathrm{ABC}$의 무게중심의 좌표가 $(a,b)$일 때, $a+b$의 값은?', val=V, lo=-99, w=[(3 * V, '좌표를 더한 뒤 3으로 나누지 않았다.', '계산 누락'), (Fr(3, 2) * V, '3이 아니라 2로 나누었다.', CF), (gx, '$x$좌표만 답했다.', DR)], sol=r'세 중점의 좌표의 합은 세 꼭짓점의 좌표의 합과 같다. 그래서 세 중점을 이은 삼각형의 무게중심이 처음 삼각형의 무게중심과 같고, 좌표는 $(@{gx},@{gy})$이다.', key='세 변의 중점을 이은 삼각형의 무게중심은 처음 삼각형의 무게중심과 같다.', app='꼭짓점을 구하지 않고 세 중점의 평균을 낸다.')


@tpl('1', B1, '평면좌표', 2, '평행사변형과 중점', sa=True)
def parallelo(g):
    a, b, c = [(g.randint(-5, 6), g.randint(-5, 6)) for _ in range(3)]; d = (a[0] + c[0] - b[0], a[1] + c[1] - b[1]); f = g.choice([1, 2])
    if (b[0] - a[0]) * (c[1] - a[1]) == (c[0] - a[0]) * (b[1] - a[1]): raise Reject
    A, B, C, D = pt('A', *a), pt('B', *b), pt('C', *c), pt('D', *d); V = sum(d); e = (b[0] + c[0] - a[0], b[1] + c[1] - a[1]); h = (a[0] + b[0] - c[0], a[1] + b[1] - c[1])
    if f == 1: return O(locals(), v=1, q=r'세 점 $@A, @B, @C$에 대하여 사각형 $\mathrm{ABCD}$가 평행사변형일 때, 점 $\mathrm{D}(a,b)$에 대하여 $a+b$의 값은?', val=V, lo=-99, w=[(sum(e), '점 $\\mathrm{A}$와 마주 보는 꼭짓점으로 잡았다.', '순서 혼동'), (sum(h), '점 $\\mathrm{C}$와 마주 보는 꼭짓점으로 잡았다.', '순서 혼동'), (sum(a) + sum(c), '점 $\\mathrm{B}$의 좌표를 빼지 않았다.', MS)], sol=r'두 대각선 $\mathrm{AC}$와 $\mathrm{BD}$의 중점이 같다. $@p=@q+a$, $@r=@s+b$에서 $a=@x,\;b=@y$이다.'.replace('@p', F(a[0] + c[0])).replace('@q', F(b[0])).replace('@r', F(a[1] + c[1])).replace('@s', F(b[1])).replace('@x', F(d[0])).replace('@y', F(d[1])), key='평행사변형은 두 대각선이 서로를 이등분한다.', app='꼭짓점의 순서대로 돌며 마주 보는 두 쌍을 찾는다.')
    m = (Fr(a[0] + c[0], 2), Fr(a[1] + c[1], 2)); Mm = pt('M', *m); V2 = sum(c) + sum(d)
    return O(locals(), v=2, q=r'평행사변형 $\mathrm{ABCD}$에서 $@A, @B$이고 두 대각선의 교점이 $@{Mm}$이다. 두 점 $\mathrm{C, D}$의 모든 좌표의 합은?', val=V2, lo=-99, w=[(4 * sum(m) + sum(a) + sum(b), '점 $\\mathrm{A, B}$의 좌표를 빼지 않고 더했다.', SG), (2 * sum(m) - sum(a), '점 $\\mathrm{C}$의 좌표만 더했다.', MS), (2 * sum(m) - sum(a) - sum(b), '한 점에 대해서만 중점의 두 배를 했다.', '계산 누락')], sol=r'$\mathrm{M}$은 $\mathrm{AC}$와 $\mathrm{BD}$의 중점이다. $\mathrm{C}(@x,@y)$, $\mathrm{D}(@z,@w)$이므로 합은 $@V$이다.'.replace('@x', F(c[0])).replace('@y', F(c[1])).replace('@z', F(d[0])).replace('@w', F(d[1])).replace('@V', F(V2)), key='대각선의 교점은 두 대각선의 중점이다.', app='중점의 좌표를 두 배 한 뒤 아는 점의 좌표를 뺀다.')


@tpl('1', B1, '평면좌표', 2, '두 점에서 같은 거리에 있는 점', sa=True)
def equidist(g):
    f = g.choice([1, 2, 3]); a, b = (g.randint(-6, 6), g.randint(-6, 6)), (g.randint(-6, 6), g.randint(-6, 6)); q = lambda p: p[0]**2 + p[1]**2
    dx, dy = 2 * (b[0] - a[0]), 2 * (b[1] - a[1]); n = q(b) - q(a); d = {1: dx, 2: dy, 3: dx + dy}[f]
    if d == 0: raise Reject
    V = Fr(n, d); t = {1: '$x$축 위의 점 $\\mathrm{P}(a,0)$', 2: '$y$축 위의 점 $\\mathrm{P}(0,a)$', 3: '직선 $y=x$ 위의 점 $\\mathrm{P}(a,a)$'}[f]
    if V.denominator > 2 or abs(V) > 20 or V == 0: raise Reject
    p = {1: (V, 0), 2: (0, V), 3: (V, V)}[f]; must((p[0] - a[0])**2 + (p[1] - a[1])**2 == (p[0] - b[0])**2 + (p[1] - b[1])**2); A, B = pt('A', *a), pt('B', *b); L = {1: f'{sq(a[0])}+{a[1]**2}={sq(b[0])}+{b[1]**2}', 2: f'{a[0]**2}+{sq(a[1])}={b[0]**2}+{sq(b[1])}', 3: f'{sq(a[0])}+{sq(a[1])}={sq(b[0])}+{sq(b[1])}'}[f]
    L = re.sub(r'\+0(?!\d)', '', re.sub(r'(?<!\d)0\+', '', L))
    o = [Fr(n, x) for k, x in ((1, dx), (2, dy)) if k != f and x]
    return O(locals(), v=f, q=r'두 점 $@A, @B$에서 같은 거리에 있는 @t에 대하여 $a$의 값은?', val=V, lo=-99, w=[(-V, '이항하면서 부호를 놓쳤다.', SG), (2 * V, '전개할 때 $2ab$ 꼴의 항에서 2를 빠뜨렸다.', CF)] + [(x, '점 $\\mathrm{P}$가 놓인 곳을 다른 축으로 보았다.', DR) for x in o[:1]] + [(Fr(a[0] + b[0], 2) if f == 1 else Fr(a[1] + b[1], 2), '두 점의 중점의 좌표를 답했다.', '개념 혼동')], sol=r'$\overline{\mathrm{PA}}^2=\overline{\mathrm{PB}}^2$이므로 $@L$이다. 정리하면 $a=@V$이다.', key='거리가 같다는 조건은 거리의 제곱이 같다는 식으로 바꾼다.', app='점이 놓인 직선에 맞게 좌표를 한 문자로 나타낸다.')


@tpl('1', B1, '평면좌표', 3, '거리의 제곱의 합의 최솟값', sa=True)
def sumsq(g):
    a, b = (g.randint(-5, 6), g.randint(-5, 6)), (g.randint(-5, 6), g.randint(-5, 6)); f = g.choice([1, 2])
    if (a[0] + b[0]) % 2 or a[0] == b[0]: raise Reject
    m = Fr(a[0] + b[0], 2); A, B = pt('A', *a), pt('B', *b); D = (a[0] - b[0])**2 + (a[1] - b[1])**2; h = (a[0] - m)**2 + (b[0] - m)**2
    if f == 1:
        V = h + a[1]**2 + b[1]**2; return O(locals(), v=1, q=r'두 점 $@A, @B$와 $x$축 위를 움직이는 점 $\mathrm{P}$에 대하여 $\overline{\mathrm{AP}}^2+\overline{\mathrm{BP}}^2$의 최솟값은?', val=V, lo=1, w=[(h, '$y$좌표에서 나오는 값을 더하지 않았다.', MS), (Fr(D, 2), '점 $\\mathrm{P}$가 $x$축 위에만 있다는 조건을 쓰지 않았다.', '조건 누락'), (D, '두 점 사이의 거리의 제곱을 답했다.', '개념 혼동')], sol=r'$\mathrm{P}(a,0)$이라 하면 $(a@p)^2+(a@q)^2@r$이다. $a=@m$일 때 최솟값 $@V$를 갖는다.'.replace('@p', co(-a[0], '')).replace('@q', co(-b[0], '')).replace('@r', co(a[1]**2 + b[1]**2, '') if a[1] or b[1] else ''), key='거리의 제곱의 합은 한 문자에 대한 이차식이 된다.', app='이차식의 축은 두 점의 $x$좌표의 평균이다.')
    V = Fr(D, 2); return O(locals(), v=2, q=r'두 점 $@A, @B$와 좌표평면 위의 임의의 점 $\mathrm{P}$에 대하여 $\overline{\mathrm{AP}}^2+\overline{\mathrm{BP}}^2$의 최솟값은?', val=V, lo=1, w=[(D, '점 $\\mathrm{P}$를 두 점 가운데 하나로 잡았다.', '개념 혼동'), (Fr(D, 4), '한쪽 거리의 제곱만 구했다.', MS), (h, '$x$좌표만 계산했다.', MS)], sol=r'점 $\mathrm{P}$가 선분 $\mathrm{AB}$의 중점일 때 최소이다. $\overline{\mathrm{AB}}^2=@D$이므로 최솟값은 $2\times\dfrac{@D}{4}=@V$이다.', key='두 점까지 거리의 제곱의 합은 중점에서 가장 작다.', app='$x$와 $y$에 대하여 각각 완전제곱식으로 고친다.')


@tpl('1', B1, '평면좌표', 4, '삼각형의 각의 이등분선', sa=True)
def bisect(g):
    p, q = g.sample(PY, 2); k = g.choice([1, 1, 2]); s = [g.choice([-1, 1]) for _ in range(4)]; a = (g.randint(-3, 3), g.randint(-3, 3)); u, v_ = (s[0] * p[0] * k, s[1] * p[1] * k), (s[2] * q[0], s[3] * q[1]); b, c = (a[0] + u[0], a[1] + u[1]), (a[0] + v_[0], a[1] + v_[1]); m, n = p[2] * k, q[2]
    if u[0] * v_[1] == u[1] * v_[0] or m == n: raise Reject
    d = (Fr(m * c[0] + n * b[0], m + n), Fr(m * c[1] + n * b[1], m + n)); V = sum(d); e = (Fr(m * b[0] + n * c[0], m + n), Fr(m * b[1] + n * c[1], m + n))
    if V.denominator > 3 or max(map(abs, b + c)) > 18: raise Reject
    k_ = gcd(m, n); M_, N = m // k_, n // k_; A, B, C = pt('A', *a), pt('B', *b), pt('C', *c)
    return O(locals(), q=r'세 점 $@A, @B, @C$를 꼭짓점으로 하는 삼각형 $\mathrm{ABC}$에서 $\angle\mathrm{A}$의 이등분선이 변 $\mathrm{BC}$와 만나는 점을 $\mathrm{D}(a,b)$라 할 때, $a+b$의 값은?', val=V, lo=-99, w=[(sum(e), '내분하는 비를 거꾸로 썼다.', '비 혼동'), (Fr(sum(b) + sum(c), 2), '각의 이등분선이 변의 중점을 지난다고 보았다.', '개념 혼동'), (d[0], '$x$좌표만 답했다.', DR)], sol=r'$\overline{\mathrm{AB}}=@m,\;\overline{\mathrm{AC}}=@n$이므로 점 $\mathrm{D}$는 $\mathrm{BC}$를 $@{M_}:@N$으로 내분한다. $\mathrm{D}(@x,@y)$이므로 합은 $@V$이다.'.replace('@x', F(d[0])).replace('@y', F(d[1])), key='각의 이등분선은 맞은편 변을 두 변의 길이의 비로 나눈다.', app='두 변의 길이부터 구한 뒤 비를 간단히 한다.')


@tpl('1', B1, '직선의 방정식', 1, '한 직선 위의 세 점과 수직이등분선', sa=True)
def collinear(g):
    f = g.choice([1, 2]); m = g.choice([-3, -2, -1, 1, 2, 3]); x0, y0 = g.randint(-4, 4), g.randint(-5, 5); p, q = g.sample([-4, -3, -2, -1, 1, 2, 3, 4, 5], 2); a, b, c = (x0, y0), (x0 + p, y0 + m * p), (x0 + q, y0 + m * q); A, B = pt('A', *a), pt('B', *b)
    if f == 1:
        V = c[1]; return O(locals(), v=1, q=r'세 점 $@A, @B, \mathrm{C}(@x,k)$가 한 직선 위에 있을 때, $k$의 값은?'.replace('@x', F(c[0])), val=V, lo=-99, w=[(y0 - m * q, '기울기의 부호를 반대로 구했다.', SG), (m * c[0], '$y$절편을 더하지 않았다.', MS), (b[1] + m * q, '기준이 되는 점을 바꾸어 계산했다.', '계산 확인')], sol=r'직선 $\mathrm{AB}$의 기울기는 $@m$이다. $\dfrac{k@t}{@d}=@m$에서 $k=@V$이다.'.replace('@t', co(-y0, '')).replace('@d', F(q)), key='세 점이 한 직선 위에 있으면 어느 두 점으로 구한 기울기도 같다.', app='숫자가 모두 주어진 두 점으로 기울기를 먼저 구한다.')
    b = (x0 + 2 * m, y0 + 2 * g.choice([-1, 1]) * 1 * 1); dy = b[1] - y0; k = -Fr(2 * m, dy); mx, my = x0 + m, Fr(y0 + b[1], 2); n = my - k * mx; B = pt('B', *b); V = k + n
    return O(locals(), v=2, lv=2, q=r'두 점 $@A, @B$를 이은 선분 $\mathrm{AB}$의 수직이등분선의 방정식이 $y=ax+b$일 때, 상수 $a,b$에 대하여 $a+b$의 값은?', val=V, lo=-99, w=[(-k + my + k * mx, '수직인 직선의 기울기에서 부호를 바꾸지 않았다.', SG), (k + y0 - k * x0, '중점이 아니라 점 $\\mathrm{A}$를 지나게 했다.', '조건 누락'), (n, '$y$절편만 답했다.', DR)], sol=r'선분 $\mathrm{AB}$의 기울기는 $@s$이므로 구하는 직선의 기울기는 $@k$이다. 중점 $(@{mx},@{my})$를 지나므로 $y=@*k x@+n$이고 합은 $@V$이다.'.replace('@s', F(Fr(dy, 2 * m))).replace('@*k x', co(k, 'x', True)), key='수직이등분선은 중점을 지나고 기울기의 곱이 $-1$이다.', app='중점과 기울기 두 가지만 구하면 직선이 정해진다.')


@tpl('1', B1, '직선의 방정식', 3, '늘 한 점을 지나는 직선', sa=True)
def fixedpt(g):
    f = g.choice([1, 2]); p, q = nz(g, -5, 5), nz(g, -5, 5)
    if f == 1:
        a, b, c, d = nz(g, 1, 4), nz(g, -4, 4), nz(g, 1, 4), nz(g, -4, 4)
        if a * d == b * c: raise Reject
        e, h = -(a * p + b * q), -(c * p + d * q); V = p + q
        E = f'({co(c,"k",True)}{co(a,"")})x+({co(d,"k",True)}{co(b,"")})y{co(h,"k")}{co(e,"")}=0'; L1, L2 = ln(a, b, e), ln(c, d, h)
        return O(locals(), v=1, q=r'직선 $@E$이 실수 $k$의 값에 관계없이 항상 점 $(a,b)$를 지날 때, $a+b$의 값은?', val=V, lo=-99, w=[(p - q, '$b$의 부호를 바꾸어 구했다.', SG), (-V, '두 좌표의 부호를 모두 바꾸었다.', SG), (p * q, '합이 아니라 곱을 구했다.', DR)], sol=r'$k$에 대하여 정리하면 $(@A)k+(@B)=0$이다. $@{L2}$과 $@{L1}$을 연립하면 $x=@p,\;y=@q$이다.'.replace('@A', L2[:-2]).replace('@B', L1[:-2]), key='$k$에 대한 항등식으로 보고 $k$의 계수와 상수항을 모두 0으로 놓는다.', app='$k$가 붙은 항끼리 묶는 것이 첫 단계이다.')
    a = (p + g.randint(1, 4), g.randint(-6, 7)); b = (p + g.randint(1, 5), g.randint(-6, 7)); s, t = Fr(a[1] - q, a[0] - p), Fr(b[1] - q, b[0] - p)
    if s == t: raise Reject
    V = s + t; E = f'y=m(x{co(-p, "")}){co(q, "")}'; A, B = pt('A', *a), pt('B', *b); lo_, hi = min(s, t), max(s, t); st = Fr(a[1] - b[1], a[0] - b[0]) if a[0] != b[0] else V + 1
    return O(locals(), v=2, lv=4, q=r'직선 $@E$이 두 점 $@A, @B$를 이은 선분 $\mathrm{AB}$와 만나도록 하는 실수 $m$의 최댓값과 최솟값의 합은?', val=V, lo=-99, w=[(hi, '최댓값만 구했다.', DR), (lo_, '최솟값만 구했다.', DR), (st, '선분 $\\mathrm{AB}$의 기울기를 구했다.', '개념 혼동'), (hi - lo_, '합이 아니라 차를 구했다.', DR)], sol=r'이 직선은 $m$의 값에 관계없이 점 $(@p,@q)$를 지난다. 점 $\mathrm{A}$를 지날 때 $m=@s$, 점 $\mathrm{B}$를 지날 때 $m=@t$이므로 $@{lo_}\le m\le @{hi}$이다. 합은 $@V$이다.', key='늘 지나는 한 점을 찾으면 기울기만 움직이는 직선이 된다.', app='선분의 두 끝점을 지날 때의 기울기가 경계이다.')


@tpl('1', B1, '직선의 방정식', 3, '도형의 넓이를 이등분하는 직선', sa=True)
def halfarea(g):
    f = g.choice([1, 2])
    if f == 1:
        a, b, c = [(g.randint(-5, 6), g.randint(-5, 7)) for _ in range(3)]; m = (Fr(b[0] + c[0], 2), Fr(b[1] + c[1], 2))
        if m[0] == a[0] or (b[0] - a[0]) * (c[1] - a[1]) == (c[0] - a[0]) * (b[1] - a[1]): raise Reject
        k = (m[1] - a[1]) / (m[0] - a[0]); n = a[1] - k * a[0]; A, B, C = pt('A', *a), pt('B', *b), pt('C', *c); V = k
        if k.denominator > 5 or k == 0: raise Reject
        G_ = (Fr(a[0] + b[0] + c[0], 3), Fr(a[1] + b[1] + c[1], 3)); bc = Fr(c[1] - b[1], c[0] - b[0]) if c[0] != b[0] else k + 1
        return O(locals(), v=1, q=r'세 점 $@A, @B, @C$를 꼭짓점으로 하는 삼각형 $\mathrm{ABC}$가 있다. 점 $\mathrm{A}$를 지나고 삼각형 $\mathrm{ABC}$의 넓이를 이등분하는 직선의 기울기는?', val=V, lo=-99, w=[(bc, '변 $\\mathrm{BC}$의 기울기를 구했다.', '개념 혼동'), (-1 / k, '넓이를 이등분하는 직선이 아니라 이 직선에 수직인 기울기를 구했다.', '개념 혼동'), (-k, '부호를 놓쳤다.', SG), (1 / k, '기울기의 분자와 분모를 바꾸었다.', CF)], sol=r'변 $\mathrm{BC}$의 중점 $(@x,@y)$를 지나야 한다. 기울기는 $\dfrac{@y-@!p}{@x-@!q}=@k$이다.'.replace('@x', F(m[0])).replace('@y', F(m[1])).replace('@!p', F(a[1]) if a[1] >= 0 else f'({a[1]})').replace('@!q', F(a[0]) if a[0] >= 0 else f'({a[0]})'), key='꼭짓점과 맞은편 변의 중점을 이은 선분은 삼각형의 넓이를 이등분한다.', app='넓이 이등분이라는 말이 보이면 중점을 떠올린다.')
    x1, y1 = 2 * g.randint(1, 4), 2 * g.randint(1, 4); x2, y2, w2, h2 = -g.randint(5, 9), -g.randint(4, 8), 2 * g.randint(1, 2), 2 * g.randint(1, 2); m1, m2 = (Fr(x1, 2), Fr(y1, 2)), (x2 + Fr(w2, 2), y2 + Fr(h2, 2)); k = (m1[1] - m2[1]) / (m1[0] - m2[0]); V = k
    if x2 + w2 >= 0 or y2 + h2 >= 0 or k.denominator > 5: raise Reject
    R1 = f'(0,0), ({x1},0), ({x1},{y1}), (0,{y1})'; R2 = f'({x2},{y2}), ({x2+w2},{y2}), ({x2+w2},{y2+h2}), ({x2},{y2+h2})'
    return O(locals(), v=2, q=r'네 점 $@{R1}$을 꼭짓점으로 하는 직사각형과 네 점 $@{R2}$를 꼭짓점으로 하는 직사각형의 넓이를 동시에 이등분하는 직선의 기울기는?', val=V, lo=-99, w=[(Fr(y1 - y2, x1 - x2), '직사각형의 꼭짓점을 이은 직선의 기울기를 구했다.', '개념 혼동'), (1 / k, '기울기의 분자와 분모를 바꾸었다.', CF), (Fr(y1, x1), '한 직사각형의 대각선의 기울기를 답했다.', '조건 누락'), (-k, '부호를 놓쳤다.', SG)], sol=r'직사각형의 넓이를 이등분하는 직선은 두 대각선의 교점을 지난다. 교점은 각각 $(@a,@b)$, $(@c,@d)$이므로 기울기는 $@k$이다.'.replace('@a', F(m1[0])).replace('@b', F(m1[1])).replace('@c', F(m2[0])).replace('@d', F(m2[1])), key='직사각형의 넓이를 이등분하는 직선은 반드시 대각선의 교점을 지난다.', app='두 직사각형의 가운데 점을 잇는다.')


@tpl('1', B1, '직선의 방정식', 4, '삼각형을 이루지 않는 세 직선', sa=True)
def threelines(g):
    x, y = nz(g, -3, 3), nz(g, -4, 4); m1, m2 = g.sample([-3, -2, -1, 1, 2, 3], 2); b1, b2 = y - m1 * x, y - m2 * x; c = g.choice([k for k in range(-6, 7) if k not in (b1, b2) and (y - k) % x == 0] or [None])
    if c is None: raise Reject
    m3 = Fr(y - c, x); ks = {Fr(m1), Fr(m2), m3}
    if len(ks) < 3: raise Reject
    V = sum(ks); L = [f'y={P([m, b])}' for m, b in ((m1, b1), (m2, b2))]; A, B = L; C = f'y=kx{co(c, "")}'
    return O(locals(), q=r'세 직선 $@A,\; @B,\; @C$이 삼각형을 이루지 않도록 하는 모든 실수 $k$의 값의 합은?', val=V, lo=-99, w=[(m1 + m2, '세 직선이 한 점에서 만나는 경우를 빠뜨렸다.', '경우 누락'), (m3, '두 직선이 평행한 경우를 빠뜨렸다.', '경우 누락'), (m1 + m3, '평행한 경우 하나를 빠뜨렸다.', '경우 누락'), (m1 + m2 - m3, '마지막 $k$의 부호를 놓쳤다.', SG)], sol=r'한 직선이 다른 직선과 평행하면 $k=@{m1}$ 또는 $k=@{m2}$이다. 앞의 두 직선의 교점 $(@x,@y)$를 셋째 직선이 지나면 $k=@{m3}$이다. 합은 $@V$이다.', key='삼각형을 이루지 않는 경우는 평행하거나 한 점에서 만날 때이다.', app='평행 두 경우와 한 점 경우를 차례로 적는다.')


@tpl('1', B1, '직선의 방정식', 3, '좌표평면 위의 삼각형의 넓이', sa=True)
def triarea(g):
    f = g.choice([1, 2]); a, b, c = [(g.randint(-5, 6), g.randint(-5, 6)) for _ in range(3)]; D = abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])); V = Fr(D, 2)
    if D < 6: raise Reject
    if f == 1:
        if a[0] == b[0] or a[1] == b[1]: raise Reject
        A, B, C = pt('A', *a), pt('B', *b), pt('C', *c); ab = (b[0] - a[0])**2 + (b[1] - a[1])**2; bx = (max(a[0], b[0], c[0]) - min(a[0], b[0], c[0])) * (max(a[1], b[1], c[1]) - min(a[1], b[1], c[1])); L = ln(*(lambda u, v, w_: (u, v, w_))(b[1] - a[1], a[0] - b[0], b[0] * a[1] - a[0] * b[1]))
        return O(locals(), v=1, q=r'세 점 $@A, @B, @C$를 꼭짓점으로 하는 삼각형 $\mathrm{ABC}$의 넓이는?', val=V, lo=1, w=[(D, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (bx, '삼각형을 둘러싼 직사각형의 넓이를 답했다.', DR), (Fr(bx, 2), '둘러싼 직사각형의 절반이라고 보았다.', '개념 혼동')], sol=r'직선 $\mathrm{AB}$의 방정식은 $@L$이고 $\overline{\mathrm{AB}}=@M$이다. 점 $\mathrm{C}$와 직선 $\mathrm{AB}$ 사이의 거리는 $\dfrac{@D}{@M}$이므로 넓이는 $\dfrac12\times@M\times\dfrac{@D}{@M}=@V$이다.'.replace('@M', R(ab)), key='밑변은 두 점 사이의 거리, 높이는 점과 직선 사이의 거리이다.', app='둘러싼 직사각형에서 귀퉁이 직각삼각형을 빼도 된다.')
    p, q, r = g.randint(1, 5), g.choice([1, 2, 3]), g.choice([-3, -2, -1]); k = g.randint(2, 8) * 1; x1, x2 = Fr(-k, q), Fr(-k, r); V = Fr(1, 2) * abs(x1 - x2) * k; E1, E2 = f'y={P([q, k])}', f'y={P([r, k])}'
    return O(locals(), v=2, lv=2, q=r'두 직선 $@{E1},\; @{E2}$과 $x$축으로 둘러싸인 삼각형의 넓이는?', val=V, lo=1, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (Fr(1, 2) * abs(x1 + x2) * k if x1 != -x2 else k, '밑변의 길이를 구할 때 두 $x$절편을 더했다.', SG), (Fr(1, 2) * x2 * k, '한쪽 직각삼각형의 넓이만 구했다.', MS)], sol=r'두 직선은 $(0,@k)$에서 만나고 $x$절편은 각각 $@{x1}, @{x2}$이다. 밑변은 $@W$, 높이는 $@k$이므로 넓이는 $@V$이다.'.replace('@W', F(abs(x1 - x2))), key='두 직선의 교점과 두 $x$절편이 삼각형의 꼭짓점이다.', app='절편이 같은 두 직선은 $y$축 위에서 만난다.')


@tpl('1', B1, '직선의 방정식', 3, '평행한 두 직선 사이의 거리', sa=True)
def pardist(g):
    a, b, h = g.choice(PY[:6]); b *= g.choice([-1, 1]); d = g.randint(1, 5); c1 = g.randint(-12, 12); c2 = c1 + h * d * g.choice([-1, 1]); f = g.choice([1, 2]); L1, L2 = ln(a, b, c1), ln(a, b, c2); k = abs(c1 - c2)
    if f == 1: return O(locals(), v=1, lv=2, q=r'평행한 두 직선 $@{L1}$과 $@{L2}$ 사이의 거리는?', val=d, lo=0, w=[(k, '$\\sqrt{a^2+b^2}$으로 나누지 않았다.', '계산 누락'), (Fr(k, abs(a) + abs(b)), '분모를 $|a|+|b|$로 계산했다.', CF), (Fr(abs(c1 + c2), h), '상수항을 빼지 않고 더했다.', SG)], sol=r'한 직선 위의 점에서 다른 직선까지의 거리와 같다. $\dfrac{|@{c1}-@!{c2}|}{\sqrt{@A+@B}}=\dfrac{@k}{@h}=@d$이다.'.replace('@A', str(a * a)).replace('@B', str(b * b)), key='평행한 두 직선 사이의 거리는 한 직선 위의 점에서 다른 직선까지의 거리이다.', app='$x, y$의 계수를 똑같이 맞춘 뒤 상수항의 차를 쓴다.')
    return O(locals(), v=2, q=r'정사각형 $\mathrm{ABCD}$의 두 변 $\mathrm{AB, CD}$가 각각 직선 $@{L1}$과 $@{L2}$ 위에 있을 때, 정사각형 $\mathrm{ABCD}$의 넓이는?', val=d * d, lo=1, w=[(d, '한 변의 길이를 답했다.', DR), (4 * d, '둘레의 길이를 답했다.', DR), (2 * d * d, '두 직선 사이의 거리를 대각선의 길이로 잘못 썼다.', '개념 혼동'), (k, '거리 공식에서 분모로 나누지 않았다.', '계산 누락')], sol=r'두 직선이 평행하므로 사이의 거리 $\dfrac{@k}{@h}=@d$가 한 변의 길이이다. 넓이는 $@d^2=@S$이다.'.replace('@S', str(d * d)), key='마주 보는 두 변이 놓인 평행선 사이의 거리가 정사각형의 한 변이다.', app='그림을 간단히 그려 무엇이 거리인지 확인한다.')


@tpl('1', B1, '원의 방정식', 3, '조건을 만족시키는 원의 방정식', sa=True)
def circfind(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a, b = (g.randint(-5, 5), g.randint(-5, 5)), (g.randint(-5, 6), g.randint(-5, 6))
        if a == b: raise Reject
        c = [-(a[0] + b[0]), -(a[1] + b[1]), a[0] * b[0] + a[1] * b[1]]; V = sum(c); A, B = pt('A', *a), pt('B', *b)
        return O(locals(), v=1, lv=2, q=r'두 점 $@A, @B$를 지름의 양 끝 점으로 하는 원의 방정식이 $x^2+y^2+ax+by+c=0$일 때, $a+b+c$의 값은?', val=V, lo=-99, w=[(-c[0] - c[1] + c[2], '$a, b$는 중심의 좌표에 $-2$를 곱한 값이다.', SG), (c[0] + c[1] - c[2], '$c$의 부호를 놓쳤다.', SG), (Fr(c[0] + c[1], 2) + c[2], '중심의 좌표를 두 배 하지 않고 썼다.', CF)], sol=r'중심은 선분의 중점이므로 $a=@p,\;b=@q$이다. 점 $\mathrm{A}$를 지나므로 $c=@r$이다. 합은 $@V$이다.'.replace('@p', F(c[0])).replace('@q', F(c[1])).replace('@r', F(c[2])), key='지름의 양 끝 점의 중점이 원의 중심이다.', app='중심을 먼저 구하고 한 점을 넣어 상수항을 정한다.')
    if f == 2:
        a, b = 2 * nz(g, -5, 5), 2 * nz(g, -5, 5); r2 = (a // 2)**2 + (b // 2)**2
        return O(locals(), v=2, lv=2, q=r'세 점 $\mathrm{O}(0,0),\;\mathrm{A}(@a,0),\;\mathrm{B}(0,@b)$를 지나는 원의 넓이는?', val=r2, tex=lambda v: F(v) + '\\pi' if v != 1 else '\\pi', lo=1, w=[(4 * r2, '선분 $\\mathrm{AB}$의 길이를 반지름으로 썼다. 이 선분은 지름이다.', '지름과 반지름'), (2 * r2, '반지름의 제곱을 두 배로 계산했다.', '계산 확인'), (Fr(abs(a * b), 2), '삼각형 $\\mathrm{OAB}$의 넓이를 구했다.', DR)], sol=r'$\angle\mathrm{AOB}=90^\circ$이므로 선분 $\mathrm{AB}$가 지름이다. $\overline{\mathrm{AB}}^2=@D$이므로 반지름의 제곱은 $@{r2}$이고 넓이는 $@{r2}\pi$이다.'.replace('@D', str(4 * r2)), key='직각삼각형의 빗변은 그 삼각형에 외접하는 원의 지름이다.', app='원점과 두 축 위의 점이 나오면 직각을 찾는다.')
    a, b = g.randint(1, 8), g.randint(1, 8); f2 = g.choice([0, 1]); V = 2 * (a + b) if f2 == 0 else a * a + b * b
    if a == b: raise Reject
    return O(locals(), v=3 + f2, lv=4, q=r'점 $(@a,@b)$를 지나고 $x$축과 $y$축에 동시에 접하는 두 원의 반지름의 길이의 @t은?'.replace('@t', '합' if f2 == 0 else '곱'), val=V, lo=1, w=[(a + b, '근과 계수의 관계에서 2를 빠뜨렸다.', CF), (a * a + b * b if f2 == 0 else 2 * (a + b), '합과 곱을 바꾸어 구했다.', DR), (2 * a * b, '전개식의 항을 잘못 묶었다. 상수항은 $a^2+b^2$ 꼴이다.', CF)], sol=r'점이 제1사분면에 있으므로 중심은 $(r,r)$이다. $(@a-r)^2+(@b-r)^2=r^2$을 정리하면 $r^2-@Sr+@Q=0$이다. 두 근의 @t은 $@V$이다.'.replace('@S', str(2 * (a + b))).replace('@Q', str(a * a + b * b)).replace('@t', '합' if f2 == 0 else '곱'), key='두 축에 동시에 접하는 원은 중심의 두 좌표의 크기가 반지름과 같다.', app='지나는 점이 몇 사분면에 있는지로 중심의 부호를 정한다.')


@tpl('1', B1, '원의 방정식', 2, '원이 되기 위한 조건', sa=True)
def circcond(g):
    p, q = nz(g, -5, 5), nz(g, -5, 5); f = g.choice([1, 2]); S_ = p * p + q * q
    if f == 1:
        E = f'x^2+y^2{co(-2*p,"x")}{co(-2*q,"y")}+k=0'; V = S_ - 1
        if V < 1: raise Reject
        return O(locals(), v=1, q=r'방정식 $@E$이 원을 나타내도록 하는 자연수 $k$의 개수는?', val=V, lo=1, w=[(S_, '반지름이 0이 되는 $k=@{S_}$까지 세었다.', '경계 포함'), (4 * S_ - 1, '$x$와 $y$의 계수를 반으로 나누지 않고 제곱했다.', CF), (abs(p) + abs(q), '제곱하지 않고 더했다.', CF)], sol=r'$(x@+a)^2+(y@+b)^2=@{S_}-k$이다. 우변이 양수여야 하므로 $k<@{S_}$이고 자연수는 $@V$개이다.'.replace('@+a', co(-p, '')).replace('@+b', co(-q, '')), key='완전제곱식으로 고쳤을 때 우변이 양수여야 원이다.', app='우변이 0이면 원이 아니라 한 점이다.')
    r = g.randint(2, 6); c = S_ - r * r; E = f'x^2+y^2{co(-2*p,"x")}{co(-2*q,"y")}{co(c,"")}=0'; V = p + q + r
    return O(locals(), v=2, lv=1, q=r'원 $@E$의 중심의 좌표가 $(a,b)$이고 반지름의 길이가 $r$일 때, $a+b+r$의 값은?', val=V, lo=-99, w=[(-p - q + r, '중심의 좌표의 부호를 반대로 읽었다.', SG), (p + q + r * r, '반지름의 제곱을 그대로 더했다.', '제곱근 누락'), (2 * p + 2 * q + r, '계수를 2로 나누지 않았다.', CF)], sol=r'$(x@+a)^2+(y@+b)^2=@c$이므로 중심은 $(@p,@q)$, 반지름의 길이는 $@r$이다.'.replace('@+a', co(-p, '')).replace('@+b', co(-q, '')).replace('@c', str(r * r)), key='완전제곱식으로 고치면 중심과 반지름이 보인다.', app='일차항의 계수를 반으로 나누고 부호를 바꾸면 중심이다.')


@tpl('1', B1, '원의 방정식', 3, '원과 직선의 위치 관계', sa=True)
def circline(g):
    a, b, h = g.choice(PY[:4]); b *= g.choice([-1, 1]); r = g.randint(1, 5); x0, y0 = g.randint(-3, 3), g.randint(-3, 3); f = g.choice([1, 2, 3]); c = a * x0 + b * y0; C = f'{"x^2" if x0==0 else "("+lin(x0)+")^2"}+{"y^2" if y0==0 else "("+lin(y0,"y")+")^2"}={r*r}'; L = ln(a, b, 0)[:-2] + '+k=0'; lo_, hi = -c - h * r, -c + h * r
    if f == 1: V, t, q_ = 2 * h * r - 1, '서로 다른 두 점에서 만나도록', '정수 $k$의 개수'; w = [(2 * h * r + 1, '접하는 경우까지 세었다.', '경계 포함'), (h * r - 1, '$k$의 한쪽 범위만 세었다.', '경우 누락'), (2 * r - 1, '거리 공식의 분모를 곱하지 않았다.', '계산 누락')]
    elif f == 2: V, t, q_ = lo_ + hi, '접하도록', '모든 실수 $k$의 값의 합'; w = [(-V if V else h * r, '중심의 좌표를 넣은 값의 부호를 놓쳤다.', SG), (hi, '접하는 두 경우 가운데 하나만 구했다.', '경우 누락'), (lo_, '접하는 두 경우 가운데 하나만 구했다.', '경우 누락')]
    else: V, t, q_ = hi + 1, '만나지 않도록', '양의 정수 $k$의 최솟값'; w = [(hi, '이 값에서는 원과 직선이 접한다.', '경계 포함'), (r + 1, '거리 공식의 분모를 곱하지 않았다.', '계산 누락'), (h * r + 1, '원의 중심이 원점이라고 보았다.' if c else FILL, '조건 누락')]
    if f == 3 and (lo_ >= 0 or hi < 1): raise Reject
    if f == 2 and c == 0: raise Reject
    s = {1: f'${lo_}<k<{hi}$이므로 정수는 ${V}$개이다.', 2: f'$k={lo_}$ 또는 $k={hi}$이므로 합은 ${V}$이다.', 3: f'$k<{lo_}$ 또는 $k>{hi}$이므로 양의 정수 가운데 가장 작은 값은 ${V}$이다.'}[f]
    return O(locals(), v=f, q=r'원 $@C$과 직선 $@L$이 @t 하는 @{q_}' + ('은?' if f != 1 else '는?'), val=V, lo=-99 if f == 2 else 0, w=w, sol=r'중심 $(@{x0},@{y0})$과 직선 사이의 거리는 $\dfrac{|@c+k|}{@h}$이다. 이것을 반지름의 길이 $@r$과 비교하면 ' + s, key='중심과 직선 사이의 거리를 반지름과 비교한다.', app='만나는 경우, 접하는 경우, 만나지 않는 경우의 부등호를 구별한다.')


@tpl('1', B1, '원의 방정식', 3, '원 밖의 점에서 그은 접선의 길이', sa=True)
def tanlen(g):
    r = g.randint(1, 6); x0, y0 = g.randint(-4, 4), g.randint(-4, 4); p = (g.randint(-8, 9), g.randint(-8, 9)); D = (p[0] - x0)**2 + (p[1] - y0)**2; L2 = D - r * r; f = g.choice([1, 2])
    if L2 <= 0: raise Reject
    n = isqrt(L2); C = f'{"x^2" if x0==0 else "("+lin(x0)+")^2"}+{"y^2" if y0==0 else "("+lin(y0,"y")+")^2"}={r*r}'; A = pt('P', *p)
    if f == 1: return O(locals(), v=1, q=r'점 $@A$에서 원 $@C$에 그은 접선의 접점을 $\mathrm{T}$라 할 때, 선분 $\mathrm{PT}$의 길이는?', val=L2, tex=lambda v: R(v), lo=1, w=[(D, '점 $\\mathrm{P}$와 중심 사이의 거리를 답했다.', DR), (D + r * r, '빗변이 아닌 변을 구하는데 제곱을 더했다.', SG), (D - r if D > r else D + r, '반지름을 제곱하지 않고 뺐다.', '계산 누락')], sol=r'중심과 점 $\mathrm{P}$ 사이의 거리의 제곱은 $@D$이다. 접점에서 반지름과 접선이 수직이므로 $\overline{\mathrm{PT}}^2=@D-@S=@{L2}$이다.'.replace('@S', str(r * r)), key='반지름과 접선은 접점에서 수직이므로 직각삼각형이 생긴다.', app='접선의 방정식을 구하지 말고 피타고라스 정리를 쓴다.')
    if n * n != L2: raise Reject
    V = r * n
    return O(locals(), v=2, lv=4, q=r'점 $@A$에서 원 $@C$에 그은 두 접선의 접점을 각각 $\mathrm{S, T}$, 원의 중심을 $\mathrm{C}$라 할 때, 사각형 $\mathrm{PSCT}$의 넓이는?', val=V, lo=1, w=[(Fr(V, 2), '삼각형 하나의 넓이만 구했다.', '경우 누락'), (2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (n, '접선의 길이를 답했다.', DR)], sol=r'$\overline{\mathrm{PC}}^2=@D$이므로 $\overline{\mathrm{PT}}=\sqrt{@D-@S}=@n$이다. 합동인 직각삼각형 두 개로 이루어지므로 넓이는 $2\times\dfrac12\times@r\times@n=@V$이다.'.replace('@S', str(r * r)), key='원 밖의 한 점에서 그은 두 접선은 합동인 직각삼각형 두 개를 만든다.', app='사각형을 중심과 점을 잇는 선분으로 나눈다.')


@tpl('1', B1, '원의 방정식', 4, '거리의 비가 일정한 점이 그리는 도형', sa=True)
def apollo(g):
    m, n = g.choice([(2, 1), (3, 1), (3, 2), (1, 2), (1, 3), (2, 3)]); a, b = g.sample(range(-6, 10), 2); k = abs(m * m - n * n); r = Fr(m * n * abs(a - b), k); cx = Fr(n * n * a - m * m * b, n * n - m * m); f = g.choice([1, 2])
    if r.denominator > 1 or cx.denominator > 1: raise Reject
    A, B = pt('A', a, 0), pt('B', b, 0); x, y = cx + r, 0; must(close(n * abs(x - a), m * abs(x - b))); V = r if f == 1 else cx; t = '반지름의 길이' if f == 1 else '중심의 $x$좌표'
    return O(locals(), v=f, q=r'두 점 $@A, @B$에 대하여 $\overline{\mathrm{AP}}:\overline{\mathrm{BP}}=@m:@n$을 만족시키는 점 $\mathrm{P}$가 그리는 도형은 원이다. 이 원의 @t는?', val=V, lo=-99 if f == 2 else 1, w=[(2 * r if f == 1 else Fr(n * a + m * b, m + n), '지름의 길이를 답했다.' if f == 1 else '선분 $\\mathrm{AB}$를 내분하는 점의 좌표를 답했다.', DR), (r * r if f == 1 else -cx, '반지름의 제곱을 답했다.' if f == 1 else '중심의 좌표의 부호를 반대로 읽었다.', '제곱근 누락' if f == 1 else SG), (Fr(abs(a - b), m + n) if f == 1 else Fr(a + b, 2), '내분한 한 부분의 길이를 답했다.' if f == 1 else '두 점의 중점을 답했다.', '개념 혼동')], sol=r'$\mathrm{P}(x,y)$라 하면 $@n^2\{(x@p)^2+y^2\}=@m^2\{(x@q)^2+y^2\}$이다. 정리하면 $@Z+y^2=@S$이므로 구하는 값은 $@V$이다.'.replace('@p', co(-a, '')).replace('@q', co(-b, '')).replace('@Z', 'x^2' if cx == 0 else f'({lin(cx)})^2').replace('@S', F(r * r)).replace('(x)^2', 'x^2'), key='거리의 비는 제곱하여 $x, y$의 식으로 바꾼다.', app='지름의 양 끝은 $x$축 위에서 비를 만족시키는 두 점이다.')


@tpl('1', B1, '원의 방정식', 4, '원 위의 점과 삼각형의 넓이', sa=True)
def circtri(g):
    a, b, h = g.choice(PY[:4]); k = g.choice([1, 2]) if h == 5 else 1; A, B = (a * k, 0), (0, b * k); AB = h * k; r = g.randint(1, 3); C0 = (-g.randint(0, 4), -g.randint(0, 4)); d = Fr(abs(b * C0[0] + a * C0[1] - a * b * k), h)
    if d <= r or d.denominator > 1: raise Reject
    V = Fr(AB, 2) * (d + r); W = Fr(AB, 2) * (d - r); f = g.choice([1, 2]); X, Y = (V, W) if f == 1 else (W, V); x0, y0 = C0; C = f'{"x^2" if x0==0 else "("+lin(x0)+")^2"}+{"y^2" if y0==0 else "("+lin(y0,"y")+")^2"}={r*r}'.replace('=1', '=1'); PA, PB = pt('A', *A), pt('B', *B); t = '최댓값' if f == 1 else '최솟값'; s = '+' if f == 1 else '-'
    return O(locals(), v=f, q=r'두 점 $@{PA}, @{PB}$와 원 $@C$ 위의 점 $\mathrm{P}$에 대하여 삼각형 $\mathrm{ABP}$의 넓이의 @t은?', val=X, lo=1, w=[(Y, '최댓값과 최솟값을 바꾸어 구했다.', DR), (Fr(AB, 2) * d, '원의 중심에서의 넓이를 구했다.', '조건 누락'), (2 * X, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (d + r if f == 1 else d - r, '높이만 구했다.', DR)], sol=r'$\overline{\mathrm{AB}}=@{AB}$이고 중심과 직선 $\mathrm{AB}$ 사이의 거리는 $@d$이다. 높이의 @t은 $@d@s@r=@H$이므로 넓이는 $\dfrac12\times@{AB}\times@H=@X$이다.'.replace('@H', F(d + r if f == 1 else d - r)), key='밑변이 고정되면 넓이는 높이로 정해진다.', app='원의 중심에서 직선까지의 거리에 반지름을 더하거나 뺀다.')


@tpl('1', B1, '도형의 이동', 4, '이동한 원과 직선이 접할 조건', sa=True)
def movetan(g):
    a, b, h = g.choice(PY[:4]); b *= g.choice([-1, 1]); r = g.randint(1, 4) ; x0, y0 = g.randint(-3, 3), g.randint(-3, 3); c = g.randint(-10, 10); s = a * x0 + b * y0 + c; k1, k2 = Fr(h * r - s, a), Fr(-h * r - s, a); f = g.choice([1, 2]); V = k1 + k2; C = f'{"x^2" if x0==0 else "("+lin(x0)+")^2"}+{"y^2" if y0==0 else "("+lin(y0,"y")+")^2"}={r*r}'; L = ln(a, b, c)
    if f == 1:
        if V == 0 or V.denominator > 5: raise Reject
        return O(locals(), v=1, q=r'원 $@C$을 $x$축의 방향으로 $a$만큼 평행이동한 원이 직선 $@L$에 접할 때, 모든 실수 $a$의 값의 합은?', val=V, lo=-99, w=[(k1, '접하는 두 경우 가운데 하나만 구했다.', '경우 누락'), (k2, '접하는 두 경우 가운데 하나만 구했다.', '경우 누락'), (-V, '평행이동한 중심의 부호를 반대로 썼다.', SG)], sol=r'옮긴 원의 중심은 $(@{x0}+a,@{y0})$이고 반지름은 $@r$이다. $\dfrac{|@{A}a@+s|}{@h}=@r$에서 $a=@{k1}$ 또는 $a=@{k2}$이다. 합은 $@V$이다.'.replace('@{A}a', co(a, 'a', True)), key='원을 옮기면 중심만 옮겨지고 반지름은 그대로다.', app='중심의 좌표를 먼저 옮긴 뒤 거리 공식을 쓴다.')
    c2 = g.choice([-1, 1]) * h * r - (a * y0 + b * x0); L = ln(a, b, 0)[:-2] + '+k=0'; ks = (h * r - (a * y0 + b * x0), -h * r - (a * y0 + b * x0)); V = sum(ks)
    if V == 0 or x0 == y0: raise Reject
    return O(locals(), v=2, q=r'원 $@C$을 직선 $y=x$에 대하여 대칭이동한 원이 직선 $@L$에 접할 때, 모든 실수 $k$의 값의 합은?', val=V, lo=-99, w=[(-2 * (a * x0 + b * y0), '대칭이동하지 않은 원으로 계산했다.', '조건 누락'), (ks[0], '접하는 두 경우 가운데 하나만 구했다.', '경우 누락'), (ks[1], '접하는 두 경우 가운데 하나만 구했다.', '경우 누락'), (-V, '부호를 놓쳤다.', SG)], sol=r'옮긴 원의 중심은 $(@{y0},@{x0})$이고 반지름은 $@r$이다. $|@m+k|=@M$에서 $k=@p$ 또는 $k=@q$이다. 합은 $@V$이다.'.replace('@m', F(a * y0 + b * x0)).replace('@M', str(h * r)).replace('@p', F(ks[0])).replace('@q', F(ks[1])), key='직선 $y=x$에 대한 대칭이동은 $x$좌표와 $y$좌표를 바꾼다.', app='중심의 좌표를 먼저 옮긴 뒤 거리 공식을 쓴다.')


@tpl('1', B1, '도형의 이동', 3, '이동을 되풀이한 점의 좌표', sa=True)
def moverep(g):
    p = (g.randint(1, 6), g.randint(1, 6)); T2 = {'$x$축': lambda x, y: (x, -y), '$y$축': lambda x, y: (-x, y), '직선 $y=x$': lambda x, y: (y, x), '원점': lambda x, y: (-x, -y)}; a, b = g.sample(list(T2), 2); n = g.randint(20, 120)
    if p[0] == p[1]: raise Reject
    seq = [p]; 
    for i in range(n): seq.append(T2[(a, b)[i % 2]](*seq[-1]))
    per = next(k for k in (2, 4, 8) if all(seq[i] == seq[i + k] for i in range(8))); V = 2 * seq[n][0] + seq[n][1]; A = pt('P_0', *p).replace('\\mathrm{P_0}', '\\mathrm{P}_0'); lst = '$, $'.join(f'({x},{y})' for x, y in seq[1:per + 1]); f = 1 if per == 4 else 2; u = [2 * x + y for x, y in seq[:per]]
    if per == 2: raise Reject
    return O(locals(), v=f, q=r'점 $@A$를 @a에 대하여 대칭이동한 점을 $\mathrm{P}_1$, 점 $\mathrm{P}_1$을 @b에 대하여 대칭이동한 점을 $\mathrm{P}_2$, 점 $\mathrm{P}_2$를 @a에 대하여 대칭이동한 점을 $\mathrm{P}_3$이라 하자. 이와 같이 @{a}와 @b에 대한 대칭이동을 번갈아 되풀이할 때, 점 $\mathrm{P}_{@n}$의 좌표 $(p,q)$에 대하여 $2p+q$의 값은?'.replace('@{a}와', J(a, '과/와')), val=V, lo=-99, w=[(x, '몇 번 만에 처음 점으로 돌아오는지, 나머지가 얼마인지 다시 센다.', '주기 착각') for x in dict.fromkeys(u) if x != V][:3], sol=r'차례로 구하면 $@{lst}$이고 $@{per}$번마다 처음 점으로 돌아온다. $@n$을 $@{per}$로 나눈 나머지가 $@r$이므로 $2p+q=@V$이다.'.replace('@r', str(n % per)), key='대칭이동을 되풀이하면 몇 번마다 처음으로 돌아온다.', app='처음으로 돌아올 때까지만 직접 적고 나머지로 자리를 찾는다.')


@tpl('1', B2, '집합', 1, '집합의 연산', sa=True)
def setops(g):
    U = set(range(1, g.choice([8, 9, 10, 12]) + 1)); n = len(U)
    if n:
        A, B = set(g.sample(sorted(U), g.randint(4, 6))), set(g.sample(sorted(U), g.randint(4, 6))); e, X = g.choice([('A-B', A - B), ('A\\cap B', A & B), ('(A\\cup B)^C', U - (A | B)), ('A^C\\cap B', B - A), ('(A-B)\\cup(B-A)', A ^ B), ('A^C\\cup B', (U - A) | B)])
        if len(X) < 2 or not A & B or not A - B or not B - A: raise Reject
        s = lambda S_: '\\{' + ', '.join(map(str, sorted(S_))) + '\\}'; V = sum(X); a, b, x = s(A), s(B), s(X); o = [y for y in (A & B, A | B, A - B, B - A, A ^ B) if y != X and sum(y) != V]; g.shuffle(o); nm = {tuple(sorted(A & B)): '교집합', tuple(sorted(A | B)): '합집합', tuple(sorted(A - B)): '차집합 $A-B$', tuple(sorted(B - A)): '차집합 $B-A$', tuple(sorted(A ^ B)): '두 차집합의 합집합'}
        return O(locals(), v=1, q=r'전체집합 $U=\{x\mid x\text{는 }@n\text{ 이하의 자연수}\}$의 두 부분집합 $A=@a,\; B=@b$에 대하여 집합 $@e$의 모든 원소의 합은?', val=V, lo=0, w=[(sum(y), f'{nm[tuple(sorted(y))]}의 원소를 더했다.', '기호 혼동') for y in o[:3]] + [(len(X), '원소의 합이 아니라 개수를 구했다.', DR)], sol=r'$@e=@x$이므로 합은 $@V$이다.', key='차집합은 앞에서 뒤를 빼고, 여집합은 전체에서 뺀다.', app='벤 다이어그램에 원소를 하나씩 적어 넣는다.')


@tpl('1', B2, '집합', 3, '배수의 집합과 연산', sa=True)
def multset(g):
    f = g.choice([1, 2, 3]); a, b = g.sample([2, 3, 4, 5, 6, 8, 9, 10, 12, 15], 2); d = gcd(a, b); l = a * b // d
    if a % b == 0 or b % a == 0 or l > 90: raise Reject
    if f == 1: return O(locals(), v=1, lv=2, q=r'자연수 $k$의 양의 배수의 집합을 $A_k$라 할 때, $A_{@a}\cap A_{@b}=A_n$을 만족시키는 자연수 $n$의 값은?', val=l, lo=1, w=[(a * b, '두 수의 곱을 답했다. 공통인 약수가 있으면 최소공배수가 더 작다.', '개념 혼동'), (d, '최대공약수를 구했다.', '개념 혼동'), (a + b, '두 수를 더했다.', '개념 혼동')], sol=r'$@a$의 배수이면서 $@b$의 배수인 수는 두 수의 최소공배수 $@l$의 배수이다. 따라서 $n=@l$이다.', key='두 배수 집합의 교집합은 최소공배수의 배수의 집합이다.', app='교집합은 최소공배수, 합집합을 품는 집합은 최대공약수로 생각한다.')
    if f == 2:
        if d == 1: raise Reject
        return O(locals(), v=2, q=r'자연수 $k$의 양의 배수의 집합을 $A_k$라 할 때, $(A_{@a}\cup A_{@b})\subset A_n$을 만족시키는 자연수 $n$의 최댓값은?', val=d, lo=1, w=[(l, '최소공배수를 구했다. 포함하는 쪽의 수는 작아야 한다.', '포함 관계'), (min(a, b), '한 집합만 포함하도록 정했다.', '조건 누락'), (1, '최솟값을 답했다.', DR)], sol=r'$A_{@a}\subset A_n$이려면 $n$은 $@a$의 약수, $A_{@b}\subset A_n$이려면 $n$은 $@b$의 약수여야 한다. 공약수 가운데 가장 큰 값은 $@d$이다.', key='$A_m\\subset A_n$이면 $n$은 $m$의 약수이다.', app='배수의 집합은 수가 작을수록 커진다.')
    N = g.choice([50, 60, 80, 100, 120]); x, y, z = N // a, N // b, N // l; t, V = g.choice([('A_{%d}\\cup A_{%d}' % (a, b), x + y - z), ('A_{%d}-A_{%d}' % (a, b), x - z), ('(A_{%d}\\cup A_{%d})^C' % (a, b), N - x - y + z)]); must(V == len([i for i in range(1, N + 1) if {'\\cup': i % a == 0 or i % b == 0, '-A': i % a == 0 and i % b, '^C': i % a and i % b}['^C' if '^C' in t else '-A' if '-A' in t else '\\cup']]))
    return O(locals(), v=3, q=r'전체집합 $U=\{x\mid x\text{는 }@N\text{ 이하의 자연수}\}$의 부분집합 중에서 $k$의 배수의 집합을 $A_k$라 할 때, 집합 $@t$의 원소의 개수는?', val=V, lo=0, w=[(x + y if 'cup' in t and '^C' not in t else x if '-A' in t else N - x - y, '두 집합에 겹치는 원소를 처리하지 않았다.', '중복 세기'), (z, '교집합의 원소의 개수를 구했다.', DR), (N - V, '반대쪽 집합의 원소의 개수를 구했다.', DR)], sol=r'$n(A_{@a})=@x,\; n(A_{@b})=@y,\; n(A_{@a}\cap A_{@b})=n(A_{@l})=@z$이다. 이를 이용하면 $@V$개이다.', key='두 배수 집합의 교집합은 최소공배수의 배수의 집합이다.', app='겹치는 원소의 개수를 먼저 구한다.')


@tpl('1', B2, '집합', 4, '조건이 있는 부분집합과 원소의 합', sa=True)
def subsetsum(g):
    f = g.choice([1, 2, 3, 4]); n = g.randint(4, 6)
    if f == 1:
        S_ = cset(g, range(1, 12), g.randint(3, 5)); m = len(S_); s = sum(S_); V = s * 2**(m - 1); A = ', '.join(map(str, S_)); must(V == sum(sum(c) for k in range(m + 1) for c in combinations(S_, k)))
        return O(locals(), v=1, q=r'집합 $A=\{@A\}$의 부분집합을 $A_1, A_2, A_3, \cdots, A_{@N}$이라 하고, 집합 $A_k$의 모든 원소의 합을 $s_k$라 하자. $s_1+s_2+s_3+\cdots+s_{@N}$의 값은? (단, 공집합의 원소의 합은 0으로 한다.)'.replace('@N', str(2**m)), val=V, lo=1, w=[(s * 2**m, '각 원소가 모든 부분집합에 들어간다고 보았다.', '개념 혼동'), (s, '원래 집합의 원소의 합만 구했다.', DR), (s * m, '각 원소가 $@m$번 나온다고 보았다.', '개념 혼동')], sol=r'원소 하나가 들어 있는 부분집합은 $2^{@M}=@K$개이다. 원소마다 $@K$번씩 더해지므로 $@K\times@s=@V$이다.'.replace('@M', str(m - 1)).replace('@K', str(2**(m - 1))), key='원소 하나가 몇 개의 부분집합에 들어가는지로 센다.', app='부분집합을 늘어놓지 말고 원소마다 나오는 횟수를 센다.')
    U = list(range(1, n + 2)); N = n + 1; al = [c for k in range(N + 1) for c in combinations(U, k)]
    if f == 2: k = g.randint(2, 4); V = sum(1 for c in al if c and min(c) == k); e = f'가장 작은 원소가 {k}인 것의 개수'; s = f'${k}$은 반드시 들어가고 ${k}$보다 작은 수는 들어가지 않는다. {k}보다 큰 원소 ${N-k}$개는 넣거나 빼도 되므로 $2^{N-k}={V}$개이다.'; w = [(2 * V, f'${k}$보다 큰 원소의 개수를 하나 많게 세었다.', '세기 실수'), (2**(N - 1), '작은 수가 들어가지 않는 조건을 빠뜨렸다.', '조건 누락'), (V - 1, '큰 원소가 하나도 없는 경우를 빼고 세었다.', '경우 누락')]
    elif f == 3: ev_ = N // 2; V = 2**N - 2**(N - ev_); must(V == sum(1 for c in al if any(x % 2 == 0 for x in c))); e = '적어도 하나의 짝수를 원소로 갖는 것의 개수'; s = f'부분집합은 모두 $2^{N}$개이고, 짝수가 하나도 없는 것은 $2^{N-ev_}$개이다. $2^{N}-2^{N-ev_}={V}$개이다.'; w = [(2**(N - ev_), '짝수가 하나도 없는 부분집합을 세었다.', DR), (2**ev_ - 1, '홀수인 원소를 넣거나 빼는 경우를 생각하지 않았다.', '경우 누락'), (2**N - 1, '공집합만 뺐다.', '조건 해석')]
    else: V = sum(1 for c in al if len(c) >= 2 and all(y - x > 1 for x, y in zip(c, c[1:]))); e = '원소가 두 개 이상이고 연속하는 두 자연수를 원소로 갖지 않는 것의 개수'; cn = [sum(1 for c in al if len(c) == k and all(y - x > 1 for x, y in zip(c, c[1:]))) for k in range(2, 5)]; s = f'원소의 개수가 2, 3, 4일 때를 나누어 세면 차례로 ${cn[0]}, {cn[1]}, {cn[2]}$개이다. 합은 ${V}$이다.'; w = [(cn[0], '원소가 두 개인 경우만 세었다.', '경우 누락'), (V + N + 1, '원소가 하나 이하인 부분집합까지 세었다.', '조건 누락'), (comb(N, 2), '연속하지 않는다는 조건을 쓰지 않고 두 원소를 골랐다.', '조건 누락')]
    return O(locals(), v=f, lv={2: 2, 3: 3, 4: 4}[f], q=r'집합 $A=\{1, 2, 3, \cdots, @N\}$의 부분집합 중에서 @{e}는?', val=V, lo=0, w=w, sol=s, key='반드시 들어가는 원소, 들어가면 안 되는 원소, 마음대로인 원소로 나눈다.', app='적어도라는 말이 있으면 전체에서 반대 경우를 뺀다.')


SP = [('A-B=A\\cap B^C', 1, '$A-B$는 $A$에는 속하고 $B$에는 속하지 않는 원소의 집합이다.'), ('(A\\cup B)^C=A^C\\cap B^C', 1, '드모르간의 법칙이다.'), ('(A\\cap B)^C=A^C\\cap B^C', 0, '교집합의 여집합은 $A^C\\cup B^C$이다.'), ('(A-B)\\cup(A\\cap B)=A', 1, '$A$의 원소를 $B$에 속하지 않는 것과 속하는 것으로 나눈 것이다.'), ('A-B=B-A', 0, '빼는 순서를 바꾸면 일반적으로 다른 집합이 된다.'), ('(A\\cup B)-B=A', 0, '$A$와 $B$에 함께 속하는 원소가 빠지므로 $A-B$가 된다.'), ('A\\cap(A\\cup B)=A', 1, '$A\\subset(A\\cup B)$이므로 성립한다.'), ('(A\\cup B)\\cap(A\\cup B^C)=A', 1, '분배법칙으로 $A\\cup(B\\cap B^C)=A\\cup\\varnothing=A$이다.'),
      ('A-(B\\cup C)=(A-B)\\cap(A-C)', 1, '$A\\cap B^C\\cap C^C$로 같다.'), ('A-(B\\cap C)=(A-B)\\cap(A-C)', 0, '$A\\cap(B^C\\cup C^C)$이므로 $(A-B)\\cup(A-C)$와 같다.'), ('(A-B)^C=A^C\\cup B', 1, '$(A\\cap B^C)^C$에 드모르간의 법칙을 쓴 것이다.'), ('(A\\cap B)\\cup(A^C\\cap B)=A', 0, '분배법칙으로 $(A\\cup A^C)\\cap B=B$이다.')]
SI = [('A\\subset B\\text{이면 }A\\cap B=A', 1, '$A$의 모든 원소가 $B$에도 속한다.'), ('A\\subset B\\text{이면 }B^C\\subset A^C', 1, '$B$에 속하지 않는 원소는 $A$에도 속하지 않는다.'), ('A\\subset B\\text{이면 }B-A=\\varnothing', 0, '비어 있는 것은 $A-B$이다.'), ('A\\cap B=\\varnothing\\text{이면 }A\\subset B^C', 1, '$A$의 원소는 모두 $B$에 속하지 않는다.'), ('A\\cup B=A\\text{이면 }A\\subset B', 0, '$B\\subset A$라는 뜻이다.'), ('A\\cap B=A\\cap C\\text{이면 }B=C', 0, '$A$ 밖에 있는 원소가 다를 수 있다.')]


@tpl('1', B2, '집합', 3, '집합의 연산에 대한 성질')
def setprop(g):
    pool = [(f'${t}$', bool(b), w, '기호 혼동') for t, b, w in g.sample(SP, 2) + [g.choice(SI)]]
    return dict(q='전체집합 $U$의 세 부분집합 $A, B, C$에 대하여 〈보기〉에서 항상 옳은 것만을 있는 대로 고른 것은?', bogi=pool, key='차집합은 $A\\cap B^C$로 바꾸면 법칙을 쓸 수 있다.', app='헷갈리면 벤 다이어그램의 영역에 번호를 붙여 확인한다.')


PR = [('$x=1$이면 $x^2=1$이다.', 1, 0, '$x=-1$일 때도 $x^2=1$이다.'), ('$xy=0$이면 $x=0$이다.', 0, 1, '$x=0$이면 $xy=0$은 참이다.'), ('$x>2$이면 $x^2>4$이다.', 1, 0, '$x=-3$이면 $x^2>4$이지만 $x>2$가 아니다.'), ('$x+y>0$이면 $x>0$이고 $y>0$이다.', 0, 1, '두 수가 모두 양수이면 합도 양수이다.'), ('$x^2+y^2=0$이면 $x=0$이고 $y=0$이다.', 1, 1, '두 수가 모두 0이면 제곱의 합도 0이다.'), ('$x=y$이면 $x^2=y^2$이다.', 1, 0, '$x=1, y=-1$이면 $x^2=y^2$이지만 $x\\ne y$이다.'), ('$xy>0$이면 $x>0$이고 $y>0$이다.', 0, 1, '두 양수의 곱은 양수이다.'), ('$|x|=|y|$이면 $x^2=y^2$이다.', 1, 1, '$x^2=y^2$이면 두 수의 절댓값이 같다.'), ('$x<0$이면 $|x|=-x$이다.', 1, 0, '$x=0$일 때도 $|x|=-x$이다.'), ('$x^3=y^3$이면 $x=y$이다.', 1, 1, '$x=y$이면 세제곱한 값도 같다.'),
      ('$x\\ge1$이고 $y\\ge1$이면 $x+y\\ge2$이다.', 1, 0, '$x=0, y=3$이면 합은 2 이상이지만 $x\\ge1$이 아니다.'), ('$x$가 4의 배수이면 $x$는 2의 배수이다.', 1, 0, '2는 2의 배수이지만 4의 배수가 아니다.'), ('$x$가 6의 배수이면 $x$는 2의 배수이고 3의 배수이다.', 1, 1, '2의 배수이면서 3의 배수인 수는 6의 배수이다.'), ('삼각형 $\\mathrm{ABC}$가 정삼각형이면 이등변삼각형이다.', 1, 0, '두 변만 같은 이등변삼각형도 있다.')]


@tpl('1', B2, '명제', 2, '명제의 역의 참과 거짓')
def converse(g):
    f = g.choice([1, 2]); s = g.sample(PR, 3)
    if f == 1: b = [(t, bool(c), '역은 ' + ('참이다. ' if c else '거짓이다. ') + w, '역과 대우 혼동') for t, a, c, w in s]; q = '〈보기〉의 명제 중에서 그 역이 참인 것만을 있는 대로 고른 것은? (단, $x, y$는 실수이고 배수에서는 자연수이다.)'
    else:
        ce = {0: '$x=0, y=1$', 1: ''}; cx = {'$xy=0$이면 $x=0$이다.': '$x=1, y=0$은 반례이다.', '$x+y>0$이면 $x>0$이고 $y>0$이다.': '$x=3, y=-1$은 반례이다.', '$xy>0$이면 $x>0$이고 $y>0$이다.': '$x=-1, y=-1$은 반례이다.'}
        b = [(t, bool(a), '원래 명제가 참이므로 대우도 참이다.' if a else '원래 명제가 거짓이므로 대우도 거짓이다. ' + cx[t], '역과 대우 혼동') for t, a, c, w in s]; q = '〈보기〉의 명제 중에서 그 대우가 참인 것만을 있는 대로 고른 것은? (단, $x, y$는 실수이고 배수에서는 자연수이다.)'
    return dict(v=f, q=q, bogi=b, key='대우의 참과 거짓은 원래 명제와 같지만, 역은 따로 확인해야 한다.', app='역은 가정과 결론을 바꾸어 적은 뒤 반례를 찾는다.')


@tpl('1', B2, '명제', 3, '모든과 어떤이 들어 있는 명제', sa=True)
def quantify(g):
    m = g.randint(1, 6); f = g.choice([1, 2, 3]); n2 = m * m; e = g.choice([0, 1])
    if f == 1: E = f'모든 실수 $x$에 대하여 $x^2-2kx+{n2}{"\\\\ge" if e else ">"}0$이다.'.replace('\\\\', '\\'); V = 2 * m + 1 if e else 2 * m - 1; h = '참'; s = f'이차방정식의 판별식이 {"0 이하" if e else "음수"}여야 하므로 $k^2{"\\\\le" if e else "<"}{n2}$이다.'.replace('\\\\', '\\')
    elif f == 2: E = f'어떤 실수 $x$에 대하여 $x^2-2kx+{n2}<0$이다.'; V = 2 * m + 1; h = '거짓'; s = f'이 명제가 거짓이면 그 부정인 “모든 실수 $x$에 대하여 $x^2-2kx+{n2}\\ge0$이다.”가 참이다. $k^2\\le{n2}$이다.'; e = 1
    else: E = f'어떤 실수 $x$에 대하여 $x^2-2kx+{n2}\\le0$이다.'; V = 2 * m - 1; h = '거짓'; s = f'이 명제가 거짓이면 그 부정인 “모든 실수 $x$에 대하여 $x^2-2kx+{n2}>0$이다.”가 참이다. $k^2<{n2}$이다.'; e = 0
    return O(locals(), v=f, lv=3 if f == 1 else 4, q=r'명제 “@E”가 @h이 되도록 하는 정수 $k$의 개수는?', val=V, lo=0, w=[(V + (-2 if e else 2), '등호가 들어가는지를 반대로 판단했다.', '경계 확인'), (m if e else m - 1, '양수인 $k$만 세었다.', '경우 누락'), (V - 1, '$k=0$을 빠뜨렸다.', '경우 누락')], sol=s + r' 이를 만족시키는 정수 $k$는 $@V$개이다.', key='‘어떤’이 들어간 명제의 부정은 ‘모든’이 들어간 명제이다.', app='거짓이라는 조건이면 먼저 부정을 만들어 참인 명제로 바꾼다.')


@tpl('1', B2, '명제', 3, '삼단논법과 대우')
def syllog(g):
    nm = ['p', 'q', 'r', 's'][:g.choice([3, 4])]; n = len(nm); L = [(i, b) for i in range(n) for b in (0, 1)]; txt_ = lambda l: ('\\sim ' if l[1] else '') + nm[l[0]]; order = list(range(n)); g.shuffle(order); sg = [g.randint(0, 1) for _ in nm]; ch = [(i, sg[i]) for i in order]; neg = lambda l: (l[0], 1 - l[1]); imp = []
    for a, b in zip(ch, ch[1:]): imp.append((a, b) if g.random() < .5 else (neg(b), neg(a)))
    g.shuffle(imp); hold = lambda l, t: bool(t[l[0]]) ^ bool(l[1]); W = [t for t in product((0, 1), repeat=n) if all(not hold(a, t) or hold(b, t) for a, b in imp)]
    valid = lambda a, b: all(not hold(a, t) or hold(b, t) for t in W); st = [(a, b) for a in L for b in L if a[0] != b[0]]; g.shuffle(st); giv = imp + [(neg(b), neg(a)) for a, b in imp]
    ok = [x for x in st if valid(*x) and x not in giv]; no = [x for x in st if not valid(*x)]
    if not ok or len(no) < 4: raise Reject
    A = ok[0]; T_ = lambda x: f'${txt_(x[0])}\\Rightarrow {txt_(x[1])}$'.replace('\\Rightarrow', '\\longrightarrow'); rv = (A[1], A[0]); no.sort(key=lambda x: (x != rv, x[0][0] not in (A[0][0], A[1][0])))
    path_ = '\\Rightarrow '.join(txt_(l) for l in (ch if valid(ch[0], ch[-1]) and ch.index(A[0]) < ch.index(A[1]) else [neg(l) for l in ch[::-1]])) if A[0] in ch else '\\Rightarrow '.join(txt_(neg(l)) for l in ch[::-1])
    G_ = ', '.join(T_(x) for x in imp)
    return dict(v=n, lv=3 if n == 3 else 4, q=f'{"세" if n == 3 else "네"} 조건 ${", ".join(nm)}$에 대하여 명제 {G_}가 모두 참일 때, 다음 중 항상 참인 명제는?', val=T_(A), wrong=[(T_(x), '참인 명제의 역이다. 역은 항상 참이라고 할 수 없다.' if x == rv else '주어진 명제와 그 대우를 이어도 나오지 않는다.', '역과 대우 혼동') for x in no[:4]], sol=f'주어진 명제와 그 대우를 이으면 ${path_}$이다. 여기에서 {T_(A)}이 참임을 알 수 있다.', key='명제가 참이면 대우도 참이고, 이어지는 명제끼리는 건너뛸 수 있다.', app='화살표를 한 줄로 이을 수 있게 필요한 것만 대우로 바꾼다.')


@tpl('1', B2, '명제', 4, '증명 과정의 빈칸', w=.8)
def proofblank(g):
    f = g.choice([1, 2, 3]); T5 = lambda a, b, c: f'(가) ${a}$, (나) ${b}$, (다) ${c}$'
    if f == 1:
        p = g.choice([2, 3, 5, 7, 11]); pas = f'<p>$\\sqrt{{{p}}}$이 유리수라고 가정하면 $\\sqrt{{{p}}}=\\dfrac nm$ ($m, n$은 서로소인 자연수)으로 나타낼 수 있다.</p><p>양변을 제곱하여 정리하면 $n^2=$ (가) $\\cdots$ ㉠이다. $n^2$이 {p}의 배수이므로 $n$도 {p}의 배수이다.</p><p>$n=$ (나) ($k$는 자연수)로 놓고 ㉠에 대입하면 $m^2=$ (다) 이다. 그러면 $m$도 {p}의 배수가 되어 $m, n$이 서로소라는 가정에 모순이다. 따라서 $\\sqrt{{{p}}}$은 유리수가 아니다.</p>'
        A = T5(f'{p}m^2', f'{p}k', f'{p}k^2'); w = [(T5(f'{p}m^2', f'{p}k', f'{p*p}k^2'), f'${p}m^2={p*p}k^2$의 양변을 ${p}$로 나누지 않았다.', '계산 누락'), (T5(f'{p}m^2', f'{p}k', 'k^2'), f'양변을 {p}로 두 번 나누었다.', '계산 확인'), (T5(f'{p*p}m^2', f'{p}k', 'k^2'), f'$\\sqrt{{{p}}}$을 제곱하면 ${p}$이다.', '계산 확인'), (T5('m^2', f'{p}k', f'{p*p}k^2'), f'(가)에서 ${p}$를 곱하지 않았다.', '계산 누락')]; s = f'$\\sqrt{{{p}}}\\,m=n$의 양변을 제곱하면 $n^2={p}m^2$이다. $n={p}k$를 넣으면 ${p*p}k^2={p}m^2$이므로 $m^2={p}k^2$이다.'; q = f'다음은 $\\sqrt{{{p}}}$이 유리수가 아님을 증명하는 과정이다. (가), (나), (다)에 알맞은 것은?'
    elif f == 2:
        r = g.choice([1, 2]); q = '다음은 자연수 $n$에 대하여 명제 “$n^2$이 3의 배수이면 $n$은 3의 배수이다.”가 참임을 증명하는 과정이다. (가), (나), (다)에 알맞은 것은?'; pas = '<p>주어진 명제의 대우는 “$n$이 3의 배수가 아니면 $n^2$은 3의 배수가 아니다.”이다.</p><p>$n$이 3의 배수가 아니면 $n=3k-1$ 또는 $n=$ (가) ($k$는 자연수)로 나타낼 수 있다.</p><p>$n=3k-1$이면 $n^2=3($ (나) $)+1$이고, $n=$ (가) 이면 $n^2=3($ (다) $)+1$이므로 어느 경우에나 $n^2$은 3으로 나눈 나머지가 1이다.</p><p>대우가 참이므로 주어진 명제도 참이다.</p>'
        A = T5('3k-2', '3k^2-2k', '3k^2-4k+1'); w = [(T5('3k-2', '3k^2-2k', '3k^2-4k+4'), '$(3k-2)^2=9k^2-12k+4$에서 1을 남기고 묶어야 한다.', '계산 확인'), (T5('3k-2', '3k^2-6k', '3k^2-4k+1'), '$(3k-1)^2=9k^2-6k+1$을 3으로 묶을 때 일차항을 나누지 않았다.', '계산 누락'), (T5('3k', '3k^2-2k', '3k^2'), '$3k$는 3의 배수이므로 대우의 가정에 맞지 않는다.', '조건 확인'), (T5('3k-2', '3k^2+2k', '3k^2+4k+1'), '일차항의 부호를 놓쳤다.', SG)]; s = '3으로 나눈 나머지가 1인 자연수는 $3k-2$로 나타낸다. $(3k-1)^2=3(3k^2-2k)+1$, $(3k-2)^2=9k^2-12k+4=3(3k^2-4k+1)+1$이다.'
    else:
        c = g.choice([2, 3, 4]); q = f'다음은 두 실수 $a, b$에 대하여 부등식 $a^2+{c*c}b^2\\ge {2*c}ab$가 성립함을 증명하는 과정이다. (가), (나), (다)에 알맞은 것은?'; pas = f'<p>$a^2+{c*c}b^2-{2*c}ab=($ (가) $)^2$이다.</p><p>$a, b$가 실수이므로 $($ (가) $)^2$ (나) $0$이다.</p><p>따라서 $a^2+{c*c}b^2\\ge {2*c}ab$이고, 등호는 (다) 일 때 성립한다.</p>'
        A = T5(f'a-{c}b', '\\ge', f'a={c}b'); w = [(T5(f'a-{c}b', '>', f'a={c}b'), '제곱한 값은 0일 수도 있으므로 등호가 필요하다.', '등호 누락'), (T5(f'a+{c}b', '\\ge', f'a=-{c}b'), '가운데 항의 부호가 맞지 않는다.', SG), (T5(f'a-{c}b', '\\ge', f'{c}a=b'), f'$a-{c}b=0$을 바르게 옮기지 않았다.', '계산 확인'), (T5(f'a-{c*c}b', '\\ge', f'a={c*c}b'), f'$b^2$의 계수 ${c*c}$의 제곱근은 ${c}$이다.', '제곱근 누락')]; s = f'$a^2-{2*c}ab+{c*c}b^2=(a-{c}b)^2\\ge0$이고, 등호는 $a-{c}b=0$일 때 성립한다.'
    return dict(v=f, lv={1: 3, 2: 4, 3: 2}[f], pas=pas, q=q, val=A, wrong=w, sol=s, key='귀류법은 결론을 부정해 모순을 찾고, 대우를 이용한 증명은 대우가 참임을 보인다.', app='빈칸 앞뒤의 식을 직접 한 줄씩 계산해 맞춘다.')


@tpl('1', B2, '명제', 4, '제곱의 합과 부등식', sa=True)
def cauchy(g):
    a, b, h = g.choice(PY); r = g.randint(1, 5); f = g.choice([1, 2])
    if f == 1:
        S_ = r * r; V = h * r; E = f'{co(a,"x",True)}{co(b,"y")}'
        return O(locals(), v=1, q=r'실수 $x, y$에 대하여 $x^2+y^2=@{S_}$일 때, $@E$의 최댓값은?', val=V, lo=1, w=[((a + b) * r, '$x=y=@r$을 넣어 계산했다. 이 점은 $x^2+y^2=@{S_}$를 만족시키지 않는다.', '등호 조건'), (h * S_, '$x^2+y^2$의 값에서 제곱근을 씌우지 않았다.', '제곱근 누락'), (h * h * S_, '부등식의 양변이 제곱된 상태로 답했다.', '제곱근 누락')], sol=r'$(@a^2+@b^2)(x^2+y^2)\ge(@E)^2$이므로 $(@E)^2\le @H\times@{S_}$이다. 최댓값은 $@h\times@r=@V$이다.'.replace('@H', str(h * h)), key='$(a^2+b^2)(x^2+y^2)\\ge(ax+by)^2$이 항상 성립한다.', app='원과 직선으로 보면 중심과 직선 사이의 거리로도 풀 수 있다.')
    k = g.randint(1, 4); c = h * k; V = k * k; E = f'{co(a,"x",True)}{co(b,"y")}'
    return O(locals(), v=2, q=r'실수 $x, y$에 대하여 $@E=@c$일 때, $x^2+y^2$의 최솟값은?', val=V, lo=1, w=[(k, '제곱하기 전의 거리를 답했다.', '제곱 누락'), (Fr(c * c, h), '$a^2+b^2$이 아니라 그 제곱근으로 나누었다.', CF), (Fr(2 * c * c, (a + b)**2), '$x=y$일 때 최소라고 보았다.', '등호 조건')], sol=r'$(@a^2+@b^2)(x^2+y^2)\ge(@E)^2=@C$이므로 $x^2+y^2\ge\dfrac{@C}{@H}=@V$이다.'.replace('@C', str(c * c)).replace('@H', str(h * h)), key='$x^2+y^2$은 원점에서 직선 위의 점까지 거리의 제곱이다.', app='원점과 직선 사이의 거리를 구해 제곱해도 된다.')


@tpl('1', B3, '함수', 2, '항등함수와 상수함수', sa=True)
def idfun(g):
    f = g.choice([1, 2])
    if f == 1:
        X = cset(g, range(1, 10), 3); a, b, c = g.sample(X, 3); hi, lo_ = max(a, c), min(a, c); s = g.choice(['>', '<']); fb, fc = (hi, lo_) if s == '>' else (lo_, hi); S_ = ', '.join(map(str, X)); V = fb + b
        # f(a)=g(b)=h(c)=b ; f(b) s f(c); 나머지 값은 a, c
        return O(locals(), v=1, lv=3, q=r'집합 $X=\{@{S_}\}$에서 $X$로의 세 함수 $f, g, h$가 있다. $f$는 일대일대응, $g$는 항등함수, $h$는 상수함수이고 $f(@a)=g(@b)=h(@c)$, $f(@b)@s f(@c)$일 때, $f(@b)+h(@a)$의 값은?', val=V, lo=1, w=[(fc + b, '$f(@b)$와 $f(@c)$의 크기를 반대로 보았다.', '조건 확인'), (2 * b, '$f(@b)=@b$라고 보았다. $f$는 항등함수가 아니다.', '개념 혼동'), (fb + a, '$h(@a)=@a$라고 보았다. $h$는 상수함수이다.', '개념 혼동')], sol=r'$g(@b)=@b$이므로 $f(@a)=@b$이고 $h(x)=@b$이다. $f$는 일대일대응이므로 $f(@b), f(@c)$는 $@{lo_}, @{hi}$ 가운데 하나씩이고 $f(@b)=@{fb}$이다. 합은 $@V$이다.', key='항등함수는 $g(x)=x$, 상수함수는 모든 $x$에서 같은 값을 갖는다.', app='항등함수의 값부터 정하고 나머지를 채운다.')
    p, q = g.sample(range(-5, 7), 2); a, b = 1 - p - q, p * q; V = a + b; E = '\\{%d, %d\\}' % (min(p, q), max(p, q))
    return O(locals(), v=2, q=r'집합 $X=@E$에 대하여 $X$에서 $X$로의 함수 $f(x)=x^2+ax+b$가 항등함수일 때, 상수 $a,b$에 대하여 $a+b$의 값은?', val=V, lo=-99, w=[(-p - q + b, '$f(x)=x$가 아니라 $f(x)=0$으로 풀었다.', '개념 혼동'), (p + q - 1 + b, '$a$의 부호를 놓쳤다.', SG), (a - b, '$b$의 부호를 놓쳤다.', SG)], sol=r'$f(x)=x$의 두 근이 $@p, @q$이다. $x^2+(a-1)x+b=0$에서 $a-1=@m,\;b=@b$이므로 $a=@a$이다. 합은 $@V$이다.'.replace('@m', F(-p - q)), key='항등함수는 정의역의 모든 원소에서 $f(x)=x$이다.', app='$f(x)-x$가 정의역의 원소에서 0이 됨을 이용한다.')


@tpl('1', B3, '함수', 3, '합성을 되풀이한 함수', sa=True)
def iterate(g):
    f = g.choice([1, 2])
    if f == 1:
        n = g.choice([4, 5, 6]); p = list(range(1, n + 1)); g.shuffle(p); a = g.randint(1, n); orb = [a]
        while p[orb[-1] - 1] != a: orb.append(p[orb[-1] - 1])
        k = len(orb)
        if k < 3: raise Reject
        N = g.randint(30, 200); V = orb[N % k]; tb = table(['$x$', *map(str, range(1, n + 1))], [['$f(x)$', *map(str, p)]]); lst = '\\to '.join(map(str, orb + [a]))
        return O(locals(), v=1, box=tb, q=r'집합 $X=\{1,2,\cdots,@n\}$에서 $X$로의 함수 $f$가 표와 같다. $f^1=f$, $f^{m+1}=f\circ f^m$ ($m$은 자연수)이라 할 때, $f^{@N}(@a)$의 값은?', val=V, lo=1, w=[(x, '몇 번 만에 처음 값으로 돌아오는지, 나머지가 얼마인지 다시 센다.', '주기 착각') for x in orb if x != V][:3], sol=r'$@{lst}$로 $@k$번마다 처음으로 돌아온다. $@N$을 $@k$로 나눈 나머지는 $@r$이므로 $f^{@N}(@a)=@V$이다.'.replace('@r', str(N % k)), key='합성을 되풀이하면 언젠가 처음 값으로 돌아온다.', app='화살표로 이어 적어 몇 번마다 돌아오는지 센다.')
    fs = [('\\dfrac{1}{1-x}', lambda x: 1 / (1 - x), 3), ('\\dfrac{x-1}{x}', lambda x: (x - 1) / x, 3), ('\\dfrac{x-1}{x+1}', lambda x: (x - 1) / (x + 1), 4), ('\\dfrac{1+x}{1-x}', lambda x: (1 + x) / (1 - x), 4), ('\\dfrac{x-3}{x-2}', lambda x: (x - 3) / (x - 2), 3)]
    E, h, k = g.choice(fs); a = Fr(g.choice([2, 3, 4, 5, -2, -3, 6])); orb = [a]
    try:
        for _ in range(k): orb.append(h(orb[-1]))
    except ZeroDivisionError: raise Reject
    must(orb[k] == a); N = g.randint(20, 150); V = orb[N % k]; lst = ', '.join(F(x) for x in orb[1:k + 1])
    return O(locals(), v=2, lv=4, q=r'함수 $f(x)=@E$에 대하여 $f^1=f$, $f^{n+1}=f\circ f^n$ ($n$은 자연수)이라 할 때, $f^{@N}(@a)$의 값은?', val=V, lo=-99, w=[(x, '몇 번 만에 처음 값으로 돌아오는지, 나머지가 얼마인지 다시 센다.', '주기 착각') for x in orb[:k] if x != V][:3] + [(-V, '부호를 놓쳤다.', SG)], sol=r'$f(@a), f^2(@a), \cdots$를 차례로 구하면 $@{lst}$이고 $@k$번마다 처음으로 돌아온다. $@N$을 $@k$로 나눈 나머지는 $@r$이므로 구하는 값은 $@V$이다.'.replace('@r', str(N % k)), key='유리함수를 되풀이하여 합성하면 몇 번 뒤에 처음으로 돌아오는 경우가 있다.', app='식을 합성하지 말고 값을 차례로 넣어 본다.')


@tpl('1', B3, '함수', 3, '역함수가 존재할 조건', sa=True)
def invcond(g):
    f = g.choice([1, 2]); c = g.randint(-2, 4)
    if f == 1:
        p, q = sorted(g.sample(range(-6, 9), 2)); d = g.randint(-4, 5)
        if q - p < 3: raise Reject
        up = P([1, -p]).replace('x', 'a'); dn = f'{q}-a' if q else '-a'; L = lin(c) if c == 0 else f'({lin(c)})'; E = r'f(x)=\begin{cases}(%s)%s%s&(x\ge %d)\\(%s)%s%s&(x<%d)\end{cases}' % (up, L, co(d, ''), c, dn, L, co(d, ''), c); V = q - p - 1
        return O(locals(), v=1, q=r'실수 전체의 집합에서 정의된 함수 $@E$의 역함수가 존재하도록 하는 정수 $a$의 개수는?', val=V, lo=0, w=[(V + 2, '기울기가 0이 되는 경우까지 세었다. 이때는 일대일대응이 아니다.', '경계 포함'), (V + 1, '한쪽 경계를 포함해 세었다.', '경계 포함'), (V - 1, '정수 하나를 빠뜨리고 세었다.', '세기 실수')], sol=r'$x=@c$에서 두 식의 값이 $@d$로 같으므로 이어진 그래프이다. 일대일대응이려면 두 기울기의 부호가 같아야 한다. $(@{up})(@{dn})>0$에서 $@p<a<@q$이므로 정수는 $@V$개이다.', key='역함수가 존재하려면 일대일대응이어야 한다.', app='나누어 정의된 일차함수는 두 기울기의 부호가 같은지 본다.')
    k = g.randint(1, 5); b = g.randint(-4, 5); V = 2 * k + 1; E = f'f(x)=ax+{co(k, "|"+lin(c)+"|", True)}{co(b, "")}'; N = g.randint(k + 2, k + 6); W = 2 * (N - k)
    return O(locals(), v=2, lv=4, q=r'실수 전체의 집합에서 정의된 함수 $@E$의 역함수가 존재하지 않도록 하는 정수 $a$의 개수는?', val=V, lo=0, w=[(V - 2, '기울기가 0이 되는 $a=\\pm@k$를 빠뜨렸다. 이때도 일대일대응이 아니다.', '경계 누락'), (k + 1, '음수인 $a$를 빠뜨렸다.', '경우 누락'), (2 * k, '$a=0$을 빠뜨렸다.', '경우 누락')], sol=r'$x\ge @c$에서 기울기는 $a+@k$, $x<@c$에서 기울기는 $a-@k$이다. 두 기울기의 부호가 같을 때, 곧 $a>@k$ 또는 $a<-@k$일 때 역함수가 존재한다. 존재하지 않는 정수는 $-@k\le a\le @k$에서 $@V$개이다.', key='절댓값이 있는 식은 구간을 나누어 두 기울기를 본다.', app='존재할 조건을 먼저 구하고 그 반대를 센다.')


@tpl('1', B3, '함수', 3, '식으로 주어진 함수의 성질', sa=True)
def funceq(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        k, m = g.choice([2, 3, 4]), nz(g, -4, 5); a = k * m; n, l = g.randint(3, 9), g.randint(1, 6); V = m * n - m * l
        if n == l: raise Reject
        return O(locals(), v=1, q=r'함수 $f$가 모든 실수 $x, y$에 대하여 $f(x+y)=f(x)+f(y)$를 만족시키고 $f(@k)=@a$일 때, $f(@n)+f(-@l)$의 값은?', val=V, lo=-99, w=[(m * n + m * l, '$f(-x)=-f(x)$인데 부호를 바꾸지 않았다.', SG), (a * n - a * l, '$f(1)$이 아니라 $f(@k)$의 값을 곱했다.', '조건 해석'), (m, '$f(1)$의 값을 답했다.', DR)], sol=r'$x=y=0$을 넣으면 $f(0)=0$이고 $f(-x)=-f(x)$이다. $f(@k)=@{k}f(1)$에서 $f(1)=@m$이므로 $f(@n)=@A$, $f(-@l)=@B$이다. 합은 $@V$이다.'.replace('@A', F(m * n)).replace('@B', F(-m * l)), key='$x=y=0$, $y=-x$를 넣어 $f(0)$과 $f(-x)$를 먼저 구한다.', app='$f(1)$을 구하면 모든 정수에서의 값이 나온다.')
    if f == 2:
        a, b = g.randint(1, 5), g.randint(1, 6); p, q = g.randint(1, 3), g.randint(1, 2); N = 2**p * 3**q; V = p * a + q * b
        if a == b: raise Reject
        return O(locals(), v=2, q=r'함수 $f$가 모든 양의 실수 $x, y$에 대하여 $f(xy)=f(x)+f(y)$를 만족시키고 $f(2)=@a,\; f(3)=@b$일 때, $f(@N)$의 값은?', val=V, lo=0, w=[(a**p * b**q, '더해야 할 것을 곱했다.', CF), (a + b, '거듭제곱을 생각하지 않았다.', '계산 누락'), (q * a + p * b, '2와 3의 지수를 바꾸어 썼다.', '계산 확인')], sol=r'$@N=2^@p\times3^@q$이므로 $f(@N)=@{X}=@V$이다.'.replace('@{X}', f'{co(p,"f(2)",True)}{co(q,"f(3)")}'), key='곱을 합으로 바꾸는 함수에서는 소인수분해가 열쇠이다.', app='구하려는 수를 주어진 수의 곱으로 나타낸다.')
    b = g.choice([2, 3, 4]); k = g.choice([2, 3]); a = b**k; n = g.randint(1, 4)
    if n == k: raise Reject
    V = Fr(b)**n; m = g.randint(1, 3); W = Fr(1, b**m); X = V * a
    return O(locals(), v=3, q=r'함수 $f$가 모든 실수 $x, y$에 대하여 $f(x+y)=f(x)f(y)$, $f(x)>0$을 만족시키고 $f(@k)=@a$일 때, $f(@M)$의 값은?'.replace('@M', str(n + k)), val=X, lo=0, w=[(a * n + a if b**(n + k) != a * n + a else a + 1, '곱해야 할 것을 더했다.', CF), (b, '$f(1)$의 값을 답했다.', DR), (Fr(a * (n + k), k), '$f(x)$가 $x$에 정비례한다고 보았다.', '개념 혼동')], sol=r'$f(@k)=\{f(1)\}^@k=@a$이고 $f(1)>0$이므로 $f(1)=@b$이다. $f(@M)=@b^{@M}=@X$이다.'.replace('@M', str(n + k)), key='합을 곱으로 바꾸는 함수에서는 $f(n)=\\{f(1)\\}^n$이다.', app='$f(1)$을 먼저 구한다.')


@tpl('1', B3, '유리함수', 2, '유리함수의 그래프의 대칭', sa=True)
def ratsym(g):
    p, q, k = nz(g, -5, 5), nz(g, -5, 5), nz(g, -6, 6); a, b, c = q, k - p * q, -p; E = r'\dfrac{%s}{%s}' % (P([a, b]), lin(p)); Y = fr(k, lin(p), q); f = g.choice([1, 2])
    if b == 0: raise Reject
    if f == 1: V = p + q; return O(locals(), v=1, q=r'함수 $y=@E$의 그래프가 점 $(a,b)$에 대하여 대칭일 때, $a+b$의 값은?', val=V, lo=-99, w=[(-p + q, '분모를 0으로 만드는 값의 부호를 놓쳤다.', SG), (p - q, '분자의 계수의 부호를 놓쳤다.', SG), (p + b, '상수항을 점근선으로 읽었다.', CF)], sol=r'$y=@Y$이므로 두 점근선은 $x=@p,\;y=@q$이다. 그래프는 점근선의 교점 $(@p,@q)$에 대하여 대칭이다.', key='유리함수의 그래프는 두 점근선의 교점에 대하여 대칭이다.', app='분모를 0으로 만드는 $x$와 $x$의 계수의 비를 바로 읽는다.')
    m, n = q - p, q + p; V = m * n
    return O(locals(), v=2, lv=3, q=r'함수 $y=@E$의 그래프가 두 직선 $y=x+m,\; y=-x+n$에 대하여 각각 대칭일 때, 상수 $m,n$에 대하여 $m+n$의 값은?', val=m + n, lo=-99, w=[(p + q, '$n$의 값만 구했다.', DR), (q - p, '$m$의 값만 구했다.', DR), (2 * p, '점근선 $x=@p$를 $y$좌표로 썼다.', '좌표 혼동'), (V, '합이 아니라 곱을 구했다.', DR)], sol=r'점근선의 교점은 $(@p,@q)$이다. 두 직선이 모두 이 점을 지나므로 $m=@m,\;n=@n$이고 합은 $@W$이다.'.replace('@W', F(m + n)), key='대칭축은 점근선의 교점을 지나고 기울기가 $1$, $-1$인 두 직선이다.', app='교점의 좌표를 두 직선에 넣는다.')


@tpl('1', B3, '유리함수', 3, '유리함수의 그래프 위의 정수 점', sa=True)
def ratgrid(g):
    p, q, k = nz(g, -4, 4), nz(g, -4, 4), nz(g, -12, 12); E = r'\dfrac{%s}{%s}' % (P([q, k - p * q]), lin(p)); n = abs(k); ds = [d for d in range(1, n + 1) if n % d == 0]; V = 2 * len(ds); f = g.choice([1, 2]); D = lin(p); Y = fr(k, D, q)
    if len(ds) < 2 or k == p * q: raise Reject
    if f == 1: return O(locals(), v=1, q=r'함수 $y=@E$의 그래프 위의 점 중에서 $x$좌표와 $y$좌표가 모두 정수인 점의 개수는?', val=V, lo=1, w=[(len(ds), '음의 약수를 빠뜨렸다.', '경우 누락'), (n, '약수가 아니라 $@n$ 이하의 자연수를 세었다.', '개념 혼동'), (V - 2, '약수 가운데 일부를 빠뜨렸다.', '세기 실수')], sol=r'$y=@Y$이다. $@D$가 $@n$의 약수이거나 그 약수에 $-$를 붙인 수여야 하므로 $@V$개이다.', key='$\\dfrac{k}{x-p}+q$ 꼴로 고치면 분모가 $k$의 약수일 때 정수가 된다.', app='음의 약수를 잊지 않는다.')
    ps = [(p + s * d, q + Fr(k, s * d)) for d in ds for s in (1, -1)]; pos = [t for t in ps if t[0] > 0 and t[1] > 0]; V = len(pos)
    if not 1 <= V < len(ps): raise Reject
    return O(locals(), v=2, lv=4, q=r'함수 $y=@E$의 그래프 위의 점 중에서 제1사분면에 있고 $x$좌표와 $y$좌표가 모두 정수인 점의 개수는?', val=V, lo=0, w=[(len(ps), '제1사분면이라는 조건을 쓰지 않았다.', '조건 누락'), (len(ds), '양의 약수만 세고 사분면을 확인하지 않았다.', '조건 누락'), (sum(1 for t in ps if t[0] > 0), '$y$좌표의 부호를 확인하지 않았다.', '조건 누락')], sol=r'$y=@Y$에서 $@D$는 $@n$의 약수이거나 그 약수에 $-$를 붙인 수이다. 모든 경우를 적으면 $@N$개이고, 두 좌표가 모두 양수인 점은 $@L$로 $@V$개이다.'.replace('@N', str(len(ps))).replace('@L', ', '.join(f'({F(x)},{F(y)})' for x, y in sorted(pos))), key='분모가 약수가 되는 $x$를 모두 적은 뒤 조건에 맞는 점을 고른다.', app='표를 만들어 $x$와 $y$를 나란히 적는다.')


@tpl('1', B3, '유리함수', 3, '제한된 범위의 유리함수', sa=True)
def ratrange(g):
    p, q, k = nz(g, -4, 4), nz(g, -4, 5), nz(g, -12, 12); s = g.choice([-1, 1]); u, v_ = sorted(g.sample([d for d in range(1, abs(k) + 1) if k % d == 0] or [1], 2)) if sum(k % d == 0 for d in range(1, abs(k) + 1)) > 1 else (0, 0)
    if u == 0 or k == p * q: raise Reject
    a, b = sorted((p + s * u, p + s * v_)); h = lambda x: q + Fr(k, x - p); E = r'\dfrac{%s}{%s}' % (P([q, k - p * q]), lin(p)); y1, y2 = h(a), h(b); M_, m = max(y1, y2), min(y1, y2); f = g.choice([1, 2]); V = M_ + m if f == 1 else M_ * m; inc = '증가' if k < 0 else '감소'; D = lin(p); Y = fr(k, D, q)
    return O(locals(), v=f, lv=2 if f == 1 else 3, q=r'$@a\le x\le @b$에서 함수 $y=@E$의 최댓값과 최솟값의 @t은?'.replace('@t', '합' if f == 1 else '곱'), val=V, lo=-999, w=[(M_, '최댓값만 구했다.', DR), (m, '최솟값만 구했다.', DR), (M_ - m, '최댓값에서 최솟값을 뺐다.', DR), (V + q if f == 1 else M_ + m, '점근선의 값을 한 번 더 더했다.' if f == 1 else '곱이 아니라 합을 구했다.', DR)], sol=r'$y=@Y$이고 이 범위에서 $x$의 값이 커지면 $y$의 값은 @{inc}한다. $x=@a$일 때 $@{y1}$, $x=@b$일 때 $@{y2}$이므로 구하는 값은 $@V$이다.', key='점근선을 포함하지 않는 범위에서는 계속 증가하거나 계속 감소한다.', app='양 끝값에서의 함숫값만 계산하면 된다.')


@tpl('1', B3, '유리함수', 4, '유리함수의 그래프와 직선의 위치 관계', sa=True)
def rattan(g):
    p, q, n = nz(g, -4, 4), nz(g, -4, 4), g.randint(1, 4); k = n * n; E = r'\dfrac{%d}{%s}%s' % (k, lin(p), co(q, '')); f = g.choice([1, 2]); lo_, hi = p + q - 2 * n, p + q + 2 * n
    if f == 1:
        V = lo_ + hi
        if V == 0: raise Reject
        return O(locals(), v=1, q=r'함수 $y=@E$의 그래프와 직선 $y=-x+k$가 접하도록 하는 모든 실수 $k$의 값의 합은?', val=V, lo=-99, w=[(hi, '접하는 두 직선 가운데 하나만 구했다.', '경우 누락'), (lo_, '접하는 두 직선 가운데 하나만 구했다.', '경우 누락'), (-V, '부호를 놓쳤다.', SG), (Fr(V, 2), '점근선의 교점을 지나는 직선만 생각했다.', '개념 혼동')], sol=r'두 식을 연립하여 $t=@D$로 놓으면 $t^2-(k@s)t+@k=0$이다. 판별식이 0이므로 $k@s=\pm@m$이고 $k=@{lo_}$ 또는 $k=@{hi}$이다. 합은 $@V$이다.'.replace('@D', lin(p)).replace('@s', co(-(p + q), '')).replace('+@k=0', f'+{k}=0').replace('@m', str(2 * n)), key='접할 조건은 연립한 이차방정식의 판별식이 0인 것이다.', app='점근선의 교점에 대하여 대칭이므로 두 접선도 대칭으로 놓인다.')
    V = 4 * n - 1
    return O(locals(), v=2, q=r'함수 $y=@E$의 그래프와 직선 $y=-x+k$가 만나지 않도록 하는 정수 $k$의 개수는?', val=V, lo=0, w=[(V + 2, '접하는 경우까지 세었다.', '경계 포함'), (2 * n - 1, '한쪽 범위만 세었다.', '경우 누락'), (V + 1, '한쪽 경계를 포함해 세었다.', '경계 포함')], sol=r'두 식을 연립하여 $t=@D$로 놓으면 $t^2-(k@s)t+@K=0$이다. 판별식이 음수이므로 $(k@s)^2<@M$이고 $@{lo_}<k<@{hi}$이다. 정수는 $@V$개이다.'.replace('@D', lin(p)).replace('@s', co(-(p + q), '')).replace('@K', str(k)).replace('@M', str(4 * k)), key='만나지 않을 조건은 연립한 이차방정식의 판별식이 음수인 것이다.', app='점근선에 가까운 직선들이 만나지 않는 범위에 있다.')


@tpl('1', B3, '무리함수', 4, '무리함수의 그래프와 직선의 위치 관계', sa=True)
def irrline(g):
    a, p = g.choice([1, 2, 3, 4, 6, 8]), nz(g, -5, 5); f = g.choice([1, 2, 3]); E = f'\\sqrt{{{lin(p) if a == 1 else P([a, -a*p])}}}'; M_, m = Fr(a, 4) - p, Fr(-p)
    # y=x+k. t=√(a(x-p)) → k = t - t²/a - p
    if f == 1: V, t = M_, '접하도록'; w = [(m, '직선이 그래프의 시작점을 지날 때의 값을 구했다.', '경우 혼동'), (-M_, '$k$의 부호를 놓쳤다.', SG), (Fr(a, 4) + p, '평행이동한 방향을 반대로 보았다.', SG)]; s = f'양변을 제곱하면 $x^2+(2k-{a})x+k^2{co(a*p, "")}=0$이고 판별식이 0이어야 한다. $k={F(V)}$이다.'; q_ = '실수 $k$의 값은?'
    elif f == 2: V, t = m, '서로 다른 두 점에서 만나도록'; w = [(M_, '접할 때의 값을 구했다. 이때는 한 점에서 만난다.', '경우 혼동'), (-m, '시작점의 좌표를 넣을 때 부호를 놓쳤다.', SG), (Fr(a, 4) + p, '평행이동한 방향을 반대로 보았다.', SG)]; s = f'직선이 그래프의 시작점 $({p},0)$을 지날 때 $k={F(m)}$이고, 접할 때 $k={F(M_)}$이다. ${F(m)}\\le k<{F(M_)}$이므로 최솟값은 ${F(V)}$이다.'; q_ = '실수 $k$의 최솟값은?'
    else: V, t = M_ - m, '서로 다른 두 점에서 만나도록'; w = [(M_, '접할 때의 $k$의 값을 답했다.', DR), (M_ + m, '차가 아니라 합을 구했다.', DR), (Fr(a, 2), '판별식을 계산할 때 2를 빠뜨렸다.', CF)]; s = f'직선이 시작점 $({p},0)$을 지날 때 $k={F(m)}$이고, 접할 때 $k={F(M_)}$이다. ${F(m)}\\le k<{F(M_)}$이므로 $\\beta-\\alpha={F(V)}$이다.'; q_ = '실수 $k$의 값의 범위가 $\\alpha\\le k<\\beta$이다. $\\beta-\\alpha$의 값은?'
    return O(locals(), v=f, q=r'함수 $y=@E$의 그래프와 직선 $y=x+k$가 @t 하는 @{q_}', val=V, lo=-99, w=w, sol=s, key='시작점을 지날 때와 접할 때가 만나는 점의 개수가 바뀌는 경계이다.', app='그래프를 그린 뒤 직선을 위아래로 움직여 본다.')


@tpl('1', B3, '무리함수', 3, '무리함수와 그 역함수의 그래프의 교점', sa=True)
def irrinv(g):
    c = g.randint(-3, 4); r1 = c + g.randint(0, 3); r2 = r1 + g.randint(1, 5); a = r1 + r2 - 2 * c; b = c * c - r1 * r2; E = f'\\sqrt{{{P([a, b])}}}{co(c, "")}'; d = r2 - r1; f = g.choice([1, 2])
    must(close((a * r1 + b)**.5 + c, r1) and close((a * r2 + b)**.5 + c, r2))
    if f == 1: return O(locals(), v=1, q=r'함수 $f(x)=@E$의 그래프와 그 역함수의 그래프가 서로 다른 두 점에서 만난다. 두 점 사이의 거리는?', val=2 * d * d, tex=lambda v: R(v), step=2 if d < 3 else 6, lo=1, w=[(d * d, '$x$좌표의 차만 구했다.', DR), (4 * d * d, '두 점이 직선 $y=x$ 위에 있음을 잘못 썼다. $\\sqrt2$를 곱해야 한다.', CF), (2 * (r1 + r2)**2, '두 교점의 $x$좌표를 뺀 것이 아니라 더했다.', SG)], sol=r'교점은 직선 $y=x$ 위에 있다. $@E=x$를 풀면 $x=@{r1}$ 또는 $x=@{r2}$이다. 두 점 $(@{r1},@{r1}), (@{r2},@{r2})$ 사이의 거리는 $@A$이다.'.replace('@A', R(2 * d * d)), key='증가하는 함수와 그 역함수의 그래프의 교점은 직선 $y=x$ 위에 있다.', app='역함수를 구하지 말고 $f(x)=x$를 푼다.')
    y = c + g.randint(1, 5); x = Fr((y - c)**2 - b, a); V = x
    if x.denominator > 1: raise Reject
    return O(locals(), v=2, lv=2, q=r'함수 $f(x)=@E$의 역함수를 $f^{-1}(x)$라 할 때, $f^{-1}(@y)$의 값은?', val=V, lo=-99, w=[(Fr((y + c)**2 - b, a), '상수항을 옮길 때 부호를 바꾸지 않았다.', SG), (Fr((y - c)**2 + b, a), '근호 안의 상수항을 옮길 때 부호를 바꾸지 않았다.', SG), (Fr(y - c - b, a), '양변을 제곱하지 않았다.', '계산 누락')], sol=r'$f^{-1}(@y)=k$라 하면 $f(k)=@y$이다. $\sqrt{@I}=@m$에서 $@I=@n$이므로 $k=@V$이다.'.replace('@I', P([a, b]).replace('x', 'k')).replace('@m', str(y - c)).replace('@n', str((y - c)**2)), key='$f^{-1}(b)=a$이면 $f(a)=b$이다.', app='역함수의 식을 구하지 말고 원래 함수의 값으로 바꾼다.')


@tpl('1', B3, '무리함수', 2, '무리함수의 정의역과 치역', sa=True)
def irrdom(g):
    a, p, q = nz(g, -4, 4), nz(g, -5, 5), nz(g, -5, 5); s = g.choice([-1, 1]); n = g.randint(1, 3); x0 = Fr(n * n, a) + p; y0 = q + s * n; b = -a * p; E = f'{"-" if s < 0 else ""}\\sqrt{{ax+b}}+c'; D = f'x\\ge{p}' if a > 0 else f'x\\le{p}'; W = f'y\\ge{q}' if s > 0 else f'y\\le{q}'; V = a + b + q
    if x0.denominator > 1: raise Reject
    return O(locals(), q=r'함수 $y=@E$의 정의역이 $\{x\mid @D\}$, 치역이 $\{y\mid @W\}$이고, 그래프가 점 $(@{x0},@{y0})$을 지난다. 상수 $a,b,c$에 대하여 $a+b+c$의 값은?', val=V, lo=-99, w=[(a - b + q, '$b$의 부호를 놓쳤다.', SG), (-a - b + q, '정의역의 방향으로 정해지는 $a$의 부호를 반대로 보았다.', SG), (a + b - q, '$c$의 부호를 놓쳤다.', SG), (a + p + q, '$b$를 정의역의 경계값으로 썼다.', CF)], sol=r'시작점이 $(@p,@q)$이므로 $c=@q$이고 $ax+b=a(x@m)$이다. 점 $(@{x0},@{y0})$을 넣으면 $a=@a$이고 $b=@b$이다. 합은 $@V$이다.'.replace('@m', co(-p, '')), key='무리함수의 그래프의 시작점은 정의역과 치역의 경계이다.', app='근호 안을 $a(x-p)$로 묶으면 시작점이 바로 보인다.')
