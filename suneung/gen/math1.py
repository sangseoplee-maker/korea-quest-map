"""고1 공통수학1·2"""
from mathlib import *
from itertools import permutations, product, combinations
A1, A2, A3, A4 = '다항식', '방정식과 부등식', '경우의 수', '행렬'
B1, B2, B3 = '도형의 방정식', '집합과 명제', '함수와 그래프'


@tpl('1', A1, '다항식의 연산', 1, '전개식의 계수')
def polycoef(g):
    a, b, c, d, e = nz(g, -4, 4), nz(g, -5, 5), nz(g, -5, 5), nz(g, -4, 4), nz(g, -5, 5)
    p, q = [a, b, c], [d, e]; r = mul(p, q)
    k = g.choice([1, 2]); v = r[k]
    nm = {1: 'x^2', 2: 'x'}[k]
    one = [a * e, b * d] if k == 1 else [b * e, c * d]
    return dict(v=k, q=f'다항식 $({P(p)})({P(q)})$의 전개식에서 ${nm}$의 계수는?', val=v,
                wrong=[(one[0], '곱해서 해당 차수가 되는 항 가운데 한 쌍만 계산했다.', '항 누락'), (one[1], '두 쌍 가운데 뒤쪽 한 쌍만 계산했다.', '항 누락'),
                       (one[0] - one[1], '두 곱을 더해야 하는데 뺐다.', '부호'), (-v, '마지막 부호가 뒤집혔다.', '부호')], lo=-99,
                sol=f'${nm}$항이 나오는 곱은 두 쌍이다. 계수는 ${one[0]}+({one[1]})={v}$이다.', key='전개식에서 필요한 차수의 항만 골라 더한다.',
                app='전부 전개하지 말고 곱해서 원하는 차수가 되는 짝을 찾는다.')


@tpl('1', A1, '다항식의 연산', 2, '곱셈 공식의 변형', sa=True)
def mulform(g):
    s, p = nz(g, 2, 8), nz(g, -7, 7); k = g.choice([2, 3, 4])
    if s * s - 4 * p <= 0: raise Reject
    if k == 2: v, t, f = s * s - 2 * p, 'x^2+y^2', f'({s})^2-2\\times({p})'
    elif k == 3: v, t, f = s**3 - 3 * p * s, 'x^3+y^3', f'({s})^3-3\\times({p})\\times{s}'
    else: v, t, f = (s * s - 2 * p)**2 - 2 * p * p, 'x^4+y^4', f'({s*s-2*p})^2-2\\times({p})^2'
    d = (s * s - 4 * p)**.5; x, y = (s + d) / 2, (s - d) / 2
    must(close(x**k + y**k, v))
    return dict(v=k, lv=2 if k < 4 else 3, q=f'$x+y={s},\\; xy={p}$일 때, ${t}$의 값은?', val=v,
                wrong=[(s**k, '지수를 각각에 나누어 붙일 수 없다. $(x+y)^n$과 $x^n+y^n$은 다르다.', '공식 혼동'), (s * s + 2 * p if k == 2 else s**3 + 3 * p * s if k == 3 else (s * s - 2 * p)**2 + 2 * p * p, '빼야 할 항을 더했다.', '부호'),
                       (s * s - p if k == 2 else s**3 - p * s if k == 3 else (s * s - 2 * p)**2, '공식에서 계수를 빠뜨렸다.', '공식 혼동')],
                sol=f'곱셈 공식을 변형하면 ${t}={f}={v}$이다.', key='합과 곱을 알면 거듭제곱의 합을 구할 수 있다.', app='$x+y$와 $xy$만으로 나타내는 변형식을 먼저 쓴다.')


@tpl('1', A1, '항등식과 나머지정리', 2, '항등식의 미정계수', sa=True)
def identity(g):
    a, b, c = nz(g, 1, 6), nz(g, -6, 6), nz(g, -6, 6); h = nz(g, 1, 3)
    p = add(add([a, -2 * a * h, a * h * h], [b, -b * h]), [c]); v = a * a + b * b + c * c
    x = 7; must(ev(p, x) == a * (x - h)**2 + b * (x - h) + c)
    f = g.choice([0, 1])
    val, t = (a + b + c, 'a+b+c') if f == 0 else (a * a + b * b + c * c, 'a^2+b^2+c^2')
    return dict(v=f, q=f'모든 실수 $x$에 대하여 등식 ${P(p)}=a(x-{h})^2+b(x-{h})+c$가 성립할 때, 상수 $a, b, c$에 대하여 ${t}$의 값은?', val=val, lo=-99,
                wrong=[(sum(p), '좌변의 계수를 그대로 더했다. 우변은 $x$가 아니라 $x-%d$로 정리한 식이다.' % h, '식 해석'), (a + c if f == 0 else a * a + c * c, '일차항의 계수 $b$를 빼먹었다.', '항 누락'),
                       (a - b + c if f == 0 else (a + b + c)**2, '$b$의 부호나 제곱의 합을 잘못 처리했다.', '부호')],
                sol=f'$x={h}$를 넣으면 $c={c}$. 이차항의 계수를 비교하면 $a={a}$. 일차항을 비교하면 $b-{2*h}a={p[1]}$에서 $b={b}$. 따라서 구하는 값은 ${val}$이다.',
                key='항등식은 모든 $x$에서 성립하므로 계수를 비교하거나 값을 대입한다.', app=f'$x={h}$를 대입해 $c$부터 구하면 빠르다.')


@tpl('1', A1, '항등식과 나머지정리', 3, '나머지정리', sa=True)
def remainder(g):
    a, b = g.sample(range(-4, 5), 2); m, n = nz(g, -4, 5), nz(g, -9, 9)
    ra, rb = m * a + n, m * b + n; k = g.choice([x for x in range(-3, 8) if x not in (a, b)]); v = m * k + n
    fa = lambda r: f'x{co(-r, "")}' if r else 'x'
    return dict(q=f'다항식 $P(x)$를 ${fa(a)}$로 나누었을 때의 나머지가 ${ra}$, ${fa(b)}$로 나누었을 때의 나머지가 ${rb}$이다. $P(x)$를 $({fa(a)})({fa(b)})$로 나누었을 때의 나머지를 $R(x)$라 할 때, $R({k})$의 값은?', val=v, lo=-99,
                wrong=[(ra + rb, '두 나머지를 더한 값이다. 이차식으로 나눈 나머지는 일차식이므로 다시 구해야 한다.', '개념 혼동'), (ra * rb, '나머지끼리 곱할 수는 없다.', '개념 혼동'), (m + n, '$R(1)$의 값을 답했다.', '발문 오독'), (m * k - n, '상수항의 부호를 바꿔 썼다.', '부호')],
                sol=f'$R(x)=px+q$라 하면 $R({a})={ra}$, $R({b})={rb}$이다. 연립하면 $R(x)={P([m, n])}$이므로 $R({k})={v}$이다.',
                key='$x-a$로 나눈 나머지는 $P(a)$이다. 이차식으로 나눈 나머지는 일차 이하의 식이다.', app='나머지를 $px+q$로 놓고 두 값을 대입한다.')


@tpl('1', A1, '인수분해', 2, '인수정리와 미정계수', sa=True)
def factorthm(g):
    r, s, t = nz(g, -3, 3), nz(g, -4, 4), nz(g, -5, 5)
    p = mul(mul([1, -r], [1, -s]), [1, -t]); a, b = p[1], p[2]
    fa = lambda r: f'x{co(-r, "")}'
    if r == s or r == t: raise Reject
    k = g.choice([2, 4, 5]); v = ev(p, k)
    return dict(q=f'다항식 $P(x)=x^3{co(a, "x^2")}+kx{co(p[3], "")}$가 ${fa(r)}$를 인수로 가질 때, $P({k})$의 값은? (단, $k$는 상수이다.)', val=v, lo=-300,
                wrong=[(b, '상수 $k$의 값을 답했다. 발문은 $P(%d)$를 묻는다.' % k, '발문 오독'), (k**3 + a * k * k + p[3], '$k$가 들어 있는 항을 빼고 계산했다.', '항 누락'), (k**3 + a * k * k - b * k + p[3], '$k$의 부호를 반대로 구했다.', '부호')],
                sol=f'인수정리에서 $P({r})=0$이므로 $k={b}$이다. 따라서 $P(x)={P(p)}$이고 $P({k})={v}$이다.', key='$x-a$가 인수이면 $P(a)=0$이다.', app='인수 조건을 등식 하나로 바꾸어 $k$를 먼저 구한다.')


@tpl('1', A1, '인수분해', 2, '인수분해를 이용한 수의 계산', sa=True)
def bigfactor(g):
    n = g.randint(11, 48); a = g.randint(2, 5); f = g.choice([0, 1])
    if f == 0:
        e = f'\\dfrac{{{n}^3+{a**3}}}{{{n}^2-{a}\\times{n}+{a*a}}}'; v = n + a; s = f'$x={n}$이라 하면 분자는 $(x+{a})(x^2-{a}x+{a*a})$로 인수분해된다.'
        must(Fr(n**3 + a**3, n * n - a * n + a * a) == v)
    else:
        e = f'\\dfrac{{{n}^3-{a**3}}}{{{n}^2+{a}\\times{n}+{a*a}}}'; v = n - a; s = f'$x={n}$이라 하면 분자는 $(x-{a})(x^2+{a}x+{a*a})$로 인수분해된다.'
        must(Fr(n**3 - a**3, n * n + a * n + a * a) == v)
    return dict(v=f, q=f'${e}$의 값은?', val=v, wrong=[(n - a if f == 0 else n + a, '세제곱의 합과 차 공식에서 부호를 바꿔 썼다.', '부호'), (n, f'${a}$를 빠뜨렸다.', '항 누락'), (n + a * a if f == 0 else n - a * a, f'${a}$ 대신 ${a*a}$을 더하거나 뺐다.', '공식 혼동')],
                sol=s + f' 분모와 약분하면 ${v}$이다.', key='$a^3\\pm b^3=(a\\pm b)(a^2\\mp ab+b^2)$', app='큰 수를 문자로 바꾸어 인수분해한다.')


