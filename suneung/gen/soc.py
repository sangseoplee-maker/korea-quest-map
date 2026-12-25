"""통합사회 — 개념·사상가 자료(사례 → 개념 판정 → 진술 판정)와 통계 계산형"""
import math
from fractions import Fraction as Fr
from core import *
from soc_db import GROUPS

GEN = []
AREA = {1: '통합적 관점', 2: '인간, 사회, 환경과 행복', 3: '자연환경과 인간', 4: '문화와 다양성', 5: '생활공간과 사회', 6: '인권 보장과 헌법', 7: '사회 정의와 불평등', 8: '시장경제와 지속가능발전', 9: '세계화와 평화', 10: '미래와 지속가능한 삶'}
ACH = {i: f'[10통사{1 if i < 6 else 2}-{(i-1)%5+1:02d}]' for i in AREA}
SECS = {1: 50, 2: 70, 3: 95, 4: 120, 5: 150}
PT = {1: 1.5, 2: 1.5, 3: 2, 4: 2.5, 5: 2.5}


def fin(area, unit, name, tpl, fam, l, q, b, key, app, tip, pas='', fig='', sol=None):
    it = dict(tpl=tpl, fam=fam, area=AREA[area], unit=unit, ach=ACH[area], type=name, lv=l, pt=PT[l], sec=SECS[l], q=q, pas=pas, fig=fig, form='객관식',
              ch=b['ch'], ans=b['ans'], why=b['why'], trap=b['trap'], key=key, app=app, sol=sol or b.get('sol') or b['why'][b['ans']], tip=tip)
    if b.get('box'): it['box'] = b['box']
    return it


def group_gen(gid, D):
    for v in D['m'].values():
        if not v['k'].endswith('.'): v['k'] = J(v['k'], '을/를') + ' 뜻한다.'
    M = D['m']; names = list(M); com = D.get('com', []); who = D.get('who')

    def run(g):
        fmt = g.choices(['five', 'four', 'not', 'match', 'which'], [5, 5, 1, 1.2 if len(names) >= 3 else 0, 1.2 if len(names) >= 4 else 0])[0]
        labs = {'thinker': '갑을병', 'case': ['(가)', '(나)', '(다)'], 'AB': 'ABC'}[who or 'case']
        if fmt == 'match':
            ms = g.sample(names, 3); cs = [g.choice(M[m]['c']) for m in ms]; perms = [(0, 1, 2), (0, 2, 1), (1, 0, 2), (1, 2, 0), (2, 0, 1), (2, 1, 0)]; keep = [(0, 1, 2)] + g.sample(perms[1:], 4); g.shuffle(keep)
            pas = ''.join(f'<p>{labs[i]}{":" if who == "thinker" else ""} {c}</p>' for i, c in enumerate(cs)); ch, why, tr = [], [], []
            for p in sorted(keep):
                ch.append(' · '.join(ms[i] for i in p)); w = [i for i in range(3) if p[i] != i]
                why.append(' '.join(f'{labs[i]}: {ms[i]} — {M[ms[i]]["k"]}' for i in range(3)) if not w else f'{J(labs[w[0]], "은/는")} {ms[p[w[0]]]}이(가) 아니라 {ms[w[0]]}이다. {M[ms[w[0]]]["k"]}'.replace('이(가)', '이' if has_final(ms[p[w[0]]]) else '가')); tr.append('' if not w else '개념 짝짓기')
            o = list(range(5)); ans = [i for i in o if tr[i] == ''][0]; b = dict(ch=ch, ans=ans, why=why, trap=tr); l = max(1, D['lv'] - 1)
            return fin(D['area'], D['unit'], '개념 판별', f'c_{gid}_match', f'c_{gid}_match_{"/".join(sorted(ms))}', l, f'{labs[0]}~{labs[2]}에 해당하는 {D["noun"]}을(를) 순서대로 옳게 짝지은 것은?'.replace('을(를)', '을' if has_final(D['noun']) else '를'), b, ' '.join(f'{m}: {M[m]["k"]}' for m in ms), '확실한 하나를 먼저 정하고 그 자리가 다른 선택지를 지운다.', D['tip'], pas)
        if fmt == 'which':
            ms = g.sample(names, 5) if len(names) >= 5 and g.random() < .5 else g.sample(names, 4); m = ms[0]; c = g.choice(M[m]['c'])
            if len(ms) == 5:
                b = shuffle_choices(g, (m, M[m]['k']), [(x, f'{J(x, "은/는")} 다르다. {M[x]["k"]}', '개념 혼동') for x in ms[1:]]); q = ('다음 주장을 한 사상가로 가장 적절한 것은?' if who == 'thinker' else f'다음 자료에 나타난 {J(D["noun"], "으로/로")} 가장 적절한 것은?')
                return fin(D['area'], D['unit'], '개념 판별', f'c_{gid}_which', f'c_{gid}_which_{m}', max(1, D['lv'] - 1), q, b, f'{m}: {M[m]["k"]}', '자료에서 개념의 정의와 맞는 표현을 찾는다.', D['tip'], f'<p>{c}</p>')
            fmt = 'five'
        k = 2 if len(names) < 3 or g.random() < .75 else 3; ms = g.sample(names, k); cs = [g.choice(M[m]['c']) for m in ms]
        pas = ''.join(f'<p>{labs[i]}{":" if who == "thinker" else ""} {c}</p>' for i, c in enumerate(cs))
        sub = lambda i: J(labs[i], '은/는')
        T_, F_ = [], []
        for i, m in enumerate(ms):
            for j, a in enumerate(M[m]['a']):
                T_.append((f'{sub(i)} {a}.', f'{J(labs[i], "은/는")} {J(m, "이다/이다")}. {J(m, "은/는")} {a}.'.replace(m + '이다', m + ('이다' if has_final(m) else '이다')), (m, j)))
                for i2, m2 in enumerate(ms):
                    if m2 != m: F_.append((f'{sub(i2)} {a}.', f'“{a}”는 {m}에 대한 설명이다. {J(labs[i2], "은/는")} {m2}이다. {M[m2]["k"]}', (m, j, m2)))
        for m in names:
            if m not in ms:
                for j, a in enumerate(M[m]['a'][:3]): i2 = g.randrange(k); F_.append((f'{sub(i2)} {a}.', f'“{a}”는 {m}에 대한 설명이다. {J(labs[i2], "은/는")} {ms[i2]}이다. {M[ms[i2]]["k"]}', (m, j, ms[i2])))
        all_ = {2: '와 '.join(labs[:2]) if who == 'AB' else f'{J(labs[0], "과/와")} {labs[1]}', 3: f'{labs[0]}~{labs[2]}'}[k]
        if who != 'thinker' and k == 2: all_ = f'{labs[0]}와 {labs[1]}'
        for j, (t, f, w) in enumerate(com):
            T_.append((f'{J(all_, "은/는")} 모두 {t}.', w, ('com', j))); F_.append((f'{J(all_, "은/는")} 모두 {f}.', w, ('com', j, 'f')))
        def uniq(xs, n, ban=()):
            g.shuffle(xs); out, used = [], set(ban)
            for x in xs:
                kk = x[2][:2]
                if kk in used: continue
                used.add(kk); out.append(x)
                if len(out) == n: return out, used
            raise Reject
        body = {'thinker': f'{"갑, 을" if k == 2 else "갑~병"}의 입장에 대한 설명으로', 'case': f'{labs[0]}{", " if k == 2 else "~"}{labs[k-1]}에 대한 설명으로', 'AB': f'{labs[0]}{", " if k == 2 else "~"}{labs[k-1]}에 대한 설명으로'}[who or 'case']
        if D['intro'].endswith('.') and who != 'thinker': body = '이에 대한 설명으로'
        intro = D['intro'] if k == 2 else D['intro'].replace('(가), (나)', '(가)~(다)').replace('갑과 을', '갑~병')
        kk_ = ' / '.join(f'{labs[i]} {m}: {M[m]["k"]}' for i, m in enumerate(ms)); l = max(1, min(5, D['lv'] + (k == 3) + g.choice([0, 0, 0, 1, -1])))
        if fmt == 'five':
            t, u = uniq(T_, 1); f, _ = uniq(F_, 4, u); b = shuffle_choices(g, (t[0][0], t[0][1]), [(x[0], x[1], D.get('trap', '개념 혼동')) for x in f]); ks = t[0][2]; q = f'{intro} {body} 옳은 것은?'
        elif fmt == 'not':
            f, u = uniq(F_, 1); t, _ = uniq(T_, 4, u); b = shuffle_choices(g, (f[0][0], f[0][1]), [(x[0], '옳은 설명이다. ' + x[1], '발문 오독') for x in t]); ks = f[0][2]; q = f'{intro} {body} 옳지 않은 것은?'
        else:
            t, u = uniq(T_, 2); f, _ = uniq(F_, 2, u); b = bogi4(g, [(x[0], 1, x[1], '') for x in t] + [(x[0], 0, x[1], D.get('trap', '개념 혼동')) for x in f]); ks = tuple(sorted(str(x[2]) for x in t)); q = f'{intro} {body} 옳은 것만을 〈보기〉에서 고른 것은?'
        return fin(D['area'], D['unit'], D.get('type', '자료 분석'), f'c_{gid}_{fmt}', f'c_{gid}_{fmt}_{"/".join(sorted(ms))}_{ks}', l, q, b, kk_, D['app'], D['tip'], pas)
    run.__name__ = 'c_' + gid
    return run


