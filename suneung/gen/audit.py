"""만든 2만 문항을 다시 훑는 자동 검사. 보고서: suneung/REPORT.md"""
import json, os, re, sys, statistics as st
from collections import Counter, defaultdict
import bench
from core import check, Bank, CIRC, fixjosa

HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', 'build')
strip = lambda s: re.sub(r'<svg.*?</svg>', ' ', s, flags=re.S)
OK_I = set('나이 아이 사이 차이 높이 넓이 길이 깊이 놀이 먹이 종이 오이 추이 회이 거이 고이 무이 어이 우이 의이'.split())
RULES = [  # (이름, 정규식, 괜찮은 말)
    ('받침+를/와', re.compile(r'([가-힣]+?)(를|와)(?=[ ,.])'), 1, set('')),
    ('받침 없음+을', re.compile(r'([가-힣]+?)(을)(?=[ ,.])'), 0, set('마 가 노 고 개 겨 여 나 지 그')),
    ('받침 없음+은', re.compile(r'([가-힣]+?)(은)(?=[ ,.])'), 0, set('나 지 이 보 부 자 다 기 고 가 비 파 모 그')),
    ('받침 없음+과', re.compile(r'([가-힣]+?)(과)(?=[ ,.])'), 0, set('효 교 사 치 내 외 초 투 여 통 부 다 제 도 이 성 경 결 안')),
    ('받침 없음+으로', re.compile(r'([가-힣]+?)(으로)(?=[ ,.])'), 0, set('')),
    ('받침+로', re.compile(r'([가-힣]+?)(로)(?=[ ,.])'), 2, set('새 서 바 함 종 경 통 진 항 선 활 회 별 날 홀 실 참 도 대 억 용 원 신 간 연 전 난 균 행 산 폐 인 언 판 혈 광 근 공')),
]


def fin(c): return (ord(c) - 0xAC00) % 28


def josa(texts):
    bad = Counter(); ex = {}
    for t in texts:
        for name, rx, mode, ok in RULES:
            for m in rx.finditer(t):
                w = m[1]; f = fin(w[-1])
                wrong = f != 0 if mode == 1 else f == 0 if mode == 0 else (f not in (0, 8))
                if wrong and w[-1] not in ok and w not in ok: k = (name, w[-3:] + m[2]); bad[k] += 1; ex.setdefault(k, t[max(0, m.start() - 14):m.end() + 8])
        for u in [t]:
            v = fixjosa(u)
            if v != u and not re.search(r'(?:^|[^A-Za-z])(?:[kc]?m|k?g|J)$', u[:next(i for i, (p, q) in enumerate(zip(u, v)) if p != q)]): i = next(i for i, (p, q) in enumerate(zip(u, v)) if p != q); k = ('기호 뒤', u[max(0, i - 6):i + 1]); bad[k] += 1; ex.setdefault(k, u[max(0, i - 20):i + 10])
    return bad, ex


def texts(x):
    for k in ('q', 'pas', 'box', 'sol', 'key', 'app', 'tip', 'ch', 'why', 'trap'):
        v = x.get(k)
        if not v: continue
        for t in (v if isinstance(v, list) else [v]): yield re.sub(r'<[^>]+>', '', strip(t))
    for _, w in x.get('wr', []): yield w


