"""확률과 통계 넓힌 틀 — 경우의 수, 확률, 통계 (전수 계산으로 검산)"""
import math
from itertools import product, permutations, combinations, combinations_with_replacement as cwr
from collections import Counter
from mathlib import *
from core import J
A1, A2, A3 = '경우의 수', '확률', '통계'
PM, HC, PB, CP, DS, NM, ES = '여러 가지 순열', '중복조합과 이항정리', '확률의 뜻과 활용', '조건부확률', '확률분포', '정규분포', '통계적 추정'
G2, G3 = '23', '3'
DP, CN, DR, CF, CA, MS, SG, ZE = '중복 처리', '조건 누락', '발문 오독', '개념 혼동', '경우 누락', '항 누락', '부호', '표준화 실수'


def Hr(n, r): return 0 if r < 0 or n < 1 else comb(n + r - 1, r)
def cC(n, r): return f'{{}}_{{{n}}}\\mathrm{{C}}_{{{r}}}'
def cH(n, r): return f'{{}}_{{{n}}}\\mathrm{{H}}_{{{r}}}'
def Pr(s): return f'\\mathrm{{P}}({s})'


Z = {'0.5': '0.1915', '1.0': '0.3413', '1.5': '0.4332', '2.0': '0.4772', '2.5': '0.4938'}
ZT = table(['$z$', '$\\mathrm{P}(0\\le Z\\le z)$'], [[k, v] for k, v in Z.items()], '표준정규분포표')
d4 = lambda v: f'{float(v):.4f}'
dg = lambda v: f'{float(v):g}'
PQ = dict(lo=Fr(1, 9999), hi=Fr(9999, 10000))
def sqp(v): return F(v) + '^2' if Fr(v).denominator == 1 and v >= 0 else f'\\left({F(v)}\\right)^2'
def seq_(n, sep=','): return sep.join(map(str, range(1, n + 1))) if n < 5 else f'1{sep}2{sep}\\cdots{sep}{n}'


def pq(g, r):
    """넷에 하나는 'q/p일 때 p+q' 꼴의 자연수 답으로 바꾼다(단답형으로도 낼 수 있게)"""
    if g.random() > .27 or not r['q'].endswith('확률은?') or not isinstance(r['val'], Fr) or r['val'].denominator < 3: return r
    f = lambda v: v.numerator + v.denominator; v = r['val']
    r.update(q=r['q'][:-1] + ' $\\dfrac{q}{p}$이다. $p+q$의 값은? (단, $p$와 $q$는 서로소인 자연수이다.)', val=f(v), sol=r['sol'] + f' 따라서 $p+q={v.denominator}+{v.numerator}={f(v)}$이다.',
             wrong=[(f(Fr(w[0])), *w[1:]) for w in r['wrong'] if isinstance(w[0], (int, Fr)) and 0 < w[0] <= 1], lo=2)
    r.pop('hi', 0); return r


def zpool(val, w):
    """표준정규분포표에서 나올 수 있는 다른 값으로 오답을 채운다"""
    z = [Fr(x) for x in Z.values()]; pool = [*z[1:4], *(Fr(1, 2) - x for x in z[:4]), *(Fr(1, 2) + x for x in z[:4]), *(2 * x for x in z[:4]), *(a + b for a, b in combinations(z[:4], 2)), *(b - a for a, b in combinations(z[:4], 2))]
    pool = sorted({p for p in pool if p != val and 0 < p < 1}, key=lambda p: (abs(p - val), p)); return list(w) + [(p, FILL, ZE) for p in pool[1:9:2]]


# ── 여러 가지 순열 ─────────────────────────────────────────
@tpl(G2, A1, PM, 3, '중복을 허락한 문자열', sa=True, w=1.2)
def strcount(g):
    m = g.choice([3, 3, 4]); n = g.randint(4, 6 if m == 3 else 5); f = g.randrange(4); X = ', '.join('abcd'[:m]); N, B = m**n, m - 1; L = list(product('abcd'[:m], repeat=n)); k = g.randint(1, 2); r = n - k; n1 = n - 1
    adj = lambda s, h: any(h(s[i], s[i + 1]) for i in range(n - 1))
    if f == 0:
        V = comb(n, k) * B**r; ok = lambda s: s.count('a') == k; c = f'문자 $a$가 정확히 {k}번 나오는'; U = cC(n, k)
        w = [(comb(n, k), '남은 자리에 다른 문자를 놓는 경우를 곱하지 않았다.', MS), (B**r, '$a$를 놓을 자리를 고르지 않았다.', MS), (comb(n, k) * m**r, '남은 자리에도 $a$를 놓을 수 있다고 보았다.', DP), (N, '조건을 쓰지 않은 전체의 개수이다.', CN)]
        s = r'$a$를 놓을 자리를 고르는 경우의 수는 $@U=' + str(comb(n, k)) + r'$이고, 남은 @r개의 자리에는 $a$가 아닌 @B개의 문자를 놓는다. $' + str(comb(n, k)) + r'\times@B^@r=@V$이다.'
    elif f == 1:
        V = m * B**n1; ok = lambda s: not adj(s, lambda a, b: a == b); c = '이웃한 두 문자가 모두 서로 다른'
        w = [(N, '조건을 쓰지 않은 전체의 개수이다.', CN), (N - V, '이웃한 두 문자가 같은 곳이 있는 경우의 수를 답했다.', DR), (B**n, '첫 자리에도 놓을 수 있는 문자가 하나 적다고 보았다.', CN), (m * n1 * B, '자리마다 곱해야 하는데 자리의 수를 곱했다.', '곱의 법칙')]
        s = r'첫 자리는 @m가지이고, 그다음 자리부터는 바로 앞의 문자를 뺀 @B가지이다. $@m\times@B^@{n1}=@V$이다.'
    elif f == 2:
        T = [comb(n - j + 1, j) * B**(n - j) for j in range(n) if n - j + 1 >= j]; V = sum(T); ok = lambda s: not adj(s, lambda a, b: a == b == 'a'); c = '문자 $a$끼리는 서로 이웃하지 않는'; U = '+'.join(map(str, T)); q0 = T[0]
        w = [(N, '조건을 쓰지 않은 전체의 개수이다.', CN), (N - V, '$a$끼리 이웃하는 곳이 있는 경우의 수를 답했다.', DR), (V - T[0], '$a$가 하나도 없는 문자열을 빠뜨렸다.', CA), (T[0] + T[1], '$a$가 두 번 이상 나오는 경우를 빠뜨렸다.', CA)]
        s = r'$a$가 $k$번 나오면 나머지 문자를 먼저 놓고 그 사이와 양 끝에 $a$를 넣는다. $k=0,1,2,\cdots$인 경우를 더하면 $@U=@V$이다.'
    else:
        E = B**n; D = (m - 2)**n; V = N - 2 * E + D; ok = lambda s: 'a' in s and 'b' in s; c = '문자 $a$와 문자 $b$가 모두 적어도 한 번 나오는'
        w = [(N - 2 * E, '$a$와 $b$가 모두 없는 경우를 두 번 빼고 다시 더하지 않았다.', DP), (N - E, '$a$에 관한 조건만 썼다.', CN), (perm(n, 2) * m**(n - 2), '$a$와 $b$의 자리를 먼저 정하고 나머지를 채워 같은 문자열을 여러 번 세었다.', DP)]
        s = r'전체 $@m^@n=@N$에서 $a$가 없는 @E가지와 $b$가 없는 @E가지를 빼고, 둘 다 없는 @D가지를 다시 더한다. $@N-2\times@E+@D=@V$이다.'
    must(sum(map(ok, L)) == V); ex = g.choice(['문자열', '문자열', '암호'])
    return O(locals(), w=w, v=f, lv=[2, 3, 4, 4][f], q=r'문자 $@X$ 중에서 중복을 허락하여 @n개를 택해 일렬로 나열하여 만들 수 있는 문자열 중에서 ' + c + r' 것의 개수는?', val=V, sol=s, key='중복을 허락하면 자리마다 놓을 수 있는 가짓수를 곱한다.', app='조건이 걸린 문자의 자리부터 정하고, ‘적어도’가 보이면 전체에서 뺀다.')