for gid, D in GROUPS.items():
    GEN.append((group_gen(gid, D), D.get('w', 1.0), D['area']))


# ── 영역 융합: 한 주제를 서로 다른 두 영역의 개념으로 본다 ──
MIX = [('이주와 다문화 사회', 'move', 'multi'), ('세계화와 문화의 만남', 'globalissue', 'contact'), ('문화 이해와 세계화', 'attitude', 'globalissue'), ('무역과 다국적 기업', 'trade', 'multicorp'), ('환경 문제와 시장', 'fail', 'treaty'), ('에너지와 기후 대응', 'resource', 'treaty'),
       ('지속가능한 경제', 'role', 'sustain'), ('정보 사회와 인권', 'tele', 'newright'), ('복지와 기본권', 'welfaresys', 'basic'), ('불평등과 기본권', 'gap', 'basic'), ('자본주의와 인권의 발전', 'capital', 'righthist'), ('인구 변화와 복지', 'popstage', 'welfaresys'), ('도시화와 인구 이동', 'citychange', 'move'),
       ('행복과 인권', 'happycond', 'newright'), ('국제 사회와 환경 협약', 'actor', 'treaty'), ('분배 기준과 복지', 'criteria', 'sustain'), ('자연재해와 안전할 권리', 'disaster', 'newright'), ('금융과 시장 참여자의 책임', 'asset', 'sustain')]


def mix_gen(title, ga, gb, area):
    D = (GROUPS[ga], GROUPS[gb])

    def run(g):
        ms = [g.choice(list(d['m'])) for d in D]; cs = [g.choice(d['m'][m]['c']) for d, m in zip(D, ms)]; L = ['(가)', '(나)']; T_, F_ = [], []
        for i, (d, m) in enumerate(zip(D, ms)):
            M = d['m']; me = f'{J(L[i], "은/는")} {J(m, "과/와")} 관련된다. {M[m]["k"]}'
            for j, a in enumerate(M[m]['a']): T_.append((i, f'{J(L[i], "은/는")} {a}.', f'{J(L[i], "은/는")} {J(m, "과/와")} 관련된다. {J(m, "은/는")} {a}.', (i, j)))
            for n in M:
                if n != m:
                    for j, a in enumerate(M[n]['a']): F_.append((i, f'{J(L[i], "은/는")} {a}.', f'“{a}”는 {n}에 대한 설명이다. {me}', (i, n, j)))
        g.shuffle(T_); g.shuffle(F_); t = [next(x for x in T_ if x[0] == i) for i in (0, 1)]; f = [next(x for x in F_ if x[0] == i) for i in (0, 1)]
        b = bogi4(g, [(x[1], 1, x[2], '') for x in t] + [(x[1], 0, x[2], '개념 혼동') for x in f]); l = max(2, min(5, round((D[0]['lv'] + D[1]['lv']) / 2) + g.choice([0, 1, 1])))
        it = fin(area, D[0]['unit'] if D[0]['area'] == area else D[1]['unit'], '영역 융합', f'c_mix_{ga}_{gb}', f'c_mix_{ga}_{gb}_{"/".join(ms)}_{t[0][3]}{t[1][3]}', l, f'다음은 ‘{title}’라는 주제로 모은 자료이다. (가), (나)에 대한 설명으로 옳은 것만을 〈보기〉에서 고른 것은?'.replace('’라는', '’이라는' if has_final(title) else '’라는'), b,
                 ' / '.join(f'{L[i]} {ms[i]}: {D[i]["m"][ms[i]]["k"]}' for i in (0, 1)), '두 자료가 각각 어느 단원의 개념인지 먼저 적고, 〈보기〉를 (가)와 (나)로 나누어 판단한다.', '융합 문항은 새로운 내용이 아니라 배운 개념 두 개를 이어 묻는다.', ''.join(f'<p>{L[i]} {c}</p>' for i, c in enumerate(cs)))
        it['cross'] = f'{AREA[D[0]["area"]]} + {AREA[D[1]["area"]]}'
        return it
    run.__name__ = f'c_mix_{ga}_{gb}'
    return run


for n, (title, ga, gb) in enumerate(MIX):
    a, b = GROUPS[ga], GROUPS[gb]; assert a['area'] != b['area'], (ga, gb)
    for r in (a, b): GEN.append((mix_gen(title, ga, gb, r['area']), .16, r['area']))


# ── 계산·통계형 ──
def S(t, f, why, trap='자료 해석'): return (t, f, why, trap)


# 이 함정이 붙은 진술은 값을 계산하거나 기준에 맞추어 봐야 풀린다(나머지는 표를 읽거나 개념만 알면 된다).
CALC = set('계산 과정/비율·수 혼동/기준 적용/분자·분모 뒤바꿈/비율·금액 혼동/절대·비교 우위 혼동/분모 오류/비용 비교/단리·복리 혼동/항 누락/1인당·전체 혼동/배수·증가율 혼동/양·비율 혼동/포기한 가치 누락/교역 조건 범위/단위 환산/비율의 단순 평균/비율·차이 혼동/여집합 누락/세액·세율 혼동/차·배 혼동/순편익 계산/기준 금액 오류/증가율·증가량 혼동/줄어든 양·남은 양 혼동/사적·사회적 비용 혼동/분모 변화/명목·실질 혼동'.split('/'))


def hard(shown, right, sts):
    """보이는 진술 가운데 계산이 필요한 것의 비율이 그 틀의 평균보다 높으면 한 단계 어렵게, 낮거나 답을 표에서 바로 읽을 수 있으면 쉽게 본다."""
    f = lambda xs: sum(x.trap in CALC for x in xs) / len(xs); a, m = f(shown), f(sts)
    return (a > m + .12) - (a < m - .12) - (not any(x.trap in CALC for x in right) and a < .7)


def sg(area, unit, name, lv, w=1.0, tip='표의 제목과 단위를 먼저 읽는다.'):
    def deco(fn):
        def run(g):
            r = fn(g); l = r.get('lv', lv); sts = pool(r['st']); calc = any(s.trap in CALC for s in sts)
            if g.random() < .45 and len(sts) >= 4:
                four = g.sample(sts, 4); b = bogi4(g, [(s.t, 1, s.why, '') if i < 2 else (s.f, 0, s.why, s.trap) for i, s in enumerate(four)]); l += hard(four, four[:2], sts) if calc else g.choice([0, 0, 0, 1, -1]); k = '+'.join(sorted(s.k for s in four[:2])); q = r['q'] + ' 옳은 것만을 〈보기〉에서 고른 것은?'
            elif len(sts) >= 5:
                b = tf5(g, sts); k = b['key']; five = [x for x in sts if x.t in b['ch'] or x.f in b['ch']]; l += hard(five, [x for x in five if x.k == k], sts) if calc else g.choice([0, 0, 0, 1, -1]); q = r['q'] + ' 옳은 것은?'
            else: raise Reject
            return fin(area, unit, name, 's_' + fn.__name__, f's_{fn.__name__}_{r.get("v", 0)}_{k}', max(1, min(5, l)), q, b, r['key'], r['app'], tip, r.get('pas', ''), r.get('fig', ''))
        run.__name__ = fn.__name__; GEN.append((run, w, area)); return run
    return deco


