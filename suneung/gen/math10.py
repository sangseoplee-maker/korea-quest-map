"""난도 양 끝을 채우는 틀 — 1단계(시험지 앞쪽 2점 자리의 기본 계산)와 5단계(15·21·22·30번 자리의 최고난도)
정답은 모두 다른 방법(전수 세기·수치 계산)으로 한 번 더 확인한다."""
import math
from functools import lru_cache
from itertools import product
from collections import Counter
from mathlib import *
from core import J
from math9 import pq, PQ, Z, ZT, zval, zpool, d4, dg
PO, EQ, CO, MA, GE, SE, FN = '다항식', '방정식과 부등식', '경우의 수', '행렬', '도형의 방정식', '집합과 명제', '함수와 그래프'
EL, TR, SQ, LM, DF, IN, PB, ST = '지수함수와 로그함수', '삼각함수', '수열', '함수의 극한과 연속', '미분', '적분', '확률', '통계'
SG, CF, MS, DR, CN, CA, OM = '부호', '개념 혼동', '항 누락', '발문 오독', '조건 누락', '경우 누락', '계산 누락'


def one(L, **r): return O(L, lv=1, **r)
def par(a): return 'x' if a == 0 else f'({lin(a)})'
def join(xs, sep=', '): return sep.join(str(x) for x in xs)


# ══ 1단계: 공통수학1 ══════════════════════════════
def P2(c): return ''.join(co(k, v, i == 0) for i, (k, v) in enumerate(zip(c, ('x^2', 'xy', 'y^2'))))


@tpl('1', PO, '다항식의 연산', 1, '다항식의 덧셈과 뺄셈')
def e_poly(g):
    a, b = [nz(g, -4, 5) for _ in range(3)], [nz(g, -4, 5) for _ in range(3)]; f = g.randrange(3); k = [1, -1, 2][f]; C = lambda *ks: [x + k_ * y for x, y, k_ in zip(a, b, ks)]; V = C(k, k, k); A, B, t = P2(a), P2(b), ['A+B', 'A-B', 'A+2B'][f]
    ws = [(C(-k, -k, -k), '$B$를 더하고 빼는 부호를 반대로 했다.', SG), (C(k, -k, -k), '첫 번째 항에만 부호를 바르게 적용했다.', SG), (C(k, k, -k), '마지막 항의 부호를 반대로 썼다.', SG), (C(k, 1 if f == 2 else -k, 1 if f == 2 else k), '첫 번째 항에만 $2$를 곱했다.' if f == 2 else '$xy$항의 부호를 반대로 썼다.', OM), (C(-k, k, k), '첫 번째 항의 부호를 반대로 썼다.', SG)]
    if 0 in V or any(w[0][0] == 0 for w in ws): raise Reject
    return one(locals(), v=f, q=r'두 다항식 $A=@A,\; B=@B$에 대하여 $@t$를 간단히 하면?', val=M(P2(V)), w=[(M(P2(x)), y, z) for x, y, z in ws], sol=r'동류항끼리 모으면 계수는 차례로 $@{v0},\; @{v1},\; @{v2}$이다.'.replace('@{v0}', F(V[0])).replace('@{v1}', F(V[1])).replace('@{v2}', F(V[2])), key='동류항의 계수끼리만 더하고 뺀다.', app='괄호 앞에 음의 부호나 수가 있으면 모든 항에 곱한다.')


@tpl('1', PO, '항등식과 나머지정리', 1, '나머지정리의 기본', sa=True)
def e_rem(g):
    f = g.randrange(2); a, b = nz(g, -5, 5), nz(g, -6, 9)
    if f == 0:
        r = g.choice([-2, -1, 1, 2, 3]); V = r**3 + a * r + b; D = lin(r)
        return one(locals(), v=0, q=r'다항식 $x^3@{ax}@{bb}$을 $@D$로 나누었을 때의 나머지는?'.replace('@{ax}', co(a, 'x')).replace('@{bb}', co(b, '')), val=V, lo=-99, w=[(-r**3 - a * r + b, '$x$에 넣는 수의 부호를 반대로 했다.', SG), (b, '상수항을 답했다.', DR), (r**3 + b, '$x$의 일차항을 빠뜨렸다.', MS)], sol=r'$x=@r$을 넣은 값이 나머지이다. $@!r^3@{ax}@{bb}=@V$'.replace('@{ax}', f'{co(a, "") if abs(a) != 1 else ("+" if a > 0 else "-")}{chr(92) + "times" if abs(a) != 1 else ""}({r})').replace('@{bb}', co(b, '')) + '이다.', key='다항식 $f(x)$를 $x-a$로 나눈 나머지는 $f(a)$이다.', app='나누지 말고 값을 바로 넣는다.')
    p, q_ = cset(g, [x for x in range(-6, 7) if x], 2); A, B = p + q_, p * q_; V = A + B
    if A == 0: raise Reject
    X, Y = lin(-p), lin(-q_)
    return one(locals(), v=1, q=r'등식 $(@X)(@Y)=x^2+ax+b$가 $x$에 대한 항등식일 때, 두 상수 $a, b$에 대하여 $a+b$의 값은?', val=V, lo=-99, w=[(B - A, '$a$의 부호를 반대로 썼다.', SG), (A, '$a$의 값만 구했다.', DR), (B, '$b$의 값만 구했다.', DR)], sol=r'왼쪽을 전개하면 $a=@A,\; b=@B$이다. 합은 $@V$이다.', key='항등식은 같은 차수의 계수가 서로 같다.', app='$x=1$을 넣으면 $1+a+b$를 바로 얻는다.')


@tpl('1', PO, '인수분해', 1, '인수분해의 기본', sa=True)
def e_fac(g):
    f = g.randrange(2)
    if f == 0:
        a = g.choice([1, 2, 3, 4, 5]); s = g.choice([1, -1]); c, A, B = a**3, -s * a, a * a; V = A + B; X = f'x^3{"+" if s > 0 else "-"}{c}'; Y = lin(-s * a)
        return one(locals(), v=0, q=r'다항식 $@X$을 인수분해하면 $(@Y)(x^2+px+q)$일 때, $p+q$의 값은? (단, $p, q$는 상수이다.)', val=V, lo=-9, w=[(B - A, '$x$의 계수의 부호를 반대로 썼다.', SG), (B, '$q$의 값만 구했다.', DR), (B + 2 * A, '가운데 항을 두 배 하여 완전제곱식으로 보았다.', CF)], sol=r'$@X=(@Y)(x^2@{Ax}+@B)$이므로 $p=@A,\; q=@B$이다. 합은 $@V$이다.'.replace('@{Ax}', co(A, 'x')), key='$a^3\\pm b^3=(a\\pm b)(a^2\\mp ab+b^2)$이다.', app='가운데 항의 부호는 앞 괄호의 부호와 반대이다.')
    b = g.choice([3, 7, 13, 17, 23, 27, 33, 37]); a = 100 - b; c = a - b; V = a * a - b * b
    if a <= b or V > 9999: raise Reject
    V = c; T_ = a * a - b * b
    return one(locals(), v=1, q=r'$\dfrac{@a^2-@b^2}{100}$의 값은?', val=V, lo=1, w=[(100, '두 수의 합을 답했다.', DR), (a, '작은 수를 빼지 않았다.', OM), (c * c, '두 수의 차를 제곱했다.', CF)], sol=r'$@a^2-@b^2=(@a+@b)(@a-@b)=100\times@c$이므로 값은 $@c$이다.', key='$a^2-b^2=(a+b)(a-b)$이다.', app='제곱을 계산하지 말고 합과 차의 곱으로 바꾼다.')


@tpl('1', EQ, '이차방정식', 1, '이차방정식의 기본', sa=True)
def e_quad(g):
    f = g.randrange(3)
    if f < 2:
        p, q = nz(g, -7, 9), nz(g, -9, 9)
        if p * p - 4 * q == 0: raise Reject
        E = P([1, -p, q]); V = p if f == 0 else q + p; t = [r'$\alpha+\beta$', r'$\alpha\beta+\alpha+\beta$'][f]
        return one(locals(), v=f, q=r'이차방정식 $@E=0$의 두 근을 $\alpha, \beta$라 할 때, @t의 값은?', val=V, lo=-99, w=[(-p, '두 근의 합의 부호를 반대로 읽었다.', SG), (q, '두 근의 곱을 답했다.', DR)] if f == 0 else [(q - p, '두 근의 합의 부호를 반대로 읽었다.', SG), (q, '두 근의 곱만 구했다.', DR), (p, '두 근의 합만 구했다.', DR)], sol=r'근과 계수의 관계에서 $\alpha+\beta=@p,\; \alpha\beta=@q$이다.' + ('' if f == 0 else r' 더하면 $@V$이다.'), key='$x^2+ax+b=0$의 두 근의 합은 $-a$, 곱은 $b$이다.', app='근을 직접 구하지 않아도 된다.')
    k = g.choice([1, 2, 3, 4, 5, 6, 7, 8]); s = g.choice([1, -1]); B = 2 * k; V = k * k; X = f'x^2{"+" if s > 0 else "-"}{B}x+a'
    return one(locals(), v=2, q=r'이차방정식 $@X=0$이 중근을 가질 때, 상수 $a$의 값은?', val=V, lo=1, w=[(B * B, '판별식에서 $4$로 나누지 않았다.', OM), (k, '제곱하지 않았다.', OM), (B, '$x$의 계수를 그대로 답했다.', CF)], sol=r'판별식이 0이어야 하므로 $@k^2-a=0$에서 $a=@V$이다.', key='중근을 가질 조건은 판별식이 0인 것이다.', app='$x$의 계수의 절반을 제곱하면 상수항이다.')


@tpl('1', EQ, '이차함수', 1, '이차함수의 최솟값과 축', sa=True)
def e_qfn(g):
    p, m = nz(g, -5, 6), nz(g, -9, 12); f = g.randrange(2); s = 1 if f == 0 else g.choice([1, -1]); c = s * p * p + m; E = P([s, -2 * s * p, c]); V = m if f == 0 else p + m
    return one(locals(), v=f, q=(r'이차함수 $y=@E$의 최솟값은?' if f == 0 else r'이차함수 $y=@E$의 그래프의 꼭짓점의 좌표를 $(a,b)$라 할 때, $a+b$의 값은?'), val=V, lo=-99, w=[(c, '$x=0$일 때의 값을 답했다.', CF), (p, '최솟값이 아니라 그때의 $x$의 값을 답했다.', DR), (c + p * p, '제곱을 만들 때 더한 수를 빼지 않고 더했다.', SG)] if f == 0 else [(m - p, '꼭짓점의 $x$좌표의 부호를 반대로 읽었다.', SG), (m, '$y$좌표만 답했다.', DR), (p, '$x$좌표만 답했다.', DR)], sol=r'$y=@{s1}(@X)^2@{mm}$'.replace('@{s1}', '' if s == 1 else '-').replace('@X', lin(p)).replace('@{mm}', co(m, '')) + (r'이므로 $x=@p$일 때 최솟값은 $@V$이다.' if f == 0 else r'이므로 꼭짓점은 $(@p,@m)$이고 합은 $@V$이다.'), key='$y=a(x-p)^2+q$ 꼴로 고치면 꼭짓점이 바로 보인다.', app='$x$의 계수를 $-2a$로 나누면 축이다.')


@tpl('1', EQ, '여러 가지 방정식', 1, '삼차방정식·연립방정식의 기본', sa=True)
def e_cub(g):
    f = g.randrange(2)
    if f == 0:
        r = g.choice([-3, -2, -1, 1, 2, 3]); a = nz(g, -5, 6); c = -(r**3 + a * r); V = a
        if c == 0: raise Reject
        C, n = co(c, ''), r**3 + c
        return one(locals(), v=0, q=r'삼차방정식 $x^3+ax@C=0$의 한 근이 $@r$일 때, 상수 $a$의 값은?', val=V, lo=-99, w=[(-a, '항을 옮길 때 부호를 바꾸지 않았다.', SG), (-n, '마지막에 $@r$로 나누지 않았다.' if r not in (1, -1) else FILL, OM), (c, '상수항을 답했다.', DR)], sol=r'$x=@r$을 넣으면 $@!r^3+a\times@!r@C=0$이다. $a=@V$이다.', key='근은 방정식을 참이 되게 하는 값이다.', app='주어진 근을 바로 넣는다.')
    x, y = nz(g, -4, 9), nz(g, -4, 9); s, d = x + y, x - y; f2 = g.randrange(2); V = x * y if f2 else x * x + y * y
    if d == 0: raise Reject
    return one(locals(), v=1, q=r'연립방정식 $x+y=@s,\; x-y=@d$의 해를 $x=a,\; y=b$라 할 때, ' + (r'$ab$' if f2 else r'$a^2+b^2$') + r'의 값은?', val=V, lo=-99, w=[(s * d, '두 식의 오른쪽 수를 곱했다.', CF), (x + y, '두 수의 합을 답했다.', DR), (x * x - y * y if not f2 else -x * y, '$b$의 부호를 반대로 썼다.', SG)], sol=r'두 식을 더하면 $2x=@{sd}$이므로 $x=@x,\; y=@y$이다. 구하는 값은 $@V$이다.'.replace('@{sd}', str(s + d)), key='두 식을 더하거나 빼서 한 문자를 없앤다.', app='구한 해를 처음 식에 넣어 확인한다.')


@tpl('1', EQ, '여러 가지 부등식', 1, '부등식의 기본', sa=True)
def e_ineq(g):
    f = g.randrange(3)
    if f == 0:
        a, b = nz(g, -6, 6), g.randint(1, 7); lo, hi = a - b, a + b; X = lin(a); V = 2 * b - 1; must(V == sum(1 for x in range(-30, 31) if abs(x - a) < b))
        if b < 2: raise Reject
        return one(locals(), v=0, q=r'부등식 $|@X|<@b$를 만족시키는 정수 $x$의 개수는?', val=V, lo=0, w=[(2 * b + 1, '양 끝의 수까지 세었다.', '경계'), (2 * b, '한쪽 끝의 수를 넣어 세었다.', '경계'), (b - 1, '$x$가 $@a$보다 큰 쪽만 세었다.', CA)], sol=r'$-@b<@X<@b$에서 $@{lo}<x<@{hi}$이다. 정수는 $@V$개이다.', key='$|x-a|<b$이면 $a-b<x<a+b$이다.', app='$a$를 가운데 두고 양쪽으로 $b$만큼 벌어진 범위이다.')
    p, q = cset(g, range(-7, 9), 2); E = P([1, -(p + q), p * q])
    if q - p < 2: raise Reject
    if f == 1:
        V = p + q; a, b = p, q
        return one(locals(), v=1, q=r'이차부등식 $@E<0$의 해가 $a<x<b$일 때, $a+b$의 값은?', val=V, lo=-99, w=[(-(p + q), '두 근의 부호를 반대로 읽었다.', SG), (p * q, '두 근의 곱을 답했다.', DR), (q - p, '두 근의 차를 답했다.', DR)], sol=r'$@A@B<0$이므로 해는 $@p<x<@q$이다. 합은 $@V$이다.'.replace('@A', par(min(p, q, key=lambda v: (v != 0, v)))).replace('@B', par(max(p, q, key=lambda v: (v != 0, v)))), key='$(x-a)(x-b)<0\\;(a<b)$의 해는 $a<x<b$이다.', app='두 근의 합만 필요하면 근과 계수의 관계로 바로 구한다.')
    V = q - p + 1
    return one(locals(), v=2, q=r'이차부등식 $@E\le0$을 만족시키는 정수 $x$의 개수는?', val=V, lo=0, w=[(V - 2, '양 끝의 수를 빠뜨렸다.', '경계'), (V - 1, '두 근의 차를 답했다.', '경계')], sol=r'$@A@B\le0$이므로 $@p\le x\le@q$이다. 정수는 $@V$개이다.'.replace('@A', par(min(p, q, key=lambda v: (v != 0, v)))).replace('@B', par(max(p, q, key=lambda v: (v != 0, v)))), key='등호가 있으면 양 끝의 값도 해이다.', app='정수의 개수는 (끝 수)−(처음 수)+1이다.')


@tpl('1', CO, '합의 법칙과 곱의 법칙', 1, '곱의 법칙의 기본', sa=True)
def e_count(g):
    f = g.randrange(3)
    if f == 0:
        A, B, C = g.choice([('윗옷', '바지', '벌'), ('샌드위치', '음료', '개'), ('볼펜', '공책', '개'), ('모자', '가방', '개')]); a, b = g.sample(range(3, 10), 2); V = a * b
        return one(locals(), v=0, q=r'서로 다른 @A @a가지와 서로 다른 @B @b가지가 있다. @{AA} @{BB} 하나씩 고르는 경우의 수는?'.replace('@{AA}', J(A, '과/와')).replace('@{BB}', J(B, '을/를')), val=V, lo=1, w=[(a + b, '두 수를 더했다.', CF), (2 * a * b, '고르는 순서까지 따로 세었다.', CF)], sol=r'각각의 @A에 대하여 @{BB} 고르는 방법이 @b가지씩 있으므로 $@a\times@b=@V$이다.'.replace('@{BB}', J(B, '을/를')), key='두 일이 이어서 일어나면 경우의 수를 곱한다.', app='하나씩 모두 고르면 곱하고, 둘 중 하나만 고르면 더한다.')
    if f == 1:
        a, b, c = [g.randint(2, 5) for _ in range(3)]; V = a * b + c
        return one(locals(), v=1, q=r'A 지점에서 B 지점으로 가는 길은 @a가지, B 지점에서 C 지점으로 가는 길은 @b가지이고, B 지점을 거치지 않고 A 지점에서 C 지점으로 바로 가는 길은 @c가지이다. A 지점에서 C 지점으로 가는 경우의 수는? (단, 같은 지점을 두 번 지나지 않는다.)', val=V, lo=1, w=[(a * b, 'B 지점을 거치지 않는 길을 빠뜨렸다.', CA), (a + b + c, '이어지는 길의 수를 곱하지 않고 더했다.', CF), (a * b * c, '바로 가는 길의 수까지 곱했다.', CF)], sol=r'B 지점을 거치는 경우는 $@a\times@b=@{ab}$가지, 바로 가는 경우는 @c가지이다. 합은 $@V$이다.'.replace('@{ab}', str(a * b)), key='이어지면 곱하고, 동시에 일어나지 않으면 더한다.', app='거치는 길과 바로 가는 길로 나누어 생각한다.')
    a, b = g.sample([2, 3, 4, 5], 2); V = a * b; L1, L2 = join('abcde'[:a], '+'), join('xyzvw'[:b], '+')
    return one(locals(), v=2, q=r'다항식 $(@{L1})(@{L2})$를 전개하였을 때 생기는 서로 다른 항의 개수는?', val=V, lo=1, w=[(a + b, '두 수를 더했다.', CF), (V - 1, '항 하나를 빠뜨리고 세었다.', '세기 실수')], sol=r'앞 괄호의 @a개 항과 뒤 괄호의 @b개 항에서 하나씩 뽑아 곱하므로 $@a\times@b=@V$개이다.', key='각 괄호에서 항을 하나씩 고르는 경우의 수와 같다.', app='같은 문자가 없으면 겹치는 항이 생기지 않는다.')


@tpl('1', CO, '순열', 1, '순열의 수', sa=True)
def e_perm(g):
    f = g.randrange(3); n = g.randint(4, 9); r = g.choice([2, 3])
    if f == 0:
        V = perm(n, r); L = r'\times'.join(str(n - i) for i in range(r))
        return one(locals(), v=0, q=r'${}_@n\mathrm{P}_@r$의 값은?', val=V, lo=1, w=[(comb(n, r), '순서를 생각하지 않는 조합의 수를 구했다.', CF), (n**r, '같은 것을 여러 번 뽑을 수 있다고 보았다.', CF), (n * r, '두 수를 곱했다.', CF)], sol=r'$@L=@V$이다.', key='${}_n\\mathrm{P}_r$는 $n$부터 하나씩 작아지는 $r$개의 수의 곱이다.', app='곱하는 수의 개수가 $r$개인지 확인한다.')
    if f == 1:
        V = n; K = n * (n - 1)
        return one(locals(), v=1, q=r'등식 ${}_n\mathrm{P}_2=@K$를 만족시키는 자연수 $n$의 값은?', val=V, lo=1, w=[(n - 1, '두 수 가운데 작은 수를 답했다.', DR), (n + 1, '${}_n\\mathrm{P}_2=n(n+1)$로 보았다.', CF), (Fr(K, 2), '$@K$를 2로 나누었다.', CF)], sol=r'$n(n-1)=@K=@n\times@m$이므로 $n=@n$이다.'.replace('@m', str(n - 1)), key='${}_n\\mathrm{P}_2=n(n-1)$이다.', app='이웃한 두 자연수의 곱을 찾는다.')
    m = g.randint(5, 10); w0, r0 = g.choice([('회장 1명과 부회장 1명을', 2), ('반장, 부반장, 총무를 각각 1명씩', 3), ('첫 번째로 발표할 학생 1명과 두 번째로 발표할 학생 1명을', 2)]); V = perm(m, r0)
    return one(locals(), v=2, q=r'학생 @m명 중에서 ' + w0 + r' 뽑는 경우의 수는? (단, 한 사람이 두 가지를 맡지 않는다.)', val=V, lo=1, w=[(comb(m, r0), '맡는 일을 나누지 않고 뽑기만 했다.', CF), (m**r0, '한 사람이 두 가지를 맡는 경우까지 세었다.', CN)], sol=r'맡는 일이 서로 다르므로 순서가 있다. ${}_{@m}\mathrm{P}_@{r0}=@V$이다.', key='맡는 일이 다르면 순열로 센다.', app='뽑은 두 사람의 일을 바꾸었을 때 다른 경우이면 순열이다.')


