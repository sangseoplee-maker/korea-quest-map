# Cloudflare로 옮기기

같은 사이트를 Cloudflare Workers의 '정적 파일' 방식으로 올린다. 서버 코드는 없고 `out/` 폴더만 올린다.
GitHub Pages 배포는 새 주소가 확인될 때까지 그대로 둔다(두 주소가 나란히 돎).

## 왜 맞나 (2026-12-27 확인)

| | 우리 사이트 | 무료 한도 |
|---|---|---|
| 파일 수 | 6,575개 | 20,000개 |
| 가장 큰 파일 | 20MB 아래 | 25MiB |
| 정적 파일 요청 | | 무료, 횟수 제한 없음 |

출처: [Billing and Limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [Limits](https://developers.cloudflare.com/workers/platform/limits/).
장소 상세(`public/details`)가 5,381개로 가장 많다. 장소가 크게 늘면 파일 수부터 볼 것.

## 파일

- `wrangler.jsonc` 배포 설정(이름 `live-tourist-map`)
- `cloudflare/_headers` 브라우저 저장 규칙. 배포할 때 `out/_headers`로 복사
- `.github/workflows/deploy-cloudflare.yml` 하루 한 번 자동 배포(예비 주소라 줄임, 급하면 Run workflow). 비밀값이 없으면 멈추고 알림. 올린 뒤 `scripts/cloudflare-check.mjs`가 새 주소에서 화면·자료 12곳을 열어 봄(결과와 새 주소는 실행 기록의 알림에)
- `cloudflare/speed.html` 속도 견주기 화면. 새 주소의 `/speed/`에만 있음
- `src/data/site.json` 본 주소 한 곳. github.io가 아니면 GitHub Pages에는 넘겨주는 화면만 올라감(`scripts/move-site.mjs`)
- `public/move/index.html` 예전 주소에서 보낸 기록을 받는 화면

로컬 시험: `NEXT_PUBLIC_BASE_PATH="" npm run build` → `cp cloudflare/_headers out/` → `npx wrangler@4.177.0 dev --port 8799` → `node scripts/cloudflare-check.mjs http://127.0.0.1:8799` (`/speed/`는 `cloudflare/speed.html`을 `out/speed/index.html`로 복사해야 열림)

## 1단계: 나란히 올리기 (사용자가 할 일) — 2026-12-28 끝남

새 주소 https://live-tourist-map.livetouristmap.workers.dev (확인 12곳 모두 통과). 다음은 1.5단계 속도 재기.

1. https://dash.cloudflare.com 에서 무료 가입
2. https://dash.cloudflare.com/profile/api-tokens 에서 **토큰 만들기 › 'Edit Cloudflare Workers' 템플릿**으로 토큰을 만듦 (화면 왼쪽 메뉴에서 찾을 필요 없음)
3. GitHub 저장소 **Settings › Secrets and variables › Actions**에 `CLOUDFLARE_API_TOKEN` 하나를 등록 (채팅에 붙이지 말 것). 계정이 여럿일 때만 `CLOUDFLARE_ACCOUNT_ID`도
4. **Actions › Deploy to Cloudflare › Run workflow** (다음 푸시·데이터 갱신 때 저절로 돌기도 함)

`workers.dev` 이름은 배포할 때 저절로 정함(`scripts/cloudflare-name.mjs`, 이미 있으면 그대로) → 주소는 `https://live-tourist-map.livetouristmap.workers.dev`. 이름이 이미 쓰이면 다음 후보로. 저절로 안 되면 https://dash.cloudflare.com/?to=/:account/workers/onboarding

## 1.5단계: 한국에서 정말 빠른지 재기 (본 주소를 바꾸기 전에 꼭)

Cloudflare 무료 요금제는 통신사에 따라 서울이 아닌 해외(로스앤젤레스 등)로 연결된다는 [사용기](https://damoang.net/development/2488)가 있다.
휴대폰으로 새 주소의 `/speed/`를 열어 와이파이와 데이터에서 한 번씩 잰다. 새 주소가 더 느리면 본 주소를 바꾸지 말 것.

**결과 (2026-12-28, 사용자 휴대폰): 본 주소를 바꾸지 않음.** 두 번 모두 서울이 아니라 로스앤젤레스(LAX)로 연결돼 GitHub Pages보다 훨씬 느렸다.

| | 새 주소(와이파이 / LTE) | 지금 주소(와이파이 / LTE) |
|---|---|---|
| 첫 응답 | 208 / 208ms | 11 / 43ms |
| 지역 지도 자료 | 251 / 289ms | 17 / 68ms |
| 3D 모형 | 280 / 275ms | 18 / 59ms |

새 주소는 예비로 두고 계속 같이 올린다. 2·3단계는 나중에 `/speed/`에서 서울(ICN)로 연결되고 더 느리지 않을 때만. 자기 도메인을 붙여도 같은 무료 요금제면 연결 위치는 다시 재 봐야 한다.

## 2단계: 새 주소를 허용할 곳

새 주소를 등록하지 않으면 그 기능만 안 된다.

- 카카오 개발자 콘솔: 앱의 Web 사이트 도메인 (장소 검색)
- Google Cloud 콘솔: 지도 키의 웹사이트 제한 (평점 맛집·리뷰)
- Supabase › Authentication › URL Configuration: Site URL·Redirect URLs (메일 링크 로그인)

## 3단계: 본 주소 바꾸기

순서대로. 앞의 것을 확인한 뒤 다음으로.

1. 자기 도메인을 쓸 거면 먼저 붙임 (나중에 바꾸면 저장된 기록을 또 옮겨야 함). 지금 정한 길은 도메인을 GitHub Pages에 붙이는 것 → `docs/domain.md`
2. 서버 쪽을 먼저 새 주소로: `supabase/functions/citylive`·`push`의 `SITE`를 바꿔 다시 배포, 쿠폰 알림 링크가 든 DB 함수(`review_coupon`, `migrations/20261201161119_merchant_reach.sql`)는 새 마이그레이션으로. **차례가 바뀌면 안 됨** — 예전 주소에서 자료 파일이 사라지면 두 함수가 자료를 못 읽음
3. `src/data/site.json`의 주소를 새 주소로 바꿔 푸시. 그러면 저절로:
   - GitHub Pages에는 화면마다 새 주소로 넘기는 작은 쪽만 올라감(`?area=` 같은 뒷값, 없는 주소, 스크립트가 꺼진 브라우저까지)
   - 이 기기에 저장된 기록(`kqm-*`: 도장·일정·아바타·담은 곳·가방 속 쿠폰·설정)이 새 주소로 따라감. 주소의 `#` 뒤에 실어 서버로는 안 감. 새 주소를 먼저 쓴 사람은 도장·담은 곳·쿠폰만 합치고 나머지는 새 주소 것을 둠. 너무 크면 '내 모습 사진'부터 뺌
   - 스토어용 앱을 다시 빌드하면 새 주소에서 자료를 받음
4. 따라가지 않는 것: 로그인(다시 로그인), 웹 알림. 예전에 켠 알림은 예전 주소에 남은 `sw.js`가 계속 받고, 새 주소에서 알림을 다시 켜면 예전 구독을 지워 두 번 오지 않게 함(`lib/push.ts` `dropOldSub`)
5. 예전 주소의 넘겨주는 화면은 계속 둘 것 (홍보물·검색 결과의 링크가 살아 있게). 되돌리려면 `site.json`을 원래대로
6. 남은 곳: 수집 스크립트의 `UA`, `CLAUDE.md`의 배포 주소
