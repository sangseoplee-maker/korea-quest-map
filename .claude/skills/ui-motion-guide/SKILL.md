---
name: ui-motion-guide
description: 서울 퀘스트 맵 화면의 움직임·손짓·화면 전환을 만들거나 고칠 때 먼저 읽는 길잡이. 어떤 스킬(Emil Kowalski, GSAP, Motion, React View Transitions)을 언제 쓰는지와 3D 지도 때문에 지킬 것을 정리함. "UI 이쁘게", "부드럽게", "애니메이션", "전환 효과", "손맛" 요청에 사용.
---

# 화면 움직임 길잡이

사용자가 참고하라고 한 스킬 묶음을 이 앱에 맞춰 쓰는 순서. 스킬 본문은 참고 자료이고, 부딪히면 CLAUDE.md와 사용자 말이 먼저.

## 무엇을 언제

| 하려는 것 | 스킬 |
| --- | --- |
| 화면 다듬기, 움직일지 말지·곡선·길이 정하기 | `emil-design-eng`, `animate` |
| 올라오는 창·카드 넘기기·끌어 닫기 | `gestures` |
| 휴대폰 앱처럼(누름 반응, 눌림 자국, 안전 영역) | `mobile-native` |
| 여러 개가 함께 움직임 | `choreograph` |
| 글자·숫자·사진이 늦게 떠서 밀림 | `fix-layout-shift` |
| 끊김 | `animation-performance`, `gsap-performance` |
| 다 만든 뒤 검사 | `review-animations` (사용자가 부를 때만 자동 실행됨. 기준은 `STANDARDS.md`를 읽어 씀) |
| 목록 → 자세히, 같은 그림이 이어지는 전환 | `vercel-react-view-transitions` |
| 순서가 긴 연출(인트로, 도장 찍기, 축하) | `gsap-core`, `gsap-timeline`, `gsap-react`, `gsap-plugins` |
| 용수철 느낌, 중간에 끊기는 손짓 | `motion-animate` |

## 도구 고르는 순서

1. CSS transition·`element.animate()` — 지금 앱이 쓰는 방식. 대부분 이걸로 충분함.
2. React `<ViewTransition>` — 새로 설치할 것 없음(React 19.3·Next 16.4에 들어 있음, `experimental.viewTransition` 표시는 넣지 않음).
3. Motion 또는 GSAP — 위 둘로 안 되는 곳이 실제로 있을 때 **하나만** 설치. 둘 다 넣지 않음. gzip 크기: gsap 코어 약 28KB.

## 기본 값

- 곡선은 이미 있는 변수를 씀: `--out`(나타남·누름), `--io`(화면 안 이동), `--sheet`(올라오는 창). `ease-in`은 쓰지 않음.
- 누름 100~160ms, 작은 것 150~250ms, 올라오는 창 500ms까지. 나가는 것은 들어올 때보다 짧게.
- `transform`·`opacity`(필요하면 `clip-path`)만 움직임. `transition: all` 금지. 너비·높이·위치 값은 움직이지 않음.
- 하루에 수십 번 하는 일(탭 바꾸기, 핀 누르기, 칩 고르기)은 거의 안 움직이게. 연출은 드문 순간(인트로, 도장, 쿠폰)에만.
- 바뀌는 숫자는 `font-variant-numeric: tabular-nums`.
- 동작 줄이기 설정에서는 이동만 없애고 짧은 흐려짐은 남김.

## 3D 지도 때문에 지킬 것

- `<ViewTransition>`은 문서 전체를 사진으로 찍어 바꿔 끼움. 도는 동안 지도가 멈춰 보이고 누르기도 막히므로 **지도 탭·걸어보기에는 쓰지 않음**. 관광정보·커뮤니티·내 정보 안에서만.
- GSAP·Motion은 매 프레임 자바스크립트로 움직이는 경우가 있어 지도 그리기와 시간을 다툼. 지도가 보이는 화면의 움직임은 CSS나 `element.animate()`로.
- 지도 위 판에 `backdrop-filter`나 큰 `blur()`를 움직이지 않음.
- 손짓을 더할 때 지도의 한 손가락 옮기기·두 손가락 기울이기와 겹치지 않는지 확인.
- 앱(Capacitor) 안 웹뷰에서도 확인. 데스크톱에서 부드러운 것은 증거가 안 됨.