@tpl('1', A2, '복소수', 1, '복소수의 계산')
def cplx(g):
    a, b, c, d = nz(g, -5, 5), nz(g, -5, 5), nz(g, -5, 5), nz(g, -5, 5); f = g.choice([0, 1])
    z = lambda x, y: (F(x) if x else '') + co(y, 'i', x == 0) if y else F(x)
    if f == 0:
        re, im = a * c - b * d, a * d + b * c
        if im == 0 or re == 0: raise Reject
        return dict(v=0, q=f'$({z(a, b)})({z(c, d)})$의 값은? (단, $i=\\sqrt{{-1}}$)', val=M(z(re, im)),
                    wrong=[(M(z(a * c + b * d, im)), '$i^2=-1$을 $1$로 계산했다.', '개념 혼동'), (M(z(re, a * d - b * c)), '허수부분을 더해야 하는데 뺐다.', '부호'), (M(z(a * c, b * d)), '실수부분끼리, 허수부분끼리만 곱했다.', '항 누락'), (M(z(a * c + b * d, a * d - b * c)), '$i^2$의 부호와 허수부분을 모두 틀렸다.', '부호'), (M(z(-re, im)), '실수부분의 부호가 뒤집혔다.', '부호')],
                    sol=f'전개하면 ${a*c}+({a*d+b*c})i+({b*d})i^2$이고 $i^2=-1$이므로 ${z(re, im)}$이다.', key='$i^2=-1$로 바꾸어 실수부분과 허수부분을 정리한다.', app='문자식처럼 전개한 뒤 $i^2$만 바꾼다.')
    x, y = a, b
    n = c * c + d * d; X, Y = c * n // n, 0
    # (c+di)(x-yi 꼴) : (p+qi)/(c+di)=x+yi
    p, q = x * c - y * d, x * d + y * c
    return dict(v=1, lv=2, q=f'$\\dfrac{{{z(p, q)}}}{{{z(c, d)}}}=a+bi$일 때, 두 실수 $a, b$에 대하여 $a-b$의 값은? (단, $i=\\sqrt{{-1}}$)', val=x - y, lo=-99,
                wrong=[(x + y, '$a+b$를 계산했다.', '발문 오독'), (y - x, '빼는 순서를 바꿨다.', '부호'), (x, '실수부분만 답했다.', '발문 오독')],
                sol=f'분모의 켤레복소수 ${z(c, -d)}$를 분자와 분모에 곱하면 분모는 ${n}$이 되고 값은 ${z(x, y)}$이다. 따라서 $a-b={x-y}$이다.', key='분모의 켤레복소수를 곱해 분모를 실수로 만든다.', app='분모의 실수화를 먼저 한다.')


@tpl('1', A2, '복소수', 2, 'i의 거듭제곱', sa=True)
def ipow(g):
    n = g.randint(9, 45); 
    v = sum(1j**(k % 4) for k in range(1, n + 1)); re, im = round(v.real), round(v.imag)
    c = g.choice([2, 3, 5, 7])
    val = c * re - im + 10
    return dict(q=f'$i+i^2+i^3+\\cdots+i^{{{n}}}=a+bi$일 때, 두 실수 $a, b$에 대하여 ${c}a-b+10$의 값은? (단, $i=\\sqrt{{-1}}$)', val=val,
                wrong=[(c * re + im + 10, '$b$의 부호를 반대로 넣었다.', '부호'), (10, '네 개씩 묶고 남은 항을 세지 않았다.', '항 누락'), (c * im - re + 10, '$a$와 $b$를 바꿔 넣었다.', '식 해석'), (n % 4 + 10, '남은 항의 개수를 합으로 착각했다.', '개념 혼동')],
                sol=f'$i+i^2+i^3+i^4=0$이므로 네 개씩 묶으면 사라진다. ${n}=4\\times{n//4}+{n%4}$이므로 남은 항 {n%4}개를 더하면 $a={re}, b={im}$이다. 구하는 값은 ${val}$이다.',
                key='$i$의 거듭제곱은 4를 주기로 반복된다.', app='지수를 4로 나눈 나머지를 본다.')


@tpl('1', A2, '이차방정식', 2, '근과 계수의 관계', sa=True, w=1.4)
def vieta(g):
    s, p = nz(g, -7, 7), nz(g, -8, 8); f = g.choice([0, 1, 2, 3])
    if s * s - 4 * p == 0: raise Reject
    import cmath
    d = cmath.sqrt(s * s - 4 * p); al, be = (s + d) / 2, (s - d) / 2
    t, v, how, lv = [(r'\alpha^2+\beta^2', Fr(s * s - 2 * p), '(\\alpha+\\beta)^2-2\\alpha\\beta', 2), (r'\dfrac{1}{\alpha}+\dfrac{1}{\beta}', Fr(s, p), '\\dfrac{\\alpha+\\beta}{\\alpha\\beta}', 2),
                     (r'(\alpha-1)(\beta-1)', Fr(p - s + 1), '\\alpha\\beta-(\\alpha+\\beta)+1', 2), (r'\alpha^3+\beta^3', Fr(s**3 - 3 * p * s), '(\\alpha+\\beta)^3-3\\alpha\\beta(\\alpha+\\beta)', 3)][f]
    c = [al**2 + be**2, 1 / al + 1 / be, (al - 1) * (be - 1), al**3 + be**3][f]; must(abs(c - float(v)) < 1e-6)
    s2 = -s
    alt = [Fr(s * s + 2 * p), Fr(-s, p), Fr(p + s + 1), Fr(-s**3 + 3 * p * s)][f]
    alt2 = [Fr(s * s - p), Fr(p, s), Fr(p - s - 1), Fr(s**3 + 3 * p * s)][f]
    return dict(v=f, lv=lv, q=f'이차방정식 ${P([1, -s, p])}=0$의 두 근을 $\\alpha, \\beta$라 할 때, ${t}$의 값은?', val=v, lo=-999,
                wrong=[(alt, '두 근의 합이나 곱의 부호를 잘못 읽었다. $x^2+bx+c=0$에서 합은 $-b$, 곱은 $c$이다.', '부호'), (alt2, '변형식의 계수를 빠뜨렸다.', '공식 혼동'), (Fr(s + p), '두 근의 합과 곱을 더했다.', '개념 혼동')],
                sol=f'$\\alpha+\\beta={s}$, $\\alpha\\beta={p}$이다. ${t}={how}={F(v)}$이다.', key='두 근의 합은 $-\\frac{b}{a}$, 곱은 $\\frac{c}{a}$이다.', app='근을 직접 구하지 말고 합과 곱으로 식을 바꾼다.')


@tpl('1', A2, '이차방정식', 3, '판별식과 정수의 개수', sa=True)
def discr(g):
    a = g.randint(1, 5); k0 = g.randint(3, 40); f = g.choice([0, 1])
    # x²-2ax+k... 서로 다른 두 실근: a²-(k-c)>0
    c = g.randint(-9, 9); lim = a * a + c  # k<lim
    n = len([k for k in range(1, 200) if (2 * a)**2 - 4 * (k - c) > 0]) if f == 0 else len([k for k in range(1, 200) if (2 * a)**2 - 4 * (k - c) >= 0])
    if n < 3: raise Reject
    w = '서로 다른 두 실근' if f == 0 else '실근'
    return dict(v=f, q=f'이차방정식 $x^2-{2*a}x+k{co(-c, "")}=0$이 {w}을 갖도록 하는 자연수 $k$의 개수는?', val=n,
                wrong=[(n + 1 if f == 0 else n - 1, '등호가 들어가는지 잘못 판단했다. 중근도 실근인지 발문을 확인한다.', '경계 처리'), (4 * a * a + c - (f == 0), '판별식에서 $k$에 곱해진 4를 빠뜨렸다.', '공식 혼동'), *([(a * a - (f == 0), f'상수항에 붙은 ${-c}$를 빠뜨렸다.', '항 누락')] if c else [])],
                sol=f'$\\frac{{D}}{{4}}={a*a}-(k{co(-c, "")}){">" if f == 0 else "\\\\ge "}0$에서 $k{"<" if f == 0 else "\\\\le "}{lim}$이다. 자연수 $k$는 {n}개이다.', key='실근의 개수는 판별식의 부호로 정해진다.', app='$\\frac{D}{4}$를 $k$에 대한 부등식으로 바꾼다.')


@tpl('1', A2, '이차함수', 3, '제한된 범위의 최대·최소', sa=True, w=1.3)
def quadmax(g):
    a = g.choice([1, 1, 2, -1, -2]); p = nz(g, -2, 4); q = nz(g, -6, 9); l = p - g.randint(0, 3); r = p + g.randint(1, 4)
    if g.random() < .3: l, r = p + 1, p + g.randint(2, 4)
    c = [a, -2 * a * p, a * p * p + q]; vs = [ev(c, l), ev(c, r)] + ([q] if l <= p <= r else [])
    mx, mn = max(vs), min(vs); must(close(max(ev(c, l + (r - l) * i / 600) for i in range(601)), mx, 1e-3))
    f = g.choice([0, 1, 2]); val = [mx + mn, mx - mn, mx * mn][f]; t = ['합', '차', '곱'][f]
    if f == 1: t = '차'
    ends = [ev(c, l), ev(c, r)]
    return dict(v=f, q=f'${l}\\le x\\le {r}$에서 이차함수 $f(x)={P(c)}$의 최댓값과 최솟값의 {t}은?' if t != '차' else f'${l}\\le x\\le {r}$에서 이차함수 $f(x)={P(c)}$의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $M-m$의 값은?', val=val, lo=-200,
                wrong=[([sum(ends), abs(ends[0] - ends[1]), ends[0] * ends[1]][f], '양 끝값만 비교하고 꼭짓점을 확인하지 않았다.', '경우 누락'), (q, '꼭짓점의 함숫값만 답했다.', '발문 오독'), ([mx - mn, mx + mn, mx + mn][f], '구하라는 계산(합·차·곱)을 다르게 했다.', '발문 오독')],
                sol=f'$f(x)={co(a, "", True) if abs(a) != 1 else "-" if a < 0 else ""}(x{co(-p, "")})^2{co(q, "")}$이다. 꼭짓점의 $x$좌표 ${p}$는 구간에 {"들어 있다" if l <= p <= r else "들어 있지 않다"}. 함숫값을 비교하면 최댓값은 ${mx}$, 최솟값은 ${mn}$이므로 답은 ${val}$이다.',
                key='구간이 정해진 이차함수는 양 끝값과 꼭짓점(구간 안일 때)을 비교한다.', app='완전제곱식으로 고쳐 꼭짓점이 구간 안에 있는지 확인한다.')


@tpl('1', A2, '이차함수', 3, '이차함수의 그래프와 직선', sa=True)
def quadline(g):
    b, m = nz(g, -5, 6), nz(g, -4, 4); d = (b - m)
    if d % 2 or d == 0: raise Reject
    c = g.randint(1, 9); k = Fr(d * d, 4)  # x²+bx+c = mx+n 접함: (b-m)²=4(c-n)
    n = c - k
    pl = Plot(-d / 2 - 3, -d / 2 + 3, -1, 9, 260, 170); 
    x0 = Fr(-d, 2); y0 = ev([1, b, c], x0)
    f = g.choice([0, 1])
    val = n if f == 0 else x0 + y0
    return dict(v=f, q=f'이차함수 $y={P([1, b, c])}$의 그래프와 직선 $y={P([m, 0])}+k$가 한 점에서만 만난다.' + (' 상수 $k$의 값은?' if f == 0 else ' 이 점의 좌표를 $(p, q)$라 할 때, $p+q$의 값은? (단, $k$는 상수이다.)'), val=val, lo=-99,
                wrong=[(c + k, '판별식을 0으로 놓은 뒤 부호를 잘못 옮겼다.', '부호'), (c - d * d, '판별식에서 4로 나누는 과정을 빠뜨렸다.', '공식 혼동'), (n if f else x0, '구하라는 값이 아니라 다른 값을 답했다.', '발문 오독'), (y0, '접점의 $y$좌표만 답했다.', '발문 오독')],
                sol=f'두 식을 연립하면 ${P([1, d, c])}-k=0$이고 $D={d*d}-4({c}-k)=0$에서 $k={F(n)}$이다. 접점의 $x$좌표는 중근 ${F(x0)}$, $y$좌표는 ${F(y0)}$이다. 따라서 답은 ${F(val)}$이다.', key='포물선과 직선이 접하면 연립한 이차방정식이 중근을 갖는다.', app='두 식을 같게 놓고 $D=0$을 쓴다.')


