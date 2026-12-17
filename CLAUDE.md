@AGENTS.md

# 서울 퀘스트 맵 (korea-quest-map) — 작업 안내

게임풍 3D 관광지도 웹앱(서울·부산). 배포: https://sangseoplee-maker.github.io/korea-quest-map/ (ko/en/zh/ja)

## 사용자와 일하는 방식
- 작업 설명·진행 상황·최종 보고는 **모두 한국어**로. 짧게 결과 위주.
- 사용자는 개발을 전적으로 맡김. 요청이 분명하면 묻지 말고 바로 만들고, 빌드·시험 후 main에 푸시해 배포까지.
- API 키를 채팅에 붙여 달라고 하지 말 것. 키는 GitHub 저장소 비밀값(Settings › Secrets › Actions) 또는 Supabase Edge Function 비밀값에만.

## 구조
- Next.js 16 정적 내보내기(trailingSlash, basePath) + React 19 + three.js. `npm run build` → `out/`
- `src/app/[locale]/page.tsx` 본 지도 앱(`src/components/QuestMap.tsx`, 매우 큼)
- `src/app/[locale]/app|app-b|app-c` 앱 시안 A(탭형)·B(친화형)·C(카드 퀘스트). 더미 상태는 `src/lib/protoStore.ts`(localStorage `kqm-proto-v2`)
- `src/app/biz` 가맹점 콘솔, `src/app/admin` 관리자 콘솔 (`src/components/console/*`)
- 3D: `src/components/map/SceneController.ts`, 랜드마크 모형 `landmarks.ts`, 밝기 `environment.ts`
- 그리기 횟수: 만지거나 카메라가 움직이는 동안(+1.5초)·자동 회전·아바타 걷기·불꽃놀이는 매 프레임, 가만히 두면 초당 12장(비·눈 올 땐 24장) — `SceneController.loop`의 `wake()`·`busy()`·`watchCamera()`. 장면을 바꾸는 새 기능이 즉시 보여야 하면 `wake()` 호출
- 지역 데이터(`public/areas/*.json`)의 `u` 토지 용도·`p` 지상 주차장·`q` 광장은 빈터 바닥 무늬로 그림(`addGroundZones`)
- 실사 화풍 건물(`map/facade.ts`): 높이·바닥 모양으로 종류(사무 콘크리트·유리 고층 커튼월·벽돌 빌라·아파트·저층 상가)를 나누고 셰이더로 벽면(창틀·창살·창턱·블라인드, 벽돌 줄눈, 발코니 난간, 1층 가게 유리·간판 띠, 빌라 필로티, 옥상 난간·두겁, 빗물 얼룩, 밤 불빛) — 꼭짓점 속성 `aBld`=(종류, 바닥, 높이). 멀면 잔무늬를 픽셀 크기(fwidth)로 흐림. 옥상 초록 방수 페인트·계단실·물탱크·실외기(`RoofProps`, 인스턴싱). 겹친 OSM 건물 벽 깜빡임 막으려 건물마다 바닥을 몇 cm 안으로
- 화풍 '동화 애니'(키 toon, 예전 만화풍 자리): 유럽 옛 시가지처럼 회벽·박공지붕·굴뚝(`addTaleHouses`), 깊은 하늘색·짙은 숲, 옅은 연필 선. 특정 작품 이름은 쓰지 않음
- 나무 모델: Kenney Nature Kit(CC0)을 `public/models/nature.json`으로 바꿔 씀(`map/nature.ts`, 화풍별 종류는 `treeSet`). 화면 효과(설정 '화면 느낌': 기본·은은한 빛, 기본값 은은한 빛)는 블룸, 고품질 효과 켤 때만. 수채화 효과는 흐릿하다고 해서 뺌. '효과 더하기'(설정, 각각 켜고 끔): 또렷하게·건물 틈 그늘(GTAO)·구름 그림자·햇살 빛줄기·반짝이는 물결·미니어처·만화 셀 그림자 + 색감 필터 — `map/fx.ts`, `SceneController.setFx`
- 큐레이션 데이터: `src/lib/places.ts`(장소), `foodStreets.ts`, `courses.ts`, 지역 경계 `src/data/areas.json`
- 부산: areas.json에서 `city: "busan"`인 지역 17곳(해운대·광안리·남포·감천·태종대·범어사 등). 지역 고르기는 서울/부산 탭(`src/lib/cities.ts`), 위치 지도·날아들기는 도시 윤곽(부산 `src/lib/busanShape.ts` = OSM 육지 ∩ 부산시 경계). 관광공사 수집은 지역의 도시 코드(서울 법정동 11·지역 1, 부산 26·6), 날씨 `weather.json`의 `cities.busan`. 서울 전용(실시간 도시데이터 혼잡 토글·서울 축제 칩·한강)은 부산에서 숨김. 부산 큐레이션 장소 좌표는 관광공사 공공데이터
- 궁궐·종묘·왕릉 경내: build-areas가 OSM `historic=palace|tomb`·`castle_type=palace`·이름(경복궁·창덕궁·창경궁·덕수궁·경희궁·운현궁·종묘, OSM 경복궁은 historic=palace가 아님) 다각형을 `h`로 넣고, 앱은 그 안에 통째로 든 전통건축 아닌 건물(b[1]=0) 중 바닥 3000㎡ 넘는 큰 현대 건물(박물관 등)은 빼고 나머지(OSM 전각은 building=yes뿐이라 현대식 상자로 그려지던 것)는 전통건축(한옥 지붕·낮은 높이)으로 그림(`dropModernInHeritage`, 경복궁 안에 현대식 상자가 서 있던 것)
- 바다: build-areas가 OSM 해안선(natural=coastline, 육지가 왼쪽)을 지역 네모로 잘라 둘레를 시계 방향으로 이어 바다 다각형(`w`)을 만들고, 네모 안 섬 고리는 `l`(바다 위 땅), 모래사장(natural=beach)은 `u` 종류 6
- 강원 동해안: areas.json에서 `city: "gangwon"`인 지역 16곳(화진포·송지호·청간정·아바이마을·속초·울산바위·설악동·오색·낙산·하조대·죽도·주문진·경포·안목·강릉 시내·정동진). 도시 탭 '강원 동해안', 윤곽 `src/lib/gangwonShape.ts`(OSM 시군 경계), 관광공사 코드 법정동 51(강릉 150·속초 210·고성 820·양양 830)·지역 32, 날씨 `cities.gangwon`(강릉 격자·영동 미세먼지)
- 실제 지형(DEM): areas.json의 `dem: true` 지역은 build-areas가 AWS Terrain Tiles(terrarium z14)로 높이 격자 `e = [열, 행, ...미터]`(북→남, 서→동)를 넣음(`scripts/lib/dem.mjs`). 앱은 `map/terrain.ts`로 지형 메시 + 땅 그림(숲·모래·물, 가파른 곳 화강암, 산 위 기본 숲빛), 길·나무는 지형 위로. 울산바위 봉우리 줄·산비탈 바위 무더기는 `map/granite.ts`. 건물이 없어도 `e`가 있으면 실제 지도(샘플 지도로 안 바꿈). 출처 표기 '지형: Mapzen·AWS Terrain Tiles'
- 강원 명소 실물 크기 모형(`map/sights.ts`, DEM 지역만): 청간정·경포대·죽도정(팔작 누각, dioramaKit 지붕·기둥), 의상대·하조대·영금정(육각정), 신흥사 통일대불(청동 좌불)·낙산사 해수관음(입상, 바다 쪽), 흔들바위·비선대 너럭바위, 주전골·천불동 입구 비탈 바위벽, 하조대 바위섬 소나무. 근처 OSM 건물 상자는 지우고(`sightClears`) 핀은 모형 위로. 권금성·공룡능선·울산바위 봉우리는 `map/granite.ts`. 실제 지형 지역은 카메라가 바라보는 점을 땅 높이에 맞춤(`updateCamera`). 시험: `?debug3d`면 `window.__kqmCtrl`(focusAt·viewHGoal)
- 해수욕장 물가: 모래사장(u 6)이 물과 닿는 곳에 밀려오는 파도 거품 띠·젖은 모래(`map/shore.ts`)
- 장소 카드 'AI에게 물어보기'(`AskAI.tsx`): ChatGPT·Claude·Perplexity 링크에 장소 정보·맞춤 일정 질문을 실어 보냄(우리 서버로 AI 호출 없음), 복사 버튼
- 지역 순서 = areas.json 순서(지역 고르기 목록). 스크립트의 `areaOf`는 첫 번째로 맞는 지역에 넣지만, 앱은 지역끼리 겹친 곳의 장소·카페·공연장·행사를 지도 네모(bbox) 안이면 양쪽 지도에 다 보여 줌(`inBbox`)
- 생성 데이터(`public/*.json`, `public/areas`, `public/places`)는 GitHub Actions가 만듦 — 손으로 고치지 말 것

