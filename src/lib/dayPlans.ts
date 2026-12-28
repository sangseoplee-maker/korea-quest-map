/**
 * 하루 추천: 지역마다 미리 써 둔 도는 순서 (AI·서버 호출 없음).
 * "먼저 경복궁을 둘러보고, 서촌에서 점심을 먹고, 북촌에서 사진을 찍고 … 청계천 산책으로 마무리하는 코스를 추천해요."
 * 한 줄 = "테마[~시작달-끝달] 할일:장소 할일:장소 …". 할 일은 ROLE 글자(붙여 쓰면 한 곳에서 여러 가지: pgc = 사진·기념품·카페).
 * 장소는 places.ts id · v-공연장·박물관 · fs-먹자골목 · t관광공사 id(`src/data/planSpots.json`, scripts/plan-spots.mjs가 만듦).
 * 줄을 고친 뒤 `node scripts/plan-spots.mjs`를 돌리면 빠진 장소를 알려 줌.
 */
import spots from "@/data/planSpots.json";
import { AREAS, getArea } from "./areas";
import type { AnyCourse, CourseStop } from "./courses";
import { VENUES } from "./events";
import { FOOD_STREETS, streetArea } from "./foodStreets";
import type { L10n, Locale } from "./i18n";
import { batchim, josa } from "./josa";
import { PLACES } from "./places";

export type PlanTheme = "first" | "food" | "night" | "walk" | "rain" | "kids" | "shop" | "nature" | "history" | "hike" | "sea" | "photo" | "art" | "sunrise" | "sunset" | "active";
export const THEME: Record<PlanTheme, { icon: string; name: L10n }> = {
  first: { icon: "⭐", name: { ko: "처음이라면", en: "First visit", zh: "第一次来", ja: "はじめてなら" } },
  food: { icon: "🍜", name: { ko: "먹으러 다니는 날", en: "Eat your way", zh: "吃货路线", ja: "食べ歩きの日" } },
  night: { icon: "🌙", name: { ko: "오후부터 야경까지", en: "Afternoon into night", zh: "下午到夜景", ja: "午後から夜景まで" } },
  walk: { icon: "🚶", name: { ko: "느긋한 산책", en: "An easy stroll", zh: "悠闲散步", ja: "のんびり散歩" } },
  rain: { icon: "☔", name: { ko: "비·추위 피해 실내로", en: "Indoors, rain or cold", zh: "雨天·室内", ja: "雨の日は屋内で" } },
  kids: { icon: "🧒", name: { ko: "아이와 함께", en: "With kids", zh: "带孩子", ja: "子どもと一緒に" } },
  shop: { icon: "🛍️", name: { ko: "쇼핑하는 날", en: "Shopping day", zh: "购物日", ja: "ショッピングの日" } },
  nature: { icon: "🌿", name: { ko: "자연 속으로", en: "Into nature", zh: "走进自然", ja: "自然の中へ" } },
  history: { icon: "📜", name: { ko: "역사 따라 걷기", en: "Through history", zh: "历史之旅", ja: "歴史をたどる" } },
  hike: { icon: "⛰️", name: { ko: "산에 오르는 날", en: "Up the mountain", zh: "登山日", ja: "山に登る日" } },
  sea: { icon: "🌊", name: { ko: "바다 보는 날", en: "By the sea", zh: "看海的一天", ja: "海を見る日" } },
  photo: { icon: "📸", name: { ko: "사진 남기는 날", en: "Photo day", zh: "拍照路线", ja: "写真の日" } },
  art: { icon: "🎨", name: { ko: "전시·예술", en: "Art & exhibits", zh: "展览·艺术", ja: "展示・アート" } },
  sunrise: { icon: "🌅", name: { ko: "해돋이부터", en: "From sunrise", zh: "从日出开始", ja: "日の出から" } },
  sunset: { icon: "🌇", name: { ko: "노을 보러", en: "For the sunset", zh: "去看晚霞", ja: "夕日を見に" } },
  active: { icon: "🏄", name: { ko: "몸 쓰며 노는 날", en: "Get active", zh: "动起来", ja: "アクティブに" } },
};

