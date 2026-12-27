# 수능자판기

2028학년도 통합형 수능 구성을 따른 문제은행 앱입니다. 관광지도 앱과는 따로 돌아갑니다.

- `gen/` 파이썬 출제 엔진. `python3 suneung/gen/build.py`를 돌리면 `app/data/`에 2만 문항과 개념 카드가 만들어집니다(같은 시드라 언제나 같은 문항).
- `app/` 번들 없는 모바일 웹앱. `python3 -m http.server 8770 -d suneung/app`으로 열어 봅니다.
- `test/` 계산 시험(`node --test suneung/test/core.test.mjs suneung/test/plan.test.mjs`), 화면 흐름 시험(`node suneung/test/flow.cjs light A`, `light B`, `light C`, … `light H`와 `dark A`~`dark H`. E·G·H는 아홉 인터페이스의 모든 화면과 손짓), 새 모의고사 세트 수(`node suneung/test/sets.mjs`).
- `test/sync.cjs`는 계정 저장과 음성을 흉내 내어 두 기기의 기록 합치기를 시험합니다.
- 수학 틀은 `gen/math1.py`~`math14.py`에 있습니다(501틀, 문항군 1,321가지). `cd suneung/gen && python3 mtest.py math14 150`은 틀마다 150번 뽑아 오류와 재계산 불일치를 찾습니다. 새 틀은 정답을 다른 방법으로 한 번 더 셈해 `must(...)`로 견줍니다. 수학의 난도 비율은 `build.py`의 `fit_levels`가 틀의 비중을 고쳐 맞춥니다.
- 통합사회 틀은 `gen/soc.py`(개념·자료)와 `gen/soc2.py`(자료 해석 39틀)에 있습니다. 진술은 `S(참, 거짓, 근거, 함정)` 짝으로 적고, 난도는 보이는 진술 가운데 계산이 필요한 것(`CALC`)의 비율로 정합니다. 새 틀은 `python3 gtest.py soc2 300`처럼 먼저 여러 번 뽑아 봅니다.
- 모든 문항에는 난도·유형·단원이 있고, 화면에는 `app/js/ui.js`의 `tags`로 이름표와 함께 표시합니다(풀이·해설·모의고사·문제은행·복습). 유형과 단원이 같은 말이면 자동 검사(`core.check`)에서 걸립니다. 영어의 단원은 `core.ENG_UNIT`이 유형에서 정합니다.
- 미니테스트는 학년, 과목(여러 개), 단원, 유형, 난도(여러 단계), 문항 수(1~50), 채점 방식을 골라 뽑습니다. 고르는 계산은 `core.js`의 `composeMini`, 화면은 `views.js`의 `miniView`입니다. 다른 학년 문제를 풀면 풀이 기록과 복습은 그 학년에, 경험치는 지금 학년에 남습니다.
- 실력 맞춤 테스트(IRT)는 한 과목만 봅니다. `irtNext`가 다음 난도를(맞히면 내려가지 않고, 한 번에 한 단계), `irtItem`이 문항을, `irtResult`가 실력(난도 눈금)과 범위를 정합니다. 1모수 모형이고 난도가 잠정값이라 결과도 참고용입니다. 지난 결과는 학년별 `irt`에 남습니다.
- `REPORT.md` 전 문항 자동 검사 결과. `python3 suneung/gen/audit.py`로 다시 만듭니다.

`app/data/`와 `build/`는 커밋하지 않습니다. 정답과 해설(`a-*.json`)은 문항(`q-*.json`)과 파일이 나뉘어 있어, 채점할 때만 받습니다.

같은 문항인지는 지문·발문·그림과 정답이 같은지로 가립니다(오답 숫자나 〈보기〉 진술 순서만 바뀐 것은 같은 문항으로 보고 버립니다).

문항은 모두 자체 출제이고 기출문제가 아닙니다. 지문 가운데 출처가 적힌 것은 저작권 보호 기간이 끝난 작품을 발췌해 다듬은 글입니다. 난도는 잠정이며 교과 교사의 검수는 거치지 않았습니다. 근대 소설·수필(`gen/kor_public.txt`)은 위키문헌 수록 원문에서 구간을 그대로 잘라 왔고, 근대 시(`gen/kor_verse.txt`)는 맞춤법만 요즘 식으로 옮겼습니다.
- 가입 정보·목표·심층 리포트·공부계획: 계산은 `app/js/plan.js`(목표 가능성 `outlook`, 다음 시험 목표 `milestone`, 심층 분석 `deep`·`findings`, 7일 계획 `makePlan`, 내신 경로 `gpaPath`), 화면은 `app/js/goal.js`입니다. 학교·성적·지망은 모두 선택 입력이고 본인 기록(`prof`)에만 저장하며, 기기끼리는 칸마다 나중에 고친 쪽을 씁니다(`core.js`의 `mergeProf`).
- 목표 가능성은 공부 시간만큼 점수가 오르는 정도를 가정한 어림값이라 언제나 범위와 '참고용'으로 보여 줍니다. 대학별 합격선은 앱에 넣지 않고 사용자가 공식 발표 값을 적습니다. 수능 날짜와 시험 달력은 `plan.js` 맨 위에 있으니 해마다 확인해 고칩니다.
- 인터페이스 아홉 가지(책장·트랙·플래너·다이얼·고리 카드·형광펜·불 켜진 교실·급식판·마킹): 학년을 고른 뒤 한 번 고르고 '오늘' 아래쪽이나 '기록 › 리포트 › 설정과 보관'에서 언제든 바꿉니다. 고른 값은 `opt.skin`(기기끼리 합침), 설명·큰 그림·손짓은 `app/js/skins.js`, 색·글꼴·모양은 `app/css/skins.css`, 뼈대는 `app/css/app.css`(색은 모두 변수). 미리보기는 shadow DOM으로 떼어 그려 고른 인터페이스의 규칙이 섞이지 않습니다. 뒤의 다섯은 `app/js/skins2.js`(설명·큰 그림·손짓)와 `app/css/skins2.css`에 있고, 문제 화면의 손짓(선택지 긋기, 지우개 밀기, 카드 넘기기, 답 칠하기)은 `app/js/touch.js`, 끌기·스프링 같은 공통 도구는 `app/js/skinkit.js`, 급식판 그림은 `app/js/food.js`입니다. 끌어서 하는 일에는 모두 누르는 방법이 따로 있습니다. 새 인터페이스는 `SKINS2`·`T2`에 한 벌, css에 색 한 벌을 더하면 됩니다.
- 본문 글꼴은 `gen/fonts.py`가 SUIT·Wanted Sans·Pretendard(모두 OFL)에서 앱에 쓰는 글자를 앞 조각에 모아 `app/vendor/fonts/`와 `app/css/fonts.css`로 만듭니다. 예약된 이름을 피하려고 Sunung S·W·P로 부릅니다.
