/**
 * 한강공원 11곳과 사람들이 많이 모이는 곳.
 * - code: 서울시 실시간 도시데이터 장소 코드 (공원 전체의 실시간 붐빔 정도를 이 코드로 가져옴)
 * - park: OpenStreetMap 공원 이름 (편의점을 공원 안에서 찾을 때)
 * - hot.m: OpenStreetMap 이름 (정규식). 못 찾으면 scripts/hangang-report.json에 남고, at(위도·경도)이 있으면 그걸 씀
 * scripts/build-hangang.mjs → public/hangang.json
 */
const N = (ko, en, zh, ja) => ({ ko, en, zh, ja });

export const HANGANG_PARKS = [
  {
    id: "yeouido", code: "POI105", park: "여의도한강공원|여의도 한강공원", n: N("여의도한강공원", "Yeouido Hangang Park", "汝矣岛汉江公园", "汝矣島漢江公園"),
    hot: [
      { m: "물빛광장|물빛무대", n: N("물빛광장", "Mulbit Plaza", "水光广场", "ムルピッ広場"), d: N("여름엔 아이들 물놀이, 밤엔 버스킹으로 붐비는 광장", "Kids splash here in summer; buskers at night", "夏天孩子玩水、晚上街头表演的广场", "夏は水遊び、夜は路上ライブでにぎわう広場") },
      { m: "너른들판", n: N("너른들판", "Neoreun Field", "宽阔草地", "ノルン野原"), d: N("돗자리 펴고 치킨 먹는 한강 피크닉 명당", "The classic picnic lawn—mats and fried chicken", "铺野餐垫吃炸鸡的汉江野餐宝地", "レジャーシートでチキンを食べるピクニックの名所") },
      { m: "여의도.*선착장|여의나루.*선착장|이랜드크루즈", n: N("여의도 유람선 선착장", "Yeouido Cruise Pier", "汝矣岛游船码头", "汝矣島遊覧船乗り場"), d: N("한강 유람선을 타는 곳, 해 질 녘에 사람이 몰려요", "Board Hangang cruises; busiest at sunset", "乘汉江游船的地方，傍晚人最多", "漢江クルーズ乗り場。夕暮れどきに混む") },
      { m: "서울마리나", n: N("서울마리나", "Seoul Marina", "首尔码头", "ソウルマリーナ"), d: N("요트 체험과 강변 레스토랑", "Yacht trips and riverside dining", "游艇体验和江边餐厅", "ヨット体験と川辺のレストラン") },
    ],
  },
  {
    id: "banpo", code: "POI095", park: "반포한강공원|반포 한강공원", n: N("반포한강공원", "Banpo Hangang Park", "盘浦汉江公园", "盤浦漢江公園"),
    hot: [
      { m: "달빛무지개분수|무지개분수", n: N("달빛무지개분수", "Moonlight Rainbow Fountain", "月光彩虹喷泉", "月光虹の噴水"), d: N("밤 분수 쇼 시간에 다리 아래로 사람이 가득", "Crowds gather under the bridge for the night fountain show", "夜间喷泉秀时桥下挤满人", "夜の噴水ショーで橋の下が人でいっぱい") },
      { m: "세빛섬|세빛둥둥섬", n: N("세빛섬", "Some Sevit", "三光岛", "セビッソム"), d: N("물 위의 세 섬, 야경 사진 명소", "Three floating islands—night-photo favorite", "水上三座岛，夜景拍照胜地", "水上の3つの島。夜景写真の名所") },
      { m: "서래섬", n: N("서래섬", "Seoraeseom Island", "瑞来岛", "ソレソム"), d: N("봄 유채꽃, 가을 메밀꽃 산책길", "Canola in spring, buckwheat flowers in autumn", "春油菜花、秋荞麦花的散步路", "春の菜の花、秋のそばの花の散歩道") },
      { m: "^잠수교$", n: N("잠수교", "Jamsugyo Bridge", "潜水桥", "潜水橋"), d: N("걸어서 건너는 낮은 다리, 주말 행사 단골", "Low walkable bridge; weekend events", "可步行的低桥，周末常办活动", "歩いて渡れる低い橋。週末イベントの定番") },
    ],
  },
  {
    id: "jamwon", code: "POI111", park: "잠원한강공원|잠원 한강공원", n: N("잠원한강공원", "Jamwon Hangang Park", "蚕院汉江公园", "蚕院漢江公園"),
    hot: [
      { m: "잠원.*수영장", n: N("잠원 수영장", "Jamwon Pool", "蚕院游泳池", "蚕院プール"), d: N("여름 야외 수영장", "Outdoor summer pool", "夏季露天泳池", "夏の屋外プール") },
      { m: "신사.*나들목|잠원.*나들목", n: N("신사 나들목", "Sinsa Underpass Gate", "新沙出入口", "新沙ナドゥルモク"), d: N("가로수길에서 걸어 들어오는 입구", "Walk-in gate from Garosu-gil", "从林荫道步行进入的入口", "カロスキルから歩いて入る入口") },
      { m: "잠원.*(선착장|수상|요트|마리나)", n: N("잠원 수상레저", "Jamwon Water Sports", "蚕院水上休闲", "蚕院ウォータースポーツ"), d: N("수상스키·웨이크보드 타는 곳", "Water-skiing and wakeboarding", "滑水和尾波板", "水上スキー・ウェイクボード") },
    ],
  },
  {
    id: "ichon", code: "POI108", park: "이촌한강공원|이촌 한강공원", n: N("이촌한강공원", "Ichon Hangang Park", "二村汉江公园", "二村漢江公園"),
    hot: [
      { m: "노들섬", n: N("노들섬", "Nodeulseom Island", "鹭得岛", "ノドゥル島"), d: N("공연장·잔디마당이 있는 섬, 노을 명소", "Island with stages and lawns; great sunsets", "有演出场地和草坪的岛，看日落胜地", "ステージと芝生のある島。夕焼けの名所") },
      { m: "이촌.*(거북선|선착장)", n: N("이촌 거북선나루터", "Ichon Pier", "二村码头", "二村船着き場"), d: N("강변 산책과 자전거 쉼터", "Riverside walk and bike rest stop", "江边散步和自行车休息处", "川辺の散歩と自転車の休憩所") },
      { m: "이촌.*(잔디|피크닉|자연학습)", n: N("이촌 잔디마당", "Ichon Lawn", "二村草坪", "二村芝生広場"), d: N("넓은 잔디밭 피크닉 장소", "Wide picnic lawn", "宽阔的野餐草坪", "広いピクニック芝生") },
    ],
  },
  {
    id: "ttukseom", code: "POI093", park: "뚝섬한강공원|뚝섬 한강공원", n: N("뚝섬한강공원", "Ttukseom Hangang Park", "纛岛汉江公园", "トゥクソム漢江公園"),
    hot: [
      { m: "자벌레|뚝섬.*전망", n: N("자벌레 (뚝섬 전망문화콤플렉스)", "J-Bug Observatory", "尺蠖观景台", "チャボルレ展望台"), d: N("애벌레 모양 전망 건물, 전시·카페", "Caterpillar-shaped viewing hall with exhibits", "毛虫造型的观景建筑，有展览和咖啡", "イモムシ形の展望施設。展示・カフェ") },
      { m: "뚝섬.*수영장", n: N("뚝섬 수영장", "Ttukseom Pool", "纛岛游泳池", "トゥクソムプール"), d: N("여름 야외 수영장, 주말엔 매우 붐벼요", "Outdoor pool—packed on summer weekends", "夏季露天泳池，周末很挤", "夏の屋外プール。週末は大混雑") },
      { m: "뚝섬.*(음악분수|분수)", n: N("뚝섬 음악분수", "Ttukseom Music Fountain", "纛岛音乐喷泉", "トゥクソム音楽噴水"), d: N("저녁 음악 분수 앞 광장", "Plaza by the evening music fountain", "傍晚音乐喷泉前的广场", "夕方の音楽噴水前の広場") },
      { m: "뚝섬.*(윈드서핑|수상|선착장)", n: N("뚝섬 수상레저", "Ttukseom Water Sports", "纛岛水上休闲", "トゥクソム水上レジャー"), d: N("윈드서핑·카약 타는 곳", "Windsurfing and kayaking", "帆板和皮划艇", "ウィンドサーフィン・カヤック") },
    ],
  },
  {
    id: "jamsil", code: "POI110", park: "잠실한강공원|잠실 한강공원", n: N("잠실한강공원", "Jamsil Hangang Park", "蚕室汉江公园", "蚕室漢江公園"),
    hot: [
      { m: "잠실.*선착장", n: N("잠실 선착장", "Jamsil Pier", "蚕室码头", "蚕室船着き場"), d: N("유람선과 강변 산책", "Cruises and riverside strolls", "游船和江边散步", "遊覧船と川辺の散歩") },
      { m: "잠실.*수영장", n: N("잠실 수영장", "Jamsil Pool", "蚕室游泳池", "蚕室プール"), d: N("여름 야외 수영장", "Outdoor summer pool", "夏季露天泳池", "夏の屋外プール") },
      { m: "잠실.*(잔디|피크닉|자연학습)", n: N("잠실 피크닉장", "Jamsil Picnic Lawn", "蚕室野餐草坪", "蚕室ピクニック広場"), d: N("야구 끝난 밤에도 북적이는 잔디밭", "Lively lawn even after night ballgames", "棒球赛后夜晚依然热闹的草坪", "野球のあとの夜もにぎわう芝生") },
    ],
  },
  {
    id: "gwangnaru", code: "POI087", park: "광나루한강공원|광나루 한강공원", n: N("광나루한강공원", "Gwangnaru Hangang Park", "广渡口汉江公园", "広津漢江公園"),
    hot: [
      { m: "자전거.*공원|자전거공원", n: N("광나루 자전거공원", "Gwangnaru Bicycle Park", "广渡口自行车公园", "広津自転車公園"), d: N("자전거 연습장·대여, 가족 나들이 명소", "Bike practice track and rentals", "自行车练习场和租赁", "自転車練習場とレンタル") },
      { m: "암사.*생태", n: N("암사생태공원", "Amsa Eco Park", "岩寺生态公园", "岩寺生態公園"), d: N("억새와 갈대 산책길", "Reeds and silver-grass trails", "芦苇和芒草的散步路", "ススキとアシの散歩道") },
      { m: "광나루.*(수영장|물놀이)", n: N("광나루 수영장", "Gwangnaru Pool", "广渡口游泳池", "広津プール"), d: N("여름 야외 수영장", "Outdoor summer pool", "夏季露天泳池", "夏の屋外プール") },
    ],
  },
  {
    id: "mangwon", code: "POI094", park: "망원한강공원|망원 한강공원", n: N("망원한강공원", "Mangwon Hangang Park", "望远汉江公园", "望遠漢江公園"),
    hot: [
      { m: "서울함|함상공원", n: N("서울함공원", "Seoul Battleship Park", "首尔舰公园", "ソウル艦公園"), d: N("퇴역 군함 위를 걸어 보는 공원", "Walk aboard retired warships", "可登上退役军舰的公园", "退役した軍艦に乗れる公園") },
      { m: "망원.*수영장", n: N("망원 수영장", "Mangwon Pool", "望远游泳池", "望遠プール"), d: N("여름 야외 수영장", "Outdoor summer pool", "夏季露天泳池", "夏の屋外プール") },
      { m: "망원.*(나들목|잔디|피크닉)", n: N("망원 나들목 잔디밭", "Mangwon Gate Lawn", "望远出入口草坪", "望遠ナドゥルモク芝生"), d: N("망리단길에서 걸어와 노을 보는 곳", "Walk from Mangwon-dong to watch the sunset", "从望远洞走来看日落的地方", "望遠洞から歩いて夕焼けを見る場所") },
    ],
  },
  {
    id: "yanghwa", code: "POI103", park: "양화한강공원|양화 한강공원", n: N("양화한강공원", "Yanghwa Hangang Park", "杨花汉江公园", "楊花漢江公園"),
    hot: [
      { m: "선유도공원", n: N("선유도공원", "Seonyudo Park", "仙游岛公园", "仙遊島公園"), d: N("옛 정수장을 고친 섬 공원, 사진 명소", "Island park built from an old water plant", "由旧净水厂改造的岛屿公园", "旧浄水場を生かした島の公園") },
      { m: "^선유교$", n: N("선유교", "Seonyugyo Bridge", "仙游桥", "仙遊橋"), d: N("무지개색 보행교, 야경 명소", "Arched footbridge—lovely at night", "拱形人行桥，夜景很美", "アーチ型の歩道橋。夜景がきれい") },
      { m: "양화.*(선착장|물놀이|캠핑)", n: N("양화 물놀이장", "Yanghwa Splash Area", "杨花戏水场", "楊花水遊び場"), d: N("여름 가족 물놀이", "Summer family splash area", "夏季家庭戏水", "夏の家族向け水遊び") },
    ],
  },
  {
    id: "nanji", code: "POI090", park: "난지한강공원|난지 한강공원", n: N("난지한강공원", "Nanji Hangang Park", "兰芝汉江公园", "蘭芝漢江公園"),
    hot: [
      { m: "난지.*캠핑장", n: N("난지 캠핑장", "Nanji Campground", "兰芝露营场", "蘭芝キャンプ場"), d: N("서울에서 바비큐·캠핑하는 곳", "Barbecue and camping in the city", "在首尔烧烤露营的地方", "ソウルでバーベキュー・キャンプ") },
      { m: "난지.*(물놀이|수영장)", n: N("난지 물놀이장", "Nanji Splash Pool", "兰芝戏水场", "蘭芝水遊び場"), d: N("여름 물놀이장", "Summer splash pool", "夏季戏水池", "夏の水遊びプール") },
      { m: "난지.*(거울분수|분수)", n: N("난지 거울분수", "Nanji Mirror Fountain", "兰芝镜面喷泉", "蘭芝ミラー噴水"), d: N("얕은 물 위에서 뛰노는 분수", "Shallow fountain kids can run through", "孩子可以在浅水中奔跑的喷泉", "浅い水の上で遊べる噴水") },
    ],
  },
  {
    id: "gangseo", code: "POI085", park: "강서한강공원|강서 한강공원", n: N("강서한강공원", "Gangseo Hangang Park", "江西汉江公园", "江西漢江公園"),
    hot: [
      { m: "강서.*습지", n: N("강서습지생태공원", "Gangseo Wetland Eco Park", "江西湿地生态公园", "江西湿地生態公園"), d: N("철새 보는 습지 산책길", "Wetland trails for bird-watching", "观赏候鸟的湿地步道", "渡り鳥を見る湿地の散歩道") },
      { m: "강서.*(캠핑|잔디|피크닉)", n: N("강서 잔디마당", "Gangseo Lawn", "江西草坪", "江西芝生広場"), d: N("한적한 넓은 잔디밭", "Quiet, wide lawn", "安静宽阔的草坪", "静かで広い芝生") },
    ],
  },
];