@sg(2, '행복의 조건', '통계 해석', 3)
def happy(g):
    c = 'ABCD'; gdp = g.sample(range(8, 95), 4); hp = [round(g.uniform(4.2, 7.8), 1) for _ in c]; fr = [round(g.uniform(2, 9.6), 1) for _ in c]; so = [g.randint(55, 97) for _ in c]
    if len(set(hp)) < 4 or len(set(fr)) < 4 or len(set(so)) < 4: raise Reject
    G = max(range(4), key=lambda i: gdp[i]); H = max(range(4), key=lambda i: hp[i]); L = min(range(4), key=lambda i: gdp[i]); i, j = g.sample(range(4), 2)
    if hp[i] < hp[j]: i, j = j, i
    s1 = sorted(range(4), key=lambda k: gdp[k]) == sorted(range(4), key=lambda k: hp[k]); k = max(range(4), key=lambda i: so[i])
    return dict(fig=table(['국가', '1인당 국내 총생산(천 달러)', '삶의 만족도(10점)', '민주주의 지수(10점)', '도움받을 사람이 있다는 응답(%)'], [[c[x], gdp[x], hp[x], fr[x], so[x]] for x in range(4)]), q='표는 A~D국의 삶에 관한 지표를 나타낸 모의 자료이다. 이에 대한 분석으로', st=[
        S(f'삶의 만족도가 가장 높은 나라는 {c[H]}국이다.', f'삶의 만족도가 가장 높은 나라는 {c[(H+1)%4]}국이다.', f'{c[H]}국이 {hp[H]}점으로 가장 높다.', '자료 해석'), S(f'1인당 국내 총생산은 {c[G]}국이 {c[L]}국보다 {gdp[G]-gdp[L]}천 달러 많다.', f'1인당 국내 총생산은 {c[G]}국이 {c[L]}국의 {gdp[G]-gdp[L]}배이다.', f'${gdp[G]}-{gdp[L]}={gdp[G]-gdp[L]}$이다. 차와 배를 구별한다.', '차·배 혼동'), S(f'네 나라에서는 1인당 국내 총생산이 많을수록 삶의 만족도도 {"높다" if s1 else "반드시 높은 것은 아니다"}.', f'네 나라에서는 1인당 국내 총생산이 많을수록 삶의 만족도{"가 낮다" if s1 else "도 언제나 높다"}.', '두 지표의 순위를 나란히 적어 비교한다.', '성급한 일반화'),
        S(f'{c[i]}국은 {c[j]}국보다 삶의 만족도가 높다.', f'{c[j]}국은 {c[i]}국보다 삶의 만족도가 높다.', f'{hp[i]}점과 {hp[j]}점이다.', '자료 해석'), S(f'도움받을 사람이 있다는 응답의 비율이 가장 높은 나라는 {c[k]}국이다.', f'도움받을 사람이 있다는 응답자의 수가 가장 많은 나라는 {c[k]}국이다.', '표에는 비율만 있으므로 인구를 모르면 응답자의 수는 알 수 없다.', '비율·수 혼동'), S('행복에는 경제적 안정뿐 아니라 민주주의와 사회적 관계도 영향을 줄 수 있다.', '이 자료로 민주주의가 행복의 유일한 원인임을 증명할 수 있다.', '여러 지표를 함께 살핀 자료이며, 하나의 원인으로 단정할 수 없다.', '상관·인과 혼동')],
        key='차이와 배수, 비율과 수를 구별한다.', app='지표별로 1위와 4위를 표시한다.')


@sg(3, '기후와 생활 양식', '그래프 해석', 3, 2.0, '가장 추운 달과 가장 더운 달의 기온, 비가 몰리는 계절을 순서대로 본다.')
def climate(g):
    K = {'열대 우림 기후': dict(t=lambda m: 26.5 + .8 * math.cos((m - 4) / 6 * math.pi), r=lambda m: 220 + 40 * math.sin(m), a='일 년 내내 기온이 높고 비가 많이 온다', h='습기와 해충을 피해 바닥을 땅에서 띄운 집을 짓는다', p='천연고무, 카카오 등을 플랜테이션으로 재배한다'), '사막 기후': dict(t=lambda m: 23 + 9 * -math.cos((m - 1) / 6 * math.pi), r=lambda m: 4 + 3 * math.cos(m), a='연 강수량이 250 mm보다 적다', h='창이 작고 벽이 두꺼운 흙집을 짓는다', p='오아시스 부근에서 대추야자와 밀을 재배한다'), '지중해성 기후': dict(t=lambda m: 16 + 8 * -math.cos((m - 1) / 6 * math.pi), r=lambda m: 55 + 50 * math.cos((m - 1) / 6 * math.pi), a='여름이 덥고 건조하다', h='강한 햇볕을 막으려고 벽을 하얗게 칠한다', p='올리브와 포도를 많이 재배한다'), '냉대 기후': dict(t=lambda m: 4 + 17 * -math.cos((m - 1) / 6 * math.pi), r=lambda m: 45 + 25 * -math.cos((m - 1) / 6 * math.pi), a='겨울이 길고 추우며 연교차가 크다', h='주변의 통나무로 집을 짓는다', p='침엽수림에서 임업이 발달하였다'), '툰드라 기후': dict(t=lambda m: -10 + 15 * -math.cos((m - 1) / 6 * math.pi), r=lambda m: 18 + 10 * -math.cos((m - 1) / 6 * math.pi), a='가장 더운 달의 평균 기온이 10℃보다 낮다', h='언 땅이 녹아 집이 기우는 것을 막으려고 기둥을 깊이 박는다', p='순록을 기르거나 물고기와 짐승을 잡아 생활한다'), '온대 계절풍 기후': dict(t=lambda m: 13 + 13 * -math.cos((m - 1) / 6 * math.pi), r=lambda m: 110 + 95 * -math.cos((m - 1) / 6 * math.pi), a='여름에 비가 집중된다', h='더위와 추위에 모두 대비한 집을 짓는다', p='여름의 고온 다습한 기후를 이용해 벼농사를 짓는다')}
    ns = g.sample(list(K), 2); D = {}
    for l, n in zip('AB', ns): o = g.uniform(-1, 1); s = g.uniform(.85, 1.15); D[l] = ([round(K[n]['t'](m) + o, 1) for m in range(1, 13)], [max(0, round(K[n]['r'](m) * s)) for m in range(1, 13)])
    def cg(l, x0):
        T_, R = D[l]; b = [line(x0 + 26, 118, x0 + 130, 118), line(x0 + 26, 14, x0 + 26, 118), line(x0 + 130, 14, x0 + 130, 118)]
        for i, r in enumerate(R): h = min(100, r / 3); b.append(f'<rect class="b1" x="{x0+28+i*8.5:.1f}" y="{118-h:.1f}" width="6.5" height="{h:.1f}"/>')
        b.append(path([(x0 + 31 + i * 8.5, 85 - t * 1.6) for i, t in enumerate(T_)], 'c2'))
        for v in (0, 20, 40): b.append(txt(x0 + 22, 88 - v * 1.6, v, 'end'))
        for v in (0, 150, 300): b.append(txt(x0 + 133, 121 - v / 3, v, 'start'))
        b += [txt(x0 + 78, 136, '1월 ~ 12월'), txt(x0 + 78, 10, f'{l}  (℃ / mm)')]; return ''.join(b)
    tot = {l: sum(D[l][1]) for l in 'AB'}; rg = {l: round(max(D[l][0]) - min(D[l][0]), 1) for l in 'AB'}; w = 'A' if tot['A'] > tot['B'] else 'B'; dr = 'B' if w == 'A' else 'A'; br = 'A' if rg['A'] > rg['B'] else 'B'; sr = 'B' if br == 'A' else 'A'; nm = dict(zip('AB', ns))
    if abs(rg['A'] - rg['B']) < 3 or abs(tot['A'] - tot['B']) < 100: raise Reject
    o1 = nm['B']; other = [n for n in K if n not in ns]
    return dict(v='-'.join(sorted(ns)), fig=svg(310, 142, cg('A', 0) + cg('B', 152), '두 지역의 월평균 기온(선)과 월 강수량(막대)'), q='그림은 북반구에 있는 두 지역 A, B의 월평균 기온(선)과 월 강수량(막대)을 나타낸 것이다. 이에 대한 설명으로', st=[
        S(f'A의 전통 가옥은 {K[nm["A"]]["h"].replace("짓는다", "짓는 것이").replace("칠한다", "칠하는 것이").replace("박는다", "박는 것이")} 특징이다.', f'A의 전통 가옥은 {K[nm["B"]]["h"].replace("짓는다", "짓는 것이").replace("칠한다", "칠하는 것이").replace("박는다", "박는 것이")} 특징이다.', f'A는 {nm["A"]}이다. {K[nm["A"]]["a"]}.', '기후 판별'), S(f'B에서는 {K[nm["B"]]["p"]}.', f'B에서는 {K[nm["A"]]["p"]}.', f'B는 {nm["B"]}이다. {K[nm["B"]]["a"]}.', '기후 판별'), S(f'연 강수량은 {w}가 {dr}보다 많다.', f'연 강수량은 {dr}가 {w}보다 많다.', f'열두 달의 막대를 더하면 {w}가 훨씬 많다.', '자료 해석'), S(f'기온의 연교차는 {br}가 {sr}보다 크다.', f'기온의 연교차는 {sr}가 {br}보다 크다.', f'가장 더운 달과 가장 추운 달의 차는 {br}가 약 {rg[br]}℃, {sr}가 약 {rg[sr]}℃이다.', '연평균·연교차 혼동'),
        S(f'A는 {nm["A"]}가 나타난다.', f'A는 {other[0]}가 나타난다.', f'A에서는 {K[nm["A"]]["a"]}.', '기후 판별'), S(f'B는 {K[nm["B"]]["a"]}.', f'B는 {K[nm["A"]]["a"]}.', f'B는 {nm["B"]}이다.', '기후 판별')],
        key='기온의 높낮이와 연교차, 비가 몰리는 계절로 기후를 정한다.', app='꺾은선의 가장 높은 달과 낮은 달을 읽고, 막대가 길어지는 계절을 확인한다.')


