"""고2·고3 미적분Ⅰ"""
from mathlib import *
import math
A1, A2, A3 = '함수의 극한과 연속', '미분', '적분'
G = '23'


@tpl(G, A1, '함수의 극한', 1, '함수의 극한값 계산', sa=True, w=1.2)
def lim0(g):
    f = g.choice([0, 1, 2]); a = nz(g, -4, 5)
    if f == 0:
        b = nz(g, -6, 6, (0, -a, a)); c = g.randint(1, 3); num = mul([c], mul([1, -a], [1, b])); v = c * (a + b); must(close(ev(num, a + 1e-6) / 1e-6, v, 1e-3))
        return dict(v=0, lv=2 - (c == 1), q=f'$\\displaystyle\\lim_{{x\\to {a}}}\\dfrac{{{P(num)}}}{{x{co(-a, "")}}}$의 값은?', val=v, lo=-99, wrong=[(0, '분자가 0이 된다고 극한값을 0으로 보았다. $\\frac00$ 꼴은 약분해야 한다.', '개념 혼동'), (c * (a - b), '남은 인수의 부호를 잘못 대입했다.', '부호'), (a + b if c > 1 else 2 * a + b, '앞의 계수를 빠뜨렸거나 잘못 더했다.', '항 누락')], sol=f'분자를 인수분해하면 ${c if c > 1 else ""}(x{co(-a, "")})(x{co(b, "")})$이다. 약분한 뒤 $x={a}$를 대입하면 ${v}$이다.', key='$\\frac00$ 꼴은 0이 되는 인수를 약분한다.', app='분자를 인수분해한다.')
    if f == 1:
        k = g.randint(2, 6); c = k * k - a; p = nz(g, 1, 4); v = Fr(p, 2 * k) if g.random() < .5 else None
        if v is None: return dict(v=1, lv=2, q=f'$\\displaystyle\\lim_{{x\\to {a}}}\\dfrac{{{p if p > 1 else ""}(x{co(-a, "")})}}{{\\sqrt{{x{co(c, "")}}}-{k}}}$의 값은?', val=2 * k * p, wrong=[(k * p, '유리화한 뒤 $\\sqrt{\\ }$와 상수를 한 번만 더했다.', '계산 과정'), (0, '분자가 0이라고 극한값을 0으로 보았다.', '개념 혼동'), (Fr(p, 2 * k), '분모와 분자를 바꿔 계산했다.', '계산 과정')], sol=f'분모를 유리화하면 ${p if p > 1 else ""}(\\sqrt{{x{co(c, "")}}}+{k})$가 남는다. $x={a}$를 대입하면 ${2*k*p}$이다.', key='근호가 있는 $\\frac00$ 꼴은 유리화한다.', app='켤레식을 분모와 분자에 곱한다.')
        return dict(v=2, lv=2, q=f'$\\displaystyle\\lim_{{x\\to {a}}}\\dfrac{{\\sqrt{{{P([p, k*k-p*a])}}}-{k}}}{{x{co(-a, "")}}}$의 값은?', val=v, wrong=[(Fr(1, 2 * k) if p > 1 else Fr(1, k), '근호 안 $x$의 계수나 2를 빠뜨렸다.', '항 누락'), (Fr(p, k), '분모의 2를 빠뜨렸다.', '계산 과정'), (Fr(2 * k, p), '분모와 분자를 바꿔 계산했다.', '계산 과정')], sol=f'분자를 유리화하면 $\\dfrac{{{p}}}{{\\sqrt{{{P([p, k*k-p*a])}}}+{k}}}$이 남는다. 대입하면 ${F(v)}$이다.', key='근호가 있는 $\\frac00$ 꼴은 유리화한다.', app='켤레식을 곱해 0이 되는 인수를 없앤다.')
    p, q, r, s = nz(g, 1, 9), nz(g, -9, 9), nz(g, 1, 5), nz(g, -9, 9); m = g.choice([1, 2]); 
    return dict(v=3, lv=1, q=f'$\\displaystyle\\lim_{{x\\to\\infty}}\\dfrac{{{P([p, q, s] if m == 2 else [p, q])}}}{{{P([r, s, 0] if m == 2 else [r, s])}}}$의 값은?', val=Fr(p, r), wrong=[(Fr(q, s), '최고차항이 아닌 항의 계수를 비교했다.', '개념 혼동'), (Fr(r, p), '분모와 분자를 바꿨다.', '계산 과정'), (Fr(0), '분모가 커지므로 0이라고 보았다.', '개념 혼동'), (Fr(p + q, r + s) if r + s else Fr(p * 2, r), '$x=1$을 대입했다.', '개념 혼동')], sol=f'분모의 최고차항으로 나누면 나머지 항은 0에 가까워진다. 최고차항의 계수의 비 ${F(Fr(p, r))}$이 극한값이다.', key='$\\frac{\\infty}{\\infty}$ 꼴은 최고차항의 계수를 비교한다.', app='분모와 분자의 차수가 같은지 확인한다.')


@tpl(G, A1, '함수의 극한', 3, '극한값과 미정계수', sa=True)
def limab(g):
    a = nz(g, -4, 4); r = nz(g, -6, 6, (0, -a)); L = a + r; A, B = r - a, -a * r; f = g.choice([0, 1])
    if L == 0: raise Reject
    val = A + B if f == 0 else A * B
    return dict(v=f, q=f'$\\displaystyle\\lim_{{x\\to {a}}}\\dfrac{{x^2+ax+b}}{{x{co(-a, "")}}}={L}$일 때, 두 상수 $a, b$에 대하여 ${"a+b" if f == 0 else "ab"}$의 값은?', val=val, lo=-99, wrong=[(A - B if f == 0 else -val, '$b$의 부호를 반대로 구했다.', '부호'), (L, '극한값을 그대로 답했다.', '발문 오독'), (A if f == 0 else A + B, '구하라는 계산을 다르게 했다.', '발문 오독'), (r + a + B, '$a$의 값을 잘못 정리했다.', '계산 과정')], sol=f'분모가 0에 가까워지고 극한값이 존재하므로 분자도 0에 가까워진다. $b={P([-a, -a*a], "a") }$를 넣고 약분하면 $a{co(2*a, "")}={L}$에서 $a={A}, b={B}$이다. 답은 ${val}$이다.', key='(분모)→0이고 극한값이 존재하면 (분자)→0이다.', app='분자에 대입한 식 하나, 약분한 뒤 식 하나를 세운다.')


@tpl(G, A1, '함수의 극한', 4, '다항함수의 결정', sa=True, w=1.2)
def limpoly(g):
    k = g.randint(1, 4); a = nz(g, -3, 3); L = nz(g, -9, 9); f = g.choice([0, 1])
    # lim f/(x²)=k at inf, lim_{x→a} f/(x-a)=L  → f=(x-a)(kx + m), k a + m = L
    m = L - k * a; c = mul([1, -a], [k, m]); n = g.choice([x for x in range(-2, 6) if x != a]); val = ev(c, n)
    if f == 1:
        L2 = L; 
        return dict(v=1, lv=3, q='다항함수 $f(x)$가 다음 조건을 만족시킬 때, $f(%d)$의 값은?' % n, box=[f'(가) $\\displaystyle\\lim_{{x\\to\\infty}}\\dfrac{{f(x)}}{{x^2}}={k}$', f'(나) $\\displaystyle\\lim_{{x\\to {a}}}\\dfrac{{f(x)}}{{x{co(-a, "")}}}={L}$'], val=val, lo=-200, wrong=[((n - a) * (n + m), f'이차항의 계수 ${k}$를 빠뜨렸다.', '조건 누락'), ((n - a) * (k * n + L), '일차식에 $x=a$를 넣는 과정을 건너뛰었다.', '계산 과정'), ((n - a) * (k * n - m), '상수항의 부호를 틀렸다.', '부호')], sol=f'(가)에서 $f(x)$는 이차항의 계수가 ${k}$인 이차함수이고, (나)에서 $f({a})=0$이다. $f(x)=(x{co(-a, "")})({co(k, "x", True)}+m)$이라 하면 ${k*a}+m={L}$에서 $m={m}$이다. $f({n})={val}$이다.', key='무한대에서의 극한은 차수와 최고차항을, 한 점에서의 극한은 인수를 알려 준다.', app='조건마다 “차수”와 “인수”로 번역한다.')
    p, q = L, nz(g, -6, 6); b = g.choice([x for x in range(-3, 4) if x != a])
    # 삼차: lim_{x→a} f/(x-a)=p, lim_{x→b} f/(x-b)=q, f=(x-a)(x-b)(ux+v)
    d = Fr(a - b); u_ = (Fr(p) / d - Fr(q) / (-d)) / (a - b); v_ = Fr(p) / d - u_ * a
    if u_.denominator > 1 or v_.denominator > 1 or u_ == 0 or abs(u_) > 4: raise Reject
    n = g.choice([x for x in range(-2, 5) if x not in (a, b)]); fx = lambda x: (x - a) * (x - b) * (u_ * x + v_); val = fx(n); must(close((fx(a + 1e-6)) / 1e-6, p, 1e-3)); must(close(fx(b + 1e-6) / 1e-6, q, 1e-3))
    return dict(v=0, lv=4, q=f'삼차함수 $f(x)$가 $\\displaystyle\\lim_{{x\\to {a}}}\\dfrac{{f(x)}}{{x{co(-a, "") or ""}}}={p},\\; \\lim_{{x\\to {b}}}\\dfrac{{f(x)}}{{{"x" + co(-b, "") if b else "x"}}}={q}$를 만족시킬 때, $f({n})$의 값은?', val=val, lo=-300, wrong=[((n - a) * (n - b) * (n + v_), '삼차항의 계수를 1로 두었다.', '조건 누락'), ((n - a) * (n - b), '남은 일차인수를 빠뜨렸다.', '항 누락'), (-val, '인수의 차를 대입할 때 부호를 틀렸다.', '부호')], sol=f'$f({a})=f({b})=0$이므로 $f(x)=({P([1, -a])})({P([1, -b])})(px+q)$로 놓는다. 두 극한값에서 $p={F(u_)}, q={F(v_)}$이다. $f({n})={F(val)}$이다.', key='극한값이 존재하는 두 조건이 두 인수를 준다.', app='남은 일차식의 계수를 두 극한값으로 구한다.')


