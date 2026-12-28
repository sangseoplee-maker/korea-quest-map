"""고1 공통수학1 넓힌 틀"""
from mathlib import *
from itertools import permutations, product, combinations
from core import J
A1, A2, A3, A4 = '다항식', '방정식과 부등식', '경우의 수', '행렬'
SG, MS, CF, DR = '부호', '항 누락', '공식 혼동', '발문 오독'


@tpl('1', A1, '다항식의 연산', 2, '세 수의 합과 곱', sa=True)
def threesum(g):
    f = g.choice([1, 2, 3, 4]); x, y, z = [g.randint(1, 7) if f == 4 else nz(g, -4, 6) for _ in range(3)]
    s, t, p = x + y + z, x * y + y * z + z * x, x * y * z
    if s in (0, 1) or t == 0: raise Reject
    if f == 1: return O(locals(), v=1, q=r'세 실수 $a, b, c$에 대하여 $a+b+c=@s,\; ab+bc+ca=@t$일 때, $a^2+b^2+c^2$의 값은?', val=s * s - 2 * t, w=[(s * s, '$(a+b+c)^2$을 전개할 때 나오는 $2(ab+bc+ca)$를 빼지 않았다.', MS), (s * s - t, '$ab+bc+ca$를 두 배 하지 않고 뺐다.', CF), (s * s + 2 * t, '빼야 할 $2(ab+bc+ca)$를 더했다.', SG)],
                        sol=r'$(a+b+c)^2=a^2+b^2+c^2+2(ab+bc+ca)$이므로 $a^2+b^2+c^2=@!s^2-2\times@!t=@{val}$이다.'.replace('@{val}', str(s * s - 2 * t)), key='세 수의 합의 제곱을 전개하면 두 수씩의 곱이 두 번씩 나온다.', app='$a+b+c$, $ab+bc+ca$만 보이면 합을 제곱한다.')
    if f == 2:
        V = Fr(t, p); return O(locals(), v=2, lv=1, q=r'$xy+yz+zx=@t,\; xyz=@p$일 때, $\dfrac1x+\dfrac1y+\dfrac1z$의 값은?', val=V, w=[(Fr(p, t), '분자와 분모를 거꾸로 놓았다.', CF), (Fr(3, 1) * Fr(1, p), '통분하면서 분자를 모두 1로 두었다.', CF), (-V, '부호를 바꾸어 적었다.', SG)], lo=-99, sol=r'통분하면 $\dfrac{xy+yz+zx}{xyz}=@V$이다.', key='역수의 합은 통분하면 곱의 합이 분자가 된다.', app='역수의 합이 보이면 바로 통분한다.')
    if f == 3:
        V = s * (s * s - 3 * t) + 3 * p; must(V == x**3 + y**3 + z**3); return O(locals(), v=3, lv=3, q=r'$a+b+c=@s,\; ab+bc+ca=@t,\; abc=@p$일 때, $a^3+b^3+c^3$의 값은?', val=V, lo=-999, w=[(V - 3 * p, '공식의 끝에 있는 $3abc$를 더하지 않았다.', MS), (V - 6 * p, '$3abc$를 더해야 하는데 뺐다.', SG), (s**3, '합의 세제곱을 그대로 답했다.', CF)],
                        sol=r'$a^3+b^3+c^3=(a+b+c)\{(a+b+c)^2-3(ab+bc+ca)\}+3abc=@!s\times(@{A})+3\times@!p=@V$이다.'.replace('@{A}', str(s * s - 3 * t)), key='$a^3+b^3+c^3-3abc$는 $a+b+c$를 인수로 갖는다.', app='세제곱의 합에는 늘 $3abc$가 따라다닌다.')
    L, W, V = 4 * s, 2 * t, s * s - 2 * t; return O(locals(), v=4, q=r'모든 모서리의 길이의 합이 $@L$이고 겉넓이가 $@W$인 직육면체의 대각선의 길이는?', val=V, tex=lambda v: R(v), step=3, lo=1, w=[(s * s, '세 모서리 길이의 합을 그대로 답했다.', DR), (s * s - t, '겉넓이가 $2(ab+bc+ca)$인데 그 절반만 뺐다.', CF), (s * s + 2 * t, '겉넓이를 빼지 않고 더했다.', SG)],
                    sol=r'세 모서리를 $a,b,c$라 하면 $a+b+c=@s$, $2(ab+bc+ca)=@W$이다. 대각선의 길이의 제곱은 $@s^2-@W=@V$이다.', key='직육면체의 대각선의 길이는 $\\sqrt{a^2+b^2+c^2}$이다.', app='모서리의 합과 겉넓이가 나오면 합의 제곱을 떠올린다.')


@tpl('1', A1, '다항식의 연산', 2, '다항식의 나눗셈', sa=True)
def polydiv(g):
    f = g.choice([1, 2])
    if f == 1:
        B, Q, Rm = [1, nz(g, -3, 3), nz(g, -4, 4)], [nz(g, 1, 3), nz(g, -4, 4)], [nz(g, -5, 5), nz(g, -6, 6)]; A = add(mul(B, Q), Rm); k = nz(g, 1, 3); V = ev(Q, k) + ev(Rm, k); d = dict(locals(), A=P(A), B=P(B), Q=P(Q), R=P(Rm), a=ev(Q, k), b=ev(Rm, k))
        return O(d, v=1, q=r'다항식 $@A$를 $@B$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R(x)$라 하자. $Q(@k)+R(@k)$의 값은?', val=V, lo=-99, w=[(ev(Q, k), '몫의 값만 구했다.', DR), (ev(Rm, k), '나머지의 값만 구했다.', DR), (ev(A, k), '나누기 전 식에 그대로 대입했다.', DR), (ev(Q, k) - ev(Rm, k), '두 값을 더하지 않고 뺐다.', SG)], sol=r'직접 나누면 $Q(x)=@Q$, $R(x)=@R$이다. $Q(@k)=@a$, $R(@k)=@b$이므로 합은 $@V$이다.', key='나머지의 차수가 나누는 식의 차수보다 낮아질 때까지 나눈다.', app='빠진 차수의 항은 0으로 자리를 비워 두고 나눈다.')
    a, b = g.randint(2, 6), nz(g, -7, 7)
    if gcd(a, b) > 1: raise Reject
    u, l = f'x{co(Fr(-b, a), "")}', P([a, -b]); u = u.replace('\\frac', '\\dfrac')
    c = lambda x, y: f'몫 ${x}$, 나머지 ${y}$'
    return O(locals(), v=2, lv=3, q=r'다항식 $P(x)$를 $@u$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R$라 하자. $P(x)$를 $@l$로 나누었을 때의 몫과 나머지를 차례로 적은 것은?', val=c(f'\\dfrac{{1}}{{{a}}}Q(x)', 'R'), w=[(c(f'{a}Q(x)', 'R'), '나누는 식이 $@a$배가 되면 몫은 $@a$배가 아니라 $@a$분의 1이 된다.', '역수 혼동'), (c('Q(x)', 'R'), '나누는 식을 $@a$로 묶어 낸 몫을 몫에 옮기지 않았다.', MS), (c(f'\\dfrac{{1}}{{{a}}}Q(x)', f'\\dfrac{{1}}{{{a}}}R'), '나머지는 그대로인데 함께 나누었다.', '개념 혼동'), (c(f'{a}Q(x)', f'{a}R'), '몫과 나머지를 모두 $@a$배 했다.', '개념 혼동')],
             sol=r'$P(x)=\left(@u\right)Q(x)+R=(@l)\times\dfrac{1}{@a}Q(x)+R$이다.', key='나누는 식을 상수로 묶어 내면 몫만 바뀌고 나머지는 그대로다.', app='$P(x)=(\\text{나누는 식})\\times(\\text{몫})+(\\text{나머지})$ 꼴로 먼저 적는다.')


@tpl('1', A1, '다항식의 연산', 2, '역수 관계식의 값', sa=True)
def xinv(g):
    f = g.choice([1, 2, 3, 4]); k = g.randint(2 if f == 4 else 3, 7)
    if f == 1: V, t, c, e = k * k - 2, r'x^2+\dfrac{1}{x^2}', f'x^2-{k}x+1=0', f'{k}^2-2'; w = [(k * k, '제곱을 전개할 때 가운데 항 2를 빼지 않았다.', MS), (k * k + 2, '가운데 항 2를 더했다.', SG)]
    elif f == 2: V, t, c, e = k**3 - 3 * k, r'x^3+\dfrac{1}{x^3}', f'x^2-{k}x+1=0', f'{k}^3-3\\times{k}'; w = [(k**3, '가운데 항 $3\\left(x+\\dfrac1x\\right)$을 빼지 않았다.', MS), (k**3 + 3 * k, '빼야 할 항을 더했다.', SG), (k**3 - k, '계수 3을 빠뜨렸다.', CF)]
    elif f == 3: V, t, c, e = (k * k - 2)**2 - 2, r'x^4+\dfrac{1}{x^4}', f'x^2-{k}x+1=0', f'({k*k-2})^2-2'; w = [((k * k - 2)**2, '두 번째로 제곱할 때 2를 빼지 않았다.', MS), (k**4 - 2, '$x+\\dfrac1x$의 네제곱에서 2만 뺐다.', CF), ((k * k + 2)**2 - 2, '첫 번째 제곱에서 2를 더했다.', SG)]
    else: V, t, c, e = k**3 + 3 * k, r'x^3-\dfrac{1}{x^3}', f'x^2-{k}x-1=0', f'{k}^3+3\\times{k}'; w = [(k**3 - 3 * k, '차의 세제곱인데 합의 세제곱 공식을 썼다.', CF), (k**3, '가운데 항을 더하지 않았다.', MS)]
    d = (k * k + (4 if f == 4 else -4))**.5; x = (k + d) / 2; must(close(x**k if 0 else (x**2 + x**-2 if f == 1 else x**3 + x**-3 if f == 2 else x**4 + x**-4 if f == 3 else x**3 - x**-3), V, 1e-4)); sg = '-' if f == 4 else '+'
    return O(locals(), v=f, lv=2 if f < 3 else 3, q=r'$@c$일 때, $@t$의 값은?', val=V, w=w, sol=r'$x\ne0$이므로 양변을 $x$로 나누면 $x@{sg}\dfrac1x=@k$이다. 따라서 구하는 값은 $@e=@V$이다.', key='양변을 $x$로 나누어 $x$와 $\\dfrac1x$의 합이나 차를 먼저 구한다.', app='이차방정식을 풀어 대입하지 말고 역수 관계로 바꾼다.')


@tpl('1', A1, '항등식과 나머지정리', 3, '전개식에서 계수의 합', sa=True)
def coefsum(g):
    a, b, n = nz(g, -3, 3), nz(g, -3, 3), g.choice([3, 4, 5]); p = [1, a, b]; f = g.choice([1, 2, 3]); m = 2 * n
    q = [1]
    for _ in range(n): q = mul(q, p)
    o, z, u = ev(p, 1)**n, b**n, ev(p, -1)**n; T_ = P(p); r = q[::-1]
    if o == u or abs(o) > 5000 or abs(u) > 5000 or o == 0 and u == 0: raise Reject
    if f == 1: V, t, s = o - z, f'a_1+a_2+a_3+\\cdots+a_{{{m}}}', f'$x=1$을 넣으면 모든 계수의 합은 ${o}$, $x=0$을 넣으면 $a_0={z}$이다. 구하는 값은 ${o}-({z})={o-z}$이다.'; must(V == sum(r[1:])); w = [(o, '$a_0$을 빼지 않았다.', MS), (o + z, '$a_0$을 빼지 않고 더했다.', SG), (u - z, '$x=1$이 아니라 $x=-1$을 넣었다.', '대입 오류')]
    elif f == 2: V, t = Fr(o + u, 2), f'a_0+a_2+a_4+\\cdots+a_{{{m}}}'; must(V == sum(r[::2])); w = [(o, '모든 계수의 합을 답했다.', DR), (Fr(o - u, 2), '홀수 번째 계수의 합을 구했다.', '짝홀 혼동'), (o + u, '마지막에 2로 나누지 않았다.', '계산 누락')]
    else: V, t = Fr(o - u, 2), f'a_1+a_3+a_5+\\cdots+a_{{{m-1}}}'; must(V == sum(r[1::2])); w = [(o, '모든 계수의 합을 답했다.', DR), (Fr(o + u, 2), '짝수 번째 계수의 합을 구했다.', '짝홀 혼동'), (o - u, '마지막에 2로 나누지 않았다.', '계산 누락')]
    if f > 1: s = f'$x=1$을 넣은 값은 ${o}$, $x=-1$을 넣은 값은 ${u}$이다. 두 식을 {"더하면 홀수 번째" if f == 2 else "빼면 짝수 번째"} 계수가 사라지므로 구하는 값은 $\\dfrac{{{o}{"+" if f == 2 else "-"}({u})}}{{2}}={F(V)}$이다.'
    return O(locals(), v=f, lv=2 if f == 1 else 3, q=r'모든 실수 $x$에 대하여 $(@T_)^@n=a_0+a_1x+a_2x^2+\cdots+a_{@m}x^{@m}$이 성립할 때, $@t$의 값은?'.replace('@T_', '@{T_}'), val=V, lo=-9999, w=w, sol=s, key='항등식에 $x=1, -1, 0$을 넣으면 계수의 합이 한꺼번에 나온다.', app='계수의 합을 물으면 전개하지 말고 대입한다.')


@tpl('1', A1, '항등식과 나머지정리', 3, '나머지정리와 큰 수의 나눗셈', sa=True)
def bigrem(g):
    N = g.choice([30, 40, 50, 60, 70, 80, 90, 99, 100, 101]); f = g.choice([1, 2]); m = g.randint(4, 12); n = g.choice([3, 4, 5]); a, b = N + 1, N + 2; c = N - 1
    if f == 1: V = (1 + 2**n) % N; w = [(2**n, '$@a^{@m}$의 나머지 1을 더하지 않았다.', MS), (1 + 2 * n, '$2^@n$을 $2\\times@n$으로 계산했다.', '지수 계산'), (3, '지수를 무시하고 1과 2를 더했다.', CF)]; E = f'{a}^{{{m}}}+{b}^{n}'; must((a**m + b**n) % N == V); s = f'$x={N}$이라 하면 주어진 수는 $(x+1)^{{{m}}}+(x+2)^{n}$이다. $x$로 나눈 나머지는 $x=0$을 넣은 값 $1+2^{n}={1 + 2**n}$이'+('다.' if 1 + 2**n < N else f'고, 이 수를 다시 ${N}$으로 나눈 나머지는 ${V}$이다.')
    else:
        m = 2 * g.randint(2, 6) + 1; V = (2**n - 1) % N; E = f'{c}^{{{m}}}+{b}^{n}'; must((c**m + b**n) % N == V); w = [(2**n + 1, '$(-1)^{@m}$은 1이 아니라 $-1$이다.', SG), (2**n, '$@c^{@m}$의 나머지를 빠뜨렸다.', MS), (2 * n - 1, '$2^@n$을 $2\\times@n$으로 계산했다.', '지수 계산')]; s = f'$x={N}$이라 하면 주어진 수는 $(x-1)^{{{m}}}+(x+2)^{n}$이다. $x$로 나눈 나머지는 $x=0$을 넣은 값 $-1+2^{n}={2**n - 1}$이'+('다.' if 2**n - 1 < N else f'고, 이 수를 다시 ${N}$으로 나눈 나머지는 ${V}$이다.')
    return O(locals(), v=f, q=r'$@E$을 $@N$으로 나누었을 때의 나머지는?', val=V, w=w, sol=s, key='수를 $x$로 바꾸면 큰 수의 나눗셈이 나머지정리 문제가 된다.', app='나누는 수를 $x$로 놓고 다른 수를 $x$로 나타낸다.')


@tpl('1', A1, '인수분해', 4, '완전제곱식으로 나누어떨어지는 다항식', sa=True)
def sqdiv(g):
    h, k = nz(g, -3, 3), nz(g, -4, 4); m = g.choice([x for x in range(-2, 4) if x not in (h, k)]); n = g.choice([x for x in range(-1, 6) if x not in (h, k, m)]); p = mul(mul([1, -h], [1, -h]), [1, -k]); r = ev(p, m); V = ev(p, n); H, K, m_ = lin(h), lin(k), lin(m)
    return O(locals(), q=r'최고차항의 계수가 1인 삼차식 $P(x)$가 다음 조건을 만족시킬 때, $P(@n)$의 값은?', box=r'<p>(가) $P(x)$는 $(@H)^2$으로 나누어떨어진다.</p><p>(나) $P(x)$를 $@{m_}$로 나누었을 때의 나머지는 $@r$이다.</p>', val=V, lo=-999, w=[((n - h)**2 * (n + k), '남은 일차식의 부호를 바꾸어 썼다.', SG), ((n - h) * (n - k), '$(@H)$를 한 번만 곱했다.', MS), ((n - h)**2 * r, '남은 인수를 나머지 $@r$로 두었다.', '개념 혼동')],
             sol=r'(가)에서 $P(x)=(@H)^2(x+a)$이다. (나)에서 $P(@m)=@r$이므로 $a=@A$이다. 따라서 $P(@n)=@V$이다.'.replace('@A', F(-k)), key='$(x-h)^2$으로 나누어떨어지면 $(x-h)^2$을 통째로 인수로 놓을 수 있다.', app='차수에서 남은 인수의 차수를 먼저 정한다.')