/** 할 일: [그림, 머무는 분, 이름표, 문장 중간, 마지막 문장] — {o} 을/를, {n} 그대로 */
type Role = { i: string; m: number; tag: L10n; mid: L10n; end: L10n };
const R = (i: string, m: number, tag: string, mid: string, end: string): Role => {
  const f = (s: string): L10n => {
    const [ko, en, zh, ja] = s.split("|");
    return { ko, en, zh, ja };
  };
  return { i, m, tag: f(tag), mid: f(mid), end: f(end) };
};
export const ROLE: Record<string, Role> = {
  v: R("👀", 50, "둘러보기|Visit|参观|見学", "{o} 둘러보고|visit {n}|参观{n}|{n}を見て", "{n} 구경|a visit to {n}|参观{n}|{n}の見学"),
  m: R("🖼️", 60, "관람|Museum & shows|参观展览|観覧", "{o} 관람하고|explore {n}|看{n}|{n}を観覧して", "{n} 관람|{n}|看{n}|{n}の観覧"),
  l: R("🍚", 60, "점심|Lunch|午餐|昼ごはん", "{n}에서 점심을 먹고|have lunch around {n}|在{n}吃午饭|{n}で昼ごはんを食べて", "{n}에서 먹는 점심|lunch around {n}|在{n}吃午饭|{n}での昼ごはん"),
  d: R("🍽️", 70, "저녁|Dinner|晚餐|夕ごはん", "{n}에서 저녁을 먹고|have dinner around {n}|在{n}吃晚饭|{n}で夕ごはんを食べて", "{n}에서 먹는 저녁|dinner around {n}|在{n}吃晚饭|{n}での夕ごはん"),
  s: R("🍢", 50, "길거리 음식|Street food|小吃|屋台グルメ", "{n}에서 길거리 음식을 맛보고|snack your way through {n}|在{n}吃小吃|{n}で屋台グルメを味わって", "{n} 먹거리 구경|street food at {n}|在{n}吃小吃|{n}の食べ歩き"),
  c: R("☕", 40, "카페|Café|咖啡|カフェ", "{n}에서 카페에 들러 쉬고|stop for coffee around {n}|在{n}喝杯咖啡|{n}のカフェでひと休みして", "{n}에서 커피 한잔|coffee around {n}|在{n}喝杯咖啡|{n}でのコーヒー"),
  a: R("🍻", 60, "한잔|Drinks|小酌|一杯", "{n}에서 가볍게 한잔하고|have a drink at {n}|在{n}小酌一杯|{n}で軽く一杯やって", "{n}에서 가볍게 한잔|a drink at {n}|在{n}小酌一杯|{n}での軽い一杯"),
  p: R("📸", 40, "사진|Photos|拍照|写真", "{n}에서 사진을 찍고|take photos at {n}|在{n}拍照|{n}で写真を撮って", "{n}에서 사진 찍기|photos at {n}|在{n}拍照|{n}での写真撮影"),
  g: R("🎁", 30, "기념품|Souvenirs|纪念品|おみやげ", "{n}에서 기념품을 사고|pick up souvenirs at {n}|在{n}买纪念品|{n}でおみやげを買って", "{n}에서 기념품 고르기|souvenirs at {n}|在{n}买纪念品|{n}でのおみやげ選び"),
  b: R("🛍️", 60, "쇼핑|Shopping|购物|買い物", "{n}에서 쇼핑하고|go shopping at {n}|在{n}购物|{n}で買い物をして", "{n} 쇼핑|shopping at {n}|在{n}购物|{n}での買い物"),
  w: R("🚶", 40, "산책|Stroll|散步|散歩", "{o} 걷고|stroll around {n}|在{n}散步|{n}を歩いて", "{n} 산책|a stroll around {n}|在{n}散步|{n}の散歩"),
  x: R("➡️", 15, "지나가기|Pass through|路过|通り抜け", "{o} 지나|pass through {n}|路过{n}|{n}を通って", "{n} 지나기|{n}|路过{n}|{n}"),
  n: R("🌃", 40, "야경|Night view|夜景|夜景", "{n}에서 야경을 보고|see the lights at {n}|在{n}看夜景|{n}で夜景を見て", "{n} 야경|the night view at {n}|在{n}看夜景|{n}の夜景"),
  o: R("🌊", 40, "전망|Views|看风景|眺め", "{n}에서 풍경을 보고|take in the view at {n}|在{n}看风景|{n}で景色を眺めて", "{n} 풍경|the view at {n}|在{n}看风景|{n}の景色"),
  h: R("⛰️", 120, "오르기|Hike|攀登|登る", "{n}에 오르고|hike up {n}|登{n}|{n}に登って", "{n} 오르기|a hike up {n}|登{n}|{n}登り"),
  r: R("🚡", 40, "타기|Ride|乘坐|乗る", "{o} 타고|ride {n}|乘坐{n}|{n}に乗って", "{n} 타기|a ride on {n}|乘坐{n}|{n}"),
  z: R("🚲", 60, "자전거|Cycling|骑行|自転車", "{n}에서 자전거를 타고|cycle at {n}|在{n}骑车|{n}で自転車に乗って", "{n}에서 자전거 타기|cycling at {n}|在{n}骑车|{n}でのサイクリング"),
  t: R("🌇", 40, "노을|Sunset|晚霞|夕日", "{n}에서 노을을 보고|watch the sunset at {n}|在{n}看晚霞|{n}で夕日を見て", "{n} 노을|sunset at {n}|在{n}看晚霞|{n}の夕日"),
  u: R("🌅", 40, "해돋이|Sunrise|日出|日の出", "{n}에서 해돋이를 보고|catch the sunrise at {n}|在{n}看日出|{n}で日の出を見て", "{n} 해돋이|sunrise at {n}|在{n}看日出|{n}の日の出"),
  e: R("🎭", 90, "공연|Show|演出|公演", "{n}에서 공연을 보고|catch a show at {n}|在{n}看演出|{n}で公演を見て", "{n} 공연|a show at {n}|在{n}看演出|{n}の公演"),
  k: R("🎡", 120, "놀기|Play|游玩|遊ぶ", "{n}에서 신나게 놀고|have fun at {n}|在{n}尽情玩|{n}で思いきり遊んで", "{n}에서 신나게 놀기|fun at {n}|在{n}尽情玩|{n}で遊ぶこと"),
  y: R("🏄", 120, "서핑|Surfing|冲浪|サーフィン", "{n}에서 서핑을 하고|surf at {n}|在{n}冲浪|{n}でサーフィンをして", "{n} 서핑|surfing at {n}|在{n}冲浪|{n}のサーフィン"),
  j: R("🧺", 60, "피크닉|Picnic|野餐|ピクニック", "{n}에서 돗자리를 펴고 쉬고|picnic at {n}|在{n}野餐|{n}でピクニックをして", "{n} 피크닉|a picnic at {n}|在{n}野餐|{n}でのピクニック"),
  f: R("♨️", 90, "온천|Hot spring|温泉|温泉", "{n}에서 온천을 즐기고|soak at {n}|在{n}泡温泉|{n}で温泉につかって", "{n} 온천|a soak at {n}|在{n}泡温泉|{n}の温泉"),
};
/** 같은 곳에서 이어서 하는 일 (앞에 장소가 나왔으니 이름을 빼고) */
const AGAIN: Record<string, L10n> = Object.fromEntries(
  Object.entries({
    l: "점심을 먹고|have lunch|吃午饭|昼ごはんを食べて",
    d: "저녁을 먹고|have dinner|吃晚饭|夕ごはんを食べて",
    s: "길거리 음식을 맛보고|try the street food|吃小吃|屋台グルメを味わって",
    a: "가볍게 한잔하고|have a drink|小酌一杯|軽く一杯やって",
    n: "야경을 보고|see the lights|看夜景|夜景を見て",
    c: "카페에 들르고|stop for coffee|喝杯咖啡|カフェに寄って",
    p: "사진을 찍고|take photos|拍照|写真を撮って",
    g: "기념품을 사고|pick up souvenirs|买纪念品|おみやげを買って",
    b: "쇼핑하고|go shopping|购物|買い物をして",
    w: "걷고|take a stroll|散步|散歩して",
    o: "풍경을 보고|take in the view|看风景|景色を眺めて",
    t: "노을을 보고|watch the sunset|看晚霞|夕日を見て",
    e: "거리공연을 보고|watch street performers|看街头表演|路上ライブを見て",
    k: "체험하고|try the activities|体验项目|体験をして",
    v: "둘러보고|look around|逛一逛|見てまわって",
  }).map(([k, s]) => {
    const [ko, en, zh, ja] = s.split("|");
    return [k, { ko, en, zh, ja }];
  }),
);