## GitHub Actions
- deploy.yml: main 푸시·데이터 갱신 후 자동 배포 (수동: Actions › Deploy to GitHub Pages › Run workflow)
- build-places(하루 2번, TourAPI) · build-events(3시간) · build-areas(areas.json 바뀌면) · build-venues · build-city-places(주 1회, 서울 실시간 도시데이터 장소 + SEOUL_KEY를 OIDC로 citylive에 전달)
- 카페(☕)는 먹거리와 따로: 관광공사 cat3 A05020900(build-places), 카카오 CE7, 이름 규칙 `CAFE_NAME`(places.ts). 미쉐린·먹자골목은 먹거리 그대로
- build-cafes(주 1회, 번역 키 사용): OSM 카페·빵집(프랜차이즈·스터디카페 제외, 지역당 45곳) → `public/cafes.json`, 외국어 이름은 OSM → `src/data/cafeNames.mjs`(직접 옮긴 이름) → DeepL/Google(키 있을 때) → 영어 로마자. 새 카페는 report의 romanized 목록을 보고 cafeNames에 보충
- build-restaurants(주 1회, 번역 키 사용): OSM 식당(amenity=restaurant, 프랜차이즈·구내식당·카페 제외, 한식·외국어 이름 우선, 지역당 60곳) → `public/restaurants.json` → 먹거리 핀(이미 있는 관광공사·미쉐린 핀과 겹치면 뺌). 외국어 이름은 `src/data/restaurantNames.mjs` → 번역기 → 로마자. 캐치테이블 같은 업체 목록은 긁지 않음
- build-hangang(주 1회·목록 바뀌면, 키 없음): 한강공원 11곳(`src/data/hangangSpots.mjs`, 도시데이터 공원 코드)의 사람 많이 모이는 곳(OSM 이름 매칭) + 공원 안 편의점(OSM) → `public/hangang.json`. 앱은 모이는 곳 핀(👥)에 공원 실시간 붐빔 점·카드 문구, 편의점 🏪(편의 칩). 못 찾은 곳은 `scripts/hangang-report.json` → 이름 보충. Overpass 실패 공원은 지난 결과 유지. 한강공원 지역: yeouido·banpo·jamwon·yongsan(이촌)·ttukseom·jamsil·gwangnaru·mangwon·yanghwa·nanji·gangseo
- build-souvenirs(주 1회, 키 없음): OpenStreetMap 기념품 가게 + `src/data/souvenirShops.mjs` → `public/souvenirs.json`(🎁 기념품샵 칩). 박물관 굿즈샵은 `src/lib/goods.ts`
- build-michelin(매달·명단 바뀌면, 키 없음): `src/data/michelin.mjs`(미쉐린 가이드 서울 스타·빕 구르망 공식 발표 명단을 옮겨 적은 이름·등급·요리) → OSM 식당 점과 이름으로 맞춰 `public/michelin.json`(🎖️ 미쉐린 칩·핀 배지). 못 찾은 곳은 `scripts/michelin-report.json` → 명단에 addr/near/at 보충. 부산 항목은 `city: "busan"`(부산 네모 안 OSM 점과 맞춤). 미쉐린 사이트는 봇 검사가 있어 긁지 않음, 새 판이 나오면 발표 기사로 명단 갱신
- build-legacy(매달·명단 바뀌면, 키 없음): '방문할 가치' 명단 → `public/legacy.json`(🏅 방문할 가치 칩 = 미쉐린 + 아래 전부, 핀 배지·카드 줄). 백년가게 💯(data.go.kr 파일 15132695를 받아 서울·부산·강원 동해안(강릉·속초·양양·고성), 주소 → OSM, 같은 도시 OSM 점만), 서울미래유산 노포 🏛️(`src/data/heritageFood.mjs`), 서울미식 100선 🍽️·카페·디저트 50선 🍰·아시아 50 베스트 🏆(`src/data/gourmetLists.mjs`, 발표 기사·공식 순위를 옮겨 적음). 못 찾은 곳은 `scripts/legacy-report.json`. 블루리본·잡지 맛집 기사·캐치테이블은 긁지 않음(공개 자유 아님), 노점은 공개 선정 명단 없음
- build-localpicks(주 1회, 네이버·다음 검색 키): 지역마다 '현지인 맛집·로컬·찐맛집·노포·맛집 리스트' + '맛집 디시/클리앙/뽐뿌/보배드림/에펨/더쿠'를 공식 검색 API로 찾아, 우리 지도 식당 이름(OSM 식당·관광공사·미쉐린·방문할 가치)이 나온 글을 셈(커뮤니티 3·카페 2·블로그 1, 현지인 말 +1, 광고 제외) → `public/localpicks.json`(🗣️ 현지인 추천 칩·핀 배지·카드 글 링크 3개). 식당이 3곳 넘게 나온 글은 '이 동네 맛집 정리 글'(지역당 5개). 커뮤니티 게시판은 직접 긁지 않음(약관), 본문 저장 안 함, 제목·주소·날짜만
- 장소 상세(build-details, TourAPI): 개요·홈페이지 + 남은 국문 한도로 소개정보 detailIntro2(이용 시간·쉬는 날·요금·주차·대표 메뉴 → `i`, 강원 먼저). 장소 파일의 `ct`(콘텐츠 종류)가 필요. 카드 `PlaceInfo`에 표시. 관광공사 다른 서비스(고캠핑·두루누비·반려동물·무장애·사진·연관 관광지·오디)는 TOURAPI_KEY 활용 신청이 안 돼 403
- 먹거리 칩 줄의 'N 네이버 맛집 ↗'·'K 카카오 맛집 ↗'은 그 지도 앱 검색을 바로 여는 링크(저장 없음)
- build-wikivoyage(주 1회, 키 없음): 영어 위키보야주(CC BY-SA 4.0) 서울·부산 구별 문서 + 지역 가운데 10km 문서의 장소 목록 틀(see·do·eat·drink·buy, 좌표 있는 것)을 지역 네모 안만 → `public/wikivoyage.json`, 우리 장소(관광공사·큐레이션·OSM 식당·카페)와 200m 안 이름으로 짝지어 한글 이름(`ko`)을 붙여 둠. 장소 카드 '🌍 외국인 여행자 시각'(`TravelerView.tsx`): 위키보야주 소개(문서 링크·라이선스·번역 링크) + 'Google 영어 리뷰 보기'(누를 때만 Places 검색 language=en, 저장 안 함, 작성자·Google 표시, 원문이 한국어가 아닌 리뷰 먼저). 트립어드바이저는 Content API 키가 있어야 함(긁기 금지)
- 검색 바로가기(`src/lib/searchCmds.ts`): '미쉐린 한식'·'빕 구르망'→미쉐린 목록·칩, '구글'→구글 평점 맛집, '오늘 공연'·'요즘 인기'·'제보'·'카페' 등→패널·칩. 빈 검색창에 추천 칩
- 실시간 소식 띠(`LiveTicker.tsx`): 지도 아래 가운데, 제보·오늘 공연/축제·새 장소(🆕)·인기(🔥)를 6초마다 돌리고 그 핀을 통통 튀게. 카드·패널 열리면 숨김. 보기: 한 줄(기본)·6줄·접기(작은 버튼으로 다시 펼침), localStorage `kqm-ticker`
- 도시 대형 축제(`src/lib/festival.ts`, 예: 서울윈터페스티벌): 일정은 `featuredEvents.json`(서울시 발표) + 발표 밖 행사(신세계 본점 외벽 미디어 쇼 등 EXTRA_EVENTS), 행사장·연출은 FESTIVALS. 기간(시작 2주 전~끝) 동안 왼쪽 위 ❄️ 칩 → 축제 패널(행사장별 오늘 진행·D-n, 지도에서 보기), 진행 중 행사장 핀 파란 빛·아이콘 배지, 지역 고르기 ❄️, 3D 연출(`map/festivalFx.ts`: 청계천 물 위 등불, 미디어 쇼 빛기둥, 스케이트장, 트리 — 오늘 하는 행사만)
- 지도 바깥 '안개 낀 땅'(`map/fogLand.ts`): 바깥으로 옅은 회색 땅, 경계 안개 벽·안쪽 가장자리 바램, 미니어처 보기에선 숨김. 그 위에 '회색 도시'(`map/outerCity.ts`): 바깥 1.1km 둘레의 실제 건물(상자)·길·물·녹지를 색 없이 회색으로, 멀수록 낮아지며 안개에 묻힘. 데이터는 build-areas가 만드는 `public/areas/ring/<id>.json`(없으면 이웃 지역 지도로 대신), 지역 지도가 뜬 1.2초 뒤에 받음. 바깥 위에 이웃 지역 이름표(`edgeTags`, 1.5km 안 최대 6곳, 누르면 그 지역으로)
- 지역 고르기 연출(`AreaFlyIn.tsx`): 지역 고르기·이웃 지역 이름표로 지역을 바꿀 때만, 서울 그림 → 고른 지역 반짝·이름 → 확대하며 3D로(약 2.3초, 누르면 건너뜀, 동작 줄이기면 짧게). 3D 카메라는 `SceneController.dive()`로 하늘에서 돌며 내려옴(그림이 덮고 있는 1.5초 뒤)
- 보기 목록: 디오라마(기본·맨 앞, 실사 화풍)·아이소·조감도·애니메이션 (미니어처는 뺌, 저장된 mini는 dio로, 예전 설정은 `viewV` 1회 이전으로 디오라마). 손짓은 모든 보기에서 구글 지도처럼: 한 손가락·왼쪽 끌기 = 옮기기, 벌리기 = 확대, 두 손가락 비틀기 = 돌리기, 두 손가락 나란히 위아래 밀기 = 기울이기(`tiltElev`, 6°~86°, 정사영 보기는 14°부터, 보기를 바꾸거나 처음 시점이면 그 보기 기본값; `moveGesture`의 mode 0→1 확대·돌리기 / 2 기울이기: 처음 14px·비틂 0.09rad까지 기다렸다가 두 손가락이 같은 쪽 위아래(세로가 가로의 1.6배, 느린 손가락도 빠른 쪽의 35%↑)이고 벌림이 작으면 기울이기, 아니면 확대·돌리기. 확대·돌리기로 정해진 뒤에도 두 손가락이 같이 26px 넘게 위아래로 가고 벌림·비틂이 작으면 기울이기로 바꿈(그동안 돈 것·확대는 되돌림), 비틂 0.04rad 안은 돌리지 않음, 모드가 정해질 때 기준을 다시 잡아 튀지 않게(`baseGesture`), 두 손가락 처리는 화면 한 장에 한 번(`queueGesture`, rAF)), 마우스 오른쪽·Shift 끌기 = 돌리기+기울이기. 사용법(`MapGuide.tsx`)·안내 문구도 이 기준
- 메뉴 숨기기(네이버 지도처럼): 지도 빈 곳을 한 손가락으로 톡(`SceneController.onTap`, 두 번 톡톡 확대와 안 겹치게 330ms 뒤, 터치만) → 카드·창이 열려 있으면 닫고, 아니면 `hudOn` 뒤집기. 숨길 때 남는 것: 지역·검색·언어 줄(`keepRow`·`keep`), 나침반, 오른쪽 아래 ☰(누르면 메뉴 다시). 첫 화면 메뉴는 작게 줄여 휴대폰 지도 면적 75% 이상
- 디오라마 보기의 지도 바깥은 아이소 보기와 같음(회색 땅 `fogLand`·회색 도시·하늘, 흙 단면 받침 없음) — 책상 배경은 `deskLike`(미니어처만)
- 내 정보(AccountPanel `extra`)의 '⭐ 내 스탬프'(`StampLog.tsx`): 찍을 때 localStorage `kqm-stamplog`에 이름·지역·날짜(로그인하면 `profiles.stamp_log` jsonb와 합쳐 다른 기기에서도, 같은 곳은 먼저 찍은 때), 최근 것 먼저, 누르면 그 지역·장소 카드로(`openStamp`). 예전 스탬프는 큐레이션 장소 이름으로 '지난 기록'
- 장소 카드 닫기 ✕는 스크롤해도 위에 붙어 있음(`.detail > .x` sticky). 캐치테이블 예약 링크는 없앰
- 장소 카드 '걸어보기'(동네 디오라마·평점 보기와 한 줄)(`walkAtPlace`): 디오라마 보기로 바꾸고(다른 지역이면 그 지역을 열고) 그 장소 앞 길에서 골목 걷기, 얼굴은 장소 쪽(`setWalk(true, {lat, lon, look: true})`)
- 지도 보기 '디오라마'(`ViewMode` dio, 설정 › 보기, 고르면 실사 화풍으로): 지역 지도 위 실제 위치에 정밀 모형(실물 크기, `map/dioramaAll.ts`를 처음 고를 때 받음)을 놓고 근처 OSM 건물 상자·나무는 지움(`SceneController.placeDio`). 모형 가운데 땅 높이(`ground(0,0)`)를 지도 땅에 맞추고, 150m 넘는 납작한 바다판·땅판은 걷어내 실제 지도 바다·땅을 씀, 바닥 둘레 밖은 자름(재질 복제 후 clippingPlanes). 언덕(`hill`)·줄인 모형(`mini`)·강원 지형 명소(`sights`)는 원래 작은 랜드마크. 거리를 압축해 지은 모형(명동·홍대·성수, `noMap`)은 지도엔 놓지 않고 핀만(실제 OSM 거리 위에 엉뚱한 블록으로 얹혀서), '디오라마로 보기' 창에서만. 틸트시프트(주위 흐림)는 디오라마 보기·디오라마 창 모두 끔(언제나 또렷하게, '효과 더하기 › 미니어처'를 켜면 지도에만). 장소 카드의 '🏝️ 디오라마로 보기'(`DIORAMA_PLACES`, `DioramaView.tsx` 창: 낮·밤·자동 회전·사진 저장)도 그대로 둠. 모형은 위키미디어 공용 사진을 보고 칸 수·비례·색을 맞춤(`map/dioramaModels.ts`), 한옥 지붕(처마 곡선·추녀·기와골·단청)·석축·난간 등 도구는 `map/dioramaKit.ts`. 목록 `src/lib/diorama.ts`
- 골목 걷기(디오라마 보기의 '🚶 골목 걷기', `SceneController.setWalk`): 거리 높이 3인칭 — 아바타(실물 1.75m) 뒤 어깨 카메라, 조이스틱(`WalkPad.tsx`)·WASD/화살표·Shift 달리기·Esc 끝, 끌면 둘러보기, 휠로 카메라 거리. 입력은 카메라 기준, 카메라는 캐릭터 등 뒤로 천천히. 건물 바닥(20m 칸 색인)과 부딪히면 벽 따라 미끄러짐, 카메라도 벽에 막히면 당김. 걷는 곳 420m 안 건물 1층에 가게 유리창·간판·차양(가까운 5000칸, `buildStreetDress`), 길가 사람 최대 700명(`buildPeds`)·달리는 차(애니 층), 핀은 320m 안만. 시작 위치는 내 실제 위치(GPS, `startWalkHere`): 지금 지역 안이면 거기서, 다른 지역이면 그 지역을 열고 거기서, 지도 밖·위치 실패면 화면 가운데. 지도 끝 8m 안으로 걸어가면 이웃 지역 '→ ○○(으)로 계속 걷기' 버튼(`onWalkEdge`·`WalkNext`), 누르면 새 지역이 뜬 뒤 그 자리에서 이어 걷기(`walkNext` → `setWalk(true, at)`)
- 디오라마 3차(`map/dioramaModels2.ts`, 목록 `BUILD2`·`buildDioramaAny`): 창덕궁 인정전·창경궁 명정전(`throneHall`), 조계사, 보신각, 범어사(돌기둥 일주문), 해동용궁사(관광공사 소개대로 대웅전·굴법당·용왕당·범종각·사사자 석탑·해수관음대불·108계단·용문교), 부산타워, 감천문화마을(계단식 파스텔 집, 어린왕자 조형물은 작품 캐릭터라 그리지 않음), 광안대교, 롯데월드 어드벤처(서울·부산), 낙산사, 신흥사, 오죽헌, 선교장, 경포대·청간정·하조대·영금정. 정자·불상은 `sights.ts` 도구를 같이 씀. 새 모형은 이 파일에 넣고 `src/lib/diorama.ts`에 id 추가
- 디오라마 4차(`map/dioramaModels3.ts`, `BUILD3`, 찾기는 `map/dioramaAll.ts`): 선정릉·코엑스 별마당도서관·서울시청(물결 유리 새 청사)·서울중앙성원, 해운대·동백섬·태종대·오륙도 스카이워크·자갈치시장(갈매기 날개 지붕)·흰여울마을·블루라인파크(해변열차·스카이캡슐)·송도해상케이블카·동래읍성, 정동진·속초아이 대관람차·아바이마을 갯배·화진포의 성·임영관 삼문. 바닷가는 `seaLand`
- 디오라마 5차(`map/dioramaModels4.ts`, `BUILD4`): 남산 케이블카·세빛섬·동관왕묘·낙산 한양도성·탑골공원(유리 보호각 십층석탑)·올림픽공원 나홀로나무(몽촌토성 같이)·청계광장·리움미술관·석촌호수, 영화의전당(빅루프 LED)·더베이101·차이나타운·168계단(모노레일)·국제시장, 왕곡마을(항아리 굴뚝)·권금성 케이블카·울산바위·소돌 아들바위. 산·비탈은 `terrain`(높이 함수 땅), 큰 산은 `mini`로 줄이고 숲은 `forestTrees`. 사람 걷기 `walk`의 높이는 `ground`가 있으면 절대 높이(0이면 땅 높이)
- 디오라마 6차(`map/dioramaModels5.ts`, `BUILD5`): 인사동 쌈지길(나선 길)·익선동·광장시장·세운상가(공중 데크·옥상)·서울숲(사슴)·윤동주문학관·광화문광장(세종·이순신 동상 + 기존 광화문 모형)·한강 유람선, 청사포(쌍둥이 등대·다릿돌전망대·해변열차)·이기대(벼랑·출렁다리)·다대포 낙조분수(몰운대 같이)·송정(서핑)·보수동 책방골목, 흔들바위·계조암·비선대·주문진수산시장(집어등 배)·안목 커피거리·바다부채길. 바위 해안은 `cliffCoast`
- 디오라마 7차(`map/dioramaModels6.ts`, `BUILD6`): 남대문시장(골목 끝 숭례문)·더현대 서울(빈 마당·폭포·꼭대기 실내 숲)·연트럴파크(경의선숲길 철로)·봉은사 미륵대불·코엑스 파도 전광판(ㄱ자 화면 속 출렁이는 물)·동대문 패션타운·을지로 노가리 골목·가로수길(은행나무)·서순라길(종묘 담), 광안리(밤 드론 쇼: 원·하트·별·BUSAN 글자 바뀜)·부평깡통 야시장·BIFF광장·동래온천 족욕탕(김), 대포항·주전골(오색약수)·경포해변·죽도 서핑·송지호 관망타워. 길가 가게 줄 `shopRow`, 노점 `stalls`, 모래사장 `beach`
- 디오라마 8차(`map/dioramaModels7.ts`, `BUILD7`): 아쿠아리움(롯데월드·코엑스: 해저 터널·물고기 떼·상어·가오리)·여의도 한강공원(망원·자전거길 같이, 달리는 자전거)·뚝섬 자벌레·청계천(낮은 물길·징검다리)·이화 벽화마을(꼭대기 한양도성)·서촌(통인시장·인왕산)·도산공원·해방촌 루프탑·성수 붉은 벽돌 거리·언더스탠드에비뉴(컨테이너)·녹사평역 지하예술정원·동묘 벼룩시장(서울풍물시장)·KT&G 상상마당, 민락수변공원·송도 구름산책로·부산시민공원(바닥 분수), 속초·강릉 시장(`marketHall`)·화진포·낙산·하조대 해수욕장(`eastBeach`). 간판 `sign`은 글자 수만큼 길어짐(3글자 넘으면)
- 디오라마 9차(`map/dioramaModels8.ts`, `BUILD8`, 사진 대조): 세종문화회관(두 겹 처마·서까래·주두 넓은 네모 기둥·청동 격자·비천상 부조·넓은 계단)·세종대왕 동상(금빛 좌상·어좌·사다리꼴 기단·혼천의 등)·이순신 동상(갑옷·긴 칼·높은 기단·거북선·분수). 장소 id는 관광공사 핀 id(`t129735`·`t1364932`·`t1364975`), 모형 가운데가 핀과 다르면 `DioModel.off`([동, 남] m, placeDio가 방향대로 돌려 옮김). 예전 압축 광화문광장 모형(가짜 광화문)은 목록에서 뺌. 동상은 `Figure`(사람 크기로 짓고 키움, 오른손이 보는 쪽 왼쪽)
- 디오라마 10차(`map/dioramaModels9.ts`, `BUILD9`, 관광공사 사진 대조): 신세계백화점 본점(`t132642`) — OSM 윤곽 그대로 석조 본관(로터리 쪽 대각선 면·북쪽 면을 1층 위부터 처마까지 감싼 곡면 LED, 둥근 옥탑) + 골목 건너 짙은 화강석 신관(북쪽 면 세로 LED 판·SHINSEGAE 글자·큰 유리 입구, 동쪽 면 세로 창 띠). 덕수궁(`deoksugung`, 예전 석조전 하나짜리 모형 대신) — OSM 전각 윤곽 자리·방향(궁 축 약 12° 돎)대로 중화전(2단 월대·금빛 꽃살문·박석 마당·품계석)·중화문·석어당(단청 없는 2층)·즉조당·준명당·덕홍전·함녕전(ㄱ자)·정관헌·광명문(종·자격루)·대한문(우진각, 동향)·석조전·서관·분수 정원·궁 담장(OSM 궁 경계)·나무, 넓은 모형은 `clears`(전각마다 지울 원)로 궁 밖 건물을 안 지움, 전각마다 제 Batch(합친 덩어리가 150m 넘으면 placeDio가 바닥판으로 보고 걷어냄). DDP(`ddp`, 예전 콩팥 덩어리 대신) — OSM 건물 윤곽을 그대로 둥근 모서리(bevelOffset)로 뽑은 은빛 알루미늄 판 덩어리, 높이 물결, 지붕 잔디. `screen: true` 모형 자리엔 축제 미디어 쇼 빛기둥을 세우지 않음. 지도에 놓는 모형의 셰이더 재질은 복제하지 않음(복제하면 uniform이 따로 생겨 LED·분수가 멈춤)
- 모형 사진 대조 방법: 위키미디어 공용 사진을 한 번만 쓰는 workflow_dispatch 작업으로 받아(로그로만 보고 작업은 지움) 칸 수·비례·색을 맞춘 뒤 같은 각도 렌더와 나란히 비교. 이렇게 고친 것: 누리마루(둥근 유리 2층·은빛 갈비 돔), 정동진역(흰 단층·파란 띠·주황 기와·간판), 조계사(마당 덮은 연등 줄·청록 꽃살문), 세빛섬(층층이 휜 청록 유리 띠·흰 강철 그물 껍질), 탑골 십층석탑(층마다 기와지붕·부조)·유리 보호각, 청계광장 스프링(촘촘히 감긴 파랑·빨강 띠 원뿔), 선릉 봉분(병풍석·인석·난간석·석물), 별마당(둥근 13m 서가 탑·삼각 격자 천창), 롯데월드(아이스링크·층층 발코니·풍차), 속초아이(트러스 테두리·바깥 둥근 칸), 보신각(지붕 하나, 아래층 트임·위층 붉은 난간), 감천(짙은 색·집이 제 단 위에 빽빽이·박공지붕 섞음), 영금정(흰 난간 다리), 바위(`stoneMats` rock: 물때 줄 화강암 결 + 잿빛 갈색). 더현대 서울은 위키미디어가 막혀 관광공사 사진(장소 `img`, tong.visitkorea.or.kr)으로 대조: 파크원 저층부 실제 크기 165×98m(`heading` 52.3·`off`), 긴 면 4칸(흰 기둥 위 빨간 격자 마스트·청록 유리 코어·빨간 줄, 1층 유리 매장·가로 줄눈 판·유리 띠·불빛 띠·그릴 상자 줄·THE HYUNDAI 글자), 긴 유리 천창 + 옆 비탈 유리, 서쪽 1층까지 뚫린 곡선 회랑·12m 폭포, 동쪽 5층 사운즈 포레스트(흰 천막 역피라미드·큰 철골 온실·둥근 지붕 정자·카페). `beam()`은 정확히 수직이면 안 그려지니 기둥은 `b.box`
- 광안대교(`map/gwanganBridge.ts`): 지도 위 실제 자리에 실물 크기로 — 모든 보기, 다리가 지역 네모에 드는 곳(광안리·센텀). 선형은 OSM(현수교 way 580959059, 주탑·앵커리지 바다 기초 = 해안선 고리), 모양은 관광공사 사진 대조: 주탑 105m(곧은 두 다리, 꼭대기 ∪ 홈·렌즈 구멍·상판 위 큰 아치·상판 아래 들보와 아치), 계단처럼 물러나는 앵커리지(주탑 쪽 수직면, 꼭대기 = 위층 도로), 흰 복층 와렌 트러스(위층 가로등), 앵커리지 바깥 트러스 접속 구간(교각 84m, 교각 위 아래 현 깊어짐) → 일반 복층 고가 → 센텀 쪽 굽는 접속로(OSM 위층·아래층 길), 달리는 차(위층 남서행·아래층 북동행). 다리 위 OSM 길 띠는 빼고(`gwanganFrame.onDeck`), 주탑·앵커리지 OSM 건물 상자는 지움, 핀은 위층 도로 위. 디오라마 창 모형(`dioramaModels2` gwanganBridge)도 같은 모형을 `mini: 0.2`로 줄여 밤 불꽃놀이 + 다리 위 나이아가라(`bridgeFireworks`). 지도에 놓는 다른 모형 속 줄인 광안대교 실루엣(광안리 해변·민락수변공원)은 `dioCtx.map`이면 뺌
- N서울타워(`map/nseoulTower.ts`, 랜드마크 tower·디오라마 창 같이): 실물 크기(237m, `LANDMARK_SCALE.tower` 1), 블렌더 glb `public/models/nseoul-tower.glb` — 스크립트 `scripts/blender/nseoul_tower.py`. 관광공사 사진 대조: 곧은 흰 몸통(지름 9m, 밤엔 색이 천천히 바뀜), 밑동 둥근 유리 원통, 전망대(113~153m: 어두운 접시 밑면 → 짙은 유리·흰 층 띠·흰 세로살 3개 층 → 흰 테라스 단 → 한 단 들어간 2개 층 → 둥근 뚜껑·난간 단), 빨강·흰 사각 철골 안테나(밑동 사방 안테나 팔, 가운데 둥근 흰 작업대, 마디진 침), 깜빡이는 항공 장애등, 서쪽 68m 빨강·흰 송신탑(glb 노드 Mast*, 디오라마 창에선 뺌, 랜드마크 `clears`로 OSM 상자 지움). OSM 타워 플라자 건물은 그대로 둠
- 롯데월드타워(`map/lotteTower.ts`, 랜드마크 lotte·디오라마 창 같이, 실물 크기 `LANDMARK_SCALE.lotte` 1): 블렌더(bpy)로 지은 glb `public/models/lotte-tower.glb` — 스크립트 `scripts/blender/lotte_tower.py`(`pip install bpy` 후 `python3`로 돌리면 glb를 다시 만듦). OSM 바닥 윤곽(북북동·남남서 둥근 모서리, 서북서·동남동 모서리 이음선 홈), 관광공사 사진 실루엣대로 이음선 쪽이 더 빨리 좁아짐, 520m부터 두 쪽으로 갈라진 꼭대기(OSM 3D 부분), 505m 위 격자 왕관·층마다 가로 띠·속 심, 피난·설비층 루버. glb 재질 이름(LWT_*)마다 three.js 재질로 바꿈(유리 무늬 6m×2개 층, 하늘 그러데이션 envMap — 주변 반사 없는 디오라마 창에서도 은빛, 밤엔 켜진 창만). glb는 처음 쓸 때 받음: 받는 동안 보이지 않는 크기 상자, 다 받으면 `ready`(LandmarkModel·DioModel) → `dimNightGlow` + `wake()`. 롯데월드몰·에비뉴엘은 OSM 건물 그대로(창에선 에비뉴엘 OSM 윤곽). 다른 모형도 블렌더로 만들면 같은 방식(scripts/blender → public/models, 받기·캐시·크기 상자는 `map/glbModel.ts`의 `fillFromGlb`, 재질 이름으로 바꿔 씀)
- 경복궁 경회루·향원정·주변 전각(`map/gyeongbokHalls.ts` 지도용·재질, `map/gyeongbokHallsDio.ts` 디오라마 창 `BUILD10`): 블렌더 glb `public/models/gyeongbok-pavilions.glb` — 스크립트 `scripts/blender/gyeongbok_pavilions.py`. 노드마다 원점 = OSM 윤곽 가운데(`GB_SPOTS`의 위도·경도·돌린 각): Gyeonghoeru(연못 호안·기단·돌기둥 48·2층 누각·팔작지붕·동쪽 돌다리 셋·서쪽 섬 둘), Hyangwonjeong(섬·육각 2층 정자·절병통·취향교), Sujeongjeon·Sajeongjeon·Gangnyeongjeon(무량각)·Gyotaejeon(무량각), …Water·…Ground(물·연못 둘레 땅)는 디오라마 창에서만. 재질 이름 GB_<키>는 `makeKit` 재질, 키트에 없는 것(물·잔디·흙·솔잎 등)은 `gbMaterials`에서. 지도: 모든 보기에서 `buildLandmarks` 루프 뒤에 놓음 — 핀 gyeonghoeru·hyangwonjeong은 루프에서 건너뛰고 모형 꼭대기에, 전각은 이미 다른 궁궐 모형이 지운 원(`landmarkClears`) 안이면 뺌(근정전 일대는 기존 모형 그대로), 연못 모형은 y 0.5(지도 물판 0.45 위로 갓돌). 창: 물이 받침 윗면에 묻히지 않게 0.9 올리고 `clip`으로 연못 가장자리를 자름. 사진 서버(위키미디어·관광공사)는 막혀 있어 문헌 설명·OSM 윤곽으로 맞춤
- 창덕궁 후원 부용지 일곽·창경궁 대온실(같은 `map/gyeongbokHalls.ts`·`gyeongbokHallsDio.ts`, 핀 buyongji·daeonsil): 블렌더 glb `public/models/changdeok-garden.glb` — 스크립트 `scripts/blender/changdeok_garden.py`. 지붕·몸채·난간·나무·연못·전각 같은 공용 도구는 `scripts/blender/hanok_kit.py`(경복궁 스크립트도 이걸 씀). Buyongji(원점 = 연못 가운데, 연못 긴 변 쪽으로 돌림): 부용지 호안·둥근 섬·十자 부용정(물속 팔각 돌기둥)·영화당·어수문과 취병·화계 3단·2층 주합루·서향각. Daeonsil(원점 = OSM 본채 가운데): 흰 철골 유리 대온실(가운데 반원 볼트·양 날개·앞 현관·뒤 별채, 유리 재질 GB_glass는 반투명·밤엔 안에서 불빛)·앞뜰 분수·화단 넷. `GB_SPOTS`의 `glb`(파일), `ground`(땅 위), `feetAt`·`clr`·`pinAt`(노드 좌표의 나무 비울 네모 가운데·지울 OSM 원·핀 자리)로 놓음. 문헌(한국민족문화대백과·위키백과) 치수와 OSM 윤곽으로 맞춤
- 반포대교·잠수교·달빛무지개분수(`map/banpoBridge.ts`): 다리가 지역 네모에 드는 곳(반포·이촌)에 실물 크기로 — 모든 보기. 선형은 OSM 다리 위 길(남단에서 북북서로 곧게, 북쪽 강변 가까이서 북쪽으로 휨), 반포대교 바닥 18m·교각 42m 마다 잠수교 양옆 기둥 둘, 잠수교 물 위 5.4m(가운데 배 다니는 곳 솟음)·교각 14m, 달리는 차. 분수: 한강 물 위 구간 양옆 노즐 380개씩(`fountainJets`, GPU 셰이더 점 — 13초마다 물결·번갈이·가운데서 퍼짐·한꺼번에 높이 쇼, 밤엔 다리 따라 흐르는 무지개빛·덧셈 섞기, 낮엔 흰 물), LED 띠. 다리 위 OSM 길 띠는 뺌, 핀은 다리 위. 지도에선 rainbow-fountain 디오라마 모형·작은 fountain 랜드마크를 놓지 않음(엉뚱한 자리에 떠 보여서), 디오라마 창 모형도 같은 분수 쇼
- 서울 위치 미니맵(`SeoulLocator.tsx`): 도구 줄 오른쪽 끝, 서울 윤곽·한강 위에 지금 지역 네모·맥동 점, 누르면 지역 고르기. 서울 모양 좌표는 `src/lib/seoulShape.ts`(AreaFlyIn과 같이 씀)
- 핀 이름표 글씨: 지역 첫 화면 크기가 기준, 축소하면 지도 따라 작아짐(최소 0.6배), 확대하면 그대로(`SceneController.labelScale` → `--zs`)
- 구글 평점 맛집(먹거리 칩 → '구글 평점 맛집'): 평점 4.3↑·리뷰 100↑ 식당을 열 때만 Places 검색, 패널 안 Google 지도·목록에만 표시(`GoogleTopFood.tsx`). 이 기준으로 우리 3D 지도 핀을 고르거나 저장하지 않음(약관)
- build-buzz(6시간): 네이버·다음 검색 API로 블로그·카페·커뮤니티 글을 규칙으로 정리 → `public/buzz.json`(장소 카드 '요즘 이야기'), 관리자용 `scripts/buzz-report.json`(큐레이션 후보·⚠️). 검색 결과는 AI에 넣지 않음, 본문 저장 안 함. 자세히는 `docs/data-sources.md`
- 비밀값: TOURAPI_KEY, NAVER_CLIENT_ID/SECRET, YOUTUBE_API_KEY, DEEPL_API_KEY, GOOGLE_TRANSLATE_KEY, KAKAO_JS_KEY, GOOGLE_MAPS_KEY, SEOUL_KEY, KAKAO_REST_KEY(다음 검색용)
- 좌표 찾기·사이트 점검이 필요하면 한 번만 쓰는 workflow_dispatch 작업(geocode-once)을 main에 올려 돌리고 결과는 로그로만 본 뒤 지움 (이 작업 환경에서는 OSM·외부 사이트 접속이 막힘)
- 로그: `gh run list`, `gh api repos/sangseoplee-maker/korea-quest-map/actions/jobs/{id}/logs`

