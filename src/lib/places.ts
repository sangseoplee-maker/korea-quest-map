import type { L10n } from "./i18n";
import { PALACE } from "./icons";

export type Category = "culture" | "nature" | "food" | "cafe" | "fun" | "shop" | "souvenir" | "show" | "outdoor" | "view" | "service";
export type LandmarkKind =
  | "palace"
  | "gate"
  | "hanok"
  | "tower"
  | "cathedral"
  | "lotte"
  | "sixtythree"
  | "castle"
  | "warehouse"
  | "stage"
  | "stalls"
  | "peacegate"
  | "dome"
  | "opera"
  | "fountain"
  | "jbug"
  | "citywall"
  | "ddp"
  | "moon"
  | "bridge"
  | "btower"
  | "temple"
  | "village"
  | "whitevillage"
  | "parasols"
  | "seagull"
  | "lighthouse"
  | "cablecar"
  | "skywalk"
  | "bigroof"
  | "lct"
  | "zenith"
  | "ipark"
  | "bifc";

export interface Place {
  id: string;
  area: string;
  cat: Category;
  lat: number;
  lon: number;
  name: L10n;
  desc: L10n;
  landmark?: LandmarkKind;
  /** 랜드마크 방향 (북쪽 기준 시계방향 도) — 다리처럼 길쭉한 모형용 */
  heading?: number;
  /** 랜드마크 모형을 핀과 다른 곳에 세울 때 [위도, 경도] (바다 위 다리처럼 핀은 갈 수 있는 곳에) */
  lmAt?: [number, number];
  /** 1 = ⭐ 꼭 가볼 곳, 2 = 추천 (근거: docs/must-see.md) */
  tier?: 1 | 2;
  /** 현지인 맛집: 공공·언론의 맛집 안내 두 곳 이상이 함께 꼽은 곳 (근거: docs/must-see.md) */
  local?: true;
}

export const CAT_ICON: Record<Category, string> = {
  culture: PALACE, // 근정전 그림 (이모지 🏯는 일본 성)
  nature: "🌳",
  food: "🍜",
  cafe: "☕",
  fun: "🎡",
  shop: "🛍️",
  souvenir: "🎁",
  show: "🎭",
  outdoor: "🥾",
  view: "🌆",
  service: "🧳",
};

// 카페: 관광공사·카카오 분류가 없을 때 이름으로 가름 (식당과 따로 ☕)
export const CAFE_NAME = /카페|커피|까페|베이커리|빵집|제과|디저트|찻집|다방|티하우스|티룸|스타벅스|투썸|이디야|블루보틀|폴바셋|할리스|메가커피|빽다방|cafe|café|coffee|bakery|dessert|patisserie|tea\s?(house|room)|咖啡|甜品|面包|カフェ|珈琲|コーヒー|ベーカリー|スイーツ/i;

export const CAT_COLOR: Record<Category, string> = {
  culture: "#e76f51",
  nature: "#2a9d8f",
  food: "#f4a261",
  cafe: "#9c6644",
  fun: "#8e7dff",
  shop: "#ef476f",
  souvenir: "#f59f00",
  show: "#c2255c",
  outdoor: "#5c940d",
  view: "#3b5bdb",
  service: "#868e96",
};

