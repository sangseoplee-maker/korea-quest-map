"""영어 지문의 우리말 해석(eng_ko1~6.txt)을 문항에 잇는다. 문항은 문장마다 표현을 하나씩 골라 만들었으므로, 문항에 남은 낱말로 어느 표현이 쓰였는지 되짚는다."""
import glob, os, re
import eng_info as I
import eng_read as R

HERE = os.path.dirname(os.path.abspath(__file__))
words = lambda t: re.findall(r"[a-z0-9]+", re.sub(r'<[^>]+>', ' ', t).lower().replace('’', "'"))


def load():
    D, cur = {}, None
    for f in sorted(glob.glob(os.path.join(HERE, 'eng_ko[0-9].txt'))):
        for raw in open(f, encoding='utf-8'):
            t = raw.strip()
            if not t: continue
            if t[0] == '@': cur = D.setdefault(t[1:], dict(S=[], O='', W=[])); assert not cur['S'], t
            elif t[:2] == 'O ': cur['O'] = t[2:]
            elif t[:2] == 'W ': cur['W'] = [[y.strip() for y in x.split('=', 1)] for x in t[2:].split(';')]
            else: cur['S'].append([x.strip() for x in t.split(' || ')])
    return D


KO = load()
PS = {p['id']: p for p in R.PS}


# ── 장문(41·42)과 이야기(43~45): 문단마다 문장별 해석. 파일에서 문단은 '-'로 나눈다 ──
def paras(pat):
    D, cur = {}, None
    for f in sorted(glob.glob(os.path.join(HERE, pat))):
        for raw in open(f, encoding='utf-8'):
            t = raw.strip()
            if not t: continue
            if t[0] == '@': assert t[1:] not in D, t; cur = D[t[1:]] = dict(P=[[]], W=[])
            elif t == '-': cur['P'].append([])
            elif t[:2] == 'W ': cur['W'] = [[y.strip() for y in x.split('=', 1)] for x in t[2:].split(';')]
            else: cur['P'][-1].append(t)
    return D


KL, KS = paras('eng_kol[0-9].txt'), paras('eng_kos[0-9].txt')
LP, SP = {p['id']: p for p in I.LONG}, {p['id']: p for p in I.ST}
CUTL = re.compile(r'(?<=[.!?][”’])\s+(?=[A-Z“‘])|(?<=[.!?])\s+(?=[A-Z“‘])')
CUTS = re.compile(r'(?<=[.!?][”’])\s+(?=[A-Z“‘]|\[[ab]:[A-Z])|(?<=\.”)\s+(?=\{)|(?<=[.!?])\s+(?=[A-Z“‘{]|\[[ab]:[A-Z])')  # “…?” {a} asked. 는 한 문장이다
lsent = lambda p: [CUTL.split(I.MK.sub(lambda m: m[2], t)) for t in p['S']]
ssent = lambda p: [CUTS.split(p[k]) for k in '1234']


def check2():
    n = 0
    for name, K, P, f in (('장문', KL, LP, lsent), ('이야기', KS, SP, ssent)):
        assert set(K) == set(P), (name, set(K) ^ set(P))
        for i, p in P.items():
            a, b = f(p), K[i]['P']; assert [len(x) for x in a] == [len(x) for x in b], (name, i, [len(x) for x in a], [len(x) for x in b]); text = ' '.join(x for y in a for x in y).lower()
            for x, y in ((x, y) for u, v in zip(a, b) for x, y in zip(u, v)):
                x = I.RM.sub(lambda m: m[2], x); r = len(y) / len(x); n += 1; assert .24 < r < (1.3 if len(x) < 40 else 1), (name, i, round(r, 2), x, y)
            assert 7 <= len(K[i]['W']) <= 12 and all(len(w) == 2 and re.search('[가-힣]', w[1]) for w in K[i]['W']), (name, i, K[i]['W'])
            for w, _ in K[i]['W']:
                for t in re.findall(r'[a-z]+', w.lower()):
                    if len(t) > 3 and t not in ('have', 'take', 'hold', 'steal'): assert t[:max(3, len(t) - 3)] in text, (name, i, w, t)
    return n


