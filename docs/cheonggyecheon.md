# 청계천 (디오라마 보기 물길 + 디오라마 창 둘)

지도 디오라마 보기의 물길과 장소 카드 '디오라마로 보기' 창(`cheonggye-plaza`, `cheonggyecheon`)은 같은 도구(`src/components/map/cheonggyeStream.ts`)로 실물 크기로 짓는다.

## 근거 자료

| 무엇 | 출처 |
| --- | --- |
| 다리 순서·간격(m), 계단·경사로·징검다리·반차도·소망의 벽·패션무대 자리 | 서울시설공단 청계천 누리집 [청계천 안내도](https://www.sisul.or.kr/open_content/cheonggye/enjoy/guide.jsp?bridge=cheonggye), [안내 그림](https://www.sisul.or.kr/open_content/cheonggye/images/map2024.gif) |
| 다리 19곳의 폭·연장·모양 | 서울시설공단 [복원된 다리·조형물 소개](https://www.sisul.or.kr/open_content/cheonggye/intro/sculpture.jsp) (다리마다 사진 1~2장) |
| 청계광장 4m 두 단 폭포, 촛불분수, 팔석담 | 같은 누리집 청계광장 소개·사진 |
| 반차도 192m×2.4m, 소망의 벽 50m×2.2m | 내 손안에 서울 [청계천 볼거리](https://mediahub.seoul.go.kr/archives/153854) |
| 광통교 옛 돌·구조 | 한국민족문화대백과 [광통교](https://encykorea.aks.ac.kr/Article/E0005063) |
| 물길 줄기, 물·둔치·산책로 윤곽, 둘레 길·건물 윤곽 | OpenStreetMap (ODbL, `public/areas/*.json`) |

서울시설공단 청계천 누리집 자료에는 공공누리 출처표시 마크가 붙어 있다(출처: 서울시설공단 청계천). **사진은 모양을 맞춰 보는 참고로만 썼고, 재질이나 그림으로 넣은 사진은 없다.** 돌·물·잎·벽화·외벽 무늬는 모두 코드로 그린다. 간판에는 상호를 넣지 않는다.

## 자료 파일

- `src/data/cheonggye.json` — 기준점 `o`(위도·경도)에서 잰 미터.
  - `axis` 15m마다 `[x, z, 북쪽 옹벽, 남쪽 옹벽, 물 반너비, 북쪽 산책로 가운데, 남쪽 산책로 가운데|null]`. x·z는 기준점에서 잰 거리, 나머지는 물길 가운데에서 직각 거리. OSM 윤곽에서 뽑아 공단 자료의 다리 연장(옹벽 사이)과 1.5m 안팎으로 맞는 것을 확인함.
  - `br` 다리 `id, x(가운데), w(폭 = 물길 방향), l(연장), k(비스듬한 정도 tan), car(찻길)`.
  - `steps` 징검다리, `stairs`·`ramps` `[자리, 북 -1 / 남 +1]`. 안내 그림에서 다리와 다리 사이 비율로 읽음 → 수 m 오차 있음.
- `src/data/cheonggyeTown.json` — 디오라마 창 둘레 건물·길. `python3 scripts/cheonggye/town.py`로 다시 만듦.
- `public/models/lm/cheonggye.glb` — 다리 19곳. `python3 scripts/blender/cheonggye_bridges.py`(bpy)로 다시 만듦. 꼭짓점 색 = 구운 그늘(AO), 재질은 이름으로 `cheonggyeBridges.ts`에서 붙임.

## 직접 만든 도구 (다른 곳에도 쓸 수 있게 따로 뗌)

- `map/fx/streamWater.ts` 물 흐름 셰이더: 물길을 따라 흐르는 물결(두 장을 엇갈려 섞음), 물가는 느리고 얕게·가운데는 빠르고 짙게, 징검다리 아래 흰 물살, 낮은 눈높이에서는 물가 벽·풀이 비침.
- `map/fx/stoneWall.ts` 돌벽 생성기: 돌마다 너비·색이 달라 길게 이어져도 되풀이되지 않음, 갓돌 아래 빗물 자국, 물가 이끼, 멀면 줄눈을 평균색으로 흐림, 밤에 아래에서 비추는 빛.
- `map/carve.ts` 바닥 도려내기: 땅·길·녹지 메시에서 물길 자리를 실제로 잘라 냄(그림자·틈 그늘도 맞음).

넣고 뺀 화면 비교: 콘솔에서 `window.__cgPlain = "water stone"`(빼기) 뒤 지역을 다시 열면 무늬 그림만 쓰는 예전 방식으로 그림. 빈 값이면 셰이더.

## 확인하지 못해 넣지 않았거나 어림한 것

- 넣지 않음: 청계광장 1/100 미니어처, 구간별 분수(세운 고사분수 등), 디지털 시설, 세운 공중보행교, 빨래터 — 정확한 자리·크기를 자료로 확인하지 못함.
- 어림: 옹벽 높이(길에서 산책로까지 약 4.6m로 고르게), 둔치 높이, 가로수 간격, 다리 난간 세부 치수, 반차도 그림(행렬 느낌만), 건물 높이(지역 자료의 추정값)와 외벽 무늬.
- 공단 사진은 대부분 복원 직후 모습이라, 그 뒤 바뀐 시설은 다를 수 있음.