@tpl('1', A1, '인수분해', 3, '치환을 이용한 인수분해', sa=True)
def substfac(g):
    f = g.choice([1, 2])
    if f == 1:
        a, b = sorted((nz(g, -5, 5), nz(g, -5, 5))); s = a + b; p = a * b; e = g.randint(1, 9)
        if s == 0 or a == b: raise Reject
        q = p + e
        if s * s - 4 * q >= 0: raise Reject
        u = g.randint(1, 4); c1, c2 = p + u, q - u; k = p * q - c1 * c2
        if k == 0 or c1 == c2: raise Reject
        Xs = P([1, s, 0]); x = 3; must((x * x + s * x + c1) * (x * x + s * x + c2) + k == (x + a) * (x + b) * (x * x + s * x + q)); V = a + b + s + q
        U, W = P([1, s, c1]), P([1, s, c2])
        return O(locals(), v=1, q=r'다항식 $(@U)(@W)@+k$가 $(x+a)(x+b)(x^2+cx+d)$로 인수분해될 때, 정수 $a,b,c,d$에 대하여 $a+b+c+d$의 값은? (단, $x^2+cx+d$는 정수 계수의 일차식의 곱으로 나타낼 수 없다.)', val=V, lo=-99, w=[(a + b + s + p, '더 나누어지는 쪽의 상수항을 $d$로 썼다.', '개념 혼동'), (s + q, '$c+d$만 구했다.', DR), (a + b + q, '$c$를 빠뜨렸다.', MS), (a * b + s + q, '$a+b$ 대신 $ab$를 더했다.', CF)],
                 sol=r'$@{Xs}=X$라 하면 주어진 식은 $X^2@&{A}X@+{B}=(X@+p)(X@+q)$이다. $@{Xs}@+p=(x@+a)(x@+b)$이고 다른 쪽은 더 나누어지지 않는다. 합은 $@V$이다.'.replace('@&{A}', '@&{sA}').replace('@+{B}', '@+{sB}') if 0 else S(r'$@{Xs}=X$라 하면 주어진 식은 $(X@+p)(X@+q)$이다. $@{Xs}@+p=(x@+a)(x@+b)$이고 $@{Xs}@+q$는 더 나누어지지 않는다. 따라서 합은 $@V$이다.', locals()), key='공통인 부분을 한 문자로 바꾸면 이차식의 인수분해가 된다.', app='괄호마다 $x^2$과 $x$의 계수가 같으면 그 부분을 치환한다.')
    p, q = g.randint(1, 5), nz(g, -5, 6); A, B = 2 * q - p * p, q * q
    if A * A - 4 * B >= 0 and isqrt(A * A - 4 * B)**2 == A * A - 4 * B: raise Reject
    T_ = P([1, 0, A, 0, B]); V = p + q
    return O(locals(), v=2, q=r'다항식 $@{T_}$이 $(x^2+ax+b)(x^2-ax+b)$로 인수분해될 때, 정수 $a,b$에 대하여 $a+b$의 값은? (단, $a>0$)', val=V, lo=-9, w=[(q - p, '$a$의 부호를 반대로 골랐다. $a>0$이다.', SG), (p * p + q, '$a^2$을 $a$로 답했다.', '제곱근 누락'), (p * q, '$ab$를 구했다.', DR), (p - q, '$b$의 부호를 바꾸어 썼다.', SG)],
             sol=r'전개하면 $x^4+(2b-a^2)x^2+b^2$이다. $b^2=@B$, $2b-a^2=@A$에서 $a$가 양의 정수가 되는 것은 $a=@p,\;b=@q$뿐이다.', key='$x^4+Ax^2+B$는 $(x^2+b)^2-(ax)^2$ 꼴로 고쳐 인수분해한다.', app='상수항의 제곱근을 먼저 정하고 가운데 항을 맞춘다.')


SH = [('정삼각형', lambda a, b, c: a * a + b * b + c * c - a * b - b * c - c * a, 'a^2+b^2+c^2-ab-bc-ca=0', r'양변에 2를 곱하면 $(a-b)^2+(b-c)^2+(c-a)^2=0$이다. 세 변의 길이가 모두 같다.', 0),
      ('$a=b$인 이등변삼각형', lambda a, b, c: a * a - b * b + a * c - b * c, 'a^2-b^2+ac-bc=0', r'$(a-b)(a+b+c)=0$이고 $a+b+c>0$이므로 $a=b$이다.', 1),
      ('빗변의 길이가 $c$인 직각삼각형', lambda a, b, c: a**3 + a * b * b - a * c * c + a * a * b + b**3 - b * c * c, 'a^3+a^2b+ab^2+b^3-(a+b)c^2=0', r'$(a+b)(a^2+b^2-c^2)=0$이고 $a+b>0$이므로 $a^2+b^2=c^2$이다.', 2),
      ('$a=b$인 이등변삼각형 또는 빗변의 길이가 $c$인 직각삼각형', lambda a, b, c: a**3 + a * b * b - a * c * c - a * a * b - b**3 + b * c * c, 'a^3-a^2b+ab^2-b^3-(a-b)c^2=0', r'$(a-b)(a^2+b^2-c^2)=0$이므로 $a=b$ 또는 $a^2+b^2=c^2$이다.', 3),
      ('빗변의 길이가 $a$인 직각삼각형', lambda a, b, c: a * a * c - b * b * c - c**3 + a * a * b - b**3 - b * c * c, 'a^2b+a^2c-b^3-b^2c-bc^2-c^3=0', r'$(b+c)(a^2-b^2-c^2)=0$이고 $b+c>0$이므로 $a^2=b^2+c^2$이다.', 4)]


@tpl('1', A1, '인수분해', 3, '인수분해와 삼각형의 모양', w=.5)
def trishape(g):
    n, fn, e, s, i = g.choice(SH); L = dict(zip('abc', g.sample('abc', 3))) if g.random() < .7 else dict(a='a', b='b', c='c'); sw = lambda t: re.sub(r'(?<![A-Za-z\\])[abc](?![A-Za-z])|(?<=[abc])[abc]|[abc](?=[abc^])', lambda m: L[m[0]], t)
    for a, b, c in ((3, 3, 3), (5, 5, 6), (3, 4, 5), (5, 4, 3), (4, 5, 6)): must((fn(a, b, c) == 0) == {0: a == b == c, 1: a == b, 2: a * a + b * b == c * c, 3: a == b or a * a + b * b == c * c, 4: a * a == b * b + c * c}[i])
    wh = {0: '세 변이 모두 같다는 조건은 나오지 않는다.' if i else '', 1: '이차식이 0이 되는 경우와 견주어 보면 이 경우만으로는 식을 설명하지 못한다.', 2: '빗변이 어느 것인지 인수분해한 식에서 다시 확인한다.', 3: '한쪽 인수는 길이의 합이라 0이 될 수 없는지 확인해야 한다.', 4: '빗변의 자리가 다르다.'}
    q = lambda t: re.sub(r'\$([^$]*)\$', lambda m: '$' + sw(m[1]) + '$', t)
    return dict(v=i, q=q(f'삼각형의 세 변의 길이 $a, b, c$가 ${e}$을 만족시킬 때, 이 삼각형의 모양은?'), val=q(n), wrong=[(q(x[0]), wh[x[4]], '조건 해석') for x in SH if x[4] != i], sol=q(s), key='식을 인수분해한 뒤 0이 될 수 없는 인수를 버린다.', app='차수가 가장 낮은 문자로 정리하면 공통인수가 보인다.')


@tpl('1', A2, '복소수', 1, '복소수가 서로 같을 조건', sa=True)
def cpxeq(g):
    x, y = nz(g, -5, 6), nz(g, -5, 6); a, b, c, d = [nz(g, -4, 5) for _ in range(4)]; f = g.choice([1, 2])
    if a * d == b * c or x == y: raise Reject
    if f == 1:
        u, v = a * x + c * y, b * x + d * y; z = lambda p, q: f'{p}{co(q, "i")}' if p else co(q, 'i', True)
        E = f'({z(a,b)})x+({z(c,d)})y={z(u,v)}'; V = x + y; t = 'x+y'; sol = f'실수부분에서 ${P([a,0]).replace("x","x")}{co(c,"y")}={u}$, 허수부분에서 ${P([b,0])}{co(d,"y")}={v}$이다. 연립하면 $x={x}, y={y}$이므로 $x+y={V}$이다.'
    else:
        u, v = a * x - b * y, a * y + b * x; z = lambda p, q: f'{p}{co(q, "i")}' if p else co(q, 'i', True); E = f'(x+yi)({z(a,b)})={z(u,v)}'; V = x + y; t = 'x+y'; sol = f'전개하면 $({P([a,0])}{co(-b,"y")})+({P([b,0])}{co(a,"y")})i={z(u,v)}$이다. 실수부분과 허수부분을 비교하면 $x={x}, y={y}$이다.'
    return O(locals(), v=f, lv=f, q=r'실수 $x, y$에 대하여 $@E$가 성립할 때, $x+y$의 값은? (단, $i=\sqrt{-1}$)', val=V, lo=-99, w=[(x - y, '$y$의 부호를 바꾸어 구했다.', SG), (y - x, '$x$의 부호를 바꾸어 구했다.', SG), (x * y, '합이 아니라 곱을 구했다.', DR), (u + v if abs(u + v) < 60 else V + 1, '우변의 실수부분과 허수부분을 그대로 더했다.', DR)], sol=sol, key='두 복소수가 같으면 실수부분끼리, 허수부분끼리 같다.', app='$i$가 붙은 항과 붙지 않은 항을 따로 모은다.')


@tpl('1', A2, '복소수', 3, '켤레복소수의 계산', sa=True)
def cpxconj(g):
    a, b = nz(g, -5, 5), nz(g, -5, 5); p, q, r = nz(g, 1, 4), nz(g, -3, 3), nz(g, -4, 4); z = complex(a, b); w_ = complex(p, q) * z + complex(0, r) * z.conjugate(); u, v = int(w_.real), int(w_.imag)
    D = p * p + q * q - r * r
    if D == 0: raise Reject
    C = lambda s, t: f'{s}{co(t, "i")}' if s and t else str(s) if s else co(t, 'i', True); f = g.choice([1, 2]); V = a * a + b * b if f == 1 else 2 * a; t = r'z\overline{z}' if f == 1 else r'z+\overline{z}'
    E = f'({C(p,q)})z{co(r,"i")}\\,\\overline{{z}}={C(u,v)}' ; A = f'({co(p,"a",True)}{co(r-q,"b")})+({co(q+r,"a",True) or ""}{co(p,"b",q+r==0)})i'; Z = C(a, b)
    return O(locals(), v=f, q=r'복소수 $z$가 $@E$를 만족시킬 때, $@t$의 값은? (단, $\overline{z}$는 $z$의 켤레복소수, $i=\sqrt{-1}$)', val=V, lo=-99, w=[(a * a - b * b, '$i^2=-1$의 부호를 빠뜨리고 $a^2-b^2$으로 계산했다.', SG), (a + b, '실수부분과 허수부분을 더했다.', '개념 혼동'), (2 * b if f == 2 else (a + b)**2, '허수부분을 잘못 다루었다. 실수부분과 나누어 본다.', '개념 혼동'), (a if f == 2 else a * a, '한쪽만 계산했다.', MS)],
             sol=r'$z=a+bi$ ($a,b$는 실수)라 하고 대입하면 $@A=@U$이다. 실수부분과 허수부분을 비교하면 $z=@Z$이므로 $@t=@V$이다.'.replace('@U', C(u, v)), key='$z=a+bi$로 놓으면 $z+\\overline z=2a$, $z\\overline z=a^2+b^2$이다.', app='켤레복소수가 섞인 식은 $a, b$의 연립방정식으로 바꾼다.')


@tpl('1', A2, '복소수', 3, '제곱하여 음수가 되는 복소수', sa=True)
def cpxneg(g):
    p, q, r = g.sample([x for x in range(-6, 8) if x], 3); f = g.choice([1, 2]); A, B = P(mul([1, -p], [1, -q])), P(mul([1, -p], [1, -r])); V, t = (q, 'z^2<0') if f == 1 else (r, 'z^2>0')
    k = '실수부분이 0이고 허수부분은 0이 아니어야' if f == 1 else '허수부분이 0이고 실수부분은 0이 아니어야'
    return O(locals(), v=f, q=r'복소수 $z=(@A)+(@B)i$에 대하여 $@t$이 되도록 하는 실수 $x$의 값은? (단, $i=\sqrt{-1}$)', val=V, lo=-99, w=[(p, '$x=@p$이면 $z=0$이 되어 제곱도 0이다.', '경우 확인'), (r if f == 1 else q, '실수부분과 허수부분의 역할을 바꾸었다.', '개념 혼동'), (p + V, '두 근을 모두 답으로 보고 더했다.', '경우 확인')], sol=r'$@t$이려면 @k 한다. $@A=0$의 근은 $@p, @q$, $@B=0$의 근은 $@p, @r$이다. $x=@p$이면 $z=0$이므로 제외하고 $x=@V$이다.', key='제곱이 음수인 복소수는 실수부분이 0이고 허수부분이 0이 아니다.', app='두 식을 동시에 0으로 만드는 값은 마지막에 꼭 뺀다.')


