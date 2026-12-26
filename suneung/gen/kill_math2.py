"""킬러 수학 — 고2 대수·미적분Ⅰ"""
import math
from killlib import *
CA, SG, DR, CF, OV, BD, MS = '경우 누락', '부호', '발문 오독', '개념 혼동', '범위 확인 누락', '경계 확인', '항 누락'
EL, TR, SQ, DF, IN = '지수함수와 로그함수', '삼각함수', '수열', '미분', '적분'


@kill(2, EL, '지수와 로그', '로그의 값이 유리수인 순서쌍', 5)
def lograt(g):
    N = g.choice([40, 50, 64, 80, 100, 120, 128, 150, 200, 216, 243, 250, 256, 300]); f = g.randrange(2)
    base = {}; seen = set()
    for m in range(2, N + 1):
        if m in seen: continue
        e = 1
        while m**e <= N: seen.add(m**e); e += 1
        if e > 2: base[m] = e - 1
    ok = (lambda i, j: True) if f == 0 else (lambda i, j: j % i != 0)
    cnt = {m: sum(ok(i, j) for i in range(1, e + 1) for j in range(i + 1, e + 1)) for m, e in base.items()}; V = sum(cnt.values())
    n = 0  # 독립 계산: a^p = b^q 인 p, q 를 직접 찾는다
    for a in range(2, N + 1):
        for b in range(a + 1, N + 1):
            r = math.log(b) / math.log(a); fr = Fr(r).limit_denominator(9)
            if abs(float(fr) - r) < 1e-9 and a**fr.numerator == b**fr.denominator: n += f == 0 or fr.denominator > 1
    must(n == V)
    if V < 3: raise Reject
    big = [m for m in base if base[m] > 2]; two = [m for m in base if base[m] == 2]
    rows = [f'밑이 ${m}$인 묶음: $' + ', '.join(f'{m}^{i}' if i > 1 else str(m) for i in range(1, base[m] + 1)) + f'$의 {base[m]}개. ' + (f'두 수를 고르는 방법은 ${{}}_{{{base[m]}}}\\mathrm{{C}}_2={comb(base[m], 2)}$가지' if f == 0 else '지수의 짝 $(i, j)$ 가운데 $j$가 $i$의 배수가 아닌 것은 ' + (', '.join(f'$({i}, {j})$' for i in range(1, base[m] + 1) for j in range(i + 1, base[m] + 1) if j % i) + f'의 {cnt[m]}가지' if cnt[m] else '없다')) for m in big]
    if two: rows.append('원소가 두 개뿐인 묶음(밑이 ' + ', '.join(f'${m}$' for m in two) + '): ' + (f'묶음마다 1가지씩 {len(two)}가지' if f == 0 else '$(1, 2)$뿐인데 $2$는 $1$의 배수라 해당하는 것이 없다'))
    allp = sum(comb(e, 2) for e in base.values()); intp = allp - sum(sum(1 for i in range(1, e + 1) for j in range(i + 1, e + 1) if j % i) for e in base.values()); no4 = sum(cnt[m] for m in base if m != 6 and m != 10)
    sub = sum(cnt[m] for m in base if all(m % p for p in range(2, m)))
    w = [(2 * V, '$a<b$라는 조건을 쓰지 않고 순서를 바꾼 것까지 세었다.', '조건 누락'), (intp, '$\\log_ab$가 정수인 것만 세었다.', DR), (sub, '밑이 소수인 묶음만 세고 $6$, $10$처럼 소수가 아닌 밑을 빠뜨렸다.', CA), (allp if f else sum(1 for m in base for i in range(1, base[m] + 1) for j in range(i + 1, base[m] + 1) if j % i), '정수가 되는 것까지 넣어 세었다.' if f else '정수가 아닌 유리수가 되는 것만 세었다.', DR), (len(base), '순서쌍이 아니라 묶음의 수를 세었다.', DR)]
    st = [('유리수라는 말을 식으로', '$\\log_ab=\\dfrac qp$이면 $b=a^{\\frac qp}$, 곧 $a^q=b^p$이다. 두 수의 거듭제곱이 같으려면 $a$와 $b$가 같은 자연수 $m$의 거듭제곱이어야 한다. 예를 들어 $\\log_48=\\dfrac32$인 것은 $4=2^2$, $8=2^3$이기 때문이다.'),
          ('묶음 만들기', '$@N$ 이하의 수를 “어떤 수의 거듭제곱인가”로 묶는다. $4$는 $2$의 묶음에 이미 들어 있으므로 $4$를 밑으로 하는 묶음은 따로 만들지 않는다. 원소가 하나뿐인 묶음은 두 수를 고를 수 없으니 버린다.')]
    st += [('묶음마다 세기', '한 묶음에서 $a=m^i$, $b=m^j$ $(i<j)$를 고르면 $\\log_ab=\\dfrac ji$이다.' + (' 언제나 유리수이므로 두 개를 고르기만 하면 된다.' if f == 0 else ' 이 값이 정수가 아니려면 $j$가 $i$의 배수가 아니어야 한다.') + cases(rows)), ('답', '모두 더하면 $@V$이다.')]
    return Q(locals(), v=f, q='$2\\le a<b\\le @N$인 두 자연수 $a$, $b$에 대하여 $\\log_ab$의 값이 ' + ('유리수' if f == 0 else '정수가 아닌 유리수') + '가 되도록 하는 모든 순서쌍 $(a, b)$의 개수는?', val=V, w=w, st=st, sol='$\\log_ab$가 유리수이면 $a$와 $b$는 같은 수의 거듭제곱이다. 밑이 같은 수끼리 묶어 세면 순서쌍은 $@V$개이다.',
             hd='$a$를 하나씩 넣어 보면 경우가 수십 가지라 끝이 나지 않는다. 같은 수의 거듭제곱끼리만 짝이 된다는 구조를 찾아야 하고, $4$, $8$, $9$를 따로 묶어 두 번 세는 실수도 피해야 한다.', key='$\\log_{m^i}m^j=\\dfrac ji$', app='밑이 될 수 있는 가장 작은 수부터 거듭제곱 묶음을 표로 적는다.')


