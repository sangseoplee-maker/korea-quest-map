import type { L10n } from "./i18n";
import { PALACE } from "./icons";

export type Category = "culture" | "nature" | "food" | "cafe" | "bar" | "fun" | "shop" | "souvenir" | "show" | "hiking" | "outdoor" | "view" | "service";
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
  | "lct";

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
  /** 1 = ⭐ 꼭 가볼 곳, 2 = 추천 (근거: docs/must-see.md) */
  tier?: 1 | 2;
  /** 다른 칩에서도 보이게 (예: 케이블카 전망대 → 등산·하이킹에도) */
  also?: Category[];
}

export const CAT_ICON: Record<Category, string> = {
  culture: PALACE, // 근정전 그림 (이모지 🏯는 일본 성)
  nature: "🌳",
  food: "🍜",
  cafe: "☕",
  bar: "🍺",
  fun: "🎡",
  shop: "🛍️",
  souvenir: "🎁",
  show: "🎭",
  hiking: "⛰️",
  outdoor: "🚴",
  view: "🌆",
  service: "🧳",
};

// 등산·하이킹: 관광공사 '자연' 장소 중 산·봉우리·탐방로·둘레길 이름이면 등산·하이킹 칩에도 (예: 인왕산, 백운대, 북한산 둘레길)
export const HIKE_NAME = /(산|봉|능선|고개|령|둘레길|탐방로|등산로|산성|숲길|옛길|계곡|대피소|산장)$|둘레길|탐방로|등산로|산성길|성곽길|탐방지원센터/;

// 카페: 관광공사·카카오 분류가 없을 때 이름으로 가름 (식당과 따로 ☕)
export const CAFE_NAME = /카페|커피|까페|베이커리|빵집|제과|디저트|찻집|다방|티하우스|티룸|스타벅스|투썸|이디야|블루보틀|폴바셋|할리스|메가커피|빽다방|cafe|café|coffee|bakery|dessert|patisserie|tea\s?(house|room)|咖啡|甜品|面包|カフェ|珈琲|コーヒー|ベーカリー|スイーツ/i;

