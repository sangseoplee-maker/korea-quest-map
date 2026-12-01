import type { L10n } from "./i18n";

export type Category = "culture" | "nature" | "food" | "fun" | "shop" | "show" | "outdoor";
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
  | "citywall";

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
}

export const CAT_ICON: Record<Category, string> = {
  culture: "🏯",
  nature: "🌳",
  food: "🍜",
  fun: "🎡",
  shop: "🛍️",
  show: "🎭",
  outdoor: "🥾",
};

export const CAT_COLOR: Record<Category, string> = {
  culture: "#e76f51",
  nature: "#2a9d8f",
  food: "#f4a261",
  fun: "#8e7dff",
  shop: "#ef476f",
  show: "#c2255c",
  outdoor: "#5c940d",
};

// 베타용 큐레이션 샘플. 정식 데이터는 TourAPI 동기화로 교체 예정.
export const PLACES: Place[] = [
  // ── 경복궁·북촌·인사동
  {
    id: "gyeongbokgung", area: "gyeongbok", cat: "culture", lat: 37.5788, lon: 126.977, landmark: "palace",
    name: { ko: "경복궁", en: "Gyeongbokgung Palace", zh: "景福宫", ja: "景福宮" },
    desc: {
      ko: "조선의 법궁. 근정전과 수문장 교대식이 볼거리예요. 한복을 입으면 입장이 무료예요.",
      en: "Joseon’s main royal palace. See Geunjeongjeon Hall and the guard ceremony. Free entry in hanbok.",
      zh: "朝鲜王朝正宫。勤政殿与守门将换岗仪式值得一看，穿韩服免费入场。",
      ja: "朝鮮王朝の正宮。勤政殿と守門将交代式が見どころ。韓服なら入場無料。",
    },
  },
  {
    id: "gwanghwamun", area: "gyeongbok", cat: "culture", lat: 37.5759, lon: 126.9768, landmark: "gate",
    name: { ko: "광화문", en: "Gwanghwamun Gate", zh: "光化门", ja: "光化門" },
    desc: {
      ko: "경복궁의 정문. 광화문광장과 세종대왕 동상으로 이어져요.",
      en: "The main gate of Gyeongbokgung, opening onto Gwanghwamun Square.",
      zh: "景福宫正门，连接光化门广场与世宗大王铜像。",
      ja: "景福宮の正門。光化門広場と世宗大王像へ続きます。",
    },
  },
  {
    id: "bukchon", area: "gyeongbok", cat: "culture", lat: 37.5826, lon: 126.983, landmark: "hanok",
    name: { ko: "북촌 한옥마을", en: "Bukchon Hanok Village", zh: "北村韩屋村", ja: "北村韓屋村" },
    desc: {
      ko: "전통 한옥 골목. 주민이 사는 곳이라 조용히 둘러봐 주세요.",
      en: "Lanes of traditional hanok homes. People live here, so please keep quiet.",
      zh: "传统韩屋小巷。这里有居民生活，请保持安静。",
      ja: "伝統的な韓屋の路地。住民が暮らしているので静かに散策を。",
    },
  },
  {
    id: "insadong", area: "gyeongbok", cat: "shop", lat: 37.5741, lon: 126.9856,
    name: { ko: "인사동", en: "Insadong", zh: "仁寺洞", ja: "仁寺洞" },
    desc: {
      ko: "전통 공예품 가게와 찻집, 쌈지길이 있는 거리.",
      en: "Craft shops, traditional tea houses and the Ssamziegil mall.",
      zh: "传统工艺品店、茶馆和人人Ssamziegil。",
      ja: "伝統工芸品の店や茶房、サムジキルが並ぶ通り。",
    },
  },
  {
    id: "changdeokgung", area: "gyeongbok", cat: "culture", lat: 37.5794, lon: 126.991,
    name: { ko: "창덕궁", en: "Changdeokgung Palace", zh: "昌德宫", ja: "昌徳宮" },
    desc: {
      ko: "유네스코 세계유산. 후원(비원)은 예약 투어로 볼 수 있어요.",
      en: "A UNESCO World Heritage palace. The Secret Garden is by guided tour.",
      zh: "联合国教科文组织世界遗产。后苑需参加预约导览。",
      ja: "ユネスコ世界遺産。後苑(秘苑)は予約制ツアーで見学。",
    },
  },
  {
    id: "samcheong", area: "gyeongbok", cat: "food", lat: 37.5835, lon: 126.9812,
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
    id: "myeongdong-street", area: "myeongdong", cat: "shop", lat: 37.5636, lon: 126.9822, landmark: "stalls",
    name: { ko: "명동 거리", en: "Myeongdong Street", zh: "明洞街", ja: "明洞通り" },
    desc: {
      ko: "K-뷰티 쇼핑과 저녁 길거리 음식의 중심.",
      en: "Central for K-beauty shopping and evening street food.",
      zh: "韩妆购物与夜间街头美食的中心。",
      ja: "Kビューティーの買い物と夜の屋台グルメの中心。",
    },
  },
  {
    id: "nseoultower", area: "myeongdong", cat: "nature", lat: 37.5512, lon: 126.9882, landmark: "tower",
    name: { ko: "N서울타워", en: "N Seoul Tower", zh: "N首尔塔", ja: "Nソウルタワー" },
    desc: {
      ko: "남산 꼭대기 전망대. 케이블카나 산책로로 올라가요.",
      en: "Observatory atop Namsan. Go up by cable car or on foot.",
      zh: "南山山顶观景台，可乘缆车或步行上山。",
      ja: "南山山頂の展望台。ケーブルカーか遊歩道で。",
    },
  },
  {
    id: "namdaemun", area: "myeongdong", cat: "food", lat: 37.5592, lon: 126.9776,
    name: { ko: "남대문시장", en: "Namdaemun Market", zh: "南大门市场", ja: "南大門市場" },
    desc: {
      ko: "600년 역사의 전통시장. 갈치조림 골목과 호떡이 유명해요.",
      en: "A 600-year-old market, known for braised cutlassfish and hotteok.",
      zh: "拥有600年历史的传统市场，带鱼炖菜和糖饼有名。",
      ja: "600年の歴史ある市場。太刀魚の煮付けとホットクが名物。",
    },
  },
  {
    id: "cathedral", area: "myeongdong", cat: "culture", lat: 37.5633, lon: 126.9873, landmark: "cathedral",
    name: { ko: "명동성당", en: "Myeongdong Cathedral", zh: "明洞圣堂", ja: "明洞聖堂" },
    desc: {
      ko: "1898년 완공된 한국 최초의 고딕 성당.",
      en: "Korea’s first Gothic cathedral, completed in 1898.",
      zh: "1898年落成的韩国第一座哥特式教堂。",
      ja: "1898年完成、韓国初のゴシック様式の聖堂。",
    },
  },
  {
    id: "namsan-cable", area: "myeongdong", cat: "fun", lat: 37.5578, lon: 126.9824,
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
    id: "hongdae-street", area: "hongdae", cat: "fun", lat: 37.5563, lon: 126.9236, landmark: "stage",
    name: { ko: "홍대 거리", en: "Hongdae Street", zh: "弘大街", ja: "弘大通り" },
    desc: {
      ko: "버스킹과 인디 공연, 클럽이 모인 젊음의 거리.",
      en: "Buskers, indie gigs and clubs—Seoul’s youthful hub.",
      zh: "街头表演、独立音乐和夜店聚集的年轻街区。",
      ja: "バスキングとインディーズ、クラブが集まる若者の街。",
    },
  },
  {
    id: "yeontral", area: "hongdae", cat: "nature", lat: 37.5617, lon: 126.9234,
    name: { ko: "연트럴파크", en: "Yeontral Park", zh: "延南洞林荫道", ja: "ヨントラルパーク" },
    desc: {
      ko: "옛 철길을 공원으로 바꾼 경의선숲길. 피크닉 명소.",
      en: "A former rail line turned linear park—great for picnics.",
      zh: "由旧铁路改造的京义线林荫道，野餐好去处。",
      ja: "旧線路を公園にした京義線森の道。ピクニックの名所。",
    },
  },
  {
    id: "yeonnam-food", area: "hongdae", cat: "food", lat: 37.564, lon: 126.925,
    name: { ko: "연남동 맛집 골목", en: "Yeonnam-dong Food Alleys", zh: "延南洞美食巷", ja: "延南洞グルメ路地" },
    desc: {
      ko: "작은 식당과 카페가 골목마다 숨어 있어요.",
      en: "Small restaurants and cafés tucked into every lane.",
      zh: "小餐馆和咖啡馆藏在每条小巷里。",
      ja: "小さな食堂やカフェが路地ごとに隠れています。",
    },
  },
  {
    id: "sangsang", area: "hongdae", cat: "show", lat: 37.5509, lon: 126.921,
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
    id: "seoulforest", area: "seongsu", cat: "nature", lat: 37.5444, lon: 127.0374,
    name: { ko: "서울숲", en: "Seoul Forest", zh: "首尔林", ja: "ソウルの森" },
    desc: {
      ko: "사슴 우리가 있는 도심 속 대형 공원.",
      en: "A big city park with a deer enclosure.",
      zh: "市中心的大型公园，还有小鹿园。",
      ja: "鹿に会える都心の大きな公園。",
    },
  },
  {
    id: "seongsu-cafe", area: "seongsu", cat: "food", lat: 37.5446, lon: 127.0557, landmark: "warehouse",
    name: { ko: "성수동 카페거리", en: "Seongsu Café Street", zh: "圣水洞咖啡街", ja: "聖水洞カフェ通り" },
    desc: {
      ko: "공장과 창고를 고친 카페가 모인 '서울의 브루클린'.",
      en: "Cafés in converted factories—Seoul’s ‘Brooklyn’.",
      zh: "由工厂和仓库改造的咖啡馆，被称为“首尔布鲁克林”。",
      ja: "工場や倉庫を改装したカフェが集まる「ソウルのブルックリン」。",
    },
  },
  {
    id: "seongsu-popup", area: "seongsu", cat: "shop", lat: 37.5447, lon: 127.053,
    name: { ko: "성수 팝업스토어 거리", en: "Seongsu Pop-up Street", zh: "圣水快闪店街", ja: "聖水ポップアップ通り" },
    desc: {
      ko: "브랜드 팝업이 매주 바뀌는 쇼핑 거리.",
      en: "Brand pop-up stores that change every week.",
      zh: "品牌快闪店每周更换的购物街。",
      ja: "ブランドのポップアップが毎週入れ替わる通り。",
    },
  },
  {
    id: "understand", area: "seongsu", cat: "fun", lat: 37.5434, lon: 127.0447,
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
    id: "lotte-tower", area: "jamsil", cat: "fun", lat: 37.5126, lon: 127.1025, landmark: "lotte",
    name: { ko: "롯데월드타워", en: "Lotte World Tower", zh: "乐天世界塔", ja: "ロッテワールドタワー" },
    desc: {
      ko: "555m 초고층 빌딩. 118층 유리 바닥 전망대 '서울스카이'.",
      en: "555 m skyscraper with the glass-floored Seoul Sky deck.",
      zh: "555米摩天大楼，设有玻璃地板观景台“首尔天空”。",
      ja: "555mの超高層ビル。ガラス床の展望台「ソウルスカイ」。",
    },
  },
  {
    id: "lotte-world", area: "jamsil", cat: "fun", lat: 37.5111, lon: 127.098,
    name: { ko: "롯데월드 어드벤처", en: "Lotte World Adventure", zh: "乐天世界探险", ja: "ロッテワールド・アドベンチャー" },
    desc: {
      ko: "실내외로 이어진 대형 테마파크. 교복 대여가 인기예요.",
      en: "A huge indoor-outdoor theme park; school-uniform rental is popular.",
      zh: "室内外相连的大型主题公园，校服租赁很受欢迎。",
      ja: "屋内外のテーマパーク。制服レンタルが人気。",
    },
  },
  {
    id: "seokchon", area: "jamsil", cat: "nature", lat: 37.5085, lon: 127.105,
    name: { ko: "석촌호수", en: "Seokchon Lake", zh: "石村湖", ja: "石村湖" },
    desc: {
      ko: "호수 둘레 산책로. 봄 벚꽃이 특히 유명해요.",
      en: "Lakeside walk, famous for spring cherry blossoms.",
      zh: "环湖步道，春季樱花尤其有名。",
      ja: "湖畔の散歩道。春の桜が特に有名。",
    },
  },
  // ── 여의도·한강
  {
    id: "hangang-park", area: "yeouido", cat: "nature", lat: 37.5284, lon: 126.934,
    name: { ko: "여의도 한강공원", en: "Yeouido Hangang Park", zh: "汝矣岛汉江公园", ja: "汝矣島漢江公園" },
    desc: {
      ko: "치킨과 맥주로 즐기는 강변 피크닉의 성지.",
      en: "The classic riverside picnic spot—chimaek by the Han.",
      zh: "炸鸡啤酒野餐的江边圣地。",
      ja: "チキンとビールで楽しむ川辺ピクニックの聖地。",
    },
  },
  {
    id: "sixtythree", area: "yeouido", cat: "fun", lat: 37.5199, lon: 126.9402, landmark: "sixtythree",
    name: { ko: "63빌딩", en: "63 Building", zh: "63大厦", ja: "63ビル" },
    desc: {
      ko: "금빛 외관의 랜드마크. 수족관과 전망대가 있어요.",
      en: "The golden landmark tower with an aquarium and art gallery.",
      zh: "金色外观的地标，设有水族馆和观景台。",
      ja: "金色に輝くランドマーク。水族館と展望台があります。",
    },
  },
  {
    id: "thehyundai", area: "yeouido", cat: "shop", lat: 37.5259, lon: 126.9284,
    name: { ko: "더현대 서울", en: "The Hyundai Seoul", zh: "现代百货首尔", ja: "ザ・現代ソウル" },
    desc: {
      ko: "실내 정원이 있는 백화점. 팝업과 맛집이 많아요.",
      en: "A department store with an indoor garden, pop-ups and food hall.",
      zh: "设有室内花园的百货商场，快闪店和美食众多。",
      ja: "屋内庭園のある百貨店。ポップアップやグルメが充実。",
    },
  },
  {
    id: "yeouido-park", area: "yeouido", cat: "nature", lat: 37.5257, lon: 126.9227,
    name: { ko: "여의도공원", en: "Yeouido Park", zh: "汝矣岛公园", ja: "汝矣島公園" },
    desc: {
      ko: "빌딩 숲 한가운데의 넓은 공원. 자전거 타기 좋아요.",
      en: "A wide park amid the towers—good for cycling.",
      zh: "高楼之间的宽阔公园，适合骑自行车。",
      ja: "ビル街の真ん中の広い公園。サイクリングに最適。",
    },
  },
  {
    id: "magic-island", area: "jamsil", cat: "fun", lat: 37.5094, lon: 127.1006, landmark: "castle",
    name: { ko: "롯데월드 매직아일랜드", en: "Lotte World Magic Island", zh: "乐天世界魔幻岛", ja: "ロッテワールド マジックアイランド" },
    desc: {
      ko: "석촌호수 위 성. 밤이면 성에 불이 켜지고 퍼레이드가 열려요.",
      en: "The fairy-tale castle on Seokchon Lake, lit up at night.",
      zh: "石村湖上的童话城堡，夜晚灯火通明。",
      ja: "石村湖に浮かぶお城。夜はライトアップされます。",
    },
  },
  {
    id: "peace-gate", area: "olympic", cat: "culture", lat: 37.5203, lon: 127.1157, landmark: "peacegate",
    name: { ko: "세계평화의 문", en: "World Peace Gate", zh: "世界和平之门", ja: "世界平和の門" },
    desc: {
      ko: "1988 서울올림픽 기념 상징물. 날개를 펼친 지붕 아래 꺼지지 않는 불꽃이 있어요.",
      en: "The 1988 Olympics monument with wing-like roof and an eternal flame.",
      zh: "1988年首尔奥运纪念建筑，展翅般的屋顶下燃着长明火。",
      ja: "1988年ソウル五輪の記念門。翼のような屋根と聖火。",
    },
  },
  {
    id: "olympic-park", area: "olympic", cat: "nature", lat: 37.5196, lon: 127.1215,
    name: { ko: "올림픽공원 나홀로나무", en: "Olympic Park 'Lone Tree'", zh: "奥林匹克公园孤独树", ja: "オリンピック公園 ひとりぼっちの木" },
    desc: {
      ko: "몽촌토성 언덕 위 한 그루 나무. 사진 명소예요.",
      en: "A single tree on the Mongchon fortress hill — a famous photo spot.",
      zh: "梦村土城山坡上的一棵树，著名拍照点。",
      ja: "夢村土城の丘に立つ一本の木。写真スポット。",
    },
  },
  {
    id: "inwangsan", area: "inwangsan", cat: "outdoor", lat: 37.5856, lon: 126.958, landmark: "citywall",
    name: { ko: "인왕산 성곽길", en: "Inwangsan Fortress Trail", zh: "仁王山城郭路", ja: "仁王山 城郭道" },
    desc: {
      ko: "한양도성을 따라 정상(338m)까지 1시간. 서울 도심 전망이 최고예요.",
      en: "A 1-hour climb along the Seoul City Wall to a 338 m peak with city views.",
      zh: "沿汉阳都城登顶约1小时，可俯瞰首尔市中心。",
      ja: "漢陽都城沿いに山頂まで約1時間。都心の眺めが絶景。",
    },
  },
  {
    id: "seochon", area: "inwangsan", cat: "culture", lat: 37.5797, lon: 126.969,
    name: { ko: "서촌 골목", en: "Seochon Alleys", zh: "西村胡同", ja: "西村の路地" },
    desc: {
      ko: "한옥 카페와 작은 갤러리, 통인시장 엽전 도시락.",
      en: "Hanok cafés, small galleries and the Tongin Market coin lunchbox.",
      zh: "韩屋咖啡馆、小画廊和通仁市场铜钱便当。",
      ja: "韓屋カフェと小さなギャラリー、通仁市場のお弁当。",
    },
  },
  {
    id: "rainbow-fountain", area: "banpo", cat: "fun", lat: 37.5111, lon: 126.9983, landmark: "fountain", heading: -21.5,
    name: { ko: "달빛무지개분수", en: "Moonlight Rainbow Fountain", zh: "月光彩虹喷泉", ja: "月光レインボー噴水" },
    desc: {
      ko: "반포대교에서 뿜어지는 세계 최장 교량 분수. 4~10월 저녁 쇼.",
      en: "The world’s longest bridge fountain on Banpo Bridge; evening shows Apr–Oct.",
      zh: "盘浦大桥上的世界最长桥梁喷泉，4–10月晚间表演。",
      ja: "盤浦大橋の世界最長の橋の噴水。4〜10月の夜にショー。",
    },
  },
  {
    id: "sebitseom", area: "banpo", cat: "fun", lat: 37.5114, lon: 126.9944,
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
    id: "jabeolle", area: "ttukseom", cat: "fun", lat: 37.5307, lon: 127.0671, landmark: "jbug",
    name: { ko: "뚝섬 자벌레", en: "Ttukseom J-Bug", zh: "纛岛尺蠖展望台", ja: "トゥクソム J-Bug" },
    desc: {
      ko: "애벌레 모양 전망·문화 공간. 한강을 내려다봐요.",
      en: "A caterpillar-shaped culture space overlooking the river.",
      zh: "毛毛虫造型的展望文化空间。",
      ja: "イモムシ形の展望・文化空間。",
    },
  },
  {
    id: "ttukseom-park", area: "ttukseom", cat: "nature", lat: 37.5295, lon: 127.07,
    name: { ko: "뚝섬한강공원", en: "Ttukseom Hangang Park", zh: "纛岛汉江公园", ja: "トゥクソム漢江公園" },
    desc: {
      ko: "수영장·캠핑·윈드서핑까지 즐기는 한강공원.",
      en: "Pools, camping and windsurfing by the Han.",
      zh: "可游泳、露营、帆板的汉江公园。",
      ja: "プールやキャンプ、ウインドサーフィン。",
    },
  },
  {
    id: "mangwon-park", area: "mangwon", cat: "nature", lat: 37.5545, lon: 126.896,
    name: { ko: "망원한강공원", en: "Mangwon Hangang Park", zh: "望远汉江公园", ja: "望遠漢江公園" },
    desc: {
      ko: "노을 명소. 망원시장에서 간식을 사 들고 가요.",
      en: "A sunset spot — grab snacks at Mangwon Market first.",
      zh: "看晚霞的好地方，先去望远市场买零食。",
      ja: "夕焼けの名所。望遠市場でおやつを買って。",
    },
  },
  {
    id: "mangwon-market", area: "mangwon", cat: "food", lat: 37.5563, lon: 126.9061,
    name: { ko: "망원시장", en: "Mangwon Market", zh: "望远市场", ja: "望遠市場" },
    desc: {
      ko: "고로케·닭강정·칼국수가 유명한 동네 시장.",
      en: "A local market famous for croquettes, fried chicken and noodles.",
      zh: "以可乐饼、炸鸡块和刀削面闻名的市场。",
      ja: "コロッケ、タッカンジョン、カルグクスが名物。",
    },
  },
  {
    id: "namsan-trail", area: "myeongdong", cat: "outdoor", lat: 37.5528, lon: 126.9905,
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
    id: "gyeongui-path", area: "hongdae", cat: "outdoor", lat: 37.565, lon: 126.9215,
    name: { ko: "경의선숲길 산책로", en: "Gyeongui Line Forest Path", zh: "京义线林荫步道", ja: "京義線森の道" },
    desc: {
      ko: "연남동부터 공덕까지 이어지는 6.3km 공원길.",
      en: "A 6.3 km park path from Yeonnam-dong to Gongdeok.",
      zh: "从延南洞延伸到孔德的6.3公里公园步道。",
      ja: "延南洞から孔徳まで続く6.3kmの公園道。",
    },
  },
];