/** 문장·목록에 쓰는 짧은 이름 (장소 이름이 길거나 '타기'에 안 맞을 때) */
const SHORT: Record<string, string> = {
  "cheonggye-plaza": "청계천|Cheonggyecheon Stream|清溪川|清渓川",
  seochon: "서촌|Seochon|西村|西村",
  bukchon: "북촌|Bukchon|北村|北村",
  samcheong: "삼청동|Samcheong-dong|三清洞|三清洞",
  ikseondong: "익선동|Ikseon-dong|益善洞|益善洞",
  "euljiro-alley": "을지로 골목|the Euljiro alleys|乙支路小巷|乙支路の路地",
  "nogari-alley": "노가리 골목|Nogari Alley|明太鱼干胡同|ノガリ横丁",
  "sewoon-rooftop": "세운옥상|the Sewoon rooftop|世运屋顶|セウンの屋上",
  "seosulla-gil": "서순라길|Seosulla-gil|西巡逻路|西巡邏路",
  "myeongdong-street": "명동|Myeongdong|明洞|明洞",
  deoksugung: "덕수궁|Deoksugung Palace|德寿宫|徳寿宮",
  ddp: "DDP|DDP|DDP|DDP",
  naksan: "낙산공원|Naksan Park|骆山公园|駱山公園",
  heunginjimun: "흥인지문|Heunginjimun Gate|兴仁之门|興仁之門",
  "dongmyo-market": "동묘 벼룩시장|Dongmyo Flea Market|东庙跳蚤市场|東廟のみの市",
  "dongmyo-shrine": "동묘|Dongmyo Shrine|东庙|東廟",
  "hongdae-street": "홍대 거리|the Hongdae streets|弘大街头|弘大の街",
  "yeonnam-food": "연남동|Yeonnam-dong|延南洞|延南洞",
  "gyeongui-path": "경의선숲길|Gyeongui Line Forest Park|京义线林荫道|京義線スッキル",
  "seongsu-cafe": "성수동 카페거리|the Seongsu café streets|圣水洞咖啡街|聖水洞カフェ通り",
  "seongsu-popup": "성수 팝업 거리|the Seongsu pop-up stores|圣水快闪店街|聖水ポップアップ通り",
  "lotte-world": "롯데월드|Lotte World|乐天世界|ロッテワールド",
  hosudan: "호수단길|Hosudan-gil|湖水丹街|湖水タンギル",
  "yeouido-bike": "여의도 한강|the Yeouido riverside|汝矣岛汉江边|汝矣島の漢江沿い",
  "banpo-bike": "반포 한강|the Banpo riverside|盘浦汉江边|盤浦の漢江沿い",
  "hangang-cruise": "한강 유람선|a Hangang cruise|汉江游船|漢江遊覧船",
  "seoul-dal": "서울달|the Seouldal balloon|首尔月亮气球|ソウルダル",
  "olympic-park": "올림픽공원|Olympic Park|奥林匹克公园|オリンピック公園",
  yundongju: "윤동주문학관|the Yun Dong-ju Museum|尹东柱文学馆|尹東柱文学館",
  "cheongun-library": "청운문학도서관|the Cheongun Literature Library|清云文学图书馆|清雲文学図書館",
  inwangsan: "인왕산|Inwangsan|仁王山|仁王山",
  "ui-plaza": "우이동|Ui-dong|牛耳洞|牛耳洞",
  baegundae: "백운대|Baegundae Peak|白云台|白雲台",
  "dullegil-sonamu": "소나무숲길|the pine forest trail|松林路|松林の道",
  "dullegil-naesi": "북한산 둘레길|the Bukhansan ring trail|北汉山环山步道|北漢山トゥルレギル",
  bukhansanseong: "북한산성|Bukhansanseong Fortress|北汉山城|北漢山城",
  "goto-mall": "고투몰|Goto Mall|GOTO MALL|GOTOモール",
  jabeolle: "뚝섬 자벌레|the Ttukseom J-Bug|纛岛尺蠖观景台|トゥクソムのチャボルレ",
  coex: "코엑스몰|COEX Mall|COEX 购物中心|COEXモール",
  "coex-wave": "코엑스 전광판|the COEX wave screen|COEX 波浪大屏|COEXの大型ビジョン",
  seonjeongneung: "선정릉|Seonjeongneung Tombs|宣靖陵|宣靖陵",
  haebangchon: "해방촌|Haebangchon|解放村|解放村",
  "sinheung-market": "신흥시장|Sinheung Market|新兴市场|新興市場",
  "noksapyeong-garden": "녹사평역 지하정원|Noksapyeong's underground garden|绿莎坪站地下花园|緑莎坪駅の地下庭園",
  garosugil: "가로수길|Garosu-gil|林荫树街|カロスキル",
  "dosan-park": "도산공원|Dosan Park|岛山公园|島山公園",
  "cheongdam-luxury": "청담 K스타로드|K-Star Road in Cheongdam|清潭K-STAR路|清潭K-STARロード",
  "hannam-street": "한남동 골목|the Hannam-dong backstreets|汉南洞小巷|漢南洞の路地",
  "busan-x-the-sky": "엑스더스카이|BUSAN X the SKY|X the SKY 展望台|エックス・ザ・スカイ",
  dongbaekseom: "동백섬|Dongbaekseom Island|冬柏岛|冬柏島",
  "blueline-park": "해운대 해변열차|the Haeundae beach train|海云台海岸列车|海雲台ビーチトレイン",
  "choryang-ibagu": "초량 이바구길|Choryang Ibagu-gil|草梁故事路|草梁イバグギル",
  igidae: "이기대 해안길|the Igidae coastal trail|二妓台海岸路|二妓台の海岸道",
  "dongnae-oncheon": "동래|Dongnae|东莱|東莱",
  "geumgang-park": "금정산 금강공원|Geumgang Park on Geumjeongsan|金井山金刚公园|金井山の金剛公園",
  "namsan-trail": "남산 둘레길|the Namsan trail|南山环山步道|南山トゥルレギル",
  "busan-tower": "부산타워|Busan Tower|釜山塔|釜山タワー",
  "lotteworld-busan": "롯데월드 부산|Lotte World Busan|乐天世界釜山|ロッテワールド釜山",
  "songdo-cablecar": "송도 해상케이블카|the Songdo marine cable car|松岛海上缆车|松島海上ケーブルカー",
  "abai-village": "아바이마을|Abai Village|阿爸伊村|アバイ村",
  "sokcho-market": "속초 중앙시장|Sokcho Market|束草中央市场|束草中央市場",
  sinheungsa: "신흥사|Sinheungsa Temple|新兴寺|新興寺",
  gwongeumseong: "권금성 케이블카|the Gwongeumseong cable car|权金城缆车|権金城ケーブルカー",
  heundeulbawi: "흔들바위|the Rocking Rock|摇摇石|フンドゥルバウィ",
  naksansa: "낙산사|Naksansa Temple|洛山寺|洛山寺",
  "jukdo-beach": "죽도해변|Jukdo Beach|竹岛海滩|竹島海岸",
  jukdojeong: "죽도 전망대|the Jukdo lookout|竹岛瞭望台|竹島展望台",
  sodol: "소돌 아들바위|Sodol Adeul Rock|牛岩儿子岩|ソドル・アドゥル岩",
  "anmok-coffee": "안목 커피거리|Anmok Coffee Street|安木咖啡街|安木コーヒー通り",
  imyeonggwan: "임영관|Imyeonggwan|临瀛馆|臨瀛館",
  "jeongdongjin-station": "정동진|Jeongdongjin|正东津|正東津",
  badabuchae: "바다부채길|the Badabuchae sea trail|海扇路|パダブチェキル",
  gwandeokjeong: "관덕정|Gwandeokjeong|观德亭|観徳亭",
  "dongmun-market": "동문시장|Dongmun Market|东门市场|東門市場",
  "sinchang-windmills": "신창 풍차해안|the Sinchang windmill coast|新昌风车海岸|新昌風車海岸",
  "jeju-moca": "제주현대미술관|the Jeju Museum of Contemporary Art|济州现代美术馆|済州現代美術館",
  sanbanggulsa: "산방산|Sanbangsan|山房山|山房山",
  yongmeori: "용머리해안|Yongmeori Coast|龙头海岸|ヨンモリ海岸",
  songaksan: "송악산|Songaksan|松岳山|松岳山",
  "cheonjeyeon-falls": "천제연폭포|Cheonjeyeon Falls|天帝渊瀑布|天帝淵瀑布",
  jusangjeolli: "주상절리|the Jusangjeolli cliffs|柱状节理|柱状節理",
  saeyeongyo: "새연교|Saeyeongyo Bridge|新缘桥|セヨン橋",
  "lee-jungseop-street": "이중섭거리|Lee Jung-seop Street|李仲燮街|李仲燮通り",
  "olle-market": "올레시장|Olle Market|偶来市场|オルレ市場",
  "wimi-camellia": "위미 동백군락|the Wimi camellias|为美山茶花林|為美の椿林",
  udobong: "우도봉|Udobong Peak|牛岛峰|牛島峰",
  "seobin-baeksa": "서빈백사|Seobin Baeksa Beach|西滨白沙|西浜白沙",
  "hamdeok-beach": "함덕해수욕장|Hamdeok Beach|咸德海滩|咸徳海水浴場",
  ecoland: "에코랜드 기차|the Ecoland train|Ecoland 小火车|エコランドの汽車",
  "v-mmca": "국립현대미술관|the MMCA Seoul|国立现代美术馆|国立現代美術館",
  "v-palacemuseum": "국립고궁박물관|the National Palace Museum|国立古宫博物馆|国立古宮博物館",
  "v-sema": "서울시립미술관|the Seoul Museum of Art|首尔市立美术馆|ソウル市立美術館",
  "v-warmemorial": "전쟁기념관|the War Memorial of Korea|战争纪念馆|戦争記念館",
  "v-leeum": "리움미술관|the Leeum Museum|LEEUM 美术馆|リウム美術館",
  "hannam-leeum": "리움미술관|the Leeum Museum|LEEUM 美术馆|リウム美術館",
  "v-soma": "소마미술관|the SOMA Museum|SOMA 美术馆|SOMA美術館",
  "v-sac": "예술의전당|the Seoul Arts Center|艺术殿堂|芸術の殿堂",
  "v-gugak": "국립국악원|the National Gugak Center|国立国乐院|国立国楽院",
  "v-nmk": "국립중앙박물관|the National Museum of Korea|国立中央博物馆|国立中央博物館",
};

