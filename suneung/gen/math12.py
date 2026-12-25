"""대수 새 유형 — 지수·로그, 삼각함수, 수열을 다른 상황과 물음으로 묻는 틀"""
import math
from mathlib import *
from math7 import E1, E2, E3, U1, U2, U3, V1, V2, V3, W1, W2, W3, SG, MS, CF, DR, CA, pi, lg
OM, CC, CT_, BD = '계산 실수', '개념 혼동', '세기 실수', '경계 확인'
G = '23'
xx = lambda p, v='x': f'({v}{co(-p, "")})' if p else v


# ── 지수와 로그 ─────────────────────────────────────
@tpl(G, E1, U1, 3, '거듭제곱근이 자연수가 될 조건', sa=True, w=1.2)
def rootint(g):
    f = g.randrange(3)
    if f == 0:
        b, r = g.choice([(2, 2), (2, 3), (2, 4), (2, 5), (2, 6), (3, 2), (3, 3), (3, 4), (5, 2), (5, 3)]); s = g.randint(2, 9); N = b**r; e = r * s; D = [d for d in range(1, e + 1) if e % d == 0]; V = len(D) - 1; ds = ', '.join(map(str, D[1:]))
        if len(D) < 4: raise Reject
        return O(locals(), v=0, q=r'$\sqrt[n]{@N^{@s}}$이 자연수가 되도록 하는 $2$ 이상의 자연수 $n$의 개수는?', val=V, lo=1, w=[(len(D), '$n=1$까지 세었다.', BD), (len([d for d in range(2, s + 1) if s % d == 0]), '$@N$을 소수 $@b$의 거듭제곱으로 고치지 않고 $@s$의 약수만 세었다.', CA), (e, '$@b$의 지수를 그대로 답했다.', DR), (e - 1, '지수보다 작은 모든 자연수가 된다고 보았다.', CC)], sol=r'$@N^{@s}=@b^{@e}$이므로 $\sqrt[n]{@N^{@s}}=@b^{\frac{@e}n}$이다. 이 수가 자연수이려면 $n$은 $@e$의 약수이어야 한다. $2$ 이상인 약수는 $@{ds}$이므로 $@V$개이다.', key='밑을 소수로 고친 뒤 지수가 자연수가 되는 조건을 찾는다.', app='약수를 셀 때 $n=1$이 들어가는지 확인한다.')
    if f == 1:
        p, q = g.sample([2, 3, 5, 7], 2); r, s = g.choice([(2, 3), (3, 2), (2, 5), (3, 4), (3, 5), (4, 3), (4, 5), (5, 2), (5, 3), (5, 4), (2, 7), (7, 2)]); a = next(k for k in range(1, 99) if k % r == 1 and k % s == 0); b = next(k for k in range(1, 99) if k % r == 0 and k % s == 1); V = a + b; rt = lambda n: '\\sqrt' if n == 2 else f'\\sqrt[{n}]'; X, Y = rt(r) + r'{\dfrac{n}{%d}}' % p, rt(s) + r'{\dfrac{n}{%d}}' % q
        return O(locals(), v=1, lv=4, q=r'두 수 $@X,\; @Y$이 모두 자연수가 되도록 하는 자연수 $n$의 최솟값을 $@p^a\times@q^b$이라 할 때, 두 자연수 $a,b$에 대하여 $a+b$의 값은?', val=V, lo=1, w=[(r + s, '두 근호의 차수를 그대로 더했다.', CF), (r + s + 2, '한 수에 대한 조건만으로 지수를 정했다.', CA), (a, '$@p$의 지수만 구했다.', DR), (b, '$@q$의 지수만 구했다.', DR)], sol=r'$@X$이 자연수이려면 $a-1$과 $b$가 $@r$의 배수이고, $@Y$이 자연수이려면 $a$와 $b-1$이 $@s$의 배수이어야 한다. 가장 작은 값은 $a=@a,\; b=@b$이므로 $a+b=@V$이다.', key='소인수마다 지수가 근호의 차수의 배수가 되어야 한다.', app='나누는 수 때문에 지수가 하나 줄어든다는 점을 놓치지 않는다.')
    b = g.choice([2, 3, 5, 7]); m, n, k = g.choice([2, 3, 4]), g.choice([2, 3, 4]), g.choice([1, 2, 3]); E = Fr(1, m) * (k + Fr(1, n)); p, q = E.numerator, E.denominator; V = p + q; rt = lambda n: '\\sqrt' if n == 2 else f'\\sqrt[{n}]'; X = rt(m) + '{' + (str(b) if k == 1 else f'{b}^{k}') + rt(n) + '{' + str(b) + '}}'
    if q == 1: raise Reject
    return O(locals(), v=2, lv=2, q=r'$@X=@b^{\frac qp}$일 때, $p+q$의 값은? (단, $p$와 $q$는 서로소인 자연수이다.)', val=V, lo=2, w=[(Fr(k, 1).numerator * n + 1 + m + n if True else 0, '안쪽 근호의 차수와 바깥쪽 근호의 차수를 더했다.', CF), (sum((lambda z: (z.numerator, z.denominator))(Fr(k, m) + Fr(1, n))), '바깥쪽 근호를 안쪽 수에 붙이지 않았다.', MS), (p, '분자만 구했다.', DR), (q, '분모만 구했다.', DR)], sol=r'안쪽부터 지수로 고치면 근호 안은 $@b^{@k+\frac1{@n}}$이다. 여기에 $\dfrac1{@m}$을 곱하면 지수는 $\dfrac{@p}{@q}$이므로 $p+q=@V$이다.', key='겹친 근호는 안쪽부터 분수 지수로 고친다.', app='근호를 한 번 벗길 때마다 지수 전체에 분수를 곱한다.')


@tpl(G, E1, U1, 3, '로그의 값을 문자로 나타내기')
def logexpr(g):
    p, q = 2, 3; A = [(i, j) for i in range(0, 4) for j in range(0, 4) if 0 < i + j < 5]; f = g.randrange(2)
    if f == 0:  # log2=a, log3=b, log_x y
        (i, j), (k, l) = g.sample(A, 2); c = g.choice([0, 1]); X, Y = 2**i * 3**j, 2**k * 3**l
        num_ = (k, l)
        if X == 1 or Y == 1 or math.log(Y) / math.log(X) in (1, 2, .5) or (i * l == j * k): raise Reject
        T = lambda u, v: (co(u, 'a', True) + co(v, 'b', u == 0)); fr = lambda n, d: f'$\\dfrac{{{n}}}{{{d}}}$' if d != '1' else f'${n}$'
        val = fr(T(k, l), T(i, j)); w1, w2 = fr(T(i, j), T(k, l)), fr(T(l, k), T(j, i)); w3 = fr(T(k, l), T(j, i)); w4 = fr(T(l, k), T(i, j)); w5 = fr(T(k + 1, l), T(i + 1, j))
        L10 = (math.log10(2), math.log10(3)); must(close(math.log(Y) / math.log(X), (k * L10[0] + l * L10[1]) / (i * L10[0] + j * L10[1])))
        xy = lg(X, Y); lx, ly = T(i, j), T(k, l)
        return O(locals(), v=0, lv=2, q=r'$\log 2=a,\; \log 3=b$일 때, $@{xy}$를 $a,b$로 나타낸 것은?', val=val, w=[(w1, '밑의 변환 공식에서 분모와 분자를 바꾸었다.', CF), (w2, '$\\log2$와 $\\log3$을 바꾸어 썼다.', CC), (w3, '분모에서 $2$의 지수와 $3$의 지수를 바꾸었다.', OM), (w4, '분자에서 $2$의 지수와 $3$의 지수를 바꾸었다.', OM), (w5, '소인수분해에서 $2$를 하나 더 셌다.', OM)], sol=r'$@{xy}=\dfrac{\log @Y}{\log @X}$이다. $@X=@M,\; @Y=@N$이므로 $\log@X=@{lx},\; \log@Y=@{ly}$이다. 따라서 답은 @{val}이다.'.replace('@M', pf(X)).replace('@N', pf(Y)), key='밑을 $10$으로 바꾸고 진수를 소인수분해한다.', app='밑의 변환 공식에서 밑은 분모로 간다.')
    r = g.choice([3, 5, 7]); a_, b_ = g.choice([(2, 3), (2, 5), (3, 5), (2, 7), (3, 7)])  # log_p q = a, log_q r = b
    P_, Q_, R_ = g.choice([(2, 3, 5), (2, 3, 7), (2, 5, 3), (3, 2, 5), (3, 5, 2), (5, 2, 3), (5, 3, 2)]); i, j = g.choice([(1, 1), (2, 1), (1, 2)]); X, Y = P_**i * Q_**j, g.choice([R_, Q_ * R_, P_ * R_, R_**2]); 
    if X > 60: raise Reject
    kp, kq, kr = [next(e for e in range(5) if Y % z**e == 0 and Y % z**(e + 1)) for z in (P_, Q_, R_)]
    def T(u, v, w): 
        s = co(u, '', True); s += co(v, 'a', s == ''); return s + co(w, 'ab', s == '')
    N_, D_ = T(kp, kq, kr), T(i, j, 0); val = f'$\\dfrac{{{N_}}}{{{D_}}}$'; va, vb = math.log(Q_, P_), math.log(R_, Q_); must(close(math.log(Y) / math.log(X), (kp + kq * va + kr * va * vb) / (i + j * va)))
    Tb = lambda u, v, w: (lambda s: s + co(w, 'b', s == ''))((lambda s: s + co(v, 'a', s == ''))(co(u, '', True)))
    w1, w2, w3 = f'$\\dfrac{{{D_}}}{{{N_}}}$', f'$\\dfrac{{{Tb(kp, kq, kr)}}}{{{D_}}}$', f'$\\dfrac{{{N_}}}{{{T(j, i, 0) if i != j else T(2, 1, 0)}}}$'; w4 = f'$\\dfrac{{{Tb(kp, kq, kr)}}}{{{Tb(0, i, j)}}}$'; w5 = f'$\\dfrac{{{N_}}}{{{T(i, 0, j)}}}$'
    A1_, B1_, XY_ = lg(P_, Q_), lg(Q_, R_), lg(X, Y); PR = lg(P_, R_); MX, MY = pf(X), pf(Y)
    return O(locals(), v=1, q=r'$@{A1_}=a,\; @{B1_}=b$일 때, $@{XY_}$를 $a,b$로 나타낸 것은?', val=val, w=[(w1, '밑의 변환 공식에서 분모와 분자를 바꾸었다.', CF), (w2, '$@{PR}=ab$인데 $b$로 보았다.', CC), (w3, '분모에서 두 소인수의 지수를 바꾸었다.', OM), (w4, '밑이 다른 두 로그를 밑이 같은 것처럼 더했다.', CC), (w5, '분모의 $a$를 $ab$로 썼다.', OM)], sol=r'밑을 $@{P_}$로 바꾸면 $@{XY_}=\dfrac{@Z}{@W}$이다. $@{PR}=@{A1_}\times@{B1_}=ab$이고 $@X=@{MX},\; @Y=@{MY}$이므로 답은 @{val}이다.'.replace('@Z', lg(P_, Y)).replace('@W', lg(P_, X)), key='$a,b$의 밑 가운데 하나로 밑을 통일한다.', app='$\\log_xy\\times\\log_yz=\\log_xz$를 이용해 이어진 로그를 하나로 만든다.')


def pf(n):
    o = []; k = 2
    while n > 1:
        e = 0
        while n % k == 0: n //= k; e += 1
        if e: o.append(f'{k}^{e}' if e > 1 else str(k))
        k += 1
    return '\\times'.join(o)


@tpl(G, E1, U1, 3, '이어지는 로그의 곱과 관계식', sa=True, w=1.2)
def logchain(g):
    f = g.randrange(3)
    if f == 0:
        b = g.choice([2, 2, 3, 4, 5]); k = g.randint(3, 8) if b == 2 else g.randint(2, 5) if b == 3 else g.randint(2, 3); N = b**k; V = k; X = lg(b, b + 1) + r'\times' + lg(b + 1, b + 2) + r'\times' + lg(b + 2, b + 3) + r'\times\cdots\times' + lg(N - 1, N); must(close(math.prod(math.log(i + 1) / math.log(i) for i in range(b, N)), k))
        if N - b < 5: raise Reject
        return O(locals(), v=0, lv=2, q=r'$@X$의 값은?', val=V, lo=1, w=[(N, '진수를 그대로 답했다.', DR), (Fr(N, b), '로그를 나눗셈으로 계산했다.', CF), (N - b, '곱한 로그의 개수를 답했다.', DR), (k + 1, '지수를 하나 많게 셌다.', OM)], sol=r'밑을 모두 $@b$로 바꾸면 앞의 분자와 뒤의 분모가 차례로 약분되어 $@Y=@Z=@V$이다.'.replace('@Y', lg(b, N)).replace('@Z', f'\\log_{{{b}}}{b}^{{{k}}}'), key='$\\log_ab\\times\\log_bc=\\log_ac$이다.', app='이어진 곱은 맨 앞의 밑과 맨 뒤의 진수만 남는다.')
    if f == 1:
        p, q = g.choice([2, 3, 4, 5, Fr(1, 2), Fr(3, 2)]), g.choice([2, 3, 4, Fr(1, 2)]); i, j = g.choice([(1, 1), (2, 1), (1, 2), (3, 1), (1, 3)]); k = g.choice([1, 2, 3, 4, 6]); V = Fr(k) * p * q / (i + j * p); A = co(1, f'a^{i}' if i > 1 else 'a', True) + (f'b^{j}' if j > 1 else 'b'); C = 'c' if k == 1 else f'c^{k}'
        return O(locals(), v=1, q=r'$1$이 아닌 세 양수 $a,b,c$에 대하여 $\log_ab=@p,\; \log_bc=@q$일 때, $\log_{@A}@C$의 값은? (단, $@A\ne1$)', val=V, lo=0, w=[(Fr(k) * q / (i + j * p), '$\\log_ac$를 $\\log_bc$로 보았다.', CC), (Fr(k) * (p + q) / (i + j * p), '$\\log_ac$를 두 로그의 합으로 구했다.', CF), (Fr(i + j * p) / (k * p * q), '분모와 분자를 바꾸었다.', CF), (Fr(p * q) * k, '밑이 $a$인 로그의 값을 그대로 답했다.', DR)], sol=r'밑을 $a$로 바꾸면 $\log_ac=\log_ab\times\log_bc=@M$이다. 구하는 값은 $\dfrac{@n\log_ac}{@d+@e\log_ab}=@V$이다.'.replace('@M', F(Fr(p) * q)).replace('@n\\log', (str(k) if k > 1 else '') + '\\log').replace('@d', str(i)).replace('@e\\log', (str(j) if j > 1 else '') + '\\log'), key='밑을 하나로 통일해 분모와 분자를 따로 구한다.', app='밑이 곱으로 되어 있으면 로그의 합으로 풀어낸다.')
    p, q, r = g.sample([2, 3, 4, 5, 6, 8, 9, 10, 12], 3)
    if gcd(gcd(p, q), r) > 1: raise Reject
    V = Fr(p, q) + Fr(q, r) + Fr(r, p)
    if V.denominator > 40: raise Reject
    return O(locals(), v=2, q=r'$1$이 아닌 세 양수 $a,b,c$가 $a^{@p}=b^{@q}=c^{@r}$을 만족시킬 때, $\log_ab+\log_bc+\log_ca$의 값은?', val=V, lo=0, w=[(Fr(q, p) + Fr(r, q) + Fr(p, r), '밑과 진수의 지수를 바꾸어 나누었다.', CF), (1, '세 로그를 곱했다.', CF), (3, '세 로그의 값이 모두 $1$이라고 보았다.', CC), (V - Fr(r, p), '마지막 로그를 더하지 않았다.', MS)], sol=r'$a^{@p}=b^{@q}$의 양변에 밑이 $a$인 로그를 취하면 $@p=@q\log_ab$이므로 $\log_ab=@A$이다. 같은 방법으로 $\log_bc=@B,\; \log_ca=@C$이다. 합은 $@V$이다.'.replace('@A', F(Fr(p, q))).replace('@B', F(Fr(q, r))).replace('@C', F(Fr(r, p))), key='거듭제곱이 같다는 조건을 로그의 값으로 바꾼다.', app='$a^p=b^q$이면 $\\log_ab=\\dfrac pq$이다.')


@tpl(G, E1, U1, 3, '지수의 곱셈 공식을 이용한 식의 값', sa=True, w=1.1)
def expsquare(g):
    f = g.randrange(3)
    if f == 0:
        s = g.choice([2, 3, 4, 5, 6, 7, 8, 9, 10]); a = g.choice([2, 3, 5]); pm = g.choice([1, -1]); V = Fr(s**3 + pm, s * (s + pm)); m1, m2 = ('+', '-') if pm > 0 else ('-', '+'); must(close((s**1.5 + pm * s**-1.5) / (s**.5 + pm * s**-.5), V))
        return O(locals(), v=0, q=r'$@a^{2x}=@s$일 때, $\dfrac{@a^{3x}@{m1}@a^{-3x}}{@a^x@{m1}@a^{-x}}$의 값은?', val=V, lo=0, w=[(Fr(s**3 + pm, s * (s - pm)) if s != pm else 0, '분모의 부호를 반대로 썼다.', SG), (Fr(s**3 + pm, s + pm), '분모와 분자에 $@a^x$을 곱할 때 $@a^{-3x}$의 처리를 잘못했다.', MS), (s, '분모와 분자의 지수만 약분했다.', CF), (V - 2 * Fr(1, 1) * (-pm) if False else s + Fr(1, s) + pm, '인수분해한 식에서 가운데 항의 부호를 반대로 썼다.', SG)], sol=r'분모와 분자에 $@a^x$을 곱하면 $\dfrac{@a^{4x}@{m1}@a^{-2x}}{@a^{2x}@{m1}1}$이다. $@a^{2x}=@s$를 넣으면 $\dfrac{@{s2}@{m1}\frac1{@s}}{@s@{m1}1}=@V$이다.'.replace('@{s2}', str(s * s)), key='분모와 분자에 같은 거듭제곱을 곱해 $a^{2x}$으로만 나타낸다.', app='$x$의 값을 구하지 않고 덩어리로 넣는다.')
    if f == 1:
        b = g.choice([2, 3, 5, 6, 7, 10, 11, 13, 17]); n = g.choice([3, 4]); D = 2**n; V = b - 1; ex = lambda i: f'{b}^{{\\frac1{{{2**i}}}}}'; X = f'({ex(n)}-1)' + ''.join(f'({ex(i)}+1)' for i in range(n, 0, -1)); must(close((b**(1 / D) - 1) * math.prod(b**(1 / 2**i) + 1 for i in range(1, n + 1)), V))
        return O(locals(), v=1, lv=2, q=r'$@X$의 값은?', val=V, lo=0, w=[(b + 1, '합과 차의 곱에서 마지막 부호를 반대로 썼다.', SG), (b * b - 1, '곱셈 공식을 한 번 더 썼다.', OM), (b, '$1$을 빼지 않았다.', MS)], sol=r'$(a-1)(a+1)=a^2-1$을 되풀이하면 지수가 $2$배씩 커진다. 마지막에는 $(@b^{\frac12}-1)(@b^{\frac12}+1)=@b-1=@V$이다.', key='앞의 두 인수부터 합과 차의 곱을 차례로 쓴다.', app='지수가 두 배씩 커지는 순서로 놓여 있는지 본다.')
    a = g.choice([2, 3, 5]); s = g.randint(3, 9); V = s**3 - 3 * s; k = s * s - 2; f2 = 1  # a^x + a^-x = s, given a^2x + a^-2x = k
    V = s if f2 == 0 else s**3 - 3 * s
    return O(locals(), v=2 + f2, lv=2 + f2, q=r'$@a^{2x}+@a^{-2x}=@k$일 때, $@a^{@m x}+@a^{-@m x}$의 값은? (단, $x$는 실수이다.)'.replace('^{@m x}', '^x' if f2 == 0 else '^{3x}').replace('^{-@m x}', '^{-x}' if f2 == 0 else '^{-3x}'), val=V, lo=1, w=([(s * s, '제곱근을 구하지 않았다.', OM), (Fr(k, 2), '지수가 절반이면 값도 절반이라고 보았다.', CC), (s - 1, FILL, OM)] if f2 == 0 else [(s**3, '세제곱에서 $3(@a^x+@a^{-x})$을 빼지 않았다.', MS), (s**3 + 3 * s, '세제곱의 공식에서 부호를 반대로 썼다.', SG), (s, '$@a^x+@a^{-x}$의 값을 답했다.', DR), (k * s, '$@a^{2x}+@a^{-2x}$에 $@a^x+@a^{-x}$을 곱하기만 했다.', MS)]), sol=r'$(@a^x+@a^{-x})^2=@k+2=@{ss}$이고 $@a^x+@a^{-x}>0$이므로 $@a^x+@a^{-x}=@s$이다.'.replace('@{ss}', str(s * s)) + ('' if f2 == 0 else r' $@a^{3x}+@a^{-3x}=@s^3-3\times@s=@V$이다.'), key='완전제곱식을 만들어 $a^x+a^{-x}$의 값을 먼저 구한다.', app='거듭제곱은 언제나 양수이므로 음의 제곱근은 버린다.')


