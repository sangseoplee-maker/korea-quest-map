"""고2·고3 대수"""
from mathlib import *
import math
from itertools import product
A1, A2, A3 = '지수함수와 로그함수', '삼각함수', '수열'
G = '23'


@tpl(G, A1, '지수와 로그', 1, '지수의 계산', sa=True)
def expcalc(g):
    b = g.choice([2, 3, 5]); d = g.choice([2, 3, 4]); p, q = g.randint(1, 7), g.randint(1, 7); t = p + q
    if t % d or p % d == 0 or t // d > 4 or (b == 5 and t // d > 3): raise Reject
    v = b**(t // d); f = g.choice([0, 1]); m = g.randint(1, 3)
    if f: e = f'{b}^{{\\frac{{{p}}}{{{d}}}}}\\times {b}^{{\\frac{{{q}}}{{{d}}}}}'
    else:
        rt = '\\sqrt' + (f'[{d}]' if d > 2 else ''); e = f'{rt}{{{b**p if b**p < 300 else f"{b}^{p}"}}}\\times {b}^{{\\frac{{{q}}}{{{d}}}}}'
    return dict(v=f, q=f'${e}$의 값은?', val=v, wrong=[(b**(t // d + 1), '지수를 더할 때 하나를 더 셌다.', '계산 과정'), (b * t // d if b * t % d == 0 else b, '지수를 밑에 곱했다.', '개념 혼동'), (b**(t // d - 1), '지수의 합을 잘못 약분했다.', '계산 과정')],
                sol=f'밑이 같으므로 지수를 더한다. $\\frac{{{p}}}{{{d}}}+\\frac{{{q}}}{{{d}}}={t//d}$이므로 ${b}^{t//d}={v}$이다.', key='$a^m\\times a^n=a^{m+n}$, $\\sqrt[n]{a^m}=a^{\\frac mn}$', app='거듭제곱근을 유리수 지수로 바꾼다.')


@tpl(G, A1, '지수와 로그', 2, '로그의 계산', sa=True)
def logcalc(g):
    b = g.choice([2, 3, 5, 6]); f = g.choice([0, 1, 2])
    if f == 0:
        k = g.randint(1, 3); m = g.choice([3, 5, 7, 10, 12]); n = b**k * m if g.random() < .5 else m
        a = g.randint(2, 9); 
        if a % b == 0: raise Reject
        x, y = a * b**k, a; v = k; e = f'\\log_{b} {x}-\\log_{b} {y}'; s = f'\\log_{b} \\dfrac{{{x}}}{{{y}}}=\\log_{b} {b**k}={k}'; w = [(b**k, '진수의 값을 답했다.', '발문 오독'), (k + 1, '거듭제곱의 지수를 잘못 셌다.', '계산 과정'), (x - y, '진수끼리 뺐다.', '개념 혼동')]
    elif f == 1:
        k = g.randint(2, 4); ds = [d for d in range(2, b**k) if b**k % d == 0]; 
        if b in (2, 3, 5): p = g.choice([Fr(4, 3), Fr(5, 2), Fr(7, 3), Fr(7, 5), Fr(3, 2)])
        else: p = Fr(g.choice([4, 9, 12, 18]))
        x, y = p, Fr(b**k) / p; v = k
        if y == 1 or x == y: raise Reject
        e = f'\\log_{b} {F(x)}+\\log_{b} {F(y)}'; s = f'\\log_{b} \\left({F(x)}\\times {F(y)}\\right)=\\log_{b} {b**k}={k}'; w = [(b**k, '진수의 곱을 답했다.', '발문 오독'), (k + 1, '지수를 하나 더 셌다.', '계산 과정'), (k - 1, '지수를 하나 덜 셌다.', '계산 과정')]
    else:
        i, j = g.randint(1, 4), g.randint(1, 4); c = g.choice([2, 3, 5]); 
        if gcd(i, j) > 1 or i == j or c == b: raise Reject
        v = Fr(i * g.choice([1, 2]), 1); r = int(v) // i; 
        x, y = b**j, c; # log_{b^j} c^i * log_c b^{r*j}= i*r
        if c**i > 700 or b**(r * j) > 1300: raise Reject
        v = i * r; e = f'\\log_{{{x}}} {c**i}\\times \\log_{{{c}}} {b**(r*j)}'; s = f'\\dfrac{{{i}}}{{{j}}}\\log_{b} {c}\\times {r*j}\\log_{c} {b}={v}'; w = [(i * r * j, f'밑 ${x}={b}^{j}$의 지수를 분모로 내리지 않았다.', '공식 혼동'), (Fr(i, j), '뒤의 로그에서 지수를 빼먹었다.', '항 누락'), (i + r * j, '지수를 곱하지 않고 더했다.', '계산 과정')]
    return dict(v=f, lv=1 + (f > 0), q=f'${e}$의 값은?', val=v, wrong=w, sol=f'${e}={s}$이다.', key='밑이 같은 로그의 합은 진수의 곱, 차는 진수의 몫이다.', app='밑을 통일하고 하나의 로그로 모은다.')


@tpl(G, A1, '지수와 로그', 3, '로그의 성질과 관계식', sa=True)
def logrel(g):
    p, q = g.randint(1, 6), g.randint(1, 6); 
    if gcd(p, q) > 1 or p == q: raise Reject
    m, n = g.randint(1, 4), g.randint(1, 4); f = g.choice([0, 1])
    # log_a b = p/q
    r = Fr(p, q); 
    if f == 0: val = m + n * r; t = f'\\log_a a^{m}b^{n}' if m > 1 and n > 1 else f'\\log_a (a^{m}\\times b^{n})'; s = f'{m}+{n}\\log_a b={m}+{n}\\times {F(r)}={F(val)}'; w = [(Fr(m * n) * r, '진수의 곱을 로그의 곱으로 바꾸었다.', '공식 혼동'), (m + r, '$b$의 지수를 앞으로 내리지 않았다.', '항 누락'), (m + n / r, '$\\log_a b$의 역수를 썼다.', '개념 혼동')]
    else: val = r + 1 / r; t = '\\log_a b+\\log_b a'; s = f'{F(r)}+{F(1/r)}={F(val)}'; w = [(2 * r, '두 로그의 값이 같다고 보았다.', '개념 혼동'), (Fr(1), '두 로그의 곱을 구했다.', '발문 오독'), (r - 1 / r, '더하지 않고 뺐다.', '부호')]
    e1, e2 = f'a^{{{p}}}' if p > 1 else 'a', f'b^{{{q}}}' if q > 1 else 'b'
    return dict(v=f, q=f'1이 아닌 두 양수 $a, b$에 대하여 ${e1}={e2}$일 때, ${t}$의 값은?', val=val, wrong=w, sol=f'양변에 밑이 $a$인 로그를 취하면 ${p}={q if q > 1 else ""}\\log_a b$이므로 $\\log_a b={F(r)}$이다. ${t}={s}$이다.', key='지수 관계식은 로그를 취해 $\\log_a b$의 값으로 바꾼다.', app='밑이 $a$인 로그 하나만 구해 두면 나머지가 모두 나온다.')


@tpl(G, A1, '지수함수와 로그함수의 활용', 2, '지수방정식·로그방정식', sa=True, w=1.4)
def expeq(g):
    f = g.choice([0, 1, 2]); b = g.choice([2, 3])
    if f == 0:
        i, j = sorted(g.sample(range(0, 5 if b == 2 else 4), 2)); s, p = b**i + b**j, b**(i + j); val = i + j; h = g.choice([0, 1]); val = i + j if h == 0 else i * i + j * j
        return dict(v=f'0{h}', lv=3, q=f'방정식 ${b*b}^x-{s}\\times {b}^x+{p}=0$의 두 근을 $\\alpha, \\beta$라 할 때, ' + ('$\\alpha+\\beta$' if h == 0 else '$\\alpha^2+\\beta^2$') + '의 값은?', val=val, wrong=[(s, f'${b}^x$의 합을 근의 합으로 착각했다.', '치환 후 복귀 누락'), (i * j, '두 근의 곱을 구했다.', '발문 오독'), (p, '치환한 문자의 곱을 답했다.', '치환 후 복귀 누락')], sol=f'${b}^x=t\\;(t>0)$라 하면 $t^2-{s}t+{p}=0$에서 $t={b**i}$ 또는 $t={b**j}$이다. $x={i}$ 또는 $x={j}$이므로 답은 ${val}$이다.', key='$a^{2x}=(a^x)^2$으로 보고 치환한다.', app='치환한 문자의 범위와, 마지막에 $x$로 되돌리는 것을 잊지 않는다.')
    if f == 1:
        x = g.randint(2, 9); a = g.randint(-3, x - 1); k = g.randint(1, 4 if b == 2 else 3); 
        if (b**k) % 1 or b**k - x == 0: raise Reject
        c = b**k - x; return dict(v=1, q=f'방정식 $\\log_{b} (x{co(c, "")})={k}$의 해는?', val=x, wrong=[(b * k - c, '$b^k$ 대신 $b\\times k$를 계산했다.', '개념 혼동'), (b**k, '진수에 더해진 수를 이항하지 않았다.', '계산 과정'), (b**k + c, '이항할 때 부호를 바꾸지 않았다.', '부호')], sol=f'$x{co(c, "")}={b}^{k}={b**k}$이므로 $x={x}$이다.', key='$\\log_a N=k$이면 $N=a^k$이다.', app='로그의 정의를 이용해 지수식으로 바꾸고 진수 조건을 확인한다.')
    a = g.randint(1, 6); x = a + g.randint(1, 8); k = (x - a) * (x + g.choice([0, 1, 2, 3])); d = k // (x - a) - x
    r = round(math.log(k, b)); 
    if b**r != k or r < 2: raise Reject
    ot = -d + a - x
    return dict(v=2, lv=3, q=f'방정식 $\\log_{b} (x-{a})+\\log_{b} {f"(x+{d})" if d else "x"}={r}$의 해는?', val=x, wrong=[(ot, '이차방정식의 다른 근이다. 진수가 음수가 되므로 버려야 한다.', '진수 조건 누락'), (x + ot, '두 근의 합을 답했다.', '발문 오독'), (k, '진수의 곱을 답했다.', '발문 오독')], sol=f'진수 조건에서 $x>{a}$이다. $(x-{a})(x{co(d, "")})={k}$를 풀면 $x={x}$ 또는 $x={ot}$이고, 조건을 만족시키는 것은 $x={x}$이다.', key='로그방정식은 진수가 양수라는 조건을 함께 푼다.', app='진수 조건을 먼저 적고 시작한다.')


@tpl(G, A1, '지수함수와 로그함수의 활용', 3, '지수부등식·로그부등식', sa=True, w=1.3)
def expineq(g):
    f = g.choice([0, 1, 2]); b = g.choice([2, 3])
    if f == 0:
        a, c, k = g.randint(1, 3), g.randint(-6, 6), g.randint(-2, 6); lo = Fr(k - 0 + c, a + 1)
        # (1/b)^{ax - c} >= b^{x - k}  → -(ax-c) >= x-k → x <= (c+k)/(a+1)
        val = len([x for x in range(1, 60) if -(a * x - c) >= x - k]); 
        if val < 2: raise Reject
        return dict(v=0, q=f'부등식 $\\left(\\dfrac{{1}}{{{b}}}\\right)^{{{P([a, -c])}}}\\ge {b}^{{{P([1, -k])}}}$을 만족시키는 자연수 $x$의 개수는?', val=val, wrong=[(val - 1, '등호가 있는데 경계의 값을 뺐다.', '경계 처리'), (val + 1, '0이나 경계 밖의 수를 넣었다.', '경계 처리'), (c + k, '$x$의 계수로 나누지 않았다.', '계산 과정')], sol=f'밑을 ${b}$로 통일하면 $-({P([a, -c])})\\ge {P([1, -k])}$이다. $x\\le {F(Fr(c+k, a+1))}$이므로 자연수 $x$는 ${val}$개이다.', key='밑이 1보다 작으면 부등호의 방향이 바뀐다.', app='밑을 1보다 큰 수로 통일하면 방향을 바꿀 필요가 없다.')
    if f == 1:
        a, k = g.randint(1, 9), g.randint(2, 4 if b == 2 else 3); s = [x for x in range(-50, 200) if x - a > 0 and (x - a) <= b**k]; h = g.choice([0, 1]); val = len(s) if h == 0 else sum(s)
        return dict(v=f'1{h}', lv=2 + h, q=f'부등식 $\\log_{b} (x-{a})\\le {k}$를 만족시키는 모든 정수 $x$의 ' + ('개수는?' if h == 0 else '값의 합은?'), val=val, wrong=[(len(s) + a if h == 0 else sum(range(1, s[-1] + 1)), f'진수 조건 $x>{a}$를 빠뜨렸다.', '진수 조건 누락'), (len(s) - 1 if h == 0 else val - s[-1], '등호가 있는데 끝값을 뺐다.', '경계 처리'), (b**k + a if h == 0 else len(s), '가장 큰 정수나 개수를 답했다.', '발문 오독')], sol=f'진수 조건에서 $x>{a}$이고, $x-{a}\\le {b**k}$에서 $x\\le {a+b**k}$이다. 정수는 {len(s)}개이고 답은 ${val}$이다.', key='로그부등식에서도 진수 조건을 함께 푼다.', app='진수 조건과 부등식의 해를 수직선에 겹친다.')
    i, j = sorted(g.sample(range(-1, 6), 2)); s = Fr(b)**i + Fr(b)**j; 
    if s.denominator > 1 or j - i < 2: raise Reject
    xs = [x for x in range(-9, 20) if (Fr(b)**x - Fr(b)**i) * (Fr(b)**x - Fr(b)**j) <= 0]
    return dict(v=2, q=f'부등식 ${b*b}^x-{s}\\times {b}^x+{F(Fr(b)**(i+j))}\\le 0$을 만족시키는 모든 정수 $x$의 값의 합은?', val=sum(xs), wrong=[(sum(xs) - i - j, '경계의 정수를 뺐다.', '경계 처리'), (len(xs), '정수의 개수를 답했다.', '발문 오독'), (i + j, '양 끝의 값만 더했다.', '항 누락')], sol=f'${b}^x=t$라 하면 $(t-{F(Fr(b)**i)})(t-{F(Fr(b)**j)})\\le 0$이다. ${b}^{{{i}}}\\le {b}^x\\le {b}^{{{j}}}$에서 ${i}\\le x\\le {j}$이므로 합은 ${sum(xs)}$이다.', key='$a^x=t$로 치환해 이차부등식으로 푼다.', app='치환한 범위를 다시 $x$의 범위로 바꾼다.')


@tpl(G, A1, '지수함수와 로그함수', 2, '그래프의 평행이동과 점근선', sa=True)
def expgraph(g):
    b = g.choice([2, 3]); m, n = nz(g, -4, 5), nz(g, -6, 7); f = g.choice([0, 1])
    x0 = m + g.randint(1, 3)
    if f == 0: y0 = b**(x0 - m) + n; val = m + n; t = f'함수 $y={b}^x$의 그래프를 $x$축의 방향으로 $m$만큼, $y$축의 방향으로 $n$만큼 평행이동한 그래프가 점 $({x0}, {y0})$을 지나고 점근선이 직선 $y={n}$이다. $m+n$의 값은?'; s = f'점근선에서 $n={n}$이다. $y={b}^{{x-m}}{co(n, "")}$에 점을 대입하면 ${b}^{{{x0}-m}}={y0-n}$이므로 $m={m}$이다.'; w = [(n - m, '$m$의 부호를 반대로 두었다.', '부호'), (x0 + y0, '지나는 점의 좌표를 더했다.', '발문 오독'), (n, '$m$을 더하지 않았다.', '항 누락')]
    else: X = b**g.randint(1, 3); y0 = round(math.log(X, b)) + n; val = m * n; t = f'함수 $y=\\log_{b} (x-m)+n$의 그래프의 점근선이 직선 $x={m}$이고, 이 그래프가 점 $({X+m}, {y0})$을 지난다. 두 상수 $m, n$에 대하여 $mn$의 값은?'; s = f'점근선에서 $m={m}$이다. 대입하면 ${y0}=\\log_{b} {X}+n$이므로 $n={n}$이다.'; w = [(m + n, '곱 대신 합을 구했다.', '발문 오독'), (m * y0, '$n$ 대신 점의 $y$좌표를 곱했다.', '식 해석'), (-m * n, '부호를 반대로 두었다.', '부호')]
    return dict(v=f, q=t, val=val, lo=-60, wrong=w, sol=s + f' 답은 ${val}$이다.', key='지수함수의 점근선은 가로선, 로그함수의 점근선은 세로선이다.', app='점근선으로 평행이동한 양 하나를 바로 정한다.')


@tpl(G, A1, '지수함수와 로그함수', 3, '지수함수·로그함수의 최대·최소', sa=True)
def expmax(g):
    b = g.choice([2, 3]); f = g.choice([0, 1]); p = g.randint(0, 3)
    if f == 0:
        l, r = g.randint(-2, p), p + g.randint(1, 3); l = min(l, p); c = g.randint(-2, 2); q = lambda x: x * x - 2 * p * x + p * p + c; E = [q(l), q(r), c]; mx, mn = max(E), min(E); m = Fr(b)**mn; M_ = Fr(b)**mx
        if mx > 6: raise Reject
        return dict(v=0, q=f'${l}\\le x\\le {r}$에서 함수 $y={b}^{{{P([1, -2*p, p*p+c])}}}$의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $\\dfrac{{M}}{{m}}$의 값은?', val=M_ / m, wrong=[(Fr(b)**(q(r) - q(l)) if q(r) >= q(l) else Fr(b)**(q(l) - q(r)), '양 끝만 비교하고 꼭짓점을 빠뜨렸다.', '경우 누락'), (Fr(b)**(mx + mn) if mx + mn >= 0 else m, '나누어야 하는데 곱했다.', '계산 과정'), (Fr(mx - mn), '지수의 차만 답했다.', '발문 오독'), (M_, '최댓값만 답했다.', '발문 오독')], sol=f'지수를 $t=x^2-{2*p}x{co(p*p+c, "")}$라 하면 이 범위에서 ${mn}\\le t\\le {mx}$이다. 밑이 1보다 크므로 $M={b}^{{{mx}}}, m={b}^{{{mn}}}$이고 $\\dfrac Mm={b}^{{{mx-mn}}}={F(M_/m)}$이다.', key='밑이 1보다 크면 지수가 클수록 함숫값이 크다.', app='지수(이차식)의 범위를 먼저 구한다.')
    i, j = sorted(g.sample(range(0, 5), 2)); a, c = 2 * g.randint(1, 3), g.randint(-3, 8); q = lambda t: t * t - a * t + c; vs = [q(i), q(j)] + ([q(a // 2)] if i <= a // 2 <= j else []); mx, mn = max(vs), min(vs)
    return dict(v=1, q=f'${b**i}\\le x\\le {b**j}$에서 함수 $y=(\\log_{b} x)^2-{a}\\log_{b} x{co(c, "")}$의 최댓값과 최솟값의 합은?', val=mx + mn, lo=-60, wrong=[(q(i) + q(j), '양 끝값만 비교했다.', '경우 누락'), (mx, '최댓값만 답했다.', '발문 오독'), (mn, '최솟값만 답했다.', '발문 오독'), (mx - mn, '합 대신 차를 구했다.', '발문 오독')], sol=f'$\\log_{b} x=t$라 하면 ${i}\\le t\\le {j}$이고 $y=t^2-{a}t{co(c, "")}$이다. 최댓값은 ${mx}$, 최솟값은 ${mn}$이므로 합은 ${mx+mn}$이다.', key='로그를 한 문자로 치환하면 이차함수의 최대·최소가 된다.', app='치환한 문자의 범위를 반드시 다시 구한다.')


@tpl(G, A1, '지수함수와 로그함수', 4, '그래프 위의 점과 길이', sa=True)
def explen(g):
    f = g.choice([0, 1]); b = g.choice([2, 3]); 
    if f == 0:
        # y=b^x, y=b^x*k.. 직선 y=c 와 y=b^x , y=(b^2)^x 교점 거리: log_b c - log_{b²} c = (1/2) log_b c = d
        d = g.randint(1, 3 if b == 2 else 2); c = b**(2 * d); val = c; pl = Plot(-1.2, 2 * d + .8, -.12 * c, c * 1.35, 290, 180).cross()
        pl.curve(lambda x: b**x, -1.2, 2 * d + .5).curve(lambda x: (b * b)**x, -1.2, d + .3, 'c2').poly([(-1, c), (2 * d + .7, c)], 'ds').dot(2 * d, c, 'A', 8, -8).dot(d, c, 'B', -8, -8)
        return dict(v=0, fig=pl.out('지수함수 두 개와 가로선'), q=f'그림과 같이 직선 $y=k\\;(k>1)$이 두 곡선 $y={b}^x, y={b*b}^x$과 만나는 점을 각각 $\\mathrm{{A}}, \\mathrm{{B}}$라 하자. $\\overline{{\\mathrm{{AB}}}}={d}$일 때, 상수 $k$의 값은?', val=val, wrong=[(b**d, f'$\\log_{{{b*b}}} k=\\frac12\\log_{b} k$에서 $\\frac12$을 빠뜨렸다.', '밑 변환 실수'), (b**(3 * d), '두 점의 $x$좌표를 더했다.', '식 해석'), (2 * d, '점 $\\mathrm{A}$의 $x$좌표를 답했다.', '발문 오독')], sol=f'점 $\\mathrm{{A}}$의 $x$좌표는 $\\log_{b} k$, 점 $\\mathrm{{B}}$의 $x$좌표는 $\\log_{{{b*b}}} k=\\frac12\\log_{b} k$이다. 거리는 $\\frac12\\log_{b} k={d}$이므로 $k={b}^{{{2*d}}}={c}$이다.', key='가로선과 만나는 점의 $x$좌표는 로그로 나타낸다.', app='같은 밑의 로그로 통일해 차를 구한다.')
    # y=log_b x 위의 두 점 A(p,..),B(q,..): 기울기/중점
    i, j = sorted(g.sample(range(0, 5 if b == 2 else 4), 2)); p, q = b**i, b**j; ar = Fr((q - p) * (i + j), 2)
    pl = Plot(-.8, q * 1.15, -.8, j + .9, 290, 180).cross(); pl.curve(lambda x: math.log(x, b), .45, q * 1.12, n=160).seg(p, 0, p, i).seg(q, 0, q, j).dot(p, i, 'A', -6).dot(q, j, 'B', -4)
    if i == 0: raise Reject
    return dict(v=1, lv=3, fig=pl.out('로그함수의 그래프 위의 두 점'), q=f'곡선 $y=\\log_{b} x$ 위의 두 점 $\\mathrm{{A}}({p}, a), \\mathrm{{B}}({q}, b)$에서 $x$축에 내린 수선의 발을 각각 $\\mathrm{{C}}, \\mathrm{{D}}$라 할 때, 사각형 $\\mathrm{{ACDB}}$의 넓이는?', val=ar, wrong=[((q - p) * (i + j), '사다리꼴 넓이에서 2로 나누지 않았다.', '공식 혼동'), (Fr((q - p) * (j - i), 2), '두 밑변의 길이를 뺐다.', '부호'), (Fr(q * j + p * i, 2), '높이를 두 점의 $x$좌표의 차로 두지 않았다.', '식 해석')], sol=f'$a={i}, b={j}$이고 $\\overline{{\\mathrm{{CD}}}}={q-p}$이다. 사다리꼴의 넓이는 $\\frac12\\times({i}+{j})\\times{q-p}={F(ar)}$이다.', key='로그함수 위의 점은 $x$좌표가 밑의 거듭제곱일 때 $y$좌표가 정수이다.', app='점의 좌표를 모두 구한 뒤 사다리꼴로 본다.')


@tpl(G, A1, '지수와 로그', 5, '로그의 값이 자연수가 되는 조건', sa=True)
def lognat(g):
    f = g.choice([0, 1, 2]); 
    if f == 0:
        N = g.choice([50, 100, 200, 300, 500]); b, e = g.choice([(2, 2), (3, 2), (2, 3)]); c = g.choice([1, 2, 3, 6]) 
        # log_{b^e} (c n) 자연수
        ok = [n for n in range(1, N + 1) for k in range(1, 12) if c * n == (b**e)**k]; val = len(ok)
        if val < 2 or c % b and c > 1: raise Reject
        return dict(v=0, lv=4, q=f'${N}$ 이하의 자연수 $n$에 대하여 $\\log_{{{b**e}}} {"n" if c == 1 else f"{c}n"}$의 값이 자연수가 되도록 하는 모든 $n$의 값의 합은?', val=sum(ok) if sum(ok) < 1000 else val, wrong=[(val, '$n$의 개수를 답했다.', '발문 오독'), (sum(ok) - ok[0], '첫 번째 값을 빠뜨렸다.', '경우 누락'), (ok[-1], '가장 큰 $n$만 답했다.', '발문 오독')], sol=f'${"n" if c == 1 else f"{c}n"}={b**e}^k$ ($k$는 자연수) 꼴이어야 한다. $n\\le {N}$인 것은 ' + ', '.join(f'${x}$' for x in ok) + f'이므로 합은 ${sum(ok)}$이다.', key='로그의 값이 자연수 $k$이면 진수는 밑의 $k$제곱이다.', app='밑의 거듭제곱을 차례로 적고 범위를 확인한다.') if sum(ok) < 1000 else (_ for _ in ()).throw(Reject())
    if f == 1:
        b = g.choice([2, 3]); a = g.randint(2, 6)
        # log_b (-x²+2ax+c) 가 자연수가 되는 실수 x의 개수
        c = g.randint(-a * a + 3, 6); m = a * a + c; ks = [k for k in range(1, 12) if b**k <= m]; val = sum(1 if b**k == m else 2 for k in ks)
        if len(ks) < 2: raise Reject
        return dict(v=1, q=f'$\\log_{b} (-x^2+{2*a}x{co(c, "")})$의 값이 자연수가 되도록 하는 실수 $x$의 개수는?', val=val, wrong=[(len(ks), '가능한 자연수의 개수만 세었다. 각 값마다 $x$가 두 개씩 나올 수 있다.', '경우 누락'), (2 * len(ks) if val != 2 * len(ks) else 2 * len(ks) - 1, '꼭짓점에서 $x$가 하나뿐인 경우를 잘못 처리했다.', '경계 처리'), (2 * len(ks) + 2, '로그의 값이 0인 경우까지 세었다.', '조건 누락'), (m, '진수의 최댓값을 답했다.', '발문 오독')], sol=f'진수 $-(x-{a})^2+{m}$의 최댓값은 ${m}$이다. 진수가 ' + ', '.join(f'${b**k}$' for k in ks) + f'가 되는 $x$를 센다. 최댓값보다 작은 값마다 $x$가 2개{", 최댓값과 같으면 1개" if b**ks[-1] == m else ""}이므로 모두 ${val}$개이다.', key='자연수 $k$마다 진수가 $b^k$이 되는 $x$의 개수를 센다.', app='진수인 이차함수의 그래프와 가로선의 교점을 센다.')
    n0 = g.randint(2, 6); N = g.randint(30, 99); b = 2
    v = sum(1 for n in range(2, N + 1) for k in [round(math.log2(n), 9)] if abs(k * n0 - round(k * n0)) < 1e-7)
    # n^{n0} 이 2의 거듭제곱 ⇔ n 이 2^{j/n0}: n 자연수면 n은 2의 거듭제곱
    raise Reject


@tpl(G, A2, '삼각함수', 2, '부채꼴의 호의 길이와 넓이')
def sector(g):
    r = g.randint(2, 12); d, n = g.choice([(3, 1), (4, 1), (6, 1), (3, 2), (4, 3), (6, 5), (5, 1), (5, 2)]); f = g.choice([0, 1]); th = Fr(n, d); l, s = r * th, r * r * th / 2
    pi = lambda x: ('' if x == 1 else F(x)) + '\\pi' if Fr(x).denominator == 1 else f'\\dfrac{{{"" if Fr(x).numerator == 1 else Fr(x).numerator}\\pi}}{{{Fr(x).denominator}}}'
    t = M(pi(th))
    if f == 0: val, w = s, [(2 * s, '넓이 공식의 $\\frac12$을 빠뜨렸다.', '공식 혼동'), (l, '호의 길이를 구했다.', '발문 오독'), (r * th / 2, '반지름을 제곱하지 않았다.', '공식 혼동'), (2 * r * r * th, '계수를 잘못 붙였다.', '공식 혼동')]
    else: val, w = r, [(2 * r, '넓이에서 $\\frac12$을 두 번 처리했다.', '계산 과정'), (r * r, '제곱근을 구하지 않았다.', '계산 과정'), (r + 1, '계산 과정에서 약분을 잘못했다.', '계산 과정')]
    if f == 0: return dict(v=0, lv=1, q=f'반지름의 길이가 ${r}$이고 중심각의 크기가 {t}인 부채꼴의 넓이는?', val=val, tex=pi, wrong=w, sol=f'$\\frac12 r^2\\theta=\\frac12\\times {r*r}\\times {pi(th)}={pi(s)}$이다.', key='부채꼴의 호의 길이는 $r\\theta$, 넓이는 $\\frac12r^2\\theta$이다.', app='중심각이 라디안인지 확인하고 공식에 넣는다.')
    return dict(v=1, q=f'중심각의 크기가 {t}이고 넓이가 ${pi(s)}$인 부채꼴의 반지름의 길이는?', val=val, wrong=w, sol=f'$\\frac12r^2\\times {pi(th)}={pi(s)}$에서 $r^2={r*r}$이므로 $r={r}$이다.', key='넓이는 $\\frac12r^2\\theta$이다.', app='공식에 넣고 $r^2$을 먼저 구한다.')


@tpl(G, A2, '삼각함수', 2, '삼각함수 사이의 관계', w=1.3)
def trigrel(g):
    a, b, c = g.choice([(3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 15, 17), (1, 2, 0), (2, 1, 0), (1, 3, 0)]); q = g.choice([2, 3, 4]); f = g.choice([0, 1, 2])
    if c == 0: h2 = a * a + b * b
    sx, sy = {2: (-1, 1), 3: (-1, -1), 4: (1, -1)}[q]; rng = {2: '\\dfrac{\\pi}{2}<\\theta<\\pi', 3: '\\pi<\\theta<\\dfrac{3}{2}\\pi', 4: '\\dfrac{3}{2}\\pi<\\theta<2\\pi'}[q]
    if c:
        S, C, T_ = Fr(sy * a, c), Fr(sx * b, c), Fr(sy * a, sx * b)
        if f == 0: gv, val, t = f'\\sin\\theta={F(S)}', C, '\\cos\\theta'; w = [(-C, f'제{q}사분면에서 코사인의 부호를 잘못 정했다.', '부호'), (T_, '탄젠트의 값을 구했다.', '발문 오독'), (1 - abs(S), '$\\sin^2\\theta+\\cos^2\\theta=1$을 제곱 없이 썼다.', '공식 혼동'), (-T_, '탄젠트의 값을 구하고 부호도 틀렸다.', '발문 오독')]
        elif f == 1: gv, val, t = f'\\cos\\theta={F(C)}', T_, '\\tan\\theta'; w = [(-T_, '부호를 잘못 정했다.', '부호'), (1 / T_, '분모와 분자를 바꿨다.', '공식 혼동'), (S, '사인의 값을 구했다.', '발문 오독'), (-1 / T_, '분모와 분자, 부호를 모두 바꿨다.', '공식 혼동')]
        else: gv, val, t = f'\\tan\\theta={F(T_)}', S + C, '\\sin\\theta+\\cos\\theta'; w = [(S - C, '코사인의 부호를 반대로 썼다.', '부호'), (-S - C, '두 값의 부호를 모두 반대로 썼다.', '부호'), (C - S, '사인의 부호를 반대로 썼다.', '부호'), (S * C, '합 대신 곱을 구했다.', '발문 오독')]
        sol = f'직각을 낀 두 변이 ${a}, {b}$이고 빗변이 ${c}$인 직각삼각형을 떠올린다. 제{q}사분면에서 $\\sin\\theta={F(S)}, \\cos\\theta={F(C)}$이므로 답은 ${F(val)}$이다.'
        return dict(v=f, q=f'${rng}$인 $\\theta$에 대하여 ${gv}$일 때, ${t}$의 값은?', val=val, lo=-9, wrong=w, sol=sol, key='$\\sin^2\\theta+\\cos^2\\theta=1$, $\\tan\\theta=\\dfrac{\\sin\\theta}{\\cos\\theta}$', app='크기는 직각삼각형으로, 부호는 사분면으로 정한다.')
    n = a * a + b * b; T_ = Fr(sy * a, sx * b); S = (sy * a, n); val = R(n, Fr(sx * b, n)); 
    return dict(v=3, q=f'${rng}$인 $\\theta$에 대하여 $\\tan\\theta={F(T_)}$일 때, $\\cos\\theta$의 값은?', val=M(val), wrong=[(M(R(n, Fr(-sx * b, n))), f'제{q}사분면에서 코사인의 부호를 잘못 정했다.', '부호'), (M(R(n, Fr(sy * a, n))), '사인의 값을 구했다.', '발문 오독'), (M(R(n, Fr(-sy * a, n))), '사인의 값을 구하고 부호도 틀렸다.', '발문 오독'), (M(F(Fr(sx * b, n))), '빗변의 길이에서 제곱근을 빠뜨렸다.', '계산 과정')], sol=f'직각을 낀 두 변이 ${a}, {b}$이면 빗변은 $\\sqrt{{{n}}}$이다. 제{q}사분면에서 코사인은 {"양수" if sx > 0 else "음수"}이므로 답은 ${val}$이다.', key='크기는 직각삼각형, 부호는 사분면으로 정한다.', app='삼각형을 하나 그려 변의 길이를 적는다.')


@tpl(G, A2, '삼각함수의 그래프', 2, '삼각함수의 주기와 최대·최소', sa=True)
def trigper(g):
    a, b, c = nz(g, -5, 6), g.randint(2, 8), g.randint(-3, 7); f = g.choice([0, 1, 2]); fn = g.choice(['\\sin', '\\cos']); amp = abs(a)
    e = f'{co(a, "", True) if abs(a) != 1 else "-" if a < 0 else ""}{fn} {b}x{co(c, "")}'
    if f == 0: return dict(v=0, q=f'함수 $f(x)={e}$의 최댓값과 최솟값의 곱은?', val=(c + amp) * (c - amp), lo=-99, wrong=[(2 * c, '합을 구했다.', '발문 오독'), (c * c + amp * amp, '합과 차의 곱 $c^2-a^2$을 $c^2+a^2$으로 전개했다.', '공식 혼동'), (-amp * amp, '더해진 상수를 빠뜨렸다.', '항 누락')], sol=f'${fn}$의 값은 $-1$ 이상 $1$ 이하이므로 최댓값은 ${c+amp}$, 최솟값은 ${c-amp}$이다. 곱은 ${(c+amp)*(c-amp)}$이다.', key='최댓값은 $|a|+c$, 최솟값은 $-|a|+c$이다.', app='계수가 음수여도 절댓값으로 본다.')
    if f == 1:
        M_ = amp + c; p = Fr(2, b); return dict(v=1, lv=3, q=f'함수 $f(x)=a{fn} bx+c$의 최댓값이 ${amp+c}$, 최솟값이 ${c-amp}$이고 주기가 ${"" if p==1 else F(p)}\\pi$일 때, 세 상수 $a, b, c$에 대하여 $a+b+c$의 값은? (단, $a>0, b>0$)', val=amp + b + c, lo=-20, wrong=[(amp + c, '$b$를 더하지 않았다.', '항 누락'), (amp + Fr(b, 2) + c, '주기를 $\\frac{\\pi}{b}$로 계산했다.', '공식 혼동'), (2 * amp + b + c, '최댓값과 최솟값의 차를 $a$로 두었다.', '개념 혼동')], sol=f'$a+c={amp+c}, -a+c={c-amp}$에서 $a={amp}, c={c}$이다. 주기 $\\dfrac{{2\\pi}}{{b}}$에서 $b={b}$이므로 답은 ${amp+b+c}$이다.', key='주기는 $\\dfrac{2\\pi}{b}$, 최댓값과 최솟값의 차는 $2a$이다.', app='최댓값과 최솟값의 평균이 $c$이다.')
    k = g.randint(2, 6); return dict(v=2, lv=1, q=f'함수 $y={amp if amp > 1 else ""}\\tan \\dfrac{{\\pi x}}{{{k}}}{co(c, "")}$의 주기는?', val=k, wrong=[(2 * k, '사인·코사인의 주기 공식을 썼다. 탄젠트는 $\\frac{\\pi}{b}$이다.', '공식 혼동'), (Fr(1, k), '역수를 답했다.', '계산 과정'), (amp + k, '주기와 상관없는 계수를 더했다.', '개념 혼동')], sol=f'$\\tan bx$의 주기는 $\\dfrac{{\\pi}}{{b}}$이고 $b=\\dfrac{{\\pi}}{{{k}}}$이므로 주기는 ${k}$이다.', key='탄젠트함수의 주기는 $\\frac{\\pi}{|b|}$이다.', app='$x$의 계수만 본다.')


@tpl(G, A2, '삼각함수의 그래프', 3, '삼각방정식', sa=True, w=1.2)
def trigeq(g):
    f = g.choice([0, 1, 2]); b = g.randint(1, 4)
    if f == 0:
        k, nm = g.choice([(Fr(1, 2), '\\dfrac12'), (Fr(-1, 2), '-\\dfrac12'), (Fr(1, 3), '\\dfrac13'), (Fr(3, 4), '\\dfrac34'), (Fr(-2, 3), '-\\dfrac23')]); fn = g.choice(['sin', 'cos'])
        h = (lambda x: math.sin(b * x)) if fn == 'sin' else (lambda x: math.cos(b * x)); N = 4000; xs = [2 * math.pi * i / N for i in range(N + 1)]; r = []
        for i in range(N):
            u, v = h(xs[i]) - float(k), h(xs[i + 1]) - float(k)
            if u == 0 or u * v < 0: r.append((xs[i] + xs[i + 1]) / 2)
        s = sum(r) / math.pi; S = Fr(round(s * 12), 12); must(abs(s - float(S)) < 2e-2); n = len(r)
        val = S
        return dict(v=0, lv=3 + (b > 2), q=f'$0\\le x<2\\pi$일 때, 방정식 $\\{fn} {b if b > 1 else ""}x={nm}$의 모든 해의 합은?', val=val, tex=lambda v: F(v) + '\\pi' if v != 1 else '\\pi', wrong=[*([(Fr(round(sum(x for x in r if x < 2 * math.pi / b) / math.pi * 12), 12), f'해가 {n}개인데 첫 주기의 해만 더했다.', '경우 누락')] if b > 1 else []), (Fr(n), '해의 합이 아니라 개수를 답했다.', '발문 오독'), (S / 2, '짝지은 두 해의 합을 대칭축의 두 배가 아니라 한 배로 보았다.', '대칭 이용 실수'), (S + 2, '범위를 한 주기 벗어난 $2\\pi$만큼 더했다.', '범위 오류')], sol=f'$0\\le x<2\\pi$에서 그래프 $y=\\{fn} {b if b > 1 else ""}x$는 주기를 {b}번 반복하고 가로선과 {n}번 만난다. 이웃한 두 해는 최대·최소가 되는 $x$에 대하여 대칭이므로 짝지어 더하면 ${F(S)}\\pi$이다.', key='삼각방정식의 해는 그래프의 대칭축에 대하여 짝을 이룬다.', app='각각의 해를 구하지 말고 대칭축의 두 배로 더한다.')
    if f == 1:
        a, p, q = g.choice([(2, 1, -1), (2, -1, -1), (2, 3, 1), (2, -3, 1), (2, 5, 2), (2, -5, 2), (2, 1, 0), (2, -1, 0)])
        # 2cos²x + p cos x + q=0 → 2 - 2sin² ... 제시는 2sin²x + ... 변환
        n, tot = 0, 0; rt = []
        D = (p * p - 8 * q)**.5; cs = {round((-p + D) / 4, 9), round((-p - D) / 4, 9)}
        for c in cs:
            if abs(c) > 1 + 1e-9: continue
            t = math.acos(max(-1, min(1, c))); rt += [t] if c in (1, -1) else [t, 2 * math.pi - t]
        rt = [x % (2 * math.pi) for x in rt]; s = sum(rt) / math.pi; val = Fr(round(s * 6), 6); must(close(s, val, 1e-6))
        return dict(v=1, lv=3, q=f'$0\\le x<2\\pi$일 때, 방정식 $2\\sin^2 x{co(-p, "\\cos x")}{co(-(q+2), "")}=0$의 모든 해의 합은?', val=val, tex=lambda v: F(v) + '\\pi' if v != 1 else '\\pi', wrong=[(val + 1, '$\\cos x=\\pm1$에서 해의 개수를 잘못 세었다.', '경계 처리'), (val / 2, '한 쌍의 해 가운데 하나씩만 더했다.', '경우 누락'), (val + 2, '범위에 없는 $2\\pi$를 넣었다.', '경계 처리'), (val - 1 if val > 1 else val + 3, '한 해를 빠뜨렸다.', '경우 누락')], sol=f'$\\sin^2x=1-\\cos^2x$를 넣으면 $2\\cos^2x{co(p, "\\cos x")}{co(q, "")}=0$이다. $-1\\le\\cos x\\le1$인 값만 남기고 해를 모두 더하면 ${F(val)}\\pi$이다.', key='한 종류의 삼각함수로 통일한 뒤 치환한다.', app='$\\sin^2x+\\cos^2x=1$로 코사인만 남긴다.')
    c = g.randint(1, 5); a = c + g.randint(1, 5)
    # a sin(pi x) = c , 0<=x<=n 해 개수
    n = g.randint(2, 7); k = g.choice([1, 2]); val = sum(1 for i in range(1, n * 100) if (a * math.sin(math.pi * k * i / 100 + 1e-7) - c) * (a * math.sin(math.pi * k * (i - 1) / 100 + 1e-7) - c) < 0)
    return dict(v=2, q=f'$0\\le x\\le {n}$일 때, 방정식 ${a}\\sin {"" if k == 1 else k}\\pi x={c}$의 서로 다른 실근의 개수는?', val=val, wrong=[(n * k, '주기마다 해를 하나로 세었다.', '경우 누락'), (val + 1, '끝에서 만나지 않는 경우까지 세었다.', '경계 처리'), (2 * n * k if 2 * n * k != val else val + 2, '음수 구간에서도 만난다고 보았다.', '부호')], sol=f'함수 $y={a}\\sin {"" if k == 1 else k}\\pi x$의 주기는 ${2 if k == 1 else 1}$이고 최댓값은 ${a}$이다. $y={c}$와 한 주기에 두 번 만나는데 양수인 앞쪽 반주기에서만 만난다. 구간 $[0, {n}]$에서 세면 ${val}$개이다.', key='실근의 개수는 두 그래프의 교점의 개수이다.', app='주기를 구해 한 주기의 교점 수를 세고, 남는 구간을 따로 본다.')


@tpl(G, A2, '사인법칙과 코사인법칙', 3, '사인법칙과 외접원', sa=True)
def sinrule(g):
    A, s = g.choice([(30, '1/2'), (45, 'r2'), (60, 'r3'), (120, 'r3'), (135, 'r2'), (150, '1/2')]); r = g.randint(2, 12); f = g.choice([0, 1])
    a = {'1/2': (r, 1), 'r2': (r, 2), 'r3': (r, 3)}[s]  # a = 2R sinA = R, R√2, R√3
    deg = {30: '\\dfrac{\\pi}{6}', 45: '\\dfrac{\\pi}{4}', 60: '\\dfrac{\\pi}{3}', 120: '\\dfrac{2}{3}\\pi', 135: '\\dfrac{3}{4}\\pi', 150: '\\dfrac{5}{6}\\pi'}[A]; at = R(a[1], a[0])
    must(close(2 * r * math.sin(math.radians(A)), a[0] * a[1]**.5))
    if f == 0: return dict(v=0, lv=2, q=f'삼각형 $\\mathrm{{ABC}}$에서 $A={deg}$이고 $\\overline{{\\mathrm{{BC}}}}={at}$일 때, 삼각형 $\\mathrm{{ABC}}$의 외접원의 반지름의 길이는?', val=r, wrong=[(2 * r, '$\\dfrac{a}{\\sin A}=2R$인데 $R$로 보았다.', '공식 혼동'), (Fr(r, 2), '2로 한 번 더 나누었다.', '공식 혼동'), (r * a[1], '변의 길이에 사인값을 곱했다.', '공식 혼동')], sol=f'사인법칙에서 $\\dfrac{{{at}}}{{\\sin {deg}}}=2R$이므로 $2R={2*r}$, $R={r}$이다.', key='$\\dfrac{a}{\\sin A}=2R$', app='마주 보는 변과 각의 짝을 찾는다.')
    p, q, z = g.choice([(2, 3, 4), (3, 4, 5), (3, 5, 6), (4, 5, 6), (2, 4, 5), (5, 6, 7), (3, 5, 7), (4, 6, 7)]); c = Fr(p * p + q * q - z * z, 2 * p * q)
    k = g.choice([1, 2, 3]); return dict(v=1, q=f'삼각형 $\\mathrm{{ABC}}$에서 $\\sin A:\\sin B:\\sin C={p}:{q}:{z}$일 때, $\\cos C$의 값은?', val=c, lo=-1, wrong=[(-c, '코사인법칙에서 부호를 반대로 놓았다.', '부호'), (Fr(q * q + z * z - p * p, 2 * q * z), '각 $A$의 코사인을 구했다.', '발문 오독'), (Fr(p * p + z * z - q * q, 2 * p * z), '각 $B$의 코사인을 구했다.', '발문 오독'), (c * 2, '분모의 2를 빠뜨렸다.', '공식 혼동')], sol=f'사인법칙에서 세 변의 길이의 비도 ${p}:{q}:{z}$이다. $\\cos C=\\dfrac{{{p*p}+{q*q}-{z*z}}}{{2\\times{p}\\times{q}}}={F(c)}$이다.', key='사인값의 비는 마주 보는 변의 길이의 비와 같다.', app='세 변을 $pk, qk, rk$로 놓고 코사인법칙을 쓴다.')


TRI = [(A, b, c) for A in (60, 120) for b in range(1, 26) for c in range(1, 26) if b != c and isqrt(b * b + c * c + (b * c if A == 120 else -b * c))**2 == b * b + c * c + (b * c if A == 120 else -b * c)]


@tpl(G, A2, '사인법칙과 코사인법칙', 3, '코사인법칙과 삼각형의 넓이', sa=True, w=1.4)
def cosrule(g):
    A, b, c = g.choice(TRI); a2 = b * b + c * c - (b * c if A == 60 else -b * c); a = isqrt(a2); deg = '\\dfrac{\\pi}{3}' if A == 60 else '\\dfrac{2}{3}\\pi'
    if a * a != a2 or b == c: raise Reject
    f = g.choice([0, 1, 2]); o = 'ABC'
    if f == 0: return dict(v=0, lv=2, q=f'삼각형 $\\mathrm{{ABC}}$에서 $\\overline{{\\mathrm{{AB}}}}={c}, \\overline{{\\mathrm{{AC}}}}={b}, A={deg}$일 때, 선분 $\\mathrm{{BC}}$의 길이는?', val=a, wrong=[(isqrt(b * b + c * c), '직각삼각형으로 보고 피타고라스 정리를 썼다.', '개념 혼동'), (b + c, '두 변을 더했다.', '개념 혼동'), (a2, '제곱근을 구하지 않았다.', '계산 과정'), (abs(b - c), '두 변의 차를 답했다.', '개념 혼동')], sol=f'코사인법칙에서 $\\overline{{\\mathrm{{BC}}}}^2={b*b}+{c*c}-2\\times{b}\\times{c}\\times\\left({"\\\\frac12" if A == 60 else "-\\\\frac12"}\\right)={a2}$이므로 ${a}$이다.'.replace('\\\\', '\\'), key='$a^2=b^2+c^2-2bc\\cos A$', app='두 변과 끼인각을 알면 코사인법칙이다.')
    ar = Fr(b * c, 4)
    if f == 1: return dict(v=1, q=f'삼각형 $\\mathrm{{ABC}}$에서 $\\overline{{\\mathrm{{AB}}}}={c}, \\overline{{\\mathrm{{BC}}}}={a}, \\overline{{\\mathrm{{CA}}}}={b}$일 때, 삼각형 $\\mathrm{{ABC}}$의 넓이는?', val=M(R(3, ar)), wrong=[(M(R(3, 2 * ar)), '넓이 공식의 $\\frac12$을 빠뜨렸다.', '공식 혼동'), (M(F(ar)), '사인값 대신 코사인값을 곱했다.', '공식 혼동'), (M(F(Fr(b * c, 2))), '직각삼각형으로 보았다.', '개념 혼동'), (M(R(3, Fr(a * c, 4))), '각 $A$를 끼지 않은 변을 곱했다.', '식 해석'), (M(R(3, ar + 1)), '코사인값을 구할 때 계산이 어긋났다.', '계산 과정')], sol=f'$\\cos A=\\dfrac{{{b*b}+{c*c}-{a2}}}{{2\\times{b}\\times{c}}}={"\\\\frac12" if A == 60 else "-\\\\frac12"}$이므로 $\\sin A=\\frac{{\\sqrt3}}{{2}}$이다. 넓이는 $\\frac12\\times{b}\\times{c}\\times\\frac{{\\sqrt3}}{{2}}={R(3, ar)}$이다.'.replace('\\\\', '\\'), key='코사인으로 각을, 사인으로 넓이를 구한다.', app='세 변을 알면 가장 큰 변을 보는 각의 코사인부터 구한다.')
    # 원에 내접하는 사각형 ABCD: 각 A=60, C=120 : BD=a
    s = [(x, y) for x in range(1, 26) for y in range(x, 26) if x * x + y * y + (x * y if A == 60 else -x * y) == a2]
    if not s: raise Reject
    x, y = g.choice(s); 
    if g.random() < .5: x, y = y, x
    return dict(v=2, lv=4, q=f'원에 내접하는 사각형 $\\mathrm{{ABCD}}$에서 $\\overline{{\\mathrm{{AB}}}}={c}, \\overline{{\\mathrm{{AD}}}}={b}, \\overline{{\\mathrm{{BC}}}}={x}, A={deg}$일 때, 선분 $\\mathrm{{CD}}$의 길이는?', val=y, wrong=[(x + y, '이차방정식의 두 근을 잘못 처리했다.', '계산 과정'), (a, '대각선 $\\mathrm{BD}$의 길이를 답했다.', '발문 오독'), (abs(b - x), '마주 보는 변의 차를 답했다.', '개념 혼동')] , sol=f'삼각형 $\\mathrm{{ABD}}$에서 $\\overline{{\\mathrm{{BD}}}}={a}$이다. 마주 보는 두 각의 합은 $\\pi$이므로 $C={"\\\\frac23\\\\pi" if A == 60 else "\\\\frac{\\\\pi}3"}$이다. $\\overline{{\\mathrm{{CD}}}}=t$라 하면 $t^2+{x*x}{"+" if A == 60 else "-"}{x}t={a2}$이고 양수인 근 가운데 조건에 맞는 것은 $t={y}$이다.'.replace('\\\\', '\\'), key='원에 내접하는 사각형의 마주 보는 두 각의 합은 $\\pi$이다.', app='대각선을 그어 두 삼각형에 코사인법칙을 각각 쓴다.') if A == 60 else (_ for _ in ()).throw(Reject())


@tpl(G, A3, '등차수열과 등비수열', 2, '등차수열의 일반항', sa=True, w=1.3)
def arith(g):
    a, d = nz(g, -9, 12), nz(g, -4, 6); f = g.choice([0, 1, 2]); u = lambda n: a + (n - 1) * d
    i, j, k = sorted(g.sample(range(1, 12), 3))
    if f == 0: val, t = u(k), f'등차수열 $\\{{a_n\\}}$에 대하여 $a_{{{i}}}={u(i)}, a_{{{j}}}={u(j)}$일 때, $a_{{{k}}}$의 값은?'; s = f'공차는 $\\dfrac{{{u(j)}-({u(i)})}}{{{j-i}}}={d}$이다. $a_{{{k}}}=a_{{{j}}}+{k-j}\\times({d})={val}$이다.'; w = [(u(k + 1), '항의 번호 차이를 하나 더 세었다.', '항 번호 실수'), (u(k - 1), '항의 번호 차이를 하나 덜 세었다.', '항 번호 실수'), (u(j) + u(i), '두 항을 더했다.', '개념 혼동')]
    elif f == 1:
        val = u(j); 
        if (i + k) != 2 * j: raise Reject
        t = f'등차수열 $\\{{a_n\\}}$에 대하여 $a_{{{i}}}+a_{{{k}}}={2*val}$일 때, $a_{{{j}}}$의 값은?'; s = f'${j}$은(는) ${i}$과(와) ${k}$의 가운데이므로 $a_{{{i}}}+a_{{{k}}}=2a_{{{j}}}$이다. 따라서 $a_{{{j}}}={val}$이다.'; w = [(2 * val, '2로 나누지 않았다.', '계산 과정'), (val + d, '가운데 항의 번호를 잘못 짚었다.', '항 번호 실수'), (Fr(2 * val, 3), '세 항의 평균으로 나누었다.', '개념 혼동')]
    else:
        n = g.randint(5, 15); val = n * (2 * a + (n - 1) * d) // 2; must(val == sum(u(m) for m in range(1, n + 1))); t = f'첫째항이 ${a}$이고 공차가 ${d}$인 등차수열의 첫째항부터 제${n}$항까지의 합은?'; s = f'$\\dfrac{{{n}\\{{2\\times({a})+{n-1}\\times({d})\\}}}}{{2}}={val}$이다.'; w = [(u(n), f'제{n}항을 답했다.', '발문 오독'), (n * (2 * a + n * d) // 2, '$(n-1)d$ 대신 $nd$를 썼다.', '공식 혼동'), (n * (2 * a + (n - 1) * d), '2로 나누지 않았다.', '공식 혼동')]
    return dict(v=f, q=t, val=val, lo=-300, wrong=w, sol=s, key='$a_n=a_1+(n-1)d$이고, 번호의 합이 같으면 두 항의 합도 같다.', app='공차부터 구한다.')


@tpl(G, A3, '등차수열과 등비수열', 3, '등차수열의 합의 최대', sa=True)
def arithmax(g):
    d = -g.randint(2, 6); a = g.randint(12, 60); u = lambda n: a + (n - 1) * d; n = max(m for m in range(1, 80) if u(m) > 0); f = g.choice([0, 1]); S = sum(u(m) for m in range(1, n + 1))
    if u(n + 1) == 0: raise Reject
    val = n if f == 0 else S
    return dict(v=f, q=f'첫째항이 ${a}$, 공차가 ${d}$인 등차수열 $\\{{a_n\\}}$의 첫째항부터 제$n$항까지의 합을 $S_n$이라 하자. ' + ('$S_n$이 최대가 되는 자연수 $n$의 값은?' if f == 0 else '$S_n$의 최댓값은?'), val=val, wrong=[(n + 1 if f == 0 else S + u(n + 1), '처음으로 음수가 되는 항까지 더했다.', '경계 처리'), (n - 1 if f == 0 else S - u(n), '마지막 양수 항을 빼고 더했다.', '경계 처리'), (S if f == 0 else n, '구하라는 값이 아닌 것을 답했다.', '발문 오독'), (a, '첫째항을 답했다.', '개념 혼동')], sol=f'$a_n={a}+(n-1)\\times({d})>0$인 가장 큰 자연수는 $n={n}$이다. 양수인 항을 모두 더할 때 합이 가장 크므로 최댓값은 $S_{{{n}}}={S}$이다.', key='항의 부호가 바뀌기 직전까지 더하면 합이 최대이다.', app='$S_n$의 이차식보다 $a_n$의 부호를 보는 편이 빠르다.')


@tpl(G, A3, '등차수열과 등비수열', 2, '등비수열', sa=True, w=1.3)
def geom(g):
    f = g.choice([0, 1, 2]); r = g.choice([2, 3, -2, Fr(1, 2)]); a = g.choice([1, 2, 3, 4, 5, 6, 8, 16, 48, 96]); u = lambda n: a * Fr(r)**(n - 1)
    if f == 0:
        i = g.randint(1, 3); j = i + g.randint(1, 3); k = j + g.randint(1, 3); val = u(k)
        if any(Fr(u(m)).denominator > 1 for m in (i, j, k)) or abs(val) > 999 or ((j - i) % 2 == 0): raise Reject
        t = f'등비수열 $\\{{a_n\\}}$에 대하여 $a_{i}={F(u(i))}, a_{j}={F(u(j))}$일 때, $a_{k}$의 값은? (단, 공비는 실수이다.)'; s = f'공비를 $r$이라 하면 $r^{{{j-i}}}={F(Fr(r)**(j-i))}$에서 $r={F(r)}$이다. $a_{k}={F(val)}$이다.'; w = [(u(k) * r, '공비를 한 번 더 곱했다.', '항 번호 실수'), (u(j) + (k - j) * (u(j) - u(i)) / (j - i), '등차수열로 보고 계산했다.', '개념 혼동'), (-val, '공비의 부호를 틀렸다.', '부호')]
    elif f == 1:
        r = g.choice([2, 3]); m = g.randint(2, 4); val = Fr(r)**m + 1; t = f'모든 항이 양수인 등비수열 $\\{{a_n\\}}$의 첫째항부터 제$n$항까지의 합을 $S_n$이라 하자. 공비가 ${r}$일 때, $\\dfrac{{S_{{{2*m}}}}}{{S_{{{m}}}}}$의 값은?'; s = f'$\\dfrac{{S_{{{2*m}}}}}{{S_{{{m}}}}}=\\dfrac{{{r}^{{{2*m}}}-1}}{{{r}^{{{m}}}-1}}={r}^{{{m}}}+1={val}$이다.'; w = [(Fr(r)**m, '인수분해한 뒤 1을 더하지 않았다.', '계산 과정'), (Fr(2), '항의 개수의 비로 계산했다.', '개념 혼동'), (Fr(r)**(m) - 1, '합과 차의 곱에서 다른 인수를 남겼다.', '부호')]
    else:
        n = g.randint(4, 7); r = g.choice([2, 3]); a = g.randint(1, 5); val = a * (r**n - 1) // (r - 1)
        if val > 999: raise Reject
        t = f'첫째항이 ${a}$이고 공비가 ${r}$인 등비수열의 첫째항부터 제${n}$항까지의 합은?'; s = f'$\\dfrac{{{a}({r}^{n}-1)}}{{{r}-1}}={val}$이다.'; w = [(a * r**(n - 1), f'제{n}항을 답했다.', '발문 오독'), (a * (r**(n - 1) - 1) // (r - 1), '항의 개수를 하나 적게 넣었다.', '항 번호 실수'), (a * (r**n - 1), '분모 $r-1$로 나누지 않았다.', '공식 혼동'), (a * r**n, '1을 빼지 않았다.', '공식 혼동')]
    return dict(v=f, q=t, val=val, lo=-999, wrong=w, sol=s, key='$a_n=ar^{n-1}$, $S_n=\\dfrac{a(r^n-1)}{r-1}$', app='두 항의 비로 공비를 먼저 구한다.')


@tpl(G, A3, '수열의 합', 2, '합의 기호의 성질과 계산', sa=True, w=1.2)
def sigma(g):
    n = g.randint(5, 12); f = g.choice([0, 1]); 
    if f == 0:
        A, B = g.randint(2, 20), g.randint(2, 20); p, q, r = nz(g, 1, 4), nz(g, -3, 4), nz(g, -4, 5); val = p * A + q * B + r * n
        return dict(v=0, q=f'두 수열 $\\{{a_n\\}}, \\{{b_n\\}}$에 대하여 $\\displaystyle\\sum_{{k=1}}^{{{n}}}a_k={A}, \\sum_{{k=1}}^{{{n}}}b_k={B}$일 때, $\\displaystyle\\sum_{{k=1}}^{{{n}}}({co(p, "a_k", True)}{co(q, "b_k")}{co(r, "")})$의 값은?', val=val, lo=-200, wrong=[(p * A + q * B + r, f'상수 ${r}$을 {n}번 더해야 하는데 한 번만 더했다.', '상수의 합 실수'), (p * A + q * B, '상수항을 빠뜨렸다.', '항 누락'), (A + B + r * n, '계수를 곱하지 않았다.', '계산 과정')], sol=f'${p}\\times{A}+({q})\\times{B}+({r})\\times{n}={val}$이다.', key='$\\sum_{k=1}^{n}c=cn$', app='항별로 나누고 상수는 항의 개수를 곱한다.')
    n = g.randint(4, 10); a, b, c = g.randint(1, 3), nz(g, -4, 4), nz(g, -5, 5); val = sum(a * k * k + b * k + c for k in range(1, n + 1)); 
    return dict(v=1, q=f'$\\displaystyle\\sum_{{k=1}}^{{{n}}}({P([a, b, c], "k")})$의 값은?', val=val, lo=-200, wrong=[(val - c * n + c, '상수를 한 번만 더했다.', '상수의 합 실수'), (a * n * n + b * n + c, f'$k={n}$일 때의 값만 구했다.', '개념 혼동'), (val - (a * n * n + b * n + c), '마지막 항을 빠뜨렸다.', '항 번호 실수')], sol=f'$\\sum k^2={n*(n+1)*(2*n+1)//6}, \\sum k={n*(n+1)//2}$이므로 ${a}\\times{n*(n+1)*(2*n+1)//6}+({b})\\times{n*(n+1)//2}+({c})\\times{n}={val}$이다.', key='$\\sum k=\\frac{n(n+1)}2$, $\\sum k^2=\\frac{n(n+1)(2n+1)}6$', app='항별로 나누어 공식을 쓴다.')


@tpl(G, A3, '수열의 합', 3, '부분분수와 소거', sa=False)
def telescoping(g):
    f = g.choice([0, 1]); n = g.randint(6, 24)
    if f == 0:
        d = g.choice([1, 2, 3]); c = g.choice([1, d]); u = lambda k: d * k + c - d if c != d else d * k; a1 = u(1); e = P([d, a1 - d], 'k'); val = sum(Fr(1, u(k) * u(k + 1)) for k in range(1, n + 1)); e2 = P([d, a1], 'k')
        pr = f'{e}({e2})' if e in ('k',) else f'({e})({e2})'
        return dict(v=0, q=f'$\\displaystyle\\sum_{{k=1}}^{{{n}}}\\dfrac{{1}}{{{pr}}}$의 값은?', val=val, wrong=[(val * d, f'부분분수로 바꿀 때 $\\frac1{{{d}}}$을 곱하지 않았다.', '계수 처리') if d > 1 else (1 - val, '소거하고 남은 항을 반대로 골랐다.', '계산 과정'), (Fr(1, a1) - Fr(1, u(n)), '마지막 항의 번호를 하나 적게 썼다.', '항 번호 실수'), (Fr(1, u(n + 1)), '남은 뒤쪽 항만 답했다.', '항 누락'), (Fr(1, u(n) * u(n + 1)), '마지막 항만 계산했다.', '개념 혼동')], sol=f'$\\dfrac{{1}}{{{pr}}}=\\dfrac{{1}}{{{d}}}\\left(\\dfrac{{1}}{{{e}}}-\\dfrac{{1}}{{{e2}}}\\right)$이므로 합은 $\\dfrac{{1}}{{{d}}}\\left({F(Fr(1, a1))}-\\dfrac{{1}}{{{u(n+1)}}}\\right)={F(val)}$이다.', key='분모의 차로 나누어 부분분수로 쪼갠다.', app='처음 몇 항과 마지막 항을 써서 무엇이 남는지 본다.', step=Fr(1, val.denominator))
    m = g.randint(3, 9); a = g.randint(1, 4); n = m * m - a; val = Fr(m) ; s = isqrt(a); 
    if s * s != a or n < 5: raise Reject
    val = m - s
    must(close(sum(1 / ((k + a)**.5 + (k + a - 1)**.5) for k in range(1, n + 1)), val))
    return dict(v=1, q=f'$\\displaystyle\\sum_{{k=1}}^{{{n}}}\\dfrac{{1}}{{\\sqrt{{k+{a}}}+\\sqrt{{k{co(a-1, "")}}}}}$의 값은?', val=val, wrong=[(m, '앞쪽에 남는 항을 빼지 않았다.', '항 누락'), (m + s, '남은 두 항을 더했다.', '부호'), (m * m - a, '제곱근을 구하지 않았다.', '계산 과정')], sol=f'분모를 유리화하면 $\\sqrt{{k+{a}}}-\\sqrt{{k{co(a-1, "")}}}$이다. 차례로 더하면 $\\sqrt{{{m*m}}}-\\sqrt{{{a}}}={val}$이다.', key='유리화하면 이웃한 항끼리 지워진다.', app='첫 항과 끝 항만 남는 구조인지 확인한다.')


@tpl(G, A3, '수열의 합', 3, '합과 일반항의 관계', sa=True)
def sntoan(g):
    a, b, c = g.randint(1, 3), nz(g, -5, 6), g.choice([0, 0, 1, 2, -1]); S = lambda n: a * n * n + b * n + c; k = g.randint(4, 12); f = g.choice([0, 1]); val = S(k) - S(k - 1) if f == 0 else S(1) + S(k) - S(k - 1)
    return dict(v=f, lv=2 + f, q=f'수열 $\\{{a_n\\}}$의 첫째항부터 제$n$항까지의 합 $S_n$이 $S_n={P([a, b, c], "n")}$일 때, ' + (f'$a_{{{k}}}$의 값은?' if f == 0 else f'$a_1+a_{{{k}}}$의 값은?'), val=val, lo=-60, wrong=[(S(k), f'$S_{{{k}}}$의 값을 구했다.', '개념 혼동'), (S(k + 1) - S(k), '항의 번호가 하나 밀렸다.', '항 번호 실수'), (2 * a * 1 + b - a + S(k) - S(k - 1) if f and c else S(k) + S(k - 1), '$a_1$을 $n\\ge2$일 때의 식으로 구했다.' if f and c else '빼지 않고 더했다.', '첫째항 예외')], sol=f'$n\\ge2$일 때 $a_n=S_n-S_{{n-1}}={P([2*a, b-a], "n")}$이므로 $a_{{{k}}}={S(k)-S(k-1)}$이다.' + (f' $a_1=S_1={S(1)}$이므로 답은 ${val}$이다.' if f else ''), key='$a_1=S_1$, $a_n=S_n-S_{n-1}\\;(n\\ge2)$', app='상수항이 있으면 첫째항을 따로 구한다.')


@tpl(G, A3, '수학적 귀납법', 3, '귀납적으로 정의된 수열', sa=True, w=1.3)
def recur(g):
    f = g.choice([0, 1, 2]); a = g.randint(1, 9); 
    if f == 0: p, q = g.choice([2, 3]), nz(g, -4, 5); st = lambda x, n: p * x + q; n = g.randint(4, 5); t = f'a_{{n+1}}={p}a_n{co(q, "")}'; sq = None
    elif f == 1: c = g.randint(1, 4); d = g.randint(1, 5); st = lambda x, n: x + c * n + d; n = g.randint(6, 10); t = f'a_{{n+1}}=a_n+{"" if c == 1 else c}n+{d}'
    else: k = g.randint(2, 6); st = lambda x, n: x // 2 if x % 2 == 0 else x + k * 2 + 1; n = g.randint(8, 30); t = f'a_{{n+1}}=\\begin{{cases}}\\dfrac12a_n&(a_n\\text{{이 짝수}})\\\\a_n+{2*k+1}&(a_n\\text{{이 홀수}})\\end{{cases}}'
    L = [a]
    for i in range(1, n + 2): L.append(st(L[-1], i))
    h = g.choice([0, 1]) if f == 2 else 0; val = L[n - 1] if h == 0 else sum(L[:n])
    if abs(val) > 999: raise Reject
    return dict(v=f'{f}{h}', lv=2 if f == 0 else 3 + h, q=f'수열 $\\{{a_n\\}}$은 $a_1={a}$이고, 모든 자연수 $n$에 대하여 ${t}$을 만족시킨다. ' + (f'$a_{{{n}}}$의 값은?' if h == 0 else f'$\\displaystyle\\sum_{{k=1}}^{{{n}}}a_k$의 값은?'), val=val, lo=-200, wrong=[(L[n] if h == 0 else sum(L[:n + 1]), '항의 번호를 하나 더 세었다.', '항 번호 실수'), (L[n - 2] if h == 0 else sum(L[:n - 1]), '항의 번호를 하나 덜 세었다.', '항 번호 실수'), (L[1], '둘째항에서 멈췄다.', '계산 과정')], sol='차례로 대입하면 ' + ', '.join(f'${x}$' for x in L[:min(n, 8)]) + (', …' if n > 8 else '') + f'이다.' + (' 같은 값이 되풀이되는 구간을 찾아 센다.' if f == 2 and n > 8 else '') + f' 답은 ${val}$이다.', key='귀납적 정의는 규칙이 보일 때까지 차례로 대입한다.', app='항 번호와 값을 두 줄로 나란히 적는다.')


@tpl(G, A3, '수학적 귀납법', 5, '귀납적 정의와 역추적', sa=True, w=1.5)
def recurback(g):
    f = g.choice([0, 1]); k = g.randint(1, 6); m = g.randint(4, 6); T_ = g.randint(1, 12)
    if f == 0: st = lambda x: x // 2 if x % 2 == 0 else x + 2 * k - 1; t = f'a_{{n+1}}=\\begin{{cases}}\\dfrac12a_n&(a_n\\text{{이 짝수}})\\\\a_n+{2*k-1}&(a_n\\text{{이 홀수}})\\end{{cases}}'
    else: c = 3 * g.randint(1, 3); st = lambda x: x // 3 if x % 3 == 0 else x + k; t = f'a_{{n+1}}=\\begin{{cases}}\\dfrac13a_n&(a_n\\text{{이 3의 배수}})\\\\a_n+{k}&(a_n\\text{{이 3의 배수가 아님}})\\end{{cases}}'
    if f == 1 and k % 3 == 0: raise Reject
    sols = []
    for a in range(1, 3000):
        x = a
        for _ in range(m - 1): x = st(x)
        if x == T_: sols.append(a)
    if not 2 <= len(sols) <= 9 or max(sols) > 1500 or sum(sols) > 999: raise Reject
    h = g.choice([0, 1]); val = sum(sols) if h == 0 else max(sols) + min(sols)
    return dict(v=f'{f}{h}', q=f'첫째항이 자연수인 수열 $\\{{a_n\\}}$이 모든 자연수 $n$에 대하여 ${t}$을 만족시킨다. $a_{m}={T_}$이 되도록 하는 ' + ('모든 $a_1$의 값의 합은?' if h == 0 else '$a_1$의 최댓값과 최솟값의 합은?'), val=val, wrong=[(max(sols), '계속 배로 거슬러 올라간 한 가지 경우만 구했다.', '경우 누락'), (len(sols), '$a_1$의 개수를 답했다.', '발문 오독'), (val - min(sols) if val != min(sols) else val + 1, '가장 작은 경우를 빠뜨렸다.', '경우 누락'), (val + T_, f'$a_{m}$의 값까지 더했다.', '발문 오독')], sol=f'$a_{m}={T_}$에서 거꾸로 올라가며 각 단계마다 두 경우를 나누고, 조건(배수 여부)에 어긋나는 값은 버린다. 남는 $a_1$은 ' + ', '.join(f'${x}$' for x in sols) + f'이므로 답은 ${val}$이다.', key='앞항을 구할 때는 두 경우를 모두 확인하고 조건에 맞는지 되짚는다.', app='나뭇가지 그림을 그려 거슬러 올라간다.')


@tpl(G, A3, '등차수열과 등비수열', 4, '등차수열과 절댓값의 합', sa=True)
def absarith(g):
    d = g.choice([2, 3, 4, 5]); m = g.randint(3, 7); e = g.randint(1, d - 1) if g.random() < .6 else 0; a = -(m - 1) * d + e if e else -(m - 1) * d; n = m + g.randint(3, 8); u = lambda k: a + (k - 1) * d
    val = sum(abs(u(k)) for k in range(1, n + 1)); f = g.choice([0, 1]); s1 = sum(u(k) for k in range(1, n + 1))
    if f == 0: t = f'첫째항이 ${a}$이고 공차가 ${d}$인 등차수열 $\\{{a_n\\}}$에 대하여 $\\displaystyle\\sum_{{k=1}}^{{{n}}}|a_k|$의 값은?'; ans = val; w = [(abs(s1), '부호를 무시하고 그냥 더한 뒤 절댓값을 취했다.', '절댓값 처리'), (sum(u(k) for k in range(1, n + 1) if u(k) > 0), '양수인 항만 더했다.', '항 누락'), (val - 2 * abs(u(1)), '첫째항의 부호를 바꾸지 않았다.', '절댓값 처리')]
    else: ans = (val + s1) // 2; t = f'첫째항이 ${a}$이고 공차가 ${d}$인 등차수열 $\\{{a_n\\}}$에 대하여 $\\displaystyle\\sum_{{k=1}}^{{{n}}}(|a_k|+a_k)$의 값은?'; ans = val + s1; w = [(ans // 2, '양수인 항이 두 배가 되는 것을 놓쳤다.', '절댓값 처리'), (val, '절댓값의 합만 구했다.', '항 누락'), (s1, '절댓값이 없는 합만 구했다.', '항 누락')]
    neg = [k for k in range(1, n + 1) if u(k) < 0]
    return dict(v=f, lv=3 + f, q=t, val=ans, lo=-99, wrong=w, sol=f'$a_n={P([d, a-d], "n")}$이므로 제{neg[-1]}항까지 음수이다. ' + (f'음수인 항은 부호를 바꾸어 더하면 ${ans}$이다.' if f == 0 else f'음수인 항에서는 $|a_k|+a_k=0$, 양수인 항에서는 $2a_k$이므로 답은 ${ans}$이다.'), key='항의 부호가 바뀌는 자리를 찾아 두 부분으로 나눈다.', app='일반항이 0이 되는 $n$을 먼저 구한다.')