@tpl('1', A2, '여러 가지 방정식', 3, '삼차방정식의 근', sa=True)
def cubiceq(g):
    r = nz(g, -3, 3); s, p = nz(g, -6, 6), nz(g, 1, 9)
    if s * s - 4 * p >= 0: raise Reject
    c = mul([1, -r], [1, -s, p]); f = g.choice([0, 1])
    al = s * s - 2 * p if f == 0 else p + s
    t = ['\\alpha^2+\\beta^2', '\\alpha\\beta+\\alpha+\\beta'][f]
    return dict(v=f, q=f'삼차방정식 ${P(c)}=0$의 두 허근을 $\\alpha, \\beta$라 할 때, ${t}$의 값은?', val=al, lo=-99,
                wrong=[(s * s + 2 * p if f == 0 else p - s, '합 또는 곱의 부호를 잘못 썼다.', '부호'), (al + r * r if f == 0 else al + r, f'실근 ${r}$까지 더했다. 허근 두 개만 써야 한다.', '조건 누락'), (c[1]**2 - 2 * c[2] if f == 0 else c[2] - c[1], '삼차방정식의 계수를 이차방정식처럼 바로 썼다.', '개념 혼동')],
                sol=f'$x={r}$을 대입하면 0이 되므로 조립제법으로 $(x{co(-r, "")})({P([1, -s, p])})=0$이다. 이차방정식의 두 근이 $\\alpha, \\beta$이므로 $\\alpha+\\beta={s}, \\alpha\\beta={p}$이고 답은 ${al}$이다.', key='정수근 하나를 찾아 이차식으로 낮춘다.', app='상수항의 약수를 차례로 대입한다.')


@tpl('1', A2, '여러 가지 방정식', 3, '연립이차방정식', sa=True)
def simul(g):
    x, y = nz(g, -5, 6), nz(g, -5, 6); s, q = x + y, x * x + y * y
    if x == y: raise Reject
    f = g.choice([0, 1]); val = x * y if f == 0 else abs(x - y)
    return dict(v=f, q=f'연립방정식 $\\begin{{cases}}x+y={s}\\\\x^2+y^2={q}\\end{{cases}}$의 해를 $x=\\alpha, y=\\beta$라 할 때, ' + ('$\\alpha\\beta$' if f == 0 else '$|\\alpha-\\beta|$') + '의 값은?', val=val, lo=-60,
                wrong=[(s * s - q, '$2xy$를 $xy$로 착각했다. 2로 나누어야 한다.', '계산 과정'), (-x * y, '부호를 반대로 썼다.', '부호'), ((x - y)**2, '제곱근을 구하지 않았다.', '계산 과정'), (q - s, '두 식을 그대로 뺐다.', '개념 혼동')],
                sol=f'$(x+y)^2=x^2+y^2+2xy$에서 ${s*s}={q}+2xy$이므로 $xy={x*y}$이다.' + ('' if f == 0 else f' $(x-y)^2={q}-2\\times({x*y})={(x-y)**2}$이므로 $|\\alpha-\\beta|={val}$이다.'), key='합과 제곱의 합에서 곱을 끌어낸다.', app='대입 대신 곱셈 공식을 쓰면 빠르다.')


@tpl('1', A2, '여러 가지 부등식', 2, '절댓값 부등식', sa=True)
def absineq(g):
    a, b = g.randint(1, 4), g.randint(-9, 9); c = g.randint(3, 15)
    s = [x for x in range(-60, 60) if abs(a * x + b) < c]; f = g.choice([0, 1])
    val = len(s) if f == 0 else sum(s)
    lo, hi = Fr(-c - b, a), Fr(c - b, a)
    if len(s) < 2: raise Reject
    le = len([x for x in range(-60, 60) if abs(a * x + b) <= c])
    return dict(v=f, q=f'부등식 $|{P([a, b])}|<{c}$를 만족시키는 모든 정수 $x$의 ' + ('개수는?' if f == 0 else '값의 합은?'), val=val, lo=-300,
                wrong=[(le if f == 0 else sum(x for x in range(-60, 60) if abs(a * x + b) <= c), '등호가 없는데 경계의 정수까지 넣었다.', '경계 처리'), (len([x for x in range(0, 60) if a * x + b < c]) if f == 0 else len(s), '음수인 $x$를 빠뜨리고 세었다.' if f == 0 else '합이 아니라 개수를 답했다.', '경우 누락'), (len(s) - 1 if f == 0 else -val, '범위 끝의 정수 하나를 빠뜨렸다.' if f == 0 else '합의 부호를 반대로 구했다.', '경계 처리')],
                sol=f'$-{c}<{P([a, b])}<{c}$에서 ${F(lo)}<x<{F(hi)}$이다. 정수는 ${s[0]}$부터 ${s[-1]}$까지 {len(s)}개이고' + (f' 답은 ${val}$이다.' if f == 0 else f' 그 합은 ${val}$이다.'), key='$|X|<c$는 $-c<X<c$이다.', app='절댓값을 풀어 양쪽 부등식으로 쓴다.')


@tpl('1', A2, '여러 가지 부등식', 3, '연립이차부등식', sa=True, w=1.3)
def quadineq(g):
    a, b = sorted(g.sample(range(-5, 9), 2)); c, d = sorted(g.sample(range(-6, 10), 2))
    ins = [x for x in range(-40, 40) if (x - a) * (x - b) <= 0 and (x - c) * (x - d) > 0]
    i1 = [x for x in range(-40, 40) if (x - a) * (x - b) <= 0]
    if len(ins) < 2 or len(ins) == len(i1): raise Reject
    f = g.choice([0, 1]); val = len(ins) if f == 0 else sum(ins)
    ge = [x for x in i1 if (x - c) * (x - d) >= 0]
    return dict(v=f, q=f'연립부등식 $\\begin{{cases}}{P([1, -a-b, a*b])}\\le 0\\\\{P([1, -c-d, c*d])}>0\\end{{cases}}$을 만족시키는 모든 정수 $x$의 ' + ('개수는?' if f == 0 else '값의 합은?'), val=val, lo=-200,
                wrong=[(len(ge) if f == 0 else sum(ge), '두 번째 부등식에는 등호가 없는데 경계를 넣었다.', '경계 처리'), (len(i1) if f == 0 else sum(i1), '첫 번째 부등식만 풀었다.', '조건 누락'), (len(i1) - len(ins) if f == 0 else sum(i1) - sum(ins), '두 번째 부등식의 방향을 반대로 풀었다.', '부등호 방향')],
                sol=f'첫째 부등식의 해는 ${a}\\le x\\le {b}$, 둘째 부등식의 해는 $x<{c}$ 또는 $x>{d}$이다. 공통 범위의 정수는 ' + ', '.join(f'${x}$' for x in ins) + f'이므로 답은 ${val}$이다.', key='이차부등식 두 개의 해를 수직선에서 겹친다.', app='각각 인수분해하고 부등호 방향에 따라 안쪽·바깥쪽을 정한다.')


@tpl('1', A2, '여러 가지 부등식', 4, '항상 성립하는 이차부등식', sa=True)
def alwaysineq(g):
    a, b = sorted(g.sample(range(-6, 13), 2))
    if (a + b) % 2 or b - a < 4: raise Reject
    # x²-2(k+h)x + ... : (k-m)² - (…)<0 로 a<k<b  ⇔ k²-(a+b)k+ab<0 → D/4 = k² - ((a+b)k - ab)
    s, p = a + b, a * b; n = b - a - 1; ks = [k for k in range(-50, 50) if all((x * x + 2 * k * x + s * k - p) > 0 for x in [i / 2 for i in range(-60, 61)])]
    must(len(ks) == n)
    f = g.choice([0, 1]); val = n if f == 0 else sum(ks)
    return dict(v=f, q=f'모든 실수 $x$에 대하여 이차부등식 $x^2+2kx{co(s, "k")}{co(-p, "")}>0$이 성립하도록 하는 정수 $k$의 ' + ('개수는?' if f == 0 else '값의 합은?'), val=val, lo=-300,
                wrong=[(n + 2 if f == 0 else val + a + b, '등호를 포함했다. $D=0$이면 0이 되는 $x$가 있다.', '경계 처리'), (b - a if f == 0 else val + b, '한쪽 경계만 뺐다.', '경계 처리'), (abs(s) if f == 0 else n, '범위의 합이나 개수를 바꿔 답했다.', '발문 오독')],
                sol=f'항상 양수이려면 $\\frac{{D}}{{4}}=k^2{co(-s, "k")}{co(p, "")}<0$이어야 한다. ${a}<k<{b}$이므로 정수 $k$는 {n}개이고 답은 ${val}$이다.', key='이차항의 계수가 양수이고 $D<0$이면 항상 양수이다.', app='“모든 실수에 대하여”를 판별식 조건으로 바꾼다.')


@tpl('1', A3, '합의 법칙과 곱의 법칙', 2, '경우의 수 세기', sa=True)
def dice(g):
    f = g.choice([0, 1, 2]); k = g.randint(3, 6)
    fs = [(f'눈의 수의 합이 ${k}$의 배수', lambda a, b: (a + b) % k == 0), (f'눈의 수의 곱이 ${k}$의 배수', lambda a, b: a * b % k == 0), (f'눈의 수의 차가 ${k-2}$ 이하', lambda a, b: abs(a - b) <= k - 2)]
    t, h = fs[f]; v = sum(h(a, b) for a in range(1, 7) for b in range(1, 7)); u = sum(h(a, b) for a in range(1, 7) for b in range(a, 7))
    return dict(v=f, q=f'서로 다른 두 개의 주사위를 동시에 던질 때, 나오는 {t}가 되는 경우의 수는?' if f < 2 else f'서로 다른 두 개의 주사위를 동시에 던질 때, 나오는 {t}인 경우의 수는?', val=v,
                wrong=[(u, '두 주사위를 구별하지 않고 세었다. $(1,2)$와 $(2,1)$은 다른 경우이다.', '중복 처리'), (36 - v, '여사건의 수를 답했다.', '발문 오독'), (2 * u, '같은 눈이 나온 경우까지 두 배로 세었다.', '중복 처리')],
                sol=f'두 눈을 순서쌍 $(a, b)$로 두고 $a=1$부터 $6$까지 차례로 세면 모두 {v}가지이다.', key='구별되는 두 주사위는 순서쌍으로 센다.', app='한 주사위의 눈을 고정하고 나머지를 센다.')


