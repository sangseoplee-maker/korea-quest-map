# 수능자판기

2028학년도 통합형 수능 구성을 따른 문제은행 앱입니다. 관광지도 앱과는 따로 돌아갑니다.

- `gen/` 파이썬 출제 엔진. `python3 suneung/gen/build.py`를 돌리면 `app/data/`에 2만 문항과 개념 카드가 만들어집니다(같은 시드라 언제나 같은 문항).
- `app/` 번들 없는 모바일 웹앱. `python3 -m http.server 8770 -d suneung/app`으로 열어 봅니다.
- `test/` 계산 시험(`node --test suneung/test/core.test.mjs`), 화면 흐름 시험(`node suneung/test/flow.cjs light A`, `light B`, `dark A`, `dark B`), 새 모의고사 세트 수(`node suneung/test/sets.mjs`).
- `test/sync.cjs`는 계정 저장과 음성을 흉내 내어 두 기기의 기록 합치기를 시험합니다.
- 수학 틀은 `gen/math1.py`~`math14.py`에 있습니다(501틀, 문항군 1,321가지). `cd suneung/gen && python3 mtest.py math14 150`은 틀마다 150번 뽑아 오류와 재계산 불일치를 찾습니다. 새 틀은 정답을 다른 방법으로 한 번 더 셈해 `must(...)`로 견줍니다. 수학의 난도 비율은 `build.py`의 `fit_levels`가 틀의 비중을 고쳐 맞춥니다.
- 통합사회 틀은 `gen/soc.py`(개념·자료)와 `gen/soc2.py`(자료 해석 39틀)에 있습니다. 진술은 `S(참, 거짓, 근거, 함정)` 짝으로 적고, 난도는 보이는 진술 가운데 계산이 필요한 것(`CALC`)의 비율로 정합니다. 새 틀은 `python3 gtest.py soc2 300`처럼 먼저 여러 번 뽑아 봅니다.
- 모든 문항에는 난도·유형·단원이 있고, 화면에는 `app/js/ui.js`의 `tags`로 이름표와 함께 표시합니다(풀이·해설·모의고사·문제은행·복습). 유형과 단원이 같은 말이면 자동 검사(`core.check`)에서 걸립니다. 영어의 단원은 `core.ENG_UNIT`이 유형에서 정합니다.
- `REPORT.md` 전 문항 자동 검사 결과. `python3 suneung/gen/audit.py`로 다시 만듭니다.

`app/data/`와 `build/`는 커밋하지 않습니다. 정답과 해설(`a-*.json`)은 문항(`q-*.json`)과 파일이 나뉘어 있어, 채점할 때만 받습니다.

같은 문항인지는 지문·발문·그림과 정답이 같은지로 가립니다(오답 숫자나 〈보기〉 진술 순서만 바뀐 것은 같은 문항으로 보고 버립니다).

문항은 모두 자체 출제이고 기출문제가 아닙니다. 지문 가운데 출처가 적힌 것은 저작권 보호 기간이 끝난 작품을 발췌해 다듬은 글입니다. 난도는 잠정이며 교과 교사의 검수는 거치지 않았습니다. 근대 소설·수필(`gen/kor_public.txt`)은 위키문헌 수록 원문에서 구간을 그대로 잘라 왔고, 근대 시(`gen/kor_verse.txt`)는 맞춤법만 요즘 식으로 옮겼습니다.
