"""국어 해설 — 작품 이해와 진술마다의 근거(kor_ev1·2·3.txt)를 읽고, 본문에 있는 말만 끌어 썼는지 검사한다.

@작품
R 구분 | 글            작품 이해(상황·흐름·소재·표현·주제)
X 기호=본문 구절; …     표현·서술 특징마다 본문에서 짚을 곳
진술 S0부터 한 줄씩     근거
"""
import os, re
import kor_lit as L

HERE = os.path.dirname(os.path.abspath(__file__))
flat = lambda s: re.sub(r'\s+', ' ', s.replace('$', '')).replace('‘', '"').replace('’', '"').replace('“', '"').replace('”', '"')


def load():
    E, c = {}, None
    for fn in ('kor_ev1.txt', 'kor_ev2.txt', 'kor_ev3.txt'):
        if not os.path.exists(os.path.join(HERE, fn)): continue
        for ln in open(os.path.join(HERE, fn), encoding='utf8').read().split('\n'):
            if ln[:1] == '@': c = E[ln[1:].strip()] = dict(R=[], X={}, S=[]); continue
            if not ln.strip(): continue
            if ln[:2] == 'R ': c['R'].append([x.strip() for x in ln[2:].split('|', 1)])
            elif ln[:2] == 'X ': c['X'] = dict(x.strip().split('=', 1) for x in ln[2:].split(';') if x.strip())
            else: c['S'].append(ln.strip())
    return E


def check(E, P):
    """P = 작품·글 모음. 문제를 모두 모아 돌려준다."""
    bad = [f'없는 작품 {k}' for k in E if k not in P] + [f'근거 없음 {k}' for k in P if k not in E]
    for k, e in E.items():
        if k not in P: continue
        p = P[k]; T = flat(p['T'])
        if len(e['S']) != len(p['S']): bad.append(f'{k}: 진술 {len(p["S"])}개인데 근거 {len(e["S"])}개')
        for i, s in enumerate(e['S']):
            for q in re.findall('“([^”]+)”', s):
                if flat(q) not in T: bad.append(f'{k} S{i}: 본문에 없는 말 “{q}”')
        for a, q in e['X'].items():
            if a not in p['yes'] + p['may']: bad.append(f'{k} X: 이 작품의 특징이 아님 {a}')
            if flat(q) not in T: bad.append(f'{k} X {a}: 본문에 없는 말 “{q}”')
        for a in p['yes']:
            if a not in e['X']: bad.append(f'{k} X: 빠진 특징 {a}')
    return bad


if __name__ == '__main__':
    import kor_lang
    E = load(); B = check(E, {**L.ALL, **kor_lang.TK}); print(len(E), sum(len(e['S']) for e in E.values()), '문제', len(B)); print('\n'.join(B))