// 베타용 큐레이션 샘플. 정식 데이터는 TourAPI 동기화로 교체 예정.
export const PLACES: Place[] = [
  // ── 경복궁·북촌·인사동
  {
    id: "gyeongbokgung", area: "gyeongbok", cat: "culture", tier: 1, lat: 37.5788, lon: 126.977, landmark: "palace",
    name: { ko: "경복궁", en: "Gyeongbokgung Palace", zh: "景福宫", ja: "景福宮" },
    desc: {
      ko: "조선의 법궁. 근정전과 수문장 교대식이 볼거리예요. 한복을 입으면 입장이 무료예요.",
      en: "Joseon’s main royal palace. See Geunjeongjeon Hall and the guard ceremony. Free entry in hanbok.",
      zh: "朝鲜王朝正宫。勤政殿与守门将换岗仪式值得一看，穿韩服免费入场。",
      ja: "朝鮮王朝の正宮。勤政殿と守門将交代式が見どころ。韓服なら入場無料。",
    },
  },
  {
    id: "gwanghwamun", area: "gyeongbok", cat: "culture", tier: 2, lat: 37.5759, lon: 126.9768, landmark: "gate",
    name: { ko: "광화문", en: "Gwanghwamun Gate", zh: "光化门", ja: "光化門" },
    desc: {
      ko: "경복궁의 정문. 광화문광장과 세종대왕 동상으로 이어져요.",
      en: "The main gate of Gyeongbokgung, opening onto Gwanghwamun Square.",
      zh: "景福宫正门，连接光化门广场与世宗大王铜像。",
      ja: "景福宮の正門。光化門広場と世宗大王像へ続きます。",
    },
  },
  {
    id: "bukchon", area: "gyeongbok", cat: "culture", tier: 1, lat: 37.5826, lon: 126.983, landmark: "hanok",
    name: { ko: "북촌 한옥마을", en: "Bukchon Hanok Village", zh: "北村韩屋村", ja: "北村韓屋村" },
    desc: {
      ko: "전통 한옥 골목. 주민이 사는 곳이라 조용히 둘러봐 주세요.",
      en: "Lanes of traditional hanok homes. People live here, so please keep quiet.",
      zh: "传统韩屋小巷。这里有居民生活，请保持安静。",
      ja: "伝統的な韓屋の路地。住民が暮らしているので静かに散策を。",
    },
  },
  {
    id: "insadong", area: "gyeongbok", cat: "shop", tier: 1, lat: 37.5741, lon: 126.9856,
    name: { ko: "인사동", en: "Insadong", zh: "仁寺洞", ja: "仁寺洞" },
    desc: {
      ko: "전통 공예품 가게와 찻집, 쌈지길이 있는 거리.",
      en: "Craft shops, traditional tea houses and the Ssamziegil mall.",
      zh: "传统工艺品店、茶馆和人人Ssamziegil。",
      ja: "伝統工芸品の店や茶房、サムジキルが並ぶ通り。",
    },
  },
  {
    id: "changdeokgung", area: "gyeongbok", cat: "culture", tier: 1, lat: 37.5794, lon: 126.991,
    name: { ko: "창덕궁", en: "Changdeokgung Palace", zh: "昌德宫", ja: "昌徳宮" },
    desc: {
      ko: "유네스코 세계유산. 후원(비원)은 예약 투어로 볼 수 있어요.",
      en: "A UNESCO World Heritage palace. The Secret Garden is by guided tour.",
      zh: "联合国教科文组织世界遗产。后苑需参加预约导览。",
      ja: "ユネスコ世界遺産。後苑(秘苑)は予約制ツアーで見学。",
    },
  },
  {
    id: "samcheong", area: "gyeongbok", cat: "food", tier: 2, lat: 37.5835, lon: 126.9812,
    name: { ko: "삼청동 카페거리", en: "Samcheong-dong Café Street", zh: "三清洞咖啡街", ja: "三清洞カフェ通り" },
    desc: {
      ko: "한옥 카페와 갤러리가 이어지는 산책길.",
      en: "A stroll of hanok cafés and small galleries.",
      zh: "韩屋咖啡馆与画廊相连的散步路。",
      ja: "韓屋カフェとギャラリーが続く散歩道。",
    },
  },
  // ── 명동·남산
  {
    id: "myeongdong-street", area: "myeongdong", cat: "shop", tier: 1, lat: 37.5636, lon: 126.9822, landmark: "stalls",
    name: { ko: "명동 거리", en: "Myeongdong Street", zh: "明洞街", ja: "明洞通り" },
    desc: {
      ko: "K-뷰티 쇼핑과 저녁 길거리 음식의 중심.",
      en: "Central for K-beauty shopping and evening street food.",
      zh: "韩妆购物与夜间街头美食的中心。",
      ja: "Kビューティーの買い物と夜の屋台グルメの中心。",
    },
  },
  {
    id: "nseoultower", area: "myeongdong", cat: "view", tier: 1, lat: 37.5512, lon: 126.9882, landmark: "tower",
    name: { ko: "N서울타워", en: "N Seoul Tower", zh: "N首尔塔", ja: "Nソウルタワー" },
    desc: {
      ko: "남산 꼭대기 전망대. 케이블카나 산책로로 올라가요.",
      en: "Observatory atop Namsan. Go up by cable car or on foot.",
      zh: "南山山顶观景台，可乘缆车或步行上山。",
      ja: "南山山頂の展望台。ケーブルカーか遊歩道で。",
    },
  },
  {
    id: "namdaemun", area: "myeongdong", cat: "food", tier: 1, lat: 37.5592, lon: 126.9776,
    name: { ko: "남대문시장", en: "Namdaemun Market", zh: "南大门市场", ja: "南大門市場" },
    desc: {
      ko: "600년 역사의 전통시장. 갈치조림 골목과 호떡이 유명해요.",
      en: "A 600-year-old market, known for braised cutlassfish and hotteok.",
      zh: "拥有600年历史的传统市场，带鱼炖菜和糖饼有名。",
      ja: "600年の歴史ある市場。太刀魚の煮付けとホットクが名物。",
    },
  },
  {
    id: "cathedral", area: "myeongdong", cat: "culture", tier: 2, lat: 37.5633, lon: 126.9873, landmark: "cathedral",
    name: { ko: "명동성당", en: "Myeongdong Cathedral", zh: "明洞圣堂", ja: "明洞聖堂" },
    desc: {
      ko: "1898년 완공된 한국 최초의 고딕 성당.",
      en: "Korea’s first Gothic cathedral, completed in 1898.",
      zh: "1898年落成的韩国第一座哥特式教堂。",
      ja: "1898年完成、韓国初のゴシック様式の聖堂。",
    },
  },
  {
    id: "namsan-cable", area: "myeongdong", cat: "fun", tier: 2, lat: 37.5578, lon: 126.9824,
    name: { ko: "남산 케이블카", en: "Namsan Cable Car", zh: "南山缆车", ja: "南山ケーブルカー" },
    desc: {
      ko: "명동에서 걸어갈 수 있는 탑승장. 남산 정상까지 약 3분.",
      en: "Walkable from Myeongdong; about 3 minutes to the top.",
      zh: "从明洞步行可达，约3分钟到山顶。",
      ja: "明洞から徒歩圏。山頂まで約3分。",
    },
  },
  // ── 홍대·연남
  {
    id: "hongdae-street", area: "hongdae", cat: "fun", tier: 1, lat: 37.5563, lon: 126.9236, landmark: "stage",
    name: { ko: "홍대 거리", en: "Hongdae Street", zh: "弘大街", ja: "弘大通り" },
    desc: {
      ko: "버스킹과 인디 공연, 클럽이 모인 젊음의 거리.",
      en: "Buskers, indie gigs and clubs—Seoul’s youthful hub.",
      zh: "街头表演、独立音乐和夜店聚集的年轻街区。",
      ja: "バスキングとインディーズ、クラブが集まる若者の街。",
    },
  },
  {
    id: "yeontral", area: "hongdae", cat: "nature", tier: 2, lat: 37.5617, lon: 126.9234,
    name: { ko: "연트럴파크", en: "Yeontral Park", zh: "延南洞林荫道", ja: "ヨントラルパーク" },
    desc: {
      ko: "옛 철길을 공원으로 바꾼 경의선숲길. 피크닉 명소.",
      en: "A former rail line turned linear park—great for picnics.",
      zh: "由旧铁路改造的京义线林荫道，野餐好去处。",
      ja: "旧線路を公園にした京義線森の道。ピクニックの名所。",
    },
  },
  {
    id: "yeonnam-food", area: "hongdae", cat: "food", tier: 2, lat: 37.564, lon: 126.925,
    name: { ko: "연남동 맛집 골목", en: "Yeonnam-dong Food Alleys", zh: "延南洞美食巷", ja: "延南洞グルメ路地" },
    desc: {
      ko: "작은 식당과 카페가 골목마다 숨어 있어요.",
      en: "Small restaurants and cafés tucked into every lane.",
      zh: "小餐馆和咖啡馆藏在每条小巷里。",
      ja: "小さな食堂やカフェが路地ごとに隠れています。",
    },
  },
  {
    id: "sangsang", area: "hongdae", cat: "show", tier: 2, lat: 37.5509, lon: 126.921,
    name: { ko: "KT&G 상상마당", en: "KT&G Sangsangmadang", zh: "KT&G想象庭院", ja: "KT&Gサンサンマダン" },
    desc: {
      ko: "공연장·갤러리·디자인숍이 있는 복합문화공간.",
      en: "Arts complex with a live hall, gallery and design shop.",
      zh: "设有演出厅、画廊和设计商店的复合文化空间。",
      ja: "ライブホール、ギャラリー、デザインショップの複合文化空間。",
    },
  },
  // ── 성수·서울숲
  {
    id: "seoulforest", area: "seongsu", cat: "nature", tier: 1, lat: 37.5444, lon: 127.0374,
    name: { ko: "서울숲", en: "Seoul Forest", zh: "首尔林", ja: "ソウルの森" },
    desc: {
      ko: "사슴 우리가 있는 도심 속 대형 공원.",
      en: "A big city park with a deer enclosure.",
      zh: "市中心的大型公园，还有小鹿园。",
      ja: "鹿に会える都心の大きな公園。",
    },
  },
  {
    id: "seongsu-cafe", area: "seongsu", cat: "food", tier: 2, lat: 37.5446, lon: 127.0557, landmark: "warehouse",
    name: { ko: "성수동 카페거리", en: "Seongsu Café Street", zh: "圣水洞咖啡街", ja: "聖水洞カフェ通り" },
    desc: {
      ko: "공장과 창고를 고친 카페가 모인 '서울의 브루클린'.",
      en: "Cafés in converted factories—Seoul’s ‘Brooklyn’.",
      zh: "由工厂和仓库改造的咖啡馆，被称为“首尔布鲁克林”。",
      ja: "工場や倉庫を改装したカフェが集まる「ソウルのブルックリン」。",
    },
  },
  {
    id: "seongsu-popup", area: "seongsu", cat: "shop", tier: 1, lat: 37.5447, lon: 127.053,
    name: { ko: "성수 팝업스토어 거리", en: "Seongsu Pop-up Street", zh: "圣水快闪店街", ja: "聖水ポップアップ通り" },
    desc: {
      ko: "브랜드 팝업이 매주 바뀌는 쇼핑 거리.",
      en: "Brand pop-up stores that change every week.",
      zh: "品牌快闪店每周更换的购物街。",
      ja: "ブランドのポップアップが毎週入れ替わる通り。",
    },
  },
  {
    id: "understand", area: "seongsu", cat: "fun", tier: 2, lat: 37.5434, lon: 127.0447,
    name: { ko: "언더스탠드에비뉴", en: "Understand Avenue", zh: "Understand Avenue", ja: "アンダースタンドアベニュー" },
    desc: {
      ko: "컨테이너로 만든 문화·쇼핑 공간. 서울숲 입구에 있어요.",
      en: "A container-built culture and shopping space by Seoul Forest.",
      zh: "首尔林入口处由集装箱打造的文化购物空间。",
      ja: "ソウルの森入口にあるコンテナ造りの文化・ショッピング空間。",
    },
  },
  // ── 잠실·롯데월드
  {
    id: "lotte-tower", area: "jamsil", cat: "view", tier: 1, lat: 37.51255, lon: 127.10266, landmark: "lotte",
    name: { ko: "롯데월드타워", en: "Lotte World Tower", zh: "乐天世界塔", ja: "ロッテワールドタワー" },
    desc: {
      ko: "555m 초고층 빌딩. 118층 유리 바닥 전망대 '서울스카이'.",
      en: "555 m skyscraper with the glass-floored Seoul Sky deck.",
      zh: "555米摩天大楼，设有玻璃地板观景台“首尔天空”。",
      ja: "555mの超高層ビル。ガラス床の展望台「ソウルスカイ」。",
    },
  },
  {
    id: "lwt-skybridge", area: "jamsil", cat: "view", lat: 37.51245, lon: 127.10285,
    name: { ko: "스카이브릿지 투어", en: "Sky Bridge Tour", zh: "天空之桥之旅", ja: "スカイブリッジツアー" },
    desc: {
      ko: "서울스카이 117층에서 출발해 541m 높이 꼭대기 두 기둥 사이 야외 다리를 안전줄을 매고 건너는 체험. 예약 필수.",
      en: "Clip in and walk the open-air bridge between the tower's crown at 541 m, starting from Seoul Sky 117F. Booking required.",
      zh: "从首尔天空117层出发，系上安全绳走过541米高的室外天桥。需预约。",
      ja: "ソウルスカイ117階から出発し、高さ541mの屋外ブリッジを命綱を付けて渡る体験。要予約。",
    },
  },
  {
    id: "lwt-museum", area: "jamsil", cat: "culture", lat: 37.51285, lon: 127.10235,
    name: { ko: "롯데뮤지엄", en: "Lotte Museum of Art", zh: "乐天美术馆", ja: "ロッテミュージアム" },
    desc: {
      ko: "롯데월드타워 7층의 현대미술관. 해외 작가 대형 기획전이 자주 열려요.",
      en: "Contemporary art museum on the tower's 7th floor with big international shows.",
      zh: "位于乐天世界塔7层的现代美术馆，常有海外艺术家大型特展。",
      ja: "タワー7階の現代美術館。海外作家の大型企画展が多い。",
    },
  },
  {
    id: "lwt-aquarium", area: "jamsil", cat: "fun", tier: 2, lat: 37.51365, lon: 127.10515,
    name: { ko: "롯데월드 아쿠아리움", en: "Lotte World Aquarium", zh: "乐天世界水族馆", ja: "ロッテワールド・アクアリウム" },
    desc: {
      ko: "롯데월드몰 지하의 도심 수족관. 대형 수조와 85m 수중 터널이 인기예요.",
      en: "Underground city aquarium in the mall—big tanks and an 85 m underwater tunnel.",
      zh: "乐天世界购物中心地下的城市水族馆，大型水槽和85米水下隧道很受欢迎。",
      ja: "モール地下の都市型水族館。大水槽と85mの水中トンネルが人気。",
    },
  },
  {
    id: "lwt-mall", area: "jamsil", cat: "shop", tier: 2, lat: 37.51374, lon: 127.10421,
    name: { ko: "롯데월드몰", en: "Lotte World Mall", zh: "乐天世界购物中心", ja: "ロッテワールドモール" },
    desc: {
      ko: "롯데월드타워 아래 지하 1층~6층 대형 쇼핑몰. 패션·캐릭터숍·맛집·영화관·수족관이 한곳에.",
      en: "Huge mall under the tower (B1–6F): fashion, character shops, restaurants, cinema and aquarium in one place.",
      zh: "乐天世界塔下的大型购物中心（B1–6层），时装、角色商店、美食、影院、水族馆一应俱全。",
      ja: "タワー下の巨大モール（B1〜6階）。ファッション、キャラクターショップ、グルメ、映画館、水族館が一か所に。",
    },
  },
  {
    id: "lwt-avenuel", area: "jamsil", cat: "shop", lat: 37.51294, lon: 127.10153,
    name: { ko: "에비뉴엘 월드타워점", en: "Avenuel World Tower", zh: "AVENUEL 世界塔店", ja: "アベニュエル ワールドタワー店" },
    desc: {
      ko: "롯데의 명품 백화점. 해외 럭셔리 브랜드 매장이 모여 있고 8~9층은 면세점과 이어져요.",
      en: "Lotte's luxury department store with global designer boutiques; connects to the duty-free floors.",
      zh: "乐天的名品百货，聚集海外奢侈品牌，与免税店相连。",
      ja: "ロッテの高級百貨店。海外ラグジュアリーブランドが集まり、免税店とつながる。",
    },
  },
  {
    id: "lwt-dutyfree", area: "jamsil", cat: "shop", lat: 37.5131, lon: 127.1012,
    name: { ko: "롯데면세점 월드타워점", en: "Lotte Duty Free World Tower", zh: "乐天免税店 世界塔店", ja: "ロッテ免税店 ワールドタワー店" },
    desc: {
      ko: "에비뉴엘 8~9층의 시내 면세점. 여권을 챙겨 가면 화장품·명품을 면세가로 살 수 있어요.",
      en: "Downtown duty-free on Avenuel 8–9F—bring your passport for tax-free cosmetics and luxury goods.",
      zh: "位于AVENUEL 8–9层的市内免税店，带上护照即可免税购买化妆品和名品。",
      ja: "アベニュエル8〜9階の市内免税店。パスポートを持って化粧品やブランド品を免税で。",
    },
  },
  {
    id: "lwt-mart", area: "jamsil", cat: "shop", lat: 37.5131, lon: 127.1031,
    name: { ko: "롯데마트 월드타워점", en: "Lotte Mart World Tower", zh: "乐天玛特 世界塔店", ja: "ロッテマート ワールドタワー店" },
    desc: {
      ko: "지하 대형마트. 과자·라면·김 같은 한국 간식 기념품을 한 번에 사기 좋아요.",
      en: "Underground supermarket—easy one-stop for Korean snacks, ramyeon and seaweed souvenirs.",
      zh: "地下大型超市，零食、拉面、海苔等韩国伴手礼一次买齐。",
      ja: "地下の大型スーパー。お菓子・ラーメン・海苔などの韓国土産がまとめて買える。",
    },
  },
  {
    id: "lwt-cinema", area: "jamsil", cat: "fun", lat: 37.5141, lon: 127.1053,
    name: { ko: "롯데시네마 월드타워", en: "Lotte Cinema World Tower", zh: "乐天影院 世界塔店", ja: "ロッテシネマ ワールドタワー" },
    desc: {
      ko: "롯데월드몰 5~6층의 대형 멀티플렉스. 초대형 스크린 '수퍼플렉스' 관이 유명해요.",
      en: "Big multiplex on mall 5–6F, famous for its giant 'Superplex' screen.",
      zh: "购物中心5–6层的大型影院，以超大银幕“Superplex”闻名。",
      ja: "モール5〜6階の大型シネコン。超大型スクリーン「スーパープレックス」が有名。",
    },
  },
  {
    id: "lwt-haemok", area: "jamsil", cat: "food", lat: 37.514, lon: 127.1034,
    name: { ko: "해목 롯데월드몰점", en: "Haemok (Lotte World Mall)", zh: "海木 乐天世界购物中心店", ja: "海木 ロッテワールドモール店" },
    desc: {
      ko: "나고야식 민물장어덮밥 히츠마부시 전문점. 늘 대기가 길어 오픈 시간에 가는 게 좋아요.",
      en: "Nagoya-style hitsumabushi (grilled eel rice). Long waits—go at opening.",
      zh: "名古屋式鳗鱼饭专门店，常排长队，建议开门时去。",
      ja: "名古屋風ひつまぶし専門店。待ちが長いので開店時が狙い目。",
    },
  },
  {
    id: "lwt-seoryeong", area: "jamsil", cat: "food", lat: 37.5136, lon: 127.1046,
    name: { ko: "서령 롯데월드몰점", en: "Seoryeong (Lotte World Mall)", zh: "瑞岭 乐天世界购物中心店", ja: "ソリョン ロッテワールドモール店" },
    desc: {
      ko: "슴슴한 육수의 평양냉면과 수육·전이 맛있는 냉면집. 주말엔 대기가 있어요.",
      en: "Pyongyang-style cold noodles in a delicate broth, plus boiled pork and pancakes. Weekend queues.",
      zh: "清淡汤底的平壤冷面，配白切肉和煎饼。周末需排队。",
      ja: "あっさりスープの平壌冷麺とスユク・チヂミが美味しい店。週末は行列。",
    },
  },
  {
    id: "lwt-gordon", area: "jamsil", cat: "food", lat: 37.5134, lon: 127.1041,
    name: { ko: "고든램지 버거", en: "Gordon Ramsay Burger", zh: "戈登·拉姆齐汉堡", ja: "ゴードン・ラムゼイ・バーガー" },
    desc: {
      ko: "스타 셰프 고든 램지의 수제버거. 헬스키친 버거와 트러플 감자튀김이 대표 메뉴예요.",
      en: "Celebrity chef Gordon Ramsay's burger joint—try the Hell's Kitchen burger and truffle fries.",
      zh: "明星厨师戈登·拉姆齐的手工汉堡，招牌是地狱厨房汉堡和松露薯条。",
      ja: "スターシェフ、ゴードン・ラムゼイのバーガー。ヘルズキッチンバーガーとトリュフポテトが定番。",
    },
  },
  {
    id: "lwt-cheeseroom", area: "jamsil", cat: "food", lat: 37.514, lon: 127.1042,
    name: { ko: "치즈룸 X 테이스팅룸", en: "Cheese Room X Tasting Room", zh: "Cheese Room X Tasting Room", ja: "チーズルーム X テイスティングルーム" },
    desc: {
      ko: "치즈 플래터·파스타·와인을 분위기 있게 즐기는 레스토랑. 데이트 코스로 인기, 예약 추천.",
      en: "Cheese platters, pasta and wine in a stylish room—popular for dates; book ahead.",
      zh: "氛围感十足的奶酪拼盘、意面与葡萄酒餐厅，约会热门，建议预约。",
      ja: "チーズプレート・パスタ・ワインを雰囲気よく。デートに人気、予約推奨。",
    },
  },
  {
    id: "lwt-samsam", area: "jamsil", cat: "food", lat: 37.51413, lon: 127.10466,
    name: { ko: "쌤쌤쌤 롯데월드몰점", en: "Samsamsam (Lotte World Mall)", zh: "Samsamsam 乐天世界购物中心店", ja: "サムサムサム ロッテワールドモール店" },
    desc: {
      ko: "미국 감성 양식 다이닝. 셰프가 요리 경연 예능 '흑백요리사2'에 나와 더 유명해졌어요.",
      en: "American-style dining whose chef shot to fame on the cooking show 'Culinary Class Wars 2'.",
      zh: "美式西餐，主厨因料理竞技综艺《黑白厨师2》而更出名。",
      ja: "アメリカンな洋食ダイニング。シェフが料理対決番組『白と黒のスプーン2』に出演し話題に。",
    },
  },
  {
    id: "lwt-connectto", area: "jamsil", cat: "food", lat: 37.5133, lon: 127.1048,
    name: { ko: "커넥트투 (CONNECT TO)", en: "CONNECT TO", zh: "CONNECT TO 咖啡", ja: "CONNECT TO（コネクトトゥ）" },
    desc: {
      ko: "감각적인 인테리어의 디저트 카페. 쇼핑하다 쉬어 가기 좋아요.",
      en: "Stylish dessert café—a good break between shops.",
      zh: "装修有格调的甜品咖啡馆，逛街累了歇脚正好。",
      ja: "センスある内装のデザートカフェ。買い物の合間の休憩に。",
    },
  },
  {
    id: "lotte-world", area: "jamsil", cat: "fun", tier: 1, lat: 37.5111, lon: 127.098,
    name: { ko: "롯데월드 어드벤처", en: "Lotte World Adventure", zh: "乐天世界探险", ja: "ロッテワールド・アドベンチャー" },
    desc: {
      ko: "실내외로 이어진 대형 테마파크. 교복 대여가 인기예요.",
      en: "A huge indoor-outdoor theme park; school-uniform rental is popular.",
      zh: "室内外相连的大型主题公园，校服租赁很受欢迎。",
      ja: "屋内外のテーマパーク。制服レンタルが人気。",
    },
  },
  {
    id: "seokchon", area: "jamsil", cat: "nature", tier: 1, lat: 37.5085, lon: 127.105,
    name: { ko: "석촌호수", en: "Seokchon Lake", zh: "石村湖", ja: "石村湖" },
    desc: {
      ko: "호수 둘레 산책로. 봄 벚꽃이 특히 유명해요.",
      en: "Lakeside walk, famous for spring cherry blossoms.",
      zh: "环湖步道，春季樱花尤其有名。",
      ja: "湖畔の散歩道。春の桜が特に有名。",
    },
  },
  {
    id: "songridan", area: "jamsil", cat: "food", tier: 1, lat: 37.5089, lon: 127.1088,
    name: { ko: "송리단길", en: "Songridan-gil", zh: "松理团路", ja: "ソンリダンギル" },
    desc: {
      ko: "석촌호수 동쪽 송파동 골목에 카페·디저트·식당이 빼곡한 거리. 주택을 고친 가게가 많아 걷기만 해도 즐거워요.",
      en: "Lanes east of Seokchon Lake packed with cafés, dessert shops and restaurants—many in converted houses.",
      zh: "石村湖东侧松坡洞的小巷，咖啡馆、甜品店、餐厅林立，很多由住宅改造。",
      ja: "石村湖の東、松坡洞の路地にカフェ・スイーツ・食堂が並ぶ通り。住宅を改装した店が多い。",
    },
  },
  {
    id: "hosudan", area: "jamsil", cat: "food", tier: 2, lat: 37.5094, lon: 127.1058,
    name: { ko: "호수단길 (석촌호수 카페거리)", en: "Hosudan-gil (Seokchon Lake café street)", zh: "湖水团路（石村湖咖啡街）", ja: "ホスダンギル（石村湖カフェ通り）" },
    desc: {
      ko: "석촌호수 동호 남쪽 석촌호수로를 따라 호수뷰 카페·브런치·베이글집이 이어지는 길. 벚꽃철엔 테라스가 꽉 차요.",
      en: "Lake-view cafés, brunch and bagel spots along Seokchon-hosu-ro, south of the east lake. Terraces fill up in cherry-blossom season.",
      zh: "沿石村湖东湖南侧的石村湖路，湖景咖啡馆、早午餐和贝果店相连。樱花季露台座位爆满。",
      ja: "石村湖・東湖の南、石村湖路沿いに湖ビューのカフェやブランチ、ベーグル店が続く道。桜の季節はテラスが満席に。",
    },
  },
  {
    id: "sr-gingerbear", area: "jamsil", cat: "food", tier: 2, lat: 37.5081, lon: 127.1072,
    name: { ko: "진저베어 파이샵", en: "Ginger Bear Pie Shop", zh: "Ginger Bear 派店", ja: "ジンジャーベアー・パイショップ" },
    desc: {
      ko: "미트파이·디저트 파이로 줄 서는 유럽 시골풍 파이 가게. 연예인 방문으로도 유명하고, 정오 오픈 전부터 대기가 생겨요.",
      en: "Cottage-style pie shop famous for meat and dessert pies—queues form before the noon opening; a celebrity favorite.",
      zh: "以肉派和甜派出名的欧式乡村风派店，常有明星光顾，中午开门前就排队。",
      ja: "ミートパイとデザートパイで行列ができる欧州田舎風のパイ店。芸能人も訪れ、正午の開店前から行列。",
    },
  },
  {
    id: "sr-pepper", area: "jamsil", cat: "food", lat: 37.5095, lon: 127.1099,
    name: { ko: "카페 페퍼", en: "Cafe Pepper", zh: "Cafe Pepper 咖啡", ja: "カフェ・ペッパー" },
    desc: {
      ko: "글루텐프리 케이크·스콘으로 인기인 송리단길 디저트 카페. 진저베어의 1호점이에요.",
      en: "Songridan-gil dessert café loved for gluten-free cakes and scones—the original shop behind Ginger Bear.",
      zh: "以无麸质蛋糕和司康受欢迎的甜品咖啡馆，是 Ginger Bear 的本店。",
      ja: "グルテンフリーのケーキやスコーンが人気のデザートカフェ。ジンジャーベアーの1号店。",
    },
  },
  {
    id: "sr-godosik", area: "jamsil", cat: "food", lat: 37.51035, lon: 127.10866,
    name: { ko: "고도식", en: "Godosik", zh: "高度食", ja: "コドシク" },
    desc: {
      ko: "직원이 구워 주는 돼지 알등심·삼겹살 집. 어간장과 북어소금에 찍어 먹는 게 특징이에요.",
      en: "Pork grill where staff cook prime neck and belly for you—dip in fish-sauce soy and pollack salt.",
      zh: "店员代烤猪里脊和五花肉，蘸鱼露酱油和明太鱼盐吃。",
      ja: "スタッフが焼いてくれる豚ロース・サムギョプサルの店。魚醤と干しダラ塩で食べるのが特徴。",
    },
  },
  {
    id: "sr-tonari", area: "jamsil", cat: "food", lat: 37.50945, lon: 127.11005,
    name: { ko: "토나리 우동", en: "Tonari Udon", zh: "邻家乌冬", ja: "となりうどん" },
    desc: {
      ko: "쫄깃하고 밀도 높은 면의 자루우동·니꾸우동, 바삭한 카키아게 튀김이 인기인 우동집.",
      en: "Udon shop with dense, chewy noodles—try zaru or niku udon with crisp kakiage.",
      zh: "面条筋道紧实的乌冬店，推荐笊篱乌冬、肉乌冬和炸什锦。",
      ja: "コシの強い麺のざるうどん・肉うどんと、サクサクのかき揚げが人気。",
    },
  },
  {
    id: "sr-seobo", area: "jamsil", cat: "food", lat: 37.5096, lon: 127.1103,
    name: { ko: "서보", en: "Seobo", zh: "Seobo", ja: "ソボ" },
    desc: {
      ko: "대사관 셰프 출신이 운영하는 덮밥집. 족발덮밥과 새우국밥 두 가지 메뉴만 내요. 원격 줄서기 가능.",
      en: "Rice-bowl spot run by a former embassy chef—just two dishes: jokbal rice bowl and shrimp gukbap. Remote queue available.",
      zh: "前大使馆厨师经营的盖饭店，只有猪蹄盖饭和虾汤饭两道菜，可远程排队。",
      ja: "大使館シェフ出身が営む丼の店。豚足丼とエビクッパの2品のみ。リモート順番待ち可。",
    },
  },
  {
    id: "sr-anakne", area: "jamsil", cat: "food", lat: 37.5097, lon: 127.1097,
    name: { ko: "아낙네그루브", en: "Anakne Groove", zh: "Anakne Groove", ja: "アナクネグルーブ" },
    desc: {
      ko: "4·5층 루프탑에서 송리단길을 내려다보는 케이크 카페. 줄 서서 먹는 비주얼 케이크로 유명해요.",
      en: "Rooftop cake café on the 4th–5th floors overlooking Songridan-gil, known for showpiece cakes.",
      zh: "位于4-5楼、可俯瞰松理团路的屋顶蛋糕咖啡馆，以颜值蛋糕出名。",
      ja: "4・5階の屋上から通りを見下ろすケーキカフェ。行列のできる映えケーキで有名。",
    },
  },
  {
    id: "sr-motown", area: "jamsil", cat: "food", lat: 37.5106, lon: 127.1084,
    name: { ko: "모타운 서울", en: "Motown Seoul", zh: "Motown Seoul", ja: "モータウン・ソウル" },
    desc: {
      ko: "외국 감성 인테리어의 브런치 카페. 송리단길 북쪽 끝 조용한 골목에 있어요.",
      en: "Brunch café with an overseas vibe on a quiet lane at the north end of Songridan-gil.",
      zh: "异国风装修的早午餐咖啡馆，位于松理团路北端安静的小巷。",
      ja: "海外風インテリアのブランチカフェ。通りの北端の静かな路地に。",
    },
  },
  {
    id: "sr-vuclans", area: "jamsil", cat: "food", lat: 37.5079, lon: 127.1102,
    name: { ko: "뷰클런즈", en: "Vuclans", zh: "Vuclans", ja: "ビュークランズ" },
    desc: {
      ko: "책 읽기 좋은 조용한 스웨덴풍 카페. 은은한 향과 잔잔한 음악이 있어요.",
      en: "Quiet Swedish-style café good for reading, with soft scents and calm music.",
      zh: "适合看书的安静瑞典风咖啡馆，香气淡雅、音乐轻柔。",
      ja: "本を読むのにぴったりの静かなスウェーデン風カフェ。",
    },
  },
  {
    id: "sr-bontan", area: "jamsil", cat: "food", lat: 37.508, lon: 127.1071,
    name: { ko: "봉땅", en: "Bontan", zh: "Bontan", ja: "ボンタン" },
    desc: {
      ko: "도넛·디저트로 인기인 외국 감성 카페. 아몬드 초콜릿 도넛이 대표 메뉴예요.",
      en: "Overseas-style café popular for doughnuts—the almond chocolate is the signature.",
      zh: "以甜甜圈闻名的异国风咖啡馆，招牌是杏仁巧克力。",
      ja: "ドーナツが人気の海外風カフェ。アーモンドチョコが看板。",
    },
  },
  {
    id: "hs-knickerbocker", area: "jamsil", cat: "food", lat: 37.50967, lon: 127.10556,
    name: { ko: "니커버커 베이글", en: "Knickerbocker Bagel", zh: "Knickerbocker 贝果", ja: "ニッカーボッカー・ベーグル" },
    desc: {
      ko: "뉴욕 브루클린 본점의 한국 지점. 겉바속촉 뉴욕식 베이글 샌드위치로 평일에도 줄을 서요.",
      en: "Korean branch of a Brooklyn bagel shop—crisp-chewy New York bagel sandwiches draw weekday queues.",
      zh: "纽约布鲁克林本店的韩国分店，外脆内软的纽约贝果三明治，平日也排队。",
      ja: "NYブルックリン本店の韓国支店。外カリ中モチのベーグルサンドで平日も行列。",
    },
  },
  {
    id: "hs-nzstory", area: "jamsil", cat: "food", lat: 37.50972, lon: 127.10566,
    name: { ko: "뉴질랜드스토리", en: "New Zealand Story", zh: "新西兰故事", ja: "ニュージーランドストーリー" },
    desc: {
      ko: "2010년부터 이어온 석촌호수 브런치 집. 비건 메뉴로도 주문할 수 있어요.",
      en: "Seokchon Lake brunch spot since 2010; vegan options available.",
      zh: "2010年开业的石村湖早午餐店，可点素食。",
      ja: "2010年から続く石村湖のブランチ店。ヴィーガン対応も。",
    },
  },
  {
    id: "hs-cafedrawing", area: "jamsil", cat: "food", lat: 37.50913, lon: 127.1049,
    name: { ko: "카페드로잉 석촌호수", en: "Cafe Drawing Seokchon Lake", zh: "Cafe Drawing 石村湖店", ja: "カフェドローイング石村湖店" },
    desc: {
      ko: "호수뷰 테라스에서 브런치와 케이크를 즐기는 카페. 밤 11시 반까지 열어요.",
      en: "Brunch and cakes on a lake-view terrace; open until 11:30 pm.",
      zh: "在湖景露台享用早午餐和蛋糕，营业到晚上11点半。",
      ja: "湖ビューのテラスでブランチとケーキ。夜11時半まで。",
    },
  },
  {
    id: "hs-mip", area: "jamsil", cat: "food", lat: 37.5095, lon: 127.106,
    name: { ko: "MIP", en: "MIP", zh: "MIP", ja: "MIP" },
    desc: {
      ko: "호수 산책로 바로 앞 브런치·파스타 레스토랑. 포토부스가 있어 사진 남기기 좋아요.",
      en: "Brunch and pasta right by the lakeside walk, with a photo booth.",
      zh: "紧邻湖畔步道的早午餐与意面餐厅，有拍照亭。",
      ja: "湖の散歩道の目の前のブランチ・パスタ店。フォトブースあり。",
    },
  },
  {
    id: "hs-wickerpark", area: "jamsil", cat: "food", lat: 37.5101, lon: 127.1079,
    name: { ko: "위커파크 이스트", en: "Wicker Park East", zh: "Wicker Park East 咖啡", ja: "ウィッカーパーク・イースト" },
    desc: {
      ko: "석촌호수 동호 앞 방이삼거리의 스페셜티 커피 카페. 스모어 디저트가 시그니처예요.",
      en: "Specialty coffee at Bangi junction by the east lake; s'mores dessert is the signature.",
      zh: "位于东湖前芳荑三岔路口的精品咖啡馆，招牌是棉花糖夹心饼。",
      ja: "東湖前・芳荑三叉路のスペシャルティコーヒー店。スモアが看板。",
    },
  },
  {
    id: "bangi-market", area: "jamsil", cat: "shop", lat: 37.5102, lon: 127.1176,
    name: { ko: "방이시장", en: "Bangi Market", zh: "芳荑市场", ja: "芳荑市場" },
    desc: {
      ko: "1980년대 말 생긴 40년 골목형 전통시장. 길 건너 방이동 먹자골목과 함께 둘러보기 좋아요.",
      en: "A 40-year-old lane market from the late 1980s—pair it with Bangi-dong food alley across the road.",
      zh: "形成于1980年代末的40年胡同式传统市场，可与对面的芳荑洞美食街一起逛。",
      ja: "1980年代末にできた40年の路地型市場。向かいの芳荑洞グルメ横丁と一緒に。",
    },
  },
  // ── 여의도·한강
  {
    id: "hangang-park", area: "yeouido", cat: "nature", tier: 1, lat: 37.5284, lon: 126.934,
    name: { ko: "여의도 한강공원", en: "Yeouido Hangang Park", zh: "汝矣岛汉江公园", ja: "汝矣島漢江公園" },
    desc: {
      ko: "치킨과 맥주로 즐기는 강변 피크닉의 성지.",
      en: "The classic riverside picnic spot—chimaek by the Han.",
      zh: "炸鸡啤酒野餐的江边圣地。",
      ja: "チキンとビールで楽しむ川辺ピクニックの聖地。",
    },
  },
  {
    id: "sixtythree", area: "yeouido", cat: "view", tier: 2, lat: 37.5199, lon: 126.9402, landmark: "sixtythree",
    name: { ko: "63빌딩", en: "63 Building", zh: "63大厦", ja: "63ビル" },
    desc: {
      ko: "금빛 외관의 랜드마크. 수족관과 전망대가 있어요.",
      en: "The golden landmark tower with an aquarium and art gallery.",
      zh: "金色外观的地标，设有水族馆和观景台。",
      ja: "金色に輝くランドマーク。水族館と展望台があります。",
    },
  },
  {
    id: "thehyundai", area: "yeouido", cat: "shop", tier: 2, lat: 37.5259, lon: 126.9284,
    name: { ko: "더현대 서울", en: "The Hyundai Seoul", zh: "现代百货首尔", ja: "ザ・現代ソウル" },
    desc: {
      ko: "실내 정원이 있는 백화점. 팝업과 맛집이 많아요.",
      en: "A department store with an indoor garden, pop-ups and food hall.",
      zh: "设有室内花园的百货商场，快闪店和美食众多。",
      ja: "屋内庭園のある百貨店。ポップアップやグルメが充実。",
    },
  },
  {
    id: "yeouido-park", area: "yeouido", cat: "nature", tier: 2, lat: 37.5257, lon: 126.9227,
    name: { ko: "여의도공원", en: "Yeouido Park", zh: "汝矣岛公园", ja: "汝矣島公園" },
    desc: {
      ko: "빌딩 숲 한가운데의 넓은 공원. 자전거 타기 좋아요.",
      en: "A wide park amid the towers—good for cycling.",
      zh: "高楼之间的宽阔公园，适合骑自行车。",
      ja: "ビル街の真ん中の広い公園。サイクリングに最適。",
    },
  },
  {
    id: "magic-island", area: "jamsil", cat: "fun", tier: 2, lat: 37.5094, lon: 127.1006, landmark: "castle",
    name: { ko: "롯데월드 매직아일랜드", en: "Lotte World Magic Island", zh: "乐天世界魔幻岛", ja: "ロッテワールド マジックアイランド" },
    desc: {
      ko: "석촌호수 위 성. 밤이면 성에 불이 켜지고 퍼레이드가 열려요.",
      en: "The fairy-tale castle on Seokchon Lake, lit up at night.",
      zh: "石村湖上的童话城堡，夜晚灯火通明。",
      ja: "石村湖に浮かぶお城。夜はライトアップされます。",
    },
  },
  {
    id: "peace-gate", area: "olympic", cat: "culture", tier: 2, lat: 37.5203, lon: 127.1157, landmark: "peacegate",
    name: { ko: "세계평화의 문", en: "World Peace Gate", zh: "世界和平之门", ja: "世界平和の門" },
    desc: {
      ko: "1988 서울올림픽 기념 상징물. 날개를 펼친 지붕 아래 꺼지지 않는 불꽃이 있어요.",
      en: "The 1988 Olympics monument with wing-like roof and an eternal flame.",
      zh: "1988年首尔奥运纪念建筑，展翅般的屋顶下燃着长明火。",
      ja: "1988年ソウル五輪の記念門。翼のような屋根と聖火。",
    },
  },
  {
    id: "olympic-park", area: "olympic", cat: "nature", tier: 2, lat: 37.5196, lon: 127.1215,
    name: { ko: "올림픽공원 나홀로나무", en: "Olympic Park 'Lone Tree'", zh: "奥林匹克公园孤独树", ja: "オリンピック公園 ひとりぼっちの木" },
    desc: {
      ko: "몽촌토성 언덕 위 한 그루 나무. 사진 명소예요.",
      en: "A single tree on the Mongchon fortress hill — a famous photo spot.",
      zh: "梦村土城山坡上的一棵树，著名拍照点。",
      ja: "夢村土城の丘に立つ一本の木。写真スポット。",
    },
  },
  {
    id: "inwangsan", area: "inwangsan", cat: "outdoor", tier: 2, lat: 37.5856, lon: 126.958, landmark: "citywall",
    name: { ko: "인왕산 성곽길", en: "Inwangsan Fortress Trail", zh: "仁王山城郭路", ja: "仁王山 城郭道" },
    desc: {
      ko: "한양도성을 따라 정상(338m)까지 1시간. 서울 도심 전망이 최고예요.",
      en: "A 1-hour climb along the Seoul City Wall to a 338 m peak with city views.",
      zh: "沿汉阳都城登顶约1小时，可俯瞰首尔市中心。",
      ja: "漢陽都城沿いに山頂まで約1時間。都心の眺めが絶景。",
    },
  },
  {
    id: "seochon", area: "inwangsan", cat: "culture", tier: 1, lat: 37.5797, lon: 126.969,
    name: { ko: "서촌 골목", en: "Seochon Alleys", zh: "西村胡同", ja: "西村の路地" },
    desc: {
      ko: "한옥 카페와 작은 갤러리, 통인시장 엽전 도시락.",
      en: "Hanok cafés, small galleries and the Tongin Market coin lunchbox.",
      zh: "韩屋咖啡馆、小画廊和通仁市场铜钱便当。",
      ja: "韓屋カフェと小さなギャラリー、通仁市場のお弁当。",
    },
  },
  {
    id: "rainbow-fountain", area: "banpo", cat: "fun", tier: 1, lat: 37.5111, lon: 126.9983, landmark: "fountain", heading: -21.5,
    name: { ko: "달빛무지개분수", en: "Moonlight Rainbow Fountain", zh: "月光彩虹喷泉", ja: "月光レインボー噴水" },
    desc: {
      ko: "반포대교에서 뿜어지는 세계 최장 교량 분수. 4~10월 저녁 쇼.",
      en: "The world’s longest bridge fountain on Banpo Bridge; evening shows Apr–Oct.",
      zh: "盘浦大桥上的世界最长桥梁喷泉，4–10月晚间表演。",
      ja: "盤浦大橋の世界最長の橋の噴水。4〜10月の夜にショー。",
    },
  },
  {
    id: "sebitseom", area: "banpo", cat: "fun", tier: 2, lat: 37.5114, lon: 126.9944,
    name: { ko: "세빛섬", en: "Some Sevit Floating Islands", zh: "三光岛", ja: "セビッ島" },
    desc: {
      ko: "한강 위에 떠 있는 인공섬. 밤 조명이 아름다워요.",
      en: "Floating islands on the Han River, beautifully lit at night.",
      zh: "汉江上的人工浮岛，夜景很美。",
      ja: "漢江に浮かぶ人工島。夜のライトアップが美しい。",
    },
  },
  {
    id: "banpo-bike", area: "banpo", cat: "outdoor", lat: 37.509, lon: 126.9925,
    name: { ko: "한강 자전거길 (반포)", en: "Han River Bike Path (Banpo)", zh: "汉江自行车道 (盘浦)", ja: "漢江サイクリングロード (盤浦)" },
    desc: {
      ko: "따릉이를 빌려 한강을 따라 달려 보세요.",
      en: "Rent a Ttareungyi public bike and ride along the river.",
      zh: "租一辆首尔公共自行车沿江骑行。",
      ja: "公共自転車タルンイで川沿いを走ろう。",
    },
  },
  {
    id: "jabeolle", area: "ttukseom", cat: "fun", tier: 2, lat: 37.5307, lon: 127.0671, landmark: "jbug",
    name: { ko: "뚝섬 자벌레", en: "Ttukseom J-Bug", zh: "纛岛尺蠖展望台", ja: "トゥクソム J-Bug" },
    desc: {
      ko: "애벌레 모양 전망·문화 공간. 한강을 내려다봐요.",
      en: "A caterpillar-shaped culture space overlooking the river.",
      zh: "毛毛虫造型的展望文化空间。",
      ja: "イモムシ形の展望・文化空間。",
    },
  },
  {
    id: "ttukseom-park", area: "ttukseom", cat: "nature", tier: 2, lat: 37.5295, lon: 127.07,
    name: { ko: "뚝섬한강공원", en: "Ttukseom Hangang Park", zh: "纛岛汉江公园", ja: "トゥクソム漢江公園" },
    desc: {
      ko: "수영장·캠핑·윈드서핑까지 즐기는 한강공원.",
      en: "Pools, camping and windsurfing by the Han.",
      zh: "可游泳、露营、帆板的汉江公园。",
      ja: "プールやキャンプ、ウインドサーフィン。",
    },
  },
  {
    id: "mangwon-park", area: "mangwon", cat: "nature", tier: 2, lat: 37.5545, lon: 126.896,
    name: { ko: "망원한강공원", en: "Mangwon Hangang Park", zh: "望远汉江公园", ja: "望遠漢江公園" },
    desc: {
      ko: "노을 명소. 망원시장에서 간식을 사 들고 가요.",
      en: "A sunset spot — grab snacks at Mangwon Market first.",
      zh: "看晚霞的好地方，先去望远市场买零食。",
      ja: "夕焼けの名所。望遠市場でおやつを買って。",
    },
  },
  {
    id: "mangwon-market", area: "mangwon", cat: "food", tier: 2, lat: 37.5563, lon: 126.9061,
    name: { ko: "망원시장", en: "Mangwon Market", zh: "望远市场", ja: "望遠市場" },
    desc: {
      ko: "고로케·닭강정·칼국수가 유명한 동네 시장.",
      en: "A local market famous for croquettes, fried chicken and noodles.",
      zh: "以可乐饼、炸鸡块和刀削面闻名的市场。",
      ja: "コロッケ、タッカンジョン、カルグクスが名物。",
    },
  },
  {
    id: "namsan-trail", area: "myeongdong", cat: "outdoor", tier: 2, lat: 37.5528, lon: 126.9905,
    name: { ko: "남산 둘레길", en: "Namsan Dulle-gil Trail", zh: "南山环山步道", ja: "南山ドゥレギル" },
    desc: {
      ko: "남산을 한 바퀴 도는 7.5km 숲길. 경사가 완만해요.",
      en: "A gentle 7.5 km forest loop around Namsan.",
      zh: "环绕南山的7.5公里林间步道，坡度平缓。",
      ja: "南山を一周する7.5kmのなだらかな森の道。",
    },
  },
  {
    id: "yeouido-bike", area: "yeouido", cat: "outdoor", lat: 37.53, lon: 126.93,
    name: { ko: "여의도 한강 자전거길", en: "Yeouido Han River Bike Path", zh: "汝矣岛汉江自行车道", ja: "汝矣島 漢江サイクリングロード" },
    desc: {
      ko: "여의나루역 따릉이 대여소에서 출발하기 좋아요.",
      en: "Start from the Ttareungyi station at Yeouinaru.",
      zh: "从汝矣渡口站的公共自行车站出发。",
      ja: "汝矣ナル駅のタルンイ乗り場から出発。",
    },
  },
  {
    id: "gyeongui-path", area: "hongdae", cat: "outdoor", tier: 2, lat: 37.565, lon: 126.9215,
    name: { ko: "경의선숲길 산책로", en: "Gyeongui Line Forest Path", zh: "京义线林荫步道", ja: "京義線森の道" },
    desc: {
      ko: "연남동부터 공덕까지 이어지는 6.3km 공원길.",
      en: "A 6.3 km park path from Yeonnam-dong to Gongdeok.",
      zh: "从延南洞延伸到孔德的6.3公里公园步道。",
      ja: "延南洞から孔徳まで続く6.3kmの公園道。",
    },
  },
  // ── 데이터로 고른 꼭 가볼 곳·추천 (docs/must-see.md)
  {
    id: "cheongwadae", area: "gyeongbok", cat: "culture", tier: 1, lat: 37.5866, lon: 126.9748, landmark: "palace",
    name: { ko: "청와대", en: "Cheong Wa Dae (Blue House)", zh: "青瓦台", ja: "青瓦台" },
    desc: {
      ko: "푸른 기와의 대통령 집무실. 2022년 개방됐다가 대통령실이 돌아오며 2025년 8월부터 내부 관람이 중단됐어요. 앞길 산책은 가능해요.",
      en: "The blue-roofed presidential office. Opened to the public in 2022, but tours stopped in August 2025 when the office moved back. You can still walk the road in front.",
      zh: "蓝瓦屋顶的总统办公处。2022年曾对外开放，随着总统办公室迁回，2025年8月起暂停内部参观，门前道路仍可散步。",
      ja: "青い瓦の大統領執務室。2022年に公開されましたが、大統領室の復帰で2025年8月から内部観覧は中止。前の道の散歩はできます。",
    },
  },
  {
    id: "gwanghwamun-square", area: "gyeongbok", cat: "culture", tier: 1, lat: 37.5725, lon: 126.9769,
    name: { ko: "광화문광장", en: "Gwanghwamun Square", zh: "光化门广场", ja: "光化門広場" },
    desc: {
      ko: "세종대왕·이순신 동상이 있는 서울의 중심 광장. 밤 분수와 미디어 파사드가 멋져요.",
      en: "Seoul’s central square with statues of King Sejong and Admiral Yi; lovely fountains at night.",
      zh: "有世宗大王和李舜臣铜像的首尔中心广场，夜晚喷泉很美。",
      ja: "世宗大王と李舜臣の像があるソウルの中心広場。夜の噴水も素敵。",
    },
  },
  {
    id: "jongmyo", area: "gyeongbok", cat: "culture", tier: 1, lat: 37.5744, lon: 126.9941, landmark: "palace",
    name: { ko: "종묘", en: "Jongmyo Shrine", zh: "宗庙", ja: "宗廟" },
    desc: {
      ko: "조선 왕과 왕비의 신주를 모신 유네스코 세계유산. 101m 정전이 장엄해요.",
      en: "A UNESCO World Heritage royal shrine with a majestic 101 m main hall.",
      zh: "供奉朝鲜王室神位的世界遗产，101米长的正殿非常壮观。",
      ja: "朝鮮王室の位牌を祀る世界遺産。101mの正殿は圧巻。",
    },
  },
  {
    id: "changgyeonggung", area: "gyeongbok", cat: "culture", tier: 1, lat: 37.5789, lon: 126.9949,
    name: { ko: "창경궁", en: "Changgyeonggung Palace", zh: "昌庆宫", ja: "昌慶宮" },
    desc: {
      ko: "5대 궁궐 중 하나. 유리 온실 대온실이 사진 명소예요.",
      en: "One of the Five Grand Palaces; its glass greenhouse is a photo favorite.",
      zh: "五大宫之一，玻璃大温室是拍照胜地。",
      ja: "五大宮の一つ。ガラスの大温室が写真スポット。",
    },
  },
  {
    id: "ikseondong", area: "gyeongbok", cat: "food", tier: 2, lat: 37.574, lon: 126.9897,
    name: { ko: "익선동 한옥거리", en: "Ikseon-dong Hanok Street", zh: "益善洞韩屋街", ja: "益善洞韓屋通り" },
    desc: {
      ko: "좁은 한옥 골목에 카페·식당이 빼곡한 레트로 핫플.",
      en: "Narrow hanok alleys packed with retro cafés and restaurants.",
      zh: "狭窄韩屋小巷里满是复古咖啡馆与餐厅。",
      ja: "細い韓屋路地にレトロなカフェや食堂が並ぶ。",
    },
  },
  {
    id: "jogyesa", area: "gyeongbok", cat: "culture", tier: 2, lat: 37.573, lon: 126.9816,
    name: { ko: "조계사", en: "Jogyesa Temple", zh: "曹溪寺", ja: "曹渓寺" },
    desc: {
      ko: "도심 속 대표 사찰. 연등 축제 때 특히 화려해요.",
      en: "Seoul’s main downtown Buddhist temple, dazzling during the Lotus Lantern Festival.",
      zh: "市中心的代表寺庙，燃灯节时格外绚丽。",
      ja: "都心の代表的な寺院。燃灯祭の時期は特に華やか。",
    },
  },
  {
    id: "tongin-market", area: "inwangsan", cat: "food", tier: 2, lat: 37.5811, lon: 126.97, landmark: "stalls",
    name: { ko: "통인시장", en: "Tongin Market", zh: "通仁市场", ja: "通仁市場" },
    desc: {
      ko: "엽전으로 반찬을 골라 담는 '엽전 도시락'과 기름떡볶이가 명물.",
      en: "Buy old-style coins and fill a lunchbox stall by stall; try oil tteokbokki.",
      zh: "用古钱币挑小菜的“铜钱便当”和油炒年糕是招牌。",
      ja: "古銭で惣菜を選ぶ「古銭弁当」と油トッポッキが名物。",
    },
  },
  {
    id: "yundongju", area: "inwangsan", cat: "culture", tier: 2, lat: 37.5905, lon: 126.9661,
    name: { ko: "윤동주문학관·시인의 언덕", en: "Yun Dong-ju Literary Museum", zh: "尹东柱文学馆", ja: "尹東柱文学館" },
    desc: {
      ko: "시인 윤동주를 기리는 문학관. 언덕 위에서 서울 도심이 내려다보여요.",
      en: "Museum honoring poet Yun Dong-ju, with a hilltop view over downtown.",
      zh: "纪念诗人尹东柱的文学馆，山丘上可俯瞰市区。",
      ja: "詩人・尹東柱の文学館。丘の上から都心を一望。",
    },
  },
  {
    id: "deoksugung", area: "myeongdong", cat: "culture", tier: 1, lat: 37.5658, lon: 126.9751, landmark: "palace",
    name: { ko: "덕수궁·돌담길", en: "Deoksugung Palace & Stone Wall Road", zh: "德寿宫·石墙路", ja: "徳寿宮・石垣道" },
    desc: {
      ko: "석조전과 한옥이 어우러진 궁궐. 돌담길 산책과 수문장 교대식이 인기예요.",
      en: "A palace mixing stone Western halls and hanok; stroll its famous stone-wall road.",
      zh: "西式石造殿与韩屋并存的宫殿，石墙路散步很受欢迎。",
      ja: "石造殿と韓屋が並ぶ宮殿。石垣道の散歩が人気。",
    },
  },
  {
    id: "sungnyemun", area: "myeongdong", cat: "culture", tier: 2, lat: 37.56, lon: 126.9753, landmark: "gate",
    name: { ko: "숭례문", en: "Sungnyemun Gate", zh: "崇礼门", ja: "崇礼門" },
    desc: {
      ko: "한양도성의 남대문, 국보 1호였던 서울의 상징.",
      en: "The Great South Gate of old Seoul.",
      zh: "汉阳都城的南大门，首尔象征。",
      ja: "漢陽都城の南大門。ソウルの象徴。",
    },
  },
  {
    id: "seoul-plaza", area: "myeongdong", cat: "fun", tier: 2, lat: 37.5663, lon: 126.9779,
    name: { ko: "서울광장", en: "Seoul Plaza", zh: "首尔广场", ja: "ソウル広場" },
    desc: {
      ko: "시청 앞 잔디광장. 겨울엔 스케이트장, 여름엔 공연이 열려요.",
      en: "Lawn plaza by City Hall: ice rink in winter, concerts in summer.",
      zh: "市政厅前草坪广场，冬季滑冰场、夏季演出。",
      ja: "市庁前の芝生広場。冬はスケート場に。",
    },
  },
  {
    id: "namsangol", area: "myeongdong", cat: "culture", tier: 2, lat: 37.5593, lon: 126.9945, landmark: "hanok",
    name: { ko: "남산골한옥마을", en: "Namsangol Hanok Village", zh: "南山谷韩屋村", ja: "南山谷韓屋村" },
    desc: {
      ko: "옮겨 지은 전통 한옥 5채와 전통놀이 체험. 입장 무료.",
      en: "Five relocated traditional houses and folk games; free entry.",
      zh: "5座迁建传统韩屋与民俗游戏体验，免费入场。",
      ja: "移築された伝統韓屋と伝統遊び体験。入場無料。",
    },
  },
  {
    id: "itaewon", area: "yongsan", cat: "fun", tier: 2, lat: 37.5345, lon: 126.9946,
    name: { ko: "이태원", en: "Itaewon", zh: "梨泰院", ja: "梨泰院" },
    desc: {
      ko: "세계 음식과 바가 모인 국제 거리. 할랄 식당과 이슬람 사원도 있어요.",
      en: "Seoul’s global street of world food and bars, with halal restaurants and a mosque.",
      zh: "汇集世界美食和酒吧的国际街，有清真餐厅和清真寺。",
      ja: "世界の料理とバーが集まる国際通り。ハラール店やモスクも。",
    },
  },
  {
    id: "yongridan", area: "yongsan", cat: "food", tier: 2, lat: 37.531, lon: 126.9715,
    name: { ko: "용리단길", en: "Yongridan-gil", zh: "龙理团路", ja: "ヨンリダンギル" },
    desc: {
      ko: "신용산역 뒤 맛집·카페 골목. 요즘 서울에서 가장 뜨는 동네 중 하나.",
      en: "A buzzing food and café alley behind Sinyongsan Station.",
      zh: "新龙山站后的美食咖啡街，首尔新晋热门街区。",
      ja: "新龍山駅裏のグルメ・カフェ通り。今注目のエリア。",
    },
  },
  {
    id: "seoul-dal", area: "yeouido", cat: "view", tier: 2, lat: 37.5243, lon: 126.9216, landmark: "moon",
    name: { ko: "서울달", en: "Seoul Dal (Moon Balloon)", zh: "首尔月亮气球", ja: "ソウルダル（月の気球）" },
    desc: {
      ko: "여의도공원에서 130m까지 오르는 달 모양 열기구. 한강과 도심 야경이 한눈에.",
      en: "A moon-shaped tethered balloon rising 130 m over Yeouido Park for river and city views.",
      zh: "在汝矣岛公园升至130米的月亮气球，可俯瞰汉江与城市夜景。",
      ja: "汝矣島公園から130mまで上がる月形気球。漢江と夜景を一望。",
    },
  },
  {
    id: "hangang-cruise", area: "yeouido", cat: "fun", tier: 2, lat: 37.528, lon: 126.933,
    name: { ko: "한강 유람선 (여의도 선착장)", en: "Han River Cruise (Yeouido Pier)", zh: "汉江游船（汝矣岛码头）", ja: "漢江遊覧船（汝矣島船着場）" },
    desc: {
      ko: "한강을 따라 도는 유람선. 해 질 녘과 불꽃·음악 크루즈가 인기예요.",
      en: "River cruises from Yeouido; sunset and music cruises are popular.",
      zh: "沿汉江的游船，日落与音乐游船很受欢迎。",
      ja: "漢江を巡る遊覧船。夕暮れや音楽クルーズが人気。",
    },
  },
  {
    id: "goto-mall", area: "banpo", cat: "shop", tier: 2, lat: 37.505, lon: 127.0049,
    name: { ko: "고속터미널 지하상가 (GOTO MALL)", en: "GOTO MALL (Express Bus Terminal Underground)", zh: "高速巴士站地下商街", ja: "高速ターミナル地下商店街" },
    desc: {
      ko: "880m 지하상가에 옷·소품 가게 600여 곳. 저렴한 쇼핑 명소.",
      en: "About 600 shops along an 880 m underground arcade — budget shopping heaven.",
      zh: "880米长地下街约600家店铺，平价购物圣地。",
      ja: "880mの地下街に約600店。プチプラ買い物の聖地。",
    },
  },
  {
    id: "mongchon", area: "olympic", cat: "culture", tier: 2, lat: 37.52, lon: 127.118,
    name: { ko: "몽촌토성", en: "Mongchontoseong Fortress", zh: "梦村土城", ja: "夢村土城" },
    desc: {
      ko: "백제 초기의 흙 성. 완만한 언덕 산책길과 '나홀로나무'가 유명해요.",
      en: "An early Baekje earthen fortress with gentle trails and the famous lone tree.",
      zh: "百济早期土城，缓坡步道和“孤独树”很有名。",
      ja: "百済初期の土城。なだらかな散歩道と「一本木」が有名。",
    },
  },
  {
    id: "ddp", area: "dongdaemun", cat: "culture", tier: 1, lat: 37.5665, lon: 127.0092, landmark: "ddp",
    name: { ko: "동대문디자인플라자 (DDP)", en: "Dongdaemun Design Plaza (DDP)", zh: "东大门设计广场 (DDP)", ja: "東大門デザインプラザ (DDP)" },
    desc: {
      ko: "자하 하디드가 설계한 곡선 건축. 전시·야간 미디어쇼와 LED 장미정원이 볼거리예요.",
      en: "Zaha Hadid’s curving landmark with exhibitions, night media shows and an LED rose garden.",
      zh: "扎哈·哈迪德设计的曲线建筑，有展览、夜间媒体秀和LED玫瑰园。",
      ja: "ザハ・ハディド設計の曲線建築。展示や夜のメディアショーが見どころ。",
    },
  },
  {
    id: "gwangjang", area: "dongdaemun", cat: "food", tier: 1, lat: 37.5701, lon: 126.9997, landmark: "stalls",
    name: { ko: "광장시장", en: "Gwangjang Market", zh: "广藏市场", ja: "広蔵市場" },
    desc: {
      ko: "빈대떡·마약김밥·육회가 유명한 120년 전통시장. 외국인 방문이 가장 빠르게 늘고 있어요.",
      en: "A 120-year-old market famous for mung-bean pancakes, mini gimbap and yukhoe.",
      zh: "以绿豆煎饼、迷你紫菜包饭和生拌牛肉闻名的百年市场。",
      ja: "ピンデトック、麻薬キンパ、ユッケで有名な老舗市場。",
    },
  },
  {
    id: "dongmyo-market", area: "dongdaemun", cat: "shop", tier: 1, lat: 37.5732, lon: 127.0177,
    name: { ko: "동묘 벼룩시장 (동묘 구제시장)", en: "Dongmyo Flea Market", zh: "东庙跳蚤市场", ja: "東廟フリーマーケット" },
    desc: {
      ko: "1980년대 말 생긴 서울 대표 벼룩시장. 산더미처럼 쌓인 구제 옷 더미에서 1,000원짜리 보물을 찾고, 골동품·LP·카메라·옛 물건을 구경해요. 레트로 열풍으로 젊은 층과 외국인도 많이 찾는 '구제의 성지'.",
      en: "Seoul's iconic flea market since the late 1980s. Dig through mountains of secondhand clothes (many about ₩1,000) and browse antiques, LPs, cameras and retro odds and ends — a vintage-hunting hotspot for young locals and travelers.",
      zh: "1980年代末形成的首尔代表性跳蚤市场。在堆积如山的二手衣中淘一千韩元的宝贝，还能逛古董、黑胶唱片、相机和怀旧小物，是年轻人和游客热爱的“古着圣地”。",
      ja: "1980年代末に生まれたソウルを代表するフリーマーケット。山積みの古着から1,000ウォンのお宝を探し、骨董・LP・カメラ・レトロ雑貨を見て回れます。若者や外国人にも人気の「古着の聖地」。",
    },
  },
  {
    id: "dongmyo-shrine", area: "dongdaemun", cat: "culture", tier: 2, lat: 37.5727, lon: 127.0184,
    name: { ko: "동관왕묘 (동묘)", en: "Dongmyo Shrine (Donggwanwangmyo)", zh: "东关王庙（东庙）", ja: "東関王廟（東廟）" },
    desc: {
      ko: "삼국지의 장수 관우를 모신 사당으로 '동묘'라는 지명의 유래. 1601년에 세워졌고 보물로 지정돼 있어요. 벽돌 담과 중국풍 건축이 독특해요.",
      en: "A shrine to Guan Yu of the Three Kingdoms — the origin of the name Dongmyo. Built in 1601 and designated a national Treasure, with distinctive brick walls and Chinese-style architecture.",
      zh: "供奉《三国志》名将关羽的祠庙，“东庙”地名即由此而来。建于1601年，被指定为宝物，砖墙与中式建筑别具特色。",
      ja: "三国志の武将・関羽を祀る祠で「東廟」という地名の由来。1601年創建で宝物に指定。れんが塀と中国風の建築が独特です。",
    },
  },
  {
    id: "pungmul-market", area: "dongdaemun", cat: "shop", tier: 2, lat: 37.5734, lon: 127.024,
    name: { ko: "서울풍물시장", en: "Seoul Folk Flea Market", zh: "首尔风物市场", ja: "ソウル風物市場" },
    desc: {
      ko: "동묘 벼룩시장과 골목으로 이어지는 실내 벼룩시장. 골동품·옛 생활용품·구제 옷·전자제품이 층층이 모여 있어 비 오는 날 둘러보기 좋아요.",
      en: "An indoor flea market linked to the Dongmyo market by alleys — antiques, old household goods, vintage clothes and electronics, good for a rainy day.",
      zh: "与东庙跳蚤市场以小巷相连的室内跳蚤市场，古董、旧生活用品、二手衣和电子产品应有尽有，下雨天也适合逛。",
      ja: "東廟フリマと路地でつながる屋内のフリーマーケット。骨董、昔の生活用品、古着、電化製品が集まり、雨の日の散策にも。",
    },
  },
  {
    id: "naksan", area: "dongdaemun", cat: "view", tier: 1, lat: 37.5808, lon: 127.0077,
    name: { ko: "낙산공원·한양도성", en: "Naksan Park & City Wall", zh: "骆山公园·汉阳都城", ja: "駱山公園・漢陽都城" },
    desc: {
      ko: "성곽을 따라 걷는 야경 명소. '케이팝 데몬 헌터스' 배경으로 외국인 방문이 크게 늘었어요.",
      en: "Walk the old city wall for night views; a setting in 'KPop Demon Hunters'.",
      zh: "沿城墙散步的夜景胜地，也是《KPop猎魔女团》取景地。",
      ja: "城壁沿いの夜景スポット。『KPopガールズ！デーモン・ハンターズ』の舞台。",
    },
  },
  {
    id: "heunginjimun", area: "dongdaemun", cat: "culture", tier: 2, lat: 37.5711, lon: 127.0095, landmark: "gate",
    name: { ko: "흥인지문 (동대문)", en: "Heunginjimun Gate", zh: "兴仁之门（东大门）", ja: "興仁之門（東大門）" },
    desc: {
      ko: "한양도성의 동쪽 대문. 밤 조명이 아름다워요.",
      en: "The Great East Gate of old Seoul, beautifully lit at night.",
      zh: "汉阳都城东大门，夜晚灯光很美。",
      ja: "漢陽都城の東の大門。夜のライトアップが美しい。",
    },
  },
  {
    id: "ihwa", area: "dongdaemun", cat: "view", tier: 2, lat: 37.5795, lon: 127.0063,
    name: { ko: "이화 벽화마을", en: "Ihwa Mural Village", zh: "梨花壁画村", ja: "梨花洞壁画村" },
    desc: {
      ko: "낙산 비탈의 벽화 골목. 주민이 사는 곳이니 조용히 둘러봐요.",
      en: "Mural-painted lanes on Naksan’s slope — a residential area, so please be quiet.",
      zh: "骆山坡上的壁画小巷，居民区请保持安静。",
      ja: "駱山の斜面の壁画路地。住宅地なので静かに。",
    },
  },
  {
    id: "dongdaemun-fashion", area: "dongdaemun", cat: "shop", tier: 2, lat: 37.5675, lon: 127.007,
    name: { ko: "동대문 패션타운", en: "Dongdaemun Fashion Town", zh: "东大门时装街", ja: "東大門ファッションタウン" },
    desc: {
      ko: "새벽까지 여는 의류 도매·소매 쇼핑몰 밀집 지역.",
      en: "Clusters of fashion malls open until the small hours.",
      zh: "服装批发零售商场云集，营业至凌晨。",
      ja: "深夜まで営業するファッションビルの集まり。",
    },
  },
  {
    id: "cheonggyecheon", area: "dongdaemun", cat: "nature", tier: 2, lat: 37.5693, lon: 127.002,
    name: { ko: "청계천", en: "Cheonggyecheon Stream", zh: "清溪川", ja: "清渓川" },
    desc: {
      ko: "도심을 가로지르는 11km 개천 산책로. 여름밤 발 담그기 좋아요.",
      en: "An 11 km stream walk through downtown — dip your feet on summer nights.",
      zh: "贯穿市中心的11公里溪边步道。",
      ja: "都心を流れる11kmの小川の散歩道。",
    },
  },
  {
    id: "coex", area: "coex", cat: "shop", tier: 1, lat: 37.51012, lon: 127.0601,
    name: { ko: "코엑스몰·별마당도서관", en: "COEX Mall & Starfield Library", zh: "COEX商场·星空图书馆", ja: "COEXモール・ピョルマダン図書館" },
    desc: {
      ko: "13m 높이 책장의 별마당도서관이 있는 아시아 최대 지하 쇼핑몰.",
      en: "Asia’s largest underground mall, home to the 13 m-high Starfield Library.",
      zh: "拥有13米高书墙“星空图书馆”的亚洲最大地下商场。",
      ja: "高さ13mの本棚がある図書館を擁する巨大地下モール。",
    },
  },
  {
    id: "coex-wave", area: "coex", cat: "view", tier: 2, lat: 37.5118, lon: 127.0596,
    name: { ko: "코엑스 K-POP 광장 대형 전광판", en: "COEX K-POP Square Media Wall", zh: "COEX K-POP广场巨型屏幕", ja: "COEX K-POP広場の大型ビジョン" },
    desc: {
      ko: "파도가 넘실대는 착시 영상으로 유명한 초대형 LED 전광판.",
      en: "The giant LED wall famous for its 3D wave illusion.",
      zh: "以3D海浪错觉影像闻名的超大LED屏。",
      ja: "3Dの波の映像で有名な巨大LEDビジョン。",
    },
  },
  {
    id: "bongeunsa", area: "coex", cat: "culture", tier: 2, lat: 37.5154, lon: 127.0573, landmark: "hanok",
    name: { ko: "봉은사", en: "Bongeunsa Temple", zh: "奉恩寺", ja: "奉恩寺" },
    desc: {
      ko: "코엑스 맞은편 1,200년 사찰. 템플스테이 체험도 있어요.",
      en: "A 1,200-year-old temple across from COEX, with temple-stay programs.",
      zh: "COEX对面的千年古刹，可体验寺院寄宿。",
      ja: "COEX向かいの千年古刹。テンプルステイ体験も。",
    },
  },
  {
    id: "coex-aquarium", area: "coex", cat: "fun", tier: 2, lat: 37.5127, lon: 127.0587,
    name: { ko: "코엑스 아쿠아리움", en: "COEX Aquarium", zh: "COEX水族馆", ja: "COEXアクアリウム" },
    desc: {
      ko: "650여 종 바다생물이 사는 도심 수족관. 비 오는 날 코스로 좋아요.",
      en: "A city aquarium with about 650 species — great for rainy days.",
      zh: "约650种海洋生物的城市水族馆，雨天好去处。",
      ja: "約650種の海の生き物がいる水族館。雨の日に最適。",
    },
  },
  // ── 강남·코엑스 (선정릉·삼성역 포함) (좌표: OpenStreetMap)
  {
    id: "seonjeongneung", area: "coex", cat: "culture", tier: 2, lat: 37.50898, lon: 127.04894,
    name: { ko: "선정릉 (선릉과 정릉)", en: "Seolleung & Jeongneung Royal Tombs", zh: "宣陵和靖陵", ja: "宣陵・靖陵（ソンジョンヌン）" },
    desc: {
      ko: "빌딩 숲 한가운데 남은 조선 왕릉. 성종·정현왕후의 선릉과 중종의 정릉이 있는 유네스코 세계유산이에요. 숲길 산책이 좋고 월요일은 쉬어요.",
      en: "Joseon royal tombs of King Seongjong, Queen Jeonghyeon and King Jungjong, a UNESCO World Heritage site hidden among Gangnam's towers. Lovely wooded walk; closed Mondays.",
      zh: "高楼林立中的朝鲜王陵，安葬成宗、贞显王后与中宗，属联合国教科文组织世界遗产。林间散步很惬意，周一休息。",
      ja: "ビル街の真ん中に残る朝鮮王陵。成宗・貞顕王后の宣陵と中宗の靖陵があるユネスコ世界遺産。森の散歩道が気持ちいい。月曜休み。",
    },
  },
  {
    id: "kous", area: "coex", cat: "show", lat: 37.50995, lon: 127.04465,
    name: { ko: "한국문화의집 KOUS", en: "KOUS (Korea House of Culture)", zh: "韩国文化之家 KOUS", ja: "韓国文化の家 KOUS" },
    desc: {
      ko: "선정릉 맞은편 국가무형유산전수교육관 안의 전통 공연장. 판소리·가야금·전통춤 공연을 가까이에서 볼 수 있어요.",
      en: "Traditional performing-arts theater in the National Intangible Heritage Training Center, across from Seonjeongneung—pansori, gayageum and dance up close.",
      zh: "位于宣靖陵对面国家非物质遗产传授教育馆内的传统演出场馆，可近距离欣赏盘索里、伽倻琴和传统舞蹈。",
      ja: "宣靖陵の向かい、国家無形遺産伝授教育館内の伝統公演場。パンソリ・伽耶琴・伝統舞踊を間近で。",
    },
  },
  {
    id: "bongeunsa-maitreya", area: "coex", cat: "culture", lat: 37.5155, lon: 127.05619,
    name: { ko: "봉은사 미륵대불", en: "Bongeunsa Maitreya Buddha", zh: "奉恩寺弥勒大佛", ja: "奉恩寺 弥勒大仏" },
    desc: {
      ko: "봉은사 안쪽에 서 있는 높이 23m 돌부처. 뒤로 코엑스와 빌딩이 겹쳐 보여 사진이 잘 나와요.",
      en: "A 23 m stone Buddha inside Bongeunsa—great photos with COEX towers rising behind it.",
      zh: "奉恩寺内高23米的石佛，背后高楼与佛像同框，很适合拍照。",
      ja: "奉恩寺の奥に立つ高さ23mの石仏。背後のビル群と一緒に撮ると絵になります。",
    },
  },
  {
    id: "posco-art", area: "coex", cat: "culture", lat: 37.50579, lon: 127.0561,
    name: { ko: "포스코미술관", en: "POSCO Art Museum", zh: "浦项制铁美术馆", ja: "POSCO美術館" },
    desc: {
      ko: "포스코센터 안의 미술관. 한국 현대미술 기획전이 열리고, 건물 앞에는 프랭크 스텔라의 대형 철 조형물 '아마벨'이 있어요.",
      en: "Gallery inside POSCO Center with Korean contemporary art shows; Frank Stella's huge steel sculpture 'Amabel' stands out front.",
      zh: "浦项中心内的美术馆，举办韩国现代艺术展；楼前有弗兰克·斯特拉的大型钢铁雕塑《Amabel》。",
      ja: "POSCOセンター内の美術館。韓国現代美術の企画展があり、建物前にはフランク・ステラの巨大な鉄の彫刻「アマベル」。",
    },
  },
  {
    id: "myart-museum", area: "coex", cat: "culture", lat: 37.50767, lon: 127.06017,
    name: { ko: "마이아트뮤지엄", en: "My Art Museum", zh: "My Art Museum 美术馆", ja: "マイアートミュージアム" },
    desc: {
      ko: "삼성역 섬유센터 지하의 미술관. 해외 명화·유명 작가 대형 기획전이 자주 열려요.",
      en: "Museum in the basement of the Textile Center by Samseong Station, known for big shows of famous international artists.",
      zh: "三成站纤维中心地下的美术馆，常举办海外名画与知名艺术家大型特展。",
      ja: "三成駅の繊維センター地下の美術館。海外の名画や有名作家の大型企画展が多い。",
    },
  },
  {
    id: "coex-convention", area: "coex", cat: "show", lat: 37.5137, lon: 127.059,
    name: { ko: "코엑스 전시장", en: "COEX Convention & Exhibition Center", zh: "COEX会展中心", ja: "COEX展示場" },
    desc: {
      ko: "일 년 내내 박람회가 열리는 대형 전시장. 일러스트·캐릭터·뷰티·게임 페어처럼 여행자도 들를 만한 행사가 많아요.",
      en: "Huge expo center with fairs all year—illustration, character, beauty and game shows are fun even for visitors.",
      zh: "全年举办各类博览会的大型展馆，插画、角色、美妆、游戏展等游客也值得一逛。",
      ja: "一年中博覧会が開かれる大型展示場。イラスト・キャラクター・ビューティー・ゲームのフェアなど旅行者も楽しめる催しが多い。",
    },
  },
  {
    id: "baekam-arthall", area: "coex", cat: "show", lat: 37.51053, lon: 127.06593,
    name: { ko: "백암아트홀", en: "Baekam Art Hall", zh: "白岩艺术厅", ja: "ペガムアートホール" },
    desc: {
      ko: "삼성역 근처 중극장. 뮤지컬·연극·콘서트가 열려요.",
      en: "Mid-size theater near Samseong Station hosting musicals, plays and concerts.",
      zh: "三成站附近的中型剧场，上演音乐剧、话剧和演唱会。",
      ja: "三成駅近くの中劇場。ミュージカル・演劇・コンサートを上演。",
    },
  },
  {
    id: "megabox-coex", area: "coex", cat: "fun", lat: 37.5121, lon: 127.0581,
    name: { ko: "메가박스 코엑스", en: "Megabox COEX", zh: "Megabox COEX影城", ja: "メガボックス COEX" },
    desc: {
      ko: "코엑스몰 안 대형 멀티플렉스. 돌비 시네마 관에서 영화를 크게 즐길 수 있어요.",
      en: "Big multiplex inside COEX Mall with a Dolby Cinema screen.",
      zh: "COEX商场内的大型影城，设有杜比影院。",
      ja: "COEXモール内の大型シネコン。ドルビーシネマで迫力の上映。",
    },
  },
  {
    id: "hyundai-trade", area: "coex", cat: "shop", tier: 2, lat: 37.5086, lon: 127.0597,
    name: { ko: "현대백화점 무역센터점", en: "Hyundai Department Store (Trade Center)", zh: "现代百货 贸易中心店", ja: "現代百貨店 貿易センター店" },
    desc: {
      ko: "삼성역과 바로 이어진 백화점. 명품관과 지하 식품관이 크고, 코엑스몰과도 지하로 연결돼요.",
      en: "Department store connected to Samseong Station and COEX Mall underground—luxury floors and a big basement food hall.",
      zh: "与三成站及COEX商场地下相连的百货，名品馆与地下美食馆规模很大。",
      ja: "三成駅・COEXモールと地下でつながる百貨店。ブランド館と地下食品館が充実。",
    },
  },
  {
    id: "parnas-mall", area: "coex", cat: "shop", lat: 37.50945, lon: 127.0611,
    name: { ko: "파르나스몰", en: "Parnas Mall", zh: "Parnas购物中心", ja: "パルナスモール" },
    desc: {
      ko: "파르나스타워 아래 지하 쇼핑몰. 코엑스몰·삼성역과 이어져 비 오는 날 걸어 다니기 좋아요.",
      en: "Underground mall beneath Parnas Tower, linked to COEX Mall and Samseong Station—handy on rainy days.",
      zh: "Parnas大厦下的地下商场，与COEX商场和三成站相连，雨天逛也方便。",
      ja: "パルナスタワー下の地下モール。COEXモール・三成駅とつながり雨の日も歩きやすい。",
    },
  },
  {
    id: "wegojip", area: "coex", cat: "food", lat: 37.5114, lon: 127.05399,
    name: { ko: "외고집설렁탕", en: "Wegojip Seolleongtang", zh: "倔强雪浓汤 (외고집설렁탕)", ja: "ウェゴジプ・ソルロンタン" },
    desc: {
      ko: "한우 뼈를 오래 고아 낸 진한 설렁탕집. 수육도 인기고 점심엔 줄이 길어요.",
      en: "Rich seolleongtang (ox-bone soup) slow-simmered from Korean beef; the boiled beef slices are popular too. Expect a lunch queue.",
      zh: "用韩牛骨长时间熬制的浓郁雪浓汤，白切牛肉也很受欢迎，午餐时段常排队。",
      ja: "韓牛の骨をじっくり煮込んだ濃厚なソルロンタン。スユクも人気で昼は行列。",
    },
  },
  {
    id: "gombawi", area: "coex", cat: "food", lat: 37.51488, lon: 127.05884,
    name: { ko: "곰바위", en: "Gombawi", zh: "熊岩 (곰바위)", ja: "コムバウィ" },
    desc: {
      ko: "봉은사 앞 한우 곱창·대창구이 집. 고소한 곱창을 숯불에 구워 먹어요.",
      en: "Korean-beef gopchang and daechang (grilled tripe) house in front of Bongeunsa.",
      zh: "奉恩寺前的韩牛烤肥肠专门店，炭火烤牛小肠、大肠香气十足。",
      ja: "奉恩寺前の韓牛コプチャン・テチャン焼きの店。香ばしいホルモン焼き。",
    },
  },
  {
    id: "ayajin", area: "coex", cat: "food", lat: 37.51178, lon: 127.05476,
    name: { ko: "아야진생태찌개", en: "Ayajin Saengtae-jjigae", zh: "阿也津鲜明太鱼汤", ja: "アヤジン・センテチゲ" },
    desc: {
      ko: "얼리지 않은 명태로 끓이는 칼칼한 생태찌개 전문점.",
      en: "Specialist in spicy stew of fresh (never frozen) pollack.",
      zh: "用新鲜明太鱼炖煮的微辣鲜明太鱼汤专门店。",
      ja: "冷凍しないスケトウダラで作るピリ辛のセンテチゲ専門店。",
    },
  },
  {
    id: "samjeong-bok", area: "coex", cat: "food", lat: 37.51468, lon: 127.06399,
    name: { ko: "삼정복집", en: "Samjeong Bokjip (pufferfish)", zh: "三丁河豚 (삼정복집)", ja: "サムジョン・ポクチプ（ふぐ料理）" },
    desc: {
      ko: "복어 요리집. 맑은 복지리는 해장으로도 좋아요.",
      en: "Pufferfish restaurant—the clear bok-jiri soup is a classic hangover cure.",
      zh: "河豚料理店，清炖河豚汤也很适合解酒。",
      ja: "ふぐ料理の店。澄んだふぐちりは二日酔いにも。",
    },
  },
  // ── 종로·을지로·익선동 (좌표: OpenStreetMap)
  {
    id: "cheonggye-plaza", area: "jongno", cat: "nature", tier: 2, lat: 37.56921, lon: 126.97798,
    name: { ko: "청계광장·광통교", en: "Cheonggye Plaza & Gwangtonggyo", zh: "清溪广场·广通桥", ja: "清渓広場・広通橋" },
    desc: {
      ko: "청계천이 시작되는 광장. 계단을 내려가 물길을 따라 걸으면 조선 시대 돌다리 광통교가 나와요. 겨울엔 등불 축제로 물길 위가 환해져요.",
      en: "The plaza where Cheonggyecheon begins. Walk down the steps and along the water to Gwangtonggyo, a Joseon-era stone bridge. In winter, lantern displays light up the stream.",
      zh: "清溪川的起点广场。走下台阶沿溪而行，可以看到朝鲜时代的石桥广通桥。冬天溪流上会点亮灯笼展。",
      ja: "清渓川が始まる広場。階段を下りて水辺を歩くと朝鮮時代の石橋・広通橋へ。冬は灯籠の祭りで川面が明るく彩られる。",
    },
  },
  {
    id: "bosingak", area: "jongno", cat: "culture", tier: 2, lat: 37.56979, lon: 126.98344,
    name: { ko: "보신각", en: "Bosingak Belfry", zh: "普信阁", ja: "普信閣" },
    desc: {
      ko: "조선 시대 한양 도성의 문을 열고 닫는 시각을 알리던 종루. 해마다 12월 31일 자정 '제야의 종' 타종 행사가 열리는 곳이에요.",
      en: "The bell pavilion that once signalled the opening and closing of Hanyang's city gates. Every New Year's Eve at midnight, the bell is rung here.",
      zh: "朝鲜时代报知汉阳都城城门开闭时间的钟楼。每年12月31日午夜在这里举行“除夕敲钟”仪式。",
      ja: "朝鮮時代、漢陽都城の門の開閉時刻を知らせた鐘楼。毎年12月31日の真夜中に「除夜の鐘」の打鐘行事が行われる。",
    },
  },
  {
    id: "pimatgol", area: "jongno", cat: "food", lat: 37.57193, lon: 126.98083,
    name: { ko: "피맛골", en: "Pimatgol Alley", zh: "避马胡同", ja: "ピマッコル" },
    desc: {
      ko: "종로 큰길 뒤 좁은 골목. 말 탄 양반을 피해 서민들이 다니던 길이라 '피맛골'이라 불렸어요. 생선구이·빈대떡·막걸리 집이 이어져요.",
      en: "A narrow lane behind Jongno's main road, named for commoners who used it to avoid nobles on horseback. Grilled fish, mung-bean pancakes and makgeolli.",
      zh: "钟路大街背后的窄巷。百姓为了躲避骑马的贵族而走这条路，因此得名“避马胡同”。烤鱼、绿豆饼和米酒店相连。",
      ja: "鍾路の大通り裏の細い路地。馬に乗った両班を避けて庶民が通った道なので「避馬（ピマッ）コル」。焼き魚・ピンデトッ・マッコリの店が続く。",
    },
  },
  {
    id: "tapgol-park", area: "jongno", cat: "culture", tier: 2, lat: 37.57116, lon: 126.98827,
    name: { ko: "탑골공원", en: "Tapgol Park", zh: "塔谷公园", ja: "タプコル公園" },
    desc: {
      ko: "서울 최초의 근대 공원. 1919년 3·1 운동 때 독립선언서를 읽은 팔각정과 조선 초 원각사지 십층석탑(유리 보호각 안)이 있어요.",
      en: "Seoul's first modern park. The octagonal pavilion is where the Declaration of Independence was read in 1919, and a 15th-century ten-storey marble pagoda stands under a glass shelter.",
      zh: "首尔第一座近代公园。有1919年三一运动时宣读独立宣言的八角亭，以及朝鲜初期的圆觉寺址十层石塔（在玻璃保护阁中）。",
      ja: "ソウル初の近代公園。1919年の三・一運動で独立宣言書が読まれた八角亭と、朝鮮初期の円覚寺址十層石塔（ガラスの保護閣の中）がある。",
    },
  },
  {
    id: "seosulla-gil", area: "jongno", cat: "culture", tier: 2, lat: 37.57425, lon: 126.99189,
    name: { ko: "서순라길", en: "Seosulla-gil", zh: "西巡逻路", ja: "西巡邏キル" },
    desc: {
      ko: "종묘 서쪽 돌담을 따라 걷는 길. 담장 옆으로 한옥 카페·공방·귀금속 작업실이 이어져 익선동보다 한적하게 산책하기 좋아요.",
      en: "A lane along Jongmyo's western stone wall, lined with hanok cafés, craft studios and jewellery workshops—a quieter stroll than Ikseon-dong.",
      zh: "沿着宗庙西侧石墙的小路。墙边有韩屋咖啡馆、工坊和首饰作坊，比益善洞更清静，适合散步。",
      ja: "宗廟の西側の石垣沿いの道。韓屋カフェ・工房・宝飾工房が並び、益善洞より静かに散歩できる。",
    },
  },
  {
    id: "sewoon-rooftop", area: "jongno", cat: "view", tier: 2, lat: 37.56949, lon: 126.99516,
    name: { ko: "세운상가·세운옥상", en: "Sewoon Sangga & Rooftop", zh: "世运商街·世运屋顶", ja: "世運商街・世運屋上" },
    desc: {
      ko: "1968년에 지은 한국 첫 주상복합 전자상가. 옥상 전망대에선 종묘 숲과 남산타워가 한눈에 보이고, 안에는 세운전자박물관과 작은 공방들이 있어요.",
      en: "Korea's first mixed-use electronics arcade (1968). The rooftop deck looks out over Jongmyo's woods to N Seoul Tower; inside are the Sewoon Digital Museum and small workshops.",
      zh: "1968年建成的韩国第一座住商复合电子商街。屋顶观景台可一览宗庙树林和南山塔，里面还有世运电子博物馆和小工坊。",
      ja: "1968年に建てられた韓国初の住商複合電子商街。屋上展望台から宗廟の森と南山タワーが一望でき、中には世運電子博物館や小さな工房がある。",
    },
  },
  {
    id: "euljiro-alley", area: "jongno", cat: "fun", tier: 2, lat: 37.5662, lon: 126.9922,
    name: { ko: "을지로 골목 (힙지로)", en: "Euljiro back alleys ('Hipjiro')", zh: "乙支路小巷（Hipjiro）", ja: "乙支路の路地（ヒプチロ）" },
    desc: {
      ko: "인쇄소·공구상·조명 가게 사이 낡은 건물 위층에 간판 없는 바·카페·와인집이 숨어 있는 골목. 낮엔 작업장, 밤엔 술집 거리로 바뀌어요.",
      en: "Among print shops, tool dealers and lighting stores, sign-less bars, cafés and wine spots hide on the upper floors of old buildings—workshops by day, bar alleys by night.",
      zh: "在印刷厂、工具店和灯具店之间，旧楼上层藏着没有招牌的酒吧、咖啡馆和葡萄酒吧。白天是作坊，晚上变成酒吧街。",
      ja: "印刷所・工具店・照明店の間、古いビルの上階に看板のないバー・カフェ・ワインバーが隠れる路地。昼は作業場、夜は飲み屋街に。",
    },
  },
  {
    id: "nogari-alley", area: "jongno", cat: "food", tier: 2, lat: 37.567, lon: 126.9916,
    name: { ko: "을지로 노가리 골목", en: "Euljiro Nogari Alley", zh: "乙支路明太鱼干胡同", ja: "乙支路ノガリ横丁" },
    desc: {
      ko: "을지로3가역 근처, 해 질 무렵이면 골목에 플라스틱 의자가 깔리는 노천 호프 거리. 연탄불에 구운 노가리(어린 명태)에 생맥주 한 잔이 기본이에요.",
      en: "Near Euljiro 3-ga Station, plastic stools fill the lane at dusk for open-air beer. The classic order: draft beer with charcoal-grilled nogari (dried young pollock).",
      zh: "乙支路3街站附近，傍晚巷子里摆满塑料椅的露天啤酒街。基本搭配是炭火烤的小明太鱼干配生啤。",
      ja: "乙支路3街駅近く、日暮れになると路地にプラスチックの椅子が並ぶ屋外ビアストリート。練炭で焼いたノガリ（小さなスケトウダラの干物）に生ビールが定番。",
    },
  },
  // ── 청담·압구정 로데오 (좌표: OpenStreetMap)
  {
    id: "garosugil", area: "cheongdam", cat: "shop", tier: 2, lat: 37.52063, lon: 127.02318,
    name: { ko: "신사동 가로수길", en: "Garosu-gil (Sinsa-dong)", zh: "新沙洞林荫道", ja: "新沙洞カロスキル" },
    desc: {
      ko: "은행나무 길을 따라 브랜드 매장·편집숍·카페가 늘어선 거리. 뒷골목 '세로수길'엔 작은 식당과 디저트집이 많아요.",
      en: "A ginkgo-lined street of brand stores, boutiques and cafés. The back lanes ('Serosu-gil') hide small restaurants and dessert spots.",
      zh: "银杏树下的街道，品牌店、买手店和咖啡馆林立。后巷“世路树街”有很多小餐馆和甜品店。",
      ja: "イチョウ並木に沿ってブランド店・セレクトショップ・カフェが並ぶ通り。裏通り「セロスキル」には小さな食堂やスイーツ店が多い。",
    },
  },
  {
    id: "dosan-park", area: "cheongdam", cat: "nature", tier: 2, lat: 37.52429, lon: 127.03525,
    name: { ko: "도산공원·도산 안창호 기념관", en: "Dosan Park & Ahn Chang-ho Memorial Hall", zh: "岛山公园·岛山安昌浩纪念馆", ja: "島山公園・島山安昌浩記念館" },
    desc: {
      ko: "독립운동가 도산 안창호 선생 부부의 묘소와 기념관이 있는 조용한 공원. 둘레 골목은 플래그십 매장과 카페가 모인 '도산공원 거리'예요.",
      en: "A quiet park with the tomb and memorial hall of independence activist Ahn Chang-ho. The lanes around it are full of flagship stores and cafés.",
      zh: "安葬独立运动家岛山安昌浩夫妇并设有纪念馆的安静公园。周边小巷是旗舰店和咖啡馆聚集的“岛山公园街”。",
      ja: "独立運動家・安昌浩夫妻の墓所と記念館がある静かな公園。周りの路地は旗艦店やカフェが集まる「島山公園通り」。",
    },
  },
  {
    id: "apgujeong-rodeo", area: "cheongdam", cat: "shop", tier: 2, lat: 37.5262, lon: 127.039,
    name: { ko: "압구정 로데오거리", en: "Apgujeong Rodeo Street", zh: "狎鸥亭罗德奥街", ja: "狎鴎亭ロデオ通り" },
    desc: {
      ko: "압구정로데오역 앞 골목 일대. 디자이너 브랜드·편집숍·베이커리와 트렌디한 식당이 모여 있어요. 주말 오후가 가장 붐벼요.",
      en: "The lanes by Apgujeong Rodeo Station: designer brands, select shops, bakeries and trendy restaurants. Busiest on weekend afternoons.",
      zh: "狎鸥亭罗德奥站前的小巷一带，设计师品牌、买手店、面包店和潮流餐厅云集。周末下午最热闹。",
      ja: "狎鴎亭ロデオ駅前の路地一帯。デザイナーブランド・セレクトショップ・ベーカリーやおしゃれな飲食店が集まる。週末の午後が一番にぎわう。",
    },
  },
  {
    id: "galleria-luxury", area: "cheongdam", cat: "shop", lat: 37.52817, lon: 127.04088,
    name: { ko: "갤러리아 명품관", en: "Galleria Luxury Hall", zh: "Galleria名品馆", ja: "ギャラリア名品館" },
    desc: {
      ko: "압구정의 대표 명품 백화점. 서관(WEST)과 동관(EAST) 두 건물이고, 밤엔 서관 유리 원판 외벽에 빛 영상이 흘러요.",
      en: "Apgujeong’s landmark luxury department store in two buildings (WEST & EAST). At night the WEST façade of glass discs glows with light shows.",
      zh: "狎鸥亭代表性名品百货，分西馆和东馆两栋。夜晚西馆玻璃圆片外墙会播放灯光影像。",
      ja: "狎鴎亭を代表する高級百貨店。WESTとEASTの2棟で、夜はWEST館のガラス円盤の外壁に光の映像が流れる。",
    },
  },
  {
    id: "cheongdam-luxury", area: "cheongdam", cat: "shop", tier: 2, lat: 37.5254, lon: 127.0463,
    name: { ko: "청담 명품거리·K스타로드", en: "Cheongdam Luxury Street & K-Star Road", zh: "清潭名品街·K-Star Road", ja: "清潭ブランド通り・Kスターロード" },
    desc: {
      ko: "갤러리아에서 청담사거리까지 압구정로를 따라 세계 명품 브랜드의 플래그십 건물이 이어져요. 길 곳곳에 K팝 아이돌을 기념하는 곰 인형 조형물 '강남돌'이 서 있어요.",
      en: "From Galleria to Cheongdam Intersection, Apgujeong-ro is lined with flagship buildings of global luxury brands. Bear statues ('GangnamDol') honoring K-pop idols stand along the way.",
      zh: "从Galleria到清潭十字路口，狎鸥亭路两旁是全球奢侈品牌的旗舰大楼。沿路立着纪念K-pop偶像的熊公仔雕塑“江南Dol”。",
      ja: "ギャラリアから清潭交差点まで、狎鴎亭路沿いに世界の高級ブランドの旗艦ビルが続く。K-POPアイドルを記念したクマの像「江南ドル」が点在。",
    },
  },
  {
    id: "hyundai-apgujeong", area: "cheongdam", cat: "shop", lat: 37.52739, lon: 127.02751,
    name: { ko: "현대백화점 압구정본점", en: "Hyundai Department Store Apgujeong", zh: "现代百货狎鸥亭本店", ja: "現代百貨店 狎鴎亭本店" },
    desc: {
      ko: "압구정역과 바로 이어진 현대백화점 본점. 지하 식품관에 이름난 디저트·반찬 가게가 모여 있어요.",
      en: "Hyundai’s flagship store, linked to Apgujeong Station. The basement food hall gathers famous dessert and banchan shops.",
      zh: "与狎鸥亭站直接相连的现代百货本店，地下食品馆汇集知名甜点和小菜店。",
      ja: "狎鴎亭駅直結の現代百貨店本店。地下の食品館に有名なスイーツや惣菜の店が集まる。",
    },
  },
  // ── 한남동·한강진 (좌표: OpenStreetMap)
  {
    id: "hannam-street", area: "hannam", cat: "shop", tier: 2, lat: 37.5372, lon: 127.0032,
    name: { ko: "한남동 카페·편집숍 골목", en: "Hannam-dong café & boutique lanes", zh: "汉南洞咖啡·买手店小巷", ja: "漢南洞のカフェ・セレクトショップ路地" },
    desc: {
      ko: "한강진역에서 한남오거리 사이 이태원로·대사관로 뒷골목. 국내 디자이너 브랜드 쇼룸과 감각적인 카페, 갤러리가 언덕 골목마다 숨어 있어요.",
      en: "The back lanes off Itaewon-ro and Daesagwan-ro between Hangangjin Station and Hannam five-way junction—Korean designer showrooms, stylish cafés and galleries tucked into hilly alleys.",
      zh: "汉江镇站到汉南五岔路口之间、梨泰院路与大使馆路的后巷，韩国设计师品牌展厅、精致咖啡馆和画廊藏在坡巷里。",
      ja: "漢江鎮駅から漢南五差路の間、梨泰院路・大使館路の裏路地。韓国デザイナーブランドのショールームやおしゃれなカフェ、ギャラリーが坂道に点在。",
    },
  },
  {
    id: "hannam-leeum", area: "hannam", cat: "culture", tier: 2, lat: 37.53817, lon: 126.99865,
    name: { ko: "리움미술관", en: "Leeum Museum of Art", zh: "Leeum美术馆", ja: "リウム美術館" },
    desc: {
      ko: "고려청자·조선 백자 같은 국보급 고미술과 현대미술을 함께 보는 미술관. 마리오 보타·장 누벨·렘 콜하스가 설계한 건물도 볼거리예요. 예약 권장.",
      en: "Treasures like Goryeo celadon and Joseon porcelain alongside contemporary art, in buildings by Mario Botta, Jean Nouvel and Rem Koolhaas. Booking recommended.",
      zh: "可同时欣赏高丽青瓷、朝鲜白瓷等国宝级古美术与当代艺术。建筑出自马里奥·博塔、让·努维尔、雷姆·库哈斯之手。建议预约。",
      ja: "高麗青磁や朝鮮白磁など国宝級の古美術と現代美術を一緒に見られる美術館。マリオ・ボッタ、ジャン・ヌーヴェル、レム・コールハースの建築も見どころ。予約推奨。",
    },
  },
  {
    id: "hyundaicard-music", area: "hannam", cat: "culture", lat: 37.53664, lon: 127.0007,
    name: { ko: "현대카드 뮤직 라이브러리", en: "Music Library by Hyundai Card", zh: "现代卡音乐图书馆", ja: "現代カード ミュージックライブラリー" },
    desc: {
      ko: "희귀 LP 1만여 장을 직접 꺼내 들어 볼 수 있는 음악 도서관. 지하엔 공연장 '언더스테이지'가 있어요. 현대카드 회원과 동반 1인 입장.",
      en: "A music library with 10,000+ vinyl records you can pull and play, plus the 'Understage' gig hall below. Entry for Hyundai Card members plus one guest.",
      zh: "可亲手挑选试听一万余张珍贵黑胶唱片的音乐图书馆，地下有演出场“Understage”。现代卡会员及同行1人可入场。",
      ja: "1万枚以上の希少なLPを自由に聴ける音楽図書館。地下にはライブ会場「アンダーステージ」。現代カード会員と同伴1名が入場可。",
    },
  },
  {
    id: "maebongsan-view", area: "hannam", cat: "view", lat: 37.54422, lon: 127.00947,
    name: { ko: "매봉산 전망대", en: "Maebongsan Lookout", zh: "鹰峰山观景台", ja: "梅峰山展望台" },
    desc: {
      ko: "한남동 뒷산 숲길 끝의 작은 전망대. 한강과 강남, 남산타워가 한눈에 보이고 해 질 녘 풍경이 특히 좋아요.",
      en: "A small lookout at the end of a forest trail behind Hannam-dong, with the Han River, Gangnam and N Seoul Tower in one view—lovely at sunset.",
      zh: "汉南洞后山林间步道尽头的小观景台，汉江、江南与南山塔尽收眼底，黄昏景色尤其美。",
      ja: "漢南洞の裏山の森の道の先にある小さな展望台。漢江・江南・南山タワーが一望でき、夕暮れが特にきれい。",
    },
  },
  // ── 경리단길·해방촌 (좌표: OpenStreetMap)
  {
    id: "gyeongnidan", area: "haebangchon", cat: "food", tier: 2, lat: 37.539, lon: 126.989,
    name: { ko: "경리단길", en: "Gyeongnidan-gil", zh: "经理团路", ja: "経理団キル（キョンニダンギル）" },
    desc: {
      ko: "녹사평대로에서 남산 쪽으로 오르는 언덕길. 수제맥주·버거·세계 음식집과 작은 카페가 골목마다 있어요. '○리단길' 이름의 원조예요.",
      en: "A hillside street climbing toward Namsan, packed with craft beer, burgers, world food and tiny cafés—the original '-ridan-gil'.",
      zh: "从绿莎坪大路向南山方向的坡道，精酿啤酒、汉堡、世界美食和小咖啡馆遍布小巷，是“○理团路”名字的原型。",
      ja: "南山へ上る坂道に、クラフトビール・バーガー・世界の料理や小さなカフェが並ぶ。「○リダンギル」という呼び名の元祖。",
    },
  },
  {
    id: "haebangchon", area: "haebangchon", cat: "view", tier: 2, lat: 37.5451, lon: 126.9857,
    name: { ko: "해방촌 오거리·루프탑", en: "Haebangchon & its rooftops", zh: "解放村五岔路口·屋顶", ja: "解放村（ヘバンチョン）とルーフトップ" },
    desc: {
      ko: "남산 아래 비탈에 생긴 오래된 동네. 오거리 주변 카페·바 루프탑에서 N서울타워와 서울 야경이 한눈에 보여요. 골목이 가파르니 편한 신발로.",
      en: "An old hillside neighborhood under Namsan. Café and bar rooftops around the five-way junction look straight at N Seoul Tower and the city lights. Steep lanes—wear comfy shoes.",
      zh: "南山脚下坡地上的老街区。五岔路口周边咖啡馆、酒吧的屋顶可一览N首尔塔与夜景。巷子很陡，请穿舒适的鞋。",
      ja: "南山の斜面にできた古い町。五差路周辺のカフェやバーの屋上からNソウルタワーと夜景が一望。坂が急なので歩きやすい靴で。",
    },
  },
  {
    id: "sinheung-market", area: "haebangchon", cat: "shop", lat: 37.54521, lon: 126.98499,
    name: { ko: "해방촌 신흥시장", en: "Sinheung Market (Haebangchon)", zh: "解放村新兴市场", ja: "解放村 新興市場" },
    desc: {
      ko: "오래된 동네 시장이 지붕을 새로 얹고 작은 식당·카페·공방이 모인 골목 시장으로 바뀌었어요.",
      en: "An old neighborhood market reborn under a new roof, now full of small eateries, cafés and craft studios.",
      zh: "老社区市场加盖新屋顶后，变成聚集小餐馆、咖啡馆和工坊的巷弄市场。",
      ja: "古い町の市場に新しい屋根をかけ、小さな食堂・カフェ・工房が集まる路地市場に生まれ変わりました。",
    },
  },
  {
    id: "noksapyeong-garden", area: "haebangchon", cat: "culture", lat: 37.53476, lon: 126.98531,
    name: { ko: "녹사평역 지하예술정원", en: "Noksapyeong Station Underground Art Garden", zh: "绿莎坪站地下艺术庭院", ja: "緑莎坪駅 地下芸術庭園" },
    desc: {
      ko: "깊은 지하 역사의 둥근 유리 천장 아래를 공공미술 정원으로 꾸민 곳. 지하철을 타지 않아도 둘러볼 수 있어요.",
      en: "A deep subway concourse under a round glass dome turned into a public-art garden—free to visit without riding the train.",
      zh: "在深层地铁站圆形玻璃穹顶下打造的公共艺术庭院，不乘地铁也能参观。",
      ja: "深い地下駅の丸いガラス天井の下を公共アートの庭にした空間。地下鉄に乗らなくても見学できます。",
    },
  },
  {
    id: "bugundang-park", area: "haebangchon", cat: "culture", lat: 37.53601, lon: 126.98979,
    name: { ko: "이태원부군당역사공원", en: "Itaewon Bugundang Historic Park", zh: "梨泰院府君堂历史公园", ja: "梨泰院府君堂歴史公園" },
    desc: {
      ko: "마을 수호신을 모시던 옛 사당 '부군당'이 남아 있는 언덕 위 작은 공원. 경리단길 가는 길에 잠깐 쉬어 가기 좋아요.",
      en: "A small hilltop park around an old village-guardian shrine (bugundang)—a quiet stop on the way to Gyeongnidan-gil.",
      zh: "保留供奉村庄守护神的旧祠堂“府君堂”的山丘小公园，去经理团路途中歇脚正好。",
      ja: "村の守護神を祀った祠「府君堂」が残る丘の上の小さな公園。経理団キルへの途中のひと休みに。",
    },
  },
  {
    id: "namsan-botanical", area: "haebangchon", cat: "nature", lat: 37.5419, lon: 126.9959,
    name: { ko: "남산 야외식물원", en: "Namsan Outdoor Botanical Garden", zh: "南山野外植物园", ja: "南山野外植物園" },
    desc: {
      ko: "남산 남쪽 기슭의 무료 야외 식물원. 연못과 숲길이 있어 해방촌·경리단길에서 걸어 올라가 산책하기 좋아요.",
      en: "Free outdoor botanical garden on Namsan's southern slope, with ponds and forest paths—an easy walk up from Haebangchon or Gyeongnidan-gil.",
      zh: "南山南麓的免费野外植物园，有池塘与林间小路，从解放村、经理团路步行即可到达。",
      ja: "南山南側のふもとにある無料の野外植物園。池と森の小道があり、解放村や経理団キルから歩いて行けます。",
    },
  },
  {
    id: "seoul-mosque", area: "haebangchon", cat: "culture", lat: 37.53304, lon: 126.99782,
    name: { ko: "서울중앙성원", en: "Seoul Central Mosque", zh: "首尔中央清真寺", ja: "ソウル中央モスク" },
    desc: {
      ko: "1976년 문을 연 한국 최초의 이슬람 사원. 언덕 아래 골목에는 할랄 식당과 식료품점이 모여 있어요. 방문할 땐 단정한 옷차림으로.",
      en: "Korea's first mosque, opened in 1976; halal restaurants and grocers line the lanes below. Dress modestly when visiting.",
      zh: "1976年开放的韩国第一座清真寺，坡下小巷聚集清真餐厅和食品店。参观时请穿着得体。",
      ja: "1976年に開かれた韓国初のモスク。坂の下の路地にはハラール料理店や食料品店が集まる。訪問時は控えめな服装で。",
    },
  },
  // ── 부산 (좌표는 scripts/verify-places.mjs로 OSM과 대조함. 등급은 임시: docs/must-see.md 부산 절)
  {
    id: "haeundae-beach", area: "haeundae", cat: "nature", tier: 1, lat: 35.1587, lon: 129.1604, landmark: "parasols",
    name: { ko: "해운대해수욕장", en: "Haeundae Beach", zh: "海云台海水浴场", ja: "海雲台海水浴場" },
    desc: {
      ko: "부산을 대표하는 1.5km 모래사장. 여름엔 파라솔이 가득하고 겨울엔 빛 축제가 열려요.",
      en: "Busan’s signature 1.5 km beach, packed with parasols in summer and lit up with a light festival in winter.",
      zh: "釜山代表性的1.5公里沙滩，夏天遮阳伞林立，冬天有灯光节。",
      ja: "釜山を代表する1.5kmの砂浜。夏はパラソルでいっぱい、冬は光の祭りが開かれます。",
    },
  },
  {
    id: "dongbaekseom", area: "haeundae", cat: "nature", tier: 2, lat: 35.1541, lon: 129.1521,
    name: { ko: "동백섬", en: "Dongbaekseom Island", zh: "冬柏岛", ja: "冬柏島" },
    desc: {
      ko: "해운대 끝의 작은 섬. 바닷가 산책로를 따라 한 바퀴 돌면 광안대교와 누리마루가 보여요.",
      en: "A small island at the end of Haeundae. The seaside loop trail looks out to Gwangan Bridge and Nurimaru.",
      zh: "海云台尽头的小岛，沿海边步道绕一圈可看到广安大桥与Nurimaru。",
      ja: "海雲台の端にある小さな島。海沿いの遊歩道を一周すると広安大橋とヌリマルが見えます。",
    },
  },
  {
    id: "haeundae-market", area: "haeundae", cat: "food", tier: 2, lat: 35.1622, lon: 129.1625,
    name: { ko: "해운대시장", en: "Haeundae Market", zh: "海云台市场", ja: "海雲台市場" },
    desc: {
      ko: "해변 근처의 작은 먹거리 시장. 떡볶이, 어묵, 곰장어 같은 부산 간식을 맛볼 수 있어요.",
      en: "A small food market near the beach for Busan snacks like tteokbokki, fish cakes and grilled eel.",
      zh: "海边附近的小吃市场，可尝到炒年糕、鱼饼、烤盲鳗等釜山小吃。",
      ja: "ビーチ近くの小さな食の市場。トッポッキやおでん、ヌタウナギ焼きなど釜山のおやつを。",
    },
  },
  {
    id: "blueline-park", area: "haeundae", cat: "fun", tier: 1, lat: 35.1593, lon: 129.1695,
    name: { ko: "해운대 블루라인파크 (미포)", en: "Haeundae Blueline Park (Mipo)", zh: "海云台蓝线公园（尾浦）", ja: "海雲台ブルーラインパーク（尾浦）" },
    desc: {
      ko: "옛 철길을 따라 바다 위를 달리는 해변열차와 스카이캡슐. 미포에서 타고 청사포까지 가요.",
      en: "A beach train and sky capsules running along an old seaside railway, from Mipo to Cheongsapo.",
      zh: "沿着旧铁路在海边行驶的海滨列车与天空胶囊，从尾浦到青沙浦。",
      ja: "旧線路を走る海辺の列車とスカイカプセル。尾浦から青沙浦まで。",
    },
  },
  {
    id: "gwangalli-beach", area: "gwangalli", cat: "view", tier: 1, lat: 35.1532, lon: 129.1187, landmark: "bridge", heading: 56, lmAt: [35.1462, 129.1262],
    name: { ko: "광안리해수욕장", en: "Gwangalli Beach", zh: "广安里海水浴场", ja: "広安里海水浴場" },
    desc: {
      ko: "광안대교를 정면으로 보는 해변. 해가 지면 다리 조명이 켜지고 주말엔 드론쇼가 열리기도 해요.",
      en: "A beach facing Gwangan Bridge. The bridge lights up after sunset, and drone shows run on some weekends.",
      zh: "正对广安大桥的海滩，日落后大桥亮灯，部分周末有无人机表演。",
      ja: "広安大橋を正面に望むビーチ。日没後は橋がライトアップされ、週末にはドローンショーも。",
    },
  },
  {
    id: "millak-waterfront", area: "gwangalli", cat: "nature", tier: 2, lat: 35.1548, lon: 129.1338,
    name: { ko: "민락수변공원", en: "Millak Waterfront Park", zh: "民乐水边公园", ja: "民楽水辺公園" },
    desc: {
      ko: "광안대교가 가까이 보이는 바닷가 계단 공원. 해 질 녘부터 야경을 보러 많이 와요.",
      en: "Seaside steps with a close view of Gwangan Bridge, busy from sunset for the night view.",
      zh: "近看广安大桥的海边阶梯公园，傍晚起很多人来看夜景。",
      ja: "広安大橋を間近に望む海辺の階段公園。夕暮れから夜景を見に人が集まります。",
    },
  },
  {
    id: "jagalchi", area: "nampo", cat: "food", tier: 1, lat: 35.0966, lon: 129.0305, landmark: "seagull",
    name: { ko: "자갈치시장", en: "Jagalchi Fish Market", zh: "札嘎其市场", ja: "チャガルチ市場" },
    desc: {
      ko: "한국 최대 수산시장. 1층에서 고른 해산물을 2층 식당에서 바로 먹을 수 있어요.",
      en: "Korea’s biggest fish market. Pick seafood on the ground floor and have it cooked upstairs.",
      zh: "韩国最大的水产市场，在一楼挑好海鲜可在二楼餐厅直接享用。",
      ja: "韓国最大の水産市場。1階で選んだ海産物を2階の食堂ですぐ味わえます。",
    },
  },
  {
    id: "yeongdo-bridge", area: "nampo", cat: "view", tier: 2, lat: 35.0956, lon: 129.0364,
    name: { ko: "영도대교", en: "Yeongdodaegyo Bridge", zh: "影岛大桥", ja: "影島大橋" },
    desc: {
      ko: "남포동과 영도를 잇는 도개교. 매일 오후 2시에 다리 한쪽이 들어 올려져요.",
      en: "A drawbridge linking Nampo-dong and Yeongdo; one side lifts every day at 2 p.m.",
      zh: "连接南浦洞与影岛的开合桥，每天下午2点桥面一侧会升起。",
      ja: "南浦洞と影島を結ぶ跳ね橋。毎日午後2時に片側が持ち上がります。",
    },
  },
  {
    id: "gukje-market", area: "nampo", cat: "shop", tier: 1, lat: 35.1013, lon: 129.0277,
    name: { ko: "국제시장", en: "Gukje Market", zh: "国际市场", ja: "国際市場" },
    desc: {
      ko: "한국전쟁 피란민이 일군 큰 재래시장. 옆 부평깡통시장은 밤이 되면 야시장이 열려요.",
      en: "A big traditional market started by Korean War refugees. Next-door Bupyeong Kkangtong Market runs a night market.",
      zh: "由朝鲜战争难民建起的大型传统市场，旁边的富平罐头市场晚上有夜市。",
      ja: "朝鮮戦争の避難民が築いた大きな市場。隣の富平カントン市場では夜市が開かれます。",
    },
  },
  {
    id: "biff-square", area: "nampo", cat: "food", tier: 2, lat: 35.0985, lon: 129.028,
    name: { ko: "BIFF광장", en: "BIFF Square", zh: "BIFF广场", ja: "BIFF広場" },
    desc: {
      ko: "부산국제영화제가 시작된 거리. 바닥의 영화인 손도장과 씨앗호떡 노점이 유명해요.",
      en: "Where the Busan International Film Festival began, known for stars’ handprints and seed-filled hotteok stalls.",
      zh: "釜山国际电影节的发源地，以地上的影人手印和坚果糖饼摊闻名。",
      ja: "釜山国際映画祭が始まった通り。映画人の手形とシアッホットクの屋台が有名。",
    },
  },
  {
    id: "yongdusan-park", area: "nampo", cat: "view", tier: 2, lat: 35.1008, lon: 129.0324, landmark: "btower",
    name: { ko: "용두산공원·부산타워", en: "Yongdusan Park & Busan Tower", zh: "龙头山公园·釜山塔", ja: "龍頭山公園・釜山タワー" },
    desc: {
      ko: "남포동 언덕 위 공원. 부산타워 전망대에서 항구와 영도가 한눈에 보여요.",
      en: "A hilltop park above Nampo-dong; Busan Tower’s deck overlooks the port and Yeongdo.",
      zh: "南浦洞山丘上的公园，从釜山塔观景台可一览港口与影岛。",
      ja: "南浦洞の丘の上の公園。釜山タワーの展望台から港と影島が一望できます。",
    },
  },
  {
    id: "gamcheon-village", area: "gamcheon", cat: "culture", tier: 1, lat: 35.0975, lon: 129.0106, landmark: "village",
    name: { ko: "감천문화마을", en: "Gamcheon Culture Village", zh: "甘川文化村", ja: "甘川文化村" },
    desc: {
      ko: "산비탈에 알록달록한 집이 계단처럼 이어진 마을. 주민이 사는 곳이라 조용히 둘러봐 주세요.",
      en: "Colorful houses stacked up a hillside. People live here, so please keep quiet.",
      zh: "五颜六色的房子沿山坡层层排列，这里有居民生活，请保持安静。",
      ja: "カラフルな家が斜面に階段状に並ぶ村。住民が暮らしているので静かに散策を。",
    },
  },
  {
    id: "huinnyeoul", area: "yeongdo", cat: "culture", tier: 1, lat: 35.0775, lon: 129.0456, landmark: "whitevillage", heading: 45, lmAt: [35.07768, 129.04582],
    name: { ko: "흰여울문화마을", en: "Huinnyeoul Culture Village", zh: "白浅滩文化村", ja: "フィンヨウル文化村" },
    desc: {
      ko: "영도 바닷가 절벽 위 골목 마을. 바다를 끼고 걷는 해안 산책로와 작은 카페들이 있어요.",
      en: "A cliffside lane village in Yeongdo with a seaside trail and small cafés.",
      zh: "影岛海边悬崖上的小巷村落，有临海步道与小咖啡馆。",
      ja: "影島の海辺の崖の上にある路地の村。海沿いの遊歩道と小さなカフェがあります。",
    },
  },
  {
    id: "jeonpo-cafe-street", area: "seomyeon", cat: "cafe", tier: 1, lat: 35.1555, lon: 129.064,
    name: { ko: "전포카페거리", en: "Jeonpo Café Street", zh: "田浦咖啡街", ja: "田浦カフェ通り" },
    desc: {
      ko: "옛 공구 상가 골목에 개성 있는 카페와 디저트 가게가 모인 거리.",
      en: "Old tool-shop lanes now filled with distinctive cafés and dessert spots.",
      zh: "昔日工具商街的小巷里聚集了各具特色的咖啡馆与甜品店。",
      ja: "かつての工具街の路地に個性的なカフェやスイーツ店が集まる通り。",
    },
  },
  {
    id: "seomyeon-food-alley", area: "seomyeon", cat: "food", tier: 2, lat: 35.1557, lon: 129.0584,
    name: { ko: "서면 돼지국밥골목", en: "Seomyeon Pork Soup Alley", zh: "西面猪肉汤饭胡同", ja: "西面テジクッパ通り" },
    desc: {
      ko: "부산 대표 음식인 돼지국밥집이 모여 있는 골목.",
      en: "An alley of restaurants serving dwaeji-gukbap, Busan’s classic pork and rice soup.",
      zh: "聚集了釜山代表美食猪肉汤饭店的胡同。",
      ja: "釜山名物テジクッパ（豚肉スープご飯）の店が集まる路地。",
    },
  },
  {
    id: "haedong-yonggungsa", area: "haedong", cat: "culture", tier: 1, lat: 35.1883, lon: 129.2233, landmark: "temple",
    name: { ko: "해동용궁사", en: "Haedong Yonggungsa Temple", zh: "海东龙宫寺", ja: "海東龍宮寺" },
    desc: {
      ko: "바닷가 바위 위에 지어진 절. 해 뜰 무렵 풍경이 특히 아름다워요.",
      en: "A temple built on seaside rocks, especially beautiful around sunrise.",
      zh: "建在海边岩石上的寺庙，日出时分风景尤其美丽。",
      ja: "海辺の岩の上に建つお寺。日の出の頃の景色が特に美しい。",
    },
  },
  {
    id: "the-bay-101", area: "haeundae", cat: "view", tier: 2, lat: 35.1563, lon: 129.1521,
    name: { ko: "더베이101", en: "The Bay 101", zh: "The Bay 101", ja: "ザ・ベイ101" },
    desc: {
      ko: "마린시티 마천루가 바다에 비치는 야경 명소. 요트 선착장 옆 테라스에서 바라봐요.",
      en: "A night-view spot where Marine City’s skyscrapers reflect on the water, seen from terraces by the yacht pier.",
      zh: "海洋城摩天楼倒映在海面上的夜景胜地，可在游艇码头旁的露台欣赏。",
      ja: "マリンシティの摩天楼が海に映る夜景スポット。ヨット桟橋横のテラスから眺めます。",
    },
  },
  {
    id: "busan-x-the-sky", area: "haeundae", cat: "view", tier: 1, lat: 35.1603, lon: 129.169, landmark: "lct",
    name: { ko: "엘시티·부산엑스더스카이", en: "LCT & BUSAN X the SKY", zh: "LCT·釜山X the SKY", ja: "LCT・釜山Xザ・スカイ" },
    desc: {
      ko: "해운대 끝에 선 411.6m 엘시티 랜드마크타워. 99~100층 전망대에서 해운대 해변과 광안대교, 맑은 날엔 대마도 쪽 수평선까지 내려다봐요.",
      en: "LCT’s 411.6 m Landmark Tower at the end of Haeundae. The 99th–100th floor observatory looks over the beach, Gwangan Bridge and, on clear days, the horizon toward Tsushima.",
      zh: "矗立在海云台尽头、高411.6米的LCT地标塔。99～100层观景台可俯瞰海云台海滩、广安大桥，晴天还能望见对马岛方向的海平线。",
      ja: "海雲台の端に立つ高さ411.6mのLCTランドマークタワー。99〜100階の展望台から海雲台ビーチや広安大橋、晴れた日には対馬方面の水平線まで見渡せます。",
    },
  },
  {
    id: "doosan-zenith", area: "haeundae", cat: "view", tier: 2, lat: 35.1567, lon: 129.1462, landmark: "zenith",
    name: { ko: "두산위브더제니스", en: "Doosan We've the Zenith", zh: "斗山Weve the Zenith", ja: "斗山ウィーブ・ザ・ゼニス" },
    desc: {
      ko: "마린시티 스카이라인의 주인공. 301m를 비롯한 세 동이 물결치는 흰 발코니 띠를 두르고 서 있어, 동백섬이나 광안리에서 보면 더 멋져요.",
      en: "The star of the Marine City skyline: three towers, the tallest 301 m, wrapped in wavy white balcony bands. Best seen from Dongbaekseom or Gwangalli.",
      zh: "海洋城天际线的主角。以301米为首的三栋楼环绕着波浪般的白色阳台线条，从冬柏岛或广安里看更壮观。",
      ja: "マリンシティのスカイラインの主役。301mを筆頭に3棟が波打つ白いバルコニーの帯をまとい、冬柏島や広安里から眺めると見事です。",
    },
  },
  {
    id: "haeundae-ipark", area: "haeundae", cat: "view", tier: 2, lat: 35.15624, lon: 129.14257, landmark: "ipark",
    name: { ko: "해운대 아이파크", en: "Haeundae I’Park", zh: "海云台I’Park", ja: "海雲台アイパーク" },
    desc: {
      ko: "바다를 향해 돛을 부풀린 듯한 유리 탑들. 건축가 다니엘 리베스킨트가 설계했고, 더베이101 테라스에서 보면 물에 비친 모습까지 한눈에 들어와요.",
      en: "Glass towers shaped like sails swelling toward the sea, designed by architect Daniel Libeskind. From the Bay 101 terrace you see them and their reflection together.",
      zh: "像朝大海鼓起的风帆一样的玻璃塔楼，由建筑师丹尼尔·里伯斯金设计。在The Bay 101露台上能连同倒影一起尽收眼底。",
      ja: "海に向かって帆をふくらませたようなガラスのタワー。建築家ダニエル・リベスキンドの設計で、ザ・ベイ101のテラスから水面に映る姿まで一望できます。",
    },
  },
  {
    id: "nurimaru", area: "haeundae", cat: "culture", tier: 2, lat: 35.1524, lon: 129.1514,
    name: { ko: "누리마루 APEC하우스", en: "Nurimaru APEC House", zh: "Nurimaru APEC会议中心", ja: "ヌリマルAPECハウス" },
    desc: {
      ko: "2005년 APEC 정상회의가 열린 동백섬 끝의 건물. 한국 정자를 본뜬 지붕과 바다 전망이 볼거리예요.",
      en: "Venue of the 2005 APEC summit at the tip of Dongbaekseom, with a roof modeled on a Korean pavilion and sweeping sea views.",
      zh: "2005年APEC峰会举办地，位于冬柏岛尽头，屋顶仿韩式亭子，海景开阔。",
      ja: "2005年APECサミットが開かれた冬柏島の先の建物。韓国の東屋を模した屋根と海の眺めが見どころ。",
    },
  },
  {
    id: "millak-fish-market", area: "gwangalli", cat: "food", tier: 2, lat: 35.1542, lon: 129.1279,
    name: { ko: "민락어민활어직판장", en: "Millak Fishermen’s Market", zh: "民乐渔民活鱼直销场", ja: "民楽漁民活魚直売場" },
    desc: {
      ko: "어민들이 직접 잡은 활어를 고르면 바로 회를 떠 주는 곳. 회를 들고 민락수변공원에서 먹기도 해요.",
      en: "Pick live fish caught by local fishermen and have it sliced into sashimi on the spot; many take it to Millak Waterfront Park.",
      zh: "挑选渔民现捕的活鱼，现场切成生鱼片，不少人带到民乐水边公园享用。",
      ja: "漁師が獲った活魚を選ぶとその場で刺身にしてくれます。民楽水辺公園で食べる人も。",
    },
  },
  {
    id: "bupyeong-market", area: "nampo", cat: "food", tier: 1, lat: 35.1014, lon: 129.0257,
    name: { ko: "부평깡통시장", en: "Bupyeong Kkangtong Market", zh: "富平罐头市场", ja: "富平カントン市場" },
    desc: {
      ko: "통조림을 팔던 데서 이름이 붙은 시장. 저녁엔 야시장이 열려 어묵·유부주머니 같은 간식을 맛봐요.",
      en: "Named for the canned goods once sold here; its night market serves Busan snacks like fish cakes and stuffed tofu pouches.",
      zh: "因昔日售卖罐头而得名，夜市有鱼饼、福袋等釜山小吃。",
      ja: "缶詰を売っていたことから名付けられた市場。夜市ではおでんや油揚げ巾着などを。",
    },
  },
  {
    id: "bosu-book-alley", area: "nampo", cat: "culture", tier: 2, lat: 35.1032, lon: 129.0262,
    name: { ko: "보수동 책방골목", en: "Bosu-dong Book Alley", zh: "宝水洞书店胡同", ja: "宝水洞古本屋通り" },
    desc: {
      ko: "한국전쟁 때 피란민이 헌책을 팔며 생긴 골목. 지금도 헌책방이 줄지어 있어요.",
      en: "An alley born when war refugees sold used books in the 1950s; secondhand bookshops still line it today.",
      zh: "朝鲜战争时期难民卖旧书形成的胡同，如今旧书店依然林立。",
      ja: "朝鮮戦争の避難民が古本を売り始めた路地。今も古本屋が並びます。",
    },
  },
  {
    id: "busan-modern-history", area: "nampo", cat: "culture", tier: 2, lat: 35.1027, lon: 129.0335,
    name: { ko: "부산근현대역사관", en: "Busan Museum of Modern History", zh: "釜山近现代历史馆", ja: "釜山近現代歴史館" },
    desc: {
      ko: "옛 은행 건물을 고쳐 부산의 개항부터 피란수도 시절까지를 보여 주는 박물관.",
      en: "A former bank building turned museum tracing Busan from its port opening to its days as the wartime capital.",
      zh: "由旧银行建筑改建的博物馆，展示釜山从开港到战时首都的历史。",
      ja: "旧銀行の建物を改修し、釜山の開港から避難首都時代までを伝える博物館。",
    },
  },
  {
    id: "gwangbok-ro", area: "nampo", cat: "shop", tier: 2, lat: 35.0991, lon: 129.031,
    name: { ko: "광복로 패션거리", en: "Gwangbok-ro Fashion Street", zh: "光复路时尚街", ja: "光復路ファッション通り" },
    desc: {
      ko: "남포동의 대표 쇼핑 거리. 겨울엔 크리스마스트리 축제로 반짝여요.",
      en: "Nampo’s main shopping street, sparkling with a Christmas tree festival in winter.",
      zh: "南浦洞代表性购物街，冬季有圣诞树节点亮街道。",
      ja: "南浦洞を代表するショッピング通り。冬はクリスマスツリー祭りできらめきます。",
    },
  },
  {
    id: "forty-steps", area: "nampo", cat: "culture", tier: 2, lat: 35.1037, lon: 129.0365,
    name: { ko: "40계단 문화관광테마거리", en: "40 Steps Culture Street", zh: "40台阶文化观光街", ja: "40階段文化観光通り" },
    desc: {
      ko: "피란민들이 헤어진 가족을 기다리던 계단. 그 시절을 담은 조형물이 거리에 놓여 있어요.",
      en: "Steps where war refugees once waited for lost family; sculptures along the street recall that era.",
      zh: "战时难民等待失散亲人的台阶，街上的雕塑再现了那个年代。",
      ja: "避難民が生き別れた家族を待った階段。当時を伝える彫刻が通りに並びます。",
    },
  },
  {
    id: "biseok-village", area: "gamcheon", cat: "culture", tier: 2, lat: 35.0985, lon: 129.0158,
    name: { ko: "아미동 비석문화마을", en: "Ami-dong Tombstone Village", zh: "峨嵋洞碑石文化村", ja: "峨嵋洞碑石文化村" },
    desc: {
      ko: "피란민들이 옛 일본인 묘지 위에 집을 지은 마을. 담장과 계단 곳곳에 비석이 남아 있어요.",
      en: "A village refugees built atop a former Japanese cemetery; old tombstones still show in walls and steps.",
      zh: "难民在旧日本人墓地上建屋形成的村落，墙壁与台阶中仍可见墓碑。",
      ja: "避難民が旧日本人墓地の上に家を建てた村。塀や階段に墓石が残っています。",
    },
  },
  {
    id: "cheonmasan-park", area: "gamcheon", cat: "view", tier: 2, lat: 35.0903, lon: 129.0129,
    name: { ko: "천마산 조각공원", en: "Cheonmasan Sculpture Park", zh: "天马山雕塑公园", ja: "天馬山彫刻公園" },
    desc: {
      ko: "감천 뒤 언덕의 공원. 남항과 영도, 자갈치 일대가 한눈에 내려다보여요.",
      en: "A hillside park behind Gamcheon with views over the South Port, Yeongdo and Jagalchi.",
      zh: "甘川后山上的公园，可俯瞰南港、影岛与札嘎其一带。",
      ja: "甘川の裏山の公園。南港や影島、チャガルチ一帯を見渡せます。",
    },
  },
  {
    id: "kkangkkangi-village", area: "yeongdo", cat: "culture", tier: 2, lat: 35.0911, lon: 129.0346,
    name: { ko: "깡깡이 예술마을", en: "Kkangkkangi Art Village", zh: "铛铛艺术村", ja: "カンカンイ芸術村" },
    desc: {
      ko: "배의 녹을 망치로 두드려 떼던 소리에서 이름이 붙은 수리조선소 마을. 벽화와 작은 박물관이 있어요.",
      en: "A ship-repair neighborhood named after the clanging of hammers chipping rust off hulls, now with murals and a small museum.",
      zh: "因锤打船身除锈的“铛铛”声而得名的修船厂村落，有壁画和小博物馆。",
      ja: "船の錆を叩き落とす音から名付けられた修理造船所の町。壁画や小さな博物館があります。",
    },
  },
  {
    id: "bongnaesan", area: "yeongdo", cat: "outdoor", tier: 2, lat: 35.0819, lon: 129.0513,
    name: { ko: "봉래산", en: "Bongnaesan Mountain", zh: "蓬莱山", ja: "蓬莱山" },
    desc: {
      ko: "영도 한가운데 솟은 산. 정상까지 한 시간 남짓이고 부산항 대교와 바다가 내려다보여요.",
      en: "The peak at the heart of Yeongdo, about an hour’s hike up, overlooking the Busan Harbor Bridge and the sea.",
      zh: "耸立在影岛中央的山，登顶约一小时，可俯瞰釜山港大桥与大海。",
      ja: "影島の真ん中にそびえる山。山頂まで1時間ほどで、釜山港大橋と海を見下ろせます。",
    },
  },
  {
    id: "busan-citizens-park", area: "seomyeon", cat: "nature", tier: 1, lat: 35.1689, lon: 129.0577,
    name: { ko: "부산시민공원", en: "Busan Citizens Park", zh: "釜山市民公园", ja: "釜山市民公園" },
    desc: {
      ko: "옛 미군 기지 자리를 넓은 잔디밭과 숲으로 바꾼 공원. 산책과 피크닉하기 좋아요.",
      en: "A former US Army base turned into wide lawns and woods, great for walks and picnics.",
      zh: "由前美军基地改建的公园，草坪宽阔、树林茂密，适合散步野餐。",
      ja: "旧米軍基地の跡地を広い芝生と森にした公園。散歩やピクニックに。",
    },
  },
  {
    id: "seomyeon-1st-street", area: "seomyeon", cat: "shop", tier: 2, lat: 35.1567, lon: 129.0596,
    name: { ko: "서면 젊음의 거리", en: "Seomyeon Youth Street", zh: "西面青春街", ja: "西面若者通り" },
    desc: {
      ko: "옷 가게와 맛집, 술집이 모인 부산 최대 번화가. 밤늦게까지 북적여요.",
      en: "Busan’s busiest downtown strip of clothing shops, eateries and bars, lively until late.",
      zh: "聚集服饰店、美食与酒吧的釜山最大闹市区，热闹到深夜。",
      ja: "服屋やグルメ、酒場が集まる釜山最大の繁華街。夜遅くまでにぎわいます。",
    },
  },
  {
    id: "bujeon-market", area: "seomyeon", cat: "food", tier: 2, lat: 35.1609, lon: 129.0611,
    name: { ko: "부전시장", en: "Bujeon Market", zh: "釜田市场", ja: "釜田市場" },
    desc: {
      ko: "부산에서 가장 큰 재래시장 가운데 하나. 어묵과 떡, 해산물을 싸게 살 수 있어요.",
      en: "One of Busan’s largest traditional markets, with fish cakes, rice cakes and seafood at local prices.",
      zh: "釜山最大的传统市场之一，鱼饼、年糕与海鲜价格实惠。",
      ja: "釜山最大級の在来市場。おでんや餅、海産物が手頃に買えます。",
    },
  },
  {
    id: "lotte-world-busan", area: "haedong", cat: "fun", tier: 2, lat: 35.196, lon: 129.2125,
    name: { ko: "롯데월드 어드벤처 부산", en: "Lotte World Adventure Busan", zh: "乐天世界探险公园釜山", ja: "ロッテワールド・アドベンチャー釜山" },
    desc: {
      ko: "동화 속 성을 꾸민 야외 놀이공원. 롤러코스터와 퍼레이드가 있어요.",
      en: "An outdoor theme park with a fairy-tale castle, roller coasters and parades.",
      zh: "以童话城堡为主题的户外游乐园，有过山车与花车巡游。",
      ja: "おとぎ話の城をテーマにした屋外遊園地。ジェットコースターやパレードも。",
    },
  },
  {
    id: "osiria-coastal-walk", area: "haedong", cat: "outdoor", tier: 2, lat: 35.1898, lon: 129.2272,
    name: { ko: "오시리아 해안산책로", en: "Osiria Coastal Walk", zh: "奥西利亚海岸步道", ja: "オシリア海岸遊歩道" },
    desc: {
      ko: "해동용궁사에서 이어지는 바닷가 산책길. 바위 해안과 등대를 따라 걸어요.",
      en: "A seaside path continuing from Haedong Yonggungsa along rocky shores and lighthouses.",
      zh: "从海东龙宫寺延伸出的海边步道，沿着岩岸与灯塔漫步。",
      ja: "海東龍宮寺から続く海沿いの散歩道。岩の海岸と灯台に沿って歩きます。",
    },
  },
  {
    id: "bifc", area: "seomyeon", cat: "view", tier: 2, lat: 35.1461, lon: 129.0661, landmark: "bifc",
    name: { ko: "부산국제금융센터 BIFC", en: "Busan International Finance Center (BIFC)", zh: "釜山国际金融中心 BIFC", ja: "釜山国際金融センター BIFC" },
    desc: {
      ko: "문현동에 선 289m 63층 금융 타워. 한국거래소와 금융 공기업이 모여 있고, 저녁이면 비스듬한 왕관에 불이 들어와 서면 쪽에서도 잘 보여요.",
      en: "A 289 m, 63-floor finance tower in Munhyeon-dong, home to the Korea Exchange and public finance bodies. Its slanted crown lights up at night, visible from Seomyeon.",
      zh: "位于门岘洞、高289米共63层的金融大楼，韩国交易所和金融公共机构聚集于此。入夜后斜切的楼冠亮灯，从西面也看得很清楚。",
      ja: "門峴洞に立つ高さ289m・63階の金融タワー。韓国取引所や金融公企業が集まり、夜は斜めの頂部がライトアップされ西面からもよく見えます。",
    },
  },
  {
    id: "busan-cinema-center", area: "centum", cat: "show", tier: 1, lat: 35.1711, lon: 129.127, landmark: "bigroof",
    name: { ko: "영화의전당", en: "Busan Cinema Center", zh: "电影殿堂", ja: "映画の殿堂" },
    desc: {
      ko: "부산국제영화제가 열리는 곳. 축구장보다 큰 지붕이 기둥 하나에 얹혀 있고 밤엔 빛으로 물들어요.",
      en: "Home of the Busan International Film Festival, with a roof larger than a football field resting on a single pillar and lit up at night.",
      zh: "釜山国际电影节举办地，比足球场还大的屋顶架在一根柱子上，夜晚灯光绚丽。",
      ja: "釜山国際映画祭の会場。サッカー場より大きな屋根が1本の柱に載り、夜は光に染まります。",
    },
  },
  {
    id: "shinsegae-centum", area: "centum", cat: "shop", tier: 1, lat: 35.169, lon: 129.1294,
    name: { ko: "신세계 센텀시티", en: "Shinsegae Centum City", zh: "新世界Centum City", ja: "新世界センタムシティ" },
    desc: {
      ko: "세계 최대 백화점으로 기네스북에 오른 곳. 안에 찜질방과 아이스링크도 있어요.",
      en: "Listed by Guinness as the world’s largest department store, with a spa complex and ice rink inside.",
      zh: "被吉尼斯认证为世界最大的百货店，内有汗蒸幕和溜冰场。",
      ja: "ギネス認定の世界最大の百貨店。中にチムジルバンやスケートリンクも。",
    },
  },
  {
    id: "busan-museum-of-art", area: "centum", cat: "culture", tier: 2, lat: 35.1665, lon: 129.1373,
    name: { ko: "부산시립미술관", en: "Busan Museum of Art", zh: "釜山市立美术馆", ja: "釜山市立美術館" },
    desc: {
      ko: "한국 현대미술과 부산 작가들의 작품을 볼 수 있는 미술관. 입장은 무료예요.",
      en: "A free museum showing Korean contemporary art and works by Busan artists.",
      zh: "展示韩国当代艺术与釜山艺术家作品的美术馆，免费参观。",
      ja: "韓国現代美術と釜山の作家の作品を見られる美術館。入場無料。",
    },
  },
  {
    id: "apec-naru-park", area: "centum", cat: "nature", tier: 2, lat: 35.1708, lon: 129.1252,
    name: { ko: "APEC나루공원", en: "APEC Naru Park", zh: "APEC渡口公园", ja: "APECナル公園" },
    desc: {
      ko: "수영강을 따라 이어진 강변 공원. 영화의전당과 센텀 빌딩 숲을 보며 걸어요.",
      en: "A riverside park along the Suyeong River with views of the Cinema Center and Centum’s towers.",
      zh: "沿水营江延伸的河畔公园，可边走边看电影殿堂与Centum高楼。",
      ja: "水営江沿いの河畔公園。映画の殿堂とセンタムのビル群を眺めながら歩けます。",
    },
  },
  {
    id: "bexco", area: "centum", cat: "show", tier: 2, lat: 35.169, lon: 129.136,
    name: { ko: "벡스코", en: "BEXCO", zh: "BEXCO会展中心", ja: "BEXCO" },
    desc: {
      ko: "부산의 대표 전시장. 게임쇼 지스타와 모터쇼 같은 큰 행사가 열려요.",
      en: "Busan’s main convention center, hosting big events like the G-Star game show and the motor show.",
      zh: "釜山代表性会展中心，举办G-Star游戏展、车展等大型活动。",
      ja: "釜山の代表的な展示場。ゲームショウG-Starやモーターショーなど大型イベントが開かれます。",
    },
  },
  {
    id: "choryang-ibagu-gil", area: "choryang", cat: "culture", tier: 1, lat: 35.1165, lon: 129.0378,
    name: { ko: "초량 이바구길", en: "Choryang Ibagu-gil", zh: "草梁故事路", ja: "草梁イバグキル" },
    desc: {
      ko: "부산역 뒤 산복도로로 오르는 옛 골목길. '이바구'는 이야기라는 부산 말이에요.",
      en: "An old lane climbing from behind Busan Station to the hillside road; ibagu means story in Busan dialect.",
      zh: "从釜山站后方爬上山腰公路的老巷，“이바구”是釜山方言的“故事”。",
      ja: "釜山駅の裏から山腹道路へ上る昔の路地。「イバグ」は釜山の言葉で話のこと。",
    },
  },
  {
    id: "168-stairs", area: "choryang", cat: "fun", tier: 2, lat: 35.1172, lon: 129.0352,
    name: { ko: "168계단 모노레일", en: "168 Stairs Monorail", zh: "168台阶单轨车", ja: "168階段モノレール" },
    desc: {
      ko: "168개 가파른 계단 옆을 오르내리는 작은 모노레일. 위에서 부산항이 내려다보여요.",
      en: "A small monorail running beside 168 steep steps, with Busan Port views from the top.",
      zh: "沿168级陡峭台阶上下的小型单轨车，顶端可俯瞰釜山港。",
      ja: "168段の急な階段の横を上り下りする小さなモノレール。上から釜山港が見えます。",
    },
  },
  {
    id: "busan-chinatown", area: "choryang", cat: "food", tier: 2, lat: 35.1146, lon: 129.0387,
    name: { ko: "부산 차이나타운 (상해거리)", en: "Busan Chinatown (Shanghai Street)", zh: "釜山唐人街（上海街）", ja: "釜山チャイナタウン（上海通り）" },
    desc: {
      ko: "부산역 맞은편 중국 음식 거리. 오래된 만둣집과 중화요리집이 모여 있어요.",
      en: "A Chinese food street across from Busan Station, home to long-running dumpling and Chinese restaurants.",
      zh: "釜山站对面的中华美食街，聚集多家老字号饺子馆与中餐馆。",
      ja: "釜山駅向かいの中華料理街。老舗の餃子店や中華料理店が集まります。",
    },
  },
  {
    id: "yuchihwan-postbox", area: "choryang", cat: "view", tier: 2, lat: 35.1207, lon: 129.0338,
    name: { ko: "유치환의 우체통 전망대", en: "Yu Chi-hwan Postbox Viewpoint", zh: "柳致环邮筒观景台", ja: "柳致環の郵便ポスト展望台" },
    desc: {
      ko: "시인 유치환을 기리는 산복도로 전망대. 1년 뒤에 배달되는 느린 우체통이 있어요.",
      en: "A hillside-road lookout honoring poet Yu Chi-hwan, with a slow postbox that delivers letters a year later.",
      zh: "纪念诗人柳致环的山腰公路观景台，设有一年后才寄出的慢邮筒。",
      ja: "詩人・柳致環を記念する山腹道路の展望台。1年後に届くスロー郵便ポストがあります。",
    },
  },
  {
    id: "songdo-beach", area: "songdo", cat: "nature", tier: 1, lat: 35.0756, lon: 129.0188,
    name: { ko: "송도해수욕장", en: "Songdo Beach", zh: "松岛海水浴场", ja: "松島海水浴場" },
    desc: {
      ko: "1913년 문을 연 한국 최초의 해수욕장. 바다 위를 건너는 케이블카와 구름산책로가 있어요.",
      en: "Korea’s first public beach, opened in 1913, with a sea-crossing cable car and a skywalk over the waves.",
      zh: "1913年开放的韩国第一座海水浴场，有跨海缆车与云端步道。",
      ja: "1913年に開いた韓国初の海水浴場。海を渡るケーブルカーと雲の散歩道があります。",
    },
  },
  {
    id: "songdo-cablecar", area: "songdo", cat: "fun", tier: 1, lat: 35.076, lon: 129.0234, landmark: "cablecar", heading: -45, lmAt: [35.0755, 129.0228],
    name: { ko: "송도해상케이블카", en: "Songdo Marine Cable Car", zh: "松岛海上缆车", ja: "松島海上ケーブルカー" },
    desc: {
      ko: "송도해수욕장 위 바다를 가로질러 암남공원까지 가는 케이블카. 바닥이 투명한 캐빈도 있어요.",
      en: "A cable car crossing the sea above Songdo Beach to Amnam Park, including glass-floored cabins.",
      zh: "横跨松岛海水浴场上空海面通往岩南公园的缆车，也有透明地板车厢。",
      ja: "松島海水浴場の上の海を渡り岩南公園まで行くケーブルカー。床が透明なキャビンも。",
    },
  },
  {
    id: "songdo-skywalk", area: "songdo", cat: "view", tier: 2, lat: 35.0737, lon: 129.0185,
    name: { ko: "송도 구름산책로", en: "Songdo Cloud Trail", zh: "松岛云端步道", ja: "松島雲の散歩道" },
    desc: {
      ko: "바다 위로 놓인 다리 모양 산책로. 발아래로 파도가 보이는 유리 바닥 구간이 있어요.",
      en: "A pier-like walkway over the sea with glass-floored sections showing the waves below.",
      zh: "架在海面上的桥形步道，部分路段为玻璃地面，可见脚下海浪。",
      ja: "海の上に架けられた橋のような遊歩道。足元に波が見えるガラス床の区間があります。",
    },
  },
  {
    id: "amnam-park", area: "songdo", cat: "nature", tier: 2, lat: 35.0645, lon: 129.0165,
    name: { ko: "암남공원", en: "Amnam Park", zh: "岩南公园", ja: "岩南公園" },
    desc: {
      ko: "바다 절벽을 따라 숲길이 이어진 공원. 케이블카 종점과 용궁구름다리가 있어요.",
      en: "A park of forest trails along sea cliffs, home to the cable car terminal and the Yonggung Cloud Bridge.",
      zh: "沿海崖延伸的林间步道公园，有缆车终点站与龙宫云桥。",
      ja: "海の断崖に沿って森の道が続く公園。ケーブルカーの終点と竜宮雲の吊り橋があります。",
    },
  },
  {
    id: "taejongdae", area: "taejongdae", cat: "nature", tier: 1, lat: 35.0532, lon: 129.0858,
    name: { ko: "태종대", en: "Taejongdae", zh: "太宗台", ja: "太宗台" },
    desc: {
      ko: "영도 끝 깎아지른 바다 절벽의 공원. 순환열차 다누비를 타고 전망대와 등대를 돌아봐요.",
      en: "A park of sheer sea cliffs at the tip of Yeongdo; ride the Danubi tram loop to the lookout and lighthouse.",
      zh: "位于影岛尽头的海崖公园，可乘环线小火车Danubi游览观景台与灯塔。",
      ja: "影島の先端の切り立った海の断崖の公園。循環列車ダヌビで展望台と灯台を巡ります。",
    },
  },
  {
    id: "yeongdo-lighthouse", area: "taejongdae", cat: "view", tier: 2, lat: 35.0507, lon: 129.0873, landmark: "lighthouse",
    name: { ko: "영도등대", en: "Yeongdo Lighthouse", zh: "影岛灯塔", ja: "影島灯台" },
    desc: {
      ko: "100년 넘게 부산항을 지켜 온 하얀 등대. 아래 신선바위까지 내려가 바다를 가까이 볼 수 있어요.",
      en: "A white lighthouse guarding Busan Port for over a century; steps lead down to Sinseon Rock by the sea.",
      zh: "守护釜山港百余年的白色灯塔，可下到神仙岩近距离看海。",
      ja: "100年以上釜山港を守ってきた白い灯台。下の神仙岩まで降りて海を間近に。",
    },
  },
  {
    id: "taejongdae-observatory", area: "taejongdae", cat: "view", tier: 2, lat: 35.0513, lon: 129.0845,
    name: { ko: "태종대 전망대", en: "Taejongdae Observatory", zh: "太宗台观景台", ja: "太宗台展望台" },
    desc: {
      ko: "절벽 위 전망대. 맑은 날엔 바다 건너 일본 대마도가 보이기도 해요.",
      en: "A clifftop lookout; on clear days you can sometimes see Japan’s Tsushima Island across the sea.",
      zh: "悬崖上的观景台，晴天有时可望见海对面的日本对马岛。",
      ja: "断崖の上の展望台。晴れた日には海の向こうに対馬が見えることも。",
    },
  },
  {
    id: "oryukdo-skywalk", area: "oryukdo", cat: "view", tier: 1, lat: 35.1006, lon: 129.1243, landmark: "skywalk", heading: 135,
    name: { ko: "오륙도 스카이워크", en: "Oryukdo Skywalk", zh: "五六岛天空步道", ja: "五六島スカイウォーク" },
    desc: {
      ko: "절벽 끝에 말발굽 모양으로 놓인 유리 다리. 발아래 바다와 앞바다의 오륙도가 보여요.",
      en: "A horseshoe-shaped glass walkway off a cliff edge, with the sea below and the Oryukdo islets ahead.",
      zh: "架在悬崖边的马蹄形玻璃步道，脚下是大海，前方是五六岛。",
      ja: "断崖の先に馬蹄形に架けられたガラスの橋。足元の海と沖の五六島が見えます。",
    },
  },
  {
    id: "igidae-coastal-trail", area: "oryukdo", cat: "outdoor", tier: 1, lat: 35.1168, lon: 129.1242,
    name: { ko: "이기대 해안산책로", en: "Igidae Coastal Trail", zh: "二妓台海岸步道", ja: "二妓台海岸遊歩道" },
    desc: {
      ko: "오륙도에서 광안리 쪽으로 이어지는 바위 해안 길. 출렁다리와 광안대교 전망이 좋아요.",
      en: "A rocky shoreline trail from Oryukdo toward Gwangalli, with suspension bridges and Gwangan Bridge views.",
      zh: "从五六岛通往广安里方向的岩岸步道，有吊桥，可远眺广安大桥。",
      ja: "五六島から広安里方面へ続く岩の海岸の道。吊り橋と広安大橋の眺めが見事です。",
    },
  },
  {
    id: "oryukdo-sunrise-park", area: "oryukdo", cat: "nature", tier: 2, lat: 35.1015, lon: 129.123,
    name: { ko: "오륙도 해맞이공원", en: "Oryukdo Sunrise Park", zh: "五六岛迎日公园", ja: "五六島日の出公園" },
    desc: {
      ko: "스카이워크 위 언덕 공원. 봄엔 수선화가 피고 해돋이를 보러 오는 사람이 많아요.",
      en: "The hilltop park above the Skywalk, bright with daffodils in spring and popular at sunrise.",
      zh: "天空步道上方的山丘公园，春天水仙盛开，许多人来看日出。",
      ja: "スカイウォークの上の丘の公園。春は水仙が咲き、日の出を見に来る人も多いです。",
    },
  },
  {
    id: "un-memorial-cemetery", area: "unpark", cat: "culture", tier: 1, lat: 35.1279, lon: 129.0973,
    name: { ko: "재한유엔기념공원", en: "UN Memorial Cemetery in Korea", zh: "在韩联合国纪念公园", ja: "在韓国連記念公園" },
    desc: {
      ko: "한국전쟁에서 목숨을 잃은 유엔군 장병이 잠든 세계 유일의 유엔 묘지.",
      en: "The world’s only UN cemetery, resting place of UN soldiers who died in the Korean War.",
      zh: "世界唯一的联合国墓地，安葬着在朝鲜战争中牺牲的联合国军将士。",
      ja: "朝鮮戦争で亡くなった国連軍兵士が眠る、世界で唯一の国連墓地。",
    },
  },
  {
    id: "busan-museum", area: "unpark", cat: "culture", tier: 2, lat: 35.1294, lon: 129.0937,
    name: { ko: "부산박물관", en: "Busan Museum", zh: "釜山博物馆", ja: "釜山博物館" },
    desc: {
      ko: "선사시대부터 근대까지 부산의 역사를 보여 주는 시립 박물관. 입장은 무료예요.",
      en: "A free city museum covering Busan’s history from prehistoric times to the modern era.",
      zh: "展示釜山从史前到近代历史的市立博物馆，免费参观。",
      ja: "先史時代から近代までの釜山の歴史を伝える市立博物館。入場無料。",
    },
  },
  {
    id: "busan-cultural-center", area: "unpark", cat: "show", tier: 2, lat: 35.1271, lon: 129.0935,
    name: { ko: "부산문화회관", en: "Busan Cultural Center", zh: "釜山文化会馆", ja: "釜山文化会館" },
    desc: {
      ko: "부산시립교향악단과 오페라, 무용 공연이 열리는 공연장.",
      en: "A concert hall hosting the Busan Philharmonic, opera and dance performances.",
      zh: "釜山市立交响乐团、歌剧与舞蹈演出的场馆。",
      ja: "釜山市立交響楽団やオペラ、舞踊の公演が行われるホール。",
    },
  },
  {
    id: "peace-park", area: "unpark", cat: "nature", tier: 2, lat: 35.1267, lon: 129.1,
    name: { ko: "평화공원", en: "Peace Park", zh: "和平公园", ja: "平和公園" },
    desc: {
      ko: "유엔기념공원 옆 넓은 공원. 계절 꽃밭과 잔디 광장이 있어요.",
      en: "A large park beside the UN Memorial Cemetery with seasonal flower beds and lawns.",
      zh: "联合国纪念公园旁的大型公园，有四季花田与草坪广场。",
      ja: "国連記念公園の隣の広い公園。季節の花畑と芝生広場があります。",
    },
  },
  {
    id: "cheongsapo", area: "cheongsapo", cat: "view", tier: 2, lat: 35.161, lon: 129.1915, landmark: "lighthouse",
    name: { ko: "청사포", en: "Cheongsapo", zh: "青沙浦", ja: "青沙浦" },
    desc: {
      ko: "빨간 등대와 하얀 등대가 마주 선 작은 포구. 조개구이집과 해변열차 정거장이 있어요.",
      en: "A small harbor where red and white lighthouses face each other, with grilled-clam restaurants and a beach train stop.",
      zh: "红白灯塔相对而立的小渔港，有烤贝店与海边列车站。",
      ja: "赤と白の灯台が向かい合う小さな港。焼き貝の店と海辺列車の駅があります。",
    },
  },
  {
    id: "darritdol-skywalk", area: "cheongsapo", cat: "view", tier: 1, lat: 35.1586, lon: 129.1952,
    name: { ko: "청사포 다릿돌전망대", en: "Cheongsapo Daritdol Skywalk", zh: "青沙浦跳石观景台", ja: "青沙浦タリットル展望台" },
    desc: {
      ko: "바다 위로 길게 뻗은 유리 바닥 전망대. 해안의 다섯 바위를 징검다리처럼 볼 수 있어요.",
      en: "A glass-floored lookout stretching over the sea, facing five rocks lined up like stepping stones.",
      zh: "伸向海面的玻璃地面观景台，可看到如跳石般排列的五块礁石。",
      ja: "海の上に長く延びるガラス床の展望台。飛び石のように並ぶ5つの岩が見えます。",
    },
  },
  {
    id: "songjeong-beach", area: "cheongsapo", cat: "nature", tier: 1, lat: 35.1777, lon: 129.2011,
    name: { ko: "송정해수욕장", en: "Songjeong Beach", zh: "松亭海水浴场", ja: "松亭海水浴場" },
    desc: {
      ko: "파도가 잔잔해 서핑을 처음 배우기 좋은 해변. 서핑 가게와 바닷가 카페가 많아요.",
      en: "A beach with gentle waves, ideal for first surfing lessons, lined with surf shops and seaside cafés.",
      zh: "海浪平缓，适合初学冲浪的海滩，周边冲浪店和海边咖啡馆众多。",
      ja: "波が穏やかでサーフィン入門にぴったりのビーチ。サーフショップや海辺のカフェが多いです。",
    },
  },
  {
    id: "dadaepo-beach", area: "dadaepo", cat: "nature", tier: 1, lat: 35.048, lon: 128.9662,
    name: { ko: "다대포해수욕장", en: "Dadaepo Beach", zh: "多大浦海水浴场", ja: "多大浦海水浴場" },
    desc: {
      ko: "낙동강 하구의 넓은 모래사장. 썰물 때 드러나는 갯벌과 노을이 아름다워요.",
      en: "A wide beach at the Nakdong River mouth, known for tidal flats at low tide and stunning sunsets.",
      zh: "洛东江河口的宽阔沙滩，退潮时露出的滩涂与晚霞格外美丽。",
      ja: "洛東江河口の広い砂浜。引き潮で現れる干潟と夕焼けが美しいです。",
    },
  },
  {
    id: "dadaepo-fountain", area: "dadaepo", cat: "fun", tier: 2, lat: 35.0473, lon: 128.9674,
    name: { ko: "다대포 꿈의 낙조분수", en: "Dadaepo Sunset Fountain", zh: "多大浦梦幻落日喷泉", ja: "多大浦夢の落照噴水" },
    desc: {
      ko: "음악에 맞춰 물과 빛이 춤추는 대형 분수. 따뜻한 계절 저녁에 공연해요.",
      en: "A large fountain where water and light dance to music on evenings in the warmer months.",
      zh: "随音乐舞动水与光的大型喷泉，温暖季节的傍晚上演。",
      ja: "音楽に合わせて水と光が踊る大型噴水。暖かい季節の夕方に上演されます。",
    },
  },
  {
    id: "molundae", area: "dadaepo", cat: "nature", tier: 2, lat: 35.0389, lon: 128.9712,
    name: { ko: "몰운대", en: "Molundae", zh: "没云台", ja: "没雲台" },
    desc: {
      ko: "안개와 구름에 잠기면 보이지 않는다는 데서 이름이 붙은 숲 우거진 곶. 해안 산책로가 있어요.",
      en: "A wooded headland said to vanish in mist and clouds, hence its name, with coastal walking paths.",
      zh: "据说被雾和云笼罩时便看不见而得名的林木茂密海角，有海岸步道。",
      ja: "霧や雲に包まれると見えなくなることから名付けられた森の岬。海岸の遊歩道があります。",
    },
  },
  {
    id: "goeuni-eco-trail", area: "dadaepo", cat: "outdoor", tier: 2, lat: 35.0445, lon: 128.964,
    name: { ko: "다대포 고우니 생태길", en: "Dadaepo Gouni Eco Trail", zh: "多大浦Gouni生态步道", ja: "多大浦コウニ生態の道" },
    desc: {
      ko: "해변 옆 습지 위로 놓인 나무 데크 길. 갈대와 철새를 보며 노을까지 걸어요.",
      en: "A boardwalk over the wetlands beside the beach, through reeds and migratory birds toward the sunset.",
      zh: "架在海滩旁湿地上的木栈道，可边看芦苇与候鸟边走向晚霞。",
      ja: "ビーチ横の湿地に架けられた木道。葦や渡り鳥を見ながら夕日まで歩けます。",
    },
  },
  {
    id: "momos-oncheonjang", area: "dongnae", cat: "cafe", tier: 1, lat: 35.21934, lon: 129.08638,
    name: { ko: "모모스커피 온천장 본점", en: "Momos Coffee Oncheonjang (main store)", zh: "MOMOS咖啡 温泉场本店", ja: "モモスコーヒー 温泉場本店" },
    desc: {
      ko: "2007년 온천장역 앞 작은 가게에서 시작한 부산 대표 스페셜티 커피. 옛집 여러 채와 대나무 정원을 이어 만든 넓은 본점이에요.",
      en: "Busan's signature specialty coffee, born in a tiny shop by Oncheonjang Station in 2007. The main store links several old houses around a bamboo garden.",
      zh: "2007年从温泉场站前小店起步的釜山代表性精品咖啡。本店由几栋老房子和竹林庭院连成，空间宽敞。",
      ja: "2007年に温泉場駅前の小さな店から始まった釜山を代表するスペシャルティコーヒー。古い家々と竹の庭をつないだ広い本店です。",
    },
  },
  {
    id: "momos-yeongdo", area: "yeongdo", cat: "cafe", tier: 2, lat: 35.09619, lon: 129.04235,
    name: { ko: "모모스커피 영도 로스터리&커피바", en: "Momos Coffee Yeongdo Roastery & Coffee Bar", zh: "MOMOS咖啡 影岛烘焙工坊", ja: "モモスコーヒー 影島ロースタリー＆コーヒーバー" },
    desc: {
      ko: "영도 바닷가 옛 창고를 고쳐 만든 로스팅 공장 겸 커피 바. 원두 볶는 모습과 부두 풍경을 함께 봐요.",
      en: "A roastery and coffee bar in a converted harbor warehouse on Yeongdo. Watch the roasting with the docks outside.",
      zh: "由影岛海边旧仓库改造的烘焙工坊兼咖啡吧，可边看烘豆边看码头风景。",
      ja: "影島の海辺の古い倉庫を改装した焙煎所兼コーヒーバー。焙煎の様子と埠頭の景色を一緒に。",
    },
  },
  {
    id: "momos-marinecity", area: "haeundae", cat: "cafe", tier: 2, lat: 35.156, lon: 129.1452,
    name: { ko: "모모스커피 마린시티점", en: "Momos Coffee Marine City", zh: "MOMOS咖啡 海洋城店", ja: "モモスコーヒー マリンシティ店" },
    desc: {
      ko: "해운대 바다 앞 정원이 있는 매장. 고층 빌딩 사이에서 바다를 보며 커피를 마셔요.",
      en: "A Haeundae branch with a seaside garden, for coffee facing the sea among the towers.",
      zh: "海云台海边带庭院的门店，在高楼之间看海喝咖啡。",
      ja: "海雲台の海の前に庭がある店舗。高層ビルの間で海を見ながらコーヒーを。",
    },
  },
  {
    id: "momos-domoheon", area: "gwangalli", cat: "cafe", tier: 2, lat: 35.1438, lon: 129.1048,
    name: { ko: "모모스커피 도모헌점", en: "Momos Coffee Domoheon", zh: "MOMOS咖啡 道谋轩店", ja: "モモスコーヒー 道謀軒店" },
    desc: {
      ko: "옛 부산시장 관사를 시민 공간으로 바꾼 도모헌 안의 카페. 넓은 정원을 산책하고 쉬어 가기 좋아요.",
      en: "A café inside Domoheon, the former Busan mayor's residence now open to the public, with wide gardens to stroll.",
      zh: "位于由旧釜山市长官邸改为市民空间的道谋轩内，可在宽阔庭院散步小憩。",
      ja: "旧釜山市長公館を市民空間にした道謀軒の中のカフェ。広い庭を散歩してひと休み。",
    },
  },
  {
    id: "dongnae-eupseong", area: "dongnae", cat: "culture", tier: 2, lat: 35.2093, lon: 129.0872,
    name: { ko: "동래읍성", en: "Dongnae Eupseong Fortress", zh: "东莱邑城", ja: "東莱邑城" },
    desc: {
      ko: "임진왜란 첫 격전지였던 동래성의 성곽길. 언덕 위 북문에서 동래 시내가 내려다보여요.",
      en: "Walls of the town fortress where one of the first battles of the 1592 invasion was fought; the north gate overlooks Dongnae.",
      zh: "壬辰倭乱最早的激战地之一东莱城的城墙路，山上北门可俯瞰东莱市区。",
      ja: "壬辰倭乱の最初の激戦地だった東莱城の城壁道。丘の上の北門から東莱の街を見下ろせます。",
    },
  },
  {
    id: "bokcheon-museum", area: "dongnae", cat: "culture", tier: 2, lat: 35.20596, lon: 129.08978,
    name: { ko: "복천박물관·복천동 고분군", en: "Bokcheon Museum & Ancient Tombs", zh: "福泉博物馆·福泉洞古坟群", ja: "福泉博物館・福泉洞古墳群" },
    desc: {
      ko: "가야 시대 무덤에서 나온 철갑옷과 토기를 보는 무료 박물관. 언덕 위 고분 사이로 산책길이 나 있어요.",
      en: "A free museum of iron armor and pottery from Gaya-era tombs, with a walk among the burial mounds on the hill.",
      zh: "展出伽倻时代古墓出土铁甲和陶器的免费博物馆，山丘古坟间有散步道。",
      ja: "伽耶時代の古墳から出た鉄の鎧や土器を見る無料の博物館。丘の古墳の間に散歩道があります。",
    },
  },
  {
    id: "geumgang-park", area: "dongnae", cat: "nature", tier: 2, lat: 35.2175, lon: 129.0762,
    name: { ko: "금강공원", en: "Geumgang Park", zh: "金刚公园", ja: "金剛公園" },
    desc: {
      ko: "금정산 자락의 숲 공원. 금정산성으로 오르는 케이블카가 여기서 출발해요.",
      en: "A wooded park at the foot of Geumjeongsan, where the cable car up toward the mountain fortress starts.",
      zh: "金井山脚下的森林公园，上金井山城的缆车从这里出发。",
      ja: "金井山のふもとの森の公園。金井山城へ上るロープウェイがここから出ます。",
    },
  },
  {
    id: "dongnae-footbath", area: "dongnae", cat: "fun", tier: 2, lat: 35.2196, lon: 129.0848,
    name: { ko: "동래온천 노천족욕탕", en: "Dongnae Hot Spring Footbath", zh: "东莱温泉露天足浴池", ja: "東莱温泉 露天足湯" },
    desc: {
      ko: "신라 때부터 알려진 동래온천 물에 발을 담그는 무료 족욕탕. 온천장 거리 산책 중에 쉬어 가요.",
      en: "A free outdoor footbath of Dongnae hot spring water, known since the Silla era; a rest stop on the Oncheonjang walk.",
      zh: "用新罗时期就闻名的东莱温泉水泡脚的免费足浴池，逛温泉场时歇歇脚。",
      ja: "新羅時代から知られる東莱温泉の湯に足をひたす無料の足湯。温泉場散策の途中にひと休み。",
    },
  },
  {
    id: "dongnae-halmae-pajeon", area: "dongnae", cat: "food", tier: 2, lat: 35.20465, lon: 129.08384, local: true,
    name: { ko: "동래할매파전", en: "Dongnae Halmae Pajeon", zh: "东莱奶奶葱饼", ja: "東莱ハルメパジョン" },
    desc: {
      ko: "쪽파와 해물을 듬뿍 올려 반죽을 적게 쓰는 동래파전의 오래된 집. 부드럽게 익혀 초장에 찍어 먹어요.",
      en: "A long-running home of Dongnae pajeon, piled with green onion and seafood over little batter; dip it in chojang.",
      zh: "老字号东莱葱饼，葱和海鲜多、面糊少，煎得软嫩，蘸辣醋酱吃。",
      ja: "ねぎと海鮮をたっぷりのせ生地を控えた東莱パジョンの老舗。柔らかく焼いてチョジャンにつけて。",
    },
  },
  {
    id: "seongiljip", area: "nampo", cat: "food", tier: 2, lat: 35.0966, lon: 129.03, local: true,
    name: { ko: "성일집 (곰장어)", en: "Seongiljip (grilled hagfish)", zh: "成一家（盲鳗）", ja: "ソンイルチプ（コムジャンオ）" },
    desc: {
      ko: "자갈치 곰장어 골목의 오래된 집. 연탄불에 구운 곰장어를 소금구이나 양념구이로 먹어요.",
      en: "An old hagfish (gomjangeo) house in the Jagalchi alley, grilled over coal with salt or spicy sauce.",
      zh: "札嘎其盲鳗巷的老店，炭火烤盲鳗，可选盐烤或酱烤。",
      ja: "チャガルチのコムジャンオ横丁の老舗。練炭で焼き、塩焼きか味付け焼きで。",
    },
  },
  {
    id: "mulkkong-sikdang", area: "nampo", cat: "food", tier: 2, lat: 35.0978, lon: 129.0322, local: true,
    name: { ko: "물꽁식당 (아귀찜)", en: "Mulkkong Sikdang (braised monkfish)", zh: "水鮟鱇食堂（炖鮟鱇）", ja: "ムルコン食堂（アグチム）" },
    desc: {
      ko: "부산 사람들이 아귀를 부르는 말 '물꽁'을 이름에 단 남포동 아귀찜집. 콩나물과 함께 매콤하게 쪄 내요.",
      en: "Named after 'mulkkong', the Busan word for monkfish, this Nampo spot braises it spicy with bean sprouts.",
      zh: "店名取自釜山人对鮟鱇的叫法“水鮟鱇”，南浦洞的炖鮟鱇店，配豆芽辣炖。",
      ja: "釜山の人がアンコウを呼ぶ「ムルコン」を店名にした南浦洞の店。豆もやしと辛く蒸し煮に。",
    },
  },
  {
    id: "busan-myeongmul-hoetjip", area: "nampo", cat: "food", tier: 2, lat: 35.097, lon: 129.0335, local: true,
    name: { ko: "부산명물횟집", en: "Busan Myeongmul Hoetjip", zh: "釜山名物生鱼片店", ja: "釜山名物刺身店" },
    desc: {
      ko: "자갈치 근처에서 오래 장사해 온 횟집. 회백반과 부산식 아나고회(붕장어회)가 이름났어요.",
      en: "A long-standing raw fish house near Jagalchi, known for its sashimi set meal and Busan-style anago (conger eel) slices.",
      zh: "札嘎其附近的老牌生鱼片店，以生鱼片套餐和釜山式星鳗刺身闻名。",
      ja: "チャガルチ近くで長く続く刺身店。刺身定食と釜山式アナゴ刺身が有名。",
    },
  },
  {
    id: "chowon-bokguk", area: "unpark", cat: "food", tier: 2, lat: 35.13777, lon: 129.10593, local: true,
    name: { ko: "초원복국 대연본점", en: "Chowon Bokguk (Daeyeon)", zh: "草原河豚汤 大渊本店", ja: "チョウォンポックク 大淵本店" },
    desc: {
      ko: "맑게 끓인 복국으로 오래 이름난 집. 해장으로 찾는 부산 사람이 많아요.",
      en: "A long-famous pufferfish soup house serving a clear broth; many locals come for a morning-after bowl.",
      zh: "以清汤河豚汤久负盛名，不少釜山人来这里解酒。",
      ja: "澄んだフグ汁で長く知られる店。二日酔いの朝に訪れる釜山の人が多い。",
    },
  },
  {
    id: "geumsu-bokguk", area: "haeundae", cat: "food", tier: 2, lat: 35.1623, lon: 129.1637, local: true,
    name: { ko: "금수복국 해운대본점", en: "Kumsu Bokguk (Haeundae)", zh: "锦水河豚汤 海云台本店", ja: "クムスポックク 海雲台本店" },
    desc: {
      ko: "해운대에서 오래된 복국 전문점. 시원한 복지리와 복불고기를 내요. 미쉐린 가이드 부산 선정 식당이기도 해요.",
      en: "A veteran Haeundae pufferfish house serving clear bok-jiri soup and bok bulgogi; also a MICHELIN Guide Busan selected restaurant.",
      zh: "海云台的老牌河豚汤专门店，供应清汤河豚和河豚烤肉，也是米其林指南釜山入选餐厅。",
      ja: "海雲台の老舗フグ専門店。すっきりしたフグちりとフグプルコギ。ミシュランガイド釜山の掲載店でもあります。",
    },
  },
  {
    id: "pyeongsanok", area: "choryang", cat: "food", tier: 2, lat: 35.11429, lon: 129.0371, local: true,
    name: { ko: "평산옥", en: "Pyeongsanok", zh: "平山屋", ja: "平山屋" },
    desc: {
      ko: "부산역 근처에서 대를 이어 온 수육·국수집. 돼지수육과 멸치 육수 국수 두어 가지뿐인 단출한 차림이에요.",
      en: "A family-run spot near Busan Station serving little more than boiled pork and anchovy-broth noodles.",
      zh: "釜山站附近代代相传的白切肉和面条店，菜单只有猪肉片和鳀鱼汤面等寥寥几样。",
      ja: "釜山駅近くで代々続くスユク（ゆで豚）と麺の店。ゆで豚といりこだしの麺だけの簡素な品書き。",
    },
  },
  {
    id: "naeho-naengmyeon", area: "unpark", cat: "food", tier: 2, lat: 35.12651, lon: 129.07086, local: true,
    name: { ko: "내호냉면", en: "Naeho Naengmyeon", zh: "内湖冷面", ja: "内湖冷麺" },
    desc: {
      ko: "1919년 흥남에서 시작해 피란 뒤 우암동에 자리 잡은 집. 부산 밀면이 처음 생겨난 곳으로 알려져 있어요.",
      en: "Founded in Heungnam in 1919 and resettled in Uam-dong after the war, it is known as the birthplace of Busan milmyeon.",
      zh: "1919年创于兴南，战后迁至牛岩洞，被认为是釜山小麦冷面的发源地。",
      ja: "1919年に興南で始まり、避難後に牛岩洞に落ち着いた店。釜山ミルミョン発祥の店として知られます。",
    },
  },
  {
    id: "chunhachudong-milmyeon", area: "seomyeon", cat: "food", tier: 2, lat: 35.1553, lon: 129.0587, local: true,
    name: { ko: "춘하추동 밀면", en: "Chunhachudong Milmyeon", zh: "春夏秋冬小麦冷面", ja: "春夏秋冬ミルミョン" },
    desc: {
      ko: "서면 시장 골목의 밀면집. 시원한 물밀면과 비빔밀면에 만두를 곁들여 먹어요.",
      en: "A milmyeon shop in a Seomyeon market lane; cold broth or spicy mixed wheat noodles with dumplings on the side.",
      zh: "西面市场巷的小麦冷面店，水冷面、拌冷面配饺子。",
      ja: "西面の市場路地のミルミョン店。冷たい水ミルミョンやピビムミルミョンに餃子を添えて。",
    },
  },
  {
    id: "sinbalwon", area: "choryang", cat: "food", tier: 2, lat: 35.11482, lon: 129.03872, local: true,
    name: { ko: "신발원", en: "Sinbalwon", zh: "新发园", ja: "新発園" },
    desc: {
      ko: "초량 차이나타운의 오래된 만두집. 군만두와 고기만두, 중국식 꽈배기·두유가 인기예요.",
      en: "A veteran dumpling house in Choryang's Chinatown, loved for pan-fried and pork dumplings plus Chinese crullers with soy milk.",
      zh: "草梁唐人街的老饺子馆，煎饺、肉包和油条配豆浆很受欢迎。",
      ja: "草梁チャイナタウンの老舗餃子店。焼き餃子と肉まん、中華揚げパンと豆乳が人気。",
    },
  },
];
