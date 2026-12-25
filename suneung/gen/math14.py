"""확률과 통계 새 유형 2 — 중복순열·이항정리의 활용, 도형과 도로망의 확률, 여러 단계 조건부확률, 분포와 추정"""
import math
from itertools import product, permutations, combinations
from collections import Counter
from mathlib import *
from core import J
from math9 import A1, A2, A3, PM, HC, PB, CP, DS, NM, ES, G2, G3, DP, CN, DR, CF, CA, MS, SG, ZE, Hr, cC, cH, Pr, Z, ZT, zval, zpool, pq, PQ, d4, dg, seq_, EV
OM, CT_ = '계산 실수', '세기 실수'
C_ = math.comb


# ── 경우의 수 ─────────────────────────────────────────
@tpl(G2, A1, PM, 3, '신호를 만드는 방법의 수', sa=True, w=1.1)
def signal(g):
    f = g.randrange(3); it = g.choice([('깃발', '들어 올려'), ('전등', '켜서')])
    if f == 0:
        n, k = g.choice([(2, 4), (2, 5), (2, 6), (3, 3), (3, 4), (3, 5), (4, 3), (4, 4), (5, 3)]); V = sum(n**i for i in range(1, k + 1)); s = '+'.join(f'{n}^{i}' if i > 1 else str(n) for i in range(1, k + 1)); a, b = it
        return O(locals(), v=0, q=r'서로 다른 $@n$개의 @a이 있다. 한 번에 한 개씩 @b 신호를 만들 때, @a을 $1$번 이상 $@k$번 이하로 사용하여 만들 수 있는 서로 다른 신호의 개수는? (단, 같은 @a을 여러 번 사용할 수 있다.)'.replace('@a', a).replace('@b', b), val=V, lo=1, w=[(n**k, '꼭 $@k$번 사용한 경우만 셌다.', CA), (V + 1, '한 번도 사용하지 않은 경우를 넣었다.', CN), (n * k, '사용한 횟수를 곱했다.', CF), (sum(k**i for i in range(1, n + 1)), '밑과 지수를 바꾸어 셌다.', CF)], sol=r'$i$번 사용하여 만들 수 있는 신호의 개수는 서로 다른 $@n$개에서 $i$개를 택하는 중복순열의 수 $@n^i$이다. 따라서 $@s=@V$이다.', key='사용한 횟수에 따라 나누고 중복순열의 수를 더한다.', app='같은 것을 여러 번 쓸 수 있고 순서가 다르면 다른 신호이다.')
    if f == 1:
        n = g.choice([2, 2, 3, 4]); N = g.choice([30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300]); S_ = 0; k = 0
        while S_ < N: k += 1; S_ += n**k
        P0 = S_ - n**k; V = k; j = next(i for i in range(1, 20) if n**i >= N); a, b = it
        return O(locals(), v=1, lv=4, q=r'서로 다른 $@n$개의 @a이 있다. 한 번에 한 개씩 @b 신호를 만들 때, @a을 $1$번 이상 $k$번 이하로 사용하여 서로 다른 신호를 $@N$개 이상 만들 수 있도록 하는 자연수 $k$의 최솟값은? (단, 같은 @a을 여러 번 사용할 수 있다.)'.replace('@a', a).replace('@b', b), val=V, lo=1, w=[(j if j != V else V + 1, '꼭 $k$번 사용한 경우만 셌다.' if j != V else FILL, CA), (V - 1, '$@N$개에 이르기 직전의 횟수를 답했다.', DR), (math.ceil(Fr(N, n)), '사용한 횟수를 곱해 계산했다.', CF)], sol=r'$k$번 이하로 사용하여 만들 수 있는 신호의 개수는 $@n+@n^2+\cdots+@n^k$이다. $k=@j$이면 $@{P0}$개, $k=@V$이면 $@{S_}$개이므로 $k$의 최솟값은 $@V$이다.'.replace('@j', str(V - 1)) if V > 2 else r'$k=1$이면 $@n$개, $k=2$이면 $@{S_}$개이므로 $k$의 최솟값은 $2$이다.', key='중복순열의 수를 차례로 더해 처음으로 넘는 때를 찾는다.', app='$1$번부터 더하는 것을 잊지 않는다.')
    n = g.randint(4, 9); k = g.randint(1, 2); V = 2**n - 1 - (n if k == 2 else 0); u = '적어도 한 개' if k == 1 else '두 개 이상'
    return O(locals(), v=2, lv=2 + (k == 2), q=r'일렬로 놓인 $@n$개의 전구를 동시에 켜거나 꺼서 신호를 만든다. @u의 전구를 켜서 만들 수 있는 서로 다른 신호의 개수는?', val=V, lo=1, w=[(2**n, '모두 끈 경우를 빼지 않았다.', CN), (n * n, '전구의 개수를 제곱했다.', CF), (2**n - 1 - (0 if k == 2 else n), '전구를 한 개만 켠 경우를 빼지 않았다.' if k == 2 else '전구를 한 개만 켠 경우까지 뺐다.', CN), (2 * n - 1, '전구마다의 경우를 더했다.', CF)], sol=r'전구마다 켜거나 끄는 $2$가지가 있으므로 모든 경우는 $2^@n=@A$(가지)이다. 모두 끈 $1$가지'.replace('@A', str(2**n)) + (r'와 한 개만 켠 $@n$가지' if k == 2 else '') + r'를 빼면 $@V$이다.', key='전구마다 두 가지 상태가 있다.', app='조건에 맞지 않는 경우를 전체에서 뺀다.')


@tpl(G2, A1, PM, 3, '사람마다 하나씩 고르기', sa=True, w=1.2)
def onechoice(g):
    f = g.randrange(4); n = g.choice([3, 4, 5, 6]); m = g.choice([3, 4, 5]); wh, vb = g.choice([('동아리', '한 곳씩 가입할'), ('체험 활동', '한 가지씩 신청할'), ('버스 노선', '한 가지씩 골라 탈')]); wo, wn, wl = J(wh, '을/를'), J(wh, '은/는'), J(wh, '이/가'); hd = r'학생 $@n$명이 서로 다른 @m개의 @{wh} 중에서 각자 @{vb} 때, '.replace('@m개', '$@m$개')
    if f == 0:
        k = g.randint(1, n - 2); V = C_(n, k) * (m - 1)**(n - k); A = 'A'
        return O(locals(), v=0, q=hd + r'정해진 한 @{wo} 정확히 $@k$명이 고르는 경우의 수는?', val=V, lo=1, w=[(C_(n, k) * m**(n - k), '나머지 학생도 그 @{wo} 고를 수 있다고 보았다.', CN), ((m - 1)**(n - k), '그 @{wo} 고르는 학생을 정하지 않았다.', MS), (C_(n, k), '나머지 학생이 고르는 경우를 빠뜨렸다.', MS), (m**n, '조건을 쓰지 않았다.', CN)], sol=r'그 @{wo} 고르는 $@k$명을 정하는 경우는 $@c=@d$(가지)이다. 나머지 $@e$명은 다른 $@h$개 중에서 고르므로 $@h^@e=@i$(가지)이다. 따라서 $@d\times@i=@V$이다.'.replace('@c', cC(n, k)).replace('@d', str(C_(n, k))).replace('@e', str(n - k)).replace('@h', str(m - 1)).replace('@i', str((m - 1)**(n - k))), key='고르는 사람을 먼저 정하고 나머지는 중복순열로 센다.', app='나머지 사람에게 남은 선택지가 하나 줄어든다.')
    if f == 1:
        m = 3; V = 3**n - 3 * 2**n + 3; must(V == sum(1 for t in product(range(3), repeat=n) if len(set(t)) == 3)); hd = hd.replace('@m', '3')
        return O(locals(), v=1, lv=4, q=hd + r'@{wh}마다 고르는 학생이 적어도 한 명 있는 경우의 수는?', val=V, lo=1, w=[(3**n, '조건을 쓰지 않았다.', CN), (3**n - 3 * 2**n, '두 번 뺀 경우를 다시 더하지 않았다.', DP), (V * 2 if n == 3 else 6 * 3**(n - 3), '한 명씩 먼저 정한 뒤 나머지를 아무렇게나 골랐다.' if n > 3 else FILL, DP), (3**n - 3, '모두 같은 것을 고른 경우만 뺐다.', CA)], sol=r'모든 경우는 $3^@n=@A$(가지)이다. 두 개 이하만 골라진 경우를 뺀다. 정해진 두 개 중에서만 고르는 경우가 $2^@n$가지씩 $3$쌍이고, 이때 모두 한 가지만 고른 $3$가지는 두 번씩 들어 있다. 따라서 $@A-3\times2^@n+3=@V$이다.'.replace('@A', str(3**n)), key='골라지지 않은 것이 있는 경우를 전체에서 뺀다.', app='두 번 뺀 경우는 한 번 다시 더한다.')
    if f == 2:
        k = g.randrange(2); V = m**(n - 1) if k == 0 else m * (m - 1) * m**(n - 2); same = '같은' if k == 0 else '서로 다른'
        return O(locals(), v=2, lv=2 + k, q=r'$\mathrm{A, B}$를 포함한 ' + hd + r'$\mathrm A$와 $\mathrm B$가 @{same} @{wo} 고르는 경우의 수는?', val=V, lo=1, w=[(m**n, '조건을 쓰지 않았다.', CN), (m**n - V, '$\\mathrm A$와 $\\mathrm B$가 서로 다른 것을 고르는 경우를 셌다.' if k == 0 else '$\\mathrm A$와 $\\mathrm B$가 같은 것을 고르는 경우를 셌다.', DR), (m**(n - 2), '$\\mathrm A$와 $\\mathrm B$가 고르는 경우를 곱하지 않았다.', MS), (m * (m - 1), '나머지 학생이 고르는 경우를 빠뜨렸다.', MS)], sol=(r'$\mathrm A$가 고르는 경우는 $@m$가지이고 $\mathrm B$는 같은 것을 골라야 하므로 $1$가지이다.' if k == 0 else r'$\mathrm A$가 고르는 경우는 $@m$가지, $\mathrm B$는 나머지 중에서 고르므로 $@h$가지이다.'.replace('@h', str(m - 1))) + r' 나머지 $@e$명은 각각 $@m$가지이므로 $@z=@V$이다.'.replace('@e', str(n - 2)).replace('@z', (f'{m}\\times{m}^{{{n - 2}}}' if k == 0 else f'{m}\\times{m - 1}\\times{m}^{{{n - 2}}}')), key='조건이 있는 두 사람부터 정한다.', app='나머지 사람은 서로 관계없이 고른다.')
    a, b = g.choice([(4, 3), (5, 3), (4, 4), (5, 2), (6, 2), (3, 5)]); lim = 1; V = b**a - b * C_(a, a) - b * C_(a, a - 1) * (b - 1); must(V == sum(1 for t in product(range(b), repeat=a) if max(Counter(t).values()) <= a - 2)); n, m = a, b; j = a - 2; z1, z2 = b, b * a * (b - 1)
    if V <= 0: raise Reject
    return O(locals(), v=3, lv=4, q=hd + r'어느 @{wh}도 $@h$명 이상이 고르지 않는 경우의 수는?'.replace('@h', str(j + 1)), val=V, lo=1, w=[(b**a - z1, '모두 같은 것을 고른 경우만 뺐다.', CA), (b**a, '조건을 쓰지 않았다.', CN), (b**a - z1 - b * a, '혼자 다른 것을 고른 학생의 선택을 곱하지 않았다.', MS), (z1 + z2, '조건에 맞지 않는 경우의 수를 답했다.', DR)], sol=r'모든 경우는 $@b^@a=@A$(가지)이다. $@a$명이 모두 같은 것을 고르는 경우는 $@{z1}$가지, $@h$명이 같은 것을 고르고 한 명만 다른 것을 고르는 경우는 $@b\times@a\times@c=@{z2}$(가지)이다. 따라서 $@A-@{z1}-@{z2}=@V$이다.'.replace('@A', str(b**a)).replace('@h', str(a - 1)).replace('@c', str(b - 1)), key='조건에 맞지 않는 경우가 적으면 전체에서 뺀다.', app='혼자 다른 것을 고르는 학생이 누구인지도 정한다.')


