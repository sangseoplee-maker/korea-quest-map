"""공통수학 새 유형 — 다항식·방정식·경우의 수·행렬(공통수학1), 도형·집합·함수(공통수학2)를 다른 상황과 물음으로 묻는 틀"""
import math
from itertools import permutations, product, combinations
from mathlib import *
from math5 import A1, A2, A3, A4, SG, MS, CF, DR, mat, mm, ma
from math6 import B1, B2, B3, pt
from math7 import pi
OM, CC, CT_, BD, CA = '계산 실수', '개념 혼동', '세기 실수', '경계 확인', '경우 누락'
G = '1'


def need(c):
    if not c: raise Reject
    return True

C_ = math.comb


# ── 다항식 ─────────────────────────────────────────
@tpl(G, A1, '다항식의 연산', 3, '길이와 넓이로 주어진 곱셈 공식', sa=True, w=1.2)
def polyedge(g):
    f = g.randrange(4)
    if f == 0:
        a, b = g.sample(range(1, 9), 2); s = a + b; c = a**3 + b**3; ab = a * b; V = 6 * (a * a + b * b); r2 = s * s - 2 * ab
        return O(locals(), v=0, lv=4, q=r'길이가 $@s$인 선분 $\mathrm{AB}$ 위의 한 점 $\mathrm C$에 대하여 두 선분 $\mathrm{AC},\; \mathrm{CB}$를 각각 한 모서리로 하는 두 정육면체를 만들었다. 두 정육면체의 부피의 합이 $@c$일 때, 두 정육면체의 겉넓이의 합은?', val=V, lo=1, w=[(r2, '한 면의 넓이의 합만 구했다.', MS), (6 * s * s, '$a^2+b^2$을 $(a+b)^2$으로 보았다.', CF), (6 * ab, '$ab$의 값으로 겉넓이를 구했다.', DR), (4 * r2, '정육면체의 면의 수를 $4$로 보았다.', CC)], sol=r'두 모서리의 길이를 $a,b$라 하면 $a+b=@s$이고 $a^3+b^3=(a+b)^3-3ab(a+b)=@c$이므로 $ab=@{ab}$이다. $a^2+b^2=@s^2-2\times@{ab}=@{r2}$이므로 겉넓이의 합은 $6\times@{r2}=@V$이다.', key='세제곱의 합과 합을 알면 곱을 구할 수 있다.', app='길이를 문자로 놓고 합과 곱으로 고쳐 쓴다.')
    if f == 1:
        a, b, c = g.choice([(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29), (6, 8, 10), (9, 12, 15), (12, 16, 20), (10, 24, 26), (15, 20, 25), (9, 40, 41), (12, 35, 37)]); L, S_ = a + b + c, a * b // 2; V = c
        return O(locals(), v=1, q=r'둘레의 길이가 $@L$이고 넓이가 $@{S_}$인 직각삼각형의 빗변의 길이는?', val=V, lo=1, w=[(b, '빗변이 아닌 긴 변의 길이를 답했다.', DR), (a + b, '빗변이 아닌 두 변의 길이의 합을 답했다.', DR), (Fr(L * L - 2 * S_, 2 * L), '넓이에서 두 변의 곱을 구할 때 $2$를 곱하지 않았다.', MS), (a, '가장 짧은 변의 길이를 답했다.', DR)], sol=r'빗변의 길이를 $c$, 나머지 두 변의 길이를 $a,b$라 하면 $a+b=@L-c,\; ab=@P$이다. $(a+b)^2=a^2+b^2+2ab$에서 $(@L-c)^2=c^2+2\times@P$이므로 $@M c=@N$이고 $c=@V$이다.'.replace('@P', str(2 * S_)).replace('@M', str(2 * L)).replace('@N', str(L * L - 4 * S_)), key='피타고라스 정리와 $(a+b)^2$의 전개식을 함께 쓴다.', app='둘레와 넓이는 합과 곱의 정보로 바뀐다.')
    if f == 2:
        a, b, c = g.sample(range(-4, 7), 3); k = g.choice([1, 1, 2]); A = mul(mul([k, a], [1, b]), [1, c]); B = mul([1, b], [1, c]); X, Y = P(A), P(B); p = g.randint(5, 12); V = k * p + a
        if min(p + a, p + b, p + c) < 1 or a == 0: raise Reject
        return O(locals(), v=2, lv=2, q=r'부피가 $@X$이고 밑면의 넓이가 $@Y$인 직육면체가 있다. $x=@p$일 때, 이 직육면체의 높이는?', val=V, lo=1, w=[(ev(B, p), '밑면의 넓이를 답했다.', DR), (k * p - a, '상수항의 부호를 반대로 썼다.', SG), (k * p, '몫의 상수항을 빠뜨렸다.', MS), (V + 2 * b if b else V + 1, FILL, OM)], sol=r'높이는 $(@X)\div(@Y)=@Q$이다. $x=@p$를 넣으면 $@V$이다.'.replace('@Q', P([k, a])), key='부피를 밑면의 넓이로 나누면 높이가 된다.', app='최고차항과 상수항만 비교해도 몫이 정해진다.')
    a, b = sorted(g.sample(range(2, 12), 2)); s, d2 = a + b, a * a + b * b; r = g.choice([0, 1]); V = a * b; L = 2 * s; D = R(d2)
    return O(locals(), v=3, q=r'둘레의 길이가 $@L$이고 대각선의 길이가 $@D$인 직사각형의 넓이는?', val=V, lo=1, w=[(2 * V, '곱의 두 배를 답했다.', OM), (Fr(L * L - d2, 2), '둘레의 길이를 두 변의 길이의 합으로 보았다.', CF), (Fr(d2, 2), '정사각형으로 보고 넓이를 구했다.', CC)], sol=r'가로와 세로의 길이를 $a,b$라 하면 $a+b=@s,\; a^2+b^2=@{d2}$이다. $2ab=@s^2-@{d2}=@W$이므로 $ab=@V$이다.'.replace('@W', str(2 * V)), key='합의 제곱에서 제곱의 합을 빼면 곱의 두 배이다.', app='둘레의 길이는 합의 두 배임을 잊지 않는다.')


@tpl(G, A1, '항등식과 나머지정리', 4, '항등식을 만족시키는 다항식 찾기', sa=True, w=1.2)
def polyrel(g):
    f = g.randrange(3)
    if f == 0:
        a, b, c = nz(g, -3, 4), g.randint(-5, 6), g.randint(-5, 9); k = g.choice([3, 4, 5, 6, -2]); h = [a, b, c]; D = [2 * a, a + b]; V = ev(h, k); X = P(D)
        return O(locals(), v=0, q=r'이차식 $P(x)$가 모든 실수 $x$에 대하여 $P(x+1)-P(x)=@X$를 만족시키고 $P(0)=@c$일 때, $P(@k)$의 값은?', val=V, lo=-999, w=[(ev([a, a + b, c], k), '$P(x+1)$을 전개할 때 나오는 상수항을 빠뜨렸다.', MS), (V - c, '$P(0)$의 값을 더하지 않았다.', MS), (ev(D, k), '차의 식에 $x=@k$를 넣었다.', DR), (ev([2 * a, b, c], k), '이차항의 계수를 절반으로 나누지 않았다.', OM)], sol=r'$P(x)=ax^2+bx@+c$라 하면 $P(x+1)-P(x)=2ax+a+b$이다. $@X$와 비교하면 $a=@a,\; b=@b$이므로 $P(@k)=@V$이다.', key='차수를 정한 뒤 계수를 문자로 놓고 비교한다.', app='이차식이면 $P(x+1)-P(x)$는 일차식이 된다.')
    if f == 1:
        n = g.choice([2, 3, 3, 4]); c = g.choice([1, 2, 3, -1, -2]); h = lambda x: c * math.prod(x - i for i in range(n)); p = g.choice([n, n + 1, -1]); m = g.choice([x for x in range(-2, n + 4) if x not in (p,) and x not in range(n)]); a, V = h(p), h(m); W_ = ''.join('x' if i == 0 else f'(x-{i})' for i in range(n)); nm = {2: '이차식', 3: '삼차식', 4: '사차식'}[n]; roots = ', '.join(map(str, range(n)))
        must(all(x * h(x - 1) == (x - n) * h(x) for x in range(-6, 9)))
        if abs(V) > 900 or p == m: raise Reject
        return O(locals(), v=1, lv=5 if n > 2 else 4, q=r'@{nm} $P(x)$가 모든 실수 $x$에 대하여 $xP(x-1)=(x-@n)P(x)$를 만족시키고 $P(@p)=@a$일 때, $P(@m)$의 값은?', val=V, lo=-999, w=[(Fr(V, c) if c != 1 else 2 * V, '최고차항의 계수를 $1$로 보았다.' if c != 1 else FILL, CC), (-V, '부호를 잘못 계산했다.', SG), (c * m**n, '근이 모두 $0$이라고 보았다.', CC), (Fr(a * m, p), '$P(x)$의 값이 $x$에 비례한다고 보았다.', CC)], sol=r'$x=0$을 넣으면 $P(0)=0$이고, $x=1, 2, \cdots$를 차례로 넣으면 $P(x)=0$의 근은 $@{roots}$이다. $P(x)=k@{W_}$라 하면 $P(@p)=@a$에서 $k=@c$이므로 $P(@m)=@V$이다.', key='한쪽이 0이 되는 $x$의 값을 넣어 근을 찾는다.', app='찾은 근의 개수가 차수와 같아지면 식이 정해진다.')
    a, b, c = g.choice([1, 1, 2, 3]), g.randint(-5, 5), g.randint(-6, 8); s = nz(g, -3, 3); h = [a, b, c]; e = add(add([a * y for y in mul([1, 0, s], [1, 0, s])], [b, 0, b * s]), [c]); X = P(e); k = g.choice([2, 3, 4, 5, -1, -2]); V = ev(h, k)
    if k < s and False: raise Reject
    return O(locals(), v=2, lv=3, q=r'다항식 $P(x)$가 모든 실수 $x$에 대하여 $P(x^2@T)=@X$를 만족시킬 때, $P(@k)$의 값은?'.replace('@T', co(s, '')), val=V, lo=-999, w=[(ev(e, k), '오른쪽 식의 $x$에 $@k$를 넣었다.', DR), (a * k * k + ev(e, 0) + e[2] * k, '$x^2$을 그대로 $x$로 바꾸었다.', CC), (ev(h, k + 2 * s), FILL, OM), (V - c, '상수항을 빠뜨렸다.' if c else FILL, MS)], sol=r'$x^2@T=t$라 하면 $x^2=t@U$이다. 오른쪽 식에 넣어 정리하면 $P(t)=@H$이므로 $P(@k)=@V$이다.'.replace('@T', co(s, '')).replace('@U', co(-s, '')).replace('@H', P(h, 't')), key='괄호 안의 식을 한 문자로 놓고 오른쪽도 그 문자로 쓴다.', app='두 다항식이 무수히 많은 값에서 같으면 항등식이다.')


@tpl(G, A1, '항등식과 나머지정리', 3, '나머지에 대한 조건의 활용', sa=True, w=1.3)
def divrel(g):
    f = g.randrange(4); nd = lambda c: lin(c)
    if f == 0:
        a, b = g.sample(range(-4, 6), 2); p, q = nz(g, -4, 5), g.randint(-6, 7); m = g.choice([2, 3, -1, 4]); d = g.randint(-3, 4); n = a - m * d; V = p * a + q; D = P(mul([1, -a], [1, -b])); Rm = P([p, q]); X = P([m, n])
        return O(locals(), v=0, q=r'다항식 $P(x)$를 $@D$로 나누었을 때의 나머지가 $@{Rm}$이다. 다항식 $P(@X)$를 $@Y$로 나누었을 때의 나머지는?'.replace('@Y', lin(d) if d else 'x'), val=V, lo=-99, w=[(p * d + q, '나머지의 식에 $x=@d$를 그대로 넣었다.', DR), (p * b + q, '나누는 식의 다른 근 $@b$를 넣었다.', CC), (p * n + q, '$x=0$일 때의 값을 넣었다.', CC), (-V, '부호를 반대로 썼다.', SG)], sol=r'구하는 나머지는 $x=@d$일 때 $P(@X)$의 값이므로 $P(@a)$이다. $@D=(@A)(@B)$이므로 $P(@a)$는 나머지 $@{Rm}$에 $x=@a$를 넣은 $@V$이다.'.replace('@A', lin(a) if a else 'x').replace('@B', lin(b) if b else 'x'), key='$P(@X)$에서 괄호 안의 값을 먼저 계산한다.', app='나누는 식이 0이 되는 값에서는 $P(x)$와 나머지의 값이 같다.')
    if f == 1:
        a, b = g.sample(range(-4, 6), 2); r, s = nz(g, -6, 8), nz(g, -5, 6); V = s * (b - a) + r
        if a * b == 0: raise Reject
        return O(locals(), v=1, q=r'다항식 $P(x)$를 $@A$로 나누었을 때의 몫은 $Q(x)$, 나머지는 $@r$이다. $Q(x)$를 $@B$로 나누었을 때의 나머지가 $@s$일 때, $P(x)$를 $@B$로 나누었을 때의 나머지는?'.replace('@A', lin(a)).replace('@B', lin(b)), val=V, lo=-99, w=[(s, '몫의 나머지를 그대로 답했다.', DR), (s * (b - a), '처음 나머지 $@r$을 더하지 않았다.', MS), (s + r, '나누는 식의 값을 곱하지 않았다.', MS), (s * (a - b) + r, '나누는 식의 값의 부호를 반대로 썼다.', SG)], sol=r'$P(x)=(@A)Q(x)@+r$이고 $Q(@b)=@s$이다. $x=@b$를 넣으면 $P(@b)=@!c\times@!s@+r=@V$이다.'.replace('@A', lin(a)).replace('@!c', f'({b - a})' if b < a else str(b - a)), key='나눗셈을 등식으로 쓰고 필요한 $x$의 값을 넣는다.', app='몫에 대한 나머지는 $Q(@b)$의 값이다.')
    if f == 2:
        a = nz(g, -3, 5); u, v_ = nz(g, -6, 9), nz(g, -6, 9); s, p = u + v_, u * v_; V = u * u + v_ * v_
        if s == 0: raise Reject
        return O(locals(), v=2, q=r'두 다항식 $P(x), Q(x)$에 대하여 $P(x)+Q(x)$를 $@A$로 나누었을 때의 나머지가 $@s$이고, $P(x)Q(x)$를 $@A$로 나누었을 때의 나머지가 $@p$이다. $\{P(x)\}^2+\{Q(x)\}^2$을 $@A$로 나누었을 때의 나머지는?'.replace('@A', lin(a)), val=V, lo=-999, w=[(s * s - p, '곱을 두 배 하지 않고 뺐다.', OM), (s * s, '제곱의 합을 합의 제곱으로 보았다.', CF), (s * s + 2 * p, '곱의 항의 부호를 반대로 썼다.', SG)], sol=r'$P(@a)+Q(@a)=@s,\; P(@a)Q(@a)=@p$이다. 구하는 나머지는 $\{P(@a)\}^2+\{Q(@a)\}^2=@!s^2-2\times@!p=@V$이다.', key='나머지는 $x=@a$일 때의 함숫값이다.', app='두 함숫값의 합과 곱을 아는 문제로 바뀐다.')
    a = g.choice([1, 2, 3, -1, -2]); b = g.choice([x for x in range(-3, 5) if x not in (a, 0)]); r1, r2 = nz(g, -9, 12), nz(g, -9, 12); m = Fr(r2 - r1, b - a); n = r1 - m * a; k = g.choice([x for x in range(-4, 7) if x not in (a, b)]); V = m * k + n
    if m.denominator > 1 or m == 0: raise Reject
    D = P(mul([1, -a], [1, -b]))
    return O(locals(), v=3, q=r'다항식 $P(x)$를 $@A$로 나누었을 때의 나머지는 $@{r1}$, $@B$로 나누었을 때의 나머지는 $@{r2}$이다. $P(x)$를 $@D$로 나누었을 때의 나머지를 $R(x)$라 할 때, $R(@k)$의 값은?'.replace('@A', lin(a)).replace('@B', lin(b)), val=V, lo=-99, w=[(r1 * r2, '두 나머지를 곱했다.', CF), (r1 + r2, '두 나머지를 더했다.', CF), (-m * k + n, '일차항의 계수의 부호를 반대로 구했다.', SG), (n, '상수항만 답했다.', DR)], sol=r'나누는 식이 이차식이므로 $R(x)=ax+b$이다. $R(@a)=@{r1},\; R(@b)=@{r2}$이므로 $R(x)=@X$이고 $R(@k)=@V$이다.'.replace('@X', P([m, n])), key='이차식으로 나눈 나머지는 일차 이하의 식이다.', app='나누는 식이 0이 되는 두 값에서 식을 두 개 만든다.')


@tpl(G, A1, '항등식과 나머지정리', 3, '한 일차식의 거듭제곱으로 정리하기', sa=True, w=1.1)
def synthdiv(g):
    f = g.randrange(2); k = g.choice([1, 2, 3, -1, -2]); a, b, c, d = g.choice([1, 1, 2, 3]), nz(g, -4, 6), nz(g, -5, 7), nz(g, -6, 9); B = [1, -k]; e = add(add([a * y for y in mul(mul(B, B), B)], [b * y for y in mul(B, B)]), add([c * y for y in B], [d])); X = P(e); L = lin(k); E = f'a({L})^3+b({L})^2+c({L})+d'
    if f == 0:
        V = a * b + c * d
        return O(locals(), v=0, q=r'모든 실수 $x$에 대하여 등식 $@X=@E$가 성립할 때, $ab+cd$의 값은? (단, $a,b,c,d$는 상수이다.)', val=V, lo=-99, w=[(a * d + b * c, '상수의 순서를 섞어 썼다.', DR), (ev(e, 1), '$x=1$을 넣은 값을 답했다.', DR), (a + b + c + d, '네 상수의 합을 답했다.', DR), (e[0] * e[1] + e[2] * e[3], '전개한 식의 계수를 그대로 썼다.', CC)], sol=r'$@L$로 거듭 나누면 나머지가 차례로 $d=@d,\; c=@c,\; b=@b$이고 마지막 몫이 $a=@a$이다. $ab+cd=@!a\times@!b+@!c\times@!d=@V$이다.', key='몫을 같은 일차식으로 계속 나누면 나머지가 $d,c,b$의 순서로 나온다.', app='조립제법을 되풀이하면 빠르다.')
    if k < 0 or min(b, c, d) < 0 and False: raise Reject
    V = 1000 * d + 100 * c + 10 * b + a; z = f'{k}.1'
    if not 0 < V < 10000: raise Reject
    return O(locals(), v=1, lv=4, q=r'다항식 $P(x)=@X$에 대하여 $1000\times P(@z)$의 값은?', val=V, lo=1, w=[(1000 * d + 100 * c + 10 * b, '마지막 항을 빠뜨렸다.', MS), (1000 * a + 100 * b + 10 * c + d, '상수의 순서를 거꾸로 썼다.', CC), (1000 * (a + b + c + d), '$x-@k$의 값을 $1$로 넣었다.', OM), (1000 * d, '$P(@k)$의 값만 구했다.', DR)], sol=r'$@L$로 거듭 나누어 정리하면 $P(x)=@Z$이다. $x=@z$이면 $@L=0.1$이므로 $1000P(@z)=@a+10\times@!b+100\times@!c+1000\times@!d=@V$이다.'.replace('@Z', co(a, f'({L})^3', True) + co(b, f'({L})^2') + co(c, f'({L})') + co(d, '')), key='넣을 값에 가까운 정수로 식을 정리하면 계산이 쉬워진다.', app='$x-@k=0.1$의 거듭제곱은 자릿수만 바꾼다.')


@tpl(G, A1, '항등식과 나머지정리', 4, '함숫값의 규칙으로 다항식 찾기', sa=True, w=1.3)
def polyfind(g):
    f = g.randrange(4)
    if f == 3:
        n = g.choice([3, 3, 4]); m = g.choice([x for x in range(n + 1, 10)]); V = Fr(1 + (-1)**(n + 1) * Fr(math.prod(m - i for i in range(1, n + 1)), math.factorial(n)) * 1, m); L = [Fr(1, i) for i in range(1, n + 1)]
        lag = sum(L[i] * math.prod(Fr(m - (j + 1), (i + 1) - (j + 1)) for j in range(n) if j != i) for i in range(n)); must(lag == V); A = ',\\; '.join(f'P({i})={F(Fr(1, i))}' for i in range(1, n + 1)); nm, n1 = {3: ('이차식', '삼차식'), 4: ('삼차식', '사차식')}[n]; rs = ', '.join(map(str, range(1, n + 1))); W_ = ''.join(f'(x-{i})' for i in range(1, n + 1)); kk = Fr((-1)**(n + 1), math.factorial(n))
        return O(locals(), v=3, lv=5, q=r'@{nm} $P(x)$가 $@A$을 만족시킬 때, $P(@m)$의 값은?', val=V, lo=-99, w=[(Fr(1, m), '규칙이 계속된다고 보았다.', CC), (V * m, '$xP(x)$의 값을 답했다.', DR), (V * m - 1, '$xP(x)-1$의 값을 답했다.', DR), (Fr(2, m) - V, '부호를 반대로 정했다.', SG)], sol=r'$xP(x)-1$은 $x=@{rs}$에서 0이 되는 @{n1}이므로 $xP(x)-1=k@{W_}$이다. $x=0$을 넣으면 $k=@{kk}$이다. $x=@m$을 넣으면 $@m P(@m)-1=@Z$이므로 $P(@m)=@V$이다.'.replace('@Z', F(V * m - 1)), key='분수의 규칙은 $xP(x)-1$처럼 분모를 없앤 식으로 바꾼다.', app='$x=0$을 넣으면 왼쪽의 $P(x)$가 사라진다.')
    a = g.choice([1, 1, 1, 2, -1]); r = sorted(g.sample(range(-2, 5), 3)); m = g.choice([x for x in range(-3, 7) if x not in r]); pr = a * math.prod(m - x for x in r)
    if f == 0: h, tx = [1, 0], lambda x: x; c = 0
    elif f == 1: c = nz(g, -9, 12); h = [c]
    else: h = [1, 0, 0]
    V = pr + ev(h, m); A = ',\\; '.join(f'P({x})={ev(h, x)}' for x in r) if f != 1 else '='.join(f'P({x})' for x in r) + f'={c}'; W_ = co(a, ''.join('x' if x == 0 else f'({lin(x)})' for x in r), True); H = {0: '-x', 1: co(-ev(h, 0), '') if f == 1 else '', 2: '-x^2'}[f]; Hv = {0: '$x$', 1: f'${c}$' if f == 1 else '', 2: '$x^2$'}[f]
    return O(locals(), v=f, lv=3 if f == 1 else 4, q=r'최고차항의 계수가 $@a$인 삼차식 $P(x)$가 $@A$을 만족시킬 때, $P(@m)$의 값은?', val=V, lo=-999, w=[(pr, '@{Hv}을 더하지 않았다.' if f != 1 else '상수를 더하지 않았다.', MS), (ev(h, m), '규칙이 계속된다고 보았다.', CC), (pr - ev(h, m), '옮긴 항의 부호를 바꾸지 않았다.', SG), (-pr + ev(h, m), '곱의 부호를 잘못 계산했다.', SG)], sol=r'$P(x)@H$는 $x=@R$에서 0이 되는 삼차식이므로 $P(x)@H=@{W_}$이다. $x=@m$을 넣으면 $P(@m)=@{pr}@Z=@V$이다.'.replace('@R', ', '.join(map(str, r))).replace('@Z', co(ev(h, m), '')), key='함숫값의 규칙을 빼서 근이 보이는 식을 만든다.', app='근 세 개와 최고차항의 계수를 알면 삼차식이 정해진다.')