plain = lambda t: re.sub(r'\([a-e]\) <u>(.*?)</u>', r'\1', t)


def attach2(x):
    """장문과 이야기 문항에 문장별 해석을 붙인다. 이야기는 일어난 차례대로 놓고 문단 이름을 앞에 적는다."""
    m = re.match(r'i_(long2|story)_(.+)_[^_]+$', x['fam'])
    if not m: return False
    if m[1] == 'long2':
        i = m[2]; a, k = lsent(LP[i]), KL[i]; have = [re.split('\n', plain(x['pas']))][0]; assert len(have) == len(a), i
        x['rd'] = [[e, t] for u, v in zip(a, k['P']) for e, t in zip(u, v)]
    else:
        i = m[2]; p, k = SP[i], KS[i]; D = {t[1]: t[4:] for t in plain(x['pas']).split('\n')}; who = None; lab = {}
        for n in '1234':
            r = re.escape(I.RM.sub(lambda m: m[2], p[n]).replace('{a}', '\x01').replace('{b}', '\x02')).replace('\x01', '(?P<a>[A-Z][a-z]+)', 1).replace('\x02', '(?P<b>[A-Z][a-z]+)', 1).replace('\x01', '(?P=a)').replace('\x02', '(?P=b)')
            hit = [(L, y) for L, t in D.items() for y in [re.fullmatch(r, t)] if y]; assert len(hit) == 1, (i, n); lab[n] = hit[0][0]; g = hit[0][1].groupdict(); who = {**(who or {}), **g}
        f = lambda t: I.RM.sub(lambda m: m[2], t).replace('{a}', who['a']).replace('{b}', who['b']); x['rd'] = []
        for n, u, v in zip('1234', ssent(p), k['P']):
            for j, (e, t) in enumerate(zip(u, v)): x['rd'].append([(f'({lab[n]}) ' if not j else '') + f(e), fixname(f(t), (who['a'], who['b']))])
    x['vo'] = k['W']
    return True