@tpl('1', A2, '복소수', 3, '복소수의 거듭제곱', sa=True)
def cpxpow(g):
    f = g.choice([1, 2])
    if f == 1:
        n = g.choice([4, 6, 8, 10, 12]) if g.random() < .5 else g.choice([3, 5, 7, 9]); z = complex(1, 1); a = complex(1, 0)
        for _ in range(n): a *= z
        V = round(2 * a.real); h = n // 2; s = f'$(1+i)^2=2i$, $(1-i)^2=-2i$를 이용하면 ' + (f'$(2i)^{h}+(-2i)^{h}={V}$이다.' if n % 2 == 0 else f'$(1+i)(2i)^{h}+(1-i)(-2i)^{h}={V}$이다.')
        return O(locals(), v=1, q=r'$(1+i)^{@n}+(1-i)^{@n}$의 값은? (단, $i=\sqrt{-1}$)', val=V, lo=-9999, step=2**h, w=[(-V, '$i$의 거듭제곱에서 부호를 반대로 보았다.', SG), (0 if V else 2**(h + 1), '두 항이 서로 지워지는지 확인하지 않았다.', '계산 확인'), (V // 2, '두 항 가운데 하나만 계산했다.', MS), (2 * V, '두 배를 한 번 더 했다.', '계산 확인')], sol=s, key='$(1+i)^2=2i$, $(1-i)^2=-2i$이다.', app='거듭제곱은 먼저 제곱해서 간단한 꼴을 찾는다.')
    k = g.choice([0, 2, 4, 6]); N = g.choice([50, 60, 70, 80, 90, 100]); t = {0: '1', 2: 'i', 4: '-1', 6: '-i'}[k]; V = sum(1 for n in range(1, N + 1) if n % 8 == k); q4 = sum(1 for n in range(1, N + 1) if n % 4 == k % 4)
    return O(locals(), v=2, lv=4, q=r'$@N$ 이하의 자연수 $n$ 중에서 $\left(\dfrac{1+i}{\sqrt2}\right)^n=@t$를 만족시키는 것의 개수는? (단, $i=\sqrt{-1}$)', val=V, w=[(q4, '되풀이되는 간격을 8이 아니라 4로 보았다.', '주기 착각'), (V + 1 if k else V - 1, '처음이나 마지막 값을 한 번 더 세거나 빠뜨렸다.', '세기 실수'), (N // 2, '짝수인 $n$을 모두 세었다.', '주기 착각')], sol=r'$z=\dfrac{1+i}{\sqrt2}$이면 $z^2=i$이므로 $z^8=1$이다. $z^n=@t$인 $n$은 8로 나눈 나머지가 $@k$인 수이고, $@N$ 이하에 $@V$개 있다.', key='거듭제곱이 1이 되는 가장 작은 지수가 되풀이되는 간격이다.', app='$z^2$, $z^4$, $z^8$ 차례로 계산해 간격을 찾는다.')


@tpl('1', A2, '복소수', 2, '음수의 제곱근', sa=True)
def sqrtneg(g):
    f = g.choice([1, 2])
    if f == 1:
        p, k, q, m = g.choice([2, 3, 5]), g.choice([2, 3, 4]), g.choice([2, 3, 5]), g.choice([2, 3, 4, 5]); A, B = p * k * k, q * m * m; x, y = -p * k, -m; V = x + y
        return O(locals(), v=1, q=r'$\sqrt{-@p}\,\sqrt{-@A}+\dfrac{\sqrt{@B}}{\sqrt{-@q}}=a+bi$일 때, 실수 $a, b$에 대하여 $a+b$의 값은? (단, $i=\sqrt{-1}$)', val=V, lo=-99, w=[(-x + y, '음수끼리의 제곱근을 곱할 때 부호가 바뀌는 것을 놓쳤다.', SG), (x - y, '분모에 $i$가 있을 때 $\\dfrac1i=-i$임을 놓쳤다.', SG), (-x - y, '두 곳의 부호를 모두 놓쳤다.', SG)], sol=r'$\sqrt{-@p}\sqrt{-@A}=(\sqrt{@p}i)(\sqrt{@A}i)=@x$이고 $\dfrac{\sqrt{@B}}{\sqrt{@q}i}=\dfrac{@m}{i}=-@{m}i$이다. $a+b=@V$이다.', key='음수의 제곱근은 $i$로 먼저 바꾼 뒤 계산한다.', app='$\\sqrt{-a}$를 보자마자 $\\sqrt a\\,i$로 고쳐 적는다.')
    p, n = g.randint(-6, 4), g.randint(3, 9); q = p + n; A, B = lin(p), lin(q); V = sum(1 for x in range(p - 5, q + 5) if x - p >= 0 and x - q < 0)
    return O(locals(), v=2, lv=3, q=r'$\dfrac{\sqrt{@A}}{\sqrt{@B}}=-\sqrt{\dfrac{@A}{@B}}$를 만족시키는 정수 $x$의 개수는?', val=V, w=[(n - 1, '분자가 0인 경우 $x=@p$를 빠뜨렸다.', '경계 누락'), (n + 1, '분모가 0이 되는 $x=@q$까지 세었다.', '경계 포함'), (n - 2, '양 끝을 모두 좁혔다.', '경계 누락')], sol=r'분자가 0이거나, 분자는 양수이고 분모가 음수일 때 성립한다. $@A\ge0,\;@B<0$에서 $@p\le x<@q$이므로 정수는 $@V$개이다.', key='$\\dfrac{\\sqrt a}{\\sqrt b}=-\\sqrt{\\dfrac ab}$이면 $a>0, b<0$이거나 $a=0$이다.', app='분모는 0이 될 수 없고 분자는 0이어도 되는지 따로 확인한다.')


@tpl('1', A2, '이차방정식', 3, '새로운 근을 갖는 이차방정식', sa=True)
def newroots(g):
    f = g.choice([1, 2, 3, 4]); s, p = nz(g, -6, 7), nz(g, -6, 6)
    if s * s <= 4 * p: raise Reject
    h = nz(g, 1, 3); E = P([1, -s, p])
    if f == 1: t, S_, P_ = f'\\alpha+{h},\\;\\beta+{h}', s + 2 * h, p + h * s + h * h; m = '\\alpha\\beta+%d(\\alpha+\\beta)+%d' % (h, h * h)
    elif f == 2: t, S_, P_ = '\\alpha^2,\\;\\beta^2', s * s - 2 * p, p * p; m = '(\\alpha\\beta)^2'
    elif f == 3: t, S_, P_ = '\\alpha+\\beta,\\;\\alpha\\beta', s + p, s * p; m = '(\\alpha+\\beta)\\alpha\\beta'
    else: t, S_, P_ = f'{h+1}\\alpha,\\;{h+1}\\beta', (h + 1) * s, (h + 1)**2 * p; m = f'{(h+1)**2}\\alpha\\beta'
    a, b = -S_, P_; V = a + b
    if S_ * S_ == 4 * P_: raise Reject
    return O(locals(), v=f, q=r'이차방정식 $@E=0$의 두 근을 $\alpha, \beta$라 할 때, $@t$를 두 근으로 하고 $x^2$의 계수가 1인 이차방정식은 $x^2+ax+b=0$이다. $a+b$의 값은?', val=V, lo=-999, w=[(S_ + P_, '일차항의 계수는 두 근의 합에 $-$를 붙인 값이다.', SG), (-s + p, '처음 방정식의 계수를 그대로 더했다.', DR), (-S_ - P_, '상수항의 부호를 바꾸어 썼다.', SG)], sol=r'$\alpha+\beta=@s,\;\alpha\beta=@p$이다. 새 두 근의 합은 $@S$, 곱은 $@m=@Q$이므로 $a=@a,\;b=@b$이다.'.replace('@S', F(S_)).replace('@Q', F(P_)), key='두 근의 합 $S$와 곱 $P$를 알면 이차방정식은 $x^2-Sx+P=0$이다.', app='새 두 근의 합과 곱을 처음 합과 곱으로 나타낸다.')


@tpl('1', A2, '이차방정식', 4, '근을 대입한 값이 주어진 이차식', sa=True)
def fab(g):
    f = g.choice([1, 2]); s, p = nz(g, -5, 6), nz(g, -5, 6); k = nz(g, -6, 6); n = g.randint(-2, 4)
    if s * s <= 4 * p or isqrt(s * s - 4 * p)**2 == s * s - 4 * p: raise Reject
    E = P([1, -s, p]); r = ((s + (s * s - 4 * p)**.5) / 2, (s - (s * s - 4 * p)**.5) / 2)
    if f == 1: c = [1, -s, p + k]; must(close(ev(c, r[0]), k)); t = f'f(\\alpha)=f(\\beta)={k}'; sol = f'$f(x)-{F(k) if k > 0 else "("+F(k)+")"}=0$의 두 근이 $\\alpha,\\beta$이므로 $f(x)-{F(k) if k > 0 else "("+F(k)+")"}={E}$이다.'
    else: c = [1, -s - 1, p + s]; must(close(ev(c, r[0]), r[1])); t = 'f(\\alpha)=\\beta,\\; f(\\beta)=\\alpha'; sol = f'$\\alpha+\\beta={s}$이므로 $f(\\alpha)={s}-\\alpha$, $f(\\beta)={s}-\\beta$이다. $f(x)-({s}-x)=0$의 두 근이 $\\alpha,\\beta$이므로 $f(x)={E}+({s}-x)$이다.'
    V = ev(c, n); C = P(c)
    return O(locals(), v=f, lv=3 + (f == 2), q=r'이차방정식 $@E=0$의 두 근을 $\alpha,\beta$라 하자. 이차항의 계수가 1인 이차식 $f(x)$가 $@t$를 만족시킬 때, $f(@n)$의 값은?', val=V, lo=-999, w=[(ev([1, -s, p], n), '$f(x)$를 처음 이차식과 같다고 보았다.', '조건 누락'), (ev([1, -s, p - k], n) if f == 1 else ev([1, -s + 1, p - s], n), '옮겨 더해야 할 식을 뺐다.', SG), (ev([1, s, p + k], n) if f == 1 else ev([1, -s, p + s], n), '두 근의 합의 부호를 반대로 썼다.' if f == 1 else '$x$에 대한 항을 빠뜨렸다.', SG if f == 1 else MS)], sol=sol + f' 따라서 $f(x)={C}$이고 $f({n})={V}$이다.', key='어떤 값에서 두 식이 같으면 그 값은 두 식의 차를 0으로 만드는 근이다.', app='$f(x)-(\\text{같아지는 식})=0$의 근이 무엇인지 본다.')


@tpl('1', A2, '이차방정식', 2, '켤레근을 갖는 이차방정식', sa=True)
def conjroot(g):
    f = g.choice([1, 2]); a, b = nz(g, -4, 5), g.randint(1, 4); c = g.choice([2, 3, 5]); p = -2 * a; q = a * a + b * b if f == 1 else a * a - b * b * c; r = (F(a) + co(b, 'i')) if f == 1 else F(a) + co(b, f'\\sqrt{{{c}}}'); o = (F(a) + co(-b, 'i')) if f == 1 else F(a) + co(-b, f'\\sqrt{{{c}}}'); n = '실수' if f == 1 else '유리수'; V = p + q; e = '(단, $i=\\sqrt{-1}$)' if f == 1 else ''
    return O(locals(), v=f, q=r'이차방정식 $x^2+px+q=0$의 한 근이 $@r$일 때, @n $p,q$에 대하여 $p+q$의 값은? @e', val=V, lo=-99, w=[(-p + q, '$p$는 두 근의 합에 $-$를 붙인 값이다.', SG), (p + (a * a - b * b if f == 1 else a * a + b * b * c), '두 근의 곱에서 부호를 반대로 계산했다.', SG), (-a + q, '두 근의 합을 한쪽만 보았다.', MS)], sol=r'계수가 모두 @n이므로 다른 한 근은 $@o$이다. 두 근의 합은 $@A$, 곱은 $@q$이므로 $p=@p,\;q=@q$이다.'.replace('@A', F(2 * a)), key='계수가 실수(유리수)이면 켤레인 수도 근이다.', app='한 근만 주어지면 계수의 범위부터 확인한다.')


@tpl('1', A2, '이차방정식', 2, '이차방정식의 활용', sa=True)
def quadapp(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        A = g.randint(12, 30); B = g.randint(8, A - 1); x = g.randint(1, min(5, B // 3)); S_ = (A - x) * (B - x); y = A + B - x
        return O(locals(), v=1, q=r'가로의 길이가 $@A$ m, 세로의 길이가 $@B$ m인 직사각형 모양의 땅에 가로와 세로로 폭이 $x$ m인 길을 하나씩 곧게 냈더니 길을 뺀 땅의 넓이가 $@N\;\mathrm{m^2}$가 되었다. $x$의 값은?'.replace('@N', str(S_)), val=x, w=[(y, '방정식의 다른 근이다. 길의 폭은 땅의 세로보다 짧아야 한다.', '근의 조건'), (x + 1, FILL, ''), (2 * x, '길 하나의 폭이 아니라 두 길의 폭을 더했다.', DR)], lo=1, sol=r'길을 한쪽으로 밀어 붙이면 남은 땅은 $(@A-x)(@B-x)=@N$이다. $(x-@x)(x-@y)=0$이고 $0<x<@B$이므로 $x=@x$이다.'.replace('@N', str(S_)), key='길을 가장자리로 옮기면 남은 부분이 하나의 직사각형이 된다.', app='구한 근이 길이로 쓸 수 있는지 마지막에 확인한다.')
    if f == 2:
        x = g.randint(4, 15); a, b = g.randint(2, 6), g.randint(1, 3); S_ = (x + a) * (x - b); y = -(x + a - b)
        return O(locals(), v=2, q=r'정사각형의 가로의 길이를 $@a$만큼 늘이고 세로의 길이를 $@b$만큼 줄여 만든 직사각형의 넓이가 $@N$이다. 처음 정사각형의 한 변의 길이는?'.replace('@N', str(S_)), val=x, lo=1, w=[(x + a, '늘인 뒤의 가로의 길이를 답했다.', DR), (x - b, '줄인 뒤의 세로의 길이를 답했다.', DR), (abs(y), '음수인 근에서 부호를 떼고 답했다.', '근의 조건')], sol=r'한 변의 길이를 $x$라 하면 $(x+@a)(x-@b)=@N$이다. 정리하면 $(x-@x)(x@+c)=0$이고 $x>@b$이므로 $x=@x$이다.'.replace('@N', str(S_)).replace('@+c', co(-y, '')), key='처음 길이를 $x$로 놓고 바뀐 길이를 식으로 나타낸다.', app='길이를 물을 때는 $x$가 처음 길이인지 바뀐 길이인지 확인한다.')
    n = g.randint(6, 20); D = n * (n - 3) // 2
    return O(locals(), v=3, q=r'대각선의 개수가 $@D$인 볼록다각형의 변의 개수는?', val=n, lo=3, w=[(n - 3, '한 꼭짓점에서 그은 대각선의 개수를 답했다.', DR), (n + 1, FILL, ''), (n + 3, '$n-3$을 $n$으로 보고 3을 더했다.', '식 해석')], sol=r'$n$각형의 대각선은 $\dfrac{n(n-3)}2$개이다. $n(n-3)=@A$에서 $(n-@n)(n+@B)=0$이므로 $n=@n$이다.'.replace('@A', str(2 * D)).replace('@B', str(n - 3)), key='한 꼭짓점에서 자기 자신과 이웃한 두 꼭짓점에는 대각선을 그을 수 없다.', app='자연수 근만 답이 된다.')


@tpl('1', A2, '이차방정식', 4, '공통인 근을 갖는 이차방정식', sa=True)
def commonroot(g):
    r, s = g.sample([1, 2, 3, 4, -1, -2, -3], 2)
    if r + s == 0: raise Reject
    c = r * s * nz(g, -2, 3); k1, k2 = -Fr(r * r + c, r), -Fr(s * s + c, s); V = k1 + k2
    if k1 == k2 or c == r * s: raise Reject
    E = P([1, -r - s, r * s]); C = co(c, '')
    return O(locals(), q=r'이차방정식 $@E=0$의 두 근 중 적어도 하나가 이차방정식 $x^2+kx@C=0$의 근이 되도록 하는 모든 실수 $k$의 값의 합은?', val=V, lo=-99, w=[(k1, '근이 $@r$인 경우만 계산했다.', '경우 누락'), (k2, '근이 $@s$인 경우만 계산했다.', '경우 누락'), (-V, '$k$를 옮길 때 부호를 바꾸지 않았다.', SG), (-(r + s), '두 방정식이 같다고 보았다.', '조건 해석')], sol=r'첫 방정식의 근은 $@r, @s$이다. $x=@r$이 공통이면 $k=@{k1}$, $x=@s$가 공통이면 $k=@{k2}$이다. 합은 $@V$이다.', key='공통인 근은 두 방정식을 모두 만족시킨다.', app='풀 수 있는 방정식의 근부터 구해 하나씩 대입한다.')


@tpl('1', A2, '이차함수', 3, 'x축과 만나는 두 점 사이의 거리', sa=True)
def xdist(g):
    f = g.choice([1, 2]); a, h, d = g.choice([1, 1, 2, 3]), nz(g, -4, 4), g.randint(1, 5)
    if f == 1:
        k = h * h - d * d; E = P([1, -2 * h, 0]); D2 = 2 * d
        return O(locals(), v=1, q=r'이차함수 $y=@E+k$의 그래프가 $x$축과 만나는 두 점 사이의 거리가 $@{D2}$일 때, 상수 $k$의 값은?', val=k, lo=-99, w=[(h * h - 4 * d * d, '두 점 사이의 거리를 꼭짓점에서 한 점까지의 거리로 보았다.', '개념 혼동'), (d * d - h * h, '$k$의 부호를 바꾸어 구했다.', SG), (h * h + d * d, '빼야 할 값을 더했다.', SG)], sol=r'축이 $x=@h$이므로 두 점의 $x$좌표는 $@A, @B$이다. $k$는 두 근의 곱이므로 $k=@k$이다.'.replace('@A', F(h - d)).replace('@B', F(h + d)), key='두 교점은 축에 대하여 대칭이다.', app='축에서 양쪽으로 거리의 절반씩 떨어진 두 점을 찾는다.')
    c = [-a, 2 * a * h, a * (d * d - h * h)]; E = P(c); V = a * d**3; top = a * d * d
    return O(locals(), v=2, q=r'이차함수 $y=@E$의 그래프의 꼭짓점을 $\mathrm{A}$, 이 그래프가 $x$축과 만나는 두 점을 $\mathrm{B, C}$라 할 때, 삼각형 $\mathrm{ABC}$의 넓이는?', val=V, lo=1, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (Fr(V, 2), '밑변의 길이를 절반만 썼다.', '개념 혼동'), (top, '높이만 구했다.', DR)], sol=r'$y=-@*a(x@+m)^2+@{top}$이므로 높이는 $@{top}$이고, $x$축과는 $x=@A, @B$에서 만나 밑변은 $@C$이다. 넓이는 $@V$이다.'.replace('@+m', co(-h, '')).replace('@A', F(h - d)).replace('@B', F(h + d)).replace('@C', F(2 * d)), key='밑변은 두 교점 사이의 거리, 높이는 꼭짓점의 $y$좌표의 크기이다.', app='완전제곱식으로 고쳐 꼭짓점부터 구한다.')


@tpl('1', A2, '이차함수', 4, '치환과 이차함수의 최솟값', sa=True)
def substmin(g):
    h, m = nz(g, -3, 3), nz(g, -4, 4); u = m - g.randint(1, 4) if g.random() < .65 else m + g.randint(1, 3); d = nz(g, -6, 6); I = P([1, -2 * h, h * h + m]); B = -2 * u; f = lambda t: t * t + B * t + d
    V = f(max(m, u)); W = f(u); E = f'({I})^2{co(B, "("+I+")")}{co(d, "")}'
    return O(locals(), v=int(u < m) + 1, lv=4 if u < m else 3, q=r'모든 실수 $x$에 대하여 함수 $y=@E$의 최솟값은?', val=V, lo=-999, w=[(W, '치환한 문자가 가질 수 있는 값의 범위를 확인하지 않았다.', '범위 누락'), (f(-u), '축의 부호를 반대로 보았다.', SG), (f(0), '치환한 문자가 0일 때의 값을 구했다.', '개념 혼동'), (f(h), '$x$의 값을 치환한 문자에 그대로 넣었다.', '문자 혼동'), (m, '치환한 식의 최솟값을 답했다.', DR)], sol=r'$t=@I$라 하면 $t=(x@+c)^2@+m\ge @m$이다. $y=t^2@&{B}t@+d$의 축은 $t=@u$이다. $t\ge @m$에서는 $t=@M$일 때 최솟값 $@V$를 갖는다.'.replace('@+c', co(-h, '')).replace('@&{B}t', co(B, 't')).replace('@M', F(max(m, u))), key='치환하면 새 문자의 범위를 반드시 함께 옮겨야 한다.', app='$t$로 바꾼 줄 바로 옆에 $t$의 범위를 적는다.')


@tpl('1', A2, '이차함수', 3, '이차함수의 최대·최소의 활용', sa=True)
def quadopt(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        n = g.randint(3, 12); L = 4 * n; V = L * L // 8
        return O(locals(), v=1, q=r'길이가 $@L$ m인 철망으로 한쪽 면이 벽인 직사각형 모양의 꽃밭을 만들려고 한다. 벽에는 철망을 치지 않을 때, 꽃밭의 넓이의 최댓값은 몇 $\mathrm{m^2}$인가?', val=V, lo=1, w=[(L * L // 16, '벽이 없는 것처럼 네 변에 모두 철망을 쳤다.', '조건 누락'), (n, '넓이가 최대일 때 세로의 길이를 답했다.', DR), (L * L // 4, '넓이를 두 배로 계산했다.', '계산 확인')], sol=r'벽에 수직인 변의 길이를 $x$라 하면 넓이는 $x(@L-2x)=-2(x-@n)^2+@V$이다. $0<x<@A$에서 최댓값은 $@V$이다.'.replace('@A', str(L // 2)), key='벽 쪽 한 변에는 철망이 들지 않는다.', app='한 변을 $x$로 두고 나머지 변을 길이의 합에서 구한다.')
    if f == 2:
        p, u = g.choice([500, 800, 1000, 1200, 1500, 2000]), g.choice([50, 100]); k = g.choice([2, 5, 10]); q0 = g.choice([100, 120, 150, 200, 240, 300]); m = Fr(Fr(q0, k) - Fr(p, u), 2)
        if m.denominator > 1 or m <= 0: raise Reject
        V = int(p + u * m); best = max(range(0, q0 // k), key=lambda x: (p + u * x) * (q0 - k * x)); must(best == m)
        return O(locals(), v=2, q=r'어느 가게에서 빵 한 개의 값이 $@p$원이면 하루에 $@N$개가 팔리고, 값을 $@u$원 올릴 때마다 하루 판매량이 $@k$개씩 줄어든다고 한다. 하루 판매 금액이 최대가 되는 빵 한 개의 값은 몇 원인가?'.replace('@N', str(q0)), val=V, step=u, lo=p, w=[(int(u * m), '올린 금액만 답했다.', DR), (p + u * 2 * int(m), '축의 위치를 두 배로 보았다.', '계산 확인'), (p, '값을 올리지 않는 것이 가장 낫다고 보았다.', '조건 해석')], sol=r'$@{u}x$원 올리면 판매 금액은 $(@p+@{u}x)(@N-@{k}x)$원이다. 두 근의 한가운데인 $x=@m$에서 최대이므로 값은 $@V$원이다.'.replace('@N', str(q0)), key='곱으로 된 이차식은 두 근의 한가운데에서 최대가 된다.', app='전개하지 말고 0이 되는 두 값의 평균을 구한다.')
    t = g.randint(2, 6); h0 = 5 * g.randint(1, 9); v0 = 10 * t; V = 5 * t * t + h0
    return O(locals(), v=3, lv=2, q=r'지면으로부터 $@{h0}$ m 높이에서 똑바로 위로 던진 공의 $t$초 후의 높이는 $(-5t^2+@{v0}t+@{h0})$ m이다. 이 공이 가장 높이 올라갔을 때의 높이는 몇 m인가?', val=V, lo=1, w=[(5 * t * t, '던진 곳의 높이 $@{h0}$ m를 더하지 않았다.', MS), (t, '가장 높이 올라갈 때까지 걸린 시간을 답했다.', DR), (v0 + h0, '$t=1$일 때의 높이에 가까운 값이다. 축이 어디인지 확인한다.', '개념 혼동')], sol=r'$-5(t-@t)^2+@V$이므로 $t=@t$일 때 가장 높고, 높이는 $@V$ m이다.', key='이차함수의 최댓값은 꼭짓점의 $y$좌표이다.', app='시간을 묻는지 높이를 묻는지 끝까지 읽는다.')


@tpl('1', A2, '이차함수', 3, '이차함수의 그래프와 계수의 부호')
def coefsign(g):
    a = g.choice([-1, 1]); p, q = sorted(g.sample([-3, -2.5, -1.5, -.6, .5, 1.6, 2.5, 3], 2))
    if q - p < 1.8: raise Reject
    f = lambda x: a * (x - p) * (x - q); b, c = -a * (p + q), a * p * q; mx = abs(f((p + q) / 2)); k = 3 / mx
    if abs(b) < .2 or abs(f(1)) < .3 or abs(f(-1)) < .3: raise Reject
    pl = Plot(-4, 4, -4.3 if a > 0 else -3.4, 3.4 if a > 0 else 4.3, 260, 190); pl.cross(); pl.curve(lambda x: k * f(x), -4, 4)
    for x in (-1, 1): pl.b += [line(pl.X(x), pl.Y(0) - 3, pl.X(x), pl.Y(0) + 3), txt(pl.X(x), pl.Y(0) + (15 if k * f(x) > -.9 and k * f(x) <= 0 or f(x) > 0 else -6), x)]
    D = b * b - 4 * a * c; up = '위로' if a < 0 else '아래로'; ax = (p + q) / 2
    pool = [('$ab>0$', a * b > 0, f'축 $x=-\\dfrac{{b}}{{2a}}$가 $y$축의 {"왼쪽" if ax < 0 else "오른쪽"}에 있으므로 $a$와 $b$의 부호는 {"같다" if ax < 0 else "다르다"}.', SG), ('$ac<0$', a * c < 0, f'$y$절편 $c$는 {"양수" if c > 0 else "음수"}이고 $a$는 {"양수" if a > 0 else "음수"}이다.', SG), ('$a+b+c>0$', f(1) > 0, f'$x=1$일 때의 함숫값이므로 그래프가 $x$축의 {"위" if f(1) > 0 else "아래"}에 있다.', '대입 오류'),
            ('$a-b+c>0$', f(-1) > 0, f'$x=-1$일 때의 함숫값이므로 그래프가 $x$축의 {"위" if f(-1) > 0 else "아래"}에 있다.', '대입 오류'), ('$b^2-4ac>0$', True, '그래프가 $x$축과 서로 다른 두 점에서 만난다.', '개념 혼동'), ('$abc>0$', a * b * c > 0, '세 계수의 부호를 볼록한 방향, 축, $y$절편으로 하나씩 정해 곱한다.', SG)]
    b3 = g.sample(pool, 3); h = tuple(sorted(x[0] for x in b3))
    return dict(v=1 + (a > 0), fig=pl.out('이차함수의 그래프'), q='이차함수 $y=ax^2+bx+c$의 그래프가 그림과 같을 때, 〈보기〉에서 옳은 것만을 있는 대로 고른 것은? (단, $a,b,c$는 상수이다.)', bogi=b3, key='볼록한 방향은 $a$, 축의 위치는 $a$와 $b$, $y$절편은 $c$의 부호를 알려 준다.', app='$a+b+c$는 $x=1$, $a-b+c$는 $x=-1$에서의 함숫값으로 읽는다.')


@tpl('1', A2, '여러 가지 방정식', 3, '세제곱하여 1이 되는 허수', sa=True)
def omega(g):
    f = g.choice([1, 2]); w0 = complex(-.5, 3**.5 / 2) if f == 1 else complex(.5, 3**.5 / 2); a, b = g.sample(range(4, 60), 2); c = nz(g, 1, 6); k = g.choice([1, 1, -1]); z = lambda n: w0**(n % (3 if f == 1 else 6)); r = c * z(a) + k * c * z(b); d = nz(g, -5, 5)
    if abs(r.imag) > 1e-6 or a % 3 == 0 and b % 3 == 0: raise Reject
    V = round(r.real) + d; must(close(r.real, V - d)); E = '1' if f == 1 else '-1'; T_ = f'{co(c, f"omega^{{{a}}}", True)}{co(k*c, f"omega^{{{b}}}")}'.replace('omega', '\\omega'); m = 3 if f == 1 else 6; A, B = a % m, b % m; e = '\\omega^2+\\omega+1=0' if f == 1 else '\\omega^2-\\omega+1=0'
    pw = lambda n: '1' if n == 0 else '\\omega' if n == 1 else f'\\omega^{n}'
    return O(locals(), v=f, q=r'방정식 $x^3=@E$의 한 허근을 $\omega$라 할 때, $@{T_}@+d$의 값은?', val=V, lo=-99, w=[(c + k * c + d, '$\\omega$의 거듭제곱을 모두 1로 보았다.', '주기 착각'), (V + 2 * c, '$@e$에서 부호를 반대로 옮겼다.', SG), (d, '두 항의 합이 0이라고 보았다.', '계산 확인')], sol=r'$@e$이고 $\omega^{@m}=1$이다. $\omega^{@a}=@X$, $\omega^{@b}=@Y$이므로 정리하면 $@V$이다.'.replace('@X', pw(A)).replace('@Y', pw(B)), key='허근 $\\omega$는 이차방정식 $@e$도 만족시킨다.', app='지수를 @m으로 나눈 나머지로 바꾸어 적는다.')


@tpl('1', A2, '여러 가지 방정식', 3, '치환하여 푸는 사차방정식', sa=True)
def quartic(g):
    a = nz(g, -5, 5); p, q = g.randint(1, 8), -g.randint(1, 12); f = g.choice([1, 2, 3])
    if a * a + 4 * q >= 0: raise Reject
    X = P([1, a, 0]); A, B = -(p + q), p * q; E = f'({X})^2{co(A, "("+X+")")}{co(B, "")}'; t, V = {1: ('모든 실근의 곱', -p), 2: ('모든 허근의 곱', -q), 3: ('모든 실근의 합', -a)}[f]
    return O(locals(), v=f, q=r'사차방정식 $@E=0$의 @t은?', val=V, lo=-99, w=[(-q if f == 1 else -p if f == 2 else -2 * a, '허근과 실근이 나오는 이차방정식을 바꾸어 보았다.' if f < 3 else '허근의 합까지 더했다.', '경우 확인'), (-V, '근과 계수의 관계에서 부호를 놓쳤다.', SG), (B, '네 근 모두의 곱을 답했다.', DR), (p + q, '치환한 문자의 두 근을 더했다.', '문자 혼동')], sol=r'$@X=t$라 하면 $(t-@p)(t@+r)=0$이다. $@X=@p$는 판별식이 양수여서 실근을, $@X=@q$는 판별식이 음수여서 허근을 갖는다. 따라서 구하는 값은 $@V$이다.'.replace('@+r', co(-q, '')), key='치환해서 얻은 두 이차방정식마다 판별식으로 실근과 허근을 가른다.', app='근을 직접 구하지 말고 근과 계수의 관계를 쓴다.')


@tpl('1', A2, '여러 가지 방정식', 3, '켤레근을 갖는 삼차방정식', sa=True)
def cubicconj(g):
    a, b, r = nz(g, -2, 3), g.randint(1, 3), nz(g, -4, 4); q = [1, -2 * a, a * a + b * b]; c = mul(q, [1, -r]); A, B, C = c[1:]; z = F(a) + co(b, 'i'); f = g.choice([1, 2]); V = r if f == 1 else A + B; t = '실근은' if f == 1 else '$a+b$의 값은'; Q = P(q); L = lin(r); y = F(a) + co(-b, 'i')
    return O(locals(), v=f, q=r'삼차방정식 $x^3+ax^2+bx@+C=0$의 한 근이 $@z$일 때, ' + ('이 방정식의 @t?' if f == 1 else '실수 $a,b$에 대하여 @t?') + r' (단, ' + ('$a,b$는 실수이고 ' if f == 1 else '') + r'$i=\sqrt{-1}$)', val=V, lo=-99, w=[(-r if f == 1 else -A + B, '근과 계수의 부호를 반대로 연결했다.', SG), (C if f == 1 else A + B + C, '상수항을 섞어 계산했다.', DR), (Fr(C, a * a + b * b) if f == 1 else A - B, '마지막 부호를 놓쳤다.', SG)], sol=r'계수가 실수이므로 $@y$도 근이다. 두 근을 갖는 이차식은 $@Q$이고 상수항을 비교하면 $x^3+ax^2+bx@+C=(@Q)(@L)$이다. ' + ('실근은 $@r$이다.' if f == 1 else '전개하면 $a=@A,\\;b=@B$이다.'), key='계수가 실수인 방정식의 허근은 켤레끼리 짝을 이룬다.', app='두 허근으로 이차식을 만들고 상수항으로 남은 인수를 찾는다.')


@tpl('1', A2, '여러 가지 방정식', 4, '삼차방정식의 근의 조건', sa=True)
def cubiccond(g):
    f = g.choice([1, 2]); n = g.choice([2, 3, 4, 5]) if f == 1 else 0; m = n * n if f == 1 else g.randint(2, 20); r = g.choice([1, -1])
    # (x-r)(x^2+kx+m)
    E = f'x^3+(k{co(-r, "")})x^2+({m}{"-" if r == 1 else "+"}k)x{co(-r*m, "")}'; L = lin(r); s3 = Fr(-(1 + m), r)
    if f == 1:
        ks = {2 * n, -2 * n, int(s3)}; V = sum(ks)
        return O(locals(), v=1, q=r'삼차방정식 $@E=0$이 중근을 갖도록 하는 모든 실수 $k$의 값의 합은?', val=V, lo=-99, w=[(0, '이차방정식이 중근을 갖는 경우만 생각했다.', '경우 누락'), (-V, '$x=@r$을 넣어 구한 $k$의 부호를 놓쳤다.', SG), (V + 2 * n, '판별식에서 나온 $k$ 가운데 하나를 빠뜨렸다.', '경우 누락'), (V - 2 * n, '판별식에서 나온 $k$ 가운데 하나를 빠뜨렸다.', '경우 누락')], sol=r'$x=@r$을 넣으면 0이므로 $(@L)(x^2+kx+@m)=0$이다. 이차방정식이 중근을 가지면 $k=\pm@d$, $x=@r$이 이차방정식의 근이면 $k=@K$이다. 합은 $@V$이다.'.replace('@d', str(2 * n)).replace('@K', F(s3)), key='중근은 이차인수의 중근일 때와 두 인수가 같은 근을 가질 때 생긴다.', app='인수분해한 뒤 경우를 두 갈래로 나누어 적는다.')
    ks = [k for k in range(-40, 41) if k * k < 4 * m]; V = len(ks); M_ = max(ks)
    return O(locals(), v=2, lv=3, q=r'삼차방정식 $@E=0$이 허근을 갖도록 하는 정수 $k$의 개수는?', val=V, w=[(M_, '양수인 $k$만 세었다.', '경우 누락'), (V - 1, '$k=0$을 빠뜨렸다.', '경우 누락'), (V + 2, '중근이 되는 경계까지 세었다.', '경계 포함')], sol=r'$(@L)(x^2+kx+@m)=0$에서 이차방정식의 판별식이 음수여야 한다. $k^2<@A$이므로 정수 $k$는 $-@Z$부터 $@Z$까지 $@V$개이다.'.replace('@A', str(4 * m)).replace('@Z', str(M_)), key='삼차방정식에서 허근은 이차인수에서만 나온다.', app='문자가 있어도 항상 근이 되는 수를 먼저 찾는다.')


@tpl('1', A2, '여러 가지 방정식', 3, '삼차방정식의 활용', sa=True, w=.7)
def boxvol(g):
    x = g.randint(1, 4); a, b = g.randint(4 * x, 30), g.randint(4 * x, 30); a, b = max(a, b), min(a, b); V0 = x * (a - 2 * x) * (b - 2 * x); sols = [t for t in range(1, (b + 1) // 2) if t * (a - 2 * t) * (b - 2 * t) == V0 and 2 * t < b]
    if sols != [x] or a == b and x > 3: raise Reject
    if V0 > 2000: raise Reject
    return O(locals(), q=r'가로의 길이가 $@a$ cm, 세로의 길이가 $@b$ cm인 직사각형 모양 종이의 네 귀퉁이에서 크기가 같은 정사각형을 잘라 내고 접어서 뚜껑이 없는 상자를 만들었더니 부피가 $@N\;\mathrm{cm^3}$였다. 잘라 낸 정사각형의 한 변의 길이가 자연수일 때, 그 길이는 몇 cm인가?'.replace('@N', str(V0)), val=x, lo=1, w=[(2 * x, '양쪽에서 잘라 낸 길이를 더해 답했다.', DR), (b - 2 * x, '상자 밑면의 세로의 길이를 답했다.', DR), (a - 2 * x, '상자 밑면의 가로의 길이를 답했다.', DR)], sol=r'잘라 낸 한 변의 길이를 $x$라 하면 $x(@a-2x)(@b-2x)=@N$이다. $x=1,2,3,\cdots$을 차례로 넣으면 $x=@x$일 때 성립하고, 다른 자연수는 조건에 맞지 않는다.'.replace('@N', str(V0)), key='가로와 세로에서 양쪽으로 $x$씩, 모두 $2x$씩 줄어든다.', app='자연수라는 조건이 있으면 작은 수부터 넣어 인수를 찾는다.')


@tpl('1', A2, '여러 가지 방정식', 4, '인수분해하여 푸는 연립이차방정식', sa=True)
def factsys(g):
    p, q = g.sample([-3, -2, -1, 1, 2, 3, 4], 2); c = g.randint(1, 5); A, B = p * p + c, q * q + c; N = A * B // gcd(A, B) * g.choice([1, 1, 2]); u, v_ = Fr(p * N, A), Fr(q * N, B)
    if u == v_ or N > 400: raise Reject
    E = 'x^2' + co(-(p + q), 'xy') + co(p * q, 'y^2'); V, W = max(u, v_), min(u, v_); G = f'(x{co(-p,"y")})(x{co(-q,"y")})=0'; C = co(c, 'y^2'); X = f'x={co(p,"y",True)}'; Y = f'x={co(q,"y",True)}'; k, l = Fr(N, A), Fr(N, B)
    return O(locals(), q=r'연립방정식 $\begin{cases}@E=0\\x^2@C=@N\end{cases}$을 만족시키는 실수 $x,y$에 대하여 $xy$의 최댓값은?', val=V, lo=-999, w=[(W, '$xy$의 값 가운데 작은 쪽을 골랐다.', DR), (V + W, '두 경우의 값을 더했다.', DR), (max(k, l), '$y^2$의 값을 답했다.', DR), (-V, '부호를 놓쳤다.', SG)], sol=r'첫 식을 인수분해하면 $@G$이다. $@X$이면 $y^2=@k$, $xy=@u$이고, $@Y$이면 $y^2=@l$, $xy=@w$이다. 최댓값은 $@V$이다.'.replace('@w', F(v_)), key='한쪽 이차식을 인수분해하면 일차식 두 개로 나뉜다.', app='0이 있는 식부터 인수분해해 두 경우로 가른다.')


@tpl('1', A2, '여러 가지 부등식', 3, '연립일차부등식과 정수인 해', sa=True)
def linineq(g):
    p, n = g.randint(-4, 6), g.randint(2, 6); f = g.choice([1, 2]); a = g.randint(2, 4); c = nz(g, -5, 5); d = c + a * p - p  # ax + c > x + ... : (a-1)x > (a-1)p
    L_ = f'{P([a, c])}>{P([1, c + (a-1)*p])}'; k = g.randint(2, 4); e = nz(g, 1, 6)
    if f == 1: Rr = f'{P([k, -e])}\\le {P([k-1, 0])}+a'; V = p + n - e; t = '최솟값'; cnt = lambda A: sum(1 for x in range(-60, 90) if x > p and x <= A + e); sol = f'첫 부등식에서 $x>{p}$, 둘째 부등식에서 $x\\le a+{e}$이다. 정수가 ${p+1}$부터 ${p+n}$까지 {n}개이려면 ${p+n}\\le a+{e}<{p+n+1}$이다. $a$의 최솟값은 ${V}$이다.'; must(cnt(V) == n and cnt(V - Fr(1, 9)) == n - 1); w = [(V + 1, '정수가 한 개 더 늘어나는 경계를 골랐다.', '경계 포함'), (V - 1, f'시작하는 정수를 ${p}$로 보았다. $x={p}$는 해가 아니다.', '경계 포함'), (p + n, '$a+%d$의 값을 $a$로 답했다.' % e, DR)]
    else: Rr = f'{P([k, -e])}<{P([k-1, 0])}+a'; V = p + n + 1 - e; t = '최댓값'; cnt = lambda A: sum(1 for x in range(-60, 90) if x > p and x < A + e); sol = f'첫 부등식에서 $x>{p}$, 둘째 부등식에서 $x<a+{e}$이다. 정수가 ${p+1}$부터 ${p+n}$까지 {n}개이려면 ${p+n}<a+{e}\\le{p+n+1}$이다. $a$의 최댓값은 ${V}$이다.'; must(cnt(V) == n and cnt(V + Fr(1, 9)) == n + 1); w = [(V - 1, '$x<a+%d$에서 끝값이 해에 들지 않는 것을 놓쳤다.' % e, '경계 누락'), (V + 1, '정수가 한 개 더 늘어난다.', '경계 포함'), (p + n + 1, '$a+%d$의 값을 $a$로 답했다.' % e, DR)]
    if k == 1: raise Reject
    return O(dict(locals(), Lx=L_), v=f, q=r'연립부등식 $\begin{cases}@{Lx}\\@{Rr}\end{cases}$을 만족시키는 정수 $x$의 개수가 $@n$이 되도록 하는 실수 $a$의 @t은?', val=V, lo=-99, w=w, sol=sol, key='정수의 개수 조건은 수직선에서 끝값이 놓일 수 있는 범위로 바꾼다.', app='끝값이 포함되는지 부등호의 등호를 보고 따로 확인한다.')


@tpl('1', A2, '여러 가지 부등식', 2, '해가 주어진 이차부등식', sa=True)
def quadsol(g):
    p, q = sorted(g.sample(range(-6, 9), 2)); f = g.choice([1, 2, 3])
    if p * q == 0 or q - p < 2: raise Reject
    if f == 1: V = -(p + q) + p * q; return O(locals(), v=1, q=r'이차부등식 $x^2+ax+b<0$의 해가 $@p<x<@q$일 때, 상수 $a,b$에 대하여 $a+b$의 값은?', val=V, lo=-99, w=[(p + q + p * q, '$a$는 두 근의 합에 $-$를 붙인 값이다.', SG), (-(p + q) - p * q, '$b$의 부호를 반대로 썼다.', SG), (p + q, '두 경계의 합만 구했다.', DR)], sol=r'$@p, @q$가 이차방정식 $x^2+ax+b=0$의 두 근이므로 $a=@A,\;b=@B$이다.'.replace('@A', F(-p - q)).replace('@B', F(p * q)), key='이차부등식의 해의 경계는 이차방정식의 근이다.', app='해를 $(x-p)(x-q)<0$으로 되돌려 적는다.')
    if f == 2:
        m, n = g.choice([2, 3, -1, -2]), nz(g, -5, 5); a, b = Fr(p - n, m), Fr(q - n, m); V = a + b; E = P([m, n]); lo_, hi = min(a, b), max(a, b)
        return O(locals(), v=2, lv=3, q=r'이차부등식 $f(x)<0$의 해가 $@p<x<@q$일 때, 부등식 $f(@E)<0$의 해는 $\alpha<x<\beta$이다. $\alpha+\beta$의 값은?', val=V, lo=-99, w=[(p + q, '$x$ 자리에 들어간 식을 바꾸지 않고 그대로 답했다.', '조건 누락'), (Fr(m * (p + q) + 2 * n), '경계를 $@E$에 넣어 계산했다. 거꾸로 풀어야 한다.', '방향 혼동'), (Fr(p + q + 2 * n, m), '상수항을 옮길 때 부호를 바꾸지 않았다.', SG)], sol=r'$@p<@E<@q$를 풀면 $@A<x<@B$이다. 합은 $@V$이다.'.replace('@A', F(lo_)).replace('@B', F(hi)), key='$f(\\square)<0$이면 $\\square$가 처음 해의 범위에 들어간다.', app='$f(x)$의 식을 구하지 말고 괄호 안의 식을 범위에 넣는다.')
    k = g.choice([-1, -2]); a, b, c = k, -k * (p + q), k * p * q  # ax²+bx+c>0 : p<x<q → cx²+bx+a
    if p < 0 < q or p < 0: raise Reject
    N = sum(1 for x in range(-40, 60) if a * x * x - b * x + c > 0); must(N == q - p - 1)
    V = -(p + q)
    return O(locals(), v=3, lv=3, q=r'이차부등식 $ax^2+bx+c>0$의 해가 $@p<x<@q$일 때, 이차부등식 $ax^2-bx+c>0$을 만족시키는 모든 정수 $x$의 값의 합은?', val=-sum(range(p + 1, q)), lo=-99, w=[(sum(range(p + 1, q)), '일차항의 부호가 바뀌면 해가 $y$축에 대하여 뒤집히는 것을 놓쳤다.', SG), (-sum(range(p, q + 1)), '경계의 값까지 더했다.', '경계 포함'), (V, '두 경계만 더했다.', DR)], sol=r'$ax^2-bx+c$는 $ax^2+bx+c$에서 $x$를 $-x$로 바꾼 식이다. $@p<-x<@q$에서 $-@q<x<-@p$이므로 정수의 합은 $@W$이다.'.replace('@W', F(-sum(range(p + 1, q)))), key='$x$ 대신 $-x$를 넣은 식은 일차항의 부호만 바뀐다.', app='계수를 모두 구하기 전에 두 식의 관계를 먼저 본다.')


@tpl('1', A2, '여러 가지 부등식', 3, '이차부등식의 활용', sa=True)
def ineqapp(g):
    p, q = sorted(g.sample(range(1, 9), 2)); f = g.choice([1, 2])
    if q - p < 1: raise Reject
    if f == 1:
        h0 = g.choice([0, 5, 10, 15, 20]); v0 = 5 * (p + q); H = 5 * p * q + h0; V = q - p; h = f'+{h0}' if h0 else ''
        return O(locals(), v=1, q=r'지면에서 쏘아 올린 물체의 $t$초 후의 높이가 $(-5t^2+@{v0}t@h)$ m이다. 이 물체의 높이가 $@H$ m 이상인 시간은 몇 초 동안인가?'.replace('지면에서', '지면에서' if h0 == 0 else '건물 옥상에서'), val=V, lo=0, w=[(q, '높이가 $@H$ m에 이르는 나중 시각을 답했다.', DR), (p, '높이가 $@H$ m에 이르는 처음 시각을 답했다.', DR), (p + q, '두 시각을 뺀 것이 아니라 더했다.', SG)], sol=r'$-5t^2+@{v0}t@h\ge @H$를 정리하면 $(t-@p)(t-@q)\le0$이다. $@p\le t\le @q$이므로 $@V$초 동안이다.', key='몇 초 동안인지는 두 경계 시각의 차이다.', app='시각을 묻는지 시간을 묻는지 구별한다.')
    a, b = 2 * q, g.randint(1, 5); L = 2 * (p + q); S_ = p * q
    if p == q: raise Reject
    return O(locals(), v=2, q=r'둘레의 길이가 $@L$인 직사각형의 넓이가 $@N$ 이상이 되도록 하는 가로의 길이의 최댓값과 최솟값의 차는?'.replace('@N', str(S_)), val=q - p, lo=0, w=[(q, '최댓값만 구했다.', DR), (p + q, '차가 아니라 합을 구했다.', DR), (p, '최솟값만 구했다.', DR)], sol=r'가로의 길이를 $x$라 하면 세로는 $@A-x$이고 $x(@A-x)\ge @N$이다. $(x-@p)(x-@q)\le0$에서 $@p\le x\le @q$이므로 차는 $@V$이다.'.replace('@A', str(p + q)).replace('@N', str(S_)).replace('@V', str(q - p)), key='둘레의 절반이 가로와 세로의 합이다.', app='길이를 $x$로 놓고 다른 변을 바로 나타낸다.')


@tpl('1', A2, '여러 가지 부등식', 3, '절댓값 기호가 두 개인 부등식', sa=True)
def abs2(g):
    a, b = sorted(g.sample(range(-5, 7), 2)); f = g.choice([1, 2]); d = b - a; k = d + 2 * g.randint(1, 5) if f == 1 else d + g.randint(1, 8); e = g.choice([0, 1]); A, B = f'|{lin(a)}|' if a else '|x|', f'|{lin(b)}|' if b else '|x|'; o = '\\le' if e else '<'; ok = lambda x: abs(x - a) + abs(x - b) <= k if e else abs(x - a) + abs(x - b) < k; xs = [x for x in range(-60, 60) if ok(x)]; l, h = Fr(a + b - k, 2), Fr(a + b + k, 2)
    if f == 1: V, t = len(xs), '정수 $x$의 개수'; w = [(len(xs) + (-2 if e else 2), '양 끝값이 해에 드는지를 반대로 판단했다.', '경계 확인'), (d + 1, '두 절댓값이 0이 되는 점 사이만 세었다.', '경우 누락'), (len(xs) - 1, '정수 하나를 빠뜨리고 세었다.', '세기 실수')]
    else: V, t = sum(xs), '모든 정수 $x$의 값의 합'; w = [(len(xs), '합이 아니라 개수를 구했다.', DR), (a + b, '두 경계의 합만 구했다.', DR), (sum(xs) - (xs[0] if xs else 0), '가장 작은 정수를 빠뜨렸다.', '세기 실수')]
    return O(locals(), v=f, q=r'부등식 $@A+@B@o @k$를 만족시키는 ' + J(t, '은/는') + '?', val=V, lo=-99 if f == 2 else 0, w=w, sol=r'$x$가 $@a$보다 작을 때, $@a$와 $@b$ 사이일 때, $@b$ 이상일 때로 나누어 풀면 해는 $@l@o x@o @h$이다. 이 범위의 정수로 계산하면 $@V$이다.', key='절댓값 안의 식이 0이 되는 두 점에서 범위를 세 갈래로 나눈다.', app='두 점까지의 거리의 합으로 보면 양쪽으로 똑같이 벌어진다.')


@tpl('1', A2, '여러 가지 부등식', 5, '연립이차부등식의 정수인 해의 개수', sa=True)
def sysquadcond(g):
    p, q = g.randint(-5, -1), g.randint(3, 7); c = g.randint(1, q - 1); n = g.randint(1, 3); E = P(mul([1, -p], [1, -q])); f = g.choice([1, 2])
    cnt = lambda a: sum(1 for x in range(-60, 80) if (x - p) * (x - q) > 0 and (x - c) * (x - a) < 0); U, W = q + n + 1, p - n - 1
    must(cnt(U) == n and cnt(U + Fr(1, 7)) == n + 1 and cnt(W) == n and cnt(W - Fr(1, 7)) == n + 1); V = U if f == 1 else U + W; t = '최댓값' if f == 1 else '최댓값과 최솟값의 합'; G = f'x^2-(a+{c})x+{co(c, "a", True)}'
    return O(locals(), v=f, lv=4 if f == 1 else 5, q=r'연립부등식 $\begin{cases}@E>0\\@G<0\end{cases}$을 만족시키는 정수 $x$가 $@n$개가 되도록 하는 실수 $a$의 @t은?', val=V, lo=-99, w=[(V - 1 if f == 1 else U, '끝값이 해에 들지 않으므로 $a$가 한 칸 더 갈 수 있다.' if f == 1 else '$a<@c$인 경우를 빠뜨렸다.', '경계 확인'), (V + 1, '$a$가 이 값이면 정수가 하나 더 늘어난다.', '경계 확인'), (W if f == 2 else q + n - 1, '최솟값만 구했다.' if f == 2 else '첫 부등식의 경계 $x=@q$도 해라고 보았다.', '경계 확인'), (p + q, '첫 부등식의 두 경계를 더했다.', DR)],
             sol=r'첫 부등식의 해는 $x<@p$ 또는 $x>@q$이고, 둘째는 $(x-@c)(x-a)<0$이다. $a>@c$이면 $@q$보다 큰 정수 @n개가 들어가야 하므로 $@A<a\le @U$이다. $a<@c$이면 $@p$보다 작은 정수 @n개가 들어가야 하므로 $@W\le a<@B$이다. 구하는 값은 $@V$이다.'.replace('@A', str(U - 1)).replace('@B', str(W + 1)), key='문자가 든 이차부등식은 두 근의 크기를 나누어 생각한다.', app='수직선 위에 고정된 해를 먼저 그리고 $a$를 움직여 본다.')


def _ring(k, inner=True, w=170):
    import math; c = w / 2; r = c - 12; b = [f'<circle cx="{c}" cy="{c}" r="{r}" class="c1" fill="none"/>']; r0 = r * .42 if inner else 0
    if inner: b.append(f'<circle cx="{c}" cy="{c}" r="{r0:.1f}" class="c1" fill="none"/>')
    for i in range(k): t = 2 * math.pi * i / k - math.pi / 2; b.append(path([(c + r0 * math.cos(t), c + r0 * math.sin(t)), (c + r * math.cos(t), c + r * math.sin(t))]))
    labs = 'ABCDEF'
    for i in range(k): t = 2 * math.pi * (i + .5) / k - math.pi / 2; q = (r0 + r) / 2 if inner else r * .6; b.append(txt(c + q * math.cos(t), c + q * math.sin(t) + 4, labs[i]))
    if inner: b.append(txt(c, c + 4, labs[k]))
    return svg(w, w, ''.join(b), f'원을 나눈 영역 {k + inner}개')


@tpl('1', A3, '합의 법칙과 곱의 법칙', 3, '이웃한 영역 칠하기', sa=True)
def coloring(g):
    k, inn = g.choice([(4, 1), (3, 1), (4, 0), (5, 0), (5, 1)]); n = g.choice([3, 4, 5]); adj = [(i, (i + 1) % k) for i in range(k)] + ([(i, k) for i in range(k)] if inn else []); m = k + inn
    cs = [c for c in product(range(n), repeat=m) if all(c[i] != c[j] for i, j in adj)]; V = len(cs)
    if V == 0 or V > 999 or V < 12: raise Reject
    al = sum(1 for c in cs if len(set(c)) == min(m, n)); A = n * (n - 1)**(m - 1); D = perm(n, m) if n >= m else al; N = '@n가지' ; line_ = f'({n-1})^{k}' ; ring = lambda q: (q - 1)**k + (-1)**k * (q - 1)
    must(V == (n * ring(n - 1) if inn else ring(n))); u = n - 1 if inn else n; Rg = ring(u); Sa = sum(c[0] == c[2] for c in cs) // (n if inn else 1); Sb = Rg - Sa
    return O(locals(), v=k * 2 + inn, lv=3 if V < 100 else 4, fig=_ring(k, inn), q=r'그림과 같이 나누어진 $@m$개의 영역에 서로 다른 $@n$가지 색의 전부 또는 일부를 사용하여 색을 칠하려고 한다. 같은 색을 여러 번 사용할 수 있으나 이웃한 영역에는 서로 다른 색을 칠할 때, 색을 칠하는 방법의 수는?', val=V, lo=1, w=[(A, '한 바퀴 돌아 만나는 마지막 영역이 첫 영역과도 이웃한다는 조건을 빠뜨렸다.', '조건 누락'), (al if al else D, '쓸 수 있는 색을 모두 쓰는 경우만 세었다.', '경우 누락'), (V // n, '첫 영역의 색을 고르는 방법을 곱하지 않았다.', '곱의 법칙'), (2 * V, FILL, '')], step=n * 2,
             sol=(r'가운데 영역은 $@n$가지로 칠할 수 있고, 둘레의 $@k$개 영역은 남은 $@u$가지 색으로 이웃끼리 다르게 칠한다. ' if inn else '') + ('둘레의 세 영역은 서로 모두 이웃하므로 색이 모두 다르다. 둘레는 $@{Rg}$가지이다. ' if k == 3 else '이웃하지 않은 A와 C의 색이 같은 경우가 $@{Sa}$가지, 다른 경우가 $@{Sb}$가지이므로 ' + ('둘레는' if inn else '모두') + ' $@{Sa}+@{Sb}=@{Rg}$가지이다. ') + (r'따라서 모두 $@n\times@{Rg}=@V$가지이다.' if inn else ''), key='한 바퀴 이어진 영역은 떨어진 두 영역의 색이 같은 경우와 다른 경우로 나누어 센다.', app='가장 많은 영역과 이웃한 곳부터 칠한다.')


@tpl('1', A3, '합의 법칙과 곱의 법칙', 2, '약수의 개수', sa=True)
def divisors(g):
    a, b, c = g.randint(1, 5), g.randint(1, 3), g.choice([0, 1, 1, 2]); r = g.choice([5, 7]); N = 2**a * 3**b * r**c; f = g.choice([1, 2, 3])
    if N > 3000: raise Reject
    ds = [d for d in range(1, N + 1) if N % d == 0]; al = len(ds); fac = f'2^{a}\\times3^{b}' + (f'\\times{r}^{c}' if c else ''); fac = fac.replace('^1', '')
    k = {1: '양의 약수의 개수', 2: '양의 약수 중에서 짝수의 개수', 3: '양의 약수 중에서 3의 배수의 개수'}[f]; V = {1: al, 2: sum(d % 2 == 0 for d in ds), 3: sum(d % 3 == 0 for d in ds)}[f]
    ex = '(%s)' % ')('.join(str(x) + '+1' for x in (a, b, c) if x)
    w = [(a * b * max(c, 1), '지수에 1을 더하지 않고 곱했다. 0제곱인 경우도 있다.', '경우 누락'), (a + b + c + 1, '곱해야 할 것을 더했다.', '곱의 법칙'), (al if f > 1 else al - 2, '조건에 맞지 않는 약수까지 세었다.' if f > 1 else '1과 자기 자신을 빼고 세었다.', '조건 누락'), (al - V if f > 1 else al - 1, '조건에 맞지 않는 쪽을 세었다.' if f > 1 else '1을 빼고 세었다.', DR)]
    s = {1: f'지수에 1씩 더해 곱하면 ${V}$개이다.', 2: f'짝수인 약수는 2의 지수가 1부터 {a}까지 {a}가지이고, 나머지 소인수의 지수를 고르는 방법을 곱하면 ${V}$개이다.', 3: f'3의 배수인 약수는 3의 지수가 1부터 {b}까지 {b}가지이고, 나머지 소인수의 지수를 고르는 방법을 곱하면 ${V}$개이다.'}[f]
    return O(locals(), v=f, lv=1 if f == 1 else 2, q=r'$@N$의 @k는?', val=V, lo=1, w=w, sol=r'$@N=@{fac}$이다. ' + s, key='약수는 소인수마다 지수를 하나씩 골라 곱한 수이다.', app='조건이 붙으면 그 소인수의 지수 범위만 바꾼다.')


@tpl('1', A3, '합의 법칙과 곱의 법칙', 3, '부등식과 순서쌍의 개수', sa=True)
def paircount(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a, b, n = g.randint(1, 2), g.randint(2, 4), g.randint(8, 16)
        if a == b: raise Reject
        ps = [(x, y) for x in range(1, 40) for y in range(1, 40) if a * x + b * y <= n]; V = len(ps); eq = sum(1 for x in range(1, 40) for y in range(1, 40) if a * x + b * y == n); z = sum(1 for x in range(40) for y in range(40) if a * x + b * y <= n); E = co(a, 'x', True) + co(b, 'y'); ys = max(y for _, y in ps); yl = ', '.join(str(j) for j in range(1, ys + 1)); rows = '+'.join(str(sum(1 for x, y in ps if y == j)) for j in range(1, ys + 1))
        return O(locals(), v=1, q=r'부등식 $@E\le @n$을 만족시키는 자연수 $x, y$의 순서쌍 $(x,y)$의 개수는?', val=V, lo=1, w=[(eq, '등호가 성립하는 경우만 세었다.', '조건 해석'), (z, '0도 자연수로 보고 세었다.', '범위 착각'), (V - eq, '등호가 성립하는 경우를 빠뜨렸다.', '경우 누락')], sol=r'$y=@{yl}$일 때 가능한 $x$의 개수를 차례로 더하면 $@{rows}=@V$이다.', key='계수가 큰 문자부터 값을 정하면 경우가 적어진다.', app='$y$의 값마다 $x$의 최댓값을 적어 표로 만든다.')
    a, b, c = g.randint(1, 4), g.randint(1, 4), g.randint(2, 5); d = {2: (100, 50, 10), 3: (500, 100, 10)}[f] if g.random() < .5 else (1000, 500, 100) if f == 2 else (5000, 1000, 100); amt = {x * d[0] + y * d[1] + z * d[2] for x in range(a + 1) for y in range(b + 1) for z in range(c + 1)} - {0}; W = (a + 1) * (b + 1) * (c + 1) - 1; U = len(amt)
    if U == W and (f == 2 or g.random() < .85): raise Reject
    V = W if f == 2 else U; o = U if f == 2 else W; t = '지불할 수 있는 방법의 수' if f == 2 else '지불할 수 있는 금액의 수'; mm = max(amt) // d[2]
    s = f'각 돈을 0개부터 가진 만큼 쓸 수 있으므로 $({a}+1)({b}+1)({c}+1)-1={W}$가지이다.' if f == 2 else (f'만들 수 있는 금액을 겹치는 것 없이 세면 ${U}$가지이다.' + (f' 같은 금액이 되는 경우가 있어 지불 방법의 수 ${W}$보다 적다.' if U != W else ' 이 경우에는 서로 다른 방법이 모두 서로 다른 금액이 된다.'))
    x, y, z = d
    return O(locals(), v=f, lv=2 if f == 2 else 4, q=r'$@x$원짜리 $@a$개, $@y$원짜리 $@b$개, $@z$원짜리 $@c$개의 돈이 있다. 이 돈의 일부 또는 전부를 사용하여 @t는? (단, 0원을 지불하는 경우는 제외한다.)', val=V, lo=1, w=[(V + 1, '0원을 지불하는 경우를 빼지 않았다.', '조건 누락'), (a * b * c, '하나도 쓰지 않는 경우를 생각하지 않았다.', '경우 누락'), (o, '방법의 수와 금액의 수를 바꾸어 세었다.', DR), (a + b + c, '개수를 모두 더했다.', '곱의 법칙')], sol=s, key='지불 방법과 지불 금액은 다르다. 같은 금액이 되는 방법이 여럿일 수 있다.', app='큰 돈을 작은 돈으로 바꿀 수 있는지 먼저 확인한다.')


@tpl('1', A3, '순열', 3, '자리가 정해진 순열', sa=True)
def arrange(g):
    f = g.choice([1, 2, 3, 4, 5]); FA = factorial
    if f == 1:
        a = g.choice([2, 3, 4]); same = g.choice([0, 1]); b = a if same else a - 1
        if b < 2: raise Reject
        V = FA(a) * FA(b) * (2 if same else 1); al = FA(a + b); must(V == sum(1 for p in permutations(range(a + b)) if all((p[i] < a) != (p[i + 1] < a) for i in range(a + b - 1))) if a + b < 8 else True)
        return O(locals(), v=1, q=r'남학생 $@a$명과 여학생 $@b$명을 한 줄로 세울 때, 남학생과 여학생이 번갈아 서는 방법의 수는?', val=V, lo=1, step=12, w=[(FA(a) * FA(b) * (1 if same else 2), '맨 앞에 설 수 있는 쪽이 한 가지인지 두 가지인지 잘못 보았다.', '경우 확인'), (al, '조건 없이 모두 세웠다.', '조건 누락'), (FA(a) + FA(b), '곱해야 할 것을 더했다.', '곱의 법칙')], sol=(r'남학생이 맨 앞인 경우와 여학생이 맨 앞인 경우 두 가지가 있다. $2\times@a!\times@b!=@V$이다.' if same else r'남학생이 한 명 더 많으므로 맨 앞과 맨 뒤는 남학생이다. $@a!\times@b!=@V$이다.'), key='두 무리의 수가 같으면 맨 앞에 올 수 있는 무리가 둘이다.', app='자리의 틀을 먼저 그려 본다.')
    if f == 2:
        n, k = g.choice([(5, 1), (5, 2), (6, 1), (6, 2), (6, 3), (7, 2), (7, 3)]); V = perm(n - 2, k) * 2 * FA(n - k - 1); must(V == sum(1 for p in permutations(range(n)) if abs(p.index(0) - p.index(1)) == k + 1)) if n < 7 else None
        if V > 5000: raise Reject
        return O(locals(), v=2, q=r'A, B를 포함한 $@n$명을 한 줄로 세울 때, A와 B 사이에 $@k$명이 서는 방법의 수는?', val=V, lo=1, step=24, w=[(V // 2, 'A와 B가 자리를 바꾸는 경우를 빠뜨렸다.', '경우 누락'), (comb(n - 2, k) * 2 * FA(n - k - 1), 'A와 B 사이에 서는 사람의 순서를 생각하지 않았다.' if k > 1 else FILL, '순서 누락'), (perm(n - 2, k) * 2, '묶음과 나머지 사람을 늘어놓는 방법을 곱하지 않았다.', '곱의 법칙')], sol=r'사이에 설 $@k$명을 골라 세우는 방법은 $@A$가지, A와 B의 자리는 2가지이다. 이 $@B$명을 한 묶음으로 보고 나머지와 세우면 $@C!$가지이다. 모두 $@V$가지이다.'.replace('@A', str(perm(n - 2, k))).replace('@B', str(k + 2)).replace('@C', str(n - k - 1)), key='사이에 서는 사람까지 한 묶음으로 본다.', app='묶음 안의 순서와 묶음 밖의 순서를 따로 센다.')
    if f == 3:
        n = g.choice([5, 6, 7]); k = g.choice([2, 3]); V = FA(n) // FA(k); L_ = 'A, B' if k == 2 else 'A, B, C'; o = 'A가 B보다 앞에' if k == 2 else 'A, B, C가 이 순서대로'
        return O(locals(), v=3, q=r'@N를 포함한 $@n$명을 한 줄로 세울 때, @o 서는 방법의 수는? (단, 서로 이웃하지 않아도 된다.)'.replace('@N', L_), val=V, lo=1, step=30, w=[(FA(n - k + 1), '이웃하여 서는 경우만 세었다.', '조건 해석'), (FA(n), '순서 조건을 쓰지 않았다.', '조건 누락'), (FA(n - k), '순서가 정해진 사람을 빼고 나머지만 세웠다.', '경우 누락')], sol=r'전체 $@n!$가지에서 @N의 순서 $@k!$가지가 똑같은 수만큼 나온다. 정해진 순서는 그중 하나이므로 $\dfrac{@n!}{@k!}=@V$이다.'.replace('@N', L_), key='순서가 정해진 사람은 자리만 고르면 된다.', app='순서가 정해진 것은 같은 것으로 보고 나눈다.')
    if f == 4:
        n, k = g.choice([(7, 3), (8, 3), (9, 4), (8, 4), (6, 3), (9, 3), (7, 2)]); V = perm(n - k + 1, k); must(V == sum(1 for c in permutations(range(n), k) if all(abs(x - y) > 1 for x, y in combinations(c, 2))))
        if V > 3000: raise Reject
        return O(locals(), v=4, lv=4, q=r'일렬로 놓인 $@n$개의 의자에 $@k$명이 앉을 때, 어느 두 사람도 이웃하지 않게 앉는 방법의 수는? (단, 두 사람 사이에는 빈 의자가 적어도 하나 있다.)', val=V, lo=1, step=12, w=[(perm(n, k), '이웃하지 않는다는 조건을 쓰지 않았다.', '조건 누락'), (comb(n - k + 1, k), '앉는 사람의 순서를 생각하지 않았다.', '순서 누락'), (perm(n - k, k), '빈 의자의 양 끝 가운데 한쪽을 빠뜨렸다.', '경우 누락')], sol=r'빈 의자 $@A$개를 먼저 놓으면 그 사이와 양 끝에 자리가 $@B$곳 생긴다. 이 가운데 $@k$곳에 사람을 앉히면 $@V$가지이다.'.replace('@A', str(n - k)).replace('@B', str(n - k + 1)), key='이웃하지 않게 할 때는 나머지를 먼저 놓고 사이에 끼운다.', app='빈 의자도 하나의 물건으로 생각한다.')
    n = g.choice([5, 6, 7]); a = g.choice([2, 3]); b = n - a; V = perm(a, 2) * FA(n - 2)
    if a == 2 and n == 7: raise Reject
    X = perm(n, 2) * FA(n - 2) - perm(b, 2) * FA(n - 2)
    return O(locals(), v=5, q=r'어른 $@a$명과 어린이 $@b$명을 한 줄로 세울 때, 적어도 한쪽 끝에 어른이 서는 방법의 수는?', val=X, lo=1, step=48, w=[(V, '양쪽 끝에 모두 어른이 서는 경우만 세었다.', '경우 누락'), (perm(b, 2) * FA(n - 2), '양쪽 끝에 모두 어린이가 서는 경우를 답했다.', DR), (2 * a * FA(n - 1), '양쪽 끝이 모두 어른인 경우를 두 번 세었다.', '중복 세기')], sol=r'전체 $@n!=@A$가지에서 양쪽 끝이 모두 어린이인 $@B$가지를 빼면 $@X$가지이다.'.replace('@A', str(FA(n))).replace('@B', str(perm(b, 2) * FA(n - 2))), key='적어도 하나라는 말이 있으면 반대인 경우를 전체에서 뺀다.', app='두 경우를 더할 때 겹치는 경우를 확인한다.')


@tpl('1', A3, '조합', 3, '조를 나누는 방법의 수', sa=True)
def groups(g):
    sz = g.choice([(2, 2, 2), (3, 3), (4, 2), (3, 2, 1), (3, 2, 2), (4, 4), (3, 3, 2), (2, 2, 1), (3, 3, 1), (4, 2, 2)]); n = sum(sz); f = g.choice([1, 2]); W = factorial(n); r = 1
    for x in sz: W //= factorial(x)
    for x in set(sz): r *= factorial(sz.count(x))
    k = len(sz); D = W // r; V = D if f == 1 else D * factorial(k); T_ = ', '.join(f'{x}명' for x in sz); 
    if V > 3000 or V < 6: raise Reject
    q = '서로 다른 세 방' if k == 3 else '서로 다른 두 방'
    return O(locals(), v=f, q=(r'$@n$명의 학생을 @{T_}의 @k개 조로 나누는 방법의 수는?' if f == 1 else r'$@n$명의 학생을 @{T_}의 @k개 조로 나누어 @{q}에 한 조씩 배정하는 방법의 수는?').replace('@{q}', q), val=V, lo=1, step=5, w=[(W if r > 1 else D * factorial(k) if f == 1 else D, '인원이 같은 조끼리 구별되지 않는 것을 생각하지 않았다.' if r > 1 and f == 1 else '조를 방에 배정하는 방법의 수를 잘못 헤아렸다.', '중복 세기'), (D if f == 2 else D * factorial(k), '방에 배정하는 경우를 곱하지 않았다.' if f == 2 else '조에 순서가 있는 것처럼 세었다.', '순서 확인'), (D * r * factorial(k) if r > 1 else V + n, '같은 인원의 조가 겹쳐 세어진 것을 나누지 않았다.' if r > 1 else FILL, '중복 세기')],
             sol=r'차례로 뽑으면 $@W$가지이고' + (r', 인원이 같은 조가 서로 바뀌는 $@r$가지가 겹치므로 나누면 $@D$가지이다.' if r > 1 else r', 조마다 인원이 달라 겹치지 않으므로 $@D$가지이다.') + (r' 이를 @k개의 방에 배정하면 $@k!$을 곱해 $@V$가지이다.' if f == 2 else ''), key='인원이 같은 조가 있으면 그 조의 수만큼 겹쳐 세어진다.', app='나누기만 하는지, 나눈 뒤 배정까지 하는지 확인한다.')


@tpl('1', A3, '조합', 3, '도형의 개수와 조합', sa=True)
def figcount(g):
    import math; f = g.choice([1, 2, 3, 4])
    if f == 1:
        m, n = g.randint(3, 6), g.randint(3, 5); W_, H = 24 * (m - 1) + 40, 24 * (n - 1) + 40; b = [line(8 + 0, 20 + 24 * j, W_ - 8, 20 + 24 * j, 'c1') for j in range(n)] + [line(20 + 24 * i, 8, 20 + 24 * i, H - 8, 'c1') for i in range(m)]; V = comb(m, 2) * comb(n, 2)
        return O(locals(), v=1, lv=2, fig=svg(W_, H, ''.join(b), f'세로줄 {m}개와 가로줄 {n}개'), q=r'그림과 같이 서로 평행한 가로줄 $@n$개와 이에 수직인 세로줄 $@m$개가 일정한 간격으로 놓여 있다. 이 직선들로 만들어지는 직사각형의 개수는?', val=V, lo=1, w=[((m - 1) * (n - 1), '가장 작은 칸만 세었다.', '경우 누락'), (comb(m, 2) + comb(n, 2), '곱해야 할 것을 더했다.', '곱의 법칙'), (comb(m + n, 4), '방향을 구별하지 않고 네 직선을 골랐다.', '조건 누락'), (V - sum((m - k) * (n - k) for k in range(1, min(m, n))), '정사각형을 직사각형에서 빼고 세었다.', '개념 혼동')], sol=r'가로줄 2개와 세로줄 2개를 고르면 직사각형이 하나 정해진다. $@A\times@B=@V$이다.'.replace('@A', str(comb(n, 2))).replace('@B', str(comb(m, 2))), key='직사각형은 가로줄 두 개와 세로줄 두 개로 정해진다.', app='도형을 만드는 데 필요한 직선이나 점의 수를 먼저 센다.')
    if f == 2:
        a, b_ = g.randint(3, 6), g.randint(3, 6); W_ = 230; V = comb(a, 2) * b_ + comb(b_, 2) * a; r = [line(10, 26, W_ - 10, 26, 'c1'), line(10, 94, W_ - 10, 94, 'c1')]
        for k, y in ((a, 26), (b_, 94)): r += [f'<circle cx="{(W_ / (k + 1) * (i + 1)):.1f}" cy="{y}" r="4" class="pd"/>' for i in range(k)]
        return O(locals(), v=2, fig=svg(W_, 120, ''.join(r), f'평행한 두 직선 위의 점 {a}개와 {b_}개'), q=r'그림과 같이 평행한 두 직선 위에 각각 $@a$개, $@c$개의 점이 있다. 이 점들 중에서 세 점을 꼭짓점으로 하는 삼각형의 개수는?'.replace('@c', str(b_)), val=V, lo=1, w=[(comb(a + b_, 3), '한 직선 위의 세 점을 고른 경우를 빼지 않았다.', '조건 누락'), (comb(a, 2) * b_, '위쪽 직선에서 두 점을 고른 경우만 세었다.', '경우 누락'), (comb(b_, 2) * a, '아래쪽 직선에서 두 점을 고른 경우만 세었다.', '경우 누락'), (comb(a, 2) * comb(b_, 2), '사각형의 개수를 세었다.', DR)], sol=r'한 직선에서 두 점, 다른 직선에서 한 점을 고른다. $@A+@B=@V$이다.'.replace('@A', str(comb(a, 2) * b_)).replace('@B', str(comb(b_, 2) * a)), key='한 직선 위의 세 점으로는 삼각형을 만들 수 없다.', app='전체에서 한 직선 위의 세 점을 빼도 된다.')
    n = g.randint(6, 10)
    if f == 3:
        V = comb(n, 3); D = n * (n - 3) // 2; al = n * (n - 4) + n; X = V - al; c = 80; r = 62; pt = [(c + r * math.cos(2 * math.pi * i / n - math.pi / 2), c + r * math.sin(2 * math.pi * i / n - math.pi / 2)) for i in range(n)]
        must(X == sum(1 for t in combinations(range(n), 3) if all((x - y) % n not in (1, n - 1) for x, y in combinations(t, 2)))); fig = svg(160, 160, path(pt + [pt[0]]), f'정{n}각형')
        return O(locals(), v=3, lv=4, fig=fig, q=r'그림과 같은 정$@n$각형의 꼭짓점 중에서 세 점을 꼭짓점으로 하는 삼각형 중에서 정$@n$각형과 변을 공유하지 않는 삼각형의 개수는?', val=X, lo=1, w=[(V, '변을 공유하는 삼각형을 빼지 않았다.', '조건 누락'), (V - n * (n - 4), '두 변을 공유하는 삼각형을 빼지 않았다.', '경우 누락'), (V - n * (n - 2), '변을 공유하는 삼각형을 겹쳐서 뺐다.', '중복 세기')], sol=r'전체 삼각형은 $@V$개이다. 한 변만 공유하는 것은 $@n\times@A=@B$개, 두 변을 공유하는 것은 $@n$개이므로 $@V-@B-@n=@X$이다.'.replace('@A', str(n - 4)).replace('@B', str(n * (n - 4))), key='한 변만 공유하는 경우와 두 변을 공유하는 경우를 나누어 뺀다.', app='이웃한 꼭짓점을 고르는지로 경우를 나눈다.')
    k = g.randint(3, 5); V = comb(n, 2) - comb(k, 2) + 1
    return O(locals(), v=4, q=r'한 평면 위에 서로 다른 $@n$개의 점이 있다. 이 중에서 $@k$개의 점만 한 직선 위에 있고, 나머지는 어느 세 점도 한 직선 위에 있지 않다. 이 점들 중 두 점을 지나는 서로 다른 직선의 개수는?', val=V, lo=1, w=[(comb(n, 2), '한 직선 위의 점들이 만드는 겹친 직선을 빼지 않았다.', '중복 세기'), (V - 1, '$@k$개의 점이 놓인 직선 하나를 다시 더하지 않았다.', '경우 누락'), (comb(n, 2) - k, '겹치는 직선의 수를 점의 수로 보았다.', '개념 혼동')], sol=r'두 점을 고르는 방법 $@A$가지 가운데 한 직선 위의 $@k$개에서 고른 $@B$가지는 모두 같은 직선이다. $@A-@B+1=@V$이다.'.replace('@A', str(comb(n, 2))).replace('@B', str(comb(k, 2))), key='한 직선 위의 점에서 고른 두 점은 모두 같은 직선을 만든다.', app='빼고 나서 그 직선 하나를 되살리는 것을 잊지 않는다.')


@tpl('1', A3, '조합', 3, '각 자리 수의 크기 순서', sa=True)
def digitorder(g):
    f = g.choice([1, 2, 3, 4]); k = g.choice([3, 3, 4]); rng_ = range(10**(k - 1), 10**k); D = lambda n: [int(c) for c in str(n)]
    if f == 1: ok = lambda d: all(x > y for x, y in zip(d, d[1:])); t = '큰 수부터 작은 수의 순서로 놓인'; w0 = comb(9, k)
    elif f == 2: ok = lambda d: all(x < y for x, y in zip(d, d[1:])); t = '작은 수부터 큰 수의 순서로 놓인'; w0 = comb(10, k)
    elif f == 3: k = 3; rng_ = range(100, 1000); ok = lambda d: d[1] > d[0] and d[1] > d[2]; t = '가운데 십의 자리의 수가 나머지 두 수보다 큰'; w0 = sum(1 for n in range(100, 1000) if D(n)[1] > D(n)[0] > D(n)[2])
    else: k = 3; rng_ = range(100, 1000); s = g.choice([5, 6, 7, 8, 9]); ok = lambda d: sum(d) == s; t = f'합이 {s}인'; w0 = comb(s + 2, 2)
    V = sum(1 for n in rng_ if ok(D(n)))
    if V > 999: raise Reject
    nm = {3: '세', 4: '네'}[k]; tt = {1: '각 자리의 수가 @t', 2: '각 자리의 수가 @t', 3: '@t', 4: '각 자리의 수의 @t'}[f].replace('@t', t)
    s_ = {1: f'서로 다른 수 {k}개를 고르면 큰 순서로 놓는 방법은 하나뿐이다. 0부터 9까지에서 고르므로 ${V}$개이다. 가장 큰 수가 맨 앞에 오므로 맨 앞이 0이 되는 일은 없다.', 2: f'서로 다른 수 {k}개를 고르면 작은 순서로 놓는 방법은 하나뿐이다. 0을 고르면 맨 앞에 오게 되므로 1부터 9까지에서 골라 ${V}$개이다.', 3: f'십의 자리의 수를 $n$이라 하면 백의 자리는 1부터 $n-1$까지, 일의 자리는 0부터 $n-1$까지이다. $n(n-1)$을 $n=2$부터 9까지 더하면 ${V}$이다.', 4: f'백의 자리의 수를 1부터 정하고 나머지 두 수의 합을 맞추면 ${V}$개이다.'}[f]
    return O(locals(), v=f, lv=2 if f < 3 else 3, q=r'@{tt} @{nm} 자리 자연수의 개수는?', val=V, lo=1, w=[(w0, '0이 맨 앞에 오는 경우를 잘못 다루었다.' if f != 3 else '두 수의 크기를 한쪽으로만 비교했다.', '조건 확인'), (V * 2 if f == 3 else perm(10, k) if f < 3 else V + 10, '순서가 정해져 있는데 늘어놓는 방법까지 곱했다.' if f < 3 else FILL, '순서 확인'), (V - 9 if V > 9 else V + 3, '0이 들어가는 경우를 빠뜨렸다.' if f != 2 else FILL, '경우 누락')], sol=s_, key='크기 순서가 정해지면 고르기만 하면 되고 늘어놓는 방법은 하나이다.', app='0이 맨 앞에 올 수 있는지 먼저 확인한다.')


@tpl('1', A3, '순열', 4, '자기 것을 받지 않는 방법의 수', sa=True, w=.7)
def derange(g):
    n = g.choice([4, 5, 5, 6]); k = g.choice([0, 1, 2, 3]); V = sum(1 for p in permutations(range(n)) if sum(p[i] == i for i in range(n)) == k); it = g.choice(['우산', '가방', '실내화', '이름표', '공책', '편지']); d = {2: 1, 3: 2, 4: 9, 5: 44, 6: 265}; io = it + ('를' if it[-1] in '화표지' else '을')
    if V > 300 or n - k < 2: raise Reject
    m = n - k; T_ = '모두 다른 사람의 것을 받는' if k == 0 else f'{k}명만 자기 것을 받는'; C = comb(n, k)
    return O(locals(), v=1 if k == 0 else 2, lv=3 if n < 5 else 4, q=r'$@n$명이 각자 가져온 @{io} 한곳에 섞어 놓고 한 사람이 하나씩 가져갈 때, @{T_} 경우의 수는?', val=V, lo=1, w=[(C * factorial(m) if k else factorial(n), '나머지 사람이 자기 것을 받는 경우를 빼지 않았다.' if k else '자기 것을 받는 경우를 빼지 않았다.', '조건 누락'), (d[m] if k else factorial(n - 1), '자기 것을 받을 사람을 고르는 방법을 곱하지 않았다.' if k else '한 사람만 자기 것을 받지 않게 했다.', '곱의 법칙'), (C if k else n * (n - 1), '사람을 고르는 방법만 세었다.' if k else '두 사람만 정하고 멈추었다.', '경우 누락')], sol=(r'자기 것을 받을 $@k$명을 고르는 방법은 $@C$가지이다. 남은 $@m$명이 모두 다른 사람의 것을 받는 방법을 나뭇가지 모양으로 그려 세면 $@A$가지이다. 모두 $@V$가지이다.' if k else r'첫 사람이 받을 수 있는 것은 $@B$가지이다. 각 경우를 나뭇가지 모양으로 그려 세면 모두 $@V$가지이다.').replace('@A', str(d[m])).replace('@B', str(n - 1)), key='모두 어긋나게 받는 경우는 공식보다 나뭇가지 그림으로 빠짐없이 센다.', app='3명이면 2가지, 4명이면 9가지임을 확인해 두면 빠르다.')


@tpl('1', A3, '순열', 3, '사전식으로 배열한 문자열', sa=True)
def dictorder(g):
    n = g.choice([4, 5]); L_ = 'ABCDE'[:n]; ps = [''.join(p) for p in permutations(L_)]; f = g.choice([1, 2]); i = g.randint(8, len(ps) - 8); w_ = ps[i]; N = i + 1
    parts = []; rest = list(L_)
    for j, c in enumerate(w_):
        k = rest.index(c); m = factorial(n - 1 - j)
        if k: parts.append(f'{k}\\times{m}' if m > 1 else str(k))
        rest.remove(c)
    if f == 1: return O(locals(), v=1, q=r'문자 $@A$를 모두 한 번씩 사용하여 만든 문자열을 사전식으로 배열할 때, $\mathrm{@{w_}}$는 몇 번째에 오는가?'.replace('@A', '\\mathrm{' + ', '.join(L_) + '}'), val=N, lo=1, w=[(i, '앞에 오는 문자열의 수만 세고 자기 자신을 더하지 않았다.', '세기 실수'), (len(ps) - i, '뒤에서부터 세었다.', DR), (N + 2, FILL, '')], sol=r'앞에 오는 문자열은 $@Z=@i$개이므로 $@N$번째이다.'.replace('@Z', '+'.join(parts)), key='앞자리부터 더 작은 문자가 올 때의 개수를 센다.', app='마지막에 자기 자신을 한 번 더하는 것을 잊지 않는다.')
    ws = [ps[i + d] for d in (-2, -1, 1, 2)]
    return O(locals(), v=2, q=r'문자 $@A$를 모두 한 번씩 사용하여 만든 문자열을 사전식으로 배열할 때, $@N$번째에 오는 것은?'.replace('@A', '\\mathrm{' + ', '.join(L_) + '}'), val=f'$\\mathrm{{{w_}}}$', w=[(f'$\\mathrm{{{x}}}$', f'이 문자열은 ${N + d}$번째에 온다.', '세기 실수') for x, d in zip(ws, (-2, -1, 1, 2))], sol=r'맨 앞 문자가 같은 문자열은 $@F$개씩이다. 앞자리부터 개수를 빼 나가면 $\mathrm{@{w_}}$ 앞에 $@i$개가 있으므로 $@N$번째이다.'.replace('@F', str(factorial(n - 1))), key='맨 앞 문자마다 같은 개수의 문자열이 있다.', app='순서를 묶음의 크기로 나누어 앞자리부터 정한다.')


def mat(A): return r'\begin{pmatrix}' + r'\\'.join('&'.join(F(x) for x in r) for r in A) + r'\end{pmatrix}'
def mm(A, B): return [[sum(a * b for a, b in zip(r, c)) for c in zip(*B)] for r in A]
def ma(A, B, k=1): return [[x + k * y for x, y in zip(r, s)] for r, s in zip(A, B)]
def ms(A): return sum(map(sum, A))


@tpl('1', A4, '행렬의 연산', 1, '행렬의 성분', sa=True)
def matelem(g):
    f = g.choice([1, 2]); m, n = g.choice([(2, 2), (2, 3), (3, 2), (3, 3)]); p, q, r = nz(g, -3, 4), nz(g, -3, 4), nz(g, -4, 5)
    if f == 1: fn = lambda i, j: p * i + q * j + r; E = f'a_{{ij}}={co(p,"i",True)}{co(q,"j")}{co(r,"")}'; sw = sum(p * j + q * i + r for i in range(1, m + 1) for j in range(1, n + 1))
    else: fn = lambda i, j: p * i + j if i >= j else i * j + r; E = r'a_{ij}=\begin{cases}%s&(i\ge j)\\ij%s&(i<j)\end{cases}' % (co(p, 'i', True) + '+j', co(r, '')); sw = sum(i * j + r if i >= j else p * i + j for i in range(1, m + 1) for j in range(1, n + 1))
    A = [[fn(i, j) for j in range(1, n + 1)] for i in range(1, m + 1)]; V = ms(A); T_ = mat(A)
    return O(locals(), v=f, lv=f, q=r'$@m\times@n$ 행렬 $A$의 $(i,j)$ 성분 $a_{ij}$가 $@E$일 때, 행렬 $A$의 모든 성분의 합은?', val=V, lo=-99, w=[(sw, '$i$와 $j$를 바꾸어 계산했다.' if f == 1 else '$i\\ge j$일 때와 $i<j$일 때의 식을 바꾸어 썼다.', '행과 열 혼동'), (sum(A[i][i] for i in range(min(m, n))), '대각선 위의 성분만 더했다.', '경우 누락'), (A[-1][-1], '마지막 성분 하나만 구했다.', DR)], sol=r'$i$는 행, $j$는 열의 번호이다. $A=@{T_}$이므로 합은 $@V$이다.', key='$a_{ij}$에서 앞의 $i$가 행, 뒤의 $j$가 열이다.', app='성분을 모두 적은 표를 먼저 만든다.')


@tpl('1', A4, '행렬의 연산', 2, '행렬의 덧셈과 실수배', sa=True)
def mateq(g):
    rm = lambda: [[g.randint(-4, 5) for _ in range(2)] for _ in range(2)]; A, B = rm(), rm(); f = g.choice([1, 2, 3])
    if f == 1:
        p, q = g.choice([(2, 1), (3, 1), (3, 2), (2, 3)]); X = ma([[p * x for x in r] for r in A], B, -q); V = ms(X); a, b, x = mat(A), mat(B), mat(X); E = f'X+{co(q,"B",True)}={co(p,"A",True)}'
        return O(locals(), v=1, lv=1, q=r'두 행렬 $A=@a,\; B=@b$에 대하여 $@E$를 만족시키는 행렬 $X$의 모든 성분의 합은?', val=V, lo=-99, w=[(p * ms(A) + q * ms(B), '이항할 때 부호를 바꾸지 않았다.', SG), (ms(A) - ms(B), '실수배를 하지 않고 뺐다.', '계산 누락'), (-V, '빼는 순서를 바꾸었다.', SG)], sol=r'$X=@M=@x$이므로 합은 $@V$이다.'.replace('@M', f'{co(p,"A",True)}{co(-q,"B")}'), key='행렬의 등식도 양변에 같은 행렬을 더하거나 뺄 수 있다.', app='성분을 넣기 전에 $X$에 대하여 먼저 정리한다.')
    S_, D = ma(A, B), ma(A, B, -1); a, b = mat(S_), mat(D)
    if f == 2: V = ms(ma(mm(A, A), mm(B, B), -1)); U = ms(mm(S_, D)); t = 'A^2-B^2'; e1, e2 = mat(mm(A, A)), mat(mm(B, B)); s = r'두 식을 더하고 빼면 $A=@P, B=@Q$이다. $A^2=@{e1}$, $B^2=@{e2}$이므로 성분의 합은 $@V$이다.'
    else: V = ms(mm(A, B)); U = ms(mm(B, A)); t = 'AB'; e1 = mat(mm(A, B)); s = r'두 식을 더하고 빼면 $A=@P, B=@Q$이다. $AB=@{e1}$이므로 성분의 합은 $@V$이다.'
    if U == V: raise Reject
    s = s.replace('@P', mat(A)).replace('@Q', mat(B))
    return O(locals(), v=f, lv=3, q=r'두 이차정사각행렬 $A, B$에 대하여 $A+B=@a,\; A-B=@b$일 때, 행렬 $@t$의 모든 성분의 합은?', val=V, lo=-999, w=[(U, '$AB$와 $BA$가 같다고 보고 계산했다.' if f == 2 else '곱하는 순서를 바꾸었다.', '교환법칙 착각'), (ms(S_) * ms(D) if f == 2 else ms(A) * ms(B), '성분의 합끼리 계산했다.', '개념 혼동'), (sum(x * y for r, u in zip(A, B) for x, y in zip(r, u)) if f == 3 else sum(x * x - y * y for r, u in zip(A, B) for x, y in zip(r, u)), '같은 자리의 성분끼리 곱했다.', '곱셈 방법')], sol=s, key='행렬의 곱셈에서는 $AB=BA$가 늘 성립하지는 않는다.', app='곱셈 공식을 쓰지 말고 $A$와 $B$를 따로 구한다.')


@tpl('1', A4, '행렬의 연산', 2, '행렬의 곱의 뜻', w=.8)
def matmean(g):
    X, Y = g.choice([('과자', '음료'), ('연필', '공책'), ('사과', '배'), ('김밥', '라면'), ('장미', '튤립')]); u, w_ = g.choice([('햇살', '바람'), ('은하', '노을')]); p, q = g.sample(['민서', '지우', '서준', '하린', '도윤'], 2); A = [[g.randint(2, 9), g.randint(2, 9)], [g.randint(2, 9), g.randint(2, 9)]]; B = [[g.randrange(5, 20) * 100 for _ in range(2)] for _ in range(2)]
    t1 = table(['(개)', X, Y], [[p, *A[0]], [q, *A[1]]]); t2 = table(['(원)', f'{u} 가게', f'{w_} 가게'], [[X, *B[0]], [Y, *B[1]]]); a, b = mat(A), mat(B); i, j = g.choice([0, 1]), g.choice([0, 1]); who, sh = (p, q)[i], (u, w_)[j]; oth, osh = (p, q)[1 - i], (u, w_)[1 - j]
    m = lambda x, y: f'{J(x,"이/가")} {y} 가게에서 모두 살 때 내는 금액'; f = g.choice([1, 2]); C = mm(A, B)
    if f == 2:
        V = C[i][j]; return O(locals(), v=2, box=t1 + t2, q=f'표는 {p}, {J(q,"이/가")} 사려는 {X}, {Y}의 개수와 두 가게의 한 개당 값이다. 개수를 나타낸 행렬을 $A={a}$, 값을 나타낸 행렬을 $B={b}$라 할 때, {J(who,"이/가")} {sh} 가게에서 모두 살 때 내는 금액은 행렬 $AB$의 어느 성분이며 얼마인가?', val=f'$({i+1},{j+1})$ 성분, {V}원', w=[(f'$({j+1},{i+1})$ 성분, {C[j][i]}원' if i != j else f'$({2-i},{2-j})$ 성분, {C[1-i][1-j]}원', '행은 사람, 열은 가게를 나타낸다.', '행과 열 혼동'), (f'$({i+1},{2-j})$ 성분, {C[i][1-j]}원', '다른 가게의 금액이다.', DR), (f'$({2-i},{j+1})$ 성분, {C[1-i][j]}원', '다른 사람의 금액이다.', DR), (f'$({i+1},{j+1})$ 성분, {A[i][0]*B[0][j]}원', f'{X}의 값만 계산했다.', '항 누락')], sol=f'$AB$의 행은 사람, 열은 가게에 해당한다. ${A[i][0]}\\times{B[0][j]}+{A[i][1]}\\times{B[1][j]}={V}$이다.', key='$AB$의 $(i,j)$ 성분은 $A$의 $i$행과 $B$의 $j$열을 곱해 더한 값이다.', app='행과 열이 각각 무엇을 나타내는지 표에서 먼저 확인한다.')
    return O(locals(), v=1, box=t1 + t2, q=f'표는 {p}, {J(q,"이/가")} 사려는 {X}, {Y}의 개수와 두 가게의 한 개당 값이다. 개수를 나타낸 행렬을 $A={a}$, 값을 나타낸 행렬을 $B={b}$라 할 때, 행렬 $AB$의 $({i+1},{j+1})$ 성분이 나타내는 것은?', val=m(who, sh), w=[(m(oth, sh), '행의 번호가 나타내는 사람이 다르다.', '행과 열 혼동'), (m(who, osh), '열의 번호가 나타내는 가게가 다르다.', '행과 열 혼동'), (f'두 사람이 {sh} 가게에서 {X}만 살 때 내는 금액', '한 물건이 아니라 두 물건의 값을 더한 것이다.', '항 누락'), (f'{sh} 가게에서 {J(X,"과/와")} {J(Y,"을/를")} 한 개씩 살 때 내는 금액', '개수를 곱한 값이다.', '항 누락')], sol=f'$A$의 {i+1}행은 {J(who,"이/가")} 사려는 개수, $B$의 {j+1}열은 {sh} 가게의 값이다. 곱해서 더하면 {m(who, sh)}이 된다.', key='앞 행렬의 행과 뒤 행렬의 열이 만나 하나의 성분이 된다.', app='앞 행렬의 열과 뒤 행렬의 행이 같은 것을 가리키는지 확인한다.')


@tpl('1', A4, '행렬의 연산', 3, '행렬의 곱셈과 조건식', sa=True)
def matcond(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a, b, c, d = [g.randint(-3, 4) for _ in range(4)]; k, l = nz(g, -3, 3), g.randint(-3, 4); A = [[a, b], [c, d]]; B = [[k * a + l, k * b], [k * c, k * d + l]]
        if b * c == 0 or b == c or a == d: raise Reject
        must(mm(A, B) == mm(B, A)); x, y = B[0][1], B[1][0]; V = x + y; M1, M2 = mat(A), r'\begin{pmatrix}%s&x\\y&%s\end{pmatrix}' % (B[0][0], B[1][1])
        return O(locals(), v=1, lv=4, q=r'두 행렬 $A=@{M1},\; B=@{M2}$에 대하여 $AB=BA$가 성립할 때, $x+y$의 값은?', val=V, lo=-99, w=[(b + c, '$B$의 성분이 $A$의 성분과 같다고 보았다.', '개념 혼동'), (-V, '성분을 비교하면서 부호를 놓쳤다.', SG), (x - y, '$y$의 부호를 바꾸었다.', SG), (x * y, '합이 아니라 곱을 구했다.', DR)], sol=r'$AB$와 $BA$의 $(1,2)$ 성분에서 $@U$이므로 $x=@x$이고, $(2,1)$ 성분에서 $y=@y$이다. 합은 $@V$이다.'.replace('@U', f'({a-d})x={b}\\times({B[0][0]-B[1][1]})'), key='두 행렬이 같으면 같은 자리의 성분이 모두 같다.', app='$(1,2)$ 성분과 $(2,1)$ 성분만 비교해도 충분하다.')
    A = [[g.randint(-4, 5) for _ in range(2)] for _ in range(2)]; col = lambda M, v: [sum(x * y for x, y in zip(r, v)) for r in M]; cv = lambda v: r'\begin{pmatrix}%s\\%s\end{pmatrix}' % tuple(v)
    if f == 2: u, v_ = [1, 0], [0, 1]
    else:
        u, v_ = [g.randint(1, 3), g.randint(-2, 3)], [g.randint(-2, 3), g.randint(1, 3)]
        if u[0] * v_[1] == u[1] * v_[0] or u == [1, 0]: raise Reject
    s, t = nz(g, -3, 4), nz(g, -3, 4); s = s if s != t else s + 5; z = [s * x + t * y for x, y in zip(u, v_)]; a, b = col(A, u), col(A, v_); r = [s * x + t * y for x, y in zip(a, b)]; must(r == col(A, z)); V = sum(r); U, W, Z, A1_, B1_, R1 = map(cv, (u, v_, z, a, b, r))
    return O(locals(), v=f, lv=2 if f == 2 else 4, q=r'이차정사각행렬 $A$가 $A@U=@P,\; A@W=@Q$를 만족시킬 때, $A@Z$의 모든 성분의 합은?'.replace('@P', A1_).replace('@Q', B1_), val=V, lo=-999, w=[(sum(a) + sum(b), '실수배를 하지 않고 두 열을 더했다.', '계산 누락'), (s * sum(a) - t * sum(b), '두 번째 항의 부호를 놓쳤다.', SG), (t * sum(a) + s * sum(b), '두 실수배를 바꾸어 곱했다.', '순서 혼동')], sol=r'$@Z=@!s@U+@!t@W$이므로 $A@Z=@!s@P+@!t@Q=@R$이다. 합은 $@V$이다.'.replace('@P', A1_).replace('@Q', B1_).replace('@R', R1), key='행렬의 곱셈은 분배법칙과 실수배를 따로 계산할 수 있다.', app='구하려는 열을 주어진 두 열의 실수배의 합으로 나타낸다.')


MP = [('$(A+B)^2=A^2+2AB+B^2$', 0, '$(A+B)^2=A^2+AB+BA+B^2$이고 $AB$와 $BA$는 다를 수 있다.'), ('$(A+B)(A-B)=A^2-B^2$', 0, '전개하면 $A^2-AB+BA-B^2$이므로 $AB=BA$일 때만 성립한다.'), ('$AB=O$이면 $A=O$ 또는 $B=O$이다.', 0, r'$A=\begin{pmatrix}1&0\\0&0\end{pmatrix}$, $B=\begin{pmatrix}0&0\\0&1\end{pmatrix}$이면 $AB=O$이지만 둘 다 $O$가 아니다.'), ('$(A+E)^2=A^2+2A+E$', 1, '$AE=EA=A$이므로 곱셈 공식을 그대로 쓸 수 있다.'), ('$(A+E)(A-E)=A^2-E$', 1, '$AE=EA=A$이므로 가운데 두 항이 지워진다.'), ('$A(B+C)=AB+AC$', 1, '행렬의 곱셈에서 분배법칙은 성립한다.'),
      ('$A^2=O$이면 $A=O$이다.', 0, r'$A=\begin{pmatrix}0&1\\0&0\end{pmatrix}$이면 $A^2=O$이지만 $A\ne O$이다.'), ('$AB=AC$이고 $A\\ne O$이면 $B=C$이다.', 0, '행렬에서는 $A$를 함부로 지울 수 없다. $A(B-C)=O$여도 $B-C$가 $O$가 아닐 수 있다.'), ('$(AB)C=A(BC)$', 1, '행렬의 곱셈에서 결합법칙은 성립한다.'), ('$A^2=E$이면 $A=E$ 또는 $A=-E$이다.', 0, r'$A=\begin{pmatrix}1&0\\0&-1\end{pmatrix}$도 $A^2=E$를 만족시킨다.'), ('$AB=BA$이면 $(AB)^2=A^2B^2$이다.', 1, '$(AB)^2=ABAB=AABB$로 순서를 바꿀 수 있다.'),
      ('$A^2-3A+2E=O$이면 $A^3=7A-6E$이다.', 1, '$A^2=3A-2E$를 거듭 쓰면 $A^3=3A^2-2A=7A-6E$이다.'), ('$(A+2E)^3=A^3+6A^2+12A+8E$', 1, '단위행렬과는 곱하는 순서를 바꿀 수 있어 곱셈 공식이 성립한다.'), ('$AB=-BA$이면 $(A+B)^2=A^2+B^2$이다.', 1, '$AB+BA=O$이므로 가운데 두 항이 지워진다.'), ('$AB=E$이면 $BA=E$가 아닐 수도 있다.', 0, '이차정사각행렬에서 $AB=E$이면 $BA=E$도 성립한다.')]


@tpl('1', A4, '행렬의 연산', 4, '행렬의 연산에 대한 성질')
def matprop(g):
    k = g.randint(2, 6); pool = [(t.replace('3A+2E', f'{k+1}A+{k}E').replace('7A-6E', f'{(k+1)**2-k}A-{k*(k+1)}E'), bool(b), w.replace('3A-2E', f'{k+1}A-{k}E').replace('3A^2-2A', f'{k+1}A^2-{k}A').replace('7A-6E', f'{(k+1)**2-k}A-{k*(k+1)}E'), '교환법칙 착각' if not b else '성질 확인') for t, b, w in MP]
    return dict(q='이차정사각행렬 $A, B, C$에 대하여 〈보기〉에서 옳은 것만을 있는 대로 고른 것은? (단, $E$는 단위행렬, $O$는 영행렬이다.)', bogi=g.sample(pool, 3), key='행렬의 곱셈에서는 교환법칙이 성립하지 않고, $AB=O$에서 $A=O$나 $B=O$를 말할 수 없다.', app='틀린 것 같으면 0과 1로 된 행렬로 반례를 찾는다.')