export const CAT_COLOR: Record<Category, string> = {
  culture: "#e76f51",
  nature: "#2a9d8f",
  food: "#f4a261",
  cafe: "#9c6644",
  bar: "#a87900",
  fun: "#8e7dff",
  shop: "#ef476f",
  souvenir: "#f59f00",
  show: "#c2255c",
  hiking: "#8a5a2b",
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
    id: "gyeonghoeru", area: "gyeongbok", cat: "culture", tier: 2, lat: 37.57975, lon: 126.97597,
    name: { ko: "경회루", en: "Gyeonghoeru Pavilion", zh: "庆会楼", ja: "慶会楼" },
    desc: {
      ko: "경복궁 연못 위 48개 돌기둥에 올린 2층 누각. 나라 잔치와 외국 사신 접대를 하던 곳이에요.",
      en: "A two-story pavilion on 48 stone pillars over a pond in Gyeongbokgung, used for state banquets and foreign envoys.",
      zh: "景福宫池塘上立于48根石柱的两层楼阁，曾用于国宴和接待外国使臣。",
      ja: "景福宮の池に48本の石柱で建つ2階建ての楼閣。国の宴や外国使節の接待に使われました。",
    },
  },
  {
    id: "hyangwonjeong", area: "gyeongbok", cat: "culture", tier: 2, lat: 37.58238, lon: 126.97705,
    name: { ko: "향원정", en: "Hyangwonjeong Pavilion", zh: "香远亭", ja: "香遠亭" },
    desc: {
      ko: "경복궁 북쪽 연못 섬 위 육각 2층 정자. 나무다리 취향교를 건너던 왕실의 쉼터예요.",
      en: "A hexagonal two-story pavilion on an island in Gyeongbokgung's northern pond, reached by the wooden Chwihyanggyo bridge.",
      zh: "景福宫北侧池中小岛上的六角两层亭子，经木桥醉香桥可达，是王室的休憩处。",
      ja: "景福宮北側の池の島に建つ六角形の2階建て東屋。木橋の酔香橋で渡る王室の憩いの場でした。",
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
    id: "buyongji", area: "gyeongbok", cat: "culture", tier: 2, lat: 37.581693, lon: 126.992886,
    name: { ko: "부용지·주합루", en: "Buyongji Pond & Juhamnu", zh: "芙蓉池·宙合楼", ja: "芙蓉池・宙合楼" },
    desc: {
      ko: "창덕궁 후원의 네모난 연못. 남쪽 물가 부용정과 화계 위 2층 주합루가 마주 봐요. 후원은 해설 관람으로 들어가요.",
      en: "A square pond in Changdeokgung's Secret Garden, with Buyongjeong pavilion on the south bank facing two-story Juhamnu on its terraced slope. Entry is by guided tour.",
      zh: "昌德宫后苑的方形池塘，南岸芙蓉亭与花阶上的两层宙合楼相对。后苑需参加导览参观。",
      ja: "昌徳宮後苑の四角い池。南岸の芙蓉亭と花階の上の2階建て宙合楼が向かい合います。後苑はガイドツアーで見学。",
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
    id: "thehyundai", area: "yeouido", cat: "shop", tier: 2, lat: 37.5259, lon: 126.9284, heading: 52.3,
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
    id: "inwangsan", area: "inwangsan", cat: "hiking", tier: 2, lat: 37.5856, lon: 126.958, landmark: "citywall",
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
    id: "jabeolle", area: "ttukseom", cat: "fun", tier: 2, lat: 37.53034, lon: 127.06574, landmark: "jbug",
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
    id: "namsan-trail", area: "myeongdong", cat: "hiking", tier: 2, lat: 37.5528, lon: 126.9905,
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
    id: "gyeongui-path", area: "hongdae", cat: "hiking", tier: 2, lat: 37.565, lon: 126.9215,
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
    id: "daeonsil", area: "gyeongbok", cat: "culture", tier: 2, lat: 37.582982, lon: 126.994045,
    name: { ko: "창경궁 대온실", en: "Changgyeonggung Greenhouse", zh: "昌庆宫大温室", ja: "昌慶宮大温室" },
    desc: {
      ko: "1909년 지은 한국 최초의 서양식 유리 온실. 철골·나무·유리로 지은 하얀 건물 앞에 분수와 화단이 있어요.",
      en: "Korea's first Western-style glasshouse, built in 1909 of iron, wood and glass, with a fountain and flower beds out front.",
      zh: "1909年建造的韩国第一座西式玻璃温室，铁、木、玻璃建成的白色建筑前有喷泉和花坛。",
      ja: "1909年に建てられた韓国初の西洋式ガラス温室。鉄骨・木・ガラスの白い建物の前に噴水と花壇があります。",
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
    id: "yundongju", area: "inwangsan", cat: "culture", tier: 2, lat: 37.592127, lon: 126.96715, // 관광공사 좌표 (창의문로 119)
    name: { ko: "윤동주문학관·시인의 언덕", en: "Yun Dong-ju Literary Museum", zh: "尹东柱文学馆", ja: "尹東柱文学館" },
    desc: {
      ko: "시인 윤동주를 기리는 문학관. 언덕 위에서 서울 도심이 내려다보여요.",
      en: "Museum honoring poet Yun Dong-ju, with a hilltop view over downtown.",
      zh: "纪念诗人尹东柱的文学馆，山丘上可俯瞰市区。",
      ja: "詩人・尹東柱の文学館。丘の上から都心を一望。",
    },
  },
  {
    // 관광공사 좌표 (자하문로36길 40)
    id: "cheongun-library", area: "inwangsan", cat: "culture", tier: 1, lat: 37.590377, lon: 126.965919,
    name: { ko: "청운문학도서관", en: "Cheongun Literature Library", zh: "清云文学图书馆", ja: "清雲文学図書館" },
    desc: {
      ko: "인왕산 자락의 한옥 도서관. 폭포가 떨어지는 연못 위 정자에서 책을 읽을 수 있어요. 무료, 월요일 휴관.",
      en: "A hanok library on the slope of Inwangsan, with a reading pavilion over a pond and a small waterfall. Free; closed Mondays.",
      zh: "仁王山脚下的韩屋图书馆，可以坐在瀑布旁、池塘上的亭子里看书。免费，周一闭馆。",
      ja: "仁王山のふもとにある韓屋の図書館。滝の落ちる池の上のあずまやで本が読めます。無料、月曜休館。",
    },
  },
  // ── 북한산 백운대·우이동 (좌표: 봉우리·절·성문은 OpenStreetMap, 나머지는 관광공사 공공데이터)
  {
    id: "baegundae", area: "bukhansan", cat: "hiking", tier: 1, lat: 37.65863, lon: 126.978,
    name: { ko: "북한산 백운대", en: "Bukhansan Baegundae Peak", zh: "北汉山白云台", ja: "北漢山 白雲台" },
    desc: {
      ko: "북한산에서 가장 높은 봉우리(836m). 우이동 쪽 도선사 길로 오르면 왕복 4~5시간, 정상 바위 위에서 서울이 한눈에 보여요.",
      en: "Bukhansan's highest peak (836 m). About 4–5 hours round trip from Ui-dong via Doseonsa, with all of Seoul below the summit rock.",
      zh: "北汉山最高峰（836米）。从牛耳洞经道诜寺往返约4～5小时，山顶岩石上可俯瞰整个首尔。",
      ja: "北漢山の最高峰（836m）。牛耳洞から道詵寺経由で往復4〜5時間、山頂の岩からソウルを一望。",
    },
  },
  {
    id: "insubong", area: "bukhansan", cat: "hiking", tier: 2, lat: 37.66022, lon: 126.98018,
    name: { ko: "인수봉", en: "Insubong Peak", zh: "仁寿峰", ja: "仁寿峰" },
    desc: {
      ko: "백운대 옆에 우뚝 선 거대한 화강암 봉우리(810m). 암벽 등반의 성지로, 하루재 길에서 올려다보는 모습이 장관이에요.",
      en: "A huge granite dome (810 m) beside Baegundae — Korea's classic rock-climbing wall, best seen from the Harujae pass trail.",
      zh: "白云台旁耸立的巨大花岗岩峰（810米），攀岩圣地，从夏鲁岭步道仰望最壮观。",
      ja: "白雲台の隣にそびえる巨大な花崗岩の峰（810m）。岩登りの聖地で、ハルジェ峠の道から見上げる姿が圧巻。",
    },
  },
  {
    id: "doseonsa", area: "bukhansan", cat: "culture", also: ["hiking"], tier: 2, lat: 37.65579, lon: 126.99023, landmark: "hanok",
    name: { ko: "도선사", en: "Doseonsa Temple", zh: "道诜寺", ja: "道詵寺" },
    desc: {
      ko: "신라 말 도선국사가 세웠다고 전하는 절. 백운대로 오르는 길목이라 등산객이 많이 들러요.",
      en: "A temple said to be founded by the monk Doseon in late Silla, on the main trail up to Baegundae.",
      zh: "相传由新罗末期道诜国师创建的寺庙，位于登白云台的路上，登山客常顺路参观。",
      ja: "新羅末期に道詵国師が建てたと伝わる寺。白雲台への登山道の途中にあります。",
    },
  },
  {
    id: "ui-plaza", area: "bukhansan", cat: "hiking", tier: 2, lat: 37.66184, lon: 127.00771,
    name: { ko: "우이동 만남의광장·북한산 등산 입구", en: "Ui-dong Trailhead Plaza", zh: "牛耳洞会面广场·北汉山登山口", ja: "牛耳洞 出会いの広場・北漢山登山口" },
    desc: {
      ko: "북한산우이역에서 가까운 등산 출발점. 백운대·도선사 길과 북한산 둘레길이 여기서 갈라져요. 등산용품점과 식당이 모여 있어요.",
      en: "Trailhead near Bukhansan Ui Station where the Baegundae/Doseonsa route and the Bukhansan Dulle-gil split; outdoor shops and eateries nearby.",
      zh: "靠近北汉山牛耳站的登山起点，白云台、道诜寺路线和北汉山环山步道由此分岔，周边有登山用品店和餐馆。",
      ja: "北漢山牛耳駅近くの登山口。白雲台・道詵寺ルートと北漢山トゥルレギルがここで分かれ、登山用品店や食堂も。",
    },
  },
  {
    id: "dullegil-sonamu", area: "bukhansan", cat: "hiking", lat: 37.6639, lon: 127.0119,
    name: { ko: "북한산 둘레길 소나무숲길", en: "Bukhansan Dulle-gil · Pine Forest Trail", zh: "北汉山环山步道·松林路", ja: "北漢山トゥルレギル 松林の道" },
    desc: {
      ko: "북한산 둘레길 1구간. 정상까지 오르지 않고 산자락 소나무 숲을 따라 천천히 걷기 좋은 완만한 길이에요.",
      en: "Section 1 of the trail ringing Bukhansan — a gentle walk through pine woods at the foot of the mountain, no summit needed.",
      zh: "北汉山环山步道第1段，不用登顶，沿山脚松林慢慢走的平缓步道。",
      ja: "北漢山トゥルレギル第1区間。山頂まで登らず、山すその松林をのんびり歩ける緩やかな道。",
    },
  },
  {
    id: "april19-cemetery", area: "bukhansan", cat: "culture", tier: 2, lat: 37.64839, lon: 127.0091,
    name: { ko: "국립4·19민주묘지", en: "National April 19th Cemetery", zh: "国立4·19民主墓地", ja: "国立4・19民主墓地" },
    desc: {
      ko: "1960년 4·19 혁명 희생자를 모신 국립묘지. 북한산을 배경으로 한 넓은 참배 길과 기념탑이 있어요.",
      en: "National cemetery for those who died in the 1960 April Revolution, with a wide memorial walk and tower beneath Bukhansan.",
      zh: "安葬1960年4·19革命牺牲者的国立墓地，以北汉山为背景，有宽阔的参拜道和纪念塔。",
      ja: "1960年の4・19革命の犠牲者を祀る国立墓地。北漢山を背に広い参道と記念塔があります。",
    },
  },
  {
    id: "bukhansanseong", area: "bukhansan", cat: "hiking", also: ["culture"], tier: 2, lat: 37.65356, lon: 126.95585,
    name: { ko: "북한산성 대서문", en: "Bukhansanseong Fortress · Daeseomun Gate", zh: "北汉山城·大西门", ja: "北漢山城・大西門" },
    desc: {
      ko: "조선 숙종 때 쌓은 산성. 서쪽 북한산성 입구에서 대서문을 지나 계곡을 따라 오르면 성문과 옛 절터가 이어져요.",
      en: "A mountain fortress built under King Sukjong of Joseon. From the western trailhead, pass Daeseomun Gate and follow the valley past gates and old temple sites.",
      zh: "朝鲜肃宗时期修筑的山城。从西侧北汉山城入口经大西门沿溪谷上行，可见城门和古寺遗址。",
      ja: "朝鮮・粛宗の時代に築かれた山城。西側の北漢山城入口から大西門をくぐり、谷沿いに登ると城門や古い寺跡が続きます。",
    },
  },
  // ── 은평한옥마을·진관사 (좌표: 진관사·삼천사·박물관은 OpenStreetMap, 나머지는 관광공사 공공데이터)
  {
    id: "eunpyeong-hanok", area: "eunpyeong", cat: "culture", tier: 1, lat: 37.64134, lon: 126.93921, landmark: "hanok",
    name: { ko: "은평한옥마을", en: "Eunpyeong Hanok Village", zh: "恩平韩屋村", ja: "恩平韓屋村" },
    desc: {
      ko: "북한산 봉우리들을 뒤로한 새 한옥 마을. 기와지붕 너머로 산이 겹쳐 보이는 풍경이 유명하고, 한옥 카페가 많아요. 주민이 사는 곳이니 조용히 둘러봐요.",
      en: "A newer hanok village set against Bukhansan's peaks — famous for tiled roofs layered against the mountains, with many hanok cafés. People live here, so keep it quiet.",
      zh: "背靠北汉山群峰的新韩屋村，瓦顶与山峦层叠的风景很有名，韩屋咖啡馆众多。这里有居民生活，请安静参观。",
      ja: "北漢山の峰々を背にした新しい韓屋村。瓦屋根の向こうに山が重なる景色が有名で、韓屋カフェも多数。住民が暮らす場所なので静かに。",
    },
  },
  {
    id: "eunpyeong-hanok-museum", area: "eunpyeong", cat: "culture", lat: 37.64033, lon: 126.93801,
    name: { ko: "은평역사한옥박물관", en: "Eunpyeong History Hanok Museum", zh: "恩平历史韩屋博物馆", ja: "恩平歴史韓屋博物館" },
    desc: {
      ko: "은평의 역사와 한옥 짓는 법을 보여 주는 박물관. 위층 테라스에서 한옥마을과 북한산이 내려다보여요.",
      en: "Museum on Eunpyeong's history and how hanok are built; its upper terrace overlooks the village and Bukhansan.",
      zh: "介绍恩平历史和韩屋建造方法的博物馆，楼上露台可俯瞰韩屋村和北汉山。",
      ja: "恩平の歴史と韓屋の建て方を紹介する博物館。上階のテラスから韓屋村と北漢山を一望。",
    },
  },
  {
    id: "jingwansa", area: "eunpyeong", cat: "culture", tier: 1, lat: 37.63967, lon: 126.9448, landmark: "hanok",
    name: { ko: "진관사", en: "Jingwansa Temple", zh: "津宽寺", ja: "津寛寺" },
    desc: {
      ko: "고려 때 세워진 북한산 서쪽의 절. 계곡 옆 숲길이 조용하고, 사찰 음식으로도 알려져 있어요. 한옥마을에서 걸어서 10분.",
      en: "A Goryeo-era temple on Bukhansan's west side with a quiet valley path, known for temple cuisine — a 10-minute walk from the hanok village.",
      zh: "高丽时期建于北汉山西侧的寺庙，溪谷旁的林间小路幽静，也以寺庙料理闻名，从韩屋村步行10分钟。",
      ja: "高麗時代に建てられた北漢山西側の寺。渓谷沿いの林道が静かで、精進料理でも知られます。韓屋村から徒歩10分。",
    },
  },
  {
    id: "samcheonsa", area: "eunpyeong", cat: "culture", also: ["hiking"], lat: 37.64287, lon: 126.94993, landmark: "hanok",
    name: { ko: "삼천사", en: "Samcheonsa Temple", zh: "三千寺", ja: "三千寺" },
    desc: {
      ko: "북한산 계곡 안쪽의 절로, 바위에 새긴 마애여래입상이 있어요. 북한산 남서쪽 봉우리로 오르는 등산로가 이어져요.",
      en: "A temple deep in a Bukhansan valley with a Buddha carved into the rock face; trails continue up to the southwestern ridges.",
      zh: "位于北汉山溪谷深处的寺庙，有刻在岩壁上的摩崖如来立像，登山路可继续通往西南侧山峰。",
      ja: "北漢山の谷奥にある寺で、岩に刻まれた磨崖如来立像があります。南西側の峰へ登る登山道が続きます。",
    },
  },
  {
    id: "dullegil-naesi", area: "eunpyeong", cat: "hiking", tier: 2, lat: 37.64725, lon: 126.93821,
    name: { ko: "북한산 둘레길 마실길·내시묘역길", en: "Bukhansan Dulle-gil · Masil-gil & Naesi Myoyeok-gil", zh: "北汉山环山步道·串门路·内侍墓域路", ja: "北漢山トゥルレギル マシルギル・内侍墓域道" },
    desc: {
      ko: "한옥마을 옆을 지나는 북한산 둘레길 9·10구간. 숲길을 따라 북한산성 입구 쪽까지 완만하게 이어져요.",
      en: "Sections 9–10 of the Bukhansan ring trail past the hanok village — an easy forest walk toward the Bukhansanseong trailhead.",
      zh: "经过韩屋村旁的北汉山环山步道第9、10段，沿林间平缓通往北汉山城入口方向。",
      ja: "韓屋村のそばを通る北漢山トゥルレギル第9・10区間。林道を北漢山城入口方面へ緩やかに続きます。",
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
    id: "seoul-dal", area: "yeouido", cat: "view", tier: 2, lat: 37.52616, lon: 126.92244, landmark: "moon",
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
    id: "naksan", area: "dongdaemun", cat: "view", also: ["hiking"], tier: 1, lat: 37.5808, lon: 127.0077,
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
    id: "maebongsan-view", area: "hannam", cat: "view", also: ["hiking"], lat: 37.54422, lon: 127.00947,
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
  // ══════════════ 부산 ══════════════ (좌표: 한국관광공사 TourAPI 공공데이터)
  // ── 해운대
  {
    id: "haeundae-beach", area: "haeundae", cat: "nature", tier: 1, lat: 35.159084, lon: 129.160279,
    name: { ko: "해운대해수욕장", en: "Haeundae Beach", zh: "海云台海水浴场", ja: "海雲台海水浴場" },
    desc: {
      ko: "부산을 대표하는 1.5km 모래사장. 여름 파라솔 바다와 겨울 빛축제가 유명해요.",
      en: "Busan’s iconic 1.5 km sandy beach — umbrellas in summer, light festival in winter.",
      zh: "釜山代表性的1.5公里沙滩，夏天遮阳伞海洋，冬天灯光节。",
      ja: "釜山を代表する1.5kmの砂浜。夏のパラソルと冬の光祭りが有名。",
    },
  },
  {
    // 좌표: OSM 랜드마크타워 윤곽 가운데 (지도엔 실물 크기 엘시티 세 동)
    id: "busan-x-the-sky", area: "haeundae", cat: "view", tier: 1, lat: 35.159903, lon: 129.169736, landmark: "lct",
    name: { ko: "부산엑스더스카이 (엘시티)", en: "BUSAN X the SKY (LCT)", zh: "釜山X the SKY（LCT）", ja: "釜山エックス・ザ・スカイ（LCT）" },
    desc: {
      ko: "해운대 바다 앞 411.6m 엘시티 랜드마크타워 98~100층 전망대. 해운대 백사장과 광안대교가 한눈에 보여요.",
      en: "Observatory on floors 98–100 of the 411.6 m LCT Landmark Tower, looking over Haeundae Beach and Gwangan Bridge.",
      zh: "位于海云台海边411.6米LCT地标塔98至100层的观景台，海云台沙滩与广安大桥尽收眼底。",
      ja: "海雲台の海の前、高さ411.6mのLCTランドマークタワー98〜100階の展望台。海雲台の砂浜と広安大橋を一望。",
    },
  },
  {
    id: "dongbaekseom", area: "haeundae", cat: "hiking", tier: 2, lat: 35.153951, lon: 129.152152,
    name: { ko: "동백섬·누리마루", en: "Dongbaekseom & Nurimaru", zh: "冬柏岛·Nurimaru", ja: "冬柏島・ヌリマル" },
    desc: {
      ko: "해운대 끝 동백섬 둘레 산책길. 누리마루 APEC하우스와 등대에서 광안대교가 보여요.",
      en: "A coastal loop at the end of Haeundae, with Nurimaru APEC House and views of Gwangan Bridge.",
      zh: "海云台尽头的冬柏岛环岛步道，可见APEC世峰楼与广安大桥。",
      ja: "海雲台の端にある冬柏島の周回路。ヌリマルAPECハウスと広安大橋の眺め。",
    },
  },
  {
    id: "the-bay-101", area: "haeundae", cat: "view", tier: 2, lat: 35.156584, lon: 129.152069,
    name: { ko: "더베이101", en: "The Bay 101", zh: "The Bay 101", ja: "ザ・ベイ101" },
    desc: {
      ko: "마린시티 고층 빌딩 불빛이 물에 비치는 야경 명소. 요트 투어가 여기서 떠나요.",
      en: "Night-view spot where Marine City’s towers reflect on the water; yacht tours depart here.",
      zh: "玛丽娜城高楼灯光倒映水面的夜景地，游艇游从这里出发。",
      ja: "マリンシティの高層ビルの光が水面に映る夜景スポット。ヨットツアー出発地。",
    },
  },
  {
    id: "haeundae-market", area: "haeundae", cat: "food", tier: 2, lat: 35.161475, lon: 129.162711,
    name: { ko: "해운대시장", en: "Haeundae Market", zh: "海云台市场", ja: "海雲台市場" },
    desc: {
      ko: "떡볶이·튀김·곰장어·꼼장어 등 길거리 음식이 모인 바닷가 시장.",
      en: "A seaside market of street food — tteokbokki, fritters and grilled hagfish.",
      zh: "汇集炒年糕、炸物、烤盲鳗等街头小吃的海边市场。",
      ja: "トッポッキ、天ぷら、コムジャンオなど屋台グルメの集まる市場。",
    },
  },
  // ── 달맞이·청사포
  {
    id: "blueline-park", area: "dalmaji", cat: "fun", tier: 1, lat: 35.158158, lon: 129.172823,
    name: { ko: "해운대 블루라인파크", en: "Haeundae Blueline Park", zh: "海云台蓝线公园", ja: "海雲台ブルーラインパーク" },
    desc: {
      ko: "미포~청사포~송정 옛 철길을 달리는 해변열차와 하늘을 나는 알록달록 스카이캡슐.",
      en: "A beach train and colorful sky capsules along the old coastal railway from Mipo to Songjeong.",
      zh: "沿米浦—青沙浦—松亭旧铁路运行的海边列车与彩色天空胶囊。",
      ja: "尾浦〜青沙浦〜松亭の旧線路を走る海辺列車とカラフルなスカイカプセル。",
    },
  },
  {
    id: "cheongsapo", area: "dalmaji", cat: "view", tier: 2, lat: 35.160404, lon: 129.192189,
    name: { ko: "청사포", en: "Cheongsapo", zh: "青沙浦", ja: "青沙浦" },
    desc: {
      ko: "빨강·하얀 쌍둥이 등대와 다릿돌전망대가 있는 작은 포구. 조개구이로 유명해요.",
      en: "A small port with twin red-and-white lighthouses and a skywalk, known for grilled shellfish.",
      zh: "有红白双灯塔和天空步道的小渔港，以烤贝类闻名。",
      ja: "赤白の双子灯台と展望台がある小さな港。焼き貝が名物。",
    },
  },
  // ── 송정
  {
    id: "songjeong-beach", area: "songjeong", cat: "nature", tier: 2, lat: 35.178728, lon: 129.199722,
    name: { ko: "송정해수욕장", en: "Songjeong Beach", zh: "松亭海水浴场", ja: "松亭海水浴場" },
    desc: {
      ko: "물결이 고른 서핑 해변. 죽도공원 정자에서 바다가 시원하게 보여요.",
      en: "A calm surfing beach; the pavilion on Jukdo Park islet looks out to sea.",
      zh: "浪型平缓的冲浪海滩，竹岛公园凉亭可远眺大海。",
      ja: "波が穏やかなサーフィンの浜。竹島公園の東屋から海を一望。",
    },
  },
  // ── 광안리
  {
    id: "gwangalli-beach", area: "gwangalli", cat: "nature", tier: 1, lat: 35.153773, lon: 129.11852,
    name: { ko: "광안리해수욕장", en: "Gwangalli Beach", zh: "广安里海水浴场", ja: "広安里海水浴場" },
    desc: {
      ko: "광안대교가 정면으로 보이는 해변. 주말 밤 드론 라이트쇼가 열려요.",
      en: "A beach facing Gwangan Bridge, with weekend-night drone light shows.",
      zh: "正对广安大桥的海滩，周末夜晚有无人机灯光秀。",
      ja: "広安大橋を正面に望む浜。週末の夜はドローンショー。",
    },
  },
  {
    id: "gwangan-bridge", area: "gwangalli", cat: "view", tier: 1, lat: 35.144995, lon: 129.127008,
    name: { ko: "광안대교", en: "Gwangan Bridge", zh: "广安大桥", ja: "広安大橋" },
    desc: {
      ko: "수영만을 가로지르는 2층 현수교. 밤마다 색이 바뀌는 불빛이 부산 야경의 상징이에요.",
      en: "A double-deck suspension bridge across Suyeong Bay — its changing lights define Busan at night.",
      zh: "横跨水营湾的双层悬索桥，夜晚变幻的灯光是釜山夜景的象征。",
      ja: "水営湾を渡る2層の吊り橋。夜ごとに色が変わる光が釜山夜景の象徴。",
    },
  },
  {
    id: "millak-park", area: "gwangalli", cat: "view", tier: 2, lat: 35.1545, lon: 129.133,
    name: { ko: "민락수변공원", en: "Millak Waterside Park", zh: "民乐水边公园", ja: "民楽水辺公園" },
    desc: {
      ko: "바닷가 계단에 앉아 광안대교 야경을 보는 곳. 근처 회센터가 유명해요.",
      en: "Sit on seaside steps facing Gwangan Bridge at night; the raw-fish center nearby is famous.",
      zh: "坐在海边台阶上看广安大桥夜景，附近生鱼片中心很有名。",
      ja: "海辺の階段に座って広安大橋の夜景を見る場所。近くの刺身センターも有名。",
    },
  },
  // ── 센텀시티
  {
    id: "shinsegae-centum", area: "centum", cat: "shop", tier: 2, lat: 35.168818, lon: 129.129523,
    name: { ko: "신세계 센텀시티", en: "Shinsegae Centum City", zh: "新世界Centum City", ja: "新世界センタムシティ" },
    desc: {
      ko: "세계에서 가장 큰 백화점으로 기네스에 오른 곳. 찜질방·아이스링크도 있어요.",
      en: "Listed by Guinness as the world’s largest department store, with a spa and ice rink.",
      zh: "被吉尼斯认证为世界最大百货商店，内有汗蒸房和溜冰场。",
      ja: "ギネス認定の世界最大級の百貨店。チムジルバンやスケートリンクも。",
    },
  },
  {
    id: "busan-cinema-center", area: "centum", cat: "show", tier: 2, lat: 35.170963, lon: 129.127042,
    name: { ko: "영화의전당", en: "Busan Cinema Center", zh: "电影殿堂", ja: "映画の殿堂" },
    desc: {
      ko: "부산국제영화제의 주무대. 거대한 빛 지붕이 밤마다 화려하게 빛나요.",
      en: "Home of the Busan International Film Festival, under a huge roof of LED lights.",
      zh: "釜山国际电影节主会场，巨大的LED屋顶夜晚璀璨夺目。",
      ja: "釜山国際映画祭のメイン会場。巨大なLED屋根が夜に輝く。",
    },
  },
  // ── 이기대·오륙도
  {
    id: "oryukdo-skywalk", area: "igidae", cat: "view", tier: 1, lat: 35.1006, lon: 129.1244,
    name: { ko: "오륙도 스카이워크", en: "Oryukdo Skywalk", zh: "五六岛天空步道", ja: "五六島スカイウォーク" },
    desc: {
      ko: "35m 절벽 위 유리 다리. 발아래 바다와 다섯·여섯 개로 보이는 오륙도가 펼쳐져요.",
      en: "A glass walkway on a 35 m cliff above the sea, facing the Oryukdo islets.",
      zh: "35米悬崖上的玻璃步道，脚下是大海与五六岛。",
      ja: "35mの断崖に突き出たガラスの橋。足元の海と五六島を一望。",
    },
  },
  {
    id: "igidae", area: "igidae", cat: "hiking", tier: 2, lat: 35.1182, lon: 129.1278,
    name: { ko: "이기대 해안산책로", en: "Igidae Coastal Trail", zh: "二妓台海岸步道", ja: "二妓台海岸散策路" },
    desc: {
      ko: "오륙도에서 광안리까지 이어지는 바위 해안길. 광안대교와 해운대가 한눈에 보여요.",
      en: "A rocky coastal trail from Oryukdo toward Gwangalli with views of the bridge and Haeundae.",
      zh: "从五六岛到广安里的岩石海岸步道，可一览广安大桥和海云台。",
      ja: "五六島から広安里へ続く岩場の海岸道。広安大橋と海雲台を一望。",
    },
  },
  // ── 남포·자갈치
  {
    id: "jagalchi", area: "nampo", cat: "food", tier: 1, lat: 35.096611, lon: 129.030576,
    name: { ko: "자갈치시장", en: "Jagalchi Fish Market", zh: "札嘎其市场", ja: "チャガルチ市場" },
    desc: {
      ko: "한국 최대 수산시장. 1층에서 고른 생선을 2층 식당에서 회로 먹어요.",
      en: "Korea’s largest fish market — pick seafood downstairs and eat it upstairs.",
      zh: "韩国最大的水产市场，楼下挑海鲜，楼上吃生鱼片。",
      ja: "韓国最大の水産市場。1階で選んだ魚を2階で刺身に。",
    },
  },
  {
    id: "gukje-market", area: "nampo", cat: "shop", tier: 1, lat: 35.101091, lon: 129.028051,
    name: { ko: "국제시장", en: "Gukje Market", zh: "国际市场", ja: "国際市場" },
    desc: {
      ko: "피란 시절 생긴 골목 시장. 먹자골목의 비빔당면·유부주머니가 별미예요.",
      en: "A war-era alley market; try bibim dangmyeon and stuffed tofu pouches in the food alley.",
      zh: "战争避难时期形成的胡同市场，美食街的拌粉丝和福袋很有名。",
      ja: "避難時代に生まれた路地市場。屋台のビビン春雨と油揚げ巾着が名物。",
    },
  },
  {
    id: "biff-square", area: "nampo", cat: "food", tier: 2, lat: 35.097793, lon: 129.027143,
    name: { ko: "BIFF광장", en: "BIFF Square", zh: "BIFF广场", ja: "BIFF広場" },
    desc: {
      ko: "영화인 손도장 거리와 씨앗호떡 노점. 남포동 극장가의 중심이에요.",
      en: "Film-star handprints and seed-filled hotteok stalls at the heart of Nampo’s cinema street.",
      zh: "电影人手印街与坚果糖饼小摊，南浦洞影院街的中心。",
      ja: "映画人の手形とシアホットクの屋台。南浦洞映画街の中心。",
    },
  },
  {
    id: "busan-tower", area: "nampo", cat: "view", tier: 1, lat: 35.101154, lon: 129.032335,
    name: { ko: "용두산공원·부산타워", en: "Yongdusan Park & Busan Tower", zh: "龙头山公园·釜山塔", ja: "龍頭山公園・釜山タワー" },
    desc: {
      ko: "남포동 언덕 위 공원과 120m 전망탑. 부산항과 영도가 내려다보여요.",
      en: "A hilltop park in Nampo with a 120 m tower overlooking the port and Yeongdo.",
      zh: "南浦洞山丘上的公园和120米观景塔，俯瞰釜山港与影岛。",
      ja: "南浦洞の丘の公園と120mの展望塔。釜山港と影島を見下ろす。",
    },
  },
  {
    id: "bupyeong-market", area: "nampo", cat: "food", tier: 2, lat: 35.101559, lon: 129.026021,
    name: { ko: "부평깡통시장", en: "Bupyeong Kkangtong Market", zh: "富平罐头市场", ja: "富平カントン市場" },
    desc: {
      ko: "밤이면 야시장 노점이 길게 늘어서는 시장. 어묵의 고향이에요.",
      en: "A market that turns into a long night market; the birthplace of Busan fish cake.",
      zh: "夜晚摆满夜市摊位的市场，釜山鱼糕的发源地。",
      ja: "夜は屋台が並ぶ夜市になる市場。釜山オムクの発祥地。",
    },
  },
  {
    id: "bosu-books", area: "nampo", cat: "culture", tier: 2, lat: 35.103174, lon: 129.027284,
    name: { ko: "보수동 책방골목", en: "Bosu-dong Book Street", zh: "宝水洞书店街", ja: "宝水洞古本屋通り" },
    desc: {
      ko: "헌책방이 빼곡한 골목. 피란 시절부터 이어진 책 냄새 나는 길이에요.",
      en: "An alley packed with secondhand bookshops dating back to the war years.",
      zh: "挤满旧书店的胡同，从战争避难时期延续至今。",
      ja: "古本屋が並ぶ路地。避難時代から続く本の香りの道。",
    },
  },
  // ── 부산역·초량
  {
    id: "choryang-ibagu", area: "busanstation", cat: "culture", tier: 2, lat: 35.117089, lon: 129.035336,
    name: { ko: "초량 이바구길·168계단", en: "Choryang Ibagu-gil & 168 Stairs", zh: "草梁故事路·168台阶", ja: "草梁イバグキル・168階段" },
    desc: {
      ko: "부산역 뒤 산복도로 마을길. 168계단 모노레일 위에서 항구가 보여요.",
      en: "A hillside village trail behind Busan Station; the 168 Stairs monorail overlooks the port.",
      zh: "釜山站后山腹道路的村落小路，168台阶单轨可眺望港口。",
      ja: "釜山駅裏の山腹道路の村道。168階段のモノレールから港が見える。",
    },
  },
  {
    id: "busan-chinatown", area: "busanstation", cat: "food", tier: 2, lat: 35.113391, lon: 129.038535,
    name: { ko: "부산 차이나타운", en: "Busan Chinatown", zh: "釜山唐人街", ja: "釜山チャイナタウン" },
    desc: {
      ko: "부산역 맞은편 상해거리. 오래된 중국집의 만두와 짜장면이 유명해요.",
      en: "Shanghai Street opposite Busan Station, known for old-school dumplings and jajangmyeon.",
      zh: "釜山站对面的上海街，老字号中餐馆的饺子和炸酱面很有名。",
      ja: "釜山駅向かいの上海通り。老舗の餃子とジャージャー麺が名物。",
    },
  },
  // ── 감천
  {
    id: "gamcheon", area: "gamcheon", cat: "culture", tier: 1, lat: 35.096259, lon: 129.009426,
    name: { ko: "감천문화마을", en: "Gamcheon Culture Village", zh: "甘川文化村", ja: "甘川文化村" },
    desc: {
      ko: "산비탈에 계단식으로 늘어선 알록달록한 집들. 어린왕자 조형물 앞 사진이 유명해요.",
      en: "Pastel houses terraced up a hillside — the Little Prince statue is the classic photo spot.",
      zh: "依山而建的彩色阶梯房屋，小王子雕塑前是经典拍照点。",
      ja: "山の斜面に段々と並ぶカラフルな家々。星の王子さま像の前が定番の撮影地。",
    },
  },
  // ── 송도
  {
    id: "songdo-beach", area: "songdo", cat: "nature", tier: 2, lat: 35.073886, lon: 129.01643,
    name: { ko: "송도해수욕장", en: "Songdo Beach", zh: "松岛海水浴场", ja: "松島海水浴場" },
    desc: {
      ko: "한국 첫 공설 해수욕장. 바다 위 구름산책로를 걸을 수 있어요.",
      en: "Korea’s first public beach, with a curving walkway out over the sea.",
      zh: "韩国第一个公共海水浴场，可走海上云中步道。",
      ja: "韓国初の公設海水浴場。海の上の雲の散策路を歩ける。",
    },
  },
  {
    id: "songdo-cablecar", area: "songdo", cat: "fun", tier: 1, lat: 35.076641, lon: 129.023396,
    name: { ko: "송도해상케이블카", en: "Songdo Marine Cable Car", zh: "松岛海上缆车", ja: "松島海上ケーブルカー" },
    desc: {
      ko: "바다 위 86m 높이를 건너는 케이블카. 바닥이 유리인 크리스탈 캐빈도 있어요.",
      en: "A cable car crossing 86 m above the sea, with glass-floored crystal cabins.",
      zh: "横跨海面86米高的缆车，还有透明地板水晶车厢。",
      ja: "海の上86mを渡るケーブルカー。床がガラスのクリスタルキャビンも。",
    },
  },
  // ── 영도
  {
    id: "huinnyeoul", area: "yeongdo", cat: "culture", tier: 1, lat: 35.07989, lon: 129.04354,
    name: { ko: "흰여울문화마을", en: "Huinnyeoul Culture Village", zh: "白浅滩文化村", ja: "ヒンヨウル文化村" },
    desc: {
      ko: "영도 절벽 위 하얀 집 골목. 해안 터널과 바다 위 배들이 영화처럼 펼쳐져요.",
      en: "White houses on a Yeongdo cliff, with a seaside tunnel and ships anchored offshore.",
      zh: "影岛悬崖上的白色房屋小巷，海岸隧道与海上船只如电影画面。",
      ja: "影島の断崖の白い家並み。海辺のトンネルと沖の船が映画のよう。",
    },
  },
  // ── 태종대
  {
    id: "taejongdae", area: "taejongdae", cat: "nature", tier: 1, lat: 35.058284, lon: 129.085081,
    name: { ko: "태종대", en: "Taejongdae", zh: "太宗台", ja: "太宗台" },
    desc: {
      ko: "파도에 깎인 절벽과 등대, 신선바위가 있는 영도 끝 공원. 다누비 열차로 돌아봐요.",
      en: "Wave-carved cliffs, a lighthouse and Sinseon Rock at Yeongdo’s tip — ride the Danubi train.",
      zh: "影岛尽头的公园，有海浪雕刻的悬崖、灯塔和神仙岩，可乘Danubi小火车游览。",
      ja: "波に削られた断崖と灯台、神仙岩のある影島の先の公園。ダヌビ列車で巡る。",
    },
  },
  // ── 서면
  {
    id: "jeonpo-cafe", area: "seomyeon", cat: "cafe", tier: 2, lat: 35.15542, lon: 129.067338,
    name: { ko: "전포카페거리", en: "Jeonpo Café Street", zh: "田浦咖啡街", ja: "田浦カフェ通り" },
    desc: {
      ko: "옛 공구상가 골목에 들어선 개성 있는 카페·빵집 거리.",
      en: "Indie cafés and bakeries in a former tool-shop district.",
      zh: "在旧五金商街开设的个性咖啡馆与面包店街。",
      ja: "旧工具街に生まれた個性派カフェ・パン屋通り。",
    },
  },
  {
    id: "busan-citizens-park", area: "seomyeon", cat: "nature", tier: 2, lat: 35.165543, lon: 129.05584,
    name: { ko: "부산시민공원", en: "Busan Citizens Park", zh: "釜山市民公园", ja: "釜山市民公園" },
    desc: {
      ko: "옛 미군 부대 자리에 만든 넓은 도심 공원. 물길과 잔디밭이 좋아요.",
      en: "A large city park on a former US Army base, with streams and lawns.",
      zh: "在原美军基地上建成的大型城市公园，有溪流和草坪。",
      ja: "旧米軍基地跡に造られた広い都市公園。水路と芝生が心地よい。",
    },
  },
  // ── 동래
  {
    id: "dongnae-oncheon", area: "dongnae", cat: "fun", tier: 2, lat: 35.219998, lon: 129.081445,
    name: { ko: "동래온천", en: "Dongnae Hot Springs", zh: "东莱温泉", ja: "東萊温泉" },
    desc: {
      ko: "신라 때부터 내려온 온천 거리. 무료 족욕탕에서 발을 담가 봐요.",
      en: "A hot-spring quarter since the Silla era — dip your feet in the free foot bath.",
      zh: "自新罗时代流传的温泉街，可在免费足浴池泡脚。",
      ja: "新羅時代から続く温泉街。無料の足湯で一休み。",
    },
  },
  {
    id: "geumgang-park", area: "dongnae", cat: "hiking", tier: 2, lat: 35.219996, lon: 129.076191,
    name: { ko: "금강공원", en: "Geumgang Park", zh: "金刚公园", ja: "金剛公園" },
    desc: {
      ko: "금정산 기슭 숲 공원. 금정산성 쪽으로 오르는 길이 시작돼요.",
      en: "A forest park at the foot of Geumjeongsan, where trails head up to the fortress.",
      zh: "金井山脚下的森林公园，登金井山城的步道由此开始。",
      ja: "金井山のふもとの森の公園。金井山城へ登る道の起点。",
    },
  },
  {
    id: "dongnae-eupseong", area: "dongnae", cat: "culture", tier: 2, lat: 35.209522, lon: 129.089586,
    name: { ko: "동래읍성", en: "Dongnae Eupseong Fortress", zh: "东莱邑城", ja: "東萊邑城" },
    desc: {
      ko: "임진왜란 첫 싸움터였던 읍성 터. 성벽길과 북문에서 동래가 내려다보여요.",
      en: "Site of an early Imjin War battle; walk the walls and look over Dongnae from the north gate.",
      zh: "壬辰倭乱初战的邑城遗址，可走城墙路，从北门俯瞰东莱。",
      ja: "文禄の役の初戦の地となった邑城跡。城壁道と北門から東萊を一望。",
    },
  },
  // ── 오시리아
  {
    id: "yonggungsa", area: "osiria", cat: "culture", tier: 1, lat: 35.188243, lon: 129.22353,
    name: { ko: "해동용궁사", en: "Haedong Yonggungsa Temple", zh: "海东龙宫寺", ja: "海東龍宮寺" },
    desc: {
      ko: "바닷가 바위 위에 지은 절. 파도와 해돋이가 함께 보이는 드문 사찰이에요.",
      en: "A temple built on seaside rocks — a rare place to see waves and sunrise together.",
      zh: "建在海边岩石上的寺庙，能同时看到海浪与日出。",
      ja: "海辺の岩の上に建つ寺。波と日の出を一緒に見られる珍しい寺院。",
    },
  },
  {
    id: "lotteworld-busan", area: "osiria", cat: "fun", tier: 2, lat: 35.196028, lon: 129.21297,
    name: { ko: "롯데월드 어드벤처 부산", en: "Lotte World Adventure Busan", zh: "乐天世界冒险公园釜山", ja: "ロッテワールド・アドベンチャー釜山" },
    desc: {
      ko: "오시리아 바닷가의 야외 테마파크. 동화 속 성과 놀이기구가 있어요.",
      en: "An outdoor theme park by the sea in Osiria, with a fairy-tale castle and rides.",
      zh: "奥西利亚海边的户外主题乐园，有童话城堡和游乐设施。",
      ja: "オシリアの海辺の屋外テーマパーク。おとぎの城とアトラクション。",
    },
  },
  // ── 범어사
  {
    id: "beomeosa", area: "beomeosa", cat: "culture", tier: 1, lat: 35.28383, lon: 129.070247,
    name: { ko: "범어사", en: "Beomeosa Temple", zh: "梵鱼寺", ja: "梵魚寺" },
    desc: {
      ko: "금정산 기슭의 천년 고찰. 일주문과 등나무 군락, 계곡길이 아름다워요.",
      en: "A thousand-year-old temple on Geumjeongsan with a classic gate, wisteria grove and valley trail.",
      zh: "金井山麓的千年古刹，一柱门、紫藤群落和溪谷步道很美。",
      ja: "金井山のふもとの千年古刹。一柱門と藤の群落、渓谷道が美しい。",
    },
  },
  // ── 다대포
  {
    id: "dadaepo-beach", area: "dadaepo", cat: "nature", tier: 2, lat: 35.046247, lon: 128.963151,
    name: { ko: "다대포해수욕장", en: "Dadaepo Beach", zh: "多大浦海水浴场", ja: "多大浦海水浴場" },
    desc: {
      ko: "낙동강 하구의 넓은 갯벌 해변. 해 질 녘 노을과 꿈의 낙조분수가 유명해요.",
      en: "A wide tidal beach at the Nakdong estuary, famous for sunsets and its fountain show.",
      zh: "洛东江入海口的宽阔滩涂海滩，以晚霞和梦幻落日喷泉闻名。",
      ja: "洛東江河口の広い干潟の浜。夕焼けと噴水ショーが有名。",
    },
  },
  {
    id: "molundae", area: "dadaepo", cat: "hiking", tier: 2, lat: 35.0405, lon: 128.9701,
    name: { ko: "몰운대", en: "Molundae", zh: "没云台", ja: "没雲台" },
    desc: {
      ko: "다대포 옆 소나무 숲 곶. 안개 속에 잠긴다는 이름처럼 바다 풍경이 그윽해요.",
      en: "A pine-forested cape beside Dadaepo whose name means ‘sunk in clouds’.",
      zh: "多大浦旁的松林海角，名字意为“隐没云中”，海景幽美。",
      ja: "多大浦の隣の松林の岬。「雲に沈む」という名のとおり趣ある海景色。",
    },
  },
  // ══════════════ 강원 동해안 ══════════════ (좌표: 한국관광공사 TourAPI 공공데이터)
  // ── 화진포
  {
    id: "hwajinpo-beach", area: "hwajinpo", cat: "nature", tier: 2, lat: 38.478385, lon: 128.439384,
    name: { ko: "화진포해수욕장", en: "Hwajinpo Beach", zh: "花津浦海水浴场", ja: "花津浦海水浴場" },
    desc: {
      ko: "호수와 바다 사이 고운 모래사장. 물이 맑고 한적해 최북단 바다를 느끼기 좋아요.",
      en: "A fine-sand beach between a lagoon and the sea — clear, quiet water near Korea's northern tip.",
      zh: "湖与海之间的细沙海滩，海水清澈安静，可感受最北端的大海。",
      ja: "湖と海の間の細かな砂浜。水が澄んで静かで、最北端の海を感じられる。",
    },
  },
  {
    id: "hwajinpo-castle", area: "hwajinpo", cat: "culture", tier: 2, lat: 38.4741, lon: 128.44354,
    name: { ko: "화진포의 성", en: "Hwajinpo Castle", zh: "花津浦之城", ja: "花津浦の城" },
    desc: {
      ko: "바닷가 솔숲 언덕 위 돌집. 분단 이전 북한 지도자의 별장으로 쓰여 '김일성 별장'으로도 불려요.",
      en: "A stone villa on a pine-clad seaside hill, once a holiday house used by North Korea's leader before the war.",
      zh: "海边松林山丘上的石屋，战前曾作为北方领导人的别墅，又称“金日成别墅”。",
      ja: "海辺の松林の丘に建つ石造りの館。分断前に北の指導者の別荘として使われた。",
    },
  },
  // ── 송지호
  {
    id: "wanggok", area: "songjiho", cat: "culture", tier: 2, lat: 38.34054, lon: 128.499556,
    name: { ko: "고성 왕곡마을", en: "Wanggok Village", zh: "旺谷村", ja: "旺谷村" },
    desc: {
      ko: "산에 둘러싸인 전통 한옥 마을. 북방식 'ㄱ'자 집과 굴뚝이 그대로 남아 있어요.",
      en: "A traditional hanok village ringed by hills, with northern-style L-shaped houses and clay chimneys.",
      zh: "群山环抱的传统韩屋村，保留着北方式“ㄱ”字形房屋和烟囱。",
      ja: "山に囲まれた伝統韓屋の村。北方式のL字形の家と煙突が残る。",
    },
  },
  {
    id: "songjiho-beach", area: "songjiho", cat: "nature", tier: 2, lat: 38.330677, lon: 128.527933,
    name: { ko: "송지호해수욕장", en: "Songjiho Beach", zh: "松池湖海水浴场", ja: "松池湖海水浴場" },
    desc: {
      ko: "호수와 솔숲, 바다 위 죽도 바위섬이 어우러진 한적한 해변이에요.",
      en: "A quiet beach where a lagoon, pine woods and a rocky islet meet.",
      zh: "湖泊、松林与海上岩岛交织的宁静海滩。",
      ja: "湖と松林、海に浮かぶ岩の小島が調和する静かな浜辺。",
    },
  },
  // ── 청간정
  {
    id: "cheonggan-jeong", area: "cheonggan", cat: "culture", tier: 1, lat: 38.264408, lon: 128.558366,
    name: { ko: "청간정", en: "Cheongganjeong Pavilion", zh: "清涧亭", ja: "清澗亭" },
    desc: {
      ko: "관동팔경의 하나. 바닷가 언덕 위 정자에서 설악산과 동해가 한눈에 보여요.",
      en: "One of the Eight Scenic Views of Gwandong — a hilltop pavilion overlooking the East Sea and Seoraksan.",
      zh: "关东八景之一，海边山丘上的亭子可同时眺望雪岳山与东海。",
      ja: "関東八景の一つ。海辺の丘の楼亭から雪岳山と東海が一望できる。",
    },
  },
  // ── 아바이마을
  {
    id: "abai-village", area: "abai", cat: "culture", tier: 1, lat: 38.200683, lon: 128.594889,
    name: { ko: "아바이마을·갯배", en: "Abai Village & Gaetbae Ferry", zh: "阿爸村·渡船", ja: "アバイ村・ケッペ渡し船" },
    desc: {
      ko: "피란민이 일군 바닷가 마을. 줄을 당겨 건너는 갯배와 아바이순대·오징어순대가 유명해요.",
      en: "A seaside village built by war refugees — ride the hand-pulled Gaetbae ferry and try squid sundae.",
      zh: "战争难民建起的海边村，可乘手拉渡船，品尝鱿鱼米肠。",
      ja: "避難民が築いた海辺の村。綱を引いて渡るケッペ船とイカスンデが名物。",
    },
  },
  {
    id: "sokcho-market", area: "abai", cat: "food", tier: 1, lat: 38.20399, lon: 128.590551,
    name: { ko: "속초관광수산시장", en: "Sokcho Tourist & Fishery Market", zh: "束草观光水产市场", ja: "束草観光水産市場" },
    desc: {
      ko: "닭강정·생선구이·오징어순대가 가득한 속초 대표 시장이에요.",
      en: "Sokcho's main market, packed with sweet-crispy fried chicken, grilled fish and squid sundae.",
      zh: "束草代表性市场，炸鸡块、烤鱼、鱿鱼米肠应有尽有。",
      ja: "タッカンジョンや焼き魚、イカスンデが並ぶ束草の代表的な市場。",
    },
  },
  {
    id: "yeonggeumjeong", area: "abai", cat: "view", tier: 2, lat: 38.21307, lon: 128.601134,
    name: { ko: "영금정", en: "Yeonggeumjeong Pavilion", zh: "灵琴亭", ja: "霊琴亭" },
    desc: {
      ko: "파도가 바위에 부딪히는 소리가 거문고 같다는 곳. 바다 위 정자까지 다리가 놓여 있어요.",
      en: "Waves striking the rocks here are said to sound like a zither; a bridge leads to a sea pavilion.",
      zh: "据说浪打岩石声如玄琴，有桥通往海上的亭子。",
      ja: "波が岩を打つ音が琴のようだという場所。海上の楼亭まで橋が架かる。",
    },
  },
  // ── 속초
  {
    id: "sokcho-beach", area: "sokcho", cat: "nature", tier: 1, lat: 38.190549, lon: 128.601933,
    name: { ko: "속초해수욕장", en: "Sokcho Beach", zh: "束草海水浴场", ja: "束草海水浴場" },
    desc: {
      ko: "시내에서 걸어가는 넓은 해변. 바닷가 대관람차에서 설악산과 바다가 같이 보여요.",
      en: "A wide beach a walk from downtown; the seaside Ferris wheel shows sea and Seoraksan together.",
      zh: "从市区步行可达的宽阔海滩，海边摩天轮可同时看到大海和雪岳山。",
      ja: "市内から歩ける広い浜。海辺の観覧車から海と雪岳山が一緒に見える。",
    },
  },
  {
    id: "daepo-port", area: "sokcho", cat: "food", tier: 2, lat: 38.174895, lon: 128.607433,
    name: { ko: "대포항", en: "Daepo Port", zh: "大浦港", ja: "大浦港" },
    desc: {
      ko: "회센터와 튀김 골목이 늘어선 작은 항구. 갓 잡은 해산물을 맛볼 수 있어요.",
      en: "A small harbour lined with raw-fish halls and fried-seafood stalls.",
      zh: "生鱼片中心与炸物小巷林立的小港口，可品尝新鲜海鲜。",
      ja: "刺身センターと揚げ物横丁が並ぶ小さな港。",
    },
  },
  // ── 울산바위
  {
    id: "ulsanbawi", area: "ulsanbawi", cat: "hiking", tier: 1, lat: 38.194264, lon: 128.474536,
    name: { ko: "울산바위", en: "Ulsanbawi Rock", zh: "蔚山岩", ja: "蔚山岩" },
    desc: {
      ko: "둘레 4km, 높이 873m의 거대한 화강암 봉우리 줄. 808계단을 오르면 동해와 속초가 발아래 펼쳐져요.",
      en: "A colossal granite ridge (873 m, 4 km around). Climb the 808 steps for views over Sokcho and the East Sea.",
      zh: "周长4公里、海拔873米的巨大花岗岩峰群，登上808级台阶可俯瞰束草与东海。",
      ja: "周囲4km、標高873mの巨大な花崗岩の峰の連なり。808段の階段を登ると束草と東海が足元に。",
    },
  },
  {
    id: "heundeulbawi", area: "ulsanbawi", cat: "hiking", tier: 2, lat: 38.189762, lon: 128.474995,
    name: { ko: "흔들바위·계조암", en: "Heundeulbawi Rocking Stone", zh: "摇摆岩·继祖庵", ja: "揺れ岩・継祖庵" },
    desc: {
      ko: "한 사람이 밀어도 흔들린다는 둥근 바위와 바위굴 암자. 울산바위 가는 길 중간이에요.",
      en: "A round boulder said to rock when one person pushes, beside a cave hermitage — halfway to Ulsanbawi.",
      zh: "据说一个人推就会晃动的圆岩，旁边是岩洞庵，在去蔚山岩的半路上。",
      ja: "一人で押しても揺れるという丸い岩と岩窟の庵。蔚山岩への道の途中。",
    },
  },
  // ── 설악산
  {
    id: "sinheungsa", area: "seorak", cat: "culture", tier: 1, lat: 38.176067, lon: 128.484754,
    name: { ko: "신흥사·통일대불", en: "Sinheungsa Temple", zh: "新兴寺", ja: "新興寺" },
    desc: {
      ko: "설악산 소공원 안 천년 고찰. 높이 14.6m 청동 통일대불이 맞아 줘요.",
      en: "An ancient temple in Seoraksan park, greeted by a 14.6 m bronze Buddha of unification.",
      zh: "雪岳山小公园内的千年古刹，有14.6米高的青铜统一大佛。",
      ja: "雪岳山小公園内の千年古刹。高さ14.6mの青銅の統一大仏が迎える。",
    },
  },
  {
    id: "gwongeumseong", area: "seorak", cat: "view", also: ["hiking"], tier: 1, lat: 38.164092, lon: 128.488156,
    name: { ko: "권금성·설악 케이블카", en: "Gwongeumseong & Seorak Cable Car", zh: "权金城·雪岳缆车", ja: "権金城・雪岳ケーブルカー" },
    desc: {
      ko: "케이블카로 오르는 화강암 봉우리. 바위 위에서 외설악 봉우리들과 울산바위가 펼쳐져요.",
      en: "A granite summit reached by cable car, with outer Seorak's peaks and Ulsanbawi all around.",
      zh: "乘缆车登上的花岗岩山顶，外雪岳群峰与蔚山岩尽收眼底。",
      ja: "ケーブルカーで登る花崗岩の峰。外雪岳の峰々と蔚山岩が広がる。",
    },
  },
  {
    id: "biseondae", area: "seorak", cat: "hiking", tier: 2, lat: 38.164021, lon: 128.467036,
    name: { ko: "비선대", en: "Biseondae", zh: "飞仙台", ja: "飛仙台" },
    desc: {
      ko: "너른 바위 위로 맑은 계곡물이 흐르는 곳. 소공원에서 평탄한 길로 걸어갈 수 있어요.",
      en: "Clear stream water gliding over broad granite slabs, an easy walk from the park entrance.",
      zh: "清澈溪水流过宽阔岩石，从小公园沿平坦步道即可到达。",
      ja: "広い岩の上を清らかな渓流が流れる所。小公園から平坦な道で歩ける。",
    },
  },
  // ── 오색
  {
    id: "osaek-spring", area: "osaek", cat: "nature", also: ["hiking"], tier: 2, lat: 38.077165, lon: 128.445524,
    name: { ko: "오색약수", en: "Osaek Mineral Spring", zh: "五色药水", ja: "五色薬水" },
    desc: {
      ko: "바위틈에서 솟는 탄산 약수. 남설악 산행의 출발점이에요.",
      en: "A carbonated mineral spring bubbling from the rocks — the gateway to southern Seorak.",
      zh: "从岩缝涌出的碳酸泉水，是南雪岳登山的起点。",
      ja: "岩の割れ目から湧く炭酸の薬水。南雪岳登山の起点。",
    },
  },
  {
    id: "jujeongol", area: "osaek", cat: "hiking", tier: 1, lat: 38.078, lon: 128.4373,
    name: { ko: "주전골", en: "Jujeongol Valley", zh: "铸钱谷", ja: "鋳銭谷" },
    desc: {
      ko: "기암절벽 사이로 옥빛 물이 흐르는 계곡길. 가을 단풍이 특히 아름다워요.",
      en: "A valley trail of jade-green pools between towering rock walls, glorious in autumn.",
      zh: "奇岩绝壁间流淌着玉色溪水的山谷步道，秋天红叶尤其美丽。",
      ja: "奇岩絶壁の間を翡翠色の水が流れる渓谷道。秋の紅葉が特に美しい。",
    },
  },
  // ── 낙산
  {
    id: "naksansa", area: "naksan", cat: "culture", tier: 1, lat: 38.124799, lon: 128.627327,
    name: { ko: "낙산사·의상대", en: "Naksansa Temple & Uisangdae", zh: "洛山寺·义湘台", ja: "洛山寺・義湘台" },
    desc: {
      ko: "바다를 굽어보는 절벽 위 사찰. 해수관음상과 의상대·홍련암의 해돋이가 유명해요.",
      en: "A clifftop temple above the sea, famed for its seaside Guanyin statue and sunrise at Uisangdae.",
      zh: "俯瞰大海的悬崖寺庙，海水观音像和义湘台、红莲庵的日出很有名。",
      ja: "海を見下ろす崖の上の寺。海水観音像と義湘台・紅蓮庵の日の出が有名。",
    },
  },
  {
    id: "naksan-beach", area: "naksan", cat: "nature", tier: 2, lat: 38.115871, lon: 128.635756,
    name: { ko: "낙산해수욕장", en: "Naksan Beach", zh: "洛山海水浴场", ja: "洛山海水浴場" },
    desc: {
      ko: "4km 가까이 이어진 넓은 백사장과 솔숲. 낙산사 바로 아래예요.",
      en: "Nearly 4 km of white sand and pine woods, just below Naksansa.",
      zh: "绵延近4公里的白沙滩与松林，就在洛山寺下方。",
      ja: "4km近く続く白い砂浜と松林。洛山寺のすぐ下。",
    },
  },
  // ── 하조대
  {
    id: "hajodae", area: "hajodae", cat: "view", tier: 1, lat: 38.021109, lon: 128.734876,
    name: { ko: "하조대", en: "Hajodae", zh: "河赵台", ja: "河趙台" },
    desc: {
      ko: "바다로 튀어나온 바위 언덕 위 정자와 등대. 소나무 한 그루가 바위에 서 있는 풍경이 그림 같아요.",
      en: "A pavilion and lighthouse on a rocky headland, with a lone pine clinging to the rocks.",
      zh: "伸入大海的岩石山丘上有亭子和灯塔，岩上孤松如画。",
      ja: "海に突き出た岩の丘の上の楼亭と灯台。岩に立つ一本松が絵のよう。",
    },
  },
  {
    id: "hajodae-beach", area: "hajodae", cat: "nature", tier: 2, lat: 38.022933, lon: 128.724238,
    name: { ko: "하조대해수욕장", en: "Hajodae Beach", zh: "河赵台海水浴场", ja: "河趙台海水浴場" },
    desc: {
      ko: "물이 맑고 파도가 잔잔한 해변. 서핑을 처음 배우기 좋아요.",
      en: "Clear water and gentle waves — a good place for a first surf lesson.",
      zh: "海水清澈、浪花平缓，适合初学冲浪。",
      ja: "水が澄み波穏やかな浜。サーフィン入門に向く。",
    },
  },
  // ── 죽도
  {
    id: "jukdo-beach", area: "jukdo", cat: "outdoor", tier: 1, lat: 37.972295, lon: 128.759558,
    name: { ko: "죽도해변 서핑", en: "Jukdo Beach (Surfing)", zh: "竹岛海滩冲浪", ja: "竹島ビーチ（サーフィン）" },
    desc: {
      ko: "사계절 서퍼가 모이는 양양 서핑의 중심. 바닷가 서핑숍과 카페가 줄지어 있어요.",
      en: "The heart of Yangyang's surf scene year-round, lined with surf shops and cafés.",
      zh: "襄阳冲浪的中心，四季都有冲浪者聚集，海边冲浪店与咖啡馆林立。",
      ja: "一年中サーファーが集まる襄陽サーフィンの中心。サーフショップとカフェが並ぶ。",
    },
  },
  {
    id: "jukdojeong", area: "jukdo", cat: "view", tier: 2, lat: 37.971615, lon: 128.763508,
    name: { ko: "죽도정·전망대", en: "Jukdojeong & Observatory", zh: "竹岛亭·展望台", ja: "竹島亭・展望台" },
    desc: {
      ko: "대나무 숲 언덕 위 정자와 전망대. 서핑 해변과 동해가 내려다보여요.",
      en: "A pavilion and observatory on a bamboo-covered hill above the surf beaches.",
      zh: "竹林山丘上的亭子与展望台，可俯瞰冲浪海滩和东海。",
      ja: "竹林の丘の楼亭と展望台。サーフビーチと東海を見下ろす。",
    },
  },
  // ── 주문진
  {
    id: "jumunjin-market", area: "jumunjin", cat: "food", tier: 1, lat: 37.89137, lon: 128.827945,
    name: { ko: "주문진수산시장", en: "Jumunjin Fish Market", zh: "注文津水产市场", ja: "注文津水産市場" },
    desc: {
      ko: "오징어·대게·도루묵이 쌓인 동해안 최대급 수산시장이에요.",
      en: "One of the east coast's biggest fish markets — squid, snow crab and sandfish piled high.",
      zh: "东海岸最大级水产市场，鱿鱼、帝王蟹、银鱼堆积如山。",
      ja: "イカ・ズワイガニ・ハタハタが並ぶ東海岸最大級の水産市場。",
    },
  },
  {
    id: "sodol", area: "jumunjin", cat: "view", tier: 2, lat: 37.9057, lon: 128.8302,
    name: { ko: "소돌아들바위공원", en: "Sodol Adeulbawi Park", zh: "小乭儿子岩公园", ja: "ソドル・アドゥル岩公園" },
    desc: {
      ko: "파도에 깎인 기묘한 바위들이 늘어선 바닷가 공원이에요.",
      en: "A seaside park of strange, wave-carved rocks.",
      zh: "海浪雕琢出奇形岩石的海边公园。",
      ja: "波に削られた奇岩が並ぶ海辺の公園。",
    },
  },
  // ── 경포
  {
    id: "gyeongpo-beach", area: "gyeongpo", cat: "nature", tier: 1, lat: 37.803406, lon: 128.91021,
    name: { ko: "경포해변", en: "Gyeongpo Beach", zh: "镜浦海滩", ja: "鏡浦ビーチ" },
    desc: {
      ko: "강릉을 대표하는 1.8km 백사장. 뒤로 솔숲과 경포호가 이어져요.",
      en: "Gangneung's signature 1.8 km beach, backed by pine woods and Gyeongpo Lake.",
      zh: "江陵代表性的1.8公里白沙滩，后方连着松林与镜浦湖。",
      ja: "江陵を代表する1.8kmの白砂浜。後ろに松林と鏡浦湖が続く。",
    },
  },
  {
    id: "gyeongpodae", area: "gyeongpo", cat: "culture", tier: 1, lat: 37.795514, lon: 128.896484,
    name: { ko: "경포대", en: "Gyeongpodae Pavilion", zh: "镜浦台", ja: "鏡浦台" },
    desc: {
      ko: "관동팔경 제일로 꼽히는 누각. 달이 다섯 개 뜬다는 경포호를 내려다봐요.",
      en: "Ranked first of the Eight Views of Gwandong — a pavilion over the lake said to reflect five moons.",
      zh: "被誉为关东八景之首的楼阁，俯瞰据说能映出五个月亮的镜浦湖。",
      ja: "関東八景随一とされる楼閣。月が五つ浮かぶという鏡浦湖を見下ろす。",
    },
  },
  {
    id: "ojukheon", area: "gyeongpo", cat: "culture", tier: 1, lat: 37.779139, lon: 128.879662,
    name: { ko: "오죽헌", en: "Ojukheon House", zh: "乌竹轩", ja: "烏竹軒" },
    desc: {
      ko: "검은 대나무로 둘러싸인 조선 시대 집. 신사임당과 율곡 이이가 태어난 곳이에요.",
      en: "A Joseon-era house ringed by black bamboo, birthplace of Shin Saimdang and Yulgok Yi I.",
      zh: "被乌竹环绕的朝鲜时代宅邸，申师任堂与栗谷李珥的出生地。",
      ja: "黒竹に囲まれた朝鮮時代の家。申師任堂と栗谷李珥が生まれた所。",
    },
  },
  {
    id: "seongyojang", area: "gyeongpo", cat: "culture", tier: 2, lat: 37.787305, lon: 128.88453,
    name: { ko: "선교장", en: "Seongyojang House", zh: "船桥庄", ja: "船橋荘" },
    desc: {
      ko: "연못 위 정자가 아름다운 300년 넘은 사대부가 큰 한옥이에요.",
      en: "A grand 300-year-old aristocratic hanok with a lovely lotus-pond pavilion.",
      zh: "有着美丽莲池亭子、300多年历史的士大夫大韩屋。",
      ja: "蓮池の楼亭が美しい300年以上続く両班の大きな韓屋。",
    },
  },
  // ── 안목
  {
    id: "anmok-coffee", area: "anmok", cat: "cafe", tier: 1, lat: 37.772262, lon: 128.948275,
    name: { ko: "안목해변 커피거리", en: "Anmok Beach Coffee Street", zh: "安木海滩咖啡街", ja: "安木ビーチ・コーヒー通り" },
    desc: {
      ko: "바다를 마주한 카페들이 줄지어 선 강릉 커피의 거리예요.",
      en: "Gangneung's coffee street — a row of cafés facing the sea.",
      zh: "面朝大海的咖啡馆林立的江陵咖啡街。",
      ja: "海に面したカフェが並ぶ江陵のコーヒー通り。",
    },
  },
  // ── 강릉 시내
  {
    id: "gangneung-market", area: "gangneung", cat: "food", tier: 1, lat: 37.753997, lon: 128.898632,
    name: { ko: "강릉중앙시장", en: "Gangneung Jungang Market", zh: "江陵中央市场", ja: "江陵中央市場" },
    desc: {
      ko: "닭강정·감자전·장칼국수를 맛보는 강릉 시내 대표 시장이에요.",
      en: "Downtown Gangneung's market for fried chicken, potato pancakes and spicy noodle soup.",
      zh: "江陵市区代表性市场，可品尝炸鸡块、土豆饼和酱刀削面。",
      ja: "タッカンジョンやジャガイモチヂミ、チャンカルグクスを味わう江陵の市場。",
    },
  },
  {
    id: "imyeonggwan", area: "gangneung", cat: "culture", tier: 2, lat: 37.753083, lon: 128.891741,
    name: { ko: "임영관 삼문·대도호부 관아", en: "Imyeonggwan Gate & Government Office", zh: "临瀛馆三门", ja: "臨瀛館三門" },
    desc: {
      ko: "고려 때 세운 국보 객사문과 옛 관아. 월화거리와 이어져요.",
      en: "A Goryeo-era guesthouse gate (National Treasure) and old government office, next to Wolhwa Street.",
      zh: "高丽时期修建的国宝客舍门与旧官衙，与月花街相连。",
      ja: "高麗時代の国宝の客舎門と旧官衙。月花通りにつながる。",
    },
  },
  // ── 정동진
  {
    id: "jeongdongjin-station", area: "jeongdongjin", cat: "view", tier: 1, lat: 37.69136, lon: 129.032575,
    name: { ko: "정동진역·해변", en: "Jeongdongjin Station & Beach", zh: "正东津站·海滩", ja: "正東津駅・海辺" },
    desc: {
      ko: "바다와 가장 가까운 기차역. 해돋이 열차를 타고 와서 해맞이를 해요.",
      en: "A train station right on the beach — take the sunrise train and greet the dawn here.",
      zh: "离大海最近的火车站，乘日出列车来迎接日出。",
      ja: "海に最も近い駅。日の出列車で来て初日の出を迎える。",
    },
  },
  {
    id: "badabuchae", area: "jeongdongjin", cat: "hiking", tier: 1, lat: 37.685094, lon: 129.0452,
    name: { ko: "정동심곡 바다부채길", en: "Jeongdong-Simgok Sea Trail", zh: "正东深谷海扇路", ja: "正東深谷・海の扇の道" },
    desc: {
      ko: "천연기념물 해안단구 절벽을 따라 바다 위로 놓인 2.9km 산책길이에요.",
      en: "A 2.9 km boardwalk hugging protected coastal-terrace cliffs right above the waves.",
      zh: "沿着天然纪念物海岸阶地悬崖架在海上的2.9公里步道。",
      ja: "天然記念物の海岸段丘の崖に沿って海の上を行く2.9kmの遊歩道。",
    },
  },
  // ══════════════ 제주 ══════════════ (좌표: 한국관광공사 TourAPI 공공데이터, 등급은 임시)
  // ── 제주 원도심·용두암
  {
    id: "yongduam", area: "jeju-oldtown", cat: "nature", tier: 1, lat: 33.514753, lon: 126.512498,
    name: { ko: "용두암", en: "Yongduam Rock", zh: "龙头岩", ja: "竜頭岩" },
    desc: {
      ko: "바다에서 하늘로 치솟은 용 머리 모양의 현무암 바위. 해 질 녘 해안 산책로에서 보기 좋아요.",
      en: "A basalt rock shaped like a dragon's head rising from the sea — best from the coastal path at sunset.",
      zh: "形似从海中腾起的龙头的玄武岩，黄昏时从海岸步道观看最美。",
      ja: "海から天へ伸びる竜の頭のような玄武岩。夕暮れの海岸遊歩道からの眺めが良い。",
    },
  },
  {
    id: "yongyeon", area: "jeju-oldtown", cat: "nature", tier: 2, lat: 33.515183, lon: 126.513901,
    name: { ko: "용연 구름다리", en: "Yongyeon Gorge & Bridge", zh: "龙渊吊桥", ja: "龍淵の吊り橋" },
    desc: {
      ko: "용두암 옆 바다로 흘러드는 깊은 물웅덩이 위 출렁다리. 밤 조명이 예뻐요.",
      en: "A suspension bridge over a deep emerald pool by Yongduam, lovely when lit at night.",
      zh: "龙头岩旁深潭上的吊桥，夜间灯光很美。",
      ja: "竜頭岩のそば、深い淵に架かる吊り橋。夜のライトアップがきれい。",
    },
  },
  {
    id: "gwandeokjeong", area: "jeju-oldtown", cat: "culture", tier: 1, lat: 33.513264, lon: 126.521958,
    name: { ko: "관덕정·제주목 관아", en: "Gwandeokjeong & Jeju Mokgwana", zh: "观德亭·济州牧官衙", ja: "観徳亭・済州牧官衙" },
    desc: {
      ko: "제주에서 가장 오래된 조선 시대 정자와 옛 제주 관청 터. 앞마당에 돌하르방이 서 있어요.",
      en: "Jeju's oldest Joseon pavilion beside the restored provincial office, guarded by dolhareubang statues.",
      zh: "济州最古老的朝鲜时代亭子与复原的济州牧官衙，前院立着石头爷爷。",
      ja: "済州最古の朝鮮時代の楼亭と復元された済州牧の役所。前庭にトルハルバンが立つ。",
    },
  },
  {
    id: "dongmun-market", area: "jeju-oldtown", cat: "food", tier: 1, lat: 33.511531, lon: 126.526046, also: ["shop"],
    name: { ko: "동문재래시장", en: "Dongmun Traditional Market", zh: "东门传统市场", ja: "東門在来市場" },
    desc: {
      ko: "귤·갈치·오메기떡이 가득한 제주 최대 재래시장. 저녁엔 야시장 먹거리가 열려요.",
      en: "Jeju's biggest traditional market — tangerines, hairtail and omegi rice cakes, plus a night food market.",
      zh: "济州最大的传统市场，柑橘、带鱼、奥美基年糕应有尽有，晚上还有夜市。",
      ja: "みかん・太刀魚・オメギ餅が並ぶ済州最大の在来市場。夜は屋台の夜市も。",
    },
  },
  {
    id: "heukdwaeji-street", area: "jeju-oldtown", cat: "food", tier: 2, lat: 33.515417, lon: 126.526861,
    name: { ko: "제주 흑돼지거리", en: "Black Pork Street", zh: "黑猪肉一条街", ja: "黒豚通り" },
    desc: {
      ko: "숯불 흑돼지 구이집이 줄지어 있는 거리. 멜젓(멸치젓)에 찍어 먹어요.",
      en: "A street of charcoal-grill restaurants serving Jeju black pork, dipped in anchovy sauce.",
      zh: "炭烤济州黑猪肉餐厅林立的街道，蘸鳀鱼酱吃。",
      ja: "炭火で焼く済州黒豚の店が並ぶ通り。カタクチイワシの塩辛につけて食べる。",
    },
  },
  {
    id: "samseonghyeol", area: "jeju-oldtown", cat: "culture", tier: 2, lat: 33.504146, lon: 126.528946,
    name: { ko: "삼성혈", en: "Samseonghyeol", zh: "三姓穴", ja: "三姓穴" },
    desc: {
      ko: "탐라를 세운 세 신인이 땅에서 솟았다는 전설의 구멍과 숲.",
      en: "The sacred site where three demigods who founded the Tamna kingdom are said to have emerged from the earth.",
      zh: "传说中建立耽罗国的三位神人从地下涌出的洞穴与树林。",
      ja: "耽羅を建てた三神人が地から湧き出たと伝わる穴と森。",
    },
  },
  {
    id: "jeju-folk-museum", area: "jeju-oldtown", cat: "culture", tier: 2, lat: 33.50639, lon: 126.531337,
    name: { ko: "제주 민속자연사박물관", en: "Jeju Folklore & Natural History Museum", zh: "济州民俗自然史博物馆", ja: "済州民俗自然史博物館" },
    desc: {
      ko: "제주 화산 지형과 해녀·초가 생활을 한눈에 보는 박물관.",
      en: "See Jeju's volcanic geology and the life of haenyeo divers and thatched villages in one place.",
      zh: "一次了解济州火山地貌与海女、草屋生活的博物馆。",
      ja: "済州の火山地形と海女・草葺き家の暮らしを一度に見られる博物館。",
    },
  },
  {
    id: "sarabong", area: "jeju-oldtown", cat: "hiking", tier: 2, lat: 33.517595, lon: 126.546139, also: ["view"],
    name: { ko: "사라봉", en: "Sarabong Peak", zh: "纱罗峰", ja: "紗羅峰" },
    desc: {
      ko: "제주항과 시내를 내려다보는 낮은 오름. '사봉낙조'로 불리는 노을 명소.",
      en: "A low volcanic cone above Jeju Port, famed for its sunset view.",
      zh: "俯瞰济州港与市区的低矮火山丘，以晚霞闻名。",
      ja: "済州港と市街を見下ろす低いオルム。夕焼けの名所。",
    },
  },
  // ── 이호테우·도두봉
  {
    id: "iho-horse-lighthouse", area: "iho", cat: "view", tier: 1, lat: 33.501884, lon: 126.452066,
    name: { ko: "이호테우 말등대", en: "Iho Tewoo Horse Lighthouses", zh: "梨湖海边木马灯塔", ja: "梨湖テウの馬の灯台" },
    desc: {
      ko: "방파제 끝에 선 빨간 말·흰 말 모양 등대. 제주 조랑말을 본떴어요.",
      en: "A red and a white horse-shaped lighthouse at the breakwater tips, inspired by Jeju ponies.",
      zh: "防波堤尽头的红白两座马形灯塔，以济州小马为原型。",
      ja: "防波堤の先に立つ赤と白の馬の形の灯台。済州ポニーがモチーフ。",
    },
  },
  {
    id: "iho-beach", area: "iho", cat: "nature", tier: 2, lat: 33.497387, lon: 126.453145,
    name: { ko: "이호테우해변", en: "Iho Tewoo Beach", zh: "梨湖海边", ja: "梨湖テウ海辺" },
    desc: {
      ko: "시내에서 가장 가까운 검은 모래 해변. 해 질 녘 말등대 실루엣이 예뻐요.",
      en: "The closest beach to the city, with grey-black sand and horse-lighthouse silhouettes at sunset.",
      zh: "离市区最近的海滩，黄昏时木马灯塔剪影很美。",
      ja: "市街から一番近い黒っぽい砂浜。夕暮れの灯台のシルエットが美しい。",
    },
  },
  {
    id: "dodubong", area: "iho", cat: "view", tier: 2, lat: 33.5082, lon: 126.4688, also: ["hiking"],
    name: { ko: "도두봉", en: "Dodubong Peak", zh: "道头峰", ja: "道頭峰" },
    desc: {
      ko: "공항 옆 작은 오름. 꼭대기에서 비행기 이착륙과 바다가 한눈에 보여요.",
      en: "A small cone by the airport — watch planes land over the sea from the top.",
      zh: "机场旁的小火山丘，山顶可看飞机起降与大海。",
      ja: "空港脇の小さなオルム。頂上から飛行機の離着陸と海が見える。",
    },
  },
  // ── 애월 한담·곽지
  {
    id: "handam-trail", area: "aewol", cat: "view", tier: 1, lat: 33.459198, lon: 126.310598,
    name: { ko: "한담해안산책로", en: "Handam Coastal Walk", zh: "汉潭海岸步道", ja: "漢潭海岸散策路" },
    desc: {
      ko: "애월 바닷가 검은 바위 사이로 이어진 1.2km 산책길. 옥빛 바다와 카페 거리.",
      en: "A 1.2 km path between black rocks and turquoise water, lined with seaside cafés.",
      zh: "在涯月黑色礁石间延伸1.2公里的步道，碧绿海水与咖啡街。",
      ja: "涯月の黒い岩の間を続く1.2kmの遊歩道。エメラルドの海とカフェ通り。",
    },
  },
  {
    id: "gwakji-beach", area: "aewol", cat: "nature", tier: 2, lat: 33.448506, lon: 126.303094,
    name: { ko: "곽지해수욕장", en: "Gwakji Beach", zh: "郭支海水浴场", ja: "郭支海水浴場" },
    desc: {
      ko: "흰 모래와 얕은 물, 바닷가 용천수 노천탕 '과물'이 있는 해변.",
      en: "White sand and shallow water, with an open-air spring bath fed by fresh groundwater.",
      zh: "白沙浅水，海边还有涌泉露天浴池“果水”。",
      ja: "白い砂と遠浅の海。海辺に湧水の露天風呂がある。",
    },
  },
  // ── 협재·한림공원
  {
    id: "hyeopjae-beach", area: "hyeopjae", cat: "nature", tier: 1, lat: 33.394, lon: 126.2396,
    name: { ko: "협재해수욕장", en: "Hyeopjae Beach", zh: "挟才海水浴场", ja: "挟才海水浴場" },
    desc: {
      ko: "눈앞에 비양도가 떠 있는 에메랄드빛 해변. 제주에서 가장 사랑받는 바다 중 하나.",
      en: "An emerald-water beach facing Biyangdo island — one of Jeju's best-loved shores.",
      zh: "正对飞扬岛的翡翠色海滩，是济州最受欢迎的海边之一。",
      ja: "飛揚島を望むエメラルドの海。済州で最も愛される海辺のひとつ。",
    },
  },
  {
    id: "geumneung-beach", area: "hyeopjae", cat: "nature", tier: 2, lat: 33.390314, lon: 126.236024,
    name: { ko: "금능해수욕장", en: "Geumneung Beach", zh: "金陵海水浴场", ja: "金陵海水浴場" },
    desc: {
      ko: "협재 옆 조용한 해변. 썰물이면 모래톱을 따라 멀리 걸어 나가요.",
      en: "A quieter neighbour of Hyeopjae — at low tide you can walk far out on the sandbars.",
      zh: "挟才旁的安静海滩，退潮时可沿沙洲走得很远。",
      ja: "挟才の隣の静かな浜。干潮時は砂州を遠くまで歩ける。",
    },
  },
  {
    id: "hallim-park", area: "hyeopjae", cat: "nature", tier: 2, lat: 33.388635, lon: 126.241545,
    name: { ko: "한림공원", en: "Hallim Park", zh: "翰林公园", ja: "翰林公園" },
    desc: {
      ko: "야자수길·용암동굴(협재굴·쌍용굴)·분재원이 있는 큰 식물원.",
      en: "A large garden with palm avenues, lava caves and a bonsai garden.",
      zh: "有椰子树大道、熔岩洞与盆景园的大型植物园。",
      ja: "ヤシ並木・溶岩洞窟・盆栽園がある大きな植物園。",
    },
  },
  // ── 신창 풍차해안
  {
    id: "sinchang-windmills", area: "sinchang", cat: "view", tier: 1, lat: 33.343417, lon: 126.173894, also: ["outdoor"],
    name: { ko: "신창 풍차해안·싱계물공원", en: "Sinchang Windmill Coast", zh: "新昌风车海岸", ja: "新昌風車海岸" },
    desc: {
      ko: "바다 위 풍력발전기 사이로 걷는 나무 다리길. 노을 드라이브 명소.",
      en: "A boardwalk over the sea among wind turbines — a classic sunset drive.",
      zh: "在海上风力发电机之间行走的木栈道，看晚霞兜风的名所。",
      ja: "海上の風車の間を歩く木の遊歩道。夕焼けドライブの名所。",
    },
  },
  // ── 차귀도·수월봉
  {
    id: "chagwido", area: "suwolbong", cat: "nature", tier: 2, lat: 33.3116, lon: 126.1485,
    name: { ko: "차귀도", en: "Chagwido Island", zh: "遮归岛", ja: "遮帰島" },
    desc: {
      ko: "제주 서쪽 끝 무인도. 자구내포구에서 배로 들어가 절벽 둘레길을 걸어요.",
      en: "An uninhabited island off Jeju's western tip, reached by boat from Jagunae port.",
      zh: "济州最西端的无人岛，从遮归内浦口乘船上岛，沿悬崖步道漫步。",
      ja: "済州西端の無人島。チャグネ浦口から船で渡り崖の周遊路を歩く。",
    },
  },
  {
    id: "suwolbong", area: "suwolbong", cat: "nature", tier: 1, lat: 33.294759, lon: 126.16341, also: ["view"],
    name: { ko: "수월봉", en: "Suwolbong", zh: "水月峰", ja: "水月峰" },
    desc: {
      ko: "화산재가 겹겹이 쌓인 해안 절벽(엉알길)과 노을이 멋진 지질 명소.",
      en: "A geopark cliff where layers of volcanic ash are exposed — and a superb sunset spot.",
      zh: "火山灰层层堆积的海岸悬崖地质名所，晚霞绝美。",
      ja: "火山灰が幾重にも重なる海岸の崖が見られるジオパーク。夕日も絶景。",
    },
  },
  // ── 저지예술인마을·환상숲
  {
    id: "jeju-moca", area: "jeoji", cat: "culture", tier: 2, lat: 33.339844, lon: 126.26566,
    name: { ko: "제주현대미술관·저지예술인마을", en: "Jeju Museum of Contemporary Art", zh: "济州现代美术馆", ja: "済州現代美術館" },
    desc: {
      ko: "숲속 예술인 마을 안 미술관. 마을 길을 따라 작가 집과 갤러리가 이어져요.",
      en: "A museum in a forest artists' village, with studios and galleries along the lanes.",
      zh: "森林艺术家村里的美术馆，沿村路有艺术家工作室与画廊。",
      ja: "森の芸術家村にある美術館。村の道沿いに作家の家やギャラリーが続く。",
    },
  },
  {
    id: "hwansang-forest", area: "jeoji", cat: "nature", tier: 2, lat: 33.322402, lon: 126.26292,
    name: { ko: "환상숲곶자왈공원", en: "Hwansang Forest Gotjawal", zh: "幻想林树海公园", ja: "幻想の森コッチャワル公園" },
    desc: {
      ko: "용암 위에 자란 제주 숲 '곶자왈'을 해설과 함께 걷는 작은 숲.",
      en: "Walk a 'gotjawal' — Jeju's unique forest growing on lava rubble — with a local guide.",
      zh: "与讲解员一起漫步长在熔岩上的济州独特森林“树海”。",
      ja: "溶岩の上に育つ済州独特の森コッチャワルを解説付きで歩く。",
    },
  },
  {
    id: "spirited-garden", area: "jeoji", cat: "nature", tier: 2, lat: 33.325885, lon: 126.255282,
    name: { ko: "생각하는정원", en: "Spirited Garden", zh: "思考庭园", ja: "思索の庭" },
    desc: {
      ko: "한 농부가 수십 년 가꾼 분재 정원. 세계 정상들도 다녀간 곳.",
      en: "A bonsai garden one farmer built over decades, visited by world leaders.",
      zh: "一位农民数十年打造的盆景园，多国领导人曾到访。",
      ja: "一人の農夫が数十年かけて造った盆栽庭園。各国首脳も訪れた。",
    },
  },
  // ── 오설록 티뮤지엄
  {
    id: "osulloc", area: "osulloc", cat: "culture", tier: 1, lat: 33.306082, lon: 126.289392, also: ["cafe"],
    name: { ko: "오설록 티뮤지엄", en: "O'sulloc Tea Museum", zh: "雪绿茶博物馆", ja: "オソルロク茶博物館" },
    desc: {
      ko: "넓은 녹차밭 옆 찻잔 모양 차 박물관. 녹차 아이스크림과 롤케이크가 인기.",
      en: "A teacup-shaped museum beside vast green-tea fields — try the green-tea ice cream.",
      zh: "广阔茶园旁茶杯造型的茶博物馆，绿茶冰淇淋很受欢迎。",
      ja: "広い茶畑のそばの湯呑み形の茶博物館。抹茶アイスが人気。",
    },
  },
  {
    id: "aerospace-museum", area: "osulloc", cat: "culture", tier: 2, lat: 33.30435, lon: 126.299794, also: ["fun"],
    name: { ko: "제주항공우주박물관", en: "Jeju Aerospace Museum", zh: "济州航空宇宙博物馆", ja: "済州航空宇宙博物館" },
    desc: {
      ko: "실물 비행기와 우주 체험관이 있는 큰 박물관. 아이와 가기 좋아요.",
      en: "Real aircraft and space simulators in a large museum — great with kids.",
      zh: "有实物飞机与太空体验馆的大型博物馆，适合亲子。",
      ja: "実物の飛行機と宇宙体験館がある大きな博物館。子連れに良い。",
    },
  },
  // ── 방주교회·본태박물관
  {
    id: "bangju-church", area: "bangju", cat: "culture", tier: 1, lat: 33.305697, lon: 126.387237,
    name: { ko: "방주교회", en: "Bangju Church", zh: "方舟教会", ja: "方舟教会" },
    desc: {
      ko: "물 위에 뜬 노아의 방주를 본뜬 교회. 건축가 이타미 준의 작품으로 지붕이 하늘빛을 비춰요.",
      en: "A church shaped like Noah's ark floating on water, by architect Itami Jun — its metal roof mirrors the sky.",
      zh: "仿佛浮在水上的诺亚方舟造型教会，建筑师伊丹润作品，屋顶倒映天空。",
      ja: "水に浮かぶノアの方舟を模した教会。建築家伊丹潤の作品で屋根に空が映る。",
    },
  },
  {
    id: "bonte-museum", area: "bangju", cat: "culture", tier: 2, lat: 33.30401, lon: 126.392545,
    name: { ko: "본태박물관", en: "Bonte Museum", zh: "本态博物馆", ja: "本態博物館" },
    desc: {
      ko: "안도 다다오가 설계한 노출 콘크리트 박물관. 전통 공예와 현대 미술.",
      en: "A concrete museum by Tadao Ando showing Korean crafts and contemporary art.",
      zh: "安藤忠雄设计的清水混凝土博物馆，展示传统工艺与现代艺术。",
      ja: "安藤忠雄設計のコンクリート打ち放しの博物館。伝統工芸と現代美術。",
    },
  },
  {
    id: "camellia-hill", area: "bangju", cat: "nature", tier: 2, lat: 33.289868, lon: 126.368255,
    name: { ko: "카멜리아힐", en: "Camellia Hill", zh: "山茶花之丘", ja: "カメリアヒル" },
    desc: {
      ko: "겨울에 동백꽃이 피는 큰 정원. 12~2월이 가장 아름다워요.",
      en: "A huge camellia garden at its best from December to February.",
      zh: "冬季山茶花盛开的大型庭园，12月至2月最美。",
      ja: "冬に椿が咲く大きな庭園。12〜2月が見ごろ。",
    },
  },
  // ── 산방산·용머리해안
  {
    id: "sanbanggulsa", area: "sanbang", cat: "culture", tier: 1, lat: 33.237226, lon: 126.313336, also: ["hiking"],
    name: { ko: "산방산·산방굴사", en: "Sanbangsan & Sanbanggulsa", zh: "山房山·山房窟寺", ja: "山房山・山房窟寺" },
    desc: {
      ko: "종 모양 거대한 용암 돔(395m) 중턱 동굴 절. 바다와 용머리해안이 내려다보여요.",
      en: "A cave temple halfway up the 395 m bell-shaped lava dome, overlooking the sea.",
      zh: "钟形巨大熔岩穹丘（395米）半山腰的洞窟寺，可俯瞰大海与龙头海岸。",
      ja: "釣鐘形の巨大な溶岩ドーム(395m)中腹の洞窟寺。海と龍頭海岸を見下ろす。",
    },
  },
  {
    id: "yongmeori", area: "sanbang", cat: "nature", tier: 1, lat: 33.2317, lon: 126.3151,
    name: { ko: "용머리해안·하멜상선", en: "Yongmeori Coast & Hamel Ship", zh: "龙头海岸·哈梅尔商船", ja: "龍頭海岸・ハメル商船" },
    desc: {
      ko: "수천만 년 쌓인 사암층 절벽 아래를 걷는 해안. 입구에 하멜이 탔던 배를 재현한 전시관.",
      en: "Walk beneath cliffs of layered sandstone; a replica of Hamel's 17th-century ship stands at the entrance.",
      zh: "在层层沙岩悬崖下行走的海岸，入口处有重现哈梅尔所乘船只的展馆。",
      ja: "積み重なった砂岩層の崖下を歩く海岸。入口にハメルの船の復元展示館。",
    },
  },
  {
    id: "sagye-beach", area: "sanbang", cat: "nature", tier: 2, lat: 33.2285, lon: 126.3088,
    name: { ko: "사계해변", en: "Sagye Beach", zh: "沙溪海边", ja: "沙渓海辺" },
    desc: {
      ko: "발자국 화석이 남은 바위와 형제섬이 보이는 해변. 산방산을 등지고 사진 찍기 좋아요.",
      en: "A beach with fossil footprints in the rocks and views of Hyeongje Islets, backed by Sanbangsan.",
      zh: "岩石上留有足迹化石、可望兄弟岛的海滩，背靠山房山拍照很美。",
      ja: "足跡化石の残る岩と兄弟島が見える浜。山房山を背に写真を。",
    },
  },
  // ── 송악산·알뜨르
  {
    id: "songaksan", area: "songaksan", cat: "hiking", tier: 1, lat: 33.1989, lon: 126.2903, also: ["view"],
    name: { ko: "송악산 둘레길", en: "Songaksan Trail", zh: "松岳山环山步道", ja: "松岳山の周遊路" },
    desc: {
      ko: "바다 절벽 위를 걷는 둘레길. 마라도·가파도·형제섬과 산방산이 한눈에.",
      en: "A cliff-top loop with views of Marado, Gapado, Hyeongje Islets and Sanbangsan.",
      zh: "在海边悬崖上行走的环山步道，马罗岛、加波岛、兄弟岛与山房山尽收眼底。",
      ja: "海の崖の上を歩く周遊路。馬羅島・加波島・兄弟島・山房山を一望。",
    },
  },
  {
    id: "alddreu", area: "songaksan", cat: "culture", tier: 2, lat: 33.2091, lon: 126.2785,
    name: { ko: "알뜨르비행장", en: "Alddreu Airfield", zh: "阿尔德鲁机场遗址", ja: "アルトゥル飛行場跡" },
    desc: {
      ko: "일제강점기 비행기 격납고가 밭 사이에 남은 역사 유적.",
      en: "Concrete hangars from the Japanese occupation era, still standing among farm fields.",
      zh: "日据时期的飞机机库残存于田野间的历史遗址。",
      ja: "日本統治時代の格納庫が畑の中に残る歴史遺跡。",
    },
  },
  // ── 중문·주상절리
  {
    id: "jusangjeolli", area: "jungmun", cat: "nature", tier: 1, lat: 33.2371, lon: 126.4274, also: ["view"],
    name: { ko: "대포 주상절리대", en: "Daepo Columnar Joints", zh: "大浦柱状节理带", ja: "大浦柱状節理" },
    desc: {
      ko: "용암이 식으며 생긴 육각 돌기둥 절벽에 파도가 부서지는 곳.",
      en: "Hexagonal basalt columns formed by cooling lava, with waves crashing against them.",
      zh: "熔岩冷却形成的六角形石柱悬崖，海浪拍打其间。",
      ja: "溶岩が冷えてできた六角柱の崖に波が砕ける。",
    },
  },
  {
    id: "cheonjeyeon-falls", area: "jungmun", cat: "nature", tier: 1, lat: 33.252626, lon: 126.418418,
    name: { ko: "천제연폭포·선임교", en: "Cheonjeyeon Falls & Seonimgyo", zh: "天帝渊瀑布·仙临桥", ja: "天帝淵瀑布・仙臨橋" },
    desc: {
      ko: "3단으로 떨어지는 폭포와 계곡 위 칠선녀 아치교.",
      en: "A three-tier waterfall and the 'Seven Nymphs' arch bridge over the gorge.",
      zh: "三段落下的瀑布与峡谷上的七仙女拱桥。",
      ja: "三段に落ちる滝と渓谷に架かる七仙女のアーチ橋。",
    },
  },
  {
    id: "yeomiji", area: "jungmun", cat: "nature", tier: 2, lat: 33.25205, lon: 126.41457,
    name: { ko: "여미지식물원", en: "Yeomiji Botanical Garden", zh: "如美地植物园", ja: "如美地植物園" },
    desc: {
      ko: "큰 유리 온실에 열대 식물이 가득한 식물원.",
      en: "A botanical garden with a huge glass conservatory of tropical plants.",
      zh: "大型玻璃温室里满是热带植物的植物园。",
      ja: "大きなガラス温室に熱帯植物があふれる植物園。",
    },
  },
  {
    id: "saekdal-beach", area: "jungmun", cat: "nature", tier: 2, lat: 33.244169, lon: 126.405574, also: ["outdoor"],
    name: { ko: "중문색달해수욕장", en: "Jungmun Saekdal Beach", zh: "中文穑达海水浴场", ja: "中文穡達海水浴場" },
    desc: {
      ko: "파도가 높아 서핑을 즐기는 모래 해변.",
      en: "A sandy beach with strong waves, popular for surfing.",
      zh: "浪大、适合冲浪的沙滩。",
      ja: "波が高くサーフィンに人気の砂浜。",
    },
  },
  // ── 한라산 백록담
  {
    id: "baengnokdam", area: "hallasan", cat: "hiking", tier: 1, lat: 33.3623, lon: 126.5334, also: ["nature"],
    name: { ko: "한라산 백록담", en: "Hallasan Baengnokdam", zh: "汉拿山白鹿潭", ja: "漢拏山 白鹿潭" },
    desc: {
      ko: "남한에서 가장 높은 산(1,947m) 꼭대기 분화구 호수. 성판악·관음사 길로만 오르고 예약이 필요해요.",
      en: "The crater lake atop South Korea's highest peak (1,947 m). Only the Seongpanak and Gwaneumsa trails reach it, and a reservation is needed.",
      zh: "韩国最高峰（1947米）山顶的火山口湖，只能经城板岳或观音寺路线登顶，需预约。",
      ja: "韓国最高峰(1,947m)山頂の火口湖。城板岳・観音寺コースのみで要予約。",
    },
  },
  {
    id: "witse-oreum", area: "hallasan", cat: "hiking", tier: 2, lat: 33.3608, lon: 126.5207,
    name: { ko: "윗세오름", en: "Witse Oreum", zh: "威势岳", ja: "ウィッセオルム" },
    desc: {
      ko: "영실·어리목에서 오르는 한라산 고원. 겨울 눈꽃이 장관이에요.",
      en: "A high plateau on Hallasan reached from Yeongsil or Eorimok — spectacular in winter snow.",
      zh: "从灵室或御里牧登上的汉拿山高原，冬季雪景壮观。",
      ja: "霊室・御里牧から登る漢拏山の高原。冬の樹氷が見事。",
    },
  },
  // ── 서귀포 원도심·천지연
  {
    id: "cheonjiyeon-falls", area: "seogwipo", cat: "nature", tier: 1, lat: 33.244717, lon: 126.559551,
    name: { ko: "천지연폭포", en: "Cheonjiyeon Falls", zh: "天地渊瀑布", ja: "天地淵瀑布" },
    desc: {
      ko: "난대림 골짜기 끝 22m 폭포. 밤 10시까지 조명을 켜 밤 산책도 좋아요.",
      en: "A 22 m waterfall at the end of a subtropical gorge, lit until 10 pm for night walks.",
      zh: "亚热带林峡谷尽头的22米瀑布，开灯至晚上10点，适合夜游。",
      ja: "亜熱帯林の谷の奥の22mの滝。夜10時までライトアップされ夜散歩にも。",
    },
  },
  {
    id: "saeyeongyo", area: "seogwipo", cat: "view", tier: 1, lat: 33.239201, lon: 126.558424,
    name: { ko: "새연교·새섬", en: "Saeyeongyo Bridge & Saeseom", zh: "新缘桥·鸟岛", ja: "セヨン橋・セ島" },
    desc: {
      ko: "서귀포항과 새섬을 잇는 돛 모양 다리. 밤 조명이 아름다워요.",
      en: "A sail-shaped footbridge to Saeseom island, beautifully lit at night.",
      zh: "连接西归浦港与鸟岛的帆形人行桥，夜景很美。",
      ja: "西帰浦港とセ島を結ぶ帆の形の橋。夜のライトアップが美しい。",
    },
  },
  {
    id: "jeongbang-falls", area: "seogwipo", cat: "nature", tier: 1, lat: 33.244748, lon: 126.57305,
    name: { ko: "정방폭포", en: "Jeongbang Falls", zh: "正房瀑布", ja: "正房瀑布" },
    desc: {
      ko: "바다로 곧장 떨어지는 23m 폭포. 아시아에서 드문 해안 폭포예요.",
      en: "A 23 m waterfall that plunges straight into the sea — a rare coastal waterfall.",
      zh: "直接落入大海的23米瀑布，亚洲罕见的海岸瀑布。",
      ja: "海へ直接落ちる23mの滝。アジアでも珍しい海岸の滝。",
    },
  },
  {
    id: "oedolgae", area: "seogwipo", cat: "view", tier: 2, lat: 33.240262, lon: 126.546216, also: ["hiking"],
    name: { ko: "외돌개", en: "Oedolgae Rock", zh: "外石", ja: "ウェドルゲ" },
    desc: {
      ko: "바다에 홀로 선 20m 바위기둥. 올레 7코스 시작점.",
      en: "A lone 20 m sea stack at the start of Olle Trail 7.",
      zh: "海中独立的20米石柱，偶来7号路线起点。",
      ja: "海に一本立つ20mの岩柱。オルレ7コースの起点。",
    },
  },
  {
    id: "lee-jungseop-street", area: "seogwipo", cat: "culture", tier: 2, lat: 33.245491, lon: 126.564459,
    name: { ko: "이중섭거리·미술관", en: "Lee Jung-seop Street", zh: "李仲燮街·美术馆", ja: "李仲燮通り・美術館" },
    desc: {
      ko: "화가 이중섭이 살던 초가와 미술관이 있는 예술 거리.",
      en: "An art street with the thatched room where painter Lee Jung-seop lived and his museum.",
      zh: "有画家李仲燮故居草屋与美术馆的艺术街。",
      ja: "画家・李仲燮が暮らした草葺き家と美術館がある芸術通り。",
    },
  },
  {
    id: "olle-market", area: "seogwipo", cat: "food", tier: 1, lat: 33.25015, lon: 126.563232, also: ["shop"],
    name: { ko: "서귀포매일올레시장", en: "Seogwipo Maeil Olle Market", zh: "西归浦每日偶来市场", ja: "西帰浦毎日オルレ市場" },
    desc: {
      ko: "서귀포 대표 시장. 흑돼지 꼬치·한라봉·회 포장이 인기.",
      en: "Seogwipo's main market — black-pork skewers, hallabong oranges and sashimi to go.",
      zh: "西归浦代表市场，黑猪肉串、汉拿峰橘子、生鱼片外带很受欢迎。",
      ja: "西帰浦の代表的な市場。黒豚串・漢拏峰みかん・刺身の持ち帰りが人気。",
    },
  },
  // ── 쇠소깍·보목
  {
    id: "soesokkak", area: "soesokkak", cat: "nature", tier: 1, lat: 33.253, lon: 126.6227, also: ["outdoor"],
    name: { ko: "쇠소깍", en: "Soesokkak Gorge", zh: "牛沼口", ja: "ソェソッカク" },
    desc: {
      ko: "민물과 바닷물이 만나는 옥빛 계곡. 투명 카약과 전통 뗏목 '테우'를 타요.",
      en: "A jade-green gorge where fresh and sea water meet — ride clear kayaks or a traditional 'tewoo' raft.",
      zh: "淡水与海水交汇的碧绿峡谷，可乘透明皮划艇或传统木筏。",
      ja: "淡水と海水が出会う翡翠色の渓谷。透明カヤックや伝統の筏テウに乗れる。",
    },
  },
  // ── 위미·남원 큰엉
  {
    id: "wimi-camellia", area: "namwon", cat: "nature", tier: 2, lat: 33.272875, lon: 126.674999,
    name: { ko: "위미 동백나무군락", en: "Wimi Camellia Grove", zh: "为美山茶树群落", ja: "為美の椿群落" },
    desc: {
      ko: "한 할머니가 심은 동백 숲. 12~2월 붉은 꽃길.",
      en: "A camellia grove planted by one grandmother, red with blossoms Dec–Feb.",
      zh: "一位奶奶种下的山茶林，12至2月红花满径。",
      ja: "一人のおばあさんが植えた椿の森。12〜2月は赤い花の道。",
    },
  },
  {
    id: "keuneong", area: "namwon", cat: "view", tier: 2, lat: 33.27335, lon: 126.703712, also: ["hiking"],
    name: { ko: "남원 큰엉해안", en: "Namwon Keuneong Coast", zh: "南元大岩洞海岸", ja: "南元クノン海岸" },
    desc: {
      ko: "바다 절벽 위 산책길. 나무 터널 사이로 한반도 모양 하늘이 보여요.",
      en: "A cliff-top walk where a gap in the trees frames the sky in the shape of the Korean peninsula.",
      zh: "海边悬崖上的步道，树林隧道中可见朝鲜半岛形状的天空。",
      ja: "海の崖の上の散策路。木のトンネルの間に朝鮮半島の形の空が見える。",
    },
  },
  // ── 표선·제주민속촌
  {
    id: "jeju-folk-village", area: "pyoseon", cat: "culture", tier: 2, lat: 33.321287, lon: 126.843088,
    name: { ko: "제주민속촌", en: "Jeju Folk Village", zh: "济州民俗村", ja: "済州民俗村" },
    desc: {
      ko: "옛 제주 초가·관아·해녀 마을을 옮겨 놓은 야외 박물관.",
      en: "An open-air museum of relocated thatched houses, offices and a haenyeo fishing village.",
      zh: "搬来旧时济州草屋、官衙与海女村的露天博物馆。",
      ja: "昔の済州の草葺き家や役所、海女村を移築した野外博物館。",
    },
  },
  {
    id: "pyoseon-beach", area: "pyoseon", cat: "nature", tier: 2, lat: 33.325634, lon: 126.842411,
    name: { ko: "표선해수욕장", en: "Pyoseon Beach", zh: "表善海水浴场", ja: "表善海水浴場" },
    desc: {
      ko: "썰물이면 둥근 호수처럼 넓은 백사장이 드러나는 해변.",
      en: "At low tide a vast round white-sand flat appears like a lagoon.",
      zh: "退潮时露出如圆湖般宽阔白沙滩的海水浴场。",
      ja: "干潮時に丸い湖のような広い白砂が現れる浜。",
    },
  },
  // ── 성읍민속마을
  {
    id: "seongeup-village", area: "seongeup", cat: "culture", tier: 1, lat: 33.394343, lon: 126.801584,
    name: { ko: "성읍민속마을", en: "Seongeup Folk Village", zh: "城邑民俗村", ja: "城邑民俗村" },
    desc: {
      ko: "돌담 골목과 초가가 그대로 남은 조선 시대 정의현 마을. 지금도 사람이 살아요.",
      en: "A lived-in Joseon-era county town of thatched houses and basalt-walled lanes.",
      zh: "石墙小巷与草屋原样保存的朝鲜时代旌义县村落，至今仍有人居住。",
      ja: "石垣の路地と草葺き家が残る朝鮮時代の旌義県の村。今も人が暮らす。",
    },
  },
  // ── 섭지코지
  {
    id: "seopjikoji", area: "seopjikoji", cat: "nature", tier: 1, lat: 33.423633, lon: 126.929731, also: ["view"],
    name: { ko: "섭지코지", en: "Seopjikoji", zh: "涉地可支", ja: "ソプチコジ" },
    desc: {
      ko: "붉은 오름 위 하얀 등대와 바다의 선돌바위가 있는 초원 곶.",
      en: "A grassy headland with a white lighthouse on a red cinder hill and a standing sea rock.",
      zh: "红色火山丘上有白色灯塔、海中有立石的草原海岬。",
      ja: "赤いオルムの上に白い灯台、海に立石がある草原の岬。",
    },
  },
  {
    id: "aqua-planet", area: "seopjikoji", cat: "fun", tier: 2, lat: 33.432802, lon: 126.927844,
    name: { ko: "아쿠아플라넷 제주", en: "Aqua Planet Jeju", zh: "济州水族馆", ja: "アクアプラネット済州" },
    desc: {
      ko: "대형 수조와 해녀 공연이 있는 큰 아쿠아리움. 비 오는 날 좋아요.",
      en: "A big aquarium with a giant tank and haenyeo shows — good on rainy days.",
      zh: "有大型水槽与海女表演的大型水族馆，适合雨天。",
      ja: "巨大水槽と海女ショーがある大きな水族館。雨の日に。",
    },
  },
  // ── 성산일출봉·광치기
  {
    id: "seongsan-ilchulbong", area: "seongsan", cat: "hiking", tier: 1, lat: 33.45808, lon: 126.9415, also: ["view", "nature"],
    name: { ko: "성산일출봉", en: "Seongsan Ilchulbong", zh: "城山日出峰", ja: "城山日出峰" },
    desc: {
      ko: "바다에서 솟은 응회구(182m). 유네스코 세계자연유산, 정상 분화구에서 해돋이를 봐요.",
      en: "A 182 m tuff cone rising from the sea — UNESCO World Natural Heritage and Jeju's sunrise spot.",
      zh: "从海中升起的182米凝灰岩丘，联合国教科文组织世界自然遗产，在山顶火山口看日出。",
      ja: "海からそびえる182mの凝灰岩丘。ユネスコ世界自然遺産で、山頂火口から日の出を。",
    },
  },
  {
    id: "gwangchigi", area: "seongsan", cat: "nature", tier: 2, lat: 33.45151, lon: 126.924636,
    name: { ko: "광치기해변", en: "Gwangchigi Beach", zh: "广峙其海边", ja: "クァンチギ海辺" },
    desc: {
      ko: "썰물에 초록 이끼 덮인 용암 바위가 드러나고 일출봉이 비치는 해변.",
      en: "At low tide moss-green lava rocks appear, with Ilchulbong reflected behind.",
      zh: "退潮时露出长满青苔的熔岩，映着日出峰的海滩。",
      ja: "干潮に緑の苔むした溶岩が現れ、日出峰が映る浜。",
    },
  },
  // ── 우도
  {
    id: "udobong", area: "udo", cat: "hiking", tier: 1, lat: 33.491532, lon: 126.965127, also: ["view"],
    name: { ko: "우도봉·우도 등대", en: "Udobong & Udo Lighthouse", zh: "牛岛峰·牛岛灯塔", ja: "牛島峰・牛島灯台" },
    desc: {
      ko: "소가 누운 모양의 섬 우도에서 가장 높은 언덕. 등대공원과 검멀레 절벽.",
      en: "The highest hill on cow-shaped Udo, with a lighthouse park and the black-sand Geommeolle cliffs.",
      zh: "形似卧牛的牛岛最高的山丘，有灯塔公园与黑沙悬崖。",
      ja: "牛が伏せた形の牛島で一番高い丘。灯台公園と黒砂の崖。",
    },
  },
  {
    id: "seobin-baeksa", area: "udo", cat: "nature", tier: 1, lat: 33.50265, lon: 126.943738,
    name: { ko: "서빈백사(홍조단괴 해변)", en: "Seobin Baeksa Beach", zh: "西滨白沙", ja: "西浜白沙" },
    desc: {
      ko: "하얀 홍조단괴 알갱이 해변. 물빛이 열대 바다처럼 맑아요.",
      en: "A beach of white rhodolith grains with tropical-clear water.",
      zh: "由白色红藻团块颗粒构成的海滩，海水如热带般清澈。",
      ja: "白い紅藻団塊の粒の浜。熱帯の海のように澄んだ水。",
    },
  },
  {
    id: "hagosudong", area: "udo", cat: "nature", tier: 2, lat: 33.514243, lon: 126.957442,
    name: { ko: "하고수동해변", en: "Hagosudong Beach", zh: "下高水洞海边", ja: "下高水洞海辺" },
    desc: {
      ko: "우도 북쪽 얕고 잔잔한 옥빛 해변. 땅콩 아이스크림 가게가 모여 있어요.",
      en: "A calm, shallow turquoise beach on Udo's north side, with peanut ice-cream stands.",
      zh: "牛岛北边浅而平静的碧绿海滩，花生冰淇淋店聚集。",
      ja: "牛島北側の浅く穏やかなエメラルドの浜。ピーナッツアイスの店が集まる。",
    },
  },
  // ── 세화·평대
  {
    id: "sehwa-beach", area: "sehwa", cat: "nature", tier: 2, lat: 33.525289, lon: 126.861237,
    name: { ko: "세화해변", en: "Sehwa Beach", zh: "细花海边", ja: "細花海辺" },
    desc: {
      ko: "하얀 모래와 옥빛 바다, 해안도로 카페가 이어지는 동쪽 해변.",
      en: "A white-sand, turquoise beach on the east coast with cafés along the coastal road.",
      zh: "白沙与碧海、海岸公路咖啡馆林立的东部海滩。",
      ja: "白い砂とエメラルドの海、海岸道路のカフェが続く東の浜。",
    },
  },
  {
    id: "sehwa-market", area: "sehwa", cat: "food", tier: 2, lat: 33.526146, lon: 126.857326, also: ["shop"],
    name: { ko: "세화민속오일시장", en: "Sehwa Five-day Market", zh: "细花民俗五日市场", ja: "細花民俗五日市" },
    desc: {
      ko: "5·10으로 끝나는 날 열리는 바닷가 오일장.",
      en: "A seaside market held on days ending in 5 and 0.",
      zh: "逢5、10号开市的海边五日集市。",
      ja: "5と0のつく日に開かれる海辺の市。",
    },
  },
  // ── 월정리·만장굴
  {
    id: "woljeong-beach", area: "woljeong", cat: "nature", tier: 1, lat: 33.555046, lon: 126.79823, also: ["cafe"],
    name: { ko: "월정리해변", en: "Woljeong-ri Beach", zh: "月汀里海边", ja: "月汀里海辺" },
    desc: {
      ko: "하얀 모래와 투명한 바다 앞 카페 거리. 해안 풍차가 함께 보여요.",
      en: "Clear water and white sand fronted by a café strip, with wind turbines along the shore.",
      zh: "白沙清海前的咖啡街，可见海岸风车。",
      ja: "白い砂と透明な海の前にカフェ通り。海岸の風車も見える。",
    },
  },
  {
    id: "manjanggul", area: "woljeong", cat: "nature", tier: 1, lat: 33.528016, lon: 126.770665,
    name: { ko: "만장굴", en: "Manjanggul Lava Tube", zh: "万丈窟", ja: "萬丈窟" },
    desc: {
      ko: "세계에서 손꼽히는 긴 용암동굴. 1km 구간을 걸어 7.6m 용암석주까지. 유네스코 세계자연유산.",
      en: "One of the world's great lava tubes — walk 1 km to the 7.6 m lava column. UNESCO World Heritage.",
      zh: "世界数一数二的长熔岩洞，步行1公里可至7.6米熔岩柱，联合国教科文组织世界遗产。",
      ja: "世界有数の長い溶岩洞窟。1km歩いて7.6mの溶岩石柱へ。ユネスコ世界遺産。",
    },
  },
  // ── 비자림·다랑쉬오름
  {
    id: "bijarim", area: "bijarim", cat: "nature", tier: 1, lat: 33.486222, lon: 126.807476, also: ["hiking"],
    name: { ko: "비자림", en: "Bijarim Forest", zh: "榧子林", ja: "榧子林" },
    desc: {
      ko: "500~800년 된 비자나무 2,800여 그루가 자라는 숲. 붉은 화산송이 길을 걸어요.",
      en: "A forest of some 2,800 nutmeg-yew trees, 500–800 years old, on paths of red volcanic scoria.",
      zh: "生长着约2800棵500至800年树龄榧树的森林，走在红色火山渣小径上。",
      ja: "樹齢500〜800年の榧の木2,800本余りの森。赤い火山礫の道を歩く。",
    },
  },
  {
    id: "darangswi", area: "bijarim", cat: "hiking", tier: 1, lat: 33.475968, lon: 126.822817, also: ["view"],
    name: { ko: "다랑쉬오름", en: "Darangswi Oreum", zh: "月朗峰", ja: "タランシオルム" },
    desc: {
      ko: "깊은 원형 분화구를 가진 '오름의 여왕'. 정상에서 성산일출봉과 동쪽 오름 군락이 보여요.",
      en: "The 'queen of oreum' with a deep round crater; views to Ilchulbong and the eastern cones.",
      zh: "拥有深圆形火山口的“火山丘女王”，山顶可望城山日出峰与东部火山丘群。",
      ja: "深い円形の火口を持つ「オルムの女王」。頂上から日出峰と東のオルム群が見える。",
    },
  },
  {
    id: "yongnuni", area: "bijarim", cat: "hiking", tier: 2, lat: 33.458776, lon: 126.832041,
    name: { ko: "용눈이오름", en: "Yongnuni Oreum", zh: "龙眼岳", ja: "ヨンヌニオルム" },
    desc: {
      ko: "부드러운 곡선의 분화구 셋이 겹친 오름. 사진가 김영갑이 사랑한 곳 (휴식년 여부 확인).",
      en: "Soft curves of three overlapping craters, beloved by photographer Kim Young-gap (check if it is closed for rest).",
      zh: "三个火山口重叠、曲线柔和的火山丘，摄影家金永甲的最爱（请确认是否休养封闭）。",
      ja: "三つの火口が重なる柔らかな曲線のオルム。写真家キム・ヨンガプが愛した（休息年か要確認）。",
    },
  },
  // ── 절물·돌문화공원
  {
    id: "jeolmul", area: "jeolmul", cat: "nature", tier: 2, lat: 33.440047, lon: 126.625202, also: ["hiking"],
    name: { ko: "절물자연휴양림", en: "Jeolmul Natural Forest", zh: "节物自然休养林", ja: "節物自然休養林" },
    desc: {
      ko: "쭉 뻗은 삼나무 숲 산책로와 약수터가 있는 휴양림.",
      en: "A recreation forest of tall cedars with walking trails and a mineral spring.",
      zh: "有挺拔杉树林步道与药泉的自然休养林。",
      ja: "まっすぐな杉林の遊歩道と湧き水がある休養林。",
    },
  },
  {
    id: "stone-park", area: "jeolmul", cat: "culture", tier: 2, lat: 33.446621, lon: 126.663993,
    name: { ko: "제주돌문화공원", en: "Jeju Stone Park", zh: "济州石文化公园", ja: "済州石文化公園" },
    desc: {
      ko: "제주 창조 신화와 돌하르방·돌담·초가를 담은 넓은 공원과 박물관.",
      en: "A vast park and museum on Jeju's creation myth, dolhareubang, stone walls and thatched houses.",
      zh: "展现济州创世神话与石头爷爷、石墙、草屋的广阔公园与博物馆。",
      ja: "済州の創世神話とトルハルバン・石垣・草葺き家を伝える広い公園と博物館。",
    },
  },
  {
    id: "ecoland", area: "jeolmul", cat: "fun", tier: 2, lat: 33.455349, lon: 126.668853,
    name: { ko: "에코랜드 테마파크", en: "EcoLand Theme Park", zh: "生态乐园", ja: "エコランド" },
    desc: {
      ko: "곶자왈 숲속을 기차로 도는 테마파크.",
      en: "A theme park where a little train loops through the gotjawal forest.",
      zh: "乘小火车穿越树海森林的主题乐园。",
      ja: "コッチャワルの森を汽車で巡るテーマパーク。",
    },
  },
  // ── 함덕·서우봉
  {
    id: "hamdeok-beach", area: "hamdeok", cat: "nature", tier: 1, lat: 33.542827, lon: 126.67051,
    name: { ko: "함덕해수욕장·서우봉", en: "Hamdeok Beach & Seoubong", zh: "咸德海水浴场·犀牛峰", ja: "咸徳海水浴場・犀牛峰" },
    desc: {
      ko: "얕고 맑은 에메랄드 바다와 서우봉 산책길. 봄엔 유채꽃이 덮어요.",
      en: "Shallow emerald water beside the Seoubong hill path, yellow with rapeseed in spring.",
      zh: "浅而清澈的翡翠色海水与犀牛峰步道，春天开满油菜花。",
      ja: "浅く澄んだエメラルドの海と犀牛峰の散策路。春は菜の花に覆われる。",
    },
  },
];
