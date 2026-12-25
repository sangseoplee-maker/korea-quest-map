"""고2(일부)·고3 확률과 통계"""
from mathlib import *
import math
from itertools import product, permutations, combinations
A1, A2, A3 = '경우의 수', '확률', '통계'
G = '3'; H = '23'
C_ = lambda n, r: f'{{}}_{{{n}}}\\mathrm{{C}}_{{{r}}}'
HH = lambda n, r: f'{{}}_{{{n}}}\\mathrm{{H}}_{{{r}}}'
Z = {'0.5': .1915, '1.0': .3413, '1.5': .4332, '2.0': .4772, '2.5': .4938, '3.0': .4987}
ZT = table(['$z$', '$\\mathrm{P}(0\\le Z\\le z)$'], [[k, f'{v:.4f}'] for k, v in list(Z.items())[:5]], '표준정규분포표')


@tpl(H, A1, '여러 가지 순열', 2, '중복순열과 자연수', sa=True)
def reperm(g):
    n = g.randint(4, 6); r = g.choice([3, 4]); d = list(range(1, n + 1)); f = g.choice([0, 1, 2])
    h = [lambda t: t[-1] % 2 == 1, lambda t: t[0] >= 3, lambda t: 1 in t][f]; v = sum(h(t) for t in product(d, repeat=r)); nm = '세' if r == 3 else '네'
    if v > 999: raise Reject
    o = (n + 1) // 2
    t = ['홀수', f'${3*10**(r-1)}$보다 큰 수', '숫자 $1$이 적어도 한 번 들어간 수'][f]; s = [f'일의 자리는 홀수 {o}가지, 나머지 {r-1}자리는 각각 {n}가지이다. ${o}\\times{n}^{r-1}={v}$', f'맨 앞자리는 $3$ 이상인 {n-2}가지, 나머지는 각각 {n}가지이다. ${n-2}\\times{n}^{r-1}={v}$', f'전체 ${n}^{r}$에서 $1$이 하나도 없는 ${n-1}^{r}$을 뺀다. ${n**r}-{(n-1)**r}={v}$'][f]
    p = sum(h(t) for t in permutations(d, r))
    return dict(v=f, lv=2 + (f == 2), q='숫자 ' + ', '.join(f'${i}$' for i in d) + f' 중에서 중복을 허락하여 {r}개를 택해 일렬로 나열하여 만들 수 있는 {nm} 자리 자연수 중 {t}의 개수는?', val=v, wrong=[(p, '중복을 허락하지 않고 세었다.', '조건 누락'), (n**r, '조건을 쓰지 않은 전체의 개수이다.', '조건 누락'), (n**r - v, '여사건의 개수이다.', '발문 오독'), (r * n**(r - 1), '한 자리를 고정해 겹쳐 세었다.', '중복 처리')], sol=s + '이다.', key='중복을 허락하면 자리마다 가짓수가 같다.', app='제한이 있는 자리부터 정한다.')


