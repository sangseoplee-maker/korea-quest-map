# 걸어보기 거리 자산 (public/street/)

걷기를 시작할 때만 받는 파일입니다 (합계 약 5.9MB, 강원·제주는 0.6MB 더. 지도만 볼 때는 받지 않음).

| 파일 | 내용 | 만든 방법 |
| --- | --- | --- |
| `ground-c/n.webp` | 바닥 8가지 (아스팔트·보도블록·판석·전돌·콘크리트·돌판·잔디·마사토) 색 / 요철·거칠기 | `scripts/street/textures.py` (numpy로 계산해서 그림) |
| `wall-c/n.webp` | 벽 10가지 (붉은·상아 벽돌, 석재 판, 노출 콘크리트, 사괴석, 전돌, 나무널 등) | 위와 같음 |
| `win-c/m.webp`, `shop-c/m.webp` | 창 12가지, 가게 앞면 12가지 색 / 유리·불빛 자리 | `scripts/street/windows.py` (PIL로 그림) |
| `room.webp` | 유리창 안으로 보이는 가게 속 8가지 | `scripts/street/interiors.py` (블렌더로 직접 만든 방을 렌더) |
| `kit.pack`, `leaf.webp` | 차·나무·거리 물건 모형과 잎 그림 | `scripts/street/kit.py` (cars·trees·props.py) |
| `folk.pack`, `folk-c.webp` | 거리 행인: 참고 사진 여섯 사람(여 셋·남 셋)의 머리·윗옷·바지 (섞어 입혀 여러 사람으로), 한복·도포 몸, 모자·안경·마스크. 여섯 얼굴은 눈·코·입 자리와 살빛을 맞춰 두어 앱이 섞어 씀 | `scripts/street/folk.py` (folkhead·folkbody·folkface·folkwear.py, 한복 몸은 `robes.pack`), 막대를 감아쥔 손은 `scripts/street/griphand.py` |
| `walk.pack` | 거리 사람들의 걸음 14가지·선 자세 9가지 표 (아바타 걸음을 미리 셈한 것, 0.14MB) | `node --experimental-strip-types scripts/street/walk.mjs` |
| `coast.pack`, `leaf-coast.webp` | 강원·제주만: 야자·동백·억새·유채·감귤, 갯바위·테트라포드·고깃배·돌하르방 | `scripts/street/coast.py` |
| `goods-c1·c2/n1·n2.webp`, `market.pack` | 재래시장이 있는 지역만(약 2.9MB): 쌓인 물건 78종 색 / 요철·높이, 상인이 덧입는 조끼·앞치마·토시·장화(몸은 folk.pack) | `scripts/street/goods.py`, `scripts/street/market_people.py` |
| `me/face-<id>.*`, `me/own-<id>.*`, `me/m-·f-*.pack`, `me/hair.webp` | 내 아바타 (얼굴 6명과 그 머리·머리 모양·옷·소품이 조각마다 따로, 고른 것만 받음) | `scripts/street/human.py`, 우산 쥔 손은 `griphand.py` (faces·face·photo·photohair·photowig·groom·hair·mhbase·people.py) |
| `me/p-<id>.webp` | 얼굴 고르기 칸의 작은 사진 6장 | `scripts/street/portraits.mjs` (앱의 스튜디오 미리보기로 찍음) |

## 출처

- 내 아바타의 얼굴·손 바탕 모양만 MakeHuman/MPFB2의 CC0 1.0 자료(PyPI `anny` 0.6.2에 든 `data/mpfb2`)에서 가져와 비율을 섞은 것입니다. 얼굴 6명의 살결·머리 그림은 앱 주인이 쓰도록 준 참고 사진(앞·옆·뒤)에서 옮겼고, 눈·옷·동작은 직접 만들었습니다.
- 거리 행인 여섯 사람의 얼굴·머리·옷 그림은 앱 주인이 쓰도록 준 참고 사진(앞·옆·뒤)에서 옮겼습니다. 손 모양은 위의 CC0 자료, 몸·옷 모양은 직접 만들었습니다.
- 그 밖에는 모두 이 저장소의 스크립트로 직접 만든 것입니다. 사진, 스캔, 내려받은 모형, 거리뷰 이미지는 쓰지 않았습니다.
- 재래시장의 물건·간판·문 모양은 한국관광공사·위키미디어 공용의 시장 사진을 눈으로 보고 새로 지은 것입니다 (사진을 무늬로 쓰지 않음).
- 길거리 간판의 가게 이름은 `public/signs/`(OpenStreetMap, ODbL + 우리 지도의 공공자료 핀)에서 옵니다. 체인 가게의 상표 그림은 `logos.webp`(출처·허가 목록 `docs/brand-logos.md`). 재래시장 안 간판 이름(`market/board.ts`)은 지어낸 것입니다.
- `fonts/*.woff2`: Google Fonts의 SIL Open Font License 1.1 글꼴 27종에서 간판에 쓰는 글자만 남긴 것 (`scripts/street/signfonts.py`에 원본 이름, 라이선스 `fonts/OFL.txt`).
- 거리 모양(길·건물 바닥·녹지)은 앱이 이미 쓰는 OpenStreetMap 자료(`public/areas/`)에서 셈합니다.
- 은행나무길과 궁궐 돌담 등 거리 성격은 서울시 "내 손안에 서울" 글(2019918, 2000609)을 참고했고, 바닥 색 같은 세부는 흔한 모습으로 정한 것입니다 (현장 실측 아님).

다시 만들기: `python3 scripts/street/textures.py && python3 scripts/street/windows.py && python3 scripts/street/interiors.py && python3 scripts/street/kit.py && python3 scripts/street/coast.py && python3 scripts/street/goods.py && python3 scripts/street/market_people.py`
(numpy·Pillow·bpy 필요)

거리 행인: `FOLK=<사진 맞춘 값 폴더> MH_DATA=<anny/data> python3 scripts/street/folk.py` (참고 사진과 맞춘 값은 저장소에 넣지 않음, 1분 안쪽)

내 아바타: `pip download anny==0.6.2 --no-deps`로 받은 묶음을 풀고 `MH_DATA=<푼 곳>/anny/data`를 주고 `python3 scripts/street/human.py face km4 kf4 …`(얼굴), `… human.py male`·`… human.py female`(몸·머리·소품·옷, 뒤에 `hair_long`처럼 하나만도 됨), `… human.py atlas`(머리카락 그림). 얼굴이나 머리를 고치면 `node scripts/street/portraits.mjs`로 사진도 다시 찍기