const PLANS: Record<string, string[]> = {
  // ── 서울
  gyeongbok: [
    "first v:gyeongbokgung l:seochon pgc:bukchon x:insadong w:cheonggye-plaza",
    "history v:changdeokgung v:changgyeonggung l:ikseondong v:jongmyo w:seosulla-gil",
    "photo v:gwanghwamun-square p:gyeonghoeru p:hyangwonjeong l:samcheong p:bukchon",
    "rain m:v-palacemuseum l:samcheong m:v-mmca g:insadong c:ikseondong",
    "night c:samcheong g:insadong v:jogyesa d:ikseondong n:cheonggye-plaza",
  ],
  jongno: [
    "first v:bosingak v:tapgol-park l:fs-agu w:seosulla-gil c:ikseondong w:cheonggye-plaza",
    "night v:jongmyo c:seosulla-gil p:sewoon-rooftop d:euljiro-alley a:nogari-alley",
    "food l:fs-naengmyeon c:euljiro-alley p:sewoon-rooftop s:gwangjang w:cheonggye-plaza",
    "shop g:insadong l:ikseondong b:gwangjang c:euljiro-alley",
  ],
  myeongdong: [
    "first v:deoksugung x:seoul-plaza l:fs-kalguksu b:myeongdong-street r:namsan-cable n:nseoultower",
    "shop b:namdaemun l:fs-galchi v:sungnyemun bs:myeongdong-street",
    "history v:deoksugung m:v-sema l:fs-kalguksu v:cathedral v:namsangol",
    "walk v:namsangol w:namsan-trail p:nseoultower c:haebangchon",
    "rain m:v-sema l:myeongdong-street v:cathedral b:myeongdong-street e:v-myeongdongtheater",
  ],
  dongdaemun: [
    "first v:heunginjimun l:gwangjang w:cheonggyecheon m:ddp n:naksan",
    "photo l:fs-fish p:ihwa p:naksan v:heunginjimun n:ddp",
    "food s:gwangjang w:cheonggyecheon m:ddp d:fs-dakhanmari",
    "shop b:dongmyo-market v:dongmyo-shrine l:fs-dakhanmari b:dongdaemun-fashion n:ddp",
  ],
  hongdae: [
    "first w:gyeongui-path l:yeonnam-food c:yeontral be:hongdae-street",
    "walk w:yeontral c:yeonnam-food w:gyeongui-path s:mangwon-market t:mangwon-park",
    "night c:yeontral m:sangsang d:yeonnam-food e:hongdae-street",
    "shop b:hongdae-street l:yeonnam-food g:sangsang c:yeontral",
  ],
  seongsu: [
    "first w:seoulforest v:understand l:seongsu-cafe b:seongsu-popup",
    "shop b:seongsu-popup lc:seongsu-cafe b:understand w:seoulforest",
    "nature j:seoulforest c:seongsu-cafe v:jabeolle t:ttukseom-park",
  ],
  jamsil: [
    "first w:seokchon l:songridan b:lwt-mall t:lotte-tower",
    "kids k:lwt-aquarium l:lwt-mall k:lotte-world w:seokchon",
    "food s:bangi-market w:seokchon c:hosudan d:songridan",
    "rain k:lwt-aquarium l:lwt-mall m:lwt-museum b:lwt-avenuel",
    "night k:lotte-world w:seokchon d:songridan n:lotte-tower",
  ],
  yeouido: [
    "first lb:thehyundai w:yeouido-park r:seoul-dal t:hangang-park",
    "active z:yeouido-bike j:hangang-park w:yeouido-park c:thehyundai",
    "night c:thehyundai w:yeouido-park d:thehyundai r:hangang-cruise",
    "rain lbc:thehyundai e:v-kbshall",
  ],
  yongsan: [
    "first m:v-nmk l:yongridan m:v-warmemorial d:itaewon",
    "art m:v-nmk l:yongridan m:v-leeum c:hannam-street",
    "food l:fs-daegutang c:yongridan m:v-warmemorial d:fs-itaewon n:haebangchon",
    "walk w:t970636 m:v-nmk c:yongridan b:itaewon",
  ],
  sac: [
    "art ml:v-sac m:t3058180 m:t130125 e:v-gugak",
    "nature h:t2779508 v:t300076 l:v-sac m:t3058180",
    "night m:t3058180 c:v-sac e:v-gugak",
  ],
  olympic: [
    "first v:peace-gate p:olympic-park v:mongchon l:fs-bangi m:v-soma",
    "history m:t1916296 v:mongchon p:olympic-park l:fs-bangi",
    "kids m:t130274 j:t2761797 v:mongchon c:songridan",
    "night p:t2758192 w:olympic-park d:fs-bangi e:v-kspo",
  ],
  inwangsan: [
    "first l:tongin-market v:seochon m:yundongju v:cheongun-library t:inwangsan",
    "hike h:inwangsan v:cheongun-library m:yundongju l:tongin-market c:seochon",
    "photo l:tongin-market p:cheongun-library m:yundongju c:seochon",
    "history v:gyeongbokgung l:tongin-market w:seochon m:yundongju",
  ],
  bukhansan: [
    "hike x:ui-plaza v:doseonsa p:insubong h:baegundae d:ui-plaza",
    "walk v:april19-cemetery w:dullegil-sonamu l:ui-plaza",
    "history h:bukhansanseong l:eunpyeong-hanok v:jingwansa",
  ],
  eunpyeong: [
    "first m:eunpyeong-hanok-museum pl:eunpyeong-hanok v:jingwansa",
    "walk w:dullegil-naesi l:eunpyeong-hanok v:jingwansa v:samcheonsa",
    "hike h:bukhansanseong l:eunpyeong-hanok v:jingwansa c:eunpyeong-hanok",
  ],
  banpo: [
    "shop b:goto-mall l:t1221790 w:t753983 n:sebitseom",
    "night~4-10 b:goto-mall d:t1221790 w:t753983 n:rainbow-fountain",
    "active z:banpo-bike w:t753983 c:sebitseom",
    "walk c:sebitseom w:t753983 w:jw-park d:garosugil",
  ],
  ttukseom: [
    "first v:jabeolle w:ttukseom-park l:seongsu-cafe w:seoulforest",
    "sunset c:jabeolle t:ttukseom-park d:seongsu-cafe",
    "active~5-9 k:t2743751 j:ttukseom-park v:jabeolle",
  ],
  mangwon: [
    "food s:mangwon-market b:t2907085 v:t2661506 t:mangwon-park",
    "kids v:t2661506 j:mangwon-park l:mangwon-market",
    "walk l:mangwon-market w:mangwon-park v:t126528 t:t2661405",
  ],
  coex: [
    "first v:bongeunsa bl:coex p:coex-wave v:seonjeongneung",
    "rain p:coex k:coex-aquarium l:parnas-mall b:hyundai-trade",
    "art m:posco-art l:parnas-mall m:myart-museum e:kous",
    "night v:seonjeongneung b:coex d:parnas-mall n:coex-wave",
  ],
  haebangchon: [
    "first m:noksapyeong-garden l:gyeongnidan w:namsan-botanical b:sinheung-market n:haebangchon",
    "walk w:namsan-botanical l:gyeongnidan v:bugundang-park v:seoul-mosque c:itaewon",
    "night c:sinheung-market t:haebangchon d:gyeongnidan a:itaewon",
  ],
  cheongdam: [
    "first wl:dosan-park b:apgujeong-rodeo p:cheongdam-luxury c:garosugil",
    "shop b:galleria-luxury l:apgujeong-rodeo b:cheongdam-luxury b:garosugil",
    "art m:v-songeun l:dosan-park c:apgujeong-rodeo b:garosugil",
  ],
  hannam: [
    "art m:hannam-leeum l:hannam-street m:hyundaicard-music e:v-bluesquare",
    "walk c:hannam-street v:seoul-mosque m:hannam-leeum n:maebongsan-view",
    "shop bl:hannam-street m:hyundaicard-music c:itaewon",
  ],
  jamwon: [
    "first bl:garosugil w:jw-park t:t2718257",
    "walk w:jw-park w:t753983 c:sebitseom",
    "night c:garosugil w:jw-park d:garosugil n:t2718257",
  ],
  gwangnaru: [
    "nature w:t814195 z:t3065938 l:t2741602 o:t1366921",
    "food s:t2741571 w:t250252 d:t2741602",
    "art m:t3085292 w:t2773297 n:t1366921",
  ],
  yanghwa: [
    "nature w:t2661405 j:t1059877 v:t126528 s:mangwon-market",
    "history v:t126938 v:t126528 l:mangwon-market w:t2661405",
    "sunset s:mangwon-market w:t126528 t:t2661405",
  ],
  nanji: [
    "nature m:t1845410 w:t2720179 o:t2654607 w:t2733971",
    "sunset s:mangwon-market w:t2720179 t:t2654607",
    "kids m:t1845410 j:t2759900 w:t2784060 v:t2661506",
  ],
  gangseo: [
    "nature z:t2733968 w:t809490 v:t337422 w:t3076147",
    "kids m:t3304115 j:t3076147 w:t809490",
  ],
  // ── 부산
  haeundae: [
    "first w:dongbaekseom l:haeundae-market w:haeundae-beach t:busan-x-the-sky n:the-bay-101",
    "walk w:haeundae-beach l:haeundae-market r:blueline-park c:cheongsapo",
    "food l:haeundae-market c:t2783306 w:haeundae-beach n:the-bay-101",
    "kids k:t229912 l:haeundae-market o:busan-x-the-sky w:haeundae-beach",
  ],
  dalmaji: [
    "first r:blueline-park o:t2607943 l:cheongsapo w:t2381567 c:t126674",
    "walk w:t2822343 o:t2607943 l:cheongsapo c:t126674",
    "sunrise u:cheongsapo o:t2607943 r:blueline-park c:t126674",
  ],
  songjeong: [
    "active yl:songjeong-beach w:t129597 r:blueline-park",
    "first w:songjeong-beach w:t129597 l:songjeong-beach v:yonggungsa",
    "sunrise u:t129597 c:songjeong-beach w:t2822343",
  ],
  osiria: [
    "first v:yonggungsa m:t130606 w:t2782658 k:lotteworld-busan",
    "kids m:t2385666 r:t2727468 k:lotteworld-busan",
    "sunrise u:t2784336 v:yonggungsa w:t2782658",
  ],
  gwangalli: [
    "first v:t3416331 lw:gwangalli-beach c:t2862152 n:gwangan-bridge",
    "night c:t2862152 t:millak-park d:t132493 n:gwangalli-beach",
    "food c:t3033447 w:gwangalli-beach d:t132493 n:millak-park",
    "active~5-9 k:t4180739 l:gwangalli-beach c:t2862152 n:gwangan-bridge",
  ],
  centum: [
    "rain bl:shinsegae-centum f:t702551 e:busan-cinema-center",
    "kids k:t1019616 l:shinsegae-centum r:t2705325 n:busan-cinema-center",
    "night bd:shinsegae-centum n:busan-cinema-center w:millak-park",
  ],
  igidae: [
    "walk o:oryukdo-skywalk w:t2870289 w:igidae l:t2788365",
    "photo p:t2870289 o:oryukdo-skywalk l:t2788365 n:gwangalli-beach",
  ],
  seomyeon: [
    "first w:busan-citizens-park l:t2763900 b:t132185 c:jeonpo-cafe",
    "food s:t132188 c:jeonpo-cafe b:t2994179 d:t2763900",
    "shop b:t132185 l:t2763900 b:t3014436 c:jeonpo-cafe",
  ],
  busanstation: [
    "first l:busan-chinatown v:choryang-ibagu o:t1942245 c:t1945300 n:t3426656",
    "food s:t2869135 v:choryang-ibagu l:busan-chinatown w:t3426656",
    "photo p:t1942337 p:choryang-ibagu o:t1942245 n:t2656194",
  ],
  nampo: [
    "first v:jagalchi s:biff-square b:gukje-market c:bosu-books n:busan-tower",
    "food l:jagalchi b:gukje-market s:biff-square s:bupyeong-market",
    "history m:t1608530 v:bosu-books l:gukje-market o:busan-tower",
  ],
  gamcheon: [
    "first pgc:gamcheon v:t2760699 o:t2721158 d:jagalchi",
    "history m:t1608530 v:t2760699 lpc:gamcheon",
  ],
  songdo: [
    "first r:songdo-cablecar w:t2684738 l:songdo-beach w:t2557807",
    "walk w:t2557807 l:songdo-beach w:t2784356 w:t2684738",
    "sunset r:songdo-cablecar w:t2557807 t:songdo-beach d:jagalchi",
  ],
  yeongdo: [
    "first w:t252561 p:t2606221 pc:huinnyeoul l:t1942298",
    "sunset c:huinnyeoul p:t2606221 w:t252561 t:t252564",
    "sea p:huinnyeoul l:t1942298 w:taejongdae o:t129157",
  ],
  taejongdae: [
    "first w:taejongdae v:t1608751 o:t129157 l:t2785289",
    "sea o:t2785289 w:taejongdae o:t129157 c:huinnyeoul",
  ],
  dongnae: [
    "first v:dongnae-eupseong m:t130145 l:t3083333 f:dongnae-oncheon",
    "hike h:geumgang-park l:t3083333 f:t127419",
    "history v:t1607360 m:t130145 w:dongnae-eupseong l:t3083333",
  ],
  beomeosa: [
    "first v:beomeosa m:t2554111 v:t1607163 f:dongnae-oncheon",
    "hike v:beomeosa h:t1607163 l:t3083333 f:t127419",
  ],
  dadaepo: [
    "sunset w:molundae w:t3027228 t:dadaepo-beach",
    "nature o:t2733473 l:dadaepo-beach w:molundae t:dadaepo-beach",
    "night~4-10 w:molundae d:dadaepo-beach n:t769761",
  ],
  // ── 강원 동해안
  hwajinpo: [
    "first v:hwajinpo-castle v:t529498 w:hwajinpo-beach m:t2791407 l:t2720146",
    "nature w:t2782565 o:hwajinpo-castle w:hwajinpo-beach l:t2720146",
  ],
  songjiho: [
    "first v:wanggok o:t925616 l:t2774697 p:t127570 w:songjiho-beach",
    "walk w:t3022828 v:wanggok o:t4287990 w:songjiho-beach",
  ],
  cheonggan: [
    "first o:cheonggan-jeong w:t126789 l:t2735384 c:t125686",
    "sunrise u:cheonggan-jeong w:t126789 l:t2776844 c:t125686",
  ],
  abai: [
    "first s:sokcho-market r:t129468 l:abai-village o:yeonggeumjeong o:t128803",
    "walk w:t127565 l:sokcho-market r:t129468 v:abai-village",
    "sunrise u:yeonggeumjeong o:t128803 l:t129454 b:sokcho-market",
  ],
  sokcho: [
    "first w:sokcho-beach r:t2814180 l:daepo-port w:t2549932",
    "food w:sokcho-beach w:t2549932 l:daepo-port s:t3041101",
    "sunrise u:sokcho-beach r:t2814180 w:t2549932 l:daepo-port",
  ],
  ulsanbawi: [
    "hike v:sinheungsa p:heundeulbawi h:ulsanbawi d:daepo-port",
    "walk v:sinheungsa o:heundeulbawi l:t4065554 r:gwongeumseong",
  ],
  seorak: [
    "first v:sinheungsa r:gwongeumseong l:t4065554 w:biseondae",
    "nature w:t125674 h:t125671 l:t4065554 r:gwongeumseong",
    "hike v:sinheungsa w:biseondae h:t125730 d:daepo-port",
  ],
  gongryong: [
    "hike v:sinheungsa w:biseondae h:t125730 w:t125680",
    "walk v:sinheungsa w:biseondae w:t125680 l:t4065554",
  ],
  osaek: [
    "first v:osaek-spring w:jujeongol p:t2773573 f:t127952",
    "walk w:jujeongol v:t2717271 l:osaek-spring",
  ],
  naksan: [
    "first v:naksansa v:t127528 l:t2714816 w:naksan-beach",
    "sunrise u:t125795 v:naksansa c:naksan-beach",
  ],
  hajodae: [
    "first o:hajodae p:t129594 l:hajodae-beach c:t2501905",
    "active~5-10 y:t2501905 l:hajodae-beach w:t2710732 o:hajodae",
    "sunrise u:hajodae w:t2710732 c:t2501905",
  ],
  jukdo: [
    "active y:jukdo-beach l:t3041749 o:jukdojeong c:t3041749",
    "first o:jukdojeong w:t2704932 l:t3041749 v:t129593",
    "sunrise u:jukdojeong v:t129593 c:t3041749",
  ],
  jumunjin: [
    "first o:t129179 l:jumunjin-market b:t132775 p:sodol",
    "photo p:t2638566 w:t125699 l:jumunjin-market p:sodol",
    "sunrise u:sodol w:t125699 l:t2776853",
  ],
  gyeongpo: [
    "first v:ojukheon l:t264370 v:gyeongpodae w:gyeongpo-beach c:anmok-coffee",
    "history v:ojukheon v:seongyojang v:gyeongpodae l:t264370 v:t2773086",
    "nature w:t2717933 w:t127975 l:t264370 w:gyeongpo-beach",
  ],
  anmok: [
    "first o:t585522 l:t264370 w:t125694 c:anmok-coffee",
    "sunrise u:t2706354 c:anmok-coffee w:t1913089",
    "food l:t264370 p:t2721544 c:anmok-coffee s:gangneung-market",
  ],
  gangneung: [
    "first v:imyeonggwan s:gangneung-market w:t2588752 c:t2628994",
    "history v:t125787 v:imyeonggwan l:gangneung-market w:t2628994",
    "night w:t2588752 s:gangneung-market a:t2628967",
  ],
  jeongdongjin: [
    "sunrise u:jeongdongjin-station m:t130878 w:t128721 w:badabuchae",
    "first o:jeongdongjin-station r:t2396259 m:t130878 w:badabuchae",
    "art v:t125766 m:t127951 w:t128721 o:jeongdongjin-station",
  ],
  // ── 제주
  "jeju-oldtown": [
    "first v:gwandeokjeong l:dongmun-market w:yongyeon o:yongduam d:heukdwaeji-street",
    "history m:jeju-folk-museum v:samseonghyeol l:dongmun-market v:gwandeokjeong",
    "night t:sarabong d:heukdwaeji-street s:dongmun-market",
  ],
  iho: [
    "first w:t2794676 o:dodubong l:t2794659 t:iho-horse-lighthouse",
    "photo p:t2794676 p:dodubong c:iho-beach p:iho-horse-lighthouse",
  ],
  aewol: [
    "first l:gwakji-beach w:handam-trail c:t3056625",
    "sunset w:gwakji-beach c:t3056625 t:handam-trail",
    "active~6-9 k:t3037977 l:t3056625 w:handam-trail",
  ],
  hyeopjae: [
    "first v:hallim-park l:hyeopjae-beach v:t127860 t:geumneung-beach",
    "nature r:t2799740 w:t127529 s:t2765334 w:hyeopjae-beach",
  ],
  sinchang: [
    "sunset v:t2765233 w:t2742267 t:sinchang-windmills",
    "first p:sinchang-windmills l:t2742267 v:t2765233 o:suwolbong",
  ],
  suwolbong: [
    "first w:t3056663 o:suwolbong l:t2792595 r:t3057180",
    "sunset h:t2704703 l:t2792595 w:t3056663 t:suwolbong",
  ],
  jeoji: [
    "art m:jeju-moca m:t2713583 c:t2765268 m:t2933508",
    "nature w:hwansang-forest v:spirited-garden l:t2765268 h:t1351196",
  ],
  osulloc: [
    "first p:t128150 mc:osulloc m:aerospace-museum",
    "kids m:aerospace-museum c:osulloc k:t2562214",
    "nature w:hwansang-forest c:osulloc p:t128150",
  ],
  bangju: [
    "first v:bangju-church m:bonte-museum w:camellia-hill",
    "photo p:camellia-hill p:bangju-church c:bonte-museum",
  ],
  sanbang: [
    "first v:sanbanggulsa w:yongmeori l:sagye-beach p:t2742301",
    "sea r:t2740056 w:yongmeori l:sagye-beach f:t128555",
  ],
  songaksan: [
    "walk w:songaksan l:songaksan v:alddreu t:sagye-beach",
    "history v:alddreu v:t2715651 v:t2765245 w:songaksan",
    "sea r:t128802 l:songaksan w:songaksan",
  ],
  jungmun: [
    "first p:jusangjeolli v:cheonjeyeon-falls l:t127492 v:yeomiji w:saekdal-beach",
    "rain m:t130317 l:t127492 v:yeomiji m:t1737497",
    "walk w:t2662743 w:saekdal-beach p:t2858445 t:jusangjeolli",
  ],
  hallasan: ["hike h:baengnokdam d:olle-market", "nature h:witse-oreum d:olle-market"],
  seogwipo: [
    "first v:cheonjiyeon-falls w:saeyeongyo l:olle-market v:lee-jungseop-street o:jeongbang-falls",
    "walk w:oedolgae p:t3013310 l:olle-market c:lee-jungseop-street",
    "night c:lee-jungseop-street s:olle-market v:cheonjiyeon-falls n:saeyeongyo",
  ],
  soesokkak: [
    "first vk:soesokkak l:t2738742 h:t1918417",
    "sea w:soesokkak l:t2738742 o:jeongbang-falls s:olle-market",
  ],
  namwon: [
    "photo~12-2 p:wimi-camellia p:t2806115 l:t2740129 w:keuneong",
    "walk w:keuneong l:t2740129 w:t2781386 v:soesokkak",
  ],
  pyoseon: [
    "first v:jeju-folk-village l:t2704447 w:pyoseon-beach",
    "sea w:pyoseon-beach l:t2704447 o:t3026734 v:seongeup-village",
  ],
  seongeup: [
    "first vl:seongeup-village v:t1621147 h:t2704351",
    "nature p:t3009659 p:t3008392 l:seongeup-village w:pyoseon-beach",
  ],
  seopjikoji: [
    "first k:aqua-planet l:t126447 w:seopjikoji c:t2778809",
    "art m:t2717330 c:t2778809 w:seopjikoji o:gwangchigi",
  ],
  seongsan: [
    "sunrise u:gwangchigi h:seongsan-ilchulbong v:t770036 l:t2742256",
    "first h:seongsan-ilchulbong v:t770036 l:t2742256 p:gwangchigi",
    "photo~2-4 p:t3081317 p:gwangchigi w:seopjikoji",
  ],
  udo: [
    "first h:udobong o:t598635 l:hagosudong w:seobin-baeksa",
    "art m:t2811110 h:udobong l:hagosudong c:seobin-baeksa",
  ],
  sehwa: [
    "first m:t130857 l:sehwa-beach c:t2723555 w:bijarim",
    "sea w:sehwa-beach c:t2723555 w:woljeong-beach",
  ],
  woljeong: [
    "first k:t127046 l:woljeong-beach p:t2738701",
    "sea cw:woljeong-beach p:t2738701 l:sehwa-beach",
    "active~6-9 k:t2498717 l:woljeong-beach p:t2738701",
  ],
  bijarim: [
    "first w:bijarim r:t2705373 h:yongnuni",
    "sunset w:bijarim h:darangswi t:yongnuni",
    "kids k:t1329201 r:t2705373 w:bijarim",
  ],
  jeolmul: [
    "nature w:jeolmul v:t1672315 l:t128443 v:stone-park",
    "kids r:ecoland l:t128443 m:stone-park",
  ],
  hamdeok: [
    "first wl:hamdeok-beach w:t2738671 m:t3061676",
    "sunset m:t128777 c:hamdeok-beach t:t2738671",
  ],
};