@kill(2, EL, '지수함수와 로그함수의 활용', '역함수와 평행이동으로 만든 사각형', 5)
def expbox(g):
    a = g.choice([2, 2, 3]); t = g.choice([1, 2, 3, 4] if a == 2 else [1, 2, 3]); m = g.randint(1, 6); s = a**t; ar = 2 * m * (s - t); V = t + s; f = g.randrange(2)
    # 확인: 네 점의 좌표로 넓이
    A, B, C, D = (t, s), (s, t), (t + m, s + m), (s + m, t + m); must(all(abs(a**x - y) < 1e-9 for x, y in [A]) and abs(math.log(B[0], a) - B[1]) < 1e-9 and abs(a**(C[0] - m) + m - C[1]) < 1e-9)
    P_ = [A, B, D, C]; must(abs(sum(P_[i][0] * P_[(i + 1) % 4][1] - P_[(i + 1) % 4][0] * P_[i][1] for i in range(4))) == 2 * ar)
    must([x for x in range(0, 9) if a**x - x == s - t] == ([t] if not (a == 2 and t == 1) else [0, 1]))
    if a == 2 and t == 1: raise Reject  # t=0 도 답이 되어 버림
    m2, k2 = 2 * m, V + 2 * m; dif = s - t; ask, val = ('$k$의 값은?', V) if f == 0 else ('두 점 $\\mathrm{C}$, $\\mathrm{D}$의 $x$좌표의 합은?', V + m2)
    w = [(val + m2 if f == 0 else V, '둘째 직선의 $y$절편을 답했다.' if f == 0 else '평행이동하기 전의 두 점 A, B의 $x$좌표를 더했다.', DR), (dif + (0 if f == 0 else m2), '$@a^t-t$의 값을 답으로 썼다. 필요한 것은 $@a^t+t$이다.', DR), (s + (0 if f == 0 else m2), 'A의 $y$좌표만 구하고 $x$좌표를 더하지 않았다.', MS), (2 * dif if f == 0 else 2 * s, '네 변을 $\\sqrt2$로 나누지 않고 길이를 그대로 썼다.', CF), (V + m, '평행이동한 거리 $@m$을 한 번만 더했다.', CF)]
    hi = s + m + 1.5; pl = Plot(-1, hi, -1, hi, 240, 230, (14, 10, 12, 10)); pl.cross(); pl.curve(lambda x: a**x, -1, hi, 'c1', 200); pl.curve(lambda x: math.log(x, a), .05, hi, 'c1', 200); pl.curve(lambda x: a**(x - m) + m, -1, hi, 'c2', 200); pl.curve(lambda x: math.log(x - m, a) + m if x > m else -9, m + .02, hi, 'c2', 200)
    pl.dot(*A, 'A', -9, -4).dot(*B, 'B', 4, 14).dot(*C, 'C', -9, -4).dot(*D, 'D', 9, 12).seg(*A, *B).seg(*C, *D).seg(*A, *C).seg(*B, *D)
    st = [('두 쌍의 곡선이 어떤 사이인지 보기', '$y=@a^x$과 $y=\\log_@a x$는 서로 역함수이므로 직선 $y=x$에 대하여 대칭이다. 아래의 두 곡선 $y=@a^{x-@m}+@m$과 $y=\\log_@a(x-@m)+@m$은 앞의 두 곡선을 $x$축, $y$축의 방향으로 $@m$씩 옮긴 것이다.', fig(pl.out('두 쌍의 곡선과 사각형'))),
          ('네 점의 좌표', '기울기가 $-1$인 직선도 $y=x$에 대하여 대칭이므로 A와 B는 서로 대칭인 점이다. $\\mathrm{A}(t, @a^t)$라 하면 $\\mathrm{B}(@a^t, t)$이다. 직선 $y=-x+k@+{m2}$는 $y=-x+k$를 똑같이 $@m$씩 옮긴 직선이므로 $\\mathrm{C}(t+@m, @a^t+@m)$, $\\mathrm{D}(@a^t+@m, t+@m)$이다.'),
          ('사각형의 모양', '선분 AB의 기울기는 $-1$, 선분 AC의 기울기는 $1$이므로 두 변은 수직이다. 그래서 사각형 ABDC는 직사각형이다. $\\overline{AB}=\\sqrt2(@a^t-t)$, $\\overline{AC}=@{m}\\sqrt2$이므로 넓이는 $@{m2}(@a^t-t)$이다.'),
          ('$t$ 구하기', '$@{m2}(@a^t-t)=@{ar}$에서 $@a^t-t=@{dif}$이다. $t=@t$이면 $@s-@t=@{dif}$로 맞는다. $x>@{one}$에서 $@a^x-x$는 $x$가 커지면 계속 커지므로 A가 놓인 범위에서 이런 $t$는 하나뿐이다.'),
          ('답', '점 $\\mathrm{A}(@t, @s)$가 직선 $y=-x+k$ 위에 있으므로 $k=@t+@s=@V$이다.' + ('' if f == 0 else ' C와 D의 $x$좌표는 $@{cx}$와 $@{dx}$이고 합은 $@{val}$이다.'))]; cx, dx = t + m, s + m; one = 1 if a == 2 else 0
    return Q(locals(), v=f, q='직선 $y=-x+k$가 두 곡선 $y=@a^x$, $y=\\log_@a x$와 만나는 점을 각각 $\\mathrm{A}$, $\\mathrm{B}$라 하고, 직선 $y=-x+k+@{m2}$가 두 곡선 $y=@a^{x-@m}+@m$, $y=\\log_@a(x-@m)+@m$과 만나는 점을 각각 $\\mathrm{C}$, $\\mathrm{D}$라 하자. 사각형 $\\mathrm{ABDC}$의 넓이가 $@{ar}$일 때, ' + ask + ' (단, 점 $\\mathrm{A}$의 $x$좌표는 $@{one}$보다 크다.)', val=val, w=w, st=st, sol='$\\mathrm{A}(t, @a^t)$라 하면 B는 $y=x$에 대하여 대칭인 점이고 C, D는 A, B를 $@m$씩 옮긴 점이다. 넓이 $@{m2}(@a^t-t)=@{ar}$에서 $t=@t$이므로 답은 $@{val}$이다.',
             hd='식만 보면 곡선 네 개와 직선 두 개가 따로따로 놓인 것 같다. 역함수(대칭)와 평행이동이라는 두 관계를 알아채면 미지수가 $t$ 하나로 줄어든다.', key='$y=a^x$과 $y=\\log_ax$는 $y=x$에 대하여 대칭이고, 기울기 $-1$인 직선과의 교점도 대칭이다.', app='곡선의 식을 견주어 “대칭인가, 옮긴 것인가”부터 표시한다.')


