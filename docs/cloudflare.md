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
- `.github/workflows/deploy-cloudflare.yml` main 푸시·데이터 갱신 때 자동 배포. 비밀값이 없으면 건너뜀

로컬 시험: `npm run build` → `cp cloudflare/_headers out/` → `npx wrangler@4.177.0 dev`

## 1단계: 나란히 올리기 (사용자가 할 일)

1. https://dash.cloudflare.com 에서 무료 가입
2. **Workers & Pages** 화면을 한 번 열어 `workers.dev` 이름을 정함 → 주소는 `https://live-tourist-map.<정한 이름>.workers.dev`
3. **내 프로필 › API 토큰 › 토큰 만들기 › 'Edit Cloudflare Workers' 템플릿**으로 토큰을 만듦
4. **Workers & Pages** 화면에서 계정 ID를 복사
5. GitHub 저장소 **Settings › Secrets and variables › Actions**에 두 개를 등록 (채팅에 붙이지 말 것)
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
6. **Actions › Deploy to Cloudflare › Run workflow**

## 2단계: 새 주소를 허용할 곳

새 주소를 등록하지 않으면 그 기능만 안 된다.

- 카카오 개발자 콘솔: 앱의 Web 사이트 도메인 (장소 검색)
- Google Cloud 콘솔: 지도 키의 웹사이트 제한 (평점 맛집·리뷰)
- Supabase › Authentication › URL Configuration: Site URL·Redirect URLs (메일 링크 로그인)

## 3단계: 본 주소 바꾸기

순서대로. 앞의 것을 확인한 뒤 다음으로.

1. 자기 도메인을 쓸 거면 먼저 붙임 (나중에 바꾸면 저장된 기록을 또 옮겨야 함)
2. 코드 속 예전 주소 바꾸기: `supabase/functions/citylive`·`push`의 `SITE`(다시 배포), `scripts/app-build.mjs`의 데이터 주소, 수집 스크립트의 `UA`
3. 예전 주소는 새 주소로 넘겨주는 화면으로 바꿈 (`?area=` 같은 뒷값까지)
4. 브라우저에 저장된 것은 주소가 바뀌면 안 따라온다: 도장·아바타·일정·가방 속 쿠폰·동의 설정(`kqm-*`). 넘겨주는 화면에서 새 주소로 옮겨 줄 것. 로그인 토큰은 옮기지 않고 다시 로그인하게 함
5. 웹 푸시 알림은 주소마다 따로라 새 주소에서 다시 켜야 함