@tpl(G, E1, U2, 3, '로그함수의 그래프와 직선이 만나는 두 점', sa=True, w=1.2)
def logabs(g):
    b = g.choice([2, 2, 3, 4, 5]); f = g.randrange(3); L = lg(b, 'x')
    if f == 0:
        c = g.randint(1, 4) if b < 4 else g.randint(1, 2); k = g.randint(1, 3); V = b**(2 * c)
        if V > 999: raise Reject
        return O(locals(), v=0, q=r'함수 $y=|@L-@c|$의 그래프와 직선 $y=@k$가 만나는 두 점의 $x$좌표의 곱은?', val=V, lo=1, w=[(2 * c, '$x$좌표가 아니라 로그의 값의 합을 구했다.', DR), (b**c, '지수를 두 배 하지 않았다.', OM), (b**(c + k), '두 점 가운데 하나의 $x$좌표만 구했다.', CA), (b**(2 * c + 2 * k), '지수를 더할 때 $@k$의 부호를 놓쳤다.', SG)], sol=r'$@L=@c\pm@k$이므로 두 점의 $x$좌표는 $@b^{@{cp}},\; @b^{@{cm}}$이다. 곱은 $@b^{@{cc}}=@V$이다.'.replace('@{cp}', str(c + k)).replace('@{cm}', str(c - k)).replace('@{cc}', str(2 * c)), key='절댓값을 풀면 로그의 값이 두 개 나온다.', app='$x$좌표의 곱은 로그의 값의 합으로 구할 수 있다.')
    if f == 1:
        k = g.choice([Fr(1, 2), 1, Fr(3, 2), 2, Fr(5, 2), 3]); N = Fr(b)**int(2 * k); c = g.randint(1, 5); V = k; N = int(N)
        if N > 999: raise Reject
        return O(locals(), v=1, lv=4, q=r'함수 $y=|@L-@c|$의 그래프와 직선 $y=k$ $(k>0)$가 만나는 두 점의 $x$좌표를 각각 $\alpha, \beta$ $(\alpha<\beta)$라 하자. $\beta=@N\alpha$일 때, 상수 $k$의 값은?', val=V, lo=0, w=[(2 * k, '로그의 값의 차를 $2k$로 놓지 않고 $k$로 보았다.', OM), (N, '두 $x$좌표의 비를 그대로 답했다.', DR), (k + c, '로그의 값 $@c+k$를 답했다.', DR), (Fr(N, 2), '$x$좌표의 비를 $2$로 나누었다.', CF)], sol=r'$\log_{@b}\alpha=@c-k,\; \log_{@b}\beta=@c+k$이므로 두 값의 차는 $2k$이다. $\log_{@b}\dfrac\beta\alpha=\log_{@b}@N=@M$에서 $k=@V$이다.'.replace('@M', F(2 * k)), key='$x$좌표의 비는 로그의 값의 차로 바뀐다.', app='$@c$의 값은 답에 영향을 주지 않는다.')
    p = g.randint(1, 6); k = 1 if b > 3 else g.choice([1, 2]); V = 2 * p + Fr(b)**k + Fr(1, b**k); X = f'x-{p}'; AB = Fr(b)**k - Fr(1, b**k)
    return O(locals(), v=2, q=r'함수 $y=|\log_{@b}(@X)|$의 그래프와 직선 $y=@k$가 만나는 두 점의 $x$좌표의 합은?', val=V, lo=0, w=[(V - 2 * p, '그래프의 평행이동을 생각하지 않았다.', MS), (V - p, '평행이동을 한 점에만 반영했다.', CA), (2 * p + 2 * b**k, '$\\log_{@b}(@X)=-@k$의 풀이를 잘못했다.', CF), (2 * p, '두 점이 직선 $x=@p$에 대하여 대칭이라고 보았다.', CC)], sol=r'$\log_{@b}(@X)=\pm@k$이므로 $@X=@B$ 또는 $@X=@C$이다. 두 $x$좌표의 합은 $@{pp}+@B+@C=@V$이다.'.replace('@B', F(b**k)).replace('@C', F(Fr(1, b**k))).replace('@{pp}', str(2 * p)), key='절댓값을 풀어 두 방정식으로 나눈다.', app='평행이동은 두 점에 모두 더해 준다.')


@tpl(G, E1, U2, 4, '좌표가 정수인 점의 개수와 지수·로그', sa=True, w=1.2)
def explattice(g):
    f = g.randrange(3); b = g.choice([2, 2, 3])
    if f == 0:
        N = g.randint(b**2 + 2, 40 if b == 2 else 60); fl = lambda n: next(k for k in range(12) if b**(k + 1) > n); L = [fl(n) + 1 for n in range(1, N + 1)]; V = sum(L); K = fl(N); rows = ', '.join(f'{b**i}\\le x\\le{min(b**(i + 1) - 1, N)}' if b**i < min(b**(i + 1) - 1, N) else f'x={b**i}' for i in range(K + 1)); cs = ', '.join(f'{min(b**(i + 1) - 1, N) - b**i + 1}\\times{i + 1}' for i in range(K + 1)).replace(', ', '+'); must(V == sum(1 for x in range(1, N + 1) for y in range(0, 12) if b**y <= x))
        return O(locals(), v=0, q=r'곡선 $y=\log_{@b}x$와 $x$축 및 직선 $x=@N$으로 둘러싸인 부분(경계선을 포함한다)에서 $x$좌표와 $y$좌표가 모두 정수인 점의 개수는?', val=V, lo=1, w=[(V - N, '$x$축 위의 점을 세지 않았다.', BD), (V - 1, '점 $(1,0)$을 빠뜨렸다.', BD), (N * (K + 1), '모든 $x$에서 점의 개수가 같다고 보았다.', CC)], sol=r'$x$좌표가 정수 $x$인 점의 개수는 $\log_{@b}x$보다 크지 않은 가장 큰 정수에 $1$을 더한 값이다. $@{rows}$로 나누어 세면 $@{cs}=@V$이다.', key='$x$의 값마다 세로로 놓인 점을 센다.', app='로그의 값이 바뀌는 곳인 $@b$의 거듭제곱에서 구간을 나눈다.')
    if f == 1:
        N = g.randint(b**2 + 1, 70); K = next(k for k in range(12) if b**(k + 1) > N); V = sum(N - b**x + 1 for x in range(K + 1)); must(V == sum(1 for x in range(0, 12) for y in range(1, N + 1) if b**x <= y)); X = '+'.join(str(N - b**x + 1) for x in range(K + 1))
        return O(locals(), v=1, q=r'부등식 $@b^x\le y\le@N$을 만족시키는 음이 아닌 정수 $x$와 자연수 $y$의 순서쌍 $(x,y)$의 개수는?', val=V, lo=1, w=[(V - (K + 1), '한쪽 경계의 값을 빼고 셌다.', BD), (V - N, '$x=0$인 경우를 빠뜨렸다.', CA), (N * (K + 1), '$x$의 값마다 $y$의 개수가 같다고 보았다.', CC)], sol=r'$x$의 값을 정하면 $y$는 $@N-@b^x+1$개이다. $x=0,1,\cdots,@K$일 때를 차례로 더하면 $@X=@V$이다.', key='지수의 값이 정해지면 다른 값의 개수를 셀 수 있다.', app='$x=0$일 때를 빠뜨리지 않는다.')
    a, c = g.choice([(3, 2), (4, 2), (4, 3), (5, 2), (5, 3), (5, 4)]); n = g.choice([3, 4, 5] if a == 3 else [3, 4] if a == 4 else [3]); V = sum(a**k - c**k + 1 for k in range(1, n + 1)); A, C = sum(a**k for k in range(1, n + 1)), sum(c**k for k in range(1, n + 1))
    if V > 999: raise Reject
    return O(locals(), v=2, q=r'자연수 $n$에 대하여 직선 $x=n$ 위에 있고 $y$좌표가 정수인 점 중에서 두 곡선 $y=@a^x,\; y=@c^x$ 사이에 있는 점(곡선 위의 점을 포함한다)의 개수를 $a_n$이라 할 때, $\displaystyle\sum_{k=1}^{@n}a_k$의 값은?', val=V, lo=1, w=[(V - n, '두 곡선 가운데 하나 위의 점을 세지 않았다.', BD), (V - 2 * n, '두 곡선 위의 점을 모두 세지 않았다.', BD), (a**n - c**n + 1, '$a_{@n}$의 값만 구했다.', DR)], sol=r'$a_n=@a^n-@c^n+1$이다. $\displaystyle\sum_{k=1}^{@n}@a^k=@A,\; \sum_{k=1}^{@n}@c^k=@C$이므로 합은 $@A-@C+@n=@V$이다.', key='두 정수 $p\\le q$ 사이의 정수는 양 끝을 넣어 $q-p+1$개이다.', app='등비수열의 합 두 개와 상수의 합으로 나누어 계산한다.')