@sg(5, '산업화와 도시화', '통계 해석', 3, 1.4)
def urban(g):
    ys = [1970, 1990, 2010, 2020]; P = [g.randint(30, 60) * 10, 0, 0, 0]; U = [g.randint(20, 45), 0, 0, 0]
    for i in range(1, 4): P[i] = P[i - 1] + g.randint(2, 14) * 10; U[i] = min(94, U[i - 1] + g.randint(6, 24))
    u = [round(P[i] * U[i] / 100) for i in range(4)]; r = [P[i] - u[i] for i in range(4)]; k = max(range(1, 4), key=lambda i: U[i] - U[i - 1]); ds = [U[i] - U[i - 1] for i in range(1, 4)]
    if sorted(ds)[-1] == sorted(ds)[-2]: raise Reject
    up = r[3] > r[0]
    if abs(r[3] - r[0]) < 8: raise Reject
    return dict(fig=table(['연도', *ys], [['총인구(만 명)', *P], ['도시화율(%)', *U]]), q='표는 갑국의 총인구와 도시화율(총인구 중 도시에 사는 인구의 비율)을 나타낸 모의 자료이다. 이에 대한 분석으로', st=[
        S(f'도시화율은 {ys[k-1]}년에서 {ys[k]}년 사이에 가장 많이 높아졌다.', f'도시화율은 {ys[(k%3)]}년에서 {ys[(k%3)+1]}년 사이에 가장 많이 높아졌다.', f'오른 폭은 차례로 {ds[0]}, {ds[1]}, {ds[2]}%포인트이다.', '계산 과정'), S(f'{ys[3]}년의 도시 인구는 약 {u[3]}만 명이다.', f'{ys[3]}년의 도시 인구는 약 {r[3] if r[3] != u[3] else r[3]+20}만 명이다.', f'${P[3]}\\times{U[3]/100:g}\\approx{u[3]}$이다.', '계산 과정'), S(f'촌락 인구는 {ys[3]}년이 {ys[0]}년보다 {"많다" if up else "적다"}.', f'촌락 인구는 {ys[3]}년이 {ys[0]}년보다 {"적다" if up else "많다"}.', f'촌락 인구는 총인구에서 도시 인구를 뺀 약 {r[0]}만 명과 {r[3]}만 명이다. 비율만 보고 판단하면 안 된다.', '비율·수 혼동'), S('도시 인구는 조사한 연도마다 늘어났다.', '도시 인구의 비율이 높아졌으므로 총인구는 줄어들었다.', f'도시 인구는 약 {u[0]}, {u[1]}, {u[2]}, {u[3]}만 명이다.', '비율·수 혼동'),
        S(f'{ys[0]}년에는 도시보다 촌락에 사는 사람이 많았다.', f'{ys[0]}년에는 촌락보다 도시에 사는 사람이 많았다.', f'{ys[0]}년의 도시화율은 {U[0]}%로 절반보다 낮다.', '자료 해석'), S('도시화가 진행되면 녹지가 줄고 인공 열이 늘어 열섬 현상이 나타날 수 있다.', '도시화가 진행되면 빗물이 땅에 스며드는 양이 늘어난다.', '포장된 땅이 늘면 빗물이 스며들지 못하고 열이 갇힌다.', '인과 방향')],
        key='비율이 늘어도 수가 늘었는지는 총인구를 곱해 확인한다.', app='도시 인구와 촌락 인구를 표 아래에 한 줄씩 계산해 둔다.')


@sg(5, '산업화와 도시화', '통계 해석', 3)
def industry(g):
    a = [g.randint(45, 70), g.randint(18, 35), g.randint(3, 10)]; m = [g.randint(10, 22), g.randint(26, 36), g.randint(18, 27)]; s = [100 - a[i] - m[i] for i in range(3)]; N = [g.randint(8, 12) * 100, g.randint(13, 18) * 100, g.randint(20, 27) * 100]; ys = [1965, 1990, 2020]; num = lambda x, i: N[i] * x[i] // 100
    pk = max(range(3), key=lambda i: s[i] - 0); 
    if s[1] <= s[0] or s[2] <= s[1]: raise Reject
    d2 = num(m, 2) - num(m, 1)
    if abs(d2) < 15: raise Reject
    return dict(fig=table(['산업', *ys], [['1차 산업(%)', *a], ['2차 산업(%)', *m], ['3차 산업(%)', *s], ['전체 취업자(만 명)', *N]]), q='표는 을국의 산업별 취업자 비율과 전체 취업자 수를 나타낸 모의 자료이다. 이에 대한 분석으로', st=[
        S('3차 산업 취업자의 비율은 계속 높아졌다.', '2차 산업 취업자의 비율은 계속 높아졌다.', f'3차는 {s[0]}→{s[1]}→{s[2]}%, 2차는 {m[0]}→{m[1]}→{m[2]}%이다.', '자료 해석'), S(f'2차 산업 취업자 수는 {ys[2]}년이 {ys[1]}년보다 {"많다" if d2 > 0 else "적다"}.', f'2차 산업 취업자 수는 {ys[2]}년이 {ys[1]}년보다 {"적다" if d2 > 0 else "많다"}.', f'약 {num(m,1)}만 명과 {num(m,2)}만 명이다. 비율이 아니라 전체 취업자를 곱해 비교한다.', '비율·수 혼동'), S(f'{ys[0]}년에는 1차 산업 취업자가 가장 많았다.', f'{ys[0]}년에는 3차 산업 취업자가 가장 많았다.' if s[0] < a[0] else f'{ys[0]}년에는 2차 산업 취업자가 가장 많았다.', f'1차 {a[0]}%, 2차 {m[0]}%, 3차 {s[0]}%이다.', '자료 해석'), S('이런 변화가 나타나면 직업이 다양해지고 직업의 전문성이 커진다.', '이런 변화가 나타나면 직업의 종류가 줄어든다.', '산업화로 분업이 진행되면 직업이 나뉘고 전문화된다.', '인과 방향'),
        S(f'{ys[2]}년의 1차 산업 취업자는 약 {num(a,2)}만 명이다.', f'{ys[2]}년의 1차 산업 취업자는 약 {num(a,2)*2}만 명이다.', f'${N[2]}\\times{a[2]/100:g}={N[2]*a[2]/100:g}$이다.', '계산 과정'), S('산업 구조가 1차 산업 중심에서 벗어났다.', '산업 구조가 1차 산업 중심으로 바뀌었다.', '1차 산업의 비율이 크게 줄었다.', '자료 해석')],
        key='비율에 전체 취업자 수를 곱해야 취업자 수를 비교할 수 있다.', app='〈보기〉가 비율을 묻는지 수를 묻는지 표시한다.')


@sg(6, '인권 보장과 청소년 노동', '사례 분석', 3, 1.6, '나이, 하루 시간, 쉬는 시간, 임금을 법의 기준과 하나씩 맞춘다.')
def labor(g):
    age = g.choice([15, 16, 17]); mw = 10030; w = g.choice([mw, mw + 500, mw - 500, mw - 1000, mw + 1000]); st = g.choice([9, 10, 13, 14]); wk = g.choice([4, 5, 6, 7]); br = g.choice([0, 30, 60]); days = g.choice([2, 3, 5]); par = g.choice([True, False]); doc = g.choice([True, False]); need = 30 if wk < 8 else 60
    return dict(fig=table(['항목', '내용'], [['근로자', f'갑(만 {age}세)'], ['근로 시간', f'{st}시부터, 휴게 시간을 빼고 하루 {wk}시간'], ['휴게 시간', f'{br}분' if br else '별도로 정하지 않음'], ['근무일', f'주 {days}일'], ['시간당 임금', f'{w:,}원 (그해 최저 임금 {mw:,}원)'], ['보호자 동의서', '받음' if par else '받지 않음'], ['계약서', '작성하여 한 부씩 가짐' if doc else '말로만 약속함']]), v=f'{w>=mw}{wk>7}{br>=need}', q='표는 청소년 갑이 음식점과 맺은 근로 계약의 내용이다. 우리나라 법에 비추어 볼 때 이에 대한 설명으로', st=[
        S(f'갑의 시간당 임금은 법에 {"어긋나지 않는다" if w >= mw else "어긋난다"}.', f'갑의 시간당 임금은 법에 {"어긋난다" if w >= mw else "어긋나지 않는다"}.', f'청소년에게도 최저 임금이 똑같이 적용된다. {w:,}원은 {mw:,}원보다 {"적지 않다" if w >= mw else "적다"}.', '적용 대상 오해'), S(f'휴게 시간은 법에서 정한 기준을 {"지켰다" if br >= need else "지키지 않았다"}.', f'휴게 시간은 법에서 정한 기준을 {"지키지 않았다" if br >= need else "지켰다"}.', '4시간 일하면 30분 이상, 8시간 일하면 1시간 이상 쉬는 시간을 주어야 한다.', '기준 적용'), S(f'갑의 보호자 동의서와 관련한 절차는 법에 {"맞다" if par else "맞지 않는다"}.', f'갑의 보호자 동의서와 관련한 절차는 법에 {"맞지 않는다" if par else "맞다"}.', '18세 미만을 고용하려면 보호자(친권자 또는 후견인)의 동의서를 갖추어 두어야 한다.', '기준 적용'), S(f'근로 계약서와 관련한 절차는 법에 {"맞다" if doc else "맞지 않는다"}.', f'근로 계약서와 관련한 절차는 법에 {"맞지 않는다" if doc else "맞다"}.', '임금과 시간 등을 적은 계약서를 써서 근로자에게도 한 부를 주어야 한다.', '기준 적용'),
        S('갑은 자신의 임금을 직접 청구할 수 있다.', '갑의 임금은 보호자만 대신 청구할 수 있다.', '미성년자도 독자적으로 임금을 청구할 수 있다.', '권리 주체 오해'), S('갑은 일하다 다치면 산업 재해 보상을 받을 수 있다.', '갑은 청소년이므로 산업 재해 보상을 받을 수 없다.', '나이와 관계없이 근로자이면 보호를 받는다.', '적용 대상 오해'), S('갑은 청소년에게 해로운 업종에서는 일할 수 없다.', '보호자가 동의하면 갑은 모든 업종에서 일할 수 있다.', '법은 청소년에게 위험하거나 해로운 일자리를 제한한다.', '예외 확대')],
        key='청소년도 최저 임금과 휴게 시간을 보장받고, 보호자 동의서와 계약서가 필요하다.', app='항목마다 법의 기준 숫자를 옆에 적고 ○, ×로 판정한다.')


