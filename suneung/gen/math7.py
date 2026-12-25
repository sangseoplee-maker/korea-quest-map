"""대수 넓힌 틀 — 지수·로그, 삼각함수, 수열"""
import math
from mathlib import *
from core import J
E1, E2, E3 = '지수함수와 로그함수', '삼각함수', '수열'
U1, U2, U3 = '지수와 로그', '지수함수와 로그함수', '지수함수와 로그함수의 활용'
V1, V2, V3 = '삼각함수', '삼각함수의 그래프', '사인법칙과 코사인법칙'
W1, W2, W3 = '등차수열과 등비수열', '수열의 합', '수학적 귀납법'
SG, MS, CF, DR, CA = '부호', '항 누락', '공식 혼동', '발문 오독', '경우 누락'
PT = [(3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 15, 17), (15, 8, 17), (7, 24, 25)]

XY = [(a, b, p, q, t, r, m) for a in range(2, 13) for b in range(2, 13) if a != b for p in (1, 2, 3) for q in (1, 2, 3) for t in '+-' for r in range(2, 13) for m in (1, 2, 3, -1, -2) if (Fr(a**p * b**q) if t == '+' else Fr(a**p, b**q)) == Fr(r)**m and r not in (a, b)]


def pi(x):
    """유리수 x → xπ"""
    x = Fr(x)
    if x == 0: return '0'
    s = '-' if x < 0 else ''; n, d = abs(x.numerator), x.denominator
    return s + ('\\pi' if (n, d) == (1, 1) else f'{n}\\pi' if d == 1 else f'\\dfrac{{\\pi}}{{{d}}}' if n == 1 else f'\\dfrac{{{n}}}{{{d}}}\\pi')


def lg(b, x): return f'\\log_{{{b}}}{x}' if len(str(x)) < 2 or not str(x).isalnum() else f'\\log_{{{b}}}{{{x}}}'


# ── 지수함수와 로그함수 ───────────────────────────────
@tpl('23', E1, U1, 3, '거듭제곱근 중 실수인 것', sa=True)
def nthroot(g):
    p, q = sorted(g.sample(range(1, 11), 2)); s = g.choice([1, -1]); f = g.choice([1, 2]); a, b = 2, g.randint(q + 1, 12); h = lambda n: s * (n - p) * (n - q); E = P([s, -s * (p + q), s * p * q], 'n'); ns = range(a, b + 1)
    neg = [n for n in ns if (h(n) > 0 and n % 2 == 0) or (h(n) < 0 and n % 2)]; cnt = lambda n: 1 if n % 2 or h(n) == 0 else 2 if h(n) > 0 else 0
    if f == 1:
        V = sum(neg)
        if len(neg) < 2: raise Reject
        return O(locals(), v=1, lv=4, q=r'$2\le n\le @b$인 자연수 $n$에 대하여 $@E$의 $n$제곱근 중에서 음의 실수가 존재하도록 하는 모든 $n$의 값의 합은?', val=V, lo=1, w=[(sum(n for n in ns if h(n) < 0), '$n$이 짝수인지 홀수인지 나누지 않고 값이 음수인 경우만 골랐다.', CA), (sum(n for n in neg if n % 2), '$n$이 짝수이고 값이 양수인 경우를 빠뜨렸다.', CA), (sum(n for n in neg if n % 2 == 0), '$n$이 홀수이고 값이 음수인 경우를 빠뜨렸다.', CA), (len(neg), '$n$의 값의 합이 아니라 개수를 구했다.', DR)], sol=r'$n$이 홀수이면 값이 음수일 때, $n$이 짝수이면 값이 양수일 때 음의 실수인 $n$제곱근이 있다. $@E=@s(n-@p)(n-@q)$의 부호를 따지면 $n=@N$이고 합은 $@V$이다.'.replace('@s(', '-(' if s < 0 else '(').replace('@N', ', '.join(map(str, neg))), key='실수 $a$의 $n$제곱근 중 실수인 것은 $n$이 홀수이면 1개, $n$이 짝수이면 $a$의 부호에 따라 2개, 1개, 0개이다.', app='$n$이 짝수일 때와 홀수일 때를 나누어 부호를 본다.')
    V = sum(cnt(n) for n in ns); nz_ = [n for n in ns if n % 2 == 0]
    return O(locals(), v=2, lv=4, q=r'자연수 $n$ ($n\ge2$)에 대하여 $@E$의 $n$제곱근 중에서 실수인 것의 개수를 $f(n)$이라 할 때, $f(2)+f(3)+f(4)+\cdots+f(@b)$의 값은?', val=V, lo=1, w=[(sum(2 if n % 2 == 0 and h(n) >= 0 else cnt(n) for n in ns), '값이 0인 경우에도 2개로 세었다. 0의 $n$제곱근은 0 하나이다.', CA), (sum(1 if n % 2 and h(n) > 0 else 0 if n % 2 else cnt(n) for n in ns), '$n$이 홀수이고 값이 음수일 때도 실수인 $n$제곱근이 하나 있다.', CA), (sum(1 if h(n) >= 0 or n % 2 else 0 for n in ns), '$n$이 짝수이고 값이 양수일 때는 실수인 것이 2개이다.', CA)], sol=r'$n$이 홀수이면 언제나 $f(n)=1$이다. $n$이 짝수이면 값이 양수일 때 2, 0일 때 1, 음수일 때 0이다. 차례로 구하면 $@L$이고 합은 $@V$이다.'.replace('@L', ', '.join(f'f({n})={cnt(n)}' for n in nz_)), key='실수 $a$의 $n$제곱근 중 실수인 것은 $n$이 홀수이면 1개, $n$이 짝수이면 $a$의 부호에 따라 2개, 1개, 0개이다.', app='짝수인 $n$에서만 부호를 확인하면 된다.')


@tpl('23', E1, U1, 3, '밑이 다른 두 거듭제곱이 같은 조건', sa=True)
def expeqab(g):
    f = g.choice([1, 2])
    if f == 1:
        k = g.choice([1, 2, 2, 3, 3]); r = g.randint(2, 15) if k < 3 else g.randint(2, 7); N = r**k
        V = r
        return O(locals(), v=1, q=r'세 양수 $a, b, c$가 $a^x=b^y=c$, $ab=@N$, $\dfrac1x+\dfrac1y=@k$를 만족시킬 때, $c$의 값은? (단, $xy\ne0$)'.replace('=@k$', f'={k}$'), val=V, lo=1, w=[(N, '$c^{@k}=ab$에서 거듭제곱근을 구하지 않았다.' if k > 1 else FILL, '계산 누락'), (N**k, '양변을 거듭제곱하는 방향을 거꾸로 했다.' if k > 1 else FILL, CF), (Fr(N, k), '지수를 나눗셈으로 바꾸어 계산했다.' if k > 1 else FILL, CF)], sol=r'$a=c^{\frac1x},\; b=c^{\frac1y}$이므로 $ab=c^{\frac1x+\frac1y}$이다. $c^{@k}=@N$에서 $c=@V$이다.', key='$a^x=c$이면 $a=c^{\\frac1x}$으로 바꾸어 밑을 같게 한다.', app='$\\dfrac1x, \\dfrac1y$이 보이면 밑을 $c$로 통일한다.')
    a, b, p, q, s, r, m = g.choice(XY); val_ = Fr(r)**m
    V = m; A, B = (f'\\dfrac{{{p}}}x', f'\\dfrac{{{q}}}y'); 
    return O(locals(), v=2, q=r'두 실수 $x, y$가 $@a^x=@b^y=@r$을 만족시킬 때, $@A@s@B$의 값은?', val=V, lo=-9, w=[(val_ if val_ != V else val_ + 1, '밑이 $@r$인 거듭제곱으로 고친 뒤 지수를 읽지 않고 값을 그대로 답했다.', DR), (Fr(p + q) if s == '+' else Fr(p - q), '$x, y$를 1로 보고 계산했다.', '조건 누락'), (-V, '지수의 부호를 놓쳤다.', SG), (Fr(1, V), '지수의 역수를 답했다.', CF)], sol=r'$@a=@r^{\frac1x},\; @b=@r^{\frac1y}$이므로 $@r^{\frac{@p}x@s\frac{@q}y}=@Z=@W$이다. $@W=@r^{@V}$이므로 답은 $@V$이다.'.replace('@Z', f'{a}^{p}\\times{b}^{q}' if s == '+' else f'{a}^{p}\\div{b}^{q}').replace('@W', F(val_)), key='$a^x=c$이면 $a=c^{\\frac1x}$으로 바꾸어 밑을 같게 한다.', app='구하는 식을 지수로 갖는 거듭제곱을 만든다.')


@tpl('23', E1, U1, 3, '상용로그와 자릿수', sa=True)
def logdigits(g):
    L2, L3 = .3010, .4771; f = g.choice([1, 2]); b, lx, t = g.choice([(2, L2, '\\log2=0.3010'), (3, L3, '\\log3=0.4771'), (5, 1 - L2, '\\log2=0.3010'), (6, L2 + L3, '\\log2=0.3010, \\log3=0.4771'), (12, 2 * L2 + L3, '\\log2=0.3010, \\log3=0.4771')]); n = g.randint(12, 60) if b < 5 else g.randint(10, 40); x = round(lx * n, 4); hint = {5: '\\log5=1-\\log2=0.6990', 6: '\\log6=\\log2+\\log3=0.7781', 12: '\\log12=2\\log2+\\log3=1.0791'}.get(b, ''); hint = f'${hint}이다. ' if hint else ''; hint = hint.replace('이다. ', '$이다. ') if hint else ''; sx = f'{x:.4f}'; k = int(x)
    if f == 1:
        V = k + 1; must(V == len(str(b**n)))
        return O(locals(), v=1, q=r'$@b^{@n}$은 몇 자리의 자연수인가? (단, $@t$로 계산한다.)', val=V, lo=1, w=[(k, '$10^{@k}$은 $@V$자리의 수이다. 1을 더하지 않았다.', '경계 확인'), (k + 2, '1을 두 번 더했다.', '경계 확인'), (n, '지수를 자릿수로 보았다.', '개념 혼동')], sol=hint + r'$\log@b^{@n}=@n\log@b=@{sx}$이므로 $10^{@k}<@b^{@n}<10^{@V}$이다. 따라서 $@V$자리의 자연수이다.', key='$10^{n}\\le N<10^{n+1}$이면 $N$은 $n+1$자리의 자연수이다.', app='상용로그의 값에서 정수 부분을 읽고 1을 더한다.')
    V = k + 1; must(Fr(1, 10**V) <= Fr(1, b**n) < Fr(1, 10**(V - 1)))
    return O(locals(), v=2, q=r'$\left(\dfrac1{@b}\right)^{@n}$을 소수로 나타낼 때, 소수점 아래 처음으로 0이 아닌 숫자가 나타나는 자리는 소수점 아래 몇째 자리인가? (단, $@t$로 계산한다.)', val=V, lo=1, w=[(k, '$10^{-@k}$보다 작은 수이므로 한 자리 더 내려간다.', '경계 확인'), (k + 2, '한 자리를 더 세었다.', '경계 확인'), (n, '지수를 자리의 번호로 보았다.', '개념 혼동')], sol=hint + r'상용로그의 값이 $-@{sx}$이므로 $10^{-@V}<\left(\dfrac1{@b}\right)^{@n}<10^{-@k}$이다. 소수점 아래 $@V$째 자리에서 처음으로 0이 아닌 숫자가 나타난다.', key='$10^{-n}\\le N<10^{-n+1}$이면 소수점 아래 $n$째 자리에서 처음으로 0이 아닌 숫자가 나타난다.', app='$0.1=10^{-1}$, $0.01=10^{-2}$으로 확인해 본다.')


@tpl('23', E1, U1, 2, '지수로 나타낸 식의 대칭식', sa=True)
def expsym(g):
    f = g.choice([1, 2, 3, 4]); a = g.choice([2, 3, 5, 7]); k = g.randint(3, 8); X, Y = f'{a}^x', f'{a}^{{-x}}'
    if f == 1: V, q_, w, s = k * k - 2, f'{a}^{{2x}}+{a}^{{-2x}}', [(k * k, '가운데 항 2를 빼지 않았다.', MS), (k * k + 2, '가운데 항의 부호를 반대로 썼다.', SG), (2 * k, '제곱을 두 배로 계산했다.', CF)], f'({X}+{Y})^2-2={k}^2-2={k*k-2}'
    elif f == 2: V, q_, w, s = k**3 - 3 * k, f'{a}^{{3x}}+{a}^{{-3x}}', [(k**3, '$3({X}+{Y})$를 빼지 않았다.'.replace('{X}', X).replace('{Y}', Y), MS), (k**3 + 3 * k, '빼야 할 항을 더했다.', SG), (k**3 - 3, '$3$에 $%d$을 곱하지 않았다.' % k, MS)], f'({X}+{Y})^3-3({X}+{Y})={k}^3-3\\times{k}={k**3-3*k}'
    elif f == 3:
        k = g.choice([2, 7, 14, 23, 34]); m = isqrt(k + 2); V, q_, w, s = m, f'{a}^{{\\frac x2}}+{a}^{{-\\frac x2}}', [(k + 2, '제곱한 값에서 제곱근을 구하지 않았다.', '제곱근 누락'), (Fr(k, 2), '지수를 반으로 하면 값도 반이 된다고 보았다.', CF), (k - 2, '2를 더하지 않고 뺐다.', SG)], f'\\sqrt{{({X}+{Y})+2}}=\\sqrt{{{k+2}}}={m}'
    else:
        k = g.choice([3, 5, 7, 9]); y = Fr(k + 1, k - 1); V, q_, w, s = Fr(k + 1, k - 1), '', [(Fr(k - 1, k + 1), '분모와 분자를 바꾸었다.', CF), (-y, '이항할 때 부호를 놓쳤다.', SG), (Fr(k, k - 1), '분자의 1을 더하지 않았다.', MS)], ''
        return O(locals(), v=4, lv=3, q=r'$\dfrac{@a^x+@a^{-x}}{@a^x-@a^{-x}}=@k$일 때, $@a^{2x}$의 값은?', val=V, lo=0, w=w, sol=r'분모와 분자에 $@a^x$을 곱하면 $\dfrac{@a^{2x}+1}{@a^{2x}-1}=@k$이다. $@a^{2x}+1=@k@a^{2x}-@k$에서 $@a^{2x}=@V$이다.'.replace('@k@a^{2x}', f'{k}\\times{a}^{{2x}}'), key='분모와 분자에 같은 수를 곱해 $a^{2x}$만 남긴다.', app='$a^{-x}$이 있는 분수식은 $a^x$을 곱해 정리한다.')
    return O(locals(), v=f, q=r'$@X+@Y=@k$일 때, $@{q_}$의 값은?', val=V, lo=0, w=w, sol=r'$@X\times@Y=1$이므로 $@{q_}=@s$이다.', key='$a^x\\times a^{-x}=1$이므로 곱셈 공식의 변형을 그대로 쓴다.', app='$a^x$을 한 문자로 놓고 합과 곱의 관계로 바꾼다.')


@tpl('23', E1, U1, 3, '이차방정식의 근과 로그', sa=True)
def logquad(g):
    f = g.choice([1, 2]); p, q = g.randint(3, 9), g.randint(1, 6)
    if p * p <= 4 * q: raise Reject
    if f == 1:
        V = Fr(p * p - 2 * q, q); return O(locals(), v=1, q=r'이차방정식 $x^2-@{p}x+@q=0$의 두 근이 $\log_{10}a,\;\log_{10}b$일 때, $\log_ab+\log_ba$의 값은?'.replace('\\log_{10}', '\\log ').replace('\\log_ab', '\\log_{a}b').replace('\\log_ba', '\\log_{b}a'), val=V, lo=0, w=[(Fr(p * p, q), '$2\\alpha\\beta$를 빼지 않았다.', MS), (Fr(p, q), '분자를 제곱의 합이 아니라 두 근의 합으로 썼다.', CF), (p * p - 2 * q, '두 근의 곱으로 나누지 않았다.', '계산 누락')], sol=r'$\log a=\alpha,\;\log b=\beta$라 하면 $\alpha+\beta=@p,\;\alpha\beta=@q$이다. 구하는 값은 $\dfrac{\beta}{\alpha}+\dfrac{\alpha}{\beta}=\dfrac{(\alpha+\beta)^2-2\alpha\beta}{\alpha\beta}=@V$이다.', key='$\\log_ab=\\dfrac{\\log b}{\\log a}$로 고쳐 두 근의 식으로 바꾼다.', app='밑의 변환을 먼저 하고 근과 계수의 관계를 쓴다.')
    b = g.choice([2, 3, 5]); p = g.randint(2, 4); V = b**p; q = g.randint(-6, 3)
    if p * p <= 4 * q or q == 0: raise Reject
    E = f'(\\log_{{{b}}}x)^2-{p}\\log_{{{b}}}x{co(q, "")}=0'
    return O(locals(), v=2, q=r'방정식 $@E$의 두 근의 곱은?', val=V, lo=0, w=[(p, '$\\log_{@b}x$의 두 값의 합을 그대로 답했다.', DR), (q, '$\\log_{@b}x$의 두 값의 곱을 답했다.', DR), (b * p, '거듭제곱을 곱셈으로 계산했다.', CF), (Fr(1, b**p), '지수의 부호를 반대로 썼다.', SG)], sol=r'$\log_{@b}x=t$라 하면 $t^2-@{p}t@+q=0$의 두 근이 $\log_{@b}\alpha,\;\log_{@b}\beta$이다. 합이 $@p$이므로 $\log_{@b}\alpha\beta=@p$이고 $\alpha\beta=@b^@p=@V$이다.', key='치환한 문자의 두 근의 합은 원래 두 근의 곱의 로그이다.', app='$x$를 직접 구하지 않고 로그의 합을 곱의 로그로 바꾼다.')


@tpl('23', E1, U1, 2, '로그가 정의될 조건', sa=True)
def logcond(g):
    p = g.randint(0, 4); a, b = sorted(g.sample(range(-3, 12), 2)); ok = [x for x in range(a + 1, b) if x > p and x != p + 1]; V = len(ok); B = lin(p); N = P([-1, a + b, -a * b])
    if V < 2 or p + 1 <= a or p + 1 >= b: raise Reject
    f = g.choice([1, 2]); X = V if f == 1 else sum(ok); lo_ = max(a, p)
    al = [x for x in range(a + 1, b)]
    return O(locals(), v=f, q=r'$\log_{@B}(@N)$이 정의되도록 하는 모든 정수 $x$의 ' + ('개수는?' if f == 1 else '값의 합은?'), val=X, lo=-99, w=[(len(al) if f == 1 else sum(al), '밑의 조건을 쓰지 않고 진수의 조건만 풀었다.', '조건 누락'), (V + 1 if f == 1 else X + p + 1, '밑이 1이 되는 $x$를 빼지 않았다.', '조건 누락'), (V - 1 if f == 1 else V, '정수를 하나 빠뜨리고 세었다.' if f == 1 else '합이 아니라 개수를 구했다.', '세기 실수')], sol=r'밑의 조건에서 $x>@p,\; x\ne@M$이고, 진수의 조건에서 $@a<x<@b$이다. 두 조건을 모두 만족시키는 정수는 $@L$이다.'.replace('@M', F(p + 1)).replace('@L', ', '.join(map(str, ok))), key='밑은 1이 아닌 양수, 진수는 양수여야 로그가 정의된다.', app='밑이 1이 되는 경우를 빼는 것을 잊지 않는다.')


@tpl('23', E1, U2, 2, '지수와 로그로 나타낸 수의 대소')
def compare(g):
    f = g.choice([1, 2]); b = g.choice([2, 3, 5]) if f == 1 else g.choice([2, 3])
    ex = sorted(g.sample([Fr(n, d) for d in (1, 2, 3, 4, 5) for n in range(1, 8) if gcd(n, d) == 1 and Fr(n, d) < 3], 3)); mode = g.choice([0, 1])
    def show(e):
        if f == 1:
            k = g.choice([0, 1, 2])
            if k == 1 and e.denominator > 1: return ('\\sqrt' + (f'[{e.denominator}]' if e.denominator > 2 else '') + f'{{{b**e.numerator}}}') if b**e.numerator < 400 else f'{b}^{{{F(e, False)}}}'
            if k == 2 and (e / 2).denominator < 11: return f'{b*b}^{{{F(e/2, False)}}}'
            return f'{b}^{{{F(e, False)}}}' if e != 1 else str(b)
        if e.denominator == 1: return str(e.numerator)
        if e.denominator == 2 and b**e.numerator < 400: return f'\\log_{{{b*b}}}{b**e.numerator}'
        if e.denominator == 3 and b**e.numerator < 400: return f'\\log_{{{b**3}}}{b**e.numerator}'
        raise Reject
    t = [show(e) for e in ex]
    if len(set(t)) < 3 or sum(x.isdigit() for x in t) > 1: raise Reject
    nm = ['A', 'B', 'C']; g.shuffle(nm); d = dict(zip(nm, t)); od = '<'.join(nm); e_ = dict(zip(nm, ex)); D = ',\\; '.join(f'{k}={d[k]}' for k in 'ABC'); from itertools import permutations as pm
    ot = ['<'.join(x) for x in pm('ABC') if '<'.join(x) != od]; g.shuffle(ot); u = ',\\; '.join(f'{k}={b}^{{{F(e_[k], False)}}}' if f == 1 else f'{k}={F(e_[k])}' for k in 'ABC')
    rv = '<'.join(reversed(nm)); ot.sort(key=lambda x: x != rv)
    def bad(x): y = x.split('<'); p, q = next((y[i], y[i + 1]) for i in (0, 1) if e_[y[i]] > e_[y[i + 1]]); return f'${p}<{q}$로 보았다. ' + (f'밑을 ${b}$로 고치면 지수는 ${p}$ 쪽이 더 크다.' if f == 1 else f'분수로 고치면 ${p}$의 값이 더 크다.')
    return O(locals(), v=f, q=r'세 수 $@D$의 대소 관계로 옳은 것은?', val=f'${od}$', w=[(f'${x}$', '큰 수부터 늘어놓았다.' if x == rv else bad(x), '대소 비교') for x in ot[:4]], sol=(r'밑을 $@b$로 같게 고치면 $@u$이다. 밑이 1보다 크므로 지수가 클수록 큰 수이다.' if f == 1 else r'로그의 값을 구하면 $@u$이다.') + r' 따라서 $@{od}$이다.', key='밑이 같은 거듭제곱은 지수의 크기로 비교한다.', app='거듭제곱근과 로그를 모두 유리수 지수로 바꾼다.')