@kill(2, TR, '삼각함수의 그래프', '절댓값이 든 삼각방정식의 실근', 5)
def trigabs(g):
    a = g.randint(2, 7); c = g.randint(1, a - 1); b = g.randint(1, 4); k = a - c; n = 3 * b; v = Fr(k - c, a)
    # 근: sin bx = v (2b개), sin bx = -1 (b개), 0<=x<2π
    pair = 1 if v >= 0 else 3; S1 = sum(Fr(pair + 4 * j, b) for j in range(b)); S2 = sum(Fr(3, 2 * b) + Fr(2 * j, b) for j in range(b)); S = S1 + S2
    th = math.asin(float(v)); rt = sorted({round(((x + 2 * math.pi * j) / b) % (2 * math.pi), 9) for j in range(b) for x in (th % (2 * math.pi), math.pi - th, 1.5 * math.pi)}); must(len(rt) == n and all(abs(abs(a * math.sin(b * x) + c) - k) < 1e-6 for x in rt) and abs(sum(rt) / math.pi - float(S)) < 1e-6)
    # n개가 되는 k 가 하나뿐인지
    def cnt(kk):
        ys = [abs(a * math.sin(b * 2 * math.pi * (i + .37) / 9000) + c) - kk for i in range(9001)]; return sum(1 for x, y in zip(ys, ys[1:]) if x * y < 0)
    must(cnt(k - .01) == 4 * b and cnt(k + .01) == 2 * b)
    V = S * 2 if S.denominator == 2 else S; mult = S.denominator
    if S.denominator > 2: raise Reject
    val = V + n; Ss = pic(S); vs = F(v); ac, amc = a + c, a - c; b2, b4 = 2 * b, 4 * b; md = '\\dfrac{\\pi}{2}' if v >= 0 else '\\dfrac{3}{2}\\pi'; S1s, S2s = pic(S1), pic(S2); T = {1: '', 2: '2'}[mult]
    bx = 'x' if b == 1 else f'{b}x'; per = '2\\pi' if b == 1 else F(Fr(2, b)) + '\\pi' if b != 2 else '\\pi'
    pl = Plot(0, 2 * math.pi, -.6, ac + 1, 300, 170, (26, 10, 22, 12)); pl.axes('x', 'y', [(math.pi, 'π'), (2 * math.pi, '2π')], [(ac, ac), (k, k)]); pl.curve(lambda x: abs(a * math.sin(b * x) + c), 0, 2 * math.pi, n=300); pl.seg(0, k, 2 * math.pi, k)
    w = [(V, '실근의 합만 구하고 실근의 개수를 더하지 않았다.', DR), (S2 * mult + n, '접히는 점에서의 실근만 더하고 나머지 실근을 빠뜨렸다.', CA), (S1 * mult + n, '접힌 봉우리의 꼭대기에서 만나는 실근을 빠뜨렸다.', CA), (V + 4 * b, '실근의 개수를 $@{b4}$로 잘못 세었다.', '세기 실수'), (V + b2, '실근의 개수를 $@{b2}$로 잘못 세었다.', '세기 실수')]
    st = [('그래프 그리기', '$y=@{a}\\sin @{bx}+@c$의 최댓값은 $@{ac}$, 최솟값은 $-@{amc}$이고 주기는 $@{per}$이다. 절댓값을 씌우면 $x$축 아래로 내려간 부분이 위로 접혀 올라가 높이 $@{amc}$인 작은 봉우리가 생긴다. $0\\le x<2\\pi$에는 주기가 $@b$번 들어간다.', fig(pl.out('절댓값을 씌운 사인 그래프와 직선 y=k'))),
          ('$k$에 따른 실근의 개수', '한 주기 안에서 직선 $y=k$와 만나는 점의 수를 센다.' + cases([f'$0<k<{amc}$: 큰 봉우리에서 2개, 작은 봉우리에서 2개로 4개', f'$k={amc}$: 큰 봉우리에서 2개, 작은 봉우리의 꼭대기에서 1개로 3개', f'${amc}<k<{ac}$: 큰 봉우리에서 2개']) + '주기가 $@b$번이므로 실근이 $@n$개이려면 $k=@{amc}$이다.'),
          ('방정식 풀기', '$@{a}\\sin @{bx}+@c=@{amc}$에서 $\\sin @{bx}=@{vs}$이고, $@{a}\\sin @{bx}+@c=-@{amc}$에서 $\\sin @{bx}=-1$이다.'),
          ('대칭으로 실근의 합 구하기', '$\\sin @{bx}=@{vs}$의 근을 하나하나 구할 필요는 없다. 한 주기 안의 두 근은 $@{bx}=@{md}$인 직선에 대하여 대칭이므로 두 근의 합은 그 $x$좌표의 $2$배이다. 주기마다 더하면 $@{S1s}$이다. $\\sin @{bx}=-1$의 근은 $@{bx}=\\dfrac32\\pi$에서 시작해 한 주기씩 커지며, 모두 더하면 $@{S2s}$이다.'),
          ('답', '실근의 합은 $@{S1s}+@{S2s}=@{Ss}$이고 실근의 개수는 $@n$이다. ' + ('$2S=@V\\pi$이므로' if mult == 2 else '$S=@V\\pi$이므로') + ' $m=@V$이고 $m+@n=@{val}$이다.')]
    return Q(locals(), q='$0\\le x<2\\pi$일 때, $x$에 대한 방정식 $|@{a}\\sin @{bx}+@c|=k$의 서로 다른 실근의 개수가 $@n$이 되도록 하는 양수 $k$에 대하여, 이때의 모든 실근의 합을 $S$라 하자. $@{T}S=m\\pi$일 때, $m+@n$의 값은?', val=val, w=w, st=st, sol='실근이 $@n$개이려면 $k=@{amc}$이고, 그래프의 대칭을 이용하면 실근의 합은 $@{Ss}$이므로 $m+@n=@{val}$이다.',
             hd='$\\sin @{bx}=@{vs}$의 근은 특수각이 아니어서 값을 구할 수 없다. 값을 구하려고 매달리지 말고 대칭축으로 합만 구해야 한다. 그 전에 개수 조건에서 $k$를 하나로 정하는 단계도 거쳐야 한다.', key='사인 그래프에서 같은 높이의 두 점은 봉우리의 축에 대하여 대칭이다.', app='절댓값을 씌운 그래프를 그리고, 개수가 바뀌는 높이를 모두 적는다.')


@kill(2, TR, '사인법칙과 코사인법칙', '원에 내접하는 사각형의 넓이', 5)
def cyclic(g):
    ang = g.choice([60, 120]); a, b, c = g.choice(TRI6[ang]); s = g.randint(c + 1, 2 * c); xy = Fr(s * s - c * c, 3) if ang == 120 else Fr(s * s - c * c)
    if xy.denominator > 1 or s * s < 4 * xy or (a * b + xy) % 4 or xy == a * b: raise Reject
    V = (a * b + int(xy)) // 4; D = math.sqrt(s * s - 4 * xy); x, y = (s + D) / 2, (s - D) / 2; sg = 1 if ang == 60 else -1
    must(abs(x * x + y * y + sg * x * y - c * c) < 1e-9 and abs(math.sqrt(3) / 4 * (a * b + x * y) - V * math.sqrt(3)) < 1e-9)
    if not 1 < V < 900: raise Reject
    op = 180 - ang; cs1, cs2 = ('\\dfrac12', '-\\dfrac12') if ang == 60 else ('-\\dfrac12', '\\dfrac12'); xy = int(xy); ab = a * b; cc = c * c; ss = s * s; tot = ab + xy
    th = math.radians(ang); Rr = c / (2 * math.sin(th)); 
    # 좌표: A, B, C 를 놓고 D 를 원 위 반대쪽에
    Bp = (0, 0); Ap = (a, 0); Cp = (b * math.cos(th), b * math.sin(th)); ux, uy = Cp[0] - Ap[0], Cp[1] - Ap[1]; L = math.hypot(ux, uy); da, dc = y, x; k_ = (da * da - dc * dc + L * L) / (2 * L); h_ = math.sqrt(max(da * da - k_ * k_, 0)); Dp = (Ap[0] + ux / L * k_ + uy / L * h_, Ap[1] + uy / L * k_ - ux / L * h_)
    b_, X, (W_, H_) = tri([Ap, Bp, Cp, Dp], 250, 190, 'ABCD', [(Ap, Cp)]); fg = svg(W_, H_, ''.join(b_), '원에 내접하는 사각형 ABCD')
    w = [(Fr(ab, 4), '삼각형 ABC의 넓이만 구했다.', DR), (Fr(xy, 4), '삼각형 ACD의 넓이만 구했다.', DR), (Fr(tot, 2), '삼각형의 넓이에서 $\\dfrac12$을 빠뜨렸다.', MS), (Fr(ab + (s * s - c * c if ang == 120 else Fr(s * s - c * c, 3)), 4), '마주 보는 각의 크기를 $180°$에서 빼지 않고 $@{ang}°$로 놓았다.', CF), (Fr(ab + ss, 4), '$xy$ 자리에 $(x+y)^2$을 넣었다.', CF)]
    st = [('한 삼각형에서 대각선 구하기', '선분 AC를 그어 사각형을 두 삼각형으로 나눈다. 삼각형 ABC에서 두 변과 끼인각을 알므로 코사인법칙을 쓴다. $\\overline{AC}^2=@a^2+@b^2-2\\times@a\\times@b\\times\\left(@{cs1}\\right)=@{cc}$이고 $\\overline{AC}=@c$이다.', fig(fg)),
          ('마주 보는 각', '원에 내접하는 사각형에서 마주 보는 두 각의 합은 $180°$이다. 그래서 $\\angle\\mathrm{CDA}=180°-@{ang}°=@{op}°$이다.'),
          ('다른 삼각형에서 두 변의 곱 구하기', '$\\overline{CD}=x$, $\\overline{DA}=y$라 하면 $x+y=@s$이다. 삼각형 ACD에서 코사인법칙을 쓰면 $@{cc}=x^2+y^2-2xy\\cos@{op}°$이다. $x^2+y^2=(x+y)^2-2xy$로 바꾸면 ' + ('$@{cc}=@{ss}-3xy$이고 $xy=@{xy}$이다.' if ang == 120 else '$@{cc}=@{ss}-xy$이고 $xy=@{xy}$이다.') + ' $x$, $y$를 따로 구하지 않아도 곱만 알면 넓이를 구할 수 있다.'),
          ('넓이', '$\\sin60°=\\sin120°=\\dfrac{\\sqrt3}{2}$이므로 두 삼각형의 넓이의 합은 $\\dfrac{\\sqrt3}{4}\\times@{ab}+\\dfrac{\\sqrt3}{4}\\times@{xy}=\\dfrac{\\sqrt3}{4}\\times@{tot}=@{V}\\sqrt3$이다.'),
          ('확인', '$x$, $y$는 $t^2-@{s}t+@{xy}=0$의 두 근이고 판별식이 $@{ss}-@{x4}\\ge0$이므로 이런 사각형이 실제로 있다. 따라서 $k=@V$이다.')]; x4 = 4 * xy
    return Q(locals(), v=ang, q='원에 내접하는 사각형 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AB}}=@a$, $\\overline{\\mathrm{BC}}=@b$, $\\angle\\mathrm{ABC}=@{ang}°$, $\\overline{\\mathrm{CD}}+\\overline{\\mathrm{DA}}=@s$이다. 사각형 $\\mathrm{ABCD}$의 넓이가 $k\\sqrt3$일 때, 상수 $k$의 값은?', val=V, w=w, st=st, sol='코사인법칙으로 $\\overline{AC}=@c$를 구하고, 마주 보는 각 $@{op}°$를 끼고 다시 코사인법칙을 쓰면 $\\overline{CD}\\times\\overline{DA}=@{xy}$이다. 두 삼각형의 넓이를 더하면 $@{V}\\sqrt3$이다.',
             hd='CD와 DA의 길이가 각각 주어지지 않고 합만 주어져 멈칫하게 된다. 넓이에 필요한 것은 두 변의 곱뿐이라는 점을 보면 곱셈 공식의 변형으로 바로 이어진다.', key='원에 내접하는 사각형: 마주 보는 두 각의 합이 $180°$이고 대각선을 두 삼각형이 함께 쓴다.', app='대각선을 그어 같은 변을 두 삼각형의 코사인법칙에 모두 쓴다.')