export interface PlanStep {
  id: string;
  area: string;
  lat: number;
  lon: number;
  name: L10n;
  roles: string[];
  /** 지금 지역 지도 안에 있나 (아니면 그 지역을 열어야 보임) */
  inside: boolean;
}
export interface DayPlan {
  id: string;
  area: string;
  theme: PlanTheme;
  steps: PlanStep[];
  /** 이 달에만 (예: 4~10월) */
  months?: [number, number];
}

const four = (s: string): L10n => {
  const [ko, en, zh, ja] = s.split("|");
  return { ko, en, zh, ja };
};
const bare = (n: L10n): L10n => {
  const f = (s: string) => s.replace(/\s*[(（][^)）]*[)）]\s*/g, "").trim() || s;
  return { ko: f(n.ko), en: f(n.en), zh: f(n.zh), ja: f(n.ja) };
};
const SPOT = spots as unknown as Record<string, [number, number, string, string, string, string, string]>;
type Spot = { area: string; lat: number; lon: number; name: L10n };
function find(id: string): Spot | null {
  const nm = SHORT[id] ? four(SHORT[id]) : null;
  const t = SPOT[id];
  if (t) return { lat: t[0], lon: t[1], area: t[2], name: { ko: t[3], en: t[4], zh: t[5], ja: t[6] } };
  if (id.startsWith("v-")) {
    const v = VENUES.find((x) => `v-${x.id}` === id);
    const at = v && AREAS.find((a) => v.lat >= a.bbox[0] && v.lon >= a.bbox[1] && v.lat <= a.bbox[2] && v.lon <= a.bbox[3]);
    return v ? { lat: v.lat, lon: v.lon, area: at?.id ?? "", name: nm ?? bare(v.name) } : null;
  }
  if (id.startsWith("fs-")) {
    const f = FOOD_STREETS.find((x) => x.id === id);
    return f ? { lat: f.lat, lon: f.lon, area: streetArea(f) ?? "", name: nm ?? bare(f.name) } : null;
  }
  const p = PLACES.find((x) => x.id === id);
  return p ? { lat: p.lat, lon: p.lon, area: p.area, name: nm ?? bare(p.name) } : null;
}