# ── 편지(18)·심경(19)·인물(26): 글 한 편이 한 문단이다. 안내문(27·28)과 도표(25)는 정해진 문장 꼴이라 여기서 바로 옮긴다 ──
KP, KM, KW = paras('eng_kop.txt'), paras('eng_kom.txt'), paras('eng_kow.txt')
PP, MP, WP = {p[0]: p for p in I.PUR}, {p[0]: p for p in I.MOOD}, {p[0]: p for p in I.WHO}
body = lambda t: max(t.split('\n'), key=len)
PLK = dict(zip(I.PLN, ['그린빌', '리버사이드', '오크데일', '레이크우드', '브라이턴', '페어뷰', '밀타운', '웨스트필드']))
MOK = {m: f'{i + 1}월' for i, m in enumerate(I.MON)}; WDK = dict(zip(I.WD, ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'])); HK = dict(eight='여덟 시', nine='아홉 시', ten='열 시')
SHE = dict(s='she', S='Her', S2='She', o='her', o2='her', p='her', P='Her'); HE = dict(s='he', S='His', S2='He', o='his', o2='him', p='his', P='His')
SAM = dict(pl='Oakdale', s='Mina Baker', s2='Carter', d1='Monday', d2='Tuesday', mo='April', n=7, h='eight', p=30, p2=40, r=302)


def fixname(t, names):
    """이름 뒤 조사: 문항과 같은 규칙에 '이라는·이었다·이야' 꼴을 더한다."""
    for n in names:
        if n in I.FIN:
            for x, y in (('이라는', '라는'), ('이었', '였'), ('이에요', '예요'), ('이야.', '야.')): t = t.replace(n + y, n + x)
    return I.fixname(t, names)


def josa(t, w):
    """낱말 w 바로 뒤에 붙은 조사를 받침에 맞춘다."""
    i = (ord(w[-1]) - 0xAC00) % 28 > 0
    for x, y in (('은', '는'), ('이', '가'), ('을', '를'), ('과', '와')): t = re.sub(rf'{w}(?:{x}|{y})(?=[ ,.])', w + (x if i else y), t)
    return t


def find(tpl, text):
    """틀에 든 자리표시({pl}·{mo} …)에 실제로 들어간 말을 되찾는다."""
    seen = set(); r = ''
    for a, k in re.findall(r'([^{]*)(?:\{(\w+)\})?', tpl): r += re.escape(a) + ('' if not k else f'(?P={k})' if k in seen else f'(?P<{k}>[A-Za-z0-9 ]+?)'); seen.add(k)
    m = re.fullmatch(r, text); assert m, (tpl[:60], text[:60]); return m.groupdict()


def check3():
    n, bad = 0, []
    for name, K, P, f in (('편지', KP, PP, lambda p: CUTL.split(body(p[1]).format(**SAM))), ('심경', KM, MP, lambda p: CUTL.split(p[1].format(n='Mina', **SHE))), ('인물', KW, WP, lambda p: [x[0] for x in p[2]])):
        assert set(K) == set(P), (name, set(K) ^ set(P))
        for i, p in P.items():
            a, b = f(p), K[i]['P'][0]; text = (p[1] if name == '편지' else ' '.join(a)).lower()
            if len(K[i]['P']) != 1 or len(a) != len(b): bad.append((name, i, len(a), len(b), a)); continue
            for x, y in zip(a, b):
                r = len(y) / len(x); n += 1
                if not .24 < r < (1.6 if len(x) < 40 else 1): bad.append((name, i, round(r, 2), x, y))
            if name != '인물' and not {*re.findall(r'\{(\w+)\}', ' '.join(b))} <= {*re.findall(r'\{(\w+)\}', p[1])}: bad.append((name, i, '자리표시'))
            if not (7 <= len(K[i]['W']) <= 10 and all(len(w) == 2 and re.search('[가-힣]', w[1]) for w in K[i]['W'])): bad.append((name, i, K[i]['W']))
            for w, _ in K[i]['W']:
                for t in re.findall(r'[a-z]+', w.lower()):
                    if len(t) > 3 and t not in SKIP and t[:max(3, len(t) - 3)] not in text: bad.append((name, i, w, t))
    assert not bad, '\n'.join(map(str, bad))
    return n


SKIP = ('have', 'take', 'hold', 'steal', 'freeze', 'fall', 'shake', 'wear', 'tear', 'bring', 'oneself', 'someone', 'ring', 'leave')
PRG = {'Telescope viewing': '망원경으로 보기', 'Short talk about seasons and stars': '계절과 별에 관한 짧은 강연', 'Star map making': '별자리 지도 만들기', 'Refill station for soap and rice': '비누와 쌀을 덜어 가는 곳', 'Repair corner for umbrellas': '우산 고치는 곳', 'Talk on recycling': '재활용에 관한 강연',
       'Making dough': '반죽 만들기', 'Baking cookies': '쿠키 굽기', 'Packing your own box': '내 상자 포장하기', 'Bird listening': '새소리 듣기', 'Quiet walking': '조용히 걷기', 'Sound map drawing': '소리 지도 그리기', 'Writing a script': '대본 쓰기', 'Recording in a studio': '스튜디오에서 녹음하기', 'Editing': '편집하기',
       'Planting lettuce and tomatoes': '상추와 토마토 심기', 'Making natural fertilizer': '천연 비료 만들기', 'Sharing recipes': '요리법 나누기', 'Guided walk': '안내를 받으며 걷기', 'Outdoor drawing': '야외에서 그리기', 'Small exhibition': '작은 전시회', 'Team trash collecting': '조별로 쓰레기 줍기', 'Sorting plastic': '플라스틱 분류하기', 'Photo time': '사진 찍는 시간',
       'Robot building': '로봇 만들기', 'Basic coding': '기초 코딩', 'Friendly match': '친선 경기', 'Book trading': '책 바꾸기', 'Meeting with an author': '작가와의 만남', 'Bookmark making': '책갈피 만들기', 'Safety lesson': '안전 교육', 'Beginner course': '초보자 코스', 'Mini race': '작은 경주', 'Kite making': '연 만들기', 'Flying contest': '연날리기 대회', 'Picnic': '소풍',
       'Light and color': '빛과 색', 'Outdoor practice': '야외 실습', 'Photo review': '사진 함께 보기', 'Making paper': '종이 만들기', 'Dyeing with plants': '식물로 물들이기', 'Making a small lamp': '작은 등 만들기'}
LEAD = {'Look at the moon': '커다란 망원경으로 달과 행성을 보세요!', 'Bring your own bags': '장바구니를 가져와 포장 없이 장을 보세요!', 'Learn to bake': '전문 제빵사와 함께 간단한 빵과 쿠키를 구워 보세요.', 'Close your eyes': '눈을 감고 안내자와 함께 숲에 귀를 기울여 보세요.', 'Tell your own story': '여러분의 이야기를 세상에 들려주세요!', 'Grow vegetables': '이웃과 함께 채소를 길러 보세요!', 'Walk through old streets': '옛 거리를 걸으며 보이는 것을 그려 보세요.',
        'Help us keep': '해변을 깨끗하게 지키는 일을 돕고 상품도 받아 가세요!', 'Build a small robot': '작은 로봇을 만들어 경기를 해 보세요!', 'Trade the books': '다 읽은 책을 새로운 책으로 바꿔 가세요!', 'Stay warm': '올겨울, 따뜻하게 지내며 힘도 길러 보세요!', 'Make a kite': '가족과 함께 연을 만들어 날려 보세요!', 'Take better pictures': '주머니 속 휴대 전화로 더 좋은 사진을 찍어 보세요.', 'Make your own paper': '나무껍질로 나만의 종이를 만들어 보세요.'}
MAT = dict(Telescopes='망원경', Bags='가방', Aprons='앞치마', Headphones='헤드폰', Microphones='마이크', Gloves='장갑', Sketchbooks='스케치북', Bookmarks='책갈피', Helmets='헬멧', Tripods='삼각대', **{'Robot kits': '로봇 재료', 'Kite kits': '연 재료'})
FVO = [['per person', '한 사람당'], ['aged … or older', '…세 이상인'], ['register / sign up', '신청하다'], ['at least', '적어도'], ['be limited to', '~으로 제한되다'], ['rain or shine', '비가 오든 개든'], ['cancel', '취소하다'], ['available for rent', '빌릴 수 있는'], ['provided for free', '무료로 주는']]
ap = lambda t: re.sub(r'(\d+):00 ([ap])\.m\.', lambda m: ('오전 ' if m[2] == 'a' else '오후 ' if m[1] != '12' else '낮 ') + m[1] + '시', t)


def flyer(line):
    k, v = line.lstrip('• ').split(': ', 1)
    if k == 'Date & Time': w, d, h = v.split(', '); m, n = d.split(); return f'날짜와 시간: {MOK[m]} {n}일 {WDK[w]}, {ap(h).replace(" – ", "~")}'
    if k == 'Place': return '장소: ' + next(b for a, b in I.PLC if a[0].upper() + a[1:] == v)
    if k == 'Fee': a, b = re.findall(r'(\d+)', v); return f'참가비: 한 사람당 {a}달러 (학생증이 있는 학생은 {b}달러)'
    if k == 'Who Can Join': a = re.search(r'\d+', v)[0]; return f'참가 대상: {a}세 이상이면 누구나 ({a}세 미만 어린이는 반드시 어른과 함께 와야 함)'
    if k == 'Programs': return '프로그램: ' + ' / '.join(PRG[y] for y in v.split(' / '))
    if k == 'Materials': m = MAT[v.split(' will ')[0]]; return f'준비물: {josa(m + "은 ", m).strip()} ' + ('무료로 드립니다.' if 'for free' in v else '2달러에 빌릴 수 있습니다.')
    if k == 'Registration': n = re.search(r'\d+', v)[0]; return f'신청: 적어도 행사 {n}일 전까지 ' + ('누리집에서만 신청하세요.' if 'website' in v else '전화해 주세요. 온라인 신청은 받지 않습니다.')
    if k == 'Note': return '알림: ' + ('비가 오면 행사는 취소됩니다.' if 'canceled' in v else '행사는 비가 와도 열립니다.')
    assert k == 'Participants', line; return f'참가 인원: {re.search(r"[0-9]+", v)[0]}명으로 제한'


CHK = dict(read=('다섯 연령대 사람들이 하루에 책을 읽는 데 쓴 평균 시간', '독서 시간'), pet=('다섯 나라에서 반려동물을 키우는 가구의 비율', '반려동물을 키우는 가구의 비율'), online=('다섯 연령대에서 온라인으로 옷을 산 사람의 비율', '온라인으로 옷을 산 사람의 비율'), energy=('다섯 지역에서 재생 에너지로 만든 전기의 비율', '재생 에너지의 비율'), sport=('다섯 가지 스포츠 각각을 즐겨 본 학생의 비율', '즐겨 본 학생의 비율'), commute=('다섯 가지 등교 방법 각각을 이용한 학생의 비율', '이용한 비율'), news=('다섯 가지 뉴스 매체 각각을 이용한 어른의 비율', '이용한 비율'), volun=('다섯 연령대 사람들이 1년 동안 봉사 활동을 한 평균 시간', '봉사 시간'))
NMK = dict(Soccer='축구', Baseball='야구', Basketball='농구', Volleyball='배구', Tennis='테니스', Bus='버스', Subway='지하철', Walking='걷기', Bicycle='자전거', Car='자동차', Television='텔레비전', Internet='인터넷', Newspapers='신문', Radio='라디오', **{'Social media': '소셜 미디어'})
CVO = [['the figure for', '~의 수치'], ['record the highest', '가장 높은 값을 기록하다'], ['show the lowest', '가장 낮은 값을 보이다'], ['increase', '늘다'], ['decrease', '줄다'], ['unlike', '~와 달리'], ['gap between A and B', 'A와 B의 차이'], ['percentage point', '퍼센트포인트(비율의 차이)'], ['more than twice', '두 배가 넘는']]


def cname(t):
    t = re.sub(r'^the | (age )?group$', '', t); m = re.fullmatch(r'(Country|Region) ([A-E])', t)
    if m: return ('나라 ' if m[1] == 'Country' else '지역 ') + m[2]
    if re.fullmatch(r'\d0s', t): return t[:-1] + '대'
    if re.fullmatch(r'\d\d–\d\d', t): return t.replace('–', '~') + '세'
    return NMK[t[0].upper() + t[1:]]


def cs(t, c):
    """도표 문장 하나를 옮긴다. 틀린 문장도 적힌 그대로 옮긴다."""
    J = lambda w, a, b: w + (a if (w[-1] in 'LMNR' if w[-1].isascii() else (ord(w[-1]) - 0xAC00) % 28 > 0) else b); U = {'minutes': '분', 'hours': '시간'}; v = lambda x: re.sub(r'(\d+) (minutes|hours)', lambda m: m[1] + U[m[2]], x)
    m = re.fullmatch(r'The graph above shows .* in (\d+) and (\d+)\.( \(.*\))?', t)
    if m: return f'위 그래프는 {m[1]}년과 {m[2]}년에 {CHK[c][0]}을 보여 준다.' + (f' ({"학생" if "Students" in m[3] else "응답자"}은 하나 넘게 고를 수 있었다.)'.replace('응답자은', '응답자는') if m[3] else '')
    m = re.fullmatch(r'In (\d+), (.+) recorded the highest .* of the five\.', t)
    if m: return f'{m[1]}년에 {J(CHK[c][1], "은", "는")} 다섯 가운데 {J(cname(m[2]), "이", "가")} 가장 높았다.'
    m = re.fullmatch(r'In (\d+), (.+) showed the lowest figure, at (.+)\.', t)
    if m: return f'{m[1]}년에는 {J(cname(m[2]), "이", "가")} {v(m[3])}로 가장 낮은 수치를 보였다.'.replace('분로', '분으로').replace('시간로', '시간으로')
    m = re.fullmatch(r'The figure for (.+) (in|de)creased from (\d+) to (\d+)\.', t)
    if m: return f'{cname(m[1])}의 수치는 {m[3]}년에서 {m[4]}년 사이에 {"늘었다" if m[2] == "in" else "줄었다"}.'
    m = re.fullmatch(r'Unlike some of the others, (.+) showed an? (in|de)crease between (\d+) and (\d+)\.', t)
    if m: return f'다른 몇몇과 달리 {J(cname(m[1]), "은", "는")} {m[3]}년과 {m[4]}년 사이에 {"증가" if m[2] == "in" else "감소"}를 보였다.'
    m = re.fullmatch(r'In (\d+), the gap between (.+) and (.+) was (\d+) (.+)\.', t)
    if m: return f'{m[1]}년에 {J(cname(m[2]), "과", "와")} {cname(m[3])}의 차이는 {m[4]}{"퍼센트포인트" if "points" in m[5] else U[m[5]]}였다.'.replace('분였다', '분이었다').replace('시간였다', '시간이었다')
    m = re.fullmatch(r'In (\d+), the figure for (.+) was (more|less) than twice that for (.+)\.', t); assert m, t
    return f'{m[1]}년에 {cname(m[2])}의 수치는 {cname(m[4])}의 두 배{"보다 컸다" if m[3] == "more" else "보다 작았다"}.'


def attach3(x):
    """편지·심경·인물·안내문·도표 문항에 우리말 해석과 낱말을 붙인다."""
    m = re.match(r'i_(purpose|mood|person|flyer|chart)_([^_]+)', x['fam'])
    if not m: return False
    k, i, t = m[1], m[2], x['pas']
    if k == 'purpose':
        b = body(t); v = find(body(PP[i][1]), b); w = {**v}
        for a, M in (('pl', PLK), ('mo', MOK), ('d1', WDK), ('d2', WDK), ('h', HK)):
            if a in w: w[a] = M[w[a]]
        if 's' not in w: w['s'] = t.split('\n')[-1].split(',')[0]
        x['rd'] = []
        for e, o in zip(CUTL.split(b), KP[i]['P'][0]):
            o = o.format(**w)
            for a in ('pl', 'd1', 'd2'):
                if a in w: o = josa(o, w[a])
            x['rd'].append([e, o])
        x['vo'] = KP[i]['W']
    elif k == 'mood':
        n = re.search(r'드러난 (\w+?)의', x['q'])[1]; E = CUTL.split(t); O = KM[i]['P'][0]; assert len(E) == len(O), i
        x['rd'] = [[e, fixname(o.replace('{n}', n), (n,))] for e, o in zip(E, O)]; x['vo'] = KM[i]['W']
    elif k == 'person':
        n = next(a for a in WP if x['q'].startswith(a)); F = [(f[0], o) for f, o in zip(WP[n][2], KW[n]['P'][0]) if f[0] in t]; assert ' '.join(f for f, _ in F) == t, n
        x['rd'] = [[f, o] for f, o in F]; low = t.lower(); x['vo'] = [w for w in KW[n]['W'] if all(y[:max(3, len(y) - 3)] in low for y in re.findall('[a-z]+', w[0].lower()) if len(y) > 3)]
    elif k == 'flyer':
        L = re.sub(r'<[^>]+>', '', t).split('\n'); g = lambda s: s.replace('\\$', '$'); name = next(f[1] for f in I.FL if f[0] == L[0]); lead = next(o for a, o in LEAD.items() if L[1].startswith(a))
        x['rd'] = [[L[0], name], [L[1], lead]] + [[l.lstrip('• '), flyer(g(l))] for l in L[2:]]; low = t.lower()
        x['vo'] = [w for w in FVO if any(y in low for y in {'aged … or older': ['or older'], 'register / sign up': ['sign up', 'sign-up'], 'be limited to': ['limited to'], 'cancel': ['canceled']}.get(w[0], [w[0]]))]
    else:
        E = re.split(r'\s*[①②③④⑤]\s*', t); C = '①②③④⑤'; low = t.lower(); bad = x['ans']
        x['rd'] = [[(C[j - 1] + ' ' if j else '') + e.strip(), cs(e.strip(), i) + (' (도표와 다른 문장)' if j - 1 == bad else '')] for j, e in enumerate(E)]
        x['vo'] = [w for w in CVO if all(y in low for y in {'record the highest': ['recorded the highest'], 'show the lowest': ['showed the lowest'], 'gap between A and B': ['gap between']}.get(w[0], [w[0]]))]
    return True

def check():
    assert set(KO) == set(PS), set(KO) ^ set(PS)
    for i, p in PS.items():
        k = KO[i]; assert len(k['S']) == len(p['S']), (i, len(k['S']), len(p['S']))
        for n, (a, b) in enumerate(zip(p['S'], k['S'])):
            assert len(a) == len(b), (i, n, len(a), len(b))
            for x, y in zip(a, b): r = len(y) / len(R.plain(x)); assert .28 < r < .95, (i, n, round(r, 2), y)
        assert k['O'] and 7 <= len(k['W']) <= 11 and all(len(w) == 2 and re.search('[가-힣]', w[1]) for w in k['W']), i
        text = ' '.join(R.plain(x) for s in p['S'] for x in s).lower()
        for w, _ in k['W']:
            c = [t for t in re.findall(r'[a-z]+', w.lower()) if len(t) > 3 and t not in ('give', 'have', 'oneself', 'jury')]  # 글에는 바뀐 꼴로 나온다
            for t in c: assert t[:max(4, len(t) - 3)] in text, (i, w, t)
    return len(KO), sum(len(k['S']) for k in KO.values())


def attach(x):
    """지문 문항 하나에 문장별 해석(rd)과 낱말(vo)을 붙인다."""
    i = str(x.get('src_id') or ''); p, k = PS.get(i), KO.get(i)
    if not p or not k: return False
    have = set(words(' '.join(str(x.get(c, '')) for c in ('box', 'pas')))); seq = ' '.join(words(' '.join(str(x.get(c, '')) for c in ('box', 'pas')))); rd = []
    for a, b in zip(p['S'], k['S']):
        T = [R.plain(t) for t in a]
        def fit(t):
            w = words(t); return sum(q in seq for q in (' '.join(w[j:j + 3]) for j in range(max(1, len(w) - 2)))) / max(1, len(w) - 2) + sum(q in have for q in w) / len(w) / 100
        j = max(range(len(T)), key=lambda n: fit(T[n])); rd.append([T[j], b[j]])
    if x['type'] == '무관한 문장': s, n = p['O']; rd.insert(n - 1, [s, k['O'] + ' (글의 흐름과 관계없는 문장)'])
    x['rd'], x['vo'] = rd, k['W']
    return True


if __name__ == '__main__': print(*check(), check2(), check3())
