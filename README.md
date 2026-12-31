# 마이투어맵 (Korea Quest Map)

게임처럼 탐험하는 서울 관광지도. 외국인·내국인 여행자를 위한 4개 국어(한국어·English·中文·日本語) 베타 버전입니다.

## 핵심 방식

- **미리 만든 지역 지도**: 실시간 지도 서버를 쓰지 않습니다. OpenStreetMap 데이터를 지역별로 한 번 받아 작은 JSON으로 만들어 두고, 앱이 그것을 3D 디오라마로 그립니다. 지도 비용 0원.
- **뷰 4종**: 아이소메트릭 · 조감도 · 애니메이션(움직이는 차·구름) · 미니어처(틸트시프트).
- **3D 랜드마크**: 경복궁, 광화문, 북촌, N서울타워, 명동성당, 롯데월드타워, 63빌딩 (로우폴리, 이후 glTF 모델로 교체 예정).
- **게임 요소**: 관광지 스탬프, XP·레벨 (현재는 기기에만 저장되는 데모).

## 지역 (src/data/areas.json)

경복궁·북촌·인사동 / 명동·남산 / 홍대·연남 / 성수·서울숲 / 잠실·롯데월드 / 여의도·한강

지역을 추가하려면 `areas.json`에 경계(bbox)를 넣고 푸시하면 됩니다. GitHub Actions가 지도 데이터를 자동으로 만들고 사이트를 다시 배포합니다.

## 개발

```bash
npm install
npm run dev                         # http://localhost:3000
node scripts/build-areas.mjs        # (선택) 로컬에서 지도 데이터 생성
```

지도 데이터가 없으면 자동으로 샘플 지도가 표시됩니다.

## 자동화

| 워크플로 | 하는 일 |
| --- | --- |
| `Build area maps` | OpenStreetMap에서 지역 데이터를 받아 `public/areas/*.json`으로 커밋 |
| `Build places (TourAPI)` | 매일 새벽 TourAPI 관광지·관광음식 정보를 받아 `public/places`, `public/foods.json` 갱신 (앱은 실시간 호출 안 함) |
| `Deploy to GitHub Pages` | 정적 사이트 빌드 후 GitHub Pages에 배포 |

## 구조

- `src/components/map/SceneController.ts` — three.js 3D 엔진 (카메라, 뷰, 렌더링)
- `src/components/map/landmarks.ts` — 랜드마크 모델
- `src/components/QuestMap.tsx` — 화면 UI (핀, 설정, 방위표시, 상세 패널)
- `src/lib/places.ts` — 관광지 샘플 데이터 (이후 TourAPI로 교체)
- `scripts/build-areas.mjs` — 지도 데이터 생성기

지도 데이터 © OpenStreetMap 기여자 (ODbL).

## 권리

이 저장소는 오픈소스가 아닙니다. 허락 없이 복제, 수정, 배포, 재사용할 수 없습니다([LICENSE](LICENSE)). 아래 무료 자료와 OpenStreetMap에서 온 지도 데이터는 각각의 조건을 따릅니다.

## 사용한 무료 자료
- 나무 3D 모델: [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) — CC0 (public/models/nature.json 로 변환, 원본 라이선스 public/models/KENNEY-LICENSE.txt)