const memo = new Map<string, DayPlan[]>();
/** 이 지역에 미리 써 둔 추천 모두 */
export function dayPlans(area: string): DayPlan[] {
  const had = memo.get(area);
  if (had) return had;
  const b = getArea(area).bbox;
  const out = (PLANS[area] ?? []).map((line, i): DayPlan => {
    const [head, ...rest] = line.split(" ");
    const [theme, mon] = head.split("~");
    const steps = rest.flatMap((w): PlanStep[] => {
      const k = w.indexOf(":"), id = w.slice(k + 1), s = find(id);
      if (!s) return [];
      const inside = s.lat >= b[0] && s.lon >= b[1] && s.lat <= b[2] && s.lon <= b[3];
      return [{ id, ...s, area: inside ? area : s.area, roles: [...w.slice(0, k)], inside }];
    });
    return { id: `plan-${area}-${i}`, area, theme: theme as PlanTheme, steps, ...(mon ? { months: mon.split("-").map(Number) as [number, number] } : {}) };
  });
  memo.set(area, out);
  return out;
}

const fill = (s: string, name: string, l: Locale) => (l === "ko" ? s.replace("{o}", josa(name, "을", "를")).replace("{n}", name) : s.replace("{n}", name));
/** 이름 여럿 잇기: 창덕궁과 창경궁 · A and B · A和B · AとB */
const both = (n: string[], l: Locale) => n.reduce((a, b) => (l === "ko" ? `${josa(a, "과", "와")} ${b}` : l === "en" ? `${a} and ${b}` : l === "zh" ? `${a}和${b}` : `${a}と${b}`));
/** 미리 써 둔 문장에 장소 이름을 끼운 한 문장. 같은 일을 이어서 하는 곳은 묶어 말함 */
export function planSay(p: DayPlan, l: Locale): string {
  const seg: { n: string[]; roles: string[] }[] = [];
  p.steps.forEach((st, i) => {
    const had = seg[seg.length - 1];
    if (had && i < p.steps.length - 1 && had.n.length < 2 && had.roles.join("") === st.roles.join("") && st.roles.length === 1 && st.roles[0] !== "x") had.n.push(st.name[l]);
    else seg.push({ n: [st.name[l]], roles: st.roles });
  });
  let out = "";
  seg.forEach(({ n, roles }, i) => {
    const last = i === seg.length - 1, one = roles.length === 1, name = both(n, l);
    const parts = roles.map((r, k) => (k ? (AGAIN[r]?.[l] ?? fill(ROLE[r].mid[l], name, l)) : fill((last && one ? ROLE[r].end : ROLE[r].mid)[l], name, l)));
    // '~을 지나'(x) 다음엔 쉼표 없이
    const cut = !i ? "" : l === "ko" ? (seg[i - 1].roles.join("") === "x" ? " " : ", ") : l === "en" ? ", " : l === "zh" ? "，" : "、";
    if (l === "ko") {
      const s = parts.join(" ");
      out += cut + (i ? "" : "먼저 ") + (!last ? s : one ? `${s}${batchim(s) === 1 ? "으로" : "로"} 마무리하는 코스를 추천해요.` : `${s.replace(/고$/, "는")} 코스를 추천해요.`);
    } else if (l === "en") {
      const s = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
      out += cut + (!i ? `First, ${s}` : last ? (one ? `and finish with ${s}.` : `and finally ${s}.`) : i === 1 ? `then ${s}` : s);
    } else if (l === "zh") {
      const s = parts.join("、");
      out += cut + (!i ? `推荐先${s}` : last ? `最后${s}。` : s);
    } else {
      const s = parts.join("");
      out += cut + (!i ? `まず${s}` : last ? (one ? `最後は${s}がおすすめです。` : `最後は${s.replace(/て$/, "る")}コースがおすすめです。`) : s);
    }
  });
  return out;
}