TRI6 = {A: [(a, b, c) for a in range(2, 16) for b in range(2, 16) if a != b for c in [math.isqrt(a * a + b * b + (a * b if A == 120 else -a * b))] if c * c == a * a + b * b + (a * b if A == 120 else -a * b)] for A in (60, 120)}


@kill(2, SQ, '등차수열과 등비수열', '합의 대칭으로 찾는 등차수열', 5)
def arithsym(g):
    p = g.randint(2, 7); q_ = p + g.randint(3, 9); d = -g.randint(1, 5); c = p + q_; a1 = Fr(-d * (c - 1), 2); N = c // 2 + g.randint(4, 9)
    if a1.denominator > 1: raise Reject
    a1 = int(a1); A = [a1 + d * i for i in range(60)]; Sn = lambda n: sum(A[:n]); M_ = max(Sn(n) for n in range(1, 60)); must(Sn(p) == Sn(q_)); V = sum(abs(x) for x in A[:N]); h = c // 2; must(M_ == Sn(h) and V == 2 * M_ - Sn(N)); SN = Sn(N)
    if V > 900: raise Reject
    nx = f'$n={h}$' if c % 2 == 0 else f'$n={h}$과 $n={h + 1}$'; must({n for n in range(1, 60) if Sn(n) == M_} == ({h} if c % 2 == 0 else {h, h + 1}))
    d1 = '' if d == -1 else -d; d_, hh = -d, F(Fr(c, 2)); z = [i + 1 for i, x in enumerate(A) if x == 0]; hp = h + 1; ah, ahp = A[h - 1], A[h]
    co_ = Fr(-d * (h * (c - h)), 2); must(co_ == M_); hm = h * (c - h); half = F(Fr(hm, 2))
    w = [(abs(SN), '절댓값의 합이 아니라 $S_{@N}$의 절댓값을 구했다.', DR), (2 * M_ + SN if 2 * M_ + SN != V else V + d_, '음수인 항의 합을 뺄 때 부호를 바꾸지 않았다.', SG), (V - abs(A[N - 1]), '마지막 항 $a_{@N}$을 빠뜨렸다.', MS), (M_, '양수인 항의 합까지만 더하고 멈추었다.', CA), (2 * M_ - SN + 2 * abs(ahp) if ahp else V + a1, '부호가 바뀌는 항을 한 칸 잘못 잡았다.', BD)]
    st = [('조건 (가)를 포물선으로 보기', '등차수열의 합 $S_n$은 상수항이 없는 $n$에 대한 이차식이다. 공차를 $d$라 하면 $S_n=\\dfrac d2n^2+\\cdots$이고 $S_0=0$으로 볼 수 있다. $S_{@p}=S_{@{q_}}$이면 축은 $n=\\dfrac{@p+@{q_}}{2}=@{hh}$이다. $S_n=0$인 $n$은 $0$과, 축에 대하여 $0$과 대칭인 $@c$이다. 그래서 $S_n=\\dfrac d2n(n-@c)$이다.'),
          ('조건 (나)로 공차 구하기', '$S_n$이 최댓값을 가지므로 포물선은 위로 볼록하고 $d<0$이다. $n$은 자연수이므로 축에 가장 가까운 ' + nx + '에서 최대이다. $S_{@h}=\\dfrac d2\\times@h\\times(@h-@c)=-@{half}d=@{M_}$에서 $d=@d$이다.'),
          ('일반항', '$a_1=S_1=\\dfrac{@d}{2}\\times1\\times(1-@c)=@{a1}$이므로 $a_n=@{a1}-@{d1}(n-1)$이다.'),
          ('부호가 바뀌는 곳', '$S_n$이 $n=@h$까지 늘어나므로 $a_1$부터 $a_{@h}=@{ah}$까지는 양수이고, $a_{@{hp}}=@{ahp}$' + ('은 $0$, 그다음부터는' if ahp == 0 else '부터는') + ' 음수이다.'),
          ('절댓값의 합', '양수인 항은 그대로, 음수인 항은 부호를 바꾸어 더한다. $\\displaystyle\\sum_{k=1}^{@N}|a_k|=S_{@h}-(S_{@N}-S_{@h})=2S_{@h}-S_{@N}$이다. $S_{@N}=\\dfrac{@d}{2}\\times@N\\times(@N-@c)=@{SN}$이므로 답은 $2\\times@{M_}-(@{SN})=@V$이다.')]
    return Q(locals(), q='등차수열 $\\{a_n\\}$의 첫째항부터 제$n$항까지의 합을 $S_n$이라 할 때, 다음 조건이 성립한다. $\\displaystyle\\sum_{k=1}^{@N}|a_k|$의 값은?', box=['(가) $S_{@p}=S_{@{q_}}$', '(나) $S_n$의 최댓값은 $@{M_}$이다.'], val=V, w=w, st=st, sol='$S_n=\\dfrac d2n(n-@c)$에서 최댓값 조건으로 $d=@d$를 구한다. 항의 부호가 바뀌는 곳에서 나누면 합은 $2S_{@h}-S_{@N}=@V$이다.',
             hd='첫째항과 공차로 연립방정식을 세우면 최댓값 조건을 식으로 쓰기 어렵다. 합을 “$0$을 지나는 포물선”으로 보면 조건 두 줄이 축과 꼭짓점이 된다.', key='$S_p=S_q$이면 $S_n$의 그래프는 $n=\\dfrac{p+q}{2}$에 대하여 대칭이다.', app='절댓값의 합은 부호가 바뀌는 항에서 둘로 나누어 $2S_h-S_N$으로 구한다.')