@tpl('1', CO, '조합', 1, '조합의 수', sa=True)
def e_comb(g):
    f = g.randrange(3); n = g.randint(5, 11)
    if f == 0:
        r = g.choice([2, 3]); V = comb(n, r)
        return one(locals(), v=0, q=r'${}_{@n}\mathrm{C}_@r$의 값은?', val=V, lo=1, w=[(perm(n, r), '뽑은 것의 순서까지 세었다.', CF), (n * r, '두 수를 곱했다.', CF), (comb(n - 1, r - 1), '특정한 하나를 반드시 뽑는 경우의 수를 구했다.', CF)], sol=r'$\dfrac{@{Pn}}{@{fr}}=@V$이다.'.replace('@{Pn}', str(perm(n, r))).replace('@{fr}', str(factorial(r))), key='${}_n\\mathrm{C}_r=\\dfrac{{}_n\\mathrm{P}_r}{r!}$이다.', app='$r!$로 나누는 것을 잊지 않는다.')
    if f == 1:
        r, s = cset(g, range(2, 9), 2); V = r + s
        return one(locals(), v=1, q=r'등식 ${}_n\mathrm{C}_@r={}_n\mathrm{C}_@s$를 만족시키는 자연수 $n$의 값은?', val=V, lo=1, w=[(r * s, '두 수를 곱했다.', CF), (s, '두 수 가운데 큰 수를 답했다.', CF), (s - r, '두 수의 차를 답했다.', CF)], sol=r'$@r\ne@s$이므로 $n-@r=@s$이다. $n=@V$이다.', key='${}_n\\mathrm{C}_r={}_n\\mathrm{C}_{n-r}$이다.', app='아래 두 수의 합이 $n$이다.')
    a, b = g.randint(4, 7), g.randint(3, 6); V = comb(a, 2) * b
    return one(locals(), v=2, q=r'남학생 @a명과 여학생 @b명 중에서 남학생 2명과 여학생 1명을 뽑는 경우의 수는?', val=V, lo=1, w=[(perm(a, 2) * b, '남학생 두 명의 순서까지 세었다.', CF), (comb(a, 2) + b, '두 경우의 수를 곱하지 않고 더했다.', CF), (comb(a + b, 3), '남녀를 가리지 않고 3명을 뽑았다.', CN)], sol=r'${}_@a\mathrm{C}_2\times{}_@b\mathrm{C}_1=@{c2}\times@b=@V$이다.'.replace('@{c2}', str(comb(a, 2))), key='뽑기만 하면 조합이고, 이어지는 일은 곱한다.', app='남학생과 여학생을 따로 뽑아 곱한다.')


# ══ 1단계: 공통수학2 ══════════════════════════════
@tpl('1', GE, '평면좌표', 1, '두 점 사이의 거리와 중점', sa=True)
def e_dist(g):
    f = g.randrange(2); x, y = g.randint(-5, 6), g.randint(-5, 6)
    if f == 0:
        a, b, c = g.choice([(3, 4, 5), (4, 3, 5), (6, 8, 10), (5, 12, 13), (8, 6, 10), (12, 5, 13)]); a *= g.choice([1, -1]); b *= g.choice([1, -1]); A, B = pt_('A', x, y), pt_('B', x + a, y + b); V = c
        return one(locals(), v=0, q=r'좌표평면 위의 두 점 $@A,\; @B$ 사이의 거리는?', val=V, lo=1, w=[(abs(a) + abs(b), '좌표의 차를 그대로 더했다.', CF), (c * c, '제곱근을 구하지 않았다.', OM), (abs(abs(a) - abs(b)), '좌표의 차의 제곱을 더하지 않고 뺐다.', CF)], sol=r'$\sqrt{@!a^2+@!b^2}=\sqrt{@{cc}}=@V$이다.'.replace('@{cc}', str(c * c)), key='두 점 사이의 거리는 $\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}$이다.', app='좌표의 차부터 적는다.')
    a, b = nz(g, -5, 5), nz(g, -5, 5); A, B = pt_('A', x, y), pt_('B', x + 2 * a, y + 2 * b); p, q_ = x + a, y + b; V = p + q_
    return one(locals(), v=1, q=r'두 점 $@A,\; @B$를 잇는 선분 $\mathrm{AB}$의 중점의 좌표를 $(p,q)$라 할 때, $p+q$의 값은?', val=V, lo=-99, w=[(2 * V, '2로 나누지 않았다.', OM), (a + b, '좌표를 더하지 않고 뺐다.', CF), (p, '$p$의 값만 답했다.', DR)], sol=r'중점은 $(@p,@{q_})$이다. 합은 $@V$이다.', key='중점의 좌표는 두 좌표의 평균이다.', app='$x$좌표끼리, $y$좌표끼리 평균을 낸다.')


def pt_(n, x, y): return f'\\mathrm{{{n}}}({x},{y})'


@tpl('1', GE, '직선의 방정식', 1, '직선의 기울기와 절편', sa=True)
def e_line(g):
    f = g.randrange(2); m = nz(g, -4, 5); a, b = nz(g, -5, 5), nz(g, -7, 7); n = b - m * a
    if f == 0:
        V = n
        return one(locals(), v=0, q=r'점 $(@a,@b)$를 지나고 기울기가 $@m$인 직선의 $y$절편은?', val=V, lo=-99, w=[(b + m * a, '$x$좌표를 넣을 때 부호를 바꾸지 않았다.', SG), (b, '점의 $y$좌표를 답했다.', CF), (a - m * b, '$x$좌표와 $y$좌표를 바꾸어 넣었다.', CF)], sol=r'$y=@*mx+n$에 점의 좌표를 넣으면 $@b=@m\times@!a+n$이다. $n=@V$이다.', key='기울기가 정해지면 지나는 점으로 절편을 구한다.', app='$y$절편은 $x=0$일 때의 $y$의 값이다.')
    k = nz(g, -4, 4); c, d = a + k, b + m * k; V = m
    return one(locals(), v=1, q=r'두 점 $(@a,@b),\; (@c,@d)$를 지나는 직선의 기울기는?', val=V, lo=-99, w=[(Fr(1, m), '$x$의 차를 $y$의 차로 나누었다.', CF), (-m, '빼는 순서를 위아래에서 다르게 하였다.', SG), (m * k, '$y$의 차만 구했다.', OM)], sol=r'$\dfrac{@!d-@!b}{@!c-@!a}=\dfrac{@{mk}}{@k}=@V$이다.'.replace('@{mk}', str(m * k)), key='기울기는 $y$의 증가량을 $x$의 증가량으로 나눈 값이다.', app='분모와 분자에서 빼는 순서를 같게 한다.')


@tpl('1', GE, '원의 방정식', 1, '원의 중심과 반지름', sa=True)
def e_circ(g):
    f = g.randrange(2); a, b, r = nz(g, -5, 6), nz(g, -5, 6), g.randint(2, 7); X, Y = lin(a), lin(b, 'y')
    if f == 0:
        V = a + b + r; r2 = r * r
        return one(locals(), v=0, q=r'원 $(@X)^2+(@Y)^2=@{r2}$의 중심의 좌표를 $(a,b)$, 반지름의 길이를 $r$라 할 때, $a+b+r$의 값은?', val=V, lo=-99, w=[(-a - b + r, '중심의 좌표의 부호를 반대로 읽었다.', SG), (a + b + r2, '반지름의 제곱을 그대로 더했다.', OM), (a + b, '반지름의 길이를 더하지 않았다.', MS)], sol=r'중심은 $(@a,@b)$, 반지름의 길이는 $@r$이다. 합은 $@V$이다.', key='$(x-a)^2+(y-b)^2=r^2$의 중심은 $(a,b)$, 반지름의 길이는 $r$이다.', app='괄호 안의 부호와 중심의 부호는 반대이다.')
    p, q_ = nz(g, -4, 4), nz(g, -4, 4); V = p * p + q_ * q_; c, d = a + p, b + q_
    return one(locals(), v=1, q=r'중심이 점 $(@a,@b)$이고 점 $(@c,@d)$를 지나는 원의 방정식이 $(@X)^2+(@Y)^2=k$일 때, 상수 $k$의 값은?', val=V, lo=1, w=[(c * c + d * d, '원점에서 점까지의 거리의 제곱을 구했다.', CF), ((c + a)**2 + (d + b)**2, '좌표를 빼지 않고 더했다.', SG), (abs(p) + abs(q_), '차를 제곱하지 않고 더했다.', OM)], sol=r'$k$는 반지름의 길이의 제곱이다. $@!p^2+@!{q_}^2=@V$이다.', key='원 위의 점과 중심 사이의 거리가 반지름의 길이이다.', app='지나는 점의 좌표를 방정식에 바로 넣는다.')


@tpl('1', GE, '도형의 이동', 1, '점의 평행이동과 대칭이동', sa=True)
def e_move(g):
    f = g.randrange(2); x, y = nz(g, -6, 7), nz(g, -6, 7)
    if f == 0:
        a, b = nz(g, -5, 5), nz(g, -5, 5); p, q_ = x + a, y + b; V = p + q_
        return one(locals(), v=0, q=r'점 $(@x,@y)$를 $x$축의 방향으로 $@a$만큼, $y$축의 방향으로 $@b$만큼 평행이동한 점의 좌표를 $(p,q)$라 할 때, $p+q$의 값은?', val=V, lo=-99, w=[(x - a + y - b, '이동한 만큼을 더하지 않고 뺐다.', SG), (x + b + y - a, '두 방향의 이동 가운데 하나의 부호를 반대로 썼다.', SG), (p, '$p$의 값만 답했다.', DR)], sol=r'옮긴 점은 $(@p,@{q_})$이다. 합은 $@V$이다.', key='점을 평행이동하면 좌표에 이동한 만큼을 더한다.', app='점의 이동은 더하고, 도형의 방정식의 이동은 빼서 넣는다.')
    k = g.randrange(4); t, (p, q_), wh = [('$x$축', (x, -y), '$y$좌표의 부호만'), ('$y$축', (-x, y), '$x$좌표의 부호만'), ('원점', (-x, -y), '두 좌표의 부호를 모두'), ('직선 $y=x$', (y, x), '두 좌표의 자리를')][k]; V = p - q_
    if len({x - y, y - x, -x - y, x + y}) < 4: raise Reject
    return one(locals(), v=1, q=r'점 $(@x,@y)$를 @{TT} 대하여 대칭이동한 점의 좌표를 $(p,q)$라 할 때, $p-q$의 값은?'.replace('@{TT}', t + '에'), val=V, lo=-99, nosort=False, w=[(o, y_, CF) for o, y_ in ((x + y, '$x$축에 대하여 대칭이동했다.'), (-x - y, '$y$축에 대하여 대칭이동했다.'), (y - x, '원점이나 직선 $y=x$에 대하여 대칭이동했다.'), (x - y, '점을 옮기지 않았다.')) if o != V], sol=r'@{wh} 바꾸면 되므로 옮긴 점은 $(@p,@{q_})$이다. 값은 $@V$이다.', key='$x$축은 $y$의 부호를, $y$축은 $x$의 부호를, 원점은 둘 다, 직선 $y=x$는 자리를 바꾼다.', app='점을 어림하여 찍어 보면 부호를 확인할 수 있다.')


@tpl('1', SE, '집합', 1, '집합의 원소의 개수', sa=True)
def e_set(g):
    f = g.randrange(3)
    if f == 0:
        a, b, c = g.randint(8, 30), g.randint(8, 30), g.randint(2, 7); V = a + b - c
        return one(locals(), v=0, q=r'두 집합 $A, B$에 대하여 $n(A)=@a,\; n(B)=@b,\; n(A\cap B)=@c$일 때, $n(A\cup B)$의 값은?', val=V, lo=1, w=[(a + b, '겹친 부분을 빼지 않았다.', '중복 처리'), (a + b - 2 * c, '겹친 부분을 두 번 뺐다.', '중복 처리'), (a + b + c, '겹친 부분을 빼지 않고 더했다.', SG)], sol=r'$@a+@b-@c=@V$이다.', key='$n(A\\cup B)=n(A)+n(B)-n(A\\cap B)$이다.', app='두 번 센 부분을 한 번 뺀다.')
    if f == 1:
        U = range(1, 11); A, B = cset(g, U, 5), cset(g, U, 4); I = [x for x in A if x in B]; D = [x for x in A if x not in B]
        if len(I) < 2 or len(D) < 2: raise Reject
        k = g.randrange(2); V = sum(I) if k == 0 else sum(D); L1, L2 = join(A), join(B)
        return one(locals(), v=1, q=r'두 집합 $A=\{@{L1}\},\; B=\{@{L2}\}$에 대하여 집합 ' + [r'$A\cap B$', r'$A-B$'][k] + '의 모든 원소의 합은?', val=V, lo=1, w=[(sum(set(A) | set(B)), '합집합의 원소를 더했다.', DR), (sum(D) if k == 0 else sum(I), '차집합의 원소를 더했다.' if k == 0 else '교집합의 원소를 더했다.', DR), (len(I) if k == 0 else len(D), '원소의 개수를 답했다.', DR)], sol=r'이 집합은 $\{' + join(I if k == 0 else D) + r'\}$이므로 합은 $@V$이다.', key='교집합은 두 집합에 모두 있는 원소, 차집합 $A-B$는 $A$에만 있는 원소의 모임이다.', app='두 집합에서 같은 원소에 표시한 뒤 고른다.')
    n = g.randint(3, 8); V = 2**n; A = cset(g, range(1, 13), n); L_ = join(A)
    return one(locals(), v=2, q=r'집합 $A=\{@{L_}\}$의 부분집합의 개수는?', val=V, lo=1, w=[(2 * n, '$2$를 거듭제곱하지 않고 원소의 개수에 $2$를 곱했다.', CF), (V - 1, '공집합 또는 자기 자신을 빠뜨렸다.', CA), (n * n, '원소의 개수를 제곱했다.', CF)], sol=r'원소가 @n개이므로 $2^@n=@V$이다.', key='원소가 $n$개인 집합의 부분집합은 $2^n$개이다.', app='원소마다 넣거나 넣지 않는 두 가지가 있다.')


@tpl('1', SE, '명제', 1, '진리집합과 대우')
def e_prop(g):
    if g.random() < .5:
        n = g.randint(8, 20); k = g.choice([2, 3, 4, 5]); m = g.randrange(2); xs = [x for x in range(1, n + 1) if (x % k == 0 if m == 0 else n and x % k == 1)]; V = sum(xs) if g.random() < .5 else len(xs); s = V == sum(xs); c = [f'${k}$의 배수이다', f'${k}$로 나눈 나머지가 $1$이다'][m]; sb = ['$x$는 ', '$x$를 '][m]; L_ = join(xs)
        if len(xs) < 2 or sum(xs) == len(xs): raise Reject
        return one(locals(), v=0, q=r'전체집합 $U=\{x\,|\,x$는 $@n$ 이하의 자연수$\}$에 대하여 조건 ‘' + sb + c + '.’의 진리집합의 모든 원소의 ' + ('합은?' if s else '개수는?'), val=V, lo=1, w=[(len(xs) if s else sum(xs), '원소의 합과 개수를 바꾸어 답했다.', DR), (sum(range(1, n + 1)) - V if s else n - V, '조건을 만족시키지 않는 원소를 셈했다.', DR), (V - xs[-1] if s else V - 1, '마지막 원소를 빠뜨렸다.', MS)], sol=r'진리집합은 $\{@{L_}\}$이다. 답은 $@V$이다.', key='진리집합은 조건을 참이 되게 하는 원소의 모임이다.', app='전체집합의 범위를 먼저 확인하고 원소를 늘어놓는다.')
    a, b, na, nb = g.choice([('$x=2$', '$x^2=4$', '$x\\ne2$', '$x^2\\ne4$'), ('$x>3$', '$x>1$', '$x\\le3$', '$x\\le1$'), ('$a=0$', '$ab=0$', '$a\\ne0$', '$ab\\ne0$'), ('$x=y$', '$x^2=y^2$', '$x\\ne y$', '$x^2\\ne y^2$'), ('$x=-1$', '$x^3=-1$', '$x\\ne-1$', '$x^3\\ne-1$'), ('$x\\ge5$', '$x\\ge2$', '$x<5$', '$x<2$'), ('$a>0$이고 $b>0$', '$ab>0$', '$a\\le0$ 또는 $b\\le0$', '$ab\\le0$'), ('$a=0$ 또는 $b=0$', '$ab=0$', '$a\\ne0$이고 $b\\ne0$', '$ab\\ne0$'), ('$x+y>4$', '$x>2$ 또는 $y>2$', '$x+y\\le4$', '$x\\le2$이고 $y\\le2$'), ('$x<-2$', '$x^2>4$', '$x\\ge-2$', '$x^2\\le4$')])
    I = lambda p, r: p + '이면 ' + r + '이다.'
    return one(locals(), v=1, q='두 실수에 관한 명제 ‘' .replace('두 실수에 관한 ', '') + I(a, b) + '’의 대우는?', val=I(nb, na), w=[(I(b, a), '역을 골랐다.', CF), (I(na, nb), '가정과 결론을 바꾸지 않고 부정만 했다.', CF), (I(a, nb), '결론만 부정했다.', CF), (I(b, na), '결론을 부정하지 않고 자리만 바꾸었다.', CF)], sol='명제 ‘$p$이면 $q$이다.’의 대우는 ‘$q$가 아니면 $p$가 아니다.’이다.', key='대우는 가정과 결론을 각각 부정하고 자리를 바꾼 명제이다.', app='‘이고’를 부정하면 ‘또는’이 되고, 부등호를 부정하면 등호가 붙거나 없어진다.')


@tpl('1', FN, '함수', 1, '합성함수와 역함수의 값', sa=True)
def e_fn(g):
    f = g.randrange(2); a, b = nz(g, -4, 5), nz(g, -7, 7); X = P([a, b])
    if f == 0:
        c, k = nz(g, -5, 6), nz(g, -3, 4); G_ = P([1, 0, c]); u = k * k + c; V = a * u + b; z = a * k + b
        return one(locals(), v=0, q=r'두 함수 $f(x)=@X,\; g(x)=@{G_}$에 대하여 $(f\circ g)(@k)$의 값은?', val=V, lo=-999, w=[(z * z + c, '$g(f(x))$의 값을 구했다.', CF), (z * u, '두 함숫값을 곱했다.', CF), (u, '$g$의 값에서 멈추었다.', OM)], sol=r'$g(@k)=@u$이고 $f(@u)=@V$이다.', key='$(f\\circ g)(x)=f(g(x))$이므로 $g$부터 계산한다.', app='오른쪽에 적힌 함수부터 차례로 넣는다.')
    k = nz(g, -6, 7); y = a * k + b; V = k
    return one(locals(), v=1, q=r'함수 $f(x)=@X$에 대하여 $f^{-1}(@y)$의 값은?', val=V, lo=-99, w=[(a * y + b, '역함수가 아니라 $f$의 값을 구했다.', DR), (Fr(1, y) if y else -k, '역함수를 역수로 보았다.' if y else FILL, CF), (Fr(y + b, a), '상수항을 옮길 때 부호를 바꾸지 않았다.', SG)], sol=r'$f(x)=@y$가 되는 $x$를 찾는다. $@X=@y$에서 $x=@V$이다.', key='$f^{-1}(b)=a$이면 $f(a)=b$이다.', app='역함수의 식을 구하지 않고 방정식을 푼다.')