const gap = (a: PlanStep, b: PlanStep) => Math.hypot((a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180), (a.lat - b.lat) * 110540) * 1.3;
/**
 * 다음 곳까지: 1.8km 안은 걷기(시속 4km), 멀면 차·대중교통(어림 시속 18km + 기다림 8분).
 * 산에 오르는 날은 4.5km까지 산길로(시속 2.2km쯤) — 백운대에서 우이동까지는 걸어 내려올 수밖에 없음
 */
export function planLegs(p: DayPlan): { m: number; walk: boolean; trail: boolean; min: number }[] {
  return p.steps.slice(1).map((s, i) => {
    const a = p.steps[i], m = gap(a, s), near = p.theme === "hike" ? 4500 : 1800;
    const trail = m <= 4500 && (TRAIL.has(a.id) || TRAIL.has(s.id) || (m <= near && ((a.roles.includes("h") && !DAYLONG[a.id]) || s.roles.includes("h"))));
    const walk = trail || m <= 1800;
    return { m, walk, trail, min: Math.max(1, Math.round(trail ? m / 37 : walk ? m / 67 : m / 300 + 8)) };
  });
}
/** 산속이라 걸어서만 닿는 곳: 인수봉·백운대·흔들바위·비선대·육담폭포·비룡폭포·금강굴·천불동 */
const TRAIL = new Set(["insubong", "baegundae", "heundeulbawi", "biseondae", "t125674", "t125671", "t125730", "t125680"]);
/** 오르내리는 시간까지 넣어 따로 적은 머무는 시간(분) */
const DAYLONG: Record<string, number> = { baengnokdam: 510, "witse-oreum": 240, ulsanbawi: 180, bukhansanseong: 150 };
export const stayOf = (s: PlanStep) => s.roles.reduce((n, r, i) => n + ((r === "h" && DAYLONG[s.id]) || HILL[s.id] || ROLE[r].m) * (i ? 0.7 : 1), 0);
/** 금방 오르는 오름·언덕, 이미 산길로 셈한 봉우리 */
const HILL: Record<string, number> = { baegundae: 40, "seongsan-ilchulbong": 60, udobong: 50, yongnuni: 50, darangswi: 60, t1918417: 40, t1351196: 60, t2704703: 50, t2704351: 60, t2779508: 60, inwangsan: 90, t125730: 40, t1607163: 50, t125671: 40 };
/** 걷는 거리(m)·전체 시간(분, 30분 단위 어림)·중간에 차를 타나 */
export function planStats(p: DayPlan) {
  const legs = planLegs(p);
  const min = legs.reduce((n, x) => n + x.min, 0) + p.steps.reduce((n, s) => n + stayOf(s), 0);
  return { walk: Math.round(legs.filter((x) => x.walk).reduce((n, x) => n + x.m, 0) / 100) * 100, minutes: Math.round(min / 30) * 30, ride: legs.some((x) => !x.walk) };
}