@tpl('23', E1, U3, 3, '지수·로그의 실생활 활용', sa=True)
def loglife(g):
    f = g.choice([1, 2, 3, 4])
    if f == 1:
        k = g.choice([10, 20, 30, 40, 50]); V = 10**(k // 10); a, b = g.choice([('공사장', '도서관'), ('지하철역', '교실'), ('공연장', '회의실')])
        return O(locals(), v=1, q=r'소리의 세기가 $I$ ($\mathrm{W/m^2}$)인 음원의 소리의 크기 $D$ (dB)는 $D=10\log\dfrac{I}{I_0}$ ($I_0$은 상수)이라 한다. @a의 소리의 크기가 @b보다 $@k$ dB 클 때, @a의 소리의 세기는 @b의 몇 배인가?', val=V, lo=1, w=[(k, '크기의 차를 그대로 배수로 보았다.', '개념 혼동'), (k // 10, '지수를 답했다.', DR), (V * 10, '10으로 나눈 값에 1을 더해 지수로 썼다.', '계산 확인'), (Fr(V, 10) if V > 10 else 2, '지수를 1 작게 썼다.', '계산 확인')], nosort=False, sol=r'두 소리의 세기를 $I_1, I_2$라 하면 $@k=10\log\dfrac{I_1}{I_2}$이다. $\log\dfrac{I_1}{I_2}=@m$이므로 $\dfrac{I_1}{I_2}=10^@m=@V$이다.'.replace('@m', str(k // 10)), key='로그의 차는 진수의 비의 로그이다.', app='두 경우의 식을 빼면 상수가 사라진다.')
    if f == 2:
        d = g.choice([1, 2, 3, 4]); n = g.choice([Fr(1, 1), Fr(3, 2)]); k = n * d
        if k.denominator > 1: raise Reject
        V = 10**int(k); c, A = (Fr(3, 2), '11.8+1.5M') if n == Fr(3, 2) else (1, '4.8+M'); m1 = g.choice([4, 5]); 
        return O(locals(), v=2, q=r'어떤 관측 모형에서 규모가 $M$인 지진의 에너지를 $E$라 하면 $\log E=@A$가 성립한다고 한다. 규모가 $@N$인 지진의 에너지는 규모가 $@{m1}$인 지진의 에너지의 몇 배인가?'.replace('@N', str(m1 + d)), val=V, lo=1, w=[(d, '규모의 차를 답했다.', DR), (int(k), '지수를 답했다.', DR), (V * 10, '지수를 1 크게 썼다.', '계산 확인'), (10**d if c != 1 else 10 * d, '규모의 차에 1.5를 곱하지 않았다.' if c != 1 else '거듭제곱을 곱셈으로 계산했다.', '계산 누락')], sol=r'두 식을 빼면 $\log\dfrac{E_2}{E_1}=@K$이므로 $\dfrac{E_2}{E_1}=10^{@K}=@V$이다.'.replace('@K', str(int(k))), key='로그의 차는 진수의 비의 로그이다.', app='상수항은 두 식을 빼면 사라진다.')
    if f == 3:
        h = g.choice([5, 8, 12, 20, 30]); n = g.randint(2, 6); a = g.choice([64, 80, 96, 128, 160, 320]); V = h * n; Q = Fr(a, 2**n); t = g.choice([('방사성 물질', '년'), ('약물', '시간')]); A, B = t
        if Q.denominator > 1: raise Reject
        return O(locals(), v=3, lv=2, q=r'어떤 @A의 양이 $@h$@{B}마다 절반으로 줄어든다. 처음 양이 $@a$ mg일 때, 양이 $@Q$ mg이 되는 것은 몇 @B 후인가?', val=V, lo=1, w=[(n, '절반이 되는 횟수를 답했다.', DR), (h * Fr(a, Q), '남은 양의 비를 횟수로 보았다.', '개념 혼동'), (h * (n - 1), '절반이 되는 횟수를 하나 적게 세었다.', '세기 실수')], sol=r'$t$@B 후의 양은 $@a\times\left(\dfrac12\right)^{\frac{t}{@h}}$ mg이다. $\left(\dfrac12\right)^{\frac{t}{@h}}=\dfrac{@Q}{@a}=\left(\dfrac12\right)^{@n}$이므로 $t=@V$이다.', key='일정한 시간마다 같은 비로 줄어들면 지수함수로 나타낸다.', app='양변의 밑을 $\\dfrac12$로 맞춘다.')
    r, lr = g.choice([(2, .301), (3, .477)]); p, lp = g.choice([(8, .0334), (12, .0492), (5, .0212)]); n = lr / lp; V = math.ceil(n); 
    if abs(n - round(n)) < .05: raise Reject
    s1, s2 = f'{lr:.3f}', f'{lp:.4f}'; 
    return O(locals(), v=4, lv=4, q=r'어느 도시의 관광객 수가 해마다 전년보다 $@p\%$씩 늘어난다고 한다. 관광객 수가 처음으로 올해의 $@r$배 이상이 되는 것은 몇 년 후인가? (단, $\log@r=@{s1}$, $\log1.@z=@{s2}$로 계산한다.)'.replace('@z', f'{p:02d}'), val=V, lo=1, w=[(V - 1, '이때는 아직 $@r$배가 되지 않는다. 부등식을 만족시키는 자연수를 골라야 한다.', '경계 확인'), (math.ceil(r * 100 / p - 100 / p), '해마다 같은 수만큼 늘어난다고 보았다.', '개념 혼동'), (V + 1, '한 해를 더 세었다.', '경계 확인')], sol=r'$n$년 후의 관광객 수는 올해의 $1.@z^n$배이다. $1.@z^n\ge@r$에서 $n\ge\dfrac{@{s1}}{@{s2}}=@T\cdots$이므로 $@V$년 후이다.'.replace('@z', f'{p:02d}').replace('@T', f'{int(n*10)/10}'), key='해마다 같은 비율로 늘어나면 거듭제곱으로 나타낸다.', app='양변에 상용로그를 잡아 지수를 앞으로 내린다.')


@tpl('23', E1, U2, 4, '지수함수와 그 역함수의 그래프', sa=True)
def explogarea(g):
    a = g.choice([2, 2, 3]); p = g.randint(1, 4 if a == 2 else 2); y = a**p; k = p + y; f = g.choice([1, 2, 3]); d = y - p; pl = Plot(-1.5, y * 1.2, -1.5, y * 1.2, 230, 210).cross(); hi = math.log(y * 1.2, a)
    pl.curve(lambda x: a**x, -1.4, hi, n=120).curve(lambda x: math.log(x, a), a**-1.4, y * 1.2, 'c2', n=160).seg(p, y, y, p).dot(p, y, 'A', -8).dot(y, p, 'B', -8); fig = pl.out(f'밑이 {a}인 지수함수와 로그함수의 그래프, 기울기가 -1인 직선이 두 그래프와 만나는 점 A, B')
    b0 = r'그림과 같이 직선 $y=-x+@k$가 두 곡선 $y=@a^x,\; y=\log_{@a}x$와 만나는 점을 각각 $\mathrm{A, B}$라 하자. '; s0 = r'두 곡선은 직선 $y=x$에 대하여 대칭이므로 $\mathrm{A}(p,@a^p)$이면 $\mathrm{B}(@a^p,p)$이다. $p+@a^p=@k$에서 $p=@p$이므로 $\mathrm{A}(@p,@y),\;\mathrm{B}(@y,@p)$이다. '
    if f == 1: return O(locals(), v=1, lv=3, fig=fig, q=b0 + r'선분 $\mathrm{AB}$의 길이는?', val=2 * d * d, tex=lambda v: R(v), step=2 if d < 3 else 8, lo=1, w=[(d * d, '$x$좌표의 차만 구했다.', DR), (2 * k * k, '두 점의 좌표를 빼지 않고 더했다.', SG), (y * y + p * p, '원점에서 점 $\\mathrm{A}$까지의 거리를 구했다.', DR)], sol=s0 + r'따라서 $\overline{\mathrm{AB}}=@L$이다.'.replace('@L', R(2 * d * d)), key='밑이 같은 지수함수와 로그함수의 그래프는 직선 $y=x$에 대하여 대칭이다.', app='기울기가 $-1$인 직선이 보이면 대칭인 두 점을 떠올린다.')
    V = Fr(y * y - p * p, 2) if f == 2 else Fr(p * p + d * d, 1)
    if f == 2: return O(locals(), v=2, fig=fig, q=b0 + r'삼각형 $\mathrm{OAB}$의 넓이는? (단, $\mathrm{O}$는 원점이다.)', val=V, lo=1, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (Fr(k * k, 2), '직선과 두 축으로 둘러싸인 삼각형의 넓이를 구했다.', DR), (Fr(d * d, 2), '높이를 잘못 놓았다. 원점에서 직선까지의 거리를 써야 한다.', '개념 혼동')], sol=s0 + r'밑변은 $\overline{\mathrm{AB}}=@L$, 높이는 원점에서 직선까지의 거리 $@H$이므로 넓이는 $@V$이다.'.replace('@L', R(2 * d * d)).replace('@H', R(2, Fr(k, 2))), key='밑이 같은 지수함수와 로그함수의 그래프는 직선 $y=x$에 대하여 대칭이다.', app='삼각형의 높이는 점과 직선 사이의 거리로 구한다.')
    return O(locals(), v=3, lv=3, fig=fig.replace('', ''), q=b0 + r'점 $\mathrm{A}$를 지나고 $y$축에 평행한 직선이 $x$축과 만나는 점을 $\mathrm{C}$, 점 $\mathrm{B}$를 지나고 $y$축에 평행한 직선이 $x$축과 만나는 점을 $\mathrm{D}$라 할 때, 사각형 $\mathrm{ACDB}$의 넓이는?', val=Fr(k * d, 2), lo=1, w=[(k * d, '사다리꼴의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (y * d, '점 $\\mathrm{A}$의 높이를 가진 직사각형으로 계산했다.', '개념 혼동'), (Fr(y * y, 2), '윗변과 아랫변의 길이를 확인하지 않았다.', '조건 누락')], sol=s0 + r'사각형은 평행한 두 변이 $@y, @p$이고 높이가 $@d$인 사다리꼴이므로 넓이는 $\dfrac12\times@k\times@d=@W$이다.'.replace('@W', F(Fr(k * d, 2))), key='밑이 같은 지수함수와 로그함수의 그래프는 직선 $y=x$에 대하여 대칭이다.', app='두 점의 좌표를 구하면 사다리꼴의 넓이로 끝난다.')


@tpl('23', E1, U2, 3, '두 곡선 사이의 선분의 길이', sa=True)
def loglines(g):
    f = g.choice([1, 2, 3]); a = g.choice([2, 3])
    if f == 1:
        n = g.randint(1, 3); m = g.choice([2, 3]); L = Fr(n, 1); V = a**(n * m) if m == 2 else None
        if m == 3: 
            if a**(3 * n) > 800 or n * 3 % 2: raise Reject
            V = a**(3 * n // 2)
        c = f'\\log_{{{a**m}}}x'; r = 1 - Fr(1, m)
        return O(locals(), v=1, q=r'$k>1$인 실수 $k$에 대하여 직선 $x=k$가 두 곡선 $y=\log_{@a}x,\; y=@c$와 만나는 점을 각각 $\mathrm{A, B}$라 하자. $\overline{\mathrm{AB}}=@n$일 때, $k$의 값은?', val=V, lo=1, w=[(a**n, '두 함숫값의 차를 $\\log_{@a}k$로 보았다.', '계산 누락'), (a**(n * m), '두 함숫값의 차를 $\\dfrac1{@m}\\log_{@a}k$로 보았다.' if m == 3 else FILL, '계산 누락'), (a * n * m, '거듭제곱을 곱셈으로 계산했다.', CF), (a**(n + 1), '로그의 밑을 바꿀 때 지수를 더했다.', CF)], sol=r'$@c=\dfrac1{@m}\log_{@a}x$이므로 $\overline{\mathrm{AB}}=@r\log_{@a}k=@n$이다. $\log_{@a}k=@e$에서 $k=@V$이다.'.replace('@e', F(Fr(n) / r)), key='밑이 거듭제곱이면 $\\log_{a^m}x=\\dfrac1m\\log_ax$로 고친다.', app='두 함숫값의 차를 한 로그로 나타낸다.')
    if f == 2:
        n = g.randint(1, 5); V = a**(2 * n); b = a * a
        return O(locals(), v=2, q=r'$k>1$인 실수 $k$에 대하여 직선 $y=k$가 두 곡선 $y=@a^x,\; y=@b^x$과 만나는 점을 각각 $\mathrm{A, B}$라 하자. $\overline{\mathrm{AB}}=@n$일 때, $k$의 값은?', val=V, lo=1, w=[(a**n, '두 $x$좌표의 차를 $\\log_{@a}k$로 보았다.', '계산 누락'), (b**(2 * n), '밑을 $@b$로 읽고 계산했다.', CF), (2 * a * n, '거듭제곱을 곱셈으로 계산했다.', CF)], sol=r'두 점의 $x$좌표는 $\log_{@a}k$와 $\log_{@b}k=\dfrac12\log_{@a}k$이다. 차가 $\dfrac12\log_{@a}k=@n$이므로 $k=@a^{@m}=@V$이다.'.replace('@m', str(2 * n)), key='$y=k$와 만나는 점의 $x$좌표는 로그로 나타낸다.', app='밑을 하나로 맞춘 뒤 차를 계산한다.')
    m = g.choice([2, 3, 4, 5]); c = g.randint(1, 4); V = m; # y=a^x, y=m a^x 가로 거리? y=log_a x 와 y=log_a(x)+..; 세로선 간격
    p = a**c; q_ = p * m; k = g.choice([2, 3, 4]); X = k
    # y=a^x 와 y=a^x*p: y=t일 때 x차 = c
    h = g.randint(1, 4) * 2; S_ = Fr(c * h, 2); t1 = g.randint(1, 3); A0 = a**t1; pq = a**t1 * (p - 1)
    return O(locals(), v=3, lv=4, q=r'두 곡선 $y=@a^x,\; y=@p\times@a^x$과 두 직선 $y=@{A0},\; y=@Q$로 둘러싸인 부분의 넓이는?'.replace('@Q', str(A0 + h)), val=c * h, lo=1, w=[(p * h, '두 곡선이 가로로 $@p$만큼 떨어져 있다고 보았다.', '개념 혼동'), (Fr(c * h, 2), '삼각형처럼 $\\dfrac12$을 곱했다.', CF), (c * (A0 + h), '두 직선 사이의 거리가 아니라 위쪽 직선의 높이를 곱했다.', DR)], sol=r'$@p\times@a^x=@a^{x+@c}$이므로 둘째 곡선은 첫째 곡선을 $x$축의 방향으로 $-@c$만큼 평행이동한 것이다. 어느 높이에서나 두 곡선의 가로 거리가 $@c$이므로 넓이는 밑변 $@c$, 높이 $@h$인 평행사변형의 넓이와 같은 $@W$이다.'.replace('@W', str(c * h)), key='상수를 곱한 지수함수는 평행이동한 지수함수와 같다.', app='도형을 잘라 옮기면 직사각형이나 평행사변형이 된다.')


@tpl('23', E1, U3, 4, '지수방정식이 실근을 갖는 조건', sa=True)
def absexp(g):
    f = g.choice([1, 2, 3]); a = g.choice([2, 3, 5])
    if f == 1:
        c = g.randint(3, 12); V = c - 1; pl = Plot(-3, math.log(2 * c, a) + .3, -1, 2 * c, 240, 180).cross(); pl.curve(lambda x: abs(a**x - c), -3, math.log(2 * c, a) + .2, n=200); fig = pl.out('지수함수 그래프의 음수인 부분을 위로 접어 올린 그래프')
        return O(locals(), v=1, fig=fig, q=r'그림은 함수 $y=|@a^x-@c|$의 그래프이다. 방정식 $|@a^x-@c|=k$가 서로 다른 두 실근을 갖도록 하는 자연수 $k$의 개수는?', val=V, lo=1, w=[(c, '$k=@c$일 때는 왼쪽 부분과 만나지 않아 실근이 하나이다.', '경계 포함'), (c - 2, '자연수를 하나 빠뜨리고 세었다.', '세기 실수'), (c + 1, '$k=0$과 $k=@c$일 때도 세었다.', '경계 포함')], sol=r'$x$의 값이 한없이 작아지면 $|@a^x-@c|$의 값은 $@c$에 가까워지지만 $@c$가 되지는 않는다. 직선 $y=k$와 두 점에서 만나는 것은 $0<k<@c$일 때이므로 자연수는 $@V$개이다.', key='점근선 $y=-@c$를 접어 올리면 $y=@c$가 된다.', app='점근선에 가까워지는 쪽은 그 값을 갖지 않는다는 점에 주의한다.')
    m = g.randint(2, 9); c = m * m
    if f == 2:
        V = m + 1; return O(locals(), v=2, q=r'방정식 $@A^x-2k\times@a^x+@c=0$이 서로 다른 두 실근을 갖도록 하는 정수 $k$의 최솟값은?'.replace('@A', str(a * a)), val=V, lo=-9, w=[(m, '중근을 갖는 경우를 포함했다.', '경계 포함'), (-m + 1, '두 근의 합이 양수라는 조건을 쓰지 않았다.', '조건 누락'), (c + 1, '판별식에서 $k^2$을 $k$로 계산했다.', '계산 누락')], sol=r'$@a^x=t$라 하면 $t>0$이고 $t^2-2kt+@c=0$이 서로 다른 두 양의 실근을 가져야 한다. 판별식에서 $k^2>@c$, 두 근의 합에서 $2k>0$이므로 $k>@m$이다. 정수의 최솟값은 $@V$이다.', key='$a^x=t$로 놓으면 $t>0$이라는 조건이 붙는다.', app='치환한 방정식은 판별식과 함께 두 근의 합과 곱의 부호를 본다.')
    e = g.randint(1, 4); c = a**e; k = isqrt(c) + g.randint(1, 5); V = e
    if k * k <= c: raise Reject
    return O(locals(), v=3, lv=3, q=r'방정식 $@A^x-@K\times@a^x+@c=0$의 두 실근의 합은?'.replace('@A', str(a * a)).replace('@K', str(2 * k)), val=V, lo=-9, w=[(2 * k, '$@a^x$의 두 값의 합을 답했다.', DR), (c, '$@a^x$의 두 값의 곱을 답했다.', DR), (Fr(e, 2), '밑을 $@a^2$으로 보고 로그를 계산했다.', CF)], sol=r'$@a^x=t$라 하면 두 근 $\alpha, \beta$에 대하여 $@a^\alpha\times@a^\beta=@c$이다. $@a^{\alpha+\beta}=@a^{@e}$이므로 $\alpha+\beta=@e$이다.', key='치환한 방정식의 두 근의 곱은 $a^{\\alpha+\\beta}$이다.', app='$x$를 직접 구하지 않고 두 근의 곱을 이용한다.')


@tpl('23', E1, U2, 3, '지수함수와 로그함수의 그래프의 성질')
def loggraphprop(g):
    f = g.choice([1, 2]); up = g.choice([1, 0]); b = g.choice([2, 3, 5]); B = str(b) if up else f'\\frac1{b}'; p, q = nz(g, -4, 4), nz(g, -4, 4); inc = '증가' if up else '감소'; de = '감소' if up else '증가'
    if f == 1:
        E = f'\\log_{{{B}}}({lin(p)}){co(q, "")}'; pool = [(f'정의역은 $\\{{x\\mid x>{p}\\}}$이다.', 1, f'진수가 양수여야 하므로 $x>{p}$이다.'), (f'점 $({p+1},{q})$를 지난다.', 1, f'$x={p+1}$이면 진수가 1이므로 함숫값은 ${q}$이다.'), (f'그래프의 점근선은 직선 $y={q}$이다.', 0, f'점근선은 직선 $x={p}$이다.'), (f'$x$의 값이 커지면 $y$의 값은 {inc}한다.', 1, f'밑이 1보다 {"크므로" if up else "작은 양수이므로"} {inc}한다.'), (f'$x$의 값이 커지면 $y$의 값은 {de}한다.', 0, f'밑이 1보다 {"크므로" if up else "작은 양수이므로"} {inc}한다.'), (f'그래프는 $y=\\log_{{{B}}}x$의 그래프를 $x$축의 방향으로 ${p}$만큼, $y$축의 방향으로 ${q}$만큼 평행이동한 것이다.', 1, f'$x$ 대신 ${lin(p)}$을 넣고 ${q}$을 더한 식이다.'), (f'그래프는 $y=\\log_{{{B}}}x$의 그래프를 $x$축의 방향으로 ${-p}$만큼 평행이동한 뒤 $y$축의 방향으로 ${q}$만큼 평행이동한 것이다.', 0, f'$x$축의 방향으로는 ${p}$만큼 평행이동한 것이다.'), ('치역은 실수 전체의 집합이다.', 1, '로그함수의 치역은 실수 전체의 집합이다.')]
    else:
        E = f'\\left({B}\\right)^{{{lin(p)}}}{co(q, "")}' if not up else f'{B}^{{{lin(p)}}}{co(q, "")}'; pool = [(f'치역은 $\\{{y\\mid y>{q}\\}}$이다.', 1, f'거듭제곱은 언제나 양수이므로 $y>{q}$이다.'), (f'점 $({p},{q+1})$을 지난다.', 1, f'$x={p}$이면 거듭제곱이 1이므로 함숫값은 ${q+1}$이다.'), (f'그래프의 점근선은 직선 $x={p}$이다.', 0, f'점근선은 직선 $y={q}$이다.'), (f'$x$의 값이 커지면 $y$의 값은 {inc}한다.', 1, f'밑이 1보다 {"크므로" if up else "작은 양수이므로"} {inc}한다.'), (f'$x$의 값이 커지면 $y$의 값은 {de}한다.', 0, f'밑이 1보다 {"크므로" if up else "작은 양수이므로"} {inc}한다.'), ('$x_1\\ne x_2$이면 $f(x_1)\\ne f(x_2)$이다.', 1, '계속 증가하거나 계속 감소하므로 일대일함수이다.'), (f'그래프가 $x$축과 만난다.', int(q < 0), f'치역이 $y>{q}$이므로 0을 {"포함한다" if q < 0 else "포함하지 않는다"}.')]
    pk = g.sample(pool, 3)
    if len({x[0][:8] for x in pk}) < 3: raise Reject
    return dict(v=f * 2 + up, q=f'함수 $f(x)={E}$에 대한 설명으로 〈보기〉에서 옳은 것만을 있는 대로 고른 것은?', bogi=[(t, bool(o), w, '그래프의 성질') for t, o, w in pk], key='밑이 1보다 큰지 작은지로 증가와 감소가 정해지고, 평행이동으로 점근선이 정해진다.', app='점근선과 지나는 점 하나를 표시해 그래프를 그려 본다.')


# ── 삼각함수 ─────────────────────────────────────
@tpl('23', E2, V1, 3, '두 동경의 위치 관계', sa=True)
def genangle(g):
    n = g.choice([3, 4, 5, 6, 7, 8]); f = g.choice([1, 2, 3, 4]); m, r, t = {1: (n - 1, 0, '일치할'), 2: (n + 1, 0, '$x$축에 대하여 대칭일'), 3: (n + 1, 1, '$y$축에 대하여 대칭일'), 4: (n - 1, 1, '원점에 대하여 대칭일')}[f]; lo_, hi = g.choice([(Fr(1, 2), Fr(1)), (Fr(0), Fr(1, 2)), (Fr(0), Fr(1)), (Fr(1), Fr(3, 2))]); al = [Fr(2 * k + r, m) for k in range(0, 3 * m)]; ok = [x for x in al if lo_ < x < hi]
    if not 1 <= len(ok) <= 3: raise Reject
    V = sum(ok); e = {1: 'n\\theta-\\theta=2k\\pi', 2: 'n\\theta+\\theta=2k\\pi', 3: 'n\\theta+\\theta=(2k+1)\\pi', 4: 'n\\theta-\\theta=(2k+1)\\pi'}[f].replace('n\\theta', f'{n}\\theta'); rg = f'{pi(lo_)}<\\theta<{pi(hi)}'; o = lambda mm, rr: sum(x for x in [Fr(2 * k + rr, mm) for k in range(3 * mm)] if lo_ < x < hi); w = [(o(m, 1 - r), '$k$의 식에서 홀수 배와 짝수 배를 바꾸어 썼다.', CF), (o(n + 1 if m == n - 1 else n - 1, r), '두 각을 빼야 하는지 더해야 하는지 바꾸어 썼다.', CF)] + ([(ok[0], '범위 안의 각 가운데 하나만 구했다.', CA)] if len(ok) > 1 else [])
    return O(locals(), v=f, lv=3 if len(ok) == 1 else 4, q=r'$@{rg}$인 각 $\theta$에 대하여 $\theta$를 나타내는 동경과 $@n\theta$를 나타내는 동경이 @t 때, ' + ('모든 $\\theta$의 값의 합은?' if len(ok) > 1 else '$\\theta$의 값은?'), val=V, tex=pi, lo=Fr(1, 12), w=[x for x in w if x[0]], sol=r'$@e$ ($k$는 정수)이므로 $\theta=@T$이다. 범위에 맞는 값은 $@L$이다.'.replace('@T', f'\\dfrac{{{"2k" if r == 0 else "2k+1"}}}{{{m}}}\\pi').replace('@L', ', '.join(map(pi, ok))) + (' 합은 $@W$이다.'.replace('@W', pi(V)) if len(ok) > 1 else ''), key='두 동경이 일치하거나 원점에 대하여 대칭이면 두 각의 차를, 축에 대하여 대칭이면 두 각의 합을 본다.', app='단위원에 두 동경을 그려 차를 볼지 합을 볼지 정한다.')


@tpl('23', E2, V1, 2, '좌표평면 위의 점과 삼각함수의 값', sa=True)
def trigpoint(g):
    a, b, h = g.choice(PT); sx, sy = g.choice([-1, 1]), g.choice([-1, 1]); k = g.choice([1, 1, 2]); x, y = sx * a * k, sy * b * k; s, c = Fr(sy * b, h), Fr(sx * a, h); f = g.choice([1, 2, 3])
    if f == 1: V = h * (s + c); return O(locals(), v=1, q=r'원점 $\mathrm{O}$와 점 $\mathrm{P}(@x,@y)$를 지나는 동경 $\mathrm{OP}$가 나타내는 각을 $\theta$라 할 때, $@h(\sin\theta+\cos\theta)$의 값은?', val=V, lo=-99, w=[(h * (abs(s) + abs(c)), '좌표의 부호를 생각하지 않았다.', SG), (h * (s - c), '코사인의 부호를 반대로 썼다.', SG), (h * (c - s), '사인의 부호를 반대로 썼다.', SG)], sol=r'$\overline{\mathrm{OP}}=@r$이므로 $\sin\theta=@s,\;\cos\theta=@c$이다. 구하는 값은 $@V$이다.'.replace('@r', str(h * k)), key='$\\sin\\theta=\\dfrac yr$, $\\cos\\theta=\\dfrac xr$, $\\tan\\theta=\\dfrac yx$이다.', app='점이 놓인 사분면으로 부호를 확인한다.')
    if f == 2: V = Fr(y, x) * h * c + h * s; return O(locals(), v=2, q=r'원점 $\mathrm{O}$와 점 $\mathrm{P}(@x,@y)$를 지나는 동경 $\mathrm{OP}$가 나타내는 각을 $\theta$라 할 때, $@h\sin\theta+@a\tan\theta$의 값은?'.replace('@a', str(a)), val=h * s + a * Fr(y, x), lo=-99, w=[(h * s - a * Fr(y, x), '탄젠트의 부호를 반대로 썼다.', SG), (h * s + a * Fr(x, y), '탄젠트의 분모와 분자를 바꾸었다.', CF), (h * c + a * Fr(y, x), '사인과 코사인을 바꾸어 썼다.', CF)], sol=r'$\sin\theta=@s,\;\tan\theta=@t$이므로 $@h\times@!s+@a\times@!t=@V$이다.'.replace('@a', str(a)).replace('@!t', f'({F(Fr(y, x))})' if x * y < 0 else F(Fr(y, x))).replace('@t', F(Fr(y, x))).replace('@V', F(h * s + a * Fr(y, x))), key='$\\sin\\theta=\\dfrac yr$, $\\cos\\theta=\\dfrac xr$, $\\tan\\theta=\\dfrac yx$이다.', app='점이 놓인 사분면으로 부호를 확인한다.')
    m = Fr(y, x); q_ = 1 if x > 0 else 2; r_ = '제1사분면' if sx > 0 and sy > 0 else '제2사분면' if sy > 0 else '제3사분면' if sx < 0 else '제4사분면'; V = s * c
    return O(locals(), v=3, lv=3, q=r'직선 $y=@L$ 위의 점 중에서 @{r_}에 있는 점 $\mathrm{P}$에 대하여 동경 $\mathrm{OP}$가 나타내는 각을 $\theta$라 할 때, $\sin\theta\cos\theta$의 값은? (단, $\mathrm{O}$는 원점이다.)'.replace('@L', co(m, 'x', True)), val=V, lo=-9, w=[(-V, '두 값의 부호를 곱할 때 부호를 놓쳤다.', SG), (s + c, '곱이 아니라 합을 구했다.', DR), (m, '직선의 기울기를 답했다. 이것은 $\\tan\\theta$의 값이다.', '개념 혼동')], sol=r'$\mathrm{P}(@x,@y)$로 잡으면 $\overline{\mathrm{OP}}=@r$이다. $\sin\theta=@s,\;\cos\theta=@c$이므로 곱은 $@V$이다.'.replace('@r', str(h * k)), key='동경 위의 어느 점을 잡아도 삼각함수의 값은 같다.', app='계산하기 쉬운 점을 하나 잡는다.')


@tpl('23', E2, V1, 3, '두 근이 삼각함수인 이차방정식', sa=True)
def trigroots(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a, p = g.choice([(n, m) for n in range(2, 10) for m in range(1, 9) if m * m <= 2 * n * n and gcd(n, m) == 1 and m != n]); V = Fr(p * p - a * a, 2 * a); sgn = g.choice([1, -1]); 
        if V == 0: raise Reject
        return O(locals(), v=1, q=r'이차방정식 $@{a}x^2@Px+k=0$의 두 근이 $\sin\theta,\;\cos\theta$일 때, 상수 $k$의 값은?'.replace('@P', '-' if sgn > 0 else '+').replace('Px', 'x') .replace('x+k', (str(p) if p > 1 else '') + 'x+k', 1), val=V, lo=-99, w=[(Fr(p * p - a * a, a), '$2\\sin\\theta\\cos\\theta$에서 2로 나누지 않았다.', '계산 누락'), (-V, '$1-(\\sin\\theta+\\cos\\theta)^2$으로 부호를 바꾸어 계산했다.', SG), (Fr(p * p - a * a, 2 * a * a), '두 근의 곱에 $@a$를 곱하지 않았다.', '계산 누락')], sol=r'$\sin\theta+\cos\theta=@s$이다. 양변을 제곱하면 $1+2\sin\theta\cos\theta=@t$이므로 $\sin\theta\cos\theta=@u$이다. 두 근의 곱이 $\dfrac k{@a}$이므로 $k=@V$이다.'.replace('@s', F(Fr(sgn * p, a))).replace('@t', F(Fr(p * p, a * a))).replace('@u', F(Fr(p * p - a * a, 2 * a * a))), key='$(\\sin\\theta+\\cos\\theta)^2=1+2\\sin\\theta\\cos\\theta$이다.', app='두 근의 합을 제곱하면 곱이 나온다.')
    n, m = g.choice([(n, m) for n in range(2, 7) for m in range(1, 8) if m * m <= 2 * n * n and gcd(n, m) == 1 and m != n]); s = Fr(g.choice([1, -1]) * m, n); p = (s * s - 1) / 2
    if f == 2: V = s * (1 - p); return O(locals(), v=2, q=r'$\sin\theta+\cos\theta=@s$일 때, $\sin^3\theta+\cos^3\theta$의 값은?', val=V, lo=-9, w=[(s**3, '세제곱을 그대로 했다. $3\\sin\\theta\\cos\\theta(\\sin\\theta+\\cos\\theta)$를 빼야 한다.', MS), (s * (1 + p), '$\\sin\\theta\\cos\\theta$의 부호를 반대로 썼다.', SG), (1 - p, '$\\sin\\theta+\\cos\\theta$를 곱하지 않았다.', '계산 누락')], sol=r'양변을 제곱하면 $\sin\theta\cos\theta=@p$이다. $\sin^3\theta+\cos^3\theta=(\sin\theta+\cos\theta)(1-\sin\theta\cos\theta)=@V$이다.', key='$a^3+b^3=(a+b)(a^2-ab+b^2)$에서 $\\sin^2\\theta+\\cos^2\\theta=1$을 쓴다.', app='먼저 제곱하여 곱의 값을 구한다.')
    V = 1 / p; return O(locals(), v=3, q=r'$\sin\theta+\cos\theta=@s$일 때, $\tan\theta+\dfrac1{\tan\theta}$의 값은?', val=V, lo=-9, w=[(p, '분모와 분자를 바꾸었다.', CF), (-V, '부호를 놓쳤다.', SG), (V / 2, '$2\\sin\\theta\\cos\\theta$에서 2로 나누지 않았다.', '계산 누락'), (s * s / p, '분자를 $(\\sin\\theta+\\cos\\theta)^2$으로 썼다.', CF)], sol=r'양변을 제곱하면 $\sin\theta\cos\theta=@p$이다. $\tan\theta+\dfrac1{\tan\theta}=\dfrac{\sin^2\theta+\cos^2\theta}{\sin\theta\cos\theta}=\dfrac1{\sin\theta\cos\theta}=@V$이다.', key='$\\tan\\theta=\\dfrac{\\sin\\theta}{\\cos\\theta}$로 고쳐 통분하면 분자가 1이 된다.', app='먼저 제곱하여 곱의 값을 구한다.')


@tpl('23', E2, V1, 3, '부채꼴의 넓이의 최댓값', sa=True)
def sectormax(g):
    r = g.randint(2, 12); L = 4 * r; V = r * r; f = g.choice([1, 2, 3])
    if f == 1: return O(locals(), v=1, q=r'둘레의 길이가 $@L$인 부채꼴의 넓이의 최댓값은?', val=V, lo=1, w=[(2 * V, '부채꼴의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (r, '넓이가 최대일 때의 반지름의 길이를 답했다.', DR), (4 * V, '반지름의 길이를 둘레의 반으로 잡았다.', '계산 확인')], sol=r'반지름의 길이를 $r$라 하면 호의 길이는 $@L-2r$이다. 넓이는 $\dfrac12r(@L-2r)=-(r-@r)^2+@V$이므로 최댓값은 $@V$이다.', key='넓이를 반지름의 길이에 대한 이차식으로 나타낸다.', app='둘레의 길이에는 반지름이 두 번 들어간다.')
    if f == 2: return O(locals(), v=2, q=r'넓이가 $@V$인 부채꼴의 둘레의 길이의 최솟값은?', val=L, lo=1, w=[(2 * r, '반지름의 길이 두 개만 더했다.', MS), (r, '둘레의 길이가 최소일 때의 반지름의 길이를 답했다.', DR), (3 * r, '둘레의 길이에 반지름을 한 번만 더했다.', MS)], sol=r'반지름의 길이를 $r$라 하면 호의 길이는 $\dfrac{@D}r$이다. 둘레의 길이는 $2r+\dfrac{@D}r\ge2\sqrt{@Q}=@L$이고 등호는 $r=@r$일 때 성립한다.'.replace('@D', str(2 * V)).replace('@Q', str(4 * V)), key='곱이 일정한 두 양수의 합은 산술평균과 기하평균의 관계로 최솟값을 구한다.', app='넓이 공식 $\\dfrac12rl$에서 호의 길이를 반지름으로 나타낸다.')
    m, n = g.choice([(1, 2), (1, 3), (2, 3)]); th = g.choice([Fr(1, 3), Fr(1, 2), Fr(2, 3), Fr(1, 4)]); R0 = g.choice([4, 6, 8, 12]); r0 = Fr(R0 * m, n); A = th * (R0 * R0 - r0 * r0) / 2; 
    if r0.denominator > 1: raise Reject
    T_ = pi(th); return O(locals(), v=3, lv=2, q=r'반지름의 길이가 $@{R0}$이고 중심각의 크기가 $@T_$인 부채꼴에서, 중심이 같고 반지름의 길이가 $@{r0}$이며 중심각의 크기가 같은 부채꼴을 잘라 냈다. 남은 부분의 넓이는?'.replace('@T_', T_), val=A, tex=pi, lo=Fr(1, 12), w=[(2 * A, '부채꼴의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (th * (R0 - r0)**2 / 2, '반지름의 차를 제곱했다.', CF), (th * R0 * R0 / 2, '잘라 낸 부분을 빼지 않았다.', '조건 누락')], sol=r'$\dfrac12\times@{R0}^2\times@X-\dfrac12\times@{r0}^2\times@X=@Y$이다.'.replace('@X', T_).replace('@Y', pi(A)), key='부채꼴의 넓이는 $\\dfrac12r^2\\theta$이다.', app='큰 부채꼴에서 작은 부채꼴을 뺀다.')


@tpl('23', E2, V2, 3, '그래프에서 삼각함수의 식 구하기', sa=True)
def trigabc(g):
    a, c = g.randint(1, 5), g.randint(-3, 4); b = g.choice([1, 2, 3, 4, Fr(1, 2)]); f = g.choice([1, 2]); per = Fr(2) / b; fn = math.sin if f == 1 else math.cos; nm = 'sin' if f == 1 else 'cos'; X = float(per) * math.pi; hi, lo_ = a + c, -a + c; V = a + b + c
    if c == 0 or hi == 0 or lo_ == 0: raise Reject
    pl = Plot(-.18 * X, 1.55 * X, min(lo_, 0) - .35 * a - .4, max(hi, 0) + .35 * a + .4, 290, 180).cross(); pl.curve(lambda x: a * fn(float(b) * x) + c, -.15 * X, 1.5 * X, n=160)
    x1 = (X / 4 if f == 1 else 0); xm = x1 + X / 2; pl.seg(0, hi, x1 + X, hi).seg(0, lo_, xm, lo_).seg(x1 + X, 0, x1 + X, hi)
    tx = lambda q: q.replace('\\dfrac', '').replace('\\', ''); sp = lambda v: ('' if v.numerator == 1 else str(v.numerator)) + 'π' + (f'/{v.denominator}' if v.denominator > 1 else '')
    if f == 1: pl.seg(x1, 0, x1, hi); pl.text(x1, 0, sp(per / 4), dy=15 if hi > 0 else -6)
    pl.text(x1 + X, 0, sp(per * Fr(5, 4) if f == 1 else per), dy=15 if hi > 0 else -6); pl.text(0, hi, str(hi), 'end', dx=-5, dy=4).text(0, lo_, str(lo_).replace('-', '−'), 'end', dx=-5, dy=4); fig = pl.out(f'최댓값 {hi}, 최솟값 {lo_}인 삼각함수의 그래프')
    B = {1: 'x', Fr(1, 2): '\\dfrac x2'}.get(b, f'{b}x')
    return O(locals(), v=f, fig=fig, q=r'함수 $y=a\@{nm} bx+c$의 그래프가 그림과 같을 때, 상수 $a,b,c$에 대하여 $a+b+c$의 값은? (단, $a>0,\; b>0$)', val=V, lo=-9, w=[(a + per + c, '주기에서 $\\pi$를 떼어 $b$의 값으로 썼다.', CF), (2 * a + b + c, '최댓값과 최솟값의 차를 $a$의 값으로 썼다.', '계산 누락'), (hi + b + c, '최댓값을 $a$의 값으로 썼다.', CF), (a + b - c, '$c$의 부호를 놓쳤다.', SG)], sol=r'최댓값 $@{hi}$, 최솟값 $@{lo_}$에서 $a+c=@{hi},\;-a+c=@{lo_}$이므로 $a=@a,\;c=@c$이다. 주기가 $@T$이므로 $\dfrac{2\pi}b=@T$에서 $b=@b$이다. 합은 $@V$이다.'.replace('@T', pi(per)), key='최댓값과 최솟값에서 $a, c$를, 주기에서 $b$를 구한다.', app='같은 높이가 되풀이되는 두 점 사이의 거리가 주기이다.')


@tpl('23', E2, V2, 3, '삼각함수의 그래프의 대칭과 근의 합', sa=True)
def trigsum(g):
    f = g.choice([1, 2, 3]); b = g.choice([1, 2, 3, 4]); k = g.choice([Fr(1, 3), Fr(1, 4), Fr(2, 3), Fr(3, 4), Fr(1, 5), Fr(2, 5)]); sg = g.choice([1, -1]); K = sg * k; B = '' if b == 1 else b
    fn = {1: math.sin, 2: math.cos}.get(f, None)
    if f < 3:
        N = 2 * b; per = Fr(2, b); ax = [(Fr(1, 2) if sg > 0 else Fr(3, 2)) / b + per * i for i in range(b)] if f == 1 else [Fr(1, b) + per * i for i in range(b)]; V = 2 * sum(ax); nm = 'sin' if f == 1 else 'cos'
        rt = []; M_ = 200000; pr = fn(0) - float(K)
        for i in range(1, 20001):
            x = 2 * math.pi * i / 20000; y = fn(b * x) - float(K)
            if pr * y < 0: rt.append(x)
            pr = y
        must(len(rt) == N and abs(sum(rt) / math.pi - float(V)) < .01)
        return O(locals(), v=f, q=r'$0\le x<2\pi$일 때, 방정식 $\@{nm} @{B}x=@K$의 모든 실근의 합은?', val=V, tex=pi, lo=Fr(1, 12), w=[(2 * ax[0], '첫 번째 주기에서 생기는 두 근만 더했다.', CA), (sum(ax), '대칭축의 $x$좌표에 2를 곱하지 않았다.', '계산 누락'), (sum(1 / Fr(b) * (Fr(1) if f == 1 else Fr(2)) for _ in range(b)) if b > 1 else V + 1, '모든 주기에서 두 근의 합이 같다고 보았다.' if b > 1 else FILL, '주기 착각'), (V + 1 if f == 2 else (Fr(3) if sg > 0 else Fr(1)) * b, FILL, SG)], sol=r'주기가 $@T$이므로 $0\le x<2\pi$에서 주기가 $@b$번 되풀이되고, 한 주기마다 근이 2개씩 있다. 두 근은 직선 $@L$에 대하여 각각 대칭이므로 합은 $@W$이다.'.replace('@T', pi(per)).replace('@L', ', '.join('x=' + pi(a) for a in ax)).replace('@W', pi(V)), key='사인함수와 코사인함수의 그래프는 최대나 최소가 되는 직선에 대하여 대칭이다.', app='근을 직접 구할 수 없으면 대칭축을 찾아 두 근의 합을 구한다.')
    n = g.randint(2, 7); V = 2 * n - 1 if n % 2 == 0 else 2 * n + 1; c = 0; h = lambda x: math.sin(math.pi * x) - x / n; pr = h(1e-6)
    for i in range(1, 40001):
        y = h(1e-6 + (n + .5) * i / 40000)
        if pr * y < 0: c += 1
        pr = y
    must(2 * c + 1 == V); pl = Plot(-n - .6, n + .6, -1.5, 1.5, 300, 130).cross(); pl.curve(lambda x: math.sin(math.pi * x), -n - .5, n + .5, n=60 * n).curve(lambda x: x / n, -n - .5, n + .5, 'c2'); fig = pl.out('사인함수의 그래프와 원점을 지나는 직선')
    return O(locals(), v=3, lv=4, fig=fig, q=r'함수 $y=\sin\pi x$의 그래프와 직선 $y=\dfrac x{@n}$의 교점의 개수는?', val=V, lo=1, w=[(V - 1, '원점을 빠뜨렸다.', CA), ((V - 1) // 2, '$x>0$인 부분만 세었다.', CA), ((V + 1) // 2, '원점과 $x>0$인 부분만 세었다.', CA), (2 * n, '주기마다 교점이 2개라고 보고 원점을 확인하지 않았다.', '세기 실수')], sol=r'주기가 2이고, 직선은 $x=@n$일 때 높이가 1이므로 $-@n\le x\le@n$에서만 만난다. $x>0$에서 교점이 $@h$개이고 원점에 대하여 대칭이므로 $2\times@h+1=@V$이다.'.replace('@h', str((V - 1) // 2)), key='사인함수의 값은 $-1$과 1 사이이므로 직선의 높이가 1이 되는 곳까지만 본다.', app='원점에 대한 대칭을 이용해 한쪽만 세고 두 배 한 뒤 원점을 더한다.')


@tpl('23', E2, V2, 3, '삼각부등식', sa=True)
def trigineq(g):
    tb = {'sin': [(Fr(1, 2), '\\dfrac12', Fr(1, 6)), (None, '\\dfrac{\\sqrt2}2', Fr(1, 4)), (None, '\\dfrac{\\sqrt3}2', Fr(1, 3))], 'cos': [(Fr(1, 2), '\\dfrac12', Fr(1, 3)), (None, '\\dfrac{\\sqrt2}2', Fr(1, 4)), (None, '\\dfrac{\\sqrt3}2', Fr(1, 6))]}; f = g.choice([1, 2, 3])
    if f == 1:
        _, t, a = g.choice(tb['sin']); sg = g.choice([1, -1]); lo_, hi = (a, 1 - a) if sg > 0 else (1 + a, 2 - a); s = f'\\sin x>{t}' if sg > 0 else f'\\sin x<-{t}'; k = g.choice([1, 2]); V = hi - lo_ if k == 1 else hi + lo_ * 2
        return O(locals(), v=1, lv=2, q=r'$0\le x<2\pi$일 때, 부등식 $@s$의 해는 $\alpha<x<\beta$이다. ' + (r'$\beta-\alpha$의 값은?' if k == 1 else r'$2\alpha+\beta$의 값은?'), val=V, tex=pi, lo=Fr(1, 12), w=[(hi if k == 1 else hi + lo_, '한쪽 경계만 답했다.' if k == 1 else '$\\alpha$를 두 배 하지 않았다.', DR), (2 - (hi - lo_) if k == 1 else 2 * hi + lo_, '부등식을 만족시키지 않는 쪽을 골랐다.' if k == 1 else '$\\alpha$와 $\\beta$를 바꾸었다.', '방향 혼동'), (lo_ if k == 1 else hi - lo_, '작은 쪽 경계를 답했다.' if k == 1 else '구하는 식을 잘못 읽었다.', DR)], sol=r'경계는 $x=@p,\; x=@q$이고, 그래프에서 부등식을 만족시키는 범위는 $@p<x<@q$이다. 구하는 값은 $@W$이다.'.replace('@p', pi(lo_)).replace('@q', pi(hi)).replace('@W', pi(V)), key='방정식의 근을 경계로 하여 그래프가 위에 있는지 아래에 있는지 본다.', app='단위원에서 $y$좌표를 보면 범위를 빨리 찾을 수 있다.')
    if f == 2:
        _, t, a = g.choice(tb['cos']); sg = g.choice([1, -1]); s = f'\\cos x<{"" if sg > 0 else "-"}{t}'; lo_, hi = (a, 2 - a) if sg > 0 else (1 - a, 1 + a); V = hi - lo_
        return O(locals(), v=2, lv=2, q=r'$0\le x<2\pi$일 때, 부등식 $@s$의 해는 $\alpha<x<\beta$이다. $\beta-\alpha$의 값은?', val=V, tex=pi, lo=Fr(1, 12), w=[(2 - V, '부등식을 만족시키지 않는 쪽을 골랐다.', '방향 혼동'), (lo_, '작은 쪽 경계를 답했다.', DR), (hi, '큰 쪽 경계를 답했다.', DR)], sol=r'경계는 $x=@p,\; x=@q$이고, 그래프에서 부등식을 만족시키는 범위는 $@p<x<@q$이다. 차는 $@W$이다.'.replace('@p', pi(lo_)).replace('@q', pi(hi)).replace('@W', pi(V)), key='방정식의 근을 경계로 하여 그래프가 위에 있는지 아래에 있는지 본다.', app='단위원에서 $x$좌표를 보면 범위를 빨리 찾을 수 있다.')
    kk = g.choice([1, 2]); sgn = g.choice([1, -1])  # 2cos²x + m sin x - ... : 2sin²x - 3 s sinx + 1<0 등
    if kk == 1: E = f'2\\cos^2x{"+" if sgn > 0 else "-"}3\\sin x-3>0'; lo_, hi = (Fr(1, 6), Fr(5, 6)) if sgn > 0 else (Fr(7, 6), Fr(11, 6)); hole = Fr(1, 2) if sgn > 0 else Fr(3, 2); T_ = f'(2\\sin x{"-" if sgn > 0 else "+"}1)(\\sin x{"-" if sgn > 0 else "+"}1)<0'; rg = '\\dfrac12<\\sin x<1' if sgn > 0 else '-1<\\sin x<-\\dfrac12'
    else: E = f'2\\sin^2x{"-" if sgn > 0 else "+"}\\cos x-1>0'; # 2-2c²∓c-1>0 → 2c²±c-1<0 → (2c∓1)(c±1)<0
    if kk == 2: lo_, hi = (Fr(1, 3), Fr(5, 3)) if sgn > 0 else (Fr(2, 3), Fr(4, 3)); hole = Fr(1) if sgn > 0 else None; rg = '-1<\\cos x<\\dfrac12' if sgn > 0 else '-\\dfrac12<\\cos x<1'; T_ = f'(2\\cos x{"-" if sgn > 0 else "+"}1)(\\cos x{"+" if sgn > 0 else "-"}1)<0'
    if kk == 2 and sgn < 0: raise Reject
    h = (lambda x: 2 * math.cos(x)**2 + sgn * 3 * math.sin(x) - 3) if kk == 1 else (lambda x: 2 * math.sin(x)**2 - math.cos(x) - 1); must(all((h(math.pi * x / 1000) > 1e-9) == (lo_ < Fr(x, 1000) < hi and Fr(x, 1000) != hole) for x in range(2000)))
    V = lo_ + hi + hole
    return O(locals(), v=3, lv=4, q=r'$0\le x<2\pi$일 때, 부등식 $@E$의 해는 $\alpha<x<\beta$ 또는 $\beta<x<\gamma$이다. $\alpha+\beta+\gamma$의 값은?', val=V, tex=pi, lo=Fr(1, 12), w=[(lo_ + hi, '중간에서 빠지는 값 $\\beta$를 더하지 않았다.', MS), (hi - lo_, '합이 아니라 차를 구했다.', DR), (V + 1, '한쪽 경계의 각을 잘못 읽었다.', '계산 확인')], sol=r'한 가지 삼각함수로 고치면 $@{T_}$이다. $@{rg}$이므로 $@p<x<@q$에서 $x=@r$만 빠진다. 합은 $@W$이다.'.replace('@p', pi(lo_)).replace('@q', pi(hi)).replace('@r', pi(hole)).replace('@W', pi(V)), key='$\\sin^2x+\\cos^2x=1$로 한 가지 삼각함수의 이차부등식을 만든다.', app='등호가 없으므로 최댓값이나 최솟값을 갖는 각이 빠지는지 본다.')


@tpl('23', E2, V2, 4, '삼각함수를 포함한 함수의 최대·최소', sa=True)
def trigmax(g):
    a = nz(g, -6, 6); c = g.randint(-4, 6); f = g.choice([1, 2]); fn = g.choice(['sin', 'cos']); ot = 'cos' if fn == 'sin' else 'sin'; h = lambda t: -t * t + a * t + 1 + c; vs = [h(Fr(-1)), h(Fr(1))] + ([h(Fr(a, 2))] if -2 <= a <= 2 else []); M_, m = max(vs), min(vs); V = M_ if f == 1 else m; E = f'\\{ot}^2x{co(a, chr(92) + fn + " x")}{co(c, "")}'; vx = h(Fr(a, 2)); ax = Fr(a, 2)
    return O(locals(), v=f, q=r'함수 $y=@E$의 ' + ('최댓값은?' if f == 1 else '최솟값은?'), val=V, lo=-99, w=[(vx, '치환한 문자의 범위가 $-1$부터 1까지임을 확인하지 않았다.', '조건 누락'), (m if f == 1 else M_, '최댓값과 최솟값을 바꾸어 구했다.', DR), (1 + c, '치환한 문자가 0일 때의 값을 구했다.', '개념 혼동'), (V - 1, '$\\@{ot}^2x=1-\\@{fn}^2x$에서 1을 빠뜨렸다.', MS)], sol=r'$\@{fn} x=t$라 하면 $-1\le t\le1$이고 $y=-t^2@T@C$이다. 축은 $t=@{ax}$이므로 $t=@Z$일 때 @{f_} $@V$를 갖는다.'.replace('@T', co(a, 't')).replace('@C', co(1 + c, '')).replace('@Z', F(next(t for t in (ax, Fr(1), Fr(-1)) if -1 <= t <= 1 and h(t) == V))).replace('@{f_}', '최댓값' if f == 1 else '최솟값'), key='$\\sin^2x+\\cos^2x=1$로 한 가지 삼각함수로 고친 뒤 치환한다.', app='치환한 문자의 범위 $-1\\le t\\le1$을 반드시 적는다.')


@tpl('23', E2, V1, 3, '사인의 제곱의 합', sa=True)
def sinsq(g):
    d = g.choice([1, 2, 3, 5, 6, 9, 10, 15]); f = g.choice([1, 2]); n = 90 // d; k = n if f == 1 else n - 1; V = sum(math.sin(math.radians(d * i))**2 for i in range(1, k + 1)); V = Fr(round(2 * V), 2); nm = g.choice(['sin', 'cos']); X = V if nm == 'sin' else (V - 1 if f == 1 else V); L = d * k
    e = Fr(n - 1, 2) + (1 if f == 1 and nm == 'sin' else 0); must(e == X)
    return O(locals(), v=f + (2 if nm == 'cos' else 0), q=r'$\@{nm}^2@d^\circ+\@{nm}^2@A^\circ+\@{nm}^2@B^\circ+\cdots+\@{nm}^2@L^\circ$의 값은?'.replace('@A', str(2 * d)).replace('@B', str(3 * d)), val=X, lo=0, w=[(X - 1 if f == 1 and nm == 'sin' else X + 1, ('$90^\\circ$에서의 값 1을 더하지 않았다.' if nm == 'sin' else '$90^\\circ$에서의 값을 0이 아니라 1로 보았다.') if f == 1 else '늘어놓지 않은 $90^\\circ$에서의 값까지 더했다.' if nm == 'sin' else '늘어놓지 않은 $0^\\circ$에서의 값까지 더했다.', CA), (2 * X, '두 개씩 묶은 쌍의 수를 두 배로 세었다.', '세기 실수'), (X - Fr(1, 2) if n % 2 == 0 else X + Fr(1, 2), '짝이 없는 $45^\\circ$에서의 값을 더하지 않았다.' if n % 2 == 0 else '한 쌍의 합을 $\\dfrac12$만큼 크게 계산했다.', CA)], sol=r'$\sin(90^\circ-\theta)=\cos\theta$이므로 합이 $90^\circ$인 두 각의 제곱을 묶으면 1이다. ' + (f'1이 되는 쌍이 {(n-1)//2}개이고 ' + (f'짝이 없는 $45^\\circ$에서 $\\dfrac12$이 남는다. ' if n % 2 == 0 else '남는 각은 없다. ')) + (f'$90^\\circ$에서의 값은 {1 if nm == "sin" else 0}이다. ' if f == 1 else '') + r'합은 $@X$이다.', key='$\\sin^2\\theta+\\sin^2(90^\\circ-\\theta)=1$이다.', app='앞뒤에서 하나씩 짝을 지어 묶는다.')


@tpl('23', E2, V3, 3, '사인법칙과 코사인법칙을 이용한 측량', sa=True)
def survey(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        A, B = g.choice([(60, 75), (75, 60), (45, 75), (75, 45), (45, 105), (105, 45), (30, 105), (120, 15)]); C = 180 - A - B; sn = {30: (1, 1), 45: (2, 1), 60: (3, 1), 120: (3, 1)}
        if C not in sn or A not in sn: raise Reject
        c = g.choice([20, 30, 40, 50, 60, 100]); n1, n2 = sn[A][0], sn[C][0]; V2 = Fr(c * c * n1, n2)
        if V2.denominator > 1: raise Reject
        V2 = int(V2); ps = [(0, 0), (c, 0)]; x = c * math.sin(math.radians(B)) / math.sin(math.radians(C)); ps.append((x * math.cos(math.radians(A)), x * math.sin(math.radians(A)))); b, X, z = tri(ps, 250, 170, 'ABC'); fig = svg(*z, b, '강 건너 지점 C와 강 이쪽의 두 지점 A, B')
        return O(locals(), v=1, fig=fig, q=r'강 건너 지점 $\mathrm{C}$까지의 거리를 알아보기 위하여 강 이쪽의 두 지점 $\mathrm{A, B}$를 정하고 재었더니 $\overline{\mathrm{AB}}=@c$ m, $\angle\mathrm{A}=@A^\circ$, $\angle\mathrm{B}=@B^\circ$이었다. 두 지점 $\mathrm{B, C}$ 사이의 거리는 몇 m인가?', val=V2, tex=lambda v: R(v), step=max(1, V2 // 6), lo=1, w=[(c * c, '두 각이 같다고 보고 $\\overline{\\mathrm{AB}}$와 같은 길이로 답했다.', '개념 혼동'), (Fr(c * c * n2, n1) if (c * c * n2) % n1 == 0 else c * c * n2, '사인의 비를 거꾸로 썼다.', '비 혼동'), (c * c * n1, '$\\sin C$로 나누지 않았다.', '계산 누락')], sol=r'$\angle\mathrm{C}=@C^\circ$이다. 사인법칙에서 $\dfrac{\overline{\mathrm{BC}}}{\sin@A^\circ}=\dfrac{@c}{\sin@C^\circ}$이므로 $\overline{\mathrm{BC}}=@L$ (m)이다.'.replace('@L', R(V2)), key='한 변과 양 끝 각을 알면 나머지 각을 구해 사인법칙을 쓴다.', app='구하는 변과 마주 보는 각이 어느 것인지 먼저 표시한다.')
    a, b = g.sample([20, 30, 40, 50, 60, 70, 80, 100, 150], 2); th = g.choice([60, 120]); s = -1 if th == 60 else 1; V2 = a * a + b * b + s * a * b; k = gcd(a, b)
    if f == 2:
        ps = [(a, 0), (0, 0), (b * math.cos(math.radians(th)), b * math.sin(math.radians(th)))]; bb, X, z = tri(ps, 250, 160, 'ACB'); fig = svg(*z, bb, '호수를 사이에 둔 두 지점 A, B와 지점 C')
        return O(locals(), v=2, fig=fig, q=r'호수의 양 끝 지점 $\mathrm{A, B}$ 사이의 거리를 알아보기 위하여 지점 $\mathrm{C}$에서 재었더니 $\overline{\mathrm{CA}}=@a$ m, $\overline{\mathrm{CB}}=@b$ m, $\angle\mathrm{ACB}=@{th}^\circ$이었다. 두 지점 $\mathrm{A, B}$ 사이의 거리는 몇 m인가?', val=V2, tex=lambda v: R(v), step=k * k, lo=1, w=[(a * a + b * b, '직각삼각형으로 보고 피타고라스 정리를 썼다.', CF), (a * a + b * b - s * a * b, '코사인의 부호를 반대로 썼다.', SG), (a * a + b * b + 2 * s * a * b, '$\\cos@{th}^\\circ$의 값을 곱하지 않았다.', '계산 누락')], sol=r'코사인법칙에서 $\overline{\mathrm{AB}}^2=@a^2+@b^2-2\times@a\times@b\times\cos@{th}^\circ=@{V2}$이므로 $\overline{\mathrm{AB}}=@L$ (m)이다.'.replace('@L', R(V2)), key='두 변과 끼인각을 알면 코사인법칙으로 나머지 변을 구한다.', app='$120^\\circ$의 코사인은 음수임에 주의한다.')
    h = g.choice([10, 12, 15, 20, 30]); al = 45; d2 = 3; f3 = g.choice([(60, 45), (45, 30), (60, 30)]); A, B = f3; ct = {60: (1, 3), 45: (1, 1), 30: (3, 1)}; r = lambda t: Fr(*ct[t]); x2, y2 = r(A) * h * h, r(B) * h * h
    # 탑 높이 h: 두 지점에서 올려본각 A,B, 각 사이 90도 → 거리
    V2 = x2 + y2
    if V2.denominator > 1: raise Reject
    V2 = int(V2)
    return O(locals(), v=3, lv=3, q=r'높이가 $@h$ m인 탑 $\mathrm{PQ}$가 지면에 수직으로 서 있다. 지면 위의 두 지점 $\mathrm{A, B}$에서 탑의 꼭대기 $\mathrm{P}$를 올려본각의 크기가 각각 $@A^\circ, @B^\circ$이고 $\angle\mathrm{AQB}=90^\circ$일 때, 두 지점 $\mathrm{A, B}$ 사이의 거리는 몇 m인가? (단, 눈높이는 무시한다.)', val=V2, tex=lambda v: R(v), step=max(1, V2 // 8), lo=1, w=[(int(y2 - x2) if y2 > x2 else 1, '두 거리의 제곱을 더하지 않고 뺐다.', SG), (2 * h * h, '두 거리가 모두 탑의 높이와 같다고 보았다.', '개념 혼동'), (4 * h * h if V2 != 4 * h * h else 5 * h * h, '탄젠트의 값을 거꾸로 썼다.', CF)], sol=r'$\overline{\mathrm{AQ}}=\dfrac{@h}{\tan@A^\circ}=@x,\;\overline{\mathrm{BQ}}=\dfrac{@h}{\tan@B^\circ}=@y$이다. $\angle\mathrm{AQB}=90^\circ$이므로 $\overline{\mathrm{AB}}=@L$ (m)이다.'.replace('@x', R(int(x2)) if x2.denominator == 1 else R(3 * int(x2 * 3), Fr(1, 3))).replace('@y', R(int(y2)) if y2.denominator == 1 else R(3 * int(y2 * 3), Fr(1, 3))).replace('@L', R(V2)), key='탑의 높이와 올려본각으로 지면 위의 거리를 구한다.', app='지면 위의 삼각형과 서 있는 삼각형을 나누어 그린다.')


@tpl('23', E2, V3, 3, '삼각형의 모양 결정')
def tritrig(g):
    I = [('$\\sin^2A+\\sin^2B=\\sin^2C$', 'RC', '사인법칙에서 $a^2+b^2=c^2$이다.'), ('$a\\sin A=b\\sin B$', 'Ec', '사인법칙에서 $a^2=b^2$이다.'), ('$\\sin A=2\\cos B\\sin C$', 'Ea', '$a=2c\\times\\dfrac{c^2+a^2-b^2}{2ca}$에서 $b^2=c^2$이다.'), ('$a\\cos B=b\\cos A$', 'Ec', '$\\dfrac{c^2+a^2-b^2}{2c}=\\dfrac{b^2+c^2-a^2}{2c}$에서 $a^2=b^2$이다.'),
         ('$a\\cos A=b\\cos B$', 'Ec|RC', '코사인법칙을 넣어 정리하면 $(a^2-b^2)(c^2-a^2-b^2)=0$이다.'), ('$c=2a\\cos B$', 'Ec', '$c=2a\\times\\dfrac{c^2+a^2-b^2}{2ca}$에서 $a^2=b^2$이다.'), ('$b=c\\cos A$', 'RC', '$b=c\\times\\dfrac{b^2+c^2-a^2}{2bc}$에서 $a^2+b^2=c^2$이다.'), ('$a\\cos B-b\\cos A=c$', 'RA', '코사인법칙을 넣어 정리하면 $\\dfrac{a^2-b^2}{c}=c$, 곧 $a^2=b^2+c^2$이다.')]
    i = g.randrange(len(I)); e, a, s = I[i]; m = dict(zip('ABC', g.sample('ABC', 3))); m.update({k.lower(): v.lower() for k, v in m.items()}); import re as _r
    mv = lambda t: _r.sub(r'(\\[a-z]+)|([A-Ca-c])', lambda k: k[1] or m[k[2]], t); nm = lambda k: {'R': lambda x: f'${x}=90^\\circ$인 직각삼각형', 'E': lambda x: '$' + '='.join(y for y in 'abc' if y != x) + '$인 이등변삼각형'}[k[0]](m[k[1]]) if k != '정' else '정삼각형'
    full = lambda k: ' 또는 '.join(map(nm, k.split('|'))); val = full(a); pool = [k for k in ('정', 'Ec', 'Ea', 'Eb', 'RC', 'RB', 'RA', 'Ec|RC') if k != a]; g.shuffle(pool); pool.sort(key=lambda k: not ('|' in a and k in a or k[0] == a[0] and '|' not in k)); e, s = mv(e), mv(s)
    why = lambda k: '세 변의 길이가 모두 같다는 조건은 나오지 않는다.' if k == '정' else '두 경우 가운데 하나를 빠뜨렸다.' if '|' in a and k in a else '정리한 식의 인수가 하나뿐이므로 두 경우로 나뉘지 않는다.' if '|' in k else '같은 두 변을 다른 두 변으로 읽었다.' if k[0] == a[0] == 'E' else '직각이 되는 각을 다른 각으로 읽었다.' if k[0] == a[0] == 'R' else '정리한 식은 두 변이 같다는 뜻이지 직각이라는 뜻이 아니다.' if a[0] == 'E' and '|' not in a else '정리한 식은 피타고라스 정리의 꼴이므로 직각을 나타낸다.' if a[0] == 'R' else '두 인수 어느 쪽에서도 나오지 않는 조건이다.'
    return dict(v=i, lv=4 if '|' in a else 3, q=f'삼각형 $\\mathrm{{ABC}}$에서 {e}가 성립할 때, 이 삼각형은 어떤 삼각형인가? (단, $a,b,c$는 각각 $A,B,C$와 마주 보는 변의 길이이다.)', val=val, wrong=[(full(k), why(k), '식의 해석') for k in pool[:4]], sol=s + f' 따라서 {val}이다.', key='사인법칙과 코사인법칙으로 각을 모두 변의 길이로 바꾼다.', app='변의 길이만 남긴 뒤 인수분해한다.')


@tpl('23', E2, V3, 4, '삼각형의 중선과 각의 이등분선', sa=True)
def median(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        b, c, a = g.choice([(b, c, a) for b in range(3, 13) for c in range(3, 13) for a in range(4, 15, 2) if b != c and abs(b - c) < a < b + c and (2 * b * b + 2 * c * c - a * a) % 4 == 0]); m = Fr(2 * b * b + 2 * c * c - a * a, 4)
        m = int(m); k = Fr(b * b + c * c - a * a, 2 * b * c); B = Fr(c * c + a * a - b * b, 2 * c * a)
        return O(locals(), v=1, q=r'$\overline{\mathrm{AB}}=@c,\;\overline{\mathrm{BC}}=@a,\;\overline{\mathrm{CA}}=@b$인 삼각형 $\mathrm{ABC}$에서 변 $\mathrm{BC}$의 중점을 $\mathrm{M}$이라 할 때, 선분 $\mathrm{AM}$의 길이는?', val=m, tex=lambda v: R(v), lo=1, step=2, w=[(b * b + c * c - Fr(a * a, 4) if a % 2 == 0 else b * b + c * c, '두 변의 제곱의 합을 2로 나누지 않았다.', '계산 누락'), (4 * m, '선분 $\\mathrm{AM}$의 길이의 두 배를 구했다.', '계산 누락'), (Fr((b + c)**2, 4) if (b + c) % 2 == 0 else (b + c)**2, '두 변의 길이의 평균으로 답했다.', '개념 혼동')], sol=r'$\cos B=\dfrac{@c^2+@a^2-@b^2}{2\times@c\times@a}=@B$이다. $\overline{\mathrm{BM}}=@h$이므로 삼각형 $\mathrm{ABM}$에서 $\overline{\mathrm{AM}}^2=@m$이다. 따라서 $\overline{\mathrm{AM}}=@L$이다.'.replace('@h', F(Fr(a, 2))).replace('@L', R(m)), key='같은 각의 코사인을 두 삼각형에서 쓴다.', app='$\\angle\\mathrm{B}$의 코사인을 먼저 구한 뒤 작은 삼각형으로 옮긴다.')
    th = g.choice([60, 120]); t_ = [(b, c) for b in range(2, 25) for c in range(2, 25) if b != c and max(b, c) < 4 * min(b, c) and (Fr(b * c, b + c).denominator < 6 if f == 2 else isqrt(b * b + c * c + (b * c if th == 120 else -b * c))**2 == b * b + c * c + (b * c if th == 120 else -b * c))]; b, c = g.choice(t_); V = Fr(b * c, b + c)
    ps = [(c, 0), (0, 0), (b * math.cos(math.radians(th)), b * math.sin(math.radians(th)))]; t = Fr(c, b + c); D = (ps[0][0] + (ps[2][0] - ps[0][0]) * float(t), ps[2][1] * float(t)); bb, X, z = tri(ps, 250, 170, 'BAC', [((0, 0), D)]); dx, dy = X(D); bb.append(txt(dx + 9, dy - 4, 'D')); fig = svg(*z, bb, '각 A의 이등분선이 변 BC와 만나는 점 D')
    if f == 2:
        n = 1 if th == 120 else 3; T_ = lambda v: R(n, v)
        return O(locals(), v=2 if th == 120 else 3, fig=fig, q=r'그림과 같이 $\overline{\mathrm{AB}}=@c,\;\overline{\mathrm{AC}}=@b,\;\angle\mathrm{A}=@{th}^\circ$인 삼각형 $\mathrm{ABC}$에서 $\angle\mathrm{A}$의 이등분선이 변 $\mathrm{BC}$와 만나는 점을 $\mathrm{D}$라 할 때, 선분 $\mathrm{AD}$의 길이는?', val=V, tex=T_, lo=0, w=[(Fr(b + c, 2), '두 변의 길이의 평균으로 답했다.', '개념 혼동'), (2 * V, '넓이를 두 삼각형으로 나눌 때 $\\dfrac12$을 한쪽에만 곱했다.', '계산 누락'), (Fr(b * c, abs(b - c)), '두 넓이를 더하지 않고 뺐다.', SG)], sol=r'$\overline{\mathrm{AD}}=x$라 하면 삼각형 $\mathrm{ABC}$의 넓이는 두 삼각형 $\mathrm{ABD, ADC}$의 넓이의 합이다. $\dfrac12\times@c\times@b\times\sin@{th}^\circ=\dfrac12x(@c+@b)\sin@H^\circ$에서 $x=@L$이다.'.replace('@H', str(th // 2)).replace('@L', T_(V)), key='각의 이등분선의 길이는 넓이를 둘로 나누어 구한다.', app='끼인각의 사인으로 넓이를 세 번 적는다.')
    BD2 = Fr(c, b + c)**2 * (b * b + c * c + (b * c if th == 120 else -b * c))
    a2 = b * b + c * c + (b * c if th == 120 else -b * c); a = isqrt(a2)
    if a * a != a2: raise Reject
    V = Fr(a * c, b + c); return O(locals(), v=4, fig=fig, q=r'그림과 같이 $\overline{\mathrm{AB}}=@c,\;\overline{\mathrm{AC}}=@b,\;\angle\mathrm{A}=@{th}^\circ$인 삼각형 $\mathrm{ABC}$에서 $\angle\mathrm{A}$의 이등분선이 변 $\mathrm{BC}$와 만나는 점을 $\mathrm{D}$라 할 때, 선분 $\mathrm{BD}$의 길이는?', val=V, lo=0, w=[(Fr(a * b, b + c), '선분 $\\mathrm{CD}$의 길이를 구했다.', DR), (Fr(a, 2), '점 $\\mathrm{D}$를 변의 중점으로 보았다.', '개념 혼동'), (a, '변 $\\mathrm{BC}$의 길이를 답했다.', DR)], sol=r'코사인법칙에서 $\overline{\mathrm{BC}}^2=@{a2}$이므로 $\overline{\mathrm{BC}}=@a$이다. 각의 이등분선의 성질에서 $\overline{\mathrm{BD}}:\overline{\mathrm{DC}}=@c:@b$이므로 $\overline{\mathrm{BD}}=@a\times\dfrac{@c}{@S}=@V$이다.'.replace('@S', str(b + c)), key='각의 이등분선은 맞은편 변을 두 변의 길이의 비로 나눈다.', app='변 $\\mathrm{BC}$를 코사인법칙으로 구한 뒤 비로 나눈다.')


@tpl('23', E2, V3, 3, '사각형의 넓이', sa=True)
def quadarea(g):
    f = g.choice([1, 2, 3]); th = g.choice([30, 45, 60, 120, 135, 150]); n = {30: 1, 150: 1, 45: 2, 135: 2, 60: 3, 120: 3}[th]; p, q = g.randint(3, 14), g.randint(3, 14)
    if f == 1:
        V = Fr(p * q, 4); return O(locals(), v=1, lv=2, q=r'두 대각선의 길이가 $@p, @q$이고 두 대각선이 이루는 각의 크기가 $@{th}^\circ$인 사각형의 넓이는?', val=V, tex=lambda v: R(n, v), lo=0, w=[(2 * V, '$\\dfrac12$을 곱하지 않았다.', '계산 누락'), (V / 2, '$\\dfrac12$을 두 번 곱했다.', '계산 확인')], sol=r'대각선에 평행한 선을 그어 만든 평행사변형의 넓이의 절반이다. $\dfrac12\times@p\times@q\times\sin@{th}^\circ=@L$이다.'.replace('@L', R(n, V)), key='대각선의 길이가 $a, b$이고 이루는 각이 $\\theta$이면 넓이는 $\\dfrac12ab\\sin\\theta$이다.', app='$\\sin(180^\\circ-\\theta)=\\sin\\theta$이므로 어느 쪽 각을 써도 같다.')
    if f == 2:
        V = Fr(p * q, 2); d2 = p * p + q * q
        return O(locals(), v=2, lv=2, q=r'$\overline{\mathrm{AB}}=@p,\;\overline{\mathrm{BC}}=@q,\;\angle\mathrm{B}=@{th}^\circ$인 평행사변형 $\mathrm{ABCD}$의 넓이는?', val=V, tex=lambda v: R(n, v), lo=0, w=[(V / 2, '삼각형 $\\mathrm{ABC}$의 넓이만 구했다.', CA), (2 * V, '$\\sin@{th}^\\circ$의 값에서 분모 2를 빠뜨렸다.', '계산 누락')], sol=r'삼각형 $\mathrm{ABC}$의 넓이의 두 배이므로 $@p\times@q\times\sin@{th}^\circ=@L$이다.'.replace('@L', R(n, V)), key='평행사변형의 넓이는 이웃한 두 변의 길이와 끼인각의 사인의 곱이다.', app='대각선으로 나눈 두 삼각형은 합동이다.')
    # 원에 내접하는 사각형 A=60/120
    a, b, c = [g.randint(2, 9) for _ in range(3)]; A = g.choice([60, 120]); s = 1 if A == 120 else -1; bd = a * a + b * b + s * a * b; ds = [d for d in range(1, 20) if c * c + d * d - s * c * d == bd]
    if not ds: raise Reject
    d = ds[0]; V = Fr(a * b + c * d, 4); C = 180 - A
    return O(locals(), v=3, lv=4, q=r'원에 내접하는 사각형 $\mathrm{ABCD}$에서 $\overline{\mathrm{AB}}=@a,\;\overline{\mathrm{DA}}=@b,\;\overline{\mathrm{BC}}=@c,\;\overline{\mathrm{CD}}=@d$이고 $\angle\mathrm{A}=@A^\circ$일 때, 사각형 $\mathrm{ABCD}$의 넓이는?', val=V, tex=lambda v: R(3, v), lo=0, w=[(Fr(a * b, 4), '삼각형 $\\mathrm{ABD}$의 넓이만 구했다.', CA), (Fr(c * d, 4), '삼각형 $\\mathrm{BCD}$의 넓이만 구했다.', CA), (2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락')], sol=r'원에 내접하므로 $\angle\mathrm{C}=@C^\circ$이다. 두 삼각형 $\mathrm{ABD, BCD}$의 넓이의 합은 $\dfrac12\times@a\times@b\times\sin@A^\circ+\dfrac12\times@c\times@d\times\sin@C^\circ=@L$이다.'.replace('@L', R(3, V)), key='원에 내접하는 사각형은 마주 보는 두 각의 크기의 합이 $180^\\circ$이다.', app='대각선 하나로 두 삼각형으로 나눈다.')


@tpl('23', E2, V3, 3, '세 변의 비와 코사인', sa=True)
def cosratio(g):
    f = g.choice([1, 2]); a, b, c = sorted(g.sample(range(2, 10), 3))
    if a + b <= c or gcd(gcd(a, b), c) > 1: raise Reject
    ks = {'A': Fr(b * b + c * c - a * a, 2 * b * c), 'B': Fr(a * a + c * c - b * b, 2 * a * c), 'C': Fr(a * a + b * b - c * c, 2 * a * b)}
    if f == 1:
        V = ks['C']; return O(locals(), v=1, q=r'삼각형 $\mathrm{ABC}$에서 $\sin A:\sin B:\sin C=@a:@b:@c$일 때, 세 내각 중 가장 큰 각의 크기를 $\theta$라 하자. $\cos\theta$의 값은?', val=V, lo=-9, w=[(-V, '코사인법칙에서 빼는 변을 거꾸로 놓았다.', SG), (ks['A'], '가장 작은 각의 코사인을 구했다.', DR), (ks['B'], '가운데 크기의 각의 코사인을 구했다.', DR), (2 * V, '분모의 2를 빠뜨렸다.', '계산 누락')], sol=r'사인법칙에서 세 변의 길이의 비가 $@a:@b:@c$이다. 가장 긴 변과 마주 보는 각이 가장 크므로 $\cos\theta=\dfrac{@a^2+@b^2-@c^2}{2\times@a\times@b}=@V$이다.', key='사인의 비는 마주 보는 변의 길이의 비와 같다.', app='비를 그대로 변의 길이로 놓아도 코사인의 값은 같다.')
    x, y, z = b + c, c + a, a + b; k = g.choice([1, 2]) ; V = ks['A']; 
    return O(locals(), v=2, lv=4, q=r'삼각형 $\mathrm{ABC}$의 세 변의 길이 $a, b, c$에 대하여 $(b+c):(c+a):(a+b)=@x:@y:@z$일 때, $\cos A$의 값은?', val=V, lo=-9, w=[(ks['B'], '$\\cos B$의 값을 구했다.', DR), (ks['C'], '$\\cos C$의 값을 구했다.', DR), (Fr(y * y + z * z - x * x, 2 * y * z), '주어진 비를 세 변의 길이의 비로 썼다.', '조건 해석')], sol=r'세 식을 더하면 $a+b+c$가 $@s$에 해당하므로 $a:b:c=@a:@b:@c$이다. $\cos A=\dfrac{@b^2+@c^2-@a^2}{2\times@b\times@c}=@V$이다.'.replace('@s', str(a + b + c)), key='두 변의 합의 비가 주어지면 모두 더해 세 변의 비를 구한다.', app='세 식을 더한 뒤 하나씩 뺀다.')


# ── 수열 ────────────────────────────────────────
@tpl('23', E3, W1, 2, '등차중항과 등비중항', sa=True)
def seqmean(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        r = g.choice([2, 3, -2]); a = g.randint(1, 6); y = a * r; z = a * r * r; x = 2 * a - y  # x,a,y 등차 / a,y,z 등비
        if x == a: raise Reject
        V = y + z; return O(locals(), v=1, q=r'세 수 $@x, @a, p$가 이 순서대로 등차수열을 이루고, 세 수 $@a, p, q$가 이 순서대로 등비수열을 이룰 때, $p+q$의 값은?', val=V, lo=-99, w=[(y + 2 * y - a, '둘째 조건도 등차수열로 보았다.', CF), (z, '$q$의 값만 구했다.', DR), (y * z, '합이 아니라 곱을 구했다.', DR), (y + y * r + a, '공비를 곱하지 않고 더했다.', CF)], sol=r'$2\times@a=@x+p$에서 $p=@y$이다. $p^2=@{aq}$에서 $q=@z$이다. 합은 $@V$이다.'.replace('@{aq}', co(a, 'q', True)), key='등차중항은 $2b=a+c$, 등비중항은 $b^2=ac$이다.', app='아는 값이 많은 조건부터 푼다.')
    if f == 2:
        a, d = g.randint(-2, 6), g.randint(1, 5); s, p = 3 * a, a * (a * a - d * d)
        if a == 0: raise Reject
        V = a + d; Q = (a - d)**2 + a * a + V * V; t = g.choice([0, 1]); X = V if t == 0 else Q
        return O(locals(), v=2, lv=3, q=r'등차수열을 이루는 세 수의 합이 $@s$이고 곱이 $@p$일 때, 이 세 수' + (' 중 가장 큰 수는?' if t == 0 else '의 제곱의 합은?'), val=X, lo=-99, w=[(a, '가운데 수를 답했다.', DR), (a - d if t == 0 else 3 * a * a, '가장 작은 수를 답했다.' if t == 0 else '세 수를 모두 가운데 수로 보았다.', DR), (a + d * d if t == 0 else s * s, '공차를 구할 때 제곱근을 구하지 않았다.' if t == 0 else '합을 그대로 제곱했다.', '제곱근 누락' if t == 0 else CF)], sol=r'세 수를 $a-d,\;a,\;a+d$로 놓으면 $3a=@s$에서 $a=@a$이다. $@a(@A-d^2)=@p$에서 $d^2=@D$이므로 세 수는 $@l, @a, @V$이다.'.replace('@A', str(a * a)).replace('@D', str(d * d)).replace('@l', F(a - d)) + ('' if t == 0 else f' 제곱의 합은 ${Q}$이다.'), key='등차수열을 이루는 세 수는 $a-d, a, a+d$로 놓는다.', app='합의 조건이 가운데 수를 바로 알려 준다.')
    b, r = g.randint(2, 6), g.choice([2, 3, Fr(3, 2)]); x, z = Fr(b) / r, b * r
    if x.denominator > 1 or z.denominator if isinstance(z, Fr) and z.denominator > 1 else x.denominator > 1: raise Reject
    s, p = x + b + z, b**3; return O(locals(), v=3, lv=3, q=r'등비수열을 이루는 서로 다른 세 실수의 합이 $@s$이고 곱이 $@p$일 때, 이 세 수 중 가장 큰 수는?', val=Fr(z), lo=1, w=[(b, '가운데 수를 답했다.', DR), (x, '가장 작은 수를 답했다.', DR), (Fr(s, 3), '세 수의 평균을 답했다.', '개념 혼동')], sol=r'세 수를 $\dfrac br,\;b,\;br$로 놓으면 곱이 $b^3=@p$이므로 $b=@b$이다. 나머지 두 수는 합이 $@m$, 곱이 $@q$이므로 $@x, @z$이다.'.replace('@m', F(x + z)).replace('@q', str(b * b)), key='등비수열을 이루는 세 수의 곱은 가운데 수의 세제곱이다.', app='곱의 조건이 가운데 수를 바로 알려 준다.')


@tpl('23', E3, W1, 3, '일정한 개수씩 묶은 합', sa=True)
def blocksum(g):
    f = g.choice([1, 2, 3]); n = g.choice([3, 4, 5, 10])
    if f == 1:
        a, d = g.randint(-5, 8), nz(g, -4, 5); S_ = lambda k: Fr(k * (2 * a + (k - 1) * d), 2); x, y, V = S_(n), S_(2 * n), S_(3 * n)
        return O(locals(), v=1, q=r'등차수열 $\{a_n\}$의 첫째항부터 제$n$항까지의 합을 $S_n$이라 하자. $S_{@n}=@x,\; S_{@m}=@y$일 때, $S_{@l}$의 값은?'.replace('@m', str(2 * n)).replace('@l', str(3 * n)), val=V, lo=-999, w=[(2 * y - x, '합이 일정하게 늘어난다고 보았다.', '개념 혼동'), (x + y, '두 합을 더했다.', '개념 혼동'), (y - x + (y - 2 * x), '마지막 묶음의 합만 구했다.', DR)], sol=r'$@n$개씩 묶은 합 $S_{@n},\; S_{@m}-S_{@n},\; S_{@l}-S_{@m}$은 이 순서대로 등차수열을 이룬다. $@x,\;@p$이므로 다음은 $@q$이고 $S_{@l}=@y+@!q=@V$이다.'.replace('@m', str(2 * n)).replace('@l', str(3 * n)).replace('@p', F(y - x)).replace('@!q', f'({F(2*(y-x)-x)})' if 2 * (y - x) - x < 0 else F(2 * (y - x) - x)).replace('@q', F(2 * (y - x) - x)), key='등차수열에서 같은 개수씩 묶은 합도 등차수열을 이룬다.', app='$S_{3n}=3(S_{2n}-S_n)$으로 바로 계산할 수도 있다.')
    r = g.choice([2, 3, -2, 4, 5, -3]); x = g.choice([1, 2, 3, 4, 5, 6, 7, 10]); y = x * (1 + r); V = x * (1 + r + r * r)
    if f == 2: return O(locals(), v=2, q=r'등비수열 $\{a_n\}$의 첫째항부터 제$n$항까지의 합을 $S_n$이라 하자. $S_{@n}=@x,\; S_{@m}=@y$일 때, $S_{@l}$의 값은?'.replace('@m', str(2 * n)).replace('@l', str(3 * n)), val=V, lo=-999, w=[(3 * (y - x), '등차수열의 성질을 썼다.', CF), (y * (1 + r), '$S_n$ 자체가 등비수열을 이룬다고 보았다.', '개념 혼동'), (x * r * r, '마지막 묶음의 합만 구했다.', DR)], sol=r'$@n$개씩 묶은 합 $S_{@n},\; S_{@m}-S_{@n},\; S_{@l}-S_{@m}$은 이 순서대로 등비수열을 이룬다. $@x,\;@p$이므로 다음은 $@q$이고 $S_{@l}=@V$이다.'.replace('@m', str(2 * n)).replace('@l', str(3 * n)).replace('@p', F(y - x)).replace('@q', F(x * r * r)), key='등비수열에서 같은 개수씩 묶은 합도 등비수열을 이룬다.', app='첫째 묶음에 대한 둘째 묶음의 비가 공비 구실을 한다.')
    q = g.choice([2, 3]); a = g.randint(1, 5); k = g.randint(3, 6); S1, S2 = Fr(a * (q**(2 * k) - 1), q * q - 1), Fr(a * q * (q**(2 * k) - 1), q * q - 1); N = 2 * k; V = q
    if S1.denominator > 1 or S2 > 5000: raise Reject
    return O(locals(), v=3, lv=3, q=r'항의 개수가 짝수인 등비수열이 있다. 홀수 번째 항의 합이 $@{S1}$, 짝수 번째 항의 합이 $@{S2}$이고 첫째항이 $@a$일 때, 이 수열의 항의 개수는?', val=N, lo=1, w=[(k, '홀수 번째 항의 개수만 구했다.', CA), (N + 2, '한 쌍을 더 세었다.', '세기 실수'), (q, '공비를 답했다.', DR)], sol=r'짝수 번째 항의 합은 홀수 번째 항의 합의 $r$배이므로 공비는 $@q$이다. 전체 합이 $@T$이므로 $@Z=@T$에서 $@q^n=@U$이고 $n=@N$이다.'.replace('@Z', (f'{a}({q}^n-1)' if a > 1 else f'{q}^n-1') if q == 2 else f'\\dfrac{{{a if a > 1 else ""}({q}^n-1)}}{{{q}-1}}').replace('@T', F(S1 + S2)).replace('@U', str(q**N)), key='등비수열에서 짝수 번째 항의 합은 홀수 번째 항의 합에 공비를 곱한 것이다.', app='두 합의 비로 공비부터 구한다.')


@tpl('23', E3, W1, 3, '원리합계와 등비수열', sa=True)
def savings(g):
    p, n, z = g.choice([(2, 10, 1.22), (3, 10, 1.34), (4, 10, 1.48), (5, 10, 1.63), (5, 20, 2.65), (3, 20, 1.81), (6, 10, 1.79), (2, 20, 1.49), (4, 20, 2.19)]); f = g.choice([1, 2]); a = g.choice([10, 20, 30, 50, 100]); r = Fr(p, 100); Z = Fr(str(z)); A = a * (Z - 1) / r; B = A * (1 + r); V = B if f == 1 else A; o = A if f == 1 else B
    if V.denominator > 1: raise Reject
    t = '매년 초' if f == 1 else '매년 말'; s = f'\\dfrac{{{a}\\times1.0{p}(1.0{p}^{{{n}}}-1)}}{{1.0{p}-1}}' if f == 1 else f'\\dfrac{{{a}(1.0{p}^{{{n}}}-1)}}{{1.0{p}-1}}'
    return O(locals(), v=f, q=r'연이율이 $@p\%$이고 1년마다 복리로 계산하는 적금에 올해부터 @t에 $@a$만 원씩 $@n$년 동안 적립할 때, $@n$년째 말의 원리합계는 몇 만 원인가? (단, $1.0@p^{@n}=@z$로 계산한다.)', val=V, lo=1, step=Fr(a, 1), w=[(o, '적립하는 때가 연초인지 연말인지 반대로 보고 계산했다.', DR), (a * n * (1 + r * n), '복리가 아니라 단리로 계산했다.', '개념 혼동'), (a * n, '이자를 더하지 않았다.', '조건 누락'), (a * Z * n, '모든 적립금에 $@n$년 동안의 이자를 붙였다.', '개념 혼동')], sol=r'적립금마다 이자가 붙은 햇수가 달라 원리합계는 등비수열의 합이 된다. $@s=@V$ (만 원)이다.', key='연초에 적립하면 마지막 적립금에도 1년 이자가 붙고, 연말에 적립하면 붙지 않는다.', app='수직선에 적립하는 때를 표시해 첫째항을 정한다.')


@tpl('23', E3, W1, 3, '도형에서 찾는 등비수열', sa=True)
def geomfig(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a = g.choice([8, 16, 32, 12, 24]); n = g.randint(4, 7); V = Fr(a * a, 2**(n - 1)); b = []; s, x0, y0 = 150, 15, 15; ps = [(x0, y0), (x0 + s, y0), (x0 + s, y0 + s), (x0, y0 + s)]
        for i in range(4): b.append(path(ps + [ps[0]])); ps = [((ps[j][0] + ps[(j + 1) % 4][0]) / 2, (ps[j][1] + ps[(j + 1) % 4][1]) / 2) for j in range(4)]
        fig = svg(180, 180, b, '정사각형의 각 변의 중점을 이어 만든 정사각형을 되풀이한 그림')
        return O(locals(), v=1, fig=fig, q=r'그림과 같이 한 변의 길이가 $@a$인 정사각형의 각 변의 중점을 이어 두 번째 정사각형을 만들고, 두 번째 정사각형의 각 변의 중점을 이어 세 번째 정사각형을 만든다. 이와 같은 과정을 되풀이할 때, $@n$번째 정사각형의 넓이는?', val=V, lo=0, w=[(V / 2, '항의 번호를 하나 크게 세었다.', '세기 실수'), (Fr(a * a, 4**(n - 1)), '넓이의 비를 $\\dfrac14$로 보았다.', '비 혼동'), (2 * V, '항의 번호를 하나 작게 세었다.', '세기 실수')], sol=r'중점을 이어 만든 정사각형의 넓이는 바로 앞 정사각형의 $\dfrac12$이다. 첫째항이 $@A$, 공비가 $\dfrac12$인 등비수열이므로 제$@n$항은 $@A\times\left(\dfrac12\right)^{@m}=@V$이다.'.replace('@A', str(a * a)).replace('@m', str(n - 1)), key='이어지는 두 도형의 넓이의 비가 공비이다.', app='첫 번째와 두 번째만 비교해 비를 정한다.')
    if f == 2:
        n = g.randint(3, 6); a = g.choice([1, 2, 3]); k = g.choice([(3, 4, '선분을 3등분하여 가운데 부분을 없애고 그 자리에 한 변의 길이가 같은 두 선분을 붙이는'), ]); V = Fr(4, 3)**n * a * 3; m = 3 * 4**n
        return O(locals(), v=2, q=r'한 변의 길이가 $@a$인 정삼각형에서 시작하여, 도형을 이루는 모든 선분을 3등분하고 가운데 부분을 한 변으로 하는 정삼각형을 바깥쪽에 그린 뒤 그 가운데 부분을 지우는 과정을 되풀이한다. 이 과정을 $@n$번 했을 때 만들어지는 도형의 변의 개수는?', val=m, lo=1, w=[(3 * 4**(n - 1), '과정을 한 번 적게 세었다.', '세기 실수'), (4**n, '처음 변이 3개인 것을 곱하지 않았다.', '계산 누락'), (3 * 3**n, '변 하나가 3개로 바뀐다고 보았다.', '비 혼동'), (3 * 4 * n, '거듭제곱을 곱셈으로 계산했다.', CF)], sol=r'과정을 한 번 할 때마다 변 하나가 4개로 바뀐다. 처음 변이 3개이므로 $@n$번 한 뒤에는 $3\times4^{@n}=@m$개이다.', key='한 번의 과정에서 개수가 몇 배가 되는지가 공비이다.', app='처음 상태가 첫째항인지, 한 번 한 뒤가 첫째항인지 구별한다.')
    h = g.choice([81, 243, 64, 128, 32]); r = {81: Fr(2, 3), 243: Fr(2, 3), 64: Fr(1, 2), 128: Fr(1, 2), 32: Fr(3, 4)}[h]; n = g.randint(2, 4); V = h * r**n
    if V.denominator > 1 or h == 32 and n > 2: raise Reject
    U_ = h + 2 * sum(h * r**i for i in range(1, n)); 
    if g.random() < .5: return O(locals(), v=3, lv=2, q=r'떨어진 높이의 $@r$만큼 튀어 오르는 공을 높이 $@h$ cm에서 떨어뜨렸다. 이 공이 $@n$번째로 튀어 오른 높이는 몇 cm인가?', val=V, lo=0, w=[(V / r, '한 번 적게 튀어 오른 높이를 구했다.', '세기 실수'), (V * r, '한 번 더 튀어 오른 높이를 구했다.', '세기 실수'), (h * r * n, '거듭제곱을 곱셈으로 계산했다.', CF)], sol=r'한 번 튀어 오를 때마다 높이가 $@r$배가 된다. $@h\times\left(@r\right)^@n=@V$ (cm)이다.', key='첫 번째로 튀어 오른 높이가 이미 한 번 곱해진 값이다.', app='처음 높이와 첫 번째로 튀어 오른 높이를 구별한다.')
    return O(locals(), v=4, lv=4, q=r'떨어진 높이의 $@r$만큼 튀어 오르는 공을 높이 $@h$ cm에서 떨어뜨렸다. 이 공이 바닥에 $@n$번째로 닿을 때까지 움직인 거리는 몇 cm인가?', val=U_, lo=1, step=2, w=[(sum(h * r**i for i in range(n)), '올라간 거리를 더하지 않았다.', MS), (2 * sum(h * r**i for i in range(n)), '처음 떨어진 거리까지 두 번 더했다.', CA), (U_ + 2 * V, '한 번 더 튀어 오른 거리까지 더했다.', '세기 실수')], sol=r'처음에 $@h$ cm를 내려오고, 그 뒤에는 튀어 오른 높이만큼 올라갔다 내려온다. $@h+2\times(@L)=@{U_}$ (cm)이다.'.replace('@L', '+'.join(F(h * r**i) for i in range(1, n))), key='처음 떨어질 때만 한 번, 그 뒤에는 오르내리는 거리를 두 번씩 더한다.', app='움직인 길을 그림으로 그려 몇 번 더하는지 센다.')


@tpl('23', E3, W1, 3, '두 등차수열에 공통인 항', sa=True)
def commonterm(g):
    p, q = g.sample([3, 4, 5, 6, 7, 8], 2); a, b = g.randint(1, p), g.randint(1, q); N = g.choice([100, 150, 200]); X = [x for x in range(1, N + 1) if x >= a and x >= b and (x - a) % p == 0 and (x - b) % q == 0]; f = g.choice([1, 2, 3]); L = p * q // gcd(p, q)
    if len(X) < 3: raise Reject
    V = len(X) if f == 1 else sum(X) if f == 2 else X[0] + 9 * L; A, B = P([p, a - p], 'n'), P([q, b - q], 'n'); t = {1: f'{N} 이하인 항의 개수는?', 2: f'{N} 이하인 모든 항의 합은?', 3: '10번째 항은?'}[f]; na = len([x for x in range(a, N + 1, p)])
    w = {1: [(N // L + 1 if N // L + 1 != V else N // L - 1, '첫 공통항이 어디서 시작하는지 확인하지 않았다.', '조건 확인'), (N // (p * q) if gcd(p, q) > 1 else V + 1, '공차를 두 공차의 곱으로 보았다.' if gcd(p, q) > 1 else FILL, '개념 혼동'), (na, '한 수열의 항만 세었다.', '조건 누락')], 2: [(sum(X) - X[-1], '마지막 항을 빠뜨렸다.', '세기 실수'), (len(X), '항의 개수를 답했다.', DR), (sum(X) + X[-1] + L, '범위를 넘는 항까지 더했다.', '경계 확인')], 3: [(X[0] + 10 * L, '공차를 9번이 아니라 10번 더했다.', '세기 실수'), (X[0] + 9 * (p + q), '두 공차의 합을 공차로 보았다.', '개념 혼동'), (9 * L, '첫째항을 더하지 않았다.', MS)]}[f]
    s = {1: f'$ {X[0]}+(n-1)\\times{L}\\le{N}$에서 항은 ${V}$개이다.', 2: f'이 중 ${N}$보다 크지 않은 항은 ${", ".join(map(str, X[:3]))}, \\cdots, {X[-1]}$로 ${len(X)}$개이고 합은 ${V}$이다.', 3: f'10번째 항은 ${X[0]}+9\\times{L}={V}$이다.'}[f].replace('$ ', '$')
    return O(locals(), v=f, q=r'일반항이 각각 $a_n=@A,\; b_n=@B$인 두 수열 $\{a_n\}, \{b_n\}$에 공통으로 들어 있는 수를 작은 수부터 차례로 나열한 수열에서 @t', val=V, lo=1, w=w, sol=r'공통인 첫 항은 $@h$이고, 그다음부터는 두 공차 $@p, @q$의 최소공배수 $@L$만큼씩 커진다. '.replace('@h', str(X[0])) + s, key='두 등차수열에 공통인 항은 두 공차의 최소공배수를 공차로 하는 등차수열이다.', app='두 수열을 몇 항 적어 처음으로 겹치는 수를 찾는다.')


@tpl('23', E3, W2, 3, '로그와 수열의 합', sa=True)
def logseq(g):
    f = g.choice([1, 2, 3]); b = g.choice([2, 3])
    if f == 1:
        e0, d = g.randint(0, 3), g.choice([1, 2, 3]); n = g.choice([5, 8, 10, 12]); V = sum(e0 + d * k for k in range(n)); a, r = b**e0, b**d
        return O(locals(), v=1, q=r'첫째항이 $@a$이고 공비가 $@r$인 등비수열 $\{a_n\}$에 대하여 $\displaystyle\sum_{k=1}^{@n}\log_{@b}a_k$의 값은?', val=V, lo=0, w=[(e0 + d * (n - 1), '마지막 항의 로그만 구했다.', MS), (V + n * d, '항의 번호를 하나 크게 보아 $\\log_{@b}a_k$를 구했다.', '계산 확인'), (d * n * (n - 1) // 2 if e0 else d * n * (n + 1), '첫째항의 로그를 더하지 않았다.' if e0 else '합의 공식에서 2로 나누지 않았다.', '계산 누락')], sol=r'$a_k=@b^{@E}$이므로 $\log_{@b}a_k=@E$이다. 이것은 첫째항이 $@{e0}$, 공차가 $@d$인 등차수열이고 합은 $@V$이다.'.replace('@E', P([d, e0 - d], 'k')), key='등비수열의 항에 로그를 잡으면 등차수열이 된다.', app='항을 밑이 $@b$인 거듭제곱으로 고친다.')
    n = g.choice([7, 15, 31, 63]) if b == 2 else g.choice([8, 26, 80])
    if f == 2:
        V = round(math.log(n + 1, b)); return O(locals(), v=2, q=r'$\displaystyle\sum_{k=1}^{@n}\log_{@b}\left(1+\dfrac1k\right)$의 값은?', val=V, lo=0, w=[(n + 1, '진수를 답했다.', DR), (V + 1, '곱의 마지막 분자를 하나 크게 보았다.', '세기 실수'), (V - 1, '첫 항을 빠뜨렸다.', MS)], sol=r'$1+\dfrac1k=\dfrac{k+1}k$이므로 합은 $\log_{@b}\left(\dfrac21\times\dfrac32\times\cdots\times\dfrac{@m}{@n}\right)=\log_{@b}@m=@V$이다.'.replace('@m', str(n + 1)), key='로그의 합은 진수의 곱의 로그이다.', app='곱에서 이어지는 분모와 분자가 지워진다.')
    c = g.choice([1, 2, 3]); n = g.choice([10, 12, 20]); V = Fr(n * (n + 1), 2) * c + 0; m = g.randint(1, 4); S_ = lambda k: k * k * m; 
    d = g.randint(1, 4); e = g.randint(0, 3); q = g.randint(4, 9); V = b**(d * (q - 1) + e)
    if V > 3000: raise Reject
    Sn = f'{co(Fr(d, 2), "n^2", True)}{co(Fr(2 * e - d, 2), "n")}'; prev = lambda k: Fr(d, 2) * k * k + Fr(2 * e - d, 2) * k
    return O(locals(), v=3, lv=4, q=r'모든 항이 양수인 수열 $\{a_n\}$이 모든 자연수 $n$에 대하여 $\displaystyle\sum_{k=1}^{n}\log_{@b}a_k=@{Sn}$을 만족시킬 때, $a_{@q}$의 값은?', val=V, lo=1, w=[(d * (q - 1) + e, '$\\log_{@b}a_{@q}$의 값을 답했다.', DR), (V * b**d if V * b**d < 90000 else V + 1, '항의 번호를 하나 크게 보았다.', '계산 확인'), (Fr(V, b**d), '항의 번호를 하나 작게 보았다.', '계산 확인')], sol=r'$\log_{@b}a_{@q}$은 제$@q$항까지의 합에서 제$@p$항까지의 합을 뺀 값이므로 $@x-@!y=@z$이다. 따라서 $a_{@q}=@b^{@z}=@V$이다.'.replace('@p', str(q - 1)).replace('@x', F(prev(q))).replace('@!y', F(prev(q - 1)) if prev(q - 1) >= 0 else f'({F(prev(q-1))})').replace('@z', str(d * (q - 1) + e)), key='합이 주어지면 이웃한 두 합의 차가 항이다.', app='로그를 잡은 값을 새 수열로 보고 항을 구한다.')


@tpl('23', E3, W2, 3, '묶음으로 나누어 규칙을 찾는 수열', sa=True)
def groupseq(g):
    f = g.choice([1, 2, 3]); m = g.randint(7, 14); k = g.randint(2, m - 1)
    if f == 1:
        N = m * (m - 1) // 2 + k; V = k; return O(locals(), v=1, q=r'수열 $1,\;1,\;2,\;1,\;2,\;3,\;1,\;2,\;3,\;4,\;\cdots$의 제$@N$항은?', val=V, lo=1, w=[(m, '몇 번째 묶음인지를 답했다.', DR), (k - 1 if k > 2 else k + 2, '묶음 안에서의 순서를 하나 작게 세었다.', '세기 실수'), (k + 1, '묶음 안에서의 순서를 하나 크게 세었다.', '세기 실수')], sol=r'$(1),\;(1,2),\;(1,2,3),\;\cdots$으로 묶으면 제$@l$묶음까지 항이 $@T$개이다. 제$@N$항은 제$@m$묶음의 $@k$번째 항이므로 $@k$이다.'.replace('@l', str(m - 1)).replace('@T', str(m * (m - 1) // 2)), key='묶음에 든 항의 개수의 합으로 어느 묶음인지 찾는다.', app='$\\dfrac{n(n+1)}2$이 주어진 번호를 넘지 않는 가장 큰 $n$을 찾는다.')
    if f == 2:
        p, q = k, m + 1 - k; g_ = gcd(p, q); N = m * (m - 1) // 2 + p; V = N
        if g_ > 1: raise Reject
        return O(locals(), v=2, lv=4, q=r'수열 $\dfrac11,\;\dfrac12,\;\dfrac21,\;\dfrac13,\;\dfrac22,\;\dfrac31,\;\dfrac14,\;\dfrac23,\;\dfrac32,\;\dfrac41,\;\cdots$에서 $\dfrac{@p}{@q}$가 처음으로 나타나는 것은 제 몇 항인가?', val=V, lo=1, w=[(m * (m - 1) // 2 + q, '묶음 안에서의 순서를 분모로 세었다.', '조건 확인'), (m * (m + 1) // 2, '묶음의 마지막 항의 번호를 답했다.', DR), (V - m + 1, '앞 묶음의 수를 하나 적게 세었다.', '세기 실수')], sol=r'분자와 분모의 합이 같은 것끼리 묶으면 $\dfrac{@p}{@q}$는 합이 $@s$인 제$@m$묶음에 있다. 앞의 묶음까지 $@T$개이고, 묶음 안에서 $@p$번째이므로 제$@V$항이다.'.replace('@s', str(p + q)).replace('@T', str(m * (m - 1) // 2)), key='분자와 분모의 합이 같은 것끼리 묶는다.', app='묶음 안에서 분자가 1부터 차례로 커지는 것을 이용한다.')
    n = g.randint(6, 12); V = n * (n - 1) // 2 * 2 + 1 + 2 * (k - 1); k = g.randint(1, n); V = n * (n - 1) + 1 + 2 * (k - 1); X = n**3; h = g.choice([0, 1]); 
    if h: return O(locals(), v=3, lv=4, q=r'홀수를 $(1),\;(3,5),\;(7,9,11),\;(13,15,17,19),\;\cdots$와 같이 묶을 때, 제$@n$묶음에 들어 있는 모든 수의 합은?', val=X, lo=1, w=[(n * n, '묶음의 첫 수를 1로 보고 홀수를 $@n$개 더했다.', '개념 혼동'), ((n * (n + 1) // 2)**2, '첫 묶음부터 제$@n$묶음까지의 합을 구했다.', DR), (n * (n * (n - 1) + 1), '모든 수를 묶음의 첫 수로 보고 더했다.', '계산 누락')], sol=r'앞 묶음까지 홀수가 $@T$개이므로 제$@n$묶음의 첫 수는 $@a$이다. 첫째항이 $@a$, 공차가 2인 등차수열의 $@n$개 항의 합은 $@X$이다.'.replace('@T', str(n * (n - 1) // 2)).replace('@a', str(n * (n - 1) + 1)), key='묶음의 첫 수가 전체에서 몇 번째 수인지 먼저 구한다.', app='첫 수와 항의 개수를 알면 등차수열의 합으로 끝난다.')
    return O(locals(), v=4, q=r'홀수를 $(1),\;(3,5),\;(7,9,11),\;(13,15,17,19),\;\cdots$와 같이 묶을 때, 제$@n$묶음의 $@k$번째 수는?', val=V, lo=1, w=[(V + 2, '묶음 안에서의 순서를 하나 크게 세었다.', '세기 실수'), (V - 2, '묶음 안에서의 순서를 하나 작게 세었다.', '세기 실수'), (n * (n - 1) // 2 + k, '전체에서 몇 번째 수인지를 답했다.', DR)], sol=r'앞 묶음까지 홀수가 $@T$개이므로 구하는 수는 전체에서 $@U$번째 홀수이다. $2\times@U-1=@V$이다.'.replace('@T', str(n * (n - 1) // 2)).replace('@U', str(n * (n - 1) // 2 + k)), key='묶음에 든 수의 개수의 합으로 전체에서의 순서를 구한다.', app='$m$번째 홀수는 $2m-1$이다.')


@tpl('23', E3, W2, 4, '등차수열과 등비수열의 곱의 합', sa=True)
def arigeo(g):
    r = g.choice([2, 3]); p, q = g.choice([(1, 0), (2, -1), (1, 1), (2, 1), (3, -1)]); n = g.randint(4, 7 if r == 2 else 5); V = sum((p * k + q) * r**k for k in range(1, n + 1)); f = 1 if r == 2 else 2; E = P([p, q], 'k'); last = (p * n + q) * r**(n + 1); G_ = sum(p * r**k for k in range(2, n + 1)); a1 = (p + q) * r
    must((a1 + G_ - last) == V * (1 - r)); E_ = f'({E})' if q or p != 1 else E
    return O(locals(), v=f, q=r'$\displaystyle\sum_{k=1}^{@n}@{E_}\times@r^k$의 값은?', val=V, lo=1, w=[(last - V if last - V > 0 else V + r, '곱한 식의 마지막 항에서 부호를 놓쳤다.', SG), (sum(p * k + q for k in range(1, n + 1)) * sum(r**k for k in range(1, n + 1)), '두 수열의 합을 각각 구해 곱했다.', '개념 혼동'), ((p * n + q) * r**n, '마지막 항만 계산했다.', MS), (V - (p * n + q) * r**n, '마지막 항을 빠뜨렸다.', MS)], sol=r'합을 $S$라 하고 양변에 $@r$을 곱한 식을 뺀다. $S-@{r}S=@{a1}+@G-@{last}=@D$이므로 $S=@V$이다.'.replace('@G', f'({"+".join(str(p * r**k) for k in range(2, n + 1))})').replace('@D', str(V * (1 - r))), key='등비수열의 공비를 곱한 식을 한 칸 밀어 뺀다.', app='항의 수가 적으면 하나씩 적어 더해 확인한다.')


@tpl('23', E3, W2, 3, '합의 기호를 이용한 여러 가지 합', sa=True)
def sigapp(g):
    f = g.choice([1, 2, 3, 4]); n = g.randint(8, 20); s1, s2 = n * (n + 1) // 2, n * (n + 1) * (2 * n + 1) // 6
    if f == 1: V = n * (n + 1) * (n + 2) // 6; must(V == sum(k * (n + 1 - k) for k in range(1, n + 1))); return O(locals(), v=1, q=r'$1\times@n+2\times@m+3\times@l+\cdots+@n\times1$의 값은?'.replace('@m', str(n - 1)).replace('@l', str(n - 2)), val=V, lo=1, w=[(n * s1 - s2, '제$k$항을 $k(@n-k)$로 썼다.', '계산 확인'), (s2, '두 수가 모두 커진다고 보고 제곱의 합을 구했다.', '개념 혼동'), ((n + 1) * s1, '$k^2$의 합을 빼지 않았다.', MS)], sol=r'제$k$항은 $k(@N-k)$이다. $\displaystyle\sum_{k=1}^{@n}(@{N}k-k^2)=@N\times@{s1}-@{s2}=@V$이다.'.replace('@N', str(n + 1)).replace('@{N}', str(n + 1)), key='제$k$항을 $k$의 식으로 나타내는 것이 첫 단계이다.', app='첫 항과 마지막 항을 넣어 제$k$항의 식이 맞는지 확인한다.')
    if f == 2: V = n * (n + 1) * (n + 2) // 6; return O(locals(), v=2, q=r'$1+(1+2)+(1+2+3)+\cdots+(1+2+3+\cdots+@n)$의 값은?', val=V, lo=1, w=[(2 * V, '제$k$항에서 2로 나누지 않았다.', '계산 누락'), (s1, '마지막 괄호의 합만 구했다.', DR), (s2, '제$k$항을 $k^2$으로 보았다.', '계산 확인')], sol=r'제$k$항은 $\dfrac{k(k+1)}2$이다. $\dfrac12\displaystyle\sum_{k=1}^{@n}(k^2+k)=\dfrac12(@{s2}+@{s1})=@V$이다.', key='제$k$항이 다시 합이면 그 합을 먼저 $k$의 식으로 고친다.', app='안쪽 합부터 정리한다.')
    if f == 3:
        a, b = g.randint(2, 9), g.randint(-5, 5); x, y = g.randint(5, 30), g.randint(20, 90); c = g.choice([1, 2, 3]); n = 10; V = y + 2 * c * x + n * c * c
        return O(locals(), v=3, lv=2, q=r'$\displaystyle\sum_{k=1}^{10}a_k=@x,\;\sum_{k=1}^{10}a_k^2=@y$일 때, $\displaystyle\sum_{k=1}^{10}(a_k+@c)^2$의 값은?', val=V, lo=1, w=[(y + 2 * c * x + c * c, '상수항을 10번 더하지 않고 한 번만 더했다.', '계산 누락'), (y + c * x + n * c * c, '전개할 때 $2a_k\\times@c$에서 2를 빠뜨렸다.', CF), (y + n * c * c, '일차항을 빠뜨렸다.', MS)], sol=r'$(a_k+@c)^2=a_k^2+@A+@B$이므로 $@y+@C\times@x+10\times@B=@V$이다.'.replace('@A', co(2 * c, 'a_k', True)).replace('@B', str(c * c)).replace('@C', str(2 * c)), key='합의 기호는 항마다 나누어 쓸 수 있고, 상수는 항의 개수만큼 더한다.', app='전개한 뒤 항마다 나누어 계산한다.')
    t = g.choice([4, 5, 6, 8]); r = 2; m = g.randint(3, 6); V = sum(sum(i * j for j in range(1, i + 1)) for i in range(1, m + 1)); W = sum(i * m * (m + 1) // 2 for i in range(1, m + 1))
    return O(locals(), v=4, lv=4, q=r'$\displaystyle\sum_{i=1}^{@m}\left(\sum_{j=1}^{i}ij\right)$의 값은?', val=V, lo=1, w=[(W, '안쪽 합의 끝을 $i$가 아니라 $@m$으로 보았다.', DR), (sum(i * (i + 1) // 2 for i in range(1, m + 1)), '안쪽 합에서 $i$를 곱하지 않았다.', '계산 누락'), (sum(i * i * i for i in range(1, m + 1)), '안쪽 합을 $i^3$으로 보았다.', '계산 확인')], sol=r'안쪽 합에서 $i$는 상수이므로 $\displaystyle\sum_{j=1}^{i}ij=i\times\dfrac{i(i+1)}2$이다. $i=1$부터 $@m$까지 넣어 더하면 $@L=@V$이다.'.replace('@L', '+'.join(str(i * i * (i + 1) // 2) for i in range(1, m + 1))), key='안쪽 합에서는 바깥쪽 문자를 상수로 본다.', app='안쪽부터 차례로 정리한다.')


@tpl('23', E3, W2, 3, '나머지로 이루어진 수열의 합', sa=True)
def remseq(g):
    f = g.choice([1, 2])
    if f == 1: b, m = g.choice([(3, 10), (7, 10), (2, 10), (2, 7), (3, 7), (8, 10), (2, 5), (3, 5), (5, 7), (4, 7), (5, 13), (3, 13)]); h = lambda n: pow(b, n, m); d = f'${b}^n$을 ${m}$으로 나누었을 때의 나머지'
    else: m = g.choice([4, 5, 6, 7]); k = g.choice([1, 2]); h = lambda n: (n * n + k * n) % m; d = f'$n^2{co(k, "n")}$을 ${m}$으로 나누었을 때의 나머지'
    N = g.randint(20, 60); sq_ = [h(n) for n in range(1, 60)]; per = next(p for p in range(1, 30) if all(sq_[i] == sq_[i + p] for i in range(28)))
    if per < 3: raise Reject
    V = sum(h(n) for n in range(1, N + 1)); c = sum(sq_[:per]); q, r = divmod(N, per); L = ', '.join(map(str, sq_[:per]))
    if q < 2: raise Reject
    return O(locals(), v=f, q=r'자연수 $n$에 대하여 @{d}를 $a_n$이라 할 때, $\displaystyle\sum_{k=1}^{@N}a_k$의 값은?', val=V, lo=1, w=[(q * c, '되풀이되는 묶음만 더하고 남은 항을 더하지 않았다.' if r else FILL, MS), ((q + 1) * c, '남은 항이 묶음을 다 채운다고 보았다.', '세기 실수'), (V - h(N), '마지막 항을 빠뜨렸다.', MS)], sol=r'$a_1, a_2, a_3, \cdots$을 구하면 $@L$이 되풀이되고 한 묶음의 합은 $@c$이다. $@N=@{per}\times@q@R$이므로 합은 $@q\times@c@S=@V$이다.'.replace('@R', f'+{r}' if r else '').replace('@S', ('+(' + '+'.join(map(str, sq_[:r])) + ')' if r > 1 else f'+{sq_[0]}') if r else ''), key='나머지로 만든 수열은 몇 개의 값이 되풀이된다.', app='되풀이되는 묶음의 합을 구한 뒤 남은 항을 더한다.')


@tpl('23', E3, W2, 4, '이차방정식의 근으로 이루어진 수열', sa=True)
def rootsum(g):
    f = g.choice([1, 2, 3]); n = g.choice([8, 9, 10, 12, 15, 20])
    if f == 1:
        a, b = g.choice([(1, 1), (2, 1), (1, 2), (3, 1), (2, 3)]); V = sum((a * k)**2 - 2 * b * k for k in range(1, n + 1)); A = co(a, 'n', True) if a > 1 else 'n'; s2, s1 = n * (n + 1) * (2 * n + 1) // 6, n * (n + 1) // 2
        return O(locals(), v=1, q=r'자연수 $n$에 대하여 $x$에 대한 이차방정식 $x^2-@{A}x+@B=0$의 두 근을 $\alpha_n,\beta_n$이라 할 때, $\displaystyle\sum_{k=1}^{@n}(\alpha_k^2+\beta_k^2)$의 값은?'.replace('@B', co(b, 'n', True)), val=V, lo=-999, w=[(a * a * s2, '$2\\alpha_k\\beta_k$를 빼지 않았다.', MS), (a * a * s2 + 2 * b * s1, '$2\\alpha_k\\beta_k$를 더했다.', SG), (a * a * s2 - b * s1, '$2\\alpha_k\\beta_k$에서 2를 빠뜨렸다.', CF)], sol=r'$\alpha_k+\beta_k=@U,\;\alpha_k\beta_k=@W$이므로 $\alpha_k^2+\beta_k^2=@X$이다. 합은 $@p\times@{s2}-@q\times@{s1}=@V$이다.'.replace('@U', co(a, 'k', True)).replace('@W', co(b, 'k', True)).replace('@X', f'{co(a*a, "k^2", True)}-{2*b}k').replace('@p', str(a * a)).replace('@q', str(2 * b)), key='근과 계수의 관계로 제$k$항을 $k$의 식으로 바꾼다.', app='두 근을 직접 구하지 않는다.')
    if f == 2:
        c = g.choice([1, 2, 3, 4]); V = Fr(c * n, n + 1) ; return O(locals(), v=2, q=r'자연수 $n$에 대하여 $x$에 대한 이차방정식 $x^2-@{c}x+n(n+1)=0$의 두 근을 $\alpha_n,\beta_n$이라 할 때, $\displaystyle\sum_{k=1}^{@n}\left(\dfrac1{\alpha_k}+\dfrac1{\beta_k}\right)$의 값은?'.replace('-1x', '-x').replace('@{c}x', co(c, 'x', True)), val=V, lo=0, w=[(Fr(n, n + 1) if c > 1 else Fr(1, n + 1), '분자 $@c$를 곱하지 않았다.' if c > 1 else '첫 항이 아니라 마지막 항만 남긴 값을 답했다.', '계산 누락'), (Fr(c * (n + 1), n), '분모와 분자를 바꾸었다.', CF), (c * n, '분모를 곱하지 않았다.', '계산 누락')], sol=r'$\dfrac1{\alpha_k}+\dfrac1{\beta_k}=\dfrac{\alpha_k+\beta_k}{\alpha_k\beta_k}=\dfrac{@c}{k(k+1)}=@D\left(\dfrac1k-\dfrac1{k+1}\right)$이다. 더하면 $@D\left(1-\dfrac1{@m}\right)=@V$이다.'.replace('@D', '' if c == 1 else str(c)).replace('@m', str(n + 1)), key='두 근의 역수의 합은 합을 곱으로 나눈 것이다.', app='분모가 이웃한 두 수의 곱이면 부분분수로 나눈다.')
    c = g.randint(1, 3); V = sum((k * k + k) + c * (2 * k + 1) + c * c for k in range(1, n + 1)); s2, s1 = n * (n + 1) * (2 * n + 1) // 6, n * (n + 1) // 2
    return O(locals(), v=3, lv=3, q=r'자연수 $n$에 대하여 $x$에 대한 이차방정식 $x^2-(2n+1)x+n(n+1)=0$의 두 근을 $\alpha_n,\beta_n$이라 할 때, $\displaystyle\sum_{k=1}^{@n}(\alpha_k+@c)(\beta_k+@c)$의 값은?', val=V, lo=1, w=[(s2 + s1 + n * c * c, '전개할 때 나오는 일차항을 빠뜨렸다.', MS), (V - n * c * c, '상수항을 항의 개수만큼 더하지 않았다.', MS), (s2 + s1, '$\\alpha_k\\beta_k$의 합만 구했다.', MS)], sol=r'$\alpha_k+\beta_k=2k+1,\;\alpha_k\beta_k=k(k+1)$이므로 $(\alpha_k+@c)(\beta_k+@c)=@X$이다. $k=1$부터 $@n$까지 더하면 $@V$이다.'.replace('@X', P([1, 1 + 2 * c, c + c * c], 'k')), key='근과 계수의 관계로 제$k$항을 $k$의 식으로 바꾼다.', app='두 근이 $k, k+1$임을 알아보면 더 빠르다.')


@tpl('23', E3, W3, 4, '수학적 귀납법의 빈칸')
def induct(g):
    f = g.choice([1, 2, 3, 4]); T3 = lambda a, b: f'(가) ${a}$, (나) ${b}$'
    if f == 1:
        q = '다음은 모든 자연수 $n$에 대하여 등식 $1^2+2^2+3^2+\\cdots+n^2=\\dfrac{n(n+1)(2n+1)}6$이 성립함을 수학적 귀납법으로 증명하는 과정이다. (가), (나)에 알맞은 식은?'; pas = '<p>(ⅰ) $n=1$일 때, (좌변)$=1$, (우변)$=1$이므로 성립한다.</p><p>(ⅱ) $n=k$일 때 성립한다고 가정하면 $1^2+2^2+\\cdots+k^2=\\dfrac{k(k+1)(2k+1)}6$이다. 양변에 (가) 를 더하면</p><p>$1^2+2^2+\\cdots+k^2+$ (가) $=\\dfrac{(k+1)($ (나) $)}6=\\dfrac{(k+1)(k+2)(2k+3)}6$이다.</p><p>따라서 $n=k+1$일 때도 성립한다.</p>'.replace('\\dfrac{(k+1)($ (나) $)}6', '\\dfrac16(k+1)\\times$ (나) $')
        A = T3('(k+1)^2', '(2k^2+7k+6)'); w = [(T3('(k+1)^2', '(2k^2+k+1)'), '$(k+1)^2$에 6을 곱하지 않고 묶었다.', '계산 누락'), (T3('k+1', '(2k^2+7k+6)'), '더해야 할 다음 항은 제곱한 수이다.', '항 확인'), (T3('k^2', '(2k^2+7k+6)'), '$n=k$일 때의 마지막 항을 다시 더했다.', '항 확인'), (T3('(k+1)^2', '(2k^2+6k+6)'), '$k(2k+1)+6(k+1)$에서 $k$를 빠뜨렸다.', MS)]; s = '$n=k+1$일 때 새로 더해지는 항은 $(k+1)^2$이다. $\\dfrac{k(k+1)(2k+1)}6+(k+1)^2=\\dfrac16(k+1)\\{k(2k+1)+6(k+1)\\}=\\dfrac16(k+1)(2k^2+7k+6)$이다.'
    elif f == 2:
        r = g.choice([2, 3, 4, 5]); m = r + g.choice([1, 2, 3, 5]); d = m - r; q = f'다음은 모든 자연수 $n$에 대하여 ${m}^n-{r}^n$이 ${d}$의 배수임을 수학적 귀납법으로 증명하는 과정이다. (가), (나)에 알맞은 식은?'
        if d == 1: raise Reject
        pas = f'<p>(ⅰ) $n=1$일 때, ${m}-{r}={d}$이므로 성립한다.</p><p>(ⅱ) $n=k$일 때 성립한다고 가정하면 ${m}^k-{r}^k={d}N$ ($N$은 자연수)으로 놓을 수 있다. 이때</p><p>${m}^{{k+1}}-{r}^{{k+1}}={m}({d}N+{r}^k)-{r}^{{k+1}}={d}($ (가) $)+$ (나) $\\times{r}^k={d}($ (가) $+{r}^k)$이다.</p><p>따라서 $n=k+1$일 때도 ${d}$의 배수이다.</p>'
        A = T3(f'{m}N', f'{d}'); w = [(T3(f'{r}N', f'{d}'), f'$N$이 들어 있는 항에는 ${m}$이 곱해져 있다.', '계산 확인'), (T3(f'{m}N', f'{m}'), f'${m}\\times{r}^k$에서 ${r}^{{k+1}}={r}\\times{r}^k$을 빼지 않았다.', '계산 누락'), (T3('N', f'{d}'), f'$N$에 ${m}$을 곱하지 않았다.', '계산 누락'), (T3(f'{m}N', f'{r}'), f'${r}^k$의 계수는 ${m}-{r}$이다.', '계산 확인')]; s = f'${m}^k={d}N+{r}^k$을 넣으면 ${m}\\times{d}N+{m}\\times{r}^k-{r}\\times{r}^k={d}\\times{m}N+{d}\\times{r}^k$이다.'
    elif f == 3:
        h = g.choice([2, 3]); q = f'다음은 $n\\ge2$인 모든 자연수 $n$에 대하여 부등식 $(1+h)^n>1+nh$가 성립함을 수학적 귀납법으로 증명하는 과정이다. (가), (나)에 알맞은 식은? (단, $h>0$)'
        pas = '<p>(ⅰ) $n=2$일 때, $(1+h)^2=1+2h+h^2>1+2h$이므로 성립한다.</p><p>(ⅱ) $n=k$ ($k\\ge2$)일 때 성립한다고 가정하면 $(1+h)^k>1+kh$이다. 양변에 (가) 를 곱하면</p><p>$(1+h)^{k+1}>(1+kh)(1+h)=1+(k+1)h+$ (나) $>1+(k+1)h$이다.</p><p>따라서 $n=k+1$일 때도 성립한다.</p>'
        A = T3('1+h', 'kh^2'); w = [(T3('1+h', 'h^2'), '$kh\\times h$에서 $k$를 빠뜨렸다.', MS), (T3('h', 'kh^2'), '$(1+h)^{k+1}$이 되려면 $1+h$를 곱해야 한다.', '항 확인'), (T3('(1+h)^k', 'kh^2'), '이미 있는 거듭제곱을 다시 곱했다.', '항 확인'), (T3('1+h', '(k+1)h^2'), '$h$의 계수를 $h^2$의 계수로 썼다.', '계산 확인')]; s = '양변에 $1+h$를 곱하면 $(1+kh)(1+h)=1+h+kh+kh^2=1+(k+1)h+kh^2$이다.'
    else:
        a = g.choice([1, 2, 3]); q = '다음은 모든 자연수 $n$에 대하여 등식 $1\\times2+2\\times3+\\cdots+n(n+1)=\\dfrac{n(n+1)(n+2)}3$가 성립함을 수학적 귀납법으로 증명하는 과정이다. (가), (나)에 알맞은 식은?'
        pas = '<p>(ⅰ) $n=1$일 때, (좌변)$=2$, (우변)$=2$이므로 성립한다.</p><p>(ⅱ) $n=k$일 때 성립한다고 가정하고 양변에 (가) 를 더하면</p><p>$1\\times2+2\\times3+\\cdots+k(k+1)+$ (가) $=\\dfrac{k(k+1)(k+2)}3+$ (가) $=(k+1)(k+2)\\times$ (나) 이다.</p><p>이 식은 $\\dfrac{(k+1)(k+2)(k+3)}3$과 같으므로 $n=k+1$일 때도 성립한다.</p>'
        A = T3('(k+1)(k+2)', '\\left(\\dfrac k3+1\\right)'); w = [(T3('k(k+1)', '\\left(\\dfrac k3+1\\right)'), '$n=k$일 때의 마지막 항을 다시 더했다.', '항 확인'), (T3('(k+1)(k+2)', '\\left(\\dfrac k3+3\\right)'), '묶어 낸 뒤 남는 수는 3이 아니라 1이다.', '계산 확인'), (T3('(k+1)(k+2)', '\\dfrac{k+1}3'), '1을 더할 때 분모 3으로 통분하지 않았다.', '계산 누락'), (T3('(k+2)(k+3)', '\\left(\\dfrac k3+1\\right)'), '$n=k+1$일 때의 마지막 항보다 하나 뒤의 항을 더했다.', '항 확인')]; s = '$n=k+1$일 때 새로 더해지는 항은 $(k+1)(k+2)$이다. 이것으로 묶으면 $(k+1)(k+2)\\left(\\dfrac k3+1\\right)$이다.'
    return dict(v=f, lv={1: 4, 2: 4, 3: 3, 4: 4}[f], q=q, pas=pas, val=A, wrong=w, sol=s, key='$n=k$일 때 성립한다는 가정을 써서 $n=k+1$일 때의 식을 만든다.', app='빈칸 앞뒤의 식을 전개해 비교한다.')


@tpl('23', E3, W3, 3, '같은 값이 되풀이되는 수열', sa=True)
def cycrec(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a, b = nz(g, -6, 9), nz(g, -6, 9); s = [a, b]
        for i in range(400): s.append(s[-1] - s[-2])
        N = g.randint(20, 200); t = g.choice([0, 1]); V = s[N - 1] if t == 0 else sum(s[:N]); r = N % 6; L = ', '.join(map(str, s[:6]))
        return O(locals(), v=1 + 3 * t, lv=3 + t, q=r'수열 $\{a_n\}$이 $a_1=@a,\;a_2=@b$이고 모든 자연수 $n$에 대하여 $a_{n+2}=a_{n+1}-a_n$을 만족시킬 때, ' + (r'$a_{@N}$의 값은?' if t == 0 else r'$\displaystyle\sum_{k=1}^{@N}a_k$의 값은?'), val=V, lo=-99, w=([(x, '되풀이되는 간격 6으로 나눈 나머지를 다시 확인한다.', '주기 착각') for x in dict.fromkeys((s[N], s[N + 1], s[N - 2])) if x != V][:3] if t == 0 else [(0, '한 묶음의 합이 0이라는 것만 쓰고 남은 항을 더하지 않았다.', MS), (sum(s[:N + 1]), '항을 하나 더 더했다.', '세기 실수'), (sum(s[:N - 1]), '항을 하나 적게 더했다.', '세기 실수')]), sol=r'차례로 구하면 $@L$이고 6개씩 되풀이된다. ' + (r'$@N$을 6으로 나눈 나머지가 $@r$이므로 $a_{@N}=@V$이다.' if t == 0 else r'한 묶음의 합은 0이고 $@N$을 6으로 나눈 나머지가 $@r$이므로 앞의 $@r$개를 더한 $@V$이다.' if r else r'한 묶음의 합은 0이고 $@N$은 6의 배수이므로 합은 0이다.'), key='점화식을 몇 번 써 보면 처음 두 항이 다시 나타난다.', app='되풀이되는 간격으로 나눈 나머지를 구한다.')
    if f == 2:
        E, h, per = g.choice([('\\dfrac{1}{1-a_n}', lambda x: 1 / (1 - x), 3), ('\\dfrac{a_n-1}{a_n+1}', lambda x: (x - 1) / (x + 1), 4), ('\\dfrac{1+a_n}{1-a_n}', lambda x: (1 + x) / (1 - x), 4), ('1-\\dfrac1{a_n}', lambda x: 1 - 1 / x, 3)]); s = [Fr(g.choice([2, 3, 4, 5, -2, -3]))]
        for _ in range(8): s.append(h(s[-1]))
        N = g.randint(20, 150); V = s[(N - 1) % per]; a = s[0]; L = ', '.join(F(x) for x in s[:per])
        return O(locals(), v=2, q=r'수열 $\{a_n\}$이 $a_1=@a$이고 모든 자연수 $n$에 대하여 $a_{n+1}=@E$을 만족시킬 때, $a_{@N}$의 값은?', val=V, lo=-9, w=[(x, '되풀이되는 간격 @{per}으로 나눈 나머지를 다시 확인한다.', '주기 착각') for x in s[:per] if x != V] + [(-V, '부호를 놓쳤다.', SG)], sol=r'차례로 구하면 $@L$이고 $@{per}$개씩 되풀이된다. $@N$을 $@{per}$로 나눈 나머지가 $@r$이므로 $a_{@N}=@V$이다.'.replace('@r', str(N % per)), key='점화식을 몇 번 써 보면 첫째항이 다시 나타난다.', app='일반항을 구하려 하지 말고 항을 차례로 적는다.')
    a, d, k = g.randint(5, 15), g.choice([2, 3, 4]), g.choice([1, 2]); s = [a]  # a_{n+1} = a_n - d (a_n>0), a_n + p (≤0)
    p = g.randint(d + 1, 9)
    for _ in range(300): s.append(s[-1] - d if s[-1] > 0 else s[-1] + p)
    st = next(i for i in range(60) if any(s[i] == s[j] for j in range(i + 1, i + 40))); per = next(j for j in range(1, 40) if s[st] == s[st + j]); N = g.randint(30, 100); V = s[N - 1]
    if per < 3 or per > 9 or st + per > 14: raise Reject
    must(all(s[i] == s[i + per] for i in range(st, 200))); L = ', '.join(map(str, s[:st + per]))
    return O(locals(), v=3, lv=4, q=r'수열 $\{a_n\}$이 $a_1=@a$이고 모든 자연수 $n$에 대하여 $a_{n+1}=\begin{cases}a_n-@d&(a_n>0)\\a_n+@p&(a_n\le0)\end{cases}$를 만족시킬 때, $a_{@N}$의 값은?', val=V, lo=-99, w=[(x, '되풀이가 시작되는 항과 간격을 다시 확인한다.', '주기 착각') for x in dict.fromkeys((s[N], s[N - 2], s[N + 1])) if x != V][:3], sol=r'차례로 구하면 $@L$이고, 제$@S$항부터 $@{per}$개씩 되풀이된다. $@N-@S=@D$를 $@{per}$로 나눈 나머지가 $@r$이므로 $a_{@N}=a_{@M}=@V$이다.'.replace('@S', str(st + 1)).replace('@D', str(N - st - 1)).replace('@r', str((N - st - 1) % per)).replace('@M', str(st + 1 + (N - st - 1) % per)), key='조건에 따라 식이 달라지는 점화식은 항을 차례로 적어 되풀이되는 곳을 찾는다.', app='어디서부터 되풀이되는지, 몇 개씩 되풀이되는지 나누어 적는다.')


@tpl('23', E3, W3, 3, '규칙을 점화식으로 나타내기', sa=True)
def figrec(g):
    f = g.choice([1, 2, 3, 4])
    if f == 1:
        k = g.choice([(3, '정삼각형', 2), (4, '정사각형', 3), (6, '정육각형', 5)]); a, nm, d = k; n = g.randint(15, 60); V = a + d * (n - 1); b = []
        for i in range(4):
            x = 16 + i * 40
            if a == 4: b.append(path([(x, 20), (x + 40, 20), (x + 40, 60), (x, 60), (x, 20)]))
            elif a == 3: y1, y2 = (60, 25) if i % 2 == 0 else (25, 60); b.append(path([(x * .5 + 20, y1), (x * .5 + 60, y1), (x * .5 + 40, y2), (x * .5 + 20, y1)]))
            else: b.append(path([(x + 0, 25 + 10), (x + 20, 20), (x + 40, 35), (x + 40, 60), (x + 20, 75), (x, 60), (x, 35)]))
        fig = svg(200, 90, b, f'{nm}을 옆으로 이어 붙인 모양')
        return O(locals(), v=1, lv=2, fig=fig, q=r'그림과 같이 길이가 같은 막대로 @{nm}을 옆으로 이어 붙인 모양을 만든다. @{nm} $@n$개를 이어 붙이는 데 필요한 막대의 개수는?', val=V, lo=1, w=[(a * n, '이웃한 도형이 막대 하나를 함께 쓰는 것을 생각하지 않았다.', '중복 세기'), (V + d, '도형을 하나 더 세었다.', '세기 실수'), (d * n, '첫 도형에 막대가 하나 더 필요하다는 것을 빠뜨렸다.', MS)], sol=r'도형을 하나 늘릴 때마다 막대가 $@d$개씩 더 필요하므로 $a_{n+1}=a_n+@d,\;a_1=@a$이다. $a_{@n}=@a+@d\times@m=@V$이다.'.replace('@m', str(n - 1)), key='한 단계 늘어날 때 더해지는 개수를 세면 점화식이 나온다.', app='처음 세 단계의 개수를 적어 차를 확인한다.')
    n = g.randint(6, 14)
    if f == 2: V = n * (n + 1) // 2 + 1; return O(locals(), v=2, lv=4, q=r'한 평면 위에 어느 두 직선도 평행하지 않고 어느 세 직선도 한 점에서 만나지 않도록 직선 $n$개를 그을 때 나누어지는 영역의 개수를 $a_n$이라 하자. $a_{@n}$의 값은?', val=V, lo=1, w=[(2 * n, '직선 하나가 언제나 영역을 두 개씩 늘린다고 보았다.', '개념 혼동'), (V - 1, '직선이 없을 때의 영역 하나를 더하지 않았다.', MS), (n * (n - 1) // 2 + 1, '새 직선이 만드는 영역의 수를 하나씩 적게 세었다.', '세기 실수'), (2**n if n < 8 else n * n, '직선을 하나 그을 때마다 영역이 두 배가 된다고 보았다.' if n < 8 else '영역의 수를 직선의 수의 제곱으로 보았다.', '개념 혼동')], sol=r'$n+1$번째 직선은 앞의 직선 $n$개와 만나 $n+1$개의 부분으로 나뉘므로 $a_{n+1}=a_n+n+1$이다. $a_1=2$이므로 $a_{@n}=2+(2+3+\cdots+@n)=@V$이다.', key='새 직선이 지나는 영역마다 영역이 하나씩 늘어난다.', app='직선이 1개, 2개, 3개일 때를 그려 규칙을 확인한다.')
    if f == 3: V = n * (n - 1) // 2; X = n * (n - 3) // 2; return O(locals(), v=3, q=r'$n$명이 서로 한 번씩 악수를 할 때 악수한 횟수를 $a_n$이라 하면 $a_{n+1}=a_n+f(n)$이 성립한다. $a_{@n}+f(@n)$의 값은? (단, $n\ge2$)', val=V + n, lo=1, w=[(V, '$f(@n)$을 더하지 않았다.', MS), (V + n - 1, '$f(n)=n-1$로 보았다. 새로 온 사람은 이미 있던 $n$명과 악수한다.', '조건 해석'), (V + n + 1, '$f(n)=n+1$로 보았다. 자기 자신과는 악수하지 않는다.', '조건 해석')], sol=r'한 사람이 더 오면 이미 있던 $n$명과 악수하므로 $f(n)=n$이다. $a_{@n}=\dfrac{@n\times@m}2=@V$이므로 합은 $@W$이다.'.replace('@m', str(n - 1)).replace('@W', str(V + n)), key='한 사람이 더해질 때 늘어나는 횟수가 $f(n)$이다.', app='2명, 3명, 4명일 때를 직접 세어 확인한다.')
    a, p, q = g.choice([(100, 20, 10), (200, 25, 30), (80, 50, 20), (160, 50, 40), (100, 50, 30), (240, 25, 20)]); n = g.randint(2, 3); s = [Fr(a)]
    for _ in range(4): s.append(s[-1] * (1 - Fr(p, 100)) + q)
    V = s[n]
    if V.denominator > 1: raise Reject
    r = 1 - Fr(p, 100); return O(locals(), v=4, lv=3, q=r'물 $@a$ L가 들어 있는 물통에서 하루에 물의 $@p\%$를 쓰고 $@q$ L를 다시 채운다. 이 과정을 $n$번 되풀이한 뒤 남아 있는 물의 양을 $a_n$ L라 할 때, $a_{@n}$의 값은?', val=V, lo=0, w=[(s[n - 1], '과정을 한 번 적게 했다.', '세기 실수'), (s[n + 1], '과정을 한 번 더 했다.', '세기 실수'), (a + n * (q - Fr(a * p, 100)), '날마다 같은 양을 쓴다고 보았다.', '개념 혼동')], sol=r'$a_{n+1}=@r a_n+@q$이고 $a_1=@A$이다. 차례로 구하면 $a_{@n}=@V$이다.'.replace('@A', F(s[1])), key='앞의 양에서 다음의 양을 구하는 식이 점화식이다.', app='몇 번 되풀이하지 않으면 차례로 계산하는 것이 빠르다.')


@tpl('23', E3, W3, 4, '합과 항 사이의 관계식', sa=True)
def snrec(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        k = g.randint(1, 6); n = g.randint(4, 8); V = k * 2**(n - 1); return O(locals(), v=1, q=r'수열 $\{a_n\}$의 첫째항부터 제$n$항까지의 합 $S_n$이 모든 자연수 $n$에 대하여 $S_n=2a_n-@k$를 만족시킬 때, $a_{@n}$의 값은?', val=V, lo=1, w=[(2 * V, '항의 번호를 하나 크게 세었다.', '세기 실수'), (2 * V - k, '$S_{@n}$의 값을 답했다.', DR), (Fr(V, 2), '항의 번호를 하나 작게 세었다.', '세기 실수'), (k + 2 * (n - 1), '등차수열로 보았다.', '개념 혼동')], sol=r'$n=1$이면 $a_1=2a_1-@k$에서 $a_1=@k$이다. $a_{n+1}=S_{n+1}-S_n=2a_{n+1}-2a_n$에서 $a_{n+1}=2a_n$이다. $a_{@n}=@k\times2^{@m}=@V$이다.'.replace('@m', str(n - 1)), key='$a_{n+1}=S_{n+1}-S_n$으로 $S_n$을 없앤다.', app='첫째항은 $S_1=a_1$로 구한다.')
    if f == 2:
        a, r = g.randint(1, 5), g.choice([1, 2, 3]); n = g.randint(4, 6); s = [a]
        for _ in range(8): s.append(r * sum(s))
        V = s[n - 1]; return O(locals(), v=2, q=r'수열 $\{a_n\}$이 $a_1=@a$이고 모든 자연수 $n$에 대하여 $a_{n+1}=@M S_n$을 만족시킬 때, $a_{@n}$의 값은? (단, $S_n$은 첫째항부터 제$n$항까지의 합이다.)'.replace('@M ', '' if r == 1 else str(r)), val=V, lo=1, w=[(V * (r + 1), '항의 번호를 하나 크게 세었다.', '세기 실수'), (a * (r + 1)**(n - 1), f'첫째항부터 공비가 ${r+1}$인 등비수열로 보았다. $a_2={r*a}$이다.', '조건 확인'), (sum(s[:n]), '$S_{@n}$의 값을 답했다.', DR)], sol=r'$S_{n+1}-S_n=@M S_n$에서 $S_{n+1}=@Q S_n$이므로 $S_n=@a\times@Q^{n-1}$이다. $a_{@n}=@M S_{@m}=@V$이다.'.replace('@M ', '' if r == 1 else str(r)).replace('@Q ', str(r + 1)).replace('@Q', str(r + 1)).replace('@m', str(n - 1)), key='$a_{n+1}$을 $S_{n+1}-S_n$으로 바꾸면 $S_n$의 점화식이 된다.', app='항이 적으면 차례로 더해 가며 확인할 수 있다.')
    p, q = g.randint(1, 4), g.randint(-3, 6); n = g.randint(5, 12); S_ = lambda k: p * k * k + q * k; V = sum(1 for _ in ()) ; a = lambda k: S_(k) - S_(k - 1); m = g.randint(3, 6); V = sum(a(2 * k - 1) for k in range(1, m + 1)); E = f'{co(p, "n^2", True)}{co(q, "n")}'
    return O(locals(), v=3, lv=3, q=r'수열 $\{a_n\}$의 첫째항부터 제$n$항까지의 합 $S_n$이 $S_n=@E$일 때, $a_1+a_3+a_5+\cdots+a_{@l}$의 값은?'.replace('@l', str(2 * m - 1)), val=V, lo=-99, w=[(S_(2 * m - 1), '짝수 번째 항까지 모두 더했다.', DR), (Fr(S_(2 * m), 2), '홀수 번째 항의 합이 전체의 절반이라고 보았다.', '개념 혼동'), (V + a(2 * m + 1), '항을 하나 더 더했다.', '세기 실수')], sol=r'$a_n=S_n-S_{n-1}=@A$이고 $n=1$일 때도 성립한다. $a_1, a_3, \cdots, a_{@l}$은 첫째항이 $@x$, 공차가 $@y$인 등차수열의 $@m$개 항이므로 합은 $@V$이다.'.replace('@A', P([2 * p, q - p], 'n')).replace('@l', str(2 * m - 1)).replace('@x', F(a(1))).replace('@y', str(4 * p)), key='$S_n$에서 일반항을 구한 뒤 필요한 항만 골라 더한다.', app='홀수 번째 항만 모으면 공차가 두 배가 된다.')


@tpl('23', E3, W3, 4, '짝수 번째와 홀수 번째가 다른 점화식', sa=True)
def parity(g):
    f = g.choice([1, 2]); a = g.randint(1, 6); p, q = g.randint(1, 4), nz(g, -4, 4)
    if f == 1:
        if p == q: raise Reject
        s = {1: a}
        def v(n):
            if n not in s: s[n] = v(n // 2) + p if n % 2 == 0 else v(n // 2) + q
            return s[n]
        N = g.randint(20, 120); V = v(N); ch = [N]
        while ch[-1] > 1: ch.append(ch[-1] // 2)
        w_ = sum(1 for x in ch if x > 1 and x % 2 == 0); z = len(ch) - 1 - w_; L = ',\\; '.join(f'a_{{{x}}}=a_{{{x//2}}}{co(p if x % 2 == 0 else q, "")}' for x in ch[:-1])
        if not w_ or not z: raise Reject
        return O(locals(), v=1, q=r'수열 $\{a_n\}$이 $a_1=@a$이고 모든 자연수 $n$에 대하여 $a_{2n}=a_n@+p,\; a_{2n+1}=a_n@+q$를 만족시킬 때, $a_{@N}$의 값은?', val=V, lo=-99, w=[(a + z * p + w_ * q, '짝수 번째와 홀수 번째의 식을 바꾸어 썼다.', '조건 확인'), (V - a, '첫째항을 더하지 않았다.', MS), (V - (p if ch[-2] % 2 == 0 else q), '한 단계를 빠뜨렸다.', '세기 실수')], sol=r'번호를 반으로 줄여 가면 $@L$이다. 모두 더하면 $a_{@N}=@V$이다.', key='번호가 짝수인지 홀수인지에 따라 식을 골라 $a_1$까지 내려간다.', app='번호를 2로 나눈 몫을 차례로 적는다.')
    r = g.choice([2, 3]); d = g.randint(1, 5); s = [a]; N = g.randint(6, 9)
    for n in range(1, 12): s.append(s[-1] + d if n % 2 else r * s[-1])
    V = s[N - 1]; t = [a]
    if V > 2000: raise Reject
    for n in range(1, 12): t.append(r * t[-1] if n % 2 else t[-1] + d)
    L = ', '.join(map(str, s[:N])); return O(locals(), v=2, lv=3, q=r'수열 $\{a_n\}$이 $a_1=@a$이고 모든 자연수 $n$에 대하여 $a_{n+1}=\begin{cases}a_n+@d&(n\text{이 홀수})\\@{r}a_n&(n\text{이 짝수})\end{cases}$를 만족시킬 때, $a_{@N}$의 값은?', val=V, lo=1, w=[(t[N - 1], '$n$이 홀수일 때와 짝수일 때의 식을 바꾸어 썼다.', '조건 확인'), (s[N], '항을 하나 더 구했다.', '세기 실수'), (s[N - 2], '항을 하나 덜 구했다.', '세기 실수')], sol=r'$n=1$일 때 $a_2=a_1+@d$부터 차례로 구하면 $@L$이다. $a_{@N}=@V$이다.', key='$n$이 홀수인지 짝수인지에 따라 식을 번갈아 쓴다.', app='항의 번호가 아니라 식에 들어 있는 $n$으로 홀짝을 판단한다.')


@tpl('23', E3, W1, 3, '등차수열과 등비수열의 성질')
def seqprop(g):
    pool = [('수열 $\\{a_n\\}$이 등차수열이면 수열 $\\{a_{2n}\\}$도 등차수열이다.', 1, '공차가 $d$이면 $a_{2n+2}-a_{2n}=2d$로 일정하다.'), ('수열 $\\{a_n\\}$이 등차수열이면 수열 $\\{a_n^{\\,2}\\}$도 등차수열이다.', 0, '$1, 2, 3$의 제곱 $1, 4, 9$는 차가 일정하지 않다.'), ('수열 $\\{a_n\\}$이 등비수열이면 수열 $\\{a_n^{\\,2}\\}$도 등비수열이다.', 1, '공비가 $r$이면 이웃한 두 항의 비가 $r^2$으로 일정하다.'), ('수열 $\\{a_n\\}$이 등비수열이면 수열 $\\{a_n+1\\}$도 등비수열이다.', 0, '$1, 2, 4$에 1을 더한 $2, 3, 5$는 비가 일정하지 않다.'), ('수열 $\\{a_n\\}$이 등차수열이면 수열 $\\{2^{a_n}\\}$은 등비수열이다.', 1, '이웃한 두 항의 비가 $2^d$으로 일정하다.'), ('수열 $\\{a_n\\}$이 등비수열이면 수열 $\\{a_na_{n+1}\\}$도 등비수열이다.', 1, '이웃한 두 항의 비가 $r^2$으로 일정하다.'), ('두 수열 $\\{a_n\\}, \\{b_n\\}$이 등차수열이면 수열 $\\{a_n+b_n\\}$도 등차수열이다.', 1, '두 공차의 합을 공차로 하는 등차수열이다.'), ('두 수열 $\\{a_n\\}, \\{b_n\\}$이 등비수열이면 수열 $\\{a_n+b_n\\}$도 등비수열이다.', 0, '$2^n+3^n$은 $5, 13, 35$로 비가 일정하지 않다.'), ('두 수열 $\\{a_n\\}, \\{b_n\\}$이 등차수열이면 수열 $\\{a_nb_n\\}$도 등차수열이다.', 0, '$a_n=b_n=n$이면 $1, 4, 9$로 차가 일정하지 않다.'), ('수열 $\\{a_n\\}$이 등차수열이면 $a_1+a_{10}=a_4+a_7$이다.', 1, '번호의 합이 같으면 두 항의 합도 같다.'), ('수열 $\\{a_n\\}$이 등비수열이면 $a_2a_8=a_5^{\\,2}$이다.', 1, '$a_5$는 $a_2$와 $a_8$의 등비중항이다.'), ('수열 $\\{a_n\\}$이 등차수열이면 $a_2+a_3=a_5$이다.', 0, '$a_n=n+1$이면 $a_2+a_3=7$, $a_5=6$이다.')]
    pk = g.sample(pool, 3); k = sum(x[1] for x in pk)
    return dict(v=0, q='〈보기〉에서 옳은 것만을 있는 대로 고른 것은? (단, 등비수열의 공비는 0이 아니다.)', bogi=[(t, bool(o), w, '정의 확인') for t, o, w in pk], key='등차수열은 이웃한 두 항의 차가, 등비수열은 비가 일정하다.', app='거짓으로 의심되면 $1,2,3$이나 $1,2,4$처럼 간단한 수열을 넣어 본다.')