@tpl('1', FN, '유리함수', 1, '유리함수의 함숫값과 지나는 점', sa=True)
def e_rat(g):
    p, q = nz(g, -5, 5), nz(g, -6, 6); d = g.choice([1, 2, 3, -1, -2, -3]); m = nz(g, -5, 6); k = d * m; x = p + d; X = lin(p); f = g.randrange(2); Q = co(q, ''); kk = ('-' if k < 0 else '') + f'\\dfrac{{{abs(k)}}}{{{X}}}'
    if x == 0: raise Reject
    y = m + q
    if f == 0:
        V = y; return one(locals(), v=0, q=r'함수 $f(x)=@{kk}@Q$에 대하여 $f(@x)$의 값은?', val=V, lo=-99, w=[(m, '뒤에 있는 상수를 더하지 않았다.', MS), (m - q, '상수의 부호를 반대로 썼다.', SG), (Fr(k, x) + q, '분모에 있는 상수를 쓰지 않았다.', OM)], sol=r'$\dfrac{@k}{@d}@Q=@V$이다.', key='$x$의 값을 분모에 먼저 넣는다.', app='분모가 0이 되는 값은 넣을 수 없다.')
    V = k; return one(locals(), v=1, q=r'함수 $y=\dfrac{k}{@X}@Q$의 그래프가 점 $(@x,@y)$를 지날 때, 상수 $k$의 값은?', val=V, lo=-99, w=[(d * y, '뒤에 있는 상수를 옮기지 않았다.', MS), (m, '분모의 값을 곱하지 않았다.', OM), (-k, '분모의 부호를 반대로 썼다.', SG)], sol=r'$@y=\dfrac{k}{@d}@Q$에서 $\dfrac{k}{@d}=@m$이다. $k=@V$이다.' if d != 1 else r'$@y=k@Q$에서 $k=@V$이다.', key='그래프가 지나는 점의 좌표는 식을 참이 되게 한다.', app='상수를 먼저 옮긴 뒤 분모를 곱한다.')


@tpl('1', FN, '무리함수', 1, '무리함수의 함숫값과 지나는 점', sa=True)
def e_irr(g):
    a, b = nz(g, -6, 6), nz(g, -6, 6); r = g.randint(1, 5); x = r * r + a; X = lin(a); B = co(b, ''); y = r + b; f = g.randrange(2)
    if f == 0:
        V = y; return one(locals(), v=0, q=r'함수 $f(x)=\sqrt{@X}@B$에 대하여 $f(@x)$의 값은?', val=V, lo=-99, w=[(r * r + b, '제곱근을 구하지 않았다.', OM), (r, '뒤에 있는 상수를 더하지 않았다.', MS), (r - b, '상수의 부호를 반대로 썼다.', SG)], sol=r'$\sqrt{@{rr}}@B=@V$이다.'.replace('@{rr}', str(r * r)), key='근호 안의 값을 먼저 계산한다.', app='제곱근 기호는 0 이상의 값만 나타낸다.')
    V = a + b; return one(locals(), v=1, q=r'함수 $y=\sqrt{@X}@B$의 그래프는 함수 $y=\sqrt x$의 그래프를 $x$축의 방향으로 $a$만큼, $y$축의 방향으로 $b$만큼 평행이동한 것이다. $a+b$의 값은?', val=V, lo=-99, w=[(b - a, '$x$축의 방향으로 이동한 만큼의 부호를 반대로 읽었다.', SG), (a, '$a$의 값만 답했다.', DR), (b, '$b$의 값만 답했다.', DR)], sol=r'$a=@a,\; b=@b$이므로 합은 $@V$이다.', key='$y=\\sqrt{x-a}+b$는 $x$축으로 $a$, $y$축으로 $b$만큼 옮긴 것이다.', app='근호 안의 부호와 이동 방향은 반대이다.')


# ══ 1단계: 대수 ══════════════════════════════════
G2, G3 = '23', '3'


@tpl(G2, EL, '지수함수와 로그함수의 활용', 1, '지수방정식·로그방정식의 기본', sa=True)
def e_expeq(g):
    f = g.randrange(3); a = g.choice([2, 3, 5])
    if f == 0:
        b, k = nz(g, -5, 5), g.randint(1, 4 if a == 2 else 3); X, N = lin(b), a**k; V = k + b
        return one(locals(), v=0, q=r'방정식 $@a^{@X}=@N$을 만족시키는 실수 $x$의 값은?', val=V, lo=-99, w=[(k - b, '지수에 있는 상수를 옮길 때 부호를 바꾸지 않았다.', SG), (k, '지수에 있는 상수를 쓰지 않았다.', OM), (Fr(N, a), '$@N$을 $@a$로 나누었다.', CF)], sol=r'$@N=@a^@k$이므로 $@X=@k$이다. $x=@V$이다.', key='밑을 같게 하면 지수끼리 같다.', app='오른쪽 수를 왼쪽 밑의 거듭제곱으로 고친다.')
    if f == 1:
        b, k = nz(g, -6, 6), g.randint(1, 4 if a == 2 else 2); N = a**k; V = N + b; X = lin(b)
        return one(locals(), v=1, q=r'방정식 $\log_@a(@X)=@k$를 만족시키는 실수 $x$의 값은?', val=V, lo=-99, w=[(a * k + b, '$@a^@k$를 $@a\\times@k$로 계산했다.' if a * k != N else FILL, CF), (k**a + b, '밑과 지수를 바꾸었다.', CF), (N - b, '상수를 옮길 때 부호를 바꾸지 않았다.', SG)], sol=r'$@X=@a^@k=@N$에서 $x=@V$이다.', key='$\\log_a b=c$이면 $b=a^c$이다.', app='구한 값이 진수를 양수로 만드는지 확인한다.')
    m, k = g.randint(2, 4), g.randint(1, 5); c = nz(g, -6, 6); V = Fr(c, m - 1); N = a**m; X = P([1, c]) if c else 'x'
    return one(locals(), v=2, q=r'방정식 $@N^x=@a^{@X}$을 만족시키는 실수 $x$의 값은?', val=V, lo=-99, w=[(Fr(c, m + 1), '항을 옮길 때 부호를 바꾸지 않았다.', SG), (Fr(c, m), '오른쪽의 $x$를 옮기지 않았다.', MS), (-V, '상수의 부호를 반대로 썼다.', SG)], sol=r'$@N^x=@a^{@{m}x}$이므로 $@{m}x=@X$이다. $x=@V$이다.', key='양쪽을 같은 밑으로 고친다.', app='밑이 다르면 작은 밑으로 맞춘다.')


@tpl(G2, EL, '지수함수와 로그함수', 1, '지수함수·로그함수의 그래프가 지나는 점', sa=True)
def e_expfn(g):
    f = g.randrange(2); a = g.choice([2, 3, 4, 5]); c = nz(g, -7, 9); k = g.choice([1, 2, 3] if a < 4 else [1, 2]); C = co(c, '')
    if f == 0:
        y = a**k + c; V = c; return one(locals(), v=0, q=r'함수 $y=@a^x+c$의 그래프가 점 $(@k,@y)$를 지날 때, 상수 $c$의 값은?', val=V, lo=-99, w=[(y - a * k, '$@a^@k$를 $@a\\times@k$로 계산했다.' if a * k != a**k else FILL, CF), (y, '점의 $y$좌표를 그대로 답했다.', DR), (-c, '항을 옮길 때 부호를 바꾸지 않았다.', SG)], sol=r'$@y=@a^@k+c=@N+c$에서 $c=@V$이다.'.replace('@N', str(a**k)), key='지나는 점의 좌표를 식에 넣는다.', app='거듭제곱을 먼저 계산한다.')
    p = nz(g, -5, 6); X = lin(p); x = a**k + p; V = x
    return one(locals(), v=1, q=r'함수 $y=\log_@a(@X)@C$의 그래프가 점 $(m,@{kc})$를 지날 때, 상수 $m$의 값은?'.replace('@{kc}', str(k + c)), val=V, lo=-99, w=[(a**k - p, '진수에 있는 상수의 부호를 바꾸지 않고 옮겼다.', SG), (a**k, '진수에 있는 상수를 쓰지 않았다.', OM), (a * k + p, '$@a^@k$를 $@a\\times@k$로 계산했다.' if a * k != a**k else FILL, CF)], sol=r'$\log_@a(' + (f'm{co(-p, "")}') + r')=@k$이므로 $' + (f'm{co(-p, "")}') + r'=@N$이다. $m=@V$이다.'.replace('@N', str(a**k)), key='로그의 값이 정해지면 진수를 거듭제곱으로 쓴다.', app='로그 밖의 상수를 먼저 옮긴다.')


@tpl(G2, TR, '삼각함수', 1, '특수한 각의 삼각함수')
def e_trig(g):
    H, Q3, Q2 = Fr(1, 2), (Fr(1, 2), 3), (Fr(1, 2), 2); T_ = [('\\sin\\dfrac{\\pi}{6}', H, 1), ('\\cos\\dfrac{\\pi}{3}', H, 1), ('\\sin\\dfrac{5\\pi}{6}', H, 1), ('\\cos\\dfrac{2\\pi}{3}', -H, 1), ('\\sin\\dfrac{7\\pi}{6}', -H, 1), ('\\tan\\dfrac{\\pi}{4}', Fr(1), 1), ('\\tan\\dfrac{3\\pi}{4}', Fr(-1), 1), ('\\cos\\pi', Fr(-1), 1), ('\\sin\\dfrac{\\pi}{2}', Fr(1), 1), ('\\cos\\dfrac{5\\pi}{3}', H, 1), ('\\sin\\dfrac{11\\pi}{6}', -H, 1), ('\\tan\\dfrac{5\\pi}{4}', Fr(1), 1), ('\\cos\\dfrac{4\\pi}{3}', -H, 1), ('\\cos0', Fr(1), 1), ('\\sin\\dfrac{3\\pi}{2}', Fr(-1), 1)]
    a, b = g.sample(T_, 2); s = g.choice([1, -1]); m = g.choice([1, 2, 4]); V = m * a[1] + s * b[1]; A, B = ('' if m == 1 else str(m)) + a[0], b[0]; sg = '+' if s > 0 else '-'; va, vb = F(a[1]), F(b[1]); vb = f'\\left({vb}\\right)' if b[1] < 0 else vb; va = f'\\left({va}\\right)' if a[1] < 0 and m > 1 else va; mm = '' if m == 1 else f'{m}\\times '
    e1 = eval_trig(a[0]); e2 = eval_trig(b[0]); must(close(m * e1 + s * e2, V))
    return one(locals(), v=0, step=Fr(1, 2), q=r'$@A@{sg}@B$의 값은?', val=V, lo=-9, w=[(-V, '각이 놓인 사분면의 부호를 모두 반대로 읽었다.', SG), (m * a[1] - s * b[1], '두 번째 값의 부호를 반대로 썼다.', SG), (s * b[1] - m * a[1], '첫 번째 값의 부호를 반대로 썼다.', SG), (a[1] * m, '첫 번째 값만 구했다.', MS)], sol=r'$@{mm}@{va}@{sg}@{vb}=@V$이다.', key='동경이 놓인 사분면에서 부호를 정하고, 크기는 예각의 값과 같다.', app='단위원 위의 점의 $x$좌표가 코사인, $y$좌표가 사인이다.')


def eval_trig(s):
    m = re.match(r'\\(sin|cos|tan)(?:\\dfrac\{(\d*)\\pi\}\{(\d+)\}|(\\pi)|0)', s); x = 0 if s.endswith('cos0') else math.pi if m[4] else int(m[2] or 1) * math.pi / int(m[3])
    return getattr(math, m[1])(x)


@tpl(G2, TR, '삼각함수', 1, '호도법', sa=True)
def e_rad(g):
    d = g.choice([12, 15, 18, 20, 24, 30, 36, 40, 45, 50, 54, 60, 72, 75, 80, 90, 105, 108, 120, 135, 140, 144, 150, 160, 162, 165, 210, 225, 240, 252, 270, 300, 315, 330]); k = Fr(d, 180); p, q_ = k.numerator, k.denominator; V = p + q_; n = co(p, '\\pi', True)
    if g.random() < .5:
        return one(locals(), v=0, q=r'$@d^\circ=\dfrac{q}{p}\pi$일 때, $p+q$의 값은? (단, $p$와 $q$는 서로소인 자연수이다.)', val=V, lo=2, w=[((lambda z: z.numerator + z.denominator)(Fr(d, 360)), '$360^\\circ$를 $\\pi$로 보았다.', CF), (q_, '$p$의 값만 답했다.', DR), (abs(q_ - p) or 1, '두 수를 더하지 않고 뺐다.', DR)], sol=r'$180^\circ=\pi$이므로 $@d^\circ=\dfrac{@d}{180}\pi=\dfrac{@p}{@{q_}}\pi$이다. 합은 $@V$이다.', key='$180^\\circ$가 $\\pi$(라디안)이다.', app='각을 180으로 나눈 분수에 $\\pi$를 붙인다.')
    V = d; return one(locals(), v=1, q=r'$\dfrac{@n}{@{q_}}$를 육십분법으로 나타내면 $a^\circ$이다. $a$의 값은?', val=V, lo=1, w=[(2 * d, '$\\pi$를 $360^\\circ$로 보았다.', CF), (Fr(180, q_), '분자를 곱하지 않았다.', OM), (180 - d if d < 180 else 360 - d, '보각이나 남은 각을 답했다.', DR)], sol=r'$\dfrac{@p}{@{q_}}\times180=@V$이다.', key='$\\pi$ 자리에 $180^\\circ$를 넣는다.', app='$180$을 분모로 먼저 나눈다.')


@tpl(G2, TR, '삼각함수의 그래프', 1, '삼각함수의 최댓값과 주기', sa=True)
def e_trigg(g):
    f = g.randrange(2); a, c, b = g.choice([2, 3, 4, 5, 6, -2, -3, -4]), nz(g, -6, 7), g.choice([1, 2, 3, 4, 5, 6]); t = g.choice(['\\sin', '\\cos']); B = co(b, 'x', True); C = co(c, '')
    if f == 0:
        k = g.randrange(2); V = abs(a) + c if k == 0 else c - abs(a)
        return one(locals(), v=0, q=r'함수 $y=@a@t @B@C$의 ' + ['최댓값', '최솟값'][k] + '은?', val=V, lo=-99, w=[(c - abs(a) if k == 0 else c + abs(a), '최댓값과 최솟값을 바꾸어 답했다.', DR), (abs(a) if k == 0 else -abs(a), '뒤에 있는 상수를 더하지 않았다.', MS), ((-1 if k == 0 else 1) * c + abs(a), '상수의 부호를 반대로 썼다.', SG), (abs(a) * b + c, '$x$의 계수까지 곱했다.' if b > 1 else FILL, CF)], sol=r'$@t @B$의 값은 $-1$부터 $1$까지이므로 ' + ['최댓값', '최솟값'][k] + r'은 $@V$이다.', key='$y=a\\sin bx+c$의 최댓값은 $|a|+c$, 최솟값은 $-|a|+c$이다.', app='$b$는 주기만 바꾸고 최댓값에는 영향을 주지 않는다.')
    p, q_ = g.choice([(1, 2), (1, 3), (2, 3), (1, 4), (3, 2), (4, 3), (2, 1), (3, 1), (4, 1), (1, 1), (2, 5), (1, 5), (1, 6)]); T_ = Fr(2 * q_, p); V = T_; E = f'\\dfrac{{{co(p, "x", True)}}}{{{q_}}}' if q_ > 1 else co(p, 'x', True)
    return one(locals(), v=1, q=r'함수 $y=@a@t @E@C$의 주기를 $k\pi$라 할 때, 상수 $k$의 값은?', val=V, lo=0, w=[(Fr(q_, p), '$\\pi$를 주기로 하는 함수로 보았다.', CF), (Fr(2 * p, q_), '$x$의 계수로 나누지 않고 곱했다.', CF), (2, '$x$의 계수를 쓰지 않았다.', OM)], sol=r'$x$의 계수가 $@{pq_}$이므로 주기는 $2\pi\div@{pq_}=@T\pi$이다.'.replace('@{pq_}', F(Fr(p, q_))).replace('@T', '' if T_ == 1 else F(T_)), key='$y=\\sin bx$와 $y=\\cos bx$의 주기는 $\\dfrac{2\\pi}{|b|}$이다.', app='앞에 곱한 수와 더한 상수는 주기를 바꾸지 않는다.')


@tpl(G2, TR, '사인법칙과 코사인법칙', 1, '사인법칙·코사인법칙의 기본', sa=True)
def e_sin(g):
    f = g.randrange(2)
    if f == 0:
        r = g.randint(2, 15); d, s = g.choice([(30, '\\dfrac12'), (150, '\\dfrac12')]); a = r; V = r
        return one(locals(), v=0, q=r'삼각형 $\mathrm{ABC}$에서 $\overline{\mathrm{BC}}=@a$이고 $\angle\mathrm{A}=@d^\circ$일 때, 삼각형 $\mathrm{ABC}$의 외접원의 반지름의 길이는?', val=V, lo=1, w=[(2 * r, '외접원의 지름을 답했다.', DR), (Fr(r, 2), '$\\sin$의 값을 나누지 않고 곱했다.', CF), (4 * r, '지름을 구한 뒤 2를 나누지 않고 곱했다.', CF)], sol=r'$\dfrac{@a}{\sin@d^\circ}=2R$이고 $\sin@d^\circ=@s$이다. $2R=@{dd}$이므로 $R=@V$이다.'.replace('@{dd}', str(2 * r)), key='$\\dfrac{a}{\\sin A}=2R$이다.', app='구한 값이 지름인지 반지름인지 확인한다.')
    b, c = g.randint(2, 9), g.randint(2, 9); d, k = g.choice([(60, 1), (120, -1)]); A2 = b * b + c * c - k * b * c; a = isqrt(A2); V = A2
    return one(locals(), v=1, q=r'삼각형 $\mathrm{ABC}$에서 $\overline{\mathrm{AB}}=@c,\; \overline{\mathrm{AC}}=@b$이고 $\angle\mathrm{A}=@d^\circ$일 때, $\overline{\mathrm{BC}}^2$의 값은?', val=V, lo=1, w=[(b * b + c * c + k * b * c, '$\\cos@d^\\circ$의 부호를 반대로 썼다.', SG), (b * b + c * c, '직각삼각형으로 보고 피타고라스 정리를 썼다.', CF), (b * b + c * c - 2 * k * b * c, '$\\cos$의 값을 곱하지 않았다.', OM)], sol=r'$@c^2+@b^2-2\times@c\times@b\times' + ('\\dfrac12' if k > 0 else '\\left(-\\dfrac12\\right)') + r'=@V$이다.', key='$a^2=b^2+c^2-2bc\\cos A$이다.', app='$\\cos120^\\circ$는 음수이므로 뺄셈이 덧셈이 된다.')


@tpl(G2, SQ, '등차수열과 등비수열', 1, '등차수열·등비수열의 항', sa=True)
def e_ar(g):
    f = g.randrange(3); a = nz(g, -9, 12); d = nz(g, -5, 6)
    if f == 0:
        n = g.randint(5, 12); V = a + (n - 1) * d; D = a + d
        return one(locals(), v=0, q=r'등차수열 $\{a_n\}$에 대하여 $a_1=@a,\; a_2=@D$일 때, $a_{@n}$의 값은?', val=V, lo=-999, w=[(a + n * d, '공차를 한 번 더 더했다.', '한 칸 밀림'), (a + (n - 2) * d, '공차를 한 번 덜 더했다.', '한 칸 밀림'), ((n - 1) * d, '첫째항을 더하지 않았다.', MS)], sol=r'공차가 $@d$이므로 $a_{@n}=@a+@{n1}\times@!d=@V$이다.'.replace('@{n1}', str(n - 1)), key='$a_n=a_1+(n-1)d$이다.', app='공차를 더하는 횟수는 항의 번호보다 하나 작다.')
    if f == 1:
        a = nz(g, -4, 7); r = g.choice([2, 3, -2, 4]); n = g.randint(3, 6 if abs(r) == 2 else 4); V = a * r**(n - 1); D = a * r
        return one(locals(), v=1, q=r'등비수열 $\{a_n\}$에 대하여 $a_1=@a,\; a_2=@D$일 때, $a_@n$의 값은?', val=V, lo=-999, w=[(a * r**n, '공비를 한 번 더 곱했다.', '한 칸 밀림'), (a * r**(n - 2), '공비를 한 번 덜 곱했다.', '한 칸 밀림'), (a + (n - 1) * (D - a), '등차수열로 보고 구했다.', CF)], sol=r'공비가 $@r$이므로 $a_@n=@a\times@!r^@{n1}=@V$이다.'.replace('@{n1}', str(n - 1)), key='$a_n=a_1r^{n-1}$이다.', app='공비를 곱하는 횟수는 항의 번호보다 하나 작다.')
    m, k = g.randint(2, 5), g.randint(2, 5); p = a; n = m + k; q_ = a + k * d; V = d
    return one(locals(), v=2, q=r'등차수열 $\{a_n\}$에 대하여 $a_@m=@p,\; a_@n=@{q_}$일 때, 수열 $\{a_n\}$의 공차는?', val=V, lo=-99, w=[(k * d, '항의 번호의 차로 나누지 않았다.', OM), (-d, '빼는 순서를 바꾸었다.', SG), (Fr(k * d, n), '항의 번호의 차가 아니라 번호로 나누었다.', CF)], sol=r'$a_@n-a_@m=@kd$이고 그 값은 $@{kd}$이다. $d=@V$이다.'.replace('@{kd}', str(k * d)), key='$a_n-a_m=(n-m)d$이다.', app='첫째항을 구하지 않고 두 항의 차를 쓴다.')