@tpl(G, A1, '인수분해', 4, '식의 값이 소수가 되는 자연수', sa=True)
def primefac(g):
    isp = lambda n: n > 1 and all(n % i for i in range(2, isqrt(n) + 1)); f = g.randrange(2)
    if f == 0:
        a, b = g.sample(range(-6, 14), 2)
        if a < 1 or b > 0 and b > a: raise Reject
        # (n-a)(n-b) 가운데 n-a가 작은 인수
        if b >= a or b == 0: raise Reject
        X = P(mul([1, -a], [1, -b]), 'n'); n = a + 1; p = n - b; ns = [k for k in range(1, 200) if isp(ev(mul([1, -a], [1, -b]), k))]
        if not isp(p) or ns != [n] and not (len(ns) == 1): raise Reject
        if ns != [n]: raise Reject
        ask = g.randrange(2); V = n + p if ask else n
        return O(locals(), v=0, lv=3, q=r'자연수 $n$에 대하여 $@X$의 값이 소수일 때, ' + (r'이 소수를 $p$라 하자. $n+p$의 값은?' if ask else r'$n$의 값은?'), val=V, lo=1, w=[(p if ask else a, '소수의 값만 답했다.' if ask else '작은 인수를 $0$으로 놓았다.', DR), (n if ask else p, '$n$의 값만 답했다.' if ask else '소수의 값을 답했다.', DR), (V + 1, FILL, OM)], sol=r'$@X=(@A)(@B)$이고 $@A<@B$이다. 곱이 소수이려면 작은 인수가 $1$이어야 하므로 $n=@n$이고, 이때 값은 소수 $@p$이다. 따라서 답은 $@V$이다.'.replace('@A', lin(a, 'n')).replace('@B', lin(b, 'n')), key='소수는 $1$과 자기 자신의 곱으로만 나타난다.', app='인수분해한 뒤 작은 인수를 $1$로 놓고 결과가 소수인지 확인한다.')
    r, s = sorted(g.sample(range(1, 9), 2)); p, q = r + s, r * s + 1; X = P([1, 0, 2 * q - p * p, 0, q * q], 'n'); val_ = lambda n: (n * n + p * n + q) * (n * n - p * n + q); ns = [n for n in range(1, 60) if isp(abs(val_(n))) and val_(n) > 0]
    if not ns or p * p - 2 * q == 0: raise Reject
    V = sum(ns); ls = ', '.join(map(str, ns)); must(set(ns) <= {r, s}); prs = ', '.join(str(val_(n)) for n in (r, s)); one = len(ns) == 1
    return O(locals(), v=1, lv=5, q=r'$@X$의 값이 소수가 되도록 하는 모든 자연수 $n$의 값의 합은?', val=V, lo=1, w=[(r + s if one else r, '소수가 되는지 확인하지 않고 모두 더했다.' if one else '$n$의 값을 하나만 구했다.', CA), (r * s, '두 값을 곱했다.' if not one else '조건을 만족시키는 값의 곱을 답했다.', DR), (len(ns), '$n$의 개수를 답했다.', DR), (val_(ns[0]), '소수의 값을 답했다.', DR)], sol=r'$@X=(n^2+@q)^2-(@p n)^2=(n^2+@p n+@q)(n^2-@p n+@q)$이다. 앞의 인수는 $1$보다 크므로 $n^2-@p n+@q=1$이어야 하고 $n=@r$ 또는 $n=@s$이다. 이때의 값은 차례로 $@{prs}$이므로 소수가 되는 $n$은 $@{ls}$이고 합은 $@V$이다.', key='$A^2-B^2$ 꼴로 고쳐 두 인수의 곱으로 만든다.', app='한 인수가 $1$이어도 다른 인수가 소수인지 꼭 확인한다.')


# ── 방정식과 부등식 ──────────────────────────────────
@tpl(G, A2, '복소수', 3, '켤레복소수의 성질을 이용한 식의 값', sa=True, w=1.2)
def cpxset(g):
    f = g.randrange(3)
    if f == 0:
        a, b = nz(g, -4, 5), nz(g, 1, 5); s, p = 2 * a, a * a + b * b; k = g.choice([1, 2, 3, -1]); n, d = p + k * s + k * k, p - k * s + k * k; V = Fr(n, d); T_ = lambda q: 'z' + co(q, '')
        if d == 0 or V.denominator > 40: raise Reject
        z = complex(a, b); must(close(abs((z + k) / (z - k))**2, V)); K = abs(k)
        return O(locals(), v=0, lv=4, q=r'복소수 $z$에 대하여 $z+\overline z=@s,\; z\overline z=@p$이다. $w=\dfrac{@A}{@B}$일 때, $w\overline w$의 값은? (단, $\overline z$는 $z$의 켤레복소수이다.)'.replace('@A', T_(k)).replace('@B', T_(-k)), val=V, lo=0, w=[(1 / V, '분모와 분자를 바꾸었다.', CF), (Fr(p + k * k, p - k * k) if p != k * k else 1, '$z+\\overline z$가 들어간 항을 빠뜨렸다.', MS), (Fr(p, k * k), FILL, OM), (1, '켤레복소수를 곱하면 언제나 $1$이라고 보았다.', CC)], sol=r'$w\overline w=\dfrac{(@A)(\overline z@K)}{(@B)(\overline z@L)}=\dfrac{z\overline z@M(z+\overline z)+@N}{z\overline z@O(z+\overline z)+@N}=\dfrac{@n}{@d}=@V$이다.'.replace('@A', T_(k)).replace('@B', T_(-k)).replace('@K', co(k, '')).replace('@L', co(-k, '')).replace('@M', co(k, '')if K > 1 else '+' if k > 0 else '-').replace('@O', co(-k, '') if K > 1 else '-' if k > 0 else '+').replace('@N', str(k * k)), key='몫의 켤레복소수는 켤레복소수끼리의 몫이다.', app='$z$를 구하지 않고 합과 곱만으로 계산한다.')
    if f == 1:
        a, b = nz(g, -6, 7), nz(g, -6, 7); V = a * a + b * b; X = F(a) + ('+' if b > 0 else '-') + ('' if abs(b) == 1 else str(abs(b))) + 'i'
        return O(locals(), v=1, lv=3, q=r'두 복소수 $\alpha, \beta$에 대하여 $\alpha+\beta=@X$일 때, $\alpha\overline\alpha+\alpha\overline\beta+\overline\alpha\beta+\beta\overline\beta$의 값은? (단, $i=\sqrt{-1}$이고 $\overline\alpha, \overline\beta$는 각각 $\alpha, \beta$의 켤레복소수이다.)', val=V, lo=0, w=[(abs(a * a - b * b), '$i^2=-1$의 부호를 놓쳤다.', SG), (2 * abs(a), '$\\alpha+\\beta$와 그 켤레복소수를 더했다.', CF), ((a + b)**2, '실수부분과 허수부분을 더해 제곱했다.', CF), (2 * abs(a * b), '허수부분의 두 배를 계산했다.', CC)], sol=r'주어진 식은 $(\alpha+\beta)(\overline\alpha+\overline\beta)=(\alpha+\beta)\overline{(\alpha+\beta)}$이다. $\alpha+\beta=@X$이므로 값은 $@!a^2+@!b^2=@V$이다.', key='네 항을 묶으면 한 복소수와 그 켤레복소수의 곱이 된다.', app='켤레복소수의 합은 합의 켤레복소수와 같다.')
    r = g.choice([1, 2, 3, 4, 5]); p, q = nz(g, -3, 4), nz(g, -3, 4); V = Fr(p - q, r)
    if p * p + q * q >= 4 * r or p == q or p == -q: raise Reject
    X = F(p) + ('+' if q > 0 else '-') + ('' if abs(q) == 1 else str(abs(q))) + 'i'; Y = F(p) + ('-' if q > 0 else '+') + ('' if abs(q) == 1 else str(abs(q))) + 'i'
    return O(locals(), v=2, lv=4, q=r'두 복소수 $\alpha, \beta$가 $\alpha\overline\alpha=\beta\overline\beta=@r,\; \alpha+\beta=@X$를 만족시킨다. $\dfrac1\alpha+\dfrac1\beta=a+bi$일 때, 두 실수 $a,b$에 대하여 $a+b$의 값은? (단, $i=\sqrt{-1}$이고 $\overline\alpha, \overline\beta$는 각각 $\alpha, \beta$의 켤레복소수이다.)', val=V, lo=-99, w=[(Fr(p + q, r), '켤레복소수로 바꾸지 않았다.', SG), (p - q, '$@r$으로 나누지 않았다.' if r > 1 else FILL, MS), (Fr(p + q, p * p + q * q), '$\\alpha+\\beta$의 역수를 구했다.', CC), (Fr(q - p, r), '부호를 반대로 썼다.', SG)], sol=r'$\dfrac1\alpha=\dfrac{\overline\alpha}{\alpha\overline\alpha}=\dfrac{\overline\alpha}{@r}$이고 $\beta$도 같으므로 $\dfrac1\alpha+\dfrac1\beta=\dfrac{\overline{\alpha+\beta}}{@r}=\dfrac{@Y}{@r}$이다. 따라서 $a+b=@V$이다.', key='$\\alpha\\overline\\alpha$의 값을 알면 역수를 켤레복소수로 바꿀 수 있다.', app='역수의 합을 통분하지 않고 켤레복소수의 합으로 고친다.')