@tpl('1', A3, '순열', 3, '조건이 있는 순열', sa=True, w=1.3)
def permcond(g):
    m, w = g.randint(2, 4), g.randint(2, 3); n = m + w; f = g.choice([0, 1, 2])
    ppl = ['M%d' % i for i in range(m)] + ['W%d' % i for i in range(w)]
    if f == 0: t, h, v, s = f'여학생 {w}명이 모두 이웃하도록', (lambda p: max(p.index(x) for x in ppl[m:]) - min(p.index(x) for x in ppl[m:]) == w - 1), factorial(m + 1) * factorial(w), f'여학생 {w}명을 한 사람으로 묶으면 $({m}+1)!={factorial(m+1)}$가지, 묶음 안에서 ${w}!={factorial(w)}$가지이다.'
    elif f == 1:
        if m + 1 < w: raise Reject
        t, h, v, s = '여학생끼리 이웃하지 않도록', (lambda p: all(not (p[i][0] == 'W' == p[i + 1][0]) for i in range(n - 1))), factorial(m) * perm(m + 1, w), f'남학생을 먼저 세우면 ${m}!={factorial(m)}$가지, 사이와 양 끝 {m+1}곳 중 {w}곳에 여학생을 세우면 ${{}}_{{{m+1}}}\\mathrm{{P}}_{{{w}}}={perm(m+1, w)}$가지이다.'
    else: t, h, v, s = '양 끝에 남학생이 오도록', (lambda p: p[0][0] == p[-1][0] == 'M'), perm(m, 2) * factorial(n - 2), f'양 끝에 남학생을 세우는 방법이 ${{}}_{{{m}}}\\mathrm{{P}}_{{2}}={perm(m, 2)}$가지, 나머지 {n-2}명을 세우는 방법이 ${n-2}!={factorial(n-2)}$가지이다.'
    must(sum(h(p) for p in permutations(ppl)) == v)
    if v > 999 and g.random() < .5: raise Reject
    return dict(v=f, q=f'남학생 {m}명과 여학생 {w}명을 일렬로 세울 때, {t} 세우는 경우의 수는?', val=v,
                wrong=[(factorial(n), '조건을 쓰지 않고 전체를 일렬로 세운 수이다.', '조건 누락'), (factorial(m + 1) if f == 0 else factorial(m) * factorial(w) if f == 1 else factorial(n - 2), '묶음 안이나 정해진 자리에서 순서를 바꾸는 경우를 빠뜨렸다.', '경우 누락'), (factorial(n) - v, '여사건의 수를 답했다.', '발문 오독'), (v * 2, '이미 센 경우를 한 번 더 곱했다.', '중복 처리')],
                sol=s + f' 곱하면 ${v}$이다.', key='이웃하면 묶고, 이웃하지 않으면 사이에 끼운다.', app='조건이 까다로운 대상부터 자리를 정한다.')


@tpl('1', A3, '조합', 2, '적어도 하나를 뽑는 조합', sa=True)
def combcond(g):
    a, b = g.randint(3, 6), g.randint(2, 5); k = g.randint(2, 4); f = g.choice([0, 1])
    if b <= 1 or k > a: raise Reject
    if f == 0: v = comb(a + b, k) - comb(a, k); t = f'2학년 학생이 적어도 한 명 포함되도록'; s = f'전체 ${{}}_{{{a+b}}}\\mathrm{{C}}_{{{k}}}={comb(a+b, k)}$에서 1학년만 뽑는 ${{}}_{{{a}}}\\mathrm{{C}}_{{{k}}}={comb(a, k)}$을 뺀다.'
    else:
        if k < 2: raise Reject
        v = comb(a, k - 1) * b; t = '2학년 학생이 정확히 한 명 포함되도록'; s = f'2학년 한 명을 뽑는 {b}가지와 1학년 {k-1}명을 뽑는 ${{}}_{{{a}}}\\mathrm{{C}}_{{{k-1}}}={comb(a, k-1)}$가지를 곱한다.'
    c = sum((1 <= sum(x >= a for x in z)) if f == 0 else (sum(x >= a for x in z) == 1) for z in combinations(range(a + b), k)); must(c == v)
    return dict(v=f, q=f'1학년 학생 {a}명과 2학년 학생 {b}명 중에서 {k}명의 대표를 뽑을 때, {t} 뽑는 경우의 수는?', val=v,
                wrong=[(comb(a + b, k), '조건 없이 뽑는 경우의 수이다.', '조건 누락'), (b * comb(a + b - 1, k - 1), '먼저 한 명을 고정하고 나머지를 뽑으면 같은 경우를 여러 번 세게 된다.', '중복 처리'), (comb(a, k), '2학년 학생을 한 명도 뽑지 않는 경우의 수이다.', '발문 오독'), (v * factorial(k), '뽑기만 하는데 순서까지 곱했다.', '순열·조합 혼동')],
                sol=s + f' 답은 ${v}$이다.', key='“적어도 하나”는 전체에서 하나도 없는 경우를 뺀다.', app='여사건이 간단한지 먼저 살핀다.')


