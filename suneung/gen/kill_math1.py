"""킬러 수학 — 고1 공통수학1·2 (답은 모두 다른 방법으로 한 번 더 셈해 견준다)"""
from itertools import product, permutations, combinations
from killlib import *
CA, SG, DR, CF, OV = '경우 누락', '부호', '발문 오독', '개념 혼동', '범위 확인 누락'


@kill(1, '방정식과 부등식', '이차함수', '구간에서의 최솟값 조건', 6)
def qmin(g):
    p, s = g.choice([(2, 2), (4, 2), (2, 4), (1, 2), (1, 3), (3, 3), (4, 4), (9, 3), (8, 4), (6, 6), (5, 5), (3, 6), (1, 1)]); K = s * (p + s); big = p + s
    L = g.randint(max(1, p // 2 + 1), big + 3)
    if K % p: raise Reject
    a1 = Fr(-K, p); two = big <= L; a3 = Fr(K + L * L, 2 * L - p) if 2 * L > p else None
    if not two and (a3 is None or a3.denominator > 1 or a3 <= L): raise Reject
    a2 = Fr(big) if two else a3; V = a2 - a1
    f = lambda a: min([p * a, L * L - 2 * L * a + p * a] + ([p * a - a * a] if 0 <= a <= L else []))
    sols = [Fr(k, 12) for k in range(-12 * 60, 12 * 80) if f(Fr(k, 12)) == -K]; must(set(sols) == {a1, a2})
    c = 2 * L - p; LL = L * L; a1s, a2s = F(a1), F(a2)
    w = [(a2 + s, '꼭짓점이 구간 안에 있을 때 나온 음수 근을 걸러 내지 않고 최솟값으로 썼다.', OV), (abs(a2 + a1), '최댓값과 최솟값의 차가 아니라 합을 구했다.', DR), (a2, '$a<0$인 경우를 빠뜨리고 양수 하나만 답했다.', CA)]
    w += [(big - a1, '꼭짓점이 구간 안에 있다는 조건을 확인하지 않았다. $a=@{big}$은 구간의 오른쪽 끝을 넘는다.', OV)] if not two else [(a3 - a1 if a3 else a2 + K, '$a>@L$인 경우에 나온 값이 범위 $a>@L$에 맞지 않는데 그대로 썼다.', OV)]
    st = [('무엇을 묻나', '구간은 $0\\le x\\le @L$로 멈춰 있고, 포물선의 축 $x=a$가 움직인다. 축의 위치에 따라 최솟값을 주는 $x$가 달라지므로 $a$의 범위를 셋으로 나눈다. 최솟값이 $-@K$가 되는 $a$를 모두 찾아 가장 큰 값에서 가장 작은 값을 뺀다.'),
          ('식 정리', '$f(x)=x^2-2ax+@*pa=(x-a)^2-a^2+@*pa$이다. 아래로 볼록하고 축은 $x=a$이다.'),
          ('경우 1: 축이 구간의 왼쪽 ($a<0$)', '구간에서 $f$는 계속 커지므로 최솟값은 $f(0)=@*pa$이다. $@*pa=-@K$에서 $a=@{a1s}$이고, 이 값은 $a<0$에 맞는다.'),
          ('경우 2: 축이 구간 안 ($0\\le a\\le @L$)', '최솟값은 꼭짓점의 $y$좌표 $-a^2+@*pa$이다. $a^2-@*pa-@K=0$, 곧 $(a-@{big})(a+@s)=0$에서 $a=@{big}$ 또는 $a=-@s$이다. $a=-@s$는 $0\\le a$에 어긋나 버린다. ' + ('$a=@{big}$은 $0\\le a\\le @L$에 맞으므로 남긴다.' if two else '$a=@{big}$도 $@L$보다 커서 버린다. 이 경우에는 답이 없다.')),
          ('경우 3: 축이 구간의 오른쪽 ($a>@L$)', '구간에서 $f$는 계속 작아지므로 최솟값은 $f(@L)=@{LL}-@{c}a$이다. ' + ('$@{LL}-@{c}a=-@K$에서 $a=@{a3s}$인데 $@L$보다 크지 않으므로 버린다.' if two else '$@{LL}-@{c}a=-@K$에서 $a=@{a2s}$이고, $a>@L$에 맞는다.')),
          ('답', '남은 값은 $a=@{a1s}$와 $a=@{a2s}$이다. 따라서 $M-m=@{a2s}-(@{a1s})=@V$이다.')]
    a3s = F(a3) if a3 is not None else ''
    return Q(locals(), v=int(two), q='실수 $a$에 대하여 $0\\le x\\le @L$에서 이차함수 $f(x)=x^2-2ax+@*pa$의 최솟값이 $-@K$가 되도록 하는 모든 $a$의 값 중 최댓값을 $M$, 최솟값을 $m$이라 할 때, $M-m$의 값은?', val=V, w=w, st=st, sol='축 $x=a$가 구간의 왼쪽, 안, 오른쪽에 있을 때로 나누면 $a=@{a1s}$와 $a=@{a2s}$만 조건에 맞으므로 $M-m=@V$이다.',
             hd='세 경우에서 방정식은 쉽게 풀리지만, 나온 값이 그 경우의 범위에 드는지 확인하지 않으면 답이 달라진다. 이 문제에서는 버려야 하는 값이 두 개 섞여 있다.', key='움직이는 축과 멈춘 구간: 축이 구간의 왼쪽·안·오른쪽에 있는 세 경우로 나눈다.', app='경우마다 “범위 → 최솟값의 식 → 방정식 → 범위 확인” 네 칸짜리 표를 만들어 채운다.')


@kill(1, '다항식', '항등식과 나머지정리', '완전제곱식으로 나누어떨어지는 삼차식', 5)
def cubdiv(g):
    q_ = g.choice([1, 2, 3]); d = g.choice([2, 4]); p = q_ - d; k = g.choice([1, 2, -1, -2, 3]); hd2 = d // 2; m = Fr(p + q_, 2)
    # P(x)-A = k(x-p)^2(x-u), P(x)-B = k(x-q)^2(x-v)
    u, v_ = Fr(3 * q_ - p, 2), Fr(3 * p - q_, 2); A = g.randint(-4, 9); D = Fr(k * (p - q_)**3, 2); B = A + D
    if B.denominator > 1 or u.denominator > 1 or B == 0 or A == 0: raise Reject
    u, v_, B = int(u), int(v_), int(B); r = g.choice([x for x in range(-4, 7) if x not in (p, q_, u, v_)])
    PA = add([k * c for c in mul(mul([1, -p], [1, -p]), [1, -u])], [A]); PB = add([k * c for c in mul(mul([1, -q_], [1, -q_]), [1, -v_])], [B]); must(PA == PB)
    V = ev(PA, r); Pq = B - A; dd = d * d; e1 = (q_ - p)**2 * (q_ - u); lp, lq, lu = par(p), par(q_), par(u); lup = f'x{co(-u, "")}' if u else 'x'
    if not 0 < abs(V) < 400: raise Reject
    c2, c1, c2q = 2 * p, p * p, 2 * q_; c1q = q_ * q_
    w = [(V - A, '$P(x)-@!A$의 값을 구하고 $@A$를 다시 더하지 않았다.', '항 누락'), (A + (r - p)**2 * (r - u) if k != 1 else 2 * A + V, '삼차항의 계수 $k$를 $1$로 단정했다.' if k != 1 else '나머지 $@A$를 두 번 더했다.', '조건 누락'), (B + k * (r - q_)**2 * (r - u), '두 조건의 일차인수가 같다고 보고 $x=@u$를 두 번째 식에도 썼다.', CF), (ev(PA, -r), '$x=@r$ 대신 $x=@{mr}$을 넣었다.', SG), (A - k * (r - p)**2 * (r - u), '$k$의 부호를 반대로 구했다.', SG)]; mr = -r
    st = [('조건을 식으로', '$P(x)-@!A$는 삼차식이고 $@{lp}^2$으로 나누어떨어지므로 남는 인수는 일차식이다. $P(x)-@!A=k@{lp}^2(x-u)$로 놓는다. 마찬가지로 $P(x)-@!B=k@{lq}^2(x-v)$이다. $k$는 삼차항의 계수라 두 식에서 같다.'),
          ('두 식을 견주기', '두 식의 왼쪽은 상수만 다르므로 $x^2$의 계수와 $x$의 계수가 각각 같다. $k$로 나누어 쓰면 다음과 같다.' + cases(['$x^2$의 계수: $@{c2}+u=@{c2q}+v$', '$x$의 계수: $@{c1}@&{c2}u=@{c1q}@&{c2q}v$'])),
          ('$u$, $v$ 구하기', '첫 식에서 $v=u@+{dm}$이다. 둘째 식에 넣어 풀면 $u=@u$, $v=@{v_}$이다.'),
          ('$k$ 구하기', '$P(x)-@!A=k@{lp}^2@{lu}$에 $x=@{q_}$를 넣는다. $P(x)-@!B$가 $@{lq}$를 인수로 가지므로 $P(@{q_})=@B$이다. 그래서 $@B-@!A=k\\times @{dd}\\times(@{e2})$이고 $k=@k$이다.'),
          ('답과 확인', '$P(x)=@*k@{lp}^2@{lu}@+A$이므로 $P(@r)=@V$이다. 이 식을 전개한 뒤 상수항에서 $@!B$를 빼면 $@*k@{lq}^2@{lv}$가 되어 둘째 조건도 맞는다.')]
    dm = 2 * p - 2 * q_; e2 = q_ - u; lv = par(v_)
    return Q(locals(), q='삼차식 $P(x)$가 다음 조건을 만족시킬 때, $P(@r)$의 값은?', box=['(가) $P(x)-@!A$는 $@{lp}^2$으로 나누어떨어진다.', '(나) $P(x)-@!B$는 $@{lq}^2$으로 나누어떨어진다.'], val=V, w=w, st=st, sol='$P(x)-@!A=k@{lp}^2(x-u)$와 $P(x)-@!B=k@{lq}^2(x-v)$의 계수를 견주면 $u=@u$, $k=@k$이므로 $P(@r)=@V$이다.',
             hd='미지수가 셋($k$, $u$, $v$)인데 조건은 두 줄뿐이라 막막해 보인다. “나누어떨어진다”는 한 줄이 인수 두 개, 곧 식 두 개를 준다는 것을 읽어야 풀린다.', key='$(x-p)^2$으로 나누어떨어지는 삼차식은 $k(x-p)^2(x-u)$이다.', app='두 조건이 말하는 식이 상수만 다르다는 점을 이용해 $x^2$, $x$의 계수를 견준다.')


@kill(1, '방정식과 부등식', '이차방정식', '두 근이 자연수인 이차방정식', 5)
def natroot(g):
    m, n = g.choice([(5, 12), (5, 8), (7, 18), (5, 6), (7, 20), (6, 12), (6, 20), (8, 24), (7, 30), (4, 6), (5, 16), (7, 12), (6, 15), (9, 36), (8, 30)]); c = n - m * m
    ds = [(d, n // d) for d in range(1, n + 1) if n % d == 0 and d <= n // d]; ng = [(-a, -b) for a, b in ds if -a > -m and -b > -m]
    ok = [(a + m, b + m) for a, b in ds + ng]; ks = sorted({a + b for a, b in ok}); V = sum(ks)
    must(set(ks) == {a + b for a in range(1, 600) for b in range(a, 600) if a * b == m * (a + b) + c})
    if not ng: raise Reject
    bad = [(-a, -b) for a, b in ds if (-a, -b) not in ng]; pos = sum(a + b + 2 * m for a, b in ds); mm = m * m; j = lambda L: ', '.join(f'$({a}, {b})$' for a, b in L)
    kk = ', '.join(f'${k}$' for k in ks); dp, dn, okp, okn = j(ds), j(ng), j([(a + m, b + m) for a, b in ds]), j([(a + m, b + m) for a, b in ng]); nb = j([(a, b) for a, b in bad]); cs = co(c, '')
    w = [(pos, '음수끼리 곱해 $@n$이 되는 경우를 빠뜨렸다.', CA), (pos + sum(2 * m - a - b for a, b in ds), '음수인 짝 가운데 근이 자연수가 되지 않는 것까지 넣었다.', OV), (V - 2 * m * len(ok), '$\\alpha-@m$과 $\\beta-@m$의 합을 $k$로 보고 $@m$씩 더하지 않았다.', DR), (len(ks), '$k$의 값의 합이 아니라 개수를 답했다.', DR)]
    st = [('무엇을 묻나', '두 근이 모두 자연수가 되는 $k$를 전부 찾아 더하는 문제이다. 판별식부터 쓰면 “완전제곱수” 조건이 나와 길어진다. 근과 계수의 관계로 $k$를 없애는 쪽이 빠르다.'),
          ('$k$ 없애기', '두 근을 $\\alpha$, $\\beta$라 하면 $\\alpha+\\beta=k$이고 $\\alpha\\beta=@{m}k@{cs}$이다. $k$ 자리에 $\\alpha+\\beta$를 넣으면 $\\alpha\\beta-@m\\alpha-@m\\beta=@c$이다.'),
          ('곱의 꼴 만들기', '양변에 $@m^2=@{mm}$을 더하면 $(\\alpha-@m)(\\beta-@m)=@n$이다. 이제 곱해서 $@n$이 되는 두 정수만 찾으면 된다.'),
          ('양수끼리', '두 정수의 짝은 @{dp}이다. $@m$씩 더하면 $(\\alpha, \\beta)$는 @{okp}이다.'),
          ('음수끼리', '$\\alpha$, $\\beta$가 자연수이므로 $\\alpha-@m$과 $\\beta-@m$은 $@{lowm}$ 이상이다. 음수라도 이 범위에 들면 된다. 알맞은 짝은 @{dn}이고 $(\\alpha, \\beta)$는 @{okn}이다.' + (' 다른 음수 짝 @{nb}은 근이 $0$ 이하가 되어 버린다.' if bad else '')),
          ('답', '$k=\\alpha+\\beta$의 값은 @{kk}이고, 그 합은 $@V$이다.')]; lowm = 1 - m
    return Q(locals(), q='$x$에 대한 이차방정식 $x^2-kx+@{m}k@{cs}=0$의 두 근이 모두 자연수가 되도록 하는 모든 상수 $k$의 값의 합은? (단, 중근은 두 근이 같은 것으로 본다.)', val=V, w=w, st=st, sol='근과 계수의 관계로 $(\\alpha-@m)(\\beta-@m)=@n$을 얻고, 근이 자연수인 짝만 남기면 $k$는 @{kk}이므로 합은 $@V$이다.',
             hd='곱이 $@n$인 두 정수를 양수에서만 찾기 쉽다. $\\alpha-@m$은 음수여도 $\\alpha$는 자연수일 수 있다는 것이 이 문제의 갈림길이다.', key='$\\alpha\\beta-m(\\alpha+\\beta)=c$는 $(\\alpha-m)(\\beta-m)=c+m^2$으로 바꾼다.', app='문자 $k$가 합과 곱에 모두 들어 있으면 먼저 $k$를 없애 두 근만의 식으로 만든다.')


@kill(1, '방정식과 부등식', '복소수', '복소수의 거듭제곱과 순서쌍의 개수', 5)
def cpow(g):
    N = g.choice([10, 12, 15, 16, 18, 20, 24]); al = g.randrange(2); tg = g.choice(['i', '-i', '-1', '1']); T = {'1': 0, 'i': 90, '-1': 180, '-i': 270}[tg]
    A = (45, 8, '\\dfrac{1+i}{\\sqrt2}', '\\alpha^2=i') if al else (90, 4, 'i', '\\alpha=i'); ea = A[0]; eb = 60
    # β = (1+√3 i)/2 (주기 6), 또는 (√3+i)/2 (주기 12)
    b2 = g.randrange(2); eb, pb, tb = (60, 6, '\\dfrac{1+\\sqrt3i}{2}') if b2 else (30, 12, '\\dfrac{\\sqrt3+i}{2}')
    pa, ta = A[1], A[2]; prs = [(a, b) for a in range(1, N + 1) for b in range(1, N + 1) if (ea * a + eb * b) % 360 == T]; V = len(prs)
    import cmath
    x, y = cmath.rect(1, math_rad(ea)), cmath.rect(1, math_rad(eb)); z = {'1': 1, 'i': 1j, '-1': -1, '-i': -1j}[tg]; must(V == sum(abs(x**a * y**b - z) < 1e-9 for a in range(1, N + 1) for b in range(1, N + 1)))
    if V < 5: raise Reject
    # β^b 가 1,i,-1,-i 가 되는 b 만 가능한지 확인
    q4 = [b for b in range(1, pb + 1) if eb * b % 90 == 0]; name = {0: '1', 90: 'i', 180: '-1', 270: '-i'}
    al_ok = [a for a in range(1, pa + 1) if any((ea * a + eb * b) % 360 == T for b in range(1, pb + 1))]
    vals = {}
    for b in q4: vals.setdefault(name[eb * b % 360], []).append(b)
    rows = []; tot = 0
    for v_, bs in vals.items():
        cb = sum(1 for b in range(1, N + 1) if (b - 1) % pb + 1 in bs); need = [a for a in range(1, pa + 1) if (ea * a + {'1': 0, 'i': 90, '-1': 180, '-i': 270}[v_]) % 360 == T]; ca = sum(1 for a in range(1, N + 1) if (a - 1) % pa + 1 in need)
        if not need: continue
        cbl = [b for b in range(1, N + 1) if (b - 1) % pb + 1 in bs]; cal = [a for a in range(1, N + 1) if (a - 1) % pa + 1 in need]
        if ca * cb: rows.append(f'$\\beta^n={v_}$일 때 $n$은 {", ".join(map(str, cbl))}의 {cb}개, 이때 $\\alpha^m={name[(T - {"1": 0, "i": 90, "-1": 180, "-i": 270}[v_]) % 360]}$이어야 하므로 $m$은 {", ".join(map(str, cal))}의 {ca}개: ${cb}\\times{ca}={cb * ca}$'); tot += ca * cb
    must(tot == V)
    one = sum(1 for a in range(1, pa + 1) for b in range(1, pb + 1) if (ea * a + eb * b) % 360 == T); only = sum(1 for a in range(1, N + 1) for b in range(1, N + 1) if (ea * a - T) % 360 == 0 and eb * b % 360 == 0)
    w = [(only, '$\\beta^n=1$인 경우만 세고 두 거듭제곱이 함께 $@{tg}$을 만드는 경우를 빠뜨렸다.', CA), (one, '한 주기 안의 순서쌍만 세고 $@N$까지 넓히지 않았다.', OV), (V - max(int(r.rsplit('=', 1)[1][:-1]) for r in rows), '가장 많은 경우 하나를 빠뜨렸다.', CA), (len(rows), '순서쌍이 아니라 경우의 수를 답했다.', DR)]
    sqb = '$\\beta^3=-1$이고 $\\beta^6=1$이다.' if b2 else '$\\beta^2=\\dfrac{1+\\sqrt3i}{2}$, $\\beta^3=i$, $\\beta^6=-1$이고 $\\beta^{12}=1$이다.'; sqa = '$\\alpha^2=\\dfrac{1+2i-1}{2}=i$이므로 $\\alpha^4=-1$이고 $\\alpha^8=1$이다.' if al else '$\\alpha^2=-1$이고 $\\alpha^4=1$이다.'
    odd = ' $m$이 홀수이면 $\\alpha^m$에 $\\sqrt2$가 남는데, $\\beta^n$에는 $\\sqrt3$만 나오므로 곱이 $@{tg}$이 될 수 없다. 그래서 $m$은 짝수이고 $\\alpha^m$은 $1$, $i$, $-1$, $-i$ 가운데 하나이다.' if al else ''
    st = [('무엇을 묻나', '$\\alpha^m$과 $\\beta^n$을 곱해 $@{tg}$이 되는 자연수의 짝 $(m, n)$을 세는 문제이다. $m$, $n$은 $@N$ 이하이다. 거듭제곱은 되풀이되므로 먼저 되풀이되는 주기를 찾는다.'), ('$\\alpha$의 주기', sqa + ' 그래서 $\\alpha^m$은 $m$이 $@{pa}$ 커질 때마다 되풀이된다.'), ('$\\beta$의 주기', sqb + ' 그래서 $\\beta^n$은 $n$이 $@{pb}$ 커질 때마다 되풀이된다.'),
          ('쓸 수 있는 $n$ 고르기', '$\\alpha^m\\beta^n=@{tg}$이면 $\\beta^n$도 $1$, $i$, $-1$, $-i$ 가운데 하나여야 한다.' + odd + ' 이런 $n$은 한 주기에 @{q4s}이다.'), ('경우마다 세기', '$\\beta^n$의 값에 맞추어 $\\alpha^m$의 값이 하나로 정해진다.' + cases(rows)), ('답', '모두 더하면 $@V$이다.')]; q4s = ', '.join(map(str, q4)) + '의 ' + str(len(q4)) + '개'
    return Q(locals(), v=al * 2 + b2, q='두 복소수 $\\alpha=@{ta}$, $\\beta=@{tb}$에 대하여 $\\alpha^m\\beta^n=@{tg}$을 만족시키는 $@N$ 이하의 자연수 $m$, $n$의 모든 순서쌍 $(m, n)$의 개수는? (단, $i=\\sqrt{-1}$이다.)', val=V, w=w, st=st, sol='$\\alpha^m$은 $@{pa}$마다, $\\beta^n$은 $@{pb}$마다 되풀이된다. $\\beta^n$의 값에 따라 $\\alpha^m$의 값을 맞추어 세면 순서쌍은 $@V$개이다.',
             hd='두 거듭제곱의 주기가 달라 한 번에 세기 어렵다. 한쪽 값을 정하면 다른 쪽이 하나로 정해진다는 것을 이용해 표로 나누는 것이 열쇠이다.', key='거듭제곱의 주기를 구한 뒤 한쪽 값을 기준으로 경우를 나눈다.', app='곱의 값만 보지 말고, 각각이 어떤 값일 때 곱이 목표가 되는지 짝을 지어 적는다.')


def math_rad(d):
    import math; return math.radians(d)


@kill(1, '방정식과 부등식', '여러 가지 부등식', '정수해의 개수로 정하는 상수', 5)
def intineq(g):
    m = g.choice([2, 3]); p = g.randint(1, 6); q_ = p + g.randint(3, 7); N = g.randint(2, 7)
    f = lambda a: [x for x in range(min(a, m * a), max(a, m * a) + 1) if (x - p) * (x - q_) > 0]
    ok = [a for a in range(-40, 41) if len(f(a)) == N]
    if len(ok) < 3 or not any(a < 0 for a in ok) or sum(ok) == 0: raise Reject
    V = sum(ok); pq, pp = p + q_, p * q_; m1 = m + 1; neg = [a for a in ok if a < 0]; pos_ = [a for a in ok if a > 0]; an = neg[0]
    hi_ = max(a for a in range(1, 41) if len(f(a)) <= N) + 1; rng_ = [a for a in range(1, hi_ + 1)]; rows = [f'$a={a}$: ${a}\\le x\\le{m * a}$에서 $x<{p}$ 또는 $x>{q_}$인 정수는 {len(f(a))}개' + (' (맞음)' if a in ok else '') for a in rng_ if a >= (min(pos_) if pos_ else 1) - 1]
    if not pos_ or len(rows) > 14: raise Reject
    w = [(sum(pos_), '$a$가 음수인 경우를 빠뜨렸다.', CA), (len(ok), '$a$의 값의 합이 아니라 개수를 답했다.', DR), (sum(abs(a) for a in ok), '음수인 $a$의 부호를 무시하고 더했다.', SG), (sum(a for a in range(-40, 41) if a > 0 and (m - 1) * a + 1 == N) + sum(neg) or max(ok), '첫째 부등식에서 빠지는 정수를 빼지 않고 세었다.', '조건 누락'), (max(ok), '조건에 맞는 $a$ 가운데 가장 큰 값만 답했다.', CA)]
    st = [('첫째 부등식', '$x^2-@{pq}x+@{pp}=(x-@p)(x-@{q_})>0$이므로 $x<@p$ 또는 $x>@{q_}$이다. 정수 가운데 $@p$부터 $@{q_}$까지는 모두 빠진다.'),
          ('둘째 부등식', '$x^2-@{m1}ax+@{m}a^2=(x-a)(x-@{m}a)\\le0$이다. $a>0$이면 $a\\le x\\le @{m}a$이고 $a<0$이면 $@{m}a\\le x\\le a$이다. $a$의 부호에 따라 순서가 바뀌는 것에 주의한다.'),
          ('$a<0$일 때', '$x$가 모두 음수라 첫째 부등식은 저절로 성립한다. 정수의 개수는 $a-@{m}a+1=@{mk}(-a)+1$이고, 이것이 $@N$이 되는 정수는 ' + ('$a=@{an}$이다.' if neg else '없다.')),
          ('$a=0$일 때', '$x^2\\le0$에서 $x=0$ 하나뿐이므로 $@N$개가 될 수 없다.'),
          ('$a>0$일 때', '구간 $a\\le x\\le @{m}a$에서 $@p$부터 $@{q_}$까지를 지우고 남은 정수를 센다. $a$가 커지면 왼쪽 끝과 오른쪽 끝이 함께 움직이므로 표로 하나씩 확인한다.' + cases(rows) + '이보다 $a$가 크면 지워지는 정수가 더 줄고 구간은 길어져 개수가 계속 늘어난다.'),
          ('답', '조건에 맞는 $a$는 @{oks}이고 합은 $@V$이다.')]; oks = ', '.join(f'${a}$' for a in ok); mk = '' if m == 2 else m - 1
    must(all(len(f(a)) > N for a in range(hi_, 41)))
    return Q(locals(), q='$x$에 대한 연립부등식 $\\begin{cases}x^2-@{pq}x+@{pp}>0\\\\ x^2-@{m1}ax+@{m}a^2\\le0\\end{cases}$을 만족시키는 정수 $x$의 개수가 $@N$이 되도록 하는 모든 정수 $a$의 값의 합은?', val=V, w=w, st=st, sol='$a<0$, $a=0$, $a>0$으로 나누어 정수해를 세면 조건에 맞는 $a$는 @{oks}이므로 합은 $@V$이다.',
             hd='$a$가 음수이면 부등식의 해가 뒤집히고, $a$가 양수이면 가운데가 뚫린 구간에서 세어야 한다. 식 하나로 끝나지 않고 경우마다 세는 방법이 다르다.', key='문자가 든 이차부등식은 두 근의 크기를 먼저 견준다.', app='수직선에 지워지는 부분을 칠해 놓고 구간 $a\\le x\\le @{m}a$를 밀어 보며 센다.')


@kill(1, '방정식과 부등식', '이차함수', '절댓값이 든 이차함수와 직선', 5)
def absline(g):
    import math
    r1 = g.randint(-4, 2); r2 = r1 + g.randint(4, 9); s = g.randint(1, r2 - r1 - 1); k1 = -s * r1; T = Fr((r1 + r2 - s)**2, 4) - r1 * r2; n2 = math.floor(T)
    ks = list(range(k1, n2 + 1)); V = sum(ks)
    if len(ks) < 4 or len(ks) > 16 or V <= 0: raise Reject
    def cnt(k):
        R_ = set()
        for sg in (1, -1):
            b, c = -(r1 + r2) * sg - s, r1 * r2 * sg - k; D = b * b - 4 * sg * c
            if D < 0: continue
            for q in ((-b + math.sqrt(D)) / (2 * sg), (-b - math.sqrt(D)) / (2 * sg)):
                if ((q - r1) * (q - r2)) * sg >= -1e-9: R_.add(round(q, 6))
        return len(R_)
    must([k for k in range(-150, 200) if cnt(k) >= 3] == ks)
    sm, pr = r1 + r2, r1 * r2; poly = P([1, -sm, pr]); b_ = sm - s; bb = P([1, -b_, pr]); Ts = F(T); tc = 3 if T.denominator == 1 else None; l1, l2 = par(r1), par(r2); prod = f'{l1}{l2}'
    pl = Plot(r1 - 1.6, r2 + 1.8, min(-2, k1 + s * (r1 - 1.6)), max(12, float(T) + s * r2) * 1.15, 300, 210, (14, 10, 14, 10)); pl.cross(); pl.curve(lambda x: abs((x - r1) * (x - r2)), r1 - 1.6, r2 + 1.8); pl.curve(lambda x: s * x + k1, r1 - 1.6, r2 + 1.8, 'c2'); pl.curve(lambda x: s * x + float(T), r1 - 1.6, r2 + 1.8, 'c2')
    w = [(V - k1, '직선이 $x=@{r1}$에서 꺾인 점을 지날 때를 빠뜨렸다. 이때도 세 점에서 만난다.', '경계 확인') if k1 else (len(ks), '정수 $k$의 합이 아니라 개수를 답했다.', DR), (V - (n2 if T.denominator == 1 else 0) if T.denominator == 1 else V + n2 + 1, '접할 때를 빠뜨렸다. 접하면 세 점에서 만난다.' if T.denominator == 1 else '접하는 순간의 $k=@{Ts}$를 올림해 접선보다 위에 있는 직선까지 넣었다.', '경계 확인'), (sum(range(k1 + 1, n2 + (0 if T.denominator == 1 else 1))) if k1 or T.denominator == 1 else V + 1, '네 점에서 만나는 경우만 세었다.', DR), (n2 + k1, '가장 큰 정수와 가장 작은 정수만 더했다.', DR), (len(ks), '정수 $k$의 합이 아니라 개수를 답했다.', DR)]
    st = [('그래프 그리기', '$x^2@{smt}@+{pr}=@{prod}$이므로 $y=|@{poly}|$는 $x=@{r1}$과 $x=@{r2}$에서 $x$축에 닿고, 그 사이는 위로 접혀 올라간다. 직선 $y=@*{s}x+k$는 기울기가 $@s$로 정해져 있고 $k$에 따라 위아래로 움직인다.', fig(pl.out('접힌 포물선과 세 점에서 만나는 두 직선'))),
          ('교점의 개수가 바뀌는 순간', '아래에서 위로 직선을 올리면 개수는 두 순간에만 바뀐다. 하나는 직선이 왼쪽 꺾인 점 $(@{r1}, 0)$을 지날 때, 다른 하나는 접혀 올라간 부분에 접할 때이다. 두 순간 모두 교점은 3개이고 그 사이에서는 4개이다.'),
          ('꺾인 점을 지날 때', '$0=@s\\times@!{r1}+k$에서 $k=@{k1}$이다.'),
          ('접할 때', '접힌 부분의 식은 $y=-(@{poly})$이다. $-(@{poly})=@*{s}x+k$를 정리하면 $x^2@&{mb}x@+{pr}+k=0$이고, 중근을 가지려면 $(@{b_})^2-4(@{pr}+k)=0$이다. 그래서 $k=@{Ts}$이다. 접점의 $x$좌표 $@{tx}$는 $@{r1}$과 $@{r2}$ 사이에 있으므로 실제로 접한다.'),
          ('답', '교점이 3개 이상인 $k$의 범위는 $@{k1}\\le k\\le @{Ts}$이다. 이 범위의 정수는 $@{k1}$부터 $@{n2}$까지 $@{nk}$개이고 합은 $@V$이다.')]
    smt = co(-sm, 'x') if sm else ''; mb = -b_; tx = F(Fr(b_, 2)); nk = len(ks)
    return Q(locals(), q='함수 $y=|@{poly}|$의 그래프와 직선 $y=@*{s}x+k$가 만나는 서로 다른 점의 개수가 $3$ 이상이 되도록 하는 모든 정수 $k$의 값의 합은?', val=V, w=w, st=st, sol='직선이 꺾인 점 $(@{r1}, 0)$을 지날 때 $k=@{k1}$, 접힌 부분에 접할 때 $k=@{Ts}$이므로 $@{k1}\\le k\\le@{Ts}$인 정수를 더하면 $@V$이다.',
             hd='절댓값을 벗겨 이차방정식 두 개로 풀면 근이 어느 구간에 있는지 일일이 따져야 해서 길어진다. 그래프에서 개수가 바뀌는 순간 두 개만 잡으면 된다. 두 순간을 범위에 넣는지 빼는지도 놓치기 쉽다.', key='직선을 평행이동하며 “꺾인 점을 지날 때”와 “접할 때”를 찾는다.', app='개수가 바뀌는 경계의 $k$를 먼저 구하고, 경계에서의 개수를 따로 센다.')


@kill(1, '경우의 수', '순열', '배수가 되는 자연수의 개수', 5)
def digits(g):
    n, k = g.choice([(5, 3), (5, 4), (6, 3), (6, 4), (7, 3)]); z0 = g.randrange(2) or n == 7; D = list(range(0 if z0 else 1, n + 1)); mod = g.choice([6, 15] if n > 4 else [6]); m2 = 2 if mod == 6 else 5
    sets = [c for c in combinations(D, k) if sum(c) % 3 == 0]
    if not 4 <= len(sets) <= 12: raise Reject
    def num_(c): return sum(1 for p in permutations(c) if p[0] and p[-1] % m2 == 0)
    V = sum(1 for p in permutations(D, k) if p[0] and int(''.join(map(str, p))) % mod == 0); must(V == sum(num_(c) for c in sets))
    fk = lambda x: factorial(x)
    def why(c):
        ends = [d for d in c if d % m2 == 0]; t = []
        for e in ends:
            rest = [d for d in c if d != e]; c0 = fk(k - 1) - (fk(k - 2) if 0 in rest else 0); t.append(f'끝자리 {e}: {c0}개')
        return f'$\\{{{", ".join(map(str, c))}\\}}$: ' + (', '.join(t) if t else f'끝자리에 놓을 {"짝수" if m2 == 2 else "0이나 5"}가 없어 0개')
    rows = [why(c) for c in sets]; al3 = sum(1 for p in permutations(D, k) if p[0] and sum(p) % 3 == 0); noz = sum(sum(1 for p in permutations(c) if p[-1] % m2 == 0) for c in sets); ev_ = sum(1 for p in permutations(D, k) if p[0] and p[-1] % m2 == 0)
    w = [(al3, '$3$의 배수만 세고 끝자리 조건을 쓰지 않았다.', '조건 누락'), (ev_, '끝자리 조건만 쓰고 각 자리의 수의 합을 확인하지 않았다.', '조건 누락')] + ([(noz, '맨 앞자리에 $0$이 오는 경우를 빼지 않았다.', OV)] if z0 else []) + [(len(sets) * fk(k - 1), '고른 숫자마다 끝자리에 올 수 있는 수가 언제나 하나라고 보았다.', CA), (V + fk(k - 1), '끝자리에 놓을 수가 없는 묶음까지 한 번 더 세었다.', OV)]
    cn = {3: '세', 4: '네'}[k]; e = '짝수' if m2 == 2 else '$0$ 또는 $5$'; lo_ = D[0]; nn = len(D); ns = len(sets); ds = ', '.join(map(str, D)); zz = ' 또 맨 앞자리에는 $0$이 올 수 없다.' if z0 else ''
    if len({x[0] for x in w}) < 3: raise Reject
    st = [('배수 조건 나누기', '$@{mod}$의 배수는 $3$의 배수이면서 $@{m2}$의 배수이다. $3$의 배수인지는 각 자리의 수의 합으로, $@{m2}$의 배수인지는 끝자리로 정해진다. 합은 “어떤 숫자를 골랐는가”만, 끝자리는 “어떻게 늘어놓았는가”만 따지면 되므로 고르기와 늘어놓기를 나누어 센다.'),
          ('숫자 고르기', '@{lo_}부터 @n까지에서 @{cn} 개를 골라 합이 $3$의 배수가 되는 묶음은 모두 @{ns}개이다. 합이 작은 것부터 차례로 적으면 빠뜨리지 않는다.'),
          ('묶음마다 늘어놓기', f'끝자리에 {e}를 먼저 놓고 나머지 자리를 채운다.{zz}' + cases(rows)), ('답', '모두 더하면 $@V$이다.')]
    return Q(locals(), v=mod, q='숫자 @{ds}이 하나씩 적힌 @{nn}장의 카드가 있다. 이 카드 중에서 @{cn} 장을 뽑아 일렬로 나열하여 만들 수 있는 @{cn} 자리 자연수 중에서 $@{mod}$의 배수의 개수는?', val=V, w=w, st=st, sol='각 자리의 수의 합이 $3$의 배수인 묶음 @{ns}개를 고르고, 묶음마다 끝자리가 ' + e + '가 되도록 늘어놓는 수를 더하면 $@V$이다.',
             hd='“$3$의 배수”와 “끝자리” 조건을 한꺼번에 세려고 하면 겹치거나 빠진다. $0$이 든 묶음과 들지 않은 묶음, 끝자리 후보가 둘인 묶음과 하나인 묶음의 수가 모두 달라 한 식으로 묶이지 않는다.', key='$3$의 배수는 숫자 묶음으로, $2$나 $5$의 배수는 끝자리로 가린다.', app='먼저 합이 $3$의 배수인 숫자 묶음을 모두 적고, 묶음마다 늘어놓는 수를 센다.')


@kill(1, '도형의 방정식', '원의 방정식', '넓이가 자연수가 되는 원 위의 점', 5)
def circarea(g):
    a, b, c5 = g.choice([(3, 4, 5), (4, 3, 5)]); r = g.randint(2, 6); d = g.randint(1, 8); t = g.choice([1, 2]); L = 5 * t
    if d == r: raise Reject
    A = (a * 0, 0); # 직선 ax+by = c5*d, 위의 두 점
    pts = [(x, y) for x in range(-12, 25) for y in range(-12, 25) if a * x + b * y == c5 * d]; A = g.choice(pts); B = (A[0] + b * t, A[1] - a * t)
    if max(abs(v) for v in A + B) > 12 or (a * B[0] + b * B[1]) != c5 * d: raise Reject
    far, near = Fr(L * (d + r), 2), Fr(L * abs(d - r), 2); cut = d < r; cD = c5 * d
    ints = lambda x: range(1, int(x) + 1)
    if cut: V = sum(1 if S == far else 2 for S in ints(far)) + sum(1 if S == near else 2 for S in ints(near))
    else: V = sum(1 if S in (near, far) else 2 for S in range(1, int(far) + 1) if S >= near)
    import math
    n = 0  # 독립 계산: 원 위의 점의 (직선에서 잰) 부호 있는 거리는 r·cosφ-d 이다
    for S in range(1, 2 * int(far) + 3):
        for h in (Fr(2 * S, L), -Fr(2 * S, L)): c = (d + h) / r; n += 2 if abs(c) < 1 else 1 if abs(c) == 1 else 0
    must(n == V); tch = (far.denominator == 1) + (near.denominator == 1)
    if not 12 <= V <= 200: raise Reject
    fs_, ns_ = F(far), F(near); h1, h2 = d + r, abs(d - r); Lh = F(Fr(L, 2)); A_, B_ = f'({A[0]}, {A[1]})', f'({B[0]}, {B[1]})'
    allt = 2 * int(far) + 2 * int(near) if cut else 2 * (int(far) - math.ceil(near) + 1)
    w = [(allt + (0 if allt != V else 2), '넓이가 가장 큰 점처럼 하나뿐인 점까지 두 개씩 세었다.', '중복 처리'), (2 * int(far) - (far.denominator == 1), '직선의 한쪽에 있는 점만 세었다.', CA) if cut else (2 * int(far) - (far.denominator == 1), '넓이가 원과 직선 사이의 가장 짧은 거리에서 시작한다는 것을 놓치고 $1$부터 세었다.', OV), (int(far), '자연수인 넓이의 개수만 세고 점의 개수로 바꾸지 않았다.', DR), (2 * (L * (d + r)) - 1 if L * (d + r) != far else 1, '삼각형의 넓이에서 $\\dfrac12$을 빠뜨렸다.', '항 누락')]
    st = [('넓이를 높이로 바꾸기', '두 점 A, B가 멈춰 있으므로 밑변 AB의 길이는 $\\sqrt{(@{dx})^2+(@{dy})^2}=@L$로 일정하다. 그래서 넓이는 점 P와 직선 AB 사이의 거리 $h$에만 달려 있고 $S=@{Lh}h$이다.'),
          ('직선 AB와 원의 중심 사이의 거리', '두 점을 지나는 직선의 방정식은 $@{a}x+@{b}y=@{cD}$이다. 원의 중심인 원점에서 이 직선까지의 거리는 $\\dfrac{@{cD}}{\\sqrt{@a^2+@b^2}}=@d$이고, 원의 반지름은 $@r$이다. ' + ('거리가 반지름보다 작으므로 직선이 원을 자른다.' if cut else '거리가 반지름보다 크므로 직선은 원과 만나지 않는다.')),
          ('$h$의 범위', ('직선을 기준으로 원의 중심이 있는 쪽에서는 $0<h\\le @{h1}$, 반대쪽에서는 $0<h\\le @{h2}$이다. 넓이로 바꾸면 각각 $0<S\\le @{fs_}$, $0<S\\le @{ns_}$이다.' if cut else '$@{h2}\\le h\\le @{h1}$이므로 넓이의 범위는 $@{ns_}\\le S\\le @{fs_}$이다.')),
          ('자연수마다 점 세기', '같은 높이를 갖는 점은 직선과 나란한 직선이 원과 만나는 점이다. 나란한 직선이 원을 자르면 점이 2개, 접하면 1개이다. 접하는 것은 $h$가 가장 클 때' + ('이다.' if cut else '와 가장 작을 때이다.') + cases(([f'중심이 있는 쪽: 자연수 {int(far)}개' + (f' 가운데 $S={fs_}$만 점이 1개, 나머지는 2개씩' if far.denominator == 1 else '마다 점이 2개씩') + f' → {2 * int(far) - (far.denominator == 1)}개', f'반대쪽: 자연수 {int(near)}개' + (f' 가운데 $S={ns_}$만 점이 1개, 나머지는 2개씩' if near.denominator == 1 else '마다 점이 2개씩') + f' → {2 * int(near) - (near.denominator == 1)}개'] if cut else [f'범위 안의 자연수는 {int(far) - math.ceil(near) + 1}개', f'양 끝 가운데 자연수인 값은 {tch}개이고 이때는 점이 1개씩, 나머지는 2개씩']))),
          ('답', '모두 더하면 점 P의 개수는 $@V$이다.')]; dx, dy = b * t, -a * t; rr = r * r
    return Q(locals(), v=int(cut), q='좌표평면 위의 두 점 $\\mathrm{A}@{A_}$, $\\mathrm{B}@{B_}$과 원 $x^2+y^2=@{rr}$ 위의 점 $\\mathrm{P}$에 대하여 삼각형 $\\mathrm{ABP}$의 넓이가 자연수가 되도록 하는 점 $\\mathrm{P}$의 개수는?', val=V, w=w, st=st, sol='밑변 AB의 길이가 $@L$로 일정하므로 넓이는 $@{Lh}h$이다. $h$의 범위에서 넓이가 자연수인 경우마다 점의 수를 세면 $@V$개이다.',
             hd='점 P의 좌표를 문자로 두면 식이 끝없이 길어진다. 움직이는 것은 높이 하나뿐임을 알아채야 하고, 같은 높이의 점이 두 개인지 하나인지도 가려야 한다.', key='밑변이 멈춰 있는 삼각형의 넓이는 직선까지의 거리로 정해진다.', app='원의 중심과 직선 사이의 거리에 반지름을 더하고 빼서 높이의 범위를 먼저 구한다.')


@kill(1, '도형의 방정식', '도형의 이동', '대칭이동으로 구하는 둘레의 최솟값', 4)
def reflect(g):
    a, b = g.choice([(3, 1), (2, 1), (4, 2), (3, 2), (5, 1), (4, 1), (5, 3), (4, 3), (6, 2), (5, 2), (7, 1), (6, 3)]); s2 = a * a + b * b
    Cx = Fr(s2, a + b); Bx = Fr(s2, 2 * a); A = (a, b); ar = abs((Bx - a) * (0 - b) - (Bx - b) * (Cx - a)) / 2; p, q_ = ar.denominator, ar.numerator; V = p + q_
    import math
    per = lambda x, c: math.dist(A, (x, x)) + math.dist((x, x), (c, 0)) + math.dist((c, 0), A); m0 = per(float(Bx), float(Cx)); must(all(per(float(Bx) + i * .07, float(Cx) + j * .07) >= m0 - 1e-9 for i in range(-9, 10) for j in range(-9, 10)) and abs(m0 - math.sqrt(2 * s2)) < 1e-9)
    if V > 400 or ar <= 0: raise Reject
    ars, Bs, Cs = F(ar), F(Bx), F(Cx); m2 = 2 * s2; ab, bma = a + b, b - a; sl = F(Fr(a + b, b - a)); sr = R(2 * s2)
    w = [(ar.numerator, '넓이 $\\dfrac qp$에서 $q$만 답했다.', DR), (Fr(2 * ar).numerator + Fr(2 * ar).denominator, '삼각형의 넓이에서 $\\dfrac12$을 빠뜨렸다.', '항 누락'), (2 * s2, '둘레의 길이의 최솟값의 제곱을 답했다.', DR), (Fr(Bx).numerator + Fr(Bx).denominator, '점 B의 $x$좌표를 넓이로 잘못 보았다.', DR), (Fr(Cx).numerator + Fr(Cx).denominator, '점 C의 $x$좌표를 넓이로 잘못 보았다.', DR)]
    pl = Plot(-1, max(a, 4) + 1.5, -b - 1, a + 1.2, 260, 230, (14, 10, 12, 10)); pl.cross(); pl.curve(lambda x: x, -1, a + 1.2, 'ds'); pl.dot(a, b, 'A', 10, -5).dot(b, a, 'A₁', -9, -4).dot(a, -b, 'A₂', 12, 6).dot(float(Bx), float(Bx), 'B', -8, -6).dot(float(Cx), 0, 'C', 8, 14).seg(b, a, a, -b).seg(a, b, float(Bx), float(Bx), 'c2').seg(a, b, float(Cx), 0, 'c2')
    st = [('무엇을 묻나', '점 B와 C가 각각 두 직선 위에서 움직일 때 $\\overline{AB}+\\overline{BC}+\\overline{CA}$가 가장 작아지는 자리를 찾고, 그 삼각형의 넓이를 구한다.'),
          ('꺾인 길을 곧게 펴기', '점 A를 직선 $y=x$에 대하여 대칭이동하면 $\\mathrm{A_1}(@b, @a)$, $x$축에 대하여 대칭이동하면 $\\mathrm{A_2}(@a, -@b)$이다. 대칭이동해도 거리는 그대로이므로 $\\overline{AB}=\\overline{A_1B}$, $\\overline{CA}=\\overline{CA_2}$이다. 둘레는 $\\overline{A_1B}+\\overline{BC}+\\overline{CA_2}$가 되고, 네 점이 한 직선 위에 있을 때 가장 작다.', fig(pl.out('대칭이동한 두 점을 이은 선분'))),
          ('최소일 때의 두 점', '두 점 $\\mathrm{A_1}(@b, @a)$, $\\mathrm{A_2}(@a, -@b)$를 지나는 직선의 기울기는 $\\dfrac{@a-(-@b)}{@b-@a}=@{sl}$이다. 이 직선이 $y=x$와 만나는 점이 B, $x$축과 만나는 점이 C이다. 풀면 $\\mathrm{B}\\left(@{Bs}, @{Bs}\\right)$, $\\mathrm{C}\\left(@{Cs}, 0\\right)$이다.'),
          ('둘레의 최솟값 확인', '$\\overline{A_1A_2}=\\sqrt{(@a-@b)^2+(@a+@b)^2}=@{sr}$이다. 두 점 B, C가 모두 선분 $\\mathrm{A_1A_2}$ 위에 있으므로 이 값이 실제로 나온다.'),
          ('넓이', '세 점 $\\mathrm{A}(@a, @b)$, B, C로 만든 삼각형의 넓이는 $\\dfrac12\\left|(@{Bs}-@a)(0-@b)-(@{Bs}-@b)(@{Cs}-@a)\\right|=@{ars}$이다. 그래서 $p=@p$, $q=@{q_}$이고 $p+q=@V$이다.')]
    return Q(locals(), q='좌표평면 위의 점 $\\mathrm{A}(@a, @b)$와 직선 $y=x$ 위의 점 $\\mathrm{B}$, $x$축 위의 점 $\\mathrm{C}$에 대하여 삼각형 $\\mathrm{ABC}$의 둘레의 길이가 최소일 때, 삼각형 $\\mathrm{ABC}$의 넓이는 $\\dfrac qp$이다. $p+q$의 값은? (단, $p$와 $q$는 서로소인 자연수이다.)', val=V, w=w, st=st, sol='점 A를 $y=x$와 $x$축에 대하여 대칭이동한 두 점을 이으면 B, C가 정해지고, 이때 넓이는 $@{ars}$이므로 $p+q=@V$이다.',
             hd='움직이는 점이 두 개라 거리의 식을 세우면 근호가 세 개 나온다. 대칭이동 두 번으로 세 변을 한 직선 위에 펴는 생각을 떠올려야 한다.', key='꺾인 길의 최솟값은 대칭이동으로 펴서 두 점 사이의 거리로 바꾼다.', app='움직이는 점이 놓인 직선마다 멈춰 있는 점을 한 번씩 대칭이동한다.')


@kill(1, '함수와 그래프', '함수', '합성해도 그대로인 함수의 개수', 4)
def idem(g):
    n = g.choice([5, 5, 6]); f = g.randrange(3); X = range(1, n + 1); k = g.randint(2, n - 2)
    if f == 2: n = 5; X = range(1, 6)
    if n == 6 and k == 1: raise Reject
    fs = _IDF(n); C = lambda a, b: f'{{}}_{{{a}}}\\mathrm{{C}}_{{{b}}}'
    if f == 0: L = [h for h in fs if len(set(h)) == k and h[0] == 2]; V = comb(n - 2, k - 1) * k**(n - k - 1); cond = ['(가) 집합 $X$의 모든 원소 $x$에 대하여 $f(f(x))=f(x)$이다.', f'(나) 함수 $f$의 치역의 원소의 개수는 ${k}$이다.', '(다) $f(1)=2$']
    elif f == 1: L = [h for h in fs if len(set(h)) == k and h[0] != 1]; V = comb(n - 1, k) * k**(n - k); cond = ['(가) 집합 $X$의 모든 원소 $x$에 대하여 $f(f(x))=f(x)$이다.', f'(나) 함수 $f$의 치역의 원소의 개수는 ${k}$이다.', '(다) $f(1)\\ne1$']
    else: L = [h for h in fs if h[0] == 2]; V = sum(comb(3, j - 1) * j**(4 - j) for j in range(1, 5)); cond = ['(가) 집합 $X$의 모든 원소 $x$에 대하여 $f(f(x))=f(x)$이다.', '(나) $f(1)=2$']
    must(len(L) == V)
    if not 6 <= V <= 900: raise Reject
    k1, n1, n2, nk, r1 = k - 1, n - 1, n - 2, n - k, n - k - 1; xs = ', '.join(map(str, X)); tot = comb(n, k) * k**(n - k); al = k**(n - k) if f < 2 else 1
    w = ([(tot, '조건 (다)를 쓰지 않고 치역의 원소가 $@k$개인 경우를 모두 세었다.', '조건 누락'), (al, '치역을 고르는 방법의 수를 곱하지 않았다.', '계산 누락'), (V * k, '함숫값이 이미 정해진 원소까지 한 번 더 세었다.', '중복 처리'), (comb(n, k), '치역만 고르고 나머지 원소의 함숫값을 정하지 않았다.', '계산 누락')] if f < 2 else
         [(len(fs), '조건 (나)를 쓰지 않고 모두 세었다.', '조건 누락'), (V - 1, '치역이 $\\{2\\}$ 하나뿐인 상수함수를 빠뜨렸다.', CA), (5**4, '조건 (가)를 쓰지 않고 $f(1)=2$만 지켜 세었다.', '조건 누락'), (V - 12, '치역의 원소가 $2$개인 경우를 빠뜨렸다.', CA)])
    base = [('조건 (가)의 뜻 읽기', '$f(x)=t$라 하면 $f(t)=t$이다. 곧 치역에 든 원소 $t$는 모두 자기 자신으로 간다. 거꾸로 자기 자신으로 가는 원소는 당연히 치역에 든다. 그래서 치역 $A$를 정하면 $A$의 원소는 움직이지 않고, $A$에 들지 않은 원소는 $A$의 원소 가운데 아무 곳으로나 가면 된다.'),
            ('작은 예로 확인', '치역이 $\\{2, 3\\}$이면 $f(2)=2$, $f(3)=3$은 정해지고 나머지 원소는 $2$나 $3$으로 간다. 이렇게 만든 함수는 두 번 합성해도 그대로이다.')]
    if f == 0: st = base + [('조건 (다) 쓰기', '$f(1)=2$이므로 $2$는 치역에 들고 $1$은 치역에 들지 않는다. $1$이 치역에 들면 $f(1)=1$이어야 하기 때문이다.'), ('치역 고르기', '$2$를 넣고 $1$을 뺀 나머지 $@{n2}$개에서 $@{k1}$개를 더 고르면 되므로 $@{C1}=@{c1}$가지이다.'), ('나머지 원소 보내기', '치역에 들지 않은 원소는 $@n-@k=@{nk}$개이고 그 가운데 $1$은 $2$로 이미 정해졌다. 남은 $@{r1}$개가 각각 $@k$곳으로 갈 수 있으므로 $@k^{@{r1}}=@{pw}$가지이다.'), ('답', '$@{c1}\\times@{pw}=@V$이다.')]; C1, c1, pw = C(n - 2, k - 1), comb(n - 2, k - 1), k**(n - k - 1)
    elif f == 1: st = base + [('조건 (다) 쓰기', '$f(1)\\ne1$이면 $1$은 치역에 들지 않는다. 치역의 원소는 자기 자신으로 가야 하기 때문이다.'), ('치역 고르기', '$1$을 뺀 $@{n1}$개에서 $@k$개를 고르므로 $@{C1}=@{c1}$가지이다.'), ('나머지 원소 보내기', '치역에 들지 않은 원소는 $1$을 포함해 $@{nk}$개이고, 각각 $@k$곳으로 갈 수 있으므로 $@k^{@{nk}}=@{pw}$가지이다.'), ('답', '$@{c1}\\times@{pw}=@V$이다.')]; C1, c1, pw = C(n - 1, k), comb(n - 1, k), k**(n - k)
    else: st = base + [('조건 (나) 쓰기', '$f(1)=2$이므로 $2$는 치역에 들고 $1$은 들지 않는다. 치역은 $2$에 $3$, $4$, $5$ 가운데 몇 개를 더한 집합이다.'), ('치역의 크기로 나누기', '치역의 원소가 $j$개이면 치역을 고르는 방법은 $3$개에서 $j-1$개를 고르는 수이고, $1$과 치역을 뺀 $4-j$개의 원소가 각각 $j$곳으로 간다.' + cases([f'${j}$개: ${C(3, j - 1)}\\times{j}^{{{4 - j}}}={comb(3, j - 1) * j**(4 - j)}$' for j in range(1, 5)])), ('답', '모두 더하면 $@V$이다.')]
    return Q(locals(), v=f, q='집합 $X=\\{@{xs}\\}$에 대하여 다음 조건을 만족시키는 함수 $f:X\\to X$의 개수는?', box=cond, val=V, w=w, st=st, sol='$f(f(x))=f(x)$이면 치역의 원소는 모두 자기 자신으로 간다. 치역을 고르고 나머지 원소를 치역으로 보내는 수를 곱하면 $@V$이다.',
             hd='조건 (가)를 식으로만 두면 무엇을 세어야 할지 보이지 않는다. “치역의 원소는 움직이지 않는다”는 말로 바꾸는 한 걸음이 문제의 전부이다.', key='$f\\circ f=f$이면 치역의 원소 $t$는 $f(t)=t$이다.', app='합성함수 조건은 작은 집합에서 화살표를 직접 그려 뜻을 우리말로 바꾼다.')


_IC = {}
def _IDF(n):
    if n not in _IC: _IC[n] = [h for h in product(range(1, n + 1), repeat=n) if all(h[h[i] - 1] == h[i] for i in range(n))]
    return _IC[n]


@kill(1, '함수와 그래프', '무리함수', '무리함수와 역함수의 교점', 4)
def sqrtinv(g):
    import math
    k = g.choice([3, 4, 5, 6, 7, 8]); b = g.randint(-3, 5); lo = Fr(-4 * k * b - k * k, 4); As = [a for a in range(-k * b - 40, -k * b + 3) if lo < a <= -k * b]
    chk = []
    for a in range(-k * b - 30, -k * b + 4):  # 처음 식 (x-b)²=kx+a, x≥b 로 직접 센다
        D = (2 * b + k)**2 - 4 * (b * b - a)
        if D > 0 and (2 * b + k - math.sqrt(D)) / 2 >= b - 1e-12: chk.append(a)
    must(chk == As); V = sum(As); M_, m_ = As[-1], As[0]; f = g.randrange(2); kb = -k * b; los = F(lo); kk = k * k; n = len(As)
    if f == 0: ask, val = '모든 정수 $a$의 값의 합은?', V
    else: ask, val = '정수 $a$의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $M+m$의 값은?', M_ + m_
    if val == 0 or b == 0: raise Reject
    eq = lo.denominator == 1; al = [a for a in range(m_ - (1 if eq else 0), M_ + 1)]
    if f == 0: w = [(sum(al) if eq else V + m_ - 1, '접하는 경우($a=@{los}$)까지 넣었다. 접하면 만나는 점이 하나이다.' if eq else '$a>@{los}$를 만족시키지 않는 정수 $@{m1}$까지 넣었다.', '경계 확인'), (V - M_, '$t=0$이 한 근인 경우($a=@{kb}$)를 빼 버렸다. $t=0$도 근호 안의 값으로 쓸 수 있다.', '경계 확인'), (n, '정수 $a$의 합이 아니라 개수를 답했다.', DR), (M_ + m_, '가장 큰 값과 가장 작은 값만 더했다.', DR)]
    else: w = [(M_ + m_ - (1 if eq else 2) if eq else M_ + m_ - 1, '접하는 경우($a=@{los}$)까지 넣었다. 접하면 만나는 점이 하나이다.' if eq else '$a>@{los}$를 만족시키지 않는 정수 $@{m1}$을 최솟값으로 보았다.', '경계 확인'), (M_ + m_ - 1 if eq else M_ + m_ - 2, '$t=0$이 한 근인 경우를 빼고 최댓값을 $@{M1}$로 보았다.' if eq else '$t=0$이 한 근인 경우를 빼고, 경계도 하나 더 넓혔다.', '경계 확인'), (V, '최댓값과 최솟값이 아니라 정수 $a$를 모두 더했다.', DR), (M_ - m_, '합이 아니라 차를 구했다.', DR)]
    m1, M1 = m_ - 1, M_ - 1; bs = co(b, ''); bneg = f'x{co(-b, "")}'
    pl = Plot(b - 1.5, b + k + 1.5, b - 1.5, b + k + 1.5, 230, 210, (14, 10, 14, 10)); aa = As[len(As) // 2] if len(As) > 2 else As[-1]; pl.curve(lambda x: x, b - 1.5, b + k + 1.5, 'ds'); pl.curve(lambda x: math.sqrt(max(k * x + aa, 0)) + b if k * x + aa >= 0 else -99, -aa / k, b + k + 1.5, n=200); pl.b += [line(14, pl.Y(b - 1.5), 220, pl.Y(b - 1.5))]
    st = [('교점을 $y=x$ 위로 옮기기', '$k$가 양수인 무리함수 $f(x)=\\sqrt{@{k}x+a}@{bs}$는 $x$가 커지면 함숫값도 커진다. 커지기만 하는 함수와 그 역함수의 그래프는 직선 $y=x$ 위에서만 만난다. 그래서 방정식 $f(x)=x$가 서로 다른 두 실근을 가지면 된다.', fig(pl.out('무리함수의 그래프와 직선 y=x'))),
          ('근호를 한 글자로', '$\\sqrt{@{k}x+a}=@{bneg}$에서 $t=@{bneg}$로 놓으면 $x=t@{bs}$이고 $t\\ge0$이다. 양변을 제곱하면 $t^2=@{k}(t@{bs})+a$, 곧 $t^2-@{k}t-(a@+{mkb})=0$이다.'),
          ('$t$의 조건', '$x$가 두 개이려면 $t$도 두 개여야 한다. 그냥 두 실근이면 되는 것이 아니라 $0$ 이상인 서로 다른 두 실근이어야 한다. 두 근의 합은 $@k$로 양수이므로 확인할 것은 두 가지이다.' + cases([f'판별식: ${kk}+4(a{co(-kb, "")})>0$에서 $a>{los}$', f'두 근의 곱: $-(a{co(-kb, "")})\\ge0$에서 $a\\le {kb}$ (곱이 $0$이면 한 근이 $t=0$인데, 이것도 쓸 수 있다)'])),
          ('답', '$@{los}<a\\le@{kb}$인 정수는 $@{m_}$부터 $@{M_}$까지 $@n$개이다. ' + ('모두 더하면 $@V$이다.' if f == 0 else '$M=@{M_}$, $m=@{m_}$이므로 $M+m=@{val}$이다.'))]; mkb = -kb
    return Q(locals(), v=f, q='함수 $f(x)=\\sqrt{@{k}x+a}@{bs}$의 그래프와 그 역함수의 그래프가 서로 다른 두 점에서 만나도록 하는 ' + ask, val=val, w=w, st=st, sol='$f(x)=x$에서 $t=@{bneg}\\ge0$으로 놓으면 $t$에 대한 이차방정식이 $0$ 이상인 서로 다른 두 실근을 가져야 하므로 $@{los}<a\\le@{kb}$이다. 답은 $@{val}$이다.',
             hd='양변을 제곱하는 순간 $t\\ge0$이라는 조건이 사라진다. 판별식만 쓰면 가짜 근이 섞여 $a$의 위쪽 한계를 찾지 못한다.', key='근호를 $t$로 놓으면 “$0$ 이상인 서로 다른 두 실근” 문제로 바뀐다.', app='제곱하기 전에 근호 밖의 식이 $0$ 이상이라는 조건을 옆에 적어 둔다.')