if __name__ == '__main__':
    R = ['# 자동 검사 보고서', '']; tot = 0; allT = set(); bad = Counter(); E = []
    P = lambda *a: R.append(' '.join(map(str, a)))
    rows = []
    for s in bench.EXAM:
        X = json.load(open(os.path.join(RAW, f'{s}.json'), encoding='utf8')); tot += len(X)
        err = Counter(e for e in (check(x) for x in X) if e); keys = [Bank.same(dict(x, dk=x['src_id']) if s == 'kor' and x.get('grp') else x) for x in X]; dup = len(keys) - len(set(keys))
        lv = Counter(x['lv'] for x in X); pos = Counter(x['ans'] for x in X if 'ch' in x); n = len(X); mc = sum(pos.values())
        rows.append((s, n, len({x['fam'] for x in X}), len({x['tpl'] for x in X}), dict(sorted(lv.items())), [round(pos[i] / mc * 100, 1) for i in range(5)], dup, sum(err.values()), Counter(x['part'] for x in X), len({x['src_id'] for x in X if x.get('src_id')}), err, X))
        for x in X: allT.update(t for t in texts(x) if re.search('[가-힣]', t))
    NM = dict(kor='국어', math='수학', eng='영어', soc='통합사회', sci='통합과학')
    P(f'전체 {tot:,}문항. 모두 자체 출제이며, 교과 교사의 검수와 실제 학생 정답률 측정은 거치지 않았습니다.'); P('')
    P('| 과목 | 문항 | 문항군 | 틀 | 1단계 | 2 | 3 | 4 | 5 | 정답 번호 비율(①~⑤, %) | 같은 문항 | 형식 오류 |'); P('|' + '---|' * 12)
    for s, n, f, t, lv, pos, dup, er, *_ in rows: P(f'| {NM[s]} | {n:,} | {f:,} | {t} | ' + ' | '.join(f'{lv.get(i, 0) / n * 100:.0f}%' for i in range(1, 6)) + f' | {" ".join(map(str, pos))} | {dup} | {er} |')
    P(''); P('난도 단계의 목표 정답률: ' + ', '.join(f'{k}단계 {a}~{b}%' for k, (a, b) in bench.LEVEL_BAND.items()) + ' (모두 잠정)'); P('')
    for s, n, f, t, lv, pos, dup, er, part, src, err, X in rows:
        P(f'## {NM[s]}'); P('- 영역: ' + ', '.join(f'{a if s != "soc" and s != "sci" else str(a) + "영역"} {c:,}' for a, c in part.items()))
        if src: P(f'- 쓰인 지문(묶음 포함): {src}가지')
        for k, name in (('pas', '지문'), ('q', '발문')):
            L = sorted(len(re.sub(r'<[^>]+>', '', strip(x[k]))) for x in X if x.get(k))
            if L: P(f'- {name} 길이(글자): 가운데 {st.median(L):.0f}, 가장 짧음 {L[0]}, 가장 김 {L[-1]}')
        if err: P('- 오류: ' + str(dict(err)))
    # 따로 낸 킬러 문항과 해설에 붙은 자료의 수 (해설은 build.py write 와 같은 explain.run 이 붙인다)
    P('## 킬러 문항'); P('전체의 5%를 따로 냈습니다. 위 표에는 들어 있지 않습니다.'); P('')
    P('| 과목 | 문항 | 문항군 | 틀 | 풀이 단계(가운데) | 형식 오류 |'); P('|' + '---|' * 6)
    for s in bench.EXAM:
        K = json.load(open(os.path.join(RAW, f'k_{s}.json'), encoding='utf8'))
        P(f'| {NM[s]} | {len(K):,} | {len({x["fam"] for x in K}):,} | {len({x["tpl"] for x in K})} | {st.median(len(x["st"]) for x in K):.0f} | {sum(1 for x in K if check(x))} |')
    P(''); P('## 해설에 붙은 자료(보통 문항)')
    import explain
    for s in ('kor', 'eng'):
        X = json.load(open(os.path.join(RAW, f'{s}.json'), encoding='utf8')); explain.run(s, X)
        if s == 'kor':
            G = [x for x in X if x['area'] == '언어']; P(f'- 국어: 지문 풀이(문단별 핵심·구절 근거·작품 이해) {sum(1 for x in X if x.get("rd")) - len(G):,}문항')
            P(f'- 국어 문법: 개념 글 {sum(1 for x in G if x.get("gd")):,}문항({len({x.get("gd") for x in G})}가지), 낱말·문장 하나씩 뜯어보기 {sum(1 for x in G if x.get("rd")):,}문항, 헷갈리기 쉬운 곳 {sum(1 for x in G if x.get("hd")):,}문항')
            for x in G: allT.update(t for t in [x['gd'], x['hd'], *(c for r in x['rd'] for c in r)] if t)
        else:
            L = [x for x in X if x.get('scr')]; D = [x for x in X if not x.get('scr')]
            P(f'- 영어 듣기: 대본 해석 {sum(1 for x in L if x.get("rd")):,}문항, 선택지 뜻 {sum(1 for x in L if x.get("ck")):,}문항')
            P(f'- 영어 읽기: 문장별 해석 {sum(1 for x in D if x.get("rd")):,}문항(구문 풀이까지 {sum(1 for x in D if any(len(r) > 2 for r in x.get("rd", []))):,}문항), 낱말 {sum(1 for x in D if x.get("vo")):,}문항, 선택지 뜻 {sum(1 for x in D if x.get("ck")):,}문항')
            Rd = {r[0]: r for x in D for r in x['rd']}; Sy = {r[0] for r in Rd.values() if len(r) > 2}; wc = lambda e: len(re.findall(r"[A-Za-z0-9’'-]+", re.sub('<[^>]+>', '', e)))
            P(f'- 영어 구문·문법 풀이: 15낱말 이상 긴 문장 {sum(wc(e) >= 15 for e in Rd):,}가지 가운데 {sum(wc(e) >= 15 for e in Sy):,}가지, 짚은 곳 {sum(len(Rd[e]) - 3 for e in Sy):,}가지(킬러 지문 빼고 셈)')
            for e in Sy: allT.update(t.split('|', 1)[1] for t in Rd[e][3:])
            P(f'- 영어 읽기 오답의 까닭에 글의 문장을 옮긴 곳: {sum(bool(re.search("글(에는|에) “.+”라", w)) for x in D for w in x["why"]):,}곳')
    for s in ('soc', 'sci'):
        X = json.load(open(os.path.join(RAW, f'{s}.json'), encoding='utf8')); explain.run(s, X)
        P(f'- {NM[s]}: 개념 글 {sum(1 for x in X if x.get("gd")):,}문항({len({x.get("gd") for x in X})}가지), 자료·단서 풀이 {sum(1 for x in X if x.get("rd")):,}문항, 헷갈리기 쉬운 곳 {sum(1 for x in X if x.get("hd")):,}문항')
        for x in X: allT.update(t for t in [x.get('gd'), x.get('hd'), x['sol'], *x['why'], *(c for r in x.get('rd', []) for c in r)] if t)
    bad, ex = josa(allT); P(''); P(f'## 조사 검사\n- 의심 {len(bad)}가지, {sum(bad.values())}곳')
    open(os.path.join(HERE, '..', 'REPORT.md'), 'w', encoding='utf8').write('\n'.join(R) + '\n')
    print('\n'.join(R)); n = int(sys.argv[1]) if len(sys.argv) > 1 else 60
    for k, c in bad.most_common(n): print(c, *k, '|', ex[k].replace('\n', ' '))