@tpl(H, A1, '여러 가지 순열', 3, '같은 것이 있는 순열', sa=True)
def multperm(g):
    f = g.choice([0, 1])
    if f == 0:
        a, b, c = g.choice([(2, 2, 1), (3, 1, 1), (2, 2, 2), (3, 2, 1), (3, 2, 2), (4, 2, 1), (3, 3, 1), (2, 1, 1), (3, 1, 2), (4, 1, 1)]); n = a + b + c; L = 'a' * a + 'b' * b + 'c' * c; S = set(permutations(L)); h = g.choice([0, 1, 2])
        k = [lambda p: True, lambda p: p[0] == p[-1] == 'a', lambda p: p[0] != p[-1]][h]; v = sum(map(k, S)); al = len(S); t = ['', '양 끝에 모두 $a$가 오도록 ', '양 끝에 서로 다른 문자가 오도록 '][h]
        if v == 0 or v > 999: raise Reject
        s = [f'$\\dfrac{{{n}!}}{{{a}!\\,{b}!\\,{c}!}}={v}$이다.', f'양 끝에 $a$를 놓고 남은 {n-2}개를 나열하면 $\\dfrac{{{n-2}!}}{{{a-2}!\\,{b}!\\,{c}!}}={v}$이다.', f'전체 ${al}$가지에서 양 끝이 같은 문자인 ${al-v}$가지를 빼면 ${v}$이다.'][h]
        return dict(v=f'0{h}', lv=2 + (h > 0) + (h == 2), q=f'$a$가 {a}개, $b$가 {b}개, $c$가 {c}개 적힌 {n}장의 카드를 모두 한 번씩 사용하여 {t}일렬로 나열하는 경우의 수는? (단, 같은 문자가 적힌 카드는 서로 구별하지 않는다.)', val=v, wrong=[(factorial(n), '같은 문자를 구별해서 세었다.', '중복 처리'), (al if h else al // 2, '조건을 쓰지 않았거나 나누는 수를 잘못 골랐다.', '조건 누락'), (al - v if h else al * a, '여사건을 답했거나 한 종류의 중복을 처리하지 않았다.', '발문 오독')], sol=s, key='같은 것이 있으면 $\\dfrac{n!}{p!q!r!}$이다.', app='자리가 정해진 문자를 먼저 놓는다.')
    w, h = g.randint(3, 5), g.randint(3, 4); px, py = g.randint(1, w - 1), g.randint(1, h - 1); al = comb(w + h, w); via = comb(px + py, px) * comb(w - px + h - py, w - px); k = g.choice([0, 1]); v = via if k == 0 else al - via
    b = []; S = 34; X = lambda x: 22 + x * S; Y = lambda y: 14 + (h - y) * S
    for i in range(w + 1): b.append(line(X(i), Y(0), X(i), Y(h)))
    for j in range(h + 1): b.append(line(X(0), Y(j), X(w), Y(j)))
    for n_, x, y in (('A', 0, 0), ('P', px, py), ('B', w, h)): b += [f'<circle class="pd" cx="{X(x)}" cy="{Y(y)}" r="4"/>', txt(X(x) - (10 if n_ != 'B' else -10), Y(y) + (14 if n_ == 'A' else -5), n_)]
    return dict(v=f'1{k}', lv=2 + k, fig=svg(X(w) + 26, Y(0) + 20, ''.join(b), '바둑판 모양의 도로망'), q=f'그림과 같이 직사각형 모양으로 연결된 도로망이 있다. 이 도로망을 따라 A 지점에서 출발하여 P 지점을 {"지나" if k == 0 else "지나지 않고"} B 지점까지 최단 거리로 가는 경우의 수는?', val=v, wrong=[(al, 'P 지점에 관한 조건을 쓰지 않았다.', '조건 누락'), (al - v, '반대 조건의 경우의 수를 구했다.', '발문 오독'), (comb(px + py, px) + comb(w - px + h - py, w - px), '이어지는 두 경우를 곱하지 않고 더했다.', '곱의 법칙 실수')], sol=f'P를 지나는 경우의 수는 $\\dfrac{{{px+py}!}}{{{px}!\\,{py}!}}\\times\\dfrac{{{w-px+h-py}!}}{{{w-px}!\\,{h-py}!}}={via}$이다.' + (f' 전체 $\\dfrac{{{w+h}!}}{{{w}!\\,{h}!}}={al}$에서 빼면 ${v}$이다.' if k else ''), key='최단 거리는 오른쪽과 위쪽 이동을 나열하는 순열이다.', app='지점을 거치면 구간별로 나누어 곱한다.')


@tpl(G, A1, '중복조합과 이항정리', 3, '중복조합', sa=True, w=1.5)
def repcomb(g):
    f = g.choice([0, 1, 2, 3]); n = g.randint(5, 13); k = g.choice([3, 3, 4]); V = 'xyzw'[:k]; eq = '+'.join(V) + f'={n}'
    A = [t for t in product(range(n + 1), repeat=k) if sum(t) == n]
    if f == 0: h = lambda t: min(t) >= 1; c = f'방정식 ${eq}$를 만족시키는 자연수 ${", ".join(V)}$의 모든 순서쌍의 개수는?'; s = f'각 문자에 1을 먼저 주면 남은 합은 {n-k}이다. ${HH(k, n-k)}={C_(n-1, n-k)}$'
    elif f == 1: m = g.randint(2, 3); h = lambda t: t[0] >= m; c = f'방정식 ${eq}$를 만족시키는 음이 아닌 정수 ${", ".join(V)}$의 순서쌍 중 $x\\ge{m}$인 것의 개수는?'; s = f'$x$에 {m}을 먼저 주면 남은 합은 {n-m}이다. ${HH(k, n-m)}={C_(n-m+k-1, n-m)}$'
    elif f == 2: h = lambda t: all(x % 2 == 1 for x in t); c = f'방정식 ${eq}$를 만족시키는 홀수인 자연수 ${", ".join(V)}$의 모든 순서쌍의 개수는?'; s = f'각 문자를 $2a+1$ 꼴로 놓으면 $a$들의 합은 {(n-k)//2}이다. 음이 아닌 정수해를 센다. ${HH(k, max((n-k)//2, 0))}$'
    else: m = g.randint(2, 4); h = lambda t: t[0] != m; c = f'방정식 ${eq}$를 만족시키는 음이 아닌 정수 ${", ".join(V)}$의 순서쌍 중 $x\\ne{m}$인 것의 개수는?'; s = f'전체 ${HH(k, n)}={len(A)}$에서 $x={m}$인 ${HH(k-1, n-m)}={comb(n-m+k-2, k-2)}$을 뺀다.'
    v = sum(map(h, A)); 
    if v < 3 or v > 999: raise Reject
    return dict(v=f, lv=2 + (f > 0) + (f == 2), q=c, val=v, wrong=[(len(A), '조건을 쓰지 않은 음이 아닌 정수해의 개수이다.', '조건 누락'), (comb(n, k - 1), '$n-1$ 대신 $n$으로 계산했다.', '공식 혼동'), (len(A) - v, '여사건의 개수이다.', '발문 오독')], sol=s + ('' if s.endswith('.') else '이다.') + f' 답은 ${v}$이다.', key='$x_1+\\cdots+x_k=n$의 음이 아닌 정수해는 ${}_k\\mathrm{H}_n$개이다.', app='최솟값 조건은 미리 나누어 주고 남은 합으로 센다.')


@tpl(G, A1, '중복조합과 이항정리', 2, '이항정리와 계수', sa=True, w=1.2)
def binom(g):
    n = g.randint(4, 8); a = g.choice([1, 2, 3, -1, -2]); f = g.choice([0, 1]); 
    if f == 0:
        k = g.randint(1, n - 1); v = comb(n, k) * a**(n - k)
        if abs(v) > 3000: raise Reject
        return dict(v=0, q=f'다항식 $(x{co(a, "")})^{n}$의 전개식에서 ${"x" if k == 1 else f"x^{k}"}$의 계수는?', val=v, lo=-3000, wrong=[(comb(n, k), f'상수항 ${a}$의 거듭제곱을 빠뜨렸다.', '항 누락'), (comb(n, k) * a**k, f'${a}$의 지수를 잘못 붙였다.', '지수 실수'), (comb(n, k) * a, f'${a}$를 한 번만 곱했다.', '지수 실수'), (-v, '부호를 틀렸다.', '부호')], sol=f'일반항은 ${C_(n, "r")}x^r({a})^{{{n}-r}}$이다. $r={k}$이면 ${comb(n, k)}\\times({a})^{n-k}={v}$이다.', key='$(a+b)^n$의 일반항은 ${}_n\\mathrm{C}_ra^rb^{n-r}$이다.', app='구하려는 차수가 되는 $r$를 먼저 정한다.')
    m = g.choice([1, 2]); a = abs(a) + 0; tgt = g.choice([t for t in range(-4, 6)]); 
    # (x^m + a/x)^n : m r - (n-r) = tgt
    if (tgt + n) % (m + 1): raise Reject
    r = (tgt + n) // (m + 1)
    if not 0 < r < n: raise Reject
    v = comb(n, r) * a**(n - r); nm = '상수항' if tgt == 0 else f'$x{"" if tgt == 1 else "^{%d}" % tgt}$의 계수'
    if v > 5000 or tgt < 0: raise Reject
    return dict(v=1, lv=3, q=f'$\\left({"x" if m == 1 else "x^2"}+\\dfrac{{{a}}}{{x}}\\right)^{n}$의 전개식에서 {nm}는?'.replace('상수항는', '상수항은'), val=v, wrong=[(comb(n, r), f'${a}$의 거듭제곱을 빠뜨렸다.', '항 누락') if a > 1 else (comb(n, r) + n, '다른 항의 계수를 더했다.', '항 번호 실수'), (comb(n, r - 1) * a**(n - r + 1), '차수를 맞추는 $r$를 하나 어긋나게 잡았다.', '항 번호 실수'), (comb(n, r) * a**r, f'${a}$의 지수를 잘못 붙였다.', '지수 실수')], sol=f'일반항 ${C_(n, "r")}{"x" if m == 1 else "(x^2)"}^r\\left(\\dfrac{{{a}}}{{x}}\\right)^{{{n}-r}}$의 차수는 ${m+1}r-{n}$이다. 이것이 ${tgt}$이려면 $r={r}$이므로 답은 ${v}$이다.', key='일반항의 차수를 $r$로 나타내 원하는 차수와 같게 놓는다.', app='분모의 $x$는 지수를 빼는 것임을 잊지 않는다.')


@tpl(G, A1, '중복조합과 이항정리', 5, '조건이 있는 함수의 개수', sa=True, w=1.3)
def funcnt(g):
    n, m = g.choice([(4, 5), (5, 4), (4, 6), (5, 5), (4, 4)]); f = g.choice([0, 1, 2, 3]); X, Y = range(1, n + 1), range(1, m + 1); k = g.randint(2, n - 1)
    allf = product(Y, repeat=n)
    if f == 0: h = lambda t: all(t[i] <= t[i + 1] for i in range(n - 1)) and t[0] != t[-1]; c = [f'(가) $X$의 임의의 두 원소 $x_1, x_2$에 대하여 $x_1<x_2$이면 $f(x_1)\\le f(x_2)$이다.', f'(나) $f(1)\\ne f({n})$']; s = f'(가)를 만족시키는 함수는 ${HH(m, n)}={comb(m+n-1, n)}$개이고, $f(1)=f({n})$이면 모든 값이 같아 {m}개이다. 빼면 된다.'
    elif f == 1: h = lambda t: all(t[i] <= t[i + 1] for i in range(n - 1)) and t[k - 1] == 3; c = ['(가) $x_1<x_2$이면 $f(x_1)\\le f(x_2)$이다.', f'(나) $f({k})=3$']; s = f'$f({k})=3$의 왼쪽 {k-1}개는 1부터 3까지, 오른쪽 {n-k}개는 3부터 {m}까지에서 중복조합으로 고른다. ${HH(3, k-1)}\\times{HH(m-2, n-k)}$'
    elif f == 2: h = lambda t: len(set(t)) == 3; c = ['(가) 함수 $f$의 치역의 원소의 개수는 $3$이다.']; s = f'치역을 고르는 방법 ${C_(m, 3)}={comb(m, 3)}$가지에, 세 값이 모두 나오도록 대응시키는 $3^{n}-3\\times2^{n}+3={3**n-3*2**n+3}$가지를 곱한다.'
    else: h = lambda t: sum(t) % 2 == 0 and t[0] < t[1]; c = ['(가) $f(1)<f(2)$', f'(나) $f(1)+f(2)+\\cdots+f({n})$의 값은 짝수이다.']; s = '$f(1)<f(2)$인 쌍을 합의 홀짝에 따라 나누고, 남은 원소의 함숫값의 합이 같은 홀짝이 되는 경우를 센다.'
    v = sum(map(h, allf))
    if not 3 < v < 1000 or m < 3: raise Reject
    return dict(v=f, lv=4 + (f in (2, 3)), box=c, q=f'두 집합 $X=\\{{{", ".join(map(str, X))}\\}}, Y=\\{{{", ".join(map(str, Y))}\\}}$에 대하여 다음 조건을 만족시키는 함수 $f:X\\to Y$의 개수는?', val=v, wrong=[(comb(m + n - 1, n), '조건 하나만 쓴 결과이다.', '조건 누락'), *([(comb(m, n), '함숫값이 모두 다르다고 보았다.', '조건 해석')] if m >= n else []), (v // 2, '두 경우 가운데 하나만 세었다.', '경우 누락')], sol=s + f' 답은 ${v}$이다.', key='크기 순서가 정해진 함수는 중복조합, 치역이 정해진 함수는 여사건으로 센다.', app='조건이 붙은 원소에서 경우를 나눈다.')


@tpl(G, A2, '확률의 뜻과 활용', 2, '주머니와 카드의 확률', sa=False, w=1.4)
def ballprob(g):
    a, b = g.randint(2, 6), g.randint(2, 6); k = g.choice([2, 3]); f = g.choice([0, 1, 2]); n = a + b; al = comb(n, k)
    h = [lambda r: 0 < r < k, lambda r: r == 1, lambda r: r >= 2][f]; v = Fr(sum(comb(a, r) * comb(b, k - r) for r in range(k + 1) if h(r) and k - r <= b), al)
    if v in (0, 1): raise Reject
    t = [f'꺼낸 공 중에 흰 공과 검은 공이 모두 있을 확률은?', '흰 공이 정확히 한 개일 확률은?', '흰 공이 두 개 이상일 확률은?'][f]
    p = Fr(a, n); ind = sum(comb(k, r) * p**r * (1 - p)**(k - r) for r in range(k + 1) if h(r))
    return dict(v=f, q=f'흰 공 {a}개와 검은 공 {b}개가 들어 있는 주머니에서 임의로 {k}개의 공을 동시에 꺼낼 때, {t}', val=v, wrong=[(ind, '꺼낸 공을 다시 넣는 상황으로 계산했다.', '상황 오해'), (1 - v, '여사건의 확률을 답했다.', '발문 오독'), (Fr(a, n), '흰 공 하나를 꺼낼 확률이다.', '발문 오독'), (Fr(1, 2), '두 색이 반반이라고 보았다.', '성급한 일반화')], sol=f'전체 경우의 수는 ${C_(n, k)}={al}$이다. 조건에 맞는 경우의 수는 ${v*al}$이므로 확률은 ${F(v)}$이다.', key='동시에 꺼내면 조합으로 센다.', app='“모두 있을” “이상” 같은 표현은 여사건이 빠를 수 있다.')


@tpl(G, A2, '확률의 뜻과 활용', 3, '여사건과 확률의 덧셈정리')
def diceprob(g):
    f = g.choice([0, 1, 2, 3]); m = g.randint(3, 6); S = list(product(range(1, 7), repeat=2)); 
    E = [(f'두 눈의 수의 곱이 ${m}$의 배수', lambda a, b: a * b % m == 0), (f'두 눈의 수의 합이 ${m+3}$ 이상이거나 두 눈의 수가 같을', lambda a, b: a + b >= m + 3 or a == b), (f'두 눈의 수의 최댓값이 ${m}$일', lambda a, b: max(a, b) == m), (f'첫 번째 눈의 수가 두 번째 눈의 수의 배수일', lambda a, b: a % b == 0)][f]
    v = Fr(sum(E[1](a, b) for a, b in S), 36); u = Fr(sum(E[1](a, b) for a, b in S if a <= b), 21)
    return dict(v=f, lv=2 + (f == 1), q=f'한 개의 주사위를 두 번 던질 때, {E[0]}{"일" if f == 0 else ""} 확률은?', val=v, wrong=[(u, '순서를 구별하지 않고 21가지로 세었다. 각 경우의 가능성이 같지 않다.', '근원사건 오류'), (1 - v, '여사건의 확률을 답했다.', '발문 오독'), (v + Fr(1, 36), '한 경우를 더 세었다.', '중복 처리'), (v - Fr(1, 36), '한 경우를 빠뜨렸다.', '경우 누락'), (v + Fr(1, 12), '겹치는 경우를 두 번 세었다.', '중복 처리')], sol=f'전체 36가지 가운데 조건에 맞는 순서쌍은 {v*36}가지이므로 확률은 ${F(v)}$이다.', key='주사위를 두 번 던지면 순서쌍 36가지가 모두 같은 가능성을 갖는다.', app='$6\\times6$ 표를 그려 색칠한다.')


@tpl(G, A2, '조건부확률', 2, '표로 주어진 조건부확률', w=1.2)
def condtable(g):
    a, b, c, d = [5 * g.randint(2, 20) for _ in range(4)]; N = a + b + c + d
    (r1, r2, c1, c2, w) = g.choice([('남학생', '여학생', '축구', '농구', '선호하는 운동'), ('1학년', '2학년', '버스', '지하철', '통학 수단'), ('A반', 'B반', '찬성', '반대', '의견'), ('오전 방문', '오후 방문', '체험 참여', '체험 불참', '참여 여부')])
    f = g.choice([0, 1]); v = Fr(a, a + b) if f == 0 else Fr(a, a + c)
    if len({v, Fr(a, a + c), Fr(a, a + b), Fr(a, N)}) < 3: raise Reject
    t = f'이 조사에 참여한 사람 중에서 임의로 선택한 한 명이 {r1 if f == 0 else c1}에 해당할 때, 이 사람이 {c1 if f == 0 else r1}에도 해당할 확률은?'
    return dict(v=f, lv=2, fig=table(['구분', c1, c2, '합계'], [[r1, a, b, a + b], [r2, c, d, c + d], ['합계', a + c, b + d, N]], '(단위: 명)'), q=f'표는 어느 집단 {N}명의 {w}을(를) 조사한 결과이다. {t}'.replace('운동을(를)', '운동을').replace('수단을(를)', '수단을').replace('의견을(를)', '의견을').replace('여부을(를)', '여부를'), val=v, wrong=[(Fr(a, a + c) if f == 0 else Fr(a, a + b), '조건과 결론을 바꿔 계산했다. 분모는 “~일 때”에 해당하는 인원이다.', '조건 뒤바꿈'), (Fr(a, N), '전체 인원을 분모로 썼다.', '분모 오류'), (Fr(b, a + b) if f == 0 else Fr(c, a + c), '반대 항목의 확률을 구했다.', '발문 오독'), (Fr(a + b, N) if f == 0 else Fr(a + c, N), '조건이 일어날 확률을 구했다.', '발문 오독')], sol=f'조건에 해당하는 인원은 {a+b if f == 0 else a+c}명이고 그중 두 가지에 모두 해당하는 인원은 {a}명이다. 확률은 ${F(v)}$이다.', key='조건부확률은 조건에 해당하는 것만 전체로 본다.', app='표에서 조건에 해당하는 줄만 남기고 가린다.')


@tpl(G, A2, '조건부확률', 4, '원인을 거꾸로 묻는 조건부확률', w=1.2)
def bayes(g):
    a, b, c, d = g.randint(1, 5), g.randint(1, 5), g.randint(1, 5), g.randint(1, 5); f = g.choice([0, 1]); k = g.choice([1, 2])
    pA = Fr(k, 3) if f == 0 else Fr(1, 2); h = f'한 개의 주사위를 던져 나온 눈의 수가 ${2*k}$ 이하이면 주머니 A에서, 그렇지 않으면 주머니 B에서' if f == 0 else '동전 한 개를 던져 앞면이 나오면 주머니 A에서, 뒷면이 나오면 주머니 B에서'
    x, y = pA * Fr(a, a + b), (1 - pA) * Fr(c, c + d); v = x / (x + y)
    if v == Fr(1, 2) or Fr(a, a + b) == Fr(c, c + d): raise Reject
    return dict(v=f, lv=3 + (f == 0), q=f'주머니 A에는 흰 공 {a}개와 검은 공 {b}개, 주머니 B에는 흰 공 {c}개와 검은 공 {d}개가 들어 있다. {h} 임의로 공 한 개를 꺼낸다. 꺼낸 공이 흰 공일 때, 이 공이 주머니 A에서 나온 공일 확률은?', val=v, wrong=[(x, '흰 공이면서 A에서 나올 확률까지만 구했다. 조건으로 나누어야 한다.', '분모 오류'), (x + y, '흰 공이 나올 확률을 답했다.', '발문 오독'), (Fr(a, a + b), 'A에서 흰 공이 나올 확률을 답했다. 조건과 결론이 바뀌었다.', '조건 뒤바꿈'), (Fr(a, a + c), '두 주머니의 흰 공 개수만 비교했다.', '성급한 일반화'), (1 - v, 'B에서 나왔을 확률을 답했다.', '발문 오독')], sol=f'A에서 흰 공이 나올 확률은 ${F(pA)}\\times{F(Fr(a, a+b))}={F(x)}$, B에서 흰 공이 나올 확률은 ${F(1-pA)}\\times{F(Fr(c, c+d))}={F(y)}$이다. 구하는 확률은 $\\dfrac{{{F(x, False)}}}{{{F(x, False)}+{F(y, False)}}}={F(v)}$이다.', key='결과를 알 때 원인의 확률은 (원인을 거친 확률)÷(결과의 전체 확률)이다.', app='갈래를 나누어 확률을 곱한 뒤 해당하는 갈래만 남긴다.')


@tpl(G, A2, '조건부확률', 2, '사건의 독립과 종속')
def indep(g):
    p, q = Fr(g.randint(1, 5), 6), Fr(g.randint(1, 3), 4); f = g.choice([0, 1, 2])
    if f == 0: v = p + q - p * q; t = f'두 사건 $A, B$가 서로 독립이고 $\\mathrm{{P}}(A)={F(p)}, \\mathrm{{P}}(B)={F(q)}$일 때, $\\mathrm{{P}}(A\\cup B)$의 값은?'; s = f'$\\mathrm{{P}}(A\\cap B)={F(p)}\\times{F(q)}={F(p*q)}$이므로 $\\mathrm{{P}}(A\\cup B)={F(p)}+{F(q)}-{F(p*q)}={F(v)}$이다.'; w = [(p + q if p + q < 1 else 1 - p * q, '겹치는 부분을 빼지 않았거나 잘못 처리했다.', '공식 혼동'), (p * q, '교집합의 확률을 답했다.', '발문 오독'), (1 - v, '여사건의 확률을 답했다.', '발문 오독')]
    elif f == 1: v = q; t = f'두 사건 $A, B$가 서로 독립이고 $\\mathrm{{P}}(A)={F(p)}, \\mathrm{{P}}(A\\cap B)={F(p*q)}$일 때, $\\mathrm{{P}}(B)$의 값은?'; s = f'$\\mathrm{{P}}(A\\cap B)=\\mathrm{{P}}(A)\\mathrm{{P}}(B)$이므로 $\\mathrm{{P}}(B)={F(q)}$이다.'; w = [(p * p * q, '나누어야 하는데 곱했다.', '계산 과정'), (abs(p - p * q), '두 확률을 뺐다.', '공식 혼동'), (1 - q, '여사건의 확률을 답했다.', '발문 오독')]
    else: v = p * (1 - q); t = f'두 사건 $A, B$가 서로 독립이고 $\\mathrm{{P}}(A)={F(p)}, \\mathrm{{P}}(B)={F(q)}$일 때, $\\mathrm{{P}}(A\\cap B^C)$의 값은?'; s = f'$A$와 $B^C$도 독립이므로 ${F(p)}\\times{F(1-q)}={F(v)}$이다.'; w = [(p * q, '$B^C$가 아니라 $B$를 썼다.', '발문 오독'), (1 - p * q, '드모르간의 법칙을 잘못 적용했다.', '개념 혼동'), ((1 - p) * q, '여사건을 취할 대상을 바꿨다.', '발문 오독')]
    if v == 0 or v >= 1: raise Reject
    return dict(v=f, lv=1 + (f == 2), q=t, val=v, wrong=w, sol=s, key='독립이면 $\\mathrm{P}(A\\cap B)=\\mathrm{P}(A)\\mathrm{P}(B)$이다.', app='독립과 배반을 구별한다. 배반이면 교집합의 확률이 0이다.')


@tpl(G, A2, '조건부확률', 3, '독립시행의 확률')
def bernoulli(g):
    n = g.randint(3, 6); f = g.choice([0, 1, 2]); 
    if f < 2:
        p, w0 = g.choice([(Fr(1, 2), '한 개의 동전을 {n}번 던져 앞면이'), (Fr(1, 3), '한 개의 주사위를 {n}번 던져 3의 배수의 눈이'), (Fr(2, 3), '한 개의 주사위를 {n}번 던져 4 이하의 눈이'), (Fr(1, 6), '한 개의 주사위를 {n}번 던져 6의 눈이')]); k = g.randint(1, n - 1)
        b = lambda r: comb(n, r) * p**r * (1 - p)**(n - r); v = b(k) if f == 0 else 1 - b(0) if k == 1 else sum(b(r) for r in range(k, n + 1)); t = w0.format(n=n) + (f' 정확히 {k}번 나올 확률은?' if f == 0 else f' {k}번 이상 나올 확률은?')
        if v.denominator > 800: raise Reject
        w = [(p**k * (1 - p)**(n - k), '나오는 순서의 경우의 수를 곱하지 않았다.', '항 누락'), (1 - v, '여사건의 확률을 답했다.', '발문 오독'), (b(k) if f else sum(b(r) for r in range(k, n + 1)), '“정확히”와 “이상”을 바꿔 계산했다.', '발문 오독'), (Fr(k, n), '횟수의 비로 답했다.', '개념 혼동')]
        s = (f'${C_(n, k)}\\left({F(p)}\\right)^{k}\\left({F(1-p)}\\right)^{{{n-k}}}={F(v)}$이다.' if f == 0 else f'해당하는 횟수마다 확률을 구해 더하거나 여사건을 빼면 ${F(v)}$이다.')
        return dict(v=f, lv=2 + f, q=t, val=v, wrong=w, sol=s, key='독립시행의 확률은 ${}_n\\mathrm{C}_rp^r(1-p)^{n-r}$이다.', app='한 번의 확률과 횟수를 먼저 적는다.')
    a, b = g.choice([(2, -1), (3, -1), (1, -1), (2, 1), (3, 1)]); r = g.randint(1, n - 1); x = a * r + b * (n - r); v = Fr(comb(n, r), 2**n)
    bs = f'${b}$만큼' 
    return dict(v=2, lv=4, q=f'수직선의 원점에 점 $\\mathrm{{P}}$가 있다. 한 개의 동전을 던져 앞면이 나오면 점 $\\mathrm{{P}}$를 양의 방향으로 ${a}$만큼, 뒷면이 나오면 {"양" if b > 0 else "음"}의 방향으로 ${abs(b)}$만큼 이동시키는 시행을 {n}번 반복할 때, 점 $\\mathrm{{P}}$의 좌표가 ${x}$일 확률은?', val=v, wrong=[(Fr(1, 2**n), '앞면과 뒷면이 나오는 순서를 하나로만 보았다.', '항 누락'), (Fr(1, n + 1), '가능한 위치가 모두 같은 확률이라고 보았다.', '성급한 일반화'), (Fr(comb(n, r - 1) if comb(n, r - 1) != comb(n, r) else 1, 2**n), '앞면이 나온 횟수를 하나 어긋나게 구했다.', '식 해석'), (Fr(r, n), '앞면의 비율로 답했다.', '개념 혼동'), (1 - v, '여사건의 확률을 답했다.', '발문 오독')], sol=f'앞면이 $r$번 나오면 좌표는 ${co(a, "r", True)}{co(b, "")if abs(b)>1 else "+" if b>0 else "-"}({n}-r)={x}$이므로 $r={r}$이다. 확률은 ${C_(n, r)}\\left(\\frac12\\right)^{n}={F(v)}$이다.'.replace(f'{co(b, "")if abs(b)>1 else "+" if b>0 else "-"}(', ('+' if b > 0 else '-') + '('), key='위치에서 앞면이 나온 횟수를 거꾸로 구한다.', app='앞면의 횟수를 $r$로 놓고 위치의 식을 세운다.')


@tpl(G, A3, '확률분포', 3, '이산확률변수의 평균과 분산', sa=True, w=1.3)
def discrete(g):
    xs = sorted(g.sample(range(0, 7), 3)); d = g.choice([4, 6, 8, 10, 12]); a = g.randint(1, d - 2); b = g.randint(1, d - a - 1); ps = [Fr(a, d), Fr(b, d), Fr(d - a - b, d)]; E = sum(x * p for x, p in zip(xs, ps)); E2 = sum(x * x * p for x, p in zip(xs, ps)); V = E2 - E * E; f = g.choice([0, 1, 2]); m, n = g.randint(2, 6), g.randint(1, 9)
    hide = g.choice([0, 1, 2]); row = [F(p) if i != hide else 'a' for i, p in enumerate(ps)]
    fig = table(['$X$'] + [f'${x}$' for x in xs] + ['합계'], [['$\\mathrm{P}(X=x)$'] + [f'${r}$' for r in row] + ['$1$']])
    v, t = [(E * m + n, f'\\mathrm{{E}}({m}X+{n})'), (V, '\\mathrm{V}(X)'), (V * m * m, f'\\mathrm{{V}}({m}X+{n})')][f]
    if Fr(v).denominator > 100: raise Reject
    w = [[(E * m, f'상수 ${n}$을 더하지 않았다.', '항 누락'), (E, '$\\mathrm{E}(X)$만 구했다.', '발문 오독'), (Fr(sum(xs), 3) * m + n, '확률을 곱하지 않고 평균을 냈다.', '개념 혼동')], [(E2, '제곱의 평균에서 평균의 제곱을 빼지 않았다.', '공식 혼동'), (E, '평균을 답했다.', '발문 오독'), (E * E, '평균의 제곱을 답했다.', '공식 혼동')], [(V * m + n, '분산에 평균의 성질을 적용했다.', '공식 혼동'), (V * m, f'계수 ${m}$을 제곱하지 않았다.', '공식 혼동'), (V * m * m + n, '상수를 더했다. 상수는 흩어진 정도에 영향을 주지 않는다.', '개념 혼동')]][f]
    return dict(v=f, fig=fig, q=f'확률변수 $X$의 확률분포를 표로 나타내면 다음과 같다. ${t}$의 값은? (단, $a$는 상수이다.)', val=v, wrong=w, sol=f'확률의 합이 1이므로 $a={F(ps[hide])}$이다. $\\mathrm{{E}}(X)={F(E)}, \\mathrm{{E}}(X^2)={F(E2)}$에서 $\\mathrm{{V}}(X)={F(V)}$이다. 답은 ${F(v)}$이다.', key='$\\mathrm{V}(X)=\\mathrm{E}(X^2)-\\{\\mathrm{E}(X)\\}^2$, $\\mathrm{V}(aX+b)=a^2\\mathrm{V}(X)$', app='확률의 합이 1이라는 조건으로 미지수를 먼저 구한다.')


@tpl(G, A3, '확률분포', 2, '이항분포', sa=True, w=1.2)
def binomdist(g):
    d = g.choice([2, 3, 4, 5, 6]); a = g.randint(1, d - 1); p = Fr(a, d); n = d * d * g.randint(1, 6) // (1 if d < 6 else 1); f = g.choice([0, 1, 2]); E, V = n * p, n * p * (1 - p); m = g.randint(2, 4)
    if gcd(a, d) > 1: raise Reject
    if f == 0: v = E + V; q = f'확률변수 $X$가 이항분포 $\\mathrm{{B}}\\left({n}, {F(p)}\\right)$을 따를 때, $\\mathrm{{E}}(X)+\\mathrm{{V}}(X)$의 값은?'; s = f'평균은 ${F(E)}$, 분산은 ${F(V)}$이므로 합은 ${F(v)}$이다.'; w = [(E, '평균만 구했다.', '발문 오독'), (2 * E, '분산을 평균과 같다고 보았다.', '공식 혼동'), (V, '분산만 구했다.', '발문 오독')]
    elif f == 1: v = n; q = f'확률변수 $X$가 이항분포 $\\mathrm{{B}}(n, p)$를 따르고 $\\mathrm{{E}}(X)={F(E)}, \\mathrm{{V}}(X)={F(V)}$일 때, $n$의 값은?'; s = f'$1-p=\\dfrac{{\\mathrm{{V}}(X)}}{{\\mathrm{{E}}(X)}}={F(1-p)}$이므로 $p={F(p)}$이고 $n={n}$이다.'; w = [(E / (1 - p), '$p$와 $1-p$를 바꿔 넣었다.', '개념 혼동'), (E + V, '평균과 분산을 더했다.', '개념 혼동'), (E * V, '평균과 분산을 곱했다.', '개념 혼동')]
    else: v = m * m * V; q = f'확률변수 $X$가 이항분포 $\\mathrm{{B}}\\left({n}, {F(p)}\\right)$을 따를 때, $\\mathrm{{V}}({m}X-1)$의 값은?'; s = f'$\\mathrm{{V}}(X)={F(V)}$이고 $\\mathrm{{V}}({m}X-1)={m*m}\\mathrm{{V}}(X)={F(v)}$이다.'; w = [(m * V, f'${m}$을 제곱하지 않았다.', '공식 혼동'), (m * V - 1, '분산에 평균의 성질을 썼다.', '공식 혼동'), (m * E - 1, '평균을 구했다.', '발문 오독')]
    return dict(v=f, q=q, val=v, wrong=w, sol=s, key='$\\mathrm{B}(n, p)$의 평균은 $np$, 분산은 $np(1-p)$이다.', app='$n$과 $p$를 확인하고 공식에 넣는다.')


@tpl(G, A3, '정규분포', 3, '정규분포와 표준화', w=1.6)
def normal(g):
    s = g.choice([2, 3, 4, 5, 6, 8, 10, 12, 20]); m = g.randint(3, 20) * s // (1 if s < 8 else 2); z1, z2 = g.sample(['0.5', '1.0', '1.5', '2.0', '2.5'], 2); f = g.choice([0, 1, 2]); a, b = float(z1), float(z2); X = lambda z: m + z * s
    ctx, u = g.choice([('어느 농장에서 수확한 사과 한 개의 무게', 'g'), ('어느 고등학교 학생의 하루 수면 시간', '분'), ('어느 공장에서 생산하는 음료 한 병의 용량', 'mL'), ('어느 지역 학생의 통학 시간', '분'), ('어느 회사 직원의 하루 걸음 수(백 걸음 단위)', ''), ('어느 가게에서 파는 빵 한 개의 무게', 'g')]); k = lambda x: f'{x:g}'
    if m > 60 and '통학' in ctx: raise Reject
    if '수면' in ctx: m = 420; s = 20 if s < 5 else 40; 
    P1, P2 = Z[z1], Z[z2]
    if f == 0: v = .5 - P1; t = f'{k(X(a))}{u} 이상일 확률'; sol = f'$\\mathrm{{P}}(Z\\ge{z1})=0.5-{P1:.4f}={v:.4f}$'; w = [(P1, '0.5에서 빼지 않았다.', '구간 오류'), (.5 + P1, '빼야 하는데 더했다.', '구간 오류'), (.5 - P2, '표준화한 값을 잘못 구했다.', '표준화 실수'), (2 * P1, '양쪽 구간의 확률을 더했다.', '구간 오류')]
    elif f == 1: v = P1 + P2; t = f'{k(X(-a))}{u} 이상 {k(X(b))}{u} 이하일 확률'; sol = f'$\\mathrm{{P}}(-{z1}\\le Z\\le{z2})={P1:.4f}+{P2:.4f}={v:.4f}$'; w = [(abs(P1 - P2), '평균을 사이에 둔 구간인데 뺐다.', '구간 오류'), (P1, '한쪽 구간만 구했다.', '구간 오류'), (P2, '한쪽 구간만 구했다.', '구간 오류'), (2 * max(P1, P2), '좌우의 표준화한 값이 같다고 보았다.', '표준화 실수')]
    else:
        lo, hi = sorted([a, b]); L, Hh = Z[f'{lo:.1f}'], Z[f'{hi:.1f}']; v = Hh - L; t = f'{k(X(lo))}{u} 이상 {k(X(hi))}{u} 이하일 확률'; sol = f'$\\mathrm{{P}}({lo}\\le Z\\le{hi})={Hh:.4f}-{L:.4f}={v:.4f}$'; w = [(Hh + L, '평균의 같은 쪽에 있는 구간인데 더했다.', '구간 오류'), (Hh, '평균부터의 확률을 그대로 답했다.', '구간 오류'), (.5 - L, '위쪽 끝을 무시했다.', '구간 오류'), (.5 - Hh, '위쪽 끝보다 클 확률을 구했다.', '구간 오류')]
    fmt = lambda x: f'${x:.4f}$'
    return dict(v=f, lv=2 + (f > 0), fig=ZT, q=f'{ctx}은(는) 평균이 ${m}${u}, 표준편차가 ${s}${u}인 정규분포를 따른다고 한다. 이 중 임의로 하나를 택할 때, 그 값이 {t}을 표준정규분포표를 이용하여 구한 것은?'.replace('무게은(는)', '무게는').replace('시간은(는)', '시간은').replace('용량은(는)', '용량은').replace('단위)은(는)', '단위)는').replace('학생의 하루 수면 시간은', '학생의 하루 수면 시간은').replace('임의로 하나를', '임의로 하나를'), val=fmt(v), wrong=[(fmt(x), r, tr) for x, r, tr in w], sol=f'$Z=\\dfrac{{X-{m}}}{{{s}}}$로 표준화하면 {sol}이다.', key='$Z=\\dfrac{X-m}{\\sigma}$로 바꾸면 표준정규분포표를 쓸 수 있다.', app='종 모양을 그리고 구하는 넓이를 색칠한다.')


@tpl(G, A3, '정규분포', 4, '정규분포의 대칭성', sa=True)
def normsym(g):
    f = g.choice([0, 1, 2]); a, b = sorted(g.sample(range(2, 60), 2)); 
    if (a + b) % 2: raise Reject
    m = (a + b) // 2
    if f == 0: return dict(v=0, lv=2, q=f'확률변수 $X$가 정규분포 $\\mathrm{{N}}(m, 4^2)$을 따르고 $\\mathrm{{P}}(X\\le{a})=\\mathrm{{P}}(X\\ge{b})$일 때, $m$의 값은?', val=m, wrong=[(a + b, '두 값의 합을 2로 나누지 않았다.', '계산 과정'), (b - a, '두 값의 차를 구했다.', '개념 혼동'), (Fr(b - a, 2), '차의 절반을 구했다.', '개념 혼동')], sol=f'정규분포의 그래프는 $x=m$에 대하여 대칭이므로 $m=\\dfrac{{{a}+{b}}}{{2}}={m}$이다.', key='정규분포곡선은 평균에 대하여 대칭이다.', app='확률이 같은 두 구간은 평균에서 같은 거리에 있다.')
    s = g.randint(1, 9); z = g.choice(['1.0', '1.5', '2.0']); x = m + float(z) * s
    if x != int(x): raise Reject
    x = int(x); p = .5 - Z[z]
    if f == 1: return dict(v=1, lv=3, fig=ZT, q=f'확률변수 $X$가 평균이 ${m}$, 표준편차가 $\\sigma$인 정규분포를 따르고 $\\mathrm{{P}}(X\\ge{x})={p:.4f}$일 때, $\\sigma$의 값을 표준정규분포표를 이용하여 구한 것은?', val=s, wrong=[(x - m, f'${z}$로 나누지 않았다.', '계산 과정'), (s * s, '분산을 답했다.', '발문 오독'), (Fr(x - m, 3), '다른 $z$의 값을 썼다.', '표준화 실수')], sol=f'$0.5-{p:.4f}={Z[z]:.4f}$이므로 $\\dfrac{{{x}-{m}}}{{\\sigma}}={z}$이다. 따라서 $\\sigma={s}$이다.', key='확률에서 $z$의 값을 거꾸로 찾는다.', app='표에서 확률이 같은 $z$를 찾아 식을 세운다.')
    s1, s2 = g.sample([1, 2, 3, 4, 5, 6], 2); m1 = g.randint(10, 40); m2 = m1 + (s1 + s2) * g.randint(1, 3); k = Fr(m1 * s2 + m2 * s1, s1 + s2)
    if k.denominator > 1: raise Reject
    return dict(v=2, lv=4, q=f'두 확률변수 $X, Y$가 각각 정규분포 $\\mathrm{{N}}({m1}, {s1}^2), \\mathrm{{N}}({m2}, {s2}^2)$을 따를 때, $\\mathrm{{P}}(X\\ge k)=\\mathrm{{P}}(Y\\le k)$를 만족시키는 상수 $k$의 값은?', val=k, wrong=[(Fr(m1 + m2, 2), '표준편차가 다른데 두 평균의 가운데를 답했다.', '조건 누락'), (Fr(m1 * s1 + m2 * s2, s1 + s2), '표준편차를 엇갈리게 곱하지 않았다.', '식 해석'), (m2 - m1, '두 평균의 차를 답했다.', '개념 혼동')], sol=f'$\\dfrac{{k-{m1}}}{{{s1}}}=-\\dfrac{{k-{m2}}}{{{s2}}}$이므로 ${s2}(k-{m1})={s1}({m2}-k)$이다. 따라서 $k={F(k)}$이다.', key='방향이 반대인 두 확률이 같으면 표준화한 값의 부호가 반대이다.', app='두 확률을 각각 $Z$로 바꾸어 비교한다.')


@tpl(G, A3, '통계적 추정', 3, '표본평균의 분포', sa=True, w=1.2)
def sampmean(g):
    s = g.choice([4, 6, 8, 10, 12, 15, 20, 24]); r = g.choice([2, 3, 4, 5]); n = r * r; m = g.randint(20, 90); f = g.choice([0, 1, 2]); se = Fr(s, r)
    if f == 0: return dict(v=0, lv=2, q=f'모평균이 ${m}$, 모표준편차가 ${s}$인 모집단에서 크기가 ${n}$인 표본을 임의추출하여 구한 표본평균을 $\\overline{{X}}$라 할 때, $\\mathrm{{E}}(\\overline{{X}})+\\sigma(\\overline{{X}})$의 값은?', val=m + se, wrong=[(m + s, '모표준편차를 $\\sqrt n$으로 나누지 않았다.', '공식 혼동'), (m + Fr(s, n), '$\\sqrt n$이 아니라 $n$으로 나누었다.', '공식 혼동'), (m + Fr(s * s, n), '표준편차가 아니라 분산을 더했다.', '발문 오독'), (m, '평균만 답했다.', '발문 오독')], sol=f'$\\mathrm{{E}}(\\overline{{X}})={m}$, $\\sigma(\\overline{{X}})=\\dfrac{{{s}}}{{\\sqrt{{{n}}}}}={F(se)}$이므로 합은 ${F(m+se)}$이다.', key='표본평균의 평균은 $m$, 표준편차는 $\\dfrac{\\sigma}{\\sqrt n}$이다.', app='표준편차와 분산 중 무엇을 묻는지 확인한다.')
    z = g.choice(['1.0', '1.5', '2.0', '0.5']); x = m + float(z) * float(se)
    if abs(x * 10 - round(x * 10)) > 1e-9: raise Reject
    if f == 1:
        fmt = lambda v: f'${v:.4f}$'; v = .5 - Z[z]; zz = float(z) / r; al = [k for k in Z if k != z]
        return dict(v=1, fig=ZT, q=f'정규분포 $\\mathrm{{N}}({m}, {s}^2)$을 따르는 모집단에서 크기가 ${n}$인 표본을 임의추출하여 구한 표본평균 $\\overline{{X}}$에 대하여 $\\mathrm{{P}}(\\overline{{X}}\\ge{x:g})$의 값을 표준정규분포표를 이용하여 구한 것은?', val=fmt(v), wrong=[(fmt(Z[z]), '0.5에서 빼지 않았다.', '구간 오류'), (fmt(.5 + Z[z]), '빼야 하는데 더했다.', '구간 오류'), (fmt(.5 - Z[al[0]]), f'표준화한 값을 $z={al[0]}$으로 읽은 값이다. $\\sqrt n$으로 나눈 표준편차로 다시 구한다.', '표준화 실수'), (fmt(.5 - Z[al[1]]), f'표준화한 값을 $z={al[1]}$으로 읽은 값이다. 표본평균의 표준편차는 $\\dfrac{{\\sigma}}{{\\sqrt n}}$이다.', '공식 혼동')], sol=f'$\\overline{{X}}$의 표준편차는 ${F(se)}$이다. $\\mathrm{{P}}\\left(Z\\ge\\dfrac{{{x:g}-{m}}}{{{F(se, False)}}}\\right)=\\mathrm{{P}}(Z\\ge{z})=0.5-{Z[z]:.4f}={v:.4f}$이다.', key='표본평균을 표준화할 때 분모는 $\\dfrac{\\sigma}{\\sqrt n}$이다.', app='표본의 크기부터 확인하고 표준편차를 고친다.')
    k = g.choice([3, 5, 6, 9, 10]); q = Fr(s, k)
    return dict(v=2, q=f'모표준편차가 ${s}$인 모집단에서 크기가 $n$인 표본을 임의추출하여 구한 표본평균 $\\overline{{X}}$에 대하여 $\\sigma(\\overline{{X}})={F(q)}$일 때, $n$의 값은?', val=k * k, wrong=[(k, '제곱을 하지 않았다.', '계산 과정'), (Fr(s * s, 1) / q, '분산과 표준편차를 섞어 썼다.', '공식 혼동'), (2 * k, '제곱 대신 2를 곱했다.', '계산 과정')], sol=f'$\\dfrac{{{s}}}{{\\sqrt n}}={F(q)}$이므로 $\\sqrt n={k}$, $n={k*k}$이다.', key='표본평균의 표준편차는 $\\dfrac{\\sigma}{\\sqrt n}$이다.', app='$\\sqrt n$을 먼저 구한 뒤 제곱한다.')


@tpl(G, A3, '통계적 추정', 3, '모평균의 신뢰구간', sa=True, w=1.2)
def confint(g):
    r = g.choice([4, 5, 7, 8, 10, 14]); n = r * r; s = g.choice([5, 10, 15, 20, 25, 30, 50]); f = g.choice([0, 1, 2]); c, z = g.choice([(95, Fr(196, 100)), (99, Fr(258, 100))]); L = 2 * z * Fr(s, r); d = lambda x: f'{float(x):g}'
    nt = f'(단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\\mathrm{{P}}(|Z|\\le{d(z)})={c/100}$로 계산한다.)'
    if (L * 1000).denominator > 1: raise Reject
    tex = lambda v: d(v)
    if f == 0: return dict(v=0, lv=2, q=f'모표준편차가 ${s}$인 정규분포를 따르는 모집단에서 크기가 ${n}$인 표본을 임의추출하여 모평균 $m$에 대한 신뢰도 ${c}\\%$의 신뢰구간을 구하였더니 $a\\le m\\le b$이었다. $b-a$의 값은? {nt}', val=L, tex=tex, wrong=[(L / 2, '구간의 절반만 구했다.', '발문 오독'), (2 * z * Fr(s, n), '$\\sqrt n$이 아니라 $n$으로 나누었다.', '공식 혼동'), (2 * z * s, '표본의 크기를 쓰지 않았다.', '항 누락'), (L * 2, '구간의 길이를 두 번 곱했다.', '계산 과정')], sol=f'신뢰구간의 길이는 $2\\times{d(z)}\\times\\dfrac{{{s}}}{{\\sqrt{{{n}}}}}={d(L)}$이다.', key='신뢰구간의 길이는 $2z\\dfrac{\\sigma}{\\sqrt n}$이다.', app='표본평균은 길이에 영향을 주지 않는다.')
    if f == 1: return dict(v=1, q=f'모표준편차가 ${s}$인 정규분포를 따르는 모집단에서 크기가 $n$인 표본을 임의추출하여 구한 모평균 $m$에 대한 신뢰도 ${c}\\%$의 신뢰구간이 $a\\le m\\le b$이다. $b-a={d(L)}$일 때, $n$의 값은? {nt}', val=n, wrong=[(r, '$\\sqrt n$의 값을 답했다.', '발문 오독'), (Fr(n, 4), '구간의 절반을 길이로 보았다.', '식 해석'), (2 * r, '제곱 대신 2를 곱했다.', '계산 과정')], sol=f'$2\\times{d(z)}\\times\\dfrac{{{s}}}{{\\sqrt n}}={d(L)}$에서 $\\sqrt n={r}$이므로 $n={n}$이다.', key='신뢰구간의 길이는 $2z\\dfrac{\\sigma}{\\sqrt n}$이다.', app='$\\sqrt n$에 대하여 먼저 푼다.')
    k = g.choice([4, 9, 16, 25]); rt = isqrt(k); return dict(v=2, lv=3, q=f'정규분포를 따르는 모집단에서 크기가 $n$인 표본을 임의추출하여 구한 모평균에 대한 신뢰도 ${c}\\%$의 신뢰구간의 길이가 $\\ell$이다. 같은 신뢰도에서 신뢰구간의 길이가 $\\dfrac{{\\ell}}{{{rt}}}$이 되도록 하는 표본의 크기는 $n$의 몇 배인가?', val=k, wrong=[(rt, '길이와 표본의 크기가 단순히 반비례한다고 보았다.', '비례 관계 오해'), (Fr(1, k), '커져야 하는데 작아진다고 보았다.', '비례 관계 오해'), (2 * rt, '제곱 대신 2를 곱했다.', '계산 과정')], sol=f'길이는 $\\dfrac{{1}}{{\\sqrt n}}$에 비례한다. 길이가 $\\dfrac{{1}}{{{rt}}}$배가 되려면 $\\sqrt n$이 {rt}배, $n$은 {k}배가 되어야 한다.', key='신뢰구간의 길이는 표본 크기의 제곱근에 반비례한다.', app='비례 관계만 보면 되므로 모표준편차를 구하려 하지 않는다.')


@tpl(G, A3, '확률분포', 4, '확률밀도함수의 그래프')
def density(g):
    a = g.randint(1, 4); b = a + g.randint(1, 4); h = Fr(2, b); 
    pl = Plot(-.5, b + .8, -.12, 1.35, 270, 160).cross('x', 'y'); k = 1.0; pl.poly([(0, 0), (a, k), (b, 0)]).seg(0, k, a, k).seg(a, 0, a, k); pl.text(a, 0, a, dy=15).text(b, 0, b, dy=15).text(0, k, 'k', 'end', dx=-6, dy=4)
    c = g.randint(1, b - 1); fx = lambda x: h * Fr(x) / a if x <= a else h * Fr(b - x) / (b - a); cdf = lambda x: fx(x) * x / 2 if x <= a else 1 - fx(x) * (b - x) / 2; f = g.choice([0, 1])
    v = cdf(c) if f == 0 else 1 - cdf(c)
    return dict(v=f, lv=3 + (c != a), fig=pl.out('삼각형 모양의 확률밀도함수'), q=f'연속확률변수 $X$가 갖는 값의 범위는 $0\\le X\\le{b}$이고, $X$의 확률밀도함수의 그래프가 그림과 같다. $\\mathrm{{P}}({"0\\\\le X\\\\le" + str(c) if f == 0 else str(c) + "\\\\le X\\\\le" + str(b)})$의 값은?'.replace('\\\\', '\\'), val=v, wrong=[(1 - v, '반대쪽 구간의 확률을 구했다.', '구간 오류'), (Fr(c, b) if f == 0 else 1 - Fr(c, b), '구간의 길이에 비례한다고 보았다.', '개념 혼동'), (fx(c), '함숫값을 확률로 보았다.', '개념 혼동'), (h, '$k$의 값을 답했다.', '발문 오독'), (v / 2, '넓이를 구할 때 $\\frac12$을 두 번 곱했다.', '계산 과정')], sol=f'삼각형 전체의 넓이가 1이므로 $\\frac12\\times{b}\\times k=1$, $k={F(h)}$이다. 구하는 구간의 넓이는 ${F(v)}$이다.', key='확률밀도함수의 그래프와 $x$축 사이의 넓이는 1이고, 넓이가 확률이다.', app='높이 $k$를 먼저 구하고 작은 쪽 넓이를 계산한다.')