@kill(2, SQ, '수학적 귀납법', '거꾸로 되짚는 수열', 6)
def backseq(g):
    f = g.randrange(3); n = g.choice([5, 6]); c = g.choice([1, 3, 5, 7]) if f == 0 else g.choice([1, 2, 4, 5]) if f == 1 else g.choice([3, 5, 7]); v = g.randint(1, 24)
    if f == 0: step = lambda x: x // 2 if x % 2 == 0 else x + c; rule = ('\\dfrac{a_n}{2}', '$a_n$이 짝수인 경우', f'a_n+{c}', '$a_n$이 홀수인 경우'); inv = lambda y: ([2 * y], [y - c] if y - c > 0 and (y - c) % 2 else [])
    elif f == 1: step = lambda x: x // 3 if x % 3 == 0 else x + c; rule = ('\\dfrac{a_n}{3}', '$a_n$이 $3$의 배수인 경우', f'a_n+{c}', '$a_n$이 $3$의 배수가 아닌 경우'); inv = lambda y: ([3 * y], [y - c] if y - c > 0 and (y - c) % 3 else [])
    else: step = lambda x: x // 2 if x % 2 == 0 else 3 * x + c; rule = ('\\dfrac{a_n}{2}', '$a_n$이 짝수인 경우', f'3a_n+{c}', '$a_n$이 홀수인 경우'); inv = lambda y: ([2 * y], [(y - c) // 3] if y - c > 0 and (y - c) % 3 == 0 and (y - c) // 3 % 2 else [])
    lv = {n: [v]}
    for k in range(n - 1, 0, -1): lv[k] = sorted({x for y in lv[k + 1] for part in inv(y) for x in part})
    top = lv[1]; V = sum(top)
    def run(x):
        for _ in range(n - 1): x = step(x)
        return x
    must([x for x in range(1, max(top) + 60) if run(x) == v] == top)
    if not 3 <= len(top) <= 7 or V > 999: raise Reject
    r1, r2, r3, r4 = rule; t2, t4 = TXT(r2), TXT(r4); md = 3 if f == 1 else 2; dbl = md; opp = '홀수' if f != 1 else '$3$의 배수가 아닌 수'; back = f'$y-{c}$' if f != 2 else f'$\\dfrac{{y-{c}}}{{3}}$'
    rows = []
    for k in range(n - 1, 0, -1):
        t = []
        for y in lv[k + 1]:
            A, B = inv(y); bb = Fr(y - c, 3) if f == 2 else y - c; why = '' if B else (f'${F(bb, False)}$은 ' + ('자연수가 아니라' if bb <= 0 or Fr(bb).denominator > 1 else ('짝수라' if f != 1 else '$3$의 배수라')) + ' 버림'); t.append(f'$a_{{{k + 1}}}={y}$에서 ${A[0]}$' + (f', ${B[0]}$' if B else f' ({why})'))
        rows.append(f'$a_{{{k}}}$: ' + '; '.join(t))
    tops = ', '.join(f'${x}$' for x in top); nm = n - 1
    bad = {n: [v]}
    for k in range(n - 1, 0, -1): bad[k] = sorted({x for y in bad[k + 1] for x in [md * y] + ([y - c] if f != 2 and y - c > 0 else [(y - c) // 3] if f == 2 and y > c and (y - c) % 3 == 0 else [])})
    w = [(sum(bad[1]), f'되짚어 나온 수가 {"홀수인지" if f != 1 else "$3$의 배수가 아닌지"} 확인하지 않고 모두 더했다.', OV), (sum(lv[2]), '$a_1$이 아니라 $a_2$가 될 수 있는 수를 더했다.', DR), (max(top), '가장 큰 $a_1$ 하나만 답했다.', CA), (V - min(top), '가장 작은 $a_1$을 빠뜨렸다.', CA), (len(top), '$a_1$의 값의 합이 아니라 개수를 답했다.', DR)]
    st = [('방향 정하기', '$a_1$을 하나씩 넣어 보는 것은 끝이 없다. 알고 있는 $a_{@n}=@v$에서 거꾸로 $a_{@{nm}}$, $\\cdots$, $a_1$로 되짚는다.'),
          ('되짚는 규칙 만들기', '다음 항이 $y$일 때 바로 앞의 항은 두 가지 가능성이 있다.' + cases([f'첫째 규칙을 썼다면 앞의 항은 ${md}y$이다. 이 수는 언제나 {"짝수" if f != 1 else "$3$의 배수"}이므로 늘 가능하다.', f'둘째 규칙을 썼다면 앞의 항은 {back}이다. 이 수가 자연수이면서 {opp}일 때만 가능하다. 조건을 어기면 그 수에는 첫째 규칙이 쓰이기 때문이다.'])),
          ('한 단계씩 되짚기', '확인을 통과한 수만 다음 단계로 넘긴다.' + cases(rows)), ('답', '$a_1$이 될 수 있는 수는 @{tops}이고 합은 $@V$이다. 하나를 골라 처음 규칙대로 $@{nm}$번 옮겨 보면 $@v$가 나오는지 바로 확인할 수 있다.')]
    return Q(locals(), v=f, q='모든 항이 자연수인 수열 $\\{a_n\\}$이 모든 자연수 $n$에 대하여 $a_{n+1}=\\begin{cases}@{r1}&(@{t2})\\\\ @{r3}&(@{t4})\\end{cases}$를 만족시킨다. $a_{@n}=@v$일 때, $a_1$이 될 수 있는 모든 수의 합은?', val=V, w=w, st=st, sol='$a_{@n}=@v$에서 거꾸로 되짚으며 규칙의 조건을 어기는 수를 버리면 $a_1$은 @{tops}이므로 합은 $@V$이다.',
             hd='되짚을 때 나온 수가 그 규칙의 조건에 맞는지 매번 확인해야 한다. 한 번만 건너뛰어도 가지가 늘어나 답이 달라진다.', key='앞의 항을 구한 뒤에는 그 수가 정말 그 규칙을 쓰는 수인지 확인한다.', app='나뭇가지 그림을 그리고, 조건을 어긴 가지에는 바로 가위표를 한다.')


def pic(x):
    """kπ"""
    return '\\pi' if x == 1 else F(x) + '\\pi'


def TXT(s):
    """$a_n$이 짝수인 경우 → 수식 안의 글"""
    return ''.join(p if i % 2 else (f'\\text{{{p}}}' if p else '') for i, p in enumerate(s.split('$')))


@kill(2, DF, '도함수의 활용', '접선과 넓이로 정하는 삼차함수', 5)
def cubtan(g):
    q_ = g.choice([2, 3, 4, 6]); s = g.randint(max(1, q_ // 3 + 1), q_ + 2); m = 2 * q_ * s - 3 * s * s; ar = Fr(q_**4, 12); t = g.choice([x for x in range(-4, 8) if x not in (0, q_, s)]); f = [1, -q_, m, 0]; V = ev(f, t); mn = ev(f, s)
    must(ev(dv(f), s) == 0 and ev(dv(dv(f)), s) > 0 and integ([1, -q_, 0, 0], 0, q_) == -ar)
    if m == 0 or not 0 < abs(V) < 500: raise Reject
    ars = F(ar); q4 = q_**4; s3 = 3 * s * s; q2s = 2 * q_ * s; fs = P(f); alt = [1, q_, m, 0]
    w = [(ev([1, -q_, -m, 0], t), '접선의 기울기 $m$의 부호를 반대로 구했다.', SG), (ev([1, -q_, 0, 0], t), '곡선과 접선의 차를 $f(x)$로 보고 $@{m}x$를 더하지 않았다.', MS), (ev([1, q_, m, 0], t), '만나는 점의 $x$좌표가 양수라는 조건을 쓰지 않고 $x=-@{q_}$으로 놓았다.', '조건 누락'), (mn, '$f(@t)$가 아니라 극솟값 $f(@s)$를 구했다.', DR), (V + m, '$f^{\\prime}(@s)=0$의 식에서 $m$을 한 번 더 더했다.', '계산 누락')]
    xs = [0, q_, s]; lo_, hi_ = min(ev(f, x) for x in [min(xs) - .8, 0, s, q_, max(xs) + .6] ), max(ev(f, x) for x in [0, Fr(q_, 3), q_, float(max(xs)) + .6] + [m * q_]); pl = Plot(-1, max(xs) + .8, float(min(lo_, 0, m * q_)) - 2, float(max(hi_, 1)) + 2, 260, 200, (14, 10, 12, 10)); pl.cross(); pl.curve(lambda x: ev(f, x), -1, max(xs) + .8, n=200); pl.curve(lambda x: m * x, -1, max(xs) + .8, 'c2'); pl.dot(q_, m * q_, 'P', 10, -4)
    st = [('접한다는 말을 식으로', '원점에서의 접선을 $y=mx$라 하고, 접선이 곡선과 다시 만나는 점 P의 $x$좌표를 $a$ $(a>0)$라 하자. $f(x)-mx$는 최고차항의 계수가 $1$인 삼차식이고, $x=0$에서 접하므로 $x^2$을, $x=a$에서 만나므로 $(x-a)$를 인수로 갖는다. 그래서 $f(x)-mx=x^2(x-a)$이다.', fig(pl.out('삼차함수의 그래프와 원점에서의 접선'))),
          ('넓이로 $a$ 구하기', '$0\\le x\\le a$에서 $x^2(x-a)\\le0$이므로 넓이는 $\\displaystyle\\int_0^a\\{-x^2(x-a)\\}dx=\\left[-\\dfrac{x^4}{4}+\\dfrac{ax^3}{3}\\right]_0^a=\\dfrac{a^4}{12}$이다. $\\dfrac{a^4}{12}=@{ars}$에서 $a^4=@{q4}$이고 $a=@{q_}$이다. 접선의 기울기 $m$은 넓이에 영향을 주지 않는다.'),
          ('극솟값 조건으로 $m$ 구하기', '$f(x)=x^3@&{mq}x^2+mx$에서 $f^{\\prime}(x)=3x^2@&{mq2}x+m$이다. $x=@s$에서 극솟값을 가지므로 $f^{\\prime}(@s)=@{s3}-@{q2s}+m=0$이고 $m=@m$이다.'),
          ('극소가 맞는지 확인', '$f^{\\prime}(x)=0$의 두 근의 합은 $\\dfrac{@{q2}}{3}$이다. $x=@s$는 그 절반인 $@{q3}$보다 크므로 두 근 가운데 큰 쪽이고, 여기에서 $f^{\\prime}(x)$의 부호가 음에서 양으로 바뀐다. 극소가 맞다.'),
          ('답', '$f(x)=@{fs}$이므로 $f(@t)=@V$이다.')]; mq, mq2, q2, q3 = -q_, -2 * q_, 2 * q_, F(Fr(q_, 3))
    return Q(locals(), q='최고차항의 계수가 $1$인 삼차함수 $f(x)$가 다음 조건을 만족시킬 때, $f(@t)$의 값은? (단, 점 $\\mathrm{P}$의 $x$좌표는 양수이다.)', box=['(가) 곡선 $y=f(x)$ 위의 원점에서의 접선이 이 곡선과 원점이 아닌 점 $\\mathrm{P}$에서 만나고, 곡선과 접선으로 둘러싸인 부분의 넓이는 $@{ars}$이다.', '(나) 함수 $f(x)$는 $x=@s$에서 극솟값을 갖는다.'], val=V, w=w, st=st, sol='$f(x)-mx=x^2(x-a)$로 놓으면 넓이 $\\dfrac{a^4}{12}$에서 $a=@{q_}$이고, $f^{\\prime}(@s)=0$에서 $m=@m$이므로 $f(@t)=@V$이다.',
             hd='미정계수를 $a$, $b$, $c$로 두고 시작하면 넓이 조건을 쓸 때 식이 엉킨다. 곡선에서 접선을 뺀 식을 인수분해한 꼴로 두어야 넓이가 한 글자의 식이 된다.', key='곡선 $y=f(x)$와 $x=0$에서 접하고 $x=a$에서 만나는 직선의 차는 $x^2(x-a)$이다.', app='접선이 나오면 “곡선의 식에서 접선의 식을 뺀 것”을 새 함수로 둔다.')


@kill(2, DF, '도함수의 활용', '미분가능하지 않은 점의 개수', 6)
def quartabs(g):
    p, q_ = g.choice([(-1, 2), (-2, 1), (1, 2), (-1, 3), (1, 3), (-3, 1), (2, 3), (-2, 3), (-1, 1), (-2, -1), (-3, -1), (-3, 2)]); c = g.choice([0, 0, 1, 2, 3, -2, 5]); co4 = [3, -4 * (p + q_), 6 * p * q_, 0, c]  # f' = 12x(x-p)(x-q)
    X3 = sorted([0, p, q_]); y1, mx, y2 = (ev(co4, x) for x in X3); lo, hi = min(y1, y2), max(y1, y2)
    def N(k):  # k 높이의 직선을 접하지 않고 지나는 점의 개수
        if k <= lo: return 0
        if k <= hi: return 2 if k > lo else 0
        return 4 if k < mx else 2
    if lo == hi: N = (lambda k: 0 if k <= lo else 4 if k < mx else 2)
    A = g.randint(max(1, min(3, 5)), 4); K0, K1 = lo - g.randint(0, 3), mx + g.randint(1, 6)
    if K1 - K0 > 160 or mx - hi < 2: raise Reject
    V = sum(N(k) for k in range(K0, K1 + 1))
    def cr(k):
        xs = [-9 + .0037 * i + 1e-5 for i in range(5000)]; ys = [ev(co4, x) - k for x in xs]; return sum(1 for a, b in zip(ys, ys[1:]) if a * b < 0)
    for k in {lo, lo + 1, hi, hi + 1, mx - 1, mx, mx + 1, K0, K1}: 
        if abs(cr(k) - N(k)): raise Reject if k in (lo, hi, mx) else AssertionError(f'{co4} {k} {cr(k)} {N(k)}')
    if not 20 < V < 900: raise Reject
    fs = P(co4); a1, a2, a3 = X3; n2a, n4, n2b = hi - lo, mx - hi - 1, K1 - mx + 1; dfs = f'12x{par(p)}{par(q_)}'; same = lo == hi
    d3 = P(dv(co4)); x_lo, x_hi = (a1, a3) if y1 <= y2 else (a3, a1)
    rows = [f'$k\\le {lo}$: $f(x)-k\\ge0$이라 절댓값을 씌워도 그대로이다. 꺾이는 점은 $0$개'] + ([] if same else [f'${lo}<k\\le {hi}$: 직선이 그래프를 뚫고 지나는 점은 $2$개 ($k={hi}$일 때 $x={x_hi}$에서는 닿기만 하므로 세지 않는다)']) + [f'${hi}<k<{mx}$: 뚫고 지나는 점이 $4$개', f'$k\\ge {mx}$: 뚫고 지나는 점이 $2$개 ($k={mx}$일 때 $x={a2}$에서는 닿기만 하므로 세지 않는다)']
    tot = ([] if same else [f'${lo}<k\\le {hi}$인 정수 ${n2a}$개: $2\\times{n2a}={2 * n2a}$']) + [f'${hi}<k<{mx}$인 정수 ${n4}$개: $4\\times{n4}={4 * n4}$', f'${mx}\\le k\\le {K1}$인 정수 ${n2b}$개: $2\\times{n2b}={2 * n2b}$']
    touch = V + 2 + (0 if same else 1) ; 
    w = [(V + 1 + (0 if same else 1), '직선이 그래프에 닿기만 하는 점에서도 꺾인다고 보고 세었다.', CF), (4 * n4, '점이 $4$개인 $k$만 세었다.', CA), (V - 2 * n2b, '$k$가 극댓값 이상인 경우를 빠뜨렸다.', CA)] + ([(V - 2 * n2a, '두 극솟값 사이의 $k$를 빠뜨렸다.', CA)] if not same else [(V + 2, '$k=@{mx}$일 때를 $4$개로 세었다.', BD)]) + [(n2a + n4 + n2b, '점의 개수를 더하지 않고 정수 $k$의 개수를 세었다.', DR)]
    pl = Plot(min(X3) - 1, max(X3) + 1, lo - (mx - lo) * .2 - 1, mx + (mx - lo) * .5 + 1, 260, 190, (34, 10, 12, 12)); pl.b += [line(34, pl.Y(v), 250, pl.Y(v), 'ds') for v in {lo, hi, mx}] + [txt(30, pl.Y(v) + 4, v, 'end') for v in {lo, hi, mx}]; pl.curve(lambda x: ev(co4, x), min(X3) - 1, max(X3) + 1, n=200)
    st = [('$|f(x)-k|$가 꺾이는 곳', '$|f(x)-k|$의 그래프는 $y=f(x)$의 그래프에서 직선 $y=k$ 아래에 있는 부분을 접어 올린 것이다. 직선을 뚫고 지나가는 점에서는 뾰족하게 꺾여 미분가능하지 않다. 직선에 닿기만 하는 점(접하는 점)에서는 접어도 매끄러워 미분가능하다.'),
          ('$f(x)$의 그래프', '$f^{\\prime}(x)=@{d3}=@{dfs}$이므로 $x=@{a1}$과 $x=@{a3}$에서 극소, $x=@{a2}$에서 극대이다. 극솟값은 $f(@{a1})=@{y1}$, $f(@{a3})=@{y2}$이고 극댓값은 $f(@{a2})=@{mx}$이다.', fig(pl.out('사차함수의 그래프와 극값의 높이'))),
          ('$k$의 범위마다 $g(k)$ 구하기', '직선 $y=k$를 아래에서 위로 올리며 뚫고 지나는 점의 수를 센다.' + cases(rows)), ('정수 $k$마다 더하기', '$k=@{K0}$부터 $k=@{K1}$까지 더한다.' + cases(tot)), ('답', '모두 더하면 $@V$이다.')]
    return Q(locals(), q='함수 $f(x)=@{fs}$와 정수 $k$에 대하여 함수 $|f(x)-k|$가 미분가능하지 않은 $x$의 개수를 $g(k)$라 할 때, $\\displaystyle\\sum_{k=@{K0}}^{@{K1}}g(k)$의 값은?', val=V, w=w, st=st, sol='$|f(x)-k|$는 직선 $y=k$를 뚫고 지나는 점에서만 미분가능하지 않다. 극솟값 $@{y1}$, $@{y2}$와 극댓값 $@{mx}$를 기준으로 $g(k)$를 구해 더하면 $@V$이다.',
             hd='극값과 높이가 같은 직선에서 점의 개수가 어떻게 되는지가 승부처이다. 닿기만 하는 점을 세면 답이 조금씩 커진다. $k$의 범위마다 정수의 개수를 셀 때 양 끝을 넣는지도 조심해야 한다.', key='$|f(x)-k|$는 $f(x)=k$이고 $f^{\\prime}(x)\\ne0$인 점에서 미분가능하지 않다.', app='극값을 모두 구해 가로선으로 그리고, 가로선 사이의 띠마다 점의 개수를 적는다.')


@kill(2, IN, '정적분의 활용', '정적분으로 정의된 방정식의 실근', 5)
def introot(g):
    p = g.randint(-4, 3); q_ = p + 2 * g.randint(1, 4); d = (q_ - p) // 2; r1, r2 = p - d, q_ + d; k = g.choice([1, 2, 3]); f = [3 * k, -3 * k * (p + q_), 3 * k * p * q_]; F_ = [k, Fr(f[1], 2), f[2], 0]
    S = sorted([r1, p, q_, r2]); must(ev(F_, p) == ev(F_, r2) and ev(F_, q_) == ev(F_, r1))
    def cntr(a):
        ys = [ev(F_, Fr(i, 7) + Fr(1, 97)) - ev(F_, a) for i in range(-7 * 30, 7 * 30)]; return sum(1 for x, y in zip(ys, ys[1:]) if x * y < 0)
    ask = g.randrange(3)
    if ask == 0: qs, V = '모든 실수 $a$의 값의 제곱의 합은?', sum(x * x for x in S); nm = '제곱의 합'
    elif ask == 1: qs, V = '실수 $a$의 최댓값과 최솟값의 차는?', r2 - r1; nm = '최댓값과 최솟값의 차'
    else: qs, V = '모든 실수 $a$의 값의 곱은?', r1 * p * q_ * r2; nm = '곱'
    if V == 0 or abs(V) > 900: raise Reject
    part = lambda L: sum(x * x for x in L) if ask == 0 else max(L) - min(L) if ask == 1 else math.prod(L)
    w = [(part([p, q_]), '$a$가 극값을 갖는 $x$좌표인 경우만 찾았다.', CA), (part([r1, r2]), '$a$가 극값의 자리가 아닌 두 경우만 찾았다.', CA), (part([p, q_, r2]) if ask != 1 else r2 - p, '$a=@{r1}$인 경우를 빠뜨렸다.', CA), (part([r1, p, q_]) if ask != 1 else q_ - r1, '$a=@{r2}$인 경우를 빠뜨렸다.', CA), (-V if ask == 2 else V + (p + q_) ** 2 + 1 if ask == 0 else 2 * (p + q_) if p + q_ > 0 else sum(abs(x) for x in S), '구한 네 값으로 다른 것을 계산했다.', DR)]
    fs = P(f); lp, lq, l1, l2 = par(p), par(q_), par(r1), par(r2); ks = '' if k == 1 else k; k3 = 3 * k; Ss = ', '.join(f'${x}$' for x in S); vp, vq = ev(F_, p), ev(F_, q_)
    pl = Plot(r1 - .7, r2 + .7, float(vq) - 2, float(vp) + 2, 260, 180, (14, 10, 22, 12)); pl.curve(lambda x: float(ev(F_, x)), r1 - .7, r2 + .7, n=200); pl.b += [line(14, pl.Y(float(v)), 250, pl.Y(float(v)), 'ds') for v in (vp, vq)]
    for x, v in ((r1, vq), (p, vp), (q_, vq), (r2, vp)): pl.dot(x, float(v), str(x), 0, 16 if v == vq else -7)
    st = [('적분을 함수의 차로', '$F(x)$를 $f(x)$의 한 부정적분이라 하면 $\\displaystyle\\int_a^xf(t)dt=F(x)-F(a)$이다. 그래서 방정식은 $F(x)=F(a)$, 곧 곡선 $y=F(x)$와 가로선 $y=F(a)$가 만나는 점을 찾는 문제이다. $x=a$는 언제나 근이다.'),
          ('$F(x)$의 그래프', '$f(x)=@{k3}@{lp}@{lq}$이므로 $F(x)$는 $x=@p$에서 극대, $x=@{q_}$에서 극소인 삼차함수이다.', fig(pl.out('삼차함수와 극값을 지나는 두 가로선'))),
          ('근이 정확히 두 개일 때', '삼차함수의 그래프와 가로선은 보통 1개나 3개의 점에서 만난다. 정확히 2개이려면 가로선이 극대점이나 극소점에 닿아야 한다. 그래서 $F(a)=F(@p)$ 또는 $F(a)=F(@{q_})$이다.'),
          ('$F(a)=F(@p)$인 $a$', '$F(x)-F(@p)$는 $x=@p$에서 접하므로 $@{ks}@{lp}^2(x-b)$ 꼴이다. 미분하면 $@{ks}@{lp}(3x-2b-@!p)$이고 이것이 $f(x)$와 같으려면 $3\\times@!{q_}-2b-@!p=0$이다. 그래서 $b=@{r2}$이고 $a=@p$ 또는 $a=@{r2}$이다.'),
          ('$F(a)=F(@{q_})$인 $a$', '같은 방법으로 $F(x)-F(@{q_})=@{ks}@{lq}^2(x-c)$에서 $3\\times@!p-2c-@!{q_}=0$이므로 $c=@{r1}$이다. 그래서 $a=@{q_}$ 또는 $a=@{r1}$이다.'),
          ('답', '조건에 맞는 $a$는 @{Ss}의 네 개이고, ' + nm + '은' + ' $@V$이다.')]
    st[-1] = ('답', '조건에 맞는 $a$는 @{Ss}의 네 개이다. 구하는 값(' + nm + ')은 $@V$이다.')
    return Q(locals(), v=ask, q='함수 $f(x)=@{fs}$에 대하여 $x$에 대한 방정식 $\\displaystyle\\int_a^xf(t)dt=0$의 서로 다른 실근의 개수가 $2$가 되도록 하는 ' + qs, val=V, w=w, st=st, sol='방정식은 $F(x)=F(a)$이고, 가로선 $y=F(a)$가 극값의 높이일 때만 실근이 두 개이다. 그런 $a$는 @{Ss}이므로 답은 $@V$이다.',
             hd='적분을 계산해 $x$와 $a$가 섞인 삼차방정식으로 만들면 막힌다. $a$가 극값의 자리일 때만 떠올리고, 같은 높이를 갖는 다른 두 점을 빠뜨리는 실수도 많다.', key='$\\displaystyle\\int_a^xf(t)dt=0$은 $F(x)=F(a)$이다.', app='삼차함수에서 극값과 높이가 같은 다른 점까지 모두 표시한다.')


@kill(2, IN, '정적분의 활용', '두 점의 만남과 거리의 최댓값', 6)
def meet(g):
    c = g.choice([3, 3, 6, 6, 9]); be = 2 * g.randint(1, 6); al = 4 * c - be; gm = g.choice([0, 0, 2, 3, 4, 5]); T = c  # 위치의 차 = t(t-c)²
    if al <= 0 or al == be: raise Reject
    k = gm + c * c; M_ = Fr(4 * c**3, 27); V = k + M_; f = g.randrange(2)
    D = [1, -2 * c, c * c, 0]; must(ev(D, c) == 0 and max(ev(D, Fr(c * i, 300)) for i in range(301)) == M_)
    must(add([3, -al, k], [0, -be, -gm]) == [3, -4 * c, c * c]); V = k + int(M_)
    for kk in range(gm + 1, gm + c * c + 40):  # 만나는 횟수가 한 번뿐인 k 는 하나
        A = c * c * 4 - 4 * (kk - gm); must((A == 0) == (kk == k))
    v2 = f'{be}t' + (f'+{gm}' if gm else ''); c2, cc, tc, tc3 = 2 * c, c * c, F(Fr(c, 3)), Fr(c, 3); km = f'k-{gm}' if gm else 'k'; kp = f'({km})' if gm else 'k'; c4 = 4 * c; M_ = int(M_); gt = f'k>{gm}'
    w = [(M_, '거리의 최댓값만 답하고 $k$를 더하지 않았다.', DR), (k, '$k$의 값만 답했다.', DR), (V - gm if gm else cc, '$k$를 구할 때 $v_2(0)=@{gm}$을 옮기지 않았다.' if gm else '두 점이 다시 만나는 시각을 제곱한 값만 답했다.', MS), (k + abs(ev([3, -4 * c, c * c], Fr(2 * c, 3))), '두 점 사이의 거리가 아니라 속도의 차가 가장 클 때를 구했다.', CF), (k + 2 * M_, '두 점이 서로 반대 방향으로 간다고 보고 거리를 두 배로 셈했다.', CF)]
    pl = Plot(0, c * 1.35, 0, M_ * 1.5, 250, 160, (30, 12, 24, 14)); pl.axes('t', '거리', [(float(tc3), str(tc3)), (c, c)], [(M_, M_)]); pl.curve(lambda t: ev(D, t), 0, c * 1.35, n=200); pl.seg(float(tc3), 0, float(tc3), M_).seg(0, M_, float(tc3), M_)
    st = [('두 점의 위치의 차를 한 함수로', '두 점은 같은 곳에서 함께 출발하므로 시각 $t$에서의 위치의 차는 속도의 차를 $0$부터 $t$까지 적분한 값이다. $h(t)=\\displaystyle\\int_0^t\\{v_1(s)-v_2(s)\\}ds=\\int_0^t(3s^2-@{c4}s+@{km})ds=t^3-@{c2}t^2+@{kp}t$이다. $h(t)=0$일 때 두 점이 만난다.'),
          ('한 번만 만난다는 조건', '$h(t)=t\\{t^2-@{c2}t+@{kp}\\}$이므로 출발한 뒤에 만나는 시각은 $t^2-@{c2}t+@{kp}=0$의 양수인 근이다. $@{gt}$이므로 두 근의 곱이 양수이고 합은 $@{c2}$로 양수이다. 실근이 있다면 둘 다 양수이므로, 한 번만 만나려면 중근이어야 한다.'),
          ('$k$ 구하기', '판별식이 $0$이므로 $@{c2}^2-4@{kp}=0$에서 ' + ('$@{km}=@{cc}$이고 ' if gm else '') + '$k=@k$이다. 이때 $h(t)=t(t-@c)^2$이고 두 점은 $t=@c$에서 만난다.'),
          ('만날 때까지의 거리의 최댓값', '$0\\le t\\le@c$에서 $h(t)\\ge0$이므로 두 점 사이의 거리는 $h(t)$이다. $h^{\\prime}(t)=(t-@c)(3t-@c)$이므로 $t=@{tc}$에서 극대이자 최대이고, 최댓값은 $h\\left(@{tc}\\right)=@{M_}$이다.', fig(pl.out('두 점 사이의 거리의 그래프'))),
          ('답', '$k=@k$, $M=@{M_}$이므로 $k+M=@V$이다.')]
    return Q(locals(), q='시각 $t=0$일 때 동시에 원점을 출발하여 수직선 위를 움직이는 두 점 $\\mathrm{P}$, $\\mathrm{Q}$의 시각 $t$ $(t\\ge0)$에서의 속도가 각각 $v_1(t)=3t^2-@{al}t+k$, $v_2(t)=@{v2}$이다. 출발한 후 두 점 $\\mathrm{P}$, $\\mathrm{Q}$가 한 번만 만나도록 하는 상수 $k$ $(@{gt})$에 대하여, 두 점이 출발한 후 만날 때까지 두 점 사이의 거리의 최댓값을 $M$이라 하자. $k+M$의 값은?', val=V, w=w, st=st, sol='위치의 차는 $h(t)=t^3-@{c2}t^2+@{kp}t$이고 한 번만 만나려면 $h(t)=t(t-@c)^2$이어야 한다. $k=@k$, 최댓값은 $@{M_}$이므로 $k+M=@V$이다.',
             hd='두 점을 따로 움직여 보면 복잡하다. 위치의 차를 한 함수로 묶으면 “만난다”는 $h(t)=0$, “거리”는 $|h(t)|$가 되어 삼차함수 문제로 바뀐다.', key='두 점 사이의 거리는 속도의 차를 적분한 값의 절댓값이다.', app='두 점이 함께 나오면 언제나 위치의 차를 새 함수로 둔다.')
