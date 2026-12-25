"""미적분Ⅰ 넓힌 틀 — 함수의 극한과 연속, 미분, 적분"""
import math
from mathlib import *
from core import J
A1, A2, A3 = '함수의 극한과 연속', '미분', '적분'
LM, CT, DF, AP, IN, IA = '함수의 극한', '함수의 연속', '미분계수와 도함수', '도함수의 활용', '부정적분과 정적분', '정적분의 활용'
SG, MS, CF, DR, CA = '부호', '항 누락', '공식 혼동', '발문 오독', '경우 누락'


def L_(a, body): return f'\\displaystyle\\lim_{{x\\to {a}}}{body}'
def I_(a, b, body): return f'\\displaystyle\\int_{{{F(a, False)}}}^{{{F(b, False)}}}{body}\\,dx'
def FC_(t, s):
    """(x-t)²(x-s)를 0인 근까지 알맞게 쓴다"""
    A = 'x^2' if t == 0 else f'({lin(t)})^2'; B = 'x' if s == 0 else f'({lin(s)})'
    return B + A if s == 0 else A + B
def num(f, a, b, n=4000):
    """심프슨 적분(검산용)"""
    h = (b - a) / n
    return h / 3 * sum((1 if i in (0, n) else 4 if i % 2 else 2) * f(a + i * h) for i in range(n + 1))


# ── 함수의 극한 ─────────────────────────────────────
@tpl('23', A1, LM, 2, '좌극한과 우극한이 같을 조건', sa=True)
def limexist(g):
    f = g.choice([1, 2, 3]); p = nz(g, -3, 3)
    if f == 1:
        a, b, c, k = nz(g, -3, 4), nz(g, -3, 4), g.randint(-6, 6), nz(g, -3, 3); r = ev([a, b, c], p); V = r - k * p; A, B = P([a, b, c]), f'{co(k, "x", True)}+k'
        return O(locals(), v=1, q=r'함수 $f(x)=\begin{cases}@A&(x<@p)\\@B&(x\ge@p)\end{cases}$에 대하여 $\displaystyle\lim_{x\to@p}f(x)$의 값이 존재할 때, 상수 $k$의 값은?', val=V, lo=-99, w=[(r, '좌극한의 값을 그대로 답했다.', DR), (r + k * p, '이항할 때 부호를 바꾸지 않았다.', SG), (-V, '$k$의 부호를 반대로 구했다.', SG)], sol=r'좌극한은 $@r$이고 우극한은 $@x+k$이다. 두 값이 같아야 하므로 $k=@r-@!x=@V$이다.'.replace('@!x', f'({F(k*p)})' if k * p < 0 else F(k * p)).replace('@x', F(k * p)), key='극한값이 존재하려면 좌극한과 우극한이 같아야 한다.', app='경계에서 양쪽 식의 값을 각각 구해 같다고 놓는다.')
    if f == 2:
        a, b = nz(g, -4, 5), g.randint(-5, 5); sg = g.choice([1, -1]); s = '+' if sg > 0 else '-'; q = nz(g, -5, 6); V = sg * (p - q)
        if p == q: raise Reject
        E = f'\\dfrac{{(x{co(-q, "")})|x{co(-p, "")}|}}{{x{co(-p, "")}}}'
        return O(locals(), v=2, q=r'$\displaystyle\lim_{x\to@{p}@s}@E$의 값은?', val=V, lo=-99, w=[(-V, '절댓값 기호를 풀 때 부호를 반대로 썼다.', SG), (sg, '$x$에 가까이 가는 값을 넣지 않고 부호만 답했다.', MS), (0, '분자가 0이 되므로 극한값도 0이라고 보았다.', '개념 혼동')], sol=(r'$x>@p$일 때 $|x@m|=x@m$이므로 식은 $x@n$이고, 극한값은 $@V$이다.' if sg > 0 else r'$x<@p$일 때 $|x@m|=-(x@m)$이므로 식은 $-(x@n)$이고, 극한값은 $@V$이다.').replace('@m', co(-p, '')).replace('@n', co(-q, '')), key='절댓값이 있는 식의 극한은 다가오는 쪽에 따라 부호를 정한다.', app='절댓값 기호 안이 0이 되는 점의 왼쪽과 오른쪽을 나눈다.')
    a, b, c = nz(g, -4, 4), g.randint(-5, 5), g.randint(-5, 5); l, r = a * p + b, c - a * p
    if l == r: raise Reject
    V = l * r; A, B = P([a, b]), P([-a, c])
    return O(locals(), v=3, q=r'함수 $f(x)=\begin{cases}@A&(x<@p)\\@B&(x\ge@p)\end{cases}$에 대하여 $\displaystyle\lim_{x\to@p-}f(x)\times\lim_{x\to@p+}f(x)$의 값은?', val=V, lo=-99, w=[(r * r, '좌극한도 $x\\ge@p$일 때의 식으로 구했다.', '좌우 혼동'), (l * l, '우극한도 $x<@p$일 때의 식으로 구했다.', '좌우 혼동'), (l + r, '곱이 아니라 합을 구했다.', DR)], sol=r'$x<@p$일 때의 식에서 좌극한은 $@l$, $x\ge@p$일 때의 식에서 우극한은 $@r$이다. 곱은 $@V$이다.', key='경계의 왼쪽과 오른쪽에서 쓰는 식이 다르다.', app='$x\\to p-$이면 $p$보다 작은 쪽의 식을 쓴다.')


@tpl('23', A1, LM, 3, '함수의 극한에 대한 성질')
def limprops(g):
    pool = [('$\\displaystyle\\lim_{x\\to a}f(x)$와 $\\displaystyle\\lim_{x\\to a}\\{f(x)+g(x)\\}$의 값이 존재하면 $\\displaystyle\\lim_{x\\to a}g(x)$의 값도 존재한다.', 1, '$g(x)=\\{f(x)+g(x)\\}-f(x)$이므로 두 극한값의 차로 존재한다.'),
            ('$\\displaystyle\\lim_{x\\to a}\\{f(x)+g(x)\\}$의 값이 존재하면 $\\displaystyle\\lim_{x\\to a}f(x)$의 값도 존재한다.', 0, '$x<a$일 때 $f(x)=0, g(x)=1$이고 $x\\ge a$일 때 $f(x)=1, g(x)=0$이면 합은 언제나 1이지만 $f(x)$의 극한값은 없다.'),
            ('$\\displaystyle\\lim_{x\\to a}f(x)$와 $\\displaystyle\\lim_{x\\to a}f(x)g(x)$의 값이 존재하면 $\\displaystyle\\lim_{x\\to a}g(x)$의 값도 존재한다.', 0, '$f(x)=0$이면 $g(x)$가 어떤 함수이든 곱의 극한값은 0이다.'),
            ('$\\displaystyle\\lim_{x\\to a}\\{f(x)\\}^2$의 값이 존재하면 $\\displaystyle\\lim_{x\\to a}f(x)$의 값도 존재한다.', 0, '$x<a$일 때 $f(x)=-1$, $x\\ge a$일 때 $f(x)=1$이면 제곱은 언제나 1이지만 $f(x)$의 극한값은 없다.'),
            ('$\\displaystyle\\lim_{x\\to a}\\dfrac{f(x)}{g(x)}$와 $\\displaystyle\\lim_{x\\to a}g(x)$의 값이 존재하면 $\\displaystyle\\lim_{x\\to a}f(x)$의 값도 존재한다.', 1, '$f(x)=\\dfrac{f(x)}{g(x)}\\times g(x)$이므로 두 극한값의 곱으로 존재한다.'),
            ('$\\displaystyle\\lim_{x\\to a}\\dfrac{f(x)}{g(x)}$의 값이 존재하고 $\\displaystyle\\lim_{x\\to a}g(x)=0$이면 $\\displaystyle\\lim_{x\\to a}f(x)=0$이다.', 1, '$f(x)=\\dfrac{f(x)}{g(x)}\\times g(x)$의 극한값은 $k\\times0=0$이다.'),
            ('$f(x)<g(x)$이고 두 함수의 극한값이 존재하면 $\\displaystyle\\lim_{x\\to a}f(x)<\\lim_{x\\to a}g(x)$이다.', 0, '$x\\ne a$에서 $f(x)=0,\\; g(x)=(x-a)^2$이면 두 극한값은 0으로 같다.'),
            ('$\\displaystyle\\lim_{x\\to a}|f(x)|=0$이면 $\\displaystyle\\lim_{x\\to a}f(x)=0$이다.', 1, '$-|f(x)|\\le f(x)\\le|f(x)|$이므로 극한의 대소 관계에서 0이 된다.'),
            ('$\\displaystyle\\lim_{x\\to a}f(x)$의 값이 존재하면 그 값은 $f(a)$와 같다.', 0, '극한값은 다가가는 값이므로 함숫값과 다를 수 있다. 같으면 $x=a$에서 연속이다.'),
            ('$\\displaystyle\\lim_{x\\to a}f(x)=0$이면 $\\displaystyle\\lim_{x\\to a}f(x)g(x)=0$이다.', 0, '$f(x)=x-a,\\; g(x)=\\dfrac1{x-a}$이면 곱의 극한값은 1이다.')]
    pk = g.sample(pool, 3)
    return dict(v=0, q='두 함수 $f(x), g(x)$에 대하여 〈보기〉에서 옳은 것만을 있는 대로 고른 것은? (단, $a$는 실수이고, 분모에 있는 함수의 값은 0이 아니다.)', bogi=[(t, bool(o), w, '반례 확인') for t, o, w in pk], key='극한의 성질은 각각의 극한값이 존재할 때만 쓸 수 있다.', app='거짓으로 의심되면 $x=a$에서 끊어진 간단한 함수를 반례로 떠올린다.')