@tpl(G, A2, '이차방정식', 4, '두 근이 정수이거나 비와 차가 주어진 이차방정식', sa=True, w=1.3)
def introot(g):
    f = g.randrange(4)
    if f == 0:
        N = g.choice([12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 48, 60]); ps = [(d, N // d) for d in range(1, N + 1) if N % d == 0 and d * d <= N]; ks = [a + b for a, b in ps]; ask = g.randrange(2); V = sum(ks) if ask else len(ks); L = ', '.join(f'({a},{b})' for a, b in ps); K = ', '.join(map(str, sorted(ks)))
        return O(locals(), v=ask, lv=3, q=r'$x$에 대한 이차방정식 $x^2-kx+@N=0$의 두 근이 모두 자연수가 되도록 하는 모든 상수 $k$의 ' + ('값의 합은?' if ask else '개수는?'), val=V, lo=1, w=([(2 * V, '두 근의 순서를 바꾼 것을 따로 더했다.', CT_), (max(ks), '$k$의 최댓값만 답했다.', CA), (V - max(ks), '두 근이 $1$과 $@N$인 경우를 빠뜨렸다.', CA), (len(ks), '$k$의 개수를 답했다.', DR)] if ask else [(sum(1 for d in range(1, N + 1) if N % d == 0), '두 근의 순서를 바꾼 것을 따로 세었다.', CT_), (V - 1, '두 근이 $1$과 $@N$인 경우를 빠뜨렸다.', CA), (2 * V, '두 근이 음수인 경우까지 세었다.', DR)]), sol=r'두 근을 $\alpha\le\beta$라 하면 $\alpha\beta=@N,\; \alpha+\beta=k$이다. 곱이 $@N$인 두 자연수의 짝은 $@L$이고 $k$의 값은 $@K$이다. 따라서 답은 $@V$이다.', key='두 근의 곱을 두 자연수의 곱으로 나타내는 방법을 센다.', app='약수의 짝마다 합이 하나씩 정해진다.')
    if f == 1:
        c = g.choice([5, 7, 11, 13, 3, 9, 15, 17, 14, 21]); m = c; ps = [(d, m // d) for d in range(1, m + 1) if m % d == 0 and d * d <= m]; sols = sorted({a + 1 + b + 1 for a, b in ps} | {-a + 1 - b + 1 for a, b in ps}); V = sum(sols); cst = c - 1; X = co(cst, ''); L = ', '.join(map(str, sols)); chk = [k for k in range(-200, 201) if (lambda D: D >= 0 and isqrt(D)**2 == D and (k + isqrt(D)) % 2 == 0)(k * k - 4 * (k + cst))]; must(chk == sols)
        return O(locals(), v=2, lv=5, q=r'$x$에 대한 이차방정식 $x^2-kx+k@X=0$의 두 근이 모두 정수가 되도록 하는 모든 정수 $k$의 값의 합은?', val=V, lo=-99, w=[(sum(k for k in sols if k > 0), '두 근이 음수인 경우를 빠뜨렸다.', CA), (V - 2 * len(sols), '두 근에서 $1$을 뺀 값의 합을 더했다.', DR), (len(sols), '$k$의 개수를 답했다.', DR), (max(sols), '$k$의 최댓값만 답했다.', CA)], sol=r'두 근을 $\alpha,\beta$라 하면 $\alpha+\beta=k,\; \alpha\beta=k@X$이다. $k$를 없애면 $\alpha\beta-\alpha-\beta=@{cst}$이므로 $(\alpha-1)(\beta-1)=@c$이다. 두 정수의 곱이 $@c$인 경우를 모두 찾으면 $k=\alpha+\beta$의 값은 $@L$이고 합은 $@V$이다.', key='합과 곱에서 $k$를 없애면 두 정수의 곱으로 된 식이 나온다.', app='곱이 양수이면 두 정수가 모두 음수인 경우도 센다.')
    if f == 2:
        m, n = g.choice([(1, 2), (1, 3), (2, 3), (1, 4), (3, 4), (2, 5), (3, 5)]); t = g.randint(1, 5) if g.random() < .75 else -g.randint(1, 4); s, V = (m + n) * t, m * n * t * t; S_ = P([1, -s, 0]); r1, r2 = m * t, n * t
        return O(locals(), v=3, lv=3, q=r'이차방정식 $@{S_}+k=0$의 두 근의 비가 $@m:@n$일 때, 상수 $k$의 값은?', val=V, lo=-999, w=[(m * n, '비의 수를 그대로 곱했다.', DR), (-V, '두 근의 곱의 부호를 반대로 썼다.', SG), (Fr(s * s, 4), '중근을 가질 조건을 썼다.', CC), (m * n * abs(t), '비례상수를 제곱하지 않았다.', OM)], sol=r'두 근을 $@A,\; @B$라 하면 합이 $@s$이므로 $@{w}\alpha=@s$에서 $\alpha=@t$이다. 두 근은 $@{r1}, @{r2}$이고 $k$는 두 근의 곱 $@V$이다.'.replace('@A', co(m, '\\alpha', True)).replace('@B', co(n, '\\alpha', True)).replace('@{w}', str(m + n)), key='비가 주어지면 두 근을 한 문자로 나타낸다.', app='합에서 문자의 값을 구하고 곱으로 상수를 구한다.')
    d = g.randint(1, 9); a = g.randint(-6, 6); b = a + d; s, V = a + b, a * b; S_ = P([1, -s, 0])
    if s == 0 or V == 0: raise Reject
    return O(locals(), v=4, lv=3, q=r'이차방정식 $@{S_}+k=0$의 두 근의 차가 $@d$일 때, 상수 $k$의 값은?', val=V, lo=-999, w=[(Fr(s * s + d * d, 4), '두 식을 뺄 때 부호를 잘못 썼다.', SG), (s * s - d * d, '$4$로 나누지 않았다.', OM), (Fr(s * s - d, 4), '두 근의 차를 제곱하지 않았다.', OM), (-V, '두 근의 곱의 부호를 반대로 썼다.', SG)], sol=r'두 근을 $\alpha,\beta$라 하면 $(\alpha-\beta)^2=(\alpha+\beta)^2-4\alpha\beta$이므로 $@d^2=@!s^2-4k$이다. $4k=@W$에서 $k=@V$이다.'.replace('@W', str(4 * V)), key='두 근의 차의 제곱은 합의 제곱에서 곱의 네 배를 뺀 것이다.', app='$(\\alpha-\\beta)^2$은 판별식의 값과 같다.')


@tpl(G, A2, '이차함수', 4, '절댓값이 있는 이차방정식의 실근의 개수', sa=True, w=1.2)
def quadabs(g):
    f = g.randrange(3)
    if f in (0, 1):
        p, m = g.randint(-4, 5), g.randint(2, 12); X = P([1, -2 * p, p * p - m]); ask = f; V = m if ask == 0 else m - 1; pl = Plot(p - m**.5 - 1.3, p + m**.5 + 1.3, -m * .35, m * 1.75, 240, 165); fn = lambda x: abs((x - p)**2 - m); pl.curve(fn, p - m**.5 - 1.25, p + m**.5 + 1.25, n=160)
        return O(locals(), v=f, lv=3 + f, q=(r'방정식 $|@X|=k$의 서로 다른 실근의 개수가 $3$이 되도록 하는 상수 $k$의 값은?' if ask == 0 else r'방정식 $|@X|=k$가 서로 다른 네 실근을 갖도록 하는 정수 $k$의 개수는?'), val=V, lo=0, w=([(-m, '절댓값을 씌우기 전의 꼭짓점의 값을 답했다.', SG), (p * p - m if p * p > m else p * p + m, '상수항의 값을 답했다.' if p * p > m else FILL, DR), (m + 1, '실근이 두 개인 $k$의 값을 답했다.', BD)] if ask == 0 else [(m, '$k=@m$일 때도 네 실근을 갖는다고 보았다.', BD), (m + 1, '$k=0$과 $k=@m$을 모두 넣었다.', BD), (2 * m, '음수인 $k$까지 세었다.', CC), (m - 2, '경계를 하나 더 뺐다.', BD)]), sol=(r'$@X=(@A)^2-@m$이므로 이차함수의 최솟값은 $-@m$이다. ' if p else r'이차함수 $y=@X$의 최솟값은 $-@m$이다. ').replace('@A', lin(p) if p else 'x') + r'$y=|@X|$의 그래프는 $x$축 아래쪽을 접어 올린 모양이고 접힌 꼭짓점의 높이는 $@m$이다. ' + (r'직선 $y=k$와 세 점에서 만나려면 $k=@m$이어야 한다.' if ask == 0 else r'직선 $y=k$와 네 점에서 만나려면 $0<k<@m$이어야 하므로 정수 $k$는 $@V$개이다.'), key='절댓값의 그래프는 $x$축 아래쪽을 접어 올려 그린다.', app='접힌 꼭짓점의 높이가 실근의 개수가 바뀌는 경계이다.')
    p, q = sorted(g.sample(range(1, 9), 2)); ask = g.randrange(2); X = P([1, -(p + q), p * q]).replace('x+', '|x|+').replace(f'{p + q}x', f'{p + q}|x|'); sg = g.choice([1, 1, -1])
    if sg < 0:
        X = f'x^2{co(q - p, "|x|")}-{p * q}'; V = -p * p; rt = f'-{p}, {p}'; fac = f'(|x|-{p})(|x|+{q})'
        if p == q: raise Reject
        return O(locals(), v=3, lv=3, q=r'방정식 $@X=0$의 모든 실근의 곱은?', val=V, lo=-999, w=[(-q * q, '$|x|=-@q$를 만족시키는 값을 근으로 보았다.', CC), (-p * q, '$|x|$에 대한 이차방정식의 두 근의 곱을 답했다.', DR), (p * p, '음수인 근의 부호를 빠뜨렸다.', SG), (p * p * q * q, '$|x|=-@q$에서도 두 근이 나온다고 보았다.', CC)], sol=r'$x^2=|x|^2$이므로 $@{fac}=0$이다. $|x|\ge0$이므로 $|x|=@p$이고 실근은 $@{rt}$이다. 곱은 $@V$이다.', key='$x^2=|x|^2$이므로 $|x|$에 대한 이차방정식으로 본다.', app='절댓값은 음수가 될 수 없으므로 근을 걸러 낸다.')
    V = p * p * q * q
    return O(locals(), v=2, lv=3, q=r'방정식 $@X=0$의 모든 실근의 곱은?', val=V, lo=-999, w=[(p * q, '양수인 근만 곱했다.', CA), (-V, '음수인 근의 개수를 잘못 셌다.', SG), ((p + q)**2, '$|x|$의 두 값의 합을 제곱했다.', CF)], sol=r'$x^2=|x|^2$이므로 $(|x|-@p)(|x|-@q)=0$이다. $|x|=@p$ 또는 $|x|=@q$이므로 실근은 $\pm@p,\; \pm@q$이고 곱은 $(-@p^2)\times(-@q^2)=@V$이다.', key='$x^2=|x|^2$이므로 $|x|$에 대한 이차방정식으로 본다.', app='$|x|=a\\;(a>0)$이면 근이 두 개씩 나온다.')


@tpl(G, A2, '이차방정식', 3, '이차식 f(x)의 근으로 f(ax+b)=0의 근 구하기', sa=True, w=1.1)
def quadsymm(g):
    f = g.randrange(2); a = g.choice([2, 3, 4, -2]); b = nz(g, -6, 6); X = P([a, b])
    if f == 0:
        s = nz(g, -9, 14); V = Fr(s - 2 * b, a)
        if V.denominator > 1: raise Reject
        return O(locals(), v=0, q=r'이차방정식 $f(x)=0$의 두 근의 합이 $@s$일 때, 이차방정식 $f(@X)=0$의 두 근의 합은?', val=V, lo=-99, w=[(Fr(s - b, a), '상수 $@b$을 한 번만 옮겼다.', MS), (a * s + 2 * b, '근을 거꾸로 $@X$에 넣었다.', CC), (Fr(s, a), '상수항을 생각하지 않았다.', MS), (Fr(s + 2 * b, a), '옮긴 항의 부호를 바꾸지 않았다.', SG)], sol=r'$f(x)=0$의 두 근을 $\alpha,\beta$라 하면 $f(@X)=0$은 $@X=\alpha$ 또는 $@X=\beta$일 때 성립한다. 두 근은 $\dfrac{\alpha@B}{@a},\; \dfrac{\beta@B}{@a}$이므로 합은 $\dfrac{@!s-2\times@!b}{@a}=@V$이다.'.replace('@B', co(-b, '')), key='괄호 안의 식이 처음 방정식의 근과 같다고 놓는다.', app='$f(x)$의 식을 구하지 않아도 두 근의 합이 나온다.')
    al, be = g.sample(range(-6, 9), 2); s, p = al + be, al * be; V = Fr((al - b) * (be - b), a * a)
    if V.denominator > 9 or V == 0: raise Reject
    return O(locals(), v=1, lv=4, q=r'이차방정식 $f(x)=0$의 두 근의 합이 $@s$이고 곱이 $@p$일 때, 이차방정식 $f(@X)=0$의 두 근의 곱은?', val=V, lo=-999, w=[(Fr(p - b * s + b * b, a), '분모 $@a$를 한 번만 곱했다.', OM), (Fr(p + b * s + b * b, a * a), '합이 들어 있는 항의 부호를 반대로 썼다.', SG), (Fr(p + b * b, a * a), '합이 들어 있는 항을 빠뜨렸다.', MS), (Fr(p, a * a), '상수항을 생각하지 않았다.', MS)], sol=r'$f(x)=0$의 두 근을 $\alpha,\beta$라 하면 $f(@X)=0$의 두 근은 $\dfrac{\alpha@B}{@a},\; \dfrac{\beta@B}{@a}$이다. 곱은 $\dfrac{\alpha\beta@C(\alpha+\beta)+@D}{@E}=@V$이다.'.replace('@B', co(-b, '')).replace('@C', '-' if b == 1 else '+' if b == -1 else co(-b, '')).replace('@D', str(b * b)).replace('@E', str(a * a)), key='괄호 안의 식이 처음 방정식의 근과 같다고 놓는다.', app='두 근의 곱을 전개하면 합과 곱만 남는다.')


@tpl(G, A2, '이차함수', 4, '이차함수의 그래프가 만드는 도형', sa=True, w=1.2)
def quadtri(g):
    f = g.randrange(3)
    if f == 0:
        a, b = -g.randint(1, 4), g.randint(1, 5); m, n = a + b, -a * b; V = Fr(n * (b - a), 2); pl = Plot(a - 1, b + 1, -1.2, max(a * a, b * b) * 1.25, 230, 175).cross(); pl.curve(lambda x: x * x, -(max(a * a, b * b) * 1.2)**.5, (max(a * a, b * b) * 1.2)**.5).curve(lambda x: m * x + n, a - .9, b + .9, 'ax').poly([(0, 0), (a, a * a), (b, b * b), (0, 0)], 'c2').text(a, a * a, 'A', dx=-11, dy=14 if m < 0 else 4).text(b, b * b, 'B', dx=12, dy=14 if m > 0 else 4); fig = pl.out('포물선과 직선이 만나는 두 점 A, B와 원점을 이은 삼각형'); L = P([m, n])
        return O(locals(), v=0, lv=3, fig=fig, q=r'그림과 같이 이차함수 $y=x^2$의 그래프와 직선 $y=@L$이 두 점 $\mathrm{A, B}$에서 만날 때, 삼각형 $\mathrm{OAB}$의 넓이는? (단, $\mathrm O$는 원점이다.)', val=V, lo=0, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (Fr(n * abs(a + b), 2) if a + b else n, '두 점의 $x$좌표의 차 대신 합을 썼다.' if a + b else 'y절편을 답했다.', SG), (Fr(n * b, 2), '$y$축의 오른쪽 삼각형만 구했다.', CA), (Fr(-n * a, 2), '$y$축의 왼쪽 삼각형만 구했다.', CA)], sol=r'$x^2=@L$에서 두 점의 $x$좌표는 $@a,\; @b$이다. 직선의 $y$절편이 $@n$이므로 $y$축으로 나눈 두 삼각형의 넓이의 합은 $\dfrac12\times@n\times\{@b-(@a)\}=@V$이다.', key='$y$축을 밑변으로 삼아 두 삼각형으로 나눈다.', app='높이의 합은 두 교점의 $x$좌표의 차이다.')
    if f == 1:
        a = g.choice([4, 6, 8, 10]); t = Fr(a - 2, 2); V = 2 * (a - 2 * t + t * (a - t)); M_ = max(2 * (a - 2 * Fr(i, 40) + Fr(i, 40) * (a - Fr(i, 40))) for i in range(1, 20 * a)); must(M_ == V); h = float(a * a / 4); pl = Plot(-.6, a + .8, -h * .15, h * 1.15, 220, 175).cross(); u = .22 * a; pl.curve(lambda x: x * (a - x), -.05 * a, 1.05 * a).poly([(u, 0), (u, u * (a - u)), (a - u, u * (a - u)), (a - u, 0), (u, 0)], 'c2').text(a, 0, a, dx=-7, dy=14); fig = pl.out('이차함수의 그래프와 x축으로 둘러싸인 부분에 놓인 직사각형')
        return O(locals(), v=1, fig=fig, q=r'그림과 같이 이차함수 $y=-x^2+@a x$의 그래프와 $x$축으로 둘러싸인 부분에 한 변이 $x$축 위에 있는 직사각형이 내접한다. 이 직사각형의 둘레의 길이의 최댓값은?', val=V, lo=1, w=[(V / 2, '가로와 세로의 길이의 합만 구했다.', DR), (Fr(a * a, 2), '꼭짓점의 높이의 두 배를 답했다.', CC), (2 * (a - 2 + (a - 1)) if a != 4 else 11, '$x$좌표가 $1$일 때의 값을 답했다.' if a != 4 else FILL, CC), (t, '최대가 되는 $x$의 값을 답했다.', DR)], sol=r'왼쪽 아래 꼭짓점을 $(t,0)$이라 하면 가로의 길이는 $@a-2t$, 세로의 길이는 $-t^2+@a t$이다. 둘레의 길이는 $2(-t^2+@m t+@a)=-2(t-@t)^2+@V$이므로 최댓값은 $@V$이다.'.replace('@m', str(a - 2)), key='대칭인 그래프이므로 한 점의 좌표로 직사각형을 나타낸다.', app='둘레의 길이를 한 문자의 이차식으로 쓰고 범위를 확인한다.')
    p = g.randint(1, 4); q = g.randint(1, 5); r1, r2 = -p, q; k = p * q; V = Fr((p + q) * k, 2); X = P([1, p - q, -k])
    c = Fr(q - p, 2); h = c * c - (q - p) * c - k
    return O(locals(), v=2, lv=2, q=r'이차함수 $y=@X$의 그래프가 $x$축과 만나는 두 점을 $\mathrm{A, B}$, $y$축과 만나는 점을 $\mathrm C$라 할 때, 삼각형 $\mathrm{ABC}$의 넓이는?', val=V, lo=0, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (Fr(abs(q - p) * k, 2), '두 점의 $x$좌표의 차 대신 합을 썼다.', SG), (-h * Fr(p + q, 2), '$y$축과 만나는 점 대신 꼭짓점을 썼다.', DR), (Fr(p + q, 2), '높이를 $1$로 보았다.', OM)], sol=r'$@X=0$에서 $x=@{r1}$ 또는 $x=@{r2}$이므로 $\overline{\mathrm{AB}}=@W$이다. 점 $\mathrm C$의 $y$좌표는 $-@k$이므로 넓이는 $\dfrac12\times@W\times@k=@V$이다.'.replace('@W', str(p + q)), key='밑변은 $x$축 위의 두 점 사이의 거리이다.', app='$y$좌표가 음수이면 높이는 그 절댓값이다.')


@tpl(G, A2, '여러 가지 방정식', 3, '연립이차방정식의 활용', sa=True, w=1.2)
def sysapp(g):
    f = g.randrange(3)
    if f == 0:
        a, b = sorted(g.sample(range(2, 15), 2)); s, q = a + b, a * a + b * b; L = 4 * s; V = g.choice([a, b]); big = V == b
        return O(locals(), v=0, q=r'한 변의 길이가 서로 다른 두 정사각형의 둘레의 길이의 합이 $@L$이고 넓이의 합이 $@q$일 때, ' + ('큰' if big else '작은') + r' 정사각형의 한 변의 길이는?', val=V, lo=1, w=[(a if big else b, '다른 정사각형의 한 변의 길이를 답했다.', DR), (V * V, '넓이를 답했다.', DR), (4 * V, '둘레의 길이를 답했다.', DR), (s, '두 변의 길이의 합을 답했다.', DR)], sol=r'두 변의 길이를 $x,y$라 하면 $x+y=@s,\; x^2+y^2=@q$이다. $2xy=@s^2-@q=@P$에서 $xy=@M$이므로 $x,y$는 $t^2-@s t+@M=0$의 두 근 $@a, @b$이다. 답은 $@V$이다.'.replace('@P', str(2 * a * b)).replace('@M', str(a * b)), key='둘레의 길이의 합에서 두 변의 길이의 합을 먼저 구한다.', app='합과 곱을 알면 이차방정식의 두 근으로 찾을 수 있다.')
    if f == 1:
        a, b = g.sample(range(1, 10), 2); q, s = a * a + b * b, a + b; T_ = 11 * s; V = 10 * a + b; W_ = 10 * b + a; bg = '큰' if V > W_ else '작은'; cm = '작다' if V > W_ else '크다'
        return O(locals(), v=1, q=r'각 자리의 숫자의 제곱의 합이 $@q$인 두 자리 자연수가 있다. 이 수의 십의 자리의 숫자와 일의 자리의 숫자를 바꾼 수는 처음 수보다 @{cm}. 처음 수와 바꾼 수의 합이 $@{T_}$일 때, 처음 수는?', val=V, lo=10, w=[(W_, '바꾼 수를 답했다.', DR), (T_ - q if 9 < T_ - q < 100 else V + 9, FILL, OM), (s, '각 자리의 숫자의 합을 답했다.', DR), (a * b, '각 자리의 숫자의 곱을 답했다.', DR)], sol=r'십의 자리의 숫자를 $x$, 일의 자리의 숫자를 $y$라 하면 $x^2+y^2=@q$이고 $11(x+y)=@{T_}$에서 $x+y=@s$이다. 두 식을 풀면 두 숫자는 $@a, @b$이고, 바꾼 수가 처음 수보다 @{cm}는 조건에서 처음 수는 $@V$이다.', key='두 수의 합은 각 자리의 숫자의 합의 $11$배이다.', app='마지막 조건으로 두 숫자의 자리를 정한다.')
    a, b = g.sample(range(3, 20), 2); p, q = nz(g, -2, 4), nz(g, -2, 4); d2 = a * a + b * b; A2_ = (a + p) * (b + q); s = a + b; L = 2 * s; V = a * b
    c = isqrt(d2)
    if c * c != d2: raise Reject
    return O(locals(), v=2, q=r'대각선의 길이가 $@c$이고 둘레의 길이가 $@L$인 직사각형의 두 변 중 긴 변의 길이는?', val=max(a, b), lo=1, w=[(min(a, b), '짧은 변의 길이를 답했다.', DR), (V, '넓이를 답했다.', DR), (s, '두 변의 길이의 합을 답했다.', DR), (L - c, '둘레의 길이에서 대각선의 길이를 뺐다.', CC)], sol=r'두 변의 길이를 $x,y$라 하면 $x+y=@s,\; x^2+y^2=@c^2$이다. $xy=\dfrac{@s^2-@{d2}}2=@V$이므로 $x,y$는 $t^2-@s t+@V=0$의 두 근 $@{mn}, @{mx}$이다. 긴 변의 길이는 $@{mx}$이다.'.replace('@{mn}', str(min(a, b))).replace('@{mx}', str(max(a, b))), key='피타고라스 정리와 둘레의 길이로 식을 두 개 세운다.', app='$x^2+y^2=(x+y)^2-2xy$를 쓰면 곱이 나온다.')


@tpl(G, A2, '여러 가지 방정식', 5, '사차방정식의 실근의 개수 조건', sa=True, w=1.1)
def quartcond(g):
    f = g.randrange(2)
    def cnt(k, B, C):  # x^4 - 2k x^2 + (Bk+C') 꼴의 서로 다른 실근의 개수
        D = k * k - (B(k)); ts = set()
        if D < 0: return 0
        r = [k - math.sqrt(D), k + math.sqrt(D)]; ts = {round(x, 9) for x in r}
        return sum(2 if t > 1e-7 else 1 if abs(t) <= 1e-7 else 0 for t in ts)
    if f == 0:
        m = g.choice([6, 12, 20, 30, 8, 10, 15, 16, 24, 28, 36, 40]); B = lambda k: m - k; ks = [k for k in range(-80, 200) if cnt(k, B, 0) == 4]; V = len(ks); lo_ = next(k for k in range(1, 99) if k * k + k - m > 0); must(ks == list(range(lo_, m))); a = lo_; b = m - 1
        if V < 2: raise Reject
        return O(locals(), v=0, q=r'$x$에 대한 사차방정식 $x^4-2kx^2-k+@m=0$이 서로 다른 네 실근을 갖도록 하는 정수 $k$의 개수는?', val=V, lo=1, w=[(b, '판별식의 조건을 빠뜨렸다.', MS), (V + 1, '$k=@m$을 넣었다.', BD), (cntD := len([k for k in range(lo_, m + 1)]) + 1, FILL, BD), (lo_, '$k$의 최솟값을 답했다.', DR)], sol=r'$x^2=t$라 하면 $t^2-2kt-k+@m=0$이 서로 다른 두 양의 실근을 가져야 한다. 판별식에서 $k^2+k-@m>0$, 두 근의 합에서 $k>0$, 두 근의 곱에서 $k<@m$이다. 이를 모두 만족시키는 정수 $k$는 $@a$부터 $@b$까지 $@V$개이다.', key='$x^2=t$로 놓으면 $t$의 부호가 $x$의 실근의 개수를 정한다.', app='판별식, 합, 곱의 세 조건을 모두 확인한다.')
    c = g.choice([6, 12, 20, 5, 7, 10, 15, 18, 25, 30]); B = lambda k: k * k - k - c; ks = [k for k in range(-60, 60) if cnt(k, B, 0) == 2]; V = len(ks); a, b = min(ks), max(ks); must(ks == [k for k in range(-60, 60) if k * k - k - c < 0])
    return O(locals(), v=1, q=r'$x$에 대한 사차방정식 $x^4-2kx^2+k^2-k-@c=0$이 서로 다른 두 실근을 갖도록 하는 정수 $k$의 개수는?', val=V, lo=1, w=[(V + 2 if (a - 1)**2 - (a - 1) - c == 0 else V + 1, '두 근의 곱이 $0$인 경우를 넣었다.' if (a - 1)**2 - (a - 1) - c == 0 else FILL, BD), (b, '음수와 $0$인 $k$를 빠뜨렸다.', CA), (V - 1, '$k=0$을 빠뜨렸다.', CA), (b - a, '양 끝의 수를 뺀 값을 답했다.', CT_)], sol=r'$x^2=t$라 하면 $t^2-2kt+k^2-k-@c=0$이다. $x$가 서로 다른 두 실근을 가지려면 $t$는 양의 실근 하나와 음의 실근 하나를 갖거나 양의 중근을 가져야 한다. 앞의 경우 $k^2-k-@c<0$에서 정수 $k$는 $@a$부터 $@b$까지이다. 중근을 가지면 $k=-@c$이고 $t=-@c<0$이므로 알맞지 않다. 따라서 $@V$개이다.', key='$t$의 두 근의 부호를 나누어 $x$의 실근의 개수를 센다.', app='곱이 음수이면 두 근의 부호가 서로 다르다.')


@tpl(G, A2, '여러 가지 부등식', 3, '정수인 해의 개수로 상수 정하기', sa=True, w=1.1)
def ineqint(g):
    f = g.randrange(3)
    if f == 0:
        a = nz(g, -4, 5); n = g.randint(2, 7); cnt = 2 * n + 1; lo_, hi_ = n * n, (n + 1)**2 - 1; V = hi_ - lo_ + 1; X = P([1, -2 * a, a * a])
        return O(locals(), v=0, lv=4, q=r'이차부등식 $@X\le k$를 만족시키는 정수 $x$의 개수가 $@{cnt}$가 되도록 하는 자연수 $k$의 개수는?', val=V, lo=1, w=[(2 * n, '$k=@{lo_}$ 또는 $k=@{hi_}$를 빠뜨렸다.', BD), (V + 1, '$k=@H$까지 세었다.'.replace('@H', str((n + 1)**2)), BD), (1, '$\\sqrt k$가 정수인 경우만 생각했다.', CA), (cnt + 2, '정수 $x$의 개수를 잘못 옮겼다.', DR)], sol=r'$(@A)^2\le k$이므로 $|@A|\le\sqrt k$이다. 정수 $x$가 $@{cnt}$개이려면 $@n\le\sqrt k<@m$이어야 하므로 $@{lo_}\le k\le@{hi_}$이다. 자연수 $k$는 $@V$개이다.'.replace('@A', lin(a)).replace('@m', str(n + 1)), key='완전제곱식으로 고치면 해가 한 점의 양쪽으로 대칭이다.', app='$\\sqrt k$가 어느 두 정수 사이에 있는지로 개수가 정해진다.')
    if f == 1:
        a = g.randint(-3, 5); n = g.randint(2, 7); k1, k2 = a - n - 1, a + n + 1; X = f'x^2-(k{co(a, "")})x{co(a, "k")}<0' if a else 'x^2-kx<0'; V = k1 * k2
        if a == 0 or V == 0: raise Reject
        must([k for k in range(-40, 40) if sum(1 for x in range(-60, 60) if x * x - (k + a) * x + a * k < 0) == n] == [k1, k2])
        return O(locals(), v=1, lv=4, q=r'이차부등식 $@X$을 만족시키는 정수 $x$의 개수가 $@n$이 되도록 하는 모든 정수 $k$의 값의 곱은?', val=V, lo=-999, w=[((a - n) * (a + n), '해의 양 끝의 수 가운데 하나를 정수인 해로 세었다.', BD), (k2, '$k>@a$인 경우만 생각했다.', CA), ((a - n + 1) * (a + n - 1), '해의 양 끝의 수를 정수인 해로 세었다.', BD), (2 * a, '모든 $k$의 값의 합을 답했다.', DR)], sol=r'$(x-k)(@A)<0$이므로 해는 $k$와 $@a$ 사이이다. 두 정수 사이에 정수가 $@n$개 있으려면 두 수의 차가 $@m$이어야 한다. $k=@{k1}$ 또는 $k=@{k2}$이고 곱은 $@V$이다.'.replace('@A', lin(a)).replace('@m', str(n + 1)), key='인수분해하면 해의 양 끝이 $k$와 상수로 나온다.', app='$k$가 다른 끝보다 큰 경우와 작은 경우를 모두 본다.')
    p, q = g.sample(range(-5, 8), 2); p, q = min(p, q), max(p, q); a = g.choice([1, 2, 3]); m = g.choice([1, 2]); n = q - p - 1
    r = g.randint(1, 5); b = g.randint(-8, 8); X = P([1, 0, -r * r]); lo_, hi_ = -r, r; V = sum(1 for x in range(-50, 50) if abs(x * x - r * r) <= b * b and b); c = b * b
    if not 1 < c <= 40 or V < 3: raise Reject
    xs = [x for x in range(-50, 50) if abs(x * x - r * r) <= c]; up, dn = r * r + c, r * r - c; pos = [x for x in xs if x > 0]; tx = (f'{dn}\\le x^2\\le{up}' if dn > 0 else f'x^2\\le{up}'); ls = ', '.join(map(str, xs)) if len(xs) < 9 else f'{xs[0]}, \\cdots, {xs[-1]}'
    return O(locals(), v=2, lv=3, q=r'부등식 $|x^2-@R|\le@c$를 만족시키는 정수 $x$의 개수는?'.replace('@R', str(r * r)), val=V, lo=0, w=[(len(pos), '음수인 $x$를 빠뜨렸다.', CA), (2 * isqrt(up) + 1 if dn > 0 else V - 1, '$x^2\\ge@{dn}$의 조건을 쓰지 않았다.' if dn > 0 else '$x=0$을 빠뜨렸다.', MS), (2 * isqrt(c) + 1, '$x^2\\le@c$로 풀었다.', CC)], sol=r'$-@c\le x^2-@R\le@c$이므로 $@{tx}$이다. 이를 만족시키는 정수 $x$는 $@{ls}$의 $@V$개이다.'.replace('@R', str(r * r)), key='절댓값을 풀어 두 개의 부등식으로 고친다.', app='$x^2$의 범위에서 정수 $x$를 양수와 음수 모두 센다.')


# ── 경우의 수 ───────────────────────────────────────
@tpl(G, A3, '합의 법칙과 곱의 법칙', 3, '여러 지점을 잇는 길의 수', sa=True, w=1.2)
def treewalk(g):
    f = g.randrange(3); p, q, r = g.choice([2, 3, 4]), g.choice([2, 3, 4]), g.choice([1, 2, 3])
    def arc(x1, y1, x2, y2, n, sp=26):
        out = []; dx, dy = x2 - x1, y2 - y1; l = math.hypot(dx, dy); nx, ny = -dy / l, dx / l
        for i in range(n):
            h = (i - (n - 1) / 2) * sp; pts = [(x1 + dx * t / 14 + nx * h * math.sin(math.pi * t / 14), y1 + dy * t / 14 + ny * h * math.sin(math.pi * t / 14)) for t in range(15)]; out.append(path(pts, 'c1'))
        return out
    dot = lambda x, y, s, dx=0, dy=0: [f'<circle cx="{x}" cy="{y}" r="4" class="pd"/>', txt(x + dx, y + dy, s)]
    if f < 2:
        A, B, C = (28, 128), (140, 34), (252, 128); body = arc(*A, *B, p) + arc(*B, *C, q) + arc(*A, *C, r, 30) + dot(*A, 'A', -14, 5) + dot(*B, 'B', 0, -10) + dot(*C, 'C', 14, 5); fig = svg(280, 180, body, f'A와 B를 잇는 길 {p}개, B와 C를 잇는 길 {q}개, A와 C를 바로 잇는 길 {r}개')
        if f == 0:
            V = p * q + r
            return O(locals(), v=0, lv=2, fig=fig, q=r'그림과 같이 세 지점 $\mathrm{A, B, C}$를 잇는 길이 있다. $\mathrm A$ 지점에서 출발하여 $\mathrm C$ 지점까지 가는 방법의 수는? (단, 같은 지점을 두 번 지나지 않는다.)', val=V, lo=1, w=[(p * q, '$\\mathrm A$에서 $\\mathrm C$로 바로 가는 길을 빠뜨렸다.', CA), (p + q + r, '이어서 가는 길의 수를 더했다.', CF), (p * q * r, '동시에 일어나지 않는 경우를 곱했다.', CF)], sol=r'$\mathrm B$를 거쳐 가는 방법은 $@p\times@q=@m$(가지), 바로 가는 방법은 $@r$가지이다. 두 경우는 함께 일어나지 않으므로 $@m+@r=@V$(가지)이다.'.replace('@m', str(p * q)), key='이어지는 길은 곱하고 나누어지는 경우는 더한다.', app='거쳐 가는 지점으로 경우를 나눈다.')
        V = 2 * p * q * r
        return O(locals(), v=1, lv=3, fig=fig, q=r'그림과 같이 세 지점 $\mathrm{A, B, C}$를 잇는 길이 있다. $\mathrm A$ 지점에서 출발하여 $\mathrm C$ 지점에 갔다가 다시 $\mathrm A$ 지점으로 돌아올 때, $\mathrm B$ 지점을 꼭 한 번만 지나는 방법의 수는? (단, $\mathrm C$ 지점은 한 번만 지난다.)', val=V, lo=1, w=[(p * q * r, '갈 때와 올 때 중 한 경우만 셌다.', CA), (p * q + r, '$\\mathrm C$까지 가는 방법의 수만 구했다.', DR), ((p * q + r)**2, '$\\mathrm B$를 지나는 횟수의 조건을 쓰지 않았다.', MS), (2 * (p * q + r), '갈 때와 올 때의 수를 더했다.', CF)], sol=r'갈 때 $\mathrm B$를 지나고 올 때 바로 오는 방법은 $@p\times@q\times@r$가지이고, 갈 때 바로 가고 올 때 $\mathrm B$를 지나는 방법도 같은 수이다. 따라서 $2\times@m=@V$(가지)이다.'.replace('@m', str(p * q * r)), key='$\\mathrm B$를 지나는 때가 갈 때인지 올 때인지로 나눈다.', app='돌아올 때도 길의 수는 갈 때와 같다.')
    s, m = g.choice([2, 3]), g.choice([1, 2]); q, r = g.choice([2, 3]), g.choice([2, 3]); p = g.choice([2, 3]); V = p * q + r * s + p * m * s + r * m * q; A, B, C, D = (26, 95), (140, 28), (140, 162), (254, 95); body = arc(*A, *B, p, 24) + arc(*B, *D, q, 24) + arc(*A, *C, r, 24) + arc(*C, *D, s, 24) + arc(*B, *C, m, 24) + dot(*A, 'A', -14, 5) + dot(*B, 'B', 0, -10) + dot(*C, 'C', 0, 20) + dot(*D, 'D', 14, 5); fig = svg(280, 192, body, f'네 지점 A, B, C, D를 잇는 길. A와 B 사이 {p}개, B와 D 사이 {q}개, A와 C 사이 {r}개, C와 D 사이 {s}개, B와 C 사이 {m}개')
    a1, a2, a3, a4 = p * q, r * s, p * m * s, r * m * q
    return O(locals(), v=2, lv=4, fig=fig, q=r'그림과 같이 네 지점 $\mathrm{A, B, C, D}$를 잇는 길이 있다. $\mathrm A$ 지점에서 출발하여 $\mathrm D$ 지점까지 가는 방법의 수는? (단, 같은 지점을 두 번 지나지 않는다.)', val=V, lo=1, w=[(a1 + a2, '$\\mathrm B$와 $\\mathrm C$를 잇는 길을 지나는 경우를 빠뜨렸다.', CA), (a1 + a2 + a3, '$\\mathrm C$에서 $\\mathrm B$로 가는 경우를 빠뜨렸다.', CA), (p * q * r * s, '모든 길의 수를 곱했다.', CF), (a1 + a2 + a4, '$\\mathrm B$에서 $\\mathrm C$로 가는 경우를 빠뜨렸다.', CA)], sol=r'$\mathrm{A\to B\to D}$는 $@{a1}$가지, $\mathrm{A\to C\to D}$는 $@{a2}$가지, $\mathrm{A\to B\to C\to D}$는 $@p\times@m\times@s=@{a3}$(가지), $\mathrm{A\to C\to B\to D}$는 $@r\times@m\times@q=@{a4}$(가지)이다. 모두 더하면 $@V$가지이다.', key='지나는 지점의 순서로 경우를 나눈다.', app='가운데 길은 양쪽 방향으로 모두 지날 수 있다.')


@tpl(G, A3, '순열', 4, '두 줄 좌석에 앉기', sa=True, w=1.2)
def seat2(g):
    f = g.randrange(4); fac = math.factorial
    if f == 0:
        n = g.choice([3, 4]); V = fac(n) * 2**n; N = 2 * n
        return O(locals(), v=0, lv=3, q=r'앞줄에 $@n$개, 뒷줄에 $@n$개의 좌석이 나란히 놓인 놀이 기구에 $@n$쌍의 짝꿍 $@N$명이 모두 앉는다. 짝꿍끼리는 같은 세로줄에 앉을 때, 앉는 경우의 수는?', val=V, lo=1, w=[(fac(n), '짝꿍끼리 앞뒤를 바꾸는 경우를 빠뜨렸다.', CA), (fac(n) * 2, '앞뒤를 바꾸는 경우를 한 번만 곱했다.', CT_), (fac(n) * fac(n), '앞줄과 뒷줄을 따로 정했다.', CC), (fac(N), '짝꿍의 조건을 쓰지 않았다.', MS)], sol=r'$@n$쌍을 $@n$개의 세로줄에 앉히는 경우는 $@n!=@m$(가지)이다. 각 쌍이 앞뒤를 바꾸는 경우가 $2$가지씩이므로 $@m\times2^@n=@V$(가지)이다.'.replace('@m', str(fac(n))), key='짝꿍을 한 묶음으로 보고 세로줄을 먼저 정한다.', app='묶음마다 안에서 자리를 바꾸는 경우를 곱한다.')
    if f == 1:
        n = 3; V = fac(n) * fac(n) * 2**n; x, y = g.choice([('1학년', '2학년'), ('남학생', '여학생'), ('합창부', '연극부')])
        return O(locals(), v=1, q=r'앞줄에 $3$개, 뒷줄에 $3$개의 좌석이 나란히 놓여 있다. @x 학생 $3$명과 @y 학생 $3$명이 이 좌석에 모두 앉을 때, 어느 세로줄에도 같은 쪽 학생끼리 앉지 않는 경우의 수는?'.replace('@x 학생', x if x.endswith('학생') else x + ' 학생').replace('@y 학생', y if y.endswith('학생') else y + ' 학생').replace('같은 쪽 학생끼리', {'1학년': '같은 학년 학생끼리', '남학생': '남학생끼리 또는 여학생끼리', '합창부': '같은 부 학생끼리'}[x]), val=V, lo=1, w=[(fac(3) * fac(3), '세로줄마다 앞뒤를 정하는 경우를 빠뜨렸다.', CA), (fac(3) * fac(3) * 2, '앞뒤를 정하는 경우를 한 번만 곱했다.', CT_), (fac(3) * 2**3, '한쪽 학생의 순서를 정하지 않았다.', CA), (fac(6), '조건을 쓰지 않았다.', MS)], sol=r'세로줄마다 양쪽에서 한 명씩 앉는다. 어느 쪽이 앞에 앉는지 정하는 경우는 $2^3$가지이고, 세 명씩을 정해진 자리에 앉히는 경우는 각각 $3!$가지이다. 따라서 $2^3\times3!\times3!=@V$(가지)이다.', key='세로줄마다 앞뒤를 먼저 정한 뒤 사람을 앉힌다.', app='자리의 종류를 정하는 일과 사람을 앉히는 일을 나눈다.')
    n = g.choice([3, 4]); N = 2 * n; k = f
    if k == 2:
        V = fac(N) - 0; adj = sum(1 for a, b in permutations(range(N), 2) if (a // n == b // n and abs(a - b) == 1)); V = adj * fac(N - 2) if N == 6 else adj * 1; M = 2 * 2 * (n - 1); must(adj == M)
        tot = N * (N - 1); V = M; 
        return O(locals(), v=2, lv=3, q=r'앞줄에 $@n$개, 뒷줄에 $@n$개의 좌석이 나란히 놓여 있다. $\mathrm{A, B}$ 두 사람이 이 중 두 좌석에 앉을 때, 같은 줄의 이웃한 두 좌석에 앉는 경우의 수는?', val=V, lo=1, w=[(V // 2, '두 사람이 자리를 바꾸는 경우를 빠뜨렸다.', CA), (2 * (N - 1), '앞줄 끝과 뒷줄 처음을 이웃한 것으로 보았다.', CC), (tot, '이웃한다는 조건을 쓰지 않았다.', MS), (V + 2 * n, '앞뒤로 나란한 좌석도 이웃한 것으로 보았다.', DR)], sol=r'한 줄에서 이웃한 두 좌석은 $@l$쌍이고 두 줄이므로 $@w$쌍이다. 두 사람이 자리를 바꿀 수 있으므로 $@w\times2=@V$(가지)이다.'.replace('@l', str(n - 1)).replace('@w', str(2 * (n - 1))), key='이웃한 좌석의 쌍을 먼저 센다.', app='줄이 바뀌는 곳은 이웃한 자리가 아니다.')
    V = N * (n - 1) * fac(N - 2) if n == 3 else None
    if n != 3: raise Reject
    return O(locals(), v=3, lv=4, q=r'앞줄에 $3$개, 뒷줄에 $3$개의 좌석이 나란히 놓여 있다. $\mathrm{A, B}$를 포함한 $6$명이 이 좌석에 모두 앉을 때, $\mathrm A$와 $\mathrm B$가 서로 다른 줄에 앉는 경우의 수는?', val=6 * 3 * 24, lo=1, w=[(6 * 2 * 24, '두 사람이 같은 줄에 앉는 경우의 수를 구했다.', DR), (3 * 3 * 24, '$\\mathrm A$가 앞줄에 앉는 경우만 셌다.', CA), (6 * 3, '나머지 네 사람을 앉히지 않았다.', MS), (720, '조건을 쓰지 않았다.', MS)], sol=r'$\mathrm A$가 앉을 좌석은 $6$가지이고, $\mathrm B$는 다른 줄의 $3$개 좌석 중 하나에 앉는다. 나머지 네 사람이 남은 좌석에 앉는 경우는 $4!=24$(가지)이다. 따라서 $6\times3\times24=432$(가지)이다.', key='조건이 있는 사람부터 앉힌다.', app='한 사람을 먼저 앉히면 다른 사람이 앉을 수 있는 자리의 수가 정해진다.')


@tpl(G, A3, '조합', 3, '짝이 있는 물건에서 고르기', sa=True, w=1.2)
def pickpair(g):
    f = g.randrange(3); n = g.choice([4, 5, 6]); nm, u, e = g.choice([('신발', '켤레', '짝'), ('장갑', '켤레', '짝'), ('양말', '켤레', '짝')]); tot = C_(2 * n, 4); a0, a1, a2 = C_(n, 4) * 16, n * C_(n - 1, 2) * 4, C_(n, 2); must(a0 + a1 + a2 == tot)
    if f == 0: V = a0; q, W, s = '어느 두 짝도 한 켤레가 되지 않는', [(C_(n, 4), '켤레마다 왼쪽과 오른쪽을 고르는 경우를 빠뜨렸다.', CA), (C_(n, 4) * 2, '왼쪽과 오른쪽을 고르는 경우를 한 번만 곱했다.', CT_), (a1, '한 켤레만 짝이 맞는 경우의 수를 구했다.', DR), (tot - a2, '한 켤레만 짝이 맞는 경우까지 더했다.', DR)], r'서로 다른 $4$켤레를 고르는 경우는 ${}_@n\mathrm C_4=@m$(가지)이고, 켤레마다 한 짝을 고르는 경우가 $2$가지씩이다. 따라서 $@m\times2^4=@V$(가지)이다.'
    elif f == 1: V = a1; q, W, s = '꼭 한 켤레만 짝이 맞는', [(n * C_(n - 1, 2), '나머지 두 짝의 왼쪽과 오른쪽을 고르지 않았다.', CA), (n * C_(2 * n - 2, 2), '두 켤레가 모두 짝이 맞는 경우를 두 번 넣었다.', CT_), (n * (2 * n - 2) * (2 * n - 4), '나머지 두 짝의 순서를 구별했다.', CT_), (a1 + a2, '두 켤레가 모두 짝이 맞는 경우를 더했다.', DR)], r'짝이 맞는 켤레를 고르는 경우는 $@n$가지이다. 나머지 두 짝은 남은 $@l$켤레 중 서로 다른 두 켤레에서 한 짝씩이므로 ${}_@l\mathrm C_2\times2^2=@k$(가지)이다. 따라서 $@n\times@k=@V$(가지)이다.'
    else: V = a1 + a2; q, W, s = '적어도 한 켤레는 짝이 맞는', [(a1, '꼭 한 켤레만 짝이 맞는 경우만 셌다.', CA), (a0, '짝이 하나도 맞지 않는 경우의 수를 구했다.', DR), (n * C_(2 * n - 2, 2), '두 켤레가 모두 짝이 맞는 경우를 두 번 셌다.', CT_), (tot, '조건을 쓰지 않았다.', MS)], r'모든 경우는 ${}_{@N}\mathrm C_4=@T$(가지)이다. 짝이 하나도 맞지 않는 경우는 ${}_@n\mathrm C_4\times2^4=@z$(가지)이므로 $@T-@z=@V$(가지)이다.'
    m, l, k = C_(n, 4), n - 1, C_(n - 1, 2) * 4
    return O(locals(), v=f, lv=3 + (f > 0), q=r'서로 다른 @{nm} $@n$켤레 중에서 $4$짝을 동시에 고를 때, @Q 경우의 수는?'.replace('@Q', q), val=V, lo=1, w=W, sol=s.replace('@N', str(2 * n)).replace('@T', str(tot)).replace('@z', str(a0)), key='켤레를 먼저 고르고 그 안에서 왼쪽과 오른쪽을 정한다.', app='짝을 하나씩 차례로 고르면 같은 경우를 여러 번 세기 쉽다.')


@tpl(G, A3, '조합', 3, '줄지어 있는 것 가운데 이웃하지 않게 고르기', sa=True, w=1.1)
def picklined(g):
    f = g.randrange(3); n, k = g.randint(6, 10), 3; A = C_(n - k + 1, k); tot = C_(n, k); two = tot - A - (n - 2); must(sum(1 for c in combinations(range(n), 3) if all(b - a > 1 for a, b in zip(c, c[1:]))) == A)
    ctx = g.choice([f'일렬로 놓인 ${n}$개의 전구 중에서 $3$개를 켤 때, ', f'일렬로 놓인 ${n}$개의 화분 중에서 $3$개를 골라 물을 줄 때, ', f'$1$번부터 ${n}$번까지의 번호가 차례로 붙은 사물함 중에서 $3$개를 고를 때, ']); wd = '전구' if '전구' in ctx else '화분' if '화분' in ctx else '사물함'; m = n - 3
    if f == 0: V, q, W, s = A, f'어느 두 개도 이웃하지 않는 경우의 수는?', [(tot, '이웃하지 않는다는 조건을 쓰지 않았다.', MS), (tot - A, '이웃하는 것이 있는 경우의 수를 구했다.', DR), (C_(n - 3, 3), '고르지 않은 것의 사이만 세고 한쪽 끝을 빠뜨렸다.', BD), (A * 6, '고른 순서를 구별했다.', CT_)], r'고르지 않은 $@m$개를 먼저 놓으면 사이와 양 끝에 자리가 $@l$곳 생긴다. 이 중 $3$곳에 고른 것을 놓으면 되므로 ${}_{@l}\mathrm C_3=@V$(가지)이다.'
    elif f == 1: V, q, W, s = tot - A, f'적어도 두 개가 이웃하는 경우의 수는?', [(A, '어느 두 개도 이웃하지 않는 경우의 수를 구했다.', DR), (two, '세 개가 모두 이웃하는 경우를 빠뜨렸다.', CA), ((n - 1) * (n - 2), '세 개가 모두 이웃하는 경우를 두 번 셌다.', CT_), (n - 2, '세 개가 모두 이웃하는 경우만 셌다.', CA)], r'모든 경우는 ${}_{@n}\mathrm C_3=@{tot}$(가지)이다. 어느 두 개도 이웃하지 않는 경우는 고르지 않은 $@m$개의 사이와 양 끝 $@l$곳에서 $3$곳을 고르는 ${}_{@l}\mathrm C_3=@A$(가지)이다. 따라서 $@{tot}-@A=@V$(가지)이다.'
    else: V, q, W, s = two, f'꼭 두 개만 서로 이웃하는 경우의 수는?', [(two + n - 2, '세 개가 모두 이웃하는 경우를 넣었다.', CA), ((n - 1) * (n - 2), '이웃한 두 개를 고르고 나머지를 아무것이나 골랐다.', CT_), ((n - 1) * (n - 4), '이웃한 두 개가 끝에 있는 경우를 따로 세지 않았다.', BD), (A, '어느 두 개도 이웃하지 않는 경우의 수를 구했다.', DR)], r'모든 경우 $@{tot}$가지에서 어느 두 개도 이웃하지 않는 ${}_{@l}\mathrm C_3=@A$(가지)와 세 개가 모두 이웃하는 $@w$가지를 빼면 $@V$가지이다.'
    return O(locals(), v=f, lv=3 + (f > 0), q=ctx + q, val=V, lo=1, w=W, sol=s.replace('@l', str(n - 2)).replace('@w', str(n - 2)), key='고르지 않은 것을 먼저 놓고 그 사이에 고른 것을 넣는다.', app='이웃하는 경우는 전체에서 이웃하지 않는 경우를 빼면 쉽다.')


@tpl(G, A3, '조합', 3, '고른 수의 합과 곱의 성질', sa=True, w=1.1)
def pickparity(g):
    f = g.randrange(4); n = g.randint(7, 12); L = range(1, n + 1); o, e = (n + 1) // 2, n // 2; r = [sum(1 for x in L if x % 3 == i) for i in range(3)]
    if f == 0: V, cond, W, s = C_(e, 3) + C_(o, 2) * e, '합이 짝수가', [(C_(e, 3), '세 수가 모두 짝수인 경우만 셌다.', CA), (C_(o, 2) * e, '홀수가 두 개인 경우만 셌다.', CA), (C_(o, 3) + C_(e, 2) * o, '합이 홀수인 경우의 수를 구했다.', DR)], r'세 수의 합이 짝수이려면 모두 짝수이거나 홀수가 두 개이어야 한다. ${}_@e\mathrm C_3+{}_@o\mathrm C_2\times@e=@V$(가지)이다.'
    elif f == 1: V, cond, W, s = C_(n, 3) - C_(o, 3), '곱이 짝수가', [(C_(e, 3), '세 수가 모두 짝수인 경우만 셌다.', CA), (C_(o, 3), '곱이 홀수인 경우의 수를 구했다.', DR), (e * C_(o, 2), '짝수가 한 개인 경우만 셌다.', CA), (e * C_(n - 1, 2), '짝수가 여러 개인 경우를 겹쳐 셌다.', CT_)], r'곱이 홀수이려면 세 수가 모두 홀수이어야 하므로 ${}_@o\mathrm C_3=@u$(가지)이다. 전체 ${}_{@n}\mathrm C_3=@t$(가지)에서 빼면 $@V$가지이다.'
    elif f == 2: V, cond, W, s = sum(C_(x, 3) for x in r) + r[0] * r[1] * r[2], '합이 $3$의 배수가', [(r[0] * r[1] * r[2], '나머지가 모두 다른 경우만 셌다.', CA), (sum(C_(x, 3) for x in r), '나머지가 모두 같은 경우만 셌다.', CA), (C_(r[0], 3), '세 수가 모두 $3$의 배수인 경우만 셌다.', CA)], r'$3$으로 나눈 나머지가 $0,1,2$인 수는 각각 $@{r0}$개, $@{r1}$개, $@{r2}$개이다. 합이 $3$의 배수이려면 나머지가 모두 같거나 모두 달라야 한다. 모두 같은 경우 $@{sm}$가지와 모두 다른 경우 $@{r0}\times@{r1}\times@{r2}=@{df}$(가지)를 더하면 $@V$가지이다.'
    else: V, cond, W, s = C_(n, 3) - C_(n - r[0], 3), '곱이 $3$의 배수가', [(C_(r[0], 3), '세 수가 모두 $3$의 배수인 경우만 셌다.', CA), (r[0] * C_(n - 1, 2), '$3$의 배수가 여러 개인 경우를 겹쳐 셌다.', CT_), (r[0] * C_(n - r[0], 2), '$3$의 배수가 한 개인 경우만 셌다.', CA), (C_(n - r[0], 3), '곱이 $3$의 배수가 아닌 경우의 수를 구했다.', DR)], r'$3$의 배수가 아닌 수는 $@{nr}$개이므로 곱이 $3$의 배수가 아닌 경우는 ${}_{@{nr}}\mathrm C_3=@{un}$(가지)이다. 전체 ${}_{@n}\mathrm C_3=@t$(가지)에서 빼면 $@V$가지이다.'
    chk = {0: lambda c: sum(c) % 2 == 0, 1: lambda c: math.prod(c) % 2 == 0, 2: lambda c: sum(c) % 3 == 0, 3: lambda c: math.prod(c) % 3 == 0}[f]; must(V == sum(1 for c in combinations(L, 3) if chk(c)))
    u, t, sm, df, nr, un = C_(o, 3), C_(n, 3), sum(C_(x, 3) for x in r), r[0] * r[1] * r[2], n - r[0], C_(n - r[0], 3); r0, r1, r2 = r
    return O(locals(), v=f, lv=3 + (f == 2), q=r'$1$부터 $@n$까지의 자연수 중에서 서로 다른 세 수를 고를 때, 세 수의 @c 되는 경우의 수는?'.replace('@c', cond), val=V, lo=0, w=W, sol=s, key='수를 짝수와 홀수 또는 나머지에 따라 묶는다.', app='곱에 대한 조건은 반대인 경우를 세는 편이 빠르다.')


@tpl(G, A3, '조합', 4, '대진표를 만드는 방법의 수', sa=True, w=1.1)
def bracket(g):
    # 나무 모양: 정수 1은 한 팀, 튜플은 경기
    TR = {4: [((1, 1), (1, 1)), (((1, 1), 1), 1)], 5: [(((1, 1), 1), (1, 1)), (((1, 1), (1, 1)), 1)], 6: [(((1, 1), 1), ((1, 1), 1)), (((1, 1), (1, 1)), (1, 1))], 7: [(((1, 1), (1, 1)), ((1, 1), 1))], 8: [(((1, 1), (1, 1)), ((1, 1), (1, 1)))]}
    n = g.choice([4, 5, 5, 6, 6, 7, 8]); i = g.randrange(len(TR[n])); t = TR[n][i]; size = lambda x: 1 if x == 1 else size(x[0]) + size(x[1])
    can = lambda x: 1 if x == 1 else tuple(sorted((can(x[0]), can(x[1])), key=str))
    def ways(x, m):
        if x == 1: return 1
        a, b = x; w_ = C_(m, size(a)) * ways(a, size(a)) * ways(b, size(b)); return w_ // 2 if can(a) == can(b) else w_
    sym = lambda x: 0 if x == 1 else (can(x[0]) == can(x[1])) + sym(x[0]) + sym(x[1]); V = ways(t, n); k = sym(t); fa = math.factorial(n); must(V == fa // 2**k); W_ = 260; st = (W_ - 40) / (n - 1); body = []; pos = [20 + st * j for j in range(n)]; it = iter(pos); dep = lambda x: 0 if x == 1 else 1 + max(dep(x[0]), dep(x[1]))
    H = 34; base = 26 + H * dep(t)
    def draw(x):
        if x == 1: a = next(it); body.append(txt(a, base + 16, '□')); return a, base
        (xa, ya), (xb, yb) = draw(x[0]), draw(x[1]); y = 24 + H * (dep(t) - dep(x)); body.extend([line(xa, ya, xa, y), line(xb, yb, xb, y), line(xa, y, xb, y)]); return (xa + xb) / 2, y
    xt, yt = draw(t); body.append(line(xt, yt, xt, yt - 12)); fig = svg(W_, base + 24, body, f'{n}팀이 나가는 대진표 그림'); a, b = size(t[0]), size(t[1]); same = can(t[0]) == can(t[1]); wa, wb = ways(t[0], a), ways(t[1], b); half = r'\times\dfrac12' if same else ''
    return O(locals(), v=n * 10 + i, lv=4 if n > 4 else 3, fig=fig, q=r'어느 대회에 나간 $@n$개의 팀이 그림과 같은 대진표로 시합을 한다. 대진표를 만드는 방법의 수는?', val=V, lo=1, w=[(2 * V, '자리를 바꾸어도 같은 대진이 되는 경우를 한 번 더 셌다.', CT_), (fa, '자리를 바꾸면 모두 다른 대진이 된다고 보았다.', CC), (C_(n, a), '두 쪽으로 나누는 방법만 셌다.', MS), (V // 2 if V % 2 == 0 else V * 4, '$2$로 한 번 더 나누었다.' if V % 2 == 0 else '같은 대진을 여러 번 셌다.', CT_)], sol=r'마지막 시합의 왼쪽에 $@a$팀, 오른쪽에 $@b$팀이 놓이도록 나누는 방법은 ${}_@n\mathrm C_@a@{half}$가지' + ('(양쪽의 모양이 같으므로 $2$로 나눈다)' if same else '') + r'이다. 왼쪽 안에서 정하는 방법은 $@{wa}$가지, 오른쪽 안에서 정하는 방법은 $@{wb}$가지이므로 모두 $@V$가지이다.', key='마지막 시합부터 거꾸로 팀을 나눈다.', app='모양이 같은 두 쪽을 바꾸어도 같은 대진이므로 $2$로 나눈다.')


# ── 행렬 ─────────────────────────────────────────
@tpl(G, A4, '행렬의 연산', 4, '행렬의 거듭제곱에 나타나는 규칙', sa=True, w=1.2)
def matpowsum(g):
    f = g.randrange(3); sm = lambda A: sum(map(sum, A)); I = [[1, 0], [0, 1]]
    def pw(A, n):
        r = I
        for _ in range(n): r = mm(r, A)
        return r
    if f == 0:
        k, n = nz(g, -3, 5), g.randint(5, 12); up = g.random() < .5; A = [[1, k], [0, 1]] if up else [[1, 0], [k, 1]]; T_ = [[0, 0], [0, 0]]
        for i in range(1, n + 1): T_ = ma(T_, pw(A, i))
        V = sm(T_); hs = n * (n + 1) // 2; must(V == 2 * n + k * hs); a = mat(A); X = r'\begin{pmatrix}1&%s\\0&1\end{pmatrix}' % co(k, 'n', True) if up else r'\begin{pmatrix}1&0\\%s&1\end{pmatrix}' % co(k, 'n', True)
        return O(locals(), v=0, q=r'행렬 $A=@a$에 대하여 행렬 $A+A^2+A^3+\cdots+A^{@n}$의 모든 성분의 합은?', val=V, lo=-999, w=[(2 + k * n, '$A^{@n}$의 모든 성분의 합을 답했다.', DR), (k * hs + 2, '대각선의 성분을 한 번만 더했다.', MS), (k * hs, '대각선의 성분을 더하지 않았다.', MS), (n * (2 + k), '모든 거듭제곱의 성분이 같다고 보았다.', CC)], sol=r'$A^2, A^3$을 차례로 구하면 $A^n=@X$이다. 거듭제곱마다 성분의 합은 $2@K$이므로 $n=1$부터 $@n$까지 더하면 $2\times@n+@!k\times@{hs}=@V$이다.'.replace('@K', co(k, 'n')), key='몇 번 곱해 보고 성분의 규칙을 찾는다.', app='거듭제곱의 합은 성분마다 따로 더한다.')
    if f == 1:
        a, b = g.randint(-3, 4), nz(g, -4, 5); c = nz(g, -4, 5); m = a * a + b * c; n = g.choice([2, 3]) if abs(m) > 2 else g.choice([3, 4, 5]); A = [[a, b], [c, -a]]
        if abs(m) not in (1, 2, 3, 4, 5) or b + c == 0: raise Reject
        N = 2 * n + 1; V = m**n * (b + c); must(sm(pw(A, N)) == V); x = mat(A)
        return O(locals(), v=1, q=r'행렬 $A=@x$에 대하여 행렬 $A^{@N}$의 모든 성분의 합은?', val=V, lo=-9999, w=[(m**N * (b + c) if abs(m) > 1 else -V, '지수를 절반으로 줄이지 않았다.' if abs(m) > 1 else '부호를 반대로 썼다.', OM), (2 * m**n, '$A$를 한 번 더 곱하지 않았다.', MS), (b + c, '$A$의 모든 성분의 합을 답했다.', DR), (m**(n + 1) * (b + c) if abs(m) > 1 else 0, '$A^2$을 한 번 더 곱했다.' if abs(m) > 1 else FILL, BD)], sol=r'$A^2=\begin{pmatrix}@m&0\\0&@m\end{pmatrix}=@M E$이다. $A^{@N}=(A^2)^@n A=@W A$이고 $A$의 모든 성분의 합은 $@z$이므로 답은 $@V$이다.'.replace('@M', co(m, '', True) if abs(m) != 1 else '-' if m < 0 else '').replace('@W', '' if m**n == 1 else '-' if m**n == -1 else str(m**n)).replace('@z', str(b + c)), key='$A^2$이 단위행렬의 실수배인지 확인한다.', app='$A^2=kE$이면 두 번 곱할 때마다 $k$배가 된다.')
    A, per = g.choice([([[0, -1], [1, -1]], 3), ([[-1, 1], [-1, 0]], 3), ([[-1, -1], [1, 0]], 3), ([[0, 1], [-1, -1]], 3), ([[0, -1], [1, 1]], 6), ([[1, 1], [-1, 0]], 6), ([[0, -1], [1, 0]], 4), ([[1, -1], [2, -1]], 4), ([[1, -2], [1, -1]], 4), ([[-2, 3], [-1, 1]], 3), ([[2, 3], [-1, -1]], 6), ([[2, -1], [5, -2]], 4)]); n = g.randint(20, 100); r = n % per; must(pw(A, per) == I); V = sm(pw(A, r)); a = mat(A); k = n // per; Ar = mat(pw(A, r)); half = per // 2 if per % 2 == 0 else 0
    if r < 1: raise Reject
    P1 = r'$A^{%d}=E$' % per; Ap = 'A' if r == 1 else f'A^{r}'; st = (r'차례로 곱하면 $A^%d=-E$이고 ' % half if half else r'차례로 곱하면 $A^2=%s$이고 ' % mat(pw(A, 2))) + P1; vals = [sm(pw(A, i)) for i in range(per)]
    return O(locals(), v=2, q=r'행렬 $A=@a$에 대하여 행렬 $A^{@n}$의 모든 성분의 합은?', val=V, lo=-99, w=[(vals[(r + 1) % per], '거듭제곱을 한 번 더 했다.', BD), (vals[r - 1], '거듭제곱을 한 번 덜 했다.', BD), (sm(A) * n, '성분의 합이 거듭제곱의 수에 비례한다고 보았다.', CC), (-V, '부호를 반대로 썼다.', SG)], sol=r'@{st}이다. $@n=@{per}\times@k+@r$이므로 $A^{@n}=@{Ap}=@{Ar}$이고 모든 성분의 합은 $@V$이다.', key='거듭제곱이 단위행렬이 되는 때를 찾는다.', app='지수를 되풀이되는 주기로 나눈 나머지만 보면 된다.')


@tpl(G, A4, '행렬의 연산', 3, '이동하는 경우의 수를 나타내는 행렬', sa=True, w=1.2)
def matgraph(g):
    f = g.randrange(2); n = 3; N = 'ABC'; A = [[0 if i == j else g.randint(0, 3) for j in range(3)] for i in range(3)]; i, j = g.choice([(a, b) for a in range(3) for b in range(3)]); B = mm(A, A); a = mat(A); x, y = N[i], N[j]; tb = table(['출발＼도착', 'A', 'B', 'C'], [[N[r], *A[r]] for r in range(3)])
    if sum(c == 0 for r in A for c in r) > 4: raise Reject
    terms = '+'.join(f'{A[i][k]}\\times{A[k][j]}' for k in range(3)); place = g.choice(['섬', '도시', '마을']); way = {'섬': '배편', '도시': '고속버스 노선', '마을': '버스 노선'}[place]
    if f == 0:
        V = B[i][j]
        if V < 2: raise Reject
        return O(locals(), v=0, pas=tb, q=r'표는 세 @{place} $\mathrm{A, B, C}$ 사이를 한 번에 가는 @{way}의 수를 나타낸 것이다. 이 표를 행렬 $A=@a$로 나타내면 두 번에 가는 방법의 수는 행렬 $A^2$의 성분으로 나타난다. $\mathrm @x$에서 출발하여 @{way}을 꼭 두 번 타고 $\mathrm @y$에 도착하는 방법의 수는?'.replace('@{way}을', way + ('을' if way.endswith('편') or way.endswith('선') else '를')), val=V, lo=0, w=[(A[i][j]**2, '성분을 제곱했다.', CF), (B[j][i], '출발하는 곳과 도착하는 곳을 바꾸었다.', DR), (A[i][j], '한 번에 가는 수를 답했다.', DR), (sum(A[i]) * sum(r[j] for r in A), '행의 합과 열의 합을 곱했다.', CF)], sol=r'첫 번째로 도착하는 곳에 따라 나누어 더하면 $@{terms}=@V$이고, 이는 $A^2$의 $(@I,@J)$ 성분과 같다.'.replace('@I', str(i + 1)).replace('@J', str(j + 1)), key='행렬의 곱의 성분은 중간에 들르는 곳마다 곱해 더한 값이다.', app='출발하는 곳의 행과 도착하는 곳의 열을 곱한다.')
    V = sum(map(sum, B)); rs = [sum(r) for r in A]; cs = [sum(r[k] for r in A) for k in range(3)]; must(V == sum(cs[k] * rs[k] for k in range(3))); tm = '+'.join(f'{cs[k]}\\times{rs[k]}' for k in range(3)); tt = sum(rs)
    return O(locals(), v=1, lv=4, pas=tb, q=r'표는 세 @{place} $\mathrm{A, B, C}$ 사이를 한 번에 가는 @{way}의 수를 나타낸 것이다. 어느 한 곳에서 출발하여 @{way}을 꼭 두 번 타고 어느 한 곳에 도착하는 모든 방법의 수는? (단, 출발한 곳으로 돌아오는 것도 센다.)', val=V, lo=0, w=[(tt * tt, '모든 노선의 수를 제곱했다.', CF), (V - sum(B[k][k] for k in range(3)), '출발한 곳으로 돌아오는 경우를 빠뜨렸다.', CA), (2 * tt, '한 번에 가는 수를 두 배 했다.', CF), (tt, '한 번에 가는 수를 답했다.', DR)], sol=r'중간에 들르는 곳에 따라 나눈다. 그곳으로 들어오는 수와 그곳에서 나가는 수를 곱해 더하면 $@{tm}=@V$이다. 이는 표를 나타낸 행렬 $A$에 대하여 $A^2$의 모든 성분의 합과 같다.', key='중간에 들르는 곳을 기준으로 들어오는 수와 나가는 수를 곱한다.', app='$A^2$의 모든 성분의 합은 $A$의 열의 합과 행의 합으로 구할 수 있다.')


# ── 도형의 방정식 ───────────────────────────────────
@tpl(G, B1, '평면좌표', 3, '넓이의 비로 정해지는 점', sa=True, w=1.2)
def areadiv(g):
    f = g.randrange(2); m, n = g.choice([(1, 2), (2, 1), (1, 3), (3, 1), (2, 3), (3, 2), (1, 4), (3, 4)])
    if f == 0:
        s = m + n; bx, by = g.randint(-5, 5), g.randint(-5, 5); ux, uy = nz(g, -2, 2), nz(g, -2, 2); cx, cy = bx + s * ux, by + s * uy; ax, ay = g.randint(-6, 6), g.randint(-6, 8); dx, dy = bx + m * ux, by + m * uy; V = dx + dy
        if max(abs(cx), abs(cy)) > 14 or (ax - bx) * uy == (ay - by) * ux: raise Reject
        A, B, C = pt('A', ax, ay), pt('B', bx, by), pt('C', cx, cy); w2 = bx + n * ux + by + n * uy
        return O(locals(), v=0, q=r'세 점 $@A,\; @B,\; @C$를 꼭짓점으로 하는 삼각형 $\mathrm{ABC}$의 변 $\mathrm{BC}$ 위에 점 $\mathrm D(a,b)$가 있다. 두 삼각형 $\mathrm{ABD}$와 $\mathrm{ADC}$의 넓이의 비가 $@m:@n$일 때, $a+b$의 값은?', val=V, lo=-99, w=[(w2, '비의 순서를 바꾸어 내분했다.', CC), (Fr(bx + cx + by + cy, 2), '변의 중점으로 보았다.', CC), (dx * dy, '두 좌표를 곱했다.', DR), (Fr(ax + bx + cx + ay + by + cy, 3), '무게중심의 좌표를 구했다.', CC)], sol=r'두 삼각형은 높이가 같으므로 넓이의 비는 밑변의 길이의 비와 같다. 점 $\mathrm D$는 선분 $\mathrm{BC}$를 $@m:@n$으로 내분하므로 $\mathrm D(@{dx},@{dy})$이고 $a+b=@V$이다.', key='높이가 같은 두 삼각형의 넓이의 비는 밑변의 길이의 비이다.', app='넓이의 비를 선분의 내분으로 바꾼다.')
    p, q = g.choice([(1, 1), (1, 2), (2, 1), (1, 3), (3, 1), (3, 2), (2, 3)]); k = g.randint(1, 4); S_ = (m + n) * (p + q) * k; V = m * p * k; ask = g.randrange(2); V = V if ask == 0 else S_ - V
    return O(locals(), v=1 + ask, q=r'넓이가 $@{S_}$인 삼각형 $\mathrm{ABC}$에서 변 $\mathrm{AB}$를 $@m:@n$으로 내분하는 점을 $\mathrm D$, 변 $\mathrm{AC}$를 $@p:@q$로 내분하는 점을 $\mathrm E$라 할 때, ' + ('삼각형 $\\mathrm{ADE}$의 넓이는?' if ask == 0 else '사각형 $\\mathrm{DBCE}$의 넓이는?'), val=V, lo=0, w=[(S_ - V, '사각형 $\\mathrm{DBCE}$의 넓이를 구했다.' if ask == 0 else '삼각형 $\\mathrm{ADE}$의 넓이를 구했다.', DR), (Fr(S_ * m, m + n), '한 변의 비만 곱했다.', MS), (Fr(S_ * p, p + q), '한 변의 비만 곱했다.', MS), (Fr(S_ * n * q, (m + n) * (p + q)), '내분하는 비의 순서를 바꾸었다.', CC)], sol=r'$\overline{\mathrm{AD}}$는 $\overline{\mathrm{AB}}$의 $\dfrac{@m}{@w}$배, $\overline{\mathrm{AE}}$는 $\overline{\mathrm{AC}}$의 $\dfrac{@p}{@z}$배이고 $\angle\mathrm A$가 같으므로 삼각형 $\mathrm{ADE}$의 넓이는 $@{S_}\times\dfrac{@m}{@w}\times\dfrac{@p}{@z}=@u$이다.'.replace('@w', str(m + n)).replace('@z', str(p + q)).replace('@u', str(m * p * k)) + ('' if ask == 0 else r' 따라서 사각형의 넓이는 $@{S_}-@u=@V$이다.'.replace('@u', str(m * p * k))), key='한 각을 함께 가진 두 삼각형의 넓이의 비는 두 변의 비의 곱이다.', app='변마다 전체에 대한 비를 구해 곱한다.')


@tpl(G, B1, '직선의 방정식', 4, '중점과 교점으로 정해지는 직선', sa=True, w=1.2)
def meetmid(g):
    f = g.randrange(2)
    if f == 0:
        a, b = g.choice([1, 2, 3, 4]), -g.choice([1, 2, 3]); x1, x2 = g.randint(1, 5), g.randint(1, 5); 
        if (x1 + x2) % 2 or (a * x1 + b * x2) % 2: raise Reject
        p, q = (x1 + x2) // 2, (a * x1 + b * x2) // 2; y1, y2 = a * x1, b * x2; V = Fr(abs(x1 * y2 - x2 * y1), 2); P_ = pt('M', p, q); la, lb = co(a, 'x', True), co(b, 'x', True)
        return O(locals(), v=0, q=r'점 $@{P_}$을 지나는 직선이 두 직선 $y=@{la},\; y=@{lb}$와 만나는 점을 각각 $\mathrm{A, B}$라 하자. 점 $\mathrm M$이 선분 $\mathrm{AB}$의 중점일 때, 삼각형 $\mathrm{OAB}$의 넓이는? (단, $\mathrm O$는 원점이다.)', val=V, lo=0, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (V / 2, '삼각형 $\\mathrm{OAM}$의 넓이만 구했다.', DR), (Fr(abs(x1 * y2 + x2 * y1), 2) or 4 * V, '넓이를 구할 때 부호를 잘못 썼다.' if x1 * y2 + x2 * y1 else FILL, SG), ((x1 - x2)**2 + (y1 - y2)**2, '선분 $\\mathrm{AB}$의 길이의 제곱을 구했다.', DR)], sol=r'$\mathrm A(s,@U),\; \mathrm B(t,@W)$라 하면 중점의 조건에서 $s+t=@c,\; @U@Z=@d$이다. 연립하면 $s=@{x1},\; t=@{x2}$이므로 $\mathrm A(@{x1},@{y1}),\; \mathrm B(@{x2},@{y2})$이다. 넓이는 $\dfrac12|@{x1}\times(@{y2})-@{x2}\times@{y1}|=@V$이다.'.replace('@U', co(a, 's', True)).replace('@W', co(b, 't', True)).replace('@Z', co(b, 't')).replace('@c', str(2 * p)).replace('@d', str(2 * q)), key='두 직선 위의 점을 각각 한 문자로 나타낸다.', app='중점의 $x$좌표와 $y$좌표에서 식이 하나씩 나온다.')
    px, py = nz(g, -4, 5), nz(g, -4, 5); (a, b), (c, d) = g.sample([(1, 1), (1, -1), (2, 1), (1, 2), (2, -1), (3, 1), (1, -2), (3, 2), (1, 3)], 2); k1, k2 = -(a * px + b * py), -(c * px + d * py); u, v_ = g.choice([(x, y) for x in range(-5, 7) for y in range(-6, 7) if (x - px) and (y - py) % (x - px) == 0 and y != py and x != 0]); m = (v_ - py) // (x_ := (u - px)); V = py - m * px; T_ = lambda a, b, k: P([a, 0]).replace('+0', '') + co(b, 'y') + co(k, '') + '=0'; L1, L2 = T_(a, b, k1), T_(c, d, k2); Q_ = f'({u},{v_})'
    if a * d == b * c or V in (0, py) or abs(m) > 6: raise Reject
    return O(locals(), v=1, lv=3, q=r'두 직선 $@{L1},\; @{L2}$의 교점과 점 $@{Q_}$을 지나는 직선의 $y$절편은?', val=V, lo=-99, w=[(py, '교점의 $y$좌표를 답했다.', DR), (m, '직선의 기울기를 답했다.', DR), (py + m * px, '$y$절편을 구할 때 부호를 바꾸지 않았다.', SG), (Fr(-V, m), '$x$절편을 답했다.', DR)], sol=r'두 식을 연립하면 교점은 $(@{px},@{py})$이다. 두 점을 지나는 직선의 기울기는 $\dfrac{@{v_}-@!{py}}{@u-@!{px}}=@m$이므로 $y=@W$이고 $y$절편은 $@V$이다.'.replace('@W', P([m, V])), key='교점을 구한 뒤 두 점을 지나는 직선을 구한다.', app='교점을 구하지 않고 두 식을 묶어 한 점을 넣어도 된다.')


@tpl(G, B1, '직선의 방정식', 3, '수선의 발과 직선에 대한 대칭점', sa=True, w=1.2)
def footpt(g):
    f = g.randrange(3); a, b = g.choice([(1, 1), (1, -1), (2, 1), (1, 2), (2, -1), (1, -2), (3, 1), (1, 3), (3, -1), (3, 2), (2, 3), (3, 4), (4, 3), (1, -3)]); hx, hy = g.randint(-4, 5), g.randint(-4, 5); t = g.choice([1, -1, 2, -2]); px, py = hx + t * a, hy + t * b; c = -(a * hx + b * hy); L = P([a, 0]).replace('+0', '') + co(b, 'y') + co(c, '') + '=0'; A = pt('P', px, py); sx, sy = 2 * hx - px, 2 * hy - py
    if max(abs(px), abs(py)) > 10 or (px, py) == (0, 0): raise Reject
    sl = Fr(b, a)
    if f == 0:
        V = hx + hy
        return O(locals(), v=0, q=r'점 $@A$에서 직선 $@L$에 내린 수선의 발을 $\mathrm H(a,b)$라 할 때, $a+b$의 값은?', val=V, lo=-99, w=[(sx + sy, '대칭인 점의 좌표를 구했다.', DR), (hx * hy, '두 좌표를 곱했다.', DR), (hx - hy, '두 좌표의 차를 구했다.', DR), (px + py, '처음 점의 좌표를 더했다.', DR)], sol=r'직선 $\mathrm{PH}$는 주어진 직선과 수직이므로 기울기가 $@{sl}$이고 점 $\mathrm P$를 지난다. 두 직선의 교점을 구하면 $\mathrm H(@{hx},@{hy})$이므로 $a+b=@V$이다.', key='수선의 발은 수직인 직선과의 교점이다.', app='수직인 두 직선의 기울기의 곱은 $-1$이다.')
    if f == 1:
        V = sx + sy
        return O(locals(), v=1, lv=4, q=r'점 $@A$를 직선 $@L$에 대하여 대칭이동한 점의 좌표를 $(a,b)$라 할 때, $a+b$의 값은?', val=V, lo=-99, w=[(hx + hy, '수선의 발의 좌표를 구했다.', DR), (sx * sy, '두 좌표를 곱했다.', DR), (px + py, '처음 점의 좌표를 더했다.', DR), (-(px + py), '원점에 대하여 대칭이동했다.', CC)], sol=r'점 $\mathrm P$에서 직선에 내린 수선의 발은 $(@{hx},@{hy})$이고, 이 점이 두 점을 이은 선분의 중점이다. $\dfrac{@{px}+a}2=@{hx},\; \dfrac{@{py}+b}2=@{hy}$에서 $a=@{sx},\; b=@{sy}$이므로 $a+b=@V$이다.', key='두 점을 이은 선분의 중점이 직선 위에 있고, 그 선분은 직선과 수직이다.', app='수선의 발을 먼저 구하면 중점의 식만 남는다.')
    d2 = t * t * (a * a + b * b); wd = g.randint(1, 4); T_ = d2 * wd; V = T_ if False else None
    k = g.choice([1, 2, 3]); # Q는 직선 위의 다른 점, 삼각형 PHQ의 넓이
    qx, qy = hx - k * b, hy + k * a; V = Fr(abs(t) * k * (a * a + b * b), 2); Q_ = pt('Q', qx, qy)
    return O(locals(), v=2, lv=4, q=r'점 $@A$에서 직선 $@L$에 내린 수선의 발을 $\mathrm H$라 하자. 이 직선 위의 점 $@{Q_}$에 대하여 삼각형 $\mathrm{PHQ}$의 넓이는?', val=V, lo=0, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (d2, '선분 $\\mathrm{PH}$의 길이의 제곱을 답했다.', DR), (Fr(d2 + k * k * (a * a + b * b), 2), '빗변을 이용해 잘못 계산했다.', CF), (k * k * (a * a + b * b), '선분 $\\mathrm{HQ}$의 길이의 제곱을 답했다.', DR)], sol=r'점과 직선 사이의 거리에서 $\overline{\mathrm{PH}}=@M$이고, $\overline{\mathrm{PQ}}^2=@N$이므로 $\overline{\mathrm{HQ}}=@O$이다. 삼각형은 $\angle\mathrm H=90^\circ$이므로 넓이는 $\dfrac12\times@M\times@O=@V$이다.'.replace('@M', R(d2)).replace('@N', str(d2 + k * k * (a * a + b * b))).replace('@O', R(k * k * (a * a + b * b))), key='수선의 발에서 직각이 생기므로 피타고라스 정리를 쓴다.', app='수선의 발의 좌표를 구하지 않고 거리만으로 넓이를 구한다.')


@tpl(G, B1, '직선의 방정식', 4, '포물선 위의 점과 직선 사이의 거리', sa=True, w=1.1)
def parabdist(g):
    f = g.randrange(2)
    if f == 0:
        m = g.choice([1, 2, -1, -2, 3, 4, -4, 0]); q = m * m + 1; k = g.randint(1, 3)
        if m == 0: raise Reject
        if m % 2: gap = Fr(k * q, 2); 
        else: gap = Fr(k * q)
        c = Fr(m * m, 4) - gap
        if c.denominator > 1:
            raise Reject
        V = gap * gap / q; T_ = lambda v: R(int(v)) if Fr(v).denominator == 1 else R(int(4 * v), Fr(1, 2)); L = P([m, c]); t = Fr(m, 2)
        if V.denominator not in (1, 2, 4): raise Reject
        if V.denominator != 1: raise Reject
        return O(locals(), v=0, tex=T_, q=r'이차함수 $y=x^2$의 그래프 위의 점과 직선 $y=@L$ 사이의 거리의 최솟값은?', val=V, lo=0, w=[(gap * gap, '$\\sqrt{@q}$으로 나누지 않았다.', MS), (Fr(c * c, q) if Fr(c * c, q).denominator == 1 else 4 * V, '원점과 직선 사이의 거리를 구했다.' if Fr(c * c, q).denominator == 1 else FILL, CC), (4 * V, '완전제곱식으로 고칠 때 상수를 잘못 옮겼다.', OM)], sol=r'그래프 위의 점을 $(t,t^2)$이라 하면 거리는 $\dfrac{|t^2@A|}{\sqrt{@q}}=\dfrac{(t@B)^2+@G}{\sqrt{@q}}$이다. $t=@t$일 때 최소이고 최솟값은 $\dfrac{@G}{\sqrt{@q}}=@S$이다.'.replace('@A', co(-m, 't') + co(-c, '')).replace('@B', co(-t, '')).replace('@G', F(gap)).replace('@S', T_(V)), key='그래프 위의 점을 한 문자로 나타내 점과 직선 사이의 거리를 쓴다.', app='절댓값 안의 이차식이 언제나 양수인지 확인한다.')
    a, b = sorted(g.sample(range(-3, 6), 2)); m, n = a + b, -a * b; 
    if b - a < 2: raise Reject
    V = Fr((b - a)**3, 8); L = P([m, n]); A, B = pt('A', a, a * a), pt('B', b, b * b); t = Fr(a + b, 2); h = Fr((b - a)**2, 4)
    must(close(max(abs((b - a) * (x * x - a * a) - (b * b - a * a) * (x - a)) / 2 for x in [a + (b - a) * i / 1000 for i in range(1001)]), V, 1e-4))
    return O(locals(), v=1, lv=5, q=r'이차함수 $y=x^2$의 그래프 위의 두 점 $@A,\; @B$가 있다. 점 $\mathrm P$가 이 그래프 위에서 점 $\mathrm A$와 점 $\mathrm B$ 사이를 움직일 때, 삼각형 $\mathrm{PAB}$의 넓이의 최댓값은?', val=V, lo=0, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (h, '최대일 때의 세로 방향의 거리를 답했다.', DR), (Fr(abs(n) * (b - a), 2), '점 $\\mathrm P$를 원점으로 보았다.', CC), (Fr((b - a)**3, 6), '그래프와 직선으로 둘러싸인 부분의 넓이로 보았다.', CF)], sol=r'직선 $\mathrm{AB}$는 $y=@L$이다. $\mathrm P(t,t^2)$에서 $y$축에 평행하게 잰 직선까지의 거리는 $@W=-(t@D)^2+@h$이므로 $t=@t$일 때 최댓값은 $@h$이다. 넓이는 $\dfrac12\times@h\times\{@b-@!a\}=@V$이다.'.replace('@W', P([-1, m, n], 't')).replace('@D', co(-t, '')), key='세로 방향의 거리와 두 점의 $x$좌표의 차로 넓이를 구한다.', app='밑변 $\\mathrm{AB}$가 정해져 있으므로 거리가 최대일 때 넓이가 최대이다.')


@tpl(G, B1, '원의 방정식', 4, '점이 움직이며 그리는 도형', sa=True, w=1.2)
def circlocus(g):
    f = g.randrange(3)
    if f < 2:
        n = 2 if f == 0 else 3; cx, cy = n * g.randint(-2, 3), n * g.randint(-2, 3); r = n * g.randint(1, 4); px, py = g.randint(-6, 7), g.randint(-6, 7); qx, qy = n * g.randint(-3, 3) - px, n * g.randint(-3, 3) - py; sq_ = lambda c, x: f'{x}^2' if c == 0 else f'({x}{co(-c, "")})^2'; E = f'{sq_(cx, "x")}+{sq_(cy, "y")}={r * r}'; k = r // n; ask = g.randrange(2); V = 2 * k if ask else k * k; A = pt('A', px, py); B = pt('B', qx, qy)
        if f == 0: mx, my = Fr(cx + px, 2), Fr(cy + py, 2); d2 = (cx - px)**2 + (cy - py)**2
        else: mx, my = Fr(cx + px + qx, 3), Fr(cy + py + qy, 3); d2 = 0
        if f == 1 and ((px, py) == (qx, qy) or max(abs(qx), abs(qy)) > 9 or abs((qy - py) * cx - (qx - px) * cy + qx * py - qy * px) <= r * math.hypot(qx - px, qy - py)): raise Reject
        if f == 0 and d2 == r * r: raise Reject
        ctr = f'({F(mx)},{F(my)})'
        return O(locals(), v=2 * f + ask, tex=pi, q=((r'점 $@A$와 원 $@E$ 위를 움직이는 점 $\mathrm P$를 이은 선분 $\mathrm{AP}$의 중점이' if f == 0 else r'두 점 $@A,\; @B$와 원 $@E$ 위를 움직이는 점 $\mathrm P$에 대하여 삼각형 $\mathrm{ABP}$의 무게중심이') + ' 나타내는 도형' + ('의 길이는?' if ask else '으로 둘러싸인 부분의 넓이는?')), val=V, lo=0, w=[(2 * r if ask else r * r, '처음 원과 크기가 같다고 보았다.', CC), (k * k if ask else 2 * k, '넓이를 구했다.' if ask else '둘레의 길이를 구했다.', DR), (Fr(r * r, n) if not ask else k, '넓이의 비를 길이의 비로 보았다.' if not ask else '반지름의 길이에 $2$를 곱하지 않았다.', CF), (4 * k if ask else 4 * k * k, '반지름의 길이를 두 배로 보았다.', OM)], sol=(r'중점을 $(x,y)$라 하면 $\mathrm P(2x@U,\; 2y@W)$이다. 이를 원의 방정식에 넣어 정리하면'.replace('@U', co(-px, '')).replace('@W', co(-py, '')) if f == 0 else r'무게중심을 $(x,y)$라 하면 $\mathrm P(3x@U,\; 3y@W)$이다. 이를 원의 방정식에 넣어 정리하면'.replace('@U', co(-px - qx, '')).replace('@W', co(-py - qy, ''))) + r' 중심이 $@{ctr}$이고 반지름의 길이가 $@k$인 원이 된다. 따라서 답은 $@Z$이다.'.replace('@Z', pi(V)), key='움직이는 점의 좌표를 $x,y$로 나타내 원의 방정식에 넣는다.', app='중점이면 $\\dfrac12$배, 무게중심이면 $\\dfrac13$배로 줄어든 원이 된다.')
    a = g.randint(1, 5); r = g.randint(1, 6); mx, my = g.randint(-3, 4), g.randint(-3, 4); K = 2 * (a * a + r * r); A, B = pt('A', mx - a, my), pt('B', mx + a, my); ask = g.randrange(2); V = 2 * r if ask else r * r
    if a == r or my == 0 and mx == 0: raise Reject
    return O(locals(), v=4 + ask, tex=pi, q=r'두 점 $@A,\; @B$에 대하여 $\overline{\mathrm{PA}}^2+\overline{\mathrm{PB}}^2=@K$를 만족시키는 점 $\mathrm P$가 나타내는 도형' + ('의 길이는?' if ask else '으로 둘러싸인 부분의 넓이는?'), val=V, lo=0, w=[(2 * a if ask else a * a, '두 점을 지름의 양 끝으로 하는 원으로 보았다.', CC), (r * r if ask else 2 * r, '넓이를 구했다.' if ask else '둘레의 길이를 구했다.', DR), (r if ask else a * a + r * r, '반지름의 길이에 $2$를 곱하지 않았다.' if ask else '중점까지의 거리의 제곱을 빼지 않았다.', OM), (4 * r if ask else K, '반지름의 길이를 두 배로 보았다.' if ask else '주어진 값을 반지름의 길이의 제곱으로 보았다.', CC)], sol=r'선분 $\mathrm{AB}$의 중점을 $\mathrm M(@{mx},@{my})$이라 하면 $\overline{\mathrm{PA}}^2+\overline{\mathrm{PB}}^2=2(\overline{\mathrm{PM}}^2+\overline{\mathrm{AM}}^2)$이다. $\overline{\mathrm{AM}}=@a$이므로 $\overline{\mathrm{PM}}^2=@H-@a^2=@R$이고, 점 $\mathrm P$는 중심이 $\mathrm M$이고 반지름의 길이가 $@r$인 원을 그린다. 따라서 답은 $@Z$이다.'.replace('@H', str(K // 2)).replace('@R', str(r * r)).replace('@Z', pi(V)), key='중선 정리를 쓰면 중점까지의 거리가 일정함을 알 수 있다.', app='$\\mathrm P(x,y)$로 놓고 정리해도 원의 방정식이 나온다.')


@tpl(G, B1, '원의 방정식', 4, '두 접선이 이루는 각과 원', sa=True, w=1.1)
def circang(g):
    an, num_ = g.choice([(60, 4), (90, 2), (120, Fr(4, 3))]); r = g.choice([1, 2, 3, 4, 5, 6]); d2 = num_ * r * r; cx, cy = g.randint(-3, 4), g.randint(-3, 4); f = g.randrange(2); T_ = lambda v: R(int(v)); sq_ = lambda c, x: f'{x}^2' if c == 0 else f'({x}{co(-c, "")})^2'; E = f'{sq_(cx, "x")}+{sq_(cy, "y")}={r * r}'; hf = an // 2
    if Fr(d2).denominator > 1: raise Reject
    d2 = int(d2); sn = {30: r'\dfrac12', 45: r'\dfrac{\sqrt2}2', 60: r'\dfrac{\sqrt3}2'}[hf]; D = R(d2)
    if f == 0:
        th = 180 - an; V = Fr({60: 3, 90: 1, 120: Fr(1, 3)}[an]) * r * r  # 접선의 길이의 제곱
        if V.denominator > 1: raise Reject
        S2 = V * r * r
        return O(locals(), v=0, tex=T_, lv=3, q=r'점 $\mathrm P$에서 원 $@E$에 그은 두 접선이 이루는 각의 크기가 $@{an}^\circ$이다. 접점을 각각 $\mathrm{A, B}$라 할 때, 선분 $\mathrm{PA}$의 길이는? (단, 이루는 각은 $\angle\mathrm{APB}$이다.)', val=V, lo=0, w=[(d2, '점 $\\mathrm P$와 원의 중심 사이의 거리를 답했다.', DR), (r * r if V != r * r else 4 * r * r, '반지름의 길이를 답했다.' if V != r * r else '지름의 길이를 답했다.', DR), (3 * r * r if an == 120 else Fr(r * r, 3) if an == 60 and r % 3 == 0 else 2 * V, '탄젠트의 값을 거꾸로 썼다.' if an == 120 or an == 60 and r % 3 == 0 else FILL, CF)], sol=r'원의 중심을 $\mathrm C$라 하면 $\angle\mathrm{APC}=@{hf}^\circ,\; \angle\mathrm{CAP}=90^\circ$이고 $\overline{\mathrm{CA}}=@r$이다. $\overline{\mathrm{PA}}=\dfrac{@r}{\tan@{hf}^\circ}=@Z$이다.'.replace('@Z', T_(V)), key='중심과 점 $\\mathrm P$를 이은 직선이 각을 이등분한다.', app='접점에서 반지름과 접선이 수직임을 이용한다.')
    # x축 위의 점 P(k,0)
    e = d2 - cy * cy; m = isqrt(e) if e > 0 else 0
    if m * m != e or m == 0 or cy == 0 or cx + m <= 0 or cx - m > 0: raise Reject
    V = cx + m
    return O(locals(), v=1, q=r'점 $\mathrm P(k,0)$에서 원 $@E$에 그은 두 접선이 이루는 각의 크기가 $@{an}^\circ$일 때, 양수 $k$의 값은? (단, 이루는 각은 두 접점 $\mathrm{A, B}$에 대하여 $\angle\mathrm{APB}$이다.)', val=V, lo=0, w=[(m, '원의 중심의 $x$좌표를 더하지 않았다.', MS), (d2, '중심까지의 거리의 제곱을 답했다.', DR), (m - cx, '원의 중심의 $x$좌표의 부호를 반대로 썼다.', SG), (r + cx, '중심까지의 거리를 반지름의 길이로 보았다.', CC)], sol=r'원의 중심을 $\mathrm C$라 하면 $\sin@{hf}^\circ=\dfrac{@r}{\overline{\mathrm{PC}}}=@{sn}$이므로 $\overline{\mathrm{PC}}=@D$이다. $(k@X)^2+@{cc}=@{d2}$에서 $k@X=\pm@m$이고 $k>0$이므로 $k=@V$이다.'.replace('@X', co(-cx, '')).replace('@{cc}', str(cy * cy)), key='중심과 점 $\\mathrm P$ 사이의 거리가 정해진다.', app='두 접선이 이루는 각의 절반에서 사인의 값을 쓴다.')


@tpl(G, B1, '도형의 이동', 3, '원과 직선에 대한 대칭', sa=True, w=1.2)
def symcirc(g):
    f = g.randrange(3); sq_ = lambda c, x: f'{x}^2' if c == 0 else f'({x}{co(-c, "")})^2'
    if f == 0:
        cx, cy = nz(g, -4, 5), nz(g, -4, 5); (a, b), (c, d) = g.sample([(1, 1), (1, -1), (2, 1), (1, 2), (2, -1), (1, -2), (3, 1), (1, 3)], 2); c0 = g.randint(-8, 8); T_ = lambda a, b: P([a, 0]).replace('+0', '') + co(b, 'y') + co(-(a * cx + b * cy), '') + '=0'; L1, L2 = T_(a, b), T_(c, d); p, q = -2 * cx, -2 * cy; V = p + q
        if cx * cx + cy * cy - c0 <= 0 or a * d == b * c: raise Reject
        c_ = co(c0, '')
        return O(locals(), v=0, q=r'원 $x^2+y^2+ax+by@{c_}=0$이 두 직선 $@{L1},\; @{L2}$에 대하여 각각 대칭일 때, 두 상수 $a,b$에 대하여 $a+b$의 값은?', val=V, lo=-99, w=[(cx + cy, '원의 중심의 좌표의 합을 답했다.', DR), (2 * (cx + cy), '중심의 좌표에서 부호를 놓쳤다.', SG), (-(cx + cy), '중심의 좌표에 $2$를 곱하지 않았다.', OM), (p * q, '두 상수를 곱했다.', DR)], sol=r'원이 직선에 대하여 대칭이면 직선이 원의 중심을 지난다. 두 직선의 교점 $(@{cx},@{cy})$가 중심이므로 $-\dfrac a2=@{cx},\; -\dfrac b2=@{cy}$이다. $a=@p,\; b=@q$이므로 $a+b=@V$이다.', key='원은 중심을 지나는 직선에 대하여 대칭이다.', app='두 직선의 교점이 원의 중심이다.')
    if f == 1:
        mx, my = g.randint(-3, 4), g.randint(-3, 4); a, b = g.choice([(1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1), (3, 1), (1, 3)]); t = g.choice([1, -1, 2]); x1, y1, x2, y2 = mx + t * a, my + t * b, mx - t * a, my - t * b; r = g.randint(1, 5); c = -(a * mx + b * my); E1_, E2_ = f'{sq_(x1, "x")}+{sq_(y1, "y")}={r * r}', f'{sq_(x2, "x")}+{sq_(y2, "y")}={r * r}'; # 직선 ax+by+c=0 → y = -a/b x - c/b
        if Fr(c, b).denominator > 1: raise Reject
        m, n = Fr(-a, b), Fr(-c, b); V = m + n
        return O(locals(), v=1, lv=4, q=r'두 원 $@{E1_},\; @{E2_}$이 직선 $y=mx+n$에 대하여 대칭일 때, 두 상수 $m,n$에 대하여 $m+n$의 값은?', val=V, lo=-99, w=[(Fr(b, a) + my - Fr(b, a) * mx, '두 중심을 지나는 직선을 구했다.', DR), (m - n, '$y$절편의 부호를 반대로 썼다.', SG), (-m + n, '기울기의 부호를 반대로 썼다.', SG), (m * n, '두 상수를 곱했다.', DR)], sol=r'두 원의 중심은 $(@{x1},@{y1}),\; (@{x2},@{y2})$이고 직선은 두 중심을 이은 선분의 수직이등분선이다. 중점은 $(@{mx},@{my})$이고 기울기는 $@m$이므로 $y=@L$이다. $m+n=@V$이다.'.replace('@L', (co(m, 'x', True) + co(n, ''))), key='두 원의 중심이 직선에 대하여 대칭이다.', app='중점과 수직인 기울기로 직선을 구한다.')
    cx, cy = g.sample(range(-5, 7), 2); r = g.randint(1, 4); d = abs(cx - cy); E = f'{sq_(cx, "x")}+{sq_(cy, "y")}={r * r}'; V = 2 * d * d; T_ = lambda v: R(int(v)); mx = g.randrange(2)
    if d * d <= 2 * r * r: raise Reject
    k = 2 * d * d
    return O(locals(), v=2, lv=4, tex=T_, q=r'원 $C_1:@E$를 직선 $y=x$에 대하여 대칭이동한 원을 $C_2$라 할 때, 두 원의 중심 사이의 거리는?', val=k, lo=0, w=[(d * d, '두 좌표의 차를 한 번만 썼다.', OM), (4 * (cx * cx + cy * cy), '원점에 대하여 대칭이동했다.', CC), (4 * cy * cy if cy else 4 * cx * cx, '$x$축에 대하여 대칭이동했다.' if cy else '$y$축에 대하여 대칭이동했다.', CC), (2 * (cx + cy)**2, '좌표의 부호까지 바꾸어 대칭이동했다.', CC)], sol=r'원 $C_1$의 중심은 $(@{cx},@{cy})$이고 원 $C_2$의 중심은 $(@{cy},@{cx})$이다. 두 점 사이의 거리는 $\sqrt{(@{cx}-@!{cy})^2+(@{cy}-@!{cx})^2}=@Z$이다.'.replace('@Z', T_(k)), key='직선 $y=x$에 대한 대칭이동은 두 좌표를 바꾼다.', app='원의 이동은 중심의 이동으로 본다.')


@tpl(G, B1, '도형의 이동', 4, '좌표평면에 놓은 종이 접기', sa=True, w=1.1)
def fold(g):
    d, h = g.choice([(4, 8), (2, 4), (3, 9), (6, 12), (4, 12), (6, 18), (2, 6), (4, 6), (6, 9), (6, 10), (3, 5), (2, 8), (8, 12), (6, 8), (3, 4), (9, 12)]); s = d * d + h * h; X, Y = Fr(s, 2 * d), Fr(s, 2 * h); w_ = math.ceil(X) + g.randint(1, 4); f = g.randrange(2)
    if Y > h or w_ > 26: raise Reject
    sc = 190 / max(w_, h * 1.05); W_, H = 250, h * sc + 50; px = lambda x, y: (30 + x * sc, H - 26 - y * sc); body = [path([px(0, 0), px(w_, 0), px(w_, h), px(0, h), px(0, 0)]), path([px(0, float(Y)), px(d, h), px(float(X), 0)], 'c2'), line(*px(0, float(Y)), *px(float(X), 0), 'ds')]
    for (x, y, s_, dx, dy) in [(0, 0, 'O', -9, 12), (w_, 0, 'A', 9, 12), (w_, h, 'B', 9, -4), (0, h, 'C', -9, -4), (d, h, 'D', 0, -7), (0, float(Y), 'P', -10, 4), (float(X), 0, 'Q', 0, 15)]: u, v_ = px(x, y); body.append(txt(u + dx, v_ + dy, s_))
    fig = svg(W_, round(H), body, '직사각형 OABC를 점 O가 변 BC 위의 점 D에 오도록 접은 그림'); V = Y if f == 0 else X * Y / 2
    if f == 1 and V.denominator > 4 or V.denominator > 16: raise Reject
    must(close(math.hypot(d, h - Y), Y))
    return O(locals(), v=f, fig=fig, q=r'그림과 같이 좌표평면 위에 네 점 $\mathrm O(0,0),\; \mathrm A(@{w_},0),\; \mathrm B(@{w_},@h),\; \mathrm C(0,@h)$를 꼭짓점으로 하는 직사각형 모양의 종이가 있다. 점 $\mathrm O$가 변 $\mathrm{BC}$ 위의 점 $\mathrm D(@d,@h)$에 오도록 종이를 접을 때, 접는 선이 $y$축, $x$축과 만나는 점을 각각 $\mathrm{P, Q}$라 하자. ' + (r'선분 $\mathrm{OP}$의 길이는?' if f == 0 else r'삼각형 $\mathrm{OPQ}$의 넓이는?'), val=V, lo=0, w=([(X, '선분 $\\mathrm{OQ}$의 길이를 구했다.', DR), (h - Y, '선분 $\\mathrm{PC}$의 길이를 구했다.', DR), (Fr(h, 2), '점 $\\mathrm P$를 변 $\\mathrm{OC}$의 중점으로 보았다.', CC)] if f == 0 else [(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (Fr(d * h, 2), '삼각형 $\\mathrm{OCD}$의 넓이를 구했다.', DR), (Y, '선분 $\\mathrm{OP}$의 길이를 답했다.', DR), (X, '선분 $\\mathrm{OQ}$의 길이를 답했다.', DR)]), sol=r'접는 선은 선분 $\mathrm{OD}$의 수직이등분선이다. 선분 $\mathrm{OD}$의 중점은 $(@M,@N)$이고 접는 선의 기울기는 $@S$이므로 접는 선의 방정식은 $y=@T$이다. '.replace('@M', F(Fr(d, 2))).replace('@N', F(Fr(h, 2))).replace('@S', F(Fr(-d, h))).replace('@T', co(Fr(-d, h), 'x', True) + co(Y, '')) + (r'$y$절편이 $@Y$이므로 $\overline{\mathrm{OP}}=@Y$이다.' if f == 0 else r'$y$절편은 $@Y$, $x$절편은 $@X$이므로 넓이는 $\dfrac12\times@X\times@Y=@V$이다.'), key='접는 선은 겹치는 두 점을 이은 선분의 수직이등분선이다.', app='$\\overline{\\mathrm{OP}}=\\overline{\\mathrm{DP}}$로 직각삼각형에서 구할 수도 있다.')


# ── 집합과 명제 ─────────────────────────────────────
@tpl(G, B2, '집합', 3, '대칭차집합에 대한 조건', sa=True, w=1.1)
def symdiff(g):
    f = g.randrange(3); st = lambda s: '\\{' + ', '.join(map(str, sorted(s))) + '\\}'
    if f == 0:
        U = list(range(1, 13)); A = set(g.sample(U, g.randint(4, 6))); D = set(g.sample(U, g.randint(3, 6))); B = A ^ D
        if not A & D or not D - A or len(B) < 2 or not A & B: raise Reject
        V = sum(B); a, d, b = st(A), st(D), st(B); x, y = st(A - D), st(D - A)
        return O(locals(), v=0, q=r'두 집합 $A, B$에 대하여 $A=@a$이고 $(A-B)\cup(B-A)=@d$일 때, 집합 $B$의 모든 원소의 합은?', val=V, lo=0, w=[(sum(D - A), '$B-A$의 원소만 더했다.', CA), (sum(A | D), '두 집합의 모든 원소를 더했다.', CC), (sum(D), '주어진 집합의 원소를 더했다.', DR), (sum(A - D), '$A\\cap B$의 원소만 더했다.', CA)], sol=r'$A$의 원소 중에서 $(A-B)\cup(B-A)$에 들어 있지 않은 것은 $A\cap B$의 원소이므로 $A\cap B=@x$이다. $(A-B)\cup(B-A)$의 원소 중에서 $A$에 없는 것은 $B-A$의 원소이므로 $B-A=@y$이다. 따라서 $B=@b$이고 합은 $@V$이다.', key='$A$의 원소마다 $B$에 들어 있는지를 하나씩 정한다.', app='벤다이어그램에 원소를 직접 적으면 빠르다.')
    a, b, c = g.randint(3, 15), g.randint(3, 15), g.randint(1, 9)
    if f == 1:
        p, q, r = a + c, b + c, a + b; V = c; ask = g.randrange(2); V = a + b + c if ask else c
        return O(locals(), v=1, q=r'두 집합 $A, B$에 대하여 $n(A)=@p,\; n(B)=@q$이고 $n((A-B)\cup(B-A))=@r$일 때, ' + (r'$n(A\cup B)$의 값은?' if ask else r'$n(A\cap B)$의 값은?'), val=V, lo=0, w=[(c if ask else a + b + c, '$n(A\\cap B)$의 값을 구했다.' if ask else '$n(A\\cup B)$의 값을 구했다.', DR), (2 * c, '교집합의 원소를 두 번 셌다.', CT_), (p + q if ask else p + q - r + r // 2, '교집합의 원소의 개수를 빼지 않았다.' if ask else FILL, MS), (r, '주어진 값을 그대로 답했다.', DR)], sol=r'$n(A\cap B)=k$라 하면 $n(A-B)=@p-k,\; n(B-A)=@q-k$이다. $(@p-k)+(@q-k)=@r$에서 $k=@c$이다.' + (r' $n(A\cup B)=@r+@c=@V$이다.' if ask else ''), key='$A-B$와 $B-A$는 겹치지 않으므로 원소의 개수를 더할 수 있다.', app='교집합의 원소의 개수를 문자로 놓는다.')
    n = g.randint(5, 7); k = g.randint(2, 3); A = set(g.sample(range(1, n + 1), k)); m = g.randint(1, n - k); j = g.randint(1, k); V = C_(k, j) * 2**(n - k); 
    a = st(A); t = g.randint(1, k); V = C_(k, t) * 2**(n - k); must(V == sum(1 for b in range(2**n) if sum(1 for x in A if b >> (x - 1) & 1) == t))
    return O(locals(), v=2, lv=4, q=r'전체집합 $U=\{x\mid x\text{는 }@n\text{ 이하의 자연수}\}$의 부분집합 $A=@a$에 대하여 $n(A\cap X)=@t$를 만족시키는 $U$의 부분집합 $X$의 개수는?', val=V, lo=1, w=[(2**(n - k), '$A$의 원소를 고르는 방법의 수를 곱하지 않았다.' if C_(k, t) > 1 else FILL, MS), (C_(k, t), '$A$의 원소가 아닌 수를 넣는 경우를 빠뜨렸다.', CA), (2**(n - t), '$A$의 원소 가운데 넣지 않는 것의 조건을 쓰지 않았다.', CC), (C_(k, t) * 2**n, '나머지 원소의 개수를 잘못 셌다.', CT_)], sol=r'$A$의 원소 $@k$개 중에서 $X$에 넣을 $@t$개를 고르는 경우는 $@c$가지이다. 나머지 $@m$개의 원소는 넣거나 넣지 않을 수 있으므로 $2^@m$가지이다. 따라서 $@c\times2^@m=@V$이다.'.replace('@c', str(C_(k, t))).replace('@m', str(n - k)), key='$A$의 원소와 그 밖의 원소를 나누어 생각한다.', app='조건에 나오지 않는 원소는 넣거나 넣지 않는 두 가지이다.')


@tpl(G, B2, '집합', 4, '원소를 옮겨 만든 집합의 합집합', sa=True, w=1.1)
def unionsum(g):
    f = g.randrange(2); n = g.choice([4, 5]); k = g.randint(2, 12); A = set(g.sample(range(1, 25), n)); B = {x + k for x in A} if f == 0 else {2 * x for x in A}; I = A & B
    if len(I) not in (1, 2): raise Reject
    SA, SI = sum(A), sum(I); SU = sum(A | B); st = '\\{' + ', '.join(map(str, sorted(I))) + '\\}'
    if f == 0:
        V = k; must(SU == 2 * SA + n * k - SI)
        return O(locals(), v=0, q=r'자연수를 원소로 갖는 집합 $A=\{@L\}$에 대하여 집합 $B=\{x+k\mid x\in A\}$라 하자. $A\cap B=@{st}$이고, 집합 $A$의 모든 원소의 합이 $@{SA}$, 집합 $A\cup B$의 모든 원소의 합이 $@{SU}$일 때, 상수 $k$의 값은?'.replace('@L', ', '.join(f'a_{i}' for i in range(1, n + 1))), val=V, lo=1, w=[(Fr(SU - 2 * SA, n), '교집합의 원소의 합을 빼지 않은 식으로 계산했다.', MS), (n * k, '$k$를 원소의 개수만큼 더한 값을 답했다.', DR), (Fr(SU - SA + SI, n), '집합 $B$의 원소의 합에서 $A$의 원소의 합을 빼지 않았다.', MS), (SU - 2 * SA + SI - SA if SU - 3 * SA + SI > 0 else k + 1, FILL, OM)], sol=r'집합 $B$의 모든 원소의 합은 $@{SA}+@n k$이다. 합집합의 원소의 합은 두 집합의 원소의 합에서 교집합의 원소의 합을 뺀 것이므로 $@{SU}=@{SA}+(@{SA}+@n k)-@{SI}$이다. $@n k=@M$에서 $k=@V$이다.'.replace('@M', str(n * k)), key='원소의 개수에 대한 식처럼 원소의 합도 교집합을 한 번 뺀다.', app='원소를 하나하나 구하지 않고 합만으로 푼다.')
    V = SA
    return O(locals(), v=1, q=r'자연수를 원소로 갖는 집합 $A=\{@L\}$에 대하여 집합 $B=\{2x\mid x\in A\}$라 하자. $A\cap B=@{st}$이고 집합 $A\cup B$의 모든 원소의 합이 $@{SU}$일 때, 집합 $A$의 모든 원소의 합은?'.replace('@L', ', '.join(f'a_{i}' for i in range(1, n + 1))), val=V, lo=1, w=[(Fr(SU, 3), '교집합의 원소의 합을 생각하지 않았다.', MS), (Fr(SU - SI, 3), '교집합의 원소의 합을 더하지 않고 뺐다.', SG), (2 * V, '집합 $B$의 모든 원소의 합을 답했다.', DR), (SU - SI, '합집합에서 교집합의 원소를 뺀 합을 답했다.', DR)], sol=r'집합 $A$의 모든 원소의 합을 $S$라 하면 집합 $B$의 모든 원소의 합은 $2S$이다. $@{SU}=S+2S-@{SI}$이므로 $3S=@M$이고 $S=@V$이다.'.replace('@M', str(3 * SA)), key='원소를 두 배 하면 원소의 합도 두 배가 된다.', app='합집합의 원소의 합에서는 교집합의 원소가 한 번만 들어간다.')


@tpl(G, B2, '집합', 4, '부등식의 해로 주어진 집합의 연산', sa=True, w=1.1)
def setineq(g):
    f = g.randrange(2); p, q = sorted(g.sample(range(-4, 6), 2)); s = q + g.randint(1, 5); X = P([1, -(p + q), p * q])
    if f == 0:
        a, b = -(p + s), p * s; V = a + b
        return O(locals(), v=0, q=r'실수 전체의 집합의 두 부분집합 $A=\{x\mid@X>0\},\; B=\{x\mid x^2+ax+b\le0\}$이 $A\cup B=\{x\mid x\text{는 실수}\},\; A\cap B=\{x\mid @q<x\le@s\}$를 만족시킬 때, 두 상수 $a,b$에 대하여 $a+b$의 값은?', val=V, lo=-99, w=[(-(q + s) + q * s, '집합 $B$의 왼쪽 끝을 $@q$로 보았다.', CC), (p + s + p * s, '근의 합의 부호를 바꾸지 않았다.', SG), (b - a - 2 * b if b else p + s, '근의 곱의 부호를 반대로 썼다.' if b else '두 근의 합을 답했다.', SG), (b, '$b$의 값만 답했다.', DR)], sol=r'$A=\{x\mid x<@p\text{ 또는 }x>@q\}$이다. 두 집합의 합집합이 실수 전체이므로 $B$는 $@p$부터 $@q$까지를 모두 포함하고, 교집합이 $@q<x\le@s$뿐이므로 $B=\{x\mid@p\le x\le@s\}$이다. $x^2+ax+b=(@A)(@B)$에서 $a=@a,\; b=@b$이므로 $a+b=@V$이다.'.replace('@A', lin(p) if p else 'x').replace('@B', lin(s) if s else 'x'), key='수직선에 두 집합을 그려 빈 곳과 겹치는 곳을 확인한다.', app='합집합의 조건은 빈틈이 없어야 함을, 교집합의 조건은 끝점을 알려 준다.')
    n = g.randint(2, 5); lo_, hi_ = p, q; k = g.randint(1, 4)
    if q - p < 3: raise Reject
    # A = [p,q], B: |x-a|<=k,  B⊂A
    r = Fr(q - p, 2)
    if k * 2 >= q - p: raise Reject
    c1, c2 = p + k, q - k; V = c2 - c1 + 1; Y = X
    return O(locals(), v=1, lv=3, q=r'두 집합 $A=\{x\mid@X\le0\},\; B=\{x\mid|x-a|\le@k\}$에 대하여 $A\cap B=B$가 성립하도록 하는 정수 $a$의 개수는?', val=V, lo=1, w=[(q - p + 1, '$a$가 집합 $A$의 원소이기만 하면 된다고 보았다.', MS), (V - 2 if V > 2 else V + 2 * k, '$a$의 양 끝의 값을 뺐다.' if V > 2 else '집합 $B$의 폭을 반대로 더했다.', BD), (V - 1, '양 끝 가운데 하나를 뺐다.', BD), (q - p + 2 * k + 1, '집합 $B$가 $A$와 겹치기만 하면 된다고 보았다.', CC)], sol=r'$A\cap B=B$이면 $B\subset A$이다. $A=\{x\mid@p\le x\le@q\}$, $B=\{x\mid a-@k\le x\le a+@k\}$이므로 $a-@k\ge@p,\; a+@k\le@q$이다. $@{c1}\le a\le@{c2}$이므로 정수 $a$는 $@V$개이다.', key='$A\\cap B=B$는 $B$가 $A$의 부분집합이라는 뜻이다.', app='수직선에서 $B$의 양 끝이 $A$ 안에 있어야 한다.')


@tpl(G, B2, '명제', 4, '절대부등식의 활용', sa=True, w=1.2)
def amgm2(g):
    f = g.randrange(3); a, b = g.choice([(1, 4), (1, 9), (4, 9), (2, 8), (3, 12), (1, 16), (9, 4), (4, 1), (9, 1), (2, 2), (3, 3), (4, 16), (2, 18), (5, 20)]); rt = isqrt(a * b); must(rt * rt == a * b)
    if f == 0:
        V = a + b + 2 * rt
        return O(locals(), v=0, q=r'두 양수 $x,y$에 대하여 $\left(x+\dfrac{@a}y\right)\left(y+\dfrac{@b}x\right)$의 최솟값은?', val=V, lo=1, w=[(4 * rt, '두 괄호에 각각 산술평균과 기하평균의 관계를 썼다.', CC), (a + b, '$xy+\\dfrac{@P}{xy}$의 최솟값을 더하지 않았다.'.replace('@P', str(a * b)), MS), (a + b + rt, '산술평균과 기하평균의 관계에서 $2$를 빠뜨렸다.', OM), (a + b + 2 * a * b, '제곱근을 구하지 않았다.', OM)], sol=r'전개하면 $xy+\dfrac{@P}{xy}+@S$이다. $xy+\dfrac{@P}{xy}\ge2\sqrt{@P}=@T$이고 등호는 $xy=@{rt}$일 때 성립하므로 최솟값은 $@S+@T=@V$이다.'.replace('@P', str(a * b)).replace('@S', str(a + b)).replace('@T', str(2 * rt)), key='전개해서 곱이 일정한 두 항을 찾는다.', app='괄호마다 따로 쓰면 등호가 동시에 성립하지 않는다.')
    if f == 1:
        s = g.choice([1, 2, 3, 4, 5, 6]); V = Fr(a + b + 2 * rt, s)
        return O(locals(), v=1, q=r'두 양수 $x,y$에 대하여 $x+y=@s$일 때, $\dfrac{@a}x+\dfrac{@b}y$의 최솟값은?', val=V, lo=0, w=[(Fr(4 * rt, s), '산술평균과 기하평균의 관계를 두 번 따로 썼다.', CC), (a + b + 2 * rt, '$@s$으로 나누지 않았다.' if s > 1 else '', MS), (Fr(2 * (a + b), s), '$x=y$일 때 최소라고 보았다.', CC), (Fr(a + b, s), '곱이 일정한 두 항의 최솟값을 더하지 않았다.', MS)][s == 1 and 2 or 0:] if s == 1 else [(Fr(4 * rt, s), '산술평균과 기하평균의 관계를 두 번 따로 썼다.', CC), (a + b + 2 * rt, '$@s$으로 나누지 않았다.', MS), (Fr(2 * (a + b), s), '$x=y$일 때 최소라고 보았다.', CC), (Fr(a + b, s), '곱이 일정한 두 항의 최솟값을 더하지 않았다.', MS)], sol=r'$(x+y)\left(\dfrac{@a}x+\dfrac{@b}y\right)=@S+\dfrac{@a y}x+\dfrac{@b x}y\ge@S+2\sqrt{@P}=@W$이다.'.replace('@a y', co(a, 'y', True)).replace('@b x', co(b, 'x', True)).replace('@P', str(a * b)).replace('@S', str(a + b)).replace('@W', str(a + b + 2 * rt)) + (r' $x+y=1$이므로 최솟값은 $@V$이다.' if s == 1 else r' $x+y=@s$로 나누면 최솟값은 $@V$이다.'), key='합이 일정한 식을 곱해 곱이 일정한 두 항을 만든다.', app='두 부등식의 등호가 동시에 성립하는지 확인한다.')
    p, q = g.randint(1, 6), g.randint(1, 6); V = 2 * p * q; P_ = f'({p},{q})'
    return O(locals(), v=2, q=r'점 $@{P_}$를 지나는 직선이 $x$축의 양의 부분, $y$축의 양의 부분과 만나는 점을 각각 $\mathrm{A, B}$라 할 때, 삼각형 $\mathrm{OAB}$의 넓이의 최솟값은? (단, $\mathrm O$는 원점이다.)', val=V, lo=1, w=[(4 * p * q, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (p * q, '산술평균과 기하평균의 관계에서 $2$를 빠뜨렸다.', OM), (Fr((p + q)**2, 2) if p != q else 3 * p * q, '기울기가 $-1$인 직선일 때의 넓이를 구했다.' if p != q else FILL, CC)], sol=r'$\mathrm A(a,0),\; \mathrm B(0,b)$라 하면 $\dfrac{@p}a+\dfrac{@q}b=1$이다. $1=\dfrac{@p}a+\dfrac{@q}b\ge2\sqrt{\dfrac{@M}{ab}}$에서 $ab\ge@N$이므로 넓이 $\dfrac12ab$의 최솟값은 $@V$이다.'.replace('@M', str(p * q)).replace('@N', str(4 * p * q)), key='절편으로 쓴 직선의 방정식에 산술평균과 기하평균의 관계를 쓴다.', app='합이 일정하면 곱의 범위가 정해진다.')


@tpl(G, B2, '명제', 3, '참과 거짓인 진술로 추론하기', sa=False, w=1.1)
def liar(g):
    f = g.randrange(2); n = g.choice([4, 4, 5]); N = 'ABCDE'[:n]; nm = lambda i: f'$\\mathrm {N[i]}$'
    ctx, act = g.choice([('화분을 깨뜨린', '화분을 깨뜨렸다'), ('칠판에 그림을 그린', '칠판에 그림을 그렸다'), ('창문을 열어 둔', '창문을 열어 두었다'), ('마지막 과자를 먹은', '마지막 과자를 먹었다')]); no = act[:-1].replace('뜨렸', '뜨리지 않았').replace('그렸', '그리지 않았').replace('두었', '두지 않았').replace('먹었', '먹지 않았') + '다'
    for _ in range(80):
        S_ = []
        for i in range(n):
            j = g.randrange(n); neg = g.random() < .55; S_.append((j, neg) if j != i or neg else ((i + 1) % n, neg))
        if len(set(S_)) < n or sum(s[1] for s in S_) in (0, n): continue
        tv = [[(j == c) != neg for j, neg in S_] for c in range(n)]; cnt = [sum(r) for r in tv]; want = 1 if f == 0 else n - 1; ok = [c for c in range(n) if cnt[c] == want]
        if len(ok) == 1: break
    else: raise Reject
    c = ok[0]; say = lambda i: (('나는 ' if S_[i][0] == i else f'{nm(S_[i][0])}{"가" if N[S_[i][0]] in "ABCDE" and N[S_[i][0]] not in "" else "이"} ') + (no if S_[i][1] else act) + '.'); fj = {'A': '가', 'B': '가', 'C': '가', 'D': '가', 'E': '가'}; who = ['진실', '거짓'][f]; box = [f'{nm(i)}: “{say(i)}”' for i in range(n)]
    ws = []
    for d in range(n):
        if d == c: continue
        ts = [N[i] for i in range(n) if tv[d][i]]; fs = [N[i] for i in range(n) if not tv[d][i]]; k = len(ts) if f == 0 else len(fs); L = ts if f == 0 else fs
        ws.append((nm(d), f'{nm(d)}가 그랬다면 {who}을 말한 사람이 ' + (f'$\\mathrm{{{", ".join(L)}}}$의 ${k}$명' if k else '한 명도 없게') + (' 된다.' if not k else '이 된다.'), CC))
    if n == 4: ws.append(('알 수 없다.', f'네 사람의 경우를 하나씩 확인하면 {who}을 말한 사람이 한 명인 경우는 하나뿐이다.', CC))
    tr = [N[i] for i in range(n) if tv[c][i] == (f == 0)][0]
    return O(locals(), v=f, lv=3 if n == 4 else 4, q='@n 명의 학생 $\\mathrm{@L}$ 중 한 명이 @{ctx} 사람이다. 학생들이 다음과 같이 말하였고, 이 중 한 명만 @{who}을 말하였다. @{ctx} 사람은?'.replace('@n', {4: '네', 5: '다섯'}[n]).replace('@L', ', '.join(N)), box=box, val=nm(c), w=ws, sol=f'{nm(c)}가 그랬다고 하면 {who}을 말한 사람은 $\\mathrm {tr}$ 한 명뿐이므로 조건에 맞는다. 다른 학생이 그랬다고 하면 {who}을 말한 사람이 한 명이 되지 않는다.', key='그런 사람을 한 명씩 가정하고 진술의 참과 거짓을 표로 정리한다.', app='서로 반대되는 두 진술이 있으면 그중 하나는 반드시 참이다.')


# ── 함수 ─────────────────────────────────────────
@tpl(G, B3, '함수', 4, '꺾은선으로 주어진 함수의 합성', sa=True, w=1.2)
def fngraph(g):
    f = g.randrange(3); n = 4
    for _ in range(50):
        ys = [g.randint(0, 4) for _ in range(5)]
        if any(a == b for a, b in zip(ys, ys[1:])) or sum((a - b) * (b - c) < 0 for a, b, c in zip(ys, ys[1:], ys[2:])) not in (1, 2, 3): continue
        break
    else: raise Reject
    h = lambda x: ys[min(3, int(x))] + (x - min(3, int(x))) * (ys[min(3, int(x)) + 1] - ys[min(3, int(x))]); inv = lambda y: sorted({Fr(i) + Fr(y - ys[i], ys[i + 1] - ys[i]) for i in range(4) if min(ys[i], ys[i + 1]) <= y <= max(ys[i], ys[i + 1])}); pl = Plot(-.35, 4.5, -.4, 4.5, 215, 190).cross()
    for i in range(5):
        pl.seg(i, 0, i, ys[i], 'gr') if ys[i] else None; pl.seg(0, ys[i], i, ys[i], 'gr') if i else None
    pl.poly([(i, ys[i]) for i in range(5)], 'c1')
    for i in range(1, 5): pl.text(i, 0, i, dy=14).text(0, i, i, dx=-9, dy=4)
    fig = pl.out('네 개의 선분으로 이어진 함수 y=f(x)의 그래프. 점 ' + ', '.join(f'({i},{y})' for i, y in enumerate(ys)) + '를 차례로 이은 꺾은선')
    if f == 0:
        a = g.choice([0, 1, 2, 3, 4]); b = ys[a]; V = ys[b]; c = ys[V]; V3 = c
        return O(locals(), v=0, lv=2, fig=fig, q=r'그림은 $0\le x\le4$에서 정의된 함수 $y=f(x)$의 그래프이다. $(f\circ f\circ f)(@a)$의 값은?', val=V3, lo=0, w=[(V, '$f$를 두 번만 합성했다.', MS), (b, '$f(@a)$의 값을 답했다.', DR), (3 * b, '함숫값을 세 배 했다.', CF), (b**3, '함숫값을 세제곱했다.', CF)], sol=r'그래프에서 $f(@a)=@b$이고 $f(@b)=@V$이며 $f(@V)=@c$이다. 따라서 구하는 값은 $@c$이다.', key='안쪽부터 차례로 함숫값을 읽는다.', app='앞에서 읽은 $y$의 값을 다음에는 $x$축에서 찾는다.')
    k = g.randint(0, 4); mid = inv(k); allx = sorted({x for m in mid if 0 <= m <= 4 for x in inv(m)})
    if not mid or not allx: raise Reject
    must(all(abs(h(float(h(float(x)))) - k) < 1e-9 for x in allx)); ms_ = ', '.join(F(m) for m in mid); per = [(m, inv(m)) for m in mid]; cn = '이고, '.join(f'$f(x)={F(m)}$의 실근은 ${len(r)}$개' for m, r in per)
    if any(m.denominator > 2 for m in mid): raise Reject
    if f == 1:
        V = len(allx)
        if V < 2: raise Reject
        return O(locals(), v=1, lv=4, fig=fig, q=r'그림은 $0\le x\le4$에서 정의된 함수 $y=f(x)$의 그래프이다. 방정식 $f(f(x))=@k$의 서로 다른 실근의 개수는?', val=V, lo=0, w=[(len(mid), '방정식 $f(x)=@k$의 실근의 개수를 답했다.', DR), (len(mid)**2, '실근의 개수를 제곱했다.', CF), (2 * len(mid), '실근의 개수를 두 배 했다.', CF), (V + 1, FILL, CT_)], sol=r'$f(t)=@k$를 만족시키는 $t$는 $@{ms_}$이다. ' + cn + r'이므로 모두 $@V$개이다.', key='$f(x)=t$로 놓고 $f(t)=@k$를 먼저 푼다.', app='$t$의 값마다 가로선을 그어 만나는 점을 센다.')
    V = sum(allx)
    if len(allx) < 2 or V.denominator > 6: raise Reject
    xs = ', '.join(F(x) for x in allx)
    return O(locals(), v=2, lv=5, fig=fig, q=r'그림은 $0\le x\le4$에서 정의된 함수 $y=f(x)$의 그래프이다. 방정식 $f(f(x))=@k$의 서로 다른 모든 실근의 합은?', val=V, lo=0, w=[(sum(mid), '방정식 $f(x)=@k$의 실근의 합을 답했다.', DR), (len(allx), '실근의 개수를 답했다.', DR), (max(allx), '가장 큰 실근만 답했다.', CA)], sol=r'$f(t)=@k$를 만족시키는 $t$는 $@{ms_}$이다. 이 값마다 $f(x)=t$를 풀면 $x$의 값은 $@{xs}$이다. 합은 $@V$이다.', key='$f(x)=t$로 놓고 $f(t)=@k$를 먼저 푼다.', app='선분마다 직선의 식을 써서 $x$의 값을 구한다.')


@tpl(G, B3, '함수', 3, '일대일대응이 될 조건', sa=True, w=1.2)
def bijec(g):
    f = g.randrange(3)
    if f == 0:
        a = g.randint(-4, 2); b = a + g.randint(2, 6); p = g.choice([1, 2, 3, -1, -2, -3]); q = g.randint(-5, 6); c, d = sorted((p * a + q, p * b + q)); V = p + q; sg = r'p>0' if p > 0 else r'p<0'; e1, e2 = (c, d) if p > 0 else (d, c); w1 = -p + (d + p * a)
        return O(locals(), v=0, q=r'두 집합 $X=\{x\mid@a\le x\le@b\},\; Y=\{y\mid@c\le y\le@d\}$에 대하여 $X$에서 $Y$로의 함수 $f(x)=px+q$가 일대일대응일 때, 두 상수 $p,q$에 대하여 $p+q$의 값은? (단, $@{sg}$이다.)', val=V, lo=-99, w=[(-p + (c + d - q), '기울기의 부호를 반대로 보았다.', SG), (p * q, '두 상수를 곱했다.', DR), (p - q, '$q$의 부호를 반대로 썼다.', SG), (q, '$q$의 값만 답했다.', DR)], sol=r'$@{sg}$이므로 $f(@a)=@{e1},\; f(@b)=@{e2}$이다. $@A=@{e1},\; @B=@{e2}$를 연립하면 $p=@p,\; q=@q$이므로 $p+q=@V$이다.'.replace('@A', (co(a, 'p', True) + '+q') if a else 'q').replace('@B', (co(b, 'p', True) + '+q') if b else 'q'), key='일대일대응이면 치역과 공역이 같다.', app='기울기의 부호에 따라 양 끝의 함숫값이 바뀐다.')
    if f == 1:
        r1 = g.randint(-6, 3); r2 = g.randint(2, 9)
        if r1 >= r2: raise Reject
        s = r1 + r2 + 1; m = Fr(s - 0, 2)  # x^2 - (s-1) x + ... : f(x)=x^2-(r1+r2-1)x + r1 r2, f(x)=x 의 근 r1,r2
        b = r1 + r2 - 1; X = P([1, -b, r1 * r2]); ax = Fr(b, 2)
        if not r1 < ax <= r2 or b == 0: raise Reject
        V = r2
        return O(locals(), v=1, lv=4, q=r'집합 $X=\{x\mid x\ge k\}$에 대하여 $X$에서 $X$로의 함수 $f(x)=@X$이 일대일대응일 때, 상수 $k$의 값은?', val=V, lo=-99, w=[(r1, '축의 왼쪽에 있는 근을 답했다.', CC), (ax, '축의 위치를 그대로 답했다.', CC), (r1 + r2, '두 근의 합을 답했다.', DR), (ev([1, -b, r1 * r2], ax), '함수의 최솟값을 답했다.', DR)], sol=r'일대일함수이려면 $k$는 축 $x=@{ax}$의 값 이상이어야 한다. 이때 $f(x)$는 증가하고 치역이 $\{y\mid y\ge k\}$이어야 하므로 $f(k)=k$이다. $@Y=0$에서 $k=@{r1}$ 또는 $k=@{r2}$이고, $k\ge@{ax}$이므로 $k=@{r2}$이다.'.replace('@Y', P([1, -(r1 + r2), r1 * r2], 'k')), key='이차함수는 축의 한쪽에서만 일대일함수가 된다.', app='치역과 공역이 같다는 조건에서 $f(k)=k$가 나온다.')
    n = g.choice([4, 5]); s = list(range(1, n + 1)); m = g.randint(2, n - 1); i, j = g.sample(s, 2); prm = [p for p in permutations(s)]; T_ = g.randint(3, 2 * n - 1); ok = [p for p in prm if p[i - 1] + p[j - 1] == T_]; V = len(ok)
    if V == 0 or V == len(prm): raise Reject
    prs = sorted({(p[i - 1], p[j - 1]) for p in ok}); pr = ', '.join(f'({a},{b})' for a, b in prs); X = '\\{' + ', '.join(map(str, s)) + '\\}'; rf = math.factorial(n - 2)
    return O(locals(), v=2, lv=4, q=r'집합 $X=@X$에 대하여 $X$에서 $X$로의 일대일대응 $f$ 중에서 $f(@i)+f(@j)=@{T_}$를 만족시키는 함수의 개수는?', val=V, lo=1, w=[(V // 2, '두 함숫값을 바꾸는 경우를 빠뜨렸다.', CA), (len(prs), '나머지 함숫값을 정하지 않았다.', MS), (len(prs) * n**(n - 2), '나머지 함숫값을 중복을 허락해 정했다.', CC), (len(prs) * rf + (rf if T_ % 2 == 0 and T_ // 2 <= n else 2 * rf), '두 함숫값이 같은 경우를 넣었다.' if T_ % 2 == 0 and T_ // 2 <= n else FILL, CC)], sol=r'두 함숫값은 서로 다르므로 $(f(@i),f(@j))$는 $@{pr}$의 $@l$가지이다. 나머지 $@m$개의 원소를 남은 수에 하나씩 대응시키는 경우는 $@m!=@{rf}$(가지)이므로 $@l\times@{rf}=@V$이다.'.replace('@l', str(len(prs))).replace('@m', str(n - 2)), key='조건이 있는 두 함숫값을 먼저 정한다.', app='일대일대응에서는 같은 함숫값이 두 번 나올 수 없다.')


@tpl(G, B3, '함수', 3, '합성함수의 식에서 함수 찾기', sa=True, w=1.2)
def piececomp(g):
    f = g.randrange(3); a, b = g.choice([2, 3, -1, -2, 4]), nz(g, -5, 6); G_ = P([a, b])
    if f == 0:
        p, q, r = g.choice([1, 1, 2]), g.randint(-4, 4), g.randint(-6, 7); t = nz(g, -4, 5); k = a * t + b; h = [p, q, r]; X = P(h); V = ev(h, t)
        if k == t or q == 0 and r == 0: raise Reject
        return O(locals(), v=0, q=r'두 함수 $f(x)=@X,\; g(x)=@{G_}$에 대하여 함수 $h(x)$가 모든 실수 $x$에 대하여 $(h\circ g)(x)=f(x)$를 만족시킬 때, $h(@k)$의 값은?', val=V, lo=-999, w=[(ev(h, k), '$f(@k)$의 값을 구했다.', CC), (ev(h, a * k + b), '$f(g(@k))$의 값을 구했다.', CC), (a * V + b, '$g(f(@t))$의 값을 구했다.', CC), (t, '$g(x)=@k$가 되는 $x$의 값을 답했다.', DR)], sol=r'$h(g(x))=f(x)$이다. $g(x)=@k$가 되는 $x$는 $@t$이므로 $h(@k)=h(g(@t))=f(@t)=@V$이다.', key='$g(x)$가 구하는 값이 되는 $x$를 먼저 찾는다.', app='$h(x)$의 식을 구하지 않아도 값을 알 수 있다.')
    c, d = g.choice([2, 3, -1, -2, 5]), nz(g, -5, 6); F_ = P([c, d])
    if f == 1:  # g∘h = f
        k = nz(g, -4, 6); V = Fr(c * k + d - b, a)
        if V.denominator > 1 or a == c: raise Reject
        return O(locals(), v=1, q=r'두 함수 $f(x)=@{F_},\; g(x)=@{G_}$에 대하여 함수 $h(x)$가 모든 실수 $x$에 대하여 $(g\circ h)(x)=f(x)$를 만족시킬 때, $h(@k)$의 값은?', val=V, lo=-99, w=[(c * Fr(k - b, a) + d, '$(h\\circ g)(x)=f(x)$로 보았다.', CC), (a * (c * k + d) + b, '$g(f(@k))$의 값을 구했다.', CC), (c * k + d, '$f(@k)$의 값을 답했다.', DR), (Fr(c * k + d + b, a), '옮긴 항의 부호를 바꾸지 않았다.', SG)], sol=r'$g(h(@k))=f(@k)=@W$이다. $h(@k)=t$라 하면 $@U=@W$이므로 $t=@V$이다.'.replace('@W', str(c * k + d)).replace('@U', P([a, b], 't')), key='$h(@k)$를 한 문자로 놓고 $g$의 식에 넣는다.', app='합성의 순서에 따라 푸는 방법이 달라진다.')
    # f∘g = g∘f
    q = g.randint(-5, 6); 
    if a == 1 or c == 1 or a == c: raise Reject
    # f(x)=ax+b, g(x)=cx+k: ak+b = cb+k → k(a-1)=b(c-1)
    k = Fr(b * (c - 1), a - 1); V = k
    if V.denominator > 1 or V == b: raise Reject
    return O(locals(), v=2, q=r'두 함수 $f(x)=@{G_},\; g(x)=@C$에 대하여 $f\circ g=g\circ f$가 성립할 때, 상수 $k$의 값은?'.replace('@C', co(c, 'x', True) + '+k'), val=V, lo=-99, w=[(b, '두 함수의 상수항이 같아야 한다고 보았다.', CC), (Fr(b * (a - 1), c - 1), '두 함수의 기울기를 바꾸어 썼다.', CC), (-V, '부호를 반대로 썼다.', SG), (Fr(b * c, a), '상수항을 옮기는 것을 빠뜨렸다.', MS)], sol=r'$f(g(x))=@A x@X@B$이고 $g(f(x))=@A x@Y+k$이다. 상수항을 비교하면 $@Z@B=@W+k$이므로 $k=@V$이다.'.replace('@A', co(a * c, '', True) if abs(a * c) == 1 else str(a * c)).replace('@X', co(a, 'k')).replace('@B', co(b, '')).replace('@Y', co(b * c, '')).replace('@Z', co(a, 'k', True)).replace('@W', str(b * c)), key='두 합성함수의 식을 구해 상수항을 비교한다.', app='일차함수끼리는 일차항의 계수가 늘 같으므로 상수항만 보면 된다.')


@tpl(G, B3, '유리함수', 3, '유리함수와 그 역함수', sa=True, w=1.2)
def ratinv(g):
    f = g.randrange(3); a, c = nz(g, -5, 6), nz(g, -5, 6); b = g.randint(-9, 9); fx = lambda a, b, c: r'\dfrac{%s}{%s}' % (P([a, b]), P([1, c]))
    if a * c - b == 0: raise Reject
    if f == 0:
        V = -a; Y = r'\dfrac{%s}{x+k}' % P([a, b])
        return O(locals(), v=0, q=need(a * a + b) and r'함수 $f(x)=@Y$의 역함수를 $f^{-1}(x)$라 할 때, $f=f^{-1}$가 성립하도록 하는 상수 $k$의 값은?', val=V, lo=-99, w=[(a, '점근선의 위치에서 부호를 놓쳤다.', SG), (b, '분자의 상수항을 답했다.', CC), (-b, '분자의 상수항과 부호가 반대인 수로 보았다.', CC), (Fr(1, a), '역함수를 역수로 보았다.', CC)], sol=r'$f(x)$의 그래프의 점근선은 $x=-k,\; y=@a$이다. $f=f^{-1}$이면 그래프가 직선 $y=x$에 대하여 대칭이므로 두 점근선의 교점 $(-k,@a)$가 직선 $y=x$ 위에 있다. $k=@V$이다.', key='역함수와 같으면 그래프가 직선 $y=x$에 대하여 대칭이다.', app='점근선의 교점이 직선 $y=x$ 위에 있는지 본다.')
    if f == 1:
        X = fx(a, b, c); V = -c + -b + -a  # f^{-1}(x) = (-c x + b)/(x - a)
        V = -c + b - a
        return O(locals(), v=1, q=r'함수 $f(x)=@X$의 역함수가 $f^{-1}(x)=\dfrac{px+q}{x+r}$일 때, 세 상수 $p,q,r$에 대하여 $p+q+r$의 값은?', val=V, lo=-99, w=[(a + b + c, '처음 함수의 상수를 그대로 더했다.', DR), (c + b + a if c + a else V + 2, FILL, OM), (-c - b - a, '$q$의 부호를 반대로 썼다.', SG), (-c + b + a, '$r$의 부호를 반대로 썼다.', SG)], sol=r'$y=@X$를 $x$에 대하여 풀면 $x=\dfrac{@N}{@D}$이다. $x$와 $y$를 바꾸면 $f^{-1}(x)=\dfrac{@M}{@E}$이므로 $p=@p,\; q=@b,\; r=@r$이고 합은 $@V$이다.'.replace('@N', P([-c, b], 'y')).replace('@D', P([1, -a], 'y')).replace('@M', P([-c, b])).replace('@E', P([1, -a])).replace('@p', str(-c)).replace('@r', str(-a)), key='$y=f(x)$를 $x$에 대하여 푼 뒤 두 문자를 바꾼다.', app='역함수에서는 두 점근선이 서로 바뀐다.')
    X = fx(a, b, c); k = g.randint(-6, 7); 
    if k == a: raise Reject
    V = Fr(b - c * k, k - a); 
    if V.denominator > 1 or k + c == 0: raise Reject
    must(Fr(a * V + b, V + c) == k)
    return O(locals(), v=2, lv=2, q=r'함수 $f(x)=@X$의 역함수를 $f^{-1}(x)$라 할 때, $f^{-1}(@k)$의 값은?', val=V, lo=-99, w=[(Fr(a * k + b, k + c), '$f(@k)$의 값을 구했다.', DR), (Fr(b + c * k, k - a), '옮긴 항의 부호를 바꾸지 않았다.', SG), (-V, '부호를 반대로 썼다.', SG), (Fr(k + c, a * k + b) if a * k + b else 0, '역함수의 값을 $f(@k)$의 역수로 보았다.', CC)], sol=r'$f^{-1}(@k)=t$라 하면 $f(t)=@k$이다. $\dfrac{@A}{@B}=@k$에서 $@A=@C$이므로 $t=@V$이다.'.replace('@A', P([a, b], 't')).replace('@B', P([1, c], 't')).replace('@C', P([k, k * c], 't') if k else '0'), key='역함수의 값은 $f(t)=@k$를 만족시키는 $t$이다.', app='역함수의 식을 구하지 않고 방정식으로 푼다.')


@tpl(G, B3, '유리함수', 4, '유리함수의 그래프 위의 점과 거리', sa=True, w=1.1)
def ratdist(g):
    f = g.randrange(2); k = g.choice([1, 2, 3, 4, 5, 6, 8, 9, 10, 12]); p, q = nz(g, -4, 5), nz(g, -5, 5); T_ = lambda v: R(int(v)); den = P([1, -p])
    if f == 0:
        V = 2 * k; X = r'\dfrac{%d}{%s}%s' % (k, den, co(q, ''))
        return O(locals(), v=0, tex=T_, q=r'함수 $y=@X$의 그래프의 두 점근선의 교점과 이 그래프 위의 점 사이의 거리의 최솟값은?', val=V, lo=0, w=[(k, '제곱의 합에서 $2$를 빠뜨렸다.', OM), (4 * V, '최솟값을 두 배 했다.', OM), (4 * k * k if k > 2 else 9 * k, '제곱근을 구하지 않았다.' if k > 2 else FILL, OM), (k * k + 1, '분모가 $1$일 때의 거리를 구했다.', CC)], sol=r'점근선의 교점은 $(@p,@q)$이다. 그래프 위의 점을 $\left(t@A,\; \dfrac{@k}t@B\right)$라 하면 거리의 제곱은 $t^2+\dfrac{@K}{t^2}\ge2\sqrt{@K}=@V$이다. 따라서 거리의 최솟값은 $@Z$이다.'.replace('@A', co(p, '')).replace('@B', co(q, '')).replace('@K', str(k * k)).replace('@Z', T_(V)), key='점근선의 교점을 원점으로 옮겨 생각한다.', app='산술평균과 기하평균의 관계로 제곱의 합의 최솟값을 구한다.')
    # 직선 y = -x + c 와 만나는 두 점 사이의 거리: y=k/x, 합 s, 곱 k → 거리² = 2(s²-4k)
    s = g.randint(3, 12); D = s * s - 4 * k
    if D <= 0: raise Reject
    V = 2 * D; X = r'\dfrac{%d}{x}' % k
    return O(locals(), v=1, lv=3, tex=T_, q=r'함수 $y=@X$의 그래프와 직선 $y=-x+@s$가 만나는 두 점을 $\mathrm{A, B}$라 할 때, 선분 $\mathrm{AB}$의 길이는?', val=V, lo=0, w=[(D, '$x$좌표의 차만 구했다.', DR), (2 * (s * s - 2 * k), '두 근의 차의 제곱을 잘못 계산했다.', OM), (2 * s * s, '두 근의 합만 썼다.', MS), (4 * D, '두 좌표의 차를 더했다.', CF)], sol=r'$\dfrac{@k}x=-x+@s$에서 $x^2-@s x+@k=0$이다. 두 근을 $\alpha,\beta$라 하면 $(\alpha-\beta)^2=@s^2-4\times@k=@D$이다. 직선의 기울기가 $-1$이므로 $\overline{\mathrm{AB}}=\sqrt2\,|\alpha-\beta|=@Z$이다.'.replace('@Z', T_(V)), key='두 점의 $x$좌표는 이차방정식의 두 근이다.', app='기울기가 $-1$이면 선분의 길이는 $x$좌표의 차의 $\\sqrt2$배이다.')


@tpl(G, B3, '유리함수', 3, '유리함수로 나타나는 실생활의 양', sa=True, w=1.1)
def ratmix(g):
    f = g.randrange(3)
    if f == 0:
        s = g.choice([10, 12, 20, 24, 30, 36, 40, 48, 60]); w = g.choice([100, 120, 150, 200, 240, 300, 400]); c1 = Fr(100 * s, w); c2 = g.choice([4, 5, 6, 8, 10, 12]); x = Fr(100 * s, c2) - w
        if c1.denominator > 1 or c1 <= c2 or x.denominator > 1 or c1 > 30: raise Reject
        V = x
        return O(locals(), v=0, q=r'농도가 $@{c1}\%$인 소금물 $@w$ g에 물 $x$ g을 더 넣은 소금물의 농도를 $y\%$라 하자. $y=@{c2}$일 때, $x$의 값은?', val=V, lo=1, w=[(x + w, '소금물 전체의 양을 답했다.', DR), (Fr(w * (c1 - c2), c1), '처음 소금물을 덜어 내는 것으로 계산했다.', CC), (s, '소금의 양을 답했다.', DR), (w * (c1 - c2), FILL, OM)], sol=r'소금의 양은 $@w\times\dfrac{@{c1}}{100}=@s$ (g)이므로 $y=\dfrac{@H}{x+@w}$이다. $\dfrac{@H}{x+@w}=@{c2}$에서 $x+@w=@T$이고 $x=@V$이다.'.replace('@H', str(100 * s)).replace('@T', F(x + w)), key='물을 넣어도 소금의 양은 변하지 않는다.', app='농도를 전체의 양에 대한 유리함수로 쓴다.')
    if f == 1:
        a, b = g.choice([(20, 30), (40, 60), (60, 30), (30, 60), (12, 6), (6, 3), (10, 15), (4, 12), (12, 4), (60, 90), (90, 45), (15, 30), (80, 48), (24, 40), (6, 12)]); y = Fr(2 * a * b, a + b); u, wh = ('km', '자동차로') if a >= 20 else ('km', '걷거나 자전거로'); 
        if y.denominator > 1: raise Reject
        V = b
        return O(locals(), v=1, q=r'두 지점 사이를 갈 때는 시속 $@a$ km, 올 때는 시속 $x$ km의 일정한 빠르기로 왕복하였다. 왕복하는 동안의 평균 빠르기를 시속 $y$ km라 하면 $y=\dfrac{@m x}{x+@a}$이다. $y=@y$일 때, $x$의 값은?'.replace('@m', str(2 * a)), val=V, lo=1, w=[(2 * y - a if 2 * y > a else a + y, '평균 빠르기를 두 빠르기의 평균으로 보았다.' if 2 * y > a else '두 빠르기를 더했다.', CC), (Fr(a * y, 2 * a + y), '이항할 때 부호를 바꾸지 않았다.', SG), (y, '평균 빠르기를 그대로 답했다.', DR), (a, '갈 때의 빠르기를 답했다.', DR)], sol=r'$\dfrac{@m x}{x+@a}=@y$에서 $@m x=@y x+@n$이다. $@d x=@n$이므로 $x=@V$이다.'.replace('@m', str(2 * a)).replace('@n', str(a * int(y))).replace('@d', str(2 * a - int(y))), key='분모를 곱해 일차방정식으로 고친다.', app='평균 빠르기는 두 빠르기의 평균과 다르다.')
    fx = g.choice([100000, 200000, 300000, 500000, 600000]); u = g.choice([1000, 2000, 3000, 4000, 5000]); n = g.choice([50, 100, 150, 200, 250, 300, 400, 500]); y = Fr(fx, n) + u; it = g.choice(['달력', '수첩', '에코백', '머그잔', '배지'])
    if y.denominator > 1: raise Reject
    V = n; y = int(y)
    return O(locals(), v=2, lv=2, q=r'어느 동아리가 @{it}을 만드는 데 처음에 드는 돈은 $@F$원이고, 한 개를 만들 때마다 $@u$원이 더 든다. $x$개를 만들 때 한 개에 드는 돈의 평균을 $y$원이라 하면 $y=\dfrac{@F}x+@u$이다. $y=@y$일 때, $x$의 값은?'.replace('@F', str(fx)).replace('@{it}을', it + ('을' if it[-1] in '력첩백잔' else '를')), val=V, lo=1, w=[(Fr(fx, y), '한 개마다 드는 돈을 빼지 않았다.', MS), (Fr(fx, u), '처음에 드는 돈을 한 개마다 드는 돈으로 나누었다.', CC), (Fr(fx, y + u), '한 개마다 드는 돈을 더했다.', SG), (2 * n, FILL, OM)], sol=r'$\dfrac{@F}x+@u=@y$에서 $\dfrac{@F}x=@d$이므로 $x=@V$이다.'.replace('@F', str(fx)).replace('@d', str(y - u)), key='처음에 드는 돈이 개수에 따라 나누어진다.', app='점근선 $y=@u$는 많이 만들수록 가까워지는 값이다.')


@tpl(G, B3, '무리함수', 4, '무리함수의 그래프와 도형의 넓이', sa=True, w=1.1)
def irrarea(g):
    f = g.randrange(3)
    if f == 0:
        a, h = g.randint(2, 9), g.randint(1, 5); V = a * h; k = g.choice([1, 1, 2, 3]); X1, X2 = r'\sqrt{%s}' % co(k, 'x', True), r'\sqrt{%s}' % (f'{k}(x-{a})' if k > 1 else f'x-{a}'); xm = h * h / k + a; pl = Plot(-.08 * xm, xm * 1.18, -.25 * h, h * 1.4, 255, 165).cross(); pl.curve(lambda x: math.sqrt(max(k * x, 0)), 0, xm * 1.12).curve(lambda x: math.sqrt(max(k * (x - a), 0)), a, xm * 1.12).seg(0, h, xm * 1.14, h).text(a, 0, a, dy=14).text(0, h, h, dx=-9, dy=4); fig = pl.out('무리함수의 그래프와 이를 x축의 방향으로 평행이동한 그래프, x축과 직선으로 둘러싸인 부분')
        return O(locals(), v=0, lv=3, fig=fig, q=r'그림과 같이 두 함수 $y=@{X1},\; y=@{X2}$의 그래프와 $x$축 및 직선 $y=@h$로 둘러싸인 부분의 넓이는?', val=V, lo=1, w=[(Fr(V, 2), '삼각형으로 보고 넓이를 구했다.', CC), (a * h * h, '세로의 길이를 $@h^2$으로 보았다.', OM), (a + h, '두 길이를 더했다.', CF), (2 * (a + h), '둘레의 길이를 구했다.', DR)], sol=r'한 그래프를 $x$축의 방향으로 $@a$만큼 평행이동하면 다른 그래프와 겹친다. 둘러싸인 부분의 한쪽을 잘라 옮기면 가로의 길이가 $@a$, 세로의 길이가 $@h$인 직사각형이 되므로 넓이는 $@V$이다.', key='평행이동해서 겹치는 두 곡선 사이의 넓이는 직사각형의 넓이로 바꾼다.', app='가로로 잰 폭이 어느 높이에서나 같다.')
    if f == 1:
        p, q = sorted(g.sample(range(0, 7), 2)); V = Fr((q - p)**3, 8)
        if q - p < 2: raise Reject
        A, B = pt('A', p * p, p), pt('B', q * q, q); t = Fr(p + q, 2)
        return O(locals(), v=1, lv=5, q=r'함수 $y=\sqrt x$의 그래프 위의 두 점 $@A,\; @B$가 있다. 점 $\mathrm P$가 이 그래프 위에서 점 $\mathrm A$와 점 $\mathrm B$ 사이를 움직일 때, 삼각형 $\mathrm{PAB}$의 넓이의 최댓값은?', val=V, lo=0, w=[(2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM), (Fr((q - p)**2, 4), '최대일 때의 가로 방향의 거리를 답했다.', DR), (Fr((q - p)**3, 6), '그래프와 직선으로 둘러싸인 부분의 넓이로 보았다.', CF)], sol=r'$\mathrm P(t^2,t)$라 하자. 직선 $\mathrm{AB}$ 위에서 $y=t$인 점의 $x$좌표는 $@L$이므로 가로 방향의 거리는 $@W=-(t@D)^2+@h$이다. $t=@t$일 때 최댓값은 $@h$이고, 넓이는 $\dfrac12\times@h\times(@q-@p)=@V$이다.'.replace('@L', P([p + q, -p * q], 't')).replace('@W', P([-1, p + q, -p * q], 't')).replace('@D', co(-t, '')).replace('@h', F(Fr((q - p)**2, 4))), key='가로 방향의 거리와 두 점의 $y$좌표의 차로 넓이를 구한다.', app='무리함수의 그래프 위의 점은 $(t^2,t)$로 놓으면 편하다.')
    # 정사각형: y=√(ax) 위의 점, x축에 변 — (t, √(at)), 한 변 s: s = √(a t) , 정사각형이 [t, t+s]? 단순: 점 A(k,0)에서 수직, B(k,√(ak)) → 정사각형 ABCD의 D가 다시 곡선 위
    s = g.randint(2, 6); a = g.choice([1, 2, 3, 4]); 
    x1 = Fr(s * s, a)
    if x1.denominator > 1: raise Reject
    x1 = int(x1); k = x1 + s; V = s * s; y2 = a * k; X = r'\sqrt{%s}' % co(a, 'x', True)
    return O(locals(), v=2, q=r'함수 $y=@X$의 그래프 위의 점 $\mathrm A$에서 $x$축에 내린 수선의 발을 $\mathrm B$라 하고, 선분 $\mathrm{AB}$를 한 변으로 하는 정사각형 $\mathrm{ABCD}$를 직선 $\mathrm{AB}$의 오른쪽에 그린다. 점 $\mathrm C$의 $x$좌표가 $@k$일 때, 정사각형 $\mathrm{ABCD}$의 넓이는? (단, 점 $\mathrm C$는 $x$축 위의 점이다.)', val=V, lo=1, w=[(s, '한 변의 길이를 답했다.', DR), (x1, '점 $\\mathrm A$의 $x$좌표를 답했다.' if x1 != V else FILL, DR), (y2, '점 $\\mathrm C$의 $x$좌표에서의 함숫값의 제곱을 구했다.', CC), (4 * s, '둘레의 길이를 구했다.', DR)], sol=r'정사각형의 한 변의 길이를 $s$라 하면 점 $\mathrm A$의 $y$좌표가 $s$이므로 $s=@X$에서 $x=@U$이다. 점 $\mathrm C$의 $x$좌표는 $@U+s=@k$이므로 $@Q=0$이고 $s>0$이므로 $s=@s$이다. 넓이는 $@V$이다.'.replace('@U', r'\dfrac{s^2}{%d}' % a if a > 1 else 's^2').replace('@Q', P([1, a, -a * k], 's')), key='한 변의 길이를 문자로 놓고 점의 좌표를 나타낸다.', app='그래프 위의 점이라는 조건과 정사각형의 조건을 각각 식으로 쓴다.')


@tpl(G, B3, '무리함수', 4, '무리함수의 그래프와 직선 사이의 거리', sa=True, w=1.1)
def irrdist(g):
    f = g.randrange(2)
    m, q = g.choice([(2, 5), (1, 2), (3, 10)]); # 직선 x - m y + c = 0,  점 (t²,t): t² - m t + c
    if f == 0:
        gap = q * g.choice([1, 2]) if m % 2 == 0 else Fr(q * g.choice([1, 3]), 2) if q % 4 != 0 else q
        c = Fr(m * m, 4) + gap
        if c.denominator > 1: raise Reject
        V = Fr(gap * gap) / q; t = Fr(m, 2)
        T_ = lambda v: R(Fr(v).numerator * Fr(v).denominator, Fr(1, Fr(v).denominator))
        if (4 * V).denominator > 1: raise Reject
        L = f'x-{m if m > 1 else ""}y+{F(c)}=0'
        return O(locals(), v=0, tex=T_, q=r'함수 $y=\sqrt x$의 그래프 위의 점과 직선 $@L$ 사이의 거리의 최솟값은?', val=V, lo=0, w=[(gap * gap, '$\\sqrt{@q}$으로 나누지 않았다.', MS), (Fr(c * c) / q, '원점과 직선 사이의 거리를 구했다.', CC), (4 * V, '완전제곱식으로 고칠 때 상수를 잘못 옮겼다.', OM)], sol=r'그래프 위의 점을 $(t^2,t)\;(t\ge0)$라 하면 거리는 $\dfrac{|t^2-@M t+@c|}{\sqrt{@q}}=\dfrac{(t-@t)^2+@G}{\sqrt{@q}}$이다. $t=@t$일 때 최소이고 최솟값은 $@S$이다.'.replace('-@M t', co(-m, 't')).replace('@G', F(Fr(gap))).replace('@S', T_(V)), key='그래프 위의 점을 $(t^2,t)$로 놓으면 거리가 이차식으로 나타난다.', app='$t\\ge0$의 범위 안에서 최소인지 확인한다.')
    a = g.choice([2, 4, 6, 8]); b = g.randint(1, 6); k0 = Fr(a, 4) + b; X = r'\sqrt{%s}' % P([a, a * b]) if False else r'\sqrt{%dx}' % a; k = Fr(a, 4); d2 = k * k / 2
    # y=√(ax)와 y=x+k 접할 때 k=a/4; 직선 y=x+c 와의 최소거리 (c-k)/√2
    c = k + 2 * g.randint(1, 4)
    if c.denominator > 1: raise Reject
    V = (c - k)**2 / 2; T_ = lambda v: R(int(v)); V = Fr(V)
    return O(locals(), v=1, tex=T_, q=r'함수 $y=@X$의 그래프 위의 점과 직선 $y=x+@c$ 사이의 거리의 최솟값은?', val=V, lo=0, w=[((c - k)**2, '$\\sqrt2$로 나누지 않았다.', MS), (Fr(c * c, 2) if c % 2 == 0 else 4 * V, '원점과 직선 사이의 거리를 구했다.' if c % 2 == 0 else FILL, CC), (4 * (c - k)**2, FILL, OM)], sol=r'기울기가 $1$인 접선을 $y=x+k$라 하면 $@a x=(x+k)^2$에서 $x^2+(2k-@a)x+k^2=0$이 중근을 가지므로 $k=@k$이다. 거리의 최솟값은 두 평행한 직선 $y=x+@k,\; y=x+@c$ 사이의 거리인 $\dfrac{@c-@k}{\sqrt2}=@S$이다.'.replace('@S', T_(V)), key='직선과 평행한 접선을 찾는다.', app='접하는 점에서 직선까지의 거리가 가장 짧다.')
