# 걸어보기 간판의 상표 그림

2026-12-30 사용자 요청: "로고그림은 내가 허가를 받을거니까 실제 그대로 적용해줘". 걸어보기·동네 디오라마의 가게 간판에만 씁니다.

- 그림 판 `public/street/logos.webp`, 자리표 `src/data/brandLogos.json`, 목록 `scripts/street/logoList.mjs`
- 다시 만들기: 원본 그림을 한 폴더에 모으고 `node scripts/street/logos.mjs <폴더>` (원본은 저장소에 두지 않음)
- 출처의 '퍼블릭 도메인'·CC0는 **저작권** 표시일 뿐 상표 사용 허가가 아닙니다. 아래 회사마다 허가가 필요합니다.

## 급히 빼야 할 때

`src/components/map/street/signStyle.ts`
- 하나만: `LOGO_OFF`에 그 말을 적음 (예: `["STARBUCKS"]`) → 그 가게만 글자 간판
- 모두: `LOGO_ON = false`

## 새 로고를 넣을 때

허가를 받으며 회사에서 받은 CI 파일(svg나 큰 png)이 있으면 그것으로 바꾸는 것이 가장 정확합니다. `logoList.mjs`에 한 줄 적고 다시 만들면 됩니다.

## 허가를 받을 곳

