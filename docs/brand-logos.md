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

| 간판 | 그림을 가져온 곳 | 허가 |
| --- | --- | --- |
| 7-ELEVEN | Wikimedia Commons: 7-Eleven logo 2021.svg | 아직 |
| STARBUCKS | simple-icons 16.42 (CC0) | 아직 |
| McDonald's | simple-icons 16.42 (CC0) | 아직 |
| KFC | simple-icons 16.42 (CC0) | 아직 |
| BURGER KING | simple-icons 16.42 (CC0) | 아직 |
| NIKE | simple-icons 16.42 (CC0) | 아직 |
| adidas | simple-icons 16.42 (CC0) | 아직 |
| new balance | simple-icons 16.42 (CC0) | 아직 |
| UNIQLO | simple-icons 16.42 (CC0) | 아직 |
| H&M | simple-icons 16.42 (CC0) | 아직 |
| CU | 가게 공식 페이스북 페이지 그림: CU.BGFretail.cvs | 아직 |
| GS25 | 가게 공식 페이스북 페이지 그림: helloGS25 | 아직 |
| emart24 | 가게 공식 페이스북 페이지 그림: emart24.official | 아직 |
| EDIYA COFFEE | 가게 공식 페이스북 페이지 그림: iEDIYA | 아직 |
| COMPOSE COFFEE | 가게 공식 페이스북 페이지 그림: composecoffee.official | 아직 |
| 빽다방 | 가게 공식 페이스북 페이지 그림: ipaikscoffee | 아직 |
| The Coffee Bean | 가게 공식 페이스북 페이지 그림: thecoffeebean | 아직 |
| TOM N TOMS | 가게 공식 페이스북 페이지 그림: tomntomscoffee | 아직 |
| PAUL BASSETT | 가게 공식 페이스북 페이지 그림: paulbassettkorea | 아직 |
| banapresso | 가게 공식 페이스북 페이지 그림: banapresso.official | 아직 |
| MAMMOTH COFFEE | 가게 공식 페이스북 페이지 그림: OfficialMmth | 아직 |
| THE VENTI | 가게 공식 페이스북 페이지 그림: theventikr | 아직 |
| 10% COFFEE | 가게 공식 페이스북 페이지 그림: tenpercentcoffee | 아직 |
| Gong cha | 가게 공식 페이스북 페이지 그림: GongChaTaiwan | 아직 |
| 설빙 | 가게 공식 페이스북 페이지 그림: sulbing | 아직 |
| TOUS les JOURS | 가게 공식 페이스북 페이지 그림: TousLesJoursUSA | 아직 |
| baskin robbins | 가게 공식 페이스북 페이지 그림: baskinrobbins | 아직 |
| DUNKIN' | 가게 공식 페이스북 페이지 그림: DunkinUS | 아직 |
| Krispy Kreme | 가게 공식 페이스북 페이지 그림: krispykreme | 아직 |
| LOTTERIA | 공식 홈페이지: www.lottegrs.com (BI 내려받기) | 아직 |
| MOM'S TOUCH | 가게 공식 페이스북 페이지 그림: momstouchmain | 아직 |
| SUBWAY | 가게 공식 페이스북 페이지 그림: subway.kr | 아직 |
| No Brand Burger | 가게 공식 페이스북 페이지 그림: nobrandburger | 아직 |
| Domino's Pizza | 가게 공식 페이스북 페이지 그림: dominos | 아직 |
| Pizza Hut | 가게 공식 페이스북 페이지 그림: pizzahutkorea | 아직 |
| BBQ | 가게 공식 페이스북 페이지 그림: bbqchicken | 아직 |
| bhc | 가게 공식 페이스북 페이지 그림: bhcchicken | 아직 |
| 교촌치킨 | 가게 공식 페이스북 페이지 그림: kyochonchicken | 아직 |
| 굽네치킨 | 가게 공식 페이스북 페이지 그림: goobne | 아직 |
| 깐부치킨 | 가게 공식 페이스북 페이지 그림: kkanbu | 아직 |
| 푸라닭 | 가게 공식 페이스북 페이지 그림: puradak | 아직 |
| 본죽 | 가게 공식 페이스북 페이지 그림: bonjuk01 | 아직 |
| 본도시락 | 가게 공식 페이스북 페이지 그림: bondosirak | 아직 |
| 한솥도시락 | 가게 공식 페이스북 페이지 그림: hansot.official | 아직 |
| DAISO | 가게 공식 페이스북 페이지 그림: daisolife | 아직 |
| innisfree | 가게 공식 페이스북 페이지 그림: innisfreeHQ | 아직 |
| ETUDE | 가게 공식 페이스북 페이지 그림: etudeofficial | 아직 |
| THE FACE SHOP | 가게 공식 페이스북 페이지 그림: thefaceshop.official | 아직 |
| TONYMOLY | 가게 공식 페이스북 페이지 그림: tonymolyusofficial | 아직 |
| MISSHA | 가게 공식 페이스북 페이지 그림: missha.germany | 아직 |
| MUSINSA | 가게 공식 페이스북 페이지 그림: musinsa | 아직 |
| OSULLOC | 가게 공식 페이스북 페이지 그림: osulloc.official | 아직 |
| LOTTE Mart | 가게 공식 페이스북 페이지 그림: lottemart | 아직 |
| LOTTE CINEMA | 가게 공식 페이스북 페이지 그림: LotteCinema | 아직 |
| LOTTE SUPER | 가게 공식 페이스북 페이지 그림: lottesuper | 아직 |
| LOTTE | 가게 공식 페이스북 페이지 그림: LOTTEshopping | 아직 |
| emart | 가게 공식 페이스북 페이지 그림: emart.official | 아직 |
| 하나로마트 | 가게 공식 페이스북 페이지 그림: nhhanaromart | 아직 |
| GS THE FRESH | 가게 공식 페이스북 페이지 그림: gsthefresh | 아직 |
| MEGABOX | 가게 공식 페이스북 페이지 그림: megaboxon | 아직 |
| 우리은행 | 가게 공식 페이스북 페이지 그림: wooribank | 아직 |
| KB국민은행 | 가게 공식 페이스북 페이지 그림: KBkookminbank | 아직 |
| 신한은행 | 가게 공식 페이스북 페이지 그림: ShinhanBank | 아직 |
| 하나은행 | 가게 공식 페이스북 페이지 그림: HanaBank | 아직 |
| IBK기업은행 | 가게 공식 페이스북 페이지 그림: IBK.bank.official | 아직 |
| NH농협은행 | 가게 공식 페이스북 페이지 그림: nhnonghyupbank | 아직 |
| SC제일은행 | 가게 공식 페이스북 페이지 그림: StandardCharteredKR | 아직 |
| MG새마을금고 | 가게 공식 페이스북 페이지 그림: kfcc.kr | 아직 |
| BNK부산은행 | 가게 공식 페이스북 페이지 그림: busanbank | 아직 |
| DAVICH | 가게 공식 페이스북 페이지 그림: davichoptical | 아직 |
| RIAHN HAIR | 가게 공식 페이스북 페이지 그림: riahnhair | 아직 |
| 크린토피아 | 가게 공식 페이스북 페이지 그림: cleantopia | 아직 |
| NATURE REPUBLIC | 가게 공식 페이스북 페이지 그림: naturerepublickr | 아직 |
| SKINFOOD | 가게 공식 페이스북 페이지 그림: skinfood.global1957 | 아직 |
| LANEIGE | 가게 공식 페이스북 페이지 그림: laneige.kr | 아직 |
| SPAO | 가게 공식 페이스북 페이지 그림: spao.official | 아직 |
| 8 SECONDS | 가게 공식 페이스북 페이지 그림: 8seconds.philippines | 아직 |
| MIXXO | 가게 공식 페이스북 페이지 그림: MIXXO.KR | 아직 |
| WONDER PLACE | 가게 공식 페이스북 페이지 그림: wonderplace.co.kr | 아직 |
| ABC MART | 가게 공식 페이스북 페이지 그림: abcmart.korea | 아직 |
| LINE FRIENDS | 가게 공식 페이스북 페이지 그림: linefriends | 아직 |
| EGGDROP | 가게 공식 페이스북 페이지 그림: 에그드랍 공식 페이지 | 아직 |
| Mr. Pizza | 가게 공식 페이스북 페이지 그림: mrpizzalove | 아직 |
| POPEYES | 가게 공식 페이스북 페이지 그림: Popeyes | 아직 |
| PASCUCCI | 가게 공식 페이스북 페이지 그림: pascuccitorrefazione | 아직 |
| Pelicana | 가게 공식 페이스북 페이지 그림: pelicanausa | 아직 |
| YOGERPRESSO | 가게 공식 페이스북 페이지 그림: yogerpresso | 아직 |
| 커피에반하다 | 가게 공식 페이스북 페이지 그림: icoffeebanhada | 아직 |
| LOTTE DUTY FREE | 가게 공식 페이스북 페이지 그림: LOTTEDFS | 아직 |
| THE HYUNDAI | 가게 공식 페이스북 페이지 그림: eHYUNDAI | 아직 |
| CGV | Wikimedia Commons: CGV logo.svg | 아직 |
| ARTBOX | Wikimedia Commons: Artbox logo.svg | 아직 |
| OLIVE YOUNG | Wikimedia Commons: Olive Young Logo.svg | 아직 |
| MEGA MGC COFFEE | Wikimedia Commons: Mega MGC Coffee logo.png | 아직 |
| PARIS BAGUETTE | Wikimedia Commons: Paris Baguette logo.svg | 아직 |
| Homeplus | Wikimedia Commons: Homeplus BI.png | 아직 |
| 교보문고 | Wikimedia Commons: Kyobo Logo.svg | 아직 |
| A TWOSOME PLACE | Wikimedia Commons: A Twosome Place square logo.png | 아직 |
| 정관장 | 가게 공식 페이스북 페이지 그림: kgcjungkwanjang | 아직 |
| crocs | Wikimedia Commons: Crocs wordmark.svg | 아직 |
| Angel-in-us | 공식 홈페이지: www.lottegrs.com (BI 내려받기) | 아직 |
| ISAAC | 공식 홈페이지: www.isaac-toast.co.kr | 아직 |
| FRANK BURGER | 공식 홈페이지: frankburger.co.kr | 아직 |
| 둘둘치킨 | 공식 홈페이지: www.22chicken.co.kr | 아직 |
| 김가네 | 공식 홈페이지: www.gimgane.co.kr | 아직 |
| 싸다김밥 | 공식 홈페이지: ssadagb.com | 아직 |
| 새마을식당 | 공식 홈페이지: www.theborn.co.kr | 아직 |
| 투다리 | 공식 홈페이지: tudari.co.kr | 아직 |
| 역전할머니맥주 | 공식 홈페이지: yeokjeonfnc.com | 아직 |
| 생활맥주 | 공식 홈페이지: dailybeer.co.kr | 아직 |
| ARITAUM | 공식 홈페이지: www.aritaum.com | 아직 |
| JUNO HAIR | 공식 홈페이지: www.junohair.com | 아직 |
| 알라딘 | 공식 홈페이지: www.aladin.co.kr (CI 내려받기) | 아직 |
| 신협 | 공식 홈페이지: www.cu.co.kr (CI 내려받기) | 아직 |
| 우체국 | 공식 홈페이지: www.koreapost.go.kr (디자인 표준 편람) | 아직 |
