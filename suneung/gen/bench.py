"""출제 기준표 — 최근 평가원 시험(2025~2027학년도 6월·9월·수능)과 2028학년도 통합형 구조.

근거 수준
  A : 기관이 공개한 수치(보도 인용)   B : 시험지 형식에서 바로 확인되는 값   C : 편집자 추정(잠정)
개별 문항 난도는 모두 '잠정'이다. 실제 응답이 쌓이면 다시 매긴다.
"""
TOTAL = 20000
# 2028학년도 수능 구조(교육부 2025.1. 발표): 영역별 문항 수·시간 — 근거 A
EXAM = {
    'kor': dict(name='국어', n=45, min=80),
    'math': dict(name='수학', n=30, min=100),
    'eng': dict(name='영어', n=45, min=70),
    'soc': dict(name='통합사회', n=25, min=40),
    'sci': dict(name='통합과학', n=25, min=40),
}
# 단계별 정답률 구간(EBS·대성 공개 오답률로 양 끝을 맞춤)
LEVEL_BAND = {1: (85, 98), 2: (70, 85), 3: (50, 70), 4: (30, 50), 5: (2, 30)}
# 공개된 기준점 — 근거 A (EBS·대성 집계 보도)
ANCHORS = [
    dict(exam='2027 수능', s='math', no='공통 21', type='단답형 4점', wrong=97.9, lv=5),
    dict(exam='2027 수능', s='eng', no='33', type='빈칸 추론', wrong=76.7, lv=5),
    dict(exam='2027 수능', s='eng', no='34', type='빈칸 추론', wrong=76.5, lv=5),
    dict(exam='2027 수능', s='eng', no='38', type='문장 삽입', wrong=64.6, lv=4),
    dict(exam='2027 수능', s='kor', no='언매 36', type='언어(문법)', wrong=84.9, lv=5),
    dict(exam='2027 수능', s='kor', no='언매 35', type='언어(문법)', wrong=74.7, lv=5),
    dict(exam='2026 수능', s='kor', no='공통 12', type='독서·과학기술 보기 적용', wrong=77.7, lv=5),
    dict(exam='2027 9월 모평', s='eng', no='34', type='빈칸 추론', wrong=74.0, lv=5),
]
# 목표 난도 비율(1~5단계) — 근거 C. '정답률 50% 이하 문항이 국어·수학 합쳐 15개'(2026 수능, 근거 A)를 상한 참고로 씀
LEVEL_MIX = {
    'kor': (.08, .22, .36, .24, .10),  # 요청에 따라 수능보다 한 단계 어렵게
    'math': (.18, .26, .28, .19, .09),
    'eng': (.22, .28, .29, .15, .06),
    'soc': (.12, .30, .36, .17, .05),
    'sci': (.12, .29, .36, .17, .06),
}
# 글 길이 기준(시험지 형식에서 잰 통상 범위) — 근거 B/C
LENGTH = {
    'kor_read': '독서 지문 1,200~2,200자(공백 포함), 지문당 4~5문항',
    'kor_lit': '운문 250~900자, 산문 900~1,600자',
    'eng_read': '독해 한 문항 110~190단어, 41~42번 220~280단어, 43~45번 300~380단어',
    'eng_listen': '짧은 대화 30~50단어, 일반 대화 90~150단어, 담화 90~150단어',
}
GRADE_SHARE = {1: .3, 2: .3, 3: .4}


def _largest(total, weights):
    raw = {k: total * w / sum(weights.values()) for k, w in weights.items()}
    out = {k: int(v) for k, v in raw.items()}
    for k in sorted(raw, key=lambda k: raw[k] - out[k], reverse=True)[: total - sum(out.values())]:
        out[k] += 1
    return out


SUBJECT_Q = _largest(TOTAL, {k: v['n'] for k, v in EXAM.items()})
# 학년별 6,000 / 6,000 / 8,000 이 되도록 탐구 한 문항씩만 맞춤
GRADE_Q = {
    'kor': {1: 1588, 2: 1588, 3: 2118},
    'math': {1: 1059, 2: 1059, 3: 1412},
    'eng': {1: 1588, 2: 1588, 3: 2118},
    'soc': {1: 883, 2: 882, 3: 1176},
    'sci': {1: 882, 2: 883, 3: 1176},
}
for _s in EXAM:
    assert sum(GRADE_Q[_s].values()) == SUBJECT_Q[_s], (_s, SUBJECT_Q[_s])
assert [sum(GRADE_Q[s][g] for s in EXAM) for g in (1, 2, 3)] == [6000, 6000, 8000]