@tpl(G2, A1, PM, 3, '순서가 정해진 카드 나열', sa=True)
def fixorder(g):
    n = g.randint(5, 7); f = g.randrange(4); o, e = (n + 1) // 2, n // 2; N = factorial(n); Fo, Fe = factorial(o), factorial(e); X = ', '.join(map(str, range(1, n + 1)))
    od = lambda p: [x for x in p if x % 2]; ev_ = lambda p: [x for x in p if x % 2 == 0]; inc = lambda s: s == sorted(s); at = lambda p, x: p.index(x)
    c, V, ok, w, s = [
        ('홀수가 적힌 카드는 왼쪽부터 작은 수의 순서대로 놓이도록', N // Fo, lambda p: inc(od(p)), [(N, '홀수의 순서에 관한 조건을 쓰지 않았다.', CN), (Fe, '홀수가 놓일 자리까지 정해져 있다고 보았다.', CN), (N // (Fo * Fe), '짝수의 순서까지 정해져 있다고 보았다.', CN), (Fo * Fe, '홀수와 짝수를 따로 나열하고 섞이는 경우를 세지 않았다.', CA)], r'홀수 @o개는 순서가 하나로 정해지므로 같은 것으로 보고 나열한다. $\dfrac{@n!}{@o!}=@V$이다.'),
        ('홀수가 적힌 카드는 홀수끼리, 짝수가 적힌 카드는 짝수끼리 왼쪽부터 작은 수의 순서대로 놓이도록', N // (Fo * Fe), lambda p: inc(od(p)) and inc(ev_(p)), [(N // Fo, '짝수의 순서에 관한 조건을 쓰지 않았다.', CN), (N // Fe, '홀수의 순서에 관한 조건을 쓰지 않았다.', CN), (2, '홀수를 모두 놓은 뒤 짝수를 놓는 두 가지만 세었다.', CA), (Fo * Fe, '나누어야 하는 값을 답했다.', DR)], r'홀수끼리, 짝수끼리는 각각 순서가 정해지므로 같은 것으로 본다. $\dfrac{@n!}{@o!\,@e!}=@V$이다.'),
        ('1이 적힌 카드는 2가 적힌 카드보다 왼쪽에, 3이 적힌 카드는 4가 적힌 카드보다 왼쪽에 놓이도록', N // 4, lambda p: at(p, 1) < at(p, 2) and at(p, 3) < at(p, 4), [(N // 2, '두 조건 중 하나만 썼다.', CN), (N // 24, '네 장의 순서가 모두 정해져 있다고 보았다.', CF), (N // 6, '세 장의 순서가 정해진 경우의 식을 썼다.', CF), (N, '조건을 쓰지 않았다.', CN)], r'1과 2의 순서, 3과 4의 순서가 각각 정해지므로 두 쌍을 각각 같은 것으로 본다. $\dfrac{@n!}{2!\,2!}=@V$이다.'),
        ('1이 적힌 카드가 2가 적힌 카드와 3이 적힌 카드보다 모두 왼쪽에 놓이도록', N // 3, lambda p: at(p, 1) < at(p, 2) and at(p, 1) < at(p, 3), [(N // 6, '2와 3의 순서까지 정해져 있다고 보았다.', CN), (N // 4, '두 조건을 따로 보고 2로 두 번 나누었다.', CF), (N // 2, '두 조건 중 하나만 썼다.', CN), (N, '조건을 쓰지 않았다.', CN)], r'1, 2, 3이 놓일 세 자리 가운데 맨 왼쪽이 1이고 나머지 두 자리에 2, 3을 놓는 경우는 2가지이다. $\dfrac{@n!}{3!}\times2=@V$이다.')][f]
    must(sum(map(ok, permutations(range(1, n + 1)))) == V)
    return O(locals(), w=w, v=f, lv=[3, 3, 3, 4][f], q=r'숫자 $@X$가 하나씩 적힌 @n장의 카드를 모두 한 번씩 사용하여 일렬로 나열할 때, ' + c + ' 나열하는 경우의 수는?', val=V, sol=s, key='순서가 정해진 것들은 같은 것으로 보고 나열한다.', app='순서가 정해진 카드가 $k$장이면 전체를 $k!$로 나눈다.')


@tpl(G2, A1, PM, 3, '같은 숫자가 있는 자연수', sa=True)
def digitmulti(g):
    D = g.choice([(0, 1, 1, 2, 2), (0, 1, 1, 1, 2), (0, 1, 2, 2, 3), (0, 0, 1, 2, 3), (0, 1, 1, 2, 3), (0, 1, 2, 2, 2), (0, 2, 2, 3, 3), (0, 1, 1, 2, 2, 3), (0, 1, 1, 2, 2, 2), (0, 0, 1, 1, 2, 2), (0, 1, 2, 3, 3, 3), (0, 1, 1, 1, 2, 2), (0, 2, 2, 3, 3, 3)]); n = len(D); L = set(permutations(D)); f = g.randrange(3); X = ', '.join(map(str, D)); nm = {5: '다섯', 6: '여섯'}[n]
    NZ = [p for p in L if p[0]]; al, z = len(L), len(L) - len(NZ); cn = Counter(D); den = r'\,'.join(f'{c}!' for c in cn.values() if c > 1)
    c, ok = [('', lambda p: 1), (' 중에서 짝수', lambda p: p[-1] % 2 == 0), (' 중에서 홀수', lambda p: p[-1] % 2)][f]; V = sum(1 for p in NZ if ok(p)); A = sum(1 for p in L if ok(p))
    if V == 0: raise Reject
    if f == 0: w = [(al, '맨 앞자리에 0이 오는 경우를 빼지 않았다.', CN), (z, '맨 앞자리에 0이 오는 경우의 수를 답했다.', DR), ((n - 1) * factorial(n - 1), '같은 숫자를 서로 구별해서 세었다.', DP)]; s = r'전체 나열은 $\dfrac{@n!}{@{den}}=@{al}$가지이고, 맨 앞자리가 0인 것이 @z가지이다. $@{al}-@z=@V$이다.'
    else:
        P_ = [(d, sum(1 for p in NZ if p[-1] == d)) for d in sorted(cn) if d % 2 == f - 1]; s = ', '.join(f'일의 자리가 ${d}$이면 {k}가지' for d, k in P_) + '이다. ' + (f'더하면 $' + '+'.join(str(k) for _, k in P_) + '=@V$이다.' if len(P_) > 1 else '따라서 $@V$이다.')
        w = [(A, '맨 앞자리에 0이 오는 경우를 빼지 않았다.', CN), (len(NZ) - V, ('홀수' if f == 1 else '짝수') + '의 개수를 답했다.', DR), (len(NZ), '일의 자리에 관한 조건을 쓰지 않았다.', CN)] + ([(P_[0][1], '일의 자리가 $0$인 경우만 세었다.', CA)] if f == 1 else [])
    return O(locals(), w=w, v=f, lv=[3, 4, 4][f], q=r'@n개의 숫자 $@X$를 모두 한 번씩 사용하여 만들 수 있는 ' + nm + ' 자리의 자연수' + c + '의 개수는?', val=V, sol=s, key='맨 앞자리에는 0이 올 수 없고, 같은 숫자는 구별하지 않는다.', app='짝수·홀수 조건은 일의 자리부터, 자연수 조건은 맨 앞자리부터 정한다.')


# ── 중복조합과 이항정리 ─────────────────────────────────────
@tpl(G3, A1, HC, 4, '곱이 일정한 자연수의 순서쌍', sa=True)
def factorpair(g):
    a, b = g.choice([(2, 3), (2, 3), (2, 5), (3, 5)]); p, q = g.randint(2, 5 if a == 2 else 3), g.randint(1, 3); r = g.choice([3, 3, 4]); f = g.choice([0, 0, 1]); N = a**p * b**q; v4 = ['x', 'y', 'z', 'w'][:r]; X = ', '.join(v4); Y = ''.join(v4); r1 = r - 1
    if f and p < r: raise Reject
    k = p - r if f else p; u, t = Hr(r, k), Hr(r, q); V = u * t; h1, h2 = cH(r, k), cH(r, q)
    dv_ = [d for d in range(1, N + 1) if N % d == 0]; cnt = lambda m, j: (1 if j == 1 else sum(cnt(m // d, j - 1) for d in dv_ if m % d == 0 and (not f or d % a == 0))) if not (j == 1 and f and m % a) else 0
    must(cnt(N, r) == V)
    c = f'모두 ${a}$의 배수인 ' if f else ''; w = [(u + t, '두 소인수를 나누는 경우의 수를 곱하지 않고 더했다.', '곱의 법칙'), (r**(p + q) if not f else r**(k + q), '같은 소인수를 서로 구별해서 나누었다.', DP), (u, f'소인수 ${b}$를 나누는 경우를 빠뜨렸다.', MS), ((p + 1) * (q + 1), f'${N}$의 양의 약수의 개수를 구했다.', DR)] + ([(Hr(r, p) * t, f'${a}$의 배수라는 조건을 쓰지 않았다.', CN)] if f else [])
    return O(locals(), w=w, v=f, lv=3 + f, q=r'방정식 $@Y=@N$을 만족시키는 ' + c + r'자연수 $@X$의 모든 순서쌍 $(@X)$의 개수는?', val=V, sol=r'$@N=@a^@p\times@b' + (f'^{q}' if q > 1 else '') + r'$이다. ' + (r'먼저 @a를 하나씩 나누어 주면 @a가 @k개 남는다. ' if f else '') + r'소인수 @a를 @r곳에 나누는 경우는 $@{h1}=@u$, 소인수 @b를 나누는 경우는 $@{h2}=@t$이므로 $@u\times@t=@V$이다.', key='곱이 일정한 순서쌍은 소인수를 나누어 주는 중복조합이다.', app='소인수마다 따로 나눈 뒤 곱한다.')


@tpl(G3, A1, HC, 4, '두 종류의 물건 나누어 주기', sa=True, w=1.2)
def distribute(g):
    f = g.randrange(3); r = 3 if f == 1 else g.choice([3, 3, 4]); n, m = g.randint(r + (f == 0), 6), g.randint(2, 4); it1, it2 = g.choice([('사탕', '초콜릿'), ('연필', '지우개'), ('흰 구슬', '검은 구슬'), ('빨간 색종이', '파란 색종이'), ('볼펜', '공책')]); u1 = {'사탕': '개', '초콜릿': '개', '연필': '자루', '지우개': '개', '볼펜': '자루', '공책': '권'}; ua, ub = [u1.get(x, '장' if '종이' in x else '개') for x in (it1, it2)]
    T = lambda j: Hr(j, n) * Hr(j, m); w1 = J(it1, '을/를'); t2 = J(it2, '을/를'); ad = lambda i, c: f'{i} {c}'
    def cp(n, r): return [c for c in product(range(n + 1), repeat=r) if sum(c) == n]
    if f == 0:
        k = n - r; u, t = Hr(r, k), Hr(r, m); V = u * t; h1, h2 = cH(r, k), cH(r, m); ok = lambda a, b: min(a) >= 1; c = f'각 학생이 {w1} 1{ua} 이상 받도록'
        s = r'먼저 ' + w1 + r' 한 ' + ua + r'씩 나누어 주면 @k' + J(ua, '이/가') + r' 남는다. $@{h1}=@u$, ' + t2 + r' 나누는 경우는 $@{h2}=@t$이므로 $@u\times@t=@V$이다.'
        w = [(T(r), f'{w1} 1{ua} 이상 받는다는 조건을 쓰지 않았다.', CN), (u * Hr(r, m - r), f'{it2}도 1{ub} 이상 받아야 한다고 보았다.', CN), (u + t, '두 물건을 나누는 경우의 수를 곱하지 않고 더했다.', '곱의 법칙'), (u * r**m, f'{it2}끼리 서로 구별해서 나누었다.', DP)]
    elif f == 1:
        A, B, C = T(3), T(2), T(1); V = A - 3 * B + 3 * C; ok = lambda a, b: all(x + y for x, y in zip(a, b)); c = f'각 학생이 {it1}{"과" if J(it1, "을/를").endswith("을") else "와"} {it2} 중에서 적어도 하나는 받도록'
        s = r'모두 나누는 경우는 $@A$가지이다. 특정한 한 학생이 하나도 받지 못하는 경우는 $@B$가지, 특정한 두 학생이 받지 못하는 경우는 $1$가지이다. $@A-3\times@B+3\times1=@V$이다.'
        w = [(A, '하나도 받지 못하는 학생이 있는 경우를 빼지 않았다.', CN), (A - 3 * B, '두 학생이 받지 못하는 경우를 두 번 빼고 다시 더하지 않았다.', DP), (A - B, '받지 못하는 학생을 고르는 3가지를 곱하지 않았다.', MS), (Hr(3, n - 3) * Hr(3, m), f'모든 학생이 {w1} 받아야 한다고 보았다.', CN)]
    else:
        k, l = n - 2, m - 1; u, t = Hr(r, k), Hr(r, l); V = u * t; h1, h2 = cH(r, k), cH(r, l); ok = lambda a, b: a[0] >= 2 and b[1] >= 1; c = f'학생 A는 {w1} 2{ua} 이상, 학생 B는 {t2} 1{ub} 이상 받도록'
        s = r'학생 A에게 ' + w1 + f' 2{ua}, 학생 B에게 ' + t2 + f' 1{ub} 먼저 주고 남은 것을 나눈다. ' + r'$@{h1}\times@{h2}=@u\times@t=@V$이다.'
        w = [(T(r), '두 학생에 관한 조건을 쓰지 않았다.', CN), (Hr(r, n - 1) * t, f'학생 A에게 {w1} 1{ua}만 먼저 주었다.', CN), (u * Hr(r, m), '학생 B에 관한 조건을 쓰지 않았다.', CN), (u + t, '두 물건을 나누는 경우의 수를 곱하지 않고 더했다.', '곱의 법칙')]
    must(sum(1 for a in cp(n, r) for b in cp(m, r) if ok(a, b)) == V)
    return O(locals(), w=w, v=f, lv=[3, 5, 4][f], q=f'같은 종류의 {it1} {n}{J(ua, "과/와")} 같은 종류의 {it2} {m}{J(ub, "을/를")} 학생 ' + ', '.join('ABCD'[:r]) + f'에게 남김없이 나누어 줄 때, {c} 나누어 주는 경우의 수는? (단, 받지 못하는 종류의 물건이 있을 수 있다.)', val=V, sol=s, key='같은 종류의 물건을 나누는 경우의 수는 중복조합이다.', app='반드시 받는 몫을 먼저 나누어 주고 남은 것만 센다.')


@tpl(G3, A1, HC, 4, '부등식을 만족시키는 순서쌍', sa=True, w=1.2)
def ineqtuple(g):
    f = g.randrange(4)
    if f == 0:
        lo_, k = g.randint(2, 5), g.randint(4, 7); hi = lo_ + k - 1; V = Hr(k, 4); U = cH(k, 4); L = cwr(range(lo_, hi + 1), 4); must(len(list(L)) == V); q = r'$@{lo_}\le a\le b\le c\le d\le@{hi}$를 만족시키는 자연수 $a,b,c,d$'; T = 'a,b,c,d'
        w = [(comb(k, 4), '네 수가 모두 서로 다른 경우만 세었다.', CA), (Hr(k - 1, 4), f'${lo_}$부터 ${hi}$까지의 자연수를 하나 적게 세었다.', '개수 세기'), (k**4, '크기의 순서에 관한 조건을 쓰지 않았다.', CN), (Hr(4, k), '고르는 수와 고르는 횟수를 바꾸어 썼다.', '공식 혼동')]
        s = r'서로 다른 @k개의 수에서 중복을 허락하여 4개를 고르면 크기의 순서가 하나로 정해진다. $@U=@V$이다.'
    elif f == 1:
        n = g.randint(4, 7); m = n + 2; V = comb(m, 4); U = cC(m, 4); must(sum(1 for a, b, c, d in product(range(1, n + 1), repeat=4) if a <= b < c <= d) == V); q = r'$1\le a\le b<c\le d\le@n$을 만족시키는 자연수 $a,b,c,d$'; T = 'a,b,c,d'
        w = [(Hr(n, 4), '$b$와 $c$가 같은 경우까지 세었다.', CN), (comb(n, 4), '네 수가 모두 서로 다른 경우만 세었다.', CA), (comb(n + 1, 4), '등호가 있는 두 곳 중 한 곳만 옮겼다.', MS)]
        s = r'$a<b+1<c+1<d+2$로 고치면 $1$부터 $@m$까지의 서로 다른 네 수를 고르는 것과 같다. $@U=@V$이다.'
    elif f == 2:
        n = g.randint(3, 6); h = Hr(n, 3); V = 8 * h; U = cH(n, 3); R_ = [x for x in range(-n, n + 1) if x]; must(sum(1 for a, b, c in product(R_, repeat=3) if abs(a) <= abs(b) <= abs(c)) == V); q = r'$|a|\le|b|\le|c|\le@n$을 만족시키는 $0$이 아닌 세 정수 $a,b,c$'; T = 'a,b,c'
        w = [(h, '양수와 음수를 정하는 경우를 곱하지 않았다.', MS), (8 * comb(n, 3), '세 절댓값이 모두 서로 다른 경우만 세었다.', CA), (2 * h, '세 수의 부호가 모두 같다고 보았다.', CN), (Hr(2 * n, 3), '절댓값이 아닌 수 자체의 크기를 비교했다.', DR)]
        s = r'절댓값을 정하는 경우의 수는 $@U=@h$이고, 세 수의 부호를 정하는 경우의 수는 $2^3=8$이다. $@h\times8=@V$이다.'
    else:
        n = g.randint(5, 9); o = (n + 1) // 2; A, B = Hr(n, 3), Hr(o, 3); V = A - B; U, W = cH(n, 3), cH(o, 3); must(sum(1 for a, b, c in cwr(range(1, n + 1), 3) if a * b * c % 2 == 0) == V); T = 'a,b,c'; q = r'$1\le a\le b\le c\le@n$을 만족시키고 $a\times b\times c$의 값이 짝수인 세 자연수 $a,b,c$'
        w = [(A, '곱이 짝수라는 조건을 쓰지 않았다.', CN), (B, '곱이 홀수인 순서쌍의 개수를 답했다.', DR), (Hr(n // 2, 3), '세 수가 모두 짝수인 경우만 세었다.', CA), (comb(n, 3) - comb(o, 3), '같은 수가 있는 경우를 빠뜨렸다.', CA)]
        s = r'전체는 $@U=@A$이고, 곱이 홀수인 경우는 홀수 @o개에서 고른 $@W=@B$이다. $@A-@B=@V$이다.'
    return O(locals(), w=w, v=f, lv=[2, 4, 4, 3][f], q=q + r'의 모든 순서쌍 $(' + T + ')$의 개수는?', val=V, sol=s, key='$a\\le b\\le c$처럼 등호가 있으면 중복조합, $a<b<c$이면 조합이다.', app='크기의 순서가 정해져 있으면 수를 고르기만 하면 된다.')


@tpl(G3, A1, HC, 4, '부등식·계수가 다른 방정식의 해', sa=True, w=1.2)
def sumineq(g):
    f = g.randrange(4); n = g.randint(5, 10)
    if f == 0: V = Hr(4, n); U = cH(4, n); q = r'부등식 $x+y+z\le@n$을 만족시키는 음이 아닌 정수 $x,y,z$'; ok = lambda x, y, z: x + y + z <= n; w = [(Hr(3, n), f'합이 ${n}$인 경우만 세었다.', CA), (V - Hr(3, n), f'합이 ${n}$인 경우를 빠뜨렸다.', CA), (comb(n, 3), '$x,y,z$를 자연수로 보았다.', DR)]; s = r'$x+y+z+w=@n$이 되도록 음이 아닌 정수 $w$를 더하면 방정식의 해의 개수와 같다. $@U=@V$이다.'
    elif f == 1: n1 = n - 1; V = comb(n1, 3); U = cC(n1, 3); q = r'부등식 $x+y+z<@n$을 만족시키는 자연수 $x,y,z$'; ok = lambda x, y, z: x + y + z < n and x * y * z; w = [(comb(n, 3), f'합이 ${n}$인 경우까지 세었다.', CN), (Hr(4, n - 1), '$x,y,z$가 $0$인 경우까지 세었다.', CN), (comb(n1, 2), f'합이 ${n}$인 경우만 세었다.', DR)]; k = n - 4; s = r'$x+y+z+w=@n$을 만족시키는 자연수 $x,y,z,w$의 순서쌍의 개수와 같다. ${}_4\mathrm{H}_{@k}=@U=@V$이다.'
    elif f == 2:
        c = g.choice([2, 3]); T = [Hr(3, n - c * i) for i in range(n // c + 1)]; V = sum(T); U = '+'.join(map(str, T)); q = r'방정식 $x+y+z+@cw=@n$을 만족시키는 음이 아닌 정수 $x,y,z,w$'; ok = None; must(sum(1 for x, y, z in product(range(n + 1), repeat=3) if n - x - y - z >= 0 and (n - x - y - z) % c == 0) == V)
        w = [(Hr(4, n), f'$w$의 계수 ${c}$를 무시하고 셌다.', CN), (V - T[0], '$w=0$인 경우를 빠뜨렸다.', CA), (T[0], '$w=0$인 경우만 세었다.', CA)]; s = r'$w=0,1,2,\cdots$일 때 $x+y+z$의 값은 $@c$씩 줄어든다. 각각의 해의 개수를 더하면 $@U=@V$이다.'
    else:
        m = g.randint((n + 1) // 2, n - 2) if (n + 1) // 2 <= n - 2 else n - 2; A, B = Hr(3, n), Hr(3, n - m - 1); V = A - 3 * B; m1, k = m + 1, n - m - 1; ok = lambda x, y, z: x + y + z == n and max(x, y, z) <= m; q = r'방정식 $x+y+z=@n$을 만족시키는 $@m$ 이하의 음이 아닌 정수 $x,y,z$'
        if 2 * (m + 1) <= n: raise Reject
        w = [(A, f'${m}$ 이하라는 조건을 쓰지 않았다.', CN), (A - B, f'${m}$보다 큰 문자를 고르는 3가지를 곱하지 않았다.', MS), (3 * B, '조건에 맞지 않는 경우의 수를 답했다.', DR), (A - 3 * Hr(3, n - m), f'${m}$인 경우까지 뺐다.', '경계')]; s = r'전체는 ${}_3\mathrm{H}_{@n}=@A$이다. 한 문자가 $@{m1}$ 이상인 경우는 그 문자에 $@{m1}$을 먼저 주고 남은 $@k$를 나누는 ${}_3\mathrm{H}_{@k}=@B$이고, 두 문자가 동시에 $@{m1}$ 이상일 수는 없다. $@A-3\times@B=@V$이다.'
    if ok: must(sum(1 for t in product(range(n + 1), repeat=3) if ok(*t)) == V)
    return O(locals(), w=w, v=f, lv=[3, 3, 4, 4][f], q=q + r'의 모든 순서쌍의 개수는?', val=V, sol=s, key='부등식은 남는 양을 문자 하나로 두어 방정식으로 바꾼다.', app='계수가 1이 아닌 문자가 있으면 그 문자의 값부터 나눈다.')


@tpl(G3, A1, HC, 3, '이항계수의 성질', sa=True, w=1.2)
def binsum(g):
    f = g.randrange(5)
    if f == 0: m = g.randint(2, 5); n = 2 * m; a = n - 1; V = 2**a; q = r'${}_{@n}\mathrm{C}_1+{}_{@n}\mathrm{C}_3+' + (r'{}_{@n}\mathrm{C}_5+' if m == 4 else r'\cdots+' if m > 4 else '') + (r'{}_{@n}\mathrm{C}_{@a}' if m > 2 else '')+ r'$의 값은?'; q = q.replace('+$', '$'); must(sum(comb(n, k) for k in range(1, n, 2)) == V); w = [(2**n, '홀수 번째뿐 아니라 이항계수 전체의 합을 구했다.', DR), (V - 1, '짝수 쪽의 합에서 빼는 $1$을 여기서도 뺐다.', CF), (2**m, '지수를 항의 개수로 보았다.', '공식 혼동')]; s = r'홀수 번째 이항계수의 합과 짝수 번째 이항계수의 합은 서로 같고, 전체의 합은 $2^{@n}$이다. 구하는 값은 $2^{@a}=@V$이다.'
    elif f == 1: n = g.randint(5, 9); a = n - 1; V = 2**n - 2; q = r'${}_{@n}\mathrm{C}_1+{}_{@n}\mathrm{C}_2+\cdots+{}_{@n}\mathrm{C}_{@a}$의 값은?'; must(sum(comb(n, k) for k in range(1, n)) == V); w = [(2**n, '${}_{%d}\\mathrm{C}_0$과 ${}_{%d}\\mathrm{C}_{%d}$을 빼지 않았다.' % (n, n, n), CN), (2**n - 1, '빠진 두 항 중 하나만 뺐다.', MS), (2**a, '홀수 번째만 더한 값을 구했다.', DR)]; s = r'이항계수 전체의 합 $2^{@n}$에서 ${}_{@n}\mathrm{C}_0$과 ${}_{@n}\mathrm{C}_{@n}$을 뺀다. $2^{@n}-2=@V$이다.'
    elif f == 2: r, n = g.choice([(2, 3), (2, 4), (2, 5), (3, 3), (3, 4), (4, 3), (3, 5), (2, 6)]); b = r + 1; V = b**n; q = r'${}_{@n}\mathrm{C}_0+@r\times{}_{@n}\mathrm{C}_1+@r^2\times{}_{@n}\mathrm{C}_2+' + (r'\cdots+' if n > 3 else '') + r'@r^@n\times{}_{@n}\mathrm{C}_{@n}$의 값은?'; must(sum(r**k * comb(n, k) for k in range(n + 1)) == V); w = [(r**n, f'$(1+x)^{n}$에서 $1$을 더하지 않았다.', MS), (2**n, f'거듭제곱 ${r}^k$이 곱해진 것을 빠뜨렸다.', CN), (V - 1, '첫 항을 뺀 합을 구했다.', DR), (r * 2**n, f'${r}$을 한 번만 곱했다.', CF)]; s = r'$(1+x)^@n$의 전개식에 $x=@r$를 넣은 값이다. $(1+@r)^@n=@V$이다.'
    elif f == 3: r = g.randint(2, 3); n = g.randint(r + 4, 10); V = comb(n + 1, r + 1); a, b, c = r + 1, n + 1, r + 2; q = r'${}_@r\mathrm{C}_@r+{}_@a\mathrm{C}_@r+{}_@c\mathrm{C}_@r+\cdots+{}_@n\mathrm{C}_@r$의 값은?'; must(sum(comb(k, r) for k in range(r, n + 1)) == V); w = [(comb(n, r + 1), '마지막 항을 빠뜨렸다.', MS), (comb(n + 1, r), '아래에서 고르는 수를 1만큼 키우지 않았다.', '공식 혼동'), (2**n, '같은 줄의 이항계수를 모두 더한 값으로 보았다.', CF)]; s = r'${}_@r\mathrm{C}_@r={}_@a\mathrm{C}_@a$이고 ${}_k\mathrm{C}_@r+{}_k\mathrm{C}_@a={}_{k+1}\mathrm{C}_@a$를 되풀이하면 합은 ${}_{@b}\mathrm{C}_@a=@V$이다.'
    else: c = g.choice([10, 10, 20, 30]); n = g.randint(4, 19); M_ = c * c; b = c + 1; V = (1 + c * n) % M_; q = r'$@b^{@n}$을 $@{M_}$으로 나누었을 때의 나머지는?'; must(pow(b, n, M_) == V); w = [(1, '두 번째 항을 빠뜨렸다.', MS), (c * n % M_, '첫 항 $1$을 더하지 않았다.', MS), ((1 + n) % M_, f'두 번째 항에 ${c}$을 곱하지 않았다.', MS), ((1 + c * (n - 1)) % M_, '두 번째 이항계수를 하나 적게 썼다.', '공식 혼동')]; d = 1 + c * n; s = r'$@b^{@n}=(1+@c)^{@n}$을 전개하면 세 번째 항부터는 $@c^2=@{M_}$의 배수이다. 나머지는 $1+@c\times@n=@d$' + ('' if d < M_ else r'을 다시 $@{M_}$으로 나눈 $@V$') + '이다.'
    return O(locals(), w=w, v=f, lv=[2, 2, 3, 3, 4][f], q=q, val=V, sol=s, key='$(1+x)^n$의 전개식에 $x=1,\\,-1$이나 다른 수를 넣어 이항계수의 합을 구한다.', app='이항계수가 줄지어 더해져 있으면 $(1+x)^n$에 어떤 수를 넣었는지 찾는다.')


@tpl(G3, A1, HC, 3, '두 식의 곱의 전개와 미지수', sa=True, w=1.3)
def expprod(g):
    f = g.randrange(3)
    if f == 0:
        p, n = 2, g.randint(3, 6); a, b = nz(g, -3, 3), nz(g, -3, 3); C = [1]; t1, t2, t3 = a * a, p * a * n * b, comb(n, 2) * b * b; V = t1 + t2 + t3
        for _ in range(p): C = mul(C, [a, 1])
        for _ in range(n): C = mul(C, [b, 1])
        must(C[-3] == V); q = r'다항식 $(1@&ax)^2(1@&bx)^@n$의 전개식에서 $x^2$의 계수는?'; ts = F(t1) + co(t2, '') + co(t3, '')
        w = [(t1 + t3, '두 식에서 $x$를 하나씩 뽑는 경우를 빠뜨렸다.', CA), (t2, '두 식에서 $x$를 하나씩 뽑는 경우만 구했다.', CA), (t1 * t3, '더해야 하는 두 항을 곱했다.', '곱의 법칙'), (t1 - t2 + t3, '부호를 놓쳤다.', SG)]
        s = r'$x^2$은 앞의 식에서 $x^2$, 두 식에서 $x$를 하나씩, 뒤의 식에서 $x^2$을 뽑는 세 가지로 만들어진다. $@{ts}=@V$이다.'
    elif f == 1:
        n = g.randint(4, 6); a, b = nz(g, -4, 5), g.choice([1, -1, 2, -2, 3]); k = g.randint(2, n - 1); C = [1]
        for _ in range(n): C = mul(C, [1, b])
        C = mul(C, [1, 0, a]); u, t = comb(n, k - 2) * b**(n - k + 2), comb(n, k) * b**(n - k); at = a * t; V = u + at; must(C[-1 - k] == V); K = f'x^{k}'; K2 = {2: '상수항', 3: '$x$의 계수'}.get(k, f'$x^{k-2}$의 계수'); q = r'다항식 $(x^2@+a)(x@+b)^@n$의 전개식에서 $@K$의 계수는?'
        w = [(u, f'앞의 식에서 상수항 ${a}$를 뽑는 경우를 빠뜨렸다.', CA), (at, '앞의 식에서 $x^2$을 뽑는 경우를 빠뜨렸다.', CA), (u + t, f'상수항 ${a}$를 곱하지 않았다.', MS), (u - at, '부호를 놓쳤다.', SG)]
        s = r'$(x@+b)^@n$에서 @{K3} $@u$, $@K$의 계수는 $@t$이다. 앞의 식의 $x^2$과 $@a$를 각각 곱하면 $@u' + r'+@!a\times@!t=@V$이다.'
        K3 = J(K2, '은/는')
    else:
        n = g.randint(4, 7); k = g.randint(1, n - 2); V = g.randint(2, 7); j = k + 1; c = Fr(comb(n, k) * V, comb(n, j)); L1 = 'x' if k == 1 else f'x^{k}'; L2 = f'x^{j}'
        if c.denominator > 3 or c == 1: raise Reject
        i, u, t = n - k, comb(n, k), comb(n, j); l = i - 1; al = 'a' if l == 1 else f'a^{l}'; q = r'다항식 $(x+a)^@n$의 전개식에서 $@{L1}$의 계수가 $@{L2}$의 계수의 $@c$배일 때, 양수 $a$의 값은?'
        w = [(c, '이항계수를 곱하지 않고 비교했다.', MS), (Fr(t, u) / c, '두 계수의 비를 거꾸로 썼다.', DR), (c * u / t, '이항계수의 비를 거꾸로 곱했다.', '공식 혼동'), (V * V, '$a^2$의 값을 답했다.', DR)]
        s = r'$@{L1}$의 계수는 $@ua^@i$, $@{L2}$의 계수는 $@t@{al}$이다. $@ua^@i=@c\times@t@{al}$에서 $a=@V$이다.'
    return O(locals(), w=w, v=f, lv=[3, 3, 4][f], q=q, val=V, sol=s, lo=1 if f == 2 else -999, key='$(x+a)^n$의 전개식에서 $x^r$의 계수는 ${}_n\\mathrm{C}_ra^{n-r}$이다.', app='구하는 차수를 만드는 방법을 앞뒤 식에서 나누어 모두 적는다.')


@tpl(G3, A1, HC, 4, '크기 조건이 둘인 함수의 개수', sa=True, w=1.1)
def funcmore(g):
    f = g.randrange(4); m = g.randint(4, 6); Y = ', '.join(map(str, range(1, m + 1))); R_ = range(1, m + 1)
    if f == 0: n = 5; u, t = Hr(m, 3), comb(m, 2); V = u * t; cs = [r'(가) $f(1)\le f(2)\le f(3)$', r'(나) $f(4)<f(5)$']; ok = lambda x: x[0] <= x[1] <= x[2] and x[3] < x[4]; w = [(comb(m, 3) * t, '(가)에서 함숫값이 같은 경우를 빠뜨렸다.', CA), (u * Hr(m, 2), '(나)에서 함숫값이 같은 경우까지 세었다.', CN), (u + t, '두 조건의 경우의 수를 곱하지 않고 더했다.', '곱의 법칙'), (Hr(m, 5), '다섯 함숫값의 크기 순서가 모두 정해져 있다고 보았다.', DR)]; s = r'(가)를 만족시키는 경우는 ${}_@m\mathrm{H}_3=@u$, (나)를 만족시키는 경우는 ${}_@m\mathrm{C}_2=@t$이다. $@u\times@t=@V$이다.'
    elif f == 1: n = 4; u, t = Hr(m, 4), Hr(m, 3); V = u - t; cs = [r'(가) $f(1)\le f(2)\le f(3)\le f(4)$', r'(나) $f(2)\ne f(3)$']; ok = lambda x: x[0] <= x[1] < x[2] <= x[3]; w = [(u, '(나)를 쓰지 않았다.', CN), (t, '$f(2)=f(3)$인 함수의 개수를 답했다.', DR), (comb(m, 4), '네 함숫값이 모두 다른 경우만 세었다.', CA), (u - m, '네 함숫값이 모두 같은 경우만 뺐다.', CN)]; s = r'(가)를 만족시키는 함수는 ${}_@m\mathrm{H}_4=@u$개이고, 그중 $f(2)=f(3)$인 것은 세 수를 고르는 ${}_@m\mathrm{H}_3=@t$개이다. $@u-@t=@V$이다.'
    elif f == 2:
        n = 4; S0 = g.randint(m + 2, m + 5); k = S0 - 4; A, B = Hr(4, k), Hr(4, k - m); V = A - 4 * B; cs = [r'$f(1)+f(2)+f(3)+f(4)=@{S0}$']; ok = lambda x: sum(x) == S0; w = [(A, f'함숫값이 ${m}$보다 커지는 경우를 빼지 않았다.', CN), (Hr(4, S0), '함숫값이 $0$이 될 수 있다고 보았다.', CN), (A - B, f'${m}$보다 커지는 함숫값을 고르는 4가지를 곱하지 않았다.', MS), (Hr(3, k), '세 함숫값의 합으로 보고 셌다.', DR)]
        if k < m or 2 * m <= k: raise Reject
        m1, kk = m + 1, k - m; s = r'함숫값이 자연수이므로 ${}_4\mathrm{H}_{@k}=@A$이다. 그중 어떤 함숫값이 $@{m1}$ 이상인 것은 $4\times{}_4\mathrm{H}_{@{kk}}=' + str(4 * B) + r'$개이므로 $@A-' + str(4 * B) + '=@V$이다.'
    else:
        n = 5; j = g.randint(2, m - 1); u, t = Hr(j, 2), Hr(m - j + 1, 2); A, B = j * j, (m - j + 1)**2; V = A * B; j1 = m - j + 1; cs = [r'(가) $f(3)=@j$', r'(나) $f(1)\le f(3),\; f(2)\le f(3),\; f(4)\ge f(3),\; f(5)\ge f(3)$']; ok = lambda x: x[2] == j and max(x[0], x[1]) <= j <= min(x[3], x[4]); w = [(u * t, '$f(1)$과 $f(2)$, $f(4)$와 $f(5)$의 크기까지 정해져 있다고 보았다.', CN), ((j - 1)**2 * (m - j)**2, '함숫값이 $f(3)$과 같은 경우를 빠뜨렸다.', CA), (A + B, '두 묶음의 경우의 수를 곱하지 않고 더했다.', '곱의 법칙'), (m**4, '(나)를 쓰지 않았다.', CN)]; s = r'$f(1),f(2)$는 각각 $@j$ 이하의 @j가지, $f(4),f(5)$는 각각 $@j$ 이상의 @{j1}가지이다. $@j^2\times@{j1}^2=@V$이다.'
    X = ', '.join(map(str, range(1, n + 1))); must(sum(1 for x in product(R_, repeat=n) if ok(x)) == V)
    return O(locals(), w=w, v=f, lv=[3, 4, 4, 3][f], q=r'두 집합 $X=\{@X\},\; Y=\{@Y\}$에 대하여 다음 조건을 만족시키는 함수 $f:X\to Y$의 개수는?', box=cs, val=V, sol=s, key='함숫값의 크기 순서가 정해져 있으면 수를 고르는 중복조합으로 센다.', app='서로 영향을 주지 않는 조건은 따로 세어 곱한다.')


# ── 확률의 뜻과 활용 ───────────────────────────────────────
@tpl(G3, A2, PB, 3, '일렬로 세우는 확률', sa=True, w=1.2)
def rowprob(g):
    f = g.randrange(4)
    if f == 0:
        p, q_ = g.randint(3, 5), g.randint(2, 3); n = p + q_; V = Fr(comb(p + 1, q_), comb(n, q_)); a = p + 1; must(V == Fr(sum(1 for c in combinations(range(n), q_) if all(y - x > 1 for x, y in zip(c, c[1:]))), comb(n, q_)))
        q = r'남학생 @p명과 여학생 @{q_}명이 임의로 일렬로 설 때, 여학생끼리는 서로 이웃하지 않게 설 확률은?'; w = [(1 - V, '여학생끼리 이웃하는 곳이 있을 확률을 구했다.', DR), (Fr(comb(p - 1, q_), comb(n, q_)), '남학생의 양 끝에 서는 경우를 빠뜨렸다.', CA), (Fr(factorial(p + 1) * factorial(q_), factorial(n)), '여학생이 모두 이웃하게 설 확률을 구했다.', DR)]
        s = r'남학생 @p명을 먼저 세우고 그 사이와 양 끝의 @a곳 중 @{q_}곳에 여학생을 세운다. $\dfrac{@p!\times{}_@a\mathrm{P}_@{q_}}{@n!}=@V$이다.'
    elif f == 1:
        p, q_ = g.randint(3, 5), g.randint(2, 4); n = p + q_; V = Fr(p * (p - 1), n * (n - 1)); b = n - 2; q = r'남학생 @p명과 여학생 @{q_}명이 임의로 일렬로 설 때, 양 끝에 모두 남학생이 설 확률은?'
        w = [(Fr(p, n)**2, '첫 번째에 선 학생을 다시 셀 수 있다고 보았다.', DP), (Fr(q_ * (q_ - 1), n * (n - 1)), '양 끝에 모두 여학생이 설 확률을 구했다.', DR), (1 - V, '양 끝에 적어도 한 명의 여학생이 설 확률을 구했다.', DR), (Fr(p, n), '한쪽 끝에 대한 조건만 썼다.', CN)]; s = r'양 끝에 설 남학생을 정하고 나머지 @b명을 세운다. $\dfrac{{}_@p\mathrm{P}_2\times@b!}{@n!}=@V$이다.'
    elif f == 2:
        n = g.randint(5, 7); k = g.randint(1, n - 3); V = Fr(2 * (n - k - 1), n * (n - 1)); must(V == Fr(sum(1 for a, b in permutations(range(n), 2) if abs(a - b) == k + 1), n * (n - 1))); b, c = n - k - 1, n - 2; q = r'A, B를 포함한 @n명이 임의로 일렬로 설 때, A와 B 사이에 정확히 @k명이 서 있을 확률은?'
        w = [(V / 2, 'A와 B가 자리를 바꾸는 경우를 빠뜨렸다.', CA), (Fr(2 * (n - k), n * (n - 1)), '두 사람이 설 수 있는 자리를 하나 많게 세었다.', '개수 세기'), (Fr(2 * (n - 1), n * (n - 1)), 'A와 B가 이웃하게 설 확률을 구했다.', DR), (1 - V, '반대의 경우가 일어날 확률을 구했다.', DR)]
        s = r'A와 B가 설 두 자리를 고르는 경우는 @b가지이고 둘이 자리를 바꿀 수 있다. $\dfrac{2\times@b\times@c!}{@n!}=@V$이다.'
    else:
        c = g.choice([(2, 2, 1), (3, 2, 1), (2, 2, 2), (3, 2, 2), (3, 1, 1), (2, 2, 3), (4, 2, 1), (3, 3, 1)]); n = sum(c); a, b, d = c; t = sum(x * (x - 1) for x in c); V = Fr(t, n * (n - 1)); q = r'문자 $a$가 적힌 카드 @a장, 문자 $b$가 적힌 카드 @b장, 문자 $c$가 적힌 카드 @d장이 있다. 이 @n장의 카드를 모두 임의로 일렬로 나열할 때, 양 끝에 같은 문자가 적힌 카드가 놓일 확률은?'; N2 = n * (n - 1); ts = '+'.join(f'{x}\\times{x-1}' for x in c if x > 1)
        w = [(1 - V, '양 끝의 문자가 서로 다를 확률을 구했다.', DR), (Fr(a * (a - 1), N2), '양 끝에 $a$가 놓이는 경우만 구했다.', CA), (Fr(sum(x * x for x in c), n * n), '한쪽 끝에 놓은 카드를 다시 셀 수 있다고 보았다.', DP), (Fr(1, 3), '세 문자가 놓일 가능성이 모두 같다고 보았다.', CF)]
        s = r'양 끝에 놓일 두 장을 정하는 경우의 수는 $@n\times' + str(n - 1) + r'=@{N2}$이고, 그중 문자가 같은 경우의 수는 $@{ts}=@t$이다. 확률은 $@V$이다.'
    return pq(g, O(locals(), w=w, v=f, lv=[3, 2, 3, 3][f], q=q, val=V, sol=s, key='순서가 있는 나열은 분모와 분자를 모두 순열로 센다.', app='이웃하지 않는 경우는 다른 사람을 먼저 세우고 사이에 넣는다.', **PQ))


@tpl(G3, A2, PB, 3, '주사위의 눈과 방정식·도형', sa=True, w=1.2)
def diceeq(g):
    f = g.randrange(5); n = 36; k = g.choice([1, 1, 2, 3])
    if f in (0, 1):
        u, k = g.choice([(1, 1), (1, 2), (1, 3), (2, 1), (2, 2), (2, 3), (3, 2), (3, 4), (3, 5)]); d = math.gcd(u * u, 4 * k); L2, R2 = u * u // d, 4 * k // d; ka, kb, la, ns = [('' if c == 1 else str(c)) + t for c, t in ((u, 'a'), (k, 'b'), (L2, 'a^2'), (R2, 'b'))]; D_ = lambda a, b: u * u * a * a - 4 * k * b; h = (lambda a, b: D_(a, b) > 0) if f == 0 else (lambda a, b: D_(a, b) < 0); L = [(a, b) for a in range(1, 7) for b in range(1, 7) if h(a, b)]; m = len(L); eqn = sum(1 for a in range(1, 7) for b in range(1, 7) if D_(a, b) == 0); V = Fr(m, 36); c = '서로 다른 두 실근을 가질' if f == 0 else '실근을 갖지 않을'; sg = '>' if f == 0 else '<'; row = ', '.join(f'$a={a}$일 때 {r}개' for a in range(1, 7) if (r := sum(1 for x in L if x[0] == a)))
        if not 0 < m < 36: raise Reject
        q = r'한 개의 주사위를 두 번 던져 나온 눈의 수를 차례로 $a, b$라 할 때, 이차방정식 $x^2+@{ka}x+@{kb}=0$이 ' + c + ' 확률은?'; w = ([(Fr(m + eqn, 36), '중근을 갖는 경우까지 세었다.', '경계'), (1 - Fr(m + eqn, 36), '반대의 경우를 구하면서 중근인 경우도 빠뜨렸다.', CA)] if eqn else []) + [(1 - V, '반대의 경우가 일어날 확률을 구했다.', DR), (Fr(sum(1 for a, b in product(range(1, 7), repeat=2) if (h(b, a))), 36), '$a$와 $b$의 자리를 바꾸어 판별식을 썼다.', '공식 혼동')]; s = r'판별식에서 $@{la}@{sg}@{ns}$이어야 한다. 순서쌍 $(a,b)$는 @{row}이므로 모두 @m개이고 확률은 $@V$이다.'
    elif f in (2, 3):
        t = g.choice([6, 6, 4, 5, 7, 8, 9]); n = t**3; m = comb(t, 3) if f == 2 else Hr(t, 3); V = Fr(m, n); must(m == sum(1 for a, b, c in product(range(t), repeat=3) if (a < b < c if f == 2 else a <= b <= c))); q = (r'한 개의 주사위를 세 번 던져 나온 눈의 수' if t == 6 else r'$1$부터 $@t$까지의 자연수가 하나씩 적힌 @t개의 공이 들어 있는 주머니에서 임의로 한 개의 공을 꺼내어 적힌 수를 확인하고 다시 넣는 시행을 세 번 한다. 꺼낸 공에 적힌 수') + r'를 차례로 $a, b, c$라 할 때, ' + (r'$a<b<c$' if f == 2 else r'$a\le b\le c$') + r'일 확률은?'; o = Hr(t, 3) if f == 2 else comb(t, 3)
        w = [(Fr(o, n), '등호가 있는 경우와 없는 경우를 바꾸어 세었다.', CF), (Fr(1, 6), '세 수의 크기 순서 6가지가 언제나 같은 가능성이라고 보았다.', CF), (Fr(perm(t, 3), n), '세 수가 모두 다를 확률을 구했다.', DR)]; s = (r'서로 다른 세 수를 고르면 크기의 순서가 하나로 정해지므로 ${}_@t\mathrm{C}_3=@m$가지이다.' if f == 2 else r'중복을 허락하여 세 수를 고르면 크기의 순서가 하나로 정해지므로 ${}_@t\mathrm{H}_3=@m$가지이다.') + r' 전체는 $@t^3=@n$가지이므로 확률은 $@V$이다.'
    else:
        r2 = g.choice([10, 13, 17, 18, 20, 25, 26, 29, 34, 40]); m = sum(1 for a in range(1, 7) for b in range(1, 7) if a * a + b * b < r2); on = sum(1 for a in range(1, 7) for b in range(1, 7) if a * a + b * b == r2); V = Fr(m, 36); q = r'한 개의 주사위를 두 번 던져 나온 눈의 수를 차례로 $a, b$라 할 때, 점 $(a,b)$가 원 $x^2+y^2=@{r2}$의 내부에 있을 확률은?'; row = ', '.join(f'$a={a}$일 때 {r}개' for a in range(1, 7) if (r := sum(1 for b in range(1, 7) if a * a + b * b < r2)))
        w = [(Fr(m + on, 36), '원 위에 있는 점까지 세었다.', '경계'), (1 - V, '원의 내부에 있지 않을 확률을 구했다.', DR), (Fr(on, 36), '원 위에 있을 확률을 구했다.', DR)]; s = r'$a^2+b^2<@{r2}$인 순서쌍 $(a,b)$는 @{row}이므로 모두 @m개이다. 확률은 $@V$이다.'
    return pq(g, O(locals(), w=w, v=f, lv=[3, 3, 2, 3, 3][f], q=q, val=V, sol=s, key='조건을 두 눈의 수에 관한 부등식으로 바꾸어 순서쌍을 센다.', app='$a$의 값을 1부터 6까지 놓고 가능한 $b$의 개수를 표로 적는다.', **PQ))


@tpl(G3, A2, PB, 3, '함수를 고르는 확률', sa=True)
def funcprob(g):
    m = g.randint(3, 6); f = g.randrange(4); n = 3; N = m**3; Y = ', '.join(map(str, range(1, m + 1))); R_ = range(1, m + 1)
    k = g.randint(3, m + 1); two = 3 * m * (m - 1)
    c, u, ok, w, s = [
        ('일대일함수일', perm(m, 3), lambda x: len(set(x)) == 3, [(Fr(comb(m, 3), N), '함숫값의 순서를 정하는 경우를 곱하지 않았다.', MS), (1 - Fr(perm(m, 3), N), '일대일함수가 아닐 확률을 구했다.', DR), (Fr(m, N), '상수함수일 확률을 구했다.', DR)], r'서로 다른 함숫값을 차례로 정하면 ${}_@m\mathrm{P}_3=@u$개이다.'),
        (r'$f(1)\le f(2)\le f(3)$을 만족시킬', Hr(m, 3), lambda x: x[0] <= x[1] <= x[2], [(Fr(comb(m, 3), N), '함숫값이 서로 같은 경우를 빠뜨렸다.', CA), (Fr(perm(m, 3), N), '함숫값의 크기 순서에 관한 조건을 쓰지 않았다.', CN), (Fr(1, 6), '크기 순서 6가지의 가능성이 모두 같다고 보았다.', CF)], r'중복을 허락하여 세 수를 고르면 순서가 하나로 정해지므로 ${}_@m\mathrm{H}_3=@u$개이다.'),
        ('치역의 원소의 개수가 2일', two, lambda x: len(set(x)) == 2, [(Fr(comb(m, 2), N), '치역만 정하고 함수를 만드는 경우를 곱하지 않았다.', MS), (Fr(comb(m, 2) * 8, N), '함숫값이 모두 같은 두 경우를 빼지 않았다.', DP), (Fr(perm(m, 3), N), '치역의 원소의 개수가 3일 확률을 구했다.', DR)], r'치역을 고르는 경우는 ${}_@m\mathrm{C}_2$가지이고, 두 수가 모두 나오도록 대응시키는 경우는 $2^3-2=6$가지이다. 곱하면 $@u$개이다.'),
        (r'$f(1)+f(2)=@k$를 만족시킬', (k - 1) * m, lambda x: x[0] + x[1] == k, [(Fr(k - 1, N), '$f(3)$의 값을 정하는 경우를 곱하지 않았다.', MS), (Fr(k * m, N), '두 함숫값의 순서쌍을 하나 많게 세었다.', '개수 세기'), (Fr((k // 2) * m, N), '$f(1)$과 $f(2)$의 값이 바뀐 경우를 같은 것으로 보았다.', DP)], r'$f(1)+f(2)=@k$인 순서쌍은 ' + str(k - 1) + r'개이고 $f(3)$은 @m가지이므로 모두 $@u$개이다.')][f]
    V = Fr(u, N); must(sum(1 for x in product(R_, repeat=3) if ok(x)) == u)
    if f == 0 and V == 0 or V in (0, 1): raise Reject
    return pq(g, O(locals(), w=w, v=f, lv=[2, 3, 4, 3][f], q=r'두 집합 $X=\{1, 2, 3\},\; Y=\{@Y\}$에 대하여 $X$에서 $Y$로의 모든 함수 $f$ 중에서 임의로 하나를 선택할 때, ' + ('이 함수의 ' if f == 2 else '이 함수가 ') + c + ' 확률은?', val=V, sol=s + r' 전체 함수는 $@m^3=@N$개이므로 확률은 $@V$이다.', key='전체 함수의 개수는 (공역의 원소의 개수)의 (정의역의 원소의 개수)제곱이다.', app='조건이 없는 함숫값도 빠뜨리지 않고 곱한다.', **PQ))


@tpl(G3, A2, PB, 3, '숫자 카드를 동시에 뽑는 확률', sa=True, w=1.2)
def cardprob(g):
    n = g.randint(6, 10); r = g.choice([2, 3, 3]); f = g.randrange(5); N = comb(n, r); L = list(combinations(range(1, n + 1), r)); o, e = (n + 1) // 2, n // 2; k = g.randint(r + 1, n - 1); nm = {2: '두', 3: '세'}[r]
    m3 = [sum(1 for x in range(1, n + 1) if x % 3 == i) for i in range(3)]
    c, ok = [(f'{nm} 수의 곱이 짝수일', lambda x: math.prod(x) % 2 == 0), (f'{nm} 수의 합이 짝수일', lambda x: sum(x) % 2 == 0), (f'{nm} 수 중 가장 큰 수가 ${k}$일', lambda x: max(x) == k), (f'{nm} 수의 합이 $3$의 배수일', lambda x: sum(x) % 3 == 0), ('서로 이웃한 두 자연수가 없을', lambda x: all(b - a > 1 for a, b in zip(x, x[1:])))][f]
    u = sum(map(ok, L)); V = Fr(u, N); od = comb(o, r)
    if f == 0: w = [(Fr(od, N), '곱이 홀수일 확률을 구했다.', DR), (Fr(comb(e, r), N), f'{nm} 수가 모두 짝수인 경우만 세었다.', CA), (1 - Fr(o, n)**r, '뽑은 카드를 다시 넣는다고 보았다.', DP)]; s = f'전체에서 {nm} 수가 모두 홀수인 경우를 뺀다. ' + r'$1-\dfrac{{}_@o\mathrm{C}_@r}{{}_{@n}\mathrm{C}_@r}=1-\dfrac{@{od}}{@N}=@V$이다.'
    elif f == 1:
        a, b = (comb(e, 3), e * comb(o, 2)) if r == 3 else (comb(e, 2), comb(o, 2)); must(a + b == u); w = [(Fr(a, N), f'{nm} 수가 모두 짝수인 경우만 세었다.', CA), (Fr(b, N), '홀수가 두 개인 경우만 세었다.', CA), (Fr(1, 2), '합이 짝수일 확률과 홀수일 확률이 같다고 보았다.', CF), (1 - V, '합이 홀수일 확률을 구했다.', DR)]; s = f'{nm} 수가 모두 짝수인 경우 @a가지와 ' + ('홀수 두 개와 짝수 한 개인 경우' if r == 3 else '모두 홀수인 경우') + r' @b가지이다. $\dfrac{@a+@b}{@N}=@V$이다.'
    elif f == 2: k1, r1 = k - 1, r - 1; w = [(Fr(comb(k, r), N), f'가장 큰 수가 ${k}$ 이하일 확률을 구했다.', DR), (Fr(comb(n - k, r - 1), N), f'가장 작은 수가 ${k}$일 확률을 구했다.', DR), (Fr(r, n), f'${k}$이 적힌 카드가 뽑힐 확률을 구했다.', DR)]; s = r'$@k$를 뽑고, 나머지 @{r1}장은 $@k$보다 작은 @{k1}장에서 뽑는다. $\dfrac{{}_@{k1}\mathrm{C}_@{r1}}{{}_{@n}\mathrm{C}_@r}=@V$이다.'
    elif f == 3: x, y, z = m3; ts = ('+'.join([str(comb(i, 3)) for i in m3 if i > 2] + [f'{x}\\times{y}\\times{z}']) if r == 3 else f'{comb(x,2)}+{y}\\times{z}'); w = [(Fr(1, 3), '나머지 0, 1, 2가 나올 가능성이 모두 같다고 보았다.', CF), (Fr(comb(x, r), N), f'{nm} 수가 모두 $3$의 배수인 경우만 세었다.', CA)] + ([(Fr(x * y * z, N), '나머지가 모두 다른 경우만 세었다.', CA), (Fr(sum(comb(i, 3) for i in m3), N), '나머지가 모두 같은 경우만 세었다.', CA)] if r == 3 else [(Fr(y * z, N), '나머지가 1과 2인 경우만 세었다.', CA)]); s = r'$3$으로 나눈 나머지가 0, 1, 2인 카드는 각각 @x장, @y장, @z장이다. ' + ('나머지가 모두 같거나 모두 다르면' if r == 3 else '두 수가 모두 $3$의 배수이거나 나머지가 1과 2이면') + r' 합이 $3$의 배수이므로 $\dfrac{@{ts}}{@N}=@V$이다.'
    else: q0 = n - r + 1; w = [(1 - V, '이웃한 두 자연수가 있을 확률을 구했다.', DR), (Fr(comb(n - r, r), N), '남은 카드의 양 끝에 놓이는 경우를 하나 빠뜨렸다.', CA), (Fr(n - r + 1, N), f'{nm} 수가 모두 이어지는 경우의 수를 썼다.', DR)]; s = r'뽑지 않은 카드 사이와 양 끝의 @{q0}곳 중에서 @r곳을 고르는 것과 같다. $\dfrac{{}_@{q0}\mathrm{C}_@r}{{}_{@n}\mathrm{C}_@r}=@V$이다.'
    if V in (0, 1): raise Reject
    return pq(g, O(locals(), w=w, v=f, lv=[2, 3, 2, 4, 4][f], q=r'$1$부터 $@n$까지의 자연수가 하나씩 적힌 @n장의 카드 중에서 임의로 @r장을 동시에 뽑을 때, ' + c + ' 확률은?', val=V, sol=s, key='동시에 뽑는 경우의 수는 조합으로 센다.', app='‘적어도 하나’나 ‘곱이 짝수’는 반대의 경우를 빼는 편이 빠르다.', **PQ))


@tpl(G3, A2, PB, 2, '확률의 덧셈정리와 조건부확률 계산', w=1.3)
def probalg(g):
    d = g.choice([6, 8, 9, 10, 12, 15]); a, b = g.randint(2, d - 2), g.randint(2, d - 2); i = g.randint(max(1, a + b - d + 1), min(a, b)); f = g.randrange(5); PA, PB_, I, U = Fr(a, d), Fr(b, d), Fr(i, d), Fr(a + b - i, d)
    if i in (a, b) or a == b or U >= 1: raise Reject
    A, B, X = Pr('A'), Pr('B'), r'A\cap B'; ux = Pr(r'A\cup B'); ix = Pr(X)
    if f == 0: V = PA - I; q = r'두 사건 $A, B$에 대하여 $@A=@{PA},\; @B=@{PB_},\; @{ux}=@U$일 때, $\mathrm{P}(A\cap B^C)$의 값은?'; w = [(I, '$\\mathrm{P}(A\\cap B)$의 값을 구했다.', DR), (PB_ - I, '$\\mathrm{P}(A^C\\cap B)$의 값을 구했다.', DR), (PA * (1 - PB_), '두 사건이 서로 독립이라고 보았다.', CF), (1 - U, '두 사건이 모두 일어나지 않을 확률을 구했다.', DR)]; s = r'$@{ix}=@{PA}+@{PB_}-@U=@I$이다. $\mathrm{P}(A\cap B^C)=@A-@{ix}=@{PA}-@I=@V$이다.'
    elif f == 1: V = 1 - I; q = r'두 사건 $A, B$에 대하여 $@A=@{PA},\; @B=@{PB_},\; @{ux}=@U$일 때, $\mathrm{P}(A^C\cup B^C)$의 값은?'; w = [(I, '$\\mathrm{P}(A\\cap B)$의 값을 구했다.', DR), (1 - U, '$\\mathrm{P}(A^C\\cap B^C)$의 값을 구했다.', CF), (1 - PA * PB_, '두 사건이 서로 독립이라고 보았다.', CF), (U, '주어진 $\\mathrm{P}(A\\cup B)$의 값을 그대로 답했다.', DR)]; s = r'$@{ix}=@{PA}+@{PB_}-@U=@I$이고 $A^C\cup B^C=(A\cap B)^C$이므로 구하는 값은 $1-@I=@V$이다.'
    elif f == 2: V = I / PA; q = r'두 사건 $A, B$에 대하여 $@A=@{PA},\; @B=@{PB_},\; @{ux}=@U$일 때, $\mathrm{P}(B|A)$의 값은?'; w = [(I / PB_, '$\\mathrm{P}(A|B)$의 값을 구했다.', DR), (I, '$\\mathrm{P}(A\\cap B)$를 $\\mathrm{P}(A)$로 나누지 않았다.', CF), (PB_, '두 사건이 서로 독립이라고 보았다.', CF), (I / U, '$\\mathrm{P}(A\\cup B)$로 나누었다.', '분모 혼동')]; s = r'$@{ix}=@{PA}+@{PB_}-@U=@I$이다. $\mathrm{P}(B|A)=\dfrac{@{ix}}{@A}=@V$이다.'
    elif f == 3: V = (PA - I) / (1 - PB_); q = r'두 사건 $A, B$에 대하여 $@A=@{PA},\; @B=@{PB_},\; @{ix}=@I$일 때, $\mathrm{P}(A|B^C)$의 값은?'; w = [(1 - I / PB_, '$1-\\mathrm{P}(A|B)$로 계산했다. 이 값은 $\\mathrm{P}(A^C|B)$이다.', CF), (PA - I, '$\\mathrm{P}(B^C)$로 나누지 않았다.', CF), (I / PB_, '$\\mathrm{P}(A|B)$의 값을 구했다.', DR), (PA, '두 사건이 서로 독립이라고 보았다.', CF)]; x, y = PA - I, 1 - PB_; s = r'$\mathrm{P}(A\cap B^C)=@{PA}-@I=@x$, $\mathrm{P}(B^C)=@y$이다. 나누면 $@V$이다.'
    else:
        c = Fr(g.randint(1, 4), g.choice([3, 4, 5])); V = PA * c
        if c >= 1 or V + 0 >= PB_: raise Reject
        V = PA + PB_ - V; k = PA * c
        if V >= 1: raise Reject
        q = r'두 사건 $A, B$에 대하여 $@A=@{PA},\; @B=@{PB_},\; \mathrm{P}(B|A)=@c$일 때, $@{ux}$의 값은?'; w = [(PA + PB_, '$\\mathrm{P}(A\\cap B)$를 빼지 않았다.', MS), (k, '$\\mathrm{P}(A\\cap B)$의 값을 구했다.', DR), (PA + PB_ - c, '조건부확률을 $\\mathrm{P}(A\\cap B)$로 보고 뺐다.', CF), (PA + PB_ - PB_ * c, '$\\mathrm{P}(B|A)$에 $\\mathrm{P}(B)$를 곱했다.', '분모 혼동')]; s = r'$@{ix}=@A\mathrm{P}(B|A)=@{PA}\times@c=@k$이다. $@{ux}=@{PA}+@{PB_}-@k=@V$이다.'
    return O(locals(), w=w, v=f, lv=[1, 2, 2, 3, 2][f], q=q, val=V, sol=s, key='$\\mathrm{P}(A\\cup B)=\\mathrm{P}(A)+\\mathrm{P}(B)-\\mathrm{P}(A\\cap B)$', app='벤 다이어그램을 그려 $A\\cap B$의 확률부터 채운다.', **PQ)


# ── 조건부확률 ─────────────────────────────────────────────
@tpl(G3, A2, CP, 3, '주사위 두 사건의 조건부확률', sa=True, w=1.2)
def conddice(g):
    k = g.randint(7, 9); j = g.randint(4, 10)
    AA = [('두 눈의 수의 곱이 짝수', lambda a, b: a * b % 2 == 0), ('두 눈의 수의 합이 짝수', lambda a, b: (a + b) % 2 == 0), (f'두 눈의 수의 합이 ${k}$ 이상', lambda a, b: a + b >= k), ('두 눈의 수가 서로 다를', lambda a, b: a != b), ('두 눈의 수의 곱이 $3$의 배수', lambda a, b: a * b % 3 == 0), ('6의 눈이 한 번 이상 나왔을', lambda a, b: 6 in (a, b))]
    BB = [(f'두 눈의 수의 합이 ${j}$일', lambda a, b: a + b == j), ('두 눈의 수가 서로 같을', lambda a, b: a == b), ('첫 번째 눈의 수가 두 번째 눈의 수보다 클', lambda a, b: a > b), ('5 이상의 눈이 한 번 이상 나왔을', lambda a, b: max(a, b) >= 5), ('첫 번째 눈의 수가 짝수일', lambda a, b: a % 2 == 0), ('두 눈의 수의 차가 $1$일', lambda a, b: abs(a - b) == 1)]
    x, y = g.randrange(6), g.randrange(6); (ta, A), (tb, B) = AA[x], BB[y]; R_ = list(product(range(1, 7), repeat=2)); na, nb, ab = sum(A(*r) for r in R_), sum(B(*r) for r in R_), sum(A(*r) and B(*r) for r in R_)
    if ab in (0, na) or ab == nb and y < 2 or x == 3 and y in (1,): raise Reject
    V = Fr(ab, na); ta2 = ta + ('일' if ta[-1] not in '을를' and not ta.endswith(('다를', '나왔을')) else '') + ' 때'
    w = [(Fr(ab, 36), '전체 36가지로 나누었다.', '분모 혼동'), (Fr(ab, nb), '조건과 구하는 사건을 바꾸어 나누었다.', '분모 혼동'), (Fr(nb, 36), '주어진 조건을 쓰지 않았다.', CN), (1 - V, '반대의 경우가 일어날 확률을 구했다.', DR)]
    return pq(g, O(locals(), w=w, v=y, lv=3, q=r'한 개의 주사위를 두 번 던졌다. ' + ta2 + ', ' + tb + ' 확률은?', val=V, sol=r'조건을 만족시키는 경우는 @{na}가지이고, 그중에서 구하는 경우는 @{ab}가지이다. 확률은 $\dfrac{@{ab}}{@{na}}' + ('' if math.gcd(ab, na) == 1 else r'=@V') + r'$이다.', key='조건부확률은 조건을 만족시키는 경우만 모아 그 안에서 센다.', app='6행 6열의 표를 그리고 조건에 맞는 칸을 먼저 칠한다.', **PQ))


@tpl(G3, A2, CP, 3, '되돌리지 않고 차례로 꺼내기', sa=True, w=1.2)
def drawseq(g):
    a, b = g.randint(2, 6), g.randint(2, 6); n = a + b; f = g.randrange(5); m = n - 1
    if a == b and f in (0, 1): raise Reject
    st = g.choice([('흰 공', '검은 공', '개', '주머니', '공을 한 개씩'), ('당첨 제비', '당첨이 아닌 제비', '개', '상자', '제비를 한 개씩')]) if f != 2 else ('흰 공', '검은 공', '개', '주머니', '공을 한 개씩'); x, y, u, bx, ob = st; hd = f'{x} {a}개와 {y} {b}개가 들어 있는 {bx}에서 갑과 을이 이 순서로 임의로 {ob} 꺼낸다. 꺼낸 것은 다시 넣지 않는다. '; L = list(permutations([1] * a + [0] * b, 0)); PQ_ = PQ
    xs = x + ('이' if x == '흰 공' else '가')
    if f == 0: V = Fr(a, n); c = f'을이 {J(x, "을/를")} 꺼낼'; w = [(Fr(a, m), '갑이 꺼낸 것이 무엇인지 나누어 보지 않고 남은 개수로만 나누었다.', CA), (Fr(a - 1, m), f'갑이 {J(x, "을/를")} 꺼낸 경우만 생각했다.', CA), (Fr(a * (a - 1), n * m), f'갑과 을이 모두 {J(x, "을/를")} 꺼낼 확률을 구했다.', DR)]; s = f'갑이 {J(x, "을/를")} 꺼낸 경우와 그렇지 않은 경우로 나눈다. ' + r'$\dfrac{@a}{@n}\times\dfrac{' + str(a - 1) + r'}{@m}+\dfrac{@b}{@n}\times\dfrac{@a}{@m}=@V$이다.'
    elif f == 1: V = Fr(a - 1, m); c = None; q = hd + f'을이 꺼낸 것이 {x}일 때, 갑이 꺼낸 것도 {x}일 확률은?'; w = [(Fr(a, n), '갑이 먼저 꺼냈으므로 을의 결과와 관계없다고 보았다.', CF), (Fr(a * (a - 1), n * m), '을에 관한 조건의 확률로 나누지 않았다.', '분모 혼동'), (1 - V, f'갑이 꺼낸 것이 {y}일 확률을 구했다.', DR)]; s = f'갑과 을이 모두 {J(x, "을/를")} 꺼낼 확률은 ' + r'$\dfrac{@a}{@n}\times\dfrac{' + str(a - 1) + r'}{@m}$이고, 을이 ' + J(x, '을/를') + r' 꺼낼 확률은 $\dfrac{@a}{@n}$이다. 나누면 $@V$이다.'
    elif f == 2: V = Fr(2 * a * b, n * m); c = '갑과 을이 꺼낸 공의 색이 서로 다를'; w = [(V / 2, '갑이 검은 공, 을이 흰 공을 꺼내는 경우를 빠뜨렸다.', CA), (Fr(2 * a * b, n * n), '꺼낸 공을 다시 넣는다고 보았다.', CN), (1 - V, '두 공의 색이 같을 확률을 구했다.', DR)]; s = r'흰 공과 검은 공을 꺼내는 순서가 두 가지이다. $\dfrac{@a}{@n}\times\dfrac{@b}{@m}+\dfrac{@b}{@n}\times\dfrac{@a}{@m}=@V$이다.'
    elif f == 3:
        l = n - 2; V = Fr(b * (b - 1) * a, n * m * l); hd = f'{x} {a}개와 {y} {b}개가 들어 있는 {bx}에서 임의로 {ob} 차례로 꺼낸다. 꺼낸 것은 다시 넣지 않는다. '; c = f'세 번째에 처음으로 {xs} 나올'; b1 = b - 1
        w = [(Fr(b * b * a, n**3), '꺼낸 것을 다시 넣는다고 보았다.', CN), (Fr(3 * b * (b - 1) * a, n * m * l), f'{xs} 나오는 순서를 정하지 않고 세 번 중 한 번 나올 확률을 구했다.', DR), (Fr(b * (b - 1), n * m), f'처음 두 번이 모두 {y}인 것까지만 곱했다.', MS)]; s = f'처음 두 번은 {y}, 세 번째는 {x}이어야 한다. ' + r'$\dfrac{@b}{@n}\times\dfrac{@{b1}}{@m}\times\dfrac{@a}{@l}=@V$이다.'
    else:
        A, B = a * (a - 1), b * (b - 1); V = Fr(A, A + B); c = None; hd = f'{x} {a}개와 {y} {b}개가 들어 있는 {bx}에서 갑과 을이 이 순서로 임의로 {ob} 꺼낸다. 꺼낸 것은 다시 넣지 않는다. '; q = hd + (f'두 사람이 꺼낸 공의 색이 서로 같을 때, 그 색이 흰색일 확률은?' if x == '흰 공' else f'두 사람의 결과가 서로 같을 때, 두 사람이 모두 {J(x, "을/를")} 꺼냈을 확률은?'); w = [(Fr(A, n * m), '두 사람의 결과가 같을 확률로 나누지 않았다.', '분모 혼동'), (Fr(1, 2), '두 경우의 가능성이 같다고 보았다.', CF), (1 - V, f'두 사람이 모두 {J(y, "을/를")} 꺼냈을 확률을 구했다.', DR), (Fr(a, n), '한 사람이 꺼낼 때의 확률을 답했다.', DR)]; s = f'둘 다 {x}인 경우는 @A가지, 둘 다 {y}인 경우는 @B가지이다. ' + r'$\dfrac{@A}{@A+@B}=@V$이다.'
    if c: q = hd + c + ' 확률은?'
    if V in (0, 1): raise Reject
    cnt = Counter();
    for p in permutations(range(n), 3): t = tuple(int(i < a) for i in p); cnt[t] += 1
    S_ = lambda h: sum(v for t, v in cnt.items() if h(t)); must(V == [lambda: Fr(S_(lambda t: t[1]), S_(lambda t: 1)), lambda: Fr(S_(lambda t: t[0] and t[1]), S_(lambda t: t[1])), lambda: Fr(S_(lambda t: t[0] != t[1]), S_(lambda t: 1)), lambda: Fr(cnt[(0, 0, 1)], S_(lambda t: 1)), lambda: Fr(S_(lambda t: t[0] and t[1]), S_(lambda t: t[0] == t[1]))][f]())
    return pq(g, O(locals(), w=w, v=f, lv=[2, 3, 2, 3, 3][f], q=q, val=V, sol=s, key='차례로 일어나는 일의 확률은 앞의 결과에 따라 바뀐 확률을 이어 곱한다.', app='나뭇가지 그림을 그려 가지마다 확률을 적는다.', **PQ))


@tpl(G3, A2, CP, 4, '먼저 이기면 끝나는 경기', sa=True)
def wingame(g):
    p = g.choice([Fr(1, 2), Fr(2, 3), Fr(1, 3), Fr(3, 5), Fr(2, 5), Fr(3, 4), Fr(1, 4), Fr(4, 5), Fr(1, 5)]); r = 1 - p; f = g.randrange(4)
    def W(a, b, need):
        return 1 if a == need else 0 if b == need else p * W(a + 1, b, need) + r * W(a, b + 1, need)
    hd = '두 사람 A, B가 여러 번 경기를 하여 먼저 @k번 이기는 사람이 우승한다. 각 경기에서 A가 이길 확률은 $@p$이고 비기는 경우는 없다. '
    if f == 0: k = 2; V = W(0, 0, 2); q = hd + 'A가 우승할 확률은?'; x, y = p * p, 2 * p * p * r; w = [(x, '세 번째 경기까지 가는 경우를 빠뜨렸다.', CA), (x + y / 2, '세 번째 경기까지 갈 때 A가 진 경기의 차례를 한 가지만 세었다.', CA), (x + 3 * p * p * r, '두 번째 경기에서 이미 끝난 경우를 다시 더했다.', DP), (p, '한 경기에서 이길 확률과 같다고 보았다.', CF)]; s = r'두 번째 경기에서 우승할 확률은 $@!p^2=@x$, 세 번째 경기에서 우승할 확률은 $2\times@r\times@!p^2=@y$이다. 더하면 $@V$이다.'.replace('@!p', r'\left(@p\right)').replace('@r', r'@r')
    elif f == 1: k = 3; V = comb(3, 2) * p**3 * r; q = hd + 'A가 네 번째 경기에서 우승할 확률은?'; w = [(4 * p**3 * r, '네 번째 경기에서 A가 이겨야 한다는 조건을 쓰지 않았다.', CN), (p**3 * r, 'A가 진 경기의 차례를 한 가지만 세었다.', CA), (p**3, '세 번째 경기에서 우승할 확률을 구했다.', DR), (3 * p * p * r, '네 번째 경기에서 이길 확률을 곱하지 않았다.', MS)]; s = r'처음 세 경기에서 A가 두 번 이기고 네 번째 경기에서 이겨야 한다. ${}_3\mathrm{C}_2\left(@p\right)^2\times@r\times@p=@V$이다.'
    elif f == 2: k = 3; V = W(1, 0, 3); hd = hd.replace('비기는 경우는 없다. ', '비기는 경우는 없다. 첫 번째 경기에서 A가 이겼을 때, '); q = hd + 'A가 우승할 확률은?'; x, y, z = p * p, 2 * p * p * r, 3 * p * p * r * r; w = [(W(0, 0, 3), '첫 번째 경기의 결과를 쓰지 않았다.', CN), (x, 'A가 남은 경기에서 이어서 이기는 경우만 구했다.', CA), (x + y, '다섯 번째 경기까지 가는 경우를 빠뜨렸다.', CA), (p * V, '이미 이긴 첫 번째 경기의 확률을 다시 곱했다.', CF)]; s = r'A가 두 번 더 이기기 전에 B가 지는 횟수로 나눈다. B가 이긴 횟수가 0, 1, 2일 때의 확률은 각각 $@x,\; @y,\; @z$이다. 더하면 $@V$이다.'.replace('A가 두 번 더 이기기 전에 B가 지는 횟수로 나눈다.', 'A가 두 번 더 이기면 우승한다.')
    else: k = 3; V = 6 * p * p * r * r; q = hd + '다섯 번째 경기까지 해야 우승자가 정해질 확률은?'; w = [(V * p, '다섯 번째 경기에서 A가 이기는 경우만 구했다.', CA), (p * p * r * r, '처음 네 경기에서 이긴 차례를 한 가지만 세었다.', CA), (1 - V, '네 번째 경기까지 우승자가 정해질 확률을 구했다.', DR), (10 * p**2 * r**2, '다섯 경기 중 두 번을 고르는 경우의 수를 곱했다.', '전체 경우')]; s = r'처음 네 경기에서 두 사람이 두 번씩 이겨야 한다. ${}_4\mathrm{C}_2\left(@p\right)^2\left(@r\right)^2=@V$이다.'
    if f == 3: must(close(V, sum(math.prod(p if x else r for x in t) for t in product([0, 1], repeat=4) if sum(t) == 2)))
    if f == 1: must(close(V, sum(math.prod(p if x else r for x in t) for t in product([0, 1], repeat=4) if sum(t) == 3 and t[3])))
    if f == 0: must(V == x + y)
    if f == 2: must(V == x + y + z)
    return pq(g, O(locals(), w=w, v=f, lv=[3, 4, 4, 3][f], q=q, val=V, sol=s, key='우승이 정해지는 마지막 경기는 우승자가 이겨야 한다.', app='마지막 경기를 떼어 놓고 그 앞의 경기만 독립시행으로 센다.', **PQ))


@tpl(G3, A2, CP, 4, '시행에 따라 움직이는 점', sa=True, w=1.1)
def tokenmove(g):
    f = g.randrange(3)
    if f == 0:
        k = g.randint(1, 4); p = Fr(k, 6); r = 1 - p; n = g.randint(3, 6); a = g.randint(1, n - 1); b = n - a; V = comb(n, a) * p**a * r**b; U = cC(n, a)
        q = r'좌표평면의 원점에 점 $\mathrm{P}$가 있다. 한 개의 주사위를 던져 @k 이하의 눈이 나오면 점 $\mathrm{P}$를 $x$축의 양의 방향으로 1만큼, 그렇지 않으면 $y$축의 양의 방향으로 1만큼 이동시킨다. 주사위를 @n번 던진 뒤 점 $\mathrm{P}$가 점 $(@a,@b)$에 있을 확률은?'.replace('@k 이하의', '1의' if k == 1 else '@k 이하의')
        w = [(p**a * r**b, '이동하는 차례를 한 가지만 세었다.', MS), (Fr(comb(n, a), 2**n), '두 방향으로 이동할 확률이 같다고 보았다.', CF), (comb(n, a) * p**b * r**a, '두 방향의 확률을 바꾸어 썼다.', CF), (Fr(1, n + 1), '도착할 수 있는 점의 가능성이 모두 같다고 보았다.', CF)]; s = r'@n번 중 $x$축 방향의 이동이 @a번이어야 한다. $@U\left(@p\right)^@a\left(@r\right)^@b=@V$이다.'
    elif f == 1:
        p = g.choice([Fr(1, 3), Fr(1, 2), Fr(2, 3)]); r = 1 - p; n = g.choice([4, 5, 6]); u, d = g.choice([(1, 1), (2, 1), (1, 2), (3, 1), (3, 2)]); xs = [i for i in range(n + 1) if u * i - d * (n - i) == 0]
        if not xs: raise Reject
        a = xs[0]; b = n - a; V = comb(n, a) * p**a * r**b; U = cC(n, a); t = {Fr(1, 3): '3의 배수의 눈이', Fr(1, 2): '짝수의 눈이', Fr(2, 3): '4 이하의 눈이'}[p]
        q = r'수직선의 원점에 점 $\mathrm{P}$가 있다. 한 개의 주사위를 던져 ' + t + r' 나오면 점 $\mathrm{P}$를 양의 방향으로 @u만큼, 그렇지 않으면 음의 방향으로 @d만큼 이동시킨다. 주사위를 @n번 던진 뒤 점 $\mathrm{P}$가 원점에 있을 확률은?'
        w = [(p**a * r**b, '이동하는 차례를 한 가지만 세었다.', MS), (comb(n, a) * p**b * r**a, '두 방향의 확률을 바꾸어 썼다.', CF), (Fr(1, n + 1), '도착할 수 있는 점의 가능성이 모두 같다고 보았다.', CF), (1 - V, '원점에 있지 않을 확률을 구했다.', DR)]; s = r'양의 방향으로 $m$번 이동했다면 $@um-@d(@n-m)=0$에서 $m=@a$이다. $@U\left(@p\right)^@a\left(@r\right)^@b=@V$이다.'.replace('@um', 'm' if u == 1 else '@um').replace('@d(', '(' if d == 1 else '@d(')
    else:
        m = g.choice([3, 4, 5]); t = g.choice([2, 2, 3]); nm = {3: '정삼각형 ABC', 4: '정사각형 ABCD', 5: '정오각형 ABCDE'}[m]; j = g.randrange(m); T = 'ABCDE'[j]; c = sum(1 for x in product(range(1, 7), repeat=t) if sum(x) % m == j); N = 6**t; V = Fr(c, N); nt = {2: '두', 3: '세'}[t]; sm = [x for x in range(t, 6 * t + 1) if x % m == j]; ss = ', '.join(map(str, sm))
        if V == Fr(1, m) and g.random() < .6: raise Reject
        q = f'{nm}의 꼭짓점 A에 점 ' + r'$\mathrm{P}$가 있다. 한 개의 주사위를 던져 나온 눈의 수만큼 점 $\mathrm{P}$를 ' + f'A, B, C, … 의 차례로 이웃한 꼭짓점으로 옮긴다. 주사위를 {nt} 번 던진 뒤 점 ' + r'$\mathrm{P}$가 ' + f'꼭짓점 {T}에 있을 확률은?'
        w = [(Fr(1, m), '모든 꼭짓점에 있을 가능성이 같다고 보았다.', CF), (Fr(len(sm), 5 * t + 1), '눈의 수의 합이 나올 가능성이 모두 같다고 보았다.', CF), (Fr(sum(1 for x in range(1, 7) if x % m == j), 6), '마지막에 던진 한 번만 생각했다.', CA), (Fr(sum(1 for x in product(range(1, 7), repeat=t) if sum(x) == sm[0]), N), '한 바퀴를 더 도는 경우를 빠뜨렸다.', CA)]
        s = f'눈의 수의 합이 {ss}이면 된다. ' + r'이런 경우는 전체 @N가지 중 @c가지이므로 확률은 $@V$이다.'
    z_ = O(locals(), w=w, v=f, lv=[3, 4, 4][f], q=q, val=V, sol=s, key='독립시행에서는 일어나는 차례의 수를 이항계수로 곱한다.', app='끝난 위치를 식으로 써서 몇 번 일어나야 하는지 먼저 구한다.', **PQ); z_['sol'] = z_['sol'].replace(')^1', ')'); return pq(g, z_)


@tpl(G3, A2, CP, 3, '독립·배반의 참거짓')
def indepbogi(g):
    P = lambda s: '$\\mathrm{P}(' + s + ')'
    pool = [('두 사건 $A, B$가 서로 배반사건이면 ' + P('A\\cup B') + '=\\mathrm{P}(A)+\\mathrm{P}(B)$이다.', 1, '배반사건이면 $\\mathrm{P}(A\\cap B)=0$이므로 덧셈정리에서 그대로 더한 값이 된다.'),
            ('두 사건 $A, B$가 서로 배반사건이면 $A$와 $B$는 서로 독립이다.', 0, '배반사건이면 $\\mathrm{P}(A\\cap B)=0$인데 $\\mathrm{P}(A)\\mathrm{P}(B)>0$이므로 독립이 아니다.'),
            ('두 사건 $A, B$가 서로 독립이면 $A^C$와 $B$도 서로 독립이다.', 1, '$\\mathrm{P}(A^C\\cap B)=\\mathrm{P}(B)-\\mathrm{P}(A)\\mathrm{P}(B)=\\mathrm{P}(A^C)\\mathrm{P}(B)$이다.'),
            (P('A|B') + '=\\mathrm{P}(A)$이면 $\\mathrm{P}(B|A)=\\mathrm{P}(B)$이다.', 1, '앞의 식은 $\\mathrm{P}(A\\cap B)=\\mathrm{P}(A)\\mathrm{P}(B)$와 같으므로 뒤의 식도 성립한다.'),
            ('두 사건 $A, B$가 서로 독립이면 ' + P('A\\cup B') + '=\\mathrm{P}(A)+\\mathrm{P}(B)$이다.', 0, '독립이면 $\\mathrm{P}(A\\cap B)=\\mathrm{P}(A)\\mathrm{P}(B)>0$이므로 이 값을 빼야 한다.'),
            (P('A|B') + '+\\mathrm{P}(A^C|B)=1$이다.', 1, '$\\mathrm{P}(A\\cap B)+\\mathrm{P}(A^C\\cap B)=\\mathrm{P}(B)$를 $\\mathrm{P}(B)$로 나눈 식이다.'),
            (P('A|B') + '+\\mathrm{P}(A|B^C)=1$이다.', 0, '두 확률은 나누는 값이 $\\mathrm{P}(B)$와 $\\mathrm{P}(B^C)$로 서로 달라 합이 1이 된다고 할 수 없다. 독립이면 합은 $2\\mathrm{P}(A)$이다.'),
            (P('A|B') + '=\\mathrm{P}(B|A)$이면 $\\mathrm{P}(A)=\\mathrm{P}(B)$이다.', 0, '두 사건이 서로 배반사건이면 $\\mathrm{P}(A)$와 $\\mathrm{P}(B)$가 달라도 양쪽이 모두 0으로 같다.'),
            (P('A\\cup B') + '=1$이면 $B=A^C$이다.', 0, '주사위에서 $A=\\{1,2,3,4\\},\\; B=\\{4,5,6\\}$이면 합사건의 확률은 1이지만 $B\\ne A^C$이다.'),
            ('두 사건 $A, B$가 서로 독립이면 ' + P('A\\cap B^C') + '=\\mathrm{P}(A)-\\mathrm{P}(A)\\mathrm{P}(B)$이다.', 1, '$\\mathrm{P}(A\\cap B^C)=\\mathrm{P}(A)-\\mathrm{P}(A\\cap B)$에 독립의 식을 넣은 것이다.'),
            (P('A\\cap B') + '\\le\\mathrm{P}(A|B)$이다.', 1, '$\\mathrm{P}(A\\cap B)=\\mathrm{P}(A|B)\\mathrm{P}(B)$이고 $\\mathrm{P}(B)<1$이다.'),
            ('$A\\subset B$이면 ' + P('B|A') + '=1$이다.', 1, '$A\\cap B=A$이므로 $\\mathrm{P}(B|A)=\\dfrac{\\mathrm{P}(A)}{\\mathrm{P}(A)}=1$이다.'),
            ('$A\\subset B$이면 $A$와 $B$는 서로 독립이다.', 0, '$\\mathrm{P}(A\\cap B)=\\mathrm{P}(A)$인데 $\\mathrm{P}(B)<1$이므로 $\\mathrm{P}(A)\\mathrm{P}(B)$와 다르다.')]
    pk = g.sample(pool, 3)
    return dict(v=0, q='$0<\\mathrm{P}(A)<1$이고 $0<\\mathrm{P}(B)<1$인 두 사건 $A, B$에 대하여 〈보기〉에서 옳은 것만을 있는 대로 고른 것은? (단, $A^C$는 $A$의 여사건이다.)', bogi=[(t, bool(o), w, CF) for t, o, w in pk], key='배반은 함께 일어날 수 없다는 뜻이고, 독립은 $\\mathrm{P}(A\\cap B)=\\mathrm{P}(A)\\mathrm{P}(B)$라는 뜻이다.', app='주사위 한 개를 던지는 시행에서 반례를 찾아본다.')


@tpl(G3, A2, CP, 4, '두 사건이 독립이 될 조건', sa=True)
def indepfind(g):
    f = g.randrange(2)
    if f == 0:
        n = g.choice([6, 8, 10, 12, 12, 15, 18, 20]); m = g.choice([x for x in (2, 3, 4, 5) if n % x == 0 or g.random() < .3]) if n != 0 else 2; A = {x for x in range(1, n + 1) if x % m == 0}; a = len(A); L = [k for k in range(1, n) if Fr(len([x for x in A if x <= k]), n) == Fr(a, n) * Fr(k, n)]
        if len(L) < 2 or a in (0, n): raise Reject
        h = g.randrange(2); V = [len(L), sum(L)][h]; ls = ', '.join(map(str, L)); t = ['의 개수는', '의 값의 합은'][h]; j = n // math.gcd(a, n)
        q = r'$1$부터 $@n$까지의 자연수가 하나씩 적힌 @n장의 카드 중에서 임의로 한 장을 뽑을 때, 뽑은 카드에 적힌 수가 $@m$의 배수인 사건을 $A$, $k$ 이하의 수인 사건을 $B$라 하자. 두 사건 $A$와 $B$가 서로 독립이 되도록 하는 $@n$보다 작은 모든 자연수 $k$' + t + '?'
        w = [(len(L) + 1 if h == 0 else V + n, f'$k={n}$인 경우를 포함했다.', '경계'), (sum(L) if h == 0 else len(L), '개수와 합을 바꾸어 답했다.', DR), ((n - 1) // m if h == 0 else L[0], '$k$가 배수이면 언제나 독립이라고 보았다.' if h == 0 else '가장 작은 값만 답했다.', CF if h == 0 else CA)]
        s = r'$\mathrm{P}(A\cap B)=\mathrm{P}(A)\mathrm{P}(B)$이려면 $k$ 이하의 $@m$의 배수의 개수가 $\dfrac{@a}{@n}\times k$와 같아야 한다. 이를 만족시키는 $k$는 $@{ls}$이므로 답은 $@V$이다.'.replace(r'\dfrac{@a}{@n}', F(Fr(a, n)))
    else:
        a, b, c = g.randint(2, 9), g.randint(2, 9), g.randint(2, 9); V = Fr(b * c, a)
        if V.denominator > 1 or V > 40 or V in (b, c) or a == b: raise Reject
        V = int(V); a, b, c, V = a * 10, b * 10, c * 10, V * 10; nx, ny = g.choice([('찬성', '반대'), ('안경을 씀', '안경을 쓰지 않음'), ('버스', '지하철')]); r1, r2 = g.choice([('남학생', '여학생'), ('1학년', '2학년')]); fig = table(['', nx, ny], [[r1, f'${a}$', f'${b}$'], [r2, f'${c}$', '$x$']], '(단위: 명)'); ev1, ev2 = f'{r1}인 사건', {'찬성': '찬성한 학생인 사건', '안경을 씀': '안경을 쓴 학생인 사건', '버스': '버스로 통학하는 학생인 사건'}[nx]
        must(Fr(a, a + b + c + V) == Fr(a + b, a + b + c + V) * Fr(a + c, a + b + c + V))
        q = f'표는 어느 고등학교 학생을 조사한 결과이다. 이 학생들 중에서 임의로 선택한 한 명이 {ev1}을 $A$, {ev2}을 $B$라 하자. 두 사건 $A$와 $B$가 서로 독립일 때, $x$의 값은?'
        w = [(b + c - a if b + c > a else V, '두 줄의 차가 서로 같아야 한다고 보았다.', CF), (Fr(a * c, b), '표의 가로와 세로를 엇갈려 비례식을 세웠다.', '비례식'), (Fr(a * b, c), '표의 가로와 세로를 엇갈려 비례식을 세웠다.', '비례식'), (b, '오른쪽 칸의 수가 위아래로 같아야 한다고 보았다.', CF)]
        s = f'독립이면 {r1} 중에서 차지하는 비율과 {r2} 중에서 차지하는 비율이 같다. ' + r'$@a:@b=@c:x$에서 $x=@V$이다.'
    return O(locals(), w=w, v=f, lv=[4, 3][f], q=q, val=V, sol=s, lo=1, key='$\\mathrm{P}(A\\cap B)=\\mathrm{P}(A)\\mathrm{P}(B)$이면 두 사건은 서로 독립이다.', app='독립이면 조건을 바꾸어도 비율이 그대로라는 뜻이다.')


@tpl(G3, A2, CP, 4, '비율로 주어진 조건부확률', sa=True, w=1.2)
def ratebayes(g):
    a = g.choice([20, 30, 40, 60, 70, 80]); b = 100 - a; p, r = g.sample([5, 10, 20, 25, 30, 40, 50, 60, 75, 80], 2); f = g.randrange(3)
    c = g.randrange(4); T = [('어느 전자 우편함에 온 편지의 @a%는 광고 편지이고 나머지는 일반 편지이다. 광고 편지의 @p%와 일반 편지의 @r%에 ‘무료’라는 낱말이 들어 있다. 이 우편함에 온 편지 중에서 임의로 한 통을 골랐다', '‘무료’라는 낱말이 들어 있을', '고른 편지에 ‘무료’라는 낱말이 들어 있을 때, 이 편지가 광고 편지일', '고른 편지에 ‘무료’라는 낱말이 들어 있지 않을 때, 이 편지가 광고 편지일', '광고 편지'),
             ('어느 공장에서는 전체 제품의 @a%를 기계 A로, 나머지를 기계 B로 만든다. 기계 A로 만든 제품의 @p%와 기계 B로 만든 제품의 @r%가 수출용이다. 이 공장에서 만든 제품 중에서 임의로 한 개를 골랐다', '수출용 제품일', '고른 제품이 수출용일 때, 이 제품이 기계 A로 만든 것일', '고른 제품이 수출용이 아닐 때, 이 제품이 기계 A로 만든 것일', '기계 A로 만든 제품'),
             ('어느 동호회 회원의 @a%는 학생이고 나머지는 직장인이다. 학생 회원의 @p%와 직장인 회원의 @r%가 주말 모임에 참가했다. 이 동호회 회원 중에서 임의로 한 명을 골랐다', '주말 모임에 참가한 회원일', '고른 회원이 주말 모임에 참가했을 때, 이 회원이 학생일', '고른 회원이 주말 모임에 참가하지 않았을 때, 이 회원이 학생일', '학생 회원'),
             ('어느 도서관에서 빌려 간 책의 @a%는 소설책이고 나머지는 소설책이 아니다. 소설책의 @p%와 소설책이 아닌 책의 @r%가 기한을 넘겨 돌아왔다. 이 도서관에서 빌려 간 책 중에서 임의로 한 권을 골랐다', '기한을 넘겨 돌아온 책일', '고른 책이 기한을 넘겨 돌아왔을 때, 이 책이 소설책일', '고른 책이 기한을 넘기지 않고 돌아왔을 때, 이 책이 소설책일', '소설책')][c]
    A, B, x, y = Fr(a, 100), Fr(b, 100), Fr(p, 100), Fr(r, 100); hd = T[0] + '. '; A1_, B1_ = A * x, B * y; A0, B0 = A * (1 - x), B * (1 - y); n = T[4]
    if f == 0: V = A1_ + B1_; q = T[0][:-2] + '랐을 때, ' + T[1] + ' 확률은?'; w = [((x + y) / 2, '두 비율의 평균을 구했다.', CF), (A1_, f'{n}인 경우만 구했다.', CA), (x + y, '전체에서 차지하는 비율을 곱하지 않고 더했다.', MS), (1 - V, '반대의 경우가 일어날 확률을 구했다.', DR)]; s = r'$@A\times@x+@B\times@y=@V$이다.'
    elif f == 1: V = A1_ / (A1_ + B1_); d = A1_ + B1_; q = hd + T[2] + ' 확률은?'; w = [(A1_, '조건이 일어날 확률로 나누지 않았다.', '분모 혼동'), (x, '조건과 구하는 사건을 바꾸었다.', '분모 혼동'), (1 - V, f'{n}이 아닐 확률을 구했다.'.replace('편지이 ', '편지가 '), DR), (x / (x + y), '전체에서 차지하는 비율을 쓰지 않았다.', CN)]; s = r'조건이 일어날 확률은 $@A\times@x+@B\times@y=@d$이고, 그중 ' + n + r'인 부분은 $@{A1_}$이다. 나누면 $@V$이다.'
    else: V = A0 / (A0 + B0); d = A0 + B0; q = hd + T[3] + ' 확률은?'; w = [(A1_ / (A1_ + B1_), '반대의 조건에서 구했다.', DR), (A0, '조건이 일어날 확률로 나누지 않았다.', '분모 혼동'), (1 - x, '조건과 구하는 사건을 바꾸었다.', '분모 혼동'), (A, '주어진 조건을 쓰지 않았다.', CN)]; u, z = 1 - x, 1 - y; s = r'조건이 일어날 확률은 $@A\times@u+@B\times@z=@d$이고, 그중 ' + n + r'인 부분은 $@{A0}$이다. 나누면 $@V$이다.'
    if V.denominator > 60: raise Reject
    return pq(g, O(locals(), w=w, v=f, lv=[2, 4, 4][f], q=q, val=V, sol=s, key='전체에서 차지하는 비율과 그 안에서의 비율을 곱해 두 경우를 더한 것이 분모이다.', app='전체를 100으로 놓고 표를 만들면 개수의 비로 풀 수 있다.', **PQ))


# ── 확률분포 ───────────────────────────────────────────────
def EV(d):
    e = sum(Fr(x) * p for x, p in d.items()); return e, sum(Fr(x)**2 * p for x, p in d.items()) - e * e


@tpl(G3, A3, DS, 3, '확률변수를 직접 만드는 평균과 분산', sa=True, w=1.2)
def maxball(g):
    f = g.randrange(5)
    if f in (0, 1):
        n = g.randint(4, 6); N = comb(n, 2); h = (lambda a, b: b) if f == 0 else (lambda a, b: b - a); C = Counter(h(a, b) for a, b in combinations(range(1, n + 1), 2)); q = r'$1$부터 $@n$까지의 자연수가 하나씩 적힌 @n개의 공이 들어 있는 주머니에서 임의로 2개의 공을 동시에 꺼낼 때, 꺼낸 공에 적힌 두 수 ' + ('중 큰 수' if f == 0 else '의 차').replace('의 차', '의 차') + r'를 확률변수 $X$라 하자. '; q = q.replace('두 수 의', '두 수의').replace('차를', '차를')
    elif f == 2:
        a, b = g.randint(2, 5), g.randint(2, 5); r = g.choice([2, 3]); n = a + b; N = comb(n, r); C = Counter({k: comb(a, k) * comb(b, r - k) for k in range(r + 1) if comb(a, k) * comb(b, r - k)}); q = r'흰 공 @a개와 검은 공 @b개가 들어 있는 주머니에서 임의로 @r개의 공을 동시에 꺼낼 때, 꺼낸 흰 공의 개수를 확률변수 $X$라 하자. '
    elif f == 3:
        tn = g.choice([6, 3, 4, 5, 7]); N = tn * tn; k = g.randrange(2); C = Counter((max if k == 0 else (lambda a, b: abs(a - b)))(a, b) for a, b in product(range(1, tn + 1), repeat=2)); q = ('한 개의 주사위를 두 번 던져 나온 두 눈의 수' if tn == 6 else r'$1$부터 $@{tn}$까지의 자연수가 하나씩 적힌 @{tn}개의 공이 들어 있는 주머니에서 임의로 한 개의 공을 꺼내어 적힌 수를 확인하고 다시 넣는 시행을 두 번 할 때, 꺼낸 공에 적힌 두 수') + (' 중 작지 않은 수' if k == 0 else '의 차') + r'를 확률변수 $X$라 하자. '
    else:
        a, b, c = g.choice([(1, 2, 3), (2, 1, 1), (3, 2, 1), (1, 1, 2), (2, 2, 1), (1, 3, 2), (2, 1, 3), (1, 2, 2)]); vs = g.choice([(1, 2, 3), (0, 1, 2), (1, 2, 4), (0, 2, 4), (1, 3, 5)]); N = a + b + c; C = Counter(dict(zip(vs, (a, b, c)))); x, y, z = vs; q = r'숫자 $@x$가 적힌 공 @a개, $@y$가 적힌 공 @b개, $@z$가 적힌 공 @c개가 들어 있는 주머니에서 임의로 한 개의 공을 꺼낼 때, 공에 적힌 수를 확률변수 $X$라 하자. '
    d = {k: Fr(v, N) for k, v in sorted(C.items())}; E, W = EV(d); must(sum(d.values()) == 1); w0 = g.randrange(2) if f in (2, 4) or f in (0, 1) else 0; V = [E, W][w0]; M2 = W + E * E; E2 = sqp(E); av = Fr(sum(d), len(d)); t = [r'$\mathrm{E}(X)$', r'$\mathrm{V}(X)$'][w0]
    if V.denominator > 100: raise Reject
    ks = ', '.join(map(str, d)); ps = ', '.join(F(p) for p in (Fr(v, N) for v in (C[k] for k in d))); s = r'$X$가 갖는 값은 $@{ks}$이고 그 확률은 차례로 $@{ps}$이다. '
    w = [(av, '$X$가 갖는 값들의 확률이 모두 같다고 보았다.', CF), (M2, '$\\mathrm{E}(X^2)$의 값을 구했다.', DR), (W, '분산을 답했다.', DR)] if w0 == 0 else [(E, '평균을 답했다.', DR), (M2, '평균의 제곱을 빼지 않았다.', MS), (M2 - E, '평균을 제곱하지 않고 뺐다.', '공식 혼동')]
    s += r'값과 확률을 곱해 더하면 $\mathrm{E}(X)=@E$이다.' if w0 == 0 else r'$\mathrm{E}(X)=@E,\; \mathrm{E}(X^2)=@{M2}$이므로 $\mathrm{V}(X)=@{M2}-@{E2}=@W$이다.'
    if f == 3: s = r'$X=k$인 경우의 수를 표로 세면 $k=' + ks + '$일 때 차례로 $' + ', '.join(str(C[k]) for k in d) + r'$가지이다. 값과 확률을 곱해 더하면 $\mathrm{E}(X)=@E$이다.'
    return O(locals(), w=w, v=f'{f}{w0}' if f != 3 else f'3{k}', lv=[3, 3, 3, 3, 2][f] + w0, q=q + t + '의 값은?', val=V, sol=s, key='확률분포를 표로 만든 뒤 $\\mathrm{E}(X)=\\sum xp$, $\\mathrm{V}(X)=\\mathrm{E}(X^2)-\\{\\mathrm{E}(X)\\}^2$을 쓴다.', app='확률의 합이 1인지 확인한 다음 평균을 구한다.')


@tpl(G3, A3, DS, 3, '확률변수 aX+b의 평균과 분산', sa=True)
def linvar(g):
    f = g.randrange(4); m = nz(g, -3, 8); sd = g.randint(1, 5); v = sd * sd; a = g.choice([2, 3, 4, -2, -3]); b = nz(g, -6, 9); X2 = v + m * m
    if f == 0: V = abs(a) * sd; q = r'확률변수 $X$에 대하여 $\mathrm{E}(X)=@m,\; \mathrm{E}(X^2)=@{X2}$일 때, $\sigma(@*aX@+b)$의 값은?'; vv = a * a * v; w = [(vv, '분산을 구하고 제곱근을 구하지 않았다.', DR), (abs(a) * sd + b, f'상수 ${b}$를 더했다.'.replace('를 더', '를 더'), '공식 혼동'), (sd, f'${a}$배 한 것을 쓰지 않았다.', MS), (abs(a) * v, '제곱근을 구하지 않은 분산에 곱했다.', '공식 혼동')]; s = r'$\mathrm{V}(X)=@{X2}-@!m^2=@v$이므로 $\sigma(X)=@{sd}$이다. $\sigma(@*aX@+b)=' + str(abs(a)) + r'\times@{sd}=@V$이다.'
    elif f == 1: p, r = a * m + b, a * a * v; V = a + b; a = abs(a); p = a * m + b; V = a + b; q = r'확률변수 $X$에 대하여 $\mathrm{E}(X)=@m,\; \mathrm{V}(X)=@v$이다. 확률변수 $Y=aX+b$에 대하여 $\mathrm{E}(Y)=@p,\; \mathrm{V}(Y)=@r$일 때, $a+b$의 값은? (단, $a>0$이고 $b$는 상수이다.)'; w = [(a * a + p - a * a * m, '분산이 $a$배가 된다고 보았다.', '공식 혼동'), (a, '$a$의 값만 구했다.', DR), (b, '$b$의 값만 구했다.', DR), (a * b, '합이 아니라 곱을 구했다.', DR)]; s = r'$@va^2=@r$에서 $a=@a$, $@*ma+b=@p$에서 $b=@b$이다. 합은 $@V$이다.' if m not in (1, -1) else r'$@va^2=@r$에서 $a=@a$, $\mathrm{E}(Y)=@!m\times@a+b=@p$에서 $b=@b$이다. 합은 $@V$이다.'; s = s.replace('@va^2', 'a^2' if v == 1 else '@va^2')
    elif f == 2: V = X2; r, p = a * a * v, a * m + b; q = r'확률변수 $X$에 대하여 $\mathrm{E}(@*aX@+b)=@p,\; \mathrm{V}(@*aX@+b)=@r$일 때, $\mathrm{E}(X^2)$의 값은?'; w = [(v, '$\\mathrm{V}(X)$의 값을 구했다.', DR), (m * m, '평균의 제곱만 구했다.', MS), (Fr(r, abs(a)) + m * m, f'분산을 ${a}^2$이 아니라 절댓값으로 나누었다.'.replace(f'{a}^2', f'({a})^2' if a < 0 else f'{a}^2'), '공식 혼동'), (v - m * m, '평균의 제곱을 더하지 않고 뺐다.', SG)]; s = r'$\mathrm{E}(X)=@m$이고 $\mathrm{V}(X)=\dfrac{@r}{@!a^2}=@v$이다. $\mathrm{E}(X^2)=\mathrm{V}(X)+\{\mathrm{E}(X)\}^2=@V$이다.'
    else: c = nz(g, -3, 6, (0, m)); V = v + (m - c)**2; q = r'확률변수 $X$에 대하여 $\mathrm{E}(X)=@m,\; \mathrm{V}(X)=@v$일 때, 확률변수 $(X@+{nc})^2$의 평균은?'; nc = -c; w = [((m - c)**2, '$X$의 평균을 넣고 제곱했다.', CF), (v, '분산이 그대로라고 보았다.', CF), (X2 - c * c, '$\\mathrm{E}(X^2)$에서 상수의 제곱만 뺐다.', '전개 실수'), (v + (m + c)**2, '가운데 항의 부호를 놓쳤다.', SG)]; d = m - c; d2 = d * d; s = r'$\mathrm{E}(X@+{nc})=@d$이고 $\mathrm{V}(X@+{nc})=@v$이다. 제곱의 평균은 분산과 평균의 제곱의 합이므로 $@v+@{d2}=@V$이다.'
    return O(locals(), w=w, v=f, lv=[2, 3, 3, 4][f], q=q, val=V, sol=s, lo=0, key='$\\mathrm{E}(aX+b)=a\\mathrm{E}(X)+b,\\; \\mathrm{V}(aX+b)=a^2\\mathrm{V}(X)$', app='더하는 상수는 분산과 표준편차를 바꾸지 않는다.')


@tpl(G3, A3, DS, 3, '확률분포표의 미지수 둘', sa=True, w=1.2)
def disttwo(g):
    k = g.choice([3, 4]); xs = g.choice({3: [(0, 1, 2), (1, 2, 3), (0, 2, 4), (1, 2, 4), (-1, 0, 1), (0, 1, 3)], 4: [(0, 1, 2, 3), (1, 2, 3, 4), (0, 1, 2, 4), (-1, 0, 1, 2), (0, 2, 4, 6)]}[k]); D = g.choice([6, 8, 10, 12]); cut = sorted(g.sample(range(1, D), k - 1)); ps = [Fr(b - a, D) for a, b in zip([0] + cut, cut + [D])]; i, j = sorted(g.sample(range(k), 2)); a, b = ps[i], ps[j]; d = dict(zip(xs, ps)); E, W = EV(d); f = g.randrange(3)
    if xs[i] == xs[j] or a == b: raise Reject
    cell = [('$a$' if t == i else '$b$' if t == j else M(F(p))) for t, p in enumerate(ps)]; fig = table(['$X$', *(f'${x}$' for x in xs), '합계'], [['$\\mathrm{P}(X=x)$', *cell, '$1$']])
    r = 1 - sum(p for t, p in enumerate(ps) if t not in (i, j)); r2 = E - sum(x * p for t, (x, p) in enumerate(zip(xs, ps)) if t not in (i, j)); L = co(xs[i], 'a', True) + co(xs[j], 'b', xs[i] == 0)
    V = [a * b, W, abs(a - b)][f]; M2 = W + E * E; E2 = sqp(E); t = [r'$ab$의 값은?', r'$\mathrm{V}(X)$의 값은?', r'$|a-b|$의 값은?'][f]
    w = [[(r, '두 수의 합을 구했다.', DR), (a, '$a$의 값만 구했다.', DR), (b, '$b$의 값만 구했다.', DR), (r / 2 * r / 2, '두 확률이 서로 같다고 보았다.', CF)], [(M2, '평균의 제곱을 빼지 않았다.', MS), (M2 - E, '평균을 제곱하지 않고 뺐다.', '공식 혼동'), (E, '평균을 답했다.', DR)], [(r, '두 수의 합을 구했다.', DR), (max(a, b), '큰 값만 구했다.', DR), (min(a, b), '작은 값만 구했다.', DR), (0, '두 확률이 서로 같다고 보았다.', CF)]][f]
    return O(locals(), w=w, v=f, lv=3, fig=fig, q=r'확률변수 $X$의 확률분포를 표로 나타내면 다음과 같다. $\mathrm{E}(X)=@E$일 때, ' + t + ' (단, $a, b$는 상수이다.)', val=V, sol=r'확률의 합이 1이므로 $a+b=@r$이고, 평균에서 $@L=@{r2}$이다. $a=@a,\; b=@b$이다.' + ['', r' $\mathrm{E}(X^2)=@{M2}$이므로 분산은 $@{M2}-@{E2}=@V$이다.', ''][f] + ('' if f == 1 else ' 구하는 값은 $@V$이다.'), key='확률의 합이 1이라는 식과 평균에 관한 식을 함께 푼다.', app='미지수가 둘이면 식도 둘이 필요하다.', lo=0)


@tpl(G3, A3, DS, 4, '식으로 주어진 확률분포', sa=True)
def distmake(g):
    f = g.randrange(4)
    if f == 0: n = g.randint(3, 7); N = n * (n + 1) // 2; d = {k: Fr(k, N) for k in range(1, n + 1)}; e = r'ck'; q = r'확률변수 $X$가 갖는 값이 $1$부터 $@n$까지의 자연수이고 $\mathrm{P}(X=k)=ck\;(k=@{sn})$'; sn, sp = seq_(n), seq_(n, '+'); c = Fr(1, N); s0 = r'$c(@{sp})=@Nc=1$에서 $c=@c$이다.'
    elif f == 1: n = g.randint(3, 8); c = Fr(n + 1, n); d = {k: c / (k * (k + 1)) for k in range(1, n + 1)}; q = r'확률변수 $X$가 갖는 값이 $1$부터 $@n$까지의 자연수이고 $\mathrm{P}(X=k)=\dfrac{c}{k(k+1)}\;(k=@{sn})$'; sn = seq_(n); n1 = n + 1; s0 = r'$c\left(1-\dfrac1{@{n1}}\right)=1$에서 $c=@c$이다.'
    elif f == 2: n = g.randint(3, 5); N = 2**n - 1; c = Fr(2**(n - 1), N); d = {k: c / 2**(k - 1) for k in range(1, n + 1)}; q = r'확률변수 $X$가 갖는 값이 $1$부터 $@n$까지의 자연수이고 $\mathrm{P}(X=k+1)=\dfrac12\mathrm{P}(X=k)\;(k=' + seq_(n - 1) + ')$'; s0 = r'$\mathrm{P}(X=1)=c$라 하면 $c\left(1+\dfrac12+\cdots\right)=\dfrac{@N}{' + str(2**(n - 1)) + r'}c=1$에서 $c=@c$이다.'
    else: n = g.randint(2, 4); a = n + 1; tot = sum(a - abs(k) for k in range(-n, n + 1)); c = Fr(1, tot); d = {k: c * (a - abs(k)) for k in range(-n, n + 1)}; q = r'확률변수 $X$가 갖는 값이 $-@n$부터 $@n$까지의 정수이고 $\mathrm{P}(X=k)=c(@a-|k|)$'; s0 = r'모든 확률을 더하면 $@{tot}c=1$에서 $c=@c$이다.'
    must(sum(d.values()) == 1); E, W = EV(d); h = g.randrange(2); q += r'일 때, '
    if h == 0:
        j = g.choice(sorted(d)[1:-1]); V = sum(p for x, p in d.items() if x >= j); q += r'$\mathrm{P}(X\ge@j)$의 값은?'; w = [(1 - V, f'${j}$보다 작은 값을 가질 확률을 구했다.', DR), (V - d[j], f'$X={j}$인 경우를 빠뜨렸다.', '경계'), (d[j], f'$X={j}$일 확률만 구했다.', DR), (Fr(sum(1 for x in d if x >= j), len(d)), '모든 값의 확률이 같다고 보았다.', CF)]; s = s0 + r' $X\ge@j$인 확률을 더하면 $@V$이다.'
    elif f == 3: V = W; q += r'$\mathrm{V}(X)$의 값은?'; w = [(0, '평균을 답했다.', DR), (Fr(sum(x * x for x in d), len(d)), '모든 값의 확률이 같다고 보았다.', CF), (W / 2, '양수인 값만 더했다.', CA), (c, '$c$의 값을 답했다.', DR)]; s = s0 + r' 확률이 $k$와 $-k$에서 같으므로 평균은 0이고, $\mathrm{V}(X)=\mathrm{E}(X^2)=@V$이다.'
    else: V = E; q += r'$\mathrm{E}(X)$의 값은?'; w = [(Fr(sum(d), len(d)), '모든 값의 확률이 같다고 보았다.', CF), (c, '$c$의 값을 답했다.', DR), (W + E * E, '$\\mathrm{E}(X^2)$의 값을 구했다.', DR), (W, '분산을 답했다.', DR)]; s = s0 + r' 값과 확률을 곱해 더하면 $\mathrm{E}(X)=@V$이다.'
    if V.denominator > 200: raise Reject
    return O(locals(), w=w, v=f'{f}{h}', lv=[3, 4][h], q=q + ' (단, $c$는 상수이다.)' * (f != 2), val=V, sol=s, lo=0, **({'hi': 1} if h == 0 else {}), key='확률의 합이 1이라는 식으로 상수를 먼저 정한다.', app='값이 많지 않으면 확률을 모두 적어 표로 만든다.')


@tpl(G3, A3, DS, 3, '이항분포의 활용', sa=True, w=1.2)
def binuse(g):
    f = g.randrange(4)
    if f == 0:
        t, p = g.choice([('3의 배수의 눈이', Fr(1, 3)), ('5 이상의 눈이', Fr(1, 3)), ('6의 눈이', Fr(1, 6)), ('4 이하의 눈이', Fr(2, 3)), ('짝수의 눈이', Fr(1, 2))]); n = g.randint(2, 12) * 6; a, b = g.choice([(100, 50), (200, 100), (300, 100), (500, 200), (100, 20)]); r = 1 - p; E = n * p; F1 = int(E); V = a * F1 - b * (n - F1); m = n - F1
        if V <= 0: raise Reject
        q = r'한 개의 주사위를 한 번 던질 때마다 ' + t + r' 나오면 @a점을 얻고, 그렇지 않으면 @b점을 잃는 게임이 있다. 주사위를 @n번 던져 얻는 점수의 평균은? (단, 처음 점수는 0점이다.)'; w = [(a * F1, '잃는 점수를 빼지 않았다.', MS), (a * F1 + b * m, '잃는 점수를 더했다.', SG), (F1, f'{t} 나오는 횟수의 평균을 답했다.', DR), ((a - b) * F1, '나머지 횟수에서 잃는 점수를 같은 횟수로 계산했다.', CN)]; s = r'나오는 횟수 $X$는 이항분포 $\mathrm{B}\left(@n,@p\right)$를 따르므로 $\mathrm{E}(X)=@{F1}$이다. 점수는 $@aX-@b(@n-X)$이므로 평균은 $@a\times@{F1}-@b\times@m=@V$이다.'; dd = dict(step=100 if V > 1000 else 50)
    elif f == 1:
        p = g.choice([Fr(1, 2), Fr(1, 3), Fr(1, 4), Fr(2, 3)]); r = 1 - p; V = g.randint(5, 25); c = Fr((V - 1) * p, 2 * r)
        if c.denominator > 2 or c == 1: raise Reject
        k = V - 1; o = p / r; q = r'확률변수 $X$가 이항분포 $\mathrm{B}\left(n,@p\right)$를 따르고 $\mathrm{P}(X=2)=@c\,\mathrm{P}(X=1)$일 때, 자연수 $n$의 값은?'; w = [(Fr(2 * c * r, p), '$n-1$의 값을 답했다.', DR), (Fr(2 * c * p, r) + 1, '$p$와 $1-p$를 바꾸어 썼다.', CF), (Fr(c * r, p) + 1, '${}_n\\mathrm{C}_2$에서 2로 나누지 않았다.', '공식 혼동'), (V + 1, '$n-1$이 아니라 $n+1$로 보고 풀었다.', SG)]; s = r'$\dfrac{n(n-1)}2p^2(1-p)^{n-2}=@c\times np(1-p)^{n-1}$에서 $\dfrac{n-1}2\times@p=@c\times@r$이다. $n=@V$이다.'; dd = {}
        must(close(comb(V, 2) * p**2 * r**(V - 2), c * V * p * r**(V - 1), 1e-12))
    elif f == 2: p = g.choice([Fr(1, 2), Fr(1, 3), Fr(1, 4), Fr(2, 3), Fr(1, 5)]); n = p.denominator**2 * g.randint(1, 5); r = 1 - p; E, W = n * p, n * p * r; V = W + E * E; q = r'확률변수 $X$가 이항분포 $\mathrm{B}\left(@n,@p\right)$를 따를 때, $\mathrm{E}(X^2)$의 값은?'; w = [(E * E, '분산을 더하지 않았다.', MS), (W, '분산을 답했다.', DR), (E + W, '평균을 제곱하지 않고 더했다.', '공식 혼동'), (E * E - W, '분산을 더하지 않고 뺐다.', SG)]; s = r'$\mathrm{E}(X)=@E,\; \mathrm{V}(X)=@W$이므로 $\mathrm{E}(X^2)=@W+@E^2=@V$이다.'; dd = {}
    else:
        n = g.randint(2, 9) * 4; u, d_ = g.choice([(2, 1), (3, 1), (3, 2), (4, 1), (1, 1)]); h = n // 2; a = u + d_; V = Fr(a * a * n, 4); q = r'수직선의 원점에 점 $\mathrm{P}$가 있다. 한 개의 동전을 던져 앞면이 나오면 점 $\mathrm{P}$를 양의 방향으로 @u만큼, 뒷면이 나오면 음의 방향으로 @{d_}만큼 이동시킨다. 동전을 @n번 던진 뒤의 점 $\mathrm{P}$의 좌표를 $Y$라 할 때, $\mathrm{V}(Y)$의 값은?'; vx = n // 4; b = d_ * n; w = [(vx, '앞면이 나오는 횟수의 분산을 답했다.', DR), (a * vx, f'${a}$를 제곱하지 않고 곱했다.', '공식 혼동'), ((u - d_)**2 * vx, '두 이동 거리를 더하지 않고 뺐다.', SG), (Fr((u - d_) * n, 2), '평균을 답했다.', DR)]; s = r'앞면이 나오는 횟수를 $X$라 하면 $\mathrm{V}(X)=@n\times\dfrac12\times\dfrac12=@{vx}$이다. $Y=@uX-@{d_}(@n-X)=@aX-@b$이므로 $\mathrm{V}(Y)=@a^2\times@{vx}=@V$이다.'.replace('@uX', 'X' if u == 1 else '@uX').replace('@{d_}(', '(' if d_ == 1 else '@{d_}('); dd = {}
    return O(locals(), w=w, v=f, lv=[3, 4, 2, 4][f], q=q, val=V, sol=s, lo=0, key='$X$가 $\\mathrm{B}(n,p)$를 따르면 $\\mathrm{E}(X)=np,\\; \\mathrm{V}(X)=np(1-p)$이다.', app='묻는 양을 횟수 $X$의 일차식으로 먼저 쓴다.', **dd)


# ── 정규분포 ───────────────────────────────────────────────
def zval(kind, a, b=None):
    """확률 값과 풀이 식. kind: 'ge' Z≥a, 'le' Z≤a, 'in' a≤Z≤b (a, b는 '1.0' 꼴의 글자, 음수 가능)"""
    q = lambda z: Fr(Z[z.lstrip('-')]); h = Fr(1, 2)
    if kind == 'le': kind, a = 'ge', a[1:] if a[0] == '-' else '-' + a; flip = 1
    if kind == 'ge': return (h + q(a), f'0.5+{Z[a[1:]]}') if a[0] == '-' else (h - q(a), f'0.5-{Z[a]}')
    if a[0] == '-' and b[0] == '-': a, b = b[1:], a[1:]
    if a[0] == '-': return q(a) + q(b), f'{Z[a[1:]]}+{Z[b]}'
    return q(b) - q(a), f'{Z[b]}-{Z[a]}'


@tpl(G3, A3, NM, 4, '이항분포를 정규분포로 어림하기', w=1.3)
def binnorm(g):
    n, p, sd = g.choice([(100, Fr(1, 2), 5), (400, Fr(1, 2), 10), (144, Fr(1, 2), 6), (64, Fr(1, 2), 4), (180, Fr(1, 6), 5), (720, Fr(1, 6), 10), (450, Fr(1, 3), 10), (72, Fr(1, 3), 4), (162, Fr(1, 3), 6), (192, Fr(1, 4), 6), (48, Fr(1, 4), 3), (432, Fr(1, 4), 9), (150, Fr(2, 5), 6), (600, Fr(2, 5), 12), (100, Fr(1, 5), 4), (400, Fr(1, 5), 8), (225, Fr(1, 5), 6), (100, Fr(1, 10), 3), (400, Fr(1, 10), 6), (900, Fr(1, 10), 9), (72, Fr(2, 3), 4), (100, Fr(4, 5), 4), (100, Fr(9, 10), 3), (256, Fr(1, 2), 8)]); m = int(n * p); r = 1 - p; pc = int(p * 100) if (p * 100).denominator == 1 else 0
    ctx = [('어느 회사에서 만든 제품은 한 개마다 불량품일 확률이 $@p$이다. 이 회사에서 만든 제품 중에서 임의로 고른 @n개', '불량품의 개수', '개')] if p <= Fr(1, 5) else []
    ctx += [('어느 고등학교 학생이 하루에 물을 1 L 넘게 마실 확률은 $@p$이다. 이 학교 학생 중에서 임의로 고른 @n명', '하루에 물을 1 L 넘게 마시는 학생의 수', '명')] if n <= 450 else []
    ctx += [('한 번 던질 때마다 성공할 확률이 $@p$인 농구 선수가 자유투를 @n번 던질 때', '성공하는 횟수', '번'), (f'어느 지역의 주민은 {pc}%가 걸어서 출근한다. 이 지역의 주민 중에서 임의로 고른 @n명' if pc else '어느 씨앗의 싹이 틀 확률은 $@p$이다. 이 씨앗 @n개를 심었을 때', '걸어서 출근하는 사람의 수' if pc else '싹이 트는 씨앗의 수', '명' if pc else '개')]
    hd, what, u = g.choice(ctx); f = g.randrange(3); z1, z2 = sorted(g.sample([k for k in Z if (float(k) * sd).is_integer()] or ['1.0', '2.0'], 2)); s1 = g.choice(['', '-']); X = lambda z: int(m + float(z) * sd)
    if f == 0: a = s1 + z1; k = X(a); V, e = zval('ge', a); c = f'@k{u} 이상'; zz = f'Z\\ge{float(a):g}'
    elif f == 1: a = s1 + z1; k = X(a); V, e = zval('le', a); c = f'@k{u} 이하'; zz = f'Z\\le{float(a):g}'
    else: a, b = g.choice([('-' + z1, z2), ('-' + z2, z1), (z1, z2), ('-' + z2, '-' + z1)]); k, l = X(a), X(b); V, e = zval('in', a, b); c = f'@k{u} 이상 @l{u} 이하'; zz = f'{float(a):g}\\le Z\\le{float(b):g}'
    q1, q2 = Fr(Z[z1]), Fr(Z[z2]); w = zpool(V, [(1 - V, '반대쪽 구간의 확률을 구했다.', '구간 오류'), (q1, '0부터의 확률을 그대로 답했다.', '구간 오류')] if f < 2 else [(abs(q2 - q1) if V == q1 + q2 else q1 + q2, '두 구간의 확률을 더할지 뺄지를 바꾸었다.', '구간 오류'), (q2, '한쪽 구간만 구했다.', '구간 오류'), (Fr(1, 2) - q1, '한쪽 끝에 관한 조건을 쓰지 않았다.', '구간 오류')])
    in_ = hd + (' 중에서 ' if hd.endswith(('개', '명')) else ', ') + f'{what}가'.replace('횟수가', '횟수가') + ' ' + c + '일 확률을 표준정규분포표를 이용하여 구한 것은?'
    return O(locals(), w=w, v=f, lv=3 + (f == 2), fig=ZT, q=in_, val=V, tex=d4, step=Fr(5), hi=1, lo=Fr(1, 9999), sol=r'확률변수 $X$는 이항분포 $\mathrm{B}\left(@n,@p\right)$를 따르고 평균은 $@m$, 표준편차는 $\sqrt{@n\times@p\times@r}=@{sd}$이다. $n$이 충분히 크므로 $\mathrm{P}(@{zz})=@e=' + d4(V) + '$이다.', key='$n$이 충분히 크면 $\\mathrm{B}(n,p)$는 $\\mathrm{N}(np,\\,np(1-p))$에 가까워진다.', app='평균 $np$와 표준편차 $\\sqrt{np(1-p)}$를 먼저 적고 표준화한다.')


@tpl(G3, A3, NM, 3, '정규분포 곡선의 비교')
def normbogi(g):
    a, b = g.choice([(0, 3), (0, 2.6), (0, 2.2)]); s1, s2 = g.choice([(1, 1.6), (1.6, 1), (1, 2), (2, 1), (1.2, 1.2)]); f = lambda m, s: (lambda x: math.exp(-((x - m) / s)**2 / 2) / s); hi = 1 / min(s1, s2); pl = Plot(a - 3 * s1 if a - 3 * s1 < b - 3 * s2 else b - 3 * s2, max(b + 3 * s2, a + 3 * s1), -.05 * hi, 1.18 * hi, 290, 150, (12, 12, 26, 12)); x0, x1 = pl.r[0], pl.r[1]
    pl.seg(x0, 0, x1, 0, 'ln'); pl.curve(f(a, s1), x0, x1, 'c1', n=110).curve(f(b, s2), x0, x1, 'c2', n=110); pl.seg(a, 0, a, 1 / s1, 'ds').seg(b, 0, b, 1 / s2, 'ds'); pl.text(a, 0, 'm₁', dy=15).text(b, 0, 'm₂', dy=15); pl.text(a, 1 / s1, 'A', dy=-6, dx=-7).text(b, 1 / s2, 'B', dy=-6, dx=7); fig = pl.out('두 정규분포의 확률밀도함수의 그래프 A와 B')
    ph = lambda z: .5 * (1 + math.erf(z / 2**.5)); c = '작다' if s1 < s2 else '크다' if s1 > s2 else '같다'; L = 'P'
    pool = [('$m_1<m_2$이다.', 1, '정규분포 곡선은 평균에서 가장 높고, A의 꼭대기가 B의 꼭대기보다 왼쪽에 있다.'),
            (r'$\sigma_1<\sigma_2$이다.', int(s1 < s2), {'작다': '표준편차가 작을수록 곡선이 높고 좁다. 더 높은 A의 표준편차가 더 작다.', '크다': '표준편차가 클수록 곡선이 낮고 넓다. 더 낮은 A의 표준편차가 더 크다.', '같다': '두 곡선의 모양이 같으므로 표준편차가 서로 같다.'}[c]),
            (r'$\mathrm{P}(X\le m_1)=\mathrm{P}(Y\ge m_2)$이다.', 1, '두 확률은 모두 평균을 경계로 한 절반이므로 0.5로 같다.'),
            (r'$\mathrm{P}(X\ge m_2)=\mathrm{P}(Y\le m_1)$이다.', int(s1 == s2), '두 구간은 평균까지의 거리가 같으므로 표준화한 값은 표준편차로 정해진다. 표준편차가 ' + ('같으므로 두 확률도 같다.' if s1 == s2 else '다르므로 두 확률도 다르다.')),
            (r'$\mathrm{P}(m_1\le X\le m_2)>\mathrm{P}(m_1\le Y\le m_2)$이다.', int(s1 < s2), '구간의 길이가 같으므로 표준편차가 작은 쪽의 확률이 더 크다. ' + ('A의 표준편차가 더 작다.' if s1 < s2 else 'B의 표준편차가 더 작다.' if s1 > s2 else '여기서는 표준편차가 같아 두 확률이 같다.')),
            (r'$\mathrm{P}(X\ge m_2)<0.5$이다.', 1, '$m_2$가 $X$의 평균 $m_1$보다 크므로 오른쪽 부분은 절반보다 작다.'),
            (r'$\mathrm{P}(Y\ge m_1)<0.5$이다.', 0, '$m_1$이 $Y$의 평균 $m_2$보다 작으므로 오른쪽 부분은 절반보다 크다.'),
            (r'곡선 A와 $x$축 사이의 넓이는 곡선 B와 $x$축 사이의 넓이보다 크다.', 0, '확률밀도함수의 그래프와 $x$축 사이의 넓이는 언제나 1이다.'),
            (r'$\mathrm{P}(m_1-\sigma_1\le X\le m_1+\sigma_1)$의 값은 $\mathrm{P}(m_2-\sigma_2\le Y\le m_2+\sigma_2)$의 값과 같다.', 1, '표준화하면 두 확률 모두 $\\mathrm{P}(-1\\le Z\\le1)$이다.')]
    pk = g.sample(pool, 3)
    return dict(v=0 if s1 != s2 else 1, fig=fig, q=r'두 확률변수 $X, Y$가 각각 정규분포 $\mathrm{N}(m_1,\sigma_1^2),\; \mathrm{N}(m_2,\sigma_2^2)$을 따르고, 그림의 두 곡선 A, B는 각각 $X, Y$의 확률밀도함수의 그래프이다. ' + ('두 곡선은 평행이동하면 겹쳐진다. ' if s1 == s2 else '') + '〈보기〉에서 옳은 것만을 있는 대로 고른 것은?', bogi=[(t, bool(o), w, '그래프 해석') for t, o, w in pk], key='평균은 곡선의 위치를, 표준편차는 곡선의 높이와 폭을 정한다.', app='확률은 넓이이므로 곡선 아래의 넓이로 비교한다.')


@tpl(G3, A3, NM, 4, '상위 몇 %와 최저 점수', sa=True, w=1.2)
def cutoff(g):
    f = g.randrange(4); z = g.choice(['0.5', '1.0', '1.5', '2.0']); q0 = Fr(Z[z]); tail = Fr(1, 2) - q0; sd = g.choice([4, 6, 8, 10, 12, 14, 16, 20]); m = g.randint(50, 75) if sd < 14 else g.randint(100, 180); zf = Fr(z); pc = f'{float(tail * 100):g}'; pt = d4(tail)
    if (zf * sd).denominator > 1: raise Reject
    zd = zf * sd
    if f == 0: ctx = g.choice(['어느 시험의 점수', '어느 대회 참가자의 점수']); V = m + zd; q = ctx + r'는 평균이 $@m$점, 표준편차가 $@{sd}$점인 정규분포를 따른다. 상위 @{pc}% 이내에 들기 위한 최저 점수는? (단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(0\le Z\le@z)=' + Z[z] + '$로 계산한다.)'; w = [(m - zd, '평균보다 낮은 쪽에서 구했다.', SG), (m + sd, '표준화한 값을 1로 보았다.' if z != '1.0' else '계산을 끝내지 않았다.', ZE), (m + sd * 2, '표준화한 값을 2로 보았다.' if z != '2.0' else '계산을 끝내지 않았다.', ZE), (zd, '평균을 더하지 않았다.', MS)]; s = r'최저 점수를 $a$라 하면 $\mathrm{P}(X\ge a)=@{pt}=0.5-' + Z[z] + r'$이므로 $\dfrac{a-@m}{@{sd}}=@z$이다. $a=@V$이다.'
    elif f == 1: V = m - zd; it, u = g.choice([('어느 농장에서 수확한 복숭아 한 개의 무게', 'g'), ('어느 회사에서 만든 전구 한 개의 수명', '시간'), ('어느 공장에서 만든 음료 한 병의 용량', 'mL')]); m = m * 10; sd = sd * 2; zd = zf * sd; V = m - zd; q = J(it, '은/는') + r' 평균이 $@m$' + u + r', 표준편차가 $@{sd}$' + u + r'인 정규분포를 따른다. 그 값이 $a$' + u + r' 이하인 것이 전체의 @{pc}%일 때, 상수 $a$의 값은? (단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(0\le Z\le@z)=' + Z[z] + '$로 계산한다.)'; w = [(m + zd, '평균보다 큰 쪽에서 구했다.', SG), (m - sd, '표준화한 값을 $-1$로 보았다.' if z != '1.0' else '계산을 끝내지 않았다.', ZE), (m - 2 * sd, '표준화한 값을 $-2$로 보았다.' if z != '2.0' else '계산을 끝내지 않았다.', ZE)]; s = r'$\mathrm{P}(X\le a)=@{pt}=0.5-' + Z[z] + r'$이므로 $\dfrac{a-@m}{@{sd}}=-@z$이다. $a=@V$이다.'
    elif f == 2:
        N = g.choice([1000, 2000, 5000, 10000]); up = g.randrange(2); V = N * tail; k = m + zd if up else m - zd
        if V.denominator > 1 or V > 3500: raise Reject
        V = int(V); q = r'어느 시험에 응시한 학생 $@N$명의 점수는 평균이 $@m$점, 표준편차가 $@{sd}$점인 정규분포를 따른다. 점수가 $@k$점 ' + ('이상' if up else '이하') + r'인 학생의 수는? (단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(0\le Z\le@z)=' + Z[z] + '$로 계산한다.)'; w = [(N * q0, '0.5에서 빼지 않았다.', '구간 오류'), (N * (Fr(1, 2) + q0), '반대쪽 학생의 수를 구했다.', DR), (2 * V, '양쪽 끝의 학생을 모두 더했다.', '구간 오류')]; s = r'$\mathrm{P}(' + (r'Z\ge@z' if up else r'Z\le-@z') + r')=0.5-' + Z[z] + r'=@{pt}$이다. $@N\times@{pt}=@V$(명)이다.'
    else:
        a = g.choice(['0.5', '1.0', '1.5']); h = g.randrange(2); V = Fr(z) + Fr(a) if z != a else 0
        if not V: raise Reject
        k1, k2 = m - Fr(a) * sd, m + zd; tt = Fr(1, 2) - Fr(Z[a]); V = sd
        if k1.denominator > 1 or z == a: raise Reject
        u1, u2 = f'{float(tt * 100):g}', pc; q = r'어느 시험의 점수는 정규분포를 따르고, 점수가 $@{k1}$점 이하인 학생은 전체의 @{u1}%, $@{k2}$점 이상인 학생은 전체의 @{u2}%이다. 이 시험 점수의 표준편차는? (단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(0\le Z\le@a)=' + Z[a] + r',\; \mathrm{P}(0\le Z\le@z)=' + Z[z] + '$로 계산한다.)'; w = [(k2 - k1, '두 점수의 차를 답했다.', DR), (m, '평균을 답했다.', DR), (Fr(k2 - k1) / abs(zf - Fr(a)), '두 표준화한 값의 부호를 같게 보았다.', SG), (Fr(k2 - k1, 2), '두 점수가 평균에서 같은 거리에 있다고 보았다.', CF)]; ad = zf + Fr(a); aa = f'{float(ad):g}'; df = k2 - k1; s = r'평균을 $m$, 표준편차를 $\sigma$라 하면 $@{k1}=m-@a\sigma,\; @{k2}=m+@z\sigma$이다. 두 식을 빼면 $@{df}=@{aa}\sigma$이므로 $\sigma=@V$이다.'
    return O(locals(), w=w, v=f, lv=[3, 3, 3, 4][f], q=q, val=V, sol=s, lo=1, key='확률에서 표준화한 값 $z$를 거꾸로 찾고 $x=m+z\\sigma$로 되돌린다.', app='곡선을 그려 구하는 넓이가 오른쪽 끝인지 왼쪽 끝인지 먼저 표시한다.')


@tpl(G3, A3, NM, 3, '표준화한 점수의 비교')
def zcompare(g):
    for _ in range(9):
        try: return zcomp_(g)
        except Reject: pass
    raise Reject


def zcomp_(g):
    nm = g.choice([('국어', '수학', '영어'), ('국어', '사회', '과학'), ('1차', '2차', '3차')]); T = []
    zs = g.sample([Fr(-1, 2), Fr(1, 2), Fr(1), Fr(3, 2), Fr(2), Fr(-1), Fr(3, 4), Fr(5, 4)], 3)
    for z in zs:
        s = g.choice([8, 10, 12, 16, 20]); m = g.randint(48, 74)
        if (z * s).denominator > 1 or m + z * s > 100: raise Reject
        T.append((int(m + z * s), m, s, z))
    od = sorted(range(3), key=lambda i: -zs[i]); rw = lambda k: ', '.join(nm[i] for i in sorted(range(3), key=k)); V = ', '.join(nm[i] for i in od); a = rw(lambda i: -T[i][0]); b = rw(lambda i: -(T[i][0] - T[i][1])); c = rw(lambda i: zs[i]); mc = rw(lambda i: T[i][1])
    if len({T[i][0] for i in range(3)}) < 3 or len({T[i][0] - T[i][1] for i in range(3)}) < 3 or a == V: raise Reject
    al = [', '.join(nm[i] for i in p) for p in permutations(range(3))]; w = [(a, '받은 점수가 높은 순서로 늘어놓았다.', CF), (b, '평균과의 차만 비교하고 표준편차로 나누지 않았다.', ZE), (c, '표준화한 값이 작은 순서로 늘어놓았다.', DR), (mc, '평균이 낮은 순서로 늘어놓았다.', CF)]; seen = {V}; ws = []
    for x in w + [(y, '표준화한 값의 크기와 순서가 맞지 않는다.', ZE) for y in al]:
        if x[0] not in seen: seen.add(x[0]); ws.append(x)
    kind = '과목' if nm[0] != '1차' else '시험'; fig = table([kind, '점수', '평균', '표준편차'], [[nm[i], *(f'${x}$' for x in T[i][:3])] for i in range(3)], '(단위: 점)'); zt = ',\\; '.join(f'\\dfrac{{{t[0]}-{t[1]}}}{{{t[2]}}}={float(t[3]):g}' for t in T)
    return dict(v=0, lv=2, fig=fig, q=f'표는 어느 학생이 받은 {"세 과목의" if kind == "과목" else "세 차례 시험의"} 점수와 전체 학생의 평균, 표준편차를 나타낸 것이다. 전체 학생의 점수가 {kind}마다 정규분포를 따를 때, 이 학생의 성적이 전체 학생 가운데 상대적으로 좋은 {J(kind, "을/를")} 앞에서부터 차례로 늘어놓은 것은?', val=V, wrong=ws[:4], nosort=True, sol=f'표준화한 값은 차례로 ${zt}$이다. 값이 클수록 상대적으로 좋은 성적이므로 {V}의 순서이다.', key='평균과 표준편차가 다른 점수는 $\\dfrac{X-m}{\\sigma}$로 바꾸어 비교한다.', app='받은 점수가 아니라 평균에서 표준편차의 몇 배만큼 떨어져 있는지를 본다.')


@tpl(G3, A3, NM, 4, '정규분포의 대칭과 확률의 식', w=1.1)
def normpart(g):
    a = g.choice([Fr(x, 100) for x in (12, 15, 18, 21, 24, 28, 32)]); b = a + g.choice([Fr(x, 100) for x in (6, 8, 9, 11, 14)]); m, k = g.randint(10, 40), g.randint(2, 6); f = g.randrange(4); x1, x2, y1, y2 = m - k, m + k, m - 2 * k, m + 2 * k; D = dg
    if b >= Fr(1, 2): raise Reject
    da, db = D(a), D(b); h = Fr(1, 2)
    if f == 0: V = a + b; q = r'평균이 $@m$인 정규분포를 따르는 확률변수 $X$에 대하여 $\mathrm{P}(@m\le X\le@{x2})=@{da},\; \mathrm{P}(@m\le X\le@{y2})=@{db}$일 때, $\mathrm{P}(@{x1}\le X\le@{y2})$의 값은?'; w = [(b - a, '평균의 왼쪽 부분을 더하지 않고 뺐다.', '구간 오류'), (b, '평균의 오른쪽 부분만 구했다.', '구간 오류'), (2 * b, '평균의 양쪽을 같은 길이로 보았다.', CF), (2 * a, '평균의 양쪽을 같은 길이로 보았다.', CF)]; s = r'곡선이 직선 $x=@m$에 대하여 대칭이므로 $\mathrm{P}(@{x1}\le X\le@m)=@{da}$이다. 더하면 $@{da}+@{db}=' + D(V) + '$이다.'
    elif f == 1: V = a + b; c = h - b; dc = D(c); q = r'평균이 $@m$인 정규분포를 따르는 확률변수 $X$에 대하여 $\mathrm{P}(X\ge@{y2})=@{dc},\; \mathrm{P}(@m\le X\le@{x2})=@{da}$일 때, $\mathrm{P}(@{x1}\le X\le@{y2})$의 값은?'; w = [(a + c, '오른쪽 끝의 확률을 0.5에서 빼지 않고 더했다.', '구간 오류'), (b, '평균의 오른쪽 부분만 구했다.', '구간 오류'), (h + a, '$X$가 $' + str(y2) + '$보다 큰 부분을 빼지 않았다.', MS), (b - a, '평균의 왼쪽 부분을 더하지 않고 뺐다.', '구간 오류')]; s = r'$\mathrm{P}(@m\le X\le@{y2})=0.5-@{dc}=@{db}$이고, 곡선이 직선 $x=@m$에 대하여 대칭이므로 $\mathrm{P}(@{x1}\le X\le@m)=@{da}$이다. 더하면 $' + D(V) + '$이다.'
    elif f == 2: c = h - b; dc = D(c); V = b - a; q = r'정규분포를 따르는 확률변수 $X$에 대하여 $\mathrm{P}(X\le@{y1})=\mathrm{P}(X\ge@{y2})=@{dc},\; \mathrm{P}(@{x1}\le X\le@m)=@{da}$일 때, $\mathrm{P}(@{x2}\le X\le@{y2})$의 값은?'; w = [(h - a, '$@{y2}$보다 큰 부분을 빼지 않았다.', MS), (a, '대칭인 구간의 확률을 그대로 답했다.', DR), (b, '평균부터의 확률을 구했다.', '구간 오류'), (a + c, '두 확률을 더했다.', '구간 오류')]; s = r'두 확률이 같으므로 평균은 $@m$이다. $\mathrm{P}(@m\le X\le@{y2})=0.5-@{dc}=@{db}$이고 $\mathrm{P}(@m\le X\le@{x2})=@{da}$이므로 구하는 값은 $@{db}-@{da}=' + D(V) + '$이다.'
    else: V = 2 * a + 0; c = h - a; dc = D(c); q = r'평균이 $@m$인 정규분포를 따르는 확률변수 $X$에 대하여 $\mathrm{P}(X\le@{x2})=' + D(h + a) + r'$일 때, $\mathrm{P}(|X-@m|\le@k)$의 값은?'; w = [(a, '평균의 한쪽 부분만 구했다.', '구간 오류'), (h + a, '주어진 확률을 그대로 답했다.', DR), (2 * c, '$|X-@m|$이 $@k$보다 클 확률을 구했다.', DR), (c, '한쪽 끝의 확률을 구했다.', DR)]; s = r'$\mathrm{P}(@m\le X\le@{x2})=' + D(h + a) + r'-0.5=@{da}$이다. 평균의 양쪽이 대칭이므로 구하는 값은 $2\times@{da}=' + D(V) + '$이다.'
    if V in (0, 1): raise Reject
    return O(locals(), w=w, v=f, lv=[2, 3, 4, 3][f], q=q, val=V, sol=s, tex=dg, step=Fr(1, 50), hi=1, lo=Fr(1, 100), key='정규분포 곡선은 평균을 지나는 세로선에 대하여 대칭이고 한쪽의 넓이는 0.5이다.', app='수직선 위에 주어진 값과 평균을 찍고 넓이를 칸마다 적는다.')


# ── 확률밀도함수 ───────────────────────────────────────────
@tpl(G3, A3, DS, 4, '확률밀도함수의 상수와 대칭', w=1.1)
def densfn(g):
    f = g.randrange(3)
    if f == 0:
        a, b = g.randint(1, 4), g.randint(1, 5); T = a + b; h = Fr(2, 2 * T - a); k = h; pl = Plot(-.09 * T, T * 1.1, -.12, 1.35, 270, 155).cross('x', 'y'); pl.poly([(0, 0), (a, 1), (T, 1)]).seg(T, 0, T, 1, 'ds').seg(a, 0, a, 1, 'ds').seg(0, 1, a, 1, 'ds'); pl.text(a, 0, a, dy=15).text(T, 0, T, dy=15).text(0, 1, 'k', 'end', dx=-6, dy=4); fig = pl.out('사다리꼴 모양의 확률밀도함수'); c = g.randint(1, T - 1); cdf = lambda x: h * Fr(x * x, 2 * a) if x <= a else h * (Fr(a, 2) + x - a); V = 1 - cdf(c)
        q = r'연속확률변수 $X$가 갖는 값의 범위는 $0\le X\le@T$이고, $X$의 확률밀도함수의 그래프가 그림과 같다. $\mathrm{P}(@c\le X\le@T)$의 값은? (단, $k$는 상수이다.)'; w = [(cdf(c), '반대쪽 구간의 확률을 구했다.', '구간 오류'), (1 - Fr(c, T), '구간의 길이에 비례한다고 보았다.', CF), (k, '$k$의 값을 답했다.', DR), ((T - c) * Fr(1, T), '전체의 높이가 같다고 보았다.', CF)]; ar = Fr(2 * T - a, 2); s = r'전체의 넓이는 $@{ar}k=1$이므로 $k=@k$이다. 구하는 구간의 넓이는 $@V$이다.'; lv = 3 + (c < a)
        s = s.replace('@{ar}k', 'k' if ar == 1 else '@{ar}k')
    elif f == 1:
        m = g.randint(2, 5); T = 2 * m; c = g.randint(1, m - 1); D0 = g.choice([8, 10, 12, 16, 20]); p = Fr(g.randint(1, D0 // 2 - 1), D0); d_ = T - c; V = Fr(1, 2) - p; h = g.randrange(2)
        if h == 0: q = r'연속확률변수 $X$가 갖는 값의 범위는 $0\le X\le@T$이고, $X$의 확률밀도함수의 그래프는 직선 $x=@m$에 대하여 대칭이다. $\mathrm{P}(@c\le X\le@m)=@p$일 때, $\mathrm{P}(@{d_}\le X\le@T)$의 값은?'; w = [(p, '대칭인 구간의 확률을 그대로 답했다.', DR), (1 - p, '한쪽의 확률을 0.5가 아니라 1로 보았다.', CF), (1 - 2 * p, '양쪽 끝의 확률을 모두 더했다.', '구간 오류'), (Fr(c, T), '구간의 길이에 비례한다고 보았다.', CF)]; s = r'그래프가 대칭이므로 $\mathrm{P}(@m\le X\le@{d_})=@p$이고 $\mathrm{P}(@m\le X\le@T)=\dfrac12$이다. 구하는 값은 $\dfrac12-@p=@V$이다.'
        else: V = Fr(1, 2) + p; q = r'연속확률변수 $X$가 갖는 값의 범위는 $0\le X\le@T$이고, $X$의 확률밀도함수의 그래프는 직선 $x=@m$에 대하여 대칭이다. $\mathrm{P}(@c\le X\le@m)=@p$일 때, $\mathrm{P}(X\le@{d_})$의 값은?'; w = [(p, '대칭인 구간의 확률을 그대로 답했다.', DR), (2 * p, '왼쪽 끝 부분을 빠뜨렸다.', MS), (Fr(1, 2) - p, '더해야 하는데 뺐다.', '구간 오류'), (Fr(d_, T), '구간의 길이에 비례한다고 보았다.', CF)]; s = r'그래프가 대칭이므로 $\mathrm{P}(@m\le X\le@{d_})=@p$이고 $\mathrm{P}(X\le@m)=\dfrac12$이다. 구하는 값은 $\dfrac12+@p=@V$이다.'
        lv = 3; fig = ''
    else:
        T = g.randint(2, 6); c = g.randint(1, T - 1); h = g.randrange(2)  # f(x)=kx 또는 k(T-x)
        k = Fr(2, T * T); ex = 'kx' if h == 0 else f'k({T}-x)'; V = Fr(c * c, T * T) if h == 0 else 1 - Fr((T - c)**2, T * T); fig = ''; q = r'연속확률변수 $X$의 확률밀도함수가 $f(x)=@{ex}\;(0\le x\le@T)$일 때, $\mathrm{P}(0\le X\le@c)$의 값은? (단, $k$는 상수이다.)'; w = [(1 - V, '반대쪽 구간의 확률을 구했다.', '구간 오류'), (Fr(c, T), '구간의 길이에 비례한다고 보았다.', CF), (k, '$k$의 값을 답했다.', DR), (V / 2, '삼각형의 넓이에서 $\\frac12$을 한 번 더 곱했다.', '계산 과정')]; HT = r'@Tk'; s = r'그래프와 $x$축 사이의 삼각형의 넓이가 1이므로 $\dfrac12\times@T\times@Tk=1$에서 $k=@k$이다. 구하는 구간의 넓이는 $@V$이다.'; lv = 3
    if V in (0, 1): raise Reject
    return O(locals(), w=w, v=f, lv=lv, fig=fig, q=q, val=V, sol=s, key='확률밀도함수의 그래프와 $x$축 사이의 넓이는 1이고, 구간의 넓이가 확률이다.', app='전체 넓이가 1이라는 식으로 모르는 높이부터 구한다.', **PQ)


# ── 통계적 추정 ────────────────────────────────────────────
@tpl(G3, A3, ES, 4, '표본평균의 확률분포', sa=True, w=1.2)
def sampdist(g):
    xs = g.choice([(1, 2, 3), (0, 1, 2), (0, 2, 4), (1, 3, 5), (2, 4, 6), (1, 2, 3)]); D = g.choice([4, 5, 6, 8]); a, b = sorted(g.sample(range(1, D), 2)); ps = [Fr(a, D), Fr(b - a, D), Fr(D - b, D)]; d = dict(zip(xs, ps)); n = g.choice([2, 2, 3]); E, W = EV(d); f = g.randrange(3); C = Counter(); E2 = sqp(E)
    for t in product(xs, repeat=n): C[Fr(sum(t), n)] += math.prod(d[x] for x in t)
    e2, w2 = EV(C); must(e2 == E and w2 == W / n); x, y, z = xs; p1, p2, p3 = ps
    if f == 0: k = g.choice([v for v in C if v.denominator == 1 and min(xs) < v < max(xs)] or [E]); V = C.get(k, 0)
    if f == 0:
        if n == 3 or not V or k.denominator > 1: raise Reject
        L = [t for t in product(xs, repeat=2) if sum(t) == 2 * k]; ls = '+'.join(f'{F(d[a_])}\\times{F(d[b_])}' for a_, b_ in L); lt = ', '.join(f'({a_},{b_})' for a_, b_ in L); q2 = r'$\mathrm{P}(\overline{X}=@k)$의 값은?'; w = [(d.get(int(k), Fr(0)) or Fr(1, 7), '모집단에서 한 번 뽑을 때의 확률을 답했다.', CF), (V - (d.get(int(k), 0)**2), '두 값이 같은 경우를 빠뜨렸다.', CA), (Fr(len(L), 9), '모든 표본의 가능성이 같다고 보았다.', CF), (d.get(int(k), Fr(0))**2, '두 값이 같은 경우만 구했다.', CA)]; s = r'두 값의 합이 $' + str(int(2 * k)) + r'$인 $(X_1,X_2)$는 $@{lt}$이다. 확률을 더하면 $@{ls}=@V$이다.'
    elif f == 1: V = W / n; q2 = r'$\mathrm{V}(\overline{X})$의 값은?'; w = [(W, '표본의 크기로 나누지 않았다.', MS), (W / n**2, '표본의 크기의 제곱으로 나누었다.', '공식 혼동'), ((W + E * E) / n, '평균의 제곱을 빼지 않았다.', MS), (E, '평균을 답했다.', DR)]; M2 = W + E * E; s = r'$\mathrm{E}(X)=@E,\; \mathrm{E}(X^2)=@{M2}$이므로 $\mathrm{V}(X)=@W$이다. 표본의 크기 @n으로 나누면 $@V$이다.'
    else: V = W / n + E * E; q2 = r'$\mathrm{E}(\overline{X}^2)$의 값은?'; w = [(E * E, '표본평균의 분산을 더하지 않았다.', MS), (W + E * E, '모집단의 $\\mathrm{E}(X^2)$과 같다고 보았다.', CF), (W / n, '표본평균의 분산을 답했다.', DR), ((W + E * E) / n, '모집단의 $\\mathrm{E}(X^2)$을 표본의 크기로 나누었다.', '공식 혼동')]; vv = W / n; s = r'$\mathrm{E}(\overline{X})=\mathrm{E}(X)=@E$이고 $\mathrm{V}(\overline{X})=\dfrac{\mathrm{V}(X)}{@n}=@{vv}$이다. $\mathrm{E}(\overline{X}^2)=@{vv}+@{E2}=@V$이다.'
    if V.denominator > 200: raise Reject
    fig = table(['$X$', *(f'${x}$' for x in xs), '합계'], [['$\\mathrm{P}(X=x)$', *(M(F(p)) for p in ps), '$1$']])
    r = O(locals(), w=w, v=f, lv=[3, 3, 4][f], fig=fig, q=r'어느 모집단의 확률변수 $X$의 확률분포를 표로 나타내면 다음과 같다. 이 모집단에서 크기가 @n인 표본을 임의추출하여 구한 표본평균을 $\overline{X}$라 할 때, ' + q2, val=V, sol=s, key='$\\mathrm{E}(\\overline{X})=m,\\; \\mathrm{V}(\\overline{X})=\\dfrac{\\sigma^2}{n}$', app='표본의 크기가 작으면 가능한 표본을 모두 적어 확인할 수 있다.', lo=0)
    if f == 0: r['wrong'] = [w_ for w_ in r['wrong'] if w_[0] != Fr(1, 7)]; r['hi'] = 1; r['lo'] = Fr(1, 999)
    return r


@tpl(G3, A3, ES, 4, '무게의 합과 표본평균', w=1.2)
def sampsum(g):
    n = g.choice([4, 9, 16, 25]); r = isqrt(n); sd = g.choice([2, 3, 4, 5, 6, 8, 10, 12]) * (r if g.random() < .5 else 1); m = g.randint(10, 60) * 5; it, u, bx = g.choice([('과자 한 봉지의 무게', 'g', '봉지'), ('비누 한 개의 무게', 'g', '개'), ('사과 한 개의 무게', 'g', '개'), ('건전지 한 개의 무게', 'g', '개')]); se = Fr(sd, r); z = g.choice(['0.5', '1.0', '1.5', '2.0']); sg = g.choice(['', '-']); f = g.randrange(2); a = sg + z; T = n * (m + Fr(a) * se); XB = m + Fr(a) * se
    if T.denominator > 1 or XB.denominator > 2 or m <= 4 * sd: raise Reject
    tT = int(T); tm = n * m; ph = Fr(Z[z]); xb = dg(XB); sE = dg(se)
    V, e = zval(['ge', 'le'][f], a); zz = f'Z\\{["ge", "le"][f]}{float(a):g}'; q = f'어느 회사에서 만든 {J(it, "은/는")} ' + r'평균이 $@m$g, 표준편차가 $@{sd}$g인 정규분포를 따른다. 이 회사에서 만든 ' + it.split(' ')[0] + f' 중에서 임의로 고른 {n}{bx}를 한 상자에 담을 때, 한 상자에 담긴 {it.split(" ")[0]}의 무게의 합이 ' + r'$@{tT}$g ' + ['이상', '이하'][f] + '일 확률을 표준정규분포표를 이용하여 구한 것은? (단, 상자의 무게는 생각하지 않는다.)'
    za = Fr(a) / r; w = zpool(V, [(1 - V, '반대쪽 구간의 확률을 구했다.', '구간 오류'), (ph, '0부터의 확률을 그대로 답했다.', '구간 오류')] + ([(Fr(1, 2) + (1 if (sg == '-') == (f == 0) else -1) * Fr(Z[f'{abs(float(za)):.1f}']), f'표준편차를 $\\sqrt{{{n}}}$으로 나누지 않았다.', ZE)] if f'{abs(float(za)):.1f}' in Z and abs(za) * 10 % 1 == 0 else []))
    return O(locals(), w=w, v=f, lv=4, fig=ZT, q=q, val=V, tex=d4, step=Fr(5), hi=1, lo=Fr(1, 9999), sol=r'무게의 합이 $@{tT}$g이면 표본평균은 $\dfrac{@{tT}}{@n}=@{xb}$이다. $\overline{X}$는 평균 $@m$, 표준편차 $\dfrac{@{sd}}{\sqrt{@n}}=@{sE}$인 정규분포를 따르므로 $\mathrm{P}(@{zz})=@e=' + d4(V) + '$이다.', key='합에 관한 조건은 표본의 크기로 나누어 표본평균의 조건으로 바꾼다.', app='표준화할 때는 표준편차를 $\\sqrt n$으로 나눈 값을 쓴다.')


@tpl(G3, A3, ES, 4, '신뢰구간에서 거꾸로 구하기', sa=True, w=1.2)
def cimean(g):
    f = g.randrange(4); n = g.choice([16, 25, 36, 49, 64, 100, 144]); r = isqrt(n); hd = r'(단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(|Z|\le1.96)=0.95,\; \mathrm{P}(|Z|\le2.58)=0.99$로 계산한다.)'; c = Fr('1.96'); c2 = Fr('2.58'); d = dg; tx = {}
    if f == 0: sd = g.choice([r, 2 * r, 3 * r, r // 2 if r % 2 == 0 else r, 5 * r]); h = c * sd / r; m = g.randint(40, 250); a, b = d(m - h), d(m + h); V = sd; q = r'정규분포를 따르는 모집단에서 크기가 $@n$인 표본을 임의추출하여 모평균 $m$에 대한 신뢰도 $95\%$의 신뢰구간을 구하였더니 $@a\le m\le@b$이었다. 모표준편차 $\sigma$의 값은? ' + hd; L = d(2 * h); w = [(2 * sd, '신뢰구간의 길이의 절반을 쓰지 않았다.', MS), (Fr(sd, r), f'$\\sqrt{{{n}}}$을 곱하지 않았다.', MS), (sd * r, f'$\\sqrt{{{n}}}$ 대신 ${n}$을 곱했다.', '공식 혼동')]; s = r'신뢰구간의 길이는 $@L=2\times1.96\times\dfrac{\sigma}{\sqrt{@n}}$이다. $\sigma=@V$이다.'
    elif f == 1:
        m = g.randint(40, 250); sd = g.choice([r, 2 * r, 3 * r, 5 * r]); h, h2 = c * sd / r, c2 * sd / r; V = m + h2; xb, k = m, Fr(sd, r); a, b = d(m - h), d(m + h); H2 = d(h2); q = r'정규분포를 따르는 모집단에서 크기가 $@n$인 표본을 임의추출하여 구한 모평균 $m$에 대한 신뢰도 $95\%$의 신뢰구간이 $@a\le m\le@b$이다. 같은 표본으로 구한 신뢰도 $99\%$의 신뢰구간이 $\alpha\le m\le\beta$일 때, $\beta$의 값은? ' + hd; tx = dict(tex=dg, step=Fr('0.62')); w = [(m + h, '신뢰도 $95\\%$의 값을 그대로 썼다.', DR), (m - h2, '$\\alpha$의 값을 답했다.', DR), (m + h + h2, '표본평균이 아니라 처음 구간의 끝에서 더했다.', CF), (m + 2 * h2, '신뢰구간의 길이 전체를 더했다.', CF)]; s = r'표본평균은 두 끝의 평균인 $@{xb}$이고 $\dfrac{\sigma}{\sqrt{@n}}=@k$이다. $\beta=@{xb}+2.58\times@k=' + d(V) + '$이다.'
    elif f == 2:
        k = g.choice([1, 2, 3, 4]); sd = g.choice([5, 10, 12, 15, 20, 25]); x = c * sd / k; V = math.ceil(x * x)
        if V > 999 or V < 20: raise Reject
        q = r'모표준편차가 $@{sd}$인 정규분포를 따르는 모집단에서 크기가 $n$인 표본을 임의추출하여 모평균 $m$을 신뢰도 $95\%$로 추정할 때, 표본평균과 모평균의 차가 $@k$ 이하가 되도록 하는 자연수 $n$의 최솟값은? ' + hd; X = d(x); w = [(V - 1, '부등식을 만족시키는 가장 작은 자연수를 하나 작게 답했다.', '경계'), (math.ceil(4 * x * x), '신뢰구간의 길이를 조건의 값으로 보았다.', DR), (math.ceil(x), '제곱하지 않았다.', MS), (math.ceil((c2 * sd / k)**2), '신뢰도 $99\\%$의 값을 썼다.', DR)]; s = r'$1.96\times\dfrac{@{sd}}{\sqrt n}\le@k$에서 $\sqrt n\ge@X$이다. $n\ge' + d(x * x) + r'$이므로 자연수 $n$의 최솟값은 $@V$이다.'
        s = s.replace(d(x * x), f'{float(x*x):.4f}'.rstrip('0').rstrip('.'))
    else:
        p, t = g.choice([(2, 1), (3, 1), (3, 2), (4, 1), (4, 3), (5, 2), (5, 4)]); n1 = g.choice([4, 9, 16, 25]) * t * t; V = Fr(n1 * p * p, t * t); q = r'정규분포를 따르는 모집단에서 크기가 $@{n1}$인 표본을 임의추출하여 구한 모평균에 대한 신뢰도 $95\%$의 신뢰구간의 길이가 $@p\ell$이고, 크기가 $n$인 표본을 임의추출하여 구한 같은 신뢰도의 신뢰구간의 길이가 $@t\ell$일 때, $n$의 값은?'.replace(r'@t\ell', r'\ell' if t == 1 else r'@t\ell')
        if V > 999: raise Reject
        w = [(Fr(n1 * p, t), '길이가 표본의 크기에 반비례한다고 보았다.', CF), (Fr(n1 * t * t, p * p), '비를 거꾸로 썼다.', DR), (Fr(n1 * t, p), '길이가 표본의 크기에 비례한다고 보았다.', CF)]; q4 = sqp(Fr(p, t)); s = r'신뢰구간의 길이는 $\sqrt n$에 반비례한다. 길이가 $@p:@t$이므로 $\sqrt{@{n1}}:\sqrt n=@t:@p$이고 $n=@{n1}\times@{q4}=@V$이다.'
    return O(locals(), w=w, v=f, lv=[3, 4, 4, 3][f], q=q, val=V, sol=s, lo=1, key='모평균의 신뢰구간은 $\\overline{x}\\pm z\\dfrac{\\sigma}{\\sqrt n}$이다.', app='두 끝의 평균이 표본평균이고, 두 끝의 차의 절반이 $z\\dfrac{\\sigma}{\\sqrt n}$이다.', **tx)


@tpl(G3, A3, ES, 4, '표본비율과 모비율의 추정', sa=True, w=1.6)
def propest(g):
    n, p, se = g.choice([(100, '0.2', '0.04'), (400, '0.2', '0.02'), (1600, '0.2', '0.01'), (100, '0.5', '0.05'), (400, '0.5', '0.025'), (2500, '0.5', '0.01'), (100, '0.8', '0.04'), (400, '0.8', '0.02'), (900, '0.1', '0.01'), (100, '0.1', '0.03'), (225, '0.1', '0.02'), (100, '0.9', '0.03'), (225, '0.9', '0.02'), (576, '0.36', '0.02'), (2304, '0.36', '0.01'), (576, '0.64', '0.02'), (2304, '0.64', '0.01'), (625, '0.5', '0.02')]); P_, S_ = Fr(p), Fr(se); must(P_ * (1 - P_) / n == S_ * S_); f = g.randrange(4); k = P_ * n; u = d_ = dg(1 - P_); k = int(k) if k.denominator == 1 else None; r = isqrt(n); tx = {}
    who, wh = g.choice([('어느 도시의 주민', '환경 보호 활동에 참여한 적이 있는 주민'), ('어느 고등학교 학생', '아침 식사를 한 학생'), ('어느 회사의 고객', '새 제품을 써 본 고객'), ('어느 지역의 유권자', '어떤 정책에 찬성하는 유권자')]); wo = who.replace('어느', '이')
    if f == 0: h = g.randrange(2); V = S_ if h == 0 else S_ * S_; q = who + r' 중에서 ' + wh + r'의 비율은 $@p$이다. ' + wo + r' 중에서 $@n$명을 임의추출하여 구한 ' + wh + r'의 표본비율을 $\hat p$이라 할 때, $' + (r'\sigma(\hat p)' if h == 0 else r'\mathrm{V}(\hat p)') + r'$의 값은?'; tx = dict(tex=dg, step=S_ / 4 if h == 0 else S_ * S_ / 4, hi=1); w = [(S_ * S_ if h == 0 else S_, '분산을 답했다.' if h == 0 else '표준편차를 답했다.', DR), (P_ * (1 - P_), '표본의 크기로 나누지 않았다.', MS), (P_ / n, '$1-p$를 곱하지 않았다.', MS)]; s = r'$\mathrm{V}(\hat p)=\dfrac{@p\times@u}{@n}=' + dg(S_ * S_) + '$이다.' + (r' $\sigma(\hat p)=@{se}$이다.' if h == 0 else '')
    elif f == 1:
        z = g.choice(['0.5', '1.0', '1.5', '2.0']); sg = g.choice(['', '-']); a = sg + z; X = P_ + Fr(a) * S_; o = g.randrange(2); V, e = zval(['ge', 'le'][o], a); xs = dg(X); zz = f'Z\\{["ge", "le"][o]}{float(a):g}'; q = who + ' 중에서 ' + wh + r'의 비율은 $@p$이다. ' + wo + r' 중에서 $@n$명을 임의추출할 때, ' + wh + r'의 표본비율이 $@{xs}$ ' + ['이상', '이하'][o] + '일 확률을 표준정규분포표를 이용하여 구한 것은?'; ph = Fr(Z[z]); w = zpool(V, [(1 - V, '반대쪽 구간의 확률을 구했다.', '구간 오류'), (ph, '0부터의 확률을 그대로 답했다.', '구간 오류')]); tx = dict(tex=d4, step=Fr(5), hi=1, fig=ZT); s = r'표본비율 $\hat p$의 평균은 $@p$, 표준편차는 $\sqrt{\dfrac{@p\times@u}{@n}}=@{se}$이다. $\mathrm{P}(@{zz})=@e=' + d4(V) + '$이다.'
    elif f == 2:
        if not k: raise Reject
        h = g.randrange(2); c, cf = [('1.96', 95), ('2.58', 99)][h]; H = Fr(c) * S_; lo_ = g.randrange(3); V = [P_ - H, P_ + H, 2 * H][lo_]; hh = dg(H); q = who + r' 중에서 $@n$명을 임의추출하여 조사하였더니 ' + wh + r'이 $@k$명이었다. ' + wo + ' 전체에서 ' + wh + r'의 비율 $p$에 대한 신뢰도 $@{cf}\%$의 신뢰구간이 $a\le p\le b$일 때, $' + ['a', 'b', 'b-a'][lo_] + r'$의 값은? (단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(|Z|\le@c)=0.@{cf}$로 계산한다.)'; q = q.replace('유권자이 $', '유권자가 $'); oc = '2.58' if h == 0 else '1.96'; H2 = Fr(oc) * S_; tx = dict(tex=dg, step=S_ / 2, hi=1)
        w = [[(P_ + H, '$b$의 값을 답했다.', DR), (P_ - H2, f'${oc}$을 곱했다.', DR), (P_ - S_, f'${c}$을 곱하지 않았다.', MS), (P_ - 2 * H, '신뢰구간의 길이 전체를 뺐다.', CF)], [(P_ - H, '$a$의 값을 답했다.', DR), (P_ + H2, f'${oc}$을 곱했다.', DR), (P_ + S_, f'${c}$을 곱하지 않았다.', MS), (P_ + 2 * H, '신뢰구간의 길이 전체를 더했다.', CF)], [(H, '신뢰구간의 길이의 절반을 구했다.', MS), (2 * H2, f'${oc}$을 곱했다.', DR), (2 * S_, f'${c}$을 곱하지 않았다.', MS), (P_ + H, '$b$의 값을 답했다.', DR)]][lo_]
        s = r'표본비율은 $\hat p=\dfrac{@k}{@n}=@p$이고 $\sqrt{\dfrac{@p\times@u}{@n}}=@{se}$이다. 신뢰구간은 $@p\pm@c\times@{se}$, 곧 $@p\pm@{hh}$이므로 구하는 값은 $' + dg(V) + '$이다.'
    else:
        H = Fr('1.96') * S_; L = dg(2 * H); V = n; q = who + r' 중에서 $n$명을 임의추출하여 구한 ' + wh + r'의 표본비율이 $@p$이었다. 이 결과로 구한 모비율에 대한 신뢰도 $95\%$의 신뢰구간의 길이가 $@L$일 때, $n$의 값은? (단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(|Z|\le1.96)=0.95$로 계산한다.)'; w = [(Fr(n, 4), '신뢰구간의 길이를 절반으로 나누지 않고 식에 넣었다.', MS), (r, '제곱하지 않았다.', MS), (4 * n, '신뢰구간의 길이의 절반을 다시 절반으로 나누었다.', DR), (Fr(n) / (1 - P_), '$1-\\hat p$을 곱하지 않았다.', MS)]; hh = dg(H); tx = dict(step=100 if n >= 400 else 25); s = r'$2\times1.96\times\sqrt{\dfrac{@p\times@u}{n}}=@L$에서 $\sqrt{\dfrac{@p\times@u}{n}}=@{se}$이다. $n=@V$이다.'
    if f == 3 and V > 999 and g.random() < .5: raise Reject
    return O(locals(), w=w, v=f, lv=[2, 3, 3, 4][f], q=q, val=V, sol=s, lo=Fr(1, 9999) if f < 3 else 1, key='표본비율 $\\hat p$의 평균은 $p$, 분산은 $\\dfrac{p(1-p)}n$이다.', app='모비율을 추정할 때는 표준편차의 식에 $p$ 대신 표본비율 $\\hat p$을 넣는다.', **tx)