@tpl('23', A1, LM, 3, '함수의 극한의 대소 관계', sa=True)
def squeeze(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a, b, c1, c2 = g.randint(2, 9), nz(g, -5, 5), g.randint(-6, 0), g.randint(1, 8); d = g.randint(1, 5); V = Fr(a, d); A, B = P([a, b, c1]), P([a, b, c2]); D = P([d, 0, g.randint(1, 5)])
        return O(locals(), v=1, q=r'함수 $f(x)$가 모든 양의 실수 $x$에 대하여 $@A<f(x)<@B$를 만족시킬 때, $\displaystyle\lim_{x\to\infty}\dfrac{f(x)}{@D}$의 값은?', val=V, lo=0, w=[(Fr(a + b, d), '분자의 일차항의 계수까지 더했다.', '계산 확인'), (a, '분모의 최고차항의 계수로 나누지 않았다.', '계산 누락'), (Fr(d, a), '분모와 분자를 바꾸었다.', CF), (0, '분모가 한없이 커지므로 극한값이 0이라고 보았다.', '개념 혼동')], sol=r'각 변을 $@D$로 나누면 양쪽 식의 극한값이 모두 $@V$이다. 따라서 가운데 식의 극한값도 $@V$이다.', key='양쪽 식의 극한값이 같으면 사이에 있는 식의 극한값도 같다.', app='최고차항의 계수만 비교하면 된다.')
    if f == 2:
        a, t = nz(g, -4, 5), g.randint(-3, 3); m = g.randint(1, 3); b = g.randint(-5, 5); y = a * t + b; A = P([a, b]); B = P(add([a, b], [m * c for c in mul([1, -t], [1, -t])])); V = y
        return O(locals(), v=2, lv=2, q=r'함수 $f(x)$가 모든 실수 $x$에 대하여 $@A\le f(x)\le@B$를 만족시킬 때, $\displaystyle\lim_{x\to@t}f(x)$의 값은?', val=V, lo=-99, w=[(b, '$x=0$을 넣은 값을 구했다.', DR), (a, '일차항의 계수를 답했다.', DR), (V + m, '오른쪽 식의 이차항의 계수를 더했다.', '계산 확인')], sol=r'$x$가 $@t$에 가까워질 때 양쪽 식의 극한값은 모두 $@V$이다. 따라서 $f(x)$의 극한값도 $@V$이다.', key='양쪽 식의 극한값이 같으면 사이에 있는 식의 극한값도 같다.', app='양쪽 식의 차가 $x=@t$에서 0이 되는지 확인한다.')
    a, t = nz(g, -5, 6), g.randint(-3, 3); m = g.randint(1, 3); A = P(mul([a], [1, -t])); B = P(add(mul([a], [1, -t]), [m * c for c in mul([1, -t], [1, -t])])); k = g.randint(2, 5); V = Fr(a, 1) * k; X = lin(t)
    return O(locals(), v=3, lv=4, q=r'함수 $f(x)$가 모든 실수 $x$에 대하여 $@A\le f(x)\le@B$를 만족시킬 때, $\displaystyle\lim_{x\to@t}\dfrac{@{k}f(x)}{@X}$의 값은?', val=V, lo=-99, w=[(0, '분자의 극한값이 0이므로 전체도 0이라고 보았다.', '개념 혼동'), (a, '분자에 곱해진 $@k$를 빠뜨렸다.', '계산 누락'), (k * (a + m), '오른쪽 식의 이차항의 계수까지 더했다.', '계산 확인')], sol=r'$x>@t$일 때 각 변을 $@X$로 나누면 $@a\le\dfrac{f(x)}{@X}\le@Y$이다. $x<@t$일 때는 부등호의 방향만 바뀐다. 두 경우 모두 양쪽의 극한값이 $@a$이므로 구하는 값은 $@k\times@!a=@V$이다.'.replace('@Y', P([m, a - m * t])), key='나누는 식의 부호에 따라 부등호의 방향이 바뀌는 것을 확인한다.', app='양쪽 식을 인수분해하면 나눌 식이 보인다.')


@tpl('23', A1, LM, 4, '도형과 극한')
def limgeo(g):
    f = g.choice([1, 2, 3]); k = g.randint(1, 9)
    if f == 1:
        V = Fr(k, 2); pl = Plot(-.8, 6, -.6, 3.2 if k < 9 else 3.2, 240, 150).cross(); t = 4; h = 2.3; pl.curve(lambda x: h * math.sqrt(x / t), 0, 5.8, n=120).seg(0, 0, t, h).seg(t, h, t, 0).dot(t, h, 'P', 0).text(t, 0, 'H', dy=14); fig = pl.out('무리함수의 그래프 위의 점 P와 x축에 내린 수선의 발 H'); R_ = 'x' if k == 1 else f'{k}x'
        return O(locals(), v=1, fig=fig, q=r'그림과 같이 곡선 $y=\sqrt{@{R_}}$ 위의 점 $\mathrm{P}(t,\sqrt{@T})$에서 $x$축에 내린 수선의 발을 $\mathrm{H}$라 할 때, $\displaystyle\lim_{t\to\infty}(\overline{\mathrm{OP}}-\overline{\mathrm{OH}})$의 값은? (단, $\mathrm{O}$는 원점이다.)'.replace('@T', R_.replace('x', 't')), val=V, lo=0, w=[(k, '유리화한 뒤 분모의 극한값 2로 나누지 않았다.', '계산 누락'), (0, '두 길이가 모두 한없이 커지므로 차는 0이라고 보았다.', '개념 혼동'), (Fr(k, 4), '분모를 한 번 더 2로 나누었다.', '계산 확인')], sol=r'$\overline{\mathrm{OP}}-\overline{\mathrm{OH}}=\sqrt{t^2+@T}-t=\dfrac{@T}{\sqrt{t^2+@T}+t}$이다. 분모와 분자를 $t$로 나누면 극한값은 $\dfrac{@k}{2}=@V$이다.'.replace('@T', R_.replace('x', 't')).replace('\\dfrac{@k}{2}=@V', '\\dfrac{@k}{2}' if k % 2 else '\\dfrac{@k}{2}=@V'), key='한없이 커지는 두 길이의 차는 유리화하여 분수로 바꾼다.', app='점의 좌표를 $t$로 나타내 길이를 식으로 쓴다.')
    if f == 2:
        k = g.choice([1, 2, 3, 4, 5, Fr(1, 2), Fr(1, 3), Fr(1, 4)]); V = Fr(1, 2) / k; pl = Plot(-2.2, 2.6, -.6, 3.2, 230, 170).cross(); t = 1.5; h = t * t; pl.curve(lambda x: x * x, -1.75, 1.75).seg(0, 0, t, h); m = -1 / t; pl.seg(-1, h / 2 + m * (-1 - t / 2), 2.3, h / 2 + m * (2.3 - t / 2), 'c2').dot(t, h, 'P', 9).dot(0, h / 2 + t / 2 / t, 'Q', -9); fig = pl.out('이차함수의 그래프 위의 점 P와 원점을 잇는 선분의 수직이등분선이 y축과 만나는 점 Q'); E = co(k, 'x^2', True); K2 = co(k, 't^2', True);
        return O(locals(), v=2, fig=fig, q=r'그림과 같이 곡선 $y=@E$ 위의 점 $\mathrm{P}(t,@{K2})$ ($t>0$)에 대하여 선분 $\mathrm{OP}$의 수직이등분선이 $y$축과 만나는 점을 $\mathrm{Q}$라 하자. $\displaystyle\lim_{t\to0+}\overline{\mathrm{OQ}}$의 값은? (단, $\mathrm{O}$는 원점이다.)', val=V, lo=0, w=[(Fr(1) / k, '중점의 $x$좌표 $\\dfrac t2$를 $t$로 썼다.', '계산 누락'), (0, '점 $\\mathrm{P}$가 원점에 가까워지므로 점 $\\mathrm{Q}$도 원점에 가까워진다고 보았다.', '개념 혼동'), (k / 2, '수직인 직선의 기울기를 역수로 바꾸지 않았다.', CF)], sol=r'직선 $\mathrm{OP}$의 기울기가 $@G$이므로 수직이등분선은 점 $\left(\dfrac t2,@M\right)$을 지나고 기울기가 $-@W$이다. $y$절편은 $@M+@V$이므로 $t\to0+$일 때의 극한값은 $@V$이다.'.replace('@G', co(k, 't', True)).replace('@M', co(k / 2, 't^2', True)).replace('@W', f'\\dfrac1{{{co(k, "t", True)}}}' if k.denominator == 1 else f'\\dfrac{{{k.denominator}}}{{t}}'), key='점의 좌표를 $t$로 나타내고 직선의 방정식을 세운다.', app='$y$절편만 필요하므로 $x=0$을 넣는다.')
    a = g.choice([1, 2, 3])
    b = g.randint(1, 5); c = b * b; R0 = Fr(a, 2 * b)
    return O(locals(), v=3, lv=3, q=r'$t>0$인 실수 $t$에 대하여 직선 $x=t$가 두 곡선 $y=\sqrt{@{A_}+@c},\; y=@b$와 만나는 점을 각각 $\mathrm{P, Q}$라 하자. $\displaystyle\lim_{t\to0+}\dfrac{\overline{\mathrm{PQ}}}{t}$의 값은?'.replace('@{A_}', co(a, 'x', True)), val=R0, lo=0, w=[(Fr(a, b), '유리화한 분모의 극한값 $@D$를 $@b$로 썼다.'.replace('@D', str(2 * b)), '계산 누락'), (0, '분자의 극한값이 0이므로 전체도 0이라고 보았다.', '개념 혼동'), (Fr(a, 2 * c) if c != b else Fr(a, 1), '근호를 벗기지 않은 값으로 나누었다.', '계산 확인')], sol=r'$\overline{\mathrm{PQ}}=\sqrt{@T+@c}-@b=\dfrac{@T}{\sqrt{@T+@c}+@b}$이므로 구하는 값은 $\dfrac{@a}{@b+@b}=@R$이다.'.replace('@T', co(a, 't', True)).replace('@R', F(R0)), key='길이를 $t$의 식으로 나타낸 뒤 유리화한다.', app='$\\dfrac00$ 꼴이면 약분할 수 있도록 식을 고친다.')


@tpl('23', A1, LM, 3, '∞−∞ 꼴의 극한', sa=True)
def infinf(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a, b, c = g.sample(range(-9, 13), 3); V = Fr(a - b, 2); A, B = P([1, a, abs(c)]), P([1, b, 0])
        if a == b: raise Reject
        return O(locals(), v=1, q=r'$\displaystyle\lim_{x\to\infty}\left(\sqrt{@A}-\sqrt{@B}\right)$의 값은?', val=V, lo=-99, w=[(a - b, '유리화한 뒤 분모의 극한값 2로 나누지 않았다.', '계산 누락'), (0, '두 식이 모두 한없이 커지므로 차는 0이라고 보았다.', '개념 혼동'), (Fr(a + b, 2), '분자에서 두 식을 뺄 때 부호를 놓쳤다.', SG), (-V, '분자를 뺄 때 순서를 바꾸었다.', SG)], sol=r'유리화하면 $\dfrac{@N}{\sqrt{@A}+\sqrt{@B}}$이다. 분모와 분자를 $x$로 나누면 극한값은 $\dfrac{@d}{1+1}=@V$이다.'.replace('@N', P([a - b, abs(c)])).replace('@d', F(a - b)), key='$\\infty-\\infty$ 꼴은 유리화하여 $\\dfrac\\infty\\infty$ 꼴로 바꾼다.', app='일차항의 계수의 차를 2로 나눈 값이다.')
    if f == 2:
        b = g.choice([1, 2, 3]); L = nz(g, -4, 5); a = 2 * b * L; V = a + b; A = P([b * b, 0, 0]).strip(); A = f'{co(b*b, "x^2", True)}+ax'; k = Fr(a, 1)
        return O(locals(), v=2, lv=4, q=r'$\displaystyle\lim_{x\to\infty}\left(\sqrt{@A}-bx\right)=@L$일 때, 두 상수 $a,b$에 대하여 $a+b$의 값은? (단, $b>0$)', val=V, lo=-99, w=[(L + b, '유리화한 분모의 극한값 $@D$를 곱하지 않았다.'.replace('@D', str(2 * b)), '계산 누락'), (b * b + 2 * b * b * L if b > 1 else 2 * L - 1, '$b$의 값을 제곱근을 구하지 않고 썼다.' if b > 1 else '$b$의 부호를 반대로 썼다.', '계산 확인'), (a, '$a$의 값만 구했다.', DR)], sol=r'유리화하면 $\dfrac{(@Q-b^2)x^2+ax}{\sqrt{@A}+bx}$이다. 극한값이 존재하려면 $b^2=@Q$이고 $b>0$이므로 $b=@b$이다. 이때 극한값은 $\dfrac{a}{@b+@b}=@L$이므로 $a=@a$이다. 합은 $@V$이다.'.replace('@Q', str(b * b)), key='극한값이 존재하려면 분자의 이차항이 없어져야 한다.', app='이차항의 계수로 $b$를, 일차항의 계수로 $a$를 구한다.')
    a, c = nz(g, -9, 12), g.randint(1, 9); V = -Fr(a, 2); A = P([1, a, c])
    return O(locals(), v=3, lv=4, q=r'$\displaystyle\lim_{x\to-\infty}\left(\sqrt{@A}+x\right)$의 값은?', val=V, lo=-99, w=[(-V, '$x=-t$로 놓지 않고 $x$가 양수일 때처럼 나누었다.', SG), (-a, '분모의 극한값 2로 나누지 않았다.', '계산 누락'), (0, '두 항이 서로 지워진다고 보았다.', '개념 혼동')], sol=r'$x=-t$라 하면 $t\to\infty$이고 식은 $\sqrt{@B}-t=\dfrac{@C}{\sqrt{@B}+t}$이다. 극한값은 $@V$이다.'.replace('@B', P([1, -a, c], 't')).replace('@C', P([-a, c], 't')), key='$x\\to-\\infty$이면 $x=-t$로 바꾸어 $t\\to\\infty$로 고친다.', app='$x$가 음수일 때 $\\sqrt{x^2}=-x$임을 놓치지 않는다.')


@tpl('23', A1, LM, 3, '주어진 극한값을 이용한 극한', sa=True)
def limtrans(g):
    f = g.choice([1, 2, 3]); k = nz(g, -5, 7)
    if f == 1:
        a, b, c, d = g.randint(1, 6), nz(g, -3, 4), g.randint(1, 6), nz(g, -3, 4); N, D = a + b * k, c + d * k
        if D == 0 or N == 0: raise Reject
        V = Fr(N, D); A = f'{co(a, "x", True)}{co(b, "f(x)")}'; B = f'{co(c, "x", True)}{co(d, "f(x)")}'
        return O(locals(), v=1, q=r'함수 $f(x)$에 대하여 $\displaystyle\lim_{x\to0}\dfrac{f(x)}{x}=@k$일 때, $\displaystyle\lim_{x\to0}\dfrac{@A}{@B}$의 값은?', val=V, lo=-99, w=[(Fr(a, c) if Fr(a, c) != V else Fr(b, d), '$f(x)$의 극한값을 0으로 보고 $x$의 계수만 비교했다.', '개념 혼동'), (Fr(b, d), '$x$가 0에 가까워지므로 $x$가 있는 항을 없앴다.', '개념 혼동'), (Fr(D, N), '분모와 분자를 바꾸었다.', CF), (-V, '부호를 놓쳤다.', SG)], sol=r'분모와 분자를 각각 $x$로 나누면 $\dfrac{@n}{@m}=@V$이다.'.replace('@n', f'{a}{co(b, chr(92)+"times"+("("+str(k)+")" if k<0 else str(k))) if abs(b)!=1 else ("+" if b>0 else "-")+("("+str(k)+")" if k<0 else str(k))}').replace('@m', f'{c}{co(d, chr(92)+"times"+("("+str(k)+")" if k<0 else str(k))) if abs(d)!=1 else ("+" if d>0 else "-")+("("+str(k)+")" if k<0 else str(k))}'), key='값을 아는 $\\dfrac{f(x)}x$가 나타나도록 분모와 분자를 나눈다.', app='$x$로 나누면 상수와 아는 극한값만 남는다.')
    if f == 2:
        p = nz(g, -4, 5); m = nz(g, -3, 4); V = Fr(k, 1); q = g.choice([1, 2]); X = lin(p)
        D = P(mul([1, -p], [1, p])) if q == 1 else P(mul([1, -p], [1, m])); S_ = 2 * p if q == 1 else p + m
        if S_ == 0: raise Reject
        V = Fr(k, S_)
        return O(locals(), v=2, q=r'함수 $f(x)$에 대하여 $\displaystyle\lim_{x\to0}\dfrac{f(x)}{x}=@k$일 때, $\displaystyle\lim_{x\to@p}\dfrac{f(@X)}{@D}$의 값은?', val=V, lo=-99, w=[(k, '분모에 남은 인수의 값으로 나누지 않았다.', '계산 누락'), (k * S_, '분모에 남은 인수의 값을 곱했다.', CF), (-V, '남은 인수의 부호를 반대로 썼다.', SG)], sol=r'$@X=t$라 하면 $t\to0$이고 $\dfrac{f(@X)}{@X}\to@k$이다. $@D=(@X)(@Y)$이므로 구하는 값은 $\dfrac{@k}{@S}=@V$이다.'.replace('@Y', P([1, p if q == 1 else m])).replace('@S', F(S_)), key='$f$ 안의 식을 새 문자로 놓으면 아는 극한이 된다.', app='분모를 인수분해해 $f$ 안의 식과 같은 인수를 찾는다.')
    p, a = nz(g, -3, 4), nz(g, -5, 6); c = g.randint(2, 4); V = Fr(k - a) ; # (f(x)+a... ) lim {f(x)+a(x-p)...
    s, t = g.randint(1, 5), nz(g, -4, 5); G_ = Fr(s - 2 * t, 1);
    # lim f = s·? : lim(f+g)=u, lim(2f - g)=w
    F0, G0 = nz(g, -5, 6), nz(g, -5, 6); u, w_ = F0 + G0, 2 * F0 - G0; al, be = g.randint(1, 3), nz(g, -3, 3); V = al * F0 + be * G0
    return O(locals(), v=3, lv=2, q=r'두 함수 $f(x), g(x)$에 대하여 $\displaystyle\lim_{x\to@p}\{f(x)+g(x)\}=@u,\;\lim_{x\to@p}\{2f(x)-g(x)\}=@W$일 때, $\displaystyle\lim_{x\to@p}\{@E\}$의 값은?'.replace('@W', F(w_)).replace('@E', f'{co(al, "f(x)", True)}{co(be, "g(x)")}'), val=V, lo=-99, w=[(al * G0 + be * F0, '두 함수의 극한값을 바꾸어 넣었다.', '조건 확인'), (al * F0 - be * G0, '$g(x)$의 극한값의 부호를 놓쳤다.', SG), (u + w_, '주어진 두 극한값을 더하기만 했다.', '개념 혼동')], sol=r'두 식을 더하면 $\displaystyle\lim_{x\to@p}3f(x)=@Z$이므로 $f(x)$의 극한값은 $@F$, $g(x)$의 극한값은 $@G$이다. 구하는 값은 $@V$이다.'.replace('@Z', F(u + w_)).replace('@F', F(F0)).replace('@G', F(G0)), key='두 식의 극한값이 존재하므로 더하거나 뺄 수 있다.', app='연립방정식처럼 한 함수를 없앤다.')


# ── 함수의 연속 ─────────────────────────────────────
@tpl('23', A1, CT, 4, '불연속인 점과 새 함수의 연속')
def contprops(g):
    l, r = g.choice([(1, -1), (-1, 1), (2, 0), (0, 2), (2, -2), (-2, 2), (1, 2), (2, 1), (0, 1), (1, 0), (-1, 0)]); v = g.choice([l, r]); p = g.choice([1, 2]); s1, s2 = g.choice([-1, 0, 1]), g.choice([-1, 0, 1])
    pl = Plot(-1.6, 3.8, -3.2, 3.4, 240, 190).cross(); y1, y2 = l - s1 * (p + 1.3), r + s2 * (3.5 - p); pl.poly([(-1.3, y1), (p, l)]).poly([(p, r), (3.5, y2)]).seg(p, 0, p, l if abs(l) > abs(r) else r)
    for y in {l, r}: pl.dot(p, y, open_=(y != v))
    if max(abs(y1), abs(y2)) > 3.3: raise Reject
    pl.text(p, 0, p, dy=14 if v >= 0 or l > 0 or r > 0 else -5, dx=8)
    for y in {l, r} - {0}: pl.seg(0, y, p, y).text(0, y, str(y).replace('-', '−'), 'end', dx=-5, dy=4)
    fig = pl.out(f'x={p}에서 끊어진 함수의 그래프'); X = lin(p); c = g.choice([1, -1]) ; m = Fr(l + r, 2)
    pool = [(f'$\\displaystyle\\lim_{{x\\to {p}}}f(x)$의 값이 존재한다.', 0, f'좌극한은 ${l}$, 우극한은 ${r}$로 서로 다르다.'),
            (f'함수 $({X})f(x)$는 $x={p}$에서 연속이다.', 1, f'좌극한과 우극한, 함숫값이 모두 0이다.'),
            (f'함수 $|f(x)|$는 $x={p}$에서 연속이다.', int(abs(l) == abs(r)), f'좌극한은 ${abs(l)}$, 우극한은 ${abs(r)}$이고 함숫값은 ${abs(v)}$이다.'),
            (f'함수 $\\{{f(x)\\}}^2$은 $x={p}$에서 연속이다.', int(l * l == r * r), f'좌극한은 ${l*l}$, 우극한은 ${r*r}$이고 함숫값은 ${v*v}$이다.'),
            (f'$\\displaystyle\\lim_{{x\\to {p}-}}f(x)=f({p})$이다.', int(l == v), f'좌극한은 ${l}$이고 함숫값은 ${v}$이다.'),
            (f'$\\displaystyle\\lim_{{x\\to {p}+}}f(x)=f({p})$이다.', int(r == v), f'우극한은 ${r}$이고 함숫값은 ${v}$이다.')]
    if m.denominator == 1 and m != 0: pool.append((f'함수 $\\left\\{{f(x){co(-m, "")}\\right\\}}^2$은 $x={p}$에서 연속이다.', 1, f'좌극한과 우극한, 함숫값이 모두 ${F((l-m)**2)}$이다.'))
    pk = g.sample(pool, 3)
    return dict(v=0, lv=4, fig=fig, q=f'함수 $y=f(x)$의 그래프가 그림과 같을 때, 〈보기〉에서 옳은 것만을 있는 대로 고른 것은?', bogi=[(t, bool(o), w, '연속의 정의') for t, o, w in pk], key='새 함수에 좌극한, 우극한, 함숫값을 각각 넣어 세 값이 같은지 본다.', app='곱하는 함수가 0이 되면 끊어진 곳이 이어질 수 있다.')


@tpl('23', A1, CT, 3, '사잇값 정리', sa=True)
def ivt(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        xs = list(range(g.choice([0, 1, -2]), 20))[:7]; k = g.choice([0, 0, 1, 2, 3]); ys = [k + nz(g, -5, 5) for _ in xs]; V = sum((a - k) * (b - k) < 0 for a, b in zip(ys, ys[1:]))
        if V < 2: raise Reject
        L = ', '.join(f'f({x})={y}' for x, y in zip(xs, ys)); a, b = xs[0], xs[-1]
        z = sum((x > 0) != (y > 0) for x, y in zip(ys, ys[1:]))
        return O(locals(), v=1, q=r'실수 전체의 집합에서 연속인 함수 $f(x)$가 $@L$을 만족시킨다. 방정식 $f(x)=@k$가 열린구간 $(@a,@b)$에서 적어도 $n$개의 실근을 가질 때, 항상 성립하는 $n$의 최댓값은?', val=V, lo=1, w=[(V + 1, '값의 부호가 바뀌지 않는 구간까지 세었다.', '세기 실수'), (V - 1, '부호가 바뀌는 구간을 하나 빠뜨렸다.', '세기 실수'), (z if z != V else 6, '$f(x)-@k$가 아니라 $f(x)$의 부호를 보았다.' if z != V else '구간의 개수를 답했다.', '조건 확인')], sol=(r'$f(x)-@k$의 부호는 ' if k else r'$f(x)$의 부호는 ') + r'차례로 @s이다. 이웃한 두 값의 부호가 다른 곳이 $@V$군데이므로 사잇값의 정리에 따라 적어도 $@V$개의 실근을 가진다.'.replace('@s', ', '.join('양' if y > k else '음' for y in ys)), key='연속함수의 값의 부호가 바뀌면 그 사이에 실근이 적어도 하나 있다.', app='$f(x)-k$의 부호만 차례로 적어 바뀌는 곳을 센다.')
    if f == 2:
        a, b = sorted(g.sample(range(-2, 4), 2)); c, d = g.randint(1, 3), nz(g, -4, 5); h = lambda x: x**3 + c * x * x * 0 + d * x; u, w_ = sorted((h(a), h(b)))
        V = w_ - u - 1
        if not 2 <= V <= 40: raise Reject
        E = P([1, 0, d, 0]) + '+k'
        return O(locals(), v=2, q=r'함수 $f(x)=@E$에 대하여 $f(@a)f(@b)<0$이 되도록 하는 정수 $k$의 개수는?', val=V, lo=0, w=[(V + 2, '경계의 값까지 포함했다.', '경계 포함'), (V + 1, '한쪽 경계의 값을 포함했다.', '경계 포함'), (abs(h(a) + h(b)), '두 값의 차가 아니라 합을 썼다.', SG)], sol=r'$f(@a)=k@x,\; f(@b)=k@y$이므로 $(k@x)(k@y)<0$이다. $@l<k<@m$을 만족시키는 정수는 $@V$개이다.'.replace('@x', co(h(a), '')).replace('@y', co(h(b), '')).replace('@l', F(-w_)).replace('@m', F(-u)), key='$f(a)f(b)<0$이면 $a$와 $b$ 사이에 실근이 적어도 하나 있다.', app='두 함숫값을 $k$의 식으로 나타내 부등식을 푼다.')
    n = g.randint(2, 40); k = g.randint(1, 3); h = lambda x: x**3 + k * x - n; V = next((i for i in range(0, 9) if h(i) * h(i + 1) < 0), None)
    if V is None: raise Reject
    E = P([1, 0, k, -n]); return O(locals(), v=3, lv=2, q=r'방정식 $@E=0$은 오직 하나의 실근을 갖는다. 이 실근이 열린구간 $(n,n+1)$에 속할 때, 정수 $n$의 값은?', val=V, lo=0, w=[(V + 1, '구간의 오른쪽 끝을 답했다.', DR), (V - 1 if V else V + 2, '부호가 바뀌기 바로 앞 구간을 골랐다.' if V else FILL, '세기 실수')], sol=r'$f(x)=@E$라 하면 $f(@V)=@x<0,\; f(@W)=@y>0$이다. 사잇값의 정리에 따라 실근은 $@V$와 $@W$ 사이에 있다.'.replace('@W', str(V + 1)).replace('@x', str(h(V))).replace('@y', str(h(V + 1))), key='연속함수의 값의 부호가 바뀌면 그 사이에 실근이 적어도 하나 있다.', app='정수를 차례로 넣어 부호가 바뀌는 곳을 찾는다.')


@tpl('23', A1, CT, 3, '주기가 있는 연속함수', sa=True)
def contper(g):
    p = g.choice([3, 4, 5]); m = g.randint(1, p - 1); a, b = nz(g, -3, 4), g.randint(-3, 5); c = nz(g, -2, 3) # 앞 ax+b (0≤x<m), 뒤 c x² + d x + e?
    # 뒤: c(x-m)(x-p)+ 직선 연결 → 연속: f(m)=am+b, f(p)=b
    s = Fr(-a * m, p - m)
    if s.denominator > 1: raise Reject
    Q = add(mul([c], mul([1, -m], [1, -p])), [s, b - s * p]); must(ev(Q, m) == a * m + b and ev(Q, p) == b); q, r = int(Q[1]), int(Q[2]); N = p * g.randint(3, 9) + g.randint(1, p - 1); x = N % p; V = a * x + b if x < m else ev(Q, x); A = P([a, b]); B = f'{co(c, "x^2", True)}+px+q'; o = ev(Q, x) if x < m else a * x + b
    if g.random() < .5: return O(locals(), v=1, q=r'실수 전체의 집합에서 연속인 함수 $f(x)$가 닫힌구간 $[0,@p]$에서 $f(x)=\begin{cases}@A&(0\le x<@m)\\@B&(@m\le x\le@p)\end{cases}$이고, 모든 실수 $x$에 대하여 $f(x+@p)=f(x)$를 만족시킨다. $f(@N)$의 값은? (단, $p,q$는 상수이다.)', val=V, lo=-99, w=[(o, '구간에 맞지 않는 식에 값을 넣었다.', '조건 확인'), (a * (N % (p + 1)) + b, '주기로 나눈 나머지를 다르게 구했다.', '주기 착각'), (b, '$x$가 주기의 배수라고 보고 $f(0)$의 값을 답했다.', '주기 착각')], sol=r'$x=@m$에서 연속이고 $f(0)=f(@p)$이므로 $p=@q,\; q=@r$이다. $f(@N)=f(@x)=@V$이다.', key='주기함수가 연속이면 한 주기의 양 끝에서 값이 같다.', app='이어지는 곳 두 군데에서 식을 하나씩 세운다.')
    V = q + r; return O(locals(), v=2, q=r'실수 전체의 집합에서 연속인 함수 $f(x)$가 닫힌구간 $[0,@p]$에서 $f(x)=\begin{cases}@A&(0\le x<@m)\\@B&(@m\le x\le@p)\end{cases}$이고, 모든 실수 $x$에 대하여 $f(x+@p)=f(x)$를 만족시킬 때, 두 상수 $p,q$에 대하여 $p+q$의 값은?', val=V, lo=-99, w=[(q - r, '$q$의 부호를 반대로 구했다.', SG), (q, '$p$의 값만 구했다.', DR), (r, '$q$의 값만 구했다.', DR)], sol=r'$x=@m$에서 연속이므로 $@x+@{m}p+q=@y$이다. $f(0)=f(@p)$이므로 $@z+@{p}p+q=@b$이다. 두 식을 풀면 $p=@q,\; q=@r$이고 합은 $@V$이다.'.replace('@{m}p', co(m, 'p', True)).replace('@x', F(c * m * m)).replace('@y', F(a * m + b)).replace('@z', F(c * p * p)), key='주기함수가 연속이면 한 주기의 양 끝에서 값이 같다.', app='이어지는 곳 두 군데에서 식을 하나씩 세운다.')


@tpl('23', A1, CT, 3, '분수함수가 연속일 조건', sa=True)
def contall(g):
    f = g.choice([1, 2])
    if f == 1:
        k = g.choice([1, 4, 9, 16, 25]); r = isqrt(k); c = g.choice([1, 2]); V = 2 * (2 * r) - 1; N = P([1, nz(g, -5, 5)]);
        return O(locals(), v=1, q=r'함수 $f(x)=\dfrac{@N}{x^2+ax+@k}$가 실수 전체의 집합에서 연속이 되도록 하는 정수 $a$의 개수는?', val=V, lo=0, w=[(V + 2, '분모가 0이 되는 중근의 경우까지 포함했다.', '경계 포함'), (2 * r - 1, '$a$가 양수인 경우만 세었다.', CA), (V - 1, '$a=0$인 경우를 빠뜨렸다.', CA)], sol=r'분모가 0이 되지 않아야 하므로 $x^2+ax+@k=0$이 실근을 갖지 않는다. $a^2-@F<0$에서 $-@R<a<@R$이고 정수는 $@V$개이다.'.replace('@F', str(4 * k)).replace('@R', str(2 * r)), key='분수함수는 분모가 0이 되지 않는 곳에서 연속이다.', app='분모의 판별식이 음수일 조건을 쓴다.')
    p, q = g.sample(range(-5, 6), 2); s, t = nz(g, -4, 5), g.randint(-5, 5); # g(x) 이차, 불연속점 2곳 → f = 이차/이차... f(x)g(x) 연속
    j1, j2 = sorted((p, q)); A, B, C = P([1, g.randint(-3, 3)]), str(g.randint(4, 9)), P([-1, g.randint(12, 18)]); n = g.choice([x for x in range(-4, 7) if x not in (p, q)]); V = (n - p) * (n - q); a, b = -(p + q), p * q
    if j2 - j1 < 2: raise Reject
    al = ev([1, int(A.replace('x', '') or 0)], j1); ga = ev([-1, int(C.replace('-x', '') or 0)], j2)
    if al == int(B) or ga == int(B): raise Reject
    return O(locals(), v=2, lv=4, q=r'함수 $f(x)=\begin{cases}@A&(x<@{j1})\\@B&(@{j1}\le x<@{j2})\\@C&(x\ge@{j2})\end{cases}$와 $g(x)=x^2+ax+b$에 대하여 함수 $f(x)g(x)$가 실수 전체의 집합에서 연속일 때, $g(@n)$의 값은? (단, $a,b$는 상수이다.)', val=V, lo=-99, w=[((n + p) * (n + q), '$g(x)$의 두 근의 부호를 반대로 썼다.', SG), (n * n + a * n - b, '두 근의 곱의 부호를 놓쳤다.', SG), (a + b, '$a+b$의 값을 구했다.', DR)], sol=r'$f(x)$는 $x=@{j1}$과 $x=@{j2}$에서 불연속이므로 $f(x)g(x)$가 연속이려면 $g(@{j1})=0,\; g(@{j2})=0$이어야 한다. $g(x)=@G$이므로 $g(@n)=@V$이다.'.replace('@G', f'({lin(j1)})({lin(j2)})'.replace('(x)', 'x')), key='불연속인 점에서 곱해지는 함수의 값이 0이면 곱은 연속이 된다.', app='불연속인 점이 두 곳이면 이차함수의 두 근이 정해진다.')


# ── 미분계수와 도함수 ─────────────────────────────────
@tpl('23', A2, DF, 2, '평균변화율과 순간변화율', sa=True)
def avgrate(g):
    f = g.choice([1, 2]); a = g.randint(-3, 2)
    if f == 1:
        b = a + 2 * g.randint(1, 4); p, q, r = nz(g, -4, 5), nz(g, -6, 6), g.randint(-5, 5); V = Fr(a + b, 2); E = P([p, q, r]); m = p * (a + b) + q
        return O(locals(), v=1, q=r'함수 $f(x)=@E$에서 $x$의 값이 $@a$에서 $@b$까지 변할 때의 평균변화율과 $x=c$에서의 순간변화율이 같을 때, 상수 $c$의 값은?', val=V, lo=-99, w=[(m, '평균변화율의 값을 답했다.', DR), (a + b, '이차항을 미분할 때 2를 곱하지 않았다.', CF), (Fr(b - a, 2), '구간의 길이의 절반을 구했다.', '개념 혼동')], sol=r'평균변화율은 $\dfrac{f(@b)-f(@a)}{@b-@!a}=@m$이고 $f^{\prime}(c)=@D$이다. 두 값이 같으므로 $c=@V$이다.'.replace('@D', P([2 * p, q], 'c')), key='평균변화율은 두 점을 잇는 직선의 기울기, 순간변화율은 접선의 기울기이다.', app='이차함수에서는 $c$가 구간의 가운데 값이 된다.')
    b = a + g.randint(2, 5); q = nz(g, -6, 6); r = g.randint(-5, 5); m = a * a + a * b + b * b + q; E = P([1, 0, q, r]); k = nz(g, -3, 3); V = 3 * k * k + q - m
    if V == 0: raise Reject
    return O(locals(), v=2, q=r'함수 $f(x)=@E$에서 $x$의 값이 $@a$에서 $@b$까지 변할 때의 평균변화율을 $m$이라 할 때, $f^{\prime}(@k)-m$의 값은?', val=V, lo=-999, w=[(-V, '빼는 순서를 바꾸었다.', DR), (3 * k * k + q - (ev([1, 0, q, r], b) - ev([1, 0, q, r], a)), '평균변화율에서 $x$의 값의 변화량으로 나누지 않았다.', '계산 누락'), (m, '평균변화율만 구했다.', DR)], sol=r'$m=\dfrac{f(@b)-f(@a)}{@b-@!a}=@m$이고 $f^{\prime}(x)=@D$에서 $f^{\prime}(@k)=@x$이다. 차는 $@V$이다.'.replace('@D', P([3, 0, q])).replace('@x', F(3 * k * k + q)), key='평균변화율은 두 점을 잇는 직선의 기울기, 순간변화율은 접선의 기울기이다.', app='함숫값의 차를 $x$의 값의 차로 나눈다.')


@tpl('23', A2, DF, 3, '미분가능할 조건', sa=True)
def diffcond(g):
    f = g.choice([1, 2]); p = g.choice([1, 2, -1, -2])
    if f == 1:
        k, r = nz(g, -3, 4), g.randint(-5, 6); C = [1, 0, k, r]; a = Fr(ev(dv(C), p), 2 * p); b = ev(C, p) - a * p * p; V = a + b
        if a.denominator > 1: raise Reject
        A, B = P(C), 'ax^2+b'
        return O(locals(), v=1, q=r'함수 $f(x)=\begin{cases}@A&(x<@p)\\@B&(x\ge@p)\end{cases}$가 $x=@p$에서 미분가능할 때, 두 상수 $a,b$에 대하여 $a+b$의 값은?', val=V, lo=-99, w=[(a, '$a$의 값만 구했다.', DR), (b, '$b$의 값만 구했다.', DR), (ev(C, p), '연속일 조건만 쓰고 미분계수를 확인하지 않았다.', '조건 누락'), (a - b, '$b$의 부호를 놓쳤다.', SG)], sol=r'연속이므로 $@s+b=@y$이고, 미분계수가 같으므로 $@t=@m$이다. $a=@a,\; b=@b$이므로 합은 $@V$이다.'.replace('@s', co(p * p, 'a', True)).replace('@t', co(2 * p, 'a', True)).replace('@y', F(ev(C, p))).replace('@m', F(ev(dv(C), p))), key='미분가능하면 연속이고, 좌우의 미분계수가 같다.', app='함숫값과 도함수의 값이 같다는 식을 하나씩 세운다.')
    k = nz(g, -4, 5); n = nz(g, -5, 6); q0 = nz(g, -4, 5); # f = (x-p)... |x-p|(x+k)
    V = -Fr(p); X = lin(p); c = g.randint(2, 4)
    return O(locals(), v=2, lv=2, q=r'함수 $f(x)=|@X|(@{c}x+a)$가 실수 전체의 집합에서 미분가능할 때, 상수 $a$의 값은?', val=-c * p, lo=-99, w=[(c * p, '부호를 놓쳤다.', SG), (-p, '$x$의 계수를 곱하지 않았다.', '계산 누락'), (0, '$x=0$에서의 값을 0으로 놓았다.', '개념 혼동')], sol=r'$x=@p$에서 좌미분계수는 $-(@x+a)$, 우미분계수는 $@x+a$이다. 두 값이 같으려면 $@x+a=0$이므로 $a=@y$이다.'.replace('@x', F(c * p)).replace('@y', F(-c * p)), key='절댓값 기호 안이 0이 되는 점에서 좌우의 미분계수가 같아야 한다.', app='곱해진 식이 그 점에서 0이 되면 꺾인 곳이 매끄러워진다.')


@tpl('23', A2, DF, 3, '함수의 관계식과 미분계수', sa=True)
def funeq(g):
    f = g.choice([1, 2]); k = nz(g, -3, 4); m = nz(g, -5, 6); n = g.randint(2, 6)
    if f == 1:
        V = m + k * n; T_ = co(k, 'xy') ; return O(locals(), v=1, q=r'미분가능한 함수 $f(x)$가 모든 실수 $x,y$에 대하여 $f(x+y)=f(x)+f(y)@{T_}$를 만족시키고 $f^{\prime}(0)=@m$일 때, $f^{\prime}(@n)$의 값은?', val=V, lo=-99, w=[(m, '$xy$가 들어 있는 항을 빠뜨렸다.', MS), (m + k, '$x=@n$을 곱하지 않았다.', '계산 누락'), (m * n, '$f(x)=' + co(m, 'x', True) + '$로 보고 계산했다.', '개념 혼동'), (m - k * n, '부호를 놓쳤다.', SG)], sol=r'$x=y=0$을 넣으면 $f(0)=0$이다. $f^{\prime}(@n)=\displaystyle\lim_{h\to0}\dfrac{f(@n+h)-f(@n)}h=\lim_{h\to0}\dfrac{f(h)@H}h=f^{\prime}(0)@K=@V$이다.'.replace('@H', co(k * n, 'h')).replace('@K', co(k * n, '')), key='도함수의 정의에 주어진 관계식을 넣는다.', app='$x$ 자리에 구하는 점, $y$ 자리에 $h$를 넣는다.')
    V = m * n + Fr(k * n * n, 2); return O(locals(), v=2, lv=4, q=r'미분가능한 함수 $f(x)$가 모든 실수 $x,y$에 대하여 $f(x+y)=f(x)+f(y)@T$를 만족시키고 $f^{\prime}(0)=@m$일 때, $f(@n)$의 값은?'.replace('@T', co(k, 'xy')), val=V, lo=-999, w=[(m + k * n, '$f^{\\prime}(@n)$의 값을 구했다.', DR), (m * n + k * n * n, '적분할 때 이차항의 계수를 2로 나누지 않았다.', CF), (m * n, '$xy$가 들어 있는 항을 빠뜨렸다.', MS)], sol=r'$f(0)=0$이고 $f^{\prime}(x)=\displaystyle\lim_{h\to0}\dfrac{f(h)@Hh}h=@D$이다. $f(x)=@G$이므로 $f(@n)=@V$이다.'.replace('@Hh', ('+' if k > 0 else '-') + ('' if abs(k) == 1 else str(abs(k))) + 'xh').replace('@D', P([k, m])).replace('@G', P([Fr(k, 2), m, 0])), key='도함수를 구한 뒤 $f(0)=0$을 써서 함수를 찾는다.', app='관계식의 $y$ 자리에 $h$를 넣어 도함수의 정의에 맞춘다.')


@tpl('23', A2, DF, 4, '도함수가 들어 있는 항등식', sa=True)
def derid(g):
    f = g.choice([1, 2]); a, b, c = nz(g, -3, 4), nz(g, -5, 6), nz(g, -6, 7); n = g.choice([-2, -1, 1, 2, 3]); V = ev([a, b, c], n)
    if f == 1: R0 = [3 * a, 2 * b, c]; E, s = 'f(x)+xf^{\\prime}(x)', r'$f(x)=ax^2+bx+c$라 하면 $f(x)+xf^{\prime}(x)=3ax^2+2bx+c$이다.'
    else:
        k = g.choice([2, 3]); R0 = [a * k, b * k + 2 * a, c * k + b]; E, s = f'{k}f(x)+f^{{\\prime}}(x)', r'$f(x)=ax^2+bx+c$라 하면 $@E=@{A_}x^2+(@k b+2a)x+(@k c+b)$이다.'.replace('@{A_}', f'{k}a').replace('@k ', str(k))
    Rr = P(R0); return O(locals(), v=f, q=r'이차함수 $f(x)$가 모든 실수 $x$에 대하여 $@E=@R$를 만족시킬 때, $f(@n)$의 값은?'.replace('@R', Rr), val=V, lo=-999, w=[(ev(R0, n), '주어진 식의 오른쪽에 값을 넣었다.', DR), (2 * a * n + b, '$f^{\\prime}(@n)$의 값을 구했다.', DR), (V - 2 * c, '상수항의 부호를 놓쳤다.', SG), (V - b * n, '일차항을 빠뜨렸다.', MS)], sol=s + r' 계수를 비교하면 $f(x)=@F$이므로 $f(@n)=@V$이다.'.replace('@F', P([a, b, c])), key='$f(x)$를 문자 계수로 놓고 양변의 계수를 비교한다.', app='최고차항의 계수부터 차례로 정한다.')


@tpl('23', A2, DF, 4, '(x−a)²으로 나누어떨어질 조건', sa=True)
def divsq(g):
    f = g.choice([1, 2]); p = g.choice([1, -1, 1, 2]); n = g.choice([3, 4, 5, 6, 8, 10]) if abs(p) == 1 else g.choice([3, 4]); D = f'({lin(p)})^2'
    if f == 1:
        a = -n * p**(n - 1); b = -(p**n + a * p); V = g.choice([a + b, a * b]); t = 'a+b' if V == a + b else 'ab'
        return O(locals(), v=1, q=r'다항식 $x^{@n}+ax+b$가 $@D$으로 나누어떨어질 때, 두 상수 $a,b$에 대하여 $@t$의 값은?', val=V, lo=-999, w=[(-V, '부호를 놓쳤다.', SG), (a - b if t == 'a+b' else a + b, '$b$의 부호를 놓쳤다.' if t == 'a+b' else '곱이 아니라 합을 구했다.', SG if t == 'a+b' else DR), (a, '$a$의 값만 구했다.', DR)], sol=r'$f(x)=x^{@n}+ax+b$라 하면 $f(@p)=0,\; f^{\prime}(@p)=0$이다. $f^{\prime}(@p)=@x+a=0$에서 $a=@a$, $f(@p)=0$에서 $b=@b$이다. 구하는 값은 $@V$이다.'.replace('@x', F(n * p**(n - 1))), key='$(x-a)^2$으로 나누어떨어지면 $f(a)=0$이고 $f^{\\prime}(a)=0$이다.', app='함숫값과 미분계수의 식을 하나씩 세운다.')
    k = g.randint(1, 5); y = p**n + k; m = n * p**(n - 1); c = y - m * p; x = g.choice([v for v in (0, 2, 3, -1) if v != p]); V = m * x + c
    return O(locals(), v=2, q=r'다항식 $x^{@n}+@k$를 $@D$으로 나누었을 때의 나머지를 $R(x)$라 할 때, $R(@x)$의 값은?', val=V, lo=-999, w=[(y, '$x=@p$일 때의 값을 나머지로 보았다.', '개념 혼동'), (m * x + y, '나머지의 상수항을 $f(@p)$의 값으로 썼다.', '계산 확인'), (m, '나머지의 $x$의 계수를 답했다.', DR)], sol=r'$f(x)=@D Q(x)+ax+b$라 하면 $f(@p)=@A=@y,\; f^{\prime}(@p)=a=@m$이다. $R(x)=@G$이므로 $R(@x)=@V$이다.'.replace('@D Q', D + 'Q').replace('@A', {1: 'a+b', -1: '-a+b', 2: '2a+b'}[p]).replace('@G', P([m, c])), key='$(x-a)^2$으로 나눈 나머지는 일차 이하의 식이고, $f(a)$와 $f^{\\prime}(a)$로 정해진다.', app='항등식의 양변을 미분해 $x=a$를 넣는다.')


@tpl('23', A2, DF, 3, '미분계수의 정의를 이용한 극한', sa=True)
def derlim(g):
    f = g.choice([1, 2, 3]); p = g.choice([1, 2, 3, -1, -2]); A, D = nz(g, -5, 7), nz(g, -5, 6)
    if f == 1: V = A - p * D; X = lin(p); return O(locals(), v=1, q=r'다항함수 $f(x)$에 대하여 $f(@p)=@A,\; f^{\prime}(@p)=@D$일 때, $\displaystyle\lim_{x\to@p}\dfrac{xf(@p)-@N}{@X}$의 값은?'.replace('@N', co(p, 'f(x)', True)).replace('--f(x)', '+f(x)').replace('--', '+'), val=V, lo=-99, w=[(D - A, '$f(x)$와 $x$의 역할을 바꾸어 계산했다.', '계산 확인'), (A + p * D, '묶어 낼 때 부호를 놓쳤다.', SG), (A - D, '$@p$를 곱하지 않았다.' if p != 1 else FILL, '계산 누락'), (-p * D, '$f(@p)$가 남는 항을 빠뜨렸다.', MS)], sol=r'분자를 $(@X)f(@p)-@P\{f(x)-f(@p)\}$로 고치면 구하는 값은 $f(@p)-@P f^{\prime}(@p)=@V$이다.'.replace('@P f', ('(' + str(p) + ')' if p < 0 else str(p) if p != 1 else '') + 'f').replace('@P', '(' + str(p) + ')' if p < 0 else str(p) if p != 1 else ''), key='$\\dfrac{f(x)-f(a)}{x-a}$가 나타나도록 같은 항을 더하고 뺀다.', app='분자에 $af(a)$를 빼고 더한다.')
    if f == 2:
        a, b = g.sample([1, 2, 3, 4], 2); s = g.choice([1, -1]); c = g.choice([1, 2, 3]); V = Fr((a + s * b) * D, c)
        if a + s * b == 0: raise Reject
        U = lambda k: f'{p}{"+" if k > 0 else "-"}{"" if abs(k) == 1 else abs(k)}h'
        return O(locals(), v=2, q=r'다항함수 $f(x)$에 대하여 $f^{\prime}(@p)=@D$일 때, $\displaystyle\lim_{h\to0}\dfrac{f(@A)-f(@B)}{@C}$의 값은?'.replace('@A', U(a)).replace('@B', U(-s * b)).replace('@C', co(c, 'h', True)), val=V, lo=-99, w=[(Fr((a - s * b) * D, c), '두 항을 나누어 계산할 때 부호를 놓쳤다.', SG), (Fr(D, c), '$h$ 앞의 계수를 맞추지 않았다.', '계산 누락'), (Fr(a * D, c), '두 번째 항에서 나오는 값을 빠뜨렸다.', MS)], sol=r'$f(@p)$를 빼고 더해 두 부분으로 나누면, 앞부분과 뒷부분에서 미분계수가 각각 나온다. 극한값은 $\dfrac{@a@S}{@c}\times f^{\prime}(@p)=@V$이다.'.replace('@S', f'{"+" if s > 0 else "-"}{b}'), key='분모의 식을 $f$ 안에서 늘어난 양과 같게 맞춘다.', app='$f(a+mh)-f(a+nh)$이면 계수는 $m-n$이다.')
    p = abs(p); V = 2 * p * D; q = p * p; X = lin(p)
    return O(locals(), v=3, q=r'다항함수 $f(x)$에 대하여 $f(@q)=@A,\; f^{\prime}(@q)=@D$일 때, $\displaystyle\lim_{x\to@p}\dfrac{f(x^2)-f(@q)}{@X}$의 값은?', val=V, lo=-999, w=[(D, '분모를 $x^2-@q$로 맞추면서 생긴 $x+@p$를 곱하지 않았다.', '계산 누락'), (2 * p * A, '미분계수 대신 함숫값을 썼다.', DR), (Fr(D, 2 * p), '$x+@p$의 값으로 나누었다.', CF)], sol=r'분모와 분자에 $x+@p$를 곱하면 $\dfrac{f(x^2)-f(@q)}{x^2-@q}\times(x+@p)$이다. 극한값은 $f^{\prime}(@q)\times@s=@V$이다.'.replace('@s', str(2 * p)), key='$f$ 안의 식과 분모의 식이 같은 모양이 되도록 고친다.', app='$x^2-a^2=(x-a)(x+a)$를 이용한다.')


# ── 도함수의 활용 ───────────────────────────────────
@tpl('23', A2, AP, 3, '극값을 가질 조건', sa=True)
def extexist(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        m, c = g.choice([(1, 3), (1, 12), (1, 27), (1, 6), (1, 9), (1, 15), (2, 6), (1, 5)]); c0 = 3 * m * c; V = 0; ok = [a for a in range(-40, 41) if a * a - 3 * m * c <= 0]; V = len(ok); E = f'{co(m, "x^3", True)}+ax^2+{c}x'; st = [a for a in ok if a * a - 3 * m * c < 0]
        return O(locals(), v=1, q=r'함수 $f(x)=@E$가 극값을 갖지 않도록 하는 정수 $a$의 개수는?', val=V, lo=0, w=[(len(st) if len(st) != V else V - 2, '도함수가 중근을 갖는 경우를 빠뜨렸다.' if len(st) != V else FILL, '경계 확인'), ((V - 1) // 2, '$a$가 양수인 경우만 세었다.', CA), (V - 1, '$a=0$인 경우를 빠뜨렸다.', CA)], sol=r'$f^{\prime}(x)=@A+2ax+@c$가 서로 다른 두 실근을 갖지 않아야 한다. $a^2-@z\le0$을 만족시키는 정수는 $@V$개이다.'.replace('@A', co(3 * m, 'x^2', True)).replace('@z', str(c0)), key='삼차함수가 극값을 가지려면 도함수가 서로 다른 두 실근을 가져야 한다.', app='도함수가 중근을 가지면 극값이 없다는 점에 주의한다.')
    if f == 2:
        k = g.choice([2, 4, 6, 8, 10, 12]);
        # f = x^4 + k... f' = 4x(x²+... ) : f=x^4 - 2k... f=x⁴+ (4/3)·m x³ + a·2 x² → f' = 4x(x²+m x + a), 극댓값 존재 → a≠0, m²-4a>0
        m = g.choice([3, 6, 9]); mm = m; c = Fr(4 * m, 3); lim_ = Fr(m * m, 4); ok = [a for a in range(1, 40) if a < lim_]; V = len(ok)
        return O(locals(), v=2, lv=4, q=r'함수 $f(x)=x^4+@{c}x^3+2ax^2$이 극댓값을 갖도록 하는 자연수 $a$의 개수는?', val=V, lo=0, w=[(V + 1, '경계의 값 $@l$보다 작은 자연수를 하나 더 세었다.'.replace('@l', F(lim_)), '경계 확인'), (m * m // 2, '판별식에서 $4a$를 $2a$로 썼다.', CF), (V - 1, '자연수를 하나 빠뜨리고 세었다.', '세기 실수')], sol=r'$f^{\prime}(x)=4x(x^2+@{m}x+a)$이다. 극댓값을 가지려면 $f^{\prime}(x)=0$이 서로 다른 세 실근을 가져야 하므로 $a\ne0$이고 $@M-4a>0$이다. 자연수 $a$는 $@V$개이다.'.replace('@M', str(m * m)), key='최고차항의 계수가 양수인 사차함수가 극댓값을 가지려면 도함수가 서로 다른 세 실근을 가져야 한다.', app='도함수를 인수분해해 남은 이차식의 판별식과 근을 함께 본다.')
    p, q = sorted(g.sample(range(-4, 5), 2)); a = -Fr(3 * (p + q), 2); b = 3 * p * q; k = g.randint(-5, 8)
    if a.denominator > 1: raise Reject
    a = int(a); V = a + b; t = g.choice([0, 1]); Mx = ev([1, a, b, k], p); X = V if t == 0 else ev([1, a, b, k], q)
    if t and (Mx > 60 or abs(X) > 90): raise Reject
    return O(locals(), v=3 + t, q=(r'함수 $f(x)=x^3+ax^2+bx@K$가 $x=@p$에서 극대이고 $x=@q$에서 극소일 때, 두 상수 $a,b$에 대하여 $a+b$의 값은?' if t == 0 else r'함수 $f(x)=x^3+ax^2+bx+c$가 $x=@p$에서 극댓값 $@{Mx}$를 갖고 $x=@q$에서 극소일 때, $f(x)$의 극솟값은? (단, $a,b,c$는 상수이다.)').replace('@K', co(k, '')), val=X, lo=-999, w=([(-a + b, '두 근의 합에서 $a$의 부호를 놓쳤다.', SG), (2 * a + b, '두 근의 합을 2로 나누지 않았다.', '계산 누락'), (a, '$a$의 값만 구했다.', DR)] if t == 0 else [(X - k, '상수항 $c$를 더하지 않았다.', MS), (X - Mx, '극댓값과의 차만 구했다.', MS), (-Mx, '극댓값과 부호가 반대라고 보았다.', '개념 혼동')]), sol=r'$f^{\prime}(x)=3x^2+2ax+b=0$의 두 근이 $@p,@q$이므로 $a=@a,\; b=@b$이다. ' + (r'합은 $@V$이다.' if t == 0 else r'$f(@p)=@{Mx}$에서 $c=@k$이고 극솟값은 $f(@q)=@X$이다.'), key='극값을 갖는 $x$의 값은 도함수의 근이다.', app='근과 계수의 관계로 $a,b$를 바로 구한다.')


@tpl('23', A2, AP, 4, '최대·최소의 활용', sa=True)
def optbox(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a = g.choice([6, 12, 18, 24, 30]); x = Fr(a, 6); V = x * (a - 2 * x)**2; b = []; s, o = 140, 14; c = 32; b.append(path([(o, o), (o + s, o), (o + s, o + s), (o, o + s), (o, o)]));
        for i, j in ((0, 0), (1, 0), (0, 1), (1, 1)): X0, Y0 = o + i * s, o + j * s; dx, dy = c * (1 - 2 * i), c * (1 - 2 * j); b += [line(X0 + dx, Y0, X0 + dx, Y0 + dy, 'ds'), line(X0, Y0 + dy, X0 + dx, Y0 + dy, 'ds')]
        b += [txt(o + s / 2, o + s + 15, f'{a} cm'), txt(o + c / 2, o - 3, 'x')]; fig = svg(170, 178, b, '네 귀퉁이에서 같은 크기의 정사각형을 잘라 내는 정사각형 종이')
        return O(locals(), v=1, fig=fig, q=r'한 변의 길이가 $@a$ cm인 정사각형 모양의 종이의 네 귀퉁이에서 크기가 같은 정사각형을 잘라 내고 남은 부분을 접어 뚜껑이 없는 직육면체 모양의 상자를 만든다. 상자의 부피의 최댓값은 몇 $\mathrm{cm}^3$인가?', val=V, lo=1, w=[(x, '부피가 최대일 때 잘라 내는 정사각형의 한 변의 길이를 답했다.', DR), (x * (a - x)**2, '밑면의 한 변에서 잘라 낸 길이를 한 번만 뺐다.', '계산 누락'), ((a - 2 * x)**2, '밑면의 넓이만 구했다.', MS)], sol=r'잘라 내는 정사각형의 한 변의 길이를 $x$ cm라 하면 부피는 $V(x)=x(@a-2x)^2$ ($0<x<@h$)이다. $V^{\prime}(x)=(@a-2x)(@a-6x)=0$에서 $x=@x$일 때 최대이고 최댓값은 $@V$이다.'.replace('@h', str(a // 2)), key='부피를 한 문자의 식으로 나타내고 문자의 범위를 정한다.', app='밑면의 한 변의 길이는 양쪽에서 잘려 나간 만큼 짧아진다.')
    if f == 2:
        r, h = g.choice([(3, 4), (3, 6), (6, 9), (6, 4), (3, 9), (6, 12), (9, 6), (3, 5), (6, 5)]); x = Fr(2 * r, 3); V = x * x * h * (1 - x / r)
        return O(locals(), v=2, q=r'밑면의 반지름의 길이가 $@r$이고 높이가 $@h$인 원뿔에 내접하는 원기둥이 있다. 원기둥의 한 밑면이 원뿔의 밑면 위에 있을 때, 이 원기둥의 부피의 최댓값은?', val=V, tex=lambda v: F(v) + '\\pi' if v != 1 else '\\pi', lo=1, w=[(Fr(r * r * h, 3), '원뿔의 부피를 구했다.', DR), (Fr(r * r, 4) * Fr(h, 2), '반지름의 길이가 원뿔의 절반일 때 최대라고 보았다.', '개념 혼동'), (x * x * h, '원기둥의 높이를 원뿔의 높이와 같게 보았다.', '계산 누락')], sol=r'원기둥의 밑면의 반지름의 길이를 $x$라 하면 닮음에서 높이는 $@h-@k x$이다. 부피는 $\pi x^2(@h-@k x)$이고 도함수는 $x=@x$에서 0이 되므로 최댓값은 $@W$이다.'.replace('@k x', co(Fr(h, r), 'x', True)).replace('@W', (F(V) if V != 1 else '') + '\\pi'), key='닮음으로 높이를 반지름의 길이의 식으로 나타낸다.', app='원뿔을 세로로 자른 단면에서 닮은 삼각형을 찾는다.')
    p = g.choice([1, 2, 3]); c = g.choice([1, 2, 3]); # 곡선 y=x² 위의 점과 점(3,0)의 거리 최소: x³·2 + x - 3 =0 → x=1. 일반: 점 (k,0), 2x³+x-k=0 → k=2t³+t
    t = g.choice([1, 2]); k = 2 * t**3 + t; V = (t - k)**2 + t**4;
    q0 = g.choice([0, 1, 2]); # y=x²+q0, 점 (k', q0)
    return O(locals(), v=3, q=r'곡선 $y=x^2@Q$ 위의 점과 점 $(@k,@q)$ 사이의 거리의 최솟값은?'.replace('@Q', co(q0, '')).replace('@q', str(q0)), val=V, tex=lambda v: R(v), step=max(1, V // 9), lo=1, w=[(k * k, '곡선의 꼭짓점까지의 거리를 구했다.', '개념 혼동'), (t, '거리가 최소일 때의 $x$좌표를 답했다.', DR), ((t - k)**2 + t * t, '점의 $y$좌표를 $x^2$이 아니라 $x$로 썼다.', '계산 확인')], sol=r'곡선 위의 점을 $(t,t^2@Q)$라 하면 거리의 제곱은 $g(t)=(t-@k)^2+t^4$이다. $g^{\prime}(t)=4t^3+2t-@m=0$에서 $t=@t$일 때 최소이고 거리의 최솟값은 $@W$이다.'.replace('@Q', co(q0, '')).replace('@m', str(2 * k)).replace('@W', R(V)), key='거리의 제곱을 한 문자의 식으로 나타내 최솟값을 구한다.', app='도함수가 0이 되는 정수를 넣어 찾는다.')


@tpl('23', A2, AP, 3, '도함수의 그래프 해석')
def fprimebogi(g):
    f = g.choice([1, 2]); s = g.choice([1, -1])
    if f == 1: r = sorted(g.sample(range(-2, 4), 2)); h = lambda x: s * (x - r[0]) * (x - r[1])
    else: r = sorted(g.sample(range(-3, 4), 3)); h = lambda x: s * (x - r[0]) * (x - r[1]) * (x - r[2])
    lo_, hi = r[0] - 1.2, r[-1] + 1.2; ys = [h(lo_ + (hi - lo_) * i / 80) for i in range(81)]; M = max(map(abs, ys)); pl = Plot(min(lo_, -.7), max(hi, .7), min(ys) - .1 * M, max(ys) + .1 * M, 250, 160).cross(); pl.curve(h, lo_, hi, n=90)
    for x in r:
        if x: pl.text(x, 0, str(x).replace('-', '−'), dy=14, dx=-6 if h(x + .1) < 0 else 7)
    fig = pl.out("도함수 y=f'(x)의 그래프"); sg = lambda x: h(x) > 0; mx = [x for x in r if sg(x - .1) and not sg(x + .1)]; mn = [x for x in r if not sg(x - .1) and sg(x + .1)]; pool = []
    for x in r: pool.append((f'함수 $f(x)$는 $x={x}$에서 극대이다.', int(x in mx), f'$f^{{\\prime}}(x)$의 부호가 ' + ('양에서 음' if x in mx else '음에서 양') + f'으로 바뀌므로 $x={x}$에서 ' + ('극대' if x in mx else '극소') + '이다.'))
    iv = [(r[i], r[i + 1]) for i in range(len(r) - 1)]
    for a, b in iv: up = sg((a + b) / 2); pool.append((f'함수 $f(x)$는 열린구간 $({a},{b})$에서 증가한다.', int(up), f'이 구간에서 $f^{{\\prime}}(x)$의 값이 ' + ('양수이므로 증가한다.' if up else '음수이므로 감소한다.'))); pool.append((f'$f({a})>f({b})$이다.', int(not up), f'두 값 사이에서 함수가 ' + ('증가하므로' if up else '감소하므로') + f' $f({a}){"<" if up else ">"}f({b})$이다.'))
    pool.append((f'함수 $f(x)$가 극값을 갖는 $x$의 값은 {len(r)}개이다.', 1, f'$f^{{\\prime}}(x)$의 부호가 바뀌는 곳이 {len(r)}군데이다.')); m = Fr(r[0] + r[1], 2)
    if f == 1: pool.append((f'함수 $f(x)$는 $x={F(m)}$에서 ' + ('극솟값' if s > 0 else '극댓값') + '을 갖는다.', 0, f'$x={F(m)}$에서 $f^{{\\prime}}(x)$가 가장 ' + ('작을' if s > 0 else '클') + ' 뿐 0이 아니므로 극값을 갖지 않는다.'))
    pk = g.sample(pool, 3)
    if len({x[0][:14] for x in pk}) < 3: raise Reject
    n = '삼' if f == 1 else '사'
    return dict(v=f, lv=2 + f, fig=fig, q=f'{n}차함수 $f(x)$의 도함수 $y=f^{{\\prime}}(x)$의 그래프가 그림과 같을 때, 〈보기〉에서 옳은 것만을 있는 대로 고른 것은?', bogi=[(t, bool(o), w, '그래프 해석') for t, o, w in pk], key='도함수의 부호가 양이면 증가, 음이면 감소이고, 부호가 바뀌는 곳에서 극값을 갖는다.', app='$f(x)$의 그래프가 아니라 $f^{\\prime}(x)$의 그래프임을 먼저 확인한다.')


@tpl('23', A2, AP, 3, '두 곡선이 한 점에서 접할 조건', sa=True)
def commtan(g):
    p = nz(g, -2, 3); k, c = nz(g, -4, 5), g.randint(-5, 5); y, m = p**3 + k * p + c, 3 * p * p + k; # y=x³+kx+c 와 y=x²+ax+b
    q = g.choice([1, 2, -1]); a = m - 2 * q * p; b = y - q * p * p - a * p; f = g.choice([1, 2]); V = a + b if f == 1 else a * b
    if a == 0 or b == 0: raise Reject
    A = P([1, 0, k, c]); B = co(q, 'x^2', True) + '+ax+b'
    return O(locals(), v=f, q=r'두 곡선 $y=@A$와 $y=@B$가 $x=@p$인 점에서 공통인 접선을 가질 때, 두 상수 $a,b$에 대하여 ' + ('$a+b$의 값은?' if f == 1 else '$ab$의 값은?'), val=V, lo=-999, w=[(a - b if f == 1 else a + b, '$b$의 부호를 놓쳤다.' if f == 1 else '곱이 아니라 합을 구했다.', SG if f == 1 else DR), (a, '$a$의 값만 구했다.', DR), (m, '접선의 기울기를 답했다.', DR), (y, '접점의 $y$좌표를 답했다.', DR)], sol=r'$x=@p$에서 접선의 기울기가 같으므로 $@m=@x+a$, 함숫값이 같으므로 $@y=@z+@w+b$이다. $a=@a,\; b=@b$이므로 구하는 값은 $@V$이다.'.replace('@x', F(2 * q * p)).replace('@z', F(q * p * p)).replace('+@w', co(p, 'a')), key='공통인 접선을 가지면 함숫값과 미분계수가 모두 같다.', app='기울기로 $a$를, 함숫값으로 $b$를 구한다.')


@tpl('23', A2, AP, 4, '접선이 곡선과 다시 만나는 점', sa=True)
def tanagain(g):
    a, b, c = g.randint(-4, 4), g.randint(-5, 5), g.randint(-5, 5); t = nz(g, -2, 3); s = -a - 2 * t
    if s == t or abs(s) > 6: raise Reject
    C = [1, a, b, c]; E = P(C); m = ev(dv(C), t); FC = FC_(t, s); y, z = ev(C, t), ev(C, s); must(z == m * (s - t) + y); f = g.choice([1, 2]); V = s if f == 1 else abs(s - t)
    if f == 1: return O(locals(), v=1, q=r'곡선 $y=@E$ 위의 점 $(@t,@y)$에서의 접선이 이 곡선과 다시 만나는 점의 $x$좌표는?', val=V, lo=-99, w=[(-V, '부호를 놓쳤다.', SG), (-a - t, '접점의 $x$좌표를 한 번만 뺐다. 접점에서는 중근이다.', '개념 혼동'), (z, '다시 만나는 점의 $y$좌표를 구했다.', DR), (m, '접선의 기울기를 답했다.', DR)], sol=r'접선의 기울기는 $@m$이므로 방정식은 $y=@T$이다. 곡선과 연립하면 $@{FC}=0$이므로 다시 만나는 점의 $x$좌표는 $@V$이다.'.replace('@T', P([m, y - m * t])).replace('@X', lin(t)).replace('@Y', lin(s)), key='접점의 $x$좌표는 연립한 방정식의 중근이다.', app='삼차방정식에서 중근을 알면 나머지 근은 인수분해로 바로 나온다.')
    d = s - t; V = d * d * (1 + m * m); n = isqrt(1 + m * m)
    return O(locals(), v=2, q=r'곡선 $y=@E$ 위의 점 $\mathrm{A}(@t,@y)$에서의 접선이 이 곡선과 다시 만나는 점을 $\mathrm{B}$라 할 때, 선분 $\mathrm{AB}$의 길이는?', val=V, tex=lambda v: R(v), step=d * d, lo=1, w=[(d * d, '두 점의 $x$좌표의 차만 구했다.', MS), (d * d + m * m, '$y$좌표의 차를 기울기로 썼다.', '계산 누락'), (s * s + z * z, '원점에서 점 $\\mathrm{B}$까지의 거리를 구했다.', DR)], sol=r'접선의 방정식은 $y=@T$이고 곡선과 연립하면 $@{FC}=0$이다. 점 $\mathrm{B}$의 좌표는 $(@s,@z)$이므로 길이는 $@W$이다.'.replace('@T', P([m, y - m * t])).replace('@X', lin(t)).replace('@Y', lin(s)).replace('@W', R(V)), key='접점의 $x$좌표는 연립한 방정식의 중근이다.', app='기울기가 $m$인 직선 위의 두 점 사이의 거리는 $x$좌표의 차의 $\\sqrt{1+m^2}$배이다.')


@tpl('23', A2, AP, 3, '접선과 수직인 직선, 삼각형의 넓이', sa=True)
def tantri(g):
    f = g.choice([1, 2]); k, c = nz(g, -4, 5), nz(g, -6, 8); t = nz(g, -2, 3)
    if f == 1:
        C = [1, 0, k, c]; m, y = ev(dv(C), t), ev(C, t); n = y - m * t
        if m == 0 or n == 0: raise Reject
        V = abs(Fr(n * n, 2 * m)); E = P(C)
        if V.denominator > 12 or V > 200: raise Reject
        return O(locals(), v=1, q=r'곡선 $y=@E$ 위의 점 $(@t,@y)$에서의 접선과 $x$축, $y$축으로 둘러싸인 삼각형의 넓이는?', val=V, lo=0, w=[(2 * V, '$\\dfrac12$을 곱하지 않았다.', '계산 누락'), (abs(Fr(n * m, 2)), '$x$절편을 기울기로 썼다.', '계산 확인'), (abs(Fr(y * t, 2)), '접점의 두 좌표로 넓이를 구했다.', '개념 혼동')], sol=r'접선의 방정식은 $y=@T$이다. $x$절편은 $@u$, $y$절편은 $@n$이므로 넓이는 $@V$이다.'.replace('@T', P([m, n])).replace('@u', F(Fr(-n, m))), key='접선의 $x$절편과 $y$절편을 두 변으로 하는 직각삼각형이다.', app='접선의 방정식을 구한 뒤 절편의 절댓값을 쓴다.')
    a = g.choice([1, 1, 2, -1]); C = [a, nz(g, -4, 4), c]; m, y = ev(dv(C), t), ev(C, t)
    if m == 0 or y == 0 or abs(m) > 6 or abs(y) > 8: raise Reject
    V = abs(Fr(y * y, 2)) * (abs(m) + Fr(1, abs(m))); E = P(C); x1, x2 = t - Fr(y, m), t + m * y; must(V == abs(x1 - x2) * abs(y) / 2)
    if V.denominator > 12: raise Reject
    return O(locals(), v=2, lv=4, q=r'곡선 $y=@E$ 위의 점 $\mathrm{P}(@t,@y)$에서의 접선과, 점 $\mathrm{P}$를 지나고 이 접선에 수직인 직선이 $x$축과 만나는 점을 각각 $\mathrm{A, B}$라 할 때, 삼각형 $\mathrm{PAB}$의 넓이는?', val=V, lo=0, w=[(2 * V, '$\\dfrac12$을 곱하지 않았다.', '계산 누락'), (abs(Fr(y * y, 2)) * abs(abs(m) - Fr(1, abs(m))), '두 점이 같은 쪽에 있다고 보고 길이를 뺐다.', SG), (abs(x1 - x2), '밑변의 길이만 구했다.', MS)], sol=r'접선의 기울기는 $@m$이고 수직인 직선의 기울기는 $@w$이다. 두 직선의 $x$절편은 각각 $@{x1}, @{x2}$이고 높이는 $@h$이므로 넓이는 $@V$이다.'.replace('@w', F(Fr(-1, m))).replace('@h', str(abs(y))), key='수직인 두 직선의 기울기의 곱은 $-1$이다.', app='밑변은 $x$축 위에 있고 높이는 점 $\\mathrm{P}$의 $y$좌표의 절댓값이다.')


@tpl('23', A2, AP, 4, '절댓값을 붙인 함수의 미분가능성', sa=True)
def absdiff(g):
    p, q = sorted(g.sample(range(-3, 4), 2));
    if (p + q) % 2: raise Reject
    c = g.randint(-6, 6); C = [1, -Fr(3 * (p + q), 2), 3 * p * q, c]; M_, m = ev(C, p), ev(C, q); E = P(C); f = g.choice([1, 2])
    pl = Plot(p - 1.3, q + 1.3, -.4 * float(M_ - m), 1.25 * float(M_ - m), 230, 170); md = float(m + (M_ - m) * Fr(2, 5)); pl.curve(lambda x: abs(float(ev(C, x)) - md), p - 1.3, q + 1.3, n=200); pl.seg(p - 1.3, 0, q + 1.3, 0, 'ax'); fig = pl.out('삼차함수의 그래프에서 x축 아래 부분을 위로 접어 올린 그래프')
    if f == 1:
        V = M_ - m - 1
        if V > 200: raise Reject
        return O(locals(), v=1, fig=fig, q=r'함수 $f(x)=@E$에 대하여 함수 $y=|f(x)-k|$가 미분가능하지 않은 점의 개수가 3이 되도록 하는 정수 $k$의 개수는? (그림은 $k$의 한 값에 대한 그래프이다.)', val=V, lo=0, w=[(V + 2, '극댓값과 극솟값도 포함했다. 이때는 접하는 점에서 미분가능하다.', '경계 포함'), (V + 1, '한쪽 극값을 포함했다.', '경계 포함'), (M_ + m, '극댓값과 극솟값의 차가 아니라 합을 썼다.', SG)], sol=r'$y=|f(x)-k|$는 $f(x)=k$이면서 접하지 않는 점에서 미분가능하지 않다. 이런 점이 3개이려면 직선 $y=k$가 곡선과 서로 다른 세 점에서 만나야 한다. 극댓값이 $@A$, 극솟값이 $@B$이므로 정수 $k$는 $@V$개이다.'.replace('@A', F(M_)).replace('@B', F(m)), key='접어 올린 곳이 꺾이면 미분가능하지 않고, 접하면 미분가능하다.', app='직선 $y=k$와 곡선이 만나는 점의 개수로 바꾸어 생각한다.')
    V = M_;
    return O(locals(), v=2, q=r'함수 $f(x)=@E$에 대하여 함수 $y=|f(x)-k|$가 오직 한 점에서만 미분가능하지 않도록 하는 실수 $k$의 값의 범위는 $k\le\alpha$ 또는 $k\ge\beta$이다. $\beta-\alpha$의 값은?', val=M_ - m, lo=1, w=[(M_, '극댓값만 답했다.', DR), (q - p, '극값을 갖는 $x$의 값의 차를 구했다.', DR), (M_ + m, '극댓값과 극솟값의 합을 구했다.', DR)], sol=r'직선 $y=k$가 곡선과 접하지 않고 만나는 점이 하나뿐이어야 한다. 극댓값 $\beta=@A$, 극솟값 $\alpha=@B$이고, 직선이 극값을 갖는 점에서 접할 때도 그 점에서는 미분가능하다. 차는 $@D$이다.'.replace('@A', F(M_)).replace('@B', F(m)).replace('@D', F(M_ - m)), key='접어 올린 곳이 꺾이면 미분가능하지 않고, 접하면 미분가능하다.', app='극값을 지나는 직선이 경계가 된다.')


@tpl('23', A2, AP, 3, '두 점의 속도와 위치', sa=True)
def twomove(g):
    f = g.choice([1, 2]); a = g.randint(1, 3); T0 = g.randint(1, 5)
    if f == 1:
        b = g.randint(1, 6); k = 2 * a * T0 - 0; p = g.randint(1, 3); # x1=a t²+b t, x2 = c t² + d t, 속도 같은 시각 T0
        c = a + g.randint(1, 2); d = b - 2 * (c - a) * T0; X1, X2 = P([a, b, 0], 't'), P([c, d, 0], 't'); V = abs((a - c) * T0 * T0 + (b - d) * T0)
        if d == 0 or V == 0: raise Reject
        return O(locals(), v=1, q=r'수직선 위를 움직이는 두 점 $\mathrm{P, Q}$의 시각 $t\;(t\ge0)$에서의 위치가 각각 $x_1=@{X1},\; x_2=@{X2}$이다. 두 점의 속도가 같아지는 순간 두 점 $\mathrm{P, Q}$ 사이의 거리는?', val=V, lo=0, w=[(T0, '속도가 같아지는 시각을 답했다.', DR), (2 * a * T0 + b, '그때의 속도를 답했다.', DR), (0, '속도가 같으면 위치도 같다고 보았다.', '개념 혼동'), (2 * V, '위치의 차를 구할 때 이차항의 차를 빠뜨렸다.', MS)], sol=r'속도는 각각 $@A,\; @B$이고 $t=@{T0}$일 때 같다. 이때 두 점의 위치는 $@C, @D$이므로 거리는 $@V$이다.'.replace('@A', P([2 * a, b], 't')).replace('@B', P([2 * c, d], 't')).replace('@C', F(a * T0 * T0 + b * T0)).replace('@D', F(c * T0 * T0 + d * T0)), key='위치를 미분하면 속도이다.', app='속도가 같다는 식에서 시각을 구한 뒤 위치의 식에 넣는다.')
    p, q = g.sample(range(1, 9), 2); V = abs(p - q); X1, X2 = P([1, -2 * p, g.randint(-3, 5)], 't'), P([1, -2 * q, g.randint(-3, 5)], 't'); lo_, hi = sorted((p, q))
    return O(locals(), v=2, q=r'수직선 위를 움직이는 두 점 $\mathrm{P, Q}$의 시각 $t\;(t\ge0)$에서의 위치가 각각 $x_1=@{X1},\; x_2=@{X2}$이다. 두 점이 서로 반대 방향으로 움직이는 시간의 길이는?', val=V, lo=0, w=[(lo_, '반대 방향으로 움직이기 시작하는 시각을 답했다.', DR), (hi, '다시 같은 방향으로 움직이기 시작하는 시각을 답했다.', DR), (2 * V, '속도의 식에서 2로 나누지 않았다.', '계산 누락')], sol=r'속도는 각각 $@A,\; @B$이다. 두 속도의 곱이 음수인 시각은 $@{lo_}<t<@{hi}$이므로 시간의 길이는 $@V$이다.'.replace('@A', P([2, -2 * p], 't')).replace('@B', P([2, -2 * q], 't')), key='두 점이 반대 방향으로 움직이면 속도의 부호가 다르다.', app='속도의 곱이 음수인 구간을 구한다.')


@tpl('23', A2, AP, 4, '접선의 절편으로 정의된 함수', sa=True)
def ytan(g):
    a, b, c = nz(g, -3, 3), g.randint(-5, 5), g.randint(-6, 8); C = [1, 3 * a, b, c]; E = P(C); # g(t)=f(t)-t f'(t) = -2t³ -3a t² + c ; g' = -6t² - 6a t → t=0, t=-a
    G_ = [-2, -3 * a, 0, c]; must(all(ev(C, t) - t * ev(dv(C), t) == ev(G_, t) for t in range(-3, 4))); u, w_ = ev(G_, 0), ev(G_, -a); mx, mn = max(u, w_), min(u, w_); f = g.choice([1, 2]); V = mx if f == 1 else mx - mn; tm = 0 if u == mx else -a
    return O(locals(), v=f, q=r'곡선 $y=@E$ 위의 점 $(t,f(t))$에서의 접선의 $y$절편을 $g(t)$라 할 때, 함수 $g(t)$의 '.replace('$y=@E$', '$y=f(x)$') .replace('곡선', '함수 $f(x)=@E$에 대하여 곡선') + ('극댓값은?' if f == 1 else '극댓값과 극솟값의 차는?'), val=V, lo=-99, w=[(mn, '극솟값을 구했다.', DR), (mx + mn if f == 2 else mx - mn, '차가 아니라 합을 구했다.' if f == 2 else '극댓값과 극솟값의 차를 구했다.', DR), (ev(C, tm) if ev(C, tm) != V else V + 3, '$g(t)$가 아니라 $f(t)$에 값을 넣었다.', '계산 확인')], sol=r'접선의 방정식은 $y=f^{\prime}(t)(x-t)+f(t)$이므로 $g(t)=f(t)-tf^{\prime}(t)=@G$이다. $g^{\prime}(t)=@D=0$에서 $t=0, @t$이고 극댓값은 $@{mx}$, 극솟값은 $@{mn}$이다.'.replace('@G', P(G_, 't')).replace('@D', P(dv(G_), 't')).replace('@t', F(-a)) + ('' if f == 1 else r' 차는 $@V$이다.'), key='접선의 방정식에 $x=0$을 넣으면 $y$절편은 $f(t)-tf^{\\prime}(t)$이다.', app='새로 만든 함수를 다시 미분해 극값을 구한다.')


# ── 부정적분과 정적분 ────────────────────────────────
@tpl('23', A3, IN, 3, '도함수와 극값으로 함수 구하기', sa=True)
def findf(g):
    p, q = sorted(g.sample(range(-3, 4), 2)); k = g.choice([1, 2, -1]); a, b, c = 3 * k, -Fr(3 * k * (p + q), 1), 3 * k * p * q; c0 = [k, Fr(b, 2), c];
    if Fr(b, 2).denominator > 1: raise Reject
    k0 = g.randint(-6, 8); C = c0 + [k0]; hi, lo_ = (p, q) if k > 0 else (q, p); M_, m = ev(C, hi), ev(C, lo_); D = P([a, b, c]); f = g.choice([1, 2]); given, V = (M_, m) if f == 1 else (m, M_)
    if abs(M_) > 90 or abs(m) > 90: raise Reject
    return O(locals(), v=f, q=r'함수 $f(x)$의 도함수가 $f^{\prime}(x)=@D$이고 $f(x)$의 ' + (r'극댓값이 $@{given}$일 때, 극솟값은?' if f == 1 else r'극솟값이 $@{given}$일 때, 극댓값은?'), val=V, lo=-999, w=[(k0, '적분상수를 답했다.', DR), (2 * given - V, '두 극값의 차를 반대 방향으로 더했다.', SG), (-given, '두 극값의 부호가 반대라고 보았다.', '개념 혼동')], sol=r'$f(x)=@G+C$이고 $x=@{hi}$에서 극대, $x=@{lo_}$에서 극소이다. 주어진 극값에서 $C=@{k0}$이므로 구하는 값은 $@V$이다.'.replace('@G', P(c0 + [0])), key='도함수를 적분하면 적분상수만 남고, 극값의 조건으로 정한다.', app='도함수의 부호로 어느 쪽이 극대인지 먼저 정한다.')


@tpl('23', A3, IN, 3, '대칭인 구간에서의 정적분', sa=True)
def evenodd(g):
    f = g.choice([1, 2, 3]); a = g.randint(1, 3)
    if f == 1:
        c5, c3, c2, c1, c0 = nz(g, -5, 7), nz(g, -9, 9), 3 * nz(g, -3, 4), nz(g, -9, 9), nz(g, -5, 6); V = 2 * (Fr(c2, 3) * a**3 + c0 * a); E = P([c5, 0, c3, c2, c1, c0])
        return O(locals(), v=1, lv=2, q=r'$\displaystyle\int_{-@a}^{@a}(@E)\,dx$의 값은?', val=V, lo=-999, w=[(Fr(V, 2), '구간의 절반만 적분했다.', '계산 누락'), (2 * Fr(c2, 3) * a**3, '상수항의 적분을 빠뜨렸다.', MS), (0, '홀수 차수의 항이 많아 전체가 0이라고 보았다.', '개념 혼동')], sol=r'차수가 홀수인 항의 적분은 0이므로 $2\displaystyle\int_0^{@a}(@H)\,dx=@V$이다.'.replace('@H', P([c2, 0, c0])), key='원점에 대하여 대칭인 구간에서 홀수 차수의 항은 0, 짝수 차수의 항은 두 배이다.', app='계산하기 전에 홀수 차수의 항부터 지운다.')
    if f == 2:
        k = nz(g, -6, 9); n = nz(g, -4, 5); m = nz(g, -4, 5); V = 2 * n * k; E = f'{co(m, "x^2", True)}{co(n, "x")}'
        return O(locals(), v=2, lv=4, q=r'다항함수 $f(x)$가 모든 실수 $x$에 대하여 $f(-x)=-f(x)$를 만족시키고 $\displaystyle\int_0^{@a}xf(x)\,dx=@k$일 때, $\displaystyle\int_{-@a}^{@a}(@E)f(x)\,dx$의 값은?', val=V, lo=-999, w=[(0, '$f(x)$의 적분이 0이므로 전체도 0이라고 보았다.', '개념 혼동'), (n * k, '대칭인 구간의 절반만 더했다.', '계산 누락'), (2 * (m + n) * k, '$x^2f(x)$의 적분도 같은 값이라고 보았다.', '개념 혼동')], sol=r'$x^2f(x)$의 그래프는 원점에 대하여 대칭이므로 적분하면 0이고, $xf(x)$의 그래프는 $y$축에 대하여 대칭이다. 구하는 값은 $2\times@!n\times@!k=@V$이다.', key='홀함수와 짝함수를 곱하면 홀함수, 홀함수끼리 곱하면 짝함수이다.', app='항마다 $x$ 대신 $-x$를 넣어 부호를 본다.')
    p = nz(g, -3, 4); h = g.randint(1, 4); k = nz(g, -5, 8); c = g.randint(1, 5); V = 2 * k; # f(p+x)=f(p-x), ∫_p^{p+h} f = k → ∫_{p-h}^{p+h} f
    V = 2 * k + 2 * h * c
    return O(locals(), v=3, lv=3, q=r'연속함수 $f(x)$가 모든 실수 $x$에 대하여 $f(@p+x)=f(@p-x)$를 만족시키고 $\displaystyle\int_{@p}^{@u}f(x)\,dx=@k$일 때, $\displaystyle\int_{@l}^{@u}\{f(x)+@c\}\,dx$의 값은?'.replace('@u', str(p + h)).replace('@l', str(p - h)), val=V, lo=-999, w=[(k + h * c, '구간의 절반만 적분했다.', '계산 누락'), (2 * k + c, '상수 $@c$를 구간의 길이만큼 곱하지 않았다.', '계산 누락'), (2 * h * c, '$f(x)$의 적분이 0이라고 보았다.', '개념 혼동')], sol=r'그래프가 직선 $x=@p$에 대하여 대칭이므로 $\displaystyle\int_{@l}^{@u}f(x)\,dx=2\times@!k=@K$이다. 상수의 적분은 $@c\times@H=@M$이므로 합은 $@V$이다.'.replace('@u', str(p + h)).replace('@l', str(p - h)).replace('@K', F(2 * k)).replace('@H', str(2 * h)).replace('@M', str(2 * h * c)), key='$f(p+x)=f(p-x)$이면 그래프가 직선 $x=p$에 대하여 대칭이다.', app='대칭축이 구간의 한가운데인지 확인한다.')


@tpl('23', A3, IN, 3, '정적분으로 나타낸 함수의 극한', sa=True)
def intlim(g):
    f = g.choice([1, 2, 3]); C = [nz(g, -3, 4), nz(g, -5, 5), g.randint(-6, 6)]; p = nz(g, -2, 3); y = ev(C, p); E, Et = P(C), P(C, 't')
    if y == 0: raise Reject
    if f == 1: V = y; X = lin(p); return O(locals(), v=1, lv=2, q=r'$\displaystyle\lim_{x\to@p}\dfrac1{@X}\int_{@p}^{x}(@{Et})\,dt$의 값은?', val=V, lo=-999, w=[(0, '적분 구간의 길이가 0에 가까워지므로 0이라고 보았다.', '개념 혼동'), (ev(dv(C), p), '적분하지 않고 미분한 값을 구했다.', CF), (-V, '부호를 놓쳤다.', SG)], sol=r'$f(t)=@{Et}$의 한 부정적분을 $F(t)$라 하면 $\dfrac{F(x)-F(@p)}{@X}$의 극한값은 $F^{\prime}(@p)=f(@p)=@V$이다.', key='$\\displaystyle\\int_a^xf(t)\\,dt$를 $x-a$로 나눈 극한값은 $f(a)$이다.', app='정적분을 부정적분의 차로 쓰면 미분계수의 정의가 된다.')
    if f == 2:
        a, b = g.randint(1, 4), g.randint(0, 4); V = (a + b) * y; u, l = f'{p}{co(a, "h")}', (f'{p}{co(-b, "h")}' if b else str(p))
        return O(locals(), v=2, q=r'함수 $f(x)=@E$에 대하여 $\displaystyle\lim_{h\to0}\dfrac1h\int_{@l}^{@u}f(x)\,dx$의 값은?', val=V, lo=-999, w=[(y, '적분 구간의 길이가 $h$의 몇 배인지 곱하지 않았다.', '계산 누락'), ((a - b) * y if b else 2 * V, '위끝과 아래끝에서 나오는 값을 더하지 않고 뺐다.' if b else FILL, SG), (0, '적분 구간의 길이가 0에 가까워지므로 0이라고 보았다.', '개념 혼동')], sol=r'한 부정적분을 $F(x)$라 하면 $\dfrac{F(@u)-F(@l)}h$의 극한값은 $@s F^{\prime}(@p)=@s\times@!y=@V$이다.'.replace('@s F', ('' if a + b == 1 else str(a + b)) + 'F').replace('@s', str(a + b)), key='정적분을 부정적분의 차로 쓰면 미분계수의 정의가 된다.', app='적분 구간의 길이가 $h$의 몇 배인지 본다.')
    X = P([1, 0, -p * p]); V = Fr(y, 2 * p); return O(locals(), v=3, q=r'함수 $f(x)=@E$에 대하여 $\displaystyle\lim_{x\to@p}\dfrac1{@X}\int_{@p}^{x}f(t)\,dt$의 값은?', val=V, lo=-999, w=[(y, '분모에 남은 $x@+p$의 값으로 나누지 않았다.', '계산 누락'), (2 * p * y, '$x@+p$의 값을 곱했다.', CF), (-V, '부호를 놓쳤다.', SG)], sol=r'$@X=(@L)(x@+p)$이므로 극한값은 $f(@p)\times\dfrac1{@D}=@V$이다.'.replace('@L', lin(p)).replace('@D', F(2 * p)), key='분모를 인수분해해 $x-a$로 나눈 극한으로 고친다.', app='$\\displaystyle\\int_a^xf(t)\\,dt$를 $x-a$로 나눈 극한값은 $f(a)$이다.')


@tpl('23', A3, IN, 2, '정적분의 성질', sa=True)
def intprop(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        a, b, c = sorted(g.sample(range(-3, 8), 3)); u, v_ = nz(g, -6, 9), nz(g, -6, 9); s = g.randint(2, 5);
        return O(locals(), v=1, q=r'연속함수 $f(x)$에 대하여 $\displaystyle\int_{@a}^{@b}f(x)\,dx=@u,\;\int_{@a}^{@c}f(x)\,dx=@w$일 때, $\displaystyle\int_{@b}^{@c}@{s}f(x)\,dx$의 값은?'.replace('@w', F(v_)), val=s * (v_ - u), lo=-999, w=[(s * (u + v_), '두 정적분의 차가 아니라 합을 썼다.', SG), (v_ - u, '적분 기호 안의 $@s$를 곱하지 않았다.', '계산 누락'), (s * (u - v_), '빼는 순서를 바꾸었다.', SG)], sol=r'$\displaystyle\int_{@b}^{@c}f(x)\,dx=@w-@!u=@d$이므로 구하는 값은 $@s\times@D=@V$이다.'.replace('@w', F(v_)).replace('@d', F(v_ - u)).replace('@D', f'({F(v_-u)})' if v_ < u else F(v_ - u)).replace('@V', F(s * (v_ - u))), key='$\\displaystyle\\int_a^cf=\\int_a^bf+\\int_b^cf$이다.', app='수직선에 구간을 표시해 빼는 순서를 정한다.')
    a, b = g.randint(-2, 1), g.randint(3, 5); C = [3 * nz(g, -2, 3), 2 * nz(g, -3, 4), g.randint(-5, 5)]
    if f == 2:
        D = [3 * nz(g, -2, 3), 2 * nz(g, -3, 4), g.randint(-5, 5)]; Q = [C[0] - D[0], C[1] - D[1], C[2] - D[2]]
        if Q[0] == 0 and Q[1] == 0: raise Reject
        V = integ(Q, a, b); A, B = P(C), P(D); return O(locals(), v=2, q=r'$\displaystyle\int_{@a}^{@b}(@A)\,dx-\int_{@a}^{@b}(@B)\,dx$의 값은?', val=V, lo=-999, w=[(integ(add(C, D), a, b), '두 정적분을 더했다.', SG), (-V, '빼는 순서를 바꾸었다.', SG), (integ(Q[:2] + [C[2] + D[2]], a, b), '상수항의 부호를 바꾸지 않았다.', SG)], sol=r'적분 구간이 같으므로 한 식으로 묶으면 $\displaystyle\int_{@a}^{@b}(@R)\,dx=@V$이다.'.replace('@R', P(Q)), key='적분 구간이 같으면 두 식을 하나로 묶을 수 있다.', app='먼저 묶으면 계산할 항이 줄어든다.')
    m = g.randint(a + 1, max(a + 1, b - 1)); V = integ(C, a, b); A, B = P(C), P(C, 't'); return O(locals(), v=3, q=r'$\displaystyle\int_{@a}^{@m}(@A)\,dx+\int_{@m}^{@b}(@B)\,dt$의 값은?', val=V, lo=-999, w=[(integ(C, a, m) - integ(C, m, b), '두 번째 정적분의 부호를 바꾸었다.', SG), (integ(C, a, m), '첫 번째 정적분만 계산했다.', MS), (integ(C, m, b), '두 번째 정적분만 계산했다.', MS)], sol=r'적분 변수가 달라도 값은 같으므로 $\displaystyle\int_{@a}^{@b}(@A)\,dx=@V$이다.', key='이어지는 두 구간의 정적분은 하나로 합칠 수 있다.', app='적분 변수의 문자가 달라도 정적분의 값은 같다.')


@tpl('23', A3, IN, 4, '규칙이 있는 함수의 정적분', sa=True)
def perint(g):
    p = g.choice([1, 2, 3]); f = g.choice([1, 2]); k = nz(g, -4, 9); n = g.randint(3, 6)
    if f == 1:
        c = nz(g, -3, 4); V = n * k + p * c * n * (n - 1) // 2; X = f'x+{p}'
        return O(locals(), v=1, q=r'실수 전체의 집합에서 연속인 함수 $f(x)$가 모든 실수 $x$에 대하여 $f(@X)=f(x)@+c$를 만족시키고 $\displaystyle\int_0^{@p}f(x)\,dx=@k$일 때, $\displaystyle\int_0^{@N}f(x)\,dx$의 값은?'.replace('@N', str(n * p)), val=V, lo=-999, w=[(n * k, '구간마다 정적분의 값이 같다고 보았다.', '개념 혼동'), (n * k + c * n * (n - 1) // 2 if p > 1 else n * k + c * n, '한 구간의 길이 $@p$를 곱하지 않았다.' if p > 1 else '구간마다 같은 값이 더해진다고 보았다.', '계산 누락'), (V + p * c * n, '첫 구간부터 $@c$가 더해진다고 보았다.', '세기 실수')], sol=r'구간이 $@p$만큼 옮겨 갈 때마다 정적분의 값은 $@c\times@p=@d$만큼 커진다. 첫째항이 $@k$, 공차가 $@d$인 등차수열의 $@n$개 항의 합이므로 $@V$이다.'.replace('@d', F(c * p)) if c > 0 else r'구간이 $@p$만큼 옮겨 갈 때마다 정적분의 값은 $@c\times@p=@d$만큼 변한다. 첫째항이 $@k$, 공차가 $@d$인 등차수열의 $@n$개 항의 합이므로 $@V$이다.'.replace('@d', F(c * p)), key='구간마다 정적분의 값이 일정한 양만큼 달라진다.', app='구간별 정적분의 값을 수열로 늘어놓아 더한다.')
    r = g.choice([2, 3, -2]); V = k * sum(r**i for i in range(n)); X = f'x+{p}'
    if abs(V) > 900: raise Reject
    return O(locals(), v=2, q=r'실수 전체의 집합에서 연속인 함수 $f(x)$가 모든 실수 $x$에 대하여 $f(@X)=@{r}f(x)$를 만족시키고 $\displaystyle\int_0^{@p}f(x)\,dx=@k$일 때, $\displaystyle\int_0^{@N}f(x)\,dx$의 값은?'.replace('@N', str(n * p)), val=V, lo=-999, w=[(n * k, '구간마다 정적분의 값이 같다고 보았다.', '개념 혼동'), (k * r**(n - 1), '마지막 구간의 정적분만 구했다.', MS), (k * r * n, '모든 구간의 값이 $@r$배라고 보았다.', '개념 혼동')], sol=r'구간이 $@p$만큼 옮겨 갈 때마다 정적분의 값은 $@r$배가 된다. $@L=@V$이다.'.replace('@L', '+'.join(f'({F(k*r**i)})' if k * r**i < 0 and i else F(k * r**i) for i in range(n))), key='구간별 정적분의 값이 등비수열을 이룬다.', app='구간을 같은 길이로 나누어 한 구간의 값과 비교한다.')


# ── 정적분의 활용 ───────────────────────────────────
@tpl('23', A3, IA, 3, '도함수의 그래프와 넓이', sa=True)
def areaAB(g):
    A, B = g.sample(range(2, 14), 2); a, b, c = sorted(g.sample(range(-3, 6), 3)); f = g.choice([1, 2]); s = g.choice([1, -1])
    if min(b - a, c - b) < 1: raise Reject
    h = lambda x: s * (x - a) * (x - b) * (x - c); ys = [h(a - .3 + (c - a + .6) * i / 80) for i in range(81)]; M = max(map(abs, ys)); pl = Plot(min(a - .5, -.5), max(c + .5, .5), min(ys) - .1 * M, max(ys) + .1 * M, 260, 160).cross(); pl.curve(h, a - .3, c + .3, n=90)
    for x in (a, b, c):
        if x: pl.text(x, 0, str(x).replace('-', '−'), dy=14, dx=-6 if h(x + .1) < 0 else 7)
    pl.text((a + b) / 2, h((a + b) / 2) / 2.6, 'A', dy=4).text((b + c) / 2, h((b + c) / 2) / 2.6, 'B', dy=4); fig = pl.out('도함수의 그래프와 x축으로 둘러싸인 두 부분 A, B')
    k = nz(g, -5, 9); d = s * (A - B); V = k + d if f == 1 else A + B
    if f == 1: return O(locals(), v=1, fig=fig, q=r'함수 $f(x)$의 도함수 $y=f^{\prime}(x)$의 그래프가 그림과 같고, 이 그래프와 $x$축으로 둘러싸인 두 부분 $A, B$의 넓이가 각각 $@A, @B$이다. $f(@a)=@k$일 때, $f(@c)$의 값은?', val=V, lo=-99, w=[(k + A + B, '두 넓이를 모두 더했다. $x$축 아래의 넓이는 빼야 한다.', SG), (k - d, '늘어나는 부분과 줄어드는 부분을 바꾸었다.', SG), (d, '처음 값 $f(@a)$를 더하지 않았다.', MS)], sol=r'$f(@c)-f(@a)=\displaystyle\int_{@a}^{@c}f^{\prime}(x)\,dx=@E=@d$이다. 따라서 $f(@c)=@k@+d=@V$이다.'.replace('@E', f'{A}-{B}' if s > 0 else f'-{A}+{B}'), key='도함수를 정적분하면 함숫값의 변화량이 된다.', app='$x$축 위의 넓이는 더하고 아래의 넓이는 뺀다.')
    t = g.randint(2, 4); V = t * d; return O(locals(), v=2, fig=fig, lv=3, q=r'함수 $f(x)$의 도함수 $y=f^{\prime}(x)$의 그래프가 그림과 같고, 이 그래프와 $x$축으로 둘러싸인 두 부분 $A, B$의 넓이가 각각 $@A, @B$이다. $\displaystyle\int_{@a}^{@c}@{t}f^{\prime}(x)\,dx$의 값은?', val=V, lo=-99, w=[(t * (A + B), '두 넓이를 모두 더했다. $x$축 아래의 넓이는 빼야 한다.', SG), (d, '적분 기호 안의 $@t$를 곱하지 않았다.', '계산 누락'), (-V, '$x$축 위와 아래의 부호를 바꾸었다.', SG)], sol=r'$x$축 위에 있는 부분은 양수로, 아래에 있는 부분은 음수로 더하면 $\displaystyle\int_{@a}^{@c}f^{\prime}(x)\,dx=@E=@d$이다. 구하는 값은 $@t\times@!d=@V$이다.'.replace('@E', f'{A}-{B}' if s > 0 else f'-{A}+{B}'), key='정적분은 $x$축 위의 넓이에서 아래의 넓이를 뺀 값이다.', app='그래프가 $x$축 아래에 있는 구간을 먼저 표시한다.')


@tpl('23', A3, IA, 4, '두 부분의 넓이가 같을 조건', sa=True)
def eqarea(g):
    f = g.choice([1, 2, 3]); a = g.randint(1, 8)
    if f == 1:
        a = g.choice([2, 4, 6, 8, 10]); V = Fr(3 * a, 2); pl = Plot(-.8, V * 1.15, -a * a * .3, V * (V - a) * 1.15, 240, 170).cross(); pl.curve(lambda x: x * (x - a), 0, float(V)).seg(float(V), 0, float(V), float(V * (V - a))); pl.text(a, 0, a, dy=14, dx=4).text(float(V), 0, 'k', dy=14); fig = pl.out('포물선과 x축, 직선 x=k로 둘러싸인 두 부분')
        return O(locals(), v=1, fig=fig, q=r'그림과 같이 곡선 $y=x^2-@{a}x$와 $x$축으로 둘러싸인 부분의 넓이와, 이 곡선과 $x$축 및 직선 $x=k\;(k>@a)$로 둘러싸인 부분의 넓이가 서로 같을 때, 상수 $k$의 값은?', val=V, lo=0, w=[(2 * a, '두 부분의 밑변의 길이가 같다고 보았다.', '개념 혼동'), (Fr(a, 2), '곡선의 축의 $x$좌표를 답했다.', DR), (Fr(4 * a, 3), '적분한 식에서 $\\dfrac13$과 $\\dfrac12$을 맞바꾸었다.', CF)], sol=r'두 부분의 넓이가 같으면 $\displaystyle\int_0^k(x^2-@{a}x)\,dx=0$이다. $\dfrac{k^3}3-@h k^2=0$에서 $k=@V$이다.'.replace('@h k', co(Fr(a, 2), 'k', True)), key='$x$축 위와 아래의 넓이가 같으면 전체 정적분의 값이 0이다.', app='넓이를 따로 구하지 말고 정적분 하나로 식을 세운다.')
    if f == 2:
        V = 2 * a; return O(locals(), v=2, q=r'곡선 $y=x(x-@a)(x-k)\;(k>@a)$와 $x$축으로 둘러싸인 두 부분의 넓이가 서로 같을 때, 상수 $k$의 값은?', val=V, lo=1, w=[(3 * a, '두 부분의 경계 $@a$를 전체의 3분의 1로 보았다.', '개념 혼동'), (Fr(3 * a, 2), '이차함수의 결과를 그대로 썼다.', CF), (a + 1, '두 근 사이의 간격이 1이라고 보았다.', '개념 혼동')], sol=r'두 부분의 넓이가 같으면 $\displaystyle\int_0^kx(x-@a)(x-k)\,dx=0$이다. 정리하면 $\dfrac{k^3}{12}(@A-k)=0$이므로 $k=@V$이다.'.replace('@A', str(2 * a)), key='$x$축 위와 아래의 넓이가 같으면 전체 정적분의 값이 0이다.', app='삼차함수의 그래프는 가운데 근에 대하여 대칭일 때 두 넓이가 같다.')
    b = g.choice([3, 6, 9, 12]); V = Fr(b * b, 3); # 직선 y=k 와 y=x² (0≤x≤b): ∫(x²-k)=0
    return O(locals(), v=3, lv=3, q=r'곡선 $y=x^2$과 $y$축 및 직선 $y=k$로 둘러싸인 부분의 넓이와, 이 곡선과 두 직선 $y=k,\; x=@b$로 둘러싸인 부분의 넓이가 서로 같을 때, 상수 $k$의 값은? (단, $x\ge0$이고 $0<k<@B$)'.replace('@B', str(b * b)), val=V, lo=0, w=[(Fr(b * b, 2), '$y$의 값의 가운데를 답했다.', '개념 혼동'), (Fr(b * b, 4), '$x$의 값의 가운데에서의 함숫값을 답했다.', '개념 혼동'), (Fr(b**3, 3), '구간의 길이 $@b$로 나누지 않았다.', '계산 누락')], sol=r'두 부분의 넓이가 같으면 $\displaystyle\int_0^{@b}(x^2-k)\,dx=0$이다. $@I-@{b}k=0$에서 $k=@V$이다.'.replace('@I', F(Fr(b**3, 3))), key='곡선과 직선 사이의 두 넓이가 같으면 차의 정적분이 0이다.', app='$k$는 구간에서 함숫값의 평균과 같다.')


@tpl('23', A3, IA, 4, '넓이의 이등분', sa=True)
def halfpar(g):
    f = g.choice([1, 2]); a = g.choice([2, 4, 6, 8]) if f == 1 else g.choice([2, 4, 6])
    if f == 1:
        V = Fr(a**3, 2); m = a - a / 2**(1 / 3); pl = Plot(-.15 * a, 1.1 * a, -.05 * a * a, .3 * a * a, 230, 160).cross(); pl.curve(lambda x: a * x - x * x, 0, a).seg(0, 0, .9 * a, .9 * a * m, 'c2').text(a, 0, a, dy=14); fig = pl.out('포물선과 x축으로 둘러싸인 부분을 둘로 나누는 직선')
        return O(locals(), v=1, fig=fig, q=r'곡선 $y=@{a}x-x^2$과 $x$축으로 둘러싸인 부분의 넓이를 직선 $y=mx$가 이등분할 때, $(@a-m)^3$의 값은? (단, $m$은 상수이다.)', val=V, lo=1, w=[(a**3, '넓이의 절반으로 놓지 않았다.', '계산 누락'), (Fr(a**3, 6), '곡선과 $x$축으로 둘러싸인 부분의 넓이를 답했다.', DR), (Fr(a**3, 12), '나누어진 한쪽의 넓이를 답했다.', DR)], sol=r'전체 넓이는 $\dfrac{@a^3}6$이다. 곡선과 직선의 교점의 $x$좌표는 $0, @a-m$이므로 둘 사이의 넓이는 $\dfrac{(@a-m)^3}6$이다. $\dfrac{(@a-m)^3}6=\dfrac12\times\dfrac{@a^3}6$에서 $(@a-m)^3=@V$이다.', key='포물선과 직선으로 둘러싸인 부분의 넓이는 두 교점의 $x$좌표의 차의 세제곱에 비례한다.', app='넓이 공식 $\\dfrac{|a|(\\beta-\\alpha)^3}6$을 쓰면 계산이 짧다.')
    # y=x² 과 y=c (c=b²) 넓이 4b³/3 을 y=k 가 이등분: k^{3/2} = b³/2
    b = a; V = Fr(b**6, 4); V = Fr(b**3, 2)
    return O(locals(), v=2, q=r'곡선 $y=x^2$과 직선 $y=@B$로 둘러싸인 부분의 넓이를 직선 $y=k$가 이등분할 때, $k\sqrt k$의 값은? (단, $0<k<@B$)'.replace('@B', str(b * b)), val=V, lo=1, w=[(b**3, '넓이의 절반으로 놓지 않았다.', '계산 누락'), (Fr(b * b, 2), '$k$를 $@B$의 절반으로 보았다.'.replace('@B', str(b * b)), '개념 혼동'), (Fr(2 * b**3, 3), '나누어진 한쪽의 넓이를 답했다.', DR)], sol=r'곡선과 직선 $y=k$로 둘러싸인 부분의 넓이는 $2\displaystyle\int_0^{\sqrt k}(k-x^2)\,dx=\dfrac43k\sqrt k$이다. 전체 넓이는 $\dfrac43\times@C$이므로 $k\sqrt k=@V$이다.'.replace('@C', str(b**3)), key='곡선과 가로로 그은 직선 사이의 넓이를 $k$의 식으로 나타낸다.', app='$y$축에 대한 대칭을 이용해 한쪽만 적분한다.')


@tpl('23', A3, IA, 4, '곡선과 접선으로 둘러싸인 넓이', sa=True)
def tanarea(g):
    f = g.choice([1, 2, 3])
    if f == 1:
        t = nz(g, -2, 3); a = g.choice([-3, 0, 3, -6, 1, -1, 2]); s = -a - 2 * t; d = abs(s - t); b, c = g.randint(-4, 4), g.randint(-4, 4)
        if not 1 <= d <= 6: raise Reject
        C = [1, a, b, c]; FC = FC_(t, s); V = Fr(d**4, 12); m = ev(dv(C), t); y = ev(C, t); Q = add(C, [-m, m * t - y]); must(abs(integ(Q, min(s, t), max(s, t))) == V); E = P(C)
        return O(locals(), v=1, q=r'곡선 $y=@E$와 이 곡선 위의 점 $(@t,@y)$에서의 접선으로 둘러싸인 부분의 넓이는?', val=V, lo=0, w=[(Fr(d**3, 6), '이차함수와 직선 사이의 넓이 공식을 썼다.', CF), (Fr(d**4, 4), '적분한 식에서 두 번째 항을 빠뜨렸다.', MS), (Fr(d**4, 6), '마지막에 2로 나누는 계산을 빠뜨렸다.', '계산 누락')], sol=r'접선의 방정식은 $y=@T$이고 곡선과 연립하면 $@{FC}=0$이다. 두 교점의 $x$좌표 $@l$과 $@u$ 사이에서 두 식의 차를 적분하면 넓이는 $@V$이다.'.replace('@T', P([m, y - m * t])).replace('@X', lin(t)).replace('@Y', lin(s)).replace('@l', F(min(s, t))).replace('@u', F(max(s, t))), key='접점에서는 중근을 가지므로 나머지 교점을 인수분해로 구한다.', app='두 식의 차를 $(x-\\alpha)^2(x-\\beta)$로 놓고 적분한다.')
    if f == 2:
        a = g.choice([1, 2, 3, 6]); t = g.choice([1, 2, 3, -1, -2]); k = g.randint(-3, 5); y = a * t * t + k; m = 2 * a * t; V = Fr(a * abs(t)**3, 3); E = P([a, 0, k])
        return O(locals(), v=2, lv=3, q=r'곡선 $y=@E$와 이 곡선 위의 점 $(@t,@y)$에서의 접선 및 $y$축으로 둘러싸인 부분의 넓이는?', val=V, lo=0, w=[(3 * V, '적분할 때 3으로 나누지 않았다.', CF), (2 * V, '$y$축의 양쪽을 모두 더했다.', '구간 확인'), (Fr(a * abs(t)**3, 6), '포물선과 직선 사이의 넓이 공식을 그대로 썼다.', CF)], sol=r'접선의 방정식은 $y=@T$이다. 두 식의 차는 $@A(@X)^2$이므로 넓이는 $\displaystyle\int_{@l}^{@u}@A(@X)^2\,dx=@V$이다.'.replace('@T', P([m, y - m * t])).replace('@A', '' if a == 1 else str(a)).replace('@X', lin(t)).replace('@l', str(min(0, t))).replace('@u', str(max(0, t))), key='접선과 이차함수의 차는 완전제곱식이 된다.', app='접점의 $x$좌표에서 0이 되는 완전제곱식으로 적분한다.')
    a = g.choice([1, 2, 3]); p, q = sorted(g.sample(range(-3, 5), 2)); d = q - p; V = Fr(a * d**3, 12)
    if d % 2 and a % 2 and d > 3: raise Reject
    E = P([a, 0, 0]); X = Fr(p + q, 2); Y = a * p * q
    return O(locals(), v=3, q=r'곡선 $y=@E$ 위의 두 점 $(@p,@y),\;(@q,@z)$에서의 두 접선과 이 곡선으로 둘러싸인 부분의 넓이는?'.replace('@y', F(a * p * p)).replace('@z', F(a * q * q)), val=V, lo=0, w=[(Fr(a * d**3, 6), '곡선과 두 점을 잇는 직선으로 둘러싸인 부분의 넓이를 구했다.', DR), (Fr(a * d**3, 24), '교점의 왼쪽 부분만 구했다.', CA), (Fr(a * d**3, 4), '두 접선과 두 점을 잇는 직선으로 만든 삼각형의 넓이를 구했다.', DR)], sol=r'두 접선의 교점의 $x$좌표는 $@X$이다. 교점의 왼쪽과 오른쪽을 나누어 $\displaystyle\int_{@p}^{@Z}@A@L\,dx+\int_{@Z}^{@q}@A@R\,dx=@V$이다.'.replace('@A', '' if a == 1 else str(a)).replace('@Z', F(X, False)).replace('@L', 'x^2' if p == 0 else f'({lin(p)})^2').replace('@R', 'x^2' if q == 0 else f'({lin(q)})^2'), key='두 접선의 교점의 $x$좌표는 두 접점의 $x$좌표의 가운데이다.', app='교점을 경계로 구간을 나누면 완전제곱식의 적분 두 개가 된다.')


@tpl('23', A3, IA, 4, '넓이의 최솟값', sa=True)
def minarea(g):
    f = g.choice([1, 2])
    if f == 1:
        p, r = g.randint(-3, 3), g.choice([1, 2, 3, 4, 5, 6]); q = p * p + r * r; V = Fr(4 * r**3, 3)
        return O(locals(), v=1, q=r'점 $(@p,@q)$를 지나는 직선과 곡선 $y=x^2$으로 둘러싸인 부분의 넓이의 최솟값은?', val=V, lo=0, w=[(Fr(2 * r**3, 3), '넓이의 절반만 구했다.', '계산 누락'), (2 * r, '넓이가 최소일 때의 두 교점의 $x$좌표의 차를 답했다.', DR), (8 * r**3, '넓이 공식에서 6으로 나누지 않았다.', '계산 누락')], sol=r'직선의 기울기를 $m$이라 하면 두 교점의 $x$좌표의 차의 제곱은 $m^2@A+@B=(m@C)^2+@D$이다. $m=@m$일 때 차가 최솟값 $@E$를 가지므로 넓이의 최솟값은 $\dfrac{@E^3}6=@V$이다.'.replace('@A', co(-4 * p, 'm')).replace('@B', str(4 * q)).replace('@C', co(-2 * p, '')).replace('@D', str(4 * r * r)).replace('@m', str(2 * p)).replace('@E', str(2 * r)), key='포물선과 직선으로 둘러싸인 부분의 넓이는 $\\dfrac{(\\beta-\\alpha)^3}6$이다.', app='두 교점의 $x$좌표의 차를 근과 계수의 관계로 나타낸다.')
    a = g.choice([1, 2, 3, 4]); b = g.choice([2, 4, 6]) ; # y=x² , 두 직선 x=k, x=k+b, x축 : ∫ x² 최소 → k=-b/2: 2*(b/2)^3/3
    c = g.randint(0, 5); V = Fr(b**3, 12) + b * c; E = P([1, 0, c])
    return O(locals(), v=2, lv=3, q=r'곡선 $y=@E$와 $x$축 및 두 직선 $x=k,\; x=k+@b$로 둘러싸인 부분의 넓이의 최솟값은? (단, $k$는 실수이다.)', val=V, lo=0, w=[(Fr(b**3, 3) + b * c, '$k=0$일 때의 넓이를 구했다.', '개념 혼동'), (Fr(b**3, 24) + Fr(b * c, 2), '$y$축의 한쪽만 구했다.', CA), (Fr(b**3, 12), '상수항의 적분을 빠뜨렸다.' if c else FILL, MS)], sol=r'넓이 $S(k)=\displaystyle\int_k^{k+@b}(@E)\,dx$의 도함수는 $S^{\prime}(k)=(k+@b)^2-k^2$이고 $k=@K$일 때 0이다. 이때 최솟값은 $@V$이다.'.replace('@K', str(-b // 2)), key='넓이를 $k$의 함수로 나타내고 미분한다.', app='곡선이 $y$축에 대하여 대칭이므로 구간의 가운데가 0일 때 최소이다.')


@tpl('23', A3, IA, 3, '속도의 그래프와 움직인 거리')
def vgraph(g):
    a = g.choice([2, 4]); b = a + g.choice([2, 4]); h1, h2 = g.randint(1, 5), g.randint(1, 5); c = g.choice([1, 2, 3]); T1, T2, T3 = a, b, b + 2 * c; s = g.choice([1, -1]); # 0→T1 삼각형(+), T1→T2 삼각형(-), T2→T3 삼각형(+)
    h3 = g.randint(1, 5); A1_, A2_, A3_ = Fr(T1 * h1, 2), Fr((T2 - T1) * h2, 2), Fr(2 * c * h3, 2); ps = [(0, 0), (T1 / 2, s * h1), (T1, 0), ((T1 + T2) / 2, -s * h2), (T2, 0), (T2 + c, s * h3), (T3, 0)]; pl = Plot(-.8, T3 + .8, -5.6, 5.8, 290, 170).cross('t', 'v(t)'); pl.poly(ps)
    for x in (T1, T2, T3): pl.text(x, 0, x, dy=14 if x != T1 or s < 0 else 14, dx=5 if (x == T1) else -5 if x == T2 else 0)
    for x, y in (ps[1], ps[3], ps[5]): pl.seg(0, y, x, y).text(0, y, str(y).replace('-', '−'), 'end', dx=-5, dy=4)
    if len({s * h1, -s * h2, s * h3}) < 3 or s * h1 == s * h3 or abs(h1 - h3) < 1: raise Reject
    fig = pl.out('수직선 위를 움직이는 점의 속도 그래프'); f = g.choice([1, 2, 3]); p1, p2, p3 = s * A1_, s * (A1_ - A2_), s * (A1_ - A2_ + A3_)
    b0 = r'원점을 출발하여 수직선 위를 움직이는 점 $\mathrm{P}$의 시각 $t\;(0\le t\le@{T3})$에서의 속도 $v(t)$의 그래프가 그림과 같다. '
    if f == 1: V = A1_ + A2_ + A3_; return O(locals(), v=1, fig=fig, q=b0 + r'점 $\mathrm{P}$가 시각 $t=0$에서 $t=@{T3}$까지 움직인 거리는?', val=V, lo=0, w=[(abs(p3), '위치의 변화량을 구했다.', '거리와 변위 혼동'), (2 * V, '삼각형의 넓이에서 $\\dfrac12$을 곱하지 않았다.', '계산 누락'), (A1_ + A2_, '마지막 구간의 거리를 빠뜨렸다.', MS)], sol=r'움직인 거리는 그래프와 $t$축 사이의 넓이를 모두 더한 값이다. $@{A1_}+@{A2_}+@{A3_}=@V$이다.', key='움직인 거리는 속도의 절댓값의 정적분, 위치는 속도의 정적분이다.', app='$t$축 아래의 넓이도 더하면 거리, 빼면 위치이다.')
    if f == 2: V = p3; return O(locals(), v=2, fig=fig, q=b0 + r'시각 $t=@{T3}$에서의 점 $\mathrm{P}$의 위치는?', val=V, lo=-99, w=[(A1_ + A2_ + A3_, '움직인 거리를 구했다.', '거리와 변위 혼동'), (p2, '$t=@{T2}$에서의 위치를 구했다.', DR), (-V, '$t$축 위와 아래의 부호를 바꾸었다.', SG)], sol=r'$t$축 위의 넓이는 더하고 아래의 넓이는 빼면 위치는 $@E=@V$이다.'.replace('@E', f'{F(A1_)}-{F(A2_)}+{F(A3_)}' if s > 0 else f'-{F(A1_)}+{F(A2_)}-{F(A3_)}'), key='움직인 거리는 속도의 절댓값의 정적분, 위치는 속도의 정적분이다.', app='$t$축 아래의 넓이도 더하면 거리, 빼면 위치이다.')
    far = max(abs(p1), abs(p2), abs(p3)); pool = [(f'점 $\\mathrm{{P}}$는 출발한 뒤 운동 방향을 두 번 바꾼다.', 1, f'속도의 부호가 $t={T1}$과 $t={T2}$에서 바뀐다.'), (f'$t={T1}$일 때 점 $\\mathrm{{P}}$는 원점에 있다.', 0, f'이때의 위치는 ${F(p1)}$이다. 속도가 0일 뿐 위치가 0인 것은 아니다.'), (f'$t={T2}$일 때 점 $\\mathrm{{P}}$의 위치는 ${F(p2)}$이다.', 1, f'넓이의 차로 구하면 ${F(p1)}{co(p2-p1, "")}={F(p2)}$이다.'), (f'점 $\\mathrm{{P}}$가 $t=0$에서 $t={T2}$까지 움직인 거리는 ${F(abs(p2)) if p2 else 0}$이다.', 0, f'움직인 거리는 두 넓이의 합 ${F(A1_+A2_)}$이다.'), (f'$0<t<{F(Fr(T1, 2))}$에서 점 $\\mathrm{{P}}$의 가속도는 일정하다.', 1, '속도의 그래프가 직선이므로 기울기인 가속도가 일정하다.')]
    pk = g.sample(pool, 3)
    return dict(v=3, lv=4, fig=fig, q=b0.replace('@{T3}', str(T3)) + '〈보기〉에서 옳은 것만을 있는 대로 고른 것은?', bogi=[(t, bool(o), w, '그래프 해석') for t, o, w in pk], key='움직인 거리는 속도의 절댓값의 정적분, 위치는 속도의 정적분이다.', app='속도의 부호가 바뀌는 곳에서 운동 방향이 바뀐다.')


@tpl('23', A3, IA, 3, '두 점이 다시 만나는 시각', sa=True)
def meettime(g):
    f = g.choice([1, 2])
    if f == 1:
        T0 = g.randint(2, 8); a = g.choice([1, 2, 3]); c = g.randint(0, 5); # v1 = 2a t + c... v1-v2 = 2a t - a T0  → ∫=a t² - a T0 t = 0 at T0
        d = nz(g, 1, 4); v1 = [2 * (a + d), c]; v2 = [2 * d, c + a * T0]; A, B = P(v1, 't'), P(v2, 't'); V = T0
        return O(locals(), v=1, q=r'원점을 동시에 출발하여 수직선 위를 움직이는 두 점 $\mathrm{P, Q}$의 시각 $t\;(t\ge0)$에서의 속도가 각각 $v_1(t)=@A,\; v_2(t)=@B$이다. 출발한 뒤 두 점이 다시 만나는 시각은?', val=V, lo=0, w=[(Fr(T0, 2), '두 점의 속도가 같아지는 시각을 구했다.', DR), (2 * T0, '적분할 때 이차항의 계수를 2로 나누었다가 다시 나누었다.', '계산 확인')], sol=r'두 점의 위치는 각각 $@X,\; @Y$이다. $@Z=0$에서 $t>0$이므로 $t=@V$이다.'.replace('@X', P([a + d, c, 0], 't')).replace('@Y', P([d, c + a * T0, 0], 't')).replace('@Z', P([a, -a * T0, 0], 't')), key='같은 곳에서 출발했으면 위치가 같아질 때 만난다.', app='속도가 같은 시각이 아니라 속도의 정적분이 같은 시각이다.')
    a = g.choice([2, 3, 4, 5, 6]); v0 = a * g.randint(3, 10); T0 = v0 // a; V = Fr(v0 * T0, 2); x, y = g.choice([('자동차', '브레이크를 밟은'), ('열차', '제동을 건'), ('자전거', '브레이크를 잡은')]);
    return O(locals(), v=2, lv=2, q=J(x, '이/가') + r' 직선 도로를 달리다가 @y 지 $t$초 후의 속도가 $v(t)=@{v0}-@{a}t$ (m/초)라 한다. @y 뒤 완전히 멈출 때까지 움직인 거리는 몇 m인가?'.replace('@y 지', y + ' 지').replace('@y 뒤', y + ' 뒤'), val=V, lo=0, w=[(T0, '멈출 때까지 걸린 시간을 답했다.', DR), (2 * V, '속도가 줄지 않고 그대로라고 보았다.', '개념 혼동'), (v0, '처음 속도를 답했다.', DR)], sol=r'$v(t)=0$에서 $t=@{T0}$이다. 움직인 거리는 $\displaystyle\int_0^{@{T0}}(@{v0}-@{a}t)\,dt=@V$ (m)이다.', key='멈출 때의 속도는 0이다.', app='속도의 그래프와 $t$축으로 둘러싸인 삼각형의 넓이로도 구할 수 있다.')


@tpl('23', A3, IA, 5, '역함수와 정적분', sa=True)
def invint(g):
    k, c = g.randint(1, 4), g.randint(0, 4); C = [1, 0, k, c]; a, b = g.choice([(0, 1), (1, 2), (0, 2), (1, 3)]); fa, fb = ev(C, a), ev(C, b); V = b * fb - a * fa; f = g.choice([1, 2]); S1 = integ(C, a, b); E = P(C); W_ = V - S1
    pl = Plot(-.3, 3, -.3, 3, 200, 190).cross(); q = lambda x: .22 * x**3 + .2 * x + .35; pl.curve(q, 0, 2.2).seg(.8, 0, .8, q(.8)).seg(0, q(.8), .8, q(.8)).seg(2, 0, 2, q(2)).seg(0, q(2), 2, q(2)).text(.8, 0, 'a', dy=14).text(2, 0, 'b', dy=14).text(0, q(.8), 'f(a)', 'end', dx=-3, dy=4).text(0, q(2), 'f(b)', 'end', dx=-3, dy=4); fig = pl.out('증가하는 함수의 그래프와 두 정적분이 나타내는 부분')
    if f == 1: return O(locals(), v=1, fig=fig, q=r'함수 $f(x)=@E$의 역함수를 $g(x)$라 할 때, $\displaystyle\int_{@a}^{@b}f(x)\,dx+\int_{@{fa}}^{@{fb}}g(x)\,dx$의 값은?', val=V, lo=0, w=[(b * fb, '작은 직사각형의 넓이 $@a\\times@{fa}$를 빼지 않았다.' if a else FILL, MS), (2 * S1, '두 정적분의 값이 같다고 보았다.', '개념 혼동'), (b * fb + a * fa, '작은 직사각형의 넓이를 더했다.' if a else FILL, SG), (S1, '첫 번째 정적분만 계산했다.', MS)], sol=r'역함수의 정적분은 그래프와 $y$축 사이의 넓이와 같다. 두 넓이의 합은 큰 직사각형에서 작은 직사각형을 뺀 것이므로 $@b\times@{fb}-@a\times@{fa}=@V$이다.', key='함수와 역함수의 정적분을 더하면 직사각형의 넓이의 차가 된다.', app='역함수를 구하지 말고 그래프를 $y$축 쪽에서 읽는다.')
    return O(locals(), v=2, fig=fig, q=r'함수 $f(x)=@E$의 역함수를 $g(x)$라 할 때, $\displaystyle\int_{@{fa}}^{@{fb}}g(x)\,dx$의 값은?', val=W_, lo=0, w=[(V, '$f(x)$의 정적분을 빼지 않았다.', MS), (S1, '$f(x)$의 정적분을 답했다.', DR), (b * fb - S1 if a else W_ + 1, '작은 직사각형의 넓이 $@a\\times@{fa}$를 빼지 않았다.' if a else FILL, MS)], sol=r'역함수의 정적분은 그래프와 $y$축 사이의 넓이와 같다. 직사각형의 넓이의 차 $@b\times@{fb}-@a\times@{fa}=@V$에서 $\displaystyle\int_{@a}^{@b}f(x)\,dx=@S$를 빼면 $@W$이다.'.replace('@S', F(S1)).replace('@W', F(W_)), key='함수와 역함수의 정적분을 더하면 직사각형의 넓이의 차가 된다.', app='역함수를 구하지 말고 그래프를 $y$축 쪽에서 읽는다.')