@tpl(G, A1, '함수의 연속', 2, '함수의 연속과 미정계수', sa=True)
def cont(g):
    a = nz(g, -3, 4); f = g.choice([0, 1, 2])
    if f == 0:
        b, c = nz(g, -5, 5), nz(g, -6, 6); p = nz(g, -3, 4); L = a * a + b * a + c; k = L - p * a
        return dict(v=0, q=f'함수 $f(x)=\\begin{{cases}}{P([1, b, c])}&(x<{a})\\\\{P([p, 0])}+a&(x\\ge {a})\\end{{cases}}$가 실수 전체의 집합에서 연속일 때, 상수 $a$의 값은?', val=k, lo=-60, wrong=[(L, '왼쪽 식의 극한값을 그대로 답했다.', '발문 오독'), (L + p * a, '이항할 때 부호를 바꾸지 않았다.', '부호'), (c, '$x=0$에서 이어진다고 보았다.', '식 해석')], sol=f'$x={a}$에서 좌극한은 ${L}$, 우극한과 함숫값은 ${p*a}+a$이다. 두 값이 같으므로 $a={k}$이다.', key='이어지는 점에서 좌극한, 우극한, 함숫값이 같아야 한다.', app='식이 바뀌는 $x$의 값에서만 확인하면 된다.')
    if f == 1:
        r = nz(g, -6, 6, (0, -a, a)); return dict(v=1, q=f'함수 $f(x)=\\begin{{cases}}\\dfrac{{{P(mul([1, -a], [1, r]))}}}{{x{co(-a, "")}}}&(x\\ne {a})\\\\k&(x={a})\\end{{cases}}$가 $x={a}$에서 연속일 때, 상수 $k$의 값은?', val=a + r, lo=-60, wrong=[(0, '분자가 0이므로 함숫값도 0이라고 보았다.', '개념 혼동'), (r - a, '약분한 식에 대입할 때 부호를 틀렸다.', '부호'), (r, '$x$를 대입하지 않고 상수만 답했다.', '계산 과정')], sol=f'$k=\\displaystyle\\lim_{{x\\to {a}}}(x{co(r, "")})={a+r}$이다.', key='$x=a$에서 연속이면 극한값과 함숫값이 같다.', app='약분한 뒤 극한값을 구해 $k$와 같게 놓는다.')
    # f(x)g(x) 연속: f 불연속점에서 g=0
    u, w = g.sample(range(-5, 7), 2); c = nz(g, 1, 6); val = a * a + 0; b = nz(g, -5, 5)
    k = -a * a - b * a
    return dict(v=2, lv=3, q=f'함수 $f(x)=\\begin{{cases}}x{co(u, "")}&(x<{a})\\\\{"-x"+co(w, "")}&(x\\ge {a})\\end{{cases}}$와 $g(x)=x^2{co(b, "x")}+k$에 대하여 함수 $f(x)g(x)$가 실수 전체의 집합에서 연속일 때, 상수 $k$의 값은?', val=k, lo=-60, wrong=[(-k, '이항할 때 부호를 틀렸다.', '부호'), (a * a + b * a + 1, '$g$의 값이 1이 되어야 한다고 보았다.', '개념 혼동'), (u + a, '$f$의 좌극한만 구했다.', '계산 과정')], sol=f'$x={a}$에서 $f$의 좌극한 ${a+u}$과 우극한 ${w-a}$이 서로 다르므로 곱이 연속이려면 $g({a})=0$이어야 한다. ${a*a+b*a}+k=0$에서 $k={k}$이다.', key='불연속인 함수에 곱해 연속이 되려면 그 점에서 다른 함수의 값이 0이어야 한다.', app='좌극한과 우극한의 식을 세워 비교한다.') if a + u != w - a else (_ for _ in ()).throw(Reject())


@tpl(G, A1, '함수의 극한', 2, '그래프로 읽는 좌극한과 우극한', sa=False)
def limgraph(g):
    xs = [-2, -1, 0, 1, 2, 3]; L, Rr, V = {}, {}, {}
    prev = g.randint(0, 3); segs = []; 
    y0 = prev
    for i in range(len(xs) - 1):
        a = g.randint(0, 4) if i else y0; b = g.randint(0, 4); segs.append((xs[i], a, xs[i + 1], b))
    for i in range(1, len(xs) - 1): L[xs[i]] = segs[i - 1][3]; Rr[xs[i]] = segs[i][1]; V[xs[i]] = g.choice([segs[i - 1][3], segs[i][1]])
    p, q = g.sample([-1, 0, 1, 2], 2)
    if L[p] == Rr[p] and L[q] == Rr[q]: raise Reject
    f = g.choice([0, 1]); val = L[p] + Rr[q] if f == 0 else V[p] + Rr[q]
    pl = Plot(-2.4, 3.5, -.6, 4.8, 290, 190).cross()
    for x1, y1, x2, y2 in segs: pl.poly([(x1, y1), (x2, y2)])
    for x in (-1, 0, 1, 2):
        for y in {L[x], Rr[x]}: pl.dot(x, y, open_=(y != V[x]))
        pl.b.append(line(pl.X(x), pl.Y(0) - 3, pl.X(x), pl.Y(0) + 3)); 
        if x: pl.b.append(txt(pl.X(x), pl.Y(0) + 14, x))
    for y in range(1, 5): pl.b.append(txt(pl.X(0) - 8, pl.Y(y) + 4, y, 'end'))
    first = f'\\displaystyle\\lim_{{x\\to {p}-}}f(x)' if f == 0 else f'f({p})'
    return dict(v=f, fig=pl.out('끊어진 선분으로 이루어진 함수의 그래프'), q=f'$-2\\le x\\le 3$에서 정의된 함수 $y=f(x)$의 그래프가 그림과 같다. ${first}+\\displaystyle\\lim_{{x\\to {q}+}}f(x)$의 값은?', val=val, wrong=[(Rr[p] + Rr[q], f'$x={p}$에서 왼쪽이 아니라 오른쪽에서 다가간 값을 읽었다.', '좌우 혼동'), (L[p] + L[q], f'$x={q}$에서 오른쪽이 아니라 왼쪽에서 다가간 값을 읽었다.', '좌우 혼동'), (V[p] + V[q], '극한값 대신 함숫값을 읽었다.', '개념 혼동')], sol=(f'$x$가 ${p}$보다 작은 쪽에서 다가갈 때의 값은 ${L[p]}$' if f == 0 else f'$f({p})$는 색칠된 점의 높이 ${V[p]}$') + f'이고, ${q}$보다 큰 쪽에서 다가갈 때의 값은 ${Rr[q]}$이다. 합은 ${val}$이다.', key='극한은 다가가는 값이고, 함숫값은 색칠된 점의 값이다.', app='손가락으로 그래프를 따라가며 방향을 확인한다.')