@sg(7, '불평등의 양상', '통계 해석', 4, 1.6, '지니 계수는 0에 가까울수록, 5분위 배율은 1에 가까울수록 평등하다.')
def gini(g):
    c = ['갑국', '을국', '병국']; m = [g.randint(32, 58) / 100 for _ in c]; d = [round(x - g.randint(1, 18) / 100, 2) for x in m]; q5 = [g.randint(36, 56) for _ in c]; q1 = [g.choice([4, 5, 6, 7, 8]) for _ in c]
    red = [round(m[i] - d[i], 2) for i in range(3)]
    if len(set(m)) < 3 or len(set(d)) < 3 or len(set(red)) < 3: raise Reject
    b = max(range(3), key=lambda i: m[i]); r = max(range(3), key=lambda i: red[i]); e = min(range(3), key=lambda i: d[i]); ot = lambda i: (i + 1) % 3; k = g.randrange(3); rat = [q5[i] / q1[i] for i in range(3)]; t = max(range(3), key=lambda i: rat[i])
    if sorted(rat)[-1] - sorted(rat)[-2] < .5: raise Reject
    return dict(fig=table(['국가', '세금·복지 전 지니 계수', '세금·복지 후 지니 계수', '하위 20%의 소득 비율(%)', '상위 20%의 소득 비율(%)'], [[c[i], f'{m[i]:.2f}', f'{d[i]:.2f}', q1[i], q5[i]] for i in range(3)], '소득 비율은 세금·복지 전 기준'), q='표는 세 나라의 소득 분배 지표를 나타낸 모의 자료이다. 이에 대한 분석으로', st=[
        S(f'세금과 복지로 지니 계수가 가장 많이 낮아진 나라는 {c[r]}이다.', f'세금과 복지로 지니 계수가 가장 많이 낮아진 나라는 {c[ot(r)]}이다.', '낮아진 폭은 ' + ', '.join(f'{c[i]} {red[i]:.2f}' for i in range(3)) + '이다.', '계산 과정'), S(f'세금과 복지를 거친 뒤 소득이 가장 고르게 나누어진 나라는 {c[e]}이다.', f'세금과 복지를 거친 뒤 소득이 가장 고르게 나누어진 나라는 {c[ot(e)]}이다.', '지니 계수가 작을수록 소득이 고르게 나누어진 것이다.', '지표 방향 오해'), S(f'{c[k]}의 소득 5분위 배율은 약 {rat[k]:.1f}이다.', f'{c[k]}의 소득 5분위 배율은 약 {q1[k]/q5[k]:.1f}이다.', f'상위 20%의 비율을 하위 20%의 비율로 나눈 값으로 ${q5[k]}\\div{q1[k]}\\approx{rat[k]:.1f}$이다.', '분자·분모 뒤바꿈'), S(f'소득 5분위 배율이 가장 큰 나라는 {c[t]}이다.', f'소득 5분위 배율이 가장 큰 나라는 {c[ot(t)]}이다.', ', '.join(f'{c[i]} {rat[i]:.1f}' for i in range(3)) + '이다.', '계산 과정'),
        S('세 나라 모두 세금과 복지가 소득 격차를 줄이는 역할을 하였다.', '세 나라 모두 세금과 복지가 소득 격차를 더 벌려 놓았다.', '세 나라 모두 지니 계수가 작아졌다.', '지표 방향 오해'), S('이 자료만으로 어느 나라 국민의 평균 소득이 가장 높은지는 알 수 없다.', f'이 자료로 보아 국민의 평균 소득은 {c[e]}이 가장 높다.', '지니 계수와 비율은 나누어진 정도를 나타낼 뿐 소득의 크기를 나타내지 않는다.', '비율·크기 혼동')],
        key='지니 계수는 분배의 고른 정도이지 소득의 크기가 아니다.', app='낮아진 폭과 배율을 표 옆에 계산해 적는다.')