@tpl(G, E1, U3, 3, '치환을 이용한 지수·로그함수의 최대·최소', sa=True, w=1.3)
def expextr(g):
    f = g.randrange(4); b = g.choice([2, 2, 3])
    if f == 0:
        k = g.randint(1, 3); m = b**k; q = g.randint(-20, 60); n = q - m * m; V = k + n; X = f'{b * b}^x{co(-2 * m // b, "")}\\times{b}^{{x+1}}{co(q, "")}' if (2 * m) % b == 0 and g.random() < .5 else f'{b * b}^x-{2 * m}\\times{b}^x{co(q, "")}'; must(close(min((b**(i / 50))**2 - 2 * m * b**(i / 50) + q for i in range(-100, 301)), n, 1e-6))
        return O(locals(), v=0, q=r'함수 $y=@X$이 $x=\alpha$에서 최솟값 $\beta$를 가질 때, $\alpha+\beta$의 값은?', val=V, lo=-999, w=[(m + n, '$@b^x=t$로 놓은 $t$의 값을 $\\alpha$로 썼다.', DR), (k + q, '최솟값에서 $t^2$의 항을 정리하지 않았다.', MS), (n, '$\\beta$의 값만 답했다.', DR), (k - n, '최솟값의 부호를 반대로 썼다.', SG)], sol=r'$@b^x=t$ $(t>0)$라 하면 $y=t^2-@{m2}t@+q=(t-@m)^2@+n$이다. $t=@m$, 곧 $x=@k$일 때 최솟값 $@n$을 가지므로 $\alpha+\beta=@V$이다.'.replace('@{m2}', str(2 * m)), key='$a^x=t$로 놓으면 $t>0$인 이차함수가 된다.', app='묻는 것이 $t$의 값인지 $x$의 값인지 확인한다.')
    if f == 1:
        s = g.randint(2, 4); c = g.choice([2, 3, 4, 5, 6]); q = g.randint(-9, 9); V = None  # 4^x+4^-x -2c(2^x+2^-x)+q, t>=2
        p = g.choice([-3, -2, -1, 1, 2, 3, 4]) * 2; h = lambda t: t * t - 2 + p * t + q; t0 = max(2, -p // 2); V = h(t0); a = b * b; X = f'{a}^x+{a}^{{-x}}{co(p, "")}({b}^x+{b}^{{-x}}){co(q, "")}'; must(close(min(h(b**(i / 100) + b**(-i / 100)) for i in range(0, 400)), V, .01)); T1 = f't^2{co(p, "t")}{co(q - 2, "")}'
        return O(locals(), v=1, lv=4, q=r'함수 $y=@X$의 최솟값은?', val=V, lo=-999, w=[(V + 2, '$@a^x+@a^{-x}=t^2-2$에서 $-2$를 빠뜨렸다.', MS), (h(-p // 2) if -p // 2 < 2 else h(2), '$t\\ge2$라는 범위를 생각하지 않았다.' if -p // 2 < 2 else '$t=2$일 때 언제나 최소라고 보았다.', CA), (q - 2, '$t=0$을 넣었다.', CA), (h(1), '$t=1$을 넣었다.', CC)], sol=r'$@b^x+@b^{-x}=t$라 하면 산술평균과 기하평균의 관계에서 $t\ge2$이다. $@a^x+@a^{-x}=t^2-2$이므로 $y=@{T1}$이고, $t\ge2$에서 $t=@{t0}$일 때 최솟값 $@V$를 갖는다.', key='$a^x+a^{-x}=t$로 놓고 $t$의 범위를 먼저 구한다.', app='이차함수의 꼭짓점이 $t$의 범위 안에 있는지 확인한다.')
    if f == 2:
        m, n = nz(g, -2, 3), g.randint(-1, 3); e = n + m * m; r = g.choice([0, 1]); B = f'\\left(\\dfrac1{{{b}}}\\right)' if r else str(b); s = -1 if not r else 1; E = P([-1, 2 * m, n] if not r else [1, -2 * m, -n]); V = b**e
        if not 1 <= e <= 6 or V > 999: raise Reject
        must(close(max(b**(-x * x + 2 * m * x + n) for x in (i / 50 for i in range(-300, 301))), V))
        return O(locals(), v=2, q=r'함수 $y=@B^{@E}$의 최댓값은?', val=V, lo=0, w=[(e, '지수의 최댓값을 답했다.' if not r else '밑을 $@b$로 고쳤을 때의 지수를 답했다.', DR), (Fr(1, b**e), '밑이 $1$보다 작을 때의 증가와 감소를 놓쳤다.' if r else '지수의 부호를 반대로 썼다.', SG), (Fr(b)**n, '$x=0$일 때의 값을 구했다.', CC), (b * e, '거듭제곱을 곱셈으로 계산했다.', CF)], sol=(r'밑이 $1$보다 크므로 지수가 최대일 때 $y$도 최대이다. $@E=-@A^2@+e$이므로 지수의 최댓값은 $@e$이고, $y$의 최댓값은 $@b^{@e}=@V$이다.' if not r else r'밑이 $1$보다 작으므로 지수가 최소일 때 $y$는 최대이다. $@E=@A^2@Z$이므로 지수의 최솟값은 $-@e$이고, $y$의 최댓값은 $@b^{@e}=@V$이다.'.replace('@Z', co(-e, ''))).replace('@A', xx(m) if m else 'x'), key='밑이 $1$보다 큰지 작은지에 따라 지수의 최대와 최소를 고른다.', app='지수인 이차식을 완전제곱 꼴로 고친다.')
    p, q = sorted(g.sample([1, 2, 3, 4], 2)); a = g.randint(1, 5); N = b**(p + q)  # x>0,y>0, xy = b^s → log x · log y 최대
    s = g.choice([2, 4, 6, 8, 10]); V = s * s // 4; N = b**s
    if N > 9999: raise Reject
    return O(locals(), v=3, q=r'$x>1,\; y>1$이고 $xy=@N$일 때, $\log_{@b}x\times\log_{@b}y$의 최댓값은?', val=V, lo=1, w=[(s, '$\\log_{@b}xy$의 값을 답했다.', DR), (s * s, '산술평균과 기하평균의 관계에서 $2$로 나누지 않았다.', OM), (Fr(s, 2), '최대가 될 때의 $\\log_{@b}x$의 값을 답했다.', DR), (2 * s, FILL, OM)], sol=r'$\log_{@b}x=X,\; \log_{@b}y=Y$라 하면 $X>0,\; Y>0$이고 $X+Y=\log_{@b}@N=@s$이다. $\dfrac{X+Y}2\ge\sqrt{XY}$에서 $XY\le@V$이고 등호는 $X=Y=@h$일 때 성립한다. 최댓값은 $@V$이다.'.replace('@h', str(s // 2)), key='곱이 일정한 두 수에 로그를 취하면 합이 일정한 두 수가 된다.', app='$X>0,\\; Y>0$이어야 산술평균과 기하평균의 관계를 쓸 수 있다.')


@tpl(G, E1, U2, 3, '그래프가 지나지 않는 사분면과 상수의 범위', sa=True)
def expquad(g):
    b = g.choice([2, 3, 4, 5]); f = g.randrange(3)
    if f == 0:
        p = g.randint(1, 4) if b < 4 else g.randint(1, 3); V = b**p
        return O(locals(), v=0, q=r'함수 $y=@b^{x+@p}-k$의 그래프가 제$4$사분면을 지나지 않도록 하는 상수 $k$의 최댓값은?', val=V, lo=0, w=[(0, '점근선이 $x$축 위쪽에 있어야 한다고 보았다.', CC), (p, '지수의 값을 답했다.', DR), (b**p - 1, '$y$절편이 0인 경우를 뺐다.', BD), (b, '$x=1$을 넣어 계산했다.', OM)], sol=r'그래프는 $x$의 값이 커지면 위로 올라간다. $x>0$에서 $y<0$인 점이 없으려면 $y$절편 $@b^{@p}-k$가 0 이상이면 된다. $k\le@V$이므로 최댓값은 $@V$이다.', key='늘 증가하는 그래프는 $y$절편의 부호로 판단한다.', app='점근선의 위치와 $y$절편의 위치를 함께 그려 본다.')
    if f == 1:
        p = g.randint(1, 3); V = b**p; X = f'\\left(\\dfrac1{{{b}}}\\right)^{{x-{p}}}'
        return O(locals(), v=1, q=r'함수 $y=@X-k$의 그래프가 제$1$사분면을 지나지 않도록 하는 상수 $k$의 최솟값은?', val=V, lo=0, w=[(Fr(1, b**p), '$y$절편을 구할 때 지수의 부호를 놓쳤다.', SG), (0, '점근선이 $x$축이면 된다고 보았다.', CC), (b**p + 1, '$y$절편이 0인 경우를 뺐다.', BD), (p, '지수의 값을 답했다.', DR)], sol=r'그래프는 $x$의 값이 커지면 아래로 내려간다. $x>0$에서 $y>0$인 점이 없으려면 $y$절편 $\left(\dfrac1{@b}\right)^{-@p}-k=@V-k$가 0 이하이면 된다. $k$의 최솟값은 $@V$이다.', key='늘 감소하는 그래프는 $x>0$에서 $y$절편보다 아래에 있다.', app='$\\left(\\dfrac1a\\right)^{-p}=a^p$이다.')
    n = g.randint(1, 3) if b < 4 else g.randint(1, 2); V = b**n
    return O(locals(), v=2, q=r'함수 $y=\log_{@b}(x+k)-@n$의 그래프가 제$2$사분면을 지나지 않도록 하는 양수 $k$의 최댓값은?', val=V, lo=1, w=[(b * n, '거듭제곱을 곱셈으로 계산했다.', CF), (n, '로그의 값을 그대로 답했다.', DR), (V - 1, '$y$절편이 0인 경우를 뺐다.', BD), (V + 1, FILL, OM)], sol=r'점근선은 직선 $x=-k$이고 그래프는 $x$의 값이 커지면 위로 올라간다. $x<0$에서 $y>0$인 점이 없으려면 $y$절편 $\log_{@b}k-@n$이 0 이하이면 된다. $k\le@b^{@n}=@V$이다.', key='늘 증가하는 그래프에서 $x<0$인 부분은 $y$절편보다 아래에 있다.', app='점근선이 $y$축의 왼쪽에 있는지 확인한다.')


@tpl(G, E1, U3, 3, '지수·로그의 연립방정식과 이차방정식', sa=True, w=1.2)
def explogsys(g):
    f = g.randrange(4); b = g.choice([2, 2, 3])
    if f == 0:
        i, j = sorted(g.sample(range(0, 6 if b == 2 else 4), 2)); S_, P_ = b**i + b**j, b**(i + j); V = i * i + j * j
        if i == 0 and j == 1: raise Reject
        return O(locals(), v=0, q=r'연립방정식 $\begin{cases}@b^x+@b^y=@{S_}\\@b^{x+y}=@{P_}\end{cases}$의 해를 $x=\alpha,\; y=\beta$라 할 때, $\alpha^2+\beta^2$의 값은?', val=V, lo=0, w=[(b**(2 * i) + b**(2 * j), '$@b^x,\\; @b^y$의 값의 제곱을 더했다.', DR), (i + j, '$\\alpha+\\beta$의 값을 답했다.', DR), ((i + j)**2, '$\\alpha\\beta$의 항을 빼지 않았다.', MS), (i * j, '$\\alpha\\beta$의 값을 답했다.', DR)], sol=r'$@b^x=X,\; @b^y=Y$라 하면 $X+Y=@{S_},\; XY=@{P_}$이다. $X,Y$는 $@I$과 $@J$이므로 $\alpha,\beta$는 $@i$와 $@j$이다. 따라서 답은 $@V$이다.'.replace('@I', str(b**i)).replace('@J', str(b**j)), key='거듭제곱을 한 문자로 놓아 합과 곱이 주어진 두 수로 바꾼다.', app='치환한 값에서 지수의 값으로 되돌리는 것을 잊지 않는다.')
    if f == 1:
        i, j = sorted(g.sample(range(1, 7 if b == 2 else 5), 2)); s, p = i + j, i * j; N = b**s; V = b**j - b**i
        return O(locals(), v=1, q=r'연립방정식 $\begin{cases}xy=@N\\\log_{@b}x\times\log_{@b}y=@p\end{cases}$의 해를 $x=\alpha,\; y=\beta$라 할 때, $|\alpha-\beta|$의 값은?', val=V, lo=1, w=[(j - i, '로그의 값의 차를 답했다.', DR), (b**(j - i), '차가 아니라 비를 구했다.', CF), (b**j + b**i, '합을 구했다.', DR), (b**j, '두 값 가운데 하나만 답했다.', DR)], sol=r'$\log_{@b}x=X,\; \log_{@b}y=Y$라 하면 $X+Y=@s,\; XY=@p$이므로 $X,Y$는 $@i$와 $@j$이다. $\alpha,\beta$는 $@I$와 $@J$이므로 차는 $@V$이다.'.replace('@I', str(b**i)).replace('@J', str(b**j)), key='곱의 조건에 로그를 취하면 합의 조건이 된다.', app='진수가 양수인지 확인한다.')
    if f == 2:
        i, j = sorted(g.sample(range(-2, 5), 2)); 
        if i + j == 0 or i * j == 0 or abs(i + j) > 5: raise Reject
        k, c = i + j, -i * j; V = Fr(b)**k; C = F(Fr(b)**c); Cc = f'{F(Fr(b)**c)}x' if Fr(b)**c != 1 else 'x'; rhs = (F(Fr(b)**c) if c else '') + (f'x^{k}' if k > 1 else 'x' if k == 1 else f'x^{{{k}}}')
        for t in (i, j): must(close((float(b)**t)**t, float(b)**c * (float(b)**t)**k))
        return O(locals(), v=2, lv=4, q=r'방정식 $x^{\log_{@b}x}=@{rhs}$의 모든 실근의 곱은?', val=V, lo=0, w=[(k, '로그의 값의 합을 답했다.', DR), (Fr(b)**(-c) if c else 1, '로그의 값의 곱으로 계산했다.', CF), (Fr(b)**i + Fr(b)**j, '실근의 합을 구했다.', DR), (Fr(b)**(-k), '이항할 때 부호를 바꾸지 않았다.', SG)], sol=r'양변에 밑이 $@b$인 로그를 취하고 $\log_{@b}x=t$라 하면 $t^2=@T$이다. $t=@i$ 또는 $t=@j$이고 두 실근의 곱은 $@b^{@i@J}=@V$이다.'.replace('@T', co(k, 't', True) + co(c, '')).replace('@J', co(j, '')), key='지수에 로그가 있으면 양변에 로그를 취한다.', app='실근의 곱은 $t$의 값의 합으로 구한다.')
    k = g.randint(1, 5); p = g.randint(5, 40); C = b**k; a = b * b
    if p * p - 4 * C <= 0 or any(p == b**u + b**(k - u) for u in range(k + 1)): raise Reject
    V = k
    return O(locals(), v=3, lv=2, q=r'방정식 $@a^x-@p\times@b^x+@C=0$의 두 실근의 합은?', val=V, lo=0, w=[(p, '$@b^x$의 두 값의 합을 답했다.', DR), (C, '$@b^x$의 두 값의 곱을 답했다.', DR), (Fr(C, b), '로그를 나눗셈으로 계산했다.', CF), (2 * k, '밑을 $@a$로 보고 지수를 두 배 했다.', CC)], sol=r'$@b^x=t$라 하면 $t^2-@pt+@C=0$이고 두 근은 모두 양수이다. 두 실근을 $\alpha,\beta$라 하면 $@b^{\alpha}\times@b^{\beta}=@b^{\alpha+\beta}=@C$이므로 $\alpha+\beta=@V$이다.', key='치환한 이차방정식의 두 근의 곱이 지수의 합을 알려 준다.', app='두 근을 직접 구하지 않아도 합을 알 수 있다.')


@tpl(G, E1, U3, 3, '지수·로그의 부등식과 상수의 범위', sa=True, w=1.2)
def logineqk(g):
    f = g.randrange(4); b = g.choice([2, 2, 3])
    if f == 0:
        i = g.randint(0, 2); j = i + g.randint(1, 3 if b == 2 else 2); A, B = b**i, b**j; V = B - A + 1; s, p = i + j, i * j; X = f'(\\log_{{{b}}}x)^2-{s}\\log_{{{b}}}x{co(p, "")}'
        return O(locals(), v=0, q=r'부등식 $@X\le0$을 만족시키는 자연수 $x$의 개수는?', val=V, lo=1, w=[(j - i + 1, '로그의 값으로 될 수 있는 정수의 개수를 셌다.', DR), (B - A, '양 끝의 값 가운데 하나를 빼고 셌다.', BD), (B - A - 1, '양 끝의 값을 모두 빼고 셌다.', BD), (B, '$1$부터 셌다.', CA)], sol=r'$\log_{@b}x=t$라 하면 $@T\le0$이므로 $@i\le t\le@j$이다. $@A\le x\le@B$이므로 자연수 $x$는 $@V$개이다.'.replace('@T', ('t' if i == 0 else f'(t-{i})') + f'(t-{j})'), key='로그를 한 문자로 놓고 이차부등식을 푼다.', app='$t$의 범위를 $x$의 범위로 바꾸어 센다.')
    if f == 1:
        r = g.randint(2, 7); m = r * r; h = g.choice([0, 1]); N = m + (0 if h == 0 else g.randint(1, 2 * r)); V = isqrt(N); 
        return O(locals(), v=1, lv=4, q=r'$1$이 아닌 모든 양수 $x$에 대하여 부등식 $(\log_{@b}x)^2-2k\log_{@b}x+@N\ge0$이 성립하도록 하는 정수 $k$의 개수는?'.replace('$1$이 아닌 모든 양수', '모든 양수'), val=2 * V + 1, lo=1, w=[(V, '양수인 $k$만 셌다.', CA), (2 * V, '$k=0$을 빠뜨렸다.', CT_), (V + 1, '음이 아닌 $k$만 셌다.', CA), (2 * V - 1, '등호가 성립하는 경우를 뺐다.', BD)], sol=r'$\log_{@b}x=t$라 하면 $t$는 모든 실수이다. 모든 실수 $t$에 대하여 $t^2-2kt+@N\ge0$이려면 $k^2-@N\le0$이다. $-@V\le k\le@V$이므로 정수 $k$는 $@W$개이다.'.replace('@W', str(2 * V + 1)), key='$x$가 모든 양수이면 $\\log_ax$는 모든 실수이다.', app='치환한 문자의 범위를 먼저 확인한다.')
    if f == 2:
        r = g.randint(2, 9); N = r * r; a = b * b; V = r; s = g.choice([1, 2])
        X = f'{a}^x-2k\\times{b}^x+{N}'; must(all(4**(i / 20) - 2 * (r - .01) * 2**(i / 20) + N > 0 for i in range(-100, 100)))
        return O(locals(), v=2, lv=4, q=r'모든 실수 $x$에 대하여 부등식 $@X\ge0$이 성립하도록 하는 실수 $k$의 최댓값은?', val=V, lo=0, w=[(N, '제곱근을 구하지 않았다.', OM), (0, '$k\\le0$일 때만 성립한다고 보았다.', CA), (2 * r, '일차항의 계수를 $2$로 나누지 않았다.', OM), (r - 1, '등호가 성립하는 경우를 뺐다.', BD)], sol=r'$@b^x=t$라 하면 $t>0$이다. $g(t)=(t-k)^2+@N-k^2$에서 $k\le0$이면 $t>0$일 때 언제나 $g(t)>0$이고, $k>0$이면 $@N-k^2\ge0$이어야 하므로 $0<k\le@r$이다. 최댓값은 $@V$이다.', key='$t>0$에서만 성립하면 되므로 꼭짓점의 위치에 따라 나눈다.', app='$k\\le0$인 경우도 부등식이 성립함을 확인한다.')
    p = g.randint(1, 4); d = g.choice([2, 3, 4, 6, 7, 8]); q = p + d; r = next((k for k in range(1, 8) if any(u * (u + d) == b**k for u in range(1, 40))), None)
    if r is None: raise Reject
    u = next(u for u in range(1, 40) if u * (u + d) == b**r); M_ = q + u; V = M_ - q; must(V == sum(1 for x in range(q + 1, 200) if (x - p) * (x - q) <= b**r))
    return O(locals(), v=3, q=r'부등식 $\log_{@b}(x-@p)+\log_{@b}(x-@q)\le@r$을 만족시키는 정수 $x$의 개수는?', val=V, lo=1, w=[(M_ - (p - u) + 1, '진수가 양수라는 조건을 쓰지 않았다.', '조건 누락'), (V + 1, '진수가 0이 되는 경우까지 셌다.', BD), (V - 1, '등호가 성립하는 값을 뺐다.', BD), (M_, '만족시키는 $x$의 최댓값을 답했다.', DR)], sol=r'진수의 조건에서 $x>@q$이다. $(x-@p)(x-@q)\le@R$을 풀면 $@l\le x\le@{M_}$이다. 따라서 $@q<x\le@{M_}$이고 정수 $x$는 $@V$개이다.'.replace('@R', str(b**r)).replace('@l', str(p - u)), key='로그의 부등식은 진수의 조건부터 적는다.', app='두 진수의 조건 가운데 더 좁은 쪽을 쓴다.')


@tpl(G, E1, U3, 3, '식이 주어진 지수·로그의 활용', sa=True, w=1.3)
def exprate(g):
    f = g.randrange(4)
    if f == 0:
        Ts = g.choice([10, 15, 20, 25]); D = g.choice([64, 80, 48, 72, 56, 40]); T0 = Ts + D; h = g.choice([5, 10, 12, 15, 20]); n = g.choice([2, 3]); 
        if D % 2**n: raise Reject
        T1 = Ts + D // 2**n; V = h * n
        return O(locals(), v=0, q=r'온도가 $@{Ts}\,{}^\circ\mathrm C$로 일정한 방에 둔 물의 $t$분 후의 온도 $T\,({}^\circ\mathrm C)$는 처음 온도를 $T_0\,({}^\circ\mathrm C)$라 할 때 $T=@{Ts}+(T_0-@{Ts})\times2^{-\frac t{@h}}$이라 한다. 처음 온도가 $@{T0}\,{}^\circ\mathrm C$인 물이 $@{T1}\,{}^\circ\mathrm C$가 되는 것은 몇 분 후인가?', val=V, lo=1, w=[(n, '지수의 값만 구했다.', DR), (h, '온도의 차가 절반이 되는 시간을 답했다.', DR), (V + h, '절반이 되는 횟수를 하나 많게 셌다.', OM), (Fr(h, n), '지수의 방정식을 반대로 풀었다.', OM)], sol=r'$@{T1}=@{Ts}+@D\times2^{-\frac t{@h}}$에서 $2^{-\frac t{@h}}=@R=2^{-@n}$이다. 따라서 $t=@V$이다.'.replace('@R', F(Fr(1, 2**n))), key='주어진 식에 값을 넣어 밑이 같은 지수방정식을 만든다.', app='방의 온도를 먼저 옮겨 빼면 거듭제곱만 남는다.')
    if f == 1:
        a = g.choice([Fr(1, 2), 1, Fr(3, 2), 2, Fr(5, 2), 3]); p1 = g.choice([2, 3, 4, 5]); p2 = p1 + a; V = 10**int(a) if a.denominator == 1 else None if isinstance(a, Fr) else 10**a
        a = Fr(a); k = g.choice([2, 3, 4, 5, 6, 7, 8, 9]); 
        if a.denominator == 1: V = 10**int(a)
        else: raise Reject
        return O(locals(), v=1, lv=2, q=r'용액의 수소 이온 농도를 $[\mathrm H^+]$ (mol/L)이라 하면 이 용액의 pH는 $\mathrm{pH}=-\log[\mathrm H^+]$이다. pH가 $@{p1}$인 용액의 수소 이온 농도는 pH가 $@{p2}$인 용액의 수소 이온 농도의 몇 배인가?', val=V, lo=1, step=10, w=[(a, 'pH의 차를 답했다.', CC), (10 * a, '로그의 차에 $10$을 곱했다.', CF), (Fr(p2, p1), 'pH의 비를 구했다.', CF), (10**(int(a) + 1), '지수를 하나 많게 셌다.', OM)], sol=r'두 용액의 수소 이온 농도는 각각 $10^{-@{p1}},\; 10^{-@{p2}}$이다. $10^{-@{p1}}\div10^{-@{p2}}=10^{@a}=@V$이므로 $@V$배이다.', key='$-\\log N=p$이면 $N=10^{-p}$이다.', app='로그의 차는 진수의 비로 바뀐다.')
    if f == 2:
        d = g.choice([Fr(5, 2), 5, Fr(15, 2), 10]) if g.random() < .5 else g.choice([Fr(5, 2), 5]); m1 = g.randint(0, 3); m2 = m1 + d; n = int(Fr(2, 5) * d); V = 10**n; q_ = g.randrange(2)
        if V > 999: raise Reject
        return O(locals(), v=2, lv=3, q=r'밝기가 $I_1,\; I_2$인 두 별의 등급을 각각 $m_1,\; m_2$라 하면 $m_1-m_2=-\dfrac52\log\dfrac{I_1}{I_2}$이 성립한다고 한다. 등급이 $@{m1}$인 별의 밝기는 등급이 $@{m2}$인 별의 밝기의 몇 배인가?', val=V, lo=1, step=10, w=[(n, '로그의 값을 답했다.', DR), (d, '등급의 차를 답했다.', DR), (10 * n, '거듭제곱을 곱셈으로 계산했다.', CF), (V * 10, '지수를 하나 많게 셌다.', OM)], sol=r'$@{m1}-@{m2}=-\dfrac52\log\dfrac{I_1}{I_2}$에서 $\log\dfrac{I_1}{I_2}=@n$이다. 따라서 $\dfrac{I_1}{I_2}=10^{@n}=@V$이므로 $@V$배이다.', key='주어진 값을 넣고 로그의 값을 먼저 구한다.', app='$\\log N=n$이면 $N=10^n$이다.')
    k = g.choice([2, 3, 4]); a = g.choice([3, 4, 5, 6]); D0 = g.choice([10, 20, 50, 100]); n = g.choice([2, 3, 4]); t1 = g.choice([2, 3, 4, 5]); r1 = k; t2 = t1 * n; V = D0 * k**n
    if V > 9999: raise Reject
    A = D0 * k
    return O(locals(), v=3, q=r'어느 배양기에서 세균의 수는 일정한 비율로 늘어나 $t$시간 후의 세균의 수가 $N=N_0\times a^t$ ($N_0,\;a$는 양의 상수)이라 한다. 처음 $@{D0}$마리이던 세균이 $@{t1}$시간 후 $@A$마리가 되었을 때, 처음부터 $@{t2}$시간 후의 세균의 수는?', val=V, lo=1, step=D0, w=[(D0 * k * n, '늘어난 양이 시간에 비례한다고 보았다.', CC), (D0 * k + (D0 * k - D0) * (n - 1), '$@{t1}$시간마다 같은 수만큼 늘어난다고 보았다.', CC), (D0 * k**(n + 1), '비율을 한 번 더 곱했다.', OM), (D0 * k**(n - 1), '비율을 한 번 덜 곱했다.', OM)], sol=r'$@{D0}\times a^{@{t1}}=@A$에서 $a^{@{t1}}=@k$이다. $@{t2}$시간 후의 수는 $@{D0}\times a^{@{t2}}=@{D0}\times(a^{@{t1}})^{@n}=@{D0}\times@k^{@n}=@V$(마리)이다.', key='$a$의 값을 구하지 않고 $a^{t}$의 값을 덩어리로 쓴다.', app='같은 시간이 지날 때마다 같은 배로 늘어난다.')


# ── 삼각함수 ───────────────────────────────────────
_H = '\\dfrac{\\pi}{2}'
TRS = [('\\sin(\\pi-\\theta)', 's', 1), ('\\sin(\\pi+\\theta)', 's', -1), ('\\cos(\\pi-\\theta)', 'c', -1), ('\\cos(\\pi+\\theta)', 'c', -1), (f'\\sin\\left({_H}+\\theta\\right)', 'c', 1), (f'\\cos\\left({_H}+\\theta\\right)', 's', -1), (f'\\sin\\left({_H}-\\theta\\right)', 'c', 1), (f'\\cos\\left({_H}-\\theta\\right)', 's', 1), ('\\sin(2\\pi-\\theta)', 's', -1), ('\\cos(2\\pi-\\theta)', 'c', 1), ('\\sin(-\\theta)', 's', -1)]
QD = {1: ('0<\\theta<\\dfrac{\\pi}{2}', 1, 1), 2: ('\\dfrac{\\pi}{2}<\\theta<\\pi', 1, -1), 3: ('\\pi<\\theta<\\dfrac{3}{2}\\pi', -1, -1), 4: ('\\dfrac{3}{2}\\pi<\\theta<2\\pi', -1, 1)}


@tpl(G, E2, V1, 3, '여러 가지 각의 삼각함수의 변환', sa=True, w=1.3)
def trigang(g):
    f = g.randrange(2); from_pt = g.choice([(3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 15, 17), (15, 8, 17)]); x, y, h = from_pt; q = g.choice([2, 3, 4]); D, ss, cs = QD[q]; s, c = Fr(ss * y, h), Fr(cs * x, h); val_ = {'s': s, 'c': c}; nm = {'s': '\\sin\\theta', 'c': '\\cos\\theta'}
    if f == 0:
        A = g.choice([t for t in TRS if t[1] == 's']); B = g.choice([t for t in TRS if t[1] == 'c']); k = g.choice(['s', 'c']); sg = g.choice([1, -1]); a, b = A[2] * s, B[2] * c; V = a + sg * b; X = A[0] + ('+' if sg > 0 else '-') + B[0]; gv, gn = val_[k], nm[k]; S1, S2 = ('-' if A[2] < 0 else '') + nm['s'], ('-' if B[2] < 0 else '') + nm['c']; other = 'c' if k == 's' else 's'
        return O(locals(), v=0, q=r'$@D$인 $\theta$에 대하여 $@{gn}=@{gv}$일 때, $@X$의 값은?', val=V, lo=-2, hi=2, w=[(-V, '두 값의 부호를 모두 반대로 썼다.', SG), (a - sg * b, '$@{b0}=@{S2}$에서 부호를 잘못 정했다.'.replace('@{b0}', B[0]), SG), (-a + sg * b, '$@{a0}=@{S1}$에서 부호를 잘못 정했다.'.replace('@{a0}', A[0]), SG), (A[2] * c + sg * B[2] * s, '사인과 코사인을 바꾸어 썼다.', CF)], sol=r'$\theta$가 제$@q$사분면의 각이므로 $@{on}=@{ov}$이다. $@{a0}=@{S1}=@a,\; @{b0}=@{S2}=@b$이므로 답은 $@V$이다.'.replace('@{on}', nm[other]).replace('@{ov}', F(val_[other])).replace('@{a0}', A[0]).replace('@{b0}', B[0]), key='각을 $\\theta$로 고칠 때 함수의 이름과 부호를 따로 정한다.', app='사분면에서 사인과 코사인의 부호를 먼저 적는다.')
    A = g.choice(TRS); T = val_[A[1]] * A[2]; t = s / c; ask = g.randrange(2); V = t if ask else (c if A[1] == 's' else s); W = '\\tan\\theta' if ask else nm['c' if A[1] == 's' else 's']; base = val_[A[1]]
    return O(locals(), v=1, lv=2, q=r'$@D$인 $\theta$에 대하여 $@Q=@T$일 때, $@W$의 값은?'.replace('@Q', A[0]), val=V, lo=-9, w=[(-V, '사분면에서의 부호를 잘못 정했다.', SG), (1 / t if ask else base, '분모와 분자를 바꾸었다.' if ask else '$@{nb}$의 값을 답했다.'.replace('@{nb}', nm[A[1]]), CF), (T, '주어진 값을 그대로 답했다.', DR), (-1 / t if ask else -base, '분모와 분자를 바꾸고 부호도 잘못 정했다.' if ask else '$@{nb}$의 값의 부호를 바꾸어 답했다.'.replace('@{nb}', nm[A[1]]), CF)], sol=r'$@Q=@R$이므로 $@{nb}=@{base}$이다. $\sin^2\theta+\cos^2\theta=1$이고 $\theta$가 제$@q$사분면의 각이므로 $@{nc}=@Y$이다. 따라서 $@W=@V$이다.'.replace('@Q', A[0]).replace('@R', ('-' if A[2] < 0 else '') + nm[A[1]]).replace('@{nb}', nm[A[1]]).replace('@{nc}', nm['c' if A[1] == 's' else 's']).replace('@Y', F(c if A[1] == 's' else s)) if ask else r'$@Q=@R$이므로 $@{nb}=@{base}$이다. $\sin^2\theta+\cos^2\theta=1$이고 $\theta$가 제$@q$사분면의 각이므로 $@W=@V$이다.'.replace('@Q', A[0]).replace('@R', ('-' if A[2] < 0 else '') + nm[A[1]]).replace('@{nb}', nm[A[1]]), key='먼저 $\\theta$의 삼각함수로 고친 뒤 제곱의 합이 $1$임을 쓴다.', app='사분면의 조건은 마지막에 부호를 정할 때 쓴다.')


@tpl(G, E2, V1, 3, '삼각함수 사이의 관계를 이용한 식의 값', sa=True, w=1.2)
def trigident(g):
    f = g.randrange(4)
    if f == 0:
        k = g.choice([Fr(1, 2), Fr(1, 3), Fr(2, 3), Fr(1, 4), Fr(3, 4), Fr(1, 5), Fr(3, 5), 1 - Fr(4, 5)]) * g.choice([1, 1, -1]); p = (1 - k * k) / 2; ask = g.randrange(2); V = p if ask == 0 else k * (1 + p); X = '\\sin\\theta\\cos\\theta' if ask == 0 else '\\sin^3\\theta-\\cos^3\\theta'; must(close(math.sin(t_ := math.asin(float(k) / 2**.5) + math.pi / 4) - math.cos(t_), k) and close(math.sin(t_) * math.cos(t_), p))
        return O(locals(), v=ask, lv=2 + ask, q=r'$\sin\theta-\cos\theta=@k$일 때, $@X$의 값은?', val=V, lo=-9, w=([(-p, '양변을 제곱할 때 부호를 놓쳤다.', SG), (1 - k * k, '$2$로 나누지 않았다.', OM), ((1 + k * k) / 2, '$1$에서 빼지 않고 더했다.', SG)] if ask == 0 else [(k * (1 - p), '곱셈 공식에서 가운데 항의 부호를 반대로 썼다.', SG), (k**3, '세제곱의 차를 차의 세제곱으로 보았다.', CF), (k, '$\\sin^2\\theta+\\cos^2\\theta=1$만 쓰고 곱의 항을 빠뜨렸다.', MS), (p, '$\\sin\\theta\\cos\\theta$의 값을 답했다.', DR)]), sol=r'양변을 제곱하면 $1-2\sin\theta\cos\theta=@{kk}$이므로 $\sin\theta\cos\theta=@p$이다.'.replace('@{kk}', F(k * k)) + ('' if ask == 0 else r' $\sin^3\theta-\cos^3\theta=(\sin\theta-\cos\theta)(1+\sin\theta\cos\theta)=@V$이다.'), key='양변을 제곱하면 $\\sin\\theta\\cos\\theta$의 값이 나온다.', app='차의 제곱에서는 곱의 항의 부호가 음이다.')
    if f == 1:
        k = g.choice([Fr(5, 2), 3, 4, 5, 6, 8, Fr(10, 3), Fr(8, 3), Fr(9, 4)]); k = Fr(k); V = 1 + 2 / k; must(V <= 2)
        return O(locals(), v=2, q=r'$\tan\theta+\dfrac1{\tan\theta}=@k$일 때, $(\sin\theta+\cos\theta)^2$의 값은?', val=V, lo=0, w=[(1 / k, '$\\sin\\theta\\cos\\theta$의 값을 답했다.', DR), (1 + 1 / k, '곱의 항에서 $2$를 빠뜨렸다.', MS), (1 + 2 * k, '$\\sin\\theta\\cos\\theta$의 역수를 넣었다.', CF), (1 - 2 / k, '곱의 항의 부호를 반대로 썼다.', SG)], sol=r'$\tan\theta+\dfrac1{\tan\theta}=\dfrac{\sin^2\theta+\cos^2\theta}{\sin\theta\cos\theta}=\dfrac1{\sin\theta\cos\theta}$이므로 $\sin\theta\cos\theta=@R$이다. 구하는 값은 $1+2\times@R=@V$이다.'.replace('@R', F(1 / k)), key='탄젠트를 사인과 코사인으로 고쳐 통분한다.', app='$\\sin^2\\theta+\\cos^2\\theta=1$이 분자에 나타난다.')
    if f == 2:
        k = Fr(g.choice([3, 4, 5, 6, 8, 9, 10, 12, 18])); V = k / 2 - 1; c2 = 2 / k
        return O(locals(), v=3, q=r'$\dfrac1{1+\sin\theta}+\dfrac1{1-\sin\theta}=@k$일 때, $\tan^2\theta$의 값은?', val=V, lo=0, w=[(c2, '$\\cos^2\\theta$의 값을 답했다.', DR), (k / 2, '$\\dfrac1{\\cos^2\\theta}$의 값을 답했다.', DR), (1 - c2, '$\\sin^2\\theta$의 값을 답했다.', DR), (k - 1, '분자의 $2$를 놓쳤다.', MS)], sol=r'통분하면 $\dfrac2{1-\sin^2\theta}=\dfrac2{\cos^2\theta}=@k$이므로 $\cos^2\theta=@{c2}$이다. $\sin^2\theta=@S$이므로 $\tan^2\theta=@V$이다.'.replace('@S', F(1 - c2)), key='통분하면 분모가 $\\cos^2\\theta$로 바뀐다.', app='$\\tan^2\\theta=\\dfrac{\\sin^2\\theta}{\\cos^2\\theta}$로 마무리한다.')
    a, b = g.choice([(1, 3), (1, 4), (2, 5), (3, 4), (2, 3), (3, 5), (1, 5), (4, 5)]); r = Fr(a, b); V = 2 * r - 1
    return O(locals(), v=4, lv=2, q=r'$\sin^2\theta=@r$일 때, $\sin^4\theta-\cos^4\theta$의 값은?', val=V, lo=-1, hi=1, w=[(-V, '빼는 순서를 바꾸었다.', SG), (r * r + (1 - r)**2, '두 값을 더했다.', DR), (r * r, '$\\cos^4\\theta$을 빼지 않았다.', MS), (1, '$\\sin^2\\theta+\\cos^2\\theta=1$만 쓰고 차의 인수를 빠뜨렸다.', MS)], sol=r'$\sin^4\theta-\cos^4\theta=(\sin^2\theta+\cos^2\theta)(\sin^2\theta-\cos^2\theta)=\sin^2\theta-\cos^2\theta$이다. $\cos^2\theta=@C$이므로 답은 $@V$이다.'.replace('@C', F(1 - r)), key='합과 차의 곱으로 인수분해하면 한 인수가 $1$이 된다.', app='네제곱은 제곱의 제곱으로 보고 인수분해한다.')


@tpl(G, E2, V1, 2, '부채꼴로 이루어진 도형', sa=True, w=1.2)
def sectfig(g):
    f = g.randrange(3)
    if f == 0:
        r, l = g.choice([(1, 2), (1, 3), (1, 4), (2, 3), (2, 5), (3, 4), (3, 5), (2, 6), (3, 8), (4, 6), (5, 6), (4, 9), (5, 8), (3, 6), (2, 8)]); th = Fr(2 * r, l); ask = g.randrange(2); V = Fr(r * l) + (r * r if ask else 0)
        return O(locals(), v=0, lv=2 + ask, tex=pi, q=(r'어느 원뿔의 전개도에서 옆면은 반지름의 길이가 $@l$, 중심각의 크기가 $@h$인 부채꼴이다. 이 원뿔의 ' + ('겉넓이' if ask else '옆넓이') + '는?').replace('@h', pi(th)), val=V, lo=0, w=[(r * l if ask else r * l + r * r, '밑면의 넓이를 더하지 않았다.' if ask else '밑면의 넓이까지 더했다.', MS), (2 * r * l + (r * r if ask else 0), '부채꼴의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (r * l + 2 * r if ask else 2 * r, '넓이 대신 둘레의 길이를 썼다.', CF), (l * l, '반지름의 길이가 $@l$인 원의 넓이를 구했다.', CF)], sol=r'부채꼴의 넓이는 $\dfrac12\times@l^2\times@h=@A$이다.'.replace('@h', pi(th)).replace('@A', pi(r * l)) + (r' 부채꼴의 호의 길이는 $@l\times@h=@B$이므로 밑면의 반지름의 길이는 $@r$이고 밑면의 넓이는 $@C$이다. 겉넓이는 $@D$이다.'.replace('@h', pi(th)).replace('@B', pi(2 * r)).replace('@C', pi(r * r)).replace('@D', pi(V)) if ask else ''), key='부채꼴의 호의 길이는 밑면인 원의 둘레의 길이와 같다.', app='부채꼴의 넓이는 $\\dfrac12r^2\\theta$이다.')
    if f == 1:
        r, R_ = sorted(g.sample(range(2, 11), 2)); th = g.choice([Fr(1, 3), Fr(1, 4), Fr(1, 6), Fr(2, 3), Fr(3, 4), Fr(2, 5), Fr(1, 2)]); ask = g.randrange(2); V = th * (R_**2 - r * r) / 2
        if V.denominator > 4: raise Reject
        return O(locals(), v=1, lv=2, tex=pi, q=r'중심이 같고 반지름의 길이가 각각 $@r,\; @{R_}$인 두 원이 있다. 중심각의 크기가 $@h$인 두 반지름과 두 원으로 둘러싸인 도형, 곧 큰 부채꼴에서 작은 부채꼴을 뺀 도형의 넓이는?'.replace('@h', pi(th)), val=V, lo=0, w=[(2 * V, '부채꼴의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (th * (R_ - r)**2 / 2, '반지름의 길이의 차를 제곱했다.', CF), (th * R_**2 / 2, '작은 부채꼴의 넓이를 빼지 않았다.', MS), (th * (R_ + r), '두 호의 길이의 합을 구했다.', DR)], sol=r'큰 부채꼴의 넓이는 $@A$, 작은 부채꼴의 넓이는 $@B$이다. 두 넓이의 차는 $@C$이다.'.replace('@A', pi(th * R_**2 / 2)).replace('@B', pi(th * r * r / 2)).replace('@C', pi(V)), key='부채꼴의 넓이 두 개의 차로 구한다.', app='반지름의 길이를 먼저 제곱한 뒤 뺀다.')
    r = g.choice([1, 2, 3, 4, 5, 6]); n = g.choice([2, 3, 4, 5, 13]); L = (6 * r) if n == 13 else 4 * r * (n - 1); V = L + 2 * r; T = f'반지름의 길이가 ${r}$인 세 원이 서로 외접해 있다. 이 세 원' if n == 13 else f'반지름의 길이가 ${r}$인 원 ${n}$개를 중심이 한 직선 위에 오도록 이웃한 것끼리 외접하게 놓았다. 이 ${n}$개의 원'
    return O(locals(), v=2, lv=3, q=r'@T의 둘레를 끈으로 팽팽하게 한 바퀴 감을 때, 필요한 끈의 길이는 $a+b\pi$이다. 두 자연수 $a,b$에 대하여 $a+b$의 값은? (단, 끈의 두께와 매듭의 길이는 생각하지 않는다.)'.replace('@T', T), val=V, lo=1, w=[(L + r, '곡선 부분의 길이를 원의 둘레의 절반으로 보았다.', CA), (L + 2 * r * (3 if n == 13 else n), '곡선 부분을 원의 둘레의 길이의 합으로 보았다.', CC), (L // 2 + 2 * r, '직선 부분을 한쪽만 셌다.', CA), (L, '곡선 부분을 더하지 않았다.', MS)], sol=r'직선 부분의 길이의 합은 $@L$이다. 곡선 부분을 모으면 중심각의 크기의 합이 $2\pi$이므로 원 하나의 둘레의 길이 $@{tr}\pi$와 같다. $a+b=@V$이다.'.replace('@{tr}', str(2 * r)), key='곡선 부분은 모으면 원 하나가 된다.', app='직선 부분의 길이는 중심 사이의 거리와 같다.')


@tpl(G, E2, V2, 3, '주기적으로 변하는 현상과 삼각함수', sa=True, w=1.2)
def trigmodel(g):
    f = g.randrange(3)
    if f == 0:
        r = g.choice([20, 30, 40, 50, 60]); lo_ = g.choice([2, 3, 4, 5, 10]); m = lo_ + r; T_ = g.choice([12, 18, 24, 30, 36]); fr = g.choice([Fr(1, 6), Fr(1, 3), Fr(1, 4), Fr(2, 3), Fr(5, 6)]); t = fr * T_; c = {Fr(1, 6): Fr(1, 2), Fr(1, 3): Fr(-1, 2), Fr(1, 4): 0, Fr(2, 3): Fr(-1, 2), Fr(5, 6): Fr(1, 2)}[fr]; V = m - r * c; must(close(m - r * math.cos(2 * math.pi * float(fr)), V)); hi_ = m + r
        if t.denominator > 1: raise Reject
        return O(locals(), v=0, q=r'일정한 빠르기로 $@{T_}$분에 한 바퀴를 도는 대관람차가 있다. 가장 낮은 곳의 높이는 $@{lo_}$ m, 가장 높은 곳의 높이는 $@{hi_}$ m이다. 가장 낮은 곳에서 탄 사람의 $@t$분 후의 높이는 몇 m인가?', val=V, lo=1, w=[(m + r * c, '코사인의 부호를 반대로 썼다.', SG), (V - lo_, '가장 낮은 곳의 높이를 더하지 않았다.', MS), (lo_ + 2 * r * fr * 2 if fr <= Fr(1, 2) else m, '높이가 시간에 비례해 커진다고 보았다.' if fr <= Fr(1, 2) else '중심의 높이를 답했다.', CC), (m if c else hi_, '중심의 높이를 답했다.' if c else '가장 높은 곳의 높이를 답했다.', DR)], sol=r'대관람차의 반지름의 길이는 $@r$ m, 중심의 높이는 $@m$ m이다. $@t$분 동안 회전한 각의 크기는 $2\pi\times\dfrac{@t}{@{T_}}=@w$이므로 높이는 $@m-@r\cos@w=@V$ (m)이다.'.replace('@w', pi(2 * fr)), key='가장 낮은 곳에서 출발하면 높이는 (중심의 높이)$-$(반지름)$\\times\\cos$(회전한 각)이다.', app='회전한 각을 먼저 구하고 코사인의 값을 넣는다.')
    if f == 1:
        r = g.choice([20, 30, 40, 50, 60]); lo_ = g.choice([2, 5, 10]); m = lo_ + r; T_ = g.choice([12, 18, 24, 30, 36]); s = g.choice([1, 0, -1]); H = m + s * r // 2; frac = {1: Fr(1, 3), 0: Fr(1, 2), -1: Fr(2, 3)}[s]; V = T_ * frac; hi_ = m + r; cnt = sum(m - r * math.cos(2 * math.pi * i / 6000) >= H - 1e-9 for i in range(6000)) / 6000; must(close(cnt, frac, .002))
        return O(locals(), v=1, lv=4, q=r'일정한 빠르기로 $@{T_}$분에 한 바퀴를 도는 대관람차가 있다. 가장 낮은 곳의 높이는 $@{lo_}$ m, 가장 높은 곳의 높이는 $@{hi_}$ m이다. 이 대관람차가 한 바퀴 도는 동안 한 칸의 높이가 $@H$ m 이상인 시간은 몇 분인가?', val=V, lo=0, w=[(T_ - V if s else Fr(T_, 3), '높이가 $@H$ m 이하인 시간을 구했다.' if s else 'FILL', DR), (Fr(V, 2), '올라가는 동안의 시간만 셌다.', CA), (Fr(T_ * (hi_ - H), 2 * r), '높이가 시간에 비례해 변한다고 보았다.', CC), (Fr(T_, 2) if s else Fr(T_, 4), '한 바퀴의 절반이라고 보았다.' if s else FILL, CC)], sol=r'$t$분 후의 높이는 $@m-@r\cos\dfrac{2\pi}{@{T_}}t$이다. 이 값이 $@H$ 이상이려면 $\cos\dfrac{2\pi}{@{T_}}t\le@c$이고, 이를 만족시키는 각의 범위의 크기는 $@w$이다. 한 바퀴 $2\pi$에 대한 비가 $@{frac}$이므로 $@V$분이다.'.replace('@c', F(Fr(-s, 2))).replace('@w', pi(2 * frac)), key='높이의 조건을 코사인에 대한 부등식으로 바꾼다.', app='각의 범위의 크기와 한 바퀴의 비로 시간을 구한다.')
    a, c = g.choice([1, 2, 3, 4]) * 2, 0; c = a + g.randint(1, 8); T_ = 12; k = g.choice([0, 1, 2, 3]); t0 = g.choice([1, 2, 3, 4, 5, 6]); dt = g.choice([2, 4, 8, 10]); t1 = t0 + dt; cv = {2: Fr(1, 2), 4: Fr(-1, 2), 8: Fr(-1, 2), 10: Fr(1, 2)}[dt]; V = c + a * cv; hi_, lo_ = c + a, c - a
    return O(locals(), v=2, q=r'어느 항구의 물의 깊이는 시각 $t$시에 $y=a\cos\dfrac\pi6(t-b)+c$ (m)로 나타난다고 한다. 어느 날 오전 $@{t0}$시에 깊이가 가장 깊은 $@{hi_}$ m이었고, 가장 얕을 때의 깊이는 $@{lo_}$ m이었다. 이날 $@{t1}$시의 물의 깊이는 몇 m인가? (단, $a>0,\; 0\le b<12$이고 시각은 $24$시간제로 나타낸다.)', val=V, lo=0, w=[(c - a * cv, '코사인의 값의 부호를 반대로 썼다.', SG), (c, '물의 깊이의 평균을 답했다.', DR), (Fr(hi_ + lo_, 2) + 2 * a * cv, '$a$의 값을 깊이의 차로 보았다.', CC), (lo_, '가장 얕을 때의 깊이를 답했다.', DR)], sol=r'최댓값이 $@{hi_}$, 최솟값이 $@{lo_}$이므로 $a=@a,\; c=@c$이고 $b=@{t0}$이다. $@{t1}$시의 깊이는 $@a\cos\dfrac{@{dt}}6\pi@C=@V$ (m)이다.'.replace('@C', co(c, '')), key='최댓값과 최솟값에서 진폭과 평균을 구한다.', app='가장 깊은 시각을 기준으로 몇 시간이 지났는지 센다.')


@tpl(G, E2, V2, 3, '삼각함수의 그래프로 만든 도형의 넓이', sa=True, w=1.2)
def trigregion(g):
    f = g.randrange(3)
    if f == 0:
        a, T_ = g.choice([1, 2, 3, 4, 5]), g.choice([1, 2, 3, 4, 6, 8]); b = Fr(2, T_); B = pi(b); B = 'x' if B == '1' else B + ' x'; V = Fr(T_ * 2 * a, 2); fn = lambda x: a * math.sin(2 * math.pi * x / T_); pl = Plot(-.12 * T_, 1.55 * T_, -1.35 * a, 1.45 * a, 260, 165).cross(); pl.poly([(T_ / 4, a), (3 * T_ / 4, -a), (5 * T_ / 4, a)], 'c2').curve(fn, -.1 * T_, 1.5 * T_).text(T_ / 4, a, 'A', dy=-8).text(5 * T_ / 4, a, 'B', dy=-8).text(3 * T_ / 4, -a, 'C', dy=15); fig = pl.out('사인함수의 그래프에서 이웃한 두 꼭대기 A, B와 그 사이의 가장 낮은 점 C를 이은 삼각형'); A_ = co(a, '', True) if a > 1 else ''; 
        return O(locals(), v=0, fig=fig, q=r'그림과 같이 함수 $y=@{A_}\sin @B$의 그래프에서 함숫값이 최대인 이웃한 두 점을 $\mathrm{A, B}$, 그 사이에서 함숫값이 최소인 점을 $\mathrm C$라 할 때, 삼각형 $\mathrm{ABC}$의 넓이는?', val=V, lo=0, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (Fr(V, 2), '높이를 $@a$로 보았다.', CC), (Fr(2 * a, T_) if T_ != 2 * a else 4 * V, '주기를 거꾸로 구했다.' if T_ != 2 * a else OM, CF)], sol=r'주기는 $@{T_}$이므로 $\overline{\mathrm{AB}}=@{T_}$이다. 점 $\mathrm C$와 직선 $\mathrm{AB}$ 사이의 거리는 최댓값과 최솟값의 차인 $@h$이다. 넓이는 $\dfrac12\times@{T_}\times@h=@V$이다.'.replace('@h', str(2 * a)), key='이웃한 두 꼭대기 사이의 거리는 주기이다.', app='높이는 최댓값에서 최솟값까지의 차이다.')
    if f == 1:
        T_ = g.choice([1, 2, 3, 4, 5, 6]); k = g.choice([1, 2, 3, 4, 5]); B = pi(Fr(1, T_)); V = T_ * 2 * k; c = min(k, 3); fn = lambda x: math.tan(math.pi * x / T_); e = math.atan(k) / math.pi * T_; pl = Plot(-.62 * T_, 1.62 * T_, -1.35 * k, 1.35 * k, 250, 175).cross(); pl.curve(fn, -e * 1.05, e * 1.05).curve(fn, T_ - e * 1.05, T_ + e * 1.05).seg(-.6 * T_, k, 1.6 * T_, k).seg(-.6 * T_, -k, 1.6 * T_, -k); fig = pl.out('탄젠트함수의 그래프의 이웃한 두 부분과 두 직선으로 둘러싸인 부분')
        return O(locals(), v=1, fig=fig, lv=4, q=r'그림과 같이 함수 $y=\tan @B x$의 그래프의 이웃한 두 부분과 두 직선 $y=@k,\; y=-@k$로 둘러싸인 부분의 넓이는?', val=V, lo=1, w=[(T_ * k, '$x$축의 위쪽 부분의 넓이만 구했다.', CA), (4 * T_ * k, '주기를 두 배로 보았다.', CF), (2 * k, '주기를 $1$로 보았다.', CF), (T_ + 2 * k, '가로와 세로의 길이를 더했다.', CF)], sol=r'주기는 $@{T_}$이므로 한 부분을 $x$축의 방향으로 $@{T_}$만큼 옮기면 이웃한 부분과 겹친다. 둘러싸인 부분을 잘라 옮기면 가로의 길이가 $@{T_}$, 세로의 길이가 $@h$인 직사각형이 되므로 넓이는 $@V$이다.'.replace('@h', str(2 * k)), key='평행이동해서 겹치는 두 곡선 사이의 넓이는 직사각형의 넓이로 바꾼다.', app='탄젠트함수 $y=\\tan bx$의 주기는 $\\dfrac{\\pi}{|b|}$이다.')
    L = g.choice([3, 6, 9, 12]); a = g.choice([2, 4, 6, 8]); V = Fr(1, 2) * Fr(2 * L, 3) * Fr(a, 2); B = pi(Fr(1, L)); pl = Plot(-.1 * L, 1.12 * L, -.2 * a, 1.25 * a, 250, 160).cross(); pl.poly([(0, 0), (L / 6, a / 2), (5 * L / 6, a / 2)], 'c2').curve(lambda x: a * math.sin(math.pi * x / L), 0, L).text(L / 6, a / 2, 'A', dx=-9, dy=-4).text(5 * L / 6, a / 2, 'B', dx=9, dy=-4).text(L, 0, L, dy=14); fig = pl.out('사인함수의 그래프와 x축에 평행한 직선이 만나는 두 점 A, B와 원점을 이은 삼각형'); hh = a // 2
    must(close(a * math.sin(math.pi / 6), hh))
    return O(locals(), v=2, fig=fig, q=r'그림과 같이 $0\le x\le@L$에서 함수 $y=@a\sin @B x$의 그래프와 직선 $y=@{hh}$가 만나는 두 점을 $\mathrm{A, B}$라 할 때, 삼각형 $\mathrm{OAB}$의 넓이는? (단, $\mathrm O$는 원점이다.)', val=V, lo=0, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (Fr(L * a, 4), '선분 $\\mathrm{AB}$의 길이를 $@L$로 보았다.', CC), (Fr(2 * L, 3), '선분 $\\mathrm{AB}$의 길이를 답했다.', DR), (Fr(L * a, 8), '선분 $\\mathrm{AB}$의 길이를 $@L$의 절반으로 보았다.', CC)], sol=r'$\sin@B x=\dfrac12$에서 $@B x=\dfrac\pi6$ 또는 $@B x=\dfrac{5}{6}\pi$이므로 두 점의 $x$좌표는 $@p,\; @q$이다. $\overline{\mathrm{AB}}=@M$이므로 넓이는 $\dfrac12\times@M\times@{hh}=@V$이다.'.replace('@p', F(Fr(L, 6))).replace('@q', F(Fr(5 * L, 6))).replace('@M', F(Fr(2 * L, 3))), key='교점의 $x$좌표는 삼각방정식을 풀어 구한다.', app='두 교점은 직선 $x=\\dfrac{@L}2$에 대하여 대칭이다.')


@tpl(G, E2, V2, 4, '삼각함수가 들어 있는 이차방정식과 부등식', sa=True, w=1.2)
def trigquadeq(g):
    f = g.randrange(3)
    if f == 0:
        num_, th = g.choice([(1, Fr(1, 6)), (2, Fr(1, 4)), (3, Fr(1, 3))]); m = g.choice([1, 2, 3]); k2 = 4 * m; co2 = num_ * m; real = g.randrange(2)  # D/4 = (4m) sin² - num*m; x² -2·√(4m)...
        r = g.choice([1, 2, 3]); X = f'x^2-{4 * r}x\\sin\\theta+{num_ * r * r}'; V = (1 - 2 * th) if real else None; al, be = th, 1 - th
        must(all(((2 * r * math.sin(math.pi * i / 500))**2 >= num_ * r * r - 1e-9) == (float(al) - 1e-6 <= i / 500 <= float(be) + 1e-6) for i in range(501)))
        V = be - al if real else 2 * al + be; S2 = {1: '\\dfrac12', 2: '\\dfrac{\\sqrt2}2', 3: '\\dfrac{\\sqrt3}2'}[num_]
        return O(locals(), v=0, tex=pi, q=(r'$0\le\theta\le\pi$일 때, $x$에 대한 이차방정식 $@X=0$이 실근을 갖도록 하는 $\theta$의 값의 범위는 $\alpha\le\theta\le\beta$이다. ' + (r'$\beta-\alpha$의 값은?' if real else r'$2\alpha+\beta$의 값은?')), val=V, lo=0, w=[(al, '$\\alpha$의 값만 답했다.', DR), (be, '$\\beta$의 값만 답했다.', DR), (1, '$\\alpha+\\beta$의 값을 답했다.', DR), (2 * al, '실근을 갖지 않는 범위의 크기를 답했다.', CC), (be - 2 * al, '부호를 반대로 계산했다.', SG)], sol=r'판별식에서 $@M\sin^2\theta-@N\ge0$이므로 $\sin^2\theta\ge@R$이다. $0\le\theta\le\pi$에서 $\sin\theta\ge0$이므로 $\sin\theta\ge@{S2}$이고 $@A\le\theta\le@B$이다. 답은 $@W$이다.'.replace('@M', str(4 * r * r)).replace('@N', str(num_ * r * r)).replace('@R', F(Fr(num_, 4))).replace('@A', pi(al)).replace('@B', pi(be)).replace('@W', pi(V)), key='실근을 가질 조건을 판별식으로 쓰면 삼각부등식이 된다.', app='$\\theta$의 범위에서 사인의 부호를 먼저 확인한다.')
    if f == 1:
        p = nz(g, -5, 5); q = g.randint(-6, 6); h = lambda t: t * t + p * t + q; ts = [-1, 1] + ([Fr(-p, 2)] if abs(p) <= 2 else []); hi_, lo_ = max(h(t) for t in ts), min(h(t) for t in ts); lo_ = Fr(lo_); V = int(hi_) - math.ceil(lo_) + 1; sc = g.choice(['\\sin', '\\cos']); X = f'{sc}^2x{co(p, sc + " x")}{co(q, "")}'
        return O(locals(), v=1, q=r'방정식 $@X=k$가 실근을 갖도록 하는 정수 $k$의 개수는?', val=V, lo=1, w=[(V - 2, '경계의 값을 뺐다.', BD), (abs(int(h(1) - h(-1))) + 1 if len(ts) == 3 else V - 1, '꼭짓점에서의 값을 빠뜨렸다.' if len(ts) == 3 else '경계의 값 하나를 뺐다.', CA), (3, '사인과 코사인의 값 $-1,0,1$만 넣어 셌다.', CC)], sol=r'$@{sc} x=t$라 하면 $-1\le t\le1$이고 $k=@T$이다. 이 범위에서 $t$의 이차함수의 최솟값은 $@{lo_}$, 최댓값은 $@{hi_}$이므로 $@{lo_}\le k\le@{hi_}$이고 정수 $k$는 $@V$개이다.'.replace('@T', P([1, p, q], 't')), key='삼각함수를 한 문자로 놓으면 그 문자의 범위는 $-1$부터 $1$까지이다.', app='꼭짓점이 범위 안에 있는지 확인한다.')
    p = g.choice([1, 2, 3, 4, 5, 6]) * g.choice([1, -1]); q = g.randint(1, 9); h = lambda t: t * t + p * t + q; t0 = Fr(-p, 2) if abs(p) <= 2 else (1 if p < 0 else -1); V = h(t0); X = f'\\cos^2\\theta{co(p, chr(92) + "cos" + chr(92) + "theta")}{co(q, "")}'; must(close(min(h(i / 500 - 1) for i in range(1001)), V, 1e-4))
    return O(locals(), v=2, q=r'모든 실수 $\theta$에 대하여 부등식 $@X\ge a$가 성립하도록 하는 실수 $a$의 최댓값은?', val=V, lo=-99, w=[(h(Fr(-p, 2)) if abs(p) > 2 else h(1 if p < 0 else -1), '코사인의 값의 범위를 생각하지 않고 꼭짓점의 값을 답했다.' if abs(p) > 2 else '범위의 끝에서 최소라고 보았다.', CA), (q, '코사인의 값이 0일 때를 최소로 보았다.', CC), (h(-t0) if t0 else 0, '코사인의 값의 부호를 반대로 넣었다.', SG)], sol=r'$\cos\theta=t$라 하면 $-1\le t\le1$이다. $@T$의 최솟값은 $t=@{t0}$일 때 $@V$이므로 $a\le@V$이다.'.replace('@T', P([1, p, q], 't')), key='왼쪽 식의 최솟값이 $a$보다 작지 않으면 된다.', app='$t$의 범위에서 최솟값을 찾는다.')


def _tri60(mx=40):
    out = []
    for a in range(2, mx):
        for b in range(2, mx):
            for A, c in ((60, a * a + b * b - a * b), (120, a * a + b * b + a * b)):
                r = isqrt(c)
                if r * r == c and a != b: out.append((a, b, r, A))
    return out


T60 = _tri60(26)
HER = [(a, b, c, S_) for a in range(3, 27) for b in range(a, 27) for c in range(b, min(a + b, 30)) for s2 in [(a + b + c)] for q in [s2 * (s2 - 2 * a) * (s2 - 2 * b) * (s2 - 2 * c)] for r in [isqrt(q)] if r * r == q and r % 4 == 0 for S_ in [r // 4] if gcd(gcd(a, b), c) <= 2]


@tpl(G, E2, V3, 3, '원에 내접하는 다각형', sa=True, w=1.1)
def arcratio(g):
    f = g.randrange(2)
    if f == 0:
        R_ = g.choice([2, 3, 4, 5, 6, 8, 10]); arcs, ang = g.choice([((3, 4, 5), (45, 60, 75)), ((1, 2, 3), (30, 60, 90)), ((1, 1, 2), (45, 45, 90)), ((1, 1, 4), (30, 30, 120)), ((2, 3, 7), (30, 45, 105)), ((1, 5, 6), (15, 75, 90)), ((2, 1, 9), (30, 15, 135)), ((1, 3, 8), (15, 45, 120)), ((2, 4, 6), (30, 60, 90))]); ks = [k for k in range(3) if ang[k] in (30, 45, 60, 90, 120, 135)]; k = g.choice(ks); o = list(range(3)); names = ['AB', 'BC', 'CA']; opp = ['C', 'A', 'B']; sn2 = {30: 1, 45: 2, 60: 3, 90: 4, 120: 3, 135: 2}[ang[k]]; V = sn2 * R_ * R_; T = lambda v: R(int(v)); nm = names[k]; vt = opp[k]; an = ang[k]; tot = sum(arcs); st = {1: '\\dfrac12', 2: '\\dfrac{\\sqrt2}2', 3: '\\dfrac{\\sqrt3}2', 4: '1'}[sn2]; p, q, r = arcs
        if gcd(gcd(p, q), r) > 1: p, q, r = p // 2, q // 2, r // 2; tot //= 2
        return O(locals(), v=0, tex=T, q=r'반지름의 길이가 $@{R_}$인 원 위의 세 점 $\mathrm{A, B, C}$가 원의 둘레를 $\overset{\frown}{\mathrm{AB}}:\overset{\frown}{\mathrm{BC}}:\overset{\frown}{\mathrm{CA}}=@p:@q:@r$로 나눌 때, 선분 $\mathrm{@{nm}}$의 길이는?'.replace('@{nm}', nm), val=V, lo=0, w=[(Fr(V, 4), '사인법칙에서 $2R$ 대신 $R$를 썼다.', CF), ((4 - sn2) * R_ * R_ if sn2 not in (4, 2) else 3 * R_ * R_, '사인 대신 코사인을 썼다.' if sn2 not in (4, 2) else '각의 크기를 $60^\\circ$로 보았다.', CF), (R_ * R_ if sn2 != 1 else 2 * R_ * R_, '선분의 길이를 반지름의 길이와 같다고 보았다.' if sn2 != 1 else FILL, CC), (4 * R_ * R_ if sn2 != 4 else 2 * R_ * R_, '지름의 길이를 답했다.' if sn2 != 4 else FILL, DR)], sol=r'호의 길이와 원주각의 크기는 비례하므로 $\angle\mathrm{@{vt}}=180^\circ\times\dfrac{@m}{@{tot}}=@{an}^\circ$이다. 사인법칙에서 $\overline{\mathrm{@{nm}}}=2\times@{R_}\times\sin@{an}^\circ=@L$이다.'.replace('@{nm}', nm).replace('@m', str((p, q, r)[k])).replace('@L', T(V)), key='원주각의 크기는 호의 길이에 비례하고 세 각의 합은 $180^\\circ$이다.', app='구하는 변과 마주 보는 각은 그 변이 자르는 호에 대한 원주각이다.')
    R_ = g.choice([1, 2, 3, 4, 5, 6, 10]); n = g.choice([12, 8, 6]); V, tx = {12: (3 * R_**2, None), 8: (8 * R_**4, 1), 6: (Fr(27, 4) * R_**4, 1)}[n]; an = 360 // n; sq_ = lambda v: R(int(4 * v), Fr(1, 2)) if Fr(4 * v).denominator == 1 else F(v); st = {30: '\\dfrac12', 45: '\\dfrac{\\sqrt2}2', 60: '\\dfrac{\\sqrt3}2'}[an]; nm = {12: '정십이각형', 8: '정팔각형', 6: '정육각형'}[n]
    one = {12: Fr(R_**2, 4)}.get(n); L = F(V) if n == 12 else sq_(V); W = [(2 * V if n == 12 else 4 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (Fr(V, n) if n == 12 else Fr(V, n * n), '삼각형 하나의 넓이만 구했다.', DR), (Fr(V, 2) if n == 12 else Fr(V, 4), '삼각형을 절반만 셌다.', CT_)]
    r = O(locals(), v=1, lv=3, q=r'반지름의 길이가 $@{R_}$인 원에 내접하는 @{nm}의 넓이는?', val=V, lo=0, w=W, sol=r'원의 중심과 꼭짓점을 이으면 합동인 삼각형 $@n$개로 나뉘고, 한 삼각형에서 중심각의 크기는 $@{an}^\circ$이다. 넓이는 $@n\times\dfrac12\times@{R_}^2\times\sin@{an}^\circ=@L$이다.', key='정다각형을 중심에서 합동인 이등변삼각형으로 나눈다.', app='두 변의 길이와 끼인각의 크기로 삼각형의 넓이를 구한다.')
    if n != 12: r['tex'] = sq_
    return r


@tpl(G, E2, V3, 3, '한 변 위의 점이 만드는 두 삼각형', sa=True, w=1.2)
def twotri(g):
    f = g.randrange(3)
    if f == 0:
        c, b = g.sample(range(3, 13), 2); k = g.choice([1, 2, 3, 4]); r1 = c * k; r2 = b * k; d = gcd(b, c); r1, r2 = r1 // d, r2 // d; V = r2
        return O(locals(), v=0, q=r'삼각형 $\mathrm{ABC}$에서 $\overline{\mathrm{AB}}=@c,\; \overline{\mathrm{AC}}=@b$이고 변 $\mathrm{BC}$ 위에 점 $\mathrm D$가 있다. 삼각형 $\mathrm{ABD}$의 외접원의 반지름의 길이가 $@{r1}$일 때, 삼각형 $\mathrm{ADC}$의 외접원의 반지름의 길이는? (단, 점 $\mathrm D$는 꼭짓점이 아니다.)', val=V, lo=0, w=[(Fr(r1 * c, b), '두 변의 길이의 비를 거꾸로 썼다.', CF), (r1, '두 외접원의 크기가 같다고 보았다.', CC), (r1 + b - c if r1 + b - c > 0 else r1 + c, '비가 아니라 차가 같다고 보았다.', CC)], sol=r'$\angle\mathrm{ADB}+\angle\mathrm{ADC}=180^\circ$이므로 두 각의 사인의 값이 같다. 사인법칙에서 두 외접원의 반지름의 길이의 비는 $\overline{\mathrm{AB}}:\overline{\mathrm{AC}}=@c:@b$이므로 구하는 길이는 $@{r1}\times\dfrac{@b}{@c}=@V$이다.', key='$\\sin(180^\\circ-\\theta)=\\sin\\theta$이므로 두 삼각형에서 같은 사인의 값이 나온다.', app='사인법칙을 두 삼각형에 각각 쓰고 비를 만든다.')
    if f == 1:
        for _ in range(60):
            c, a, b = g.randint(4, 14), g.randint(5, 16), g.randint(4, 14)
            if not (abs(b - c) < a < b + c): continue
            m = g.randint(1, a - 1); cB = Fr(c * c + a * a - b * b, 2 * c * a); x2 = c * c + m * m - 2 * c * m * cB
            if x2.denominator == 1 and x2 > 0 and isqrt(int(x2))**2 == x2 and 2 * m != a and cB: break
        else: raise Reject
        V = isqrt(int(x2)); n = a - m; must(close(Fr(c * c * n + b * b * m, a) - m * n, x2))
        return O(locals(), v=1, lv=4, q=r'$\overline{\mathrm{AB}}=@c,\; \overline{\mathrm{BC}}=@a,\; \overline{\mathrm{CA}}=@b$인 삼각형 $\mathrm{ABC}$에서 변 $\mathrm{BC}$ 위의 점 $\mathrm D$에 대하여 $\overline{\mathrm{BD}}=@m$일 때, 선분 $\mathrm{AD}$의 길이는?', val=V, lo=1, w=[(int(x2), '제곱근을 구하지 않았다.', OM), (n, '선분 $\\mathrm{CD}$의 길이를 답했다.', DR), (Fr(b + c, 2), '두 변의 길이의 평균으로 보았다.', CC)], sol=r'삼각형 $\mathrm{ABC}$에서 $\cos B=\dfrac{@c^2+@a^2-@b^2}{2\times@c\times@a}=@{cB}$이다. 삼각형 $\mathrm{ABD}$에서 $\overline{\mathrm{AD}}^2=@c^2+@m^2-2\times@c\times@m\times@Q=@{x2}$이므로 $\overline{\mathrm{AD}}=@V$이다.'.replace('@Q', f'({F(cB)})' if cB < 0 else F(cB)), key='두 삼각형이 함께 가진 각의 코사인을 먼저 구한다.', app='세 변의 길이를 아는 삼각형에서 시작한다.')
    c, b = g.sample(range(3, 13), 2); m, n = g.sample(range(1, 7), 2); V = Fr(m * b, n * c)
    if gcd(m, n) > 1 or V == 1: raise Reject
    return O(locals(), v=2, lv=4, q=r'삼각형 $\mathrm{ABC}$에서 $\overline{\mathrm{AB}}=@c,\; \overline{\mathrm{AC}}=@b$이고, 변 $\mathrm{BC}$를 $@m:@n$으로 내분하는 점을 $\mathrm D$라 하자. $\angle\mathrm{BAD}=\alpha,\; \angle\mathrm{CAD}=\beta$라 할 때, $\dfrac{\sin\alpha}{\sin\beta}$의 값은?', val=V, lo=0, w=[(Fr(m * c, n * b), '두 변의 길이의 비를 거꾸로 곱했다.', CF), (Fr(m, n), '선분의 길이의 비를 그대로 답했다.', CC), (1 / V, '구하는 비의 분모와 분자를 바꾸었다.', DR), (Fr(b, c), '점 $\\mathrm D$가 나누는 비를 쓰지 않았다.', MS)], sol=r'$\angle\mathrm{ADB}$와 $\angle\mathrm{ADC}$의 사인의 값을 $s$라 하면 사인법칙에서 $\sin\alpha=\dfrac{\overline{\mathrm{BD}}}{@c}s,\; \sin\beta=\dfrac{\overline{\mathrm{CD}}}{@b}s$이다. 따라서 비는 $\dfrac{@m}{@n}\times\dfrac{@b}{@c}=@V$이다.', key='두 삼각형에 사인법칙을 쓰고 같은 사인의 값을 약분한다.', app='두 삼각형의 넓이의 비가 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{CD}}$임을 써도 된다.')


@tpl(G, E2, V3, 3, '삼각형의 내접원과 외접원', sa=True, w=1.2)
def incircle(g):
    f = g.randrange(3)
    if f == 2:
        R_, k, r = g.randint(3, 12), g.choice([2, Fr(9, 4), Fr(5, 2), Fr(7, 3), Fr(12, 5), Fr(20, 9)]), g.randint(1, 5); V = Fr(R_) * k * r
        if 2 * r > R_ or V.denominator > 1: raise Reject
        return O(locals(), v=2, lv=4, q=r'외접원의 반지름의 길이가 $@{R_}$, 내접원의 반지름의 길이가 $@r$인 삼각형 $\mathrm{ABC}$에서 $\sin A+\sin B+\sin C=@k$일 때, 삼각형 $\mathrm{ABC}$의 넓이는?', val=V, lo=1, w=[(2 * V, '내접원으로 넓이를 구할 때 $\\dfrac12$을 곱하지 않았다.', OM), (V / 2, '사인법칙에서 $2R$ 대신 $R$를 썼다.', CF), (2 * R_ * k, '둘레의 길이를 답했다.', DR)], sol=r'사인법칙에서 세 변의 길이의 합은 $2\times@{R_}\times@k=@L$이다. 넓이는 $\dfrac12\times@r\times@L=@V$이다.'.replace('@L', F(2 * R_ * k)), key='사인의 값의 합에서 둘레의 길이를 구한다.', app='삼각형의 넓이는 $\\dfrac12\\times$(내접원의 반지름)$\\times$(둘레)이다.')
    a, b, c, S_ = g.choice(HER); p = Fr(a + b + c, 2); ri, Ro = Fr(S_) / p, Fr(a * b * c, 4 * S_); L = [a, b, c]; g.shuffle(L); x, y, z = L; cC = Fr(x * x + y * y - z * z, 2 * x * y)
    V = ri if f == 0 else Ro
    if V.denominator > 8 or a * a + b * b == c * c: raise Reject
    if cC.numerator**2 >= cC.denominator**2: raise Reject
    sC = Fr(2 * S_, x * y); must(cC * cC + sC * sC == 1); nm = '내접원' if f == 0 else '외접원'
    return O(locals(), v=f, q=r'세 변의 길이가 $@x,\; @y,\; @z$인 삼각형의 @{nm}의 반지름의 길이는?', val=V, lo=0, w=([(ri / 2, '둘레의 길이의 절반으로 나누지 않고 둘레의 길이로 나누었다.', OM), (Ro, '외접원의 반지름의 길이를 구했다.', DR), (S_, '삼각형의 넓이를 답했다.', DR), (2 * ri, '내접원의 지름의 길이를 답했다.', DR)] if f == 0 else [(2 * Ro, '사인법칙에서 $2R$를 $R$로 보았다.', CF), (ri, '내접원의 반지름의 길이를 구했다.', DR), (S_, '삼각형의 넓이를 답했다.', DR), (Ro / 2, '$2$로 한 번 더 나누었다.', OM)]), sol=r'길이가 $@x,\; @y$인 두 변의 끼인각을 $\theta$라 하면 코사인법칙에서 $\cos\theta=@{cC}$이고 $\sin\theta=@{sC}$이다. ' + (r'넓이는 $\dfrac12\times@x\times@y\times@{sC}=@{S_}$이다. 내접원의 반지름의 길이를 $r$라 하면 $\dfrac12r\times@T=@{S_}$이므로 $r=@V$이다.'.replace('@T', str(a + b + c)) if f == 0 else r'사인법칙에서 $2R=\dfrac{@z}{\sin\theta}=@D$이므로 $R=@V$이다.'.replace('@D', F(2 * Ro))), key='세 변의 길이를 알면 코사인법칙으로 각을 구할 수 있다.', app='내접원은 넓이로, 외접원은 사인법칙으로 구한다.')


def _sqf(n):
    k = 2
    while k * k <= n:
        while n % (k * k) == 0: n //= k * k
        k += 1
    return n


ASD = [[(sx, cx, h, b, c) for sx, cx, h in ((3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13)) for b in range(3, 21) for c in range(3, 21) if b != c and b * c * sx % (2 * h) == 0 and 2 * b * c * cx % h == 0 and _sqf(b * b + c * c - sg * 2 * b * c * cx // h) < 100] for sg in (1, -1)]


@tpl(G, E2, V3, 3, '삼각형의 넓이로 변의 길이 구하기', sa=True)
def areaside(g):
    ob = g.randrange(2); sx, cx, h, b, c = g.choice(ASD[ob]); s, k = Fr(sx, h), Fr(cx, h) * (-1 if ob else 1); S_ = Fr(b * c, 2) * s; a2 = b * b + c * c - 2 * b * c * k; o2 = b * b + c * c + 2 * b * c * k
    if a2.denominator > 1 or S_.denominator > 1 or b == c: raise Reject
    A = R(int(a2)); T = lambda v: R(int(v)) if Fr(v).denominator == 1 else F(v)
    if '\\sqrt' in A and int(A.split('\\sqrt{')[1][:-1]) > 99: raise Reject
    wd = '둔각' if ob else '예각'
    return O(locals(), v=ob, lv=3 + ob, tex=T, q=r'$\overline{\mathrm{AB}}=@c,\; \overline{\mathrm{AC}}=@b$이고 넓이가 $@{S_}$인 삼각형 $\mathrm{ABC}$에서 $\angle\mathrm A$가 @{wd}일 때, 선분 $\mathrm{BC}$의 길이는?', val=a2, lo=0, w=[(o2, '코사인의 부호를 반대로 정했다.', SG), (b * b + c * c, '$\\angle\\mathrm A$를 직각으로 보았다.', CC), (b * b + c * c - b * c, '$\\angle\\mathrm A$를 $60^\\circ$로 보았다.', CC)], sol=r'$\dfrac12\times@c\times@b\times\sin A=@{S_}$에서 $\sin A=@s$이다. $\angle\mathrm A$가 @{wd}이므로 $\cos A=@k$이고, $\overline{\mathrm{BC}}^2=@c^2+@b^2-2\times@c\times@b\times@K=@{a2}$이다. 따라서 $\overline{\mathrm{BC}}=@A$이다.'.replace('@K', f'({F(k)})' if k < 0 else F(k)), key='넓이에서 사인의 값을, 각의 종류에서 코사인의 부호를 정한다.', app='사인의 값만으로는 각이 하나로 정해지지 않는다.')


@tpl(G, E2, V3, 4, '원뿔의 옆면을 지나는 가장 짧은 길', sa=True)
def conepath(g):
    f = g.randrange(2); an, fr = g.choice([(60, 6), (90, 4), (120, 3)]); r = g.choice([1, 2, 3, 4, 5]); l = r * fr; c = {60: Fr(1, 2), 90: 0, 120: Fr(-1, 2)}[an]; T = lambda v: R(int(v))
    if f == 0:
        V = Fr(2 * l * l) - 2 * l * l * c; W = [((2 * r)**2 if (2 * r)**2 != V else 9 * r * r, '밑면의 지름의 길이를 구했다.' if (2 * r)**2 != V else FILL, CC), (4 * l * l, '모선의 길이의 두 배로 보았다.', CC), (l * l if an != 60 else 3 * l * l, '모선의 길이를 답했다.' if an != 60 else '중심각의 크기를 $120^\\circ$로 보았다.', DR), (2 * l * l if an != 90 else 3 * l * l, '중심각의 크기를 $90^\\circ$로 보았다.' if an != 90 else '중심각의 크기를 $120^\\circ$로 보았다.', OM)]
        q = r'밑면의 반지름의 길이가 $@r$이고 모선의 길이가 $@l$인 원뿔이 있다. 밑면의 둘레 위의 한 점 $\mathrm A$에서 출발하여 옆면을 따라 한 바퀴 돌아 다시 점 $\mathrm A$로 돌아오는 가장 짧은 거리는?'; last = r'이등변삼각형의 밑변의 길이는 $\sqrt{@l^2+@l^2-2\times@l\times@l\times\cos@{an}^\circ}=@Z$이다.'
        return O(locals(), v=0, tex=T, q=q, val=V, lo=0, w=W, sol=r'옆면을 펼친 부채꼴의 중심각의 크기는 $360^\circ\times\dfrac{@r}{@l}=@{an}^\circ$이다. 가장 짧은 길은 전개도에서 선분이 되므로 ' + last.replace('@Z', T(V)), key='옆면을 펼친 부채꼴에서 두 점을 이은 선분이 가장 짧은 길이다.', app='중심각의 크기는 (밑면의 반지름)$\\div$(모선의 길이)에 비례한다.')
    p = g.choice([x for x in range(1, l) if x != l]); V = Fr(l * l + p * p) - 2 * l * p * c
    s = T(V)
    if '\\sqrt' in s and int(s.split('\\sqrt{')[1][:-1]) > 99: raise Reject
    return O(locals(), v=1, tex=T, q=r'꼭짓점이 $\mathrm O$이고 밑면의 반지름의 길이가 $@r$, 모선의 길이가 $@l$인 원뿔이 있다. 밑면의 둘레 위의 한 점 $\mathrm A$에 대하여 모선 $\mathrm{OA}$ 위에 $\overline{\mathrm{OP}}=@p$인 점 $\mathrm P$가 있다. 점 $\mathrm A$에서 출발하여 옆면을 따라 한 바퀴 돌아 점 $\mathrm P$에 이르는 가장 짧은 거리는?', val=V, lo=0, w=[(l * l + p * p + 2 * l * p * c if c else (l + p)**2, '코사인의 부호를 반대로 썼다.' if c else '두 길이를 더했다.', SG), ((l - p)**2, '모선을 따라 곧바로 간 거리를 구했다.', DR), (l * l + p * p if c else l * l + p * p - l * p, '중심각의 크기를 $90^\\circ$로 보았다.' if c else '중심각의 크기를 $60^\\circ$로 보았다.', OM)], sol=r'옆면을 펼친 부채꼴의 중심각의 크기는 $360^\circ\times\dfrac{@r}{@l}=@{an}^\circ$이다. 전개도에서 두 점을 이은 선분의 길이는 $\sqrt{@l^2+@p^2-2\times@l\times@p\times\cos@{an}^\circ}=@s$이다.', key='옆면을 펼치면 점 $\\mathrm A$는 부채꼴의 두 끝에 한 번씩 나타난다.', app='한 바퀴 돌아야 하므로 부채꼴의 중심각 전체를 끼인각으로 쓴다.')


# ── 수열 ─────────────────────────────────────────
@tpl(G, E3, W1, 3, '두 수 사이에 수를 넣어 만든 수열', sa=True, w=1.2)
def insertseq(g):
    f = g.randrange(3)
    if f == 0:
        n = g.randint(3, 15); a = g.randint(-10, 20); d = nz(g, -4, 6); b = a + (n + 1) * d; ask = g.randrange(2); V = Fr(n * (a + b), 2) if ask else d
        if ask == 0: q, W, s = r'이 등차수열의 공차는?', [(Fr(b - a, n), '간격의 수를 넣은 수의 개수와 같다고 보았다.', BD), (Fr(b - a, n + 2), '간격의 수를 항의 개수와 같다고 보았다.', BD), (-d, '빼는 순서를 바꾸었다.', SG), (b - a, '공차의 $@m$배를 답했다.', DR)], r'$@b$은 제$@l$항이므로 $@b=@a+@m d$이다. 따라서 공차는 $@V$이다.'
        else: q, W, s = r'넣은 $@n$개의 수의 합은?', [(Fr((n + 2) * (a + b), 2), '양 끝의 두 수까지 더했다.', DR), (Fr((n + 1) * (a + b), 2), '항의 개수를 하나 많게 셌다.', BD), (n * (a + b), '$2$로 나누지 않았다.', OM)], r'넣은 $@n$개의 수도 등차수열을 이루고, 첫 번째 수와 마지막 수의 합은 $@a+@!b=@{ab}$이다. 합은 $\dfrac{@n\times@!{ab}}2=@V$이다.'
        m, l, ab = n + 1, n + 2, a + b
        if ab == 0 and ask: raise Reject
        return O(locals(), v=ask, lv=2 + ask, q=r'두 수 $@a$과 $@b$ 사이에 $@n$개의 수를 넣어 만든 수열이 이 순서대로 등차수열을 이룬다. ' + q, val=V, lo=-999, w=W, sol=s, key='$n$개의 수를 넣으면 간격은 $n+1$개이다.', app='항의 개수와 간격의 개수를 구별한다.')
    if f == 1:
        r = g.choice([2, 3]); n = g.choice([3, 4, 5]) if r == 2 else 3; a = g.choice([1, 2, 3, 4, 5]); b = a * r**(n + 1); V = sum(a * r**i for i in range(1, n + 1)); c = V + a + b
        return O(locals(), v=2, q=r'두 수 $@a$와 $@b$ 사이에 $@n$개의 양수를 넣어 만든 수열이 이 순서대로 등비수열을 이룰 때, 넣은 $@n$개의 수의 합은?', val=V, lo=1, w=[(c, '양 끝의 두 수까지 더했다.', DR), (Fr(n * (a + b), 2), '등차수열의 합으로 계산했다.', CF), (V + b, '마지막 수 $@b$까지 더했다.', BD), (V + a, '첫 번째 수 $@a$까지 더했다.', BD)], sol=r'공비를 $r$라 하면 $@b=@a r^{@m}$이므로 $r^{@m}=@R$이고 $r>0$이므로 $r=@r$이다. 넣은 수는 $@L$이고 합은 $@V$이다.'.replace('@m', str(n + 1)).replace('@R', str(r**(n + 1))).replace('@L', ', '.join(str(a * r**i) for i in range(1, n + 1))), key='$n$개의 수를 넣으면 공비를 $n+1$번 곱한다.', app='넣은 수가 양수라는 조건으로 공비의 부호를 정한다.')
    n = g.choice([3, 4, 5, 6, 7, 8]); b_ = g.choice([2, 3]); p, q_ = g.sample(range(0, 6), 2); e = Fr(n * (p + q_), 2)
    if e.denominator > 1 or p > q_: raise Reject
    a, b = b_**p, b_**q_; V = int(e)
    return O(locals(), v=3, lv=4, q=r'두 수 $@a$와 $@b$ 사이에 $@n$개의 양수를 넣어 만든 수열이 이 순서대로 등비수열을 이룬다. 넣은 $@n$개의 수를 모두 곱한 값이 $@{b_}^k$일 때, 자연수 $k$의 값은?', val=V, lo=0, w=[(Fr((n + 2) * (p + q_), 2), '양 끝의 두 수까지 곱했다.', DR), (n * (p + q_), '짝을 지은 곱을 두 번 셌다.', OM), (p + q_, '두 수의 곱의 지수를 답했다.', DR), (Fr((n + 1) * (p + q_), 2), '항의 개수를 하나 많게 셌다.', BD)], sol=r'양 끝에서 같은 거리에 있는 두 수의 곱은 언제나 $@a\times@b=@{b_}^{@s}$이다. 넣은 수를 모두 곱한 값을 $P$라 하면 $P^2=(@{b_}^{@s})^{@n}$이므로 $P=@{b_}^{@V}$이다.'.replace('@s', str(p + q_)), key='등비수열에서 양 끝에서 같은 거리에 있는 두 항의 곱은 일정하다.', app='곱한 값을 제곱해 짝을 지으면 개수가 홀수여도 계산할 수 있다.')


@tpl(G, E3, W1, 3, '등차수열의 합에 대한 조건', sa=True, w=1.2)
def arisumcond(g):
    f = g.randrange(3)
    if f == 0:
        m, n = sorted(g.sample(range(3, 16), 2)); s = m + n; d = -g.choice([1, 2, 4, 6]); a1 = Fr(-(s - 1) * d, 2)
        if a1.denominator > 1 or n - m < 2: raise Reject
        S_ = lambda k: k * a1 + Fr(k * (k - 1) * d, 2); must(S_(m) == S_(n) and S_(s) == 0); ask = g.randrange(2)
        if ask == 0: V = s; q, W, sol = r'$S_k=0$을 만족시키는 자연수 $k$의 값은?', [(n - m, '두 수의 차를 답했다.', CF), (s - 1, '항의 개수를 하나 적게 셌다.', BD), (s + 1, '항의 개수를 하나 많게 셌다.', BD), (Fr(s, 2), '합이 최대이거나 최소인 자리를 답했다.', DR)], r'$S_n=An^2+Bn$ 꼴이므로 $S_@m=S_{@n}$이면 축은 $n=@h$이다. $S_0=0$과 대칭인 자리가 $n=@s$이므로 $k=@s$이다.'
        else:
            if s % 2: raise Reject
            V = s // 2; q, W, sol = r'$S_k$가 최대가 되는 자연수 $k$의 값은? (단, $a_1>0$)', [(s, '$S_k=0$이 되는 $k$의 값을 답했다.', DR), (n - m, '두 수의 차를 답했다.', CF), (V + 1, '항의 개수를 하나 많게 셌다.', BD), (m, '주어진 자리를 답했다.', CC)], r'$S_n=An^2+Bn$ 꼴이고 $a_1>0$인데 $S_@m=S_{@n}$이므로 공차는 음수이다. 이차함수의 그래프의 축이 $n=@h$이므로 $S_n$은 $n=@h$일 때 최대이다.'
        h = Fr(s, 2)
        return O(locals(), v=ask, q=r'공차가 0이 아닌 등차수열 $\{a_n\}$의 첫째항부터 제$n$항까지의 합을 $S_n$이라 하자. $S_{@m}=S_{@n}$일 때, ' + q, val=V, lo=1, w=W, sol=sol.replace('S_@m', 'S_{@m}'), key='등차수열의 합은 상수항이 없는 $n$에 대한 이차식이다.', app='이차함수의 그래프의 대칭으로 자리를 찾는다.')
    if f == 1:
        k = g.choice([3, 4, 5]); n = g.randint(2 * k + 1, 24); L = g.choice([x for x in range(8, 60, 2)]); p = g.randint(k, k * L // 2 - 1); q = k * L - p; S_ = n * L // 2; V = n; d = Fr(q - p, k * (n - k))
        if q <= p: raise Reject
        return O(locals(), v=2, lv=4, q=r'항의 개수가 $n$인 등차수열이 있다. 처음 $@k$개의 항의 합이 $@p$, 마지막 $@k$개의 항의 합이 $@q$이고 모든 항의 합이 $@{S_}$일 때, $n$의 값은?', val=V, lo=1, w=[(2 * n, '모든 항의 합을 구할 때 $2$로 나누지 않았다.', OM), (Fr(S_ * k, p + q), '짝의 수를 항의 개수로 보았다.', CC), (Fr(S_, L) , '짝의 수를 답했다.', DR), (n + k, FILL, OM)], sol=r'처음 $@k$개와 마지막 $@k$개를 짝지으면 $@k(a_1+a_n)=@p+@q=@{pq}$이므로 $a_1+a_n=@L$이다. $\dfrac{n\times@L}2=@{S_}$에서 $n=@V$이다.'.replace('@{pq}', str(p + q)), key='양 끝에서 같은 거리에 있는 두 항의 합은 $a_1+a_n$으로 일정하다.', app='공차를 구하지 않고 짝의 합만으로 푼다.')
    m = g.randint(2, 12); M_ = nz(g, 2, 30); odd, even = (m + 1) * M_, m * M_; N = 2 * m + 1; V = N if g.random() < .5 else M_; w1 = V == N
    if N == M_: raise Reject
    return O(locals(), v=3, q=r'항의 개수가 홀수인 등차수열에서 홀수 번째 항의 합이 $@{odd}$, 짝수 번째 항의 합이 $@{even}$일 때, 이 수열의 ' + ('항의 개수는?' if w1 else '한가운데 항은?'), val=V, lo=1, w=[(m if w1 else N, '짝수 번째 항의 개수를 답했다.' if w1 else '항의 개수를 답했다.', DR), (2 * m if w1 else 2 * M_, '항의 개수를 하나 적게 셌다.' if w1 else '두 합의 차를 두 배 했다.', BD), (m + 1 if w1 else odd + even, '홀수 번째 항의 개수를 답했다.' if w1 else '모든 항의 합을 답했다.', DR), (M_ if w1 else m, '한가운데 항을 답했다.' if w1 else '짝수 번째 항의 개수를 답했다.', DR)], sol=r'항의 개수를 $2m+1$, 한가운데 항을 $c$라 하면 홀수 번째 항은 $m+1$개, 짝수 번째 항은 $m$개이고 두 합은 $(m+1)c=@{odd},\; mc=@{even}$이다. 두 식을 빼면 $c=@{M_}$이고 $m=@m$이므로 답은 $@V$이다.', key='홀수 개의 항이면 합은 (항의 개수)$\\times$(한가운데 항)이다.', app='홀수 번째 항만 모아도 한가운데 항은 그대로이다.')


@tpl(G, E3, W1, 4, '등비수열의 곱과 역수의 합', sa=True, w=1.2)
def geomcond(g):
    f = g.randrange(3)
    if f == 0:
        r = g.choice([2, 3]); n = g.choice([3, 4, 5, 6]); a = g.choice([1, 2, 3]); L = a * r**(n - 1); S_ = a * (r**n - 1) // (r - 1); T_ = Fr(S_, a * L); V = a * L
        return O(locals(), v=0, q=r'첫째항이 $a$, 끝항이 $l$이고 모든 항이 양수인 등비수열의 모든 항의 합이 $@{S_}$, 모든 항의 역수의 합이 $@{T_}$일 때, $al$의 값은?', val=V, lo=1, w=[(Fr(S_) * T_, '합과 역수의 합을 곱했다.', CF), (V * V, '제곱근을 구하지 않은 값으로 보았다.', OM), (S_, '모든 항의 합을 답했다.', DR), (T_, '역수의 합을 답했다.', DR)], sol=r'항의 개수를 $n$이라 하자. 역수의 합 $\dfrac1a+\cdots+\dfrac1l$을 $al$배 하면 $\dfrac{al}{a_k}=a_{n+1-k}$이므로 처음 수열의 합이 된다. $al\times@{T_}=@{S_}$에서 $al=@V$이다.', key='등비수열에서 $a_ka_{n+1-k}=a_1a_n$으로 일정하다.', app='역수에 $a_1a_n$을 곱하면 순서만 바뀐 같은 수열이 된다.')
    if f == 1:
        b = g.choice([2, 3, 5]); p, d = g.randint(-6, 6), nz(g, -3, 3); n = g.randint(4, 9); e = n * p + d * n * (n - 1) // 2; m = g.randint(2, n - 1); V = e; a1, r = Fr(b)**p, Fr(b)**d
        if e <= 0 or abs(p) > 6 or p == 0: raise Reject
        return O(locals(), v=1, lv=3, q=r'첫째항이 $@{a1}$이고 공비가 $@r$인 등비수열 $\{a_n\}$에 대하여 $a_1\times a_2\times a_3\times\cdots\times a_{@n}=@b^k$일 때, 정수 $k$의 값은?', val=V, lo=1, w=[(p + d * (n - 1), '마지막 항의 지수를 답했다.', DR), (n * p + d * n * (n + 1) // 2, '공비를 곱한 횟수를 하나 많게 셌다.', BD), (n * (p + d), '모든 항을 둘째항과 같다고 보았다.', CC), (d * n * (n - 1) // 2, '첫째항의 지수를 더하지 않았다.', MS)], sol=r'$a_n=@b^{@E}$이므로 지수는 첫째항이 $@p$, 공차가 $@d$인 등차수열이다. 지수의 합은 $\dfrac{@n\{2\times@!p+@m\times@!d\}}2=@V$이다.'.replace('@m', str(n - 1)).replace('@E', P([d, p - d], 'n')), key='등비수열의 곱은 지수의 합으로 바꾼다.', app='지수는 등차수열을 이룬다.')
    r = g.choice([2, 3, 4, 5]); t = g.choice([1, 2, 3, 4]); u = g.choice([(1, 3), (2, 4), (1, 4), (2, 3)]); i, j = u; a = g.choice([1, 2, 3]); x = a * r**(i - 1) + a * r**(j - 1); s = g.choice([2, 3, 4]); y = x * r**s; k = g.choice([1, 2]); V = r if r > 2 or True else 0; m = s; V = a * r**(k + 1)
    return O(locals(), v=2, lv=3, q=r'모든 항이 양수인 등비수열 $\{a_n\}$이 $a_@i+a_@j=@x,\; a_{@p}+a_{@w}=@y$를 만족시킬 때, $a_{@c}$의 값은?'.replace('@p', str(i + s)).replace('@w', str(j + s)).replace('@c', str(k + 2)), val=V, lo=0, w=[(r, '공비를 답했다.', DR), (V * r, '공비를 한 번 더 곱했다.', BD), (Fr(V, r), '공비를 한 번 덜 곱했다.', BD), (Fr(y, x), '두 식의 비를 답했다.', DR)], sol=r'공비를 $r$라 하면 두 번째 식은 첫 번째 식의 $r^{@s}$배이므로 $r^{@s}=@R$이고 $r=@r$이다. $a_@i+a_@j=@x$에 넣으면 $a_1=@a$이다. 따라서 $a_{@c}=@V$이다.'.replace('@R', str(r**s)).replace('@c', str(k + 2)), key='두 식을 나누면 공비만 남는다.', app='첨자의 차가 같은지 먼저 확인한다.')


@tpl(G, E3, W2, 3, '합의 조건에서 수열을 찾거나 값을 세기', sa=True, w=1.3)
def countval(g):
    f = g.randrange(4)
    if f == 0:
        n = g.randint(10, 30); vals = g.choice([(0, 1, 2), (-1, 0, 1), (-1, 0, 2), (0, 1, 3), (-1, 1, 2), (0, 2, 3)]); nzv = [v for v in vals if v]; 
        if 0 not in vals: raise Reject
        a, b = nzv; p, q = g.randint(1, n // 2), g.randint(1, n // 2); S1, S2, V = a * p + b * q, a * a * p + b * b * q, None
        if p + q > n or p == q: raise Reject
        ask = g.randrange(2); V = a**3 * p + b**3 * q if ask else n - p - q; vs = ', '.join(map(str, vals)); K = lambda e: '\\displaystyle\\sum_{k=1}^{%d}a_k%s' % (n, e)
        if not ask and V == 0: raise Reject
        return O(locals(), v=ask, q=r'모든 항이 $@{vs}$ 중 하나인 수열 $\{a_n\}$에 대하여 $@A=@{S1},\; @B=@{S2}$일 때, '.replace('@A', K('')).replace('@B', K('^2')) + (r'$@C$의 값은?'.replace('@C', K('^3')) if ask else r'$a_1$부터 $a_{@n}$까지의 항 중에서 값이 $0$인 항의 개수는?'), val=V, lo=-99, w=([(S1 * S2, '두 합을 곱했다.', CF), (p + q, '값이 $0$이 아닌 항의 개수를 답했다.', DR), (a**3 * q + b**3 * p, '두 값의 개수를 바꾸어 썼다.', CC), (S1 + S2, '두 합을 더했다.', CF)] if ask else [(p + q, '값이 $0$이 아닌 항의 개수를 답했다.', DR), (p, '값이 $@a$인 항의 개수를 답했다.', DR), (q, '값이 $@b$인 항의 개수를 답했다.', DR), (n - S2 if n > S2 else n - S1, '합을 항의 개수로 보았다.', CC)]), sol=r'값이 $@a$인 항이 $p$개, 값이 $@b$인 항이 $q$개라 하면 $@M=@{S1},\; @N=@{S2}$이다. 연립하면 $p=@p,\; q=@q$이므로 '.replace('@M', co(a, 'p', True) + co(b, 'q')).replace('@N', co(a * a, 'p', True) + co(b * b, 'q')) + (r'답은 $@!a^3\times@p+@b^3\times@q=@V$이다.' if ask else r'값이 $0$인 항은 $@n-@p-@q=@V$(개)이다.'), key='각 값이 나오는 횟수를 미지수로 놓는다.', app='값이 $0$인 항은 합에 영향을 주지 않는다.')
    if f == 1:
        a, b, n = g.choice([1, 2, 3, 4]), g.randint(-3, 6), g.choice([5, 6, 8, 10]); Sg = lambda m: a * m * m + b * m  # Σ k a_k?  Σ_{k=1}^n k a_k = p n(n+1)(...)... 여기서는 Σ a_k/k 꼴
        m = g.randint(4, 12); V = m * (Sg(m) - Sg(m - 1)); X = P([a, b, 0], 'n')
        if V <= 0: raise Reject
        return O(locals(), v=2, q=r'수열 $\{a_n\}$이 모든 자연수 $n$에 대하여 $\displaystyle\sum_{k=1}^n\dfrac{a_k}k=@X$을 만족시킬 때, $a_{@m}$의 값은?', val=V, lo=-999, w=[(Sg(m) - Sg(m - 1), '$\\dfrac{a_n}n$의 값을 답했다.', DR), (Sg(m), '합의 식에 $n=@m$을 넣기만 했다.', DR), (m * Sg(m), '합의 식을 일반항으로 보았다.', CC), (m * (Sg(m + 1) - Sg(m)), '빼는 합의 자리를 하나 밀려 썼다.', BD)], sol=r'$\dfrac{a_{@m}}{@m}$은 $n=@m$일 때의 합에서 $n=@l$일 때의 합을 뺀 값이므로 $@A-@!B=@C$이다. 따라서 $a_{@m}=@m\times@!C=@V$이다.'.replace('@A', str(Sg(m))).replace('@!B', f'({Sg(m - 1)})' if Sg(m - 1) < 0 else str(Sg(m - 1))).replace('@l', str(m - 1)).replace('@C', str(Sg(m) - Sg(m - 1))).replace('@!C', str(Sg(m) - Sg(m - 1))), key='합에서 하나 앞의 합을 빼면 더한 항만 남는다.', app='남은 항이 $a_n$ 자체인지 $\\dfrac{a_n}n$인지 확인한다.')
    if f == 2:
        n = g.choice([5, 6, 8, 9, 10, 12]); A, B = g.randint(5, 60), g.randint(5, 60); p = g.choice([1, 2, 3]); d_ = g.choice([1, 2]); V = B + 2 * p * A + n * p * p if d_ == 1 else 4 * B - 4 * p * A + n * p * p; X = f'(a_k+{p})^2' if d_ == 1 else f'(2a_k-{p})^2'; Y = f'a_k(a_k+{2 * p})'; C = B + 2 * p * A; V = C + n * p * p
        q0 = r'수열 $\{a_n\}$에 대하여 $\displaystyle\sum_{k=1}^{@n}@Y=@C$일 때, $\displaystyle\sum_{k=1}^{@n}(a_k+@p)^2$의 값은?'
        return O(locals(), v=3, lv=2, q=q0, val=V, lo=1, w=[(C + p * p, '상수의 합에서 항의 개수를 곱하지 않았다.', OM), (C, '상수항을 더하지 않았다.', MS), (C + n * p, '상수를 제곱하지 않았다.', OM), (C + n * p * p * 2, '상수항을 두 번 더했다.', OM)], sol=r'$(a_k+@p)^2=a_k(a_k+@{tp})+@{pp}$이므로 구하는 값은 $@C+@n\times@{pp}=@V$이다.'.replace('@{tp}', str(2 * p)).replace('@{pp}', str(p * p)), key='구하는 식을 주어진 식이 보이도록 고친다.', app='상수를 $n$번 더하면 $n$배가 된다.')
    n = g.randint(6, 20); c = g.choice([1, 2, 3, 4]); fN = lambda m: c * m * (m + 1); V = None; m = g.choice([5, 6, 8, 9, 10]); an = lambda k: 2 * c * k; V = sum(an(2 * k) for k in range(1, m + 1)); W2 = 2 * c * m * (m + 1)
    X = co(c, 'n(n+1)', True)
    return O(locals(), v=4, q=r'수열 $\{a_n\}$이 모든 자연수 $n$에 대하여 $\displaystyle\sum_{k=1}^na_k=@X$을 만족시킬 때, $\displaystyle\sum_{k=1}^{@m}a_{2k}$의 값은?', val=V, lo=1, w=[(fN(m), '$a_{2k}$를 $a_k$로 보았다.', DR), (fN(2 * m), '짝수 번째가 아닌 항까지 모두 더했다.', DR), (2 * c * m * m, '홀수 번째 항의 합을 구했다.', CC), (4 * c * m, '$a_{@w}$의 값을 답했다.'.replace('@w', str(2 * m)), DR)], sol=r'$n\ge2$일 때 $a_n=@X-@Z=@{tc}n$이고 $n=1$일 때도 성립한다. $a_{2k}=@{fc}k$이므로 합은 $@{fc}\times\dfrac{@m\times@o}2=@V$이다.'.replace('@Z', co(c, '(n-1)n', True)).replace('@{tc}', str(2 * c)).replace('@{fc}', str(4 * c)).replace('@o', str(m + 1)), key='합에서 일반항을 구한 뒤 $n$에 $2k$를 넣는다.', app='$a_{2k}$는 짝수 번째 항만 뽑은 수열이다.')


@tpl(G, E3, W2, 4, '이웃한 항으로 나누어 지워지는 합', sa=True, w=1.3)
def sigfrac2(g):
    f = g.randrange(4)
    if f == 0:
        a, d = g.randint(1, 6), g.choice([2, 3, 4, 5]); n = g.choice([5, 8, 10, 12, 15, 20]); l = a + n * d; V = Fr(n, a * l); must(sum(Fr(1, (a + i * d) * (a + (i + 1) * d)) for i in range(n)) == V)
        return O(locals(), v=0, q=r'첫째항이 $@a$이고 공차가 $@d$인 등차수열 $\{a_n\}$에 대하여 $\displaystyle\sum_{k=1}^{@n}\dfrac1{a_ka_{k+1}}$의 값은?', val=V, lo=0, w=[(V * d, '공차 $@d$로 나누지 않았다.', MS), (Fr(n - 1, a * (l - d)), '마지막 항을 빠뜨렸다.', BD), (Fr(1, a) - Fr(1, l - d), '부분분수의 마지막 항을 $a_{@n}$으로 썼다.', BD), (Fr(n, l), '첫째항을 분모에 곱하지 않았다.' if a > 1 else FILL, MS)], sol=r'$\dfrac1{a_ka_{k+1}}=\dfrac1{@d}\left(\dfrac1{a_k}-\dfrac1{a_{k+1}}\right)$이므로 합은 $\dfrac1{@d}\left(\dfrac1{a_1}-\dfrac1{a_{@m}}\right)=\dfrac1{@d}\left(\dfrac1{@a}-\dfrac1{@l}\right)=@V$이다.'.replace('@m', str(n + 1)), key='이웃한 두 항의 곱의 역수는 역수의 차로 바꾼다.', app='역수의 차를 공차로 나누어야 처음 식이 된다.')
    if f == 1:
        n = g.randint(3, 12); V = 1 - Fr(1, (n + 1)**2); must(sum(Fr(2 * k + 1, k * k * (k + 1)**2) for k in range(1, n + 1)) == V)
        return O(locals(), v=1, q=r'$\displaystyle\sum_{k=1}^{@n}\dfrac{2k+1}{k^2(k+1)^2}$의 값은?', val=V, lo=0, hi=2, w=[(1 - Fr(1, n + 1), '분모의 제곱을 빠뜨렸다.', MS), (1 - Fr(1, n * n), '마지막 항을 하나 적게 넣었다.', BD), (Fr(1, (n + 1)**2), '$1$에서 빼지 않았다.', DR), (1, '마지막에 남는 항을 빠뜨렸다.', MS)], sol=r'$(k+1)^2-k^2=2k+1$이므로 $\dfrac{2k+1}{k^2(k+1)^2}=\dfrac1{k^2}-\dfrac1{(k+1)^2}$이다. 합은 $1-\dfrac1{@m^2}=@V$이다.'.replace('@m', str(n + 1)), key='분자를 분모의 두 인수의 차로 나타낸다.', app='이웃한 두 수의 제곱의 차는 $2k+1$이다.')
    if f == 2:
        p = g.choice([1, 2, 3, 4]); n = g.choice([6, 8, 9, 10, 12]); c = g.choice([1, 2]); S_ = lambda m: c * m * (m + p); V = sum(Fr(1, S_(k)) for k in range(1, n + 1)); H1 = '+'.join(['1'] + [f'\\dfrac1{i}' for i in range(2, p + 1)]); H2 = ''.join(f'-\\dfrac1{{{n + i}}}' for i in range(1, p + 1)); X = P([c, c * p, 0], 'n'); hs = sum(Fr(1, i) for i in range(1, p + 1)); cp = c * p; must(V == (hs - sum(Fr(1, n + i) for i in range(1, p + 1))) / cp)
        if V.denominator > 400: raise Reject
        return O(locals(), v=2, q=r'수열 $\{a_n\}$의 첫째항부터 제$n$항까지의 합 $S_n$이 $S_n=@X$일 때, $\displaystyle\sum_{k=1}^{@n}\dfrac1{S_k}$의 값은?', val=V, lo=0, w=[(hs / cp, '뒤쪽에 남는 항을 빠뜨렸다.', MS), (V * cp if cp > 1 else V / 2, '부분분수로 고칠 때 앞의 분수를 곱하지 않았다.' if cp > 1 else FILL, MS), ((1 - Fr(1, n + p)) / cp, '남는 항의 개수를 잘못 셌다.' if p > 1 else FILL, CT_)], sol=r'$\dfrac1{S_k}=@A\left(\dfrac1k-\dfrac1{k+@p}\right)$이다. 이웃한 항끼리 지우면 합은 $@A\left(@{H1}@{H2}\right)=@V$이다.'.replace('@A', f'\\dfrac1{{{cp}}}' if cp > 1 else ''), key='분모를 인수분해해 두 분수의 차로 바꾼다.', app='앞에서 남는 항과 뒤에서 남는 항의 개수는 같다.')
    a, d = g.randint(1, 5), g.choice([1, 2, 3]); n = g.choice([4, 5, 6, 8, 9, 10]); r = g.choice([0, 2, 3])
    if r: s = [a * r**i for i in range(8)]; n = g.choice([3, 4]); typ = f'첫째항이 ${a}$이고 공비가 ${r}$인 등비수열'
    else: s = [a + i * d for i in range(16)]; typ = f'첫째항이 ${a}$이고 공차가 ${d}$인 등차수열'
    Sm = [sum(s[:i + 1]) for i in range(len(s))]; V = Fr(1, Sm[0]) - Fr(1, Sm[n]); must(sum(Fr(s[k + 1], Sm[k] * Sm[k + 1]) for k in range(n)) == V); l = Sm[n]
    if V.denominator > 900: raise Reject
    return O(locals(), v=3, q=r'@{typ} $\{a_n\}$의 첫째항부터 제$n$항까지의 합을 $S_n$이라 할 때, $\displaystyle\sum_{k=1}^{@n}\dfrac{a_{k+1}}{S_kS_{k+1}}$의 값은?', val=V, lo=0, w=[(Fr(1, a) - Fr(1, Sm[n - 1]), '마지막에 남는 항을 $\\dfrac1{S_{@n}}$로 썼다.', BD), (Fr(1, a), '뒤쪽에 남는 항을 빠뜨렸다.', MS), (Fr(1, l), '앞쪽에 남는 항을 빠뜨렸다.', MS), (Fr(1, a) - Fr(1, s[n]), '$S_{@m}$ 대신 $a_{@m}$을 썼다.'.replace('@m', str(n + 1)), CC)], sol=r'$a_{k+1}=S_{k+1}-S_k$이므로 $\dfrac{a_{k+1}}{S_kS_{k+1}}=\dfrac1{S_k}-\dfrac1{S_{k+1}}$이다. 합은 $\dfrac1{S_1}-\dfrac1{S_{@m}}=\dfrac1{@a}-\dfrac1{@l}=@V$이다.'.replace('@m', str(n + 1)), key='분자의 항을 합의 차로 바꾸어 쓴다.', app='$a_{n+1}=S_{n+1}-S_n$은 합과 항을 잇는 기본 관계이다.')


@tpl(G, E3, W2, 3, '표 안의 수의 합과 어림한 값의 합', sa=True, w=1.3)
def tablesum(g):
    f = g.randrange(4); n = g.randint(4, 10)
    if f == 0:
        V = (n * (n + 1) // 2)**2; t = [[''] + [f'{j}열' for j in (1, 2, 3)] + ['⋯']] + [[f'{i}행'] + [str(i * j) for j in (1, 2, 3)] + ['⋯'] for i in (1, 2, 3)]; hd = n * (n + 1) // 2; fig = table(t[0], t[1:])
        return O(locals(), v=0, pas=fig, q=r'가로줄이 $@n$개, 세로줄이 $@n$개인 표에서 $i$번째 가로줄과 $j$번째 세로줄이 만나는 칸에 수 $ij$를 적었다. 표에 적힌 모든 수의 합은?', val=V, lo=1, w=[(n * hd, '모든 가로줄의 합이 첫 번째 가로줄의 합과 같다고 보았다.', CC), (sum(i * i for i in range(1, n + 1)), '대각선에 놓인 수만 더했다.', CA), (2 * hd, '가로줄 하나와 세로줄 하나의 합만 더했다.', CA)], sol=r'$i$번째 가로줄의 합은 $i(1+2+\cdots+@n)=@{hd}i$이다. 이를 $i=1$부터 $@n$까지 더하면 $@{hd}\times@{hd}=@V$이다.', key='한 줄의 합을 먼저 구하고 줄의 번호에 대하여 더한다.', app='줄의 번호는 그 줄 안에서는 상수이다.')
    if f == 1:
        V = sum(max(i, j) for i in range(1, n + 1) for j in range(1, n + 1)); fig = table(['', '1열', '2열', '3열', '⋯'], [[f'{i}행'] + [str(max(i, j)) for j in (1, 2, 3)] + ['⋯'] for i in (1, 2, 3)]); must(V == n * (n + 1) * (4 * n - 1) // 6)
        return O(locals(), v=1, lv=4, pas=fig, q=r'가로줄이 $@n$개, 세로줄이 $@n$개인 표에서 $i$번째 가로줄과 $j$번째 세로줄이 만나는 칸에 $i$와 $j$ 중 작지 않은 수를 적었다. 표에 적힌 모든 수의 합은?', val=V, lo=1, w=[(sum(k * (2 * k + 1) for k in range(1, n + 1)), '수 $k$가 적힌 칸의 개수를 $2k+1$로 셌다.', CT_), (sum(2 * k * k for k in range(1, n + 1)), '수 $k$가 적힌 칸의 개수를 $2k$로 셌다.', CT_), (sum(k * k for k in range(1, n + 1)), '수 $k$가 적힌 칸의 개수를 $k$로 셌다.', CT_)], sol=r'수 $k$는 $k$번째 가로줄과 $k$번째 세로줄이 만나는 칸까지의 ㄱ자 모양에 적히므로 모두 $2k-1$개이다. 합은 $\displaystyle\sum_{k=1}^{@n}k(2k-1)=@V$이다.', key='같은 수가 적힌 칸의 개수를 센다.', app='$k^2-(k-1)^2=2k-1$로 확인한다.')
    if f == 2:
        N = g.randint(20, 80); K = isqrt(N); V = sum(isqrt(i) for i in range(1, N + 1)); L = '+'.join(f'{k}\\times{min((k + 1)**2 - 1, N) - k * k + 1}' for k in range(1, K + 1)); ex = N - K * K + 1
        return O(locals(), v=2, lv=4, q=r'자연수 $n$에 대하여 $\sqrt n$보다 크지 않은 가장 큰 정수를 $a_n$이라 할 때, $\displaystyle\sum_{n=1}^{@N}a_n$의 값은?', val=V, lo=1, w=[(sum(k * (2 * k + 1) for k in range(1, K + 1)), '마지막 묶음의 개수를 끝까지 셌다.', BD), (sum(k * (2 * k + 1) for k in range(1, K)), '마지막 묶음을 더하지 않았다.', MS), (V - K, '마지막 항을 빠뜨렸다.', BD)], sol=r'$k^2\le n<(k+1)^2$이면 $a_n=k$이고 이런 $n$은 $2k+1$개이다. 마지막 묶음은 $n=@S$부터 $@N$까지 $@{ex}$개이다. 합은 $@L=@V$이다.'.replace('@S', str(K * K)), key='값이 같은 항끼리 묶어 개수를 센다.', app='마지막 묶음은 중간에서 끝날 수 있으므로 따로 센다.')
    N = g.choice([12, 20, 30, 42, 56, 72, 90]); nr = lambda n: isqrt(4 * n + 1) // 2 if False else min(range(0, 12), key=lambda k: abs(k - math.sqrt(n))); V = sum(nr(i) for i in range(1, N + 1)); K = nr(N); must(V == sum(2 * k * k for k in range(1, K + 1)))
    return O(locals(), v=3, lv=4, q=r'자연수 $n$에 대하여 $\sqrt n$에 가장 가까운 정수를 $a_n$이라 할 때, $\displaystyle\sum_{n=1}^{@N}a_n$의 값은?', val=V, lo=1, w=[(sum(isqrt(i) for i in range(1, N + 1)), '$\\sqrt n$보다 크지 않은 가장 큰 정수를 더했다.', DR), (sum(k * (2 * k - 1) for k in range(1, K + 1)), '값이 $k$인 항의 개수를 $2k-1$로 셌다.', CT_), (sum(k * (2 * k + 1) for k in range(1, K + 1)), '값이 $k$인 항의 개수를 $2k+1$로 셌다.', CT_)], sol=r'$a_n=k$이려면 $k-\dfrac12<\sqrt n<k+\dfrac12$, 곧 $k^2-k+\dfrac14<n<k^2+k+\dfrac14$이므로 $n=k^2-k+1,\cdots,k^2+k$의 $2k$개이다. $@N=@K^2+@K$이므로 합은 $\displaystyle\sum_{k=1}^{@K}2k^2=@V$이다.', key='값이 $k$가 되는 $n$의 범위를 부등식으로 구한다.', app='양변을 제곱해 정수 $n$의 범위로 바꾼다.')


@tpl(G, E3, W3, 3, '점화식에서 일반항 찾기', sa=True, w=1.3)
def rectype(g):
    f = g.randrange(4)
    if f == 0:
        r = g.choice([2, 3]); a = g.randint(1, 4); m = g.choice([5, 6, 7, 8, 9, 10]); V = a + m * (m - 1) // 2 if False else m * (m - 1) // 2 + a
        return O(locals(), v=0, lv=4, q=r'수열 $\{a_n\}$이 $a_1=@A$이고 모든 자연수 $n$에 대하여 $a_{n+1}=@r^na_n$을 만족시킬 때, $\log_{@r}a_{@m}$의 값은?'.replace('@A', f'{r**a}'), val=V, lo=1, w=[(m * (m - 1) // 2, '첫째항의 지수를 더하지 않았다.', MS), (m * (m + 1) // 2 + a, '마지막에 곱한 수의 지수를 하나 크게 썼다.', BD), (a * (m - 1), '공비가 일정한 등비수열로 보았다.', CC), (a + m - 1, '지수를 한 번에 $1$씩만 더했다.', CF)], sol=r'$n$에 $1$부터 $@l$까지 넣어 곱하면 $a_{@m}=a_1\times@r^{1+2+\cdots+@l}$이다. 지수는 $@a+\dfrac{@l\times@m}2=@V$이다.'.replace('@l', str(m - 1)), key='$n$에 차례로 넣은 식을 모두 곱하면 이웃한 항이 약분된다.', app='곱한 수의 지수를 등차수열의 합으로 더한다.')
    if f == 1:
        p = g.choice([1, 2, 3]); a = g.choice([6, 12, 24, 30, 60]); m = g.randint(4, 14); V = Fr(a * (1 + p), m + p); x = Fr(a)
        for n in range(1, m): x = x * Fr(n + p, n + p + 1)
        must(x == V); T1 = f'\\dfrac{{n+{p}}}{{n+{p + 1}}}'
        return O(locals(), v=1, q=r'수열 $\{a_n\}$이 $a_1=@a$이고 모든 자연수 $n$에 대하여 $a_{n+1}=@{T1}a_n$을 만족시킬 때, $a_{@m}$의 값은?', val=V, lo=0, w=[(Fr(a * (1 + p), m + p + 1), '한 번 더 곱했다.', BD), (Fr(a * (1 + p), m + p - 1), '한 번 덜 곱했다.', BD), (Fr(a, m + p), '맨 앞에 남는 분자를 빠뜨렸다.', MS), (Fr(a * p, m + p), '맨 앞에 남는 분자를 하나 작게 썼다.', BD)], sol=r'$n$에 $1$부터 $@l$까지 넣어 곱하면 $a_{@m}=@a\times\dfrac{@s}{@t}\times\dfrac{@t}{@u}\times\cdots\times\dfrac{@x}{@y}=@a\times\dfrac{@s}{@y}=@V$이다.'.replace('@l', str(m - 1)).replace('@s', str(p + 1)).replace('@t', str(p + 2)).replace('@u', str(p + 3)).replace('@x', str(m + p - 1)).replace('@y', str(m + p)), key='비가 분수로 주어지면 차례로 곱해 약분한다.', app='맨 앞의 분자와 맨 뒤의 분모만 남는다.')
    if f == 2:
        a, d = Fr(1, g.randint(1, 5)), g.randint(1, 5); m = g.randint(5, 15); V = 1 / (1 / a + (m - 1) * d); x = a
        for n in range(1, m): x = x / (1 + d * x)
        must(x == V); D = 'a_n' if d == 1 else f'{d}a_n'
        return O(locals(), v=2, q=r'수열 $\{a_n\}$이 $a_1=@a$이고 모든 자연수 $n$에 대하여 $a_{n+1}=\dfrac{a_n}{1+@D}$을 만족시킬 때, $a_{@m}$의 값은?', val=V, lo=0, w=[(1 / V, '역수를 다시 뒤집지 않았다.', DR), (1 / (1 / a + m * d), '공차를 한 번 더 더했다.', BD), (a / (1 + d * (m - 1)) if a != 1 else Fr(1, m), '첫째항을 분모에 반영하지 않았다.' if a != 1 else FILL, OM), (1 / (1 / a + (m - 2) * d), '공차를 한 번 덜 더했다.', BD)], sol=r'양변의 역수를 취하면 $\dfrac1{a_{n+1}}=\dfrac1{a_n}+@d$이므로 수열 $\left\{\dfrac1{a_n}\right\}$은 첫째항이 $@A$, 공차가 $@d$인 등차수열이다. $\dfrac1{a_{@m}}=@B$이므로 $a_{@m}=@V$이다.'.replace('@A', F(1 / a)).replace('@B', F(1 / V)), key='분자에 $a_n$만 있으면 역수를 취해 본다.', app='역수의 수열을 구한 뒤 다시 뒤집는다.')
    p, q = g.choice([(2, 1), (2, 3), (3, 2), (3, 4), (2, -1), (3, -2), (4, 3), (2, 5)]); c = Fr(-q, p - 1); a = g.randint(1, 5); 
    if c.denominator > 1 or a == c: raise Reject
    c = int(c); k = a - c; m = g.choice([10, 12, 15, 20]); V = m - 1; Kp = a - c  # a_n - c = k p^{n-1}
    if k < 1: raise Reject
    u = 0
    while k % p == 0: k //= p; u += 1
    if k != 1: raise Reject
    V = m - 1 + u; X = co(p, 'a_n', True) + co(q, ''); Y = f'a_{{{m}}}{co(-c, "")}'
    return O(locals(), v=3, lv=4, q=r'수열 $\{a_n\}$이 $a_1=@a$이고 모든 자연수 $n$에 대하여 $a_{n+1}=@X$을 만족시킬 때, $\log_{@p}(@Y)$의 값은?', val=V, lo=1, w=[(m + u, '지수를 하나 크게 셌다.', BD), (m - 2 + u, '지수를 하나 작게 셌다.', BD), (m - 1 if u else m + 2, '첫째항에 들어 있는 거듭제곱을 빠뜨렸다.' if u else FILL, MS), (p * (m - 1), '거듭제곱을 곱셈으로 계산했다.', CF)], sol=r'주어진 식을 $a_{n+1}@C=@p(a_n@C)$로 고칠 수 있다. 곧 $a_n@C$를 새 항으로 하는 수열은 첫째항이 $@K$, 공비가 $@p$인 등비수열이다. $@Y=@K\times@p^{@l}=@p^{@V}$이므로 답은 $@V$이다.'.replace('@C', co(-c, '')).replace('@K', str(Kp)).replace('@l', str(m - 1)), key='양변에서 같은 수를 빼(더해) 등비수열이 되게 고친다.', app='$c=pc+q$를 만족시키는 $c$를 찾으면 고친 식이 나온다.')


@tpl(G, E3, W3, 3, '앞의 두 항으로 정해지는 경우의 수', sa=True, w=1.2)
def recphase(g):
    f = g.randrange(3)
    if f == 0:
        s = g.choice([(1, 2), (1, 3), (1, 2, 3)]); n = g.randint(7, 11) if s != (1, 2, 3) else g.randint(6, 9); A = [1]
        for i in range(1, n + 1): A.append(sum(A[i - k] for k in s if i >= k))
        V = A[n]; ss = {(1, 2): '한 번에 $1$계단 또는 $2$계단씩', (1, 3): '한 번에 $1$계단 또는 $3$계단씩', (1, 2, 3): '한 번에 $1$계단, $2$계단 또는 $3$계단씩'}[s]; rec = 'a_{n+%d}=' % s[-1] + '+'.join('a_n' if s[-1] == k else f'a_{{n+{s[-1] - k}}}' for k in s); ini = ',\\; '.join(f'a_{i}={A[i]}' for i in range(1, s[-1] + 1)); seq = ', '.join(map(str, A[1:]))
        return O(locals(), v={(1, 2): 0, (1, 3): 1, (1, 2, 3): 2}[s], q=r'@{ss} 올라 $@n$개의 계단을 오르는 방법의 수는? (단, 오르는 순서가 다르면 다른 방법이다.)', val=V, lo=1, w=[(A[n - 1], '계단 $@l$개를 오르는 방법의 수를 구했다.'.replace('@l', str(n - 1)), BD), (2**(n - 1) if 2**(n - 1) != V else 2**n, '계단마다 밟을지 말지를 자유롭게 정했다.', CC), (V + A[n - 1], '한 항을 더 구했다.', BD), (sum(1 for x in range(n + 1) for y in range(n + 1) if x * s[0] + y * s[-1] == n), '순서를 생각하지 않고 횟수의 짝만 셌다.', CC)], sol=r'$n$개의 계단을 오르는 방법의 수를 $a_n$이라 하고 마지막에 오른 계단의 수로 나누면 $@{rec}$이다. $@{ini}$이므로 차례로 구하면 $@{seq}$이다. 따라서 $@V$이다.', key='마지막 한 번의 움직임으로 경우를 나누어 점화식을 세운다.', app='처음 몇 항은 직접 세어 확인한다.')
    if f == 1:
        n = g.randint(6, 11); k = g.choice([1, 2]); A = [1, 1] if k == 1 else [1, 1]
        for i in range(2, n + 1): A.append(A[i - 1] + k * A[i - 2])
        V = A[n]; ex = '가로의 길이가 $1$, 세로의 길이가 $2$인 직사각형 모양의 타일' if k == 1 else '가로와 세로의 길이가 $1, 2$인 직사각형 모양의 타일과 한 변의 길이가 $2$인 정사각형 모양의 타일'; rec = 'a_{n+2}=a_{n+1}+' + ('a_n' if k == 1 else '2a_n'); a2 = A[2]; seq = ', '.join(map(str, A[1:]))
        return O(locals(), v=2 + k, lv=3 + (k == 2), q=r'@{ex}이 충분히 많이 있다. 이 타일을 겹치지 않게 빈틈없이 놓아 세로의 길이가 $2$, 가로의 길이가 $@n$인 직사각형 모양의 바닥을 덮는 방법의 수는? (단, 타일은 돌려 놓을 수 있고, 돌리거나 뒤집어 같아지는 바닥도 다른 것으로 센다.)', val=V, lo=1, w=[(A[n - 1], '가로의 길이가 $@l$일 때의 수를 구했다.'.replace('@l', str(n - 1)), BD), (2**(n - 1) if 2**(n - 1) != V else 2**n, '한 칸마다 두 가지 방법이 있다고 보았다.', CC), (V + (A[n - 1] if k == 1 else 2 * A[n - 1]), '한 항을 더 구했다.', BD)], sol=r'가로의 길이가 $n$일 때의 수를 $a_n$이라 하자. 오른쪽 끝을 세로로 세운 타일 하나로 덮으면 $a_{n+1}$가지, 가로의 길이 $2$만큼을 한꺼번에 덮으면 @T이므로 $@{rec}$이다. $a_1=1,\; a_2=@{a2}$이므로 차례로 $@{seq}$이고 답은 $@V$이다.'.replace('@T', '눕힌 타일 두 개를 놓는 한 가지 방법에 $a_n$가지' if k == 1 else '눕힌 타일 두 개 또는 정사각형 하나를 놓는 두 가지 방법에 $a_n$가지씩'), key='오른쪽 끝을 덮는 방법으로 경우를 나눈다.', app='눕힌 타일은 반드시 두 개가 짝을 이룬다.')
    n = g.randint(5, 10); A = [1, 2]; k = g.choice([1, 2])
    if k == 1:
        for i in range(2, n + 1): A.append(A[-1] + A[-2])
        must(A[n] == sum(1 for x in range(2**n) if not x & (x >> 1))); s0, s1 = '숫자 $0, 1$', '$1$끼리는 이웃하지 않도록'; rec, a2, tot = 'a_{n+2}=a_{n+1}+a_n', 3, 2**n
    else:
        A = [1, 3]
        for i in range(2, n + 1): A.append(2 * A[-1] + 2 * A[-2])
        s0, s1 = '숫자 $0, 1, 2$', '$0$끼리는 이웃하지 않도록'; rec, a2, tot = 'a_{n+2}=2a_{n+1}+2a_n', 8, 3**n
    if k == 2 and n > 7: raise Reject
    V = A[n]; a1 = A[1]; seq = ', '.join(map(str, A[1:])); z, o = ('1', '0') if k == 1 else ('0', '0이 아닌 수')
    return O(locals(), v=4 + k, lv=4, q=r'@{s0}을 중복을 허락하여 $@n$개를 일렬로 나열할 때, @{s1} 나열하는 경우의 수는?', val=V, lo=1, w=[(tot, '이웃하지 않는다는 조건을 쓰지 않았다.', '조건 누락'), (A[n - 1], '한 자리가 적은 경우의 수를 구했다.', BD), (tot - V, '조건을 만족시키지 않는 경우의 수를 구했다.', DR)], sol=r'$n$개를 나열하는 경우의 수를 $a_n$이라 하자. 맨 끝이 $@z$이 아닌 경우와 맨 끝이 $@z$이고 그 앞이 $@z$이 아닌 경우로 나누면 $@{rec}$이다. $a_1=@{a1},\; a_2=@{a2}$이므로 차례로 $@{seq}$이고 답은 $@V$이다.', key='맨 끝에 놓인 수로 경우를 나누어 점화식을 세운다.', app='작은 $n$에서 직접 세어 점화식을 확인한다.')


@tpl(G, E3, W3, 5, '절댓값이 정해진 수열의 부호 결정', sa=True, w=1.5)
def recsign(g):
    r = g.choice([2, 2, 2, 3]); m = g.randint(5, 8) if r == 2 else g.randint(4, 6); c = g.choice([1, 1, 2, 3]); sg = [g.choice([1, -1]) for _ in range(m)]; a = [c * r**i * s for i, s in enumerate(sg)]; S_ = sum(a)
    if len(set(sg)) == 1 or sum(x < 0 for x in sg) < 1 or abs(S_) > 400: raise Reject
    import itertools
    must(sum(1 for t in itertools.product((1, -1), repeat=m) if sum(c * r**i * s for i, s in enumerate(t)) == S_) == 1); f = g.randrange(2); neg = [i + 1 for i in range(m) if sg[i] < 0]; T_ = c * (r**m - 1) // (r - 1); diff = (T_ - S_) // 2; L = ', '.join(map(str, a)); ng = ', '.join(f'a_{i}' for i in neg); ns = '+'.join(str(c * r**(i - 1)) for i in neg); B = r'(가) $|a_1|=@c$' ; Ab = '2|a_n|' if r == 2 else '3|a_n|'
    if f == 0: V = sum(a[i] for i in range(0, m, 2)); ask = '$' + '+'.join(f'a_{i + 1}' for i in range(0, m, 2)) + '$의 값은?'; W = [(S_ - V, '짝수 번째 항의 합을 구했다.', DR), (sum(abs(a[i]) for i in range(0, m, 2)), '부호를 정하지 않고 절댓값을 더했다.', MS), (-V, '부호를 모두 반대로 정했다.', SG)]
    else: V = sum(neg); ask = r'$a_k<0$을 만족시키는 $@m$ 이하의 모든 자연수 $k$의 값의 합은?'; W = [(m * (m + 1) // 2 - V, '양수인 항의 번호를 더했다.', DR), (len(neg), '음수인 항의 개수를 답했다.', DR), (sum(i - 1 for i in neg), '번호를 $0$부터 매겼다.', BD), (diff, '음수인 항의 절댓값의 합을 답했다.', DR)]
    return O(locals(), v=2 * (r == 3) + f, q=r'수열 $\{a_n\}$이 다음 조건을 만족시킬 때, ' + ask, box=[r'(가) $|a_1|=@c$이고, 모든 자연수 $n$에 대하여 $|a_{n+1}|=@{Ab}$이다.', r'(나) $\displaystyle\sum_{k=1}^{@m}a_k=@{S_}$'], val=V, lo=-999, w=W, sol=r'모든 항이 양수라면 합은 $@{T_}$이다. 실제 합과의 차 $@{T_}-@!{S_}=@D$은 음수인 항의 절댓값의 합의 $2$배이므로 그 합은 $@{diff}$이다. $@{diff}=@{ns}$으로만 나타낼 수 있으므로 음수인 항은 $@{ng}$이고, 수열은 $@L$이다. 따라서 답은 $@V$이다.'.replace('@D', str(2 * diff)), key='모두 양수일 때의 합에서 음수인 항의 $2$배만큼 줄어든다.', app='거듭제곱의 합으로 나타내는 방법이 하나뿐임을 이용한다.')


@tpl(G, E3, W1, 4, '절댓값이 같은 두 항이 있는 등차수열', sa=True, w=1.2)
def absterm(g):
    p, q = sorted(g.sample(range(2, 14), 2)); f = g.randrange(2)
    if (p + q) % 2 or q - p < 4: raise Reject
    m = (p + q) // 2; d = g.randint(1, 6)
    if f == 0:
        r = g.choice([x for x in range(1, 21) if x not in (p, q, m)]); k = d * (q - m); V = (r - m) * d
        return O(locals(), v=0, lv=3, q=r'공차가 양수인 등차수열 $\{a_n\}$이 $|a_{@p}|=|a_{@q}|=@k$를 만족시킬 때, $a_{@r}$의 값은?', val=V, lo=-999, w=[(-V, '공차의 부호를 반대로 정했다.', SG), (k + (r - p) * d, '$a_{@p}$의 값을 양수로 보았다.', CA), ((r - m) * Fr(k, q - p), '공차를 절반으로 구했다.', OM)], sol=r'공차가 양수이므로 두 항은 같을 수 없고 $a_{@p}=-@k,\; a_{@q}=@k$이다. 공차는 $\dfrac{@k-(-@k)}{@q-@p}=@d$이고 $a_{@m}=0$이다. 따라서 $a_{@r}=@{rm}\times@d=@V$이다.'.replace('@{rm}', f'({r - m})' if r < m else str(r - m)), key='절댓값이 같고 값이 다르면 부호만 다르다.', app='두 항의 한가운데 항이 0이 된다.')
    n = 2 * m - 1; V = d; S_ = d * m * (m - 1); must(sum(abs((i - m) * d) for i in range(1, n + 1)) == S_)
    if S_ > 999: raise Reject
    return O(locals(), v=1, lv=4, q=r'공차가 양수인 등차수열 $\{a_n\}$이 $|a_{@p}|=|a_{@q}|$이고 $\displaystyle\sum_{k=1}^{@n}|a_k|=@{S_}$일 때, $a_{@n}$의 값은?', val=d * (m - 1), lo=1, w=[(d, '공차를 답했다.', DR), (Fr(S_, n), '모든 항의 절댓값이 같다고 보았다.', CC), (d * m, '$a_{@w}$의 값을 구했다.'.replace('@w', str(n + 1)), BD), (2 * d * (m - 1), '한쪽의 합만으로 전체 합을 나타냈다.', CA)], sol=r'공차가 양수이고 두 항의 절댓값이 같으므로 $a_{@m}=0$이다. 공차를 $d$라 하면 절댓값은 가운데에서 양쪽으로 $d, 2d, \cdots, @l d$씩이므로 합은 $2\times\dfrac{@l\times@m}2d=@{lm}d=@{S_}$이다. $d=@d$이므로 $a_{@n}=@l d=@V$이다.'.replace('@V', str(d * (m - 1))).replace('@{lm}', str(m * (m - 1))).replace('@l', str(m - 1)), key='값이 0인 항을 찾으면 절댓값은 양쪽으로 대칭이다.', app='절댓값의 합은 한쪽만 구해 두 배 한다.')