/** 보통 쉬는 요일 (0 일요일 … 6 토요일). 공휴일과 겹치면 바뀔 수 있어 화면엔 '보통'이라고 적음 */
const CLOSED: Record<string, number> = {
  ...Object.fromEntries(["gyeongbokgung", "gyeonghoeru", "hyangwonjeong", "jongmyo"].map((k) => [k, 2])),
  ...Object.fromEntries(
    ["changdeokgung", "changgyeonggung", "deoksugung", "seonjeongneung", "yundongju", "v-sema", "v-warmemorial", "v-leeum", "hannam-leeum", "v-soma", "hyundaicard-music", "eunpyeong-hanok-museum", "t1916296", "t3058180", "t130125", "t1608530", "t130145", "jeju-folk-museum", "jeju-moca", "t2713583", "t2933508", "t130857"].map((k) => [k, 1]),
  ),
  "posco-art": 0,
};
export const closedToday = (p: DayPlan, dow: number) => p.steps.find((s) => CLOSED[s.id] === dow) ?? null;
export const inSeason = (p: DayPlan, month: number) => !p.months || (p.months[0] <= p.months[1] ? month >= p.months[0] && month <= p.months[1] : month >= p.months[0] || month <= p.months[1]);

export interface PlanNow {
  /** 한국 날짜 YYYY-MM-DD · 시각 */
  date: string;
  hour: number;
  wet: boolean; // 비·눈
  /** 이 지역에 처음 온 날인가 */
  fresh: boolean;
}
/** 지금(시간·날씨·요일·철)에 맞는 순서로. 같은 날엔 같은 순서, 날마다 조금씩 바뀜 */
export function plansNow(area: string, now: PlanNow): DayPlan[] {
  const d = new Date(`${now.date}T00:00:00Z`), dow = d.getUTCDay(), month = d.getUTCMonth() + 1, day = Math.floor(d.getTime() / 864e5);
  const all = dayPlans(area);
  const score = (p: DayPlan, i: number) => {
    let s = ((i + day) % Math.max(1, all.length)) * 0.6;
    if (!inSeason(p, month)) s -= 20;
    if (closedToday(p, dow)) s -= 6;
    if (p.theme === "first") s += now.fresh ? 5 : 1;
    if (p.theme === "rain") s += now.wet ? 9 : -2;
    else if (now.wet) s -= p.theme === "hike" || p.theme === "active" ? 6 : 1;
    if ((month <= 2 || month === 12) && p.steps.some((x) => x.roles.includes("j"))) s -= 4; // 겨울 피크닉
    const late = now.hour >= 16;
    if (p.theme === "night") s += late ? 7 : -2;
    if (p.theme === "sunset") s += now.hour >= 12 && now.hour < 18 ? 6 : -1;
    if (p.theme === "sunrise") s += now.hour >= 20 || now.hour < 7 ? 6 : -3;
    if (p.theme === "hike") s += now.hour >= 5 && now.hour < 10 ? 2 : now.hour >= 13 ? -5 : 0;
    return s;
  };
  return all.map((p, i) => ({ p, s: score(p, i) })).sort((a, b) => b.s - a.s).map((x) => x.p);
}

/** 지도 가장자리에서 1.2km 안이면 선을 그 자리까지 그음 (경복궁 지도의 서촌처럼 바로 옆 동네) */
const byEdge = (s: PlanStep, area: string) => {
  const b = getArea(area).bbox, dy = Math.max(b[0] - s.lat, s.lat - b[2], 0) * 110540, dx = Math.max(b[1] - s.lon, s.lon - b[3], 0) * 111320 * Math.cos((s.lat * Math.PI) / 180);
  return Math.hypot(dx, dy) < 1200;
};
/** 지도에 순서대로 그리기: 이 지역 지도와 바로 옆까지만 (더 먼 곳은 패널에서 그 지역을 엶) */
export function planCourse(p: DayPlan): AnyCourse {
  const seen = new Set<string>(), stops: CourseStop[] = [];
  for (const s of p.steps) {
    if (!byEdge(s, p.area) || seen.has(s.id)) continue;
    seen.add(s.id);
    stops.push({ id: s.id, lat: s.lat, lon: s.lon, name: s.name, stay: Math.round(stayOf(s)) });
  }
  const out = p.steps.filter((s) => !byEdge(s, p.area)).map((s) => s.name);
  const tip: L10n | undefined = out.length
    ? {
        ko: `지도 밖에서 이어져요: ${out.map((n) => n.ko).join(" → ")}`,
        en: `Continues off this map: ${out.map((n) => n.en).join(" → ")}`,
        zh: `接着前往地图外：${out.map((n) => n.zh).join(" → ")}`,
        ja: `この地図の外へ続きます：${out.map((n) => n.ja).join(" → ")}`,
      }
    : undefined;
  return { id: p.id, area: p.area, emoji: THEME[p.theme].icon, name: THEME[p.theme].name, kind: "pick", stops, tip };
}