## Supabase (프로젝트 zjoaqlbzpsafderfcnxq)
- 마이그레이션 `supabase/migrations/*.sql`, 함수 `supabase/functions/*` (citylive, biz-check, push, recovery, signup)
- 테이블은 RLS 켬. 서버 전용 테이블(app_secret, city_live 등)은 정책 없음 = 서비스 키만.
- DB 부하 줄이기: 지도의 제보·쿠폰 상자·주변 여행자·모임·지도 글은 RPC `area_live` 하나로 1분마다, 화면 보일 때만(`src/lib/areaLive.ts` `everyVisible`). 실시간 구독(postgres_changes)은 쓰지 않음(인기 장소는 3분 폴링). 채팅·댓글은 `CHAT_ON=false`(community.ts)로 꺼 둠
- 가맹점: 등록 → 관리자 승인(`review_merchant`, 지도에서 핀 확인·바로잡은 좌표로) / 승인 후 위치 변경은 `loc_req` → `review_location`

## 약관·데이터 규칙 (꼭 지킬 것)
- Google Places 정보(평점·리뷰)는 저장 금지, 볼 때만 실시간. 우리 3D 지도 핀 위에 올리지 않음(카드 안에 Google 표시와 함께만). place_id만 저장 가능.
- 카카오·네이버 장소 데이터도 저장하지 않음. 카카오 주소 변환 결과는 지도 이동·참고 점으로만, 저장 좌표는 사람이 찍은 핀.
- 좌표 출처는 OpenStreetMap(저장 가능, 출처 표기)·공공데이터.
- 특정 작품 캐릭터·로고를 그리지 않음 (아바타는 모두 새로 그린 캐릭터).

