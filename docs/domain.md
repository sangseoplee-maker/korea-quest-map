# 우리 도메인을 GitHub Pages에 붙이기

서버는 지금 것(GitHub Pages) 그대로 두고 주소만 바꾼다. Cloudflare 서버는 한국 휴대폰에서 로스앤젤레스로 연결돼 느렸으므로(`docs/cloudflare.md`) 도메인을 사고 DNS를 두는 데만 쓴다.

## 이름 (2026-12-28 등록 기관 RDAP로 확인)

- 추천: **livetouristmap.com** — 앱 영어 이름(Live Tourist Map)과 같고 비어 있음. 다음은 livetravelmap.com(비어 있음)
- 이미 남이 가진 것: livetourmap.com, livetripmap.com, livecitymap.com, koreatravelmap.com, mytourmap.com, koreatourmap.com
- 값: Cloudflare Registrar는 원가 그대로라 .com이 1년에 11달러쯤(2026-11-01 도매가 인상 뒤), .app은 14달러쯤. 첫해만 싸고 다음 해부터 비싼 곳을 조심

## 1. 사용자가 할 일

1. https://dash.cloudflare.com 의 도메인 등록(Register domains) 화면에서 이름을 찾아 삼 — [공식 안내](https://developers.cloudflare.com/registrar/get-started/register-domain/)에 바로 가는 링크가 있음 (자동 갱신 켜 두기)
2. 산 도메인 › **DNS › Records**에 두 줄. **Proxy status는 꼭 끔(회색 구름, DNS only)** — 켜면 다시 로스앤젤레스를 거침

   | Type | Name | Target |
   |---|---|---|
   | CNAME | `@` | `sangseoplee-maker.github.io` |
   | CNAME | `www` | `sangseoplee-maker.github.io` |

   (`@`에 CNAME이 안 되는 다른 회사라면 A 네 줄: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153)
3. GitHub 저장소 **Settings › Pages › Custom domain**에 `livetouristmap.com`을 적고 Save. DNS 확인이 끝나면(보통 몇 분~1시간, 길면 하루) **Enforce HTTPS**를 켬
4. 바로 알려 주기 → 아래 2번. 다시 배포할 때까지 몇 분 동안은 화면이 깨져 보임 (저절로 도는 배포도 3시간에 한 번은 있음)

(권장) GitHub 계정 Settings › Pages › **Add a domain**으로 도메인 소유 확인까지 해 두면 남이 이 도메인을 자기 저장소에 붙이지 못함.

도메인이 `livetouristmap.com`이 아니면 붙이기 전에 `src/lib/homeGuard.ts`의 `HOSTS`에 새 주소를 넣어 먼저 배포할 것 (공식 주소가 아니라는 덮개가 뜸).

## 2. 도메인이 켜진 뒤 할 일 (개발)

1. `src/data/site.json`을 `https://livetouristmap.com`으로 바꿔 푸시. `deploy.yml`은 GitHub Pages가 지금 쓰는 주소를 읽어(`configure-pages`) 하위 경로 없이 빌드함 — site.json을 안 바꿔도 화면은 맞게 나오고 경고만 뜸
2. 확인: `node scripts/cloudflare-check.mjs https://livetouristmap.com`(화면·자료 12곳), 예전 주소 `…github.io/korea-quest-map/ko/?area=jamsil`이 새 주소로 넘어오는지
3. 예전 주소의 링크는 GitHub가 저절로 새 주소로 넘김(뒤에 붙은 화면·`?area=`까지). 그래서 서버 함수 `citylive`·`push`의 `SITE`와 쿠폰 알림 링크(`review_coupon`)는 예전 주소여도 계속 되지만, 한 번 거쳐 가니 새 주소로 바꿔 다시 배포(사용자 확인 뒤)
4. 허용할 곳: Supabase › Authentication › URL Configuration, 카카오·Google 지도 키를 넣었다면 그 콘솔의 허용 도메인
5. 스토어용 앱: 다시 빌드하면 새 주소에서 자료를 받음. 앱 ID `com.seoulquestmap.app`은 스토어에 올리기 전에 `com.livetouristmap.app`으로 바꿀지 사용자에게 물어볼 것
6. `CLAUDE.md` 배포 주소, 광고 영상 끝 주소, 수집 스크립트의 `UA`

## 3. 기기에 저장된 기록 (도장·일정·아바타, `kqm-*`)

로그인한 사람의 도장·여행 스타일은 서버에 있어 새 주소에서 로그인하면 그대로다. 로그인하지 않은 기록은 브라우저가 주소마다 따로 두어 저절로 따라오지 않는다. GitHub가 서버에서 바로 넘기므로 `move-site.mjs`의 넘겨주는 화면도 뜨지 않는다.

- 되는 길: 같은 `sangseoplee-maker.github.io` 아래의 **다른 저장소 Pages**는 예전 기록을 읽을 수 있음. 작은 저장소에 `move-site.mjs`의 `run()`을 담은 화면 하나를 올리고, 새 주소 내 정보에 '예전 주소의 기록 가져오기'를 달면 → 그 화면이 기록을 `#` 뒤에 실어 새 주소 `/move/`로 보냄(받는 화면은 이미 있음)
- 저장소를 하나 더 만드는 일이라 도메인을 산 뒤 사용자에게 물어보고 할 것
