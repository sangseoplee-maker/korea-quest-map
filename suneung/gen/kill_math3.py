"""킬러 수학 — 고3 확률과 통계·대수·미적분Ⅰ"""
import math
from itertools import product, combinations
from killlib import *
from math9 import ZT
CA, SG, DR, CF, OV, BD, MS, DP = '경우 누락', '부호', '발문 오독', '개념 혼동', '범위 확인 누락', '경계 확인', '항 누락', '중복 처리'
HH = lambda n, r: f'{{}}_{{{n}}}\\mathrm{{H}}_{{{r}}}'
CC_ = lambda n, r: f'{{}}_{{{n}}}\\mathrm{{C}}_{{{r}}}'
H = lambda n, r: comb(n + r - 1, r)
TR3 = '삼각함수'
PQN = ' (단, $p$와 $q$는 서로소인 자연수이다.)'


def pq(f): f = Fr(f); return f.numerator + f.denominator


@kill(3, '경우의 수', '중복조합과 이항정리', '곱이 4의 배수인 자연수의 순서쌍', 5)
def hprod4(g):
    r = g.choice([3, 4, 4]); N = g.choice([x for x in (range(10, 25, 2) if r == 3 else range(11, 20, 2))]); m = (N - r - 1) // 2; T_ = comb(N - 1, r - 1); ks = list(range(0, m // 2 + 1)); b1 = [H(r - 1, m - 2 * k) for k in ks]; bad = r * sum(b1); V = T_ - bad
    n = 0
    def rec(i, left, pr):
        nonlocal n
        if i == 1: n += (pr * left) % 4 == 0 if left > 0 else 0; return
        for x in range(1, left): rec(i - 1, left - x, pr * x)
    rec(r, N, 1); must(n == V)
    if not 10 < V < 1000: raise Reject
    r1 = r - 1; vs = ', '.join('abcd'[:r]); sm = '+'.join('abcd'[:r]); pr = ''.join('abcd'[:r]); evn = '짝수' if (N - r) % 2 == 0 else '홀수'; one = r * sum(H(r - 1, (N - 2 * e - (r - 1)) // 2) for e in range(1, N) if N - 2 * e - (r - 1) >= 0)
    rows = [f'${"abcd"[0]}={4 * k + 2}$: 나머지 {r1}개의 홀수의 합은 ${N - 4 * k - 2}$이고, 홀수를 $2x+1$ 꼴로 쓰면 $x$들의 합은 ${m - 2 * k}$이므로 ${HH(r1, m - 2 * k)}={b}$가지' for k, b in zip(ks, b1)]; sb = sum(b1); Nr = N - r; rw = {3: '세', 4: '네'}[r]; N1 = N - 1; jj = '1개 또는 3개'; HT = HH(r, N - r)
    w = [(T_, '곱이 $4$의 배수라는 조건을 쓰지 않고 모두 세었다.', '조건 누락'), (T_ - one, '짝수가 하나뿐인 경우를 모두 버렸다. 그 짝수가 $4$의 배수이면 곱도 $4$의 배수이다.', OV), (bad, '구하는 것과 반대인, 곱이 $4$의 배수가 아닌 순서쌍을 답했다.', DR), (T_ - sum(b1), '짝수가 놓일 자리 $@r$곳을 곱하지 않았다.', '계산 누락')]
    st = [('전체의 수', '자연수이므로 $@{sm}=@N$에서 각각 $1$씩 먼저 준다. 남은 $@{Nr}$을 @{rw} 문자에 나누는 중복조합이므로 $@{HT}=@{T_}$가지이다.'),
          ('반대쪽을 세기로 정하기', '곱이 $4$의 배수인 경우는 “짝수가 두 개 이상”이거나 “$4$의 배수가 하나”라서 갈래가 많다. $4$의 배수가 아닌 경우를 세어 빼는 쪽이 짧다.'),
          ('곱이 $4$의 배수가 아닌 때', '곱이 홀수이거나, 짝수가 하나뿐인데 그 짝수가 $4$의 배수가 아닐 때이다. 그런데 문자가 $@r$개이고 합이 $@N$이므로 모두 홀수이면 합이 ' + ('짝수' if r == 4 else '홀수') + '가 되어 맞지 않는다. 그래서 “홀수 $@{r1}$개와 $4$로 나눈 나머지가 $2$인 짝수 $1$개”만 남는다.'),
          ('그 수를 세기', '$a$가 그 짝수라고 하고 $a=2$, $6$, $10$, $\\cdots$을 차례로 넣는다.' + cases(rows) + '이므로 $a$가 짝수인 경우는 $@{sb}$가지이다. 짝수가 될 문자는 $@r$개 가운데 어느 것이든 되므로 $@r\\times@{sb}=@{bad}$가지이다.'),
          ('답', '$@{T_}-@{bad}=@V$이다.')]
    st[3] = (st[3][0], st[3][1].replace('이므로 $a$가 짝수인 경우는', '모두 더하면 $a$가 짝수인 경우는'))
    return Q(locals(), v=r, q='다음 조건을 만족시키는 자연수 $@{vs}$의 모든 순서쌍 $(@{vs})$의 개수는?', box=['(가) $@{sm}=@N$', '(나) $@{pr}$는 $4$의 배수이다.'], val=V, w=w, st=st, sol='전체 $@{T_}$가지에서 곱이 $4$의 배수가 아닌 경우(홀수 $@{r1}$개와 $4$로 나눈 나머지가 $2$인 수 하나) $@{bad}$가지를 빼면 $@V$이다.',
             hd='“곱이 $4$의 배수”를 바로 세면 경우가 겹친다. 여사건으로 바꾸고, 합의 홀짝에서 “모두 홀수”가 불가능하다는 것까지 알아채야 짧게 끝난다.', key='곱의 배수 조건은 여사건으로, 홀수·짝수 조건은 $2x+1$, $2x$ 꼴로 바꾼다.', app='합의 홀짝부터 확인해 짝수가 몇 개일 수 있는지 정한다.')


@kill(3, '경우의 수', '중복조합과 이항정리', '크기 순서가 정해진 함수의 개수', 5)
def monof(g):
    n = g.randint(5, 9); f = g.randrange(3); cd = [('짝수', lambda v: v % 2 == 0), ('홀수', lambda v: v % 2), ('$3$의 배수', lambda v: v % 3 == 0)][f]; vs = [v for v in range(1, n + 1) if cd[1](v)]
    lo, hi, mid = (lambda v: comb(v + 1, 2)), (lambda v: comb(n - v + 2, 2)), (lambda v: v * (n - v + 1)); V = sum(lo(v) * hi(v) - mid(v) for v in vs)
    must(V == sum(1 for a in range(1, n + 1) for b in range(a, n + 1) for c in vs if c >= b for d in range(c, n + 1) if b < d for e in range(d, n + 1)))
    if not 20 < V < 1000: raise Reject
    X_ = '\\{1, 2, 3, 4, 5\\}'; Y_ = '\\{' + ', '.join(map(str, range(1, n + 1))) + '\\}'; cn = cd[0]
    rows = [f'$f(3)={v}$: 앞쪽 ${HH(v, 2)}={lo(v)}$, 뒤쪽 ${HH(n - v + 1, 2)}={hi(v)}$이므로 ${lo(v)}\\times{hi(v)}={lo(v) * hi(v)}$. 여기에서 $f(2)=f(4)={v}$인 ${v}\\times{n - v + 1}={mid(v)}$가지를 빼면 ${lo(v) * hi(v) - mid(v)}$' for v in vs]
    w = [(sum(lo(v) * hi(v) for v in vs), '조건 (다)를 쓰지 않아 $f(2)=f(3)=f(4)$인 경우를 빼지 않았다.', '조건 누락'), (H(n, 5), '조건 (가)만 써서 모두 세었다.', '조건 누락'), (sum(comb(v, 2) * comb(n - v + 1, 2) for v in vs), '같은 값을 가질 수 있는데 조합으로 세었다.', CF), (sum(lo(v) * hi(v) - 1 for v in vs), '$f(2)=f(4)$인 경우를 값마다 한 가지로만 보았다. $f(1)$과 $f(5)$는 여전히 달라질 수 있다.', DP), (sum(v * v * (n - v + 1)**2 for v in vs), '$f(1)\\le f(2)$, $f(4)\\le f(5)$의 순서를 무시하고 따로따로 골랐다.', '조건 누락')]
    st = [('가운데 값을 기준으로', '$f(1)\\le f(2)\\le f(3)\\le f(4)\\le f(5)$에서 $f(3)$의 값을 정하면 앞의 두 값은 $f(3)$ 이하, 뒤의 두 값은 $f(3)$ 이상에서 따로따로 고르면 된다. 조건 (나)도 $f(3)$에 대한 것이므로 $f(3)$을 기준으로 나눈다.'),
          ('앞쪽과 뒤쪽 세기', '$f(3)=v$이면 $f(1)\\le f(2)$는 $1$부터 $v$까지에서 중복을 허락해 $2$개를 고르는 수와 같다. 작은 것을 $f(1)$에 주면 되기 때문이다. $f(4)\\le f(5)$는 $v$부터 $@n$까지의 $(@{n1}-v)$개에서 $2$개를 고르는 수이다.'),
          ('조건 (다)가 막는 경우', '$f(2)\\ne f(4)$를 어기는 것은 $f(2)=f(4)$일 때인데, 가운데 낀 $f(3)$도 같아지므로 $f(2)=f(3)=f(4)=v$이다. 이때 $f(1)$은 $v$가지, $f(5)$는 $(@{n1}-v)$가지이다.'),
          ('$f(3)$의 값마다 계산', '$f(3)$은 @{cn}이다.' + cases(rows)), ('답', '모두 더하면 $@V$이다.')]; n1 = n + 1
    return Q(locals(), v=f, q='두 집합 $X=@{X_}$, $Y=@{Y_}$에 대하여 다음 조건을 만족시키는 함수 $f:X\\to Y$의 개수는?', box=['(가) $f(1)\\le f(2)\\le f(3)\\le f(4)\\le f(5)$', '(나) $f(3)$은 @{cn}이다.', '(다) $f(2)\\ne f(4)$'], val=V, w=w, st=st, sol='$f(3)=v$로 놓고 앞의 두 값과 뒤의 두 값을 중복조합으로 고른 뒤 $f(2)=f(3)=f(4)$인 경우를 뺀다. $v$마다 더하면 $@V$이다.',
             hd='다섯 값을 한꺼번에 고르면 조건 (나), (다)를 쓸 자리가 없다. 가운데 값을 기준으로 앞뒤를 끊는 것이 첫 열쇠이고, 조건 (다)가 “세 값이 모두 같은 경우”라는 것을 읽는 것이 둘째 열쇠이다.', key='크기 순서만 정해진 값은 중복조합으로 고른다.', app='순서 조건의 한가운데 있는 값을 먼저 정하고 양쪽을 따로 센다.')


@kill(3, '경우의 수', '여러 가지 순열', '방향을 바꾸는 횟수가 정해진 최단 경로', 5)
def turns(g):
    w_, h_ = g.randint(4, 7), g.randint(3, 6); t = g.choice([3, 4, 5]); s = t + 1; a, b = (s + 1) // 2, s // 2
    if w_ == h_ or a > min(w_, h_): raise Reject
    P1, P2 = comb(w_ - 1, a - 1) * comb(h_ - 1, b - 1), comb(h_ - 1, a - 1) * comb(w_ - 1, b - 1); V = P1 + P2; n = 0
    for c in combinations(range(w_ + h_), w_):
        z = [i in c for i in range(w_ + h_)]; n += sum(x != y for x, y in zip(z, z[1:])) == t
    must(n == V)
    if not 10 < V < 900: raise Reject
    b_ = [line(20 + 22 * i, 16, 20 + 22 * i, 16 + 22 * h_) for i in range(w_ + 1)] + [line(20, 16 + 22 * j, 20 + 22 * w_, 16 + 22 * j) for j in range(h_ + 1)] + [txt(10, 24 + 22 * h_, 'A'), txt(30 + 22 * w_, 14, 'B')]; fg = svg(40 + 22 * w_, 30 + 22 * h_, ''.join(b_), f'가로 {w_}칸, 세로 {h_}칸인 도로망')
    w1, h1, a1, b1 = w_ - 1, h_ - 1, a - 1, b - 1; Ca, Cb, Cc, Cd = CC_(w1, a1), CC_(h1, b1), CC_(h1, a1), CC_(w1, b1); x1, x2, x3, x4 = comb(w1, a1), comb(h1, b1), comb(h1, a1), comb(w1, b1)
    w = [(P1, '오른쪽으로 출발하는 경우만 세었다.', CA), (P2, '위쪽으로 출발하는 경우만 세었다.', CA), (2 * P1, '위쪽으로 출발하는 경우의 수가 오른쪽으로 출발하는 경우와 같다고 보았다.', CF), (comb(w_ + h_, w_), '방향을 바꾸는 횟수를 따지지 않고 최단 경로를 모두 세었다.', '조건 누락'), (comb(w_, a) * comb(h_, b) + comb(h_, a) * comb(w_, b), '한 토막의 길이가 $0$이 되는 경우까지 넣었다.', OV)]
    st = [('방향 전환을 토막으로 바꾸기', '방향을 $@t$번 바꾸면 길은 곧은 토막 $@s$개로 나뉜다. 오른쪽 토막과 위쪽 토막이 번갈아 나온다. 그래서 “방향을 $@t$번 바꾼다”는 “토막이 $@s$개”라는 말과 같다.'),
          ('오른쪽으로 출발할 때', '토막이 오른쪽, 위쪽, 오른쪽, $\\cdots$으로 나오므로 오른쪽 토막은 $@a$개, 위쪽 토막은 $@b$개이다. 오른쪽으로 $@{w_}$칸을 가야 하므로 $@{w_}$을 자연수 $@a$개의 합으로(순서를 생각해) 나누고, 위쪽 $@{h_}$칸은 자연수 $@b$개의 합으로 나눈다.'),
          ('나누는 방법의 수', '$@{w_}$칸 사이의 틈 $@{w1}$곳 가운데 $@{a1}$곳에 칸막이를 넣으면 $@a$토막이 되므로 $@{Ca}=@{x1}$가지이다. 위쪽도 틈 $@{h1}$곳에서 $@{b1}$곳을 고르므로 $@{Cb}=@{x2}$가지이다. 둘을 곱하면 $@{x1}\\times@{x2}=@{P1}$가지이다.'),
          ('위쪽으로 출발할 때', '이번에는 위쪽 토막이 $@a$개, 오른쪽 토막이 $@b$개이다. $@{Cc}\\times@{Cd}=@{x3}\\times@{x4}=@{P2}$가지이다.'), ('답', '$@{P1}+@{P2}=@V$이다.')]
    return Q(locals(), q='그림과 같이 가로 $@{w_}$칸, 세로 $@{h_}$칸인 바둑판 모양의 도로망이 있다. A 지점에서 출발하여 B 지점까지 도로를 따라 최단 거리로 갈 때, 방향을 정확히 $@t$번 바꾸는 경우의 수는?', fig=fg, val=V, w=w, st=st, sol='방향을 $@t$번 바꾸는 길은 번갈아 나오는 토막 $@s$개로 이루어진다. 출발하는 방향마다 가로 칸과 세로 칸을 토막으로 나누는 수를 곱해 더하면 $@V$이다.',
             hd='최단 경로를 “같은 것이 있는 순열”로만 보면 방향 전환을 셀 길이 없다. 길을 토막으로 보고 칸막이를 넣는 문제로 바꾸어야 한다.', key='자연수 $n$을 순서를 생각해 자연수 $k$개의 합으로 나타내는 방법은 ${}_{n-1}\\mathrm{C}_{k-1}$가지이다.', app='출발 방향에 따라 가로 토막과 세로 토막의 수가 달라지는지 먼저 확인한다.')


@kill(3, '확률', '조건부확률', '곱의 조건이 주어진 주사위의 확률', 5)
def dice3(g):
    n = g.choice([3, 3, 4]); md = g.choice([4, 8]); par_ = g.randrange(2); flip = g.randrange(2); need = 2 if md == 4 else 3; rows = []
    for o in range(n, -1, -1):
        for t in range(n - o, -1, -1):
            f = n - o - t; c = factorial(n) // (factorial(o) * factorial(t) * factorial(f)) * 3**o * 2**t; rows.append((o, t, f, c, t + 2 * f >= need, o % 2))
    A = sum(c for *_, c, a, o in rows if a); B = sum(c for *_, c, a, o in rows if o == par_); AB = sum(c for *_, c, a, o in rows if a and o == par_)
    al = list(product(range(1, 7), repeat=n)); isA = lambda x: math.prod(x) % md == 0; isB = lambda x: sum(x) % 2 == par_; must(A == sum(map(isA, al)) and AB == sum(isA(x) and isB(x) for x in al) and B == sum(map(isB, al)))
    den = B if flip else A; p = Fr(AB, den); V = pq(p); tot = 6**n; bt = '홀수' if par_ else '짝수'; nn = {3: '세', 4: '네'}[n]
    if p in (0, 1) or V > 999: raise Reject
    tA, tB = f'나온 {nn} 눈의 수의 곱이 ${md}$의 배수', f'나온 {nn} 눈의 수의 합이 {bt}'; q = (f'{tB}일 때, 그 곱이 ${md}$의 배수일 확률은' if flip else f'{tA}일 때, 그 합이 {bt}일 확률은'); ps = F(p)
    nm = lambda o, t, f: ', '.join(x for x in (f'홀수 {o}개' if o else '', f'$2$나 $6$이 {t}개' if t else '', f'$4$가 {f}개' if f else '') if x); no = [r for r in rows if not r[4]]; yes = [r for r in rows if r[4]]; nA = tot - A
    wk = lambda o, t, f, c: f'${c // (3**o * 2**t)}\\times3^{o}\\times2^{t}={c}$'; rn = [f'{nm(o, t, f)}: {wk(o, t, f, c)}가지' for o, t, f, c, a, b in no]; ry = [f'{nm(o, t, f)}: {wk(o, t, f, c)}가지' for o, t, f, c, a, b in yes if b == par_]
    w = [(pq(Fr(AB, tot)), '조건이 주어졌는데 전체 $@{tot}$가지로 나누었다.', CF), (pq(Fr(AB, B if not flip else A)), '조건과 구하는 사건을 바꾸어 나누었다.', CF), (pq(Fr(den - AB, den)), '구하는 사건의 반대쪽 확률을 구했다.', DR), (pq(Fr(den, tot)), '조건이 일어날 확률만 구했다.', DR)]
    st = [('조건부확률의 뼈대', '조건이 되는 사건을 $E$, 구하는 사건을 $F$라 하면 확률은 $\\dfrac{n(E\\cap F)}{n(E)}$이다. 경우의 수 두 개만 세면 된다. 전체 $@{tot}$은 약분되어 쓰이지 않는다.'),
          ('눈을 세 무리로 나누기', '곱이 $@{md}$의 배수인지는 소인수 $2$가 몇 개 있는지로 정해진다. 홀수($1$, $3$, $5$)는 $0$개, $2$와 $6$은 $1$개, $4$는 $2$개를 갖는다. 곱에 $2$가 $@{need}$개 이상 있으면 $@{md}$의 배수이다. 합의 홀짝은 홀수의 개수로만 정해진다.')]
    st += [('조건을 만족시키는 경우', ('곱이 $@{md}$의 배수가 아닌 경우를 세어 뺀다.' + cases(rn) + '모두 $@{nA}$가지이므로 $n(E)=@{tot}-@{nA}=@A$이다.') if not flip else ('합이 ' + bt + '이려면 홀수의 개수가 ' + bt + '여야 한다. 한 주사위에서 홀수와 짝수는 세 개씩이므로 모두 세면 $n(E)=@B$이다.')),
           ('두 사건이 함께 일어나는 경우', '곱이 $@{md}$의 배수이면서 홀수의 개수가 ' + bt + '인 무리를 모은다. 가짓수는 (순서를 정하는 수)$\\times3^{(\\text{홀수의 개수})}\\times2^{(2\\text{나 }6\\text{의 개수})}$이다.' + cases(ry) + '이므로 $n(E\\cap F)=@{AB}$이다.'), ('답', '확률은 $\\dfrac{@{AB}}{@{den}}=@{ps}$이다. $p+q=@V$이다.')]
    st[3] = (st[3][0], st[3][1].replace('이므로 $n(E\\cap F)', '모두 더하면 $n(E\\cap F)'))
    return Q(locals(), v=md + par_, q='한 개의 주사위를 @{nn} 번 던져 ' + q + ' $\\dfrac qp$이다. $p+q$의 값은?' + PQN, val=V, w=w, st=st, sol='눈을 홀수, $2$·$6$, $4$의 세 무리로 나누면 조건을 만족시키는 경우는 $@{den}$가지, 그 가운데 두 사건이 함께 일어나는 경우는 $@{AB}$가지이므로 확률은 $@{ps}$이다.',
             hd='눈의 수를 하나씩 적으면 $@{tot}$가지라 감당할 수 없다. 곱에는 소인수 $2$의 개수만, 합에는 홀수의 개수만 필요하다는 것을 보고 눈을 세 무리로 줄여야 한다.', key='조건부확률은 $\\dfrac{n(E\\cap F)}{n(E)}$로, 전체 경우의 수가 필요 없다.', app='곱의 배수 조건은 소인수의 개수로, 합의 홀짝은 홀수의 개수로 바꾼다.')


@kill(3, '확률', '조건부확률', '처음으로 목표에 닿을 확률', 5)
def walk(g):
    a, b = g.choice([(2, 1), (1, 1), (3, 1), (2, 2), (1, 2), (3, 2)]); n = g.choice([4, 5, 6, 7]); k = g.randint(2, 6); p, how = g.choice([(Fr(1, 3), '$3$의 배수의 눈이'), (Fr(1, 2), '짝수의 눈이'), (Fr(2, 3), '$4$ 이하의 눈이')]); S_ = []
    for z in product((1, 0), repeat=n):
        x = 0; hit = 0
        for i, u in enumerate(z): 
            x += a if u else -b
            if x >= k: hit = i + 1; break
        if hit == n: S_.append(z)
    if not 3 <= len(S_) <= 9: raise Reject
    q_ = 1 - p; P_ = sum(p**sum(z) * q_**(n - sum(z)) for z in S_); V = pq(P_); cnt = {}
    for z in S_: cnt.setdefault(sum(z), []).append(z)
    if V > 999: raise Reject
    ends = sum(1 for z in product((1, 0), repeat=n) if a * sum(z) - b * (n - sum(z)) >= k); alln = sum((p**sum(z) * q_**(n - sum(z)) for z in product((1, 0), repeat=n) if a * sum(z) - b * (n - sum(z)) >= k), Fr(0))
    ps, qs, Ps = F(p), F(q_), F(P_); seq = lambda z: ''.join('○' if u else '×' for u in z); n1 = n - 1
    rows = [f'○가 {i}번, ×가 {n - i}번: {", ".join(seq(z) for z in L)}의 {len(L)}가지. 확률은 ${len(L)}\\times\\left({ps}\\right)^{{{i}}}\\left({qs}\\right)^{{{n - i}}}={F(len(L) * p**i * q_**(n - i))}$' for i, L in sorted(cnt.items())]
    i0 = min(cnt); ok = pq(comb(n, i0) * p**i0 * q_**(n - i0)); must(all(z[-1] for z in S_))
    lowx = k - a; ln = len(S_)
    w = [(pq(alln), '“처음으로”라는 말을 놓치고 $@n$번째에 $@k$ 이상이기만 하면 되는 경우를 모두 세었다.', DR), (ok, '○의 횟수만 맞추고, 그보다 먼저 $@k$에 닿는 순서를 빼지 않았다.', '조건 누락'), (pq(P_ / p), '마지막 시행의 확률을 곱하지 않았다.', '계산 누락'), (pq(1 - P_), '구하는 확률의 반대쪽을 답했다.', DR), (P_.numerator, '$\\dfrac qp$에서 $q$만 답했다.', DR)]
    st = [('시행을 기호로', '좌표가 $@a$만큼 커지는 경우를 ○, $@b$만큼 작아지는 경우를 ×라 하자. ○의 확률은 $@{ps}$, ×의 확률은 $@{qs}$이고, 매번 독립이다.'),
          ('“처음으로”의 뜻', '$@n$번째에 처음으로 $@k$ 이상이 된다는 말은 두 가지를 함께 뜻한다.' + cases([f'{n1}번째까지는 한 번도 ${k}$ 이상이 되지 않는다.', f'{n}번째에 ${k}$ 이상이 된다. 그러려면 마지막은 반드시 ○이고, 바로 앞의 좌표는 ${lowx}$ 이상 ${k}$ 미만이다.'])),
          ('순서를 모두 적기', '원점에서 시작해 좌표를 옮겨 적으며, 도중에 $@k$에 닿으면 그 가지를 버린다. 남는 순서는 다음과 같다.' + cases(rows)), ('답', '서로 겹치지 않는 경우이므로 더하면 $@{Ps}$이다. $p+q=@V$이다.')]
    return Q(locals(), q='수직선의 원점에 점 $\\mathrm{P}$가 있다. 한 개의 주사위를 던져 @{how} 나오면 점 $\\mathrm{P}$를 양의 방향으로 $@a$만큼, 그렇지 않으면 음의 방향으로 $@b$만큼 이동시킨다. 이 시행을 되풀이할 때, $@n$번째 시행에서 처음으로 점 $\\mathrm{P}$의 좌표가 $@k$ 이상이 될 확률은 $\\dfrac qp$이다. $p+q$의 값은?' + PQN, val=V, w=w, st=st, sol='$@{n1}$번째까지 $@k$에 닿지 않고 $@n$번째에 닿는 순서는 모두 @{ln}가지이고, 확률을 더하면 $@{Ps}$이므로 $p+q=@V$이다.',
             hd='독립시행의 공식은 횟수만 세므로 도중에 먼저 목표에 닿는 순서를 걸러 내지 못한다. 순서까지 따져야 하는데, 마지막이 ○로 정해진다는 것을 이용하면 적어야 할 가지가 크게 준다.', key='“처음으로”가 있으면 그 전까지 일어나지 않아야 한다는 조건을 함께 센다.', app='좌표를 세로로, 시행 횟수를 가로로 하는 표를 그려 $@k$에 닿는 칸을 막아 둔다.')


@kill(3, '통계', '확률분포', '확률을 섞어 만든 확률변수', 5)
def mixrv(g):
    n = g.choice([4, 5]); dx = g.choice([1, 2, 3]); s = g.randint(0, 3); x = [s + dx * i for i in range(n)]; al = g.choice([Fr(1, 2), Fr(1, 3), Fr(2, 3), Fr(1, 4), Fr(3, 4)]); c = (1 - al) / n
    W = [g.randint(1, 4) for _ in x]; t = sum(W); pX = [Fr(u, t) for u in W]; EX = sum(p * u for p, u in zip(pX, x)); E2 = sum(p * u * u for p, u in zip(pX, x)); VX = E2 - EX * EX
    pY = [al * p + c for p in pX]; y = list(range(1, n + 1)); EY = sum(p * u for p, u in zip(pY, y)); EY2 = sum(p * u * u for p, u in zip(pY, y)); VY = EY2 - EY * EY
    if EX.denominator > 2 or E2.denominator > 2 or EY.denominator > 6: raise Reject
    mul_ = math.lcm(EY.denominator, 1) * g.choice([1, 2]); V = VY * mul_ * mul_
    if V.denominator > 1 or not 0 < V < 900 or mul_ == 1: raise Reject
    V = int(V); sh = g.randint(1, 9); b0 = s - dx; Z1 = Fr(EX - b0, dx); Z2 = (E2 - 2 * b0 * EX + b0 * b0) / dx**2; s1, s2 = sum(y), sum(u * u for u in y); must(Z1 == sum(p * u for p, u in zip(pX, y)) and Z2 == sum(p * u * u for p, u in zip(pX, y)))
    als, cs, EXs, E2s, VXs, EYs, EY2s, VYs, Z1s, Z2s = map(F, (al, c, EX, E2, VX, EY, EY2, VY, Z1, Z2)); xk = f'{dx}k{co(b0, "")}' if dx > 1 else f'k{co(b0, "")}' if b0 else 'k'; xset = ', '.join(map(str, x)); yset = ', '.join(map(str, y)); inv = f'\\dfrac{{X{co(-b0, "")}}}{{{dx}}}' if dx > 1 else f'X{co(-b0, "")}' if b0 else 'X'
    w = [(VY, '$\\mathrm V(@{mul_}Y+@{sh})$에서 $@{mul_}^2$을 곱하지 않았다.', CF), (VY * mul_, '$@{mul_}^2$이 아니라 $@{mul_}$을 곱했다.', CF), (VX * al * mul_**2 / dx**2, '$\\mathrm V(Y)$가 $\\mathrm V(X)$에 $@{als}$을 곱한 값과 관련 있다고 보고 상수 확률을 빠뜨렸다.', CF), (EY2 * mul_ * mul_, '$\\mathrm E(Y^2)$에서 $\\{\\mathrm E(Y)\\}^2$을 빼지 않았다.', MS), (V + sh, '상수 $@{sh}$를 더한 만큼 분산도 커진다고 보았다.', CF)]
    st = [('두 확률변수의 값을 짝짓기', '$Y=k$일 때 짝이 되는 $X$의 값은 $@{xk}$이다. 거꾸로 $k=@{inv}$이다.'),
          ('상수 $c$ 구하기', '$Y$의 확률을 모두 더하면 $1$이다. $X$의 확률의 합도 $1$이므로 $@{als}\\times1+@n\\times c=1$에서 $c=@{cs}$이다.'),
          ('$X$에서 필요한 값', '$\\mathrm E(X)=@{EXs}$이고 $\\mathrm E(X^2)=\\mathrm V(X)+\\{\\mathrm E(X)\\}^2=@{E2s}$이다. $K=@{inv}$로 놓으면 $\\mathrm E(K)=@{Z1s}$, $\\mathrm E(K^2)=@{Z2s}$이다.'),
          ('$Y$의 평균과 제곱의 평균', '$\\mathrm E(Y)=\\sum k\\left(@{als}\\mathrm P(X=@{xk})+@{cs}\\right)=@{als}\\mathrm E(K)+@{cs}\\times@{s1}=@{EYs}$이다. 같은 방법으로 $\\mathrm E(Y^2)=@{als}\\mathrm E(K^2)+@{cs}\\times@{s2}=@{EY2s}$이다. 여기에서 $@{s1}$은 $1$부터 $@n$까지의 합, $@{s2}$는 그 제곱의 합이다.'),
          ('답', '$\\mathrm V(Y)=@{EY2s}-\\left(@{EYs}\\right)^2=@{VYs}$이다. $\\mathrm V(@{mul_}Y+@{sh})=@{mul_}^2\\mathrm V(Y)=@V$이다.')]
    return Q(locals(), q='두 이산확률변수 $X$, $Y$가 갖는 값은 각각 $@{xset}$과 $@{yset}$이고, $\\mathrm P(Y=k)=@{als}\\mathrm P(X=@{xk})+c$ $(k=@{yset})$이다. $\\mathrm E(X)=@{EXs}$, $\\mathrm V(X)=@{VXs}$일 때, $\\mathrm V(@{mul_}Y+@{sh})$의 값은? (단, $c$는 상수이다.)', val=V, w=w, st=st, sol='확률의 합이 $1$이므로 $c=@{cs}$이다. $\\mathrm E(Y)=@{EYs}$, $\\mathrm E(Y^2)=@{EY2s}$에서 $\\mathrm V(Y)=@{VYs}$이고, $\\mathrm V(@{mul_}Y+@{sh})=@V$이다.',
             hd='$X$의 확률을 하나하나 알 수 없어 표를 채우려고 하면 막힌다. 확률을 몰라도 $\\mathrm E(X)$와 $\\mathrm E(X^2)$만으로 $Y$의 평균과 분산이 정해진다는 것이 핵심이다.', key='$\\sum k\\,\\mathrm P(\\cdots)$ 꼴을 $\\mathrm E$로 묶어 읽는다.', app='$X$의 값을 $k$의 식으로 쓰고, 확률의 합이 $1$이라는 조건부터 쓴다.')


@kill(3, '통계', '정규분포', '두 정규분포의 평균과 표준편차', 5)
def twonorm(g):
    T_ = {Fr(1, 2): '0.1915', Fr(1): '0.3413', Fr(3, 2): '0.4332', Fr(2): '0.4772', Fr(5, 2): '0.4938'}; z = g.choice(list(T_)); z2 = g.choice([u for u in T_ if u != z]); sd = g.choice([2, 4, 6, 8, 10, 12]); p = g.randint(20, 80); up = g.randrange(2)
    m1, m2 = p - z * sd / 2, p + z * sd / 2; c = m2 + z2 * sd if up else m2 - z2 * sd
    if any(Fr(v).denominator > 1 for v in (m1, m2, c)) or c == p: raise Reject
    m1, m2, c = int(m1), int(m2), int(c); pr1 = f'{.5 - float(T_[z]):.4f}'; pr2 = f'{.5 + float(T_[z2]):.4f}' if up else f'{.5 - float(T_[z2]):.4f}'; V = m2 + sd; zs, z2s, tz, tz2 = F(z), F(z2), T_[z], T_[z2]; half = F(z / 2); p2 = 2 * p; sg = '+' if up else '-'; kf = z / 2 + (z2 if up else -z2); one = lambda v: '' if v == 1 else '-' if v == -1 else F(v); zc, z2c, kfs = one(z), one(z2), one(kf); dif = c - p
    must(Fr(m1 + m2, 2) == p and Fr(m2 - m1, sd) == z and Fr(c - m2, sd) == (z2 if up else -z2))
    if kf == 0: raise Reject
    m22 = Fr(2 * p); w = [(m1 + sd, '$m_2$가 아니라 $m_1$에 $\\sigma$를 더했다.', DR), (V - sd, '$m_2$만 답하고 $\\sigma$를 더하지 않았다.', DR), (p + sd, '두 곡선이 만나는 점의 $x$좌표를 $m_2$로 보았다.', CF), (m1 + m2, '$m_1+m_2$를 구했다.', DR), (sd, '$\\sigma$만 답했다.', DR)]
    pl = Plot(m1 - 3.2 * sd, m2 + 3.2 * sd, 0, 1.25, 280, 140, (10, 10, 24, 10)); pl.b.append(line(10, 116, 270, 116)); [pl.curve(lambda x, m=m: math.exp(-((x - m) / sd)**2 / 2), m1 - 3.2 * sd, m2 + 3.2 * sd, cl) for m, cl in ((m1, 'c1'), (m2, 'c2'))]; pl.seg(p, 0, p, math.exp(-((p - m1) / sd)**2 / 2)); pl.b += [txt(pl.X(m1), 131, 'm₁'), txt(pl.X(m2), 131, 'm₂')] + ([txt(pl.X(p), 131, p)] if (m2 - m1) / sd > 1.2 else [])
    st = [('곡선이 만나는 점', '표준편차가 같으면 두 확률밀도함수의 그래프는 모양이 같고 위치만 다르다. 그래서 두 곡선은 두 평균의 한가운데에서 만난다. $\\dfrac{m_1+m_2}{2}=@p$이다.', fig(pl.out('모양이 같은 두 정규분포 곡선'))),
          ('조건 (나)를 표준화하기', '$\\mathrm P(X\\ge m_2)=@{pr1}=0.5-@{tz}$이다. 표에서 $\\mathrm P(0\\le Z\\le@{zs})=@{tz}$이므로 $\\dfrac{m_2-m_1}{\\sigma}=@{zs}$이다.'),
          ('조건 (다)를 표준화하기', '$\\mathrm P(Y\\le@c)=@{pr2}=0.5@{sg}@{tz2}$이므로 $@c$는 평균 $m_2$보다 ' + ('크다' if up else '작다') + '. $\\dfrac{@c-m_2}{\\sigma}=' + ('' if up else '-') + '@{z2s}$이다.'),
          ('연립하기', '첫째와 둘째 식에서 $m_2=@p+@{half}\\sigma$이다. 셋째 식에서 $@c=m_2@{sg}@{z2c}\\sigma=@p+\\left(@{half}@{sg}@{z2s}\\right)\\sigma$이므로 $@{kfs}\\sigma=@{dif}$이고 $\\sigma=@{sd}$이다.'),
          ('답', '$m_2=@p+@{half}\\times@{sd}=@{m2}$이고 $m_1=@{m1}$이다. 따라서 $m_2+\\sigma=@V$이다.')]
    return Q(locals(), v=up, q='정규분포 $\\mathrm N(m_1,\\sigma^2)$을 따르는 확률변수 $X$와 정규분포 $\\mathrm N(m_2,\\sigma^2)$을 따르는 확률변수 $Y$가 다음 조건을 만족시킨다. 표준정규분포표를 이용하여 구한 $m_2+\\sigma$의 값은? (단, $m_1<m_2$이다.)', pas=ZT, box=['(가) $X$, $Y$의 확률밀도함수의 그래프가 만나는 점의 $x$좌표는 $@p$이다.', '(나) $\\mathrm P(X\\ge m_2)=@{pr1}$', '(다) $\\mathrm P(Y\\le@c)=@{pr2}$'], val=V, w=w, st=st, sol='두 곡선은 두 평균의 한가운데에서 만나므로 $m_1+m_2=@{p2}$이고, 표준화하면 $m_2-m_1=@{zc}\\sigma$, $@c-m_2=' + ('' if up else '-') + '@{z2c}\\sigma$이다. 풀면 $m_2=@{m2}$, $\\sigma=@{sd}$이다.',
             hd='미지수가 셋인데 조건이 그래프, 확률, 확률로 모양이 제각각이다. 조건 하나가 일차식 하나로 바뀐다는 것을 믿고 차례로 옮겨 적어야 한다. 확률이 $0.5$보다 큰지 작은지로 평균의 왼쪽, 오른쪽을 가리는 것도 중요하다.', key='표준편차가 같은 두 정규분포 곡선은 두 평균의 한가운데에서 만난다.', app='확률마다 $0.5$와 견주어 평균의 어느 쪽인지 그림에 먼저 표시한다.')


@kill(3, '통계', '통계적 추정', '분포를 찾아 구하는 표본평균의 확률', 5)
def sampmean(g):
    c = [g.randint(1, 4) for _ in range(3)]; t = sum(c); xs = g.choice([[1, 2, 3], [0, 1, 2], [0, 2, 4], [1, 3, 5]]); n = g.choice([2, 3, 3]); p = [Fr(u, t) for u in c]; mu = sum(a * b for a, b in zip(p, xs)); v = sum(a * b * b for a, b in zip(p, xs)) - mu * mu
    if mu.denominator > 6 or (v / n).denominator > 40 or c[0] == c[2]: raise Reject
    T_ = g.choice(range(n * xs[0] + (xs[1] - xs[0]), n * xs[2], xs[1] - xs[0])); mb = Fr(T_, n); rows = []; P_ = Fr(0)
    for i in range(n + 1):
        for j in range(n - i + 1):
            k = n - i - j
            if i * xs[0] + j * xs[1] + k * xs[2] == T_:
                o = factorial(n) // (factorial(i) * factorial(j) * factorial(k)); q_ = o * p[0]**i * p[1]**j * p[2]**k; P_ += q_; rows.append((i, j, k, o, q_))
    must(P_ == sum((math.prod(p[i] for i in z) for z in product(range(3), repeat=n) if sum(xs[i] for i in z) == T_), Fr(0)))
    if len(rows) < 2 or pq(P_) > 999: raise Reject
    V = pq(P_); mus, vs, Ps, mbs, ps = F(mu), F(v / n), F(P_), F(mb), [F(u) for u in p]; sgs = F(v); e2 = F(v + mu * mu); a, b, d = xs; xset = f'{a}, {b}, {d}'; p1, p2_, p3 = ps
    nm = lambda i, j, k: ', '.join(str(x) for x, u in zip(xs, (i, j, k)) for _ in range(u)); lines = [f'$\\{{{nm(i, j, k)}\\}}$: 순서가 ${o}$가지이므로 확률은 ' + f'${o}' + ''.join(f'\\times{u if m == 1 else f"({u})^{m}" if False else chr(92) + "left(" + u + chr(92) + "right)^" + str(m)}' for u, m in zip(ps, (i, j, k)) if m) + f'={F(q_)}$' for i, j, k, o, q_ in rows]
    noord = sum((q_ / o for *_, o, q_ in rows), Fr(0)); w = [(pq(noord), '뽑힌 수의 순서를 생각하지 않아 같은 수의 묶음을 한 가지로만 세었다.', DP), (pq(max(r[4] for r in rows)), '합이 같은 묶음 가운데 하나만 세었다.', CA), (P_.numerator, '$\\dfrac qp$에서 $q$만 답했다.', DR), (pq(1 - P_), '구하는 확률의 반대쪽을 답했다.', DR), (pq(Fr(sum(r[3] for r in rows), 3**n)), '세 값의 확률이 모두 같다고 보고 세었다.', CF)]
    sx = a * 1; eq1 = '+'.join(f'{u}p_{i + 1}' if u != 1 else f'p_{i + 1}' for i, u in enumerate(xs) if u); eq2 = '+'.join(f'{u * u}p_{i + 1}' if u != 1 else f'p_{i + 1}' for i, u in enumerate(xs) if u)
    st = [('표본평균의 평균과 분산에서 모집단으로', '$\\mathrm E(\\overline X)=\\mathrm E(X)$이고 $\\mathrm V(\\overline X)=\\dfrac{\\mathrm V(X)}{@n}$이다. 그래서 $\\mathrm E(X)=@{mus}$, $\\mathrm V(X)=@n\\times@{vs}=@{sgs}$이고 $\\mathrm E(X^2)=@{sgs}+\\left(@{mus}\\right)^2=@{e2}$이다.'),
          ('모집단의 확률 구하기', '$X=@a$, $@b$, $@d$일 확률을 $p_1$, $p_2$, $p_3$이라 하면 식이 세 개 나온다.' + cases(['$p_1+p_2+p_3=1$', f'${eq1}={mus}$', f'${eq2}={e2}$']) + '연립해서 풀면 $p_1=@{p1}$, $p_2=@{p2_}$, $p_3=@{p3}$이다.'),
          ('표본평균을 합으로 바꾸기', '$\\overline X=@{mbs}$라는 말은 뽑은 $@n$개의 수의 합이 $@{T_}$라는 말이다. 합이 $@{T_}$가 되는 묶음을 찾고, 묶음마다 뽑는 순서까지 센다.' + cases(lines)), ('답', '모두 더하면 $@{Ps}$이므로 $p+q=@V$이다.')]
    return Q(locals(), q='모집단의 확률변수 $X$가 갖는 값은 $@a$, $@b$, $@d$이다. 이 모집단에서 크기가 $@n$인 표본을 임의추출하여 구한 표본평균 $\\overline X$에 대하여 $\\mathrm E(\\overline X)=@{mus}$, $\\mathrm V(\\overline X)=@{vs}$일 때, $\\mathrm P\\left(\\overline X=@{mbs}\\right)=\\dfrac qp$이다. $p+q$의 값은?' + PQN, val=V, w=w, st=st, sol='$\\mathrm E(X)=@{mus}$, $\\mathrm V(X)=@{sgs}$에서 $X$의 확률은 차례로 $@{p1}$, $@{p2_}$, $@{p3}$이다. 합이 $@{T_}$인 경우의 확률을 더하면 $@{Ps}$이다.',
             hd='표본평균의 분포를 묻는데 모집단의 확률이 주어지지 않았다. 표본평균의 평균과 분산에서 거꾸로 모집단을 찾고, 다시 앞으로 돌아와 확률을 구해야 한다.', key='$\\overline X$의 조건은 $\\mathrm E(X)$, $\\mathrm V(X)$로, $\\overline X$의 값은 합으로 바꾼다.', app='합이 같은 묶음을 모두 적고, 묶음마다 순서의 수를 곱한다.')


@kill(3, '경우의 수', '중복조합과 이항정리', '두 이항식의 곱에서 계수 조건', 4)
def binomco(g):
    m, n = g.randint(3, 6), g.randint(3, 6); a = g.randint(1, 3); b = -g.randint(1, 3); u = m * a + n * b
    c1, c2 = u, comb(m, 2) * a * a + m * n * a * b + comb(n, 2) * b * b; k = 3; mu = lambda *L: [sum(L[0][i] * L[1][d - i] for i in range(d + 1) if i < len(L[0]) and d - i < len(L[1])) for d in range(4)]
    A = [comb(m, i) * a**i for i in range(m + 1)]; B = [comb(n, i) * b**i for i in range(n + 1)]; c = mu(A, B); must(c[1] == c1 and c[2] == c2); V = c[3]
    sols = [(x, y) for x in range(1, 40) for y in range(-60, 0) if m * x + n * y == c1 and comb(m, 2) * x * x + m * n * x * y + comb(n, 2) * y * y == c2]
    if sols != [(a, b)] or V == 0 or abs(V) > 900: raise Reject
    # a 를 b 로: a = (c1 - n b)/m → 제곱의 합: m a² + n b² = c1² - 2c2
    s2 = c1 * c1 - 2 * c2; must(s2 == m * a * a + n * b * b); q2 = n * (m + n); q1 = -2 * c1 * n; q0 = c1 * c1 - m * s2; must(q2 * b * b + q1 * b + q0 == 0); g_ = math.gcd(q2, q1, q0); quad = P([q2 // g_, q1 // g_, q0 // g_], 'b'); ob = Fr(-q1, q2) - b; obs = F(ob)
    t = [A[i] * B[3 - i] for i in range(4)]; c12 = c1 * c1; cc2 = 2 * c2; md, nd = ('' if a == 1 else a), ('-' if b == -1 else b)
    rows = [f'앞에서 $x^{i}$, 뒤에서 $x^{3 - i}$: ${CC_(m, i)}\\times{par0(a)}^{i}\\times{CC_(n, 3 - i)}\\times{par0(b)}^{3 - i}={t[i]}$' for i in range(4)]
    w = [(sum(abs(x) for x in t), '$b$가 음수라는 조건을 놓쳐 $b=@{ab}$으로 계산했다.', SG), (t[1] + t[2], '두 이항식에서 $x$와 $x^2$을 하나씩 고르는 경우만 더하고 한쪽에서 $x^3$이 나오는 경우를 빠뜨렸다.', CA), (t[0] + t[3], '한쪽에서 $x^3$이 나오는 경우만 더했다.', CA), (comb(m, 3) * a**3 * 1 + comb(n, 3) * b**3 * 1 + t[1], '$x^2$과 $x$를 고르는 두 경우 가운데 하나를 빠뜨렸다.', CA), (comb(m + n, 3) * (a + b)**3 if a + b else c2, '두 이항식을 하나로 합쳐 $(1+(a+b)x)$의 거듭제곱처럼 다루었다.' if a + b else '$x^3$이 아니라 $x^2$의 계수를 답했다.', CF)]; ab = -b
    st = [('계수를 $a$, $b$의 식으로', '$(1+ax)^{@m}$에서 $x$의 계수는 $@m a$, $(1+bx)^{@n}$에서 $x$의 계수는 $@n b$이다. 곱에서 $x$는 한쪽에서만 나오므로 $@m a+@n b=@{c1}$이다.'),
          ('$x^2$의 계수를 깔끔하게', '$x^2$의 계수는 $@{m2}a^2+@{mn}ab+@{n2}b^2=@{c2}$이다. 이대로 풀어도 되지만, 첫 식을 제곱한 것에서 이 식의 $2$배를 빼면 $ab$가 사라진다. $(@m a+@n b)^2-2(@{m2}a^2+@{mn}ab+@{n2}b^2)=@m a^2+@n b^2$이므로 $@m a^2+@n b^2=@{c12}-2\\times@!{c2}=@{s2}$이다.'),
          ('연립하여 $a$, $b$ 구하기', '$@m a=@{c1}-@n b$를 제곱해 넣고 정리하면 $@{quad}=0$이다. 두 근은 $b=@b$와 $b=@{obs}$인데, $a$는 자연수, $b$는 음의 정수이므로 $a=@a$, $b=@b$이다.'),
          ('$x^3$의 계수', '두 이항식에서 차수의 합이 $3$이 되도록 고르는 경우를 모두 더한다.' + cases(rows)), ('답', '모두 더하면 $@V$이다.')]; m2, n2, mn = comb(m, 2), comb(n, 2), m * n
    return Q(locals(), q='자연수 $a$와 음의 정수 $b$에 대하여 다항식 $(1+ax)^{@m}(1+bx)^{@n}$의 전개식에서 $x$의 계수가 $@{c1}$, $x^2$의 계수가 $@{c2}$일 때, $x^3$의 계수는?', val=V, w=w, st=st, sol='$@m a+@n b=@{c1}$과 $@m a^2+@n b^2=@{s2}$를 풀면 $a=@a$, $b=@b$이다. 차수의 합이 $3$이 되는 네 경우를 더하면 $x^3$의 계수는 $@V$이다.',
             hd='$x^2$의 계수를 그대로 쓰면 $a$, $b$가 뒤섞인 이차식이 되어 계산이 길어진다. 첫 조건을 제곱해 $ab$를 없애는 것이 시간을 줄이는 열쇠이고, 마지막에는 네 경우를 빠짐없이 더해야 한다.', key='두 이항식의 곱에서 $x^r$의 계수는 차수의 합이 $r$인 경우를 모두 더한 것이다.', app='$ab$가 거슬리면 일차식을 제곱해 이차식과 견주어 없앤다.')


def par0(v): return f'({v})' if v < 0 else v


@kill(3, TR3, '사인법칙과 코사인법칙', '같은 원을 나누어 갖는 두 삼각형', 5)
def twocirc(g):
    # 삼각형 ABC, BC 위의 점 D: 외접원의 반지름의 비 = AB:AC, 각 BAC = 120 또는 60, BD:DC = p:q
    ang = g.choice([60, 120]); b_, c_, a_ = g.choice(TT[ang]); k = g.choice([1, 1, 2]); AB, AC, BC = c_ * k, b_ * k, a_ * k; p, q_ = g.choice([(1, 1), (1, 2), (2, 1), (1, 3), (3, 1), (2, 3), (3, 2)]); BD, DC = Fr(BC * p, p + q_), Fr(BC * q_, p + q_)
    cB = Fr(AB * AB + BC * BC - AC * AC, 2 * AB * BC); AD2 = AB * AB + BD * BD - 2 * AB * BD * cB; must(AD2 == Fr(q_ * AB * AB + p * AC * AC, p + q_) - BD * DC)
    sg = g.choice([9, 1]); R2 = lambda x2, s2: x2 / (4 * s2)  # 외접원 ABD 의 넓이 = π (AD/(2 sin B))²
    sB2 = 1 - cB * cB; S1 = AD2 / (4 * sB2); cC = Fr(AC * AC + BC * BC - AB * AB, 2 * AC * BC); S2 = AD2 / (4 * (1 - cC * cC)); must(abs(S1 / S2 - Fr(AB * AB, AC * AC) ** 1) >= 0)
    must(S1 * AC * AC == S2 * AB * AB)
    ratio = Fr(AB * AB, AC * AC); S = S1; V = pq(S)
    if AB == AC or V > 999 or S.denominator > 200 or S.denominator == 1: raise Reject
    s = '-\\dfrac12' if ang == 120 else '\\dfrac12'; cBs, sB2s, AD2s, BDs, Ss = F(cB), F(sB2), F(AD2), F(BD), F(S); BC2 = BC * BC; s1, s2_ = AB * AB, AC * AC; ab, ac = AB, AC; pr = 2 * AB * AC; rs = F(ratio); fr = F(Fr(p, p + q_))
    th = math.acos(float(cB)); A_ = (AB * math.cos(th), AB * math.sin(th)); b0, X, (W_, H_) = tri([A_, (0, 0), (BC, 0), (float(BD), 0)], 250, 180, 'ABCD', [(A_, (float(BD), 0))]); fg = svg(W_, H_, ''.join(b0), '변 BC 위에 점 D가 있는 삼각형 ABC')
    w = [(pq(S2), '삼각형 ACD의 외접원의 넓이를 구했다.', DR), (pq(4 * S), '사인법칙의 $2R$를 $R$로 놓고 계산했다.', CF), (pq(AD2), '반지름을 구하지 않고 $\\overline{AD}^2$의 값으로 답했다.', DR), (pq(Fr(AC * AC) / (4 * sB2)), '삼각형 ABD가 아니라 삼각형 ABC의 외접원의 넓이를 구했다.', DR), (S.numerator, '$\\dfrac qp$에서 $q$만 답했다.', DR)]
    st = [('BC의 길이', '삼각형 ABC에서 코사인법칙을 쓰면 $\\overline{BC}^2=@{ab}^2+@{ac}^2-2\\times@{ab}\\times@{ac}\\times\\left(@s\\right)=@{BC2}$이므로 $\\overline{BC}=@{BC}$이다. 점 D는 이 변을 $@p:@{q_}$로 나누므로 $\\overline{BD}=@{BC}\\times@{fr}=@{BDs}$이다.', fig(fg)),
          ('각 B의 사인과 코사인', '삼각형 ABC에서 $\\cos B=\\dfrac{@{ab}^2+@{BC}^2-@{ac}^2}{2\\times@{ab}\\times@{BC}}=@{cBs}$이다. $\\sin^2B=1-\\cos^2B=@{sB2s}$이다. 나중에 반지름의 제곱이 필요하므로 사인도 제곱인 채로 둔다.'),
          ('AD의 길이', '각 B는 삼각형 ABD에도 들어 있다. 이 삼각형에서 코사인법칙을 쓰면 $\\overline{AD}^2=@{ab}^2+\\left(@{BDs}\\right)^2-2\\times@{ab}\\times@{BDs}\\times\\left(@{cBs}\\right)=@{AD2s}$이다.'),
          ('외접원의 넓이', '삼각형 ABD의 외접원의 반지름을 $R$라 하면 사인법칙에서 $2R=\\dfrac{\\overline{AD}}{\\sin B}$이다. 양변을 제곱하면 $4R^2=\\dfrac{\\overline{AD}^2}{\\sin^2B}$이므로 $R^2=@{AD2s}\\div@{sB2s}\\div4=@{Ss}$이다. 넓이는 $@{Ss}\\pi$이다.'),
          ('답', '$\\dfrac qp=@{Ss}$이므로 $p+q=@V$이다.')]
    return Q(locals(), v=ang, q='$\\overline{\\mathrm{AB}}=@{ab}$, $\\overline{\\mathrm{AC}}=@{ac}$, $\\angle\\mathrm{BAC}=@{ang}°$인 삼각형 $\\mathrm{ABC}$가 있다. 변 $\\mathrm{BC}$ 위의 점 $\\mathrm{D}$에 대하여 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=@p:@{q_}$일 때, 삼각형 $\\mathrm{ABD}$의 외접원의 넓이는 $\\dfrac qp\\pi$이다. $p+q$의 값은?' + PQN, val=V, w=w, st=st, sol='코사인법칙으로 $\\overline{BC}=@{BC}$, $\\cos B=@{cBs}$, $\\overline{AD}^2=@{AD2s}$를 차례로 구하고 사인법칙을 쓰면 외접원의 반지름의 제곱은 $@{Ss}$이다.',
             hd='필요한 값이 $\\overline{AD}$와 $\\sin B$인데 둘 다 바로 나오지 않는다. 두 삼각형이 함께 갖는 각 B를 다리로 삼아 큰 삼각형에서 얻은 값을 작은 삼각형으로 옮겨야 한다.', key='외접원의 넓이는 $\\pi R^2$이고 $R=\\dfrac{\\overline{AD}}{2\\sin B}$이다.', app='두 삼각형이 함께 갖는 변이나 각을 먼저 찾아 표시한다.')


TT = {A: [(a, b, c) for a in range(2, 17) for b in range(2, 17) if a != b for c in [math.isqrt(a * a + b * b + (a * b if A == 120 else -a * b))] if c * c == a * a + b * b + (a * b if A == 120 else -a * b)] for A in (60, 120)}


@kill(3, '지수함수와 로그함수', '지수와 로그', '로그의 정수 부분이 달라지는 자연수의 개수', 5)
def logfloor(g):
    b = g.choice([2, 2, 3]); m = g.choice([3, 5, 6, 7, 9, 11, 12] if b == 2 else [2, 4, 5, 7, 8, 10]); e = next(k for k in range(9) if b**k <= m < b**(k + 1)); hi = g.randrange(2); j = e + hi; N = g.randint(60, 400)
    fl = lambda x: next(k for k in range(30) if b**k <= x < b**(k + 1)); V = sum(fl(m * x) == fl(x) + j for x in range(1, N + 1)); rows = []; tot = 0; K = fl(N); full = 0
    for k in range(K + 1):
        lo, up = b**k, b**(k + 1) - 1
        if hi: lo = -(-b**(k + j) // m)
        else: up = (b**(k + j + 1) - 1) // m
        full += max(up - lo + 1, 0); up2 = min(up, N); c = max(up2 - lo + 1, 0); tot += c; cl, cr = f'\\dfrac{{{b**(k + j)}}}{{{m}}}' if hi else str(b**k), str(b**(k + 1)) if hi else f'\\dfrac{{{b**(k + j + 1)}}}{{{m}}}'
        rows.append(f'$k={k}$: ${cl}\\le x<{cr}$' + (f'이고 $x\\le{N}$' if up > N else '') + (f'이므로 ${lo}$부터 ${up2}$까지 ${c}$개' if c > 1 else f'이므로 ${lo}$의 $1$개' if c else '인 자연수는 없다'))
    must(tot == V)
    if V < 12: raise Reject
    be, be1 = b**e, b**(e + 1); mt = f'{be}<{m}<{be1}'; e1 = e + 1; other = N - V; lm = f'\\log_{b}{m}'; js = f'+{j}' if j else ''; K1 = K + 1; jk, jk1 = 'k' + (f'+{j}' if j else ''), f'k+{j + 1}'
    last = max(min(b**(K + 1) - 1 if hi else (b**(K + j + 1) - 1) // m, N) - (-(-b**(K + j) // m) if hi else b**K) + 1, 0)
    w = [(other, f'정수 부분의 차가 ${2 * e + 1 - j}$인 자연수를 세었다.', DR), (full, '마지막 구간에서 $x\\le@N$이라는 조건을 쓰지 않았다.', '조건 누락'), (V - last, '마지막 구간 $k=@K$를 빠뜨렸다.', CA), (V + K1, '구간마다 끝값을 하나씩 더 세었다.', BD), (N if not hi else V - K1, '$@m x$의 정수 부분이 언제나 같은 만큼 커진다고 보았다.' if not hi else '구간마다 왼쪽 끝값을 하나씩 빼고 세었다.', CF)]
    st = [('정수 부분을 부등식으로', '$f(x)=k$라는 것은 $k\\le\\log_@b x<k+1$, 곧 $@b^k\\le x<@b^{k+1}$이라는 뜻이다. $f(@m x)=f(x)@{js}$이면 $f(@m x)=@{jk}$이므로 $@b^{@{jk}}\\le@m x<@b^{@{jk1}}$도 함께 성립해야 한다.'),
          ('두 부등식을 겹치기', '둘째 부등식을 $@m$으로 나누면 $\\dfrac{@b^{@{jk}}}{@m}\\le x<\\dfrac{@b^{@{jk1}}}{@m}$이다. $@{mt}$이므로 ' + ('왼쪽 끝은 $@b^k$보다 크고, 오른쪽 끝은 $@b^{k+1}$보다 크다. 겹치는 부분은 $\\dfrac{@b^{@{jk}}}{@m}\\le x<@b^{k+1}$이다.' if hi else '왼쪽 끝은 $@b^k$보다 작고, 오른쪽 끝은 $@b^{k+1}$보다 작다. 겹치는 부분은 $@b^k\\le x<\\dfrac{@b^{@{jk1}}}{@m}$이다.')),
          ('$k$마다 자연수 세기', '$x$는 $@N$ 이하이므로 $k$는 $0$부터 $@K$까지만 넣으면 된다. 분수가 나오는 끝은 자연수가 되도록 올리거나 버린다.' + cases(rows)), ('답', '모두 더하면 $@V$이다. 작은 수 몇 개를 처음 식에 직접 넣어 보면 세는 방향이 맞는지 확인할 수 있다.')]
    return Q(locals(), v=b * 2 + hi, q='자연수 $x$에 대하여 $\\log_@b x$의 정수 부분을 $f(x)$라 할 때, $f(@m x)=f(x)@{js}$를 만족시키는 $@N$ 이하의 자연수 $x$의 개수는?', val=V, w=w, st=st, sol='$f(x)=k$로 놓으면 조건은 $@b^k\\le x<@b^{k+1}$과 $@b^{@{jk}}\\le@m x<@b^{@{jk1}}$이 함께 성립하는 것이다. $k=0$부터 $@K$까지 자연수를 세어 더하면 $@V$이다.',
             hd='$\\log_@b @m x=\\log_@b x+@{lm}$에서 멈추기 쉽다. 정수 부분은 더하기로 나뉘지 않으므로 부등식 두 개로 바꾸어 겹치는 범위를 찾아야 한다. 마지막 구간은 $@N$에서 잘린다는 것도 놓치기 쉽다.', key='$\\log_ax$의 정수 부분이 $k$이다 $\\Leftrightarrow$ $a^k\\le x<a^{k+1}$', app='로그의 정수 부분이 나오면 거듭제곱으로 구간을 나눈 표부터 만든다.')


@kill(3, '미분', '도함수의 활용', '실근의 개수로 정하는 삼차함수', 6)
def cubcount(g):
    # f 최고차항 계수 a>0, |f(x)|=k ... : f(x) 극대 M (x=p), 극소 -M (x=q). |f(x)|=M 의 서로 다른 실근 4개.
    d = g.choice([1, 1, 2]); k = g.choice([1, 2, 3, 4]); p = g.randint(-3, 3); q_ = p + 2 * d; mid = p + d; M_ = 2 * k * d**3; f = add(mul([k], mul([1, -mid], mul([1, -mid], [1, -mid]))), mul([-3 * k * d * d], [1, -mid]))
    must(ev(f, p) == M_ and ev(f, q_) == -M_ and ev(dv(f), p) == 0 == ev(dv(f), q_)); r1, r2 = p - d, q_ + d; must(ev(f, r1) == -M_ and ev(f, r2) == M_)
    t = g.choice([x for x in range(-4, 7) if x not in (p, q_, r1, r2, mid)]); V = ev(f, t)
    if not -999 < V < 999: raise Reject
    neg = ev([-x for x in f], t); fs = P(f); kk = '' if k == 1 else k; k3 = 3 * k * d * d; mid_s = par(mid); sm = 4 * mid
    w = [(neg, '$f(@p)>0$이라는 조건을 놓쳐 극대와 극소를 바꾸었다.', '조건 누락'), (V + M_, '극솟값을 $-@{M_}$이 아니라 $0$으로 놓았다.', CF), (V + 2 * M_, '극솟값을 $@{M_}$으로 놓았다.', SG), (ev(add(mul([k], mul([1, -mid], mul([1, -mid], [1, -mid]))), [0]), t), '가운데 점을 기준으로 한 일차항을 빠뜨렸다.', MS), (V + k, '최고차항의 계수를 구할 때 계산이 어긋났다.', '계산 누락')]
    lo_, hi_ = r1 - .35 * d, r2 + .35 * d; pl = Plot(lo_, hi_, -M_ * 2.2, M_ * 2.2, 260, 190, (30, 10, 12, 12)); pl.curve(lambda x: ev(f, x), lo_, hi_, n=200); pl.b += [line(30, pl.Y(v), 250, pl.Y(v), 'ds') for v in (M_, -M_)] + [txt(26, pl.Y(v) + 4, v, 'end') for v in (M_, -M_)] + [line(30, pl.Y(0), 250, pl.Y(0))]
    for x in (r1, p, q_, r2): pl.dot(x, float(ev(f, x)), str(x), 0, -7 if ev(f, x) > 0 else 16)
    kd = 4 * k * d**3 if True else 0; dd = 2 * d; dc = d**3; MM = 2 * M_
    st = [('$|f(x)|=@{M_}$을 두 가로선으로', '$|f(x)|=@{M_}$은 $f(x)=@{M_}$ 또는 $f(x)=-@{M_}$이다. 곡선 $y=f(x)$가 두 가로선 $y=@{M_}$, $y=-@{M_}$과 만나는 점의 수가 모두 $4$이어야 한다.'),
          ('$4$개가 되는 모양', '삼차함수는 가로선 하나와 $1$개, $2$개, $3$개의 점에서 만난다. 합이 $4$이려면 $1+3$이거나 $2+2$이다. 그런데 조건 (나)에서 $f(@p)=@{M_}$인 $x=@p$에서 접선의 기울기가 $0$이므로 가로선 $y=@{M_}$은 곡선에 접한다. 여기에서 만나는 점은 $2$개이다(극값이 아닌 곳에서 접하면 만나는 점이 가로선마다 $1$개뿐이라 합이 $2$가 되어 버린다). 그래서 $y=-@{M_}$과도 $2$개의 점에서 만나야 하고, $-@{M_}$은 다른 극값이다.', fig(pl.out('두 가로선에 접하는 삼차함수의 그래프'))),
          ('삼차함수의 비율 이용하기', '$x=@p$에서 극대이고 극솟값을 갖는 $x$를 $\\beta$라 하자. 삼차함수의 그래프는 극대점과 극소점의 가운데 점에 대하여 대칭이고, 극대·극소와 높이가 같은 다른 점까지 네 점의 $x$좌표는 같은 간격으로 놓인다. 네 실근의 합이 $@{sm}$이므로 가운데의 $x$좌표는 $@{sm}\\div4=@{mid}$이고, 간격은 $@{mid}-@!p=@d$이다. 그래서 $\\beta=@{q_}$이다.'),
          ('식 세우기', '가운데 점 $(@{mid}, 0)$을 지나므로 $f(x)=a@{mid_s}^3-3a\\times@d^2@{mid_s}$로 쓸 수 있다. 미분하면 $3a\\{@{mid_s}^2-@d^2\\}$이 되어 $x=@p$, $x=@{q_}$에서 $0$이 되는 것을 확인할 수 있다. $f(@p)=2a\\times@d^3=@{M_}$에서 $a=@k$이다.'),
          ('답', '$f(x)=@{fs}$이므로 $f(@t)=@V$이다.')]
    st[3] = (st[3][0], st[3][1].replace(f'\\times{d}^2', '' if d == 1 else f'\\times{d}^2')) if d == 1 else st[3]
    return Q(locals(), q='최고차항의 계수가 양수인 삼차함수 $f(x)$가 다음 조건을 만족시킬 때, $f(@t)$의 값은?', box=['(가) 방정식 $|f(x)|=@{M_}$의 서로 다른 실근의 개수는 $4$이고, 네 실근의 합은 $@{sm}$이다.', '(나) $f(@p)=@{M_}$, $f^{\\prime}(@p)=0$'], val=V, w=w, st=st, sol='두 가로선 $y=@{M_}$, $y=-@{M_}$이 모두 곡선에 접해야 하므로 극댓값은 $@{M_}$, 극솟값은 $-@{M_}$이다. 네 실근의 합에서 극소인 $x=@{q_}$를 구하면 $f(x)=@{fs}$이다.',
             hd='미지수 네 개를 그대로 두고 식을 세우면 실근의 개수 조건을 쓸 수 없다. 개수를 “두 가로선과 만나는 점의 수”로 바꿔 그래프의 모양을 정한 다음에야 식이 나온다. 삼차함수의 네 점이 같은 간격으로 놓인다는 것도 알고 있어야 한다.', key='삼차함수에서 극대, 극소와 높이가 같은 두 점까지 네 점의 $x$좌표는 같은 간격이다.', app='실근의 개수 조건은 가로선을 움직이며 모양부터 그린다.')


@kill(3, '적분', '정적분의 활용', '구간의 최댓값으로 정의된 함수의 적분', 5)
def maxint(g):
    p = g.randint(1, 3); d = g.choice([1, 1, 2]); q_ = p + 2 * d; r = q_ + d; T = r + g.randint(1, 2); sg = g.choice([1, 1, -1]); c = g.randint(-4, 6); f = [2, -3 * (p + q_), 6 * p * q_, 0]
    if (p + q_) % 2: raise Reject
    f = [1, Fr(-3 * (p + q_), 2), 3 * p * q_, 0]; f = [sg * x for x in f]; f[3] = c; M_ = ev(f, p); must(ev(f, r) == M_ and ev(dv(f), p) == 0)
    I1, I2, I3 = integ(f, 0, p), M_ * (r - p), integ(f, r, T); V = I1 + I2 + I3
    cmp_ = max if sg > 0 else min; n = 4000; must(abs(sum(cmp_(float(ev(f, Fr(T * i, 400) * Fr(k, 40))) for k in range(41)) for i in range(400)) * T / 400 - float(V)) < abs(float(V)) * .03 + 1.2)
    ans = pq(V)
    if V <= 0 or not 3 < ans < 1000: raise Reject
    big, small, exv = ('최댓값', '크', '극댓값') if sg > 0 else ('최솟값', '작', '극솟값'); fs = P(f); d3 = P(dv(f)); lead = 3 * sg; pp, pq_, pr2 = par(p), par(q_), par(p) ; I1s, I2s, I3s, Vs = F(I1), F(I2), F(I3), F(V); rp = r - p; ext2 = '극솟값' if sg > 0 else '극댓값'; sgn = '' if sg > 0 else '-'; up, dn = ('증가', '감소') if sg > 0 else ('감소', '증가'); lb = '커' if sg > 0 else '작아'; plain = integ(f, 0, T)
    w = [(pq(abs(plain)) if plain else ans + 1, '$g(t)$를 $f(t)$로 놓고 그대로 적분했다.', CF), (pq(abs(I1 + M_ * (T - p))), '$t=@r$ 뒤에도 $g(t)$가 일정하다고 보았다.', CA), (pq(abs(I1 + M_ * (q_ - p) + integ(f, q_, T))), '$g(t)$가 일정한 구간이 $x=@{q_}$에서 끝난다고 보았다.', BD), (V.numerator, '$\\dfrac qp$에서 $q$만 답했다.' if V.denominator > 1 else '$p=1$을 더하지 않았다.', DR), (pq(abs(I1 + I3)) if I1 + I3 else ans + 2, '$g(t)$가 일정한 구간의 넓이를 빠뜨렸다.', CA)]
    ys = [float(ev(f, x)) for x in (0, p, q_, T)]; lo_, hi_ = min(ys), max(ys); h = hi_ - lo_; pl = Plot(-.3, T + .4, lo_ - h * .12, hi_ + h * .12, 260, 190, (16, 10, 24, 10)); pl.curve(lambda x: ev(f, x), 0, T, n=200); pl.curve(lambda x: ev(f, x) if x <= p else M_ if x <= r else ev(f, x), 0, T, 'c2', 200); [pl.dot(x, float(M_), str(x), 0, -8 if sg > 0 else 17) for x in (p, r)]
    st = [('$f(x)$의 모양', '$f^{\\prime}(x)=@{d3}=@{lead}@{pp}@{pq_}$이므로 $x=@p$에서 ' + exv + ' $f(@p)=@{M_}$, $x=@{q_}$에서 ' + ext2 + '을 갖는다. $0\\le x\\le@p$에서는 ' + up + '하고, $@p$와 $@{q_}$ 사이에서는 ' + dn + '하고, 그 뒤로는 다시 ' + up + '한다.'),
          ('$g(t)$는 어떻게 달라지나', '$t$를 $0$에서 오른쪽으로 옮기며 닫힌구간 $[0, t]$에서의 ' + big + '을 지켜본다.' + cases([f'$0\\le t\\le{p}$: 계속 {up}하므로 구간의 오른쪽 끝에서 {big}이다. $g(t)=f(t)$', f'$x={p}$를 지난 뒤: 함수가 {dn}하므로 {big}은 이미 지나온 $f({p})={F(M_)}$에 머문다.', f'다시 $f(t)$가 ${F(M_)}$보다 {lb}지는 순간부터: $g(t)=f(t)$'])),
          ('머무는 구간의 끝 찾기', '$f(x)=@{M_}$인 다른 $x$를 찾는다. $x=@p$에서 접하므로 $f(x)-@!{M_}=@{sgn}@{pp}^2(x-b)$이고, $x^2$의 계수를 견주면 $2\\times@p+b=@{sq}$에서 $b=@r$이다. 그래서 $@p\\le t\\le@r$에서 $g(t)=@{M_}$이다.', fig(pl.out('삼차함수와 구간의 최댓값 또는 최솟값의 그래프'))),
          ('세 구간으로 나누어 적분', cases([f'$\\displaystyle\\int_0^{{{p}}}f(t)dt={I1s}$', f'$\\displaystyle\\int_{{{p}}}^{{{r}}}{par0(F(M_)) if M_ < 0 else F(M_)}\\,dt={F(M_)}\\times{rp}={I2s}$', f'$\\displaystyle\\int_{{{r}}}^{{{T}}}f(t)dt={I3s}$'])),
          ('답', '모두 더하면 $@{Vs}$이므로 $p+q=@{ans}$이다.')]; sq = F(Fr(3 * (p + q_), 2)); M_ = int(M_) if Fr(M_).denominator == 1 else M_
    return Q(locals(), v=sg, q='함수 $f(x)=@{fs}$와 $t\\ge0$인 실수 $t$에 대하여 닫힌구간 $[0, t]$에서 함수 $f(x)$의 ' + big + '을 $g(t)$라 하자. $\\displaystyle\\int_0^{@T}g(t)dt=\\dfrac qp$일 때, $p+q$의 값은?' + PQN, val=ans, w=w, st=st, sol='$g(t)$는 $0\\le t\\le@p$에서 $f(t)$, $@p\\le t\\le@r$에서 $@{M_}$, $t\\ge@r$에서 $f(t)$이다. 세 구간의 적분을 더하면 $@{Vs}$이다.',
             hd='$g(t)$는 식으로 주어지지 않고 말로 정의되어 있다. $t$를 움직이며 값이 언제 멈추고 언제 다시 움직이는지 그려야 한다. 다시 움직이는 자리 $t=@r$를 극값의 자리 $x=@{q_}$로 착각하기 쉽다.', key='구간의 최댓값은 극댓값에 머물다가, 함수가 그 값을 다시 넘는 곳부터 움직인다.', app='말로 정의된 함수는 변수를 조금씩 움직이며 그래프를 먼저 그린다.')


@kill(3, '수열', '수학적 귀납법', '부호에 따라 규칙이 바뀌는 수열', 5)
def signseq(g):
    p = g.randint(1, 6); m = g.choice([-1, -2, -2, -3]); q_ = g.randint(0, 6); n = g.choice([4, 5, 5]); v = g.randint(-5, 8); ask = g.randrange(2)
    step = lambda x: x - p if x >= 0 else m * x + q_
    inv = lambda y: [x for x, ok in ((y + p, y + p >= 0), (Fr(y - q_, m), Fr(y - q_, m) < 0)) if ok]
    lv = {n: [Fr(v)]}
    for k in range(n - 1, 0, -1): lv[k] = sorted({Fr(x) for y in lv[k + 1] for x in inv(y)})
    top = lv[1]; S = sum(top)
    def run(x):
        for _ in range(n - 1): x = step(x)
        return x
    must(all(run(x) == v for x in top) and [x for x in (Fr(i, 27 * 16) for i in range(-60 * 432, 60 * 432, 12)) if run(x) == v and x not in top] == [])
    if not 3 <= len(top) <= 6 or any(x.denominator > 9 for x in top): raise Reject
    if ask == 0: V, qs, nm = S, '모든 $a_1$의 값의 합은?', '합'
    else: V, qs, nm = max(top) - min(top), '$a_1$의 최댓값과 최솟값의 차는?', '차'
    if V.denominator > 1:
        k_ = V.denominator; val = pq(V)
        if ask == 0: qs = '모든 $a_1$의 값의 합은 $\\dfrac qp$이다. $p+q$의 값은?' + PQN
        else: qs = '$a_1$의 최댓값과 최솟값의 차는 $\\dfrac qp$이다. $p+q$의 값은?' + PQN
        fin = f'이므로 $p+q={val}$이다.'
    else: val = int(V); fin = '이다.'
    if V <= 0 or not 1 < val < 1000: raise Reject
    A = F
    rows = []
    for k in range(n - 1, 0, -1):
        t = []
        for y in lv[k + 1]:
            x1, x2 = y + p, Fr(y - q_, m); s1 = f'${A(x1)}$' if x1 >= 0 else f'(${A(x1)}$은 음수라 버림)'; s2 = f'${A(x2)}$' if x2 < 0 else f'(${A(x2)}$은 음수가 아니라 버림)'; t.append(f'$a_{{{k + 1}}}={A(y)}$에서 {s1}, {s2}')
        rows.append(f'$a_{{{k}}}$: ' + '; '.join(t))
    bad = {n: [Fr(v)]}
    for k in range(n - 1, 0, -1): bad[k] = sorted({x for y in bad[k + 1] for x in (y + p, Fr(y - q_, m))})
    fv = (lambda L: sum(L)) if ask == 0 else (lambda L: max(L) - min(L)); enc = (lambda u: pq(abs(u))) if V.denominator > 1 else (lambda u: u)
    tops = ', '.join(f'${A(x)}$' for x in top); r2 = f'{"-" if m == -1 else m}a_n' + (f'+{q_}' if q_ else ''); Vs = F(V); nm1 = n - 1; am = -m; back2 = (f'\\dfrac{{{q_}-y}}{{{am}}}' if q_ else f'-\\dfrac{{y}}{{{am}}}') if am > 1 else (f'{q_}-y' if q_ else '-y')
    w = [(enc(fv(bad[1])), '되짚어 나온 수의 부호를 확인하지 않고 모두 남겼다.', OV), (enc(fv(lv[2])), '$a_1$이 아니라 $a_2$가 될 수 있는 수로 답했다.', DR), (enc(fv([x for x in top if x >= 0] or [0]) or V + 1), '음수인 $a_1$을 빠뜨렸다.', CA), (enc(fv([x for x in top if x < 0] or [0]) or V + 2), '음수인 $a_1$만 찾았다.', CA), (len(top), '값을 구하지 않고 $a_1$의 개수를 답했다.', DR), (V.numerator, '$\\dfrac qp$에서 $q$만 답했다.', DR)]
    st = [('거꾸로 가는 까닭', '$a_1$은 실수라 넣어 볼 수가 끝없이 많다. 알고 있는 값 $a_{@n}=@v$에서 거꾸로 한 항씩 되짚으면 후보가 많아야 두 갈래씩 늘어난다.'),
          ('되짚는 규칙과 확인할 것', '다음 항이 $y$일 때 앞의 항 $x$는 둘 가운데 하나이다.' + cases([f'$x\\ge0$이었다면 $y=x-{p}$이므로 $x=y+{p}$이다. 이 값이 $0$ 이상일 때만 남긴다.', f'$x<0$이었다면 $x={back2}$이다. 이 값이 음수일 때만 남긴다.']) + '확인을 건너뛰면 실제로는 다른 규칙을 따를 수가 섞여 들어온다.'),
          ('한 단계씩 되짚기', cases(rows)), ('찾은 값', '$a_1$이 될 수 있는 값은 @{tops}이다. 하나를 골라 처음 규칙대로 $@{nm1}$번 옮기면 $@v$가 나온다.'), ('답', '구하는 ' + nm + '는 $@{Vs}$' + fin)]
    if nm == '합': st[-1] = ('답', '구하는 합은 $@{Vs}$' + fin)
    return Q(locals(), v=ask * 2 + (m == -1), q='수열 $\\{a_n\\}$이 모든 자연수 $n$에 대하여 $a_{n+1}=\\begin{cases}a_n-@p&(a_n\\ge0)\\\\ @{r2}&(a_n<0)\\end{cases}$를 만족시킨다. $a_{@n}=@v$가 되도록 하는 ' + qs, val=val, w=w, st=st, sol='$a_{@n}=@v$에서 거꾸로 되짚으며 부호가 맞지 않는 값을 버리면 $a_1$은 @{tops}이다. 구하는 값은 $@{Vs}$이다.',
             hd='항이 자연수라는 말이 없으므로 음수와 분수도 후보이다. 되짚을 때마다 부호를 확인해야 하고, 한 번 버릴 것을 놓치면 그 뒤로 가지가 두 배씩 늘어난다.', key='앞의 항을 구하면 그 값의 부호가 사용한 규칙의 조건과 맞는지 확인한다.', app='두 규칙을 $x$에 대하여 미리 풀어 놓고, 표로 한 줄씩 되짚는다.')