@sg(7, '사회 복지 제도', '통계 해석', 4)
def welfare(g):
    a = [g.randint(10, 24) for _ in range(3)]; b = [g.randint(60, 95) for _ in range(3)]; N = [g.randint(5, 40) * 100 for _ in range(3)]; r = ['A 지역', 'B 지역', 'C 지역']; n1 = [N[i] * a[i] // 100 for i in range(3)]; x = max(range(3), key=lambda i: a[i]); y = max(range(3), key=lambda i: n1[i]); o = lambda i: (i + 1) % 3
    if len(set(n1)) < 3 or len(set(a)) < 3: raise Reject
    k = g.randrange(3); lo = max(0, a[k] + b[k] - 100)
    return dict(lv=5 if lo else 4, fig=table(['지역', '65세 이상 인구(천 명)', '㉠ 수급 비율(%)', '㉡ 수급 비율(%)'], [[r[i], f'{N[i]:,}', a[i], b[i]] for i in range(3)]), pas='<p>㉠은 생활이 어려운 노인에게 국가가 생계비를 지원하는 제도이고, ㉡은 젊을 때 낸 보험료를 바탕으로 노후에 매달 돈을 받는 제도이다. 표는 65세 이상 인구 가운데 각 제도의 돈을 받는 사람의 비율을 나타낸 모의 자료이다.</p>', q='자료에 대한 분석으로', st=[
        S('㉠은 공공 부조에 해당한다.', '㉠은 사회 보험에 해당한다.', '㉠은 국가가 세금으로 어려운 사람을 돕는 공공 부조이다.', '제도 혼동'), S('㉡은 가입자가 비용을 함께 부담하는 제도이다.', '㉡은 전액 세금으로 운영되는 제도이다.', '㉡은 사회 보험인 국민연금이다.', '제도 혼동'), S(f'㉠의 수급자 수가 가장 많은 곳은 {r[y]}이다.', f'㉠의 수급자 수가 가장 많은 곳은 {r[x] if x != y else r[o(y)]}이다.', f'인구에 비율을 곱하면 {n1[0]}, {n1[1]}, {n1[2]}천 명이다.', '비율·수 혼동'), S(f'{r[k]}에서 두 제도의 돈을 모두 받는 사람은 65세 이상 인구의 {lo}% 이상이다.' if lo else f'{r[k]}에서 두 제도의 돈을 모두 받는 사람이 있는지는 자료만으로 알 수 없다.', f'{r[k]}에서 두 제도 가운데 하나라도 받는 사람은 65세 이상 인구의 {a[k]+b[k]}%이다.', f'두 비율의 합은 {a[k]+b[k]}%이다. ' + (f'100%를 넘는 {lo}%는 반드시 겹친다.' if lo else '겹치는 사람이 있을 수 있으므로 단순히 더할 수 없다.'), '중복 고려 누락'),
        S('㉠은 ㉡보다 소득을 다시 나누는 효과가 크다.', '㉡은 ㉠보다 소득을 다시 나누는 효과가 크다.', '공공 부조는 세금으로 어려운 사람만 돕기 때문에 재분배 효과가 크다.', '제도 혼동'), S('㉡은 ㉠보다 미래의 위험에 미리 대비하는 성격이 강하다.', '㉠은 ㉡보다 미래의 위험에 미리 대비하는 성격이 강하다.', '사회 보험은 사전 예방, 공공 부조는 사후 지원의 성격을 띤다.', '제도 혼동')],
        key='공공 부조는 세금으로 사후 지원, 사회 보험은 보험료로 사전 대비한다.', app='제도의 이름을 정한 뒤 비율에 인구를 곱한다.')


@sg(8, '합리적 선택', '계산형 분석', 3, 1.5, '기회비용은 실제로 쓴 돈과 포기한 것의 가치를 더한다.')
def cost(g):
    n, m, a, t = g.choice([('영화 관람', '아르바이트', '축구 관람', '토요일 오후'), ('뮤지컬 관람', '과외 지도', '전시회 관람', '일요일 오후'), ('놀이공원 방문', '편의점 근무', '공연 관람', '휴일 하루')]); p = g.randint(3, 12) * 5; w = g.randint(4, 16) * 5; v = p + w + g.choice([-15, -10, -5, 5, 10, 15]); used = g.choice([5, 10, 15]); net = v - p - w; u = lambda x: f'{x*1000:,}원'
    return dict(v=int(net > 0), pas=f'<p>갑은 {t}에 {J(n, "과/와")} {m} 가운데 하나만 할 수 있다. {n}에는 {u(p)}이 들고, 갑이 느끼는 만족을 돈으로 나타내면 {u(v)}이다. {J(m, "을/를")} 하면 {u(w)}을 벌 수 있다. 갑은 지난주에 이미 {n} 후기 책을 {u(used)}에 샀고, 이 돈은 돌려받을 수 없다. (단, 다른 선택지와 비용은 없다.)</p>', q='갑의 선택에 대한 분석으로', st=[
        S(f'{n}의 명시적 비용은 {u(p)}이다.', f'{n}의 명시적 비용은 {u(p+used)}이다.', '선택할 때 실제로 내는 돈이다. 이미 쓴 책값은 넣지 않는다.', '매몰 비용'), S(f'{n}의 암묵적 비용은 {u(w)}이다.', f'{n}의 암묵적 비용은 0원이다.', f'{J(m, "을/를")} 포기해서 얻지 못한 돈이다.', '포기한 가치 누락'), S(f'{n}의 기회비용은 {u(p+w)}이다.', f'{n}의 기회비용은 {u(p)}이다.', f'${p*1000}+{w*1000}={(p+w)*1000}$원이다.', '포기한 가치 누락'), S(f'갑이 {J(n, "을/를")} 고르는 것은 {"합리적이다" if net > 0 else "합리적이지 않다"}.', f'갑이 {J(n, "을/를")} 고르는 것은 {"합리적이지 않다" if net > 0 else "합리적이다"}.', f'만족에서 기회비용을 뺀 순편익은 {net*1000:,}원이다.', '순편익 계산'),
        S('책값은 이 선택에서 고려하지 않아야 한다.', '책값이 아까우므로 이 선택의 비용에 넣어야 한다.', '이미 써서 돌려받을 수 없는 비용은 매몰 비용이다.', '매몰 비용')],
        key='기회비용 = 명시적 비용 + 암묵적 비용. 매몰 비용은 뺀다.', app='낸 돈, 포기한 돈, 이미 쓴 돈을 세 칸으로 나누어 적는다.')


@sg(8, '국제 분업과 무역', '계산형 분석', 4, 1.6, '비교 우위는 상대방보다 기회비용이 작은 쪽이다.')
def compadv(g):
    a, b, c, d = (g.randint(1, 9) for _ in range(4)); x, y = g.choice([('쌀', '옷'), ('밀', '자동차'), ('포도주', '직물'), ('커피', '휴대 전화'), ('오렌지', '신발')])
    if a * d == b * c or (a < c) != (b < d) and g.random() < .8 or a == c or b == d: raise Reject
    ax, bx = Fr(a, b), Fr(c, d); X, Y = ('갑국', '을국') if ax < bx else ('을국', '갑국'); f = lambda r: str(r.numerator) if r.denominator == 1 else f'$\\frac{{{r.numerator}}}{{{r.denominator}}}$'; absx = '갑국' if a < c else '을국'; absy = '갑국' if b < d else '을국'; lo, hi = min(ax, bx), max(ax, bx); mid = (lo + hi) / 2; ot = lambda z: '을국' if z == '갑국' else '갑국'
    return dict(fig=table(['국가', f'{x} 1단위', f'{y} 1단위'], [['갑국', f'{a}명', f'{b}명'], ['을국', f'{c}명', f'{d}명']], '1단위를 만드는 데 필요한 노동자 수'), pas='<p>갑국과 을국은 노동만으로 두 재화를 만들고, 노동의 질은 같다. 교역 비용은 없으며 두 나라는 비교 우위가 있는 재화만 만들어 교환한다.</p>', q='자료에 대한 분석으로', st=[
        S(f'{J(x, "은/는")} {X}에 비교 우위가 있다.', f'{J(x, "은/는")} {Y}에 비교 우위가 있다.', f'{x} 1단위의 기회비용은 갑국이 {y} {f(ax)}단위, 을국이 {y} {f(bx)}단위이다.', '절대·비교 우위 혼동'), S(f'{J(y, "은/는")} {Y}에 비교 우위가 있다.', f'{J(y, "은/는")} {X}에 비교 우위가 있다.', f'{y} 1단위의 기회비용은 갑국이 {x} {f(1/ax)}단위, 을국이 {x} {f(1/bx)}단위이다.', '절대·비교 우위 혼동'), S(f'{x} 생산에 절대 우위가 있는 나라는 {absx}이다.', f'{x} 생산에 절대 우위가 있는 나라는 {ot(absx)}이다.', '필요한 노동자 수가 적은 쪽이 절대 우위를 가진다.', '우위 방향 오해'), S(f'갑국에서 {x} 1단위를 만드는 기회비용은 {y} {f(ax)}단위이다.', f'갑국에서 {x} 1단위를 만드는 기회비용은 {y} {f(1/ax) if ax != 1 else 2}단위이다.', f'노동자 {a}명이면 {J(y, "을/를")} ${a}\\div{b}$단위 만들 수 있다.', '분자·분모 뒤바꿈'),
        S(f'{x} 1단위를 {y} {f(mid)}단위와 바꾸면 두 나라 모두 이익을 얻는다.', f'{x} 1단위를 {y} {f(hi+1)}단위와 바꾸면 두 나라 모두 이익을 얻는다.', f'두 나라의 기회비용 {f(lo)}과 {f(hi)} 사이의 비율로 바꾸어야 모두 이익이다.', '교역 조건 범위'), S('두 재화 모두에 절대 우위를 가진 나라도 교역으로 이익을 얻을 수 있다.', '두 재화 모두에 절대 우위를 가진 나라는 교역으로 이익을 얻을 수 없다.', '교역의 이익은 비교 우위에서 나온다.', '절대·비교 우위 혼동')],
        key='기회비용이 작은 재화에 비교 우위가 있다.', app='한 재화의 기회비용을 두 나라에 대해 나란히 구하고 작은 쪽에 동그라미를 친다.')


@sg(8, '시장 가격의 결정', '계산형 분석', 3, 1.4)
def market(g):
    p0 = g.randint(3, 9) * 100; stp = g.choice([100, 200, 50]); ps = [p0 + stp * i for i in range(5)]; k = g.randint(1, 3); e = g.randint(5, 12) * 10; sd, ss = g.choice([5, 10]), g.choice([5, 10]); D = [e + (k - i) * sd for i in range(5)]; S_ = [e - (k - i) * ss for i in range(5)]; sh = sd + ss
    if min(S_) <= 0: raise Reject
    i = g.choice([x for x in range(5) if x != k]); gap = abs(D[i] - S_[i]); n = k + 1 if k < 4 else k - 1
    return dict(fig=table(['가격(원)', *ps], [['수요량(개)', *D], ['공급량(개)', *S_]]), q='표는 수요 법칙과 공급 법칙이 성립하는 어느 상품 시장의 가격에 따른 수요량과 공급량을 나타낸 것이다. 이에 대한 분석으로', st=[
        S(f'균형 가격은 {ps[k]}원이다.', f'균형 가격은 {ps[k-1]}원이다.', f'수요량과 공급량이 {e}개로 같아지는 가격이다.', '균형 조건'), S(f'가격이 {ps[i]}원이면 {gap}개의 초과 {"수요" if D[i] > S_[i] else "공급"}가 생긴다.'.replace('공급가', '공급이'), f'가격이 {ps[i]}원이면 {gap}개의 초과 {"공급" if D[i] > S_[i] else "수요"}가 생긴다.'.replace('공급가', '공급이'), f'수요량 {D[i]}개와 공급량 {S_[i]}개를 비교한다.', '초과 수요·공급 혼동'), S(f'모든 가격에서 수요량이 {sh}개씩 늘면 균형 가격은 {ps[k+1]}원이 된다.', f'모든 가격에서 수요량이 {sh}개씩 늘면 균형 가격은 {ps[k-1]}원이 된다.', f'{ps[k+1]}원에서 수요량 {D[k+1]+sh}개와 공급량 {S_[k+1]}개가 같아진다.', '이동 방향'), S(f'균형 거래량은 {e}개이다.', f'균형 거래량은 {D[k-1]}개이다.', '균형 가격에서 거래되는 양이다.', '균형 조건'),
        S(f'정부가 가격을 {ps[k-1]}원보다 높게 받지 못하게 하면 물건이 부족해진다.', f'정부가 가격을 {ps[k-1]}원보다 높게 받지 못하게 하면 물건이 남는다.', f'{ps[k-1]}원에서는 수요량 {D[k-1]}개가 공급량 {S_[k-1]}개보다 많다.', '초과 수요·공급 혼동'), S('초과 공급이 생기면 가격은 내려가는 방향으로 움직인다.', '초과 공급이 생기면 가격은 올라가는 방향으로 움직인다.', '팔리지 않은 물건이 남으면 파는 사람끼리 경쟁한다.', '이동 방향')],
        key='수요량과 공급량이 같은 곳이 균형이다.', app='각 가격에서 수요량−공급량을 표 아래에 적는다.')


@sg(8, '국제 거래와 환율', '계산형 분석', 4)
def fx(g):
    r0 = g.randint(22, 28) * 50; dr = g.choice([-200, -150, -100, 100, 150, 200]); r1 = r0 + dr; p = g.randint(2, 20) * 10; up = dr > 0; w = g.randint(3, 9) * 1_000_000
    return dict(v=int(up), pas=f'<p>올해 초 1달러에 {r0:,}원이던 환율이 지금은 {r1:,}원이다. (단, 다른 조건은 변하지 않는다.)</p>', q='이런 변화에 대한 설명으로', st=[
        S(f'원화의 가치는 달러화에 견주어 {"내려갔다" if up else "올라갔다"}.', f'원화의 가치는 달러화에 견주어 {"올라갔다" if up else "내려갔다"}.', f'1달러를 사는 데 필요한 원화가 {"늘었다" if up else "줄었다"}.', '환율·가치 방향'), S(f'{p}달러짜리 물건을 사는 데 드는 원화는 {abs(dr)*p:,}원 {"늘었다" if up else "줄었다"}.', f'{p}달러짜리 물건을 사는 데 드는 원화는 {abs(dr)*p:,}원 {"줄었다" if up else "늘었다"}.', f'${p}\\times{abs(dr)}={p*abs(dr)}$원이다.', '계산 과정'), S(f'미국으로 여행 가는 한국인의 부담은 {"커졌다" if up else "작아졌다"}.', f'미국으로 여행 가는 한국인의 부담은 {"작아졌다" if up else "커졌다"}.', '같은 달러를 쓰는 데 드는 원화가 달라졌다.', '입장 혼동'), S(f'한국 기업이 수출하는 물건의 달러 표시 가격은 {"내려가" if up else "올라가"} 수출에 {"유리" if up else "불리"}해진다.', f'한국 기업이 수출하는 물건의 달러 표시 가격은 {"올라가" if up else "내려가"} 수출에 {"불리" if up else "유리"}해진다.', '원화 가격이 같을 때 달러로 바꾼 값은 환율이 오르면 작아진다.', '환율·가치 방향'),
        S(f'달러화로 빚을 진 한국 기업의 갚을 부담은 {"커졌다" if up else "작아졌다"}.', f'달러화로 빚을 진 한국 기업의 갚을 부담은 {"작아졌다" if up else "커졌다"}.', '빚을 갚을 달러를 사는 데 드는 원화가 달라졌다.', '입장 혼동'), S(f'한국으로 유학 온 미국인이 달러를 바꾸어 얻는 원화는 {"늘었다" if up else "줄었다"}.', f'한국으로 유학 온 미국인이 달러를 바꾸어 얻는 원화는 {"줄었다" if up else "늘었다"}.', f'100달러는 {100*r0:,}원에서 {100*r1:,}원이 되었다.', '입장 혼동')],
        key='환율이 오르면 원화 가치는 내려가고 수출은 유리, 수입과 해외여행은 불리해진다.', app='100달러를 바꾸는 상황으로 옮겨 생각한다.')


@sg(8, '금융 자산 관리', '통계 해석', 3)
def portfolio(g):
    N = ['갑', '을']; def_ = [0, 0]
    A = []
    for _ in N:
        x, y = g.randint(1, 7) * 10, g.randint(1, 7) * 10
        if x + y > 90: raise Reject
        A.append([x, y, 100 - x - y])
    if A[0] == A[1] or A[0][0] == A[1][0] or A[0][1] == A[1][1]: raise Reject
    W = [g.randint(2, 9) * 1000 for _ in N]; r = g.choice([2, 3, 4]); dep = [W[i] * A[i][0] // 100 for i in (0, 1)]; st = [W[i] * A[i][1] // 100 for i in (0, 1)]; sf = 0 if A[0][0] > A[1][0] else 1
    if st[0] == st[1]: raise Reject
    ms = 0 if st[0] > st[1] else 1; k = g.randrange(2)
    return dict(fig=table(['사람', '정기 예금(%)', '주식(%)', '국채(%)', '총투자액(만 원)'], [[N[i], *A[i], f'{W[i]:,}'] for i in (0, 1)]), q='표는 갑과 을이 가진 금융 자산의 구성을 나타낸 것이다. 이에 대한 분석으로', st=[
        S(f'주식에 투자한 금액은 {N[ms]}이 {N[1-ms]}보다 많다.', f'주식에 투자한 금액은 {N[1-ms]}이 {N[ms]}보다 많다.', f'갑 {st[0]:,}만 원, 을 {st[1]:,}만 원이다.', '비율·금액 혼동'), S(f'원금이 보장되는 예금의 비율은 {N[sf]}이 {N[1-sf]}보다 높다.', f'원금이 보장되는 예금의 비율은 {N[1-sf]}이 {N[sf]}보다 높다.', f'{A[0][0]}%와 {A[1][0]}%이다.', '자료 해석'), S('세 자산 가운데 배당을 받을 수 있는 것은 주식이다.', '세 자산 가운데 배당을 받을 수 있는 것은 국채이다.', '주식은 배당과 시세 차익, 국채는 이자와 시세 차익을 기대할 수 있다.', '자산 특징 혼동'), S(f'정기 예금의 이자율이 연 {r}%라면 {N[k]}의 1년 이자는 {dep[k]*r/100:g}만 원이다. (세금 제외)', f'정기 예금의 이자율이 연 {r}%라면 {N[k]}의 1년 이자는 {W[k]*r/100:g}만 원이다. (세금 제외)', f'예금액 {dep[k]:,}만 원에 {r}%를 곱한다.', '기준 금액 오류'),
        S('일반적으로 수익성이 높은 자산일수록 안전성은 낮다.', '일반적으로 수익성이 높은 자산일수록 안전성도 높다.', '수익이 클 가능성만큼 손해를 볼 가능성도 크다.', '성급한 일반화'), S('여러 자산에 나누어 투자하면 위험을 줄일 수 있다.', '한 가지 자산에 모두 투자하면 위험을 줄일 수 있다.', '분산 투자의 원칙이다.', '인과 방향')],
        key='수익성, 안전성, 유동성을 기준으로 비교한다.', app='비율에 총투자액을 곱한 금액을 따로 적는다.')


@sg(9, '세계화의 양상', '통계 해석', 3)
def migrant(g):
    R = ['아시아', '유럽', '북아메리카', '아프리카', '라틴 아메리카']; o = [g.randint(20, 90) for _ in R]; i = [g.randint(20, 90) for _ in R]; net = [i[k] - o[k] for k in range(5)]
    if min(abs(x) for x in net) < 3 or len(set(net)) < 5: raise Reject
    M_ = max(range(5), key=lambda k: net[k]); m = min(range(5), key=lambda k: net[k]); a, b = g.sample(range(5), 2); pos = sum(x > 0 for x in net)
    return dict(fig=table(['지역', '나간 사람', '들어온 사람'], [[R[k], o[k], i[k]] for k in range(5)], '(단위: 십만 명)'), q='표는 어느 해 지역별 국제 이주를 나타낸 모의 자료이다. 이에 대한 분석으로', st=[
        S(f'들어온 사람에서 나간 사람을 뺀 값이 가장 큰 지역은 {R[M_]}이다.', f'들어온 사람에서 나간 사람을 뺀 값이 가장 큰 지역은 {R[(M_+1)%5]}이다.', f'{R[M_]}는 ${i[M_]}-{o[M_]}={net[M_]}$이다.'.replace('유럽는', '유럽은'), '계산 과정'), S(f'들어온 사람이 나간 사람보다 많은 지역은 {pos}곳이다.', f'들어온 사람이 나간 사람보다 많은 지역은 {pos+1 if pos < 5 else 4}곳이다.', '지역마다 두 값을 비교해 센다.', '자료 해석'), S(f'{R[m]}에서는 나간 사람이 들어온 사람보다 많다.' if net[m] < 0 else f'{R[m]}에서는 들어온 사람이 나간 사람보다 많다.', f'{R[m]}에서는 들어온 사람이 나간 사람보다 많다.' if net[m] < 0 else f'{R[m]}에서는 나간 사람이 들어온 사람보다 많다.', f'나간 사람 {o[m]}, 들어온 사람 {i[m]}이다.', '유입·유출 뒤바꿈'), S('일자리를 찾아 임금이 높은 지역으로 옮기는 것은 경제적 이주이다.', '전쟁을 피해 다른 나라로 옮기는 것은 경제적 이주이다.', '전쟁이나 박해를 피한 이주는 정치적 이주이다.', '개념 혼동'),
        S('이주민이 들어오면 노동력 부족을 덜 수 있지만 문화적 갈등이 생길 수도 있다.', '이주민이 들어오면 문화적 갈등은 생기지 않는다.', '이주는 유입 지역에 긍정적 영향과 부정적 영향을 함께 준다.', '성급한 일반화'), S('이 자료만으로 이주한 까닭을 알 수는 없다.', f'이 자료로 보아 {R[a]}의 이주는 모두 전쟁 때문이다.', '표에는 사람 수만 있다.', '자료 범위 초과')],
        key='순이동 = 들어온 사람 − 나간 사람', app='지역마다 순이동을 한 줄로 계산한다.')


@sg(10, '인구 문제와 대응', '통계 해석', 3, 2.0, '부양비는 15~64세 인구로 나눈다. 전체 인구로 나누지 않는다.')
def population(g):
    c = ['갑국', '을국']; A = []
    for _ in c:
        w = g.randint(10, 14) * 5; o = g.randint(3, 30); y = 100 - w - o
        if not 8 <= y <= 42: raise Reject
        A.append((y, w, o))
    (y1, w1, o1), (y2, w2, o2) = A; dep = [round((a[0] + a[2]) / a[1] * 100) for a in A]; od = [round(a[2] / a[1] * 100) for a in A]; ai = [round(a[2] / a[0] * 100) for a in A]
    if o1 == o2 or dep[0] == dep[1] or abs(o1 - o2) < 3 or y1 == y2: raise Reject
    st = lambda o: '초고령 사회' if o >= 20 else '고령 사회' if o >= 14 else '고령화 사회' if o >= 7 else '고령화 사회에 이르지 않은 상태'; old = 0 if o1 > o2 else 1; k = g.randrange(2); hd = 0 if dep[0] > dep[1] else 1; wr = g.choice([x for x in ('초고령 사회', '고령 사회', '고령화 사회') if x != st(A[k][2])]); P = [g.randint(10, 90) * 100 for _ in c]
    pol = '출산과 양육을 돕고 노인 일자리를 늘리는 정책' if A[k][2] >= 14 else '일자리와 식량, 학교 시설을 늘리는 정책'; pol2 = '일자리와 식량, 학교 시설을 늘리는 정책' if A[k][2] >= 14 else '인구가 줄어드는 것을 막기 위해 출산을 장려하는 정책'
    return dict(v=f'{st(o1)[:3]}{st(o2)[:3]}', fig=table(['국가', '0~14세(%)', '15~64세(%)', '65세 이상(%)', '총인구(만 명)'], [[c[i], *A[i], f'{P[i]:,}'] for i in (0, 1)]), q='표는 갑국과 을국의 연령별 인구 비율을 나타낸 모의 자료이다. 이에 대한 분석으로', st=[
        S(f'{J(c[k], "은/는")} {st(A[k][2])}에 해당한다.' if A[k][2] >= 7 else f'{J(c[k], "은/는")} 고령화 사회에 이르지 않았다.', f'{J(c[k], "은/는")} {wr}에 해당한다.', '65세 이상의 비율이 7% 이상이면 고령화 사회, 14% 이상이면 고령 사회, 20% 이상이면 초고령 사회이다.', '기준 적용'), S(f'총부양비는 {c[hd]}이 {c[1-hd]}보다 높다.', f'총부양비는 {c[1-hd]}이 {c[hd]}보다 높다.', f'총부양비는 갑국 약 {dep[0]}, 을국 약 {dep[1]}이다. 15~64세 비율이 낮을수록 높다.', '분모 오류'), S(f'{c[k]}의 노년 부양비는 약 {od[k]}이다.', f'{c[k]}의 노년 부양비는 약 {A[k][2] if A[k][2] != od[k] else A[k][2]+4}이다.', f'65세 이상을 15~64세로 나누어 ${A[k][2]}\\div{A[k][1]}\\times100\\approx{od[k]}$이다.', '분모 오류'), S(f'유소년층 인구에 대한 노년층 인구의 비는 {c[0] if ai[0] > ai[1] else c[1]}이 더 크다.', f'유소년층 인구에 대한 노년층 인구의 비는 {c[1] if ai[0] > ai[1] else c[0]}이 더 크다.', f'갑국 약 {ai[0]}, 을국 약 {ai[1]}이다(유소년 100명당).', '분모 오류'),
        S(f'{c[k]}에 더 필요한 대책으로 {J(pol, "을/를")} 들 수 있다.', f'{c[k]}에 가장 시급한 대책으로 {J(pol2, "을/를")} 들 수 있다.', f'{c[k]}은 0~14세가 {A[k][0]}%, 65세 이상이 {A[k][2]}%이다.', '대책 연결'), S(f'{c[k]}의 65세 이상 인구는 {P[k]*A[k][2]//100:,}만 명이다.', f'{c[k]}의 65세 이상 인구는 {P[k]*A[k][0]//100:,}만 명이다.', f'${P[k]}\\times{A[k][2]/100:g}={P[k]*A[k][2]/100:g}$이다.', '자료 해석')] if ai[0] != ai[1] and A[k][0] != A[k][2] and (A[k][2] >= 14 or A[k][0] >= 28) else (_ for _ in ()).throw(Reject()),
        key='총부양비 = (유소년 + 노년) ÷ 15~64세 × 100', app='15~64세를 분모로 적어 놓고 부양비를 계산한다.')


@sg(10, '자원과 에너지', '통계 해석', 3, 1.4, '비율이 줄어도 총량이 늘면 소비량은 늘 수 있다.')
def energy(g):
    E = ['석유', '석탄', '천연가스', '원자력', '신·재생']; y = [1990, 2020]; a = [38, 27, 22, 6, 7]; b = [31, 27, 25, 4, 13]
    a = [x + g.randint(-3, 3) for x in a]; b = [x + g.randint(-3, 3) for x in b]; a[4] = 100 - sum(a[:4]); b[4] = 100 - sum(b[:4]); T0 = g.randint(75, 90); T1 = g.randint(125, 145)
    if min(a[4], b[4]) < 3 or b[4] <= a[4]: raise Reject
    q = lambda i: (T0 * a[i] / 100, T1 * b[i] / 100); fo = (sum(a[:3]), sum(b[:3])); k = g.randrange(5); d = q(k)[1] - q(k)[0]; mx = max(range(5), key=lambda i: b[i])
    if abs(d) < 1 or sorted(b)[-1] == sorted(b)[-2] or fo[0] == fo[1]: raise Reject
    return dict(fig=table(['에너지', *y], [[E[i] + '(%)', a[i], b[i]] for i in range(5)] + [['총소비량(억 TOE)', T0, T1]]), q='표는 세계 1차 에너지의 소비 구조 변화를 나타낸 모의 자료이다. 이에 대한 분석으로', st=[
        S(f'{E[k]}의 소비량은 {y[1]}년이 {y[0]}년보다 {"많다" if d > 0 else "적다"}.', f'{E[k]}의 소비량은 {y[1]}년이 {y[0]}년보다 {"적다" if d > 0 else "많다"}.', f'약 {q(k)[0]:.1f}억 TOE와 {q(k)[1]:.1f}억 TOE이다.', '비율·수 혼동'), S(f'화석 연료의 비율은 {abs(fo[1]-fo[0])}%포인트 {"높아졌다" if fo[1] > fo[0] else "낮아졌다"}.', f'화석 연료의 비율은 {abs(fo[1]-fo[0])}%포인트 {"낮아졌다" if fo[1] > fo[0] else "높아졌다"}.', f'석유, 석탄, 천연가스를 더하면 {fo[0]}%에서 {fo[1]}%가 되었다.', '항 누락'), S(f'{y[1]}년에 비율이 가장 높은 에너지는 {E[mx]}이다.', f'{y[1]}년에 비율이 가장 높은 에너지는 {E[(mx+1)%5]}이다.', f'{E[mx]}의 비율은 {b[mx]}%이다.', '자료 해석'), S('두 해 모두 화석 연료가 전체 소비의 절반을 넘는다.', f'{y[1]}년에는 화석 연료의 비율이 절반보다 낮다.', f'{fo[0]}%와 {fo[1]}%이다.', '자료 해석'),
        S('신·재생 에너지는 자연 조건의 영향을 받지만 고갈될 염려가 적다.', '신·재생 에너지는 화석 연료보다 온실가스를 많이 내보낸다.', '햇빛, 바람, 물 등을 이용하므로 온실가스 배출이 적다.', '특징 혼동'), S(f'세계의 총에너지 소비량은 {T1-T0}억 TOE 늘었다.', f'세계의 총에너지 소비량은 {round((T1/T0-1)*100)}억 TOE 늘었다.', f'${T1}-{T0}={T1-T0}$이다. 증가율과 증가량을 구별한다.', '증가율·증가량 혼동')],
        key='소비량 = 비율 × 총소비량', app='비율 문장인지 소비량 문장인지 먼저 구분한다.')