@tpl(G2, SQ, '수열의 합', 1, '합의 기호의 기본 성질', sa=True)
def e_sig(g):
    f = g.randrange(2); n = g.choice([5, 6, 8, 10, 12, 20])
    if f == 0:
        A, B = g.randint(3, 20), g.randint(2, 20); p, q_, c = g.choice([1, 2, 3]), g.choice([1, 2, -1, -2, 3]), nz(g, -3, 4); V = p * A + q_ * B + c * n; E = f'{co(p, "a_k", True)}{co(q_, "b_k")}{co(c, "")}'
        return one(locals(), v=0, q=r'두 수열 $\{a_n\}, \{b_n\}$에 대하여 $\displaystyle\sum_{k=1}^{@n}a_k=@A,\; \sum_{k=1}^{@n}b_k=@B$일 때, $\displaystyle\sum_{k=1}^{@n}(@E)$의 값은?', val=V, lo=-999, w=[(p * A + q_ * B + c, '상수를 한 번만 더했다.', CF), (p * A + q_ * B, '상수의 합을 빠뜨렸다.', MS), (p * A - q_ * B + c * n, '$b_k$ 앞의 부호를 반대로 썼다.', SG)], sol=r'$@{pA}@{qB}@{cn}=@V$이다.'.replace('@{pA}', f'{p}\\times{A}' if p > 1 else str(A)).replace('@{qB}', f'{"+" if q_ > 0 else "-"}' + (f'{abs(q_)}\\times{B}' if abs(q_) > 1 else str(B))).replace('@{cn}', f'{"+" if c > 0 else "-"}{abs(c)}\\times{n}'), key='상수 $c$를 $n$번 더하면 $cn$이다.', app='합을 나누어 계산하고 상수는 항의 개수만큼 더한다.')
    a, b = g.choice([1, 2, 3, 4]), nz(g, -5, 6); V = a * n * (n + 1) // 2 + b * n; E = P([a, b], 'k'); must(V == sum(a * k + b for k in range(1, n + 1)))
    return one(locals(), v=1, q=r'$\displaystyle\sum_{k=1}^{@n}(@E)$의 값은?', val=V, lo=-999, w=[(a * n * (n + 1) // 2 + b, '상수를 한 번만 더했다.', CF), (a * n + b, '마지막 항만 구했다.', DR), (a * n * (n - 1) // 2 + b * n, '자연수의 합의 공식에서 $n+1$ 대신 $n-1$을 곱했다.', CF)], sol=r'$@*a\dfrac{@n\times@{n1}}{2}@{bs}@{ab}\times@n=@V$이다.'.replace('@*a', '' if a == 1 else f'{a}\\times').replace('@{n1}', str(n + 1)).replace('@{bs}', '+' if b > 0 else '-').replace('@{ab}', str(abs(b))), key='$\\displaystyle\\sum_{k=1}^{n}k=\\dfrac{n(n+1)}2$이다.', app='등차수열의 합으로 보고 첫째항과 끝항의 평균에 항의 개수를 곱해도 된다.')


@tpl(G2, SQ, '수학적 귀납법', 1, '귀납적 정의에서 항 구하기', sa=True)
def e_rec(g):
    f = g.randrange(3); a = nz(g, -3, 6); m = g.choice([4, 5]); p, c = g.choice([2, 3]), nz(g, -4, 5)
    R_ = [lambda n, x: p * x + c, lambda n, x: x + c * n, lambda n, x: c * 1 - x][f]; E = [f'{p}a_n{co(c, "")}', f'a_n{co(c, "n")}', f'-a_n{co(c, "")}'][f]; xs = [a]
    for i in range(1, m): xs.append(R_(i, xs[-1]))
    V = xs[-1]; L_ = '$, $'.join(f'a_{i + 1}={x}' for i, x in enumerate(xs) if i); nx = R_(m, V)
    if len(set(xs)) < 2 or abs(V) > 400: raise Reject
    return one(locals(), v=f, q=r'수열 $\{a_n\}$이 $a_1=@a$이고 모든 자연수 $n$에 대하여 $a_{n+1}=@E$를 만족시킬 때, $a_@m$의 값은?', val=V, lo=-999, w=[(xs[-2], '한 항 앞의 값을 답했다.', '한 칸 밀림'), (nx, '한 항 뒤의 값을 답했다.', '한 칸 밀림'), (sum(xs), '첫째항부터 모두 더했다.', DR)], sol=r'차례로 구하면 $@{L_}$이다.', key='앞의 항을 식에 넣어 다음 항을 차례로 구한다.', app='$n=1$을 넣으면 $a_2$가 나온다는 것을 확인하고 시작한다.')


# ══ 1단계: 미적분Ⅰ ═══════════════════════════════
@tpl(G2, LM, '함수의 극한', 1, '함수의 극한의 기본 계산', sa=True)
def e_lim(g):
    f = g.randrange(2)
    if f == 0:
        a, c = nz(g, -9, 9), g.choice([1, 2, 3, 4, 5]); b, d, e = nz(g, -7, 7), nz(g, -7, 7), nz(g, -7, 7); V = Fr(a, c); A, B = P([a, b, 0]), P([c, 0, d])
        return one(locals(), v=0, q=r'$\displaystyle\lim_{x\to\infty}\dfrac{@A}{@B}$의 값은?', val=V, lo=-99, w=[(0, '분모가 한없이 커지므로 0이라고 보았다.', CF), (Fr(b, d), '최고차항이 아닌 항의 계수를 썼다.', CF), (Fr(a + b, c + d) if c + d else a, '$x=1$을 넣은 값을 구했다.' if c + d else FILL, CF)], sol=r'분모와 분자를 $x^2$으로 나누면 남는 것은 최고차항의 계수이다. 극한값은 $@V$이다.', key='분모와 분자의 차수가 같으면 극한값은 최고차항의 계수의 비이다.', app='차수가 가장 높은 항만 견주어 본다.')
    p, q_ = g.sample([x for x in range(-6, 7) if x], 2); E = P([1, -(p + q_), p * q_]); X = lin(p); V = p - q_
    return one(locals(), v=1, q=r'$\displaystyle\lim_{x\to@p}\dfrac{@E}{@X}$의 값은?', val=V, lo=-99, w=[(0, '분자의 극한값이 0이므로 전체도 0이라고 보았다.', CF), (p + q_, '남은 인수의 부호를 반대로 썼다.', SG), (-q_, '남은 인수에 $x$의 값을 넣지 않았다.', OM)], sol=r'분자는 $(@X)(@Y)$이므로 약분하면 $\displaystyle\lim_{x\to@p}(@Y)=@V$이다.'.replace('@Y', lin(q_)), key='$\\dfrac00$ 꼴은 인수분해하여 약분한다.', app='분자를 $x-a$로 나눈 몫에 $x=a$를 넣는다.')


@tpl(G2, LM, '함수의 연속', 1, '한 점에서 연속일 조건', sa=True)
def e_cont(g):
    p = nz(g, -3, 4); f = g.randrange(2); b, c = nz(g, -5, 6), nz(g, -6, 6)
    if f == 0:
        k = p * p + b * p + c; E = P([1, b, c]); a = nz(g, -4, 5); V = k - a * p; A = co(a, 'x', True)
        return one(locals(), v=0, q=r'함수 $f(x)=\begin{cases}@E&(x<@p)\\@A+k&(x\ge@p)\end{cases}$가 실수 전체의 집합에서 연속일 때, 상수 $k$의 값은?', val=V, lo=-99, w=[(k, '아래쪽 식에서 $x$항의 값을 빼지 않았다.', MS), (k + a * p, '항을 옮길 때 부호를 바꾸지 않았다.', SG), (c, '위쪽 식의 상수항을 답했다.', CF)], sol=r'$x=@p$에서 두 식의 값이 같아야 한다. $@{k0}=@{ap}+k$에서 $k=@V$이다.'.replace('@{k0}', str(k)).replace('@{ap}', str(a * p)), key='$x=a$에서 연속이면 양쪽 극한값과 함숫값이 모두 같다.', app='경계의 값을 두 식에 넣어 같다고 놓는다.')
    m, n = nz(g, -9, 9), g.choice([2, 3, 4, -2]); V = Fr(m, 1) / n if m % n == 0 else None
    if V is None: raise Reject
    s = nz(g, -4, 4); V = int(V) * 1; l_ = V - s; T_ = P([n]) ; r2 = V
    return one(locals(), v=1, q=r'함수 $f(x)$가 $x=@p$에서 연속이고 $\displaystyle\lim_{x\to@p}@nf(x)=@m$일 때, $f(@p)$의 값은?', val=V, lo=-99, w=[(m, '$@n$으로 나누지 않았다.', OM), (m * n, '$@n$으로 나누지 않고 곱했다.', CF), (p, '$x$의 값을 답했다.', DR)], sol=r'$\displaystyle\lim_{x\to@p}f(x)=\dfrac{@m}{@n}=@V$이고, 연속이므로 이 값이 $f(@p)$이다.', key='연속이면 극한값과 함숫값이 같다.', app='상수는 극한 기호 밖으로 꺼낼 수 있다.')


@tpl(G2, DF, '미분계수와 도함수', 1, '도함수와 미분계수의 기본', sa=True)
def e_der(g):
    a, b, c = nz(g, -3, 4), nz(g, -5, 6), nz(g, -7, 7); p = g.choice([1, 2, -1, 3]); k = g.choice([1, 1, 2]); E = P([k, a, b, c]); V = 3 * k * p * p + 2 * a * p + b; f = g.randrange(2); D = P([3 * k, 2 * a, b]); y = k * p**3 + a * p * p + b * p + c
    q = r'함수 $f(x)=@E$에 대하여 ' + (r'$f^{\prime}(@p)$의 값은?' if f == 0 else r'$\displaystyle\lim_{h\to0}\dfrac{f(@{ph})-f(@p)}{h}$의 값은?'.replace('@{ph}', f'{p}+h'))
    return one(locals(), v=f, q=q, val=V, lo=-99, w=[(y, '도함수가 아니라 $f(x)$에 넣었다.', DR), (V + c, '상수항을 없애지 않았다.', CF), (k * p * p + a * p + b, '지수를 앞에 곱하지 않았다.', OM)], sol=r'$f^{\prime}(x)=@D$이므로 $f^{\prime}(@p)=@V$이다.' if f == 0 else r'구하는 값은 $f^{\prime}(@p)$이다. $f^{\prime}(x)=@D$이므로 $@V$이다.', key='$(x^n)^{\\prime}=nx^{n-1}$이고 상수의 도함수는 0이다.', app='극한으로 주어져도 미분계수의 정의이면 도함수에 바로 넣는다.')


@tpl(G2, DF, '도함수의 활용', 1, '접선의 기울기와 속도', sa=True)
def e_app(g):
    f = g.randrange(2); a, b = nz(g, -5, 5), nz(g, -6, 8)
    if f == 0:
        p = g.choice([1, 2, -1, -2, 3]); y = p**3 + a * p + b; E = P([1, 0, a, b]); V = 3 * p * p + a
        return one(locals(), v=0, q=r'곡선 $y=@E$ 위의 점 $(@p,@y)$에서의 접선의 기울기는?', val=V, lo=-99, w=[(y, '점의 $y$좌표를 답했다.', DR), (3 * p * p + a * p, '일차항을 미분하지 않고 넣었다.', CF), (3 * p * p, '일차항의 도함수를 빠뜨렸다.', MS), (y - p * V, '접선의 $y$절편을 답했다.', DR)], sol=r'$y^{\prime}=3x^2' + co(a, '') + r'$에 $x=@p$를 넣으면 $@V$이다.', key='접선의 기울기는 그 점에서의 미분계수이다.', app='접선의 방정식까지 구할 필요가 없다.')
    t = g.choice([1, 2, 3, 4]); c = nz(g, -4, 5); E = P([1, c, a, 0], 't'); k = g.randrange(2); v_, ac = 3 * t * t + 2 * c * t + a, 6 * t + 2 * c; V = [v_, ac][k]
    return one(locals(), v=1, q=r'수직선 위를 움직이는 점 $\mathrm{P}$의 시각 $t\;(t\ge0)$에서의 위치 $x$가 $x=@E$이다. 시각 $t=@t$에서의 점 $\mathrm{P}$의 ' + ['속도', '가속도'][k] + '는?', val=V, lo=-99, w=[([ac, v_][k], ['가속도', '속도'][k] + '를 구했다.', DR), (t**3 + c * t * t + a * t, '위치를 답했다.', DR), (V - 2 * c * (t if k == 0 else 1), '이차항에서 나오는 값을 빠뜨렸다.', MS)], sol=(r'속도는 $' + P([3, 2 * c, a], 't') + r'$이므로 $t=@t$일 때 $@V$이다.') if k == 0 else (r'속도는 $' + P([3, 2 * c, a], 't') + r'$, 가속도는 $' + P([6, 2 * c], 't') + r'$이므로 $t=@t$일 때 $@V$이다.'), key='위치를 미분하면 속도, 속도를 미분하면 가속도이다.', app='몇 번 미분해야 하는지 먼저 정한다.')


@tpl(G2, IN, '부정적분과 정적분', 1, '부정적분에서 함숫값 구하기', sa=True)
def e_int(g):
    a, b, c = g.choice([1, 2, -1, 3]), nz(g, -4, 5), nz(g, -6, 7); p = g.choice([1, 2, -1, 3]); D = P([3 * a, 2 * b, 0]) if g.random() < .5 else None; f = 0 if D else 1
    if f == 0: V = a * p**3 + b * p * p + c; Q = P([a, b, 0, 0]); no = a * p**3 + b * p * p; un = 3 * a * p * p + 2 * b * p
    else: D = P([3 * a, 0, b]); V = a * p**3 + b * p + c; Q = P([a, 0, b, 0]); no = a * p**3 + b * p; un = 3 * a * p * p + b
    return one(locals(), v=f, q=r'함수 $f(x)$에 대하여 $f^{\prime}(x)=@D$이고 $f(0)=@c$일 때, $f(@p)$의 값은?', val=V, lo=-999, w=[(no, '적분상수를 더하지 않았다.', MS), (un, '적분하지 않고 $f^{\\prime}(x)$에 넣었다.', DR), (no - c, '적분상수의 부호를 반대로 썼다.', SG)], sol=r'$f(x)=@Q+C$이고 $f(0)=C=@c$이다. $f(@p)=@V$이다.', key='도함수를 적분하면 적분상수가 하나 남고, 주어진 함숫값으로 정한다.', app='$f(0)$이 주어지면 그 값이 적분상수이다.')


@tpl(G2, IN, '정적분의 활용', 1, '이차함수의 그래프와 넓이의 기본', sa=True)
def e_area(g):
    f = g.randrange(2)
    if f == 0:
        p = g.choice([1, 2, 3, 4, 6]); k = g.choice([1, 2, 3, 6]); q0 = nz(g, -3, 3) if g.random() < .5 else 0; V = Fr(k * p**3, 6); E = P([-k, k * (2 * q0 + p), -k * q0 * (q0 + p)]); a, b = q0, q0 + p; must(integ([-k, k * (2 * q0 + p), -k * q0 * (q0 + p)], a, b) == V)
        return one(locals(), v=0, q=r'곡선 $y=@E$와 $x$축으로 둘러싸인 부분의 넓이는?', val=V, lo=0, w=[(Fr(k * p**3, 3), '넓이 공식의 분모를 3으로 썼다.', CF), (Fr(k * p * p, 6), '두 근의 차를 세제곱하지 않고 제곱했다.', CF), (Fr(p**3, 6) if k > 1 else Fr(p**3, 2), '이차항의 계수를 곱하지 않았다.' if k > 1 else '넓이 공식의 분모를 2로 썼다.', OM)], sol=r'$x$축과 만나는 점의 $x$좌표는 $@a, @b$이다. $\displaystyle\int_{@a}^{@b}(@E)\,dx=@V$이다.', key='이차함수의 그래프와 $x$축으로 둘러싸인 넓이는 $\\dfrac{|a|(\\beta-\\alpha)^3}{6}$이다.', app='두 근의 차와 이차항의 계수만 있으면 된다.')
    a, b, t = g.choice([1, 2, 3]), nz(g, -4, 6), g.choice([2, 3, 4]); x0 = g.choice([0, 0, 1, 3, 5]); E = P([3 * a, 2 * b, 0], 't') if g.random() < .5 else P([2 * a, b], 't'); cs = [3 * a, 2 * b, 0] if 't^2' in E else [2 * a, b]; d = integ(cs, 0, t); V = x0 + d; s0 = '원점' if x0 == 0 else f'좌표가 ${x0}$인 점'
    return one(locals(), v=1, q=r'수직선 위에서 @{s0}을 출발하여 움직이는 점 $\mathrm{P}$의 시각 $t\;(t\ge0)$에서의 속도 $v(t)$가 $v(t)=@E$일 때, 시각 $t=@t$에서의 점 $\mathrm{P}$의 위치는?', val=V, lo=-999, w=[(ev(cs, t), '속도를 답했다.', DR), (d if x0 else 2 * d, '출발한 점의 좌표를 더하지 않았다.' if x0 else '움직인 거리를 왕복으로 보아 두 배 했다.', MS), (t * ev(cs, t) + x0, '속도가 일정하다고 보고 시간을 곱했다.', CF)], sol=r'$' + (f'{x0}+' if x0 else '') + r'\displaystyle\int_0^{@t}(@E)\,dt=@V$이다.', key='위치는 처음 위치에 속도의 정적분을 더한 값이다.', app='처음 위치가 원점인지 먼저 확인한다.')


# ══ 1단계: 확률과 통계 ════════════════════════════
@tpl(G2, CO, '여러 가지 순열', 1, '중복순열과 같은 것이 있는 순열', sa=True)
def e_rp(g):
    f = g.randrange(3)
    if f == 0:
        n, r = g.choice([(a, b) for a in range(2, 10) for b in range(2, 6) if a**b < 1000 and a != b]); V = n**r
        return one(locals(), v=0, q=r'${}_@n\Pi_@r$의 값은?', val=V, lo=1, w=[(r**n, '밑과 지수를 바꾸었다.', CF), (perm(n, r) if n >= r else n * r, '같은 것을 다시 뽑지 않는다고 보았다.' if n >= r else '두 수를 곱했다.', CF), (comb(n + r - 1, r), '순서를 생각하지 않고 세었다.', CF)], sol=r'$@n^@r=@V$이다.', key='${}_n\\Pi_r=n^r$이다.', app='고를 수 있는 것의 개수가 밑이다.')
    if f == 1:
        n, r, wh = g.choice([(3, 4, '서로 다른 편지 4통을 우체통 3개에'), (2, 5, '서로 다른 공 5개를 상자 2개에'), (4, 3, '서로 다른 책 3권을 학생 4명에게'), (3, 5, '서로 다른 연필 5자루를 학생 3명에게'), (4, 4, '서로 다른 사탕 4개를 학생 4명에게'), (5, 3, '서로 다른 편지 3통을 우체통 5개에'), (2, 6, '서로 다른 책 6권을 학생 2명에게'), (6, 3, '서로 다른 공 3개를 상자 6개에')]); V = n**r; o = '넣는' if '에게' not in wh else '나누어 주는'
        c = '우체통' if '우체통' in wh else '상자' if '상자' in wh else '학생'
        return one(locals(), v=1, q=wh.replace('개에', '개에').replace('우체통', '서로 다른 우체통').replace('상자', '서로 다른 상자') + r' 남김없이 ' + o + ' 경우의 수는? (단, 아무것도 받지 못하는 ' + c + '이 있을 수 있다.)'.replace('상자이', '상자가'), val=V, lo=1, w=[(r**n, '밑과 지수를 바꾸었다.', CF), (n * r, '두 수를 곱했다.', CF), (comb(n + r - 1, r), '물건을 서로 구별하지 않고 세었다.', CF)], sol=r'물건마다 갈 곳이 @n가지씩 있으므로 $@n^@r=@V$이다.', key='하나하나가 갈 곳을 따로 고르면 중복순열이다.', app='고르는 쪽이 물건인지 받는 쪽인지 먼저 정한다.')
    w0, cs = g.choice([('a, a, b, b', (2, 2)), ('a, a, a, b, b', (3, 2)), ('a, a, b, c', (2, 1, 1)), ('a, a, b, b, c', (2, 2, 1)), ('a, a, a, b, c', (3, 1, 1)), ('a, a, a, b, b, b', (3, 3)), ('a, a, a, a, b, b', (4, 2)), ('a, a, b, c, d', (2, 1, 1, 1)), ('a, a, a, b, b, c', (3, 2, 1)), ('a, a, b, b, c, c', (2, 2, 2)), ('a, a, a, a, b', (4, 1))]); n = sum(cs); D = 1
    for c in cs: D *= factorial(c)
    V = factorial(n) // D; W = w0.replace(', ', ',\\;'); ds = r'\times'.join(f'{c}!' for c in cs if c > 1)
    return one(locals(), v=2, q=r'@n개의 문자 $@W$를 모두 일렬로 나열하는 경우의 수는?', val=V, lo=1, w=[(factorial(n), '같은 문자의 자리를 바꾼 것을 다른 경우로 보았다.', '중복 처리'), (Fr(factorial(n), sum(c for c in cs if c > 1)), '같은 문자의 개수로 나누었다.', CF), (factorial(len(cs)), '문자의 종류만 세어 나열했다.', CF)], sol=r'$\dfrac{@n!}{@{ds}}=@V$이다.', key='같은 것이 $p$개 있으면 $p!$로 나눈다.', app='같은 문자마다 개수를 먼저 센다.')


@tpl(G3, CO, '중복조합과 이항정리', 1, '중복조합의 수와 이항계수', sa=True)
def e_hr(g):
    f = g.randrange(3)
    if f == 0:
        n, r = g.randint(2, 7), g.randint(2, 5); V = comb(n + r - 1, r); m = n + r - 1
        return one(locals(), v=0, q=r'${}_@n\mathrm{H}_@r$의 값은?', val=V, lo=1, w=[(comb(n, r) if n >= r else n * r, '중복을 허락하지 않고 뽑았다.' if n >= r else '두 수를 곱했다.', CF), (n**r, '순서까지 생각하여 세었다.', CF), (comb(n + r, r), '위의 수를 $n+r$로 썼다.', CF)], sol=r'${}_@n\mathrm{H}_@r={}_{@m}\mathrm{C}_@r=@V$이다.', key='${}_n\\mathrm{H}_r={}_{n+r-1}\\mathrm{C}_r$이다.', app='위의 수는 두 수의 합보다 1 작다.')
    if f == 1:
        n, r = g.choice([3, 4]), g.randint(3, 9); V = comb(n + r - 1, r); X = join(['x+y+z', 'x+y+z+w'][n - 3:n - 2]); m = n + r - 1
        return one(locals(), v=1, q=r'방정식 $@X=@r$을 만족시키는 음이 아닌 정수의 순서쌍의 개수는?', val=V, lo=1, w=[(comb(r - 1, n - 1), '모두 자연수인 순서쌍만 세었다.', CN), (n**r, '중복순열로 세었다.', CF), (comb(n + r, r), '위의 수를 $n+r$로 썼다.', CF)], sol=r'${}_@n\mathrm{H}_@r={}_{@m}\mathrm{C}_@r=@V$이다.', key='음이 아닌 정수의 합이 $r$인 순서쌍은 ${}_n\\mathrm{H}_r$개이다.', app='문자의 개수가 앞의 수, 합이 뒤의 수이다.')
    n, a = g.randint(4, 7), g.choice([1, 2, 3, -1, -2]); k = g.choice([n - 1, n - 2, 2]); V = comb(n, k) * a**(n - k); X = lin(-a)
    if abs(V) > 999 or k == n: raise Reject
    return one(locals(), v=2, q=r'다항식 $(@X)^@n$의 전개식에서 $x^@k$의 계수는?', val=V, lo=-999, w=[(comb(n, k), '상수의 거듭제곱을 곱하지 않았다.' if a != 1 else FILL, OM), (comb(n, k) * a**k, '상수의 지수를 $x$의 지수와 같게 썼다.', CF), (-V, '부호를 반대로 썼다.', SG), (a**(n - k), '이항계수를 곱하지 않았다.', OM)], sol=r'${}_@n\mathrm{C}_@k\times@!a^{@{nk}}=@V$이다.'.replace('@{nk}', str(n - k)), key='$(x+a)^n$에서 $x^k$의 계수는 ${}_n\\mathrm{C}_k\\,a^{n-k}$이다.', app='$x$의 지수와 상수의 지수의 합이 $n$인지 확인한다.')


@tpl(G3, PB, '확률의 뜻과 활용', 1, '확률의 기본 계산')
def e_pr(g):
    f = g.randrange(3); a, b = g.randint(2, 6), g.randint(2, 6)
    if f == 0:
        n = a + b; V = Fr(comb(a, 2) + comb(b, 2), comb(n, 2)); k = g.randrange(2)
        if k: V = 1 - V
        return one(locals(), v=0, q=r'흰 공 @a개와 검은 공 @b개가 들어 있는 주머니에서 임의로 2개의 공을 동시에 꺼낼 때, 꺼낸 두 공의 색이 서로 ' + ['같을', '다를'][k] + ' 확률은?', val=V, w=[(1 - V, '색이 서로 ' + ['다를', '같을'][k] + ' 확률을 구했다.', DR), (Fr(comb(a, 2), comb(n, 2)), '흰 공이 두 개 나올 확률만 구했다.', CA), (Fr(1, 2), '두 경우의 가능성이 같다고 보았다.', CF)], sol=(r'$\dfrac{{}_@a\mathrm{C}_2+{}_@b\mathrm{C}_2}{{}_{@n}\mathrm{C}_2}=@V$이다.' if k == 0 else r'$\dfrac{{}_@a\mathrm{C}_1\times{}_@b\mathrm{C}_1}{{}_{@n}\mathrm{C}_2}=@V$이다.'), key='동시에 꺼내면 조합으로 세고 전체 경우의 수로 나눈다.', app='같은 색일 확률과 다른 색일 확률의 합은 1이다.', **PQ)
    d = g.choice([6, 8, 10, 12]); x, y = g.sample(range(1, d - 2), 2)
    if x + y >= d: raise Reject
    A, B = Fr(x, d), Fr(y, d)
    if f == 1:
        V = A + B; return one(locals(), v=1, q=r'두 사건 $A, B$가 서로 배반사건이고 $\mathrm{P}(A)=@A,\; \mathrm{P}(B)=@B$일 때, $\mathrm{P}(A\cup B)$의 값은?', val=V, w=[(A * B, '두 확률을 곱했다.', CF), (A + B - A * B, '두 사건이 서로 독립이라고 보았다.', CF), (abs(A - B), '두 확률을 더하지 않고 뺐다.', CF), (1 - A - B, '여사건의 확률을 답했다.', DR)], sol=r'$\mathrm{P}(A\cap B)=0$이므로 $@A+@B=@V$이다.', key='서로 배반사건이면 확률을 그대로 더한다.', app='배반사건과 독립을 섞지 않는다.', **PQ)
    V = 1 - A; n = d; return one(locals(), v=2, q=r'사건 $A$의 여사건을 $A^C$이라 하자. $\mathrm{P}(A)+\mathrm{P}(B)=@{s_}$이고 $\mathrm{P}(B)=@B$일 때, $\mathrm{P}(A^C)$의 값은?'.replace('@{s_}', F(A + B)), val=V, w=[(A, '$\\mathrm{P}(A)$의 값을 구했다.', DR), (1 - B, '$\\mathrm{P}(B^C)$의 값을 구했다.', DR), (1 - A - B, '주어진 합을 1에서 뺐다.', CF)], sol=r'$\mathrm{P}(A)=@A$이므로 $\mathrm{P}(A^C)=1-@A=@V$이다.', key='$\\mathrm{P}(A^C)=1-\\mathrm{P}(A)$이다.', app='무엇의 확률을 묻는지 마지막에 다시 본다.', **PQ)


@tpl(G3, PB, '조건부확률', 1, '조건부확률과 독립의 뜻')
def e_cp(g):
    f = g.randrange(3); A, B = g.sample([Fr(1, 2), Fr(1, 3), Fr(2, 3), Fr(1, 4), Fr(3, 4), Fr(2, 5), Fr(3, 5), Fr(1, 5), Fr(5, 6), Fr(1, 6)], 2); I = A * B
    if f == 0:
        k = g.choice([Fr(1, 2), Fr(1, 3), Fr(2, 3), Fr(1, 4), Fr(3, 4), Fr(2, 5)]); C = A * k; V = k; return one(locals(), v=0, q=r'두 사건 $A, B$에 대하여 $\mathrm{P}(A)=@A,\; \mathrm{P}(A\cap B)=@C$일 때, $\mathrm{P}(B|A)$의 값은?', val=V, w=[(A * C, '두 확률을 나누지 않고 곱했다.', CF), (A - C, '두 확률을 나누지 않고 뺐다.', CF), (1 - k, '$\\mathrm{P}(B^C|A)$의 값을 구했다.', DR)], sol=r'$\dfrac{\mathrm{P}(A\cap B)}{\mathrm{P}(A)}=@C\div@A=@V$이다.', key='$\\mathrm{P}(B|A)=\\dfrac{\\mathrm{P}(A\\cap B)}{\\mathrm{P}(A)}$이다.', app='막대 뒤에 있는 사건의 확률로 나눈다.', **PQ)
    if f == 1:
        V = I; return one(locals(), v=1, q=r'두 사건 $A, B$가 서로 독립이고 $\mathrm{P}(A)=@A,\; \mathrm{P}(B)=@B$일 때, $\mathrm{P}(A\cap B)$의 값은?', val=V, w=[(A + B, '두 확률을 더했다.', CF), (A + B - I, '$\\mathrm{P}(A\\cup B)$의 값을 구했다.', DR), (abs(A - B), '두 확률을 뺐다.', CF)], sol=r'$@A\times@B=@V$이다.', key='서로 독립이면 $\\mathrm{P}(A\\cap B)=\\mathrm{P}(A)\\mathrm{P}(B)$이다.', app='독립이면 곱하고, 배반이면 더한다.', **PQ)
    V = B; return one(locals(), v=2, q=r'두 사건 $A, B$가 서로 독립이고 $\mathrm{P}(A)=@A,\; \mathrm{P}(A\cap B)=@I$일 때, $\mathrm{P}(B)$의 값은?', val=V, w=[(A - I, '두 확률을 나누지 않고 뺐다.', CF), (A * I, '두 확률을 나누지 않고 곱했다.', CF), (1 - B, '여사건의 확률을 답했다.', DR)], sol=r'$@A\times\mathrm{P}(B)=@I$이므로 $\mathrm{P}(B)=@V$이다.', key='서로 독립이면 $\\mathrm{P}(A\\cap B)=\\mathrm{P}(A)\\mathrm{P}(B)$이다.', app='곱의 식을 세운 뒤 나눈다.', **PQ)


@tpl(G3, ST, '확률분포', 1, '평균과 분산의 기본', sa=True)
def e_rv(g):
    f = g.randrange(3)
    if f < 2:
        p, n = g.choice([(p, n) for p in (Fr(1, 2), Fr(1, 3), Fr(1, 4), Fr(1, 5), Fr(2, 3), Fr(3, 4), Fr(2, 5), Fr(1, 6)) for n in range(6, 181, 2) if (n * p).denominator == 1 and (n * p * (1 - p)).denominator == 1 and n * p <= 60]); m, s = n * p, n * p * (1 - p); V = [m, s][f]
        return one(locals(), v=f, q=r'확률변수 $X$가 이항분포 $\mathrm{B}\left(@n,@p\right)$을 따를 때, ' + [r'$\mathrm{E}(X)$', r'$\mathrm{V}(X)$'][f] + '의 값은?', val=V, lo=0, w=[([s, m][f], ['분산', '평균'][f] + '을 답했다.', DR), (n * (1 - p), '$p$ 대신 $1-p$를 곱했다.', CF), (Fr(s * (1 - p)), '$1-p$를 한 번 더 곱했다.', CF)], sol=[r'$@n\times@p=@V$이다.', r'$@n\times@p\times@r=@V$이다.'][f].replace('@r', F(1 - p)), key='$\\mathrm{E}(X)=np,\\; \\mathrm{V}(X)=np(1-p)$이다.', app='평균과 분산 가운데 무엇을 묻는지 확인한다.')
    m, a, b = nz(g, -3, 9), g.choice([2, 3, 4, 5, -2]), nz(g, -7, 7); V = a * m + b; E = P([a, b], 'X')
    return one(locals(), v=2, q=r'확률변수 $X$에 대하여 $\mathrm{E}(X)=@m$일 때, $\mathrm{E}(@E)$의 값은?', val=V, lo=-99, w=[(a * m, '상수를 더하지 않았다.', MS), (a * m - b, '상수의 부호를 반대로 썼다.', SG), (a * a * m, '분산의 성질을 써서 계수를 제곱했다.', CF)], sol=r'$@a\times@!m' + co(b, '') + r'=@V$이다.', key='$\\mathrm{E}(aX+b)=a\\,\\mathrm{E}(X)+b$이다.', app='평균에는 계수를 한 번만 곱하고 상수도 더한다.')


@tpl(G3, ST, '정규분포', 1, '정규분포와 표준화의 기본', sa=True)
def e_norm(g):
    f = g.randrange(2); m, s = g.randint(8, 80), g.randint(2, 9)
    if f == 0:
        z = g.choice([1, 2, 3, -1, -2, Fr(1, 2), Fr(3, 2), Fr(-1, 2), Fr(-3, 2), Fr(5, 2)]); x = m + z * s; V = z
        if Fr(x).denominator > 1: raise Reject
        s2 = s * s
        return one(locals(), v=0, q=r'확률변수 $X$가 정규분포 $\mathrm{N}(@m,@s^2)$을 따를 때, $\mathrm{P}(X\le@x)=\mathrm{P}(Z\le a)$이다. 상수 $a$의 값은? (단, $Z$는 표준정규분포를 따르는 확률변수이다.)', val=V, lo=-99, step=Fr(1, 2), w=[(z * s, '표준편차로 나누지 않았다.', OM), (-z, '빼는 순서를 바꾸었다.', SG), (Fr(z, s), '분산으로 나누었다.', CF)], sol=r'$\dfrac{@x-@m}{@s}=@V$이다.', key='$Z=\\dfrac{X-m}{\\sigma}$이다.', app='$\\mathrm{N}(m,\\sigma^2)$에서 두 번째 수는 분산이다.')
    d = g.randint(1, 12); a, b = m - d, m + d; V = m
    return one(locals(), v=1, q=r'정규분포를 따르는 확률변수 $X$에 대하여 $\mathrm{P}(X\le@a)=\mathrm{P}(X\ge@b)$일 때, $X$의 평균은?', val=V, lo=0, w=[(a, '왼쪽 끝의 값을 답했다.', DR), (2 * m, '두 수의 합을 2로 나누지 않았다.', OM), (d, '두 수의 차의 절반을 답했다.', DR)], sol=r'곡선이 평균에 대하여 대칭이므로 평균은 $\dfrac{@a+@b}{2}=@V$이다.', key='정규분포 곡선은 직선 $x=m$에 대하여 대칭이다.', app='확률이 같은 두 끝의 한가운데가 평균이다.')


@tpl(G3, ST, '통계적 추정', 1, '표본평균의 평균과 표준편차', sa=True)
def e_samp(g):
    m, k, n = g.randint(10, 90), g.randint(1, 6), g.choice([4, 9, 16, 25, 36, 49, 64, 100]); r = isqrt(n); s = k * r; f = g.randrange(2); V = m if f == 0 else k
    return one(locals(), v=f, q=r'모평균이 $@m$, 모표준편차가 $@s$인 모집단에서 크기가 $@n$인 표본을 임의추출하여 구한 표본평균을 $\overline X$라 할 때, ' + [r'$\mathrm{E}(\overline X)$', r'$\sigma(\overline X)$'][f] + '의 값은?', val=V, lo=0, w=[(Fr(m, r), '평균까지 $\\sqrt{@n}$으로 나누었다.', CF), (Fr(m, n), '평균을 표본의 크기로 나누었다.', CF), (k, '표본평균의 표준편차를 답했다.', DR)] if f == 0 else [(Fr(s, n), '$\\sqrt{@n}$이 아니라 $@n$으로 나누었다.', CF), (s, '모표준편차를 그대로 답했다.', CF), (k * k, '분산을 답했다.', DR)], sol=[r'표본평균의 평균은 모평균과 같으므로 $@V$이다.', r'$\dfrac{@s}{\sqrt{@n}}=\dfrac{@s}{@r}=@V$이다.'][f], key='$\\mathrm{E}(\\overline X)=m,\\; \\sigma(\\overline X)=\\dfrac{\\sigma}{\\sqrt n}$이다.', app='평균은 그대로이고 표준편차만 작아진다.')


# ══ 5단계: 공통수학 ═══════════════════════════════
@tpl('1', EQ, '이차함수', 5, '축이 움직이는 이차함수의 최솟값', sa=True, w=1.3)
def k_quadmin(g):
    for _ in range(6):
        try: return quadmin_(g)
        except Reject: pass
    raise Reject


def quadmin_(g):
    al, be = -g.randint(1, 5), g.randint(1, 6); c = g.randint(-4, 9); r = g.randint(1, 6); D = r * r; m = c - D
    lo = -r if r <= -al else Fr(al * al + D, 2 * al); hi = r if r <= be else Fr(be * be + D, 2 * be); V = lo + hi
    if (r <= -al) == (r <= be) or V == 0: raise Reject
    mn = lambda k: ev([1, -2 * k, c], min(max(k, al), be)); must(mn(lo) == m and mn(hi) == m and all(mn(Fr(t, 4)) != m for t in range(-160, 161) if Fr(t, 4) not in (lo, hi)))
    L1 = (r'$@{al}\le k\le0$이면 $x=k$에서 최소이므로 $@c-k^2=@m$에서 $k=@{lo}$이다.' if r <= -al else r'$k<@{al}$이면 $x=@{al}$에서 최소이므로 $@{l0}k=@m$에서 $k=@{lo}$이다.'.replace('@{l0}', f'{al * al + c}+{-2 * al}')); L2 = (r'$0\le k\le@{be}$이면 $x=k$에서 최소이므로 $@c-k^2=@m$에서 $k=@{hi}$이다.' if r <= be else r'$k>@{be}$이면 $x=@{be}$에서 최소이므로 $@{h0}k=@m$에서 $k=@{hi}$이다.'.replace('@{h0}', f'{be * be + c}-{2 * be}')); f = 0; C = co(c, '')
    return O(locals(), v=0, lv=5, q=r'$@{al}\le x\le@{be}$에서 이차함수 $f(x)=x^2-2kx@C$의 최솟값이 $@m$이 되도록 하는 모든 실수 $k$의 값의 합은?', val=V, lo=-99, w=[(Fr(0), '축이 늘 주어진 범위 안에 있다고 보았다.', CA), (hi, '음수인 $k$의 값을 빠뜨렸다.', CA), (lo, '양수인 $k$의 값을 빠뜨렸다.', CA), (Fr(al * al + D, 2 * al) + Fr(be * be + D, 2 * be), '언제나 양 끝에서 최소가 된다고 보았다.', CA)], sol=r'꼭짓점의 $x$좌표는 $k$이다. ' + L1 + ' ' + L2 + r' 합은 $@V$이다.', key='축이 범위의 왼쪽, 안쪽, 오른쪽에 있는 경우로 나누어 최솟값을 구한다.', app='각 경우에서 나온 $k$가 그 경우의 범위에 드는지 반드시 확인한다.')


@lru_cache(None)
def _ffs(n, kind, cond):
    c = 0
    for t in product(range(n), repeat=n):
        ok = all(t[t[x]] == (x if kind == 0 else t[x]) for x in range(n)) if kind < 2 else all(t[t[t[x]]] == x for x in range(n))
        if ok and (cond is None or cond(t)): c += 1
    return c


_C = {0: None, 1: lambda t: t[0] == 1, 2: lambda t: t[0] != 0, 3: lambda t: t[0] == 0}
_C1 = {1: '$f(1)=2$', 2: '$f(1)\\ne1$', 3: '$f(1)=1$'}


@tpl('1', FN, '함수', 5, '두 번 합성한 함수의 조건과 함수의 개수', sa=True, w=1.3)
def k_ff(g):
    inv = [1, 1, 2, 4, 10, 26, 76]; n = g.choice([4, 5, 5, 6]); kind = g.randrange(3); cd = g.choice([0, 1, 2, 3])
    I = lambda n: sum(factorial(n) // (2**j * factorial(j) * factorial(n - 2 * j)) for j in range(n // 2 + 1)); Id = lambda n: sum(comb(n, k) * k**(n - k) for k in range(1, n + 1)); Tr = lambda n: sum(factorial(n) // (3**j * factorial(j) * factorial(n - 3 * j)) for j in range(n // 3 + 1)); E1 = lambda n: sum(comb(n - 1, k - 1) * k**(n - k) for k in range(1, n + 1)); X = join(range(1, n + 1))
    if kind == 0: V = {0: I(n), 1: I(n - 2), 2: I(n) - I(n - 1), 3: I(n - 1)}[cd]; m = {0: n, 1: n - 2, 2: n, 3: n - 1}[cd]
    elif kind == 1: V = {0: Id(n), 3: E1(n), 2: Id(n) - E1(n)}.get(cd); m = n
    else: V = {0: Tr(n), 3: Tr(n - 1), 2: Tr(n) - Tr(n - 1), 1: 2 * comb(n - 2, 1) // 2 * Tr(n - 3)}[cd]; m = {0: n, 1: n - 3, 2: n, 3: n - 1}[cd]
    if V is None or V > 999: raise Reject
    if n <= 5: must(_ffs(n, kind, _C[cd]) == V)
    c = ['$(f\\circ f)(x)=x$', '$(f\\circ f)(x)=f(x)$', '$(f\\circ f\\circ f)(x)=x$'][kind]; bx = [f'(가) 집합 $X$의 모든 원소 $x$에 대하여 {c}이다.'.replace('$x$이다', '$x$이다')] + ([f'(나) {_C1[cd]}이다.'] if cd else []); bx = bx if cd else [bx[0][4:]]
    if kind == 0:
        parts = [(j, factorial(n) // (2**j * factorial(j) * factorial(n - 2 * j))) for j in range(n // 2 + 1)]; s = r'조건에서 $f(a)=b$이면 $f(b)=a$이므로, 원소를 자기 자신에 대응시키거나 두 원소를 서로 맞바꾸는 함수이다. '
        s += {0: r'맞바꾸는 쌍이 ' + ', '.join(str(j) for j, _ in parts) + r'개인 함수는 차례로 $' + ', '.join(str(c) for _, c in parts) + r'$개이므로 모두 $@V$개이다.', 1: r'$1$과 $2$가 서로 맞바뀌므로 남은 $@m$개의 원소에서 같은 규칙을 만족시키는 함수를 센다. $@V$개이다.', 3: r'$1$은 자기 자신에 대응하므로 남은 $@m$개의 원소에서 같은 규칙을 만족시키는 함수를 센다. $@V$개이다.', 2: r'전체 $@{T0}$개에서 $f(1)=1$인 $@{T1}$개를 빼면 $@V$개이다.'.replace('@{T0}', str(I(n))).replace('@{T1}', str(I(n - 1)))}[cd]
        w = [(factorial(n), '일대일대응을 모두 세었다.', CN), (V - 1 if cd in (0, 3) else V + 1, '항등함수를 세는 것을 잘못 판단했다.' if cd in (0, 3) else FILL, CA), (comb(n, 2), '한 쌍만 맞바꾸는 함수를 세었다.', CA), (I(n), '조건 (나)를 쓰지 않았다.' if cd else FILL, CN)]
    elif kind == 1:
        parts = [(k, comb(n, k) * k**(n - k)) for k in range(1, n + 1)]; p1 = [(k, comb(n - 1, k - 1) * k**(n - k)) for k in range(1, n + 1)]; s = r'조건은 치역의 원소가 모두 자기 자신에 대응한다는 뜻이다. '
        s += {0: r'치역의 원소가 $k$개이면 ${}_@n\mathrm{C}_k\times k^{@n-k}$개이다. $k=1$부터 $@n$까지 더하면 $' + '+'.join(str(c) for _, c in parts) + r'=@V$이다.', 3: r'$1$이 치역에 들어 있으므로 치역의 원소가 $k$개이면 ${}_{@{n1}}\mathrm{C}_{k-1}\times k^{@n-k}$개이다. $k=1$부터 $@n$까지 더하면 $'.replace('@{n1}', str(n - 1)) + '+'.join(str(c) for _, c in p1) + r'=@V$이다.', 2: r'치역의 원소가 $k$개인 것은 ${}_@n\mathrm{C}_k\times k^{@n-k}$개이므로 모두 $@{T0}$개이고, 이 중 $f(1)=1$인 것은 $@{T1}$개이다. 빼면 $@V$이다.'.replace('@{T0}', str(Id(n))).replace('@{T1}', str(E1(n)))}[cd]
        w = [(n, '상수함수만 세었다.', CA), (n + 1, '상수함수와 항등함수만 세었다.', CA), (V - 1, '항등함수를 빠뜨렸다.' if cd != 2 else FILL, CA), (Id(n), '조건 (나)를 쓰지 않았다.' if cd else FILL, CN)]
    else:
        parts = [(j, factorial(n) // (3**j * factorial(j) * factorial(n - 3 * j))) for j in range(n // 3 + 1)]; s = r'조건을 만족시키는 함수는 원소를 자기 자신에 대응시키거나 세 원소를 $a\to b\to c\to a$와 같이 돌아가며 대응시킨다. '
        s += {0: r'도는 묶음이 ' + ', '.join(str(j) for j, _ in parts) + r'개인 함수는 차례로 $' + ', '.join(str(c) for _, c in parts) + r'$개이므로 모두 $@V$개이다.', 1: r'$1\to2\to c\to1$이 되는 $c$를 고르는 방법은 $@{n2}$가지이고, 남은 $@m$개의 원소에서 같은 규칙을 만족시키는 함수는 $@{t3}$개이다. 곱하면 $@V$이다.'.replace('@{n2}', str(n - 2)).replace('@{t3}', str(Tr(n - 3))), 3: r'$1$은 자기 자신에 대응하므로 남은 $@m$개의 원소에서 같은 규칙을 만족시키는 함수를 센다. $@V$개이다.', 2: r'전체 $@{T0}$개에서 $f(1)=1$인 $@{T1}$개를 빼면 $@V$개이다.'.replace('@{T0}', str(Tr(n))).replace('@{T1}', str(Tr(n - 1)))}[cd]
        w = [(comb(n, 3) + 1, '세 원소를 도는 방향이 두 가지라는 것을 빠뜨렸다.', CA), (factorial(n), '일대일대응을 모두 세었다.', CN), (V - 1 if cd in (0, 3) else V + 1, '항등함수를 빠뜨렸다.' if cd in (0, 3) else FILL, CA), (Tr(n), '조건 (나)를 쓰지 않았다.' if cd else FILL, CN)]
    return O(locals(), v=kind, lv=5 if (n > 4 or cd) and V > 3 else 4, q=r'집합 $X=\{@X\}$에 대하여 다음 조건을 만족시키는 함수 $f:X\to X$의 개수는?', box=bx, val=V, lo=1, w=w, sol=s, key='합성한 조건을 원소 하나하나의 움직임으로 바꾸어 읽는다.', app='작은 집합에서 화살표를 그려 어떤 모양만 가능한지 먼저 찾는다.')


@tpl('1', GE, '원의 방정식', 5, '직선까지의 거리가 자연수인 원 위의 점', sa=True, w=1.3)
def k_cint(g):
    a, b = g.choice([(3, 4), (4, 3), (3, -4), (4, -3)]); p, q = g.randint(-4, 5), g.randint(-4, 5); r = g.randint(2, 6); n = g.randint(-30, 30); d5 = abs(a * p + b * q + n)
    d = Fr(d5, 5); f = 0 if d > r else 1
    if d5 == 0 or d == r or d.denominator > 1 and g.random() < .5: raise Reject
    s = [k for k in range(math.ceil(d - r), math.floor(d + r) + 1) if k]; V = sum(1 if k in (d - r, d + r) else 2 for k in s)
    if not 4 <= V <= 24: raise Reject
    # 거리마다 평행한 두 직선과 원의 교점을 따로 센다
    X = lambda t: 2 if abs(t) < r else 1 if abs(t) == r else 0
    must(V == sum(X(d - j) + X(d + j) for j in range(1, 40)))
    E = f'{co(a, "x", True)}{co(b, "y")}{co(n, "")}'; C = f'{"x^2" if p == 0 else "(" + lin(p) + ")^2"}+{"y^2" if q == 0 else "(" + lin(q, "y") + ")^2"}={r * r}'; lo, hi = d - r, d + r
    if f == 0: far = sorted(k for k in s); t = r'원의 중심과 직선 사이의 거리는 $@d$이고 반지름의 길이는 $@r$이므로, 원 위의 점과 직선 사이의 거리는 $@{lo}$ 이상 $@{hi}$ 이하이다. 이 범위의 자연수는 $@{fl}$이다. '.replace('@{fl}', join(far)); ends = [k for k in s if k in (lo, hi)]; t += (r'거리가 양 끝의 값 $' + join(ends) + r'$인 점은 1개씩, 나머지는 2개씩이므로 ' if ends else '각 거리마다 점이 2개씩 있으므로 ') + r'모두 $@V$개이다.'
    else: u, v = r + d, r - d; nu, nv = sum(1 if k == u else 2 for k in range(1, math.floor(u) + 1)), sum(1 if k == v else 2 for k in range(1, math.floor(v) + 1)); t = r'원의 중심과 직선 사이의 거리가 $@d$이고 반지름의 길이가 $@r$이므로 직선이 원을 자른다. 중심이 있는 쪽에서는 거리가 $@u$ 이하, 반대쪽에서는 $@v$ 이하이다. 거리가 가장 먼 점은 1개, 그보다 가까운 자연수 거리마다 2개씩이므로 두 쪽에 각각 $@{nu}$개, $@{nv}$개가 있다. 모두 $@V$개이다.'
    return O(locals(), v=f, lv=4 + f, q=r'원 $@C$ 위의 점 $\mathrm{P}$와 직선 $@E=0$ 사이의 거리가 자연수가 되도록 하는 점 $\mathrm{P}$의 개수는?', val=V, lo=1, w=[(len(s), '거리 하나에 점이 하나씩이라고 보았다.', CF), (2 * len(s), '거리가 가장 멀거나 가까운 점도 2개라고 보았다.' if 2 * len(s) != V else FILL, '경계'), (2 * len([k for k in s if k > 0]), '중심의 반대쪽에 있는 점을 빠뜨렸다.' if f else FILL, CA)], sol=t, key='원 위의 점과 직선 사이의 거리의 범위는 중심까지의 거리와 반지름으로 정해진다.', app='직선과 평행한 직선을 1씩 옮겨 가며 원과 만나는 점을 센다.')


@tpl('1', SE, '집합', 5, '두 부분집합의 순서쌍의 개수', sa=True, w=1.3)
def k_setpair(g):
    n = g.choice([4, 5, 6]); f = g.randrange(4); U = join(range(1, n + 1)); k = g.randint(1, n - 2)
    SS = [frozenset(i for i in range(n) if m >> i & 1) for m in range(2**n)] if n <= 5 else []; al = frozenset(range(n))
    if f == 0: V = comb(n, k) * 2**(n - k); bx = [r'(가) $A\cup B=U$', r'(나) $n(A\cap B)=@k$']; h = lambda a, b: a | b == al and len(a & b) == k; s = r'원소마다 $A$에만, $B$에만, 둘 다에 드는 세 가지 가운데 하나이다. 둘 다에 드는 원소 @k개를 고르는 방법은 $@{c1}$가지, 나머지 $@{nk}$개는 $2$가지씩이므로 $@{c1}\times2^{@{nk}}=@V$이다.'.replace('@{c1}', str(comb(n, k))).replace('@{nk}', str(n - k)); w = [(comb(n, k), '나머지 원소가 어느 집합에 드는지 정하지 않았다.', OM), (3**n, '조건 (나)를 쓰지 않았다.', CN), (comb(n, k) * 3**(n - k), '어느 집합에도 들지 않는 경우까지 넣었다.', CN)]
    elif f == 1: V = 3**n - 2 * 2**n + 1; bx = [r'(가) $A\cap B=\varnothing$', r'(나) $A\ne\varnothing,\; B\ne\varnothing$']; h = lambda a, b: not a & b and a and b; s = r'원소마다 $A$에만, $B$에만, 어디에도 들지 않는 세 가지이므로 (가)를 만족시키는 것은 $3^@n=@{t}$개이다. $A=\varnothing$인 것과 $B=\varnothing$인 것이 각각 $2^@n$개, 둘 다 공집합인 것이 1개이므로 $@{t}-2\times2^@n+1=@V$이다.'.replace('@{t}', str(3**n)); w = [(3**n, '조건 (나)를 쓰지 않았다.', CN), (3**n - 2 * 2**n, '두 집합이 모두 공집합인 경우를 두 번 뺐다.', '중복 처리'), (3**n - 2**n, '한쪽이 공집합인 경우만 뺐다.', CA)]
    elif f == 2: V = 3**(n - 1) if n > 4 else 3**n; one1 = n > 4; bx = [r'(가) $A\subset B$', r'(나) $1\in A$'] if one1 else [r'$A\subset B$']; h = lambda a, b: a <= b and (not one1 or 0 in a); s = r'$A\subset B$이면 원소마다 $A$와 $B$에 모두 들거나, $B$에만 들거나, 어디에도 들지 않는 세 가지이다. ' + (r'$1$은 두 집합에 모두 들어야 하므로 나머지 $@{n1}$개에 대하여 $3^{@{n1}}=@V$이다.'.replace('@{n1}', str(n - 1)) if one1 else r'$3^@n=@V$이다.'); w = [(4**(n - 1) if one1 else 4**n, '포함 관계를 쓰지 않고 두 부분집합을 따로 골랐다.', CN), (3**n if one1 else 2**n, '조건 (나)를 쓰지 않았다.' if one1 else '한 집합의 부분집합의 개수를 구했다.', CN), (2**(n - 1), '집합 하나만 정하였다.', CF)]
    else: k = g.randint(1, n - 2); V = comb(n, k) * 3**(n - k) if n < 6 or k > 1 else None; bx = [r'(가) $n(A\cap B)=@k$', r'(나) 두 집합 $A, B$는 모두 $U$의 부분집합이다.']; h = lambda a, b: len(a & b) == k; s = r'둘 다에 드는 원소 @k개를 고르는 방법은 $@{c1}$가지이다. 나머지 $@{nk}$개는 $A$에만, $B$에만, 어디에도 들지 않는 $3$가지씩이므로 $@{c1}\times3^{@{nk}}=@V$이다.'.replace('@{c1}', str(comb(n, k))).replace('@{nk}', str(n - k)); w = [(comb(n, k) * 2**(n - k), '어느 집합에도 들지 않는 경우를 빠뜨렸다.', CA), (comb(n, k), '나머지 원소를 정하지 않았다.', OM), (comb(n, k) * 4**(n - k), '나머지 원소가 두 집합에 모두 드는 경우까지 넣었다.', CN)]
    if V is None or V > 999: raise Reject
    if SS: must(V == sum(1 for a in SS for b in SS if h(a, b)))
    q = r'전체집합 $U=\{@U\}$의 두 부분집합 $A, B$에 대하여 ' + (r'다음 조건을 만족시키는 순서쌍 $(A,B)$의 개수는?' if len(bx) > 1 and f != 3 else (r'$A\subset B$를 만족시키는 순서쌍 $(A,B)$의 개수는?' if f == 2 else r'$n(A\cap B)=@k$를 만족시키는 순서쌍 $(A,B)$의 개수는?')); bx = bx if len(bx) > 1 and f != 3 else ''
    return O(locals(), v=f, lv=5 if n > 4 or f == 1 else 4, q=q, box=bx, val=V, lo=1, w=w, sol=s, key='집합을 통째로 세지 말고 원소 하나가 들어갈 수 있는 자리의 수를 곱한다.', app='벤 다이어그램의 네 칸 가운데 원소가 갈 수 있는 칸을 센다.')


# ══ 5단계: 대수 ══════════════════════════════════
@tpl(G2, SQ, '등차수열과 등비수열', 5, '합이 최대가 되는 항이 정해진 등차수열', sa=True, w=1.4)
def k_arimax(g):
    for _ in range(12):
        try: return arimax_(g)
        except Reject: pass
    raise Reject


def arimax_(g):
    k = g.choice([3, 4, 5, 6, 7, 8]); M_ = g.randint(12, 180); sols = []
    for d in range(1, M_ + 1):
        a = Fr(M_, k) + Fr((k - 1) * d, 2)
        if a.denominator == 1 and a - (k - 1) * d > 0 > a - k * d: sols.append((d, int(a)))
    if not 2 <= len(sols) <= 5: raise Reject
    br = [(d, a) for d in range(1, 130) for a in range(1, 700) if a - (k - 1) * d > 0 > a - k * d and k * (2 * a - (k - 1) * d) == 2 * M_] if k * 130 > 0 and M_ < 90 else sorted(sols); must(sorted(br) == sorted(sols))
    eq = [int(Fr(M_, k) + Fr((k - 1) * d, 2)) for d in range(1, M_ + 1) for a in [Fr(M_, k) + Fr((k - 1) * d, 2)] if a.denominator == 1 and a - (k - 1) * d >= 0 >= a - k * d]
    f = g.randrange(2); A = [a for _, a in sols]; V = sum(A) if f == 0 else max(A) - min(A); lo, hi = Fr(2 * M_, k * (k + 1)), Fr(2 * M_, k * (k - 1)); L = ', '.join(f'$d={d}$일 때 $a_1={a}$' for d, a in sols); Mk = F(Fr(M_, k)); k1 = k - 1; hd = co(Fr(k - 1, 2), 'd')
    return O(locals(), v=f, lv=5, q=r'첫째항이 자연수이고 공차가 음의 정수인 등차수열 $\{a_n\}$의 첫째항부터 제$n$항까지의 합을 $S_n$이라 하자. $S_n$이 $n=@k$일 때에만 최댓값 $@{M_}$을 가질 때, 가능한 모든 $a_1$의 값' + ('의 합은?' if f == 0 else ' 중 가장 큰 수와 가장 작은 수의 차는?'), val=V, lo=0, w=[(sum(eq) if f == 0 else max(eq) - min(eq), '$a_{@{kn}}=0$이거나 $a_@k=0$인 경우까지 넣었다.'.replace('@{kn}', str(k + 1)) if len(eq) != len(sols) else FILL, '경계'), (max(A) if f == 0 else sum(A), '가장 큰 값만 답했다.' if f == 0 else '합을 구했다.', DR), (min(A), '가장 작은 값만 답했다.', DR), (sum(d for d, _ in sols), '첫째항이 아니라 공차의 크기를 더했다.', DR)], sol=r'공차를 $-d$ ($d$는 자연수)라 하면 $a_@k>0>a_{@{kn}}$이다. $S_@k=@ka_1-\dfrac{@k\times@{k1}}2d=@{M_}$에서 $a_1=@{Mk}@{hd}$이고, 부등식에 넣으면 $@{lo}<d<@{hi}$이다. 이 범위에서 $a_1$이 자연수인 것은 @L이다. 답은 $@V$이다.'.replace('@{kn}', str(k + 1)), key='합이 최대인 곳에서 항의 부호가 양에서 음으로 바뀐다.', app='$S_n$의 식으로 첫째항을 공차로 나타낸 뒤 부등식 두 개로 공차의 범위를 좁힌다.')


@tpl(G2, SQ, '수학적 귀납법', 5, '두 항의 합의 홀짝으로 정해지는 수열', sa=True, w=1.4)
def k_parrec(g):
    p = g.randint(1, 9); md = g.randrange(2); st = lambda x, y: (x + y if (x + y) % 2 else (x + y) // 2) if md == 0 else (y - x if y > x else x + y) if False else ((x + y) // 2 if (x + y) % 2 == 0 else x + y)
    def seq(b, n=5):
        s = [p, b]
        while len(s) < n: s.append(st(s[-2], s[-1]))
        return s
    n = 5; b0 = g.randint(2, 30); K = seq(b0)[-1]; sols = [b for b in range(1, 400) if seq(b)[-1] == K]
    if not 2 <= len(sols) <= 5: raise Reject
    V = sum(sols) if md == 0 else max(sols) - min(sols); L = ' / '.join('$' + ', '.join(map(str, seq(b))) + '$' for b in sols); m0 = max(sols)
    od, evn = [b for b in sols if b % 2], [b for b in sols if b % 2 == 0]
    if not od or not evn: raise Reject
    return O(locals(), v=md, lv=5, q=r'모든 항이 자연수인 수열 $\{a_n\}$이 모든 자연수 $n$에 대하여 $a_{n+2}=\begin{cases}a_n+a_{n+1}&(a_n+a_{n+1}\text{이 홀수인 경우})\\\dfrac{a_n+a_{n+1}}2&(a_n+a_{n+1}\text{이 짝수인 경우})\end{cases}$를 만족시킨다. $a_1=@p,\; a_5=@K$일 때, 가능한 모든 $a_2$의 값' + ('의 합은?' if md == 0 else ' 중 가장 큰 수와 가장 작은 수의 차는?'), val=V, lo=0, w=[(sum(od) if md == 0 else max(od) - min(od) or max(od), '$a_2$가 짝수인 경우를 빠뜨렸다.', CA), (sum(evn) if md == 0 else max(evn), '$a_2$가 홀수인 경우를 빠뜨렸다.', CA), (m0, '가장 큰 값만 답했다.', DR), (len(sols), '값의 개수를 답했다.', DR)], sol=r'$a_1$과 $a_2$의 홀짝에 따라 $a_3, a_4, a_5$를 $a_2$의 식으로 나타내고 $a_5=@K$가 되는 자연수를 찾는다. 조건을 만족시키는 처음 다섯 항은 ' + L + r'이다. $a_2$는 $' + join(sols) + r'$이므로 답은 $@V$이다.', key='두 항의 합이 홀수인지 짝수인지로 나누면 다음 항이 하나로 정해진다.', app='$a_2$를 홀수와 짝수로 나누고, 갈래마다 나온 값이 처음 가정과 맞는지 확인한다.')


def _sinroots(b, v):
    """0≤x≤2π에서 sin bx=v의 해의 개수(직접 늘어놓아 센다)"""
    if abs(v) > 1: return 0
    t = math.asin(float(v)); S_ = set()
    for m in range(-1, b + 2):
        for th in (t + 2 * math.pi * m, math.pi - t + 2 * math.pi * m):
            if -1e-9 <= th <= 2 * math.pi * b + 1e-9: S_.add(round(th, 6))
    return len(S_)


@tpl(G2, TR, '삼각함수의 그래프', 5, '절댓값을 붙인 삼각함수와 직선의 교점', sa=True, w=1.4)
def k_trigabs(g):
    a = g.randint(3, 9); c = g.randint(1, a - 1); b = g.choice([1, 2, 3, 4]); t = a - c; N = {}
    for k in range(1, a + c + 2):
        up = 0 if k > a + c else b if k == a + c else 2 * b + 1 if k == c else 2 * b; dn = 2 * b if k < t else b if k == t else 0; N[k] = up + dn
        must(N[k] == _sinroots(b, Fr(k - c, a)) + _sinroots(b, Fr(-k - c, a)))
    f = g.randrange(2); B = co(b, 'x', True); cn = Counter(v for k, v in N.items() if v); tot = a + c; rows = []; ks = sorted(k for k in N if N[k])
    for k in ks:
        if rows and rows[-1][2] == N[k] and rows[-1][1] == k - 1: rows[-1][1] = k
        else: rows.append([k, k, N[k]])
    L = ', '.join((f'$k={x}$일 때 {z}개' if x == y else f'${x}\\le k\\le{y}$일 때 {z}개') for x, y, z in rows)
    if f == 0:
        V = sum(N.values()); q = r'자연수 $k$에 대하여 $0\le x\le2\pi$에서 곡선 $y=|@a\sin @B+@c|$와 직선 $y=k$가 만나는 서로 다른 점의 개수를 $a_k$라 하자. $\displaystyle\sum_{k=1}^{@{tot}}a_k$의 값은?'; w = [(V - 1, '$k=@c$일 때 양 끝 $x=0,\\,2\\pi$에서 만나는 점을 하나로 보았다.', '경계'), (2 * b * tot, '직선이 언제나 $@{b2}$개의 점에서 만난다고 보았다.'.replace('@{b2}', str(2 * b)), CA), (sum(2 * b if k < a + c else b for k in range(1, tot + 1)), '$x$축 아래에서 꺾여 올라온 부분을 빠뜨렸다.', CA)]; e = r'모두 더하면 $@V$이다.'
    else:
        T_ = g.choice([v for v, m in cn.items() if m >= 2] or [0])
        if not T_: raise Reject
        S_ = [k for k in ks if N[k] == T_]; V = sum(S_); q = r'$0\le x\le2\pi$에서 곡선 $y=|@a\sin @B+@c|$와 직선 $y=k$가 만나는 서로 다른 점의 개수가 $@{T_}$이 되도록 하는 모든 자연수 $k$의 값의 합은?'; w = [(len(S_), '자연수 $k$의 개수를 답했다.', DR), (V + (c if c not in S_ else -c), '$k=@c$일 때 양 끝에서 만나는 점을 살피지 않았다.', '경계'), (V + (t if t not in S_ else tot), '꺾인 부분의 꼭대기에 닿는 경우를 함께 세었다.', '경계')]; e = r'구하는 $k$는 $' + join(S_) + r'$이고 합은 $@V$이다.'
    return O(locals(), v=f, lv=5, q=q, val=V, lo=1, w=w, sol=r'$|@a\sin @B+@c|=k$이면 $\sin @B=\dfrac{k-@c}{@a}$ 또는 $\sin @B=\dfrac{-k-@c}{@a}$이다. 구간에 주기가 @b번 들어 있으므로 교점은 ' + L + '이다. ' + e, key='절댓값 기호를 풀면 사인의 값에 대한 방정식 두 개가 된다.', app='그래프를 그려 꼭대기(높이 $@{tot}$)와 꺾여 올라온 꼭대기(높이 $@t$), 구간의 양 끝을 따로 확인한다.')


@tpl(G2, EL, '지수함수와 로그함수', 5, '대칭인 두 곡선과 삼각형의 넓이', w=1.4)
def k_expline(g):
    e, v, a = g.choice([(Fr(1, 2), Fr(3, 2), Fr(9, 4)), (Fr(1, 2), Fr(2), Fr(4)), (Fr(1, 2), Fr(5, 2), Fr(25, 4)), (Fr(1, 2), Fr(3), Fr(9)), (Fr(1), Fr(2), Fr(2)), (Fr(1), Fr(3), Fr(3)), (Fr(1), Fr(4), Fr(4)), (Fr(1), Fr(5), Fr(5)), (Fr(2), Fr(4), Fr(2)), (Fr(2), Fr(9), Fr(3)), (Fr(2), Fr(16), Fr(4)), (Fr(3, 2), Fr(8), Fr(4)), (Fr(3), Fr(8), Fr(2)), (Fr(1, 2), Fr(7, 2), Fr(49, 4)), (Fr(1), Fr(6), Fr(6)), (Fr(2), Fr(25, 4), Fr(5, 2)), (Fr(2), Fr(9, 4), Fr(3, 2))]); h = g.choice([1, 1, 2]); must(close(float(a)**float(e), v))
    m = v + e + h; D = v - e; AB = R(2, D); cy = 1 / a**h; V = D * (m - cy) / 2; xa, xb, yb = e + h, v + h, e; ar = abs((xa - 0) * (yb - cy) - (xb - 0) * (v - cy)) / 2; must(ar == V and xa + v == m and xb + yb == m)
    X = f'x-{h}'; W = D * m / 2; mx, my = (m + h) / 2, (m - h) / 2; t = D / 2; hh = '' if h == 1 else f'^{h}'
    return O(locals(), v=0, lv=5, q=r'$a>1$인 상수 $a$에 대하여 직선 $y=-x+@m$이 두 곡선 $y=a^{@X},\; y=\log_a(@X)$와 만나는 점을 각각 $\mathrm{A}, \mathrm{B}$라 하고, 곡선 $y=a^{@X}$이 $y$축과 만나는 점을 $\mathrm{C}$라 하자. $\overline{\mathrm{AB}}=@{AB}$일 때, 삼각형 $\mathrm{ABC}$의 넓이는?', val=V, lo=0, w=[(W, '점 $\\mathrm{C}$를 원점으로 보았다.', CF), (2 * V, '삼각형의 넓이에서 2로 나누지 않았다.', OM), (D * abs(m - a) / 2, '점 $\\mathrm{C}$의 $y$좌표를 $a$로 썼다.', CF), (D * (m - 1) / 2, '점 $\\mathrm{C}$의 $y$좌표를 1로 썼다.', CF)], sol=r'두 곡선은 직선 $y=@X$에 대하여 대칭이다. 선분 $\mathrm{AB}$의 중점은 이 직선과 주어진 직선의 교점 $\left(@{mx},@{my}\right)$이고, $\overline{\mathrm{AB}}=@{AB}$이므로 $\mathrm{A}\left(@{xa},@v\right)$이다. $a^{' + F(e, False) + r'}=@v$에서 $a=@a$이고 $\mathrm{C}\left(0,@{cy}\right)$이다. 점 $\mathrm{C}$와 직선 $x+y-@m=0$ 사이의 거리는 $\dfrac{1}{\sqrt2}\left(@m-@{cy}\right)$이므로 넓이는 $\dfrac12\times@{AB}\times\dfrac1{\sqrt2}\left(@m-@{cy}\right)=@V$이다.', key='$y=a^{x-h}$과 $y=\\log_a(x-h)$의 그래프는 직선 $y=x-h$에 대하여 대칭이다.', app='대칭축과 기울기가 $-1$인 직선의 교점이 선분의 중점이라는 것을 쓰면 밑을 바로 구할 수 있다.')


# ══ 5단계: 미적분Ⅰ ═══════════════════════════════
@tpl(G2, DF, '도함수의 활용', 5, '합성한 삼차함수의 방정식의 실근의 개수', sa=True, w=1.4)
def k_comp(g):
    s = g.randint(-3, 2); u = s + 2 * g.choice([1, 1, 2]); a, b = -Fr(3 * (s + u), 2), 3 * s * u; h = Fr((u - s)**3, 2); base = ev([1, a, b, 0], s); top = g.choice([0, 1]); inner = (s, (3 * u - s) // 2) if top == 0 else (u, (3 * s - u) // 2)
    tgt = g.choice(inner); wh = g.choice([0, 0, 1, 2]); M_ = tgt if wh == 1 else tgt + h if wh == 2 else g.randint(-4, 9); c = M_ - base; mm = M_ - h; K = M_ if top == 0 else mm; cs = [1, a, b, c]
    must(ev(cs, s) == M_ and ev(cs, u) == mm and all(ev(cs, i) == K for i in inner))
    n = lambda y: 3 if mm < y < M_ else 2 if y in (mm, M_) else 1; ns = [n(i) for i in inner]; V = sum(ns)
    if V < 3 or max(abs(x) for x in cs) > 30: raise Reject
    # 수치 확인: f(f(x))-K의 부호가 바뀌는 횟수는 홀수 번 겹친 근의 개수와 같다
    r = inner[1]; X0 = [i / 97 - 9.003 for i in range(1800)]; G_ = [ev(cs, ev(cs, x)) - float(K) for x in X0]; must(sum(1 for p, q in zip(G_, G_[1:]) if p * q < 0) == (3 if n(r) == 3 else 1))
    E = P(cs); i1, i2 = inner; j1, j2 = ns
    return O(locals(), v=0, lv=5, q=r'함수 $f(x)=@E$에 대하여 방정식 $(f\circ f)(x)=@K$의 서로 다른 실근의 개수는?', val=V, lo=1, w=[(2, '$f(t)=@K$의 실근의 개수에서 멈추었다.', OM), (6, '$f(x)=t$의 실근이 언제나 3개라고 보았다.' if V != 6 else FILL, CA), (9, '삼차방정식을 두 번 풀면 실근이 9개라고 보았다.', CF), (j1, '$f(t)=@K$의 한 근만 생각했다.', CA)], sol=r'$f(x)$는 $x=@s$에서 극댓값 $@{M_}$, $x=@u$에서 극솟값 $@{mm}$을 갖는다. $f(x)=t$라 하면 $f(t)=@K$이고, 이 방정식의 근은 $t=@{i1}$(중근)과 $t=@{i2}$이다. 곡선 $y=f(x)$가 직선 $y=@{i1}$과 만나는 점은 @{j1}개, 직선 $y=@{i2}$와 만나는 점은 @{j2}개이므로 실근은 모두 $@V$개이다.', key='안쪽 함수를 $t$로 놓으면 방정식을 두 번에 나누어 풀 수 있다.', app='극댓값·극솟값과 $t$의 값을 견주어 교점의 개수를 센다.')


@tpl(G2, DF, '도함수의 활용', 5, '절댓값을 붙인 사차함수의 미분가능성', sa=True, w=1.4)
def k_nondiff(g):
    p, q = -g.choice([1, 2, 3]), g.choice([1, 2, 3]); c = g.randint(-9, 20)
    if p + q == 0: raise Reject
    cs = [3, -4 * (p + q), 6 * p * q, 0, c]; mp, mq, M_ = ev(cs, p), ev(cs, q), c; lo, hi = sorted((mp, mq)); must(all(ev(dv(cs), x) == 0 for x in (p, 0, q)))
    f = g.randrange(2)
    def h(t):  # f(x)=t의 단순근의 개수
        v = [math.inf, mp, M_, mq, math.inf]; return sum(1 for x, y in zip(v, v[1:]) if (x - t) * (y - t) < 0)
    must(h(lo - 1) == 0 and h(lo) == 0 and h(M_ + 1) == 2 and h(M_) == 2 and h(hi) == 2 and h(hi - Fr(1, 2)) == 2 and h(hi + Fr(1, 2)) == 4)
    must(sum(1 for t in range(int(lo) - 3, int(M_) + 4) if h(t) == 4) == M_ - hi - 1)
    E = P(cs); V = M_ - hi - 1 if f == 0 else lo + hi + M_; xl, xh = (p, q) if mp < mq else (q, p)
    if f == 0 and V < 2 or abs(V) > 900: raise Reject
    q_ = r'실수 $t$에 대하여 함수 $g(x)=|@E-t|$가 미분가능하지 않은 실수 $x$의 개수를 $h(t)$라 하자. ' + (r'$h(t)=4$가 되도록 하는 정수 $t$의 개수는?' if f == 0 else r'함수 $h(t)$가 $t=\alpha$에서 불연속인 모든 실수 $\alpha$의 값의 합은?')
    return O(locals(), v=f, lv=5, q=q_, val=V, lo=-999, w=[(M_ - hi + 1, '극댓값이나 극솟값과 같은 $t$까지 넣었다.', '경계'), (M_ - lo - 1, '작은 극솟값부터 세었다.', CF), (M_ - hi, '한쪽 끝의 값만 뺐다.', '경계')] if f == 0 else [(lo + hi, '극댓값을 빠뜨렸다.', CA), (p + q, '함숫값이 아니라 $x$의 값을 더했다.', DR), (M_ + lo, '두 극솟값 가운데 하나만 더했다.', CA)], sol=r'$f(x)=@E$라 하면 $f^{\prime}(x)=12x(@{X1})(@{X2})$이므로 극댓값은 $f(0)=@{M_}$, 극솟값은 $f(@{xl})=@{lo},\; f(@{xh})=@{hi}$이다. $g(x)$는 $f(x)=t$의 근 가운데 그래프가 직선 $y=t$를 가로지르는 곳에서만 미분가능하지 않다. '.replace('@{X1}', lin(p)).replace('@{X2}', lin(q)) + (r'그런 점이 4개이려면 $@{hi}<t<@{M_}$이어야 하므로 정수 $t$는 $@V$개이다.' if f == 0 else r'$h(t)$는 $t\le@{lo}$에서 0, $@{lo}<t\le@{hi}$에서 2, $@{hi}<t<@{M_}$에서 4, $t\ge@{M_}$에서 2이다. 불연속인 곳은 $t=@{lo},\,@{hi},\,@{M_}$이고 합은 $@V$이다.'), key='$|f(x)-t|$는 곡선이 직선 $y=t$에 접하면서 지나지 않는 곳에서는 미분가능하다.', app='극값마다 직선 $y=t$를 그어 가로지르는 점과 접하는 점을 나누어 센다.')


@tpl(G2, DF, '도함수의 활용', 5, '한 점에서 그은 접선의 개수', sa=True, w=1.4)
def k_tan3(g):
    s0 = g.randint(-2, 2); a = -3 * s0; b = nz(g, -6, 6); D = g.choice([2, 3, 4, 5]) * g.choice([1, -1]); p = s0 + D; cs = [1, a, b, 0]; f = g.randrange(2); fp = ev(cs, p); m0 = ev(dv(cs), s0); L = m0 * (p - s0) + ev(cs, s0); must(abs(fp - L) == abs(D)**3)
    lo, hi = sorted((fp, L)); ph = lambda s: ev(dv(cs), s) * (p - s) + ev(cs, s)
    def cnt(t):  # 접점의 x좌표 s의 개수를 부호 변화로 센다
        xs = [Fr(i, 7) + Fr(1, 97) for i in range(-140, 141)]; v = [ph(x) - t for x in xs]; return sum(1 for x, y in zip(v, v[1:]) if x * y < 0)
    must(cnt((lo + hi) / Fr(2)) == 3 and cnt(hi + Fr(1, 2)) == 1 and cnt(lo - Fr(1, 2)) == 1)
    V = hi - lo - 1 if f == 0 else lo + hi; E = P(cs); k = '3' if f == 0 else '2'
    if abs(V) > 900: raise Reject
    return O(locals(), v=f, lv=5, q=r'점 $(@p,t)$에서 곡선 $y=@E$에 그을 수 있는 서로 다른 접선의 개수가 $@k$이 되도록 하는 ' + ('정수 $t$의 개수는?' if f == 0 else '모든 실수 $t$의 값의 합은?'), val=V, lo=-999, w=[(hi - lo + 1, '접선이 2개인 양 끝의 값까지 넣었다.', '경계'), (hi - lo, '양 끝의 값 가운데 하나만 뺐다.', '경계'), (abs(D), '두 극값의 차가 아니라 그때의 $x$의 값의 차를 구했다.', DR)] if f == 0 else [(fp, '점이 곡선 위에 있는 경우만 생각했다.', CA), (L, '변곡점에서의 접선 위에 있는 경우만 생각했다.', CA), (hi - lo, '두 값의 차를 답했다.', DR)], sol=r'접점의 $x$좌표를 $s$라 하고 접선이 점 $(@p,t)$를 지난다고 놓으면 $t=f^{\prime}(s)(@p-s)+f(s)$이다. 오른쪽을 $g(s)$라 하면 $g^{\prime}(s)=f^{\prime\prime}(s)(@p-s)$꼴이 되어 $s=@{s0}$과 $s=@p$에서 극값 $@L,\; @{fp}$를 갖는다. '.replace("f^{\\prime\\prime}(s)(@p-s)$꼴이 되어", "-6(s@{s1})(s@{p1})$이므로").replace('@{s1}', co(-s0, '')).replace('@{p1}', co(-p, '')) + (r'직선 $y=t$와 곡선 $y=g(s)$가 세 점에서 만나야 하므로 $@{lo}<t<@{hi}$이고, 정수 $t$는 $@V$개이다.' if f == 0 else r'교점이 2개이려면 $t$가 극값과 같아야 하므로 합은 $@V$이다.'), key='접선의 개수는 접점의 개수이고, 접점의 $x$좌표에 대한 방정식의 실근의 개수와 같다.', app='점의 $y$좌표만 움직이면 $t=g(s)$ 꼴로 고쳐 그래프와 직선의 교점을 센다.')


@tpl(G2, IN, '정적분의 활용', 5, '원점에 다시 닿는 시각과 움직인 거리', sa=True, w=1.3)
def k_once(g):
    c, m = g.choice([(1, 3), (1, 6), (2, 3), (3, 3), (4, 3), (1, 9), (Fr(1, 2), 6), (Fr(1, 3), 6), (Fr(1, 3), 9)]); k = g.choice([0, 1, 2]); T_ = m + k; X = lambda t: c * t * (t - m)**2; V = 2 * X(Fr(m, 3)) + (X(T_) if k else 0); v = [3 * c, -4 * c * m, c * m * m]
    if Fr(V).denominator > 1 or any(Fr(x).denominator > 1 for x in v): raise Reject
    must(close(sum(abs(ev([float(x) for x in v], (i + .5) * T_ / 6000)) for i in range(6000)) * T_ / 6000, V, 2e-3)); a = v[0]; A, B = -v[1], v[2]; m3 = Fr(m, 3); pk = X(m3); xT = X(T_); Xs = f'{co(c, "t", True)}(t-{m})^2'
    return O(locals(), v=1 if k else 0, lv=5, q=r'원점을 출발하여 수직선 위를 움직이는 점 $\mathrm{P}$의 시각 $t\;(t\ge0)$에서의 속도 $v(t)$가 $v(t)=' + co(a, 't^2', True) + r'-pt+q$ ($p, q$는 양의 상수)이다. 점 $\mathrm{P}$는 출발한 뒤 운동 방향을 두 번 바꾸고, 출발한 뒤 원점에 있는 시각은 $t=@m$뿐이다. 시각 $t=0$에서 $t=@{T_}$까지 점 $\mathrm{P}$가 움직인 거리는?', val=V, lo=0, w=[(pk if not k else 2 * pk, '원점에서 가장 멀어질 때까지의 거리만 구했다.' if not k else '시각 $t=@m$까지만 움직인 거리를 구했다.', CA), (xT if k else 3 * pk, '움직인 거리가 아니라 위치를 구했다.' if k else FILL, DR), (4 * pk + (xT if k else 0), '원점까지 돌아오는 거리를 두 번 더했다.', '중복 처리')], sol=r'위치는 $x(t)=t\left(' + co(c, 't^2', True) + r'-\dfrac p2t+q\right)$이다. 운동 방향을 두 번 바꾸면서 출발한 뒤 $t=@m$에서만 원점에 있으려면 괄호 안이 $' + ('' if c == 1 else F(c)) + r'(t-@m)^2$이어야 한다. 곧 $x(t)=@{Xs}$이고 $v(t)=0$인 시각은 $t=@{m3},\; @m$이다. 원점에서 $x\left(@{m3}\right)=@{pk}$까지 갔다가 돌아오므로 $2\times@{pk}$' + (r', 그 뒤 $x(@{T_})=@{xT}$까지 가므로 모두 $@V$이다.' if k else r', 곧 $@V$이다.'), key='원점에 다시 오는 시각이 하나뿐이면서 방향이 바뀌면 그 시각은 위치의 식의 중근이다.', app='움직인 거리는 방향이 바뀌는 시각마다 끊어서 더한다.')


@tpl(G2, IN, '부정적분과 정적분', 5, '정적분으로 정의된 함수가 극값을 세 개 가질 조건', sa=True, w=1.3)
def k_oneext(g):
    s = g.randint(-3, 2); u = s + 2 * g.choice([1, 1, 2]); a, b = -Fr(3 * (s + u), 2), 3 * s * u; M0, m0 = ev([1, a, b, 0], s), ev([1, a, b, 0], u); f = g.randrange(2); E = P([1, a, b, 0]) + '+k'; must(M0 - m0 == Fr((u - s)**3, 2)); al = g.choice([0, 1, -1, 2])
    n3 = [k for k in range(-200, 201) if m0 + k < 0 < M0 + k]; V = len(n3) if f == 0 else sum(n3) if len(n3) < 40 else None
    if not n3 or V in (0, None) or max(abs(a), abs(b)) > 30: raise Reject
    lo, hi = -M0, -m0
    return O(locals(), v=f, lv=5, q=r'실수 전체의 집합에서 정의된 함수 $g(x)=\displaystyle\int_{@{al}}^{x}(@E)\,dt$가 극값을 세 개 갖도록 하는 '.replace('@E', E.replace('x', 't')) + ('정수 $k$의 개수는?' if f == 0 else '모든 정수 $k$의 값의 합은?'), val=V, lo=-999, w=[(len(n3) + 2, '피적분함수의 극값이 0이 되는 $k$까지 넣었다.', '경계'), (len(n3) + 1, '한쪽 끝의 값까지 넣었다.', '경계'), (M0 - m0, '두 극값의 차를 답했다.', DR)] if f == 0 else [(sum(n3) + lo + hi, '피적분함수의 극값이 0이 되는 $k$까지 넣었다.', '경계'), (-V, '$k$의 범위의 부호를 반대로 구했다.', SG), (len(n3), '정수 $k$의 개수를 답했다.', DR)], sol=r'$g^{\prime}(x)=@E$이므로 삼차방정식 $@E=0$이 서로 다른 세 실근을 가져야 한다. $y=@E$는 $x=@s$에서 극댓값 $@{M1}+k$, $x=@u$에서 극솟값 $@{m1}+k$를 가지므로 $@{lo}<k<@{hi}$이다. 답은 $@V$이다.'.replace('@{M1}+k', f'k{co(M0, "")}' if M0 else 'k').replace('@{m1}+k', f'k{co(m0, "")}' if m0 else 'k'), key='정적분으로 정의된 함수의 도함수는 피적분함수이다.', app='아래끝의 수는 극값의 개수에 영향을 주지 않는다.')


@tpl(G2, SQ, '수열의 합', 5, '곡선과 직선으로 둘러싸인 부분의 격자점', sa=True, w=1.4)
def k_lattice(g):
    f = g.randrange(3); m = g.randint(3, 7); c = g.choice([1, 1, 2]) if f == 0 else 1
    if f == 0: an = lambda n: sum(c * n * n - c * k * k + 1 for k in range(-n, n + 1)); reg = r'곡선 $y=@*cx^2$과 직선 $y=@*cn^2$'; br = lambda n: sum(1 for x in range(-n, n + 1) for y in range(0, c * n * n + 1) if y >= c * x * x); s = r'$x=k$일 때 $y$좌표가 될 수 있는 정수는 $@*ck^2$부터 $@*cn^2$까지 $@*cn^2-@*ck^2+1$개이다. $k=-n$부터 $n$까지 더하면 '
    elif f == 1: an = lambda n: sum(n * k - k * k + 1 for k in range(n + 1)); reg = r'곡선 $y=x^2$과 직선 $y=nx$'; br = lambda n: sum(1 for x in range(n + 1) for y in range(n * n + 1) if x * x <= y <= n * x); s = r'$x=k\;(0\le k\le n)$일 때 $y$좌표가 될 수 있는 정수는 $k^2$부터 $nk$까지 $nk-k^2+1$개이다. $k=0$부터 $n$까지 더하면 '
    else: an = lambda n: sum(n * n - k * k + 1 for k in range(n + 1)); reg = r'곡선 $y=\sqrt x$와 $x$축 및 직선 $x=n^2$'; br = lambda n: sum(1 for x in range(n * n + 1) for y in range(n + 1) if y * y <= x); s = r'$y=k\;(0\le k\le n)$일 때 $x$좌표가 될 수 있는 정수는 $k^2$부터 $n^2$까지 $n^2-k^2+1$개이다. $k=0$부터 $n$까지 더하면 '
    must(all(an(n) == br(n) for n in range(1, m + 1))); xs = [an(n) for n in range(1, m + 1)]; V = sum(xs) if g.random() < .6 else xs[-1] - xs[-2]; tot = V == sum(xs); i1 = m - 1
    inn = [sum(1 for x in range(-n, n + 1) if c * n * n - c * x * x - 1 > 0 for _ in range(c * n * n - c * x * x - 1)) if f == 0 else an(n) - 2 * n for n in range(1, m + 1)]
    if V > 999: raise Reject
    return O(locals(), v=f, lv=5 if tot else 4, q=r'자연수 $n$에 대하여 ' + reg + r'으로 둘러싸인 부분(경계선을 포함한다.)에 속하고 $x$좌표와 $y$좌표가 모두 정수인 점의 개수를 $a_n$이라 하자. ' + (r'$\displaystyle\sum_{n=1}^{@m}a_n$의 값은?' if tot else r'$a_@m-a_@{i1}$의 값은?'), val=V, lo=1, w=[(sum(inn) if tot else inn[-1] - inn[-2], '경계선 위의 점을 빼고 세었다.' if f == 0 else FILL, CN), (sum(x - (2 * n + 1 if f == 0 else n + 1) for n, x in enumerate(xs, 1)) if tot else V - (2 if f == 0 else 1), '세로줄마다 1을 더하지 않았다.' if f < 2 else '가로줄마다 1을 더하지 않았다.', MS), (xs[-1], '$a_@m$의 값만 구했다.', DR)], sol=s + r'$a_n$이다. 차례로 구하면 $' + '$, $'.join(f'a_{i}={x}' for i, x in enumerate(xs, 1) if tot or i >= m - 1) + r'$이므로 답은 $@V$이다.', key='격자점은 세로줄이나 가로줄 하나를 고정하고 센 뒤 더한다.', app='연속한 정수의 개수는 (끝 수)−(처음 수)+1이다.')


# ══ 5단계: 확률과 통계 ════════════════════════════
@tpl(G2, CO, '여러 가지 순열', 5, '이웃한 두 수에 조건이 있는 나열', sa=True, w=1.4)
def k_adj(g):
    f = g.randrange(3); n = g.choice([3, 4, 5]); m = g.choice([4, 5, 6])
    ok = [lambda t: t[0] == t[-1], lambda t: t[0] != t[-1], lambda t: True][f]; st = (lambda x, y: x != y) if f < 2 else (lambda x, y: abs(x - y) <= 1)
    if n**m > 4100: raise Reject
    V = sum(1 for t in product(range(1, n + 1), repeat=m) if ok(t) and all(st(x, y) for x, y in zip(t, t[1:]))); X = join(range(1, n + 1), ', ')
    if V > 999: raise Reject
    if f < 2:
        A, B = [n], [0]  # 첫 수와 끝 수가 같은 것, 다른 것
        for _ in range(m - 1): A.append(B[-1]); B.append(A[-2] * (n - 1) + B[-1] * (n - 2))
        must((A if f == 0 else B)[-1] == V); s = r'이웃한 수가 모두 다른 $k$자리 수 가운데 첫 수와 끝 수가 같은 것을 $a_k$개, 다른 것을 $b_k$개라 하자. $a_{k+1}=b_k$이고, $b_{k+1}=@{n1}a_k+@{n2}b_k$이다. $a_1=@n,\; b_1=0$에서 차례로 구하면 $(a_k,b_k)$는 $'.replace('@{n1}', str(n - 1)).replace('@{n2}b_k', co(n - 2, 'b_k', True)) + '$, $'.join(f'({x},{y})' for x, y in zip(A, B)) + r'$이다. 답은 $@V$이다.'; c = r'첫째 자리의 수와 마지막 자리의 수는 서로 ' + ['같다.', '다르다.'][f]; bx = ['(가) 이웃한 두 자리의 수는 서로 다르다.', '(나) ' + c]; w = [(n * (n - 1)**(m - 1), '조건 (나)를 쓰지 않았다.', CN), (n * (n - 1)**(m - 2) if f == 0 else n * (n - 1)**(m - 2) * (n - 2) or 1, '마지막 두 자리의 수가 서로 다르다는 것을 살피지 않았다.' if f == 0 else '마지막 자리의 수를 언제나 두 수와 다르게만 골랐다.', CN), (perm(n, m - 1) if f == 0 and n >= m - 1 else n**(m - 1), '이웃하지 않은 자리의 수까지 모두 달라야 한다고 보았다.' if f == 0 and n >= m - 1 else '조건 (가)를 쓰지 않았다.', CN)]
    else:
        v = [1] * n; H = [v]
        for _ in range(m - 1): v = [sum(v[j] for j in range(n) if abs(i - j) <= 1) for i in range(n)]; H.append(v)
        must(sum(v) == V); s = r'끝 수가 $1, 2, \cdots, @n$인 것의 개수를 차례로 적는다. 한 자리를 늘릴 때마다 각 칸은 바로 앞 줄에서 차가 1 이하인 칸들의 합이다. 표는 $'.replace(r'1, 2, \cdots, @n', X) + r'\to'.join('(' + ','.join(map(str, h)) + ')' for h in H) + r'$이고, 마지막 줄의 합은 $@V$이다.'; bx = ''; w = [(n * 3**(m - 1), '양 끝의 수 $1$과 $@n$에서도 다음 수가 세 가지라고 보았다.', '경계'), (n * 2**(m - 1), '같은 수가 이어지는 경우를 빠뜨렸다.', CA), (V - n, '모든 자리의 수가 같은 경우를 빠뜨렸다.', CA)]
    q = r'숫자 $@X$ 중에서 중복을 허락하여 @m개를 택해 일렬로 나열하여 만들 수 있는 @m자리 자연수 중에서 ' + ('다음 조건을 만족시키는 수의 개수는?' if f < 2 else '이웃한 두 자리의 수의 차가 모두 $1$ 이하인 수의 개수는?')
    return O(locals(), v=f, lv=5, q=q, box=bx, val=V, lo=1, w=w, sol=s, key='한 자리씩 늘려 가며 끝 수에 따라 나누어 세면 겹치거나 빠뜨리지 않는다.', app='작은 자릿수에서 표를 만들고 규칙을 세운 뒤 필요한 자리까지 늘린다.')


@tpl(G3, PB, '조건부확률', 5, '동전 두 개를 뒤집는 시행의 되풀이', w=1.4)
def k_coin(g):
    n = g.choice([4, 5, 6, 7]); h = g.randint(1, n - 1); t = g.choice([2, 3]); go = g.choice([n, 0, h]); T_ = comb(n, 2)
    def step(i): return [(j, Fr(w, T_)) for j, w in ((i - 2, comb(i, 2)), (i, i * (n - i)), (i + 2, comb(n - i, 2))) if w]
    paths = [([h], Fr(1))]
    for _ in range(t): paths = [(p + [j], w * x) for p, w in paths for j, x in step(p[-1])]
    good = [(p, w) for p, w in paths if p[-1] == go]; V = sum(w for _, w in good)
    if not good or not 0 < V < 1 or len(good) > 6 or V.denominator > 3500 or len(good) < 2: raise Reject
    d = {h: Fr(1)}
    for _ in range(t):
        e = Counter()
        for i, w in d.items():
            for a in range(n):
                for b in range(a): e[i + (-1 if a < i else 1) + (-1 if b < i else 1)] += w / T_
        d = e
    must(d[go] == V); wd = '모두 앞면이 보이도록' if go == n else '모두 뒷면이 보이도록' if go == 0 else f'앞면이 보이는 동전이 다시 {h}개가 되도록'; L = ', '.join('$' + r'\to '.join(map(str, p)) + f'$일 확률 ${F(w)}$' for p, w in good); b = n - h; c0 = good[0][1]; one_ = max(w for _, w in good); W = Fr(1, n + 1)
    r = O(locals(), v=0 if go in (0, n) else 1, lv=5, q=r'탁자 위에 @n개의 동전이 놓여 있다. 이 중 @h개는 앞면이, @b개는 뒷면이 보인다. 이 @n개의 동전 중에서 임의로 서로 다른 2개의 동전을 골라 각각 한 번씩 뒤집는 시행을 @t번 되풀이한다. 시행을 모두 마친 뒤 @{wd} 놓여 있을 확률은?', val=V, w=[(one_, '앞면의 개수가 바뀌는 순서를 한 가지만 생각했다.', CA), (good[0][1] if good[0][1] != one_ else good[-1][1], '마지막에 이르는 한 가지 길만 셈했다.', CA), (W, '앞면의 개수가 어떤 값이든 가능성이 같다고 보았다.', CF), (1 - V, '반대의 경우가 일어날 확률을 구했다.', DR)], sol=r'앞면의 개수에 따라 나눈다. 앞면이 $i$개일 때 고른 두 동전이 모두 앞면이면 2개 줄고, 하나씩이면 그대로이고, 모두 뒷면이면 2개 늘어난다. 조건에 맞는 앞면의 개수의 변화는 ' + L + r'이다. 더하면 $@V$이다.', key='앞면의 개수만 보면 시행마다 세 갈래로 나뉜다.', app='앞면의 개수를 화살표로 이어 그린 뒤, 끝이 맞는 길의 확률을 모두 더한다.', **PQ)
    return r


@tpl(G3, ST, '정규분포', 5, '두 정규분포 곡선의 높이와 평균의 범위', w=1.4)
def k_normfg(g):
    s = g.choice([2, 4, 5, 6, 8, 10]); m1 = g.randint(10, 60); de = g.choice([1, 2, 3, 4, 5, 6, 8, 10]); a = m1 + g.choice([1, -1]) * de; b = m1 + nz(g, -20, 20); f = g.randrange(2); hi, lo = b + de, b - de; z = g.choice(['0.5', '1.0', '1.5', '2.0', '2.5']); sg = g.choice([1, -1]); m2 = hi if f == 0 else lo; c = m2 + (sg if f == 0 else -sg) * Fr(z) * s
    if Fr(c).denominator > 1 or lo < 1 or c < 1: raise Reject
    ph = Fr(Z[z]); V = Fr(1, 2) - ph if sg > 0 else Fr(1, 2) + ph; phi = lambda x: .5 * math.erfc(-x / 2**.5); pr = lambda m: 1 - phi((float(c) - m) / s) if f == 0 else phi((float(c) - m) / s)
    must(close(max(pr(lo + (hi - lo) * i / 400) for i in range(401)), V, 2e-4)); t = f'Y\\ge{F(c)}' if f == 0 else f'Y\\le{F(c)}'; zz = f'Z\\{"ge" if f == 0 else "le"}{"-" if (sg < 0) == (f == 0) else ""}{float(z):g}'; oth = zval(['ge', 'le'][f], ('-' if (sg < 0) == (f == 0) else '') + z)[0]; must(oth == V)
    z2 = abs(c - b) / Fr(s); e = f'0.5{"-" if sg > 0 else "+"}{Z[z]}'; s2 = f'{s}^2'
    return O(locals(), w=zpool(V, [(1 - V, '반대쪽 구간의 확률을 구했다.', '구간 오류'), (ph, '0부터의 확률을 그대로 답했다.', '구간 오류')] + ([(Fr(Z[f'{float(z2):.1f}']) + Fr(1, 2) if ((c < b) == (f == 0)) else Fr(1, 2) - Fr(Z[f'{float(z2):.1f}']), '$m=@b$일 때의 확률을 구했다.', CN)] if f'{float(z2):.1f}' in Z and Fr(f'{float(z2):.1f}') == z2 else [])), v=f, lv=5, fig=ZT, q=r'확률변수 $X$는 정규분포 $\mathrm{N}(@{m1},@{s2})$을, 확률변수 $Y$는 정규분포 $\mathrm{N}(m,@{s2})$을 따르고, $X$와 $Y$의 확률밀도함수는 각각 $f(x)$와 $g(x)$이다. $f(@a)\le g(@b)$를 만족시키는 모든 실수 $m$에 대하여 $\mathrm{P}(@t)$의 최댓값을 표준정규분포표를 이용하여 구한 것은?', val=V, tex=d4, step=Fr(5), hi=1, lo=Fr(1, 9999), sol=r'두 곡선은 모양이 같고 평균에서 멀수록 낮아진다. $f(@a)\le g(@b)$이면 $@b$가 $m$에서 떨어진 거리가 $@a$가 $@{m1}$에서 떨어진 거리 $@{de}$보다 크지 않다. $|m-@b|\le@{de}$에서 $@{lo}\le m\le@{hi}$이다. $\mathrm{P}(@t)$는 $m=@{m2}$일 때 가장 크므로 $\mathrm{P}(@{zz})=@e=' + d4(V) + '$이다.', key='표준편차가 같은 두 정규분포 곡선은 평행이동하면 겹치므로 높이는 평균과의 거리로 견준다.', app='함숫값의 대소를 평균에서 떨어진 거리의 대소로 바꾼다.')