@tpl(G, A2, '미분계수와 도함수', 1, '미분계수의 계산', sa=True, w=1.2)
def deriv(g):
    c = [nz(g, 1, 3), nz(g, -5, 5), nz(g, -7, 7), nz(g, -9, 9)]; 
    if g.random() < .4: c = c[1:]
    a = nz(g, -2, 3); f = g.choice([0, 1, 2]); d = ev(dv(c), a); k = g.randint(2, 4)
    if f == 0: t, v, s, w = f"$f'({a})$", d, f"$f'(x)={P(dv(c))}$이므로 $f'({a})={d}$이다.", [(ev(c, a), "$f(%d)$의 값을 구했다." % a, '발문 오독'), (d + c[-1], '상수항을 미분하면 0인데 남겨 두었다.', '계산 과정'), (ev([x * 1 for x in c[:-1]], a), '차수를 앞으로 내려 곱하지 않았다.', '공식 혼동')]
    elif f == 1: t, v, s, w = f'$\\displaystyle\\lim_{{h\\to0}}\\dfrac{{f({a}+{k}h)-f({a})}}{{h}}$', k * d, f"주어진 극한은 ${k}f'({a})$와 같다. $f'({a})={d}$이므로 ${k*d}$이다.", [(d, f'$h$의 계수 ${k}$를 곱하지 않았다.', '계수 처리'), (Fr(d, k), f'${k}$를 곱해야 하는데 나누었다.', '계수 처리'), (ev(c, a), '미분계수가 아니라 함숫값을 구했다.', '개념 혼동')]
    else: t, v, s, w = f'$\\displaystyle\\lim_{{x\\to {a}}}\\dfrac{{f(x)-f({a})}}{{x^2-{a*a}}}$', Fr(d, 2 * a), f"분모를 인수분해하면 $\\dfrac{{f'({a})}}{{{a}+({a})}}={F(Fr(d, 2*a))}$이다.", [(d, '분모의 다른 인수를 처리하지 않았다.', '항 누락'), (Fr(d * 2 * a), '나누어야 하는데 곱했다.', '계산 과정'), (Fr(d, a), '남은 인수에 $x$를 한 번만 더했다.', '계산 과정')]
    return dict(v=f, lv=1 + (f > 0) + (f == 2), q=f'함수 $f(x)={P(c)}$에 대하여 {t}의 값은?', val=v, lo=-200, wrong=w, sol=s, key="$\\displaystyle\\lim_{h\\to0}\\frac{f(a+h)-f(a)}{h}=f'(a)$", app='정의에서 $h$ 자리에 온 식과 분모가 같은지 맞춘다.')


@tpl(G, A2, '미분계수와 도함수', 2, '곱의 미분법', sa=True)
def prodrule(g):
    p, q = [1, nz(g, -4, 4)], [1, nz(g, -3, 3), nz(g, -5, 5)]; a = nz(g, -2, 3); f = g.choice([0, 1])
    if f == 0: v = ev(dv(mul(p, q)), a); return dict(v=0, q=f"함수 $f(x)=({P(p)})({P(q)})$에 대하여 $f'({a})$의 값은?", val=v, lo=-99, wrong=[(ev(dv(p), a) * ev(dv(q), a), '각각 미분해서 곱했다. 곱의 미분은 그렇게 계산할 수 없다.', '공식 혼동'), (ev(q, a), '앞의 함수만 미분했다.', '항 누락'), (ev(p, a) * ev(dv(q), a), '뒤의 함수만 미분했다.', '항 누락'), (ev(mul(p, q), a), '함숫값을 구했다.', '발문 오독')], sol=f"$f'(x)=({P(q)})+({P(p)})({P(dv(q))})$이므로 $f'({a})={ev(q, a)}+({ev(p, a)})\\times({ev(dv(q), a)})={v}$이다.", key="$(fg)'=f'g+fg'$", app='전개하지 말고 곱의 미분법에 바로 대입한다.')
    fa, fd = nz(g, -4, 5), nz(g, -4, 5); G_ = [1, nz(g, -4, 4), nz(g, -4, 4)]; v = ev(dv(G_), a) * fa + ev(G_, a) * fd
    return dict(v=1, lv=3, q=f"다항함수 $f(x)$에 대하여 $f({a})={fa}, f'({a})={fd}$이다. 함수 $g(x)=({P(G_)})f(x)$에 대하여 $g'({a})$의 값은?", val=v, lo=-120, wrong=[(ev(dv(G_), a) * fd, '각각의 미분계수를 곱했다.', '공식 혼동'), (ev(dv(G_), a) * fa, '두 번째 항을 빠뜨렸다.', '항 누락'), (ev(G_, a) * fd, '첫 번째 항을 빠뜨렸다.', '항 누락'), (ev(G_, a) * fa, '함숫값의 곱을 구했다.', '발문 오독')], sol=f"$g'(x)=({P(dv(G_))})f(x)+({P(G_)})f'(x)$이므로 $g'({a})={ev(dv(G_), a)}\\times({fa})+({ev(G_, a)})\\times({fd})={v}$이다.", key="$(fg)'=f'g+fg'$", app='식을 모르는 함수도 값 두 개만 있으면 계산할 수 있다.')


@tpl(G, A2, '도함수의 활용', 2, '접선의 방정식', sa=True, w=1.4)
def tangent(g):
    c = [1, nz(g, -3, 3), nz(g, -5, 5), nz(g, -5, 6)]; a = nz(g, -2, 3); m, y = ev(dv(c), a), ev(c, a); f = g.choice([0, 1, 2]); n = y - m * a
    if m == 0: raise Reject
    if f == 0: v, t = n, '$y$절편은?'; 
    elif f == 1: k = g.choice([2, 3, 4, -1]); v, t = m * k + n, f'방정식이 $y=mx+n$일 때, ${k}m+n$의 값은? (단, $m, n$은 상수이다.)'
    else: v, t = Fr(-n, m), '$x$절편은?'
    return dict(v=f, q=f'곡선 $y={P(c)}$ 위의 점 $({a}, {y})$에서의 접선의 {t}', val=v, lo=-120, wrong=[(y + m * a if f == 0 else m + n if f == 1 else Fr(n, m), '이항하거나 대입할 때 부호 또는 계수를 틀렸다.', '부호'), (y, '접점의 $y$좌표를 답했다.', '발문 오독'), (m, '접선의 기울기를 답했다.', '발문 오독')], sol=f"$y'={P(dv(c))}$이므로 접선의 기울기는 ${m}$이다. 접선의 방정식은 $y={P([m, n])}$이므로 답은 ${F(v)}$이다.", key="접선의 기울기는 접점에서의 미분계수이다.", app='기울기를 구한 뒤 $y-f(a)=f\'(a)(x-a)$에 넣는다.')


@tpl(G, A2, '도함수의 활용', 4, '곡선 밖의 점에서 그은 접선', sa=True)
def tangout(g):
    # y=x³+px+q, 점 (0,k): 접선 -2t³+q=k → t³=(q-k)/2
    t = nz(g, -3, 3); p, q = nz(g, -5, 6), nz(g, -6, 6); k = q - 2 * t**3; m = 3 * t * t + p; f = g.choice([0, 1]); y1 = t**3 + p * t + q
    v = m if f == 0 else t + y1
    return dict(v=f, lv=3 + f, q=f'점 $(0, {k})$에서 곡선 $y={P([1, 0, p, q])}$에 그은 접선의 ' + ('기울기는?' if f == 0 else '접점의 좌표를 $(a, b)$라 할 때, $a+b$의 값은?'), val=v, lo=-120, wrong=[(p, '점 $(0, %d)$이 곡선 위에 있다고 보고 $x=0$에서 미분했다.' % k, '접점 오해'), (3 * t * t if f == 0 else t, '일부 항을 빠뜨렸거나 $x$좌표만 답했다.', '항 누락'), (m + 2 * t if f == 0 else -t + y1, '접점의 $x$좌표의 부호를 틀렸다.', '부호')], sol=f'접점을 $(t, t^3{co(p, "t")}{co(q, "")})$라 하면 접선이 $(0, {k})$를 지나므로 $-2t^3{co(q, "")}={k}$, $t={t}$이다. 접선의 기울기는 ${m}$, 접점은 $({t}, {y1})$이므로 답은 ${v}$이다.', key='곡선 밖의 점에서 접선을 그을 때는 접점을 문자로 놓는다.', app='주어진 점이 곡선 위에 있는지부터 확인한다.')


@tpl(G, A2, '도함수의 활용', 3, '함수의 증가와 감소', sa=True)
def monotone(g):
    k = g.choice([1, 2, 3]); f = g.choice([0, 1]); 
    # f = x³+ax²+ (c a + d) x + e ; 증가: a² - 3(ca+d) <=0
    if f == 0:
        r, s = g.randint(-9, 0), g.randint(1, 12)
        if (r + s) % 3 or (r * s) % 3: raise Reject
        c, d = (r + s) // 3, -r * s // 3; ks = [a for a in range(-40, 40) if a * a - 3 * (c * a + d) <= 0]; val = len(ks); must(val == s - r + 1)
        ca = P([c, d], 'a') if c else str(d)
        return dict(v=0, q=f'함수 $f(x)=x^3+ax^2+({ca})x+{g.randint(1, 9)}$이 실수 전체의 집합에서 증가하도록 하는 정수 $a$의 개수는?', val=val, wrong=[(val - 2, '등호가 들어가는데 경계의 값을 뺐다.', '경계 처리'), (val - 1, '한쪽 경계의 값을 뺐다.', '경계 처리'), (s, '양수인 $a$만 세었다.', '경우 누락'), (s - r + 3, '판별식의 해를 넓게 잡았다.', '계산 과정')], sol=f"$f'(x)=3x^2+2ax+({ca})\\ge0$이 항상 성립해야 하므로 $\\frac D4=a^2-3({ca})\\le0$이다. ${r}\\le a\\le {s}$이므로 정수 $a$는 {val}개이다.", key="실수 전체에서 증가하면 $f'(x)\\ge0$이 항상 성립한다.", app='도함수의 판별식이 0 이하라는 부등식을 푼다. 등호를 빼지 않는다.')
    p, q = sorted(g.sample(range(-4, 6), 2)); 
    if (p + q) % 2: raise Reject
    c = [1, Fr(-3 * (p + q), 2), 3 * p * q, g.randint(-5, 5)]; c = [int(x) for x in c]
    return dict(v=1, lv=2, q=f'함수 $f(x)={P(c)}$가 닫힌구간 $[a, b]$에서 감소할 때, $b-a$의 최댓값은?', val=q - p, wrong=[(p + q, '두 근의 합을 구했다.', '발문 오독'), (Fr(q - p, 2), '축까지의 길이만 구했다.', '계산 과정'), (q, '오른쪽 끝값을 답했다.', '발문 오독'), (p * q, '두 근의 곱을 구했다.', '발문 오독')], sol=f"$f'(x)=3(x{co(-p, '') })(x{co(-q, '')})\\le0$에서 ${p}\\le x\\le {q}$이다. 이 구간에서 감소하므로 $b-a$의 최댓값은 ${q-p}$이다.", key="$f'(x)\\le0$인 구간에서 감소한다.", app='도함수를 인수분해해 부호가 음수인 구간을 찾는다.')