@tpl('1', A3, '순열', 3, '자연수 만들기', sa=True)
def digits(g):
    n = g.randint(5, 6); d = list(range(n)); f = g.choice([0, 1, 2])
    al = [p for p in permutations(d, 3) if p[0]]; h = [lambda x: x % 2 == 0, lambda x: x % 5 == 0, lambda x: x % 3 == 0][f]
    v = sum(h(100 * a + 10 * b + c) for a, b, c in al); t = ['짝수', '5의 배수', '3의 배수'][f]
    al0 = sum(h(100 * a + 10 * b + c) for a, b, c in permutations(d, 3))
    if f == 1 and n < 6: raise Reject
    s = ['일의 자리가 0인 경우와 0이 아닌 짝수인 경우로 나눈다.', '일의 자리가 0인 경우와 5인 경우로 나눈다.', '각 자리 수의 합이 3의 배수가 되는 세 수를 먼저 고르고, 0이 백의 자리에 오는 경우를 뺀다.'][f]
    return dict(v=f, lv=3 if f < 2 else 4, q=f'{n}개의 숫자 ' + ', '.join(f'${i}$' for i in d) + f'에서 서로 다른 세 개를 택하여 만들 수 있는 세 자리 자연수 중 {t}의 개수는?', val=v,
                wrong=[(al0, '백의 자리에 0이 오는 경우를 빼지 않았다.', '조건 누락'), (len(al), '세 자리 자연수 전체의 개수이다.', '조건 누락'), (len(al) - v, f'{t}가 아닌 수를 세었다.', '발문 오독'), (len(al) // 2, '절반이 해당한다고 짐작했다. 0 때문에 균등하지 않다.', '성급한 일반화')],
                sol=s + f' 경우를 나누어 세면 모두 ${v}$개이다.', key='맨 앞자리에는 0이 올 수 없다.', app='일의 자리에 0이 오는 경우와 아닌 경우를 나눈다.')


@tpl('1', A4, '행렬의 연산', 2, '행렬의 곱셈')
def matmul(g):
    A = [[g.randint(-3, 4) for _ in range(2)] for _ in range(2)]; B = [[g.randint(-3, 4) for _ in range(2)] for _ in range(2)]
    C = [[sum(A[i][k] * B[k][j] for k in range(2)) for j in range(2)] for i in range(2)]; D = [[sum(B[i][k] * A[k][j] for k in range(2)) for j in range(2)] for i in range(2)]
    m = lambda X: '\\begin{pmatrix}%s&%s\\\\%s&%s\\end{pmatrix}' % (X[0][0], X[0][1], X[1][0], X[1][1])
    f = g.choice([0, 1]); s = lambda X: sum(map(sum, X)) if f == 0 else X[0][1]
    t = '모든 성분의 합' if f == 0 else '$(1, 2)$ 성분'
    return dict(v=f, lv=1 + (f == 0), q=f'두 행렬 $A={m(A)}, B={m(B)}$에 대하여 행렬 $AB$의 {t}은?', val=s(C), lo=-99,
                wrong=[(s(D), '$BA$를 계산했다. 행렬의 곱셈은 순서를 바꾸면 달라진다.', '순서 혼동'), (s([[A[i][j] * B[i][j] for j in range(2)] for i in range(2)]), '같은 자리 성분끼리 곱했다.', '개념 혼동'), (s([[A[i][j] + B[i][j] for j in range(2)] for i in range(2)]), '곱이 아니라 합을 구했다.', '발문 오독'), (C[1][0], '행과 열의 번호를 바꿔 읽었다.', '순서 혼동')],
                sol=f'$AB={m(C)}$이므로 답은 ${s(C)}$이다.', key='$AB$의 $(i, j)$ 성분은 $A$의 $i$행과 $B$의 $j$열을 차례로 곱해 더한 값이다.', app='앞 행렬은 행, 뒤 행렬은 열로 읽는다.')


@tpl('1', A4, '행렬의 연산', 3, '행렬의 거듭제곱', sa=True)
def matpow(g):
    a = nz(g, 2, 7); n = g.randint(5, 20); f = g.choice([0, 1])
    m = lambda X: '\\begin{pmatrix}%s&%s\\\\%s&%s\\end{pmatrix}' % X
    if f == 0:
        X = [[1, a], [0, 1]]; val = a * n + 2; tx = m((1, a, 0, 1)); s = f'$A^2={m((1, 2*a, 0, 1))}$, $A^3={m((1, 3*a, 0, 1))}$이므로 $A^n={m((1, f"{a}n", 0, 1))}$으로 추측할 수 있다. 따라서 $A^{{{n}}}={m((1, a*n, 0, 1))}$이다.'; w = a**2 * n + 2
    else:
        n = g.randint(3, 8); X = [[-1, 0], [0, 2]]; val = (-1)**n + 2**n; tx = m((-1, 0, 0, 2)); s = f'대각선이 아닌 성분이 0이므로 $A^{{{n}}}$은 대각선 성분을 각각 거듭제곱한 행렬이다. $(-1)^{{{n}}}={(-1)**n}$, $2^{{{n}}}={2**n}$이다.'; w = 2**n - (-1)**n
    Y = [[1, 0], [0, 1]]
    for _ in range(n): Y = [[sum(Y[i][k] * X[k][j] for k in range(2)) for j in range(2)] for i in range(2)]
    must(sum(map(sum, Y)) == val)
    return dict(v=f, q=f'행렬 $A={tx}$에 대하여 행렬 $A^{{{n}}}$의 모든 성분의 합은?', val=val,
                wrong=[(n * sum(map(sum, X)), '$A$의 성분의 합에 지수를 곱했다.', '개념 혼동'), (a * n if f == 0 else 2**n, '일부 성분만 더했다.', '항 누락'), (val - 1, '대각선 성분 하나를 빠뜨렸다.', '항 누락')],
                sol=s + f' 모든 성분의 합은 ${val}$이다.', key='$A^2, A^3$을 구해 규칙을 찾는다.', app='거듭제곱을 끝까지 하지 말고 작은 지수에서 규칙을 확인한다.')


@tpl('1', B1, '평면좌표', 2, '내분점과 거리', sa=True)
def divpt(g):
    m, n = g.choice([(1, 2), (2, 1), (1, 3), (3, 1), (2, 3), (3, 2)]); s = m + n
    x1, y1 = g.randint(-5, 5), g.randint(-5, 5); x2, y2 = x1 + s * nz(g, -2, 2), y1 + s * nz(g, -2, 2)
    px, py = (m * x2 + n * x1) // s, (m * y2 + n * y1) // s; qx, qy = Fr(n * x2 + m * x1, s), Fr(n * y2 + m * y1, s); f = g.choice([0, 1])
    val = px + py if f == 0 else px * px + py * py
    return dict(v=f, q=f'좌표평면 위의 두 점 $\\mathrm{{A}}({x1}, {y1}), \\mathrm{{B}}({x2}, {y2})$에 대하여 선분 $\\mathrm{{AB}}$를 ${m}:{n}$으로 내분하는 점을 $\\mathrm{{P}}(a, b)$라 할 때, ' + ('$a+b$의 값은?' if f == 0 else '$a^2+b^2$의 값은?'), val=val, lo=-60,
                wrong=[(qx + qy if f == 0 else qx**2 + qy**2, f'비를 거꾸로 써서 ${n}:{m}$으로 내분했다.', '순서 혼동'), (Fr(x1 + x2 + y1 + y2, 2) if f == 0 else Fr((x1 + x2)**2 + (y1 + y2)**2, 4), '중점을 구했다.', '개념 혼동'), (px - py if f == 0 else (px + py)**2, '좌표를 더하지 않고 뺐다.' if f == 0 else '제곱의 합이 아니라 합의 제곱을 구했다.', '발문 오독')],
                sol=f'내분점의 $x$좌표는 $\\dfrac{{{m}\\times({x2})+{n}\\times({x1})}}{{{s}}}={px}$, $y$좌표는 $\\dfrac{{{m}\\times({y2})+{n}\\times({y1})}}{{{s}}}={py}$이다. 답은 ${val}$이다.', key='$m:n$ 내분점은 먼 쪽 비를 엇갈려 곱한다.', app='그림에 비를 적어 두면 거꾸로 쓰는 실수를 막는다.')


@tpl('1', B1, '직선의 방정식', 2, '평행·수직인 직선', sa=True)
def paraperp(g):
    a, b = nz(g, -4, 4), nz(g, 1, 4); x0, y0 = nz(g, -5, 6), nz(g, -5, 6); f = g.choice([0, 1]); m = Fr(-a, b)
    if gcd(a, b) > 1: raise Reject
    k = m if f == 0 else -1 / m; c = y0 - k * x0
    ks = 1 / m
    return dict(v=f, q=f'점 $({x0}, {y0})$을 지나고 직선 ${P([a, 0])}{co(b, "y")}+{g.randint(1, 9)}=0$에 {"평행한" if f == 0 else "수직인"} 직선의 $y$절편은?', val=c, lo=-99,
                wrong=[(y0 + k * x0, '점을 대입할 때 부호를 잘못 옮겼다.', '부호'), (y0 - (-1 / m if f == 0 else m) * x0, '평행 조건과 수직 조건을 바꿔 썼다.', '개념 혼동'), (y0 - (-m if f == 0 else ks) * x0, '기울기의 부호를 틀렸다.', '부호'), (y0, '점의 $y$좌표를 답했다.', '발문 오독')],
                sol=f'주어진 직선의 기울기는 ${F(m)}$이므로 구하는 직선의 기울기는 ${F(k)}$이다. $y={F(k)}(x{co(-x0, "")}){co(y0, "")}$에서 $y$절편은 ${F(c)}$이다.', key='평행하면 기울기가 같고, 수직이면 기울기의 곱이 $-1$이다.', app='$y=mx+n$ 꼴로 고쳐 기울기를 읽는다.')


@tpl('1', B1, '직선의 방정식', 3, '점과 직선 사이의 거리', sa=True)
def ptline(g):
    a, b, h = g.choice([(3, 4, 5), (4, 3, 5), (5, 12, 13), (3, -4, 5), (4, -3, 5), (8, 15, 17), (12, -5, 13)]); x, y = g.randint(-4, 6), g.randint(-4, 6); d = g.randint(1, 5)
    k1 = d * h - a * x - b * y; k2 = -d * h - a * x - b * y; f = g.choice([0, 1])
    if f == 0:
        k = max(k1, k2); val = k
        if k <= 0: raise Reject
        return dict(v=0, q=f'점 $({x}, {y})$와 직선 ${P([a, 0])}{co(b, "y")}+k=0$ 사이의 거리가 ${d}$일 때, 양수 $k$의 값은?', val=val,
                    wrong=[(d - a * x - b * y, f'분모 $\\sqrt{{a^2+b^2}}={h}$를 곱하지 않았다.', '공식 혼동'), (abs(k2), '절댓값을 풀 때 나온 다른 해의 부호를 바꿔 답했다.', '경우 누락'), (d * h, '점의 좌표를 대입한 값을 빼지 않았다.', '항 누락'), (d * h + a * x + b * y, '이항할 때 부호를 바꾸지 않았다.', '부호')],
                    sol=f'$\\dfrac{{|{a*x+b*y}+k|}}{{{h}}}={d}$에서 $|k{co(a*x+b*y, "") if a*x+b*y else ""}|={d*h}$이다. 양수인 값은 $k={k}$이다.', key='거리 공식의 분자는 절댓값이다.', app='절댓값을 풀어 두 값을 구하고 조건에 맞는 것을 고른다.')
    must(k1 != k2)
    return dict(v=1, q=f'점 $({x}, {y})$와 직선 ${P([a, 0])}{co(b, "y")}+k=0$ 사이의 거리가 ${d}$가 되도록 하는 모든 실수 $k$의 값의 합은?', val=k1 + k2, lo=-200,
                wrong=[(k1, '두 값 중 하나만 구했다.', '경우 누락'), (0, '두 값이 부호만 다르다고 생각했다.', '성급한 일반화'), (2 * (a * x + b * y), '부호를 반대로 옮겼다.', '부호'), (-(a * x + b * y), '한 번만 더했다.', '계산 과정')],
                sol=f'$|{a*x+b*y}+k|={d*h}$이므로 $k={k1}$ 또는 $k={k2}$이다. 합은 ${k1+k2}$이다.', key='거리 공식의 분자는 절댓값이다.', app='절댓값을 풀어 두 값을 모두 구한다.')


@tpl('1', B1, '원의 방정식', 3, '원과 직선이 만나 생기는 현', sa=True, w=1.2)
def chord(g):
    a, b, h = g.choice([(3, 4, 5), (4, 3, 5), (3, -4, 5), (1, 1, 0), (1, -1, 0)]); p, q = g.randint(-4, 5), g.randint(-4, 5)
    if h:
        d, half, r = g.choice([(3, 4, 5), (4, 3, 5), (5, 12, 13), (6, 8, 10), (8, 6, 10), (12, 5, 13)]); c = d * h - a * p - b * q; dist = f'\\dfrac{{|{a*p+b*q}{co(c, "")}|}}{{{h}}}={d}'; r2 = r * r
    else:
        e = g.randint(1, 4); half = g.randint(1, 6); r2 = 2 * e * e + half * half; c = 2 * e - a * p - b * q; dist = f'\\dfrac{{|{2*e}|}}{{\\sqrt2}}={R(2, e)}'; d = None
    if c == 0: raise Reject
    v = 2 * half; f = g.choice([0, 1]); area = half * (d if d else 0)
    c1 = lambda t, z: f'({z}{co(-t, "")})^2' if t else f'{z}^2'
    return dict(q=f'직선 ${P([a, 0])}{co(b, "y")}{co(c, "")}=0$이 원 ${c1(p, "x")}+{c1(q, "y")}={r2}$와 만나는 두 점을 $\\mathrm{{A}}, \\mathrm{{B}}$라 할 때, 선분 $\\mathrm{{AB}}$의 길이는?', val=v,
                wrong=[(half, '현의 절반만 구했다. 두 배를 해야 한다.', '발문 오독'), (2 * (d or 0) if d else 2 * isqrt(r2), '원의 중심과 직선 사이의 거리를 현의 길이로 착각했다.', '개념 혼동'), (r2 - (d * d if d else 0), '피타고라스 정리에서 제곱근을 구하지 않았다.', '계산 과정'), (2 * isqrt(r2), '지름을 답했다.', '개념 혼동')],
                sol=f'원의 중심 $({p}, {q})$에서 직선까지의 거리는 ${dist}$이다. 현의 절반은 $\\sqrt{{{r2}-{d*d if d else 2*e*e}}}={half}$이므로 $\\overline{{\\mathrm{{AB}}}}={v}$이다.', key='중심에서 현에 내린 수선은 현을 이등분한다.', app='중심과 직선 사이의 거리, 반지름으로 직각삼각형을 만든다.')


@tpl('1', B1, '원의 방정식', 3, '원 위의 점과 거리의 최대·최소', sa=True)
def circmax(g):
    (dx, dy, D) = g.choice([(3, 4, 5), (6, 8, 10), (5, 12, 13), (8, 6, 10), (4, 3, 5), (8, 15, 17)]); p, q = g.randint(-3, 3), g.randint(-3, 3); r = g.randint(1, D - 1)
    x, y = p + dx * g.choice([1, -1]), q + dy * g.choice([1, -1]); f = g.choice([0, 1]); val = (D + r) if f == 0 else (D * D - r * r)
    gen = [1, -2 * p, -2 * q, p * p + q * q - r * r]
    e = 'x^2+y^2' + co(gen[1], 'x') + co(gen[2], 'y') + co(gen[3], '')
    return dict(v=f, q=f'점 $\\mathrm{{A}}({x}, {y})$와 원 ${e}=0$ 위의 점 $\\mathrm{{P}}$에 대하여 선분 $\\mathrm{{AP}}$의 길이의 ' + ('최댓값은?' if f == 0 else '최댓값을 $M$, 최솟값을 $m$이라 할 때, $Mm$의 값은?'), val=val,
                wrong=[(D - r if f == 0 else 2 * D, '최솟값을 구했다.' if f == 0 else '최댓값과 최솟값의 곱이 아니라 합을 구했다.', '발문 오독'), (D, '점과 원의 중심 사이의 거리만 구했다.', '항 누락'), (D + r * r if f == 0 else D * D, '반지름 대신 반지름의 제곱을 더했다.' if f == 0 else '반지름을 빠뜨렸다.', '식 해석'), *([(D * D + r * r, '합과 차의 곱을 전개할 때 부호를 바꿔 썼다.', '공식 혼동')] if f else [])],
                sol=f'원은 중심이 $({p}, {q})$, 반지름이 ${r}$이다. 중심과 점 $\\mathrm{{A}}$ 사이의 거리는 ${D}$이므로 최댓값은 ${D}+{r}={D+r}$, 최솟값은 ${D}-{r}={D-r}$이다. 답은 ${val}$이다.', key='점과 원 위의 점 사이의 거리는 중심까지의 거리에 반지름을 더하거나 뺀다.', app='일반형을 표준형으로 고쳐 중심과 반지름을 읽는다.')


@tpl('1', B1, '원의 방정식', 4, '원의 접선', sa=True)
def tangc(g):
    a, b, r2 = g.choice([(3, 4, 25), (4, 3, 25), (3, -4, 25), (1, 2, 5), (2, 1, 5), (1, 3, 10), (3, 1, 10), (2, 3, 13), (3, 2, 13), (5, 12, 169), (1, -2, 5), (2, -3, 13)]); f = g.choice([0, 1])
    # 접선 ax+by=r2: 절편 r2/a, r2/b
    A = abs(Fr(r2 * r2, 2 * a * b))
    val = A if f == 0 else Fr(r2, a) + Fr(r2, b)
    return dict(v=f, q=f'원 $x^2+y^2={r2}$ 위의 점 $({a}, {b})$에서의 접선이 $x$축, $y$축과 만나는 점을 각각 $\\mathrm{{P}}, \\mathrm{{Q}}$라 하자. ' + ('삼각형 $\\mathrm{OPQ}$의 넓이는? (단, $\\mathrm{O}$는 원점이다.)' if f == 0 else '점 $\\mathrm{P}$의 $x$좌표와 점 $\\mathrm{Q}$의 $y$좌표의 합은?'), val=val, lo=-99,
                wrong=[(2 * A if f == 0 else Fr(r2, a) - Fr(r2, b), '넓이에 $\\frac12$을 곱하지 않았거나 부호를 바꿨다.', '계산 과정'), (Fr(r2, 2), '접점과 반지름만으로 넓이를 구했다.', '개념 혼동'), (abs(Fr(a * b, 2)) if f == 0 else Fr(a + b), '접점의 좌표를 그대로 썼다.', '개념 혼동')],
                sol=f'접선의 방정식은 ${P([a, 0])}{co(b, "y")}={r2}$이다. $x$절편은 ${F(Fr(r2, a))}$, $y$절편은 ${F(Fr(r2, b))}$이므로 답은 ${F(val)}$이다.', key='원 $x^2+y^2=r^2$ 위의 점 $(x_1, y_1)$에서의 접선은 $x_1x+y_1y=r^2$이다.', app='접선의 식을 세우고 절편을 구한다.')


@tpl('1', B1, '도형의 이동', 2, '평행이동과 대칭이동', sa=True)
def move(g):
    p, q, r = nz(g, -5, 5), nz(g, -5, 5), g.randint(2, 6); a, b = nz(g, -4, 4), nz(g, -4, 4); f = g.choice([0, 1, 2]); X, Y = p + a, q + b
    nm = ['$x$축', '$y$축', '직선 $y=x$'][f]; u, v = [(X, -Y), (-X, Y), (Y, X)][f]; u2, v2 = [(-X, Y), (X, -Y), (-Y, -X)][f]
    h = g.choice([2, 3]); val = h * u + v
    c1 = lambda t, z: f'({z}{co(-t, "")})^2' if t else f'{z}^2'
    return dict(v=f, q=f'원 ${c1(p, "x")}+{c1(q, "y")}={r*r}$를 $x$축의 방향으로 ${a}$만큼, $y$축의 방향으로 ${b}$만큼 평행이동한 후 {nm}에 대하여 대칭이동한 원의 중심의 좌표를 $(m, n)$이라 할 때, ${h}m+n$의 값은?', val=val, lo=-99,
                wrong=[(h * u2 + v2, '대칭이동할 때 부호를 바꿀 좌표를 잘못 골랐다.', '개념 혼동'), (h * X + Y, '대칭이동을 하지 않았다.', '조건 누락'), (h * (p - a) + (q - b), '평행이동의 방향을 반대로 했다.', '부호')],
                sol=f'중심 $({p}, {q})$를 평행이동하면 $({X}, {Y})$이고, {nm}에 대하여 대칭이동하면 $({u}, {v})$이다. 따라서 ${h}m+n={val}$이다.', key='도형의 이동은 중심이나 꼭짓점의 이동으로 바꾸어 본다.', app='원은 중심만 옮기면 된다. 반지름은 변하지 않는다.')


@tpl('1', B1, '도형의 이동', 4, '대칭이동과 최단 거리', sa=True)
def shortest(g):
    (dx, sy, D) = g.choice([(3, 4, 5), (4, 3, 5), (6, 8, 10), (8, 6, 10), (5, 12, 13), (12, 5, 13), (8, 15, 17), (9, 12, 15)]); y1 = g.randint(1, sy - 1); y2 = sy - y1; x1 = g.randint(-4, 4); x2 = x1 + dx
    if y1 == y2: raise Reject
    ax = g.choice([0, 1])
    A, B = ((x1, y1), (x2, y2)) if ax == 0 else ((y1, x1), (y2, x2)); n = '$x$축' if ax == 0 else '$y$축'
    must(close(min(((x1 - t / 200)**2 + y1**2)**.5 + ((x2 - t / 200)**2 + y2**2)**.5 for t in range(-4000, 4000, 8)), D, 1e-2))
    return dict(v=ax, q=f'좌표평면 위의 두 점 $\\mathrm{{A}}{A}, \\mathrm{{B}}{B}$와 {n} 위를 움직이는 점 $\\mathrm{{P}}$에 대하여 $\\overline{{\\mathrm{{AP}}}}+\\overline{{\\mathrm{{BP}}}}$의 최솟값은?', val=D,
                wrong=[(y1 + y2 + dx, '좌표축을 따라 꺾어 간 거리를 더했다.', '개념 혼동'), (dx + abs(y1 - y2), '두 점 사이의 가로와 세로 길이를 더했다.', '개념 혼동'), (D * D, '제곱근을 구하지 않았다.', '계산 과정'), (dx, '한 방향의 차이만 썼다.', '항 누락')],
                sol=f'점 $\\mathrm{{A}}$를 {n}에 대하여 대칭이동한 점을 $\\mathrm{{A}}^{{\\prime}}$이라 하면 $\\overline{{\\mathrm{{AP}}}}=\\overline{{\\mathrm{{A}}^{{\\prime}}\\mathrm{{P}}}}$이다. 최솟값은 선분 $\\mathrm{{A}}^{{\\prime}}\\mathrm{{B}}$의 길이 $\\sqrt{{{dx}^2+{sy}^2}}={D}$이다.', key='꺾인 경로의 길이는 대칭이동하면 직선 거리로 바뀐다.', app='한 점을 축에 대하여 대칭이동한다.')


@tpl('1', B2, '집합', 2, '부분집합의 개수', sa=True)
def subset(g):
    n, a, b = g.randint(5, 8), g.randint(1, 2), g.randint(0, 2); f = g.choice([0, 1]); U = list(range(1, n + 1))
    if a + b >= n: raise Reject
    A = U[:a + 1] if f else U[:a]
    if f == 0:
        v = 2**(n - a - b); c = f'$\\{{{", ".join(map(str, U[:a]))}\\}}\\subset X$' + (f'이고 ${", ".join(map(str, U[-b:]))}$은(는) $X$의 원소가 아닌' if b else '인')
        s = f'반드시 들어가는 {a}개와 들어가지 않는 {b}개를 빼면 {n-a-b}개의 원소를 자유롭게 정한다. $2^{{{n-a-b}}}={v}$'
    else:
        v = 2**n - 2**(n - a - 1); c = f'$\\{{{", ".join(map(str, A))}\\}}\\cap X\\ne\\varnothing$인'; s = f'전체 $2^{{{n}}}$에서 $\\{{{", ".join(map(str, A))}\\}}$의 원소가 하나도 없는 부분집합 $2^{{{n-a-1}}}$개를 뺀다. $2^{{{n}}}-2^{{{n-a-1}}}={v}$'
    return dict(v=f, lv=2 + f, q=f'집합 $U=\\{{x\\mid x$는 ${n}$ 이하의 자연수$\\}}$의 부분집합 $X$ 중 {c} 집합의 개수는?', val=v,
                wrong=[(2**n, '조건 없이 부분집합을 모두 세었다.', '조건 누락'), (2**(n - a) if f == 0 and b else 2**(n - a - 1), '조건 하나를 빼고 세었거나 여사건을 답했다.', '조건 누락'), (v - 1, '공집합이나 자기 자신을 빼야 한다고 생각했다.', '경계 처리'), (v * 2, '이미 정해진 원소를 자유롭게 두었다.', '조건 누락')],
                sol=s + '이다.', key='원소마다 “들어간다, 안 들어간다” 두 가지이다.', app='들어가야 하는 원소와 빠져야 하는 원소를 먼저 정한다.')


@tpl('1', B2, '집합', 3, '유한집합의 원소의 개수', sa=True)
def setcount(g):
    N = g.randint(30, 60); a, b = g.randint(14, N - 6), g.randint(12, N - 8); f = g.choice([0, 1]); lo, hi = max(0, a + b - N), min(a, b); act = g.choice([('수학 동아리', '과학 동아리'), ('축구', '농구'), ('A 영화', 'B 영화'), ('도서관', '체육관')])
    if lo == 0: raise Reject
    vb = g.choice(['를 좋아하는', '를 이용한']) if act[0] in ('축구',) else {'수학 동아리': '에 가입한', 'A 영화': '를 관람한', '도서관': '을 이용한', '축구': '를 좋아하는'}[act[0]]
    if f == 0: val = lo + hi; t = f'두 가지에 모두 해당하는 학생 수의 최댓값과 최솟값의 합은?'; s = f'최댓값은 작은 쪽 ${hi}$, 최솟값은 ${a}+{b}-{N}={lo}$이다. 합은 ${val}$이다.'; w = [(hi, '최댓값만 구했다.', '발문 오독'), (lo, '최솟값만 구했다.', '발문 오독'), (hi - lo, '합이 아니라 차를 구했다.', '발문 오독'), (hi, '', '')]
    else:
        k = g.randint(lo + 1, hi - 1); z = N - (a + b - k); val = z; t = f'두 가지에 모두 해당하는 학생이 {k}명일 때, 어느 것에도 해당하지 않는 학생 수는?'; s = f'하나 이상 해당하는 학생은 ${a}+{b}-{k}={a+b-k}$명이므로 답은 ${N}-{a+b-k}={z}$이다.'; w = [(a + b - k, '하나 이상 해당하는 학생 수를 답했다.', '발문 오독'), (abs(N - a - b), '겹치는 학생을 두 번 센 것을 빼지 않았다.', '중복 처리'), (a + b - 2 * k, '하나에만 해당하는 학생 수를 구했다.', '발문 오독')]
    v2 = vb
    return dict(v=f, lv=3 if f == 0 else 2, q=f'어느 학급 학생 {N}명을 대상으로 조사하였더니 {act[0]}{vb} 학생이 {a}명, {act[1]}{"를" if act[1] in ("농구","과학 동아리","B 영화") and vb[0] in "를" else "을" if vb[0] in "을" else "에" if vb[0]=="에" else "를"}{vb[1:]} 학생이 {b}명이었다. {t}', val=val, wrong=[x for x in w if x[1]], sol=s,
                key='$n(A\\cup B)=n(A)+n(B)-n(A\\cap B)$', app='벤 다이어그램에 구역별 인원을 적는다.')


@tpl('1', B2, '명제', 3, '충분조건·필요조건과 범위', sa=True)
def suffc(g):
    a, b = g.randint(-6, 0), g.randint(2, 9); f = g.choice([0, 1])
    # p: |x-c|<=k , q: a<=x<=b
    c = g.randint(a + 1, b - 1); val = min(c - a, b - c) if f == 0 else max(c - a, b - c); w = max(c - a, b - c) if f == 0 else min(c - a, b - c)
    must(val == [k for k in range(0, 60) if (c - k >= a and c + k <= b)][-1] if f == 0 else val == [k for k in range(0, 60) if (c - k <= a and c + k >= b)][0])
    ab = f'|x{co(-c, "")}|' if c else '|x|'
    return dict(v=f, q=f'실수 $x$에 대한 두 조건 $p: {ab}\\le k,\\; q: {a}\\le x\\le {b}$에 대하여 $p$가 $q$이기 위한 {"충분조건이 되도록 하는 양수 $k$의 최댓값은?" if f == 0 else "필요조건이 되도록 하는 양수 $k$의 최솟값은?"}', val=val,
                wrong=[(w, '포함 관계의 방향을 반대로 두었거나 한쪽 끝만 확인했다.', '포함 관계 혼동'), (b - a, '구간의 길이를 답했다.', '개념 혼동'), (b, '오른쪽 끝값을 그대로 답했다.', '개념 혼동')],
                sol=f'$p$의 진리집합은 $[{c}-k, {c}+k]$이다. ' + (f'이 구간이 $[{a}, {b}]$에 포함되어야 하므로 $k\\le {c-a}$이고 $k\\le {b-c}$이다.' if f == 0 else f'이 구간이 $[{a}, {b}]$를 포함해야 하므로 $k\\ge {c-a}$이고 $k\\ge {b-c}$이다.') + f' 따라서 답은 ${val}$이다.', key='$p$가 $q$이기 위한 충분조건이면 $P\\subset Q$, 필요조건이면 $Q\\subset P$이다.', app='진리집합을 수직선에 그려 포함 관계를 본다.')


@tpl('1', B2, '명제', 3, '산술평균과 기하평균', sa=True)
def amgm(g):
    f = g.choice([0, 1])
    if f == 0:
        k = g.randint(1, 6); a, b = g.choice([(1, k * k), (k, k), (4, k * k), (1, 4 * k * k), (9, k * k)]); m = isqrt(a * b)
        if m * m != a * b: raise Reject
        c = g.randint(1, 5); val = 2 * m + c * a
        return dict(v=0, q=f'$x>-{c}$일 때, ${co(a, "x", True)}+\\dfrac{{{b}}}{{x+{c}}}+{2*c*a}$의 최솟값은?', val=val,
                    wrong=[(2 * m + 2 * c * a, f'${co(a, "x", True)}$를 $x+{c}$에 맞추어 고치지 않고 산술·기하평균을 썼다.', '식 변형 누락'), (2 * m, '더해진 상수를 빠뜨렸다.', '항 누락'), (m + c * a, '$2\\sqrt{ab}$에서 2를 빠뜨렸다.', '공식 혼동')],
                    sol=f'식을 ${co(a, "", True) if a > 1 else ""}(x+{c})+\\dfrac{{{b}}}{{x+{c}}}+{c*a}$로 고친다. 앞의 두 항은 양수이므로 합은 $2\\sqrt{{{a*b}}}={2*m}$ 이상이다. 최솟값은 ${2*m}+{c*a}={val}$이다.', key='곱이 일정한 두 양수의 합은 $2\\sqrt{ab}$ 이상이다.', app='분모와 같은 꼴이 나오도록 상수를 나누어 붙인다.')
    p, q = g.randint(1, 5), g.randint(1, 5); s = 2 * g.randint(2, 9); 
    val = Fr(s * s, 4 * p * q)
    pt = lambda k, z: z if k == 1 else f'{k}{z}'
    return dict(v=1, q=f'두 양수 $x, y$에 대하여 ${pt(p, "x")}+{pt(q, "y")}={s}$일 때, $xy$의 최댓값은?', val=val,
                wrong=[(Fr(s * s, 4), f'계수 ${p*q}$로 나누지 않았다.', '계수 처리'), (Fr(s * s, 2 * p * q), '제곱할 때 4 대신 2로 나누었다.', '계산 과정'), (Fr(s, 2), '제곱을 하지 않았다.', '계산 과정'), (Fr(s * s, p * q), '4로 나누지 않았다.', '공식 혼동')],
                sol=f'${s}\\ge 2\\sqrt{{{p*q}xy}}$이므로 ${p*q}xy\\le {s*s//4}$이다. 최댓값은 ${F(val)}$이다.', key='합이 일정한 두 양수의 곱은 두 수가 같을 때 가장 크다.', app='주어진 합을 산술평균 쪽에 놓는다.')


@tpl('1', B3, '함수', 2, '합성함수와 역함수', sa=True, w=1.3)
def compose(g):
    a, b, c, d = nz(g, -3, 4), nz(g, -5, 5), nz(g, 2, 4), nz(g, -5, 5); k = g.randint(-2, 4); f = g.choice([0, 1, 2]); y = c * k + d
    if f == 0: v = a * (c * k + d) + b; t = f'(f\\circ g)({k})'; s = f'$g({k})={y}$이므로 $f({y})={v}$이다.'; w = [(c * (a * k + b) + d, '합성 순서를 바꾸어 $g(f(x))$를 구했다.', '순서 혼동'), ((a * k + b) * y, '두 함숫값을 곱했다.', '개념 혼동'), (y, '$g$의 값만 구했다.', '계산 과정')]
    elif f == 1:
        v = k; t = f'g^{{-1}}({y})'; s = f'$g^{{-1}}({y})=k$라 하면 $g(k)={y}$이므로 $k={k}$이다.'; w = [(c * y + d, '역함수가 아니라 $g$의 값을 구했다.', '개념 혼동'), (Fr(1, y) if y else 1, '역함수를 역수로 착각했다.', '개념 혼동'), (-k, '부호를 틀렸다.', '부호')]
    else:
        v = a * k + b; t = f'(f\\circ g^{{-1}})({y})'; s = f'$g^{{-1}}({y})={k}$이고 $f({k})={v}$이다.'; w = [(a * (c * y + d) + b, '$g^{-1}$ 대신 $g$를 썼다.', '개념 혼동'), (k, '$g^{-1}$까지만 구했다.', '계산 과정'), (a * y + b, '$g^{-1}$을 건너뛰었다.', '조건 누락')]
    return dict(v=f, lv=2 if f < 2 else 3, q=f'두 함수 $f(x)={P([a, b])}, g(x)={P([c, d])}$에 대하여 ${t}$의 값은?', val=v, wrong=w, sol=s, lo=-99, key='$(f\\circ g)(x)=f(g(x))$이고 $g^{-1}(b)=a$이면 $g(a)=b$이다.', app='안쪽 함수부터 차례로 값을 구한다. 역함수는 식을 구하지 않아도 된다.')


@tpl('1', B3, '함수', 4, '조건을 만족시키는 함수의 개수', sa=True)
def funccount(g):
    n = g.choice([4, 5]); X = range(1, n + 1); f = g.choice([0, 1, 2]); k = g.randint(1, n)
    if f == 0: t = f'함수 $f:X\\to X$ 중 일대일대응이고 $f({k})\\ne {k}$인'; h = lambda m: len(set(m)) == n and m[k - 1] != k; s = f'$f({k})$는 {n-1}가지, 나머지 {n-1}개의 원소는 남은 값에 하나씩 대응하므로 $({n}-1)\\times({n}-1)!$이다.'
    elif f == 1: t = '함수 $f:X\\to X$ 중 $f(1)<f(2)<f(3)$인'; h = lambda m: m[0] < m[1] < m[2]; s = f'$f(1), f(2), f(3)$은 ${{}}_{{{n}}}\\mathrm{{C}}_{{3}}={comb(n, 3)}$가지, 나머지 {n-3}개는 각각 {n}가지이다.'
    else: t = '일대일함수 $f:X\\to X$ 중 $f(1)+f(2)$가 짝수인'; h = lambda m: len(set(m)) == n and (m[0] + m[1]) % 2 == 0; o = (n + 1) // 2; e = n // 2; s = f'$f(1), f(2)$가 모두 홀수이거나 모두 짝수이므로 ${perm(o, 2)}+{perm(e, 2)}={perm(o, 2)+perm(e, 2)}$가지, 나머지는 ${n-2}!$가지이다.'
    v = sum(h(m) for m in product(X, repeat=n))
    return dict(v=f, q=f'집합 $X=\\{{{", ".join(map(str, X))}\\}}$에 대하여 {t} 함수의 개수는?', val=v,
                wrong=[(factorial(n), '조건을 쓰지 않은 일대일대응의 개수이다.', '조건 누락'), (v // 2, '순서나 경우를 하나로 묶어 버렸다.', '중복 처리'), (n**n if n == 4 else n**3, '조건 없이 센 함수의 개수이다.', '조건 누락'), (factorial(n) - v if factorial(n) > v else v + n, '여사건을 답했다.', '발문 오독')],
                sol=s + f' 곱하면 ${v}$이다.', key='조건이 붙은 원소의 함숫값부터 정한다.', app='크기 순서만 정해진 값은 조합으로 고른다.')


@tpl('1', B3, '유리함수', 2, '유리함수의 점근선', sa=True)
def ratasym(g):
    p, q, k = nz(g, -5, 5), nz(g, -5, 5), nz(g, -6, 6); b = k - p * q  # y = k/(x-p)+q = (qx + k - pq)/(x-p)
    f = g.choice([0, 1])
    if b == 0: raise Reject
    x0 = p + g.choice([d for d in (1, -1, 2, -2, 3) if k % d == 0]); y0 = k // (x0 - p) + q
    if f == 0: val = p + q; t = f'함수 $y=\\dfrac{{{P([q, b])}}}{{x{co(-p, "")}}}$의 그래프의 두 점근선의 교점의 좌표를 $(a, b)$라 할 때, $a+b$의 값은?'; s = f'식을 고치면 $y=\\dfrac{{{k}}}{{x{co(-p, "")}}}{co(q, "")}$이므로 점근선은 $x={p}, y={q}$이다. 답은 ${val}$이다.'
    else: val = k; t = f'함수 $y=\\dfrac{{k}}{{x{co(-p, "")}}}{co(q, "")}$의 그래프가 점 $({x0}, {y0})$을 지날 때, 상수 $k$의 값은?'; s = f'대입하면 ${y0}=\\dfrac{{k}}{{{x0-p}}}{co(q, "")}$이므로 $k={k}$이다.'
    return dict(v=f, lv=2 - (f == 1), q=t, val=val, lo=-60, wrong=[(q - p if f == 0 else y0 * (x0 - p), '세로 점근선의 부호를 반대로 읽었거나 평행이동한 값을 빼지 않았다.', '부호'), (p * q if f == 0 else -k, '합 대신 곱을 구했거나 부호를 틀렸다.', '발문 오독'), (b if f == 0 else k + q, '분자의 상수항을 그대로 썼다.', '식 변형 누락')], sol=s, key='$y=\\frac{k}{x-p}+q$의 점근선은 $x=p, y=q$이다.', app='분자를 분모로 나누어 표준형으로 고친다.')


@tpl('1', B3, '무리함수', 3, '무리함수의 최대·최소', sa=True)
def radical(g):
    a = g.choice([1, 2, 3, -1, -2]); s, e = sorted(g.sample(range(1, 6), 2)); p = g.randint(-5, 5); k = g.randint(-4, 5); sg = g.choice([1, -1])
    if (e * e - s * s) % abs(a): raise Reject
    # y = sg*sqrt(a x + c)+k ; 구간 끝에서 s², e²
    c = s * s - a * p; x2 = Fr(e * e - c, a)
    lo, hi = sorted([p, int(x2)]); vs = [sg * s + k, sg * e + k]; mx, mn = max(vs), min(vs); f = g.choice([0, 1]); val = mx + mn if f == 0 else mx * mn
    return dict(v=f, lv=2 + (sg < 0 or a < 0), q=f'${lo}\\le x\\le {hi}$에서 함수 $y={"-" if sg < 0 else ""}\\sqrt{{{P([a, c])}}}{co(k, "")}$의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $M{"+" if f == 0 else ""}m$의 값은?', val=val, lo=-60,
                wrong=[(e + s if f == 0 else e * s, f'평행이동한 ${k}$를 더하지 않았다.', '항 누락'), (mx - mn, '최댓값과 최솟값의 차를 구했다.', '발문 오독'), (-e - s + 2 * k if sg > 0 and f == 0 else e * e + s * s, '근호 앞의 부호를 잘못 보았거나 제곱근을 구하지 않았다.', '부호')],
                sol=f'$x={p}$일 때 근호 안은 ${s*s}$, $x={int(x2)}$일 때 ${e*e}$이다. 함숫값은 각각 ${vs[0]}$, ${vs[1]}$이고 이 함수는 구간에서 계속 증가하거나 감소하므로 $M={mx}, m={mn}$이다. 답은 ${val}$이다.', key='무리함수는 정의역에서 증가하거나 감소하기만 한다.', app='양 끝의 함숫값만 구하면 된다.')


@tpl('1', B3, '유리함수', 4, '유리함수의 그래프와 도형', sa=True)
def ratarea(g):
    p, q = g.randint(1, 4), g.randint(1, 4); k = g.choice([1, 4, 9, 16]); r = isqrt(k); f = g.choice([0, 1])
    # y=k/(x-p)+q (x>p) 위의 점 P에서 점근선에 내린 수선 → 직사각형 둘레 최소 4√k ; 좌표축에 내린 수선 직사각형 넓이 최소 = k+pq+2√(kpq)
    if f == 0: val = 4 * r; t = '점 $\\mathrm{P}$에서 두 점근선에 내린 수선의 발과 두 점근선의 교점, 점 $\\mathrm{P}$를 꼭짓점으로 하는 직사각형의 둘레의 길이의 최솟값은?'; s = f'점 $\\mathrm{{P}}$의 $x$좌표를 $t$라 하면 두 변의 길이는 $t-{p}, \\dfrac{{{k}}}{{t-{p}}}$이다. 둘레는 $2\\left(t-{p}+\\dfrac{{{k}}}{{t-{p}}}\\right)\\ge 4\\sqrt{{{k}}}={val}$이다.'; w = [(2 * r, '두 변의 합만 구했다. 둘레는 그 두 배이다.', '발문 오독'), (k, '직사각형의 넓이를 답했다.', '발문 오독'), (4 * k, '제곱근을 구하지 않았다.', '계산 과정')]
    else:
        m = isqrt(k * p * q)
        if m * m != k * p * q: raise Reject
        val = k + p * q + 2 * m; t = '점 $\\mathrm{P}$에서 $x$축, $y$축에 내린 수선의 발을 각각 $\\mathrm{Q}, \\mathrm{R}$이라 할 때, 직사각형 $\\mathrm{OQPR}$의 넓이의 최솟값은? (단, $\\mathrm{O}$는 원점이다.)'; s = f'넓이는 $t\\left(\\dfrac{{{k}}}{{t-{p}}}+{q}\\right)$이고 $t-{p}=u$로 놓으면 ${k+p*q}+{q}u+\\dfrac{{{k*p}}}{{u}}\\ge {k+p*q}+2\\sqrt{{{k*p*q}}}={val}$이다.'; w = [(k + p * q, '산술·기하평균에서 나오는 항을 빠뜨렸다.', '항 누락'), (2 * m, '상수항을 빠뜨렸다.', '항 누락'), (k + 2 * m, f'${p}\\times{q}$를 빠뜨렸다.', '항 누락')]
        must(close(min((p + i / 500) * (k / (i / 500) + q) for i in range(1, 9000)), val, 1e-2))
    return dict(v=f, lv=3 + f, q=f'함수 $y=\\dfrac{{{k}}}{{x-{p}}}+{q}\\;(x>{p})$의 그래프 위를 움직이는 점 $\\mathrm{{P}}$가 있다. {t}', val=val, wrong=w, sol=s, key='점의 좌표를 한 문자로 놓고 산술·기하평균을 쓴다.', app=f'$x-{p}$를 한 덩어리로 보면 곱이 일정해진다.')


@tpl('1', A2, '이차함수', 5, '이차함수와 조건 추론', sa=True, w=1.2)
def quadinfer(g):
    p = g.randint(1, 5); a = g.choice([1, 2, 3]); w = g.randint(1, 4); f = g.choice([0, 1])
    # f(x)=a(x-p)²+q, 조건: f(p-w)=f(p+w)=c, 최솟값 q
    q = -a * w * w + g.choice([0, 0, a, 2 * a, 3]); c = a * w * w + q; k = g.choice([x for x in range(0, 9) if x != p]); val = a * (k - p)**2 + q
    if f == 0: cond = [f'(가) 모든 실수 $x$에 대하여 $f({p}-x)=f({p}+x)$이다.', f'(나) $f({p+w})={c}$', f'(다) 함수 $f(x)$의 최솟값은 ${q}$이다.']
    else: cond = [f'(가) $f({p-w})=f({p+w})={c}$', f'(나) 함수 $y=f(x)$의 그래프는 직선 $y={q}$에 접한다.', '(다) 이차항의 계수는 양수이다.']
    return dict(v=f, lv=3 + f, q=f'이차함수 $f(x)$가 다음 조건을 만족시킬 때, $f({k})$의 값은?', box=cond, val=val, lo=-99,
                wrong=[(a * (k + p)**2 + q, '축의 부호를 반대로 두었다.', '부호'), (a * (k - p)**2, '최솟값을 더하지 않았다.', '항 누락'), ((k - p)**2 + q, '이차항의 계수를 1로 두었다.', '조건 누락'), (a * (k - p)**2 + c, '최솟값 대신 다른 함숫값을 더했다.', '조건 해석')],
                sol=f'그래프의 축은 $x={p}$이고 꼭짓점의 $y$좌표는 ${q}$이므로 $f(x)=a(x-{p})^2{co(q, "")}$이다. $f({p+w})={c}$에서 $a={a}$이다. 따라서 $f({k})={val}$이다.', key='함숫값이 같은 두 점의 가운데가 이차함수의 축이다.', app='조건을 축, 꼭짓점, 지나는 점으로 하나씩 번역한다.')


@tpl('1', A2, '이차방정식', 5, '이차방정식의 근의 분리', sa=True)
def rootsep(g):
    m = g.randint(1, 4); f = g.choice([0, 1]); c = g.randint(-3, 12)
    # x²-2kx+ (c + ...)=0 의 두 근이 모두 m보다 크다: k²-(k+n)>=0, k>m, f(m)>0
    n = g.randint(2, 40)
    def ok(k):
        D = k * k - (k + n)
        if D < 0: return False
        r1 = k - D**.5
        return r1 > m + 1e-9
    ks = [k for k in range(-60, 61) if ok(k)]
    if not 2 <= len(ks) <= 14: raise Reject
    ks2 = [k for k in range(-60, 61) if k * k - (k + n) >= 0 and k > m]
    up = Fr(m * m + n, 2 * m - 1); val = len(ks) if f == 0 else sum(ks)
    if ks2 and max(ks) == 60: raise Reject
    return dict(v=f, lv=4 + (f == 1), q=f'$x$에 대한 이차방정식 $x^2-2kx+k+{n}=0$의 두 실근이 모두 ${m}$보다 크도록 하는 모든 정수 $k$의 ' + ('개수는?' if f == 0 else '값의 합은?'), val=val,
                wrong=[(len(ks) + 1 if f == 0 else sum(ks) + max(ks) + 1, f'$f({m})>0$의 경계를 잘못 처리했다.', '경계 처리'), (len(ks) + ks[0] - m - 1 if f == 0 else sum(range(m + 1, max(ks) + 1)), '판별식 조건을 빠뜨렸다.', '조건 누락'), (max(ks), '가능한 가장 큰 $k$의 값을 답했다.', '발문 오독'), (len(ks) - 1 if f == 0 else len(ks), '중근인 경우를 빼거나 합 대신 개수를 답했다.', '경계 처리')],
                sol=f'$f(x)=x^2-2kx+k+{n}$이라 하자. (ⅰ) $\\frac D4=k^2-k-{n}\\ge 0$ (ⅱ) 축 $k>{m}$ (ⅲ) $f({m})>0$에서 $k<{F(up)}$이다. 세 조건을 모두 만족시키는 정수는 ${ks[0]}$부터 ${ks[-1]}$까지이므로 답은 ${val}$이다.', key='근의 위치는 판별식, 축, 경계의 함숫값 세 가지로 정한다.', app='포물선을 그려 놓고 세 조건을 하나씩 부등식으로 쓴다.')
