/**
 * 따로 핀으로 보여 줄 기념품 가게 (scripts/build-souvenirs.mjs가 OpenStreetMap 이름 → 주소 순으로 좌표를 찾음)
 * 근거: 서울시 미디어허브 '서울마이소울샵' 기사(2026), 문화체육관광부·비짓코리아 KCDF 안내
 * 운영 여부가 바뀔 수 있으니 출처 확인 날짜를 남김. m = OpenStreetMap 이름에서 찾을 정규식
 */
export const SOUVENIR_SHOPS = [
  {
    id: "smss-tourplaza",
    m: "서울관광플라자|seoul tourism plaza",
    addr: "서울 종로구 청계천로 85",
    n: { ko: "서울마이소울샵 서울관광플라자점", en: "Seoul My Soul Shop (Seoul Tourism Plaza)", zh: "Seoul My Soul Shop 首尔旅游广场店", ja: "ソウルマイソウルショップ ソウル観光プラザ店" },
    d: {
      ko: "서울시 공식 기념품 '서울굿즈' 판매관. 서울관광플라자 1층에 있고, 위층 서울컬쳐라운지에서 외국인 대상 무료 한국문화 체험도 열려요.",
      en: "Seoul's official souvenir store for 'Seoul Goods', on the 1st floor of Seoul Tourism Plaza. Seoul Culture Lounge upstairs runs free Korean culture classes for visitors.",
      zh: "首尔市官方纪念品“首尔周边”专卖店，位于首尔旅游广场1层。楼上的首尔文化休息室为外国游客提供免费韩国文化体验。",
      ja: "ソウル市公式のお土産「ソウルグッズ」の販売店。ソウル観光プラザ1階にあり、上階のソウルカルチャーラウンジでは外国人向けの無料文化体験も。",
    },
    checked: "2026-06",
  },
  {
    id: "smss-cityhall",
    m: "^서울특별시청$|^서울시청$|seoul city hall",
    addr: "서울 중구 세종대로 110",
    n: { ko: "서울마이소울샵 서울갤러리점", en: "Seoul My Soul Shop (Seoul Gallery, City Hall)", zh: "Seoul My Soul Shop 首尔画廊店（市政厅）", ja: "ソウルマイソウルショップ ソウルギャラリー店（市庁）" },
    d: {
      ko: "서울시청 지하 1층 '서울갤러리' 안의 서울굿즈 가게. 해치 캐릭터 상품 등 서울 기념품을 팔아요.",
      en: "Seoul Goods shop inside 'Seoul Gallery' on B1 of Seoul City Hall, with Haechi character items and other Seoul souvenirs.",
      zh: "位于首尔市政厅地下1层“首尔画廊”内的首尔周边商店，有獬豸角色商品等首尔纪念品。",
      ja: "ソウル市庁地下1階「ソウルギャラリー」内のソウルグッズ店。ヘチのキャラクターグッズなどソウルのお土産を販売。",
    },
    checked: "2026-05",
  },
  {
    id: "smss-myeongdong",
    m: "명동관광정보센터|myeongdong tourist information",
    addr: "서울 중구 을지로 66",
    n: { ko: "서울마이소울샵 명동관광정보센터점", en: "Seoul My Soul Shop (Myeongdong Tourist Info Center)", zh: "Seoul My Soul Shop 明洞旅游咨询中心店", ja: "ソウルマイソウルショップ 明洞観光情報センター店" },
    d: {
      ko: "명동관광정보센터(하나금융 명동사옥 별관 1층) 안의 서울굿즈 가게. 여행 안내를 받으면서 기념품도 살 수 있어요.",
      en: "Seoul Goods shop in the Myeongdong Tourist Information Center (1F, Hana Financial annex). Get travel tips and souvenirs in one stop.",
      zh: "位于明洞旅游咨询中心（韩亚金融明洞大楼附楼1层）内的首尔周边商店，可同时获取旅游信息和购买纪念品。",
      ja: "明洞観光情報センター（ハナ金融明洞社屋別館1階）内のソウルグッズ店。観光案内とお土産選びが一度に。",
    },
    checked: "2026-05",
  },
  {
    id: "kcdf-shop",
    m: "KCDF|공예디자인문화진흥원|공예정원",
    addr: "서울 종로구 인사동11길 8",
    n: { ko: "KCDF 갤러리숍 공예정원", en: "KCDF Gallery Shop", zh: "KCDF 画廊商店（工艺庭园）", ja: "KCDFギャラリーショップ 工芸庭園" },
    d: {
      ko: "한국공예디자인문화진흥원이 운영하는 공예품 가게. 인증받은 우수 공예품과 명장·작가 작품을 팔아 선물용으로 좋아요. 쌈지길 근처.",
      en: "Craft shop run by the Korea Craft & Design Foundation, selling certified fine crafts and works by master artisans. Great for gifts; near Ssamziegil.",
      zh: "韩国工艺设计文化振兴院运营的工艺品店，出售获认证的优秀工艺品及名匠作品，适合买礼物。靠近仁寺洞森吉街。",
      ja: "韓国工芸デザイン文化振興院が運営する工芸品店。認証を受けた優れた工芸品や名匠・作家の作品があり、贈り物にぴったり。サムジキルの近く。",
    },
    checked: "2026-12",
  },
];