@tpl(G, A2, '도함수의 활용', 2, '함수의 극대와 극소', sa=True, w=1.4)
def extrema(g):
    p, q = sorted(g.sample(range(-3, 5), 2)); s = g.choice([1, 1, -1, 2]); 
    if (s * 3 * (p + q)) % 2: raise Reject
    k = nz(g, -9, 12); c = [s, -3 * s * (p + q) // 2, 3 * s * p * q, k]; hi, lo = (p, q) if s > 0 else (q, p); M_, m = ev(c, hi), ev(c, lo); f = g.choice([0, 1, 2])
    if abs(M_) > 150: raise Reject
    if f == 0: v, t = M_, f'함수 $f(x)={P(c)}$의 극댓값은?'; w = [(m, '극솟값을 구했다.', '발문 오독'), (hi, '극대가 되는 $x$의 값을 답했다.', '발문 오독'), (M_ - k, '상수항을 빠뜨렸다.', '항 누락')]
    elif f == 1: v, t = M_ - m, f'함수 $f(x)={P(c)}$의 극댓값과 극솟값의 차는?'; w = [(M_ + m, '차 대신 합을 구했다.', '발문 오독'), (abs(hi - lo), '극점의 $x$좌표의 차를 구했다.', '발문 오독'), ((M_ - m) * 2, '계산에서 계수를 잘못 곱했다.', '계산 과정')]
    else: v, t = k, f'함수 $f(x)={P(c[:3]+[0])}+k$의 극댓값이 ${M_}$일 때, 상수 $k$의 값은?'; w = [(M_, '극댓값을 그대로 답했다.', '발문 오독'), (M_ - ev(c[:3] + [0], lo), '극소가 되는 $x$를 대입했다.', '개념 혼동'), (M_ + ev(c[:3] + [0], hi), '이항할 때 부호를 바꾸지 않았다.', '부호')]
    return dict(v=f, lv=2 + (f == 2), q=t, val=v, lo=-150, wrong=w, sol=f"$f'(x)={P(dv(c))}=0$에서 $x={p}$ 또는 $x={q}$이다. $x={hi}$에서 극대, $x={lo}$에서 극소이다." + (f' 극댓값은 ${M_}$, 극솟값은 ${m}$이다.' if f < 2 else f' $f({hi})={M_}$에서 $k={k}$이다.') + (f' 차는 ${M_-m}$이다.' if f == 1 else ''), key='도함수의 부호가 양에서 음으로 바뀌면 극대이다.', app='증감표를 그려 극대와 극소를 구별한다.')


@tpl(G, A2, '도함수의 활용', 3, '닫힌구간에서의 최대·최소', sa=True)
def maxmin(g):
    p, q = sorted(g.sample(range(-3, 4), 2)); 
    if (3 * (p + q)) % 2: raise Reject
    c = [1, -3 * (p + q) // 2, 3 * p * q, nz(g, -6, 9)]; l, r = sorted(g.sample(range(-4, 6), 2)); 
    if r - l < 2: raise Reject
    xs = [l, r] + [x for x in (p, q) if l < x < r]; vs = [ev(c, x) for x in xs]; mx, mn = max(vs), min(vs); f = g.choice([0, 1])
    if mx > 200 or mn < -200 or len(xs) < 3: raise Reject
    v = mx if f == 0 else mx + mn; must(close(max(ev(c, l + (r - l) * i / 600) for i in range(601)), mx, 1e-3))
    return dict(v=f, q=f'닫힌구간 $[{l}, {r}]$에서 함수 $f(x)={P(c)}$의 ' + ('최댓값은?' if f == 0 else '최댓값과 최솟값의 합은?'), val=v, lo=-250, wrong=[(max(vs[2:]) if f == 0 else sum(vs[2:]) if len(vs) > 3 else vs[2], '극값만 비교하고 구간의 양 끝을 확인하지 않았다.', '경우 누락'), (max(vs[:2]) if f == 0 else sum(vs[:2]), '양 끝값만 비교했다.', '경우 누락'), (mn if f == 0 else mx - mn, '구하라는 값이 아닌 것을 답했다.', '발문 오독')], sol='구간의 양 끝과 극점에서의 함숫값은 ' + ', '.join(f'$f({x})={ev(c, x)}$' for x in sorted(xs)) + f'이다. 최댓값은 ${mx}$, 최솟값은 ${mn}$이므로 답은 ${v}$이다.', key='닫힌구간의 최대·최소는 극값과 양 끝값을 비교한다.', app='구간 안에 있는 극점만 남긴다.')


@tpl(G, A2, '도함수의 활용', 4, '방정식의 실근의 개수', sa=True, w=1.5)
def rootcount(g):
    p, q = sorted(g.sample(range(-3, 5), 2)); 
    if (3 * (p + q)) % 2: raise Reject
    c = [1, -3 * (p + q) // 2, 3 * p * q, 0]; M_, m = ev(c, p), ev(c, q); f = g.choice([0, 1, 2]); n = M_ - m
    pl = Plot(p - 1.6, q + 1.7, m - n * .45, M_ + n * .45, 260, 180); pl.cross() if p - 1.6 < 0 < q + 1.7 and m - n * .45 < 0 < M_ + n * .45 else None; pl.curve(lambda x: ev(c, x), p - 1.5, q + 1.6)
    if f == 0: v = n - 1; t = '서로 다른 세 실근을 갖도록 하는 정수 $k$의 개수는?'; s = f'${m}<k<{M_}$이므로 정수 $k$는 {v}개이다.'; w = [(n + 1, '등호를 포함했다. 극값과 같으면 실근이 두 개이다.', '경계 처리'), (n, '한쪽 경계만 뺐다.', '경계 처리'), (M_ if M_ > 0 else -m, '한쪽 극값만 보았다.', '경우 누락')]
    elif f == 1: v = M_ + m; t = '서로 다른 두 실근을 갖도록 하는 모든 실수 $k$의 값의 합은?'; s = f'$k$가 극댓값 ${M_}$ 또는 극솟값 ${m}$과 같을 때이므로 합은 ${v}$이다.'; w = [(n, '합 대신 차를 구했다.', '발문 오독'), (M_, '극댓값만 답했다.', '경우 누락'), (m, '극솟값만 답했다.', '경우 누락')]
    else:
        # 서로 다른 두 양근+한 음근 : 0<k<M (p<... ) depends: need f(0)=0
        rt = lambda k: [x for x in __import__('numpy').roots([c[0], c[1], c[2], -k]) if abs(x.imag) < 1e-7]
        ks = [k for k in range(m + 1, M_) if len(r_ := [x.real for x in rt(k)]) == 3 and sum(x > 1e-9 for x in r_) == 2 and all(abs(x) > 1e-9 for x in r_)]
        if len(ks) < 2: raise Reject
        v = len(ks); t = '한 개의 음의 실근과 서로 다른 두 개의 양의 실근을 갖도록 하는 정수 $k$의 개수는?'; s = f'그래프와 직선 $y=k$의 교점 가운데 $x>0$인 것이 두 개가 되는 범위에서 정수는 ${ks[0]}$부터 ${ks[-1]}$까지 {v}개이다.'; w = [(n - 1, '세 실근을 갖는 조건만 쓰고 부호 조건을 빠뜨렸다.', '조건 누락'), (v + 1, '경계의 값을 넣었다.', '경계 처리'), (n - 1 - v, '반대 부호 조건의 개수를 세었다.', '부호')]
    return dict(v=f, lv=3 + (f == 2), fig=pl.out('삼차함수의 그래프') if g.random() < .5 else '', q=f'방정식 ${P(c)}=k$가 {t}', val=v, lo=-99, wrong=w, sol=f'$f(x)={P(c)}$는 $x={p}$에서 극댓값 ${M_}$, $x={q}$에서 극솟값 ${m}$을 갖는다. ' + s, key='방정식 $f(x)=k$의 실근의 개수는 그래프와 직선 $y=k$의 교점의 개수이다.', app='극댓값과 극솟값을 구해 가로선을 움직여 본다.')


@tpl(G, A2, '도함수의 활용', 3, '부등식이 항상 성립할 조건', sa=True)
def ineqalways(g):
    q = g.randint(1, 4); f = g.choice([0, 1]); a = 0
    if f == 0: c = [2, -3 * q, 0]; mn = ev(c + [0], q); v = -mn; t = f'$x\\ge0$인 모든 실수 $x$에 대하여 부등식 $2x^3-{3*q}x^2+k\\ge0$이 성립하도록 하는 실수 $k$의 최솟값은?'; s = f'$f(x)=2x^3-{3*q}x^2$은 $x\\ge0$에서 $x={q}$일 때 최솟값 ${mn}$을 갖는다. ${mn}+k\\ge0$이므로 $k\\ge{v}$이다.'; w = [(q, '최소가 되는 $x$의 값을 답했다.', '발문 오독'), (0, '$x=0$에서만 확인했다.', '경우 누락'), (3 * q, '계수를 답했다.', '개념 혼동'), (2 * q**3, '한 항만 계산했다.', '항 누락')]
    else: b = q; mn = ev([1, 0, 0, -4 * b**3, 0], b); v = -mn; t = f'모든 실수 $x$에 대하여 부등식 $x^4-{4*b**3}x+k\\ge0$이 성립하도록 하는 실수 $k$의 최솟값은?'; s = f"$f(x)=x^4-{4*b**3}x$에서 $f'(x)=4(x^3-{b**3})=0$이면 $x={b}$이다. 최솟값은 ${mn}$이므로 $k\\ge{v}$이다."; w = [(b**4, '한 항만 계산했다.', '항 누락'), (4 * b**4, '한 항만 계산했다.', '항 누락'), (b, '최소가 되는 $x$의 값을 답했다.', '발문 오독')]
    return dict(v=f, q=t, val=v, wrong=w, sol=s + f' 답은 ${v}$이다.', key='$f(x)+k\\ge0$이 항상 성립하면 ($f$의 최솟값)$+k\\ge0$이다.', app='$k$를 뺀 부분의 최솟값을 구한다.')


@tpl(G, A2, '도함수의 활용', 3, '속도와 가속도', sa=True)
def velocity(g):
    f = g.choice([0, 1, 2]); p, q = sorted(g.sample(range(1, 7), 2)); 
    if (3 * (p + q)) % 2: raise Reject
    c = [1, -3 * (p + q) // 2, 3 * p * q, 0]; acc = lambda t: 6 * t - 3 * (p + q)
    if f == 0: v = q; t = '점 $\\mathrm{P}$가 출발한 후 두 번째로 운동 방향을 바꾸는 시각은?'; s = f'$v(t)=3(t-{p})(t-{q})$의 부호가 바뀌는 시각은 $t={p}, t={q}$이므로 두 번째는 $t={q}$이다.'; w = [(p, '첫 번째로 방향을 바꾸는 시각이다.', '발문 오독'), (Fr(p + q, 2), '가속도가 0이 되는 시각을 구했다.', '개념 혼동'), (p + q, '두 시각을 더했다.', '발문 오독')]
    elif f == 1: v = acc(q); t = f'시각 $t={q}$에서의 가속도는?'; s = f'$v(t)={P(dv(c), "t")}$, $a(t)={P([6, -3*(p+q)], "t")}$이므로 $a({q})={v}$이다.'; w = [(ev(dv(c), q), '속도를 구했다.', '발문 오독'), (ev(c, q), '위치를 구했다.', '발문 오독'), (6 * q, '상수항을 빠뜨렸다.', '항 누락')]
    else: v = ev(c, p) - ev(c, q); t = '점 $\\mathrm{P}$가 음의 방향으로 움직인 거리는?'; s = f'${p}<t<{q}$에서 $v(t)<0$이다. 이 동안 움직인 거리는 $x({p})-x({q})={ev(c, p)}-({ev(c, q)})={v}$이다.'; w = [(abs(ev(c, q)), f'$t={q}$에서의 위치를 답했다.', '개념 혼동'), (q - p, '음의 방향으로 움직인 시간을 답했다.', '발문 오독'), (ev(c, p) + ev(c, q), '두 위치를 더했다.', '부호')]
    return dict(v=f, lv=2 + (f == 2), q=f'수직선 위를 움직이는 점 $\\mathrm{{P}}$의 시각 $t\\;(t\\ge0)$에서의 위치 $x$가 $x={P(c, "t")}$이다. {t}', val=v, lo=-99, wrong=w, sol=s, key='위치를 미분하면 속도, 속도를 미분하면 가속도이다.', app='방향이 바뀌는 때는 속도의 부호가 바뀌는 때이다.')


@tpl(G, A3, '부정적분과 정적분', 1, '정적분의 계산', sa=True, w=1.2)
def defint(g):
    f = g.choice([0, 1, 2]); 
    if f == 0:
        c = [3 * nz(g, 1, 3), 2 * nz(g, -4, 4), nz(g, -5, 6)]; a, b = sorted(g.sample(range(-2, 4), 2)); v = integ(c, a, b)
        return dict(v=0, q=f'$\\displaystyle\\int_{{{a}}}^{{{b}}}({P(c)})\\,dx$의 값은?', val=v, lo=-200, wrong=[(ev([Fr(c[0], 3), Fr(c[1], 2), c[2], 0], b), '아래끝의 값을 빼지 않았다.', '계산 과정'), (ev(c, b) - ev(c, a), '적분하지 않고 대입했다.', '개념 혼동'), (-v, '위끝과 아래끝을 바꿔 뺐다.', '부호')], sol=f'$\\left[{P([Fr(c[0], 3), Fr(c[1], 2), c[2], 0])}\\right]_{{{a}}}^{{{b}}}={F(v)}$이다.', key='$\\int_a^bf(x)dx=F(b)-F(a)$', app='부정적분을 구해 위끝에서 아래끝을 뺀다.')
    if f == 1:
        k = g.randint(1, 3); c = [nz(g, -4, 4), 3 * nz(g, 1, 3), nz(g, -5, 5), nz(g, 1, 6)]; v = integ(c, -k, k); must(v == 2 * integ([c[1], 0, c[3]], 0, k))
        return dict(v=1, lv=2, q=f'$\\displaystyle\\int_{{-{k}}}^{{{k}}}({P(c)})\\,dx$의 값은?', val=v, lo=-200, wrong=[(v / 2, '구간을 반으로 줄인 뒤 2배를 하지 않았다.', '계산 과정'), (0, '전체를 홀수 차수로 보고 0이라고 했다.', '개념 혼동'), (2 * integ(c, 0, k), '홀수 차수 항까지 2배 했다.', '대칭 이용 실수')], sol=f'아래끝과 위끝의 절댓값이 같으므로 홀수 차수 항의 적분은 0이다. $2\\displaystyle\\int_0^{{{k}}}({P([c[1], 0, c[3]])})dx={F(v)}$이다.', key='$\\int_{-a}^{a}$에서 홀수 차수 항은 0, 짝수 차수 항은 2배이다.', app='대칭 구간인지 먼저 확인한다.')
    c = [3 * nz(g, 1, 2), 2 * nz(g, -3, 4), nz(g, -5, 5)]; K = nz(g, -5, 7); a = nz(g, -2, 3); F_ = [c[0] // 3, c[1] // 2, c[2], 0]; b0 = g.choice([x for x in (0, 1, -1) if x != a]); v = ev(F_, a) - ev(F_, b0) + K
    return dict(v=2, lv=2, q=f"함수 $f(x)$에 대하여 $f'(x)={P(c)}$이고 $f({b0})={K}$일 때, $f({a})$의 값은?", val=v, lo=-120, wrong=[(ev(F_, a), '적분상수를 구하지 않았다.', '적분상수 누락'), (ev(c, a), "$f'(%d)$의 값을 구했다." % a, '발문 오독'), (ev(F_, a) + K, f'$f({b0})$의 조건에서 적분상수를 잘못 구했다.', '계산 과정') if b0 else (ev(F_, a) - K, '적분상수의 부호를 틀렸다.', '부호')], sol=f'$f(x)={P(F_)}+C$이고 $f({b0})={K}$에서 $C={K-ev(F_, b0)}$이다. $f({a})={v}$이다.', key='부정적분에는 적분상수가 붙고, 주어진 함숫값으로 정한다.', app='적분상수 $C$를 빠뜨리지 않는다.')


@tpl(G, A3, '부정적분과 정적분', 3, '정적분으로 정의된 함수', sa=True, w=1.3)
def intfunc(g):
    f = g.choice([0, 1, 2])
    if f == 0:
        # ∫_a^x f(t)dt = x²+px+q... f(x), a
        a = nz(g, -3, 4); r = nz(g, -5, 5, (0, a)); c = mul([1, -a], [1, -r]); k = nz(g, 1, 6); v = ev(dv([1, c[1], 0]), k)
        c3 = [1, g.randint(-3, 3), None]; 
        return dict(v=0, lv=2, q=f'다항함수 $f(x)$가 모든 실수 $x$에 대하여 $\\displaystyle\\int_{{{a}}}^{{x}}f(t)\\,dt=x^2+kx{co(c[2], "")}$를 만족시킬 때, $f({k})$의 값은? (단, $k$는 상수이다.)', val=v, lo=-60, wrong=[(ev(c, k), '적분한 식에 그대로 대입했다. 미분해야 $f(x)$가 나온다.', '개념 혼동'), (2 * k - c[1], '상수 $k$의 부호를 틀렸다.', '부호'), (2 * k, '상수 $k$를 더하지 않았다.', '항 누락')], sol=f'$x={a}$를 넣으면 좌변이 0이므로 $k={c[1]}$이다. 양변을 미분하면 $f(x)=2x{co(c[1], "")}$이므로 $f({k})={v}$이다.', key='위끝과 아래끝이 같으면 정적분은 0이고, 양변을 미분하면 $f(x)$가 나온다.', app='아래끝을 대입하는 것과 미분하는 것, 두 가지를 모두 한다.')
    if f == 1:
        p, q = 3 * nz(g, 1, 2), 2 * nz(g, -3, 3); b = g.choice([1, 2]); 
        # f = p x² + q x + K*m, K=∫0^b f
        m = g.choice([1, 2, -1, 3]); d = 1 - m * b
        if d == 0: raise Reject
        K = integ([p, q, 0], 0, b) / d; v = m * K + ev([p, q, 0], 1)
        if Fr(v).denominator > 1: raise Reject
        must(integ([p, q, m * K], 0, b) == K)
        return dict(v=1, q=f'다항함수 $f(x)$가 $f(x)={P([p, q, 0])}{co(m, "")if abs(m)>1 else "+" if m>0 else "-"}\\displaystyle\\int_0^{{{b}}}f(t)\\,dt$를 만족시킬 때, $f(1)$의 값은?', val=v, lo=-99, wrong=[(p + q, '정적분 부분을 0으로 보았다.', '항 누락'), (K, '정적분의 값을 답했다.', '발문 오독'), (p + q - m * K, '정적분의 부호를 틀렸다.', '부호')], sol=f'정적분은 상수이므로 $\\displaystyle\\int_0^{{{b}}}f(t)dt=k$라 하면 $f(x)={P([p, q, 0])}{co(m, "k")}$이다. 다시 적분하면 $k={F(integ([p, q, 0], 0, b))}{co(m*b, "k")}$에서 $k={F(K)}$이다. $f(1)={F(v)}$이다.', key='위끝과 아래끝이 상수인 정적분은 상수이다.', app='정적분을 $k$로 놓고 $f(x)$를 다시 적분한다.')
    p, q = sorted(g.sample(range(-3, 5), 2)); s = 1; k = g.choice([0, p]); c = [3, -3 * (p + q), 3 * p * q]
    if (p + q) % 2: raise Reject
    v = integ(c, k, p) if k != p else -integ(c, p, q); vv = integ(c, 0, p); 
    if p == 0: raise Reject
    M_ = integ(c, 0, p); mm = integ(c, 0, q); 
    return dict(v=2, lv=4, q=f'함수 $f(x)=\\displaystyle\\int_0^x({P(c, "t")})\\,dt$의 극댓값과 극솟값의 차는?', val=M_ - mm, wrong=[(M_ + mm, '차 대신 합을 구했다.', '발문 오독'), (abs(M_), '극댓값만 구했다.', '발문 오독'), (Fr(3 * (q - p)**2, 4), '피적분함수의 최솟값을 구했다.', '개념 혼동'), (q - p, '극점의 $x$좌표의 차를 구했다.', '발문 오독')], sol=f"$f'(x)=3(x{co(-p, '')})(x{co(-q, '') or ''})$이므로 $x={p}$에서 극대, $x={q}$에서 극소이다. 차는 $-\\displaystyle\\int_{{{p}}}^{{{q}}}f'(x)dx={F(M_-mm)}$이다.", key="$f(x)=\\int_a^xg(t)dt$이면 $f'(x)=g(x)$이다.", app='극값의 차는 도함수를 극점 사이에서 적분하면 바로 나온다.')


@tpl(G, A3, '정적분의 활용', 3, '곡선으로 둘러싸인 넓이', sa=True, w=1.6)
def area(g):
    f = g.choice([0, 1, 2]); a, b = sorted(g.sample(range(-3, 5), 2)); k = g.choice([1, 1, 2, 3])
    pl = None
    if f == 0:
        c = mul([k], [1, -a - b, a * b]); S = Fr(k * (b - a)**3, 6); must(S == -integ(c, a, b)); t = f'곡선 $y={P(c)}$와 $x$축으로 둘러싸인 부분의 넓이는?'
        s = f'$x$축과 만나는 점은 $x={a}, x={b}$이고 이 사이에서 $y\\le0$이다. 넓이는 $-\\displaystyle\\int_{{{a}}}^{{{b}}}({P(c)})dx={F(S)}$이다.'
        lo = ev(c, Fr(a + b, 2)); pl = Plot(min(a, 0) - .8, max(b, 0) + .8, float(lo) * 1.15, float(-lo) * .6, 250, 170).cross(); pl.curve(lambda x: ev(c, x), a - .8, b + .8)
    elif f == 1:
        m, n = nz(g, -3, 3), nz(g, -4, 4); c = add([k, -k * (a + b), k * a * b], [m, n]); S = Fr(k * (b - a)**3, 6); t = f'곡선 $y={P(c)}$와 직선 $y={P([m, n])}$으로 둘러싸인 부분의 넓이는?'; s = f'두 식을 같게 놓으면 $x={a}, x={b}$이다. 넓이는 $\\displaystyle\\int_{{{a}}}^{{{b}}}\\{{({P([m, n])})-({P(c)})\\}}dx={F(S)}$이다.'
    else:
        d = g.choice([1, 2, 3]); c = [1, 0, -d * d, 0]; S = Fr(d**4, 2); k = 1; must(S == 2 * integ(c, -d, 0)); t = f'곡선 $y=x^3-{d*d if d > 1 else ""}x$와 $x$축으로 둘러싸인 부분의 넓이는?'; s = f'$x=-{d}, 0, {d}$에서 만나고 원점에 대하여 대칭이다. 넓이는 $2\\displaystyle\\int_{{-{d}}}^0(x^3-{d*d if d > 1 else ""}x)dx={F(S)}$이다.'
    w = [(S * 2, '계산에서 계수 $\\frac12$을 놓쳤다.', '계산 과정'), (S / 2 if f == 2 else Fr(k * (b - a)**3, 3), '한쪽 부분만 구했거나 $\\frac16$ 대신 $\\frac13$을 썼다.', '항 누락'), (Fr(k * (b - a)**2, 6) if f < 2 else Fr(0), '차의 세제곱 대신 제곱을 썼거나 부호를 그대로 더해 지워졌다.', '공식 혼동'), (S + Fr(1, S.denominator) * 2, '위끝과 아래끝을 대입할 때 계산이 어긋났다.', '계산 과정')]
    return dict(v=f, lv=2 + (f == 1) + (f == 2), fig=pl.out('곡선과 x축으로 둘러싸인 부분') if pl and g.random() < .6 else '', q=t, val=S, wrong=w, sol=s, key='넓이는 (위의 식)$-$(아래 식)을 적분한다.', app='교점을 구하고 어느 쪽이 위인지 정한다.')


@tpl(G, A3, '정적분의 활용', 3, '속도와 거리', sa=True)
def distance(g):
    a = g.randint(1, 5); T_ = a + g.randint(1, 5); k = g.choice([1, 2, 3]); f = g.choice([0, 1]); c = [2 * k, -2 * k * a]; d = Fr(k * a * a) + k * (T_ - a)**2; pos = integ(c, 0, T_); must(d == -integ(c, 0, a) + integ(c, a, T_))
    v = d if f == 0 else pos
    return dict(v=f, q=f'수직선 위를 움직이는 점 $\\mathrm{{P}}$의 시각 $t\\;(t\\ge0)$에서의 속도가 $v(t)={P(c, "t")}$이다. 시각 $t=0$에서 $t={T_}$까지 점 $\\mathrm{{P}}${"가 움직인 거리는?" if f == 0 else "의 위치의 변화량은?"}', val=v, lo=-99, wrong=[(pos if f == 0 else d, '위치의 변화량과 움직인 거리를 바꿔 구했다.', '개념 혼동'), (ev(c, T_), '마지막 순간의 속도를 답했다.', '발문 오독'), (k * (T_ - a)**2, '양의 방향으로 움직인 거리만 구했다.', '경우 누락')], sol=(f'$v(t)$는 $t={a}$에서 부호가 바뀐다. 움직인 거리는 $\\displaystyle\\int_0^{{{T_}}}|v(t)|dt={k*a*a}+{k*(T_-a)**2}={d}$이다.' if f == 0 else f'$\\displaystyle\\int_0^{{{T_}}}v(t)dt={F(pos)}$이다.'), key='움직인 거리는 $\\int|v(t)|dt$, 위치의 변화량은 $\\int v(t)dt$이다.', app='속도의 부호가 바뀌는 시각에서 구간을 나눈다.')


@tpl(G, A3, '부정적분과 정적분', 3, '절댓값이 있는 함수의 정적분', sa=True)
def absint(g):
    f = g.choice([0, 1]); a = g.randint(1, 4); b = a + g.randint(1, 4)
    if f == 0: c = [2, -2 * a]; v = -integ(c, 0, a) + integ(c, a, b); t = f'\\displaystyle\\int_0^{{{b}}}|{P(c)}|\\,dx'; r = integ(c, 0, b); s = f'$0\\le x\\le {a}$에서는 ${P([-2, 2*a])}$, $x\\ge {a}$에서는 ${P(c)}$이다. ${a*a}+{(b-a)**2}={v}$이다.'
    else:
        c = [3, 0, -3 * a * a]; v = -integ(c, 0, a) + integ(c, a, b); t = f'\\displaystyle\\int_0^{{{b}}}|{P(c)}|\\,dx'; r = integ(c, 0, b); s = f'$x={a}$에서 부호가 바뀐다. $-\\displaystyle\\int_0^{{{a}}}({P(c)})dx+\\int_{{{a}}}^{{{b}}}({P(c)})dx={2*a**3}+{integ(c, a, b)}={v}$이다.'
    return dict(v=f, q=f'${t}$의 값은?', val=v, wrong=[(abs(r), '절댓값을 무시하고 적분한 뒤 부호만 바꿨다.', '절댓값 처리'), (integ(c, a, b), '뒤쪽 구간만 계산했다.', '경우 누락'), (-integ(c, 0, a), '앞쪽 구간만 계산했다.', '경우 누락')], sol=s, key='절댓값 안의 부호가 바뀌는 점에서 구간을 나눈다.', app='그래프를 그려 접어 올린 모양을 확인한다.')


@tpl(G, A2, '도함수의 활용', 5, '삼차함수의 추론', sa=True, w=2.2)
def cubicinfer(g):
    f = g.choice([0, 1, 2, 3])
    if f == 0:
        # 최고차 1, f(0)=0?, x=p 극대, |f| 미분가능 X at one point : f=(x-a)²(x-b) 형
        a, b = g.sample(range(-3, 5), 2); c = mul(mul([1, -a], [1, -a]), [1, -b]); n = g.choice([x for x in range(-3, 8) if x not in (a, b)]); v = ev(c, n)
        if abs(v) > 300: raise Reject
        return dict(v=0, q=f'최고차항의 계수가 $1$인 삼차함수 $f(x)$가 다음 조건을 만족시킬 때, $f({n})$의 값은?', box=[f'(가) $f({a})=0$이고, 방정식 $f(x)=0$의 서로 다른 실근의 개수는 2이다.', f'(나) 함수 $|f(x)|$는 $x={b}$에서만 미분가능하지 않다.'], val=v, lo=-300, wrong=[((n - a) * (n - b)**2, f'중근의 위치를 반대로 두었다. $|f(x)|$가 뾰족해지는 곳은 한 번만 지나는 근이다.', '개형 오판'), ((n - a) * (n - b), '중근을 한 번만 곱했다.', '항 누락'), ((n - a)**3, '삼중근으로 보았다.', '조건 누락')], sol=f'$|f(x)|$는 $f$가 $x$축을 뚫고 지나는 점에서만 뾰족해진다. (나)에서 $x={b}$는 한 번 지나는 근이고 $x={a}$는 접하는 근이므로 $f(x)=({P([1, -a])})^2({P([1, -b])})$이다. $f({n})={v}$이다.', key='$|f(x)|$가 미분가능하지 않은 점은 $f$의 부호가 바뀌는 근이다.', app='접하는 근과 뚫고 지나는 근을 그림으로 구별한다.')
    if f == 1:
        # f 극대 p, 극소 q, f(p)-f(q)=? , 최고차 k
        p, q = sorted(g.sample(range(-3, 5), 2)); k = g.choice([1, 2]); 
        if (3 * k * (p + q)) % 2: raise Reject
        K = nz(g, -6, 9); c = [k, -3 * k * (p + q) // 2, 3 * k * p * q, K]; D = ev(c, p) - ev(c, q); n = g.choice([x for x in range(-3, 7) if x not in (p, q)]); s0 = g.choice([x for x in (0, 1) if x != n]); v = ev(c, n)
        if abs(v) > 400: raise Reject
        return dict(v=1, lv=4, q=f'최고차항의 계수가 양수인 삼차함수 $f(x)$가 다음 조건을 만족시킬 때, $f({n})$의 값은?', box=[f'(가) 함수 $f(x)$는 $x={p}$에서 극대, $x={q}$에서 극소이다.', f'(나) $f(x)$의 극댓값과 극솟값의 차는 ${D}$이다.', f'(다) $f({s0})={ev(c, s0)}$'], val=v, lo=-400, wrong=[(v - K, '적분상수를 정하지 않았다.', '적분상수 누락'), (ev([x / k if i < 3 else x for i, x in enumerate(map(Fr, c))], n) if k > 1 else v + D, '최고차항의 계수를 1로 두었거나 극값의 차를 잘못 썼다.', '조건 누락'), (ev(dv(c), n), "$f'(%d)$의 값을 구했다." % n, '발문 오독')], sol=f"$f'(x)=3a(x{co(-p, '') })(x{co(-q, '')})$로 놓으면 극값의 차는 $\\frac{{a({q}-({p}))^3}}{{2}}={D}$이므로 $a={k}$이다. (다)로 상수항을 구하면 $f(x)={P(c)}$이고 $f({n})={v}$이다.", key="극점 두 개는 $f'(x)$의 인수 두 개이다.", app="$f'(x)$를 먼저 세우고 적분한다.")
    if f == 2:
        # 직선과 접하고 다른 점: f(x)-(mx+n)=(x-a)²(x-b)
        a, b = g.sample(range(-3, 5), 2); m, n = nz(g, -3, 4), nz(g, -5, 5); c = add(mul(mul([1, -a], [1, -a]), [1, -b]), [m, n]); k = g.choice([x for x in range(-3, 7) if x not in (a, b)]); v = ev(c, k); ya, yb = m * a + n, m * b + n
        if abs(v) > 300: raise Reject
        return dict(v=2, q=f'최고차항의 계수가 $1$인 삼차함수 $f(x)$에 대하여 곡선 $y=f(x)$ 위의 점 $({a}, {ya})$에서의 접선이 이 곡선과 점 $({b}, {yb})$에서 다시 만난다. $f({k})$의 값은?', val=v, lo=-300, wrong=[(v - m * k - n, '접선의 식을 더하지 않았다.', '항 누락'), ((k - a) * (k - b)**2 + m * k + n, '접점과 교점을 바꿔 놓았다.', '접점 오해'), ((k - a) * (k - b) + m * k + n, '접하는 근을 한 번만 곱했다.', '항 누락')], sol=f'두 점을 지나는 접선은 $y={P([m, n])}$이다. $f(x)-({P([m, n])})=({P([1, -a])})^2({P([1, -b])})$이므로 $f({k})={v}$이다.', key='곡선과 접선의 차는 접점에서 중근을 갖는다.', app='(곡선)$-$(직선)을 인수분해된 꼴로 바로 쓴다.')
    # g(x)=∫ ... |f'| 개수: f(x)=x³-3a²x+b, |f(x)|=k ... 방정식 |f(x)|=k 서로 다른 실근 4개 정수 k
    a = g.choice([1, 2]); b = g.randint(1, 2 * a**3 - 1) if a > 1 else 1; M_, m = 2 * a**3 + b, -2 * a**3 + b; lo, hi = sorted([abs(m), abs(M_)])
    import numpy as np
    cnt = lambda k: len({round(x.real, 6) for s in (1, -1) for x in np.roots([1, 0, -3 * a * a, b - s * k]) if abs(x.imag) < 1e-6})
    tgt = g.choice([4]); ks = [k for k in range(1, 60) if cnt(k) == tgt]
    if len(ks) < 2: raise Reject
    return dict(v=3, q=f'함수 $f(x)=x^3-{3*a*a}x+{b}$에 대하여 방정식 $|f(x)|=k$가 서로 다른 네 실근을 갖도록 하는 모든 자연수 $k$의 값의 합은?', val=sum(ks), wrong=[(len(ks), '자연수 $k$의 개수를 답했다.', '발문 오독'), (sum(range(1, hi)), '네 실근이 아닌 경우까지 더했다.', '조건 누락'), (sum(ks) + hi, '경계의 값을 더했다.', '경계 처리'), (sum(ks) + lo, '경계의 값을 더했다.', '경계 처리')], sol=f'$f(x)$의 극댓값은 ${M_}$, 극솟값은 ${m}$이다. $y=|f(x)|$의 그래프는 극소 쪽이 접혀 올라가 높이 ${abs(m)}$, ${M_}$의 두 봉우리를 갖는다. 가로선 $y=k$와 네 번 만나는 자연수 $k$는 ' + ', '.join(f'${x}$' for x in ks) + f'이므로 합은 ${sum(ks)}$이다.', key='$|f(x)|$의 그래프는 $x$축 아래를 접어 올린 것이다.', app='봉우리와 골짜기의 높이를 모두 적고 가로선을 올려 본다.')


@tpl(G, A3, '부정적분과 정적분', 5, '정적분과 함수의 성질', sa=True, w=1.6)
def intinfer(g):
    f = g.choice([0, 1, 2])
    if f == 0:
        # 주기함수: f(x)=c on [-1,1] 식, f(x+2)=f(x), ∫_a^b
        k = g.randint(1, 3); c = [3 * k, 0, g.randint(0, 5)]; I = integ(c, -1, 1); n = g.randint(3, 9); a = g.choice([-1, 1, -3]); v = I * n
        half = g.choice([0, 1]); v = I * n + (I / 2 if half else 0); b = a + 2 * n + half
        return dict(v=0, lv=4, q=f'함수 $f(x)$는 $-1\\le x\\le1$에서 $f(x)={P(c)}$이고, 모든 실수 $x$에 대하여 $f(x+2)=f(x)$를 만족시킨다. $\\displaystyle\\int_{{{a}}}^{{{b}}}f(x)\\,dx$의 값은?', val=v, wrong=[(integ(c, a, b), '주기를 쓰지 않고 식을 전체 구간에 적용했다.', '조건 누락'), (I * (n + 1), '주기의 개수를 하나 더 세었다.', '경우 누락'), (I * (b - a), '주기가 1인 것처럼 계산했다.', '개념 혼동'), (I * n if half else I * (n - 1), '마지막 남은 구간을 빠뜨렸다.', '경우 누락')], sol=f'한 주기의 적분은 $\\displaystyle\\int_{{-1}}^1f(x)dx={I}$이다. 구간의 길이는 ${b-a}$이고 주기 2가 {n}번{" 들어가고 길이 1인 구간이 남는다. 그래프가 좌우 대칭이므로 남은 부분은 " + F(I/2) + "이다" if half else " 들어간다"}. 답은 ${F(v)}$이다.'.replace('이므로 남은 부분은 ', '이므로 남은 부분은 $').replace('이다. 답은', '$이다. 답은' if half else '이다. 답은', 1) if half else f'한 주기의 적분은 $\\displaystyle\\int_{{-1}}^1f(x)dx={I}$이다. 구간의 길이 ${b-a}$에 주기 2가 {n}번 들어가므로 답은 ${F(v)}$이다.', key='주기함수는 한 주기의 적분을 반복해 더한다.', app='구간의 길이를 주기로 나눈다.')
    if f == 1:
        # f(x) 이차, ∫_{-a}^{a}, f(-x)=f(x) & 조건
        a = g.randint(1, 3); A, B = g.randint(2, 20), g.randint(1, 15); v = 2 * A - 0
        # 우함수 f, ∫_0^a f = A, ∫_{-a}^{a}(x³+ m x + n) f = 2nA
        m, n = nz(g, -5, 5), nz(g, 1, 6); v = 2 * n * A
        return dict(v=1, lv=4, q=f'다항함수 $f(x)$가 모든 실수 $x$에 대하여 $f(-x)=f(x)$를 만족시키고 $\\displaystyle\\int_0^{{{a}}}f(x)\\,dx={A}$일 때, $\\displaystyle\\int_{{-{a}}}^{{{a}}}({P([1, 0, m, n])})f(x)\\,dx$의 값은?', val=v, wrong=[(n * A, '대칭인 두 구간을 한 번만 더했다.', '대칭 이용 실수'), (2 * (n + m + 1) * A, '홀수 차수 항의 적분이 0이 되는 것을 놓쳤다.', '대칭 이용 실수'), (2 * A, f'상수 ${n}$을 곱하지 않았다.', '항 누락'), (0, '전체가 0이 된다고 보았다.', '대칭 이용 실수')], sol=f'$f(x)$가 우함수이므로 $x^3f(x)$와 $xf(x)$는 원점에 대하여 대칭이고 적분하면 0이다. 남는 것은 ${n}\\displaystyle\\int_{{-{a}}}^{{{a}}}f(x)dx={n}\\times2\\times{A}={v}$이다.', key='우함수와 기함수의 곱은 기함수이다.', app='항마다 대칭성을 판정해 0이 되는 부분을 지운다.')
    # g(x)=∫_0^x f, f(x)=(x)(x-a)(…)? g가 극솟값 하나 등 → 단순화: f 이차 계수1, g(x)=∫_a^x f(t)dt 가 x=b에서 극솟값 0
    a, b = sorted(g.sample(range(-3, 6), 2)); 
    # f=3(x-b)(x-r), ∫_a^b f=0, a 에서 g(a)=0, 극소 at b 값 0 → g=(x-b)²(x-a) ; f=g'
    G_ = mul(mul([1, -b], [1, -b]), [1, -a]); fd = dv(G_); n = g.choice([x for x in range(-3, 7) if x != b]); v = ev(fd, n); r = Fr(2 * a + b, 3)
    if abs(v) > 200: raise Reject
    return dict(v=2, q=f'이차항의 계수가 $3$인 이차함수 $f(x)$에 대하여 함수 $g(x)=\\displaystyle\\int_{{{a}}}^{{x}}f(t)\\,dt$가 $x={b}$에서 극솟값 $0$을 갖는다. $f({n})$의 값은?', val=v, lo=-200, wrong=[(ev(G_, n), f'$g({n})$의 값을 구했다.', '발문 오독'), (3 * (n - a) * (n - b), f'$f({a})=0$이라고 보았다. $g({a})=0$이지 $f({a})=0$은 아니다.', '개념 혼동'), (3 * (n - b)**2, '중근을 갖는 이차함수로 보았다.', '조건 누락')], sol=f"$g({a})=0$이고, $x={b}$에서 극솟값이 0이므로 $g(x)=({P([1, -a])})({P([1, -b])})^2$이다. $f(x)=g'(x)={P(fd)}$이므로 $f({n})={v}$이다.", key='아래끝에서 $g=0$, 극솟값이 0이면 그 점에서 $x$축에 접한다.', app='$f$보다 $g$의 식을 먼저 세운다.')


@tpl(G, A2, '도함수의 활용', 5, '접선과 거리의 최소', sa=True)
def tangdist(g):
    # 곡선 y=x³+px+q 위 제1사분면? 대신 이차함수와 직선 사이 최소거리·넓이 최대
    a, b = sorted(g.sample(range(-3, 5), 2)); 
    if (a + b) % 2 or b - a < 2: raise Reject
    m = a + b; n = -a * b; f = g.choice([0, 1])
    # y=x², 직선 y=mx+n 교점 a,b; 곡선 위 점 P, 삼각형 PAB 넓이 최대 = (b-a)³/8
    v = Fr((b - a)**3, 8)
    if f == 0: return dict(v=0, lv=4, q=f'곡선 $y=x^2$과 직선 $y={P([m, n])}$이 만나는 두 점을 $\\mathrm{{A}}, \\mathrm{{B}}$라 하자. 점 $\\mathrm{{P}}$가 곡선 $y=x^2$ 위에서 점 $\\mathrm{{A}}$와 점 $\\mathrm{{B}}$ 사이를 움직일 때, 삼각형 $\\mathrm{{PAB}}$의 넓이의 최댓값은?', val=v, wrong=[(Fr((b - a)**3, 6), '곡선과 직선으로 둘러싸인 넓이를 구했다.', '개념 혼동'), (Fr((b - a)**3, 4), '넓이에 $\\frac12$을 곱하지 않았다.', '공식 혼동'), (Fr((b - a)**2, 4), '곡선과 직선 사이의 세로 길이만 구했다.', '계산 과정')], sol=f"두 교점의 $x$좌표는 ${a}, {b}$이다. 접선의 기울기가 직선의 기울기 ${m}$과 같을 때 가장 멀므로 $2x={m}$, $x={m//2}$이다. 이때 세로 길이는 ${F(Fr((b-a)**2, 4))}$이고 넓이는 $\\frac12\\times{F(Fr((b-a)**2, 4))}\\times{b-a}={F(v)}$이다.", key='곡선 위의 점과 직선 사이의 거리는 접선이 직선과 평행할 때 극값을 갖는다.', app='밑변을 고정하고 높이가 가장 큰 점을 찾는다.')
    # 직사각형 넓이 최대: y=c-x² 와 x축: 2t(c-t²) 최대 c=3k²: t=k, 4k³
    k = g.randint(1, 5); return dict(v=1, lv=4, q=f'곡선 $y={3*k*k}-x^2$과 $x$축으로 둘러싸인 부분에 한 변이 $x$축 위에 놓이도록 직사각형을 내접시킬 때, 이 직사각형의 넓이의 최댓값은?', val=4 * k**3, wrong=[(2 * k**3, '밑변의 길이를 $2t$가 아니라 $t$로 두었다.', '식 해석'), (k, '넓이가 최대가 되는 $t$의 값을 답했다.', '발문 오독'), (2 * k * k, '세로의 길이를 답했다.', '발문 오독'), (6 * k**3, '높이를 꼭짓점까지로 잘못 잡았다.', '식 해석')], sol=f'오른쪽 위 꼭짓점의 $x$좌표를 $t$라 하면 넓이는 $S(t)=2t({3*k*k}-t^2)$이다. $S\'(t)={6*k*k}-6t^2=0$에서 $t={k}$이고 최댓값은 ${4*k**3}$이다.', key='넓이를 한 변수의 함수로 나타내고 미분한다.', app='변수의 범위를 먼저 적는다.')