## 코드 규칙·함정
- `QuestMap.tsx`에 prettier 전체 실행 금지(파일 전체가 바뀜). 필요한 줄만 고칠 것.
- ESLint `react-hooks/set-state-in-effect`: 효과 안에서 바로 setState 하지 말 것(비동기 콜백·지연 초기화 사용).
- 렌더 중 `Date.now()` 같은 순수하지 않은 호출 금지 → useState 초기화 함수로.
- 커밋 메시지는 한국어로 무엇을 왜 바꿨는지.
- 지도 장면에 조명(SpotLight·PointLight)을 늘리지 말 것: 조명마다 모든 재질 셰이더의 uniform이 늘어 휴대폰 GPU 한도(조각 uniform 224~256)를 넘으면 지도 전체가 하얗게 됨(데스크톱·swiftshader는 4096이라 시험에서 안 보임). 디오라마 모형의 밤 조명은 `placeDio`에서 떼어 냄(디오라마 창에서만 씀), 밤빛은 발광 재질로
- 밤 분위기(`environment.ts`): 해가 지면 지도 밝기 하한이 0.85→0.2로 내려가 달빛만큼 어둡게(푸른 기는 조금만 — 붉은 색이 죽지 않게). 밤 불빛은 건물 창문만 약하게(`FACADE.uNight` = 어두운 정도×0.45). 가로등 점·성곽 조명·길 주황빛 없앰, 랜드마크·디오라마 모형·축제 연출은 `dimNightGlow`(조명 떼기, 밤엔 빛줄기 같은 덧셈 섞기 면 숨김·발광 1/3). 지도 바깥 경계 땅색(`fogLand` uEdge)도 밝기에 맞춰 어둡게. 밤엔 UI가 어두운 판(`.night`)이라 버튼 자체가 `.hud`인 것(☰)은 글자색을 `var(--tx)`로 직접 줄 것

## 시험 방법
- `npm run build` 후 `python3 -m http.server 8765 -d out` → Playwright(swiftshader)로 `http://localhost:8765/ko/?area=jamsil` 등 열어 스크린샷·오류 확인
- 지도 위 3D는 무거우니 다른 탭에서는 `kqm-pause`로 렌더 멈춤.