@tpl(G2, A1, PM, 3, '계단을 오르는 방법', sa=True, w=1.0)
def stairs(g):
    f = g.randrange(3); n = g.randint(6, 10); W = lambda n, S_: (lambda d: [d.append(sum(d[i - s] for s in S_ if i >= s)) for i in range(1, n + 1)] and d)([1])[n]
    if f == 0:
        V = W(n, (1, 2)); L = [(n - 2 * k, k, C_(n - k, k)) for k in range(n // 2 + 1)]; must(sum(x[2] for x in L) == V); s = '+'.join(str(x[2]) for x in L); h = n // 2
        return O(locals(), v=0, lv=4, q=r'$@n$개의 계단을 한 걸음에 한 칸 또는 두 칸씩 올라 끝까지 오르는 방법의 수는?', val=V, lo=1, w=[(V - 1, '한 칸씩만 오르는 경우를 빠뜨렸다.', CA), (h + 1, '두 칸씩 오르는 횟수만 셌다.', DP), (2**(n - 1), '세 칸 이상 오르는 경우까지 셌다.', CN), (W(n - 1, (1, 2)), '계단의 수를 하나 적게 셌다.', CT_)], sol=r'두 칸씩 오르는 걸음이 $k$번이면 한 칸씩 오르는 걸음은 $@n-2k$번이고, 이를 나열하는 방법은 ${}_{@n-k}\mathrm{C}_k$가지이다. $k=0,1,\cdots,@h$에 대하여 더하면 $@s=@V$이다.', key='두 칸씩 오르는 횟수에 따라 나누어 같은 것이 있는 순열로 센다.', app='앞의 두 경우의 수를 더해 가는 규칙으로 확인할 수 있다.')
    if f == 1:
        a, b = g.choice([(3, 2), (4, 2), (3, 3), (5, 2), (2, 3), (4, 3), (2, 4)]); n = a + 2 * b; V = C_(a + b, b)
        return O(locals(), v=1, lv=2, q=r'$@n$개의 계단을 한 걸음에 한 칸 또는 두 칸씩 올라 끝까지 오르려고 한다. 모두 $@N$걸음에 오르는 방법의 수는?'.replace('@N', str(a + b)), val=V, lo=1, w=[(math.factorial(a + b) // math.factorial(b), '한 칸씩 오르는 걸음끼리 구별했다.', DP), (a * b, '두 걸음의 횟수를 곱했다.', CF), (W(n, (1, 2)), '걸음의 수의 조건을 쓰지 않았다.', CN), (C_(n, b), '계단의 수에서 두 칸 오르는 곳을 골랐다.', CF)], sol=r'한 칸씩 $x$걸음, 두 칸씩 $y$걸음이라 하면 $x+y=@N,\; x+2y=@n$에서 $x=@a,\; y=@b$이다. 이를 나열하는 방법의 수는 $\dfrac{@N!}{@a!\,@b!}=@V$이다.'.replace('@N', str(a + b)), key='걸음의 수에서 두 가지 걸음의 횟수를 먼저 구한다.', app='같은 것이 있는 순열의 수를 쓴다.')
    k = g.randint(3, n - 2); 
    V = W(k, (1, 2)) * W(n - k, (1, 2)); T_ = W(n, (1, 2)); p1, p2 = W(k, (1, 2)), W(n - k, (1, 2)); no = g.randrange(2); V = T_ - V if no else V
    return O(locals(), v=2, lv=4, q=r'$@n$개의 계단을 한 걸음에 한 칸 또는 두 칸씩 올라 끝까지 오를 때, 아래에서 $@k$번째 계단을 ' + ('밟지 않고' if no else '밟고') + ' 오르는 방법의 수는?', val=V, lo=1, w=[(T_, '조건을 쓰지 않았다.', CN), (T_ - V, '그 계단을 밟는 경우의 수를 구했다.' if no else '그 계단을 밟지 않는 경우의 수를 구했다.', DR), (p1 + p2, '두 구간의 방법의 수를 더했다.', CF)], sol=(r'$@k$번째 계단까지 오르는 방법은 $@{p1}$가지, 거기서 끝까지 $@M$개의 계단을 오르는 방법은 $@{p2}$가지이므로 그 계단을 밟는 방법은 $@{p1}\times@{p2}=@Q$(가지)이다.' + (r' 모든 방법 $@{T_}$가지에서 빼면 $@V$이다.' if no else '')).replace('@M', str(n - k)).replace('@Q', str(p1 * p2)), key='밟는 계단을 기준으로 두 구간으로 나눈다.', app='계단이 $1,2,3,4,\\cdots$개일 때 방법의 수는 $1,2,3,5,\\cdots$이다.')


@tpl(G3, A1, HC, 4, '공을 상자에 나누어 담기', sa=True, w=1.1)
def boxball(g):
    f = g.randrange(4); m = g.choice([3, 4]); n = g.randint(6, 11); it, bx = g.choice([('공', '상자'), ('구슬', '주머니'), ('사탕', '접시')]); bo, bi = J(bx, '을/를'), J(bx, '이/가'); hd = r'같은 종류의 @{it} $@n$개를 서로 다른 @{bx} $@m$개에 남김없이 나누어 담을 때, '; br = lambda ok: sum(1 for t in product(range(n + 1), repeat=m) if sum(t) == n and ok(t))
    if f == 0:
        k = g.randint(2, 3); r = n - k * m
        if r < 1: raise Reject
        V = Hr(m, r); must(V == br(lambda t: min(t) >= k))
        return O(locals(), v=0, lv=3, q=hd + r'@{bx}마다 $@k$개 이상 담는 방법의 수는?', val=V, lo=1, w=[(Hr(m, n), '조건을 쓰지 않았다.', CN), (Hr(m, n - m), '한 개 이상 담는 방법의 수를 구했다.', CN), (Hr(r, m), '중복조합의 두 수를 바꾸어 썼다.', CF)], sol=r'먼저 @{bx}마다 $@k$개씩 담으면 $@r$개가 남는다. 남은 것을 $@m$개의 @{bx}에 나누어 담는 방법의 수는 $@h=@c=@V$이다.'.replace('@h', cH(m, r)).replace('@c', cC(m + r - 1, r)), key='최소로 담아야 할 개수를 먼저 담는다.', app='남은 개수에 대하여 중복조합의 수를 구한다.')
    if f == 1:
        k = g.randint(3, 6); V = br(lambda t: max(t) <= k)
        if V in (0, Hr(m, n)) or 2 * (k + 1) <= n: raise Reject
        b_ = m * Hr(m, n - k - 1)
        return O(locals(), v=1, q=hd + r'어느 @{bx}에도 $@N$개 이상 담지 않는 방법의 수는? (단, 빈 @{bi} 있을 수 있다.)'.replace('@N', str(k + 1)), val=V, lo=1, w=[(Hr(m, n), '조건을 쓰지 않았다.', CN), (b_, '조건에 맞지 않는 방법의 수를 답했다.', DR), (Hr(m, n) - Hr(m, n - k - 1), '많이 담긴 @{bo} 고르는 경우를 곱하지 않았다.', MS), (Hr(m, n) - m * Hr(m, n - k), '빼야 할 개수를 하나 잘못 셌다.', CT_)], sol=r'모든 방법은 $@h=@A$(가지)이다. 어느 한 @{bx}에 $@N$개 이상 담으면 남은 $@R$개를 나누어 담는 방법이 $@i=@B$(가지)이고, 두 @{bx}에 함께 $@N$개 이상 담을 수는 없다. 따라서 $@A-@m\times@B=@V$이다.'.replace('@h', cH(m, n)).replace('@A', str(Hr(m, n))).replace('@N', str(k + 1)).replace('@R', str(n - k - 1)).replace('@i', cH(m, n - k - 1)).replace('@B', str(Hr(m, n - k - 1))), key='조건에 맞지 않는 경우를 전체에서 뺀다.', app='두 곳이 함께 넘칠 수 있는지 확인한다.')
    if f == 2:
        V = m * Hr(m - 1, n - (m - 1)); must(V == br(lambda t: t.count(0) == 1))
        return O(locals(), v=2, q=hd + r'빈 @{bi} 꼭 한 개가 되는 방법의 수는?', val=V, lo=1, w=[(V // m, '비어 있을 @{bo} 고르지 않았다.', MS), (m * Hr(m - 1, n), '다른 @{bx}도 비는 경우를 넣었다.', CN), (Hr(m, n) - Hr(m, n - m), '빈 @{bi} 한 개 이상인 방법의 수를 구했다.', CN), (Hr(m, n - m), '빈 @{bi} 없는 방법의 수를 구했다.', DR)], sol=r'비어 있을 @{bo} 고르는 경우는 $@m$가지이다. 나머지 $@p$개에는 한 개 이상씩 담으므로 $@h=@B$(가지)이다. 따라서 $@m\times@B=@V$이다.'.replace('@p', str(m - 1)).replace('@h', cH(m - 1, n - m + 1)).replace('@B', str(V // m)), key='비어 있을 곳을 먼저 정한다.', app='나머지에는 한 개씩 미리 담아 둔다.')
    m = 3; V = sum(1 for a in range(n + 1) for b in range(a + 1, n + 1) if n - a - b >= 0); must(V == br(lambda t: t[0] < t[1])); eq = n // 2 + 1; A = Hr(3, n)
    return O(locals(), v=3, q=hd.replace(r'서로 다른 @{bx} $@m$개', r'세 @{bx} $\mathrm{A, B, C}$') + r'$\mathrm A$에 담은 개수가 $\mathrm B$에 담은 개수보다 적은 방법의 수는? (단, 빈 @{bi} 있을 수 있다.)', val=V, lo=1, w=[(A, '조건을 쓰지 않았다.', CN), (V + eq, '두 개수가 같은 경우를 넣었다.', CN), (Fr(A, 2), '두 개수가 같은 경우를 빼지 않고 반으로 나누었다.', CA), (eq, '두 개수가 같은 방법의 수를 구했다.', DR)], sol=r'모든 방법은 $@h=@A$(가지)이다. $\mathrm A$와 $\mathrm B$에 담은 개수가 같은 방법은 $0$개씩부터 $@k$개씩까지 $@{eq}$가지이다. 나머지는 적은 경우와 많은 경우가 같은 수이므로 $\dfrac{@A-@{eq}}2=@V$이다.'.replace('@h', cH(3, n)).replace('@k', str(n // 2)), key='두 문자를 바꾸어도 같은 수가 되는 대칭을 쓴다.', app='같은 경우를 먼저 빼고 반으로 나눈다.')


@tpl(G3, A1, HC, 4, '이항정리로 나머지와 요일 구하기', sa=True, w=1.0)
def binday(g):
    f = g.randrange(3); D = '일월화수목금토'
    if f == 0:
        n = g.randint(5, 30); b = g.choice([8, 6, 15, 13, 9]); r = pow(b, n, 7); s = g.randrange(7); V = D[(s + r) % 7] + '요일'; e = {8: 1, 6: -1, 15: 1, 13: -1, 9: 2}[b]; t = 7 * {8: 1, 6: 1, 15: 2, 13: 2, 9: 1}[b]
        if b == 9 and n > 9: raise Reject
        S0 = D[s]; ex = f'{t}{e:+d}'; rs = f'({e})^{{{n}}}' if e < 0 else ('1' if e == 1 else f'2^{{{n}}}'); tail = '이 $1$' if e == 1 else f'은 ${rs}={e**n}$' ; ws = [(D[(s + k) % 7] + '요일', w, CF) for k, w in [(0, '나머지를 $0$으로 보았다.'), (-r, '날짜를 거꾸로 셌다.'), (1, '나머지를 $1$로 보았다.'), (6, '나머지를 $6$으로 보았다.'), (n % 7, '지수를 $7$로 나눈 나머지를 썼다.'), (b % 7, '밑을 $7$로 나눈 나머지를 썼다.')] if (s + k) % 7 != (s + r) % 7]; seen = set(); ws = [w for w in ws if not (w[0] in seen or seen.add(w[0]))][:4]
        return O(locals(), v=0, lv=3, q=r'오늘이 @{S0}요일일 때, 오늘부터 $@b^{@n}$일째 되는 날의 요일은? (단, 오늘부터 $1$일째 되는 날은 내일이다.)', val=V, w=ws, sol=r'$@b^{@n}=(@{ex})^{@n}$을 이항정리로 전개하면 마지막 항을 뺀 모든 항이 $7$의 배수이다. 남는 항' + tail + r'이므로 $@b^{@n}$을 $7$로 나눈 나머지는 $@r$이다. 오늘부터 $@r$일이 지난 요일과 같으므로 @V이다.', key='밑을 $7$의 배수와 작은 수의 합으로 나타낸다.', app='이항정리로 전개하면 $7$의 배수가 아닌 항만 남는다.')
    if f == 1:
        n = g.randint(8, 40); b = g.choice([11, 11, 21, 31]); t = b - 1; N = pow(b, n, 1000); V = N // 100; c1, c2 = n * t, C_(n, 2) * t * t; must((1 + c1 + c2) % 1000 == N)
        return O(locals(), v=1, q=r'$@b^{@n}$의 백의 자리의 숫자는?', val=V, lo=0, hi=9, w=[(N // 10 % 10, '십의 자리의 숫자를 답했다.', DR), ((1 + c2) // 100 % 10, '둘째 항을 더하지 않았다.', MS), ((1 + c1) // 100 % 10, '셋째 항을 더하지 않았다.', MS), ((1 + c1 + n * (n - 1) * t * t) // 100 % 10, '이항계수를 구할 때 $2$로 나누지 않았다.', OM)], sol=r'$@b^{@n}=(1+@t)^{@n}=1+@n\times@t+@c\times@t^2+\cdots$이다. 넷째 항부터는 $1000$의 배수이므로 $1+@{c1}+@{c2}=@S$의 끝 세 자리만 보면 된다. 백의 자리의 숫자는 $@V$이다.'.replace('@c', cC(n, 2)).replace('@S', str(1 + c1 + c2)), key='$(1+@t)^{@n}$의 전개식에서 앞의 세 항만 남긴다.', app='$@t^3$은 $1000$의 배수이므로 넷째 항부터는 끝 세 자리에 영향을 주지 않는다.')
    n = g.randint(4, 9); M_ = 2**n; k = g.randrange(3); q_, V, w_, s_ = [(r'${}_n\mathrm{C}_1+{}_n\mathrm{C}_2+\cdots+{}_n\mathrm{C}_n=@A$을 만족시키는 자연수 $n$의 값은?', n, n + 1, r'이항계수의 합은 $2^n$이고 주어진 식은 여기에서 ${}_n\mathrm{C}_0=1$을 뺀 값이다. $2^n-1=@A$에서 $2^n=@M$이므로 $n=@n$이다.'), (r'$@L<{}_n\mathrm{C}_1+{}_n\mathrm{C}_2+\cdots+{}_n\mathrm{C}_n<@U$을 만족시키는 자연수 $n$의 값은?', n, n - 1, r'주어진 식의 가운데 값은 $2^n-1$이다. $2^{@p}-1=@P,\; 2^@n-1=@A,\; 2^{@s}-1=@S$이므로 $n=@n$이다.'), (r'집합 $\{x\mid x\text{는 }@{nn}\text{ 이하의 자연수}\}$의 부분집합 중에서 원소의 개수가 홀수인 것의 개수는?', 2**n, 2**(n + 1), r'원소의 개수가 $k$인 부분집합은 ${}_{@{nn}}\mathrm{C}_k$개이다. ${}_{@{nn}}\mathrm{C}_1+{}_{@{nn}}\mathrm{C}_3+{}_{@{nn}}\mathrm{C}_5+\cdots=2^{@{nn}-1}=@M$이다.')][k]; nn = n + 1; lo_, hi_ = 2**(n - 1) - 1 + g.randint(1, 2**(n - 2)), 2**(n + 1) - 1 - g.randint(1, 2**(n - 1)); rp = lambda s: s.replace('@A', str(M_ - 1)).replace('@M', str(M_)).replace('@L', str(lo_)).replace('@U', str(hi_)).replace('@p', str(n - 1)).replace('@P', str(2**(n - 1) - 1)).replace('@s', str(n + 1)).replace('@S', str(2**(n + 1) - 1)); q_, s_ = rp(q_), rp(s_)
    ws = [(n + 1, '${}_n\\mathrm{C}_0$을 생각하지 않고 어림했다.', CF), (n - 1, '이항계수의 합을 $2^{n+1}$로 보았다.', CF), (2 * n, FILL, OM)] if k < 2 else [(2**nn, '모든 부분집합의 개수를 구했다.', DR), (M_ - 1, '공집합을 뺐다.', CF), (nn, '원소의 개수를 답했다.', DR), (2 * M_ - 1, '공집합을 뺀 부분집합의 개수를 구했다.', DR)]
    return O(locals(), v=2 + k, lv=[2, 3, 3][k], q=q_, val=V, lo=1, w=ws, sol=s_, key='이항계수의 합은 $2^n$이다.' if k < 2 else '홀수 번째와 짝수 번째 이항계수의 합은 서로 같다.', app='빠진 항이 있는지 양 끝을 확인한다.')


@tpl(G3, A1, HC, 4, '전개식에서 항이 나타날 조건', sa=True, w=1.1)
def binterms(g):
    a, b = g.choice([(1, 1), (2, 1), (1, 2), (3, 1), (1, 3), (3, 2), (2, 3), (1, 4), (4, 1)]); d = math.gcd(a, b); c = g.choice([1, 1, 2, 3]); f = g.randrange(3); e = lambda n, r: a * (n - r) - b * r; X = (f'x^{a}' if a > 1 else 'x') if c == 1 else (f'{c}x^{a}' if a > 1 else f'{c}x'); Y = r'\dfrac{1}{x^%d}' % b if b > 1 else r'\dfrac{1}{x}'; E_ = f'\\left({X}+{Y}\\right)'
    if f == 0:
        n0 = (a + b) // d; V = n0; must(any(e(V, r) == 0 for r in range(V + 1)) and not any(e(n, r) == 0 for n in range(1, V) for r in range(n + 1)))
        return O(locals(), v=0, q=r'$@{E_}^n$의 전개식에 상수항이 있도록 하는 자연수 $n$의 최솟값은?', val=V, lo=1, w=[(a * b if a * b != V else V + 1, '두 지수의 곱을 답했다.' if a * b != V else FILL, CF), (max(a, b), '두 지수 중 큰 수를 답했다.', CF), (2 * V, '두 번째로 작은 값을 답했다.', DR), (V - 1 if V > 2 else V + 3, FILL, OM)], sol=r'일반항에서 $x$의 지수는 @u이므로 @v이어야 한다. $r$는 정수이므로 $n$은 $@V$의 배수이고, 최솟값은 $@V$이다.'.replace('@u', f'${a if a > 1 else ""}n-{a + b}r$').replace('@v', f'${a if a > 1 else ""}n={a + b}r$'), key='일반항에서 $x$의 지수가 $0$이 되는 정수 $r$가 있는지 본다.', app='지수의 식을 $n$과 $r$의 배수 관계로 바꾼다.')
    n = g.randint(4, 9); T_ = {}
    for r in range(n + 1): T_[e(n, r)] = C_(n, r) * c**(n - r)
    if f == 1:
        p = g.choice([k for k in T_ if k != a * n and k != -b * n and T_[k] < 1000] or [None])
        if p is None: raise Reject
        V = T_[p]; r = next(r for r in range(n + 1) if e(n, r) == p); xp = '상수항' if p == 0 else (f'$x^{{{p}}}$의 계수' if p > 1 else '$x$의 계수' if p == 1 else (r'$\dfrac{1}{x}$의 계수' if p == -1 else r'$\dfrac{1}{x^{%d}}$의 계수' % -p)); m = n - r
        return O(locals(), v=1, lv=3, q=r'$@{E_}^@n$의 전개식에서 @{xp}는?'.replace('상수항는', '상수항은'), val=V, lo=1, w=[(C_(n, r), '$x$의 계수의 거듭제곱을 곱하지 않았다.' if c > 1 else FILL, MS), (T_.get(e(n, r + 1), 0), '한 칸 옆에 있는 항의 계수를 구했다.', OM), (T_.get(e(n, r - 1), 0), '한 칸 옆에 있는 항의 계수를 구했다.', OM), (r, '$r$의 값을 답했다.', DR)], sol=r'일반항은 @T이고 $x$의 지수는 $@I$이다. 이 값이 $@p$이려면 $r=@r$이어야 하므로 @{xp}는 $@c=@V$이다.'.replace('상수항는', '상수항은').replace('@T', f'${{}}_{{{n}}}\\mathrm{{C}}_r({X})^{{{n}-r}}\\left({Y}\\right)^r$').replace('@I', f'{a * n}-{a + b}r').replace('@c', cC(n, r) + (f'\\times{c}^{{{m}}}' if c > 1 else '')), key='일반항에서 $x$의 지수를 먼저 맞춘다.', app='계수가 $1$이 아니면 거듭제곱까지 곱한다.')
    neg = sum(1 for r in range(n + 1) if e(n, r) > 0); V = neg; zero = sum(1 for r in range(n + 1) if e(n, r) == 0)
    if V < 2 or V > n - 1: raise Reject
    rm = max(r for r in range(n + 1) if e(n, r) > 0)
    return O(locals(), v=2, lv=3, q=r'$@{E_}^{@n}$을 전개하였을 때 나타나는 서로 다른 항 중에서 $x$의 지수가 자연수인 항의 개수는?', val=V, lo=1, w=[(n + 1, '모든 항의 개수를 답했다.', DR), (V + zero if zero else V - 1, '상수항까지 셌다.' if zero else '$r=0$인 항을 빠뜨렸다.', CA), (n + 1 - V, '나머지 항의 개수를 답했다.', DR), (rm, '$r$의 가장 큰 값을 답했다.', CT_)], sol=r'일반항에서 $x$의 지수는 $@I$ $(r=0,1,\cdots,@n)$이다. $@I>0$을 만족시키는 $r$는 $0$부터 $@{rm}$까지이므로 항은 $@V$개이다.'.replace('@I', f'{a * n}-{a + b}r'), key='일반항의 지수를 $r$의 식으로 쓴다.', app='$r=0$인 항도 빠뜨리지 않는다.')


# ── 확률 ────────────────────────────────────────────
@tpl(G3, A2, PB, 3, '정다각형의 꼭짓점을 고르는 확률', sa=True, w=1.2)
def geoprob(g):
    n = g.choice([6, 8, 8, 10, 12]); pts = [(math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n)) for i in range(n)]; f = g.randrange(4); c, r = 82, 62; P_ = [(c + r * x, c - r * y) for x, y in pts]; fig = svg(164, 164, path(P_ + [P_[0]]) + ''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.2" class="pd"/>' for x, y in P_), f'정{n}각형과 그 꼭짓점'); T_ = C_(n, 3); arcs = lambda t: sorted(((t[1] - t[0]), (t[2] - t[1]), n - (t[2] - t[0]))); nm = {6: '육', 8: '팔', 10: '십', 12: '십이'}[n]
    if f < 3:
        ok = [lambda t: arcs(t)[2] * 2 == n, lambda t: arcs(t)[2] * 2 > n, lambda t: len(set(arcs(t))) < 3][f]; cnt = sum(1 for t in combinations(range(n), 3) if ok(t)); V = Fr(cnt, T_); w3 = ['직각삼각형', '둔각삼각형', '이등변삼각형'][f]; h = n // 2; rt = h * (n - 2); must(f != 0 or rt == cnt)
        if V in (0, 1): raise Reject
        eq = n // 3 if n % 3 == 0 else 0; per = (n - 2) // 2; ob = cnt // n if f == 1 else 0
        sols = [r'원에 내접하는 정@{nm}각형에서 직각삼각형이 되려면 한 변이 지름이어야 한다. 지름은 $@h$개이고, 지름마다 나머지 한 점을 고르는 경우가 $@e$가지이므로 $@h\times@e=@{cnt}$(개)이다.'.replace('@e', str(n - 2)), r'둔각삼각형은 세 꼭짓점이 모두 반원보다 짧은 호 위에 놓인 삼각형이다. 한 꼭짓점에서 시작해 같은 방향으로 이어지는 $@k$개의 점 중에서 두 점을 고르면 되므로 꼭짓점마다 $@c=@{ob}$(개), 모두 $@n\times@{ob}=@{cnt}$(개)이다.'.replace('@k', str(h - 1)).replace('@c', cC(h - 1, 2)), r'한 꼭짓점을 두 변이 만나는 점으로 정하면 이등변삼각형이 $@{per}$개씩 생긴다.' + (r' 모두 $@n\times@{per}=@A$(개)인데 정삼각형 $@{eq}$개를 세 번씩 셌으므로 $@A-2\times@{eq}=@{cnt}$(개)이다.'.replace('@A', str(n * per)) if eq else r' 정삼각형은 없으므로 모두 $@n\times@{per}=@{cnt}$(개)이다.')][f]
        must(f != 2 or cnt == n * per - 2 * eq); 
        ws = [[(Fr(h, T_), '지름의 개수만 셌다.', MS), (Fr(2 * cnt, T_) if 2 * cnt < T_ else Fr(cnt, 2 * T_), '지름의 양 끝을 구별해 두 번 셌다.', DP), (1 - V, '여사건의 확률을 구했다.', DR)], [(Fr(h * (n - 2), T_), '직각삼각형일 확률을 구했다.', DR), (1 - V, '여사건의 확률을 구했다.', DR), (V / 2, '한쪽 방향에 있는 경우를 절반만 셌다.', CA)], [(Fr(n * per, T_) if eq else Fr(per, T_), '정삼각형을 여러 번 셌다.' if eq else '꼭짓점을 고르는 경우를 곱하지 않았다.', DP), (1 - V, '여사건의 확률을 구했다.', DR), (Fr(n, T_), '이웃한 두 변으로 만든 삼각형만 셌다.', CA)]][f]
        return pq(g, O(locals(), v=f, lv=[3, 4, 4][f], fig=fig, q=r'그림과 같은 정@{nm}각형의 꼭짓점 중에서 임의로 서로 다른 세 점을 택할 때, 세 점을 꼭짓점으로 하는 삼각형이 @{w3}일 확률은?', val=V, **PQ, w=ws, sol='세 점을 택하는 경우는 $' + cC(n, 3) + r'=@{T_}$(가지)이다. ' + sols + r' 따라서 확률은 $\dfrac{@{cnt}}{@{T_}}@z$이다.'.replace('@z', '' if V.denominator == T_ else '=@V'), key='원에 내접하는 도형으로 보고 호의 길이로 조건을 바꾼다.', app='같은 삼각형을 여러 번 세지 않았는지 확인한다.'))
    k = g.choice([1, 2]); tot = C_(n, 2); dg_ = n * (n - 3) // 2; V = Fr(dg_, tot) if k == 1 else Fr(n // 2, tot); wh = '정@{nm}각형의 대각선' if k == 1 else '정@{nm}각형에 외접하는 원의 지름'; h = n // 2
    return pq(g, O(locals(), v=2 + k, lv=2, fig=fig, q=r'그림과 같은 정@{nm}각형의 꼭짓점 중에서 임의로 서로 다른 두 점을 택할 때, 두 점을 이은 선분이 ' + wh + '이 될 확률은?', val=V, **PQ, w=[(1 - V, '여사건의 확률을 구했다.', DR), (Fr(n, tot), '정@{nm}각형의 변이 될 확률을 구했다.', DR), (Fr(h, tot) if k == 1 else Fr(n, tot) if False else Fr(1, h) if k == 2 and Fr(1, h) != V else Fr(1, n), '가능한 선분의 개수를 잘못 셌다.', CT_)], sol=r'두 점을 택하는 경우는 $@c=@{tot}$(가지)이다. '.replace('@c', cC(n, 2)) + (r'이 중 변이 되는 것이 $@n$가지이므로 대각선이 되는 것은 $@{dg_}$가지이고, 확률은 $@V$이다.' if k == 1 else r'이 중 지름이 되는 것은 마주 보는 두 점을 택한 $@h$가지이므로 확률은 $@V$이다.'), key='전체 선분을 변과 대각선으로 나눈다.' if k == 1 else '마주 보는 두 꼭짓점을 이은 선분이 지름이다.', app='두 점을 택하는 순서는 생각하지 않는다.'))


@tpl(G3, A2, PB, 3, '도로망에서 어떤 지점을 지날 확률', sa=True, w=1.1)
def pathprob(g):
    m, n = g.choice([(4, 3), (3, 3), (4, 2), (5, 3), (4, 4), (5, 2), (3, 4)]); u = 34; X, Y = lambda x: 28 + u * x, lambda y: 24 + u * (n - y); W = lambda a, b, c, d: C_(c - a + d - b, c - a) if c >= a and d >= b else 0; T_ = W(0, 0, m, n); f = g.randrange(3); body = [line(X(0), Y(j), X(m), Y(j), 'c1') for j in range(n + 1)] + [line(X(i), Y(0), X(i), Y(n), 'c1') for i in range(m + 1)]; dot = lambda x, y, s, dx, dy: f'<circle cx="{X(x)}" cy="{Y(y)}" r="4" class="pd"/>' + txt(X(x) + dx, Y(y) + dy, s); body += [dot(0, 0, 'A', -13, 6), dot(m, n, 'B', 13, 0)]
    inner = [(x, y) for x in range(m + 1) for y in range(n + 1) if 0 < x + y < m + n and (x, y) not in ((0, n), (m, 0))]; p = g.choice(inner); px, py = p; NP = W(0, 0, *p) * W(*p, m, n); hd = r'그림과 같이 직사각형 모양으로 연결된 도로망이 있다. $\mathrm A$ 지점에서 출발하여 $\mathrm B$ 지점까지 최단 거리로 가는 경로 중에서 임의로 하나를 택할 때, '; w1, w2 = W(0, 0, *p), W(*p, m, n)
    if f == 0:
        body.append(dot(*p, 'P', 10, -7)); V = Fr(NP, T_)
        return pq(g, O(locals(), v=0, fig=svg(X(m) + 28, Y(0) + 24, body, f'가로 {m}칸, 세로 {n}칸의 도로망. 왼쪽 아래가 A, 오른쪽 위가 B이고 P는 A에서 오른쪽으로 {px}칸, 위로 {py}칸인 지점'), q=hd + r'$\mathrm P$ 지점을 지나는 경로일 확률은?', val=V, **PQ, w=[(1 - V, '$\\mathrm P$ 지점을 지나지 않을 확률을 구했다.', DR), (Fr(w1 + w2, T_) if w1 + w2 < T_ else Fr(w1, T_), '두 구간의 경로의 수를 더했다.' if w1 + w2 < T_ else '$\\mathrm P$ 지점까지의 경로만 셌다.', CF), (Fr(w1, T_), '$\\mathrm P$ 지점까지의 경로만 셌다.', MS), (Fr(1, 2), '지나는 경우와 지나지 않는 경우의 가능성이 같다고 보았다.', CF)], sol=r'최단 경로는 모두 $@c=@{T_}$(가지)이다. $\mathrm P$ 지점을 지나는 경로는 $@{w1}\times@{w2}=@{NP}$(가지)이므로 확률은 $@V$이다.'.replace('@c', cC(m + n, n)), key='$\\mathrm P$ 지점까지와 그다음을 나누어 곱한다.', app='모든 최단 경로를 택할 가능성이 같다.'))
    q = g.choice([z for z in inner if z[0] >= px and z[1] >= py and z != p] or [None])
    if q is None: raise Reject
    qx, qy = q; NQ = W(0, 0, *q) * W(*q, m, n); B = W(0, 0, *p) * W(*p, *q) * W(*q, m, n); w3, w4 = W(*p, *q), W(*q, m, n); body += [dot(*p, 'P', 10, -7), dot(*q, 'Q', 10, -7)]; fig = svg(X(m) + 28, Y(0) + 24, body, f'가로 {m}칸, 세로 {n}칸의 도로망. 왼쪽 아래가 A, 오른쪽 위가 B이고 P는 A에서 오른쪽으로 {px}칸, 위로 {py}칸, Q는 오른쪽으로 {qx}칸, 위로 {qy}칸인 지점')
    if f == 1:
        N_ = T_ - NP - NQ + B; V = Fr(N_, T_)
        if not 0 < V < 1: raise Reject
        return pq(g, O(locals(), v=1, lv=4, fig=fig, q=hd + r'$\mathrm P$ 지점도 $\mathrm Q$ 지점도 지나지 않는 경로일 확률은?', val=V, **PQ, w=[(Fr(T_ - NP - NQ, T_) if T_ > NP + NQ else Fr(NP, T_), '두 지점을 모두 지나는 경로를 두 번 뺐다.' if T_ > NP + NQ else '$\\mathrm P$ 지점을 지날 확률을 구했다.', DP), (1 - V, '적어도 한 지점을 지날 확률을 구했다.', DR), (1 - Fr(B, T_), '두 지점을 모두 지나는 경우만 뺐다.', CN)], sol=r'최단 경로는 모두 $@{T_}$가지이다. $\mathrm P$를 지나는 경로는 $@{NP}$가지, $\mathrm Q$를 지나는 경로는 $@{NQ}$가지, 둘 다 지나는 경로는 $@{w1}\times@{w3}\times@{w4}=@B$(가지)이다. 적어도 한 지점을 지나는 경로가 $@{NP}+@{NQ}-@B=@R$(가지)이므로 구하는 확률은 $@{T_}$가지 중 $@{N_}$가지인 $@V$이다.'.replace('@R', str(NP + NQ - B)), key='적어도 한 지점을 지나는 경우를 전체에서 뺀다.', app='두 지점을 모두 지나는 경로는 한 번만 센다.'))
    V = Fr(B, NP)
    if V == 1 or V == Fr(NQ, T_): raise Reject
    return pq(g, O(locals(), v=2, lv=4, fig=fig, q=hd.replace('택할 때, ', '택하였더니 ') + r'$\mathrm P$ 지점을 지나는 경로였다. 이 경로가 $\mathrm Q$ 지점도 지날 확률은?', val=V, **PQ, w=[(Fr(B, T_), '$\\mathrm P$ 지점을 지난다는 조건을 쓰지 않았다.', CN), (Fr(NQ, T_), '$\\mathrm Q$ 지점을 지날 확률을 구했다.', DR), (Fr(B, NQ), '조건과 구하는 사건을 바꾸었다.', DR), (1 - V, '$\\mathrm Q$ 지점을 지나지 않을 확률을 구했다.', DR)], sol=r'$\mathrm P$를 지나는 경로는 $@{w1}\times@{w2}=@{NP}$(가지)이고, 이 중 $\mathrm Q$도 지나는 경로는 $@{w1}\times@{w3}\times@{w4}=@B$(가지)이다. 따라서 확률은 $\dfrac{@B}{@{NP}}@z$이다.'.replace('@z', '' if V.denominator == NP else '=@V'), key='$\\mathrm P$를 지나는 경로만 전체로 본다.', app='$\\mathrm A$에서 $\\mathrm P$까지의 경로의 수는 약분된다.'))


@tpl(G3, A2, PB, 3, '빈자리가 이웃할 확률', sa=True, w=1.1)
def seatprob(g):
    f = g.randrange(3); n = g.randint(6, 9); e = g.choice([2, 2, 3]); k = n - e; it, who, u, vb = g.choice([('주차 칸', '자동차', '대가', '한 대씩 주차할'), ('좌석', '학생', '명이', '한 명씩 앉을'), ('사물함', '학생', '명이', '한 개씩 골라 쓸')]); iw = J(it, '이/가'); T_ = C_(n, e); hd = r'일렬로 놓인 $@n$개의 @{it}에 @{who} $@k$@u 임의로 @{vb} 때, '
    if f == 0:
        cnt = n - e + 1; V = Fr(cnt, T_); al = '두' if e == 2 else '세'
        return pq(g, O(locals(), v=0, q=hd + r'빈 $@e$개의 @{iw} 모두 이웃할 확률은?', val=V, **PQ, w=[(1 - V, '여사건의 확률을 구했다.', DR), (Fr(cnt + 1, T_), '이웃한 칸의 개수를 하나 더 셌다.', CT_), (Fr(1, cnt), '빈 칸을 고르는 모든 경우를 잘못 셌다.', CT_), (Fr(e, n), '빈 칸의 비율을 구했다.', CF)], sol=r'빈 $@e$개의 자리를 고르는 경우는 $@c=@{T_}$(가지)이고 가능성은 모두 같다. 이 중 이웃한 $@e$개는 $@{cnt}$가지이므로 확률은 $\dfrac{@{cnt}}{@{T_}}@z$이다.'.replace('@c', cC(n, e)).replace('@z', '' if V.denominator == T_ else '=@V'), key='차지한 자리보다 빈 자리를 고르는 경우로 생각한다.', app='누가 어디에 있는지는 빈 자리의 위치에 영향을 주지 않는다.'))
    if f == 1:
        cnt = C_(k + 1, e); V = Fr(cnt, T_)
        if cnt == 0: raise Reject
        return pq(g, O(locals(), v=1, lv=4, q=hd + r'빈 @{it} 중 어느 두 개도 이웃하지 않을 확률은?', val=V, **PQ, w=[(1 - V, '이웃하는 빈 자리가 있을 확률을 구했다.', DR), (Fr(C_(k - 1, e), T_) if C_(k - 1, e) else Fr(1, T_), '양 끝에 빈 자리가 있는 경우를 빠뜨렸다.', CA), (Fr(C_(k, e), T_), '한쪽 끝에 빈 자리가 있는 경우를 빠뜨렸다.', CA)], sol=r'빈 자리를 고르는 경우는 $@c=@{T_}$(가지)이다. 차지한 $@k$개의 자리 사이와 양 끝 $@m$곳 중에서 $@e$곳에 빈 자리를 놓으면 되므로 $@d=@{cnt}$(가지)이다. 확률은 $\dfrac{@{cnt}}{@{T_}}@z$이다.'.replace('@c', cC(n, e)).replace('@m', str(k + 1)).replace('@d', cC(k + 1, e)).replace('@z', '' if V.denominator == T_ else '=@V'), key='이웃하지 않게 놓는 것은 사이와 양 끝에서 고르는 것과 같다.', app='차지한 자리를 먼저 늘어놓는다.'))
    j = g.randint(1, 2); cnt = C_(n - 2, e - 2) if j == 2 else 2 * C_(n - 2, e - 1); V = Fr(cnt, T_); s1 = f'{iw} 모두' if j == 2 else f'{it} 중 한 곳만'
    return pq(g, O(locals(), v=2, q=hd + r'양 끝의 @{s1} 비어 있을 확률은?', val=V, **PQ, w=[(Fr(cnt, 2 * T_) if j == 1 else Fr(e, n)**2, '한쪽 끝만 생각했다.' if j == 1 else '두 끝을 서로 독립으로 보았다.', CA if j == 1 else CF), (Fr(e, n), '한쪽 끝이 비어 있을 확률을 구했다.', DR), (1 - V, '여사건의 확률을 구했다.', DR)], sol=r'빈 자리를 고르는 경우는 $@c=@{T_}$(가지)이다. '.replace('@c', cC(n, e)) + (r'양 끝을 고르고 나머지 $@m$개의 자리에서 $@o$개를 고르는 경우는 $@{cnt}$가지이다.' if j == 2 else r'비어 있을 끝을 고르는 경우가 $2$가지, 가운데 $@m$개의 자리에서 $@o$개를 고르는 경우가 $@p$가지이므로 $@{cnt}$가지이다.').replace('@m', str(n - 2)).replace('@o', str(e - j)).replace('@p', str(C_(n - 2, e - 1))) + r' 확률은 $\dfrac{@{cnt}}{@{T_}}@z$이다.'.replace('@z', '' if V.denominator == T_ else '=@V'), key='비어 있을 자리를 고르는 경우의 수로 센다.', app='한 곳만 비었다는 말은 다른 끝은 차 있다는 뜻이다.'))


@tpl(G3, A2, PB, 3, '겹치는 것이 있을 확률', sa=True, w=1.1)
def daymatch(g):
    f = g.randrange(3); n = 3 if f == 2 else g.choice([3, 3, 4]); c = g.randrange(3); m = [7, g.choice([5, 6, 7, 8]), g.choice([5, 6, 8, 9, 10])][c]; L = m + 1
    ctx = [r'학생 $@n$명이 태어난 요일을 조사한다. 어느 요일에 태어날 가능성도 모두 같다고 할 때, ', r'$1$층에서 승강기를 탄 $@n$명이 $2$층부터 $@L$층까지 중 한 층에서 각자 내린다. 어느 층에서 내릴 가능성도 모두 같다고 할 때, ', r'$@n$명이 $1$부터 $@m$까지의 자연수 중 하나를 각자 임의로 고를 때, '][c]
    sm, df, un = [('태어난 요일이 같은', r'$@n$명의 태어난 요일이 모두 다를', '요일을'), ('같은 층에서 내리는', r'$@n$명이 모두 다른 층에서 내릴', '층을'), ('같은 수를 고르는', r'$@n$명이 고른 수가 모두 다를', '수를')][c]
    T_ = m**n; per = math.perm(m, n); dstr = '\\times'.join(str(m - i) for i in range(n)); W = Fr(per, T_)
    if f == 0: V = W; q = ctx + df + ' 확률은?'; w = [(1 - V, '같은 경우가 있을 확률을 구했다.', DR), (Fr(C_(m, n), T_), '사람을 구별하지 않았다.', DP), (Fr(m - 1, m), '두 명이 다를 확률만 구했다.', CA)]; s = r'모든 경우는 $@m^@n=@{T_}$(가지)이고, 모두 다른 경우는 $@{dstr}=@{per}$(가지)이다. 확률은 $@V$이다.'
    elif f == 1: V = 1 - W; q = ctx + r'@{sm} 사람이 적어도 두 명 있을 확률은?'; w = [(W, '모두 다를 확률을 구했다.', DR), (Fr(m, T_), '모두 같을 확률을 구했다.', DR), (Fr(C_(n, 2), m) if C_(n, 2) < m else Fr(1, m), '정해진 두 명이 같을 확률을 짝의 수만큼 더했다.' if C_(n, 2) < m else '정해진 두 명이 같을 확률을 구했다.', DP)]; s = r'여사건은 모두 다른 경우이다. 그 확률은 $\dfrac{@{dstr}}{@m^@n}=@W$이므로 구하는 확률은 $1-@W=@V$이다.'
    else: V = Fr(3 * m * (m - 1), T_); q = ctx + r'@{sm} 사람이 꼭 두 명일 확률은?'; w = [(1 - W, '세 명이 모두 같은 경우를 넣었다.', CN), (V / 3, '같은 두 명을 고르는 경우를 곱하지 않았다.', MS), (W, '모두 다를 확률을 구했다.', DR)]; s = r'같은 두 명을 고르는 경우는 $3$가지, 그 두 명의 @{un} 정하는 경우는 $@m$가지, 나머지 한 명은 $@l$가지이다. 확률은 $\dfrac{3\times@m\times@l}{@m^3}=@V$이다.'.replace('@l', str(m - 1))
    return pq(g, O(locals(), v=f, lv=[2, 3, 4][f], q=q, val=V, **PQ, w=w, sol=s, key='사람마다 고르는 경우를 곱해 전체를 센다.', app='적어도 두 명이 같은 경우는 여사건으로 구한다.'))


@tpl(G3, A2, PB, 3, '주사위를 세 번 던지는 확률', sa=True, w=1.2)
def threedice(g):
    f = g.randrange(6); A = list(product(range(1, 7), repeat=3)); k = g.randint(3, 5); p3 = lambda c: Fr(sum(map(c, A)), 216)
    o = [(r'세 눈의 수의 최댓값이 $@k$일', lambda t: max(t) == k, [(Fr(k**3, 216), '최댓값이 $@k$ 이하일 확률을 구했다.', CN), (Fr((k - 1)**3, 216), '모두 $@k$보다 작을 확률을 구했다.', DR), (Fr(3 * (k - 1)**2, 216), '$@k$가 한 번만 나오는 경우만 셌다.', CA)], r'세 눈의 수가 모두 $@k$ 이하인 경우는 $@k^3$가지이고, 모두 $@j$ 이하인 경우는 $@j^3$가지이다. 최댓값이 $@k$인 경우는 $@k^3-@j^3=@N$(가지)이다.', 4),
         (r'세 눈의 수의 곱이 $4$의 배수일', lambda t: math.prod(t) % 4 == 0, [(Fr(7, 8), '곱이 짝수일 확률을 구했다.', DR), (Fr(1, 2), '짝수가 두 번 이상 나오는 경우만 셌다.', CA), (Fr(3, 8), '곱이 $4$의 배수가 아닐 확률을 구했다.', DR)], r'곱이 $4$의 배수가 아닌 경우는 세 수가 모두 홀수인 $3^3=27$(가지)과 $2$ 또는 $6$이 한 번, 홀수가 두 번 나오는 $3\times2\times3^2=54$(가지)이다. 따라서 $216-27-54=@N$(가지)이다.', 4),
         (r'세 눈의 수 중 두 개만 서로 같을', lambda t: len(set(t)) == 2, [(Fr(30, 216), '같은 두 눈이 몇 번째에 나오는지 고르지 않았다.', MS), (Fr(96, 216), '세 눈이 모두 같은 경우를 넣었다.', CN), (Fr(120, 216), '세 눈이 모두 다를 확률을 구했다.', DR)], r'같은 눈의 수는 $6$가지, 다른 눈의 수는 $5$가지, 다른 눈이 몇 번째에 나오는지는 $3$가지이므로 $6\times5\times3=@N$(가지)이다.', 3),
         (r'나온 눈의 수를 차례로 $a,b,c$라 할 때 $a<b<c$일', lambda t: t[0] < t[1] < t[2], [(Fr(120, 216), '세 눈이 모두 다를 확률을 구했다.', DR), (Fr(56, 216), '$a\\le b\\le c$인 경우를 구했다.', CN), (Fr(1, 6), '모든 경우에서 순서를 무시했다.', CF)], r'서로 다른 세 수를 고르면 크기 순서대로 $a,b,c$가 정해지므로 ${}_6\mathrm C_3=@N$(가지)이다.', 3),
         (r'나온 눈의 수를 차례로 $a,b,c$라 할 때 $a\le b\le c$일', lambda t: t[0] <= t[1] <= t[2], [(Fr(20, 216), '$a<b<c$인 경우만 셌다.', CA), (Fr(1, 6), '세 수를 나열하는 경우의 수로 나누었다.', CF), (Fr(120, 216), '세 눈이 모두 다를 확률을 구했다.', DR)], r'$6$개의 수에서 중복을 허락하여 세 수를 고르면 크기 순서대로 $a,b,c$가 정해지므로 ${}_6\mathrm H_3={}_8\mathrm C_3=@N$(가지)이다.', 4),
         (r'나온 눈의 수를 차례로 $a,b,c$라 할 때 $(a-b)(b-c)=0$일', lambda t: (t[0] - t[1]) * (t[1] - t[2]) == 0, [(Fr(72, 216), '$a=b=c$인 경우를 두 번 셌다.', DP), (Fr(36, 216), '$a=b$인 경우만 셌다.', CA), (Fr(150, 216), '여사건의 확률을 구했다.', DR)], r'$a=b$인 경우가 $36$가지, $b=c$인 경우가 $36$가지이고 $a=b=c$인 $6$가지는 두 번 셌으므로 $36+36-6=@N$(가지)이다.', 4)][f]
    V = p3(o[1]); N = V * 216; j = k - 1; vb = ' 던질 때, ' if not o[0].startswith('나온') else ' 던진다. '
    return pq(g, O(locals(), v=f, lv=o[4], q='한 개의 주사위를 세 번' + vb + o[0] + ' 확률은?', val=V, **PQ, w=o[2], sol='모든 경우는 $6^3=216$(가지)이다. ' + o[3] + r' 확률은 $\dfrac{@N}{216}@z$이다.'.replace('@z', '' if V.denominator == 216 else '=@V'), key='모든 경우를 $6^3$가지로 놓고 조건에 맞는 경우를 겹치지 않게 센다.', app='빠뜨리거나 두 번 센 경우가 없는지 작은 수로 확인한다.'))


# ── 조건부확률 ─────────────────────────────────────────
@tpl(G3, A2, CP, 4, '주머니에서 주머니로 옮긴 공', sa=True, w=1.2)
def urntransfer(g):
    a, b, c, d = [g.randint(2, 5) for _ in range(4)]; f = g.randrange(4); n, m = a + b, c + d; pw, pb = Fr(a, n), Fr(b, n); x, y = Fr(c + 1, m + 1), Fr(c, m + 1); hd = r'주머니 $\mathrm A$에는 흰 공 $@a$개와 검은 공 $@b$개, 주머니 $\mathrm B$에는 흰 공 $@c$개와 검은 공 $@d$개가 들어 있다. '; h1 = r'주머니 $\mathrm A$에서 임의로 한 개의 공을 꺼내 주머니 $\mathrm B$에 넣은 뒤, 주머니 $\mathrm B$에서 임의로 한 개의 공을 꺼'; A_, B_ = pw * x, pb * y; T_ = A_ + B_
    st = r'$\mathrm A$에서 흰 공을 옮기면 $\mathrm B$에는 흰 공이 $@p$개, 검은 공을 옮기면 $@c$개가 되고 전체는 $@M$개이다. '.replace('@p', str(c + 1)).replace('@M', str(m + 1))
    if f == 0: V = T_; q = h1 + r'낼 때, 이 공이 흰 공일 확률은?'; w = [(Fr(c, m), '옮긴 공을 생각하지 않았다.', CN), (A_, '흰 공을 옮긴 경우만 구했다.', CA), (Fr(a + c, n + m), '두 주머니의 공을 모두 섞었다고 보았다.', CF), (1 - V, '검은 공일 확률을 구했다.', DR)]; s = st + r'따라서 확률은 $@{pw}\times@x+@{pb}\times@y=@V$이다.'
    elif f == 1: V = A_ / T_; q = h1 + r'냈더니 흰 공이었다. 주머니 $\mathrm A$에서 꺼낸 공이 흰 공이었을 확률은?'; w = [(pw, '나중에 꺼낸 공의 정보를 쓰지 않았다.', CN), (A_, '두 번 모두 흰 공일 확률을 구했다.', DR), (T_, '나중에 꺼낸 공이 흰 공일 확률을 구했다.', DR), (1 - V, '검은 공을 옮겼을 확률을 구했다.', DR)]; s = st + r'나중에 꺼낸 공이 흰 공일 확률은 $@{pw}\times@x+@{pb}\times@y=@{T_}$이고, 두 번 모두 흰 공일 확률은 $@{A_}$이다. 따라서 $@{A_}\div@{T_}=@V$이다.'
    elif f == 2: V = pw * x + pb * Fr(d + 1, m + 1); r1, r2 = A_, pb * Fr(d + 1, m + 1); q = h1 + r'낼 때, 두 번 꺼낸 공의 색이 서로 같을 확률은?'; w = [(1 - V, '색이 서로 다를 확률을 구했다.', DR), (A_, '두 공이 모두 흰 공인 경우만 구했다.', CA), (pw * Fr(c, m) + pb * Fr(d, m), '옮긴 공 때문에 늘어난 공을 생각하지 않았다.', CN)]; s = r'옮긴 뒤 $\mathrm B$에는 공이 $@M$개 있다. 두 번 모두 흰 공일 확률은 $@{pw}\times@x=@{r1}$, 두 번 모두 검은 공일 확률은 $@{pb}\times\dfrac{@e}{@M}=@{r2}$이다. 더하면 $@V$이다.'.replace('@M', str(m + 1)).replace('@e', str(d + 1))
    else:
        E = [Fr(C_(a, i) * C_(b, 2 - i), C_(n, 2)) for i in range(3)]; V = sum(E[i] * Fr(c + i, m + 2) for i in range(3)); p2, p1, p0 = E[2], E[1], E[0]; q = r'주머니 $\mathrm A$에서 임의로 두 개의 공을 동시에 꺼내 주머니 $\mathrm B$에 넣은 뒤, 주머니 $\mathrm B$에서 임의로 한 개의 공을 꺼낼 때, 이 공이 흰 공일 확률은?'; w = [(Fr(c, m), '옮긴 공을 생각하지 않았다.', CN), (Fr(a + c, n + m), '두 주머니의 공을 모두 섞었다고 보았다.', CF), (T_, '공을 한 개만 옮긴 것으로 계산했다.', DR), (1 - V, '검은 공일 확률을 구했다.', DR)]; s = r'옮긴 흰 공이 $2$개, $1$개, $0$개일 확률은 차례로 $@{p2},\; @{p1},\; @{p0}$이다. 옮긴 뒤 $\mathrm B$의 공은 $@M$개이므로 확률은 $@{p2}\times\dfrac{@r}{@M}+@{p1}\times\dfrac{@t}{@M}+@{p0}\times\dfrac{@c}{@M}=@V$이다.'.replace('@M', str(m + 2)).replace('@r', str(c + 2)).replace('@t', str(c + 1))
    if V.denominator > 250: raise Reject
    return pq(g, O(locals(), v=f, lv=[3, 4, 3, 5][f], q=hd + q, val=V, **PQ, w=w, sol=s, key='옮긴 공의 색에 따라 경우를 나눈다.', app='옮긴 뒤 주머니 $\\mathrm B$의 공의 개수가 달라진다.'))


@tpl(G3, A2, CP, 4, '세 갈래로 나뉜 원인과 확률', sa=True, w=1.2)
def threesrc(g):
    ps = g.choice([(50, 30, 20), (40, 40, 20), (60, 30, 10), (20, 30, 50), (40, 30, 30), (30, 50, 20), (50, 25, 25)]); f = g.randrange(3); ctx = g.randrange(3)
    if ctx == 0: rs = [g.randint(1, 5) for _ in range(3)]; hd = r'어느 공장에서는 세 기계 $\mathrm{A, B, C}$가 전체 제품의 @x%, @y%, @z%를 만든다. 세 기계에서 만든 제품 중 불량품의 비율은 차례로 @p%, @q%, @r%이다. 이 공장에서 만든 제품 중 임의로 고른 한 개가 '; ev, ask, un = '불량품', '기계 $\\mathrm @S$에서 만든 제품', '제품'
    elif ctx == 1: rs = [g.choice([10, 20, 30, 40, 50, 60]) for _ in range(3)]; hd = r'어느 학교 학생의 @x%는 걸어서, @y%는 자전거로, @z%는 버스로 등교한다. 걸어서 등교하는 학생의 @p%, 자전거로 등교하는 학생의 @q%, 버스로 등교하는 학생의 @r%가 아침 독서 활동에 참여한다. 이 학교 학생 중 임의로 고른 한 명이 '; ev, ask, un = '아침 독서 활동에 참여하는 학생', '@S 등교하는 학생', '학생'
    else: rs = [g.choice([10, 20, 30, 40, 50, 60, 70, 80]) for _ in range(3)]; hd = r'어느 문제집의 문제는 쉬운 문제가 @x%, 보통 문제가 @y%, 어려운 문제가 @z%이다. 지난주에 이 문제집을 모두 푼 학생이 쉬운 문제의 @p%, 보통 문제의 @q%, 어려운 문제의 @r%를 틀렸다. 이 문제집에서 임의로 고른 한 문제가 '; ev, ask, un = '이 학생이 틀린 문제', '@S 문제', '문제'
    if len(set(rs)) < 2 or ctx == 2 and not rs[0] < rs[1] < rs[2]: raise Reject
    for a, b in zip('xyzpqr', (*ps, *rs)): hd = hd.replace(f'@{a}%', f'{b}%')
    j = g.randrange(3); jt = [Fr(p * r, 10000) for p, r in zip(ps, rs)]; T_ = sum(jt); nm = [['A', 'B', 'C'], ['걸어서', '자전거로', '버스로'], ['쉬운', '보통', '어려운']][ctx][j]; ask = ask.replace('@S', nm); j1, j2, j3 = jt; se = f'{F(j1)}+{F(j2)}+{F(j3)}'; J_ = jt[j]; P_ = Fr(ps[j], 100); R_ = Fr(rs[j], 100); ei = '이었다' if has(ev) else '였다'
    if f == 0: V = T_; q = hd + ev + ('일 확률은?'); w = [(Fr(sum(rs), 300), '세 비율의 평균을 구했다.', CF), (max(jt), '한 가지 경우만 구했다.', CA), (Fr(sum(rs), 100) if sum(rs) < 100 else 1 - T_, '비율을 그대로 더했다.' if sum(rs) < 100 else '여사건의 확률을 구했다.', CF)]; s = r'세 경우의 확률은 차례로 $@{j1},\; @{j2},\; @{j3}$이다. 서로 겹치지 않으므로 더하면 $@V$이다.'
    elif f == 1: V = J_ / T_; q = hd + ev + ei + '. ' + r'이 @{un}@k @{ask}일 확률은?'.replace('@k', '이' if has(un) else '가'); w = [(P_, '알게 된 결과를 쓰지 않았다.', CN), (R_, '조건과 구하는 사건을 바꾸었다.', DR), (J_, '두 사건이 함께 일어날 확률을 구했다.', DR), (Fr(rs[j], sum(rs)), '각 부분의 크기를 생각하지 않고 비율만 비교했다.', CF)]; s = r'고른 것이 @{ev}일 확률은 $@{j1}+@{j2}+@{j3}=@{T_}$이고, 그중 @{ask}일 확률은 $@{J_}$이다. 따라서 $@{J_}\div@{T_}=@V$이다.'
    else: V = 1 - J_ / T_; X_ = T_ - J_; q = hd + ev + ei + '. ' + r'이 @{un}@k @{ask}@m 아닐 확률은?'.replace('@k', '이' if has(un) else '가').replace('@m', '이' if has(ask) else '가'); w = [(1 - P_, '알게 된 결과를 쓰지 않았다.', CN), (J_ / T_, '여사건의 확률을 구했다.', DR), (X_, '두 사건이 함께 일어날 확률을 구했다.', DR)]; s = r'고른 것이 @{ev}일 확률은 $@{j1}+@{j2}+@{j3}=@{T_}$이고, 그중 @{ask}@m 아닐 확률은 $@{T_}-@{J_}=@{X_}$이다. 따라서 $@{X_}\div@{T_}=@V$이다.'.replace('@m', '이' if has(ask) else '가')
    if V.denominator > 250: raise Reject
    return pq(g, O(locals(), v=f, lv=[3, 4, 4][f], q=q, val=V, **PQ, w=w, sol=s, key='세 갈래마다 두 사건이 함께 일어날 확률을 구해 더한다.', app='전체를 $1000$개로 놓고 개수로 바꾸어도 된다.'))


def has(w):
    c = re.sub(r'[^가-힣A-Za-z]', '', w)[-1]; return '가' <= c <= '힣' and (ord(c) - 0xAC00) % 28 > 0


@tpl(G3, A2, CP, 3, '스위치와 독립시행', sa=True, w=1.1)
def circuit(g):
    f = g.randrange(4); D = g.choice([2, 3, 4, 5]); ps = [Fr(g.randint(1, D - 1), D) for _ in range(3)] if g.random() < .5 else [Fr(g.randint(1, d - 1), d) for d in g.sample([2, 3, 4, 5], 3)]; a, b, c = ps; x, y, z = 1 - a, 1 - b, 1 - c
    sw = lambda X, Y, s: [f'<circle cx="{X - 15}" cy="{Y}" r="2.6" class="od"/>', f'<circle cx="{X + 15}" cy="{Y}" r="2.6" class="od"/>', line(X - 15, Y, X + 12, Y - 13, 'c1'), txt(X, Y - 18, s)]; W_ = lambda *p: path(p, 'c1'); end = lambda X, Y, s, dx: [f'<circle cx="{X}" cy="{Y}" r="4" class="pd"/>', txt(X + dx, Y + 5, s)]
    P2 = lambda s: 1 - (1 - s[0]) * (1 - s[1])
    if f == 0: V = P2((a, b)); body = [W_((28, 70), (60, 70), (60, 40), (105, 40)), W_((60, 70), (60, 100), (105, 100)), W_((135, 40), (180, 40), (180, 100), (135, 100)), W_((180, 70), (212, 70)), *sw(120, 40, 'A'), *sw(120, 100, 'B'), *end(28, 70, 'P', -14), *end(212, 70, 'Q', 14)]; fig = svg(240, 128, body, '스위치 A와 B가 나란히 놓인 회로'); L = [('A', a), ('B', b)]; w = [(a * b, '두 스위치가 모두 닫힐 확률을 구했다.', DR), (a + b if a + b < 1 else abs(a - b) or Fr(1, 7), '두 확률을 그대로 더했다.' if a + b < 1 else FILL, DP), (x * y, '전류가 흐르지 않을 확률을 구했다.', DR)]; s = r'전류가 흐르지 않으려면 두 스위치가 모두 열려 있어야 한다. 그 확률은 $@x\times@y=@U$이므로 구하는 확률은 $1-@U=@V$이다.'.replace('@U', F(x * y))
    elif f == 1: V = P2((a, b)) * c; r1 = P2((a, b)); body = [W_((28, 70), (52, 70), (52, 40), (83, 40)), W_((52, 70), (52, 100), (83, 100)), W_((113, 40), (146, 40), (146, 100), (113, 100)), W_((146, 70), (177, 70)), W_((207, 70), (236, 70)), *sw(98, 40, 'A'), *sw(98, 100, 'B'), *sw(192, 70, 'C'), *end(28, 70, 'P', -14), *end(236, 70, 'Q', 14)]; fig = svg(264, 128, body, '나란히 놓인 스위치 A, B와 스위치 C가 이어진 회로'); L = [('A', a), ('B', b), ('C', c)]; w = [(a * b * c, '세 스위치가 모두 닫힐 확률을 구했다.', DR), (1 - x * y * z, '적어도 한 스위치가 닫힐 확률을 구했다.', CF), (r1, '스위치 $\\mathrm C$를 생각하지 않았다.', CN), (1 - V, '전류가 흐르지 않을 확률을 구했다.', DR)]; s = r'$\mathrm A$와 $\mathrm B$ 중 적어도 하나가 닫힐 확률은 $1-@x\times@y=@{r1}$이다. $\mathrm C$도 닫혀야 하므로 확률은 $@{r1}\times@c=@V$이다.'
    elif f == 2: r1 = a * b; V = 1 - (1 - r1) * z; U = 1 - r1; body = [W_((28, 70), (52, 70), (52, 40), (75, 40)), W_((105, 40), (145, 40)), W_((175, 40), (200, 40), (200, 100), (140, 100)), W_((52, 70), (52, 100), (110, 100)), W_((200, 70), (226, 70)), *sw(90, 40, 'A'), *sw(160, 40, 'B'), *sw(125, 100, 'C'), *end(28, 70, 'P', -14), *end(226, 70, 'Q', 14)]; fig = svg(254, 128, body, '이어진 스위치 A, B와 스위치 C가 나란히 놓인 회로'); L = [('A', a), ('B', b), ('C', c)]; w = [(r1 * c, '세 스위치가 모두 닫힐 확률을 구했다.', DR), (1 - x * y * z, '적어도 한 스위치가 닫힐 확률을 구했다.', CF), (1 - V, '전류가 흐르지 않을 확률을 구했다.', DR), (r1 + c if r1 + c < 1 else r1, '두 길의 확률을 그대로 더했다.' if r1 + c < 1 else '위쪽 길만 생각했다.', DP)]; s = r'위쪽 길로 전류가 흐를 확률은 $@a\times@b=@{r1}$이고, 아래쪽 길로 흐를 확률은 $@c$이다. 두 길이 모두 끊길 확률은 $@U\times@z$이므로 구하는 확률은 $1-@U\times@z=@V$이다.'
    else:
        T_ = P2((a, b)); V = a / T_; body = [W_((28, 70), (60, 70), (60, 40), (105, 40)), W_((60, 70), (60, 100), (105, 100)), W_((135, 40), (180, 40), (180, 100), (135, 100)), W_((180, 70), (212, 70)), *sw(120, 40, 'A'), *sw(120, 100, 'B'), *end(28, 70, 'P', -14), *end(212, 70, 'Q', 14)]; fig = svg(240, 128, body, '스위치 A와 B가 나란히 놓인 회로'); L = [('A', a), ('B', b)]; w = [(a, '전류가 흘렀다는 조건을 쓰지 않았다.', CN), (a * b, '두 스위치가 모두 닫힐 확률을 구했다.', DR), (T_, '전류가 흐를 확률을 구했다.', DR), (a * y / T_, '$\\mathrm A$만 닫힌 경우만 셌다.', CA)]; s = r'전류가 흐를 확률은 $1-@x\times@y=@{T_}$이다. $\mathrm A$가 닫혀 있으면 언제나 전류가 흐르므로 두 사건이 함께 일어날 확률은 $@a$이다. 따라서 $@a\div@{T_}=@V$이다.'
    if V.denominator > 200: raise Reject
    ls = ', '.join(l for l, _ in L); lp = f'모두 ${F(a)}$' if len({p for _, p in L}) == 1 else '차례로 $' + ',\\; '.join(F(p) for _, p in L) + '$'; hd = '그림과 같은 회로에서 @N 스위치 $\\mathrm{@l}$가 닫혀 있을 확률은 @p이고, 스위치가 닫히는 사건은 서로 독립이다. '.replace('@N', {2: '두', 3: '세'}[len(L)]).replace('@l', ls).replace('@p', lp)
    return pq(g, O(locals(), v=f, lv=[2, 3, 4, 4][f], fig=fig, q=hd + (r'$\mathrm P$에서 $\mathrm Q$로 전류가 흐를 확률은?' if f < 3 else r'$\mathrm P$에서 $\mathrm Q$로 전류가 흘렀을 때, 스위치 $\mathrm A$가 닫혀 있을 확률은?'), val=V, **PQ, w=[t for t in w if t[0] != Fr(1, 7)], sol=s, key='나란한 부분은 여사건으로, 이어진 부분은 곱으로 구한다.', app='전류가 흐르지 않는 경우를 생각하면 겹쳐 세지 않는다.'))


@tpl(G3, A2, CP, 4, '반복한 시행의 결과를 알 때의 확률', sa=True, w=1.2)
def repcond(g):
    f = g.randrange(4); n = g.randint(4, 6)
    if f == 0:
        k = g.randint(2, n - 1); V = Fr(k, n); c1, c2 = C_(n, k), C_(n - 1, k - 1); w = [(Fr(1, 2), '앞면이 나온 횟수의 정보를 쓰지 않았다.', CN), (Fr(c2, 2**n), '두 사건이 함께 일어날 확률을 구했다.', DR), (1 - V, '첫 번째에 뒷면이 나왔을 확률을 구했다.', DR), (Fr(1, k), '앞면이 나온 횟수의 역수를 구했다.', CF)]; q = r'한 개의 동전을 $@n$번 던졌더니 앞면이 $@k$번 나왔다. 첫 번째에 앞면이 나왔을 확률은?'; s = r'앞면이 $@k$번 나오는 경우는 $@A=@{c1}$(가지)이고, 이 중 첫 번째가 앞면인 경우는 나머지 $@m$번 중 $@j$번이 앞면인 $@B=@{c2}$(가지)이다. 따라서 확률은 $@V$이다.'.replace('@A', cC(n, k)).replace('@B', cC(n - 1, k - 1)).replace('@m', str(n - 1)).replace('@j', str(k - 1))
    elif f == 1:
        k = g.randint(1, 2); num = C_(n, k); T_ = 2**n - 1; V = Fr(num, T_); w = [(Fr(num, 2**n), '앞면이 적어도 한 번 나왔다는 조건을 쓰지 않았다.', CN), (1 - V, '여사건의 확률을 구했다.', DR), (Fr(1, n), '횟수가 모두 같은 가능성으로 나온다고 보았다.', CF)]; q = r'한 개의 동전을 $@n$번 던졌더니 앞면이 적어도 한 번 나왔다. 앞면이 정확히 $@k$번 나왔을 확률은?'; s = r'앞면이 적어도 한 번 나오는 경우는 $2^@n-1=@{T_}$(가지)이고, 앞면이 $@k$번 나오는 경우는 $@A=@{num}$(가지)이다. 따라서 확률은 $@V$이다.'.replace('@A', cC(n, k))
    elif f == 2:
        r_ = g.choice([2, 3]); p, tx = g.choice([(Fr(1, 3), '$3$의 배수의 눈'), (Fr(1, 2), '홀수의 눈'), (Fr(2, 3), '$5$보다 작은 눈'), (Fr(1, 6), '$6$의 눈')]); m = g.randint(r_ + 1, 5); u = 1 - p; V = C_(m - 1, r_ - 1) * p**r_ * u**(m - r_); V1 = C_(m, r_) * p**r_ * u**(m - r_); w = [(V1, '마지막에 나오는 눈을 정하지 않았다.', CN), (p**r_ * u**(m - r_), '앞의 시행에서 나오는 순서를 생각하지 않았다.', MS), (C_(m - 1, r_ - 1) * p**(r_ - 1) * u**(m - r_), '마지막 시행의 확률을 곱하지 않았다.', MS)]; q = r'한 개의 주사위를 @{tx}이 @R번 나올 때까지 던질 때, $@m$번째에서 끝날 확률은?'.replace('@R', '$@{r_}$'); s = r'$@M$번째까지 @{tx}이 $@t$번 나오고 $@m$번째에 다시 나와야 한다. $@A\times@z\times@p=@V$이다.'.replace('@M', str(m - 1)).replace('@t', str(r_ - 1)).replace('@A', cC(m - 1, r_ - 1)).replace('@z', (f'\\left({F(p)}\\right)^{r_ - 1}' if r_ > 2 else F(p)) + f'\\times\\left({F(u)}\\right)^{{{m - r_}}}'.replace('^{1}', ''))
        if V.denominator > 1000: raise Reject
    else:
        k = 2; ok = [t for t in product((0, 1), repeat=n) if sum(t) == k]; adj = sum(1 for t in ok if any(t[i] and t[i + 1] for i in range(n - 1))); T_ = len(ok); V = Fr(adj, T_); must(adj == n - 1); w = [(Fr(adj, 2**n), '앞면이 두 번 나왔다는 조건을 쓰지 않았다.', CN), (1 - V, '여사건의 확률을 구했다.', DR), (Fr(1, 2), '연속인 경우와 아닌 경우의 가능성이 같다고 보았다.', CF), (Fr(n, T_), '이웃한 짝의 수를 하나 더 셌다.', CT_)]; q = r'한 개의 동전을 $@n$번 던졌더니 앞면이 $2$번 나왔다. 앞면이 연속하여 나왔을 확률은?'; s = r'앞면이 나온 두 번을 고르는 경우는 $@A=@{T_}$(가지)이고, 연속한 두 번은 $@{adj}$가지이다. 따라서 확률은 $@V$이다.'.replace('@A', cC(n, 2))
    return pq(g, O(locals(), v=f, lv=[3, 3, 4, 3][f], q=q, val=V, **PQ, w=w, sol=s, key='알게 된 결과에 맞는 경우만 전체로 본다.' if f != 2 else '마지막 시행의 결과는 정해져 있다.', app='앞면이 나온 자리를 고르는 조합으로 바꾸어 센다.' if f != 2 else '앞의 시행에서 필요한 횟수보다 하나 적게 나오게 한다.'))


@tpl(G3, A2, CP, 4, '뽑은 수만큼 던지는 동전', sa=True, w=1.1)
def diceflip(g):
    f = g.randrange(3); m = g.choice([2, 3, 3, 4]); k = g.randint(1, 2); pr = [Fr(1, m) * Fr(C_(i, k), 2**i) for i in range(1, m + 1)]; T_ = sum(pr); hd = r'$1$부터 $@m$까지의 자연수가 하나씩 적힌 $@m$장의 카드 중에서 임의로 한 장을 뽑아 카드에 적힌 수만큼 동전을 던'; se = '+'.join(F(Fr(C_(i, k), 2**i)) for i in range(1, m + 1) if C_(i, k)); hd = hd.replace(r'$1$부터 $@m$까지의 자연수가', r'두 수 $1, 2$가') if m == 2 else hd
    if m == 2 and k == 2 and f == 1: raise Reject
    if f == 0: V = T_; q = hd + r'질 때, 앞면이 정확히 $@k$번 나올 확률은?'; w = [(V * m if V * m < 1 else V / 2, '카드를 뽑을 확률을 곱하지 않았다.' if V * m < 1 else FILL, MS), (pr[-1], '$@m$이 적힌 카드를 뽑은 경우만 구했다.', CA), (1 - V, '여사건의 확률을 구했다.', DR)]; s = r'적힌 수가 $i$인 카드를 뽑을 확률은 $\dfrac1@m$이고, 그때 앞면이 $@k$번 나올 확률은 ${}_i\mathrm C_@k\left(\dfrac12\right)^i$이다. 따라서 $\dfrac1@m\left(@{se}\right)=@V$이다.'
    elif f == 1:
        j = g.randint(k, m); V = pr[j - 1] / T_; Jp = pr[j - 1]
        if V == 1: raise Reject
        q = hd + r'졌더니 앞면이 정확히 $@k$번 나왔다. 뽑은 카드에 적힌 수가 $@j$이었을 확률은?'; w = [(Fr(1, m), '앞면이 나온 횟수의 정보를 쓰지 않았다.', CN), (Jp, '두 사건이 함께 일어날 확률을 구했다.', DR), (Jp * m, '조건과 구하는 사건을 바꾸었다.', DR), (1 - V, '여사건의 확률을 구했다.', DR)]; s = r'앞면이 $@k$번 나올 확률은 $\dfrac1@m\left(@{se}\right)=@{T_}$이고, 그중 $@j$이 적힌 카드를 뽑은 경우의 확률은 $@{Jp}$이다. 따라서 $@{Jp}\div@{T_}=@V$이다.'
    else:
        V = Fr(1, m) * sum(Fr(1, 2**i) for i in range(1, m + 1)); a = '+'.join(F(Fr(1, 2**i)) for i in range(1, m + 1)); all_ = g.randrange(2); V = V if all_ else 1 - V; q = hd + (r'질 때, 앞면이 한 번도 나오지 않을 확률은?' if all_ else r'질 때, 앞면이 적어도 한 번 나올 확률은?'); w = [(1 - V, '여사건의 확률을 구했다.', DR), (Fr(1, 2**m) if all_ else 1 - Fr(1, 2**m), '$@m$이 적힌 카드를 뽑은 경우만 생각했다.', CA), (Fr(1, 2), '한 번 던질 때의 확률을 답했다.', CF)]; s = r'적힌 수가 $i$이면 모두 뒷면일 확률은 $\left(\dfrac12\right)^i$이다. 앞면이 한 번도 나오지 않을 확률은 $\dfrac1@m\left(@a\right)=@W$이다.' + ('' if all_ else r' 따라서 구하는 확률은 $1-@W=@V$이다.'); s = s.replace('@W', F(V if all_ else 1 - V))
    return pq(g, O(locals(), v=f, lv=[3, 4, 3][f], q=q, val=V, **PQ, w=w, sol=s, key='뽑은 카드에 따라 경우를 나누어 더한다.', app='카드마다 동전을 던지는 횟수가 다르다.'))


@tpl(G3, A2, CP, 4, '알고 맞힌 확률과 찍어 맞힌 확률', sa=True, w=1.0)
def guessprob(g):
    m = g.choice([2, 4, 5]); p = g.choice([Fr(1, 2), Fr(3, 5), Fr(7, 10), Fr(4, 5), Fr(2, 3), Fr(3, 4), Fr(2, 5), Fr(1, 3)]); f = g.randrange(3); u = 1 - p; r = Fr(1, m); T_ = p + u * r; kind = 'O 또는 X로 답하는 문제' if m == 2 else f'선택지가 ${m}$개인 객관식 문제'; hd = r'어느 학생이 @{kind}를 풀 때, 답을 알 확률은 $@p$이다. 답을 알면 반드시 맞히고, 답을 모르면 $@m$개 중 하나를 임의로 고른다. 이 학생이 이런 문제 하나를 '; ug = u * r
    if f == 0: V = T_; q = hd + '풀 때, 맞힐 확률은?'; w = [(p, '답을 모르고 맞히는 경우를 빠뜨렸다.', CA), (p + r if p + r < 1 else ug, '답을 모를 확률을 곱하지 않았다.' if p + r < 1 else '답을 모르고 맞힐 확률을 구했다.', MS), (1 - V, '틀릴 확률을 구했다.', DR)]; s = r'답을 알고 맞힐 확률은 $@p$, 모르고 맞힐 확률은 $@u\times@r=@{ug}$이므로 더하면 $@V$이다.'
    elif f == 1: V = p / T_; q = hd + '맞혔을 때, 답을 알고 있었을 확률은?'; w = [(p, '맞혔다는 조건을 쓰지 않았다.', CN), (T_, '문제를 맞힐 확률을 구했다.', DR), (1 - V, '답을 모르고 맞혔을 확률을 구했다.', DR)]; s = r'맞힐 확률은 $@p+@u\times@r=@{T_}$이고, 답을 알고 맞힐 확률은 $@p$이다. 따라서 $@p\div@{T_}=@V$이다.'
    else: V = ug / T_; q = hd + '맞혔을 때, 답을 모르고 있었을 확률은?'; w = [(u, '맞혔다는 조건을 쓰지 않았다.', CN), (ug, '두 사건이 함께 일어날 확률을 구했다.', DR), (1 - V, '답을 알고 있었을 확률을 구했다.', DR), (r, '모를 때 맞힐 확률을 답했다.', DR)]; s = r'맞힐 확률은 $@p+@u\times@r=@{T_}$이고, 답을 모르고 맞힐 확률은 $@{ug}$이다. 따라서 $@{ug}\div@{T_}=@V$이다.'
    return pq(g, O(locals(), v=f, lv=[2, 3, 4][f], q=q, val=V, **PQ, w=w, sol=s, key='맞히는 경우를 알 때와 모를 때로 나눈다.', app='맞혔다는 사실을 알면 전체가 맞힌 경우로 줄어든다.'))
# ── 통계 ────────────────────────────────────────────
def dtable(d, X='X'):
    return table([f'${X}$', *(f'${x}$' for x in d), '합계'], [[f'$\\mathrm{{P}}({X}=x)$', *(M(F(p)) if not isinstance(p, str) else f'${p}$' for p in d.values()), '$1$']])


@tpl(G3, A3, DS, 4, '도형에서 만들어지는 확률변수', sa=True, w=1.2)
def rvgeom(g):
    f = g.randrange(3)
    if f == 0:
        n, dd, nm = g.choice([(4, {1: 4, 2: 2}, '정사각형'), (6, {1: 6, 3: 6, 4: 3}, '정육각형')]); s = g.choice([1, 2, 3]); N = C_(n, 2); d = {k * s * s: Fr(v, N) for k, v in dd.items()}; E, W_ = EV(d); V = E; ks = ', '.join(R(k) for k in d); cs = ', '.join(str(v) for v in dd.values()); k2 = ', '.join(map(str, d)); c, r = 74, 54; P_ = [(c + r * math.cos(2 * math.pi * (i + .5) / n), c - r * math.sin(2 * math.pi * (i + .5) / n)) for i in range(n)]; fig = svg(148, 148, path(P_ + [P_[0]]) + ''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.2" class="pd"/>' for x, y in P_), f'{nm}과 그 꼭짓점')
        return O(locals(), v=0, lv=3, fig=fig, q=r'그림과 같이 한 변의 길이가 $@s$인 @{nm}의 꼭짓점 중에서 임의로 서로 다른 두 점을 택할 때, 두 점 사이의 거리를 확률변수 $X$라 하자. $\mathrm{E}(X^2)$의 값은?', val=V, lo=0, w=[(Fr(sum(d), len(d)), '거리마다 확률이 모두 같다고 보았다.', CF), (s * s, '이웃한 두 점만 생각했다.', CA), (sum(k * s * s * v for k, v in dd.items()), '전체 경우의 수로 나누지 않았다.', MS), (max(d), '가장 긴 거리의 제곱을 답했다.', DR)], sol=r'두 점을 택하는 경우는 $@N$가지이고, 거리가 $@{ks}$인 경우는 차례로 $@{cs}$가지이다. 거리의 제곱은 차례로 $@{k2}$이므로 확률을 곱해 더하면 $\mathrm{E}(X^2)=@V$이다.', key='거리마다 경우의 수를 세어 확률분포를 만든다.', app='$\\mathrm{E}(X^2)$은 거리의 제곱에 확률을 곱해 더한 값이다.')
    if f == 1:
        a, b = g.choice([(3, 4), (6, 8), (5, 12)]); h = isqrt(a * a + b * b); d = Counter()
        n = 3; m = g.choice([2, 3]); k = m + 1; tot = 0; C = Counter()
        pts = [(i, j) for i in range(m + 1) for j in range(2)]; ar = lambda p, q, r: Fr(abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])), 2)
        for t in combinations(pts, 3): C[ar(*t)] += 1
        N = C_(2 * m + 2, 3); C = dict(sorted(C.items())); d = {x: Fr(v, N) for x, v in C.items()}; E, W_ = EV(d); V = E; z = C.get(Fr(0), 0); ks = ', '.join(F(x) for x in C); cs = ', '.join(map(str, C.values())); X = lambda i: 26 + 46 * i; body = [path([(X(0), 24), (X(m), 24), (X(m), 70), (X(0), 70), (X(0), 24)])] + [line(X(i), 24, X(i), 70, 'gr') for i in range(1, m)] + [f'<circle cx="{X(i)}" cy="{24 + 46 * j}" r="3.4" class="pd"/>' for i, j in pts]; fig = svg(X(m) + 26, 94, body, f'한 변의 길이가 1인 정사각형 {m}개를 이어 붙인 직사각형과 {2 * m + 2}개의 점')
        return O(locals(), v=1, lv=4, fig=fig, q=r'그림과 같이 한 변의 길이가 $1$인 정사각형 $@m$개를 이어 붙인 도형에 $@o$개의 꼭짓점이 있다. 이 중에서 임의로 서로 다른 세 점을 택할 때, 세 점을 꼭짓점으로 하는 삼각형의 넓이를 확률변수 $X$라 하자. $\mathrm{E}(X)$의 값은? (단, 세 점이 한 직선 위에 있으면 $X=0$이다.)'.replace('@o', str(2 * m + 2)), val=V, lo=0, w=[(Fr(sum(C), len(C)), '넓이마다 확률이 모두 같다고 보았다.', CF), (V * N / (N - z) if z else V / 2, '한 직선 위에 있는 경우를 전체에서 뺐다.' if z else '넓이에 $\\dfrac12$을 한 번 더 곱했다.', DR), (2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', OM)], sol=r'세 점을 택하는 경우는 $@N$가지이다. 넓이가 $@{ks}$인 경우는 차례로 $@{cs}$가지이므로 $\mathrm{E}(X)=@V$이다.', key='밑변과 높이로 넓이를 나누어 경우의 수를 센다.', app='높이가 언제나 $1$이므로 넓이는 밑변의 길이로 정해진다.')
    n = g.choice([3, 4, 5]); C = Counter(abs(a - b) for a, b in product(range(n), repeat=2) if a != b); 
    N = C_(n, 2); C = {k: n - k for k in range(1, n)}; d = {k: Fr(v, N) for k, v in C.items()}; E, W_ = EV(d); s = g.choice([1, 2, 3]); V = s * E; w0 = g.randrange(2); V = s * s * W_ if w0 else V; ks = ', '.join(str(k * s) for k in C); cs = ', '.join(map(str, C.values())); sE = s * E; M2 = s * s * (W_ + E * E); sW = s * s * W_
    return O(locals(), v=2 + w0, lv=3 + w0, q=r'수직선 위에 $@n$개의 점이 간격 $@s$로 나란히 놓여 있다. 이 중에서 임의로 서로 다른 두 점을 택할 때, 두 점 사이의 거리를 확률변수 $X$라 하자. ' + (r'$\mathrm{V}(X)$의 값은?' if w0 else r'$\mathrm{E}(X)$의 값은?'), val=V, lo=0, w=[(sE if w0 else Fr(s * n, 2), '평균을 답했다.' if w0 else '거리마다 확률이 모두 같다고 보았다.', DR if w0 else CF), (M2 if w0 else M2, '평균의 제곱을 빼지 않았다.' if w0 else '$\\mathrm{E}(X^2)$의 값을 구했다.', MS if w0 else DR), (s * W_ if w0 else E, '간격을 제곱하지 않았다.' if w0 else '간격을 곱하지 않았다.', OM)], sol=r'두 점을 택하는 경우는 $@N$가지이고, 거리가 $@{ks}$인 경우는 차례로 $@{cs}$가지이다. $\mathrm{E}(X)=@{sE}$' + (r'이고 $\mathrm{E}(X^2)=@{M2}$이므로 $\mathrm{V}(X)=@{M2}-@S=@V$이다.'.replace('@S', F(sE * sE)) if w0 else '이다.'), key='거리마다 두 점의 짝이 몇 개인지 센다.', app='가까운 두 점의 짝이 먼 짝보다 많다.')


@tpl(G3, A3, DS, 3, '상금의 기댓값과 공정한 참가비', sa=True, w=1.2)
def rvmoney(g):
    f = g.randrange(3)
    if f == 0:
        N = g.choice([10, 20, 50, 100]); a, b = 1, g.choice([2, 3, 4]); p1, p2 = g.choice([(10000, 2000), (5000, 1000), (20000, 3000), (10000, 1000), (8000, 2000)]); V = Fr(p1 * a + p2 * b, N); r = N - a - b
        if V.denominator > 1 or V < 100: raise Reject
        return O(locals(), v=0, lv=2, q=r'어느 행사에서 $@N$장의 제비 중에 $@{p1}$원을 받는 제비가 $1$장, $@{p2}$원을 받는 제비가 $@b$장 들어 있고 나머지는 받는 돈이 없다. 임의로 한 장의 제비를 뽑을 때, 받는 돈의 기댓값은 몇 원인가?', val=V, lo=1, w=[(Fr(p1 + p2, N), '$@{p2}$원을 받는 제비의 수를 곱하지 않았다.', MS), (Fr(p1 * a + p2 * b, a + b), '당첨 제비의 수로 나누었다.', CF), (Fr(p1 + p2, 2), '두 금액의 평균을 구했다.', CF), (p1 + p2 * b, '전체 제비의 수로 나누지 않았다.', MS)], sol=r'받는 돈을 $X$원이라 하면 $\mathrm{E}(X)=@{p1}\times\dfrac1{@N}+@{p2}\times\dfrac{@b}{@N}=@V$이다. 따라서 $@V$원이다.', key='금액에 확률을 곱해 더한다.', app='받는 돈이 없는 제비는 $0$을 더하는 것과 같다.')
    if f == 1:
        w_, b_ = g.randint(2, 4), g.randint(2, 4); n = w_ + b_; T_ = C_(n, 2); s2, s1 = C_(w_, 2), w_ * b_; k = g.choice([300, 500, 600, 1000, 1200, 1500]); a2, a1 = 2 * k, k; E = Fr(a2 * s2 + a1 * s1, T_); 
        if E.denominator > 1: raise Reject
        V = E; must(V == k * Fr(2 * w_, n))
        return O(locals(), v=1, lv=3, q=r'흰 공 $@{w_}$개와 검은 공 $@{b_}$개가 들어 있는 주머니에서 임의로 두 개의 공을 동시에 꺼내, 꺼낸 흰 공 한 개마다 $@k$원을 받는 게임이 있다. 이 게임을 한 번 하여 받는 돈의 기댓값은 몇 원인가?', val=V, lo=1, w=[(k, '흰 공이 꼭 한 개 나온다고 보았다.', CF), (Fr(k * s1, T_), '흰 공이 두 개인 경우를 빠뜨렸다.', CA), (Fr(k * (s1 + s2), T_), '흰 공이 두 개일 때도 $@k$원을 받는다고 보았다.', DR), (Fr(k * w_, n), '공을 한 개만 꺼내는 것으로 보았다.', DR)], sol=r'받는 돈이 $@{a2}$원일 확률은 $\dfrac{@{s2}}{@{T_}}$, $@{a1}$원일 확률은 $\dfrac{@{s1}}{@{T_}}$이다. 기댓값은 $@{a2}\times\dfrac{@{s2}}{@{T_}}+@{a1}\times\dfrac{@{s1}}{@{T_}}=@V$이므로 $@V$원이다.', key='꺼낸 흰 공의 수에 따라 확률분포를 만든다.', app='흰 공의 수의 기댓값에 한 개당 금액을 곱해도 된다.')
    p, tx = g.choice([(Fr(1, 6), '두 눈의 수가 같으면'), (Fr(1, 6), '두 눈의 수의 합이 $7$이면'), (Fr(1, 9), '두 눈의 수의 합이 $5$이면'), (Fr(1, 9), '두 눈의 수의 합이 $9$이면'), (Fr(1, 4), '두 눈의 수가 모두 짝수이면'), (Fr(1, 9), '두 눈의 수가 모두 $5$ 이상이면'), (Fr(1, 12), '두 눈의 수의 합이 $4$이면')]); fee = g.choice([100, 200, 300, 500]); q0 = 1 - p; V = Fr(fee, 1) / p; net = V - fee
    return O(locals(), v=2, lv=4, q=r'참가비 $@{fee}$원을 내고 한 개의 주사위를 두 번 던져 @{tx} 상금 $a$원을 받고, 그렇지 않으면 아무것도 받지 않는 게임이 있다. 상금에서 참가비를 뺀 금액의 기댓값이 $0$원일 때, 상수 $a$의 값은?', val=V, lo=1, w=[(net, '상금에서 참가비를 두 번 뺐다.', CF), (Fr(fee, 1) / q0, '여사건의 확률을 썼다.', DR), (V + fee, '참가비를 한 번 더 더했다.', SG), (2 * fee, '이길 확률을 $\\dfrac12$로 보았다.', CF)], sol=r'상금을 받을 확률은 $@p$이다. 상금에서 참가비를 뺀 금액의 기댓값은 $a\times@p-@{fee}$이고, 이 값이 $0$이므로 $a=@{fee}\div@p=@V$이다.', key='받는 돈의 기댓값이 참가비와 같으면 공정한 게임이다.', app='참가비는 결과와 관계없이 언제나 낸다.')


@tpl(G3, A3, DS, 4, '확률에 문자가 있는 분산의 최댓값', sa=True, w=1.0)
def varmax(g):
    f = g.randrange(2); x, y = g.choice([(1, 2), (1, 3), (2, 4), (1, 4), (2, 3), (2, 6), (3, 6), (1, 5)]); m, n = g.choice([(1, 1), (2, 1), (1, 2), (3, 1), (1, 3)]); e1, e2 = m * x + n * y, m * x * x + n * y * y; a = Fr(e2, 2 * e1 * e1); hi = Fr(1, m + n)
    if not 0 < a < hi: raise Reject
    V = Fr(e2 * e2, 4 * e1 * e1) if f == 0 else a; S_ = lambda k, v: co(k, v, True); tb = table(['$X$', '$0$', f'${x}$', f'${y}$', '합계'], [['$\\mathrm{P}(X=x)$', f'$1-{S_(m + n, "a")}$', f'${S_(m, "a")}$', f'${S_(n, "a")}$', '$1$']]); must(close(max((e2 * t - (e1 * t)**2) for t in [float(hi) * i / 20000 for i in range(1, 20000)]), Fr(e2 * e2, 4 * e1 * e1), 1e-4))
    if V.denominator > 60: raise Reject
    vm = Fr(e2 * e2, 4 * e1 * e1); s2 = e1 * e1
    return O(locals(), v=f, fig=tb, q=r'확률변수 $X$의 확률분포를 표로 나타내면 다음과 같다. $\mathrm{V}(X)$가 최대일 때, ' + (r'$\mathrm{V}(X)$의 값은?' if f == 0 else r'상수 $a$의 값은?') + r' (단, $0<a<@{hi}$이다.)', val=V, lo=0, w=[(a if f == 0 else vm, '최대가 되는 $a$의 값을 답했다.' if f == 0 else '$\\mathrm{V}(X)$의 최댓값을 답했다.', DR), (Fr(e2, 2 * e1) if f == 0 else Fr(e2, e1 * e1), '최대일 때의 $\\mathrm{E}(X)$를 답했다.' if f == 0 else '축의 위치를 구할 때 $2$로 나누지 않았다.', DR if f == 0 else OM), (2 * vm if f == 0 else hi / 2, '최대일 때의 $\\mathrm{E}(X^2)$을 답했다.' if f == 0 else '$a$의 범위의 가운데 값을 답했다.', DR)], sol=r'$\mathrm{E}(X)=@A,\; \mathrm{E}(X^2)=@B$이므로 $\mathrm{V}(X)=@B-@C$이다. 이 이차함수는 $a=@a$일 때 최댓값 $@{vm}$을 갖는다.'.replace('@A', S_(e1, 'a')).replace('@B', S_(e2, 'a')).replace('@C', S_(s2, 'a^2')), key='$\\mathrm{V}(X)=\\mathrm{E}(X^2)-\\{\\mathrm{E}(X)\\}^2$은 $a$에 대한 이차함수이다.', app='축이 $a$의 범위 안에 있는지 확인한다.')


@tpl(G3, A3, DS, 4, '이항분포에서 확률이 가장 큰 값', sa=True, w=1.1)
def binrange(g):
    f = g.randrange(3); p = g.choice([Fr(1, 2), Fr(1, 3), Fr(2, 3), Fr(1, 4), Fr(3, 4), Fr(1, 5), Fr(2, 5), Fr(1, 6)]); u = 1 - p
    if f == 0:
        n = g.randint(8, 40); m = (n + 1) * p
        if m.denominator == 1 or p == u: raise Reject
        V = int(m); pr = [C_(n, k) * p**k * u**(n - k) for k in range(n + 1)]; must(max(range(n + 1), key=lambda k: pr[k]) == V); n1 = n + 1; e = n * p
        return O(locals(), v=0, lv=5, q=r'확률변수 $X$가 이항분포 $\mathrm{B}\left(@n,@p\right)$를 따를 때, $\mathrm{P}(X=k)$가 최대가 되는 정수 $k$의 값은?', val=V, lo=0, w=[(V + 1, '크기가 바뀌는 곳을 하나 뒤로 보았다.', BDX), (V - 1, '크기가 바뀌는 곳을 하나 앞으로 보았다.', BDX), (n - V if n != 2 * V else n, '성공할 확률과 실패할 확률을 바꾸었다.' if n != 2 * V else '시행 횟수를 답했다.', DR), (Fr(n, 2) if n % 2 == 0 else 0, '확률이 $\\dfrac12$일 때의 값을 답했다.', CF)], sol=r'$\dfrac{\mathrm{P}(X=k+1)}{\mathrm{P}(X=k)}=\dfrac{@n-k}{k+1}\times@o$이다. 이 값이 $1$보다 크면 $k<@z$이므로 $k=@W$까지는 다음 확률이 더 커지고 그 뒤로는 작아진다. 따라서 최대가 되는 $k$는 $@V$이다.'.replace('@o', F(p / u)).replace('@z', F(m - 1)).replace('@W', str(V - 1)), key='이웃한 두 확률의 비가 $1$보다 큰지 작은지를 본다.', app='평균 $@e$에 가까운 정수임을 확인한다.')
    if f == 1:
        n = g.randint(3, 6); j = g.randrange(2); V = 1 - u**n - (n * p * u**(n - 1) if j else 0); E, W_ = n * p, n * p * u
        if V.denominator > 800: raise Reject
        return O(locals(), v=1, lv=4, q=r'이항분포 $\mathrm{B}(n,p)$를 따르는 확률변수 $X$에 대하여 $\mathrm{E}(X)=@E,\; \mathrm{V}(X)=@{W_}$일 때, $\mathrm{P}(X\ge@J)$의 값은?'.replace('@J', str(j + 1)), val=V, **PQ, w=[(1 - V, '여사건의 확률을 구했다.', DR), (1 - u**n if j else n * p * u**(n - 1), '$X=1$인 경우를 빼지 않았다.' if j else '$X=1$인 경우만 구했다.', CN), (1 - p**n, '성공할 확률과 실패할 확률을 바꾸었다.', DR)], sol=r'$1-p=\dfrac{\mathrm{V}(X)}{\mathrm{E}(X)}=@u$이므로 $p=@p,\; n=@n$이다. $\mathrm{P}(X\ge@J)=1-@Z=@V$이다.'.replace('@J', str(j + 1)).replace('@Z', (f'\\left({F(u)}\\right)^{n}' + (f'-{n}\\times{F(p)}\\times\\left({F(u)}\\right)^{n - 1}' if j else ''))), key='평균과 분산의 비에서 $1-p$를 먼저 구한다.', app='$X$가 작은 쪽의 확률을 전체에서 뺀다.')
    a = g.choice([2, 3, 4]); n = g.randint(2, 12) * p.denominator * (1 if p.denominator < 5 else 1); E, W_ = n * p, n * p * u; V = W_ + E * E; b = g.randint(1, 5); cc = g.randrange(2); V = a * a * W_ if cc else V
    if V.denominator > 1 or V > 900: raise Reject
    aE = a * E + b
    return O(locals(), v=2, lv=3, q=r'확률변수 $X$가 이항분포 $\mathrm{B}\left(n,@p\right)$를 따르고 $\mathrm{E}(@aX+@b)=@{aE}$일 때, ' + (r'$\mathrm{V}(@aX+@b)$의 값은?' if cc else r'$\mathrm{E}(X^2)$의 값은?'), val=V, lo=0, w=[(a * W_ if cc else E * E, '$@a$를 제곱하지 않았다.' if cc else '분산을 더하지 않았다.', OM if cc else MS), (W_, '$\\mathrm{V}(X)$의 값을 답했다.', DR), (a * a * W_ + b if cc else E * E - W_, '상수항을 더했다.' if cc else '분산을 더하지 않고 뺐다.', CF if cc else SG), (n, '$n$의 값을 답했다.', DR)], sol=r'$@a\mathrm{E}(X)+@b=@{aE}$에서 $\mathrm{E}(X)=@E$이므로 $n=@n$이다. $\mathrm{V}(X)=@n\times@p\times@u=@{W_}$이므로 ' + (r'$\mathrm{V}(@aX+@b)=@a^2\times@{W_}=@V$이다.' if cc else r'$\mathrm{E}(X^2)=@{W_}+@E^2=@V$이다.'), key='평균에서 $n$을 구한 뒤 분산을 구한다.', app='$\\mathrm{V}(aX+b)=a^2\\mathrm{V}(X)$이다.')


BDX = '경계 확인'
ZR = {'0.5': '0.19', '1': '0.34', '1.5': '0.43', '2': '0.48'}


@tpl(G3, A3, NM, 4, '정규분포와 조건부확률', sa=True, w=1.2)
def normcond(g):
    f = g.randrange(2); it, u, m, sd = g.choice([('어느 농장에서 수확한 감자 한 개의 무게', 'g', g.choice([150, 180, 200, 240]), g.choice([10, 20, 30])), ('어느 고등학교 학생의 하루 운동 시간', '분', g.choice([40, 50, 60]), g.choice([8, 10, 12])), ('어느 회사에서 만든 전지 한 개의 수명', '시간', g.choice([400, 500, 600]), g.choice([20, 40, 50])), ('어느 시험에 응시한 학생의 점수', '점', g.choice([60, 65, 70]), g.choice([6, 8, 10]))]); q0 = lambda z: Fr(ZR[z]); hf = Fr(1, 2); X = lambda s, z: int(m + s * Fr(z) * sd)
    nt = lambda *zs: '(단, $Z$가 표준정규분포를 따르는 확률변수일 때, $' + ',\\; '.join(f'\\mathrm{{P}}(0\\le Z\\le{z})={ZR[z]}' for z in sorted(set(zs), key=float)) + '$로 계산한다.)'; hd = J(it, '은/는') + r' 평균이 $@m$' + u + r', 표준편차가 $@{sd}$' + u + r'인 정규분포를 따른다. '; ob = {'g': '감자 한 개의 무게', '분': '학생 한 명의 하루 운동 시간', '시간': '전지 한 개의 수명', '점': '학생 한 명의 점수'}[u]; obj = J(ob, '이/가')
    if f == 0:
        s1, z1 = g.choice([(1, '0.5'), (1, '1'), (-1, '0.5'), (-1, '1'), (-1, '1.5'), (0, '0')]); s2, z2 = g.choice([(1, '1'), (1, '1.5'), (1, '2')])
        if s1 * Fr(z1) >= Fr(z2): raise Reject
        t = lambda s, z: hf if s == 0 else hf - s * q0(z); A_, B_ = t(s1, z1), t(s2, z2); V = B_ / A_; k, l = X(s1, z1), X(s2, z2); fz = lambda s, z: '0' if s == 0 else ('-' if s < 0 else '') + z; Y1, Y2 = fz(s1, z1), fz(s2, z2); a1, b1 = f'{float(A_):g}', f'{float(B_):g}'; zs = [z for z in (z1, z2) if z != '0']
        return pqn(g, O(locals(), v=0, q=hd + r'임의로 고른 @{obj} $@k$' + u + r' 이상일 때, 그 값이 $@l$' + u + ' 이상일 확률은?', val=V, **PQ, w=[(B_, '조건을 쓰지 않았다.', CN), ((A_ - B_) / A_, '여사건의 확률을 구했다.', DR), (A_, '조건이 되는 사건의 확률을 구했다.', DR), (q0(z2), '$0$부터의 확률을 그대로 답했다.', '구간 오류')], sol=r'$\mathrm{P}(X\ge@k)=\mathrm{P}(Z\ge@{Y1})=@{a1},\; \mathrm{P}(X\ge@l)=\mathrm{P}(Z\ge@{Y2})=@{b1}$이다. $@l>@k$이므로 구하는 확률은 $\dfrac{@{b1}}{@{a1}}=@V$이다.', key='두 확률을 표준화해 구한 뒤 나눈다.', app='$@l$ 이상이면 언제나 $@k$ 이상이므로 두 사건의 교사건은 뒤의 사건이다.'), nt(*zs))
    r = g.choice([20, 30, 40, 50, 60, 70, 80]); pa, pb = Fr(r, 100), Fr(100 - r, 100); z1, z2 = g.sample(['0.5', '1', '1.5', '2'], 2); sa, sb = g.choice([(1, 1), (-1, 1), (1, -1)]); c = g.choice([60, 65, 70, 75, 80]); s1, s2 = g.choice([4, 6, 8, 10]), g.choice([4, 6, 8, 10]); m1, m2 = c - sa * Fr(z1) * s1, c - sb * Fr(z2) * s2; A_, B_ = hf - sa * q0(z1), hf - sb * q0(z2); T_ = pa * A_ + pb * B_; V = pa * A_ / T_; j1, j2 = pa * A_, pb * B_; d = lambda v: f'{float(v):g}'; a1, b1, ja, jb, tt = map(d, (A_, B_, j1, j2, T_)); y1, y2 = ('' if sa > 0 else '-') + z1, ('' if sb > 0 else '-') + z2; ask = g.randrange(2)
    if m1.denominator > 1 or m2.denominator > 1 or V.denominator > 120 or max(m1 + 2 * s1, m2 + 2 * s2) > 100: raise Reject
    V = V if ask == 0 else T_
    return pqn(g, O(locals(), v=1 + ask, lv=5 - ask, q=r'어느 시험에 응시한 학생의 @r%는 $\mathrm A$ 학교 학생이고 나머지는 $\mathrm B$ 학교 학생이다. $\mathrm A$ 학교 학생의 점수는 평균이 $@{m1}$점, 표준편차가 $@{s1}$점인 정규분포를, $\mathrm B$ 학교 학생의 점수는 평균이 $@{m2}$점, 표준편차가 $@{s2}$점인 정규분포를 따른다. 응시한 학생 중 임의로 고른 한 명의 점수가 $@c$점 이상' + ('일 때, 이 학생이 $\\mathrm A$ 학교 학생일 확률은?' if ask == 0 else '일 확률은?'), val=V, **PQ, w=[(pa if ask == 0 else (A_ + B_) / 2, '점수에 대한 정보를 쓰지 않았다.' if ask == 0 else '두 학교의 학생 수가 같다고 보았다.', CN if ask == 0 else CF), (A_ if ask == 0 else j1, '조건과 구하는 사건을 바꾸었다.' if ask == 0 else '$\\mathrm A$ 학교 학생인 경우만 구했다.', DR if ask == 0 else CA), (j1 if ask == 0 else 1 - T_, '두 사건이 함께 일어날 확률을 구했다.' if ask == 0 else '여사건의 확률을 구했다.', DR), (1 - V if ask == 0 else j2, '$\\mathrm B$ 학교 학생일 확률을 구했다.' if ask == 0 else '$\\mathrm B$ 학교 학생인 경우만 구했다.', DR if ask == 0 else CA)], sol=r'$\mathrm A$ 학교 학생의 점수가 $@c$점 이상일 확률은 $\mathrm{P}(Z\ge@{y1})=@{a1}$, $\mathrm B$ 학교 학생은 $\mathrm{P}(Z\ge@{y2})=@{b1}$이다. 전체에서 점수가 $@c$점 이상일 확률은 $@{ja}+@{jb}=@{tt}' + (r'$이므로 구하는 확률은 $\dfrac{@{ja}}{@{tt}}=@V$이다.' if ask == 0 else r'=@V$이다.'), key='학교마다 표준화해 확률을 구한다.', app='두 학교의 학생 비율을 곱해 더한다.'), nt(z1, z2))


def pqn(g, r, note):
    """확률 문항을 필요하면 p+q 꼴로 바꾼 뒤 표준정규분포의 값을 단서로 붙인다"""
    r = pq(g, r); r['q'] = (r['q'][:-1] + ' 또 ' + note[1:].replace('단, ', '') .replace('$로 계산한다.)', '$로 계산한다.)') if r['q'].endswith('자연수이다.)') else r['q'] + ' ' + note); return r


@tpl(G3, A3, NM, 4, '기준에 드는 제품의 개수', sa=True, w=1.1)
def normbin(g):
    f = g.randrange(3); it, u, m, sd, nm = g.choice([('어느 공장에서 만든 볼트 한 개의 길이', 'mm', g.choice([40, 50, 60]), g.choice([2, 4]), '볼트'), ('어느 농장에서 수확한 귤 한 개의 무게', 'g', g.choice([80, 90, 100]), g.choice([6, 8, 10]), '귤'), ('어느 회사에서 만든 양초 한 개의 타는 시간', '분', g.choice([120, 150, 180]), g.choice([4, 6, 8]), '양초')]); z = g.choice(['0.5', '1', '1.5', '2']); q0 = Fr(ZR[z]); hf = Fr(1, 2); k = int(m + Fr(z) * sd); lo_ = int(m - Fr(z) * sd); tw = g.randrange(2); p = 2 * q0 if tw else hf - q0; cd = r'$@{lo_}$' + u + r' 이상 $@k$' + u + ' 이하인' if tw else r'$@k$' + u + ' 이상인'; n = g.choice([50, 100, 200, 300, 400, 500, 1000] if f != 1 else [625, 2500, 10000]); zz = f'\\mathrm{{P}}(-{z}\\le Z\\le{z})=2\\times{ZR[z]}' if tw else f'\\mathrm{{P}}(Z\\ge{z})=0.5-{ZR[z]}'; ps = f'{float(p):g}'; us = f'{float(1 - p):g}'; hd = J(it, '은/는') + r' 평균이 $@m$' + u + r', 표준편차가 $@{sd}$' + u + r'인 정규분포를 따른다. '; nt = r' (단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(0\le Z\le@z)=' + ZR[z] + '$로 계산한다.)'
    E = n * p; W_ = n * p * (1 - p); kw = '무게가' if u == 'g' else '길이가' if u == 'mm' else '타는 시간이'
    if f < 2:
        V = E if f == 0 else W_
        if V.denominator > 1: raise Reject
        return O(locals(), v=f, lv=3 + f, q=hd + r'이 중에서 임의로 고른 @{nm} $@n$개 중 @{kw} '.replace('@{nm}', nm).replace('@{kw}', kw) + cd + r' 것의 개수를 확률변수 $Y$라 할 때, ' + (r'$\mathrm{E}(Y)$의 값은?' if f == 0 else r'$\mathrm{V}(Y)$의 값은?') + nt, val=V, lo=0, w=[(n * (1 - p) if f == 0 else E, '기준에 들지 않는 것의 개수를 구했다.' if f == 0 else '평균을 답했다.', DR), (n * q0 if f == 0 else n * q0 * (1 - q0), '$0$부터의 확률을 그대로 썼다.', '구간 오류'), (W_ if f == 0 else n * p * p, '분산을 답했다.' if f == 0 else '$1-p$ 대신 $p$를 곱했다.', DR if f == 0 else OM)], sol=r'한 개가 기준에 들 확률은 $@{zz}=@{ps}$이다. $Y$는 이항분포 $\mathrm{B}(@n,\,@{ps})$를 따르므로 ' + (r'$\mathrm{E}(Y)=@n\times@{ps}=@V$이다.' if f == 0 else r'$\mathrm{V}(Y)=@n\times@{ps}\times@{us}=@V$이다.'), key='한 개가 기준에 들 확률을 구하면 이항분포가 된다.', app='정규분포의 표준편차와 $Y$의 표준편차를 헷갈리지 않는다.')
    s2 = g.randrange(2); c = m; n = g.choice([3, 4, 5]); j = g.randint(1, n - 1); V = Fr(C_(n, j), 2**n); ab = '이상' if s2 else '이하'
    return pq(g, O(locals(), v=2, lv=3, q=hd + r'이 중에서 임의로 고른 @{nm} $@n$개 중 @{kw} $@m$'.replace('@{nm}', nm).replace('@{kw}', kw) + u + r' @{ab}인 것이 정확히 $@j$개일 확률은?', val=V, **PQ, w=[(Fr(1, 2**n), '어느 것이 기준에 드는지 고르지 않았다.', MS), (Fr(j, n), '개수의 비율을 답했다.', CF), (Fr(1, 2), '한 개가 기준에 들 확률을 답했다.', DR), (1 - V, '여사건의 확률을 구했다.', DR)], sol=r'정규분포 곡선은 평균에 대하여 대칭이므로 한 개가 평균 $@m$' + u + r' @{ab}일 확률은 $\dfrac12$이다. 따라서 구하는 확률은 $@c\left(\dfrac12\right)^@n=@V$이다.'.replace('@c', cC(n, j)), key='평균보다 크거나 작을 확률은 각각 $\\dfrac12$이다.', app='표준편차의 값은 필요하지 않다.'))


@tpl(G3, A3, NM, 4, '구간을 옮길 때의 확률', sa=True, w=1.1)
def normwin(g):
    f = g.randrange(3); m = g.randint(10, 60); sd = g.choice([2, 4, 6, 8, 10]); 
    if f == 0:
        k = 2 * g.randint(2, 10); V = m - k // 2; up = V + k
        return O(locals(), v=0, lv=3, q=r'정규분포 $\mathrm{N}(@m,@{sd}^2)$을 따르는 확률변수 $X$에 대하여 함수 $f(t)=\mathrm{P}(t\le X\le t+@k)$가 최댓값을 갖도록 하는 실수 $t$의 값은?', val=V, lo=-99, w=[(m, '구간의 왼쪽 끝을 평균으로 보았다.', CF), (m - k, '구간의 오른쪽 끝을 평균으로 보았다.', CF), (m + k // 2, '구간의 오른쪽 끝의 값을 답했다.', DR), (m - sd, '평균에서 표준편차를 뺐다.', CF)], sol=r'정규분포 곡선은 평균 $@m$에 대하여 대칭이고 평균에서 멀어질수록 낮아진다. 길이가 $@k$로 일정한 구간의 확률은 구간의 가운데가 평균일 때 최대이므로 $\dfrac{t+(t+@k)}2=@m$에서 $t=@V$이다.', key='구간의 가운데가 평균과 같을 때 확률이 최대이다.', app='표준편차는 최대가 되는 위치에 영향을 주지 않는다.')
    if f == 1:
        a = g.randint(1, 9); k = 2 * m; b = 2 * m - a; c, d = g.choice([(1, 0), (2, 1), (2, -1), (3, 2), (1, 3), (3, -1)]); # P(X<=a) = P(X>=c x + d)
        t = Fr(b - d, c)
        if t.denominator > 1 or t == a: raise Reject
        V = t; e = P([c, d], 'k')
        if c == 1 and d == 0: e = 'k'
        return O(locals(), v=1, lv=3, q=r'정규분포 $\mathrm{N}(@m,@{sd}^2)$을 따르는 확률변수 $X$에 대하여 $\mathrm{P}(X\le@a)=\mathrm{P}(X\ge@e)$일 때, 상수 $k$의 값은?', val=V, lo=-99, w=[(b if t != b else m, '$@e$의 값을 답했다.' if t != b else '평균을 답했다.', DR), (Fr(a - d, c), '두 값이 서로 같다고 보았다.', CF), (Fr(m - d, c), '$@e$를 평균으로 보았다.' if c > 1 or d else FILL, CF)], sol=r'두 확률이 같으므로 $@a$와 $@e$는 평균 $@m$에 대하여 대칭이다. $\dfrac{@a+(@e)}2=@m$에서 $@e=@b$이므로 $k=@V$이다.'.replace('(k)', 'k'), key='평균에 대하여 대칭인 두 값의 평균은 정규분포의 평균과 같다.', app='곡선을 그려 넓이가 같은 두 끝을 표시한다.')
    a = g.randint(1, 4); b = g.randint(1, 4); s1, s2 = g.choice([(2, 4), (3, 6), (4, 2), (6, 3), (2, 6), (5, 10), (4, 8)]); m1, m2 = g.randint(10, 40), g.randint(10, 60); z = g.choice([Fr(1, 2), 1, Fr(3, 2), 2]); x1 = m1 + z * s1; V = m2 - z * s2 if g.randrange(2) else m2 + z * s2; op = V > m2
    if V.denominator > 1 if isinstance(V, Fr) else False: raise Reject
    if Fr(x1).denominator > 1 or Fr(V).denominator > 1: raise Reject
    x1, V = int(x1), int(V); zf = F(Fr(z))
    return O(locals(), v=2, lv=3, q=r'두 확률변수 $X, Y$가 각각 정규분포 $\mathrm{N}(@{m1},@{s1}^2),\; \mathrm{N}(@{m2},@{s2}^2)$을 따른다. $\mathrm{P}(X\ge@{x1})=\mathrm{P}(Y@Ok)$일 때, 상수 $k$의 값은?'.replace('@O', r'\ge ' if op else r'\le '), val=V, lo=-99, w=[(2 * m2 - V, '부등호의 방향을 반대로 보았다.', SG), (m2 + (x1 - m1) * (1 if op else -1), '표준편차가 다른 것을 생각하지 않았다.', ZE), (x1, '두 값이 서로 같다고 보았다.', CF)], sol=r'$\mathrm{P}(X\ge@{x1})=\mathrm{P}\left(Z\ge\dfrac{@{x1}-@{m1}}{@{s1}}\right)=\mathrm{P}(Z\ge@{zf})$이다. $\dfrac{k-@{m2}}{@{s2}}=@H$이어야 하므로 $k=@V$이다.'.replace('@H', ('' if op else '-') + zf), key='두 확률변수를 각각 표준화해 비교한다.', app='부등호의 방향이 다르면 표준화한 값의 부호가 반대가 된다.')


@tpl(G3, A3, ES, 4, '오차를 줄이는 표본의 크기', sa=True, w=1.1)
def sampleerr(g):
    f = g.randrange(3); sd = g.choice([4, 5, 6, 8, 10, 12, 15, 20])
    if f == 0:
        r = g.randint(4, 14); lv_, zc = g.choice([(95, Fr(196, 100)), (99, Fr(258, 100))]); c = zc * sd / r; V = r * r; cs = f'{float(c):g}'; zs = f'{float(zc):g}'; pr = '0.95' if lv_ == 95 else '0.99'
        if (c * 1000).denominator > 1: raise Reject
        return O(locals(), v=0, q=r'표준편차가 $@{sd}$인 정규분포를 따르는 모집단에서 크기가 $n$인 표본을 임의추출하여 구한 표본평균을 $\overline X$, 모평균을 $m$이라 하자. $\mathrm{P}(|\overline X-m|\le@{cs})\ge@{pr}$를 만족시키는 자연수 $n$의 최솟값은? (단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(|Z|\le@{zs})=@{pr}$로 계산한다.)', val=V, lo=1, w=[(r, '표본의 크기의 제곱근을 답했다.', OM), (4 * V, '신뢰구간의 길이를 오차로 보았다.', CF), (math.ceil(Fr(sd, 1) / c)**2, '$@{zs}$를 곱하지 않았다.', MS), (V - 1, FILL, OM)], sol=r'$\overline X$는 평균이 $m$, 표준편차가 $\dfrac{@{sd}}{\sqrt n}$인 정규분포를 따른다. $\dfrac{@{cs}\sqrt n}{@{sd}}\ge@{zs}$이어야 하므로 $\sqrt n\ge@r$이다. 따라서 $n$의 최솟값은 $@V$이다.', key='오차의 한계를 표본평균의 표준편차로 나누어 표준화한다.', app='오차를 절반으로 줄이려면 표본의 크기가 네 배가 되어야 한다.')
    if f == 1:
        a, b = g.choice([(1, 2), (1, 3), (1, 4), (2, 3), (3, 4), (2, 5), (1, 5)]); n1 = a * a * g.choice([1, 2, 4, 5, 9]); V = n1 * b * b // (a * a); up = g.randrange(2); wd = {2: '두', 3: '세', 4: '네', 5: '다섯'}
        frac = F(Fr(a, b))
        if n1 < 4 or V > 900: raise Reject
        return O(locals(), v=1, lv=3, q=r'정규분포를 따르는 모집단에서 크기가 $@{n1}$인 표본을 임의추출하여 구한 표본평균의 표준편차를 $s$라 하자. 표본평균의 표준편차가 $@{frac}s$가 되도록 하는 표본의 크기는?', val=V, lo=1, w=[(Fr(n1 * b, a), '표준편차가 표본의 크기에 반비례한다고 보았다.', CF), (Fr(n1 * a, b), '표본의 크기에 비례한다고 보았다.', CF), (Fr(n1 * a * a, b * b), '비를 거꾸로 썼다.', DR), (V - n1, '늘어난 크기만 답했다.', DR)], sol=r'모표준편차를 $\sigma$라 하면 $s=\dfrac{\sigma}{\sqrt{@{n1}}}$이다. $\dfrac{\sigma}{\sqrt n}=@{frac}\times\dfrac{\sigma}{\sqrt{@{n1}}}$에서 $n=@{n1}\times\left(@h\right)^2=@V$이다.'.replace('@h', F(Fr(b, a))), key='표본평균의 표준편차는 표본의 크기의 제곱근에 반비례한다.', app='모표준편차의 값을 몰라도 비만으로 구한다.')
    r = g.choice([2, 3, 4, 5]); n = r * r; m = g.randint(5, 30) * 4; z = g.choice([Fr(1, 2), 1, Fr(3, 2), 2]); a = m + z * sd; V = m + z * Fr(sd, r); s2 = g.randrange(2); V = m - z * Fr(sd, r) if s2 else V
    if Fr(a).denominator > 1 or Fr(V).denominator > 1: raise Reject
    a, V = int(a), int(V); se = F(Fr(sd, r)); o = r'\le' if s2 else r'\ge'; zf = F(Fr(z)); zg = ('-' if s2 else '') + zf
    return O(locals(), v=2, q=r'정규분포 $\mathrm{N}(@m,@{sd}^2)$을 따르는 확률변수 $X$와 이 모집단에서 크기가 $@n$인 표본을 임의추출하여 구한 표본평균 $\overline X$에 대하여 $\mathrm{P}(X\ge@a)=\mathrm{P}(\overline X@o k)$일 때, 상수 $k$의 값은?', val=V, lo=0, w=[(2 * m - a if s2 else a, '표본평균의 표준편차를 모표준편차와 같다고 보았다.', CF), (2 * m - V, '부등호의 방향을 반대로 보았다.', SG), (m + (-1 if s2 else 1) * Fr(z) * Fr(sd, n), '표본의 크기의 제곱근 대신 표본의 크기로 나누었다.', OM)], sol=r'$\mathrm{P}(X\ge@a)=\mathrm{P}(Z\ge@{zf})$이다. $\overline X$의 표준편차는 $\dfrac{@{sd}}{\sqrt{@n}}=@{se}$이므로 $\dfrac{k-@m}{@{se}}=@{zg}$이어야 한다. 따라서 $k=@V$이다.', key='$X$와 $\\overline X$를 각각 표준화한다.', app='표본평균은 평균 둘레에 더 모여 있다.')


@tpl(G3, A3, ES, 4, '두 표본으로 구한 신뢰구간', sa=True, w=1.1)
def cicompare(g):
    f = g.randrange(3); lv_, zc = g.choice([(95, Fr(196, 100)), (99, Fr(258, 100))]); zs = f'{float(zc):g}'; pr = '0.95' if lv_ == 95 else '0.99'; nt = r' (단, $Z$가 표준정규분포를 따르는 확률변수일 때, $\mathrm{P}(|Z|\le@{zs})=@{pr}$로 계산한다.)'; d = lambda v: f'{float(v):g}'
    if f == 0:
        r = g.choice([4, 5, 7, 8, 10]); n = r * r; sd = r * g.choice([Fr(1, 2), 1, 2, 5]); x = g.randint(20, 90); h = zc * Fr(sd) / r; a, b = d(x - h), d(x + h); V = sd
        if Fr(sd).denominator > 1: raise Reject
        V = int(sd); L = d(2 * h)
        return O(locals(), v=0, q=r'정규분포 $\mathrm{N}(m,\sigma^2)$을 따르는 모집단에서 크기가 $@n$인 표본을 임의추출하여 구한 모평균 $m$에 대한 신뢰도 @{lv_}%의 신뢰구간이 $@a\le m\le@b$일 때, $\sigma$의 값은?' + nt, val=V, lo=0, w=[(2 * V, '신뢰구간의 길이에서 $2$를 빠뜨렸다.', OM), (Fr(sd, r), '표본평균의 표준편차를 답했다.', DR), (x, '표본평균의 값을 답했다.', DR), (Fr(sd) * r, '$\\sqrt{@n}$ 대신 $@n$을 곱했다.', OM)], sol=r'신뢰구간의 길이는 $@b-@a=@L$이고, 이는 $2\times@{zs}\times\dfrac{\sigma}{\sqrt{@n}}$와 같다. 따라서 $\sigma=@V$이다.', key='신뢰구간의 길이는 표본평균과 관계없이 정해진다.', app='양 끝의 차를 먼저 구한다.')
    if f == 1:
        r1, r2 = g.choice([(4, 8), (5, 10), (3, 6), (6, 9), (4, 12), (10, 5), (8, 4), (6, 4), (5, 15)]); n1, n2 = r1 * r1, r2 * r2; sd = g.choice([10, 20, 30, 40, 50]); x1 = g.randint(40, 90); h1, h2 = zc * Fr(sd, r1), zc * Fr(sd, r2); df = h2 - h1; x2 = x1 + g.randint(-6, 6)
        # a = x1-h1, c = x2-h2; c-a 가 주어지면 x2-x1
        t = x2 - h2 - (x1 - h1); V = abs(x2 - x1)
        if V == 0 or (t * 1000).denominator > 1: raise Reject
        ts = d(t); hh1, hh2 = d(h1), d(h2)
        if len(hh1) > 6 or len(hh2) > 6 or t <= 0: raise Reject
        sg = x2 - x1; V = sg; dh = d(h1 - h2)
        return O(locals(), v=1, lv=5, q=r'모표준편차가 $@{sd}$인 정규분포를 따르는 모집단에서 크기가 $@{n1}$인 표본을 임의추출하여 구한 표본평균이 $\overline{x_1}$, 모평균 $m$에 대한 신뢰도 @{lv_}%의 신뢰구간이 $a\le m\le b$이다. 같은 모집단에서 크기가 $@{n2}$인 표본을 임의추출하여 구한 표본평균이 $\overline{x_2}$, 모평균 $m$에 대한 신뢰도 @{lv_}%의 신뢰구간이 $c\le m\le d$이다. $c-a=@{ts}$일 때, $\overline{x_2}-\overline{x_1}$의 값은?' + nt, val=V, lo=-99, w=[(-V, '두 표본평균을 뺀 순서를 바꾸었다.', SG), (V + 2, FILL, OM), (V - 2, FILL, OM), (V + 1, FILL, OM)], sol=r'$a=\overline{x_1}-@{zs}\times\dfrac{@{sd}}{@{r1}}=\overline{x_1}-@{hh1}$이고 $c=\overline{x_2}-@{zs}\times\dfrac{@{sd}}{@{r2}}=\overline{x_2}-@{hh2}$이다. $c-a=\overline{x_2}-\overline{x_1}+@D=@{ts}$이므로 $\overline{x_2}-\overline{x_1}=@V$이다.'.replace('+@D', ('+' if h1 > h2 else '-') + d(abs(h1 - h2))), key='신뢰구간의 왼쪽 끝을 표본평균과 표본의 크기로 나타낸다.', app='표본의 크기가 다르면 신뢰구간의 폭도 다르다.')
    a, b = g.choice([(1, 2), (2, 1), (2, 3), (3, 2), (1, 3), (3, 1), (3, 4)]); n1 = b * b * g.choice([1, 2, 4, 9, 25]); 
    # (b-a 길이1):(길이2) = a:b → n2 = n1 a²/b²
    n2 = n1 * a * a // (b * b); V = n2
    if n1 < 9 or n2 < 4: raise Reject
    return O(locals(), v=2, lv=3, q=r'정규분포를 따르는 모집단에서 크기가 $@{n1}$인 표본을 임의추출하여 구한 모평균에 대한 신뢰도 @{lv_}%의 신뢰구간의 길이를 $l_1$, 크기가 $n$인 표본을 임의추출하여 구한 모평균에 대한 신뢰도 @{lv_}%의 신뢰구간의 길이를 $l_2$라 하자. $l_1:l_2=@a:@b$일 때, $n$의 값은?', val=V, lo=1, w=[(Fr(n1 * b * b, a * a), '비를 거꾸로 썼다.', DR), (Fr(n1 * a, b), '신뢰구간의 길이가 표본의 크기에 반비례한다고 보았다.', CF), (Fr(n1 * b, a), '신뢰구간의 길이가 표본의 크기에 비례한다고 보았다.', CF)], sol=r'신뢰도가 같으면 신뢰구간의 길이는 표본의 크기의 제곱근에 반비례한다. $l_1:l_2=\sqrt n:\sqrt{@{n1}}=@a:@b$이므로 $n=@{n1}\times\left(@h\right)^2=@V$이다.'.replace('@h', F(Fr(a, b))), key='신뢰구간의 길이는 $\\dfrac1{\\sqrt n}$에 비례한다.', app='표본이 클수록 신뢰구간이 짧아진다.')


@tpl(G3, A3, ES, 3, '표본평균과 신뢰구간의 참거짓')
def cibogi(g):
    n = g.choice([4, 9, 16, 25, 36, 100]); r = isqrt(n); X_ = '\\overline{X}'
    A = [(f'$\\mathrm{{E}}({X_})$는 모평균과 같다.', 1, '표본평균의 평균은 표본의 크기와 관계없이 모평균과 같다.'),
         (f'표본의 크기가 ${n}$이면 $\\sigma({X_})$는 모표준편차의 $\\dfrac{{1}}{{{n}}}$배이다.', 0, f'$\\sigma({X_})=\\dfrac{{\\sigma}}{{\\sqrt{{{n}}}}}$이므로 $\\dfrac{{1}}{{{r}}}$배이다.'),
         (f'표본의 크기가 ${n}$이면 $\\mathrm{{V}}({X_})$는 모분산의 $\\dfrac{{1}}{{{n}}}$배이다.', 1, f'$\\mathrm{{V}}({X_})=\\dfrac{{\\sigma^2}}{{{n}}}$이다.'),
         (f'표본의 크기를 ${r}$배로 하면 $\\sigma({X_})$는 $\\dfrac{{1}}{{{r}}}$배가 된다.', 0, f'제곱근에 반비례하므로 $\\dfrac{{1}}{{\\sqrt{{{r}}}}}$배가 된다.'),
         ('모집단이 정규분포를 따르면 표본의 크기가 작아도 표본평균은 정규분포를 따른다.', 1, '모집단이 정규분포를 따를 때는 표본의 크기와 관계없이 성립한다.'),
         ('임의추출한 한 표본에서 구한 표본평균은 언제나 모평균과 같다.', 0, '표본평균은 표본에 따라 달라지는 확률변수이다. 그 평균이 모평균과 같을 뿐이다.')]
    B = [('표본의 크기가 같으면 신뢰도 99%의 신뢰구간이 신뢰도 95%의 신뢰구간보다 길다.', 1, '신뢰도가 높을수록 곱하는 값이 $1.96$에서 $2.58$로 커진다.'),
         ('신뢰도가 같으면 표본의 크기가 클수록 신뢰구간이 길다.', 0, '신뢰구간의 길이는 표본의 크기의 제곱근에 반비례하므로 짧아진다.'),
         ('신뢰도가 같으면 표본의 크기를 $4$배로 할 때 신뢰구간의 길이는 $\\dfrac12$배가 된다.', 1, '신뢰구간의 길이는 표본의 크기의 제곱근에 반비례한다.'),
         ('신뢰도 95%의 신뢰구간은 모평균을 반드시 포함한다.', 0, '표본을 여러 번 뽑아 신뢰구간을 만들 때 약 95%가 모평균을 포함한다는 뜻이므로 포함하지 않는 신뢰구간도 있다.'),
         ('표본평균의 값이 달라져도 표본의 크기와 신뢰도가 같으면 신뢰구간의 길이는 같다.', 1, '모표준편차가 정해져 있으므로 길이는 표본의 크기와 신뢰도로만 정해진다.'),
         ('신뢰구간의 양 끝의 평균은 표본평균과 같다.', 1, '신뢰구간은 표본평균에서 양쪽으로 같은 거리만큼 떨어진 구간이다.'),
         ('신뢰도를 높이면서 신뢰구간의 길이를 그대로 두려면 표본의 크기를 줄여야 한다.', 0, '신뢰도를 높이면 구간이 길어지므로 표본의 크기를 늘려야 한다.')]
    f = g.randrange(2); pk = g.sample([A, B][f], 3)
    return dict(v=f, q='정규분포를 따르는 모집단에서 임의추출한 표본의 표본평균 $\\overline{X}$에 대하여 〈보기〉에서 옳은 것만을 있는 대로 고른 것은?' if f == 0 else '모표준편차를 아는 정규분포를 따르는 모집단에서 표본을 임의추출하여 모평균의 신뢰구간을 구할 때, 〈보기〉에서 옳은 것만을 있는 대로 고른 것은?', bogi=[(t, bool(o), w, CF) for t, o, w in pk], key='$\\mathrm{E}(\\overline X)=m,\\; \\sigma(\\overline X)=\\dfrac{\\sigma}{\\sqrt n}$이다.' if f == 0 else '신뢰구간의 길이는 신뢰도가 높을수록 길고 표본의 크기가 클수록 짧다.', app='표본평균은 표본마다 달라지는 확률변수임을 기억한다.')
