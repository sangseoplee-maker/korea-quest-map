import { AREAS } from "./areas";
import type { L10n } from "./i18n";

/**
 * 서울 먹자골목 (서울시·관광공사 '서울 먹자골목' 소개를 참고해 직접 정리).
 * 지도 지역 안에 있으면 먹거리 핀으로, 밖이면 검색에서 찾아 지도 앱으로 연결.
 * 관광공사 데이터에 같은 골목이 있으면(tour) 그쪽 상세 설명·사진도 함께 씀.
 * 좌표는 골목 입구 부근 (골목이라 수십 m 차이는 있을 수 있음).
 */
export interface FoodStreet {
  id: string;
  name: L10n;
  desc: L10n;
  lat: number;
  lon: number;
  tour?: string; // 같은 곳의 관광공사 장소 id
}

export const FOOD_STREETS: FoodStreet[] = [
  {
    id: "fs-dakhanmari", tour: "t704507", lat: 37.570294, lon: 127.005852,
    name: { ko: "종로5가 닭한마리골목", en: "Dakhanmari Alley (Jongno 5-ga)", zh: "钟路5街一只鸡胡同", ja: "鍾路5街タッカンマリ横丁" },
    desc: {
      ko: "닭 한 마리를 큰 냄비 육수에 통째로 끓이고, 마지막에 칼국수 사리를 넣어 먹는 골목. 동대문시장 상인들의 끼니에서 시작됐어요.",
      en: "A whole chicken simmered in a big pot of broth, finished with knife-cut noodles. It began as a meal for Dongdaemun market traders.",
      zh: "整只鸡放进大锅高汤里炖煮，最后加入刀削面。起源于东大门市场商人的饭食。",
      ja: "鶏を丸ごと大鍋のスープで煮込み、最後にカルグクスを入れて食べる横丁。東大門市場の商人の食事から始まりました。",
    },
  },
  {
    id: "fs-jokbal", tour: "t699279", lat: 37.56024, lon: 127.005881,
    name: { ko: "장충동 족발골목", en: "Jangchung-dong Jokbal Street", zh: "奖忠洞猪蹄街", ja: "奨忠洞チョッパル通り" },
    desc: {
      ko: "6·25 전쟁 뒤 평안도 출신 실향민이 연 족발집에서 시작된 족발 골목. 밤늦게까지 여는 집이 많아요.",
      en: "Braised pig's trotters street that grew from a shop opened by refugees from the North after the Korean War. Many places stay open late.",
      zh: "源于朝鲜战争后北方失乡民开的猪蹄店，许多店营业到深夜。",
      ja: "朝鮮戦争後、北から避難してきた人が開いた店から始まった豚足通り。夜遅くまで開いている店が多いです。",
    },
  },
  {
    id: "fs-tteokbokki", tour: "t699249", lat: 37.563144, lon: 127.01474,
    name: { ko: "신당동 떡볶이골목", en: "Sindang-dong Tteokbokki Town", zh: "新堂洞炒年糕街", ja: "新堂洞トッポッキ横丁" },
    desc: {
      ko: "1950년대부터 이어진 즉석 떡볶이의 발상지. 라면·쫄면·만두 같은 사리를 골라 식탁에서 끓여 먹어요.",
      en: "Birthplace of 'instant' tteokbokki since the 1950s — pick add-ons like ramen, chewy noodles or dumplings and cook it at your table.",
      zh: "自1950年代起的即煮炒年糕发源地。可选拉面、筋面、饺子等配料，在桌上边煮边吃。",
      ja: "1950年代から続く即席トッポッキ発祥の地。ラーメン・チョルミョン・餃子などのサリを選び、テーブルで煮て食べます。",
    },
  },
  {
    id: "fs-fish", lat: 37.5707, lon: 127.0032,
    name: { ko: "종로 생선구이골목", en: "Jongno Grilled Fish Alley", zh: "钟路烤鱼胡同", ja: "鍾路焼き魚横丁" },
    desc: {
      ko: "고등어·삼치·꽁치를 연탄불에 구워 백반으로 내는 골목. 동대문 쇼핑 전후 식사로 좋아요.",
      en: "Mackerel, Spanish mackerel and saury grilled over coal briquettes and served as a set meal — a good stop before or after Dongdaemun shopping.",
      zh: "用煤球火烤青花鱼、鲅鱼、秋刀鱼，配米饭小菜的套餐胡同。适合东大门购物前后用餐。",
      ja: "サバ・サワラ・サンマを練炭で焼いて定食で出す横丁。東大門ショッピングの前後の食事にぴったり。",
    },
  },
  {
    id: "fs-naengmyeon", lat: 37.5646, lon: 126.9995,
    name: { ko: "오장동 함흥냉면거리", en: "Ojang-dong Hamheung Naengmyeon Street", zh: "五壮洞咸兴冷面街", ja: "五壮洞咸興冷麺通り" },
    desc: {
      ko: "6·25 전쟁 뒤 함경도 실향민들이 연 냉면집이 모인 거리. 고구마 전분으로 만든 질긴 면의 비빔냉면·회냉면이 대표예요.",
      en: "Cold noodle shops opened by refugees from Hamgyeong Province after the Korean War. Try spicy bibim or raw-fish naengmyeon with chewy sweet-potato noodles.",
      zh: "朝鲜战争后咸镜道失乡民开的冷面店聚集的街道。代表是红薯淀粉面的拌冷面和生鱼冷面。",
      ja: "朝鮮戦争後、咸鏡道出身の人々が開いた冷麺店が集まる通り。サツマイモでんぷんのコシの強い麺のビビン冷麺・フェ冷麺が名物。",
    },
  },
  {
    id: "fs-golbaengi", lat: 37.5656, lon: 126.9899, // OSM 을지로골뱅이골목·영락골뱅이
    name: { ko: "을지로 골뱅이골목", en: "Euljiro Sea Snail Alley", zh: "乙支路海螺胡同", ja: "乙支路ツブ貝横丁" },
    desc: {
      ko: "1960년대 말부터 이어진 골뱅이무침 골목. 파채와 매콤한 양념에 쥐포·대구포를 곁들여 먹어요.",
      en: "Since the late 1960s: spicy sea snail salad with shredded green onion and dried fish — a classic with beer.",
      zh: "1960年代末延续至今的凉拌海螺胡同，配葱丝、辣酱和鱼干。",
      ja: "1960年代末から続くツブ貝和え横丁。白髪ネギと辛いタレに干し魚を添えて。",
    },
  },
  {
    id: "fs-galchi", tour: "t748018", lat: 37.559676, lon: 126.976925,
    name: { ko: "남대문 갈치조림골목", en: "Namdaemun Braised Cutlassfish Alley", zh: "南大门炖带鱼胡同", ja: "南大門タチウオ煮付け横丁" },
    desc: {
      ko: "남대문시장 안 40년 넘은 갈치조림 골목. 무와 함께 매콤하게 조려 냄비째 나와요.",
      en: "A 40-year-old alley in Namdaemun Market serving cutlassfish braised spicy with radish, brought to the table in the pot.",
      zh: "南大门市场内有40多年历史的炖带鱼胡同，与萝卜一起辣炖，连锅上桌。",
      ja: "南大門市場の中にある40年以上のタチウオ煮付け横丁。大根と一緒に辛く煮て鍋ごと出てきます。",
    },
  },
  {
    id: "fs-kalguksu", lat: 37.5594, lon: 126.9781,
    name: { ko: "남대문 칼국수골목", en: "Namdaemun Kalguksu Alley", zh: "南大门刀削面胡同", ja: "南大門カルグクス横丁" },
    desc: {
      ko: "남대문시장 안 좁은 골목에 칼국수·냉면·보리비빔밥 가게가 늘어서 있어요. 하나 시키면 다른 메뉴를 맛보기로 주는 집이 많아요.",
      en: "Tiny stalls in Namdaemun Market serving knife-cut noodles, cold noodles and barley bibimbap — order one and you often get a taste of another.",
      zh: "南大门市场窄巷里排满刀削面、冷面、大麦拌饭小店。点一样常会送另一样尝尝。",
      ja: "南大門市場の細い路地にカルグクス・冷麺・麦ビビンバの店が並びます。一品頼むと別のメニューを味見で出してくれる店も。",
    },
  },
  {
    id: "fs-agu", tour: "t699222", lat: 37.573177, lon: 126.98829,
    name: { ko: "낙원동 아구찜골목", en: "Nagwon-dong Braised Monkfish Alley", zh: "乐园洞炖鮟鱇鱼胡同", ja: "楽園洞アンコウ蒸し横丁" },
    desc: {
      ko: "1970년대 초 서울에 아귀찜을 처음 알린 골목. 매콤한 아귀찜과 해물찜을 먹고 남은 양념에 밥을 비벼 먹어요.",
      en: "The alley that introduced spicy braised monkfish to Seoul in the early 1970s. Finish by mixing rice into the leftover sauce.",
      zh: "1970年代初把辣炖鮟鱇鱼带到首尔的胡同。吃完再用剩下的酱汁拌饭。",
      ja: "1970年代初めにソウルにアンコウ蒸しを広めた横丁。残ったタレにご飯を混ぜて締めに。",
    },
  },
  {
    id: "fs-daegutang", tour: "t704506", lat: 37.534597, lon: 126.974087,
    name: { ko: "삼각지 대구탕골목", en: "Samgakji Cod Stew Alley", zh: "三角地鳕鱼汤胡同", ja: "三角地タラ鍋横丁" },
    desc: {
      ko: "1979년부터 이어진 대구탕 골목. 콩나물·미나리를 넣어 얼큰하게 끓인 해장국으로 유명해요.",
      en: "Since 1979: spicy cod stew with bean sprouts and water parsley, a favourite hangover cure.",
      zh: "自1979年起的鳕鱼汤胡同，以加入豆芽、水芹的辣味醒酒汤闻名。",
      ja: "1979年から続くタラ鍋横丁。豆もやしとセリを入れたピリ辛のヘジャンクッ（二日酔いスープ）で有名。",
    },
  },
  {
    id: "fs-itaewon", lat: 37.534, lon: 126.9935,
    name: { ko: "이태원 세계음식거리", en: "Itaewon World Food Street", zh: "梨泰院世界美食街", ja: "梨泰院世界グルメ通り" },
    desc: {
      ko: "해밀톤호텔 뒤 골목에 브라질·태국·인도·중동·이탈리아 등 세계 여러 나라 식당이 모여 있어요.",
      en: "Behind the Hamilton Hotel, restaurants from Brazil, Thailand, India, the Middle East, Italy and more line the alleys.",
      zh: "汉密尔顿酒店后面的小巷里聚集着巴西、泰国、印度、中东、意大利等各国餐厅。",
      ja: "ハミルトンホテル裏の路地にブラジル・タイ・インド・中東・イタリアなど世界各国の店が集まっています。",
    },
  },
  // ── 지금 지도 지역 밖 (검색에서 찾아 지도 앱으로)
  {
    id: "fs-gamjaguk", lat: 37.5871, lon: 126.92,
    name: { ko: "응암동 감자국거리", en: "Eungam-dong Gamjaguk Street", zh: "鹰岩洞土豆排骨汤街", ja: "鷹岩洞カムジャクッ通り" },
    desc: { ko: "대림시장 주변, 돼지 등뼈와 감자·우거지를 푹 끓인 감자국 골목.", en: "Pork-backbone and potato stew shops around Daerim Market.", zh: "大林市场周边的猪骨土豆汤街。", ja: "大林市場周辺の豚の背骨とジャガイモのスープ通り。" },
  },
  {
    id: "fs-jukkumi", lat: 37.5786, lon: 127.0349,
    name: { ko: "용두동 주꾸미골목", en: "Yongdu-dong Webfoot Octopus Alley", zh: "龙头洞小章鱼胡同", ja: "龍頭洞イイダコ横丁" },
    desc: { ko: "제기역 근처, 매운 주꾸미볶음 골목.", en: "Fiery stir-fried webfoot octopus near Jegi-dong Station.", zh: "祭基站附近的辣炒小章鱼胡同。", ja: "祭基洞駅近くの激辛イイダコ炒め横丁。" },
  },
  {
    id: "fs-sundae", lat: 37.4842, lon: 126.9296,
    name: { ko: "신림동 순대타운", en: "Sillim-dong Sundae Town", zh: "新林洞米肠城", ja: "新林洞スンデタウン" },
    desc: { ko: "건물 한 채에 순대볶음집이 모여 있는 순대타운.", en: "A whole building of stir-fried sundae (blood sausage) restaurants.", zh: "整栋楼都是炒米肠店。", ja: "ビル丸ごとスンデ炒めの店が集まるタウン。" },
  },
  {
    id: "fs-mapo", lat: 37.541, lon: 126.944,
    name: { ko: "마포 돼지갈비거리", en: "Mapo Galbi Street", zh: "麻浦猪排骨街", ja: "麻浦テジカルビ通り" },
    desc: { ko: "옛 마포나루 자리에 숯불 주물럭·돼지갈비 고깃집이 모인 거리.", en: "Charcoal-grilled marinated beef and pork ribs on the site of the old Mapo river port.", zh: "旧麻浦渡口一带的炭烤调味牛肉、猪排骨街。", ja: "旧麻浦の渡し場周辺の炭火プルコギ・豚カルビ通り。" },
  },
  {
    id: "fs-gopchang", lat: 37.493, lon: 127.0152,
    name: { ko: "교대 곱창거리", en: "Gyodae Gopchang Street", zh: "教大烤肠街", ja: "教大コプチャン通り" },
    desc: { ko: "교대역 근처, 양곱창을 굽고 철판에 밥을 볶아 먹는 거리.", en: "Grilled tripe near Seoul Nat'l Univ. of Education Station — finish with fried rice on the grill.", zh: "教大站附近的烤牛肠街，最后在铁板上炒饭。", ja: "教大駅近くのホルモン焼き通り。最後は鉄板でポックンパプ。" },
  },
  {
    id: "fs-gongdeok", lat: 37.5442, lon: 126.9506,
    name: { ko: "공덕동 족발골목", en: "Gongdeok Jokbal Alley", zh: "孔德洞猪蹄胡同", ja: "孔徳洞チョッパル横丁" },
    desc: { ko: "공덕시장 안 족발 골목. 순대와 국물을 곁들여 줘요.", en: "Pig's trotters alley inside Gongdeok Market, served with sundae and soup.", zh: "孔德市场内的猪蹄胡同，附赠米肠和汤。", ja: "孔徳市場の中の豚足横丁。スンデとスープ付き。" },
  },
  {
    id: "fs-pajeon", lat: 37.5895, lon: 127.056,
    name: { ko: "경희대 파전골목", en: "Kyung Hee Univ. Pajeon Alley", zh: "庆熙大学葱饼胡同", ja: "慶熙大チヂミ横丁" },
    desc: { ko: "회기역 앞, 해물파전과 막걸리의 대학가 골목.", en: "Seafood pancakes and makgeolli in a student alley by Hoegi Station.", zh: "回基站前的海鲜葱饼配米酒大学街。", ja: "回基駅前の海鮮チヂミとマッコリの学生街。" },
  },
  {
    id: "fs-bangi", lat: 37.5148, lon: 127.112,
    name: { ko: "방이동 먹자골목", en: "Bangi-dong Food Alley", zh: "芳荑洞美食街", ja: "芳荑洞グルメ横丁" },
    desc: {
      ko: "잠실역과 올림픽공원 사이 송파의 대표 먹자골목. 고깃집·포차·평양냉면·찜 요리가 모여 있어 회식·2차 손님으로 밤늦게까지 붐벼요.",
      en: "Songpa's best-known food alley between Jamsil Station and Olympic Park—BBQ, pojangmacha, Pyongyang naengmyeon and braised dishes, busy late into the night.",
      zh: "位于蚕室站与奥林匹克公园之间的松坡代表性美食街，烤肉、大排档、平壤冷面、炖菜聚集，营业到深夜。",
      ja: "蚕室駅とオリンピック公園の間にある松坡を代表するグルメ横丁。焼肉・屋台・平壌冷麺・蒸し料理が集まり夜遅くまでにぎわう。",
    },
  },
];

/** 그 골목이 속한 지도 지역 (없으면 undefined) */
export const streetArea = (f: { lat: number; lon: number }) =>
  AREAS.find((a) => f.lat >= a.bbox[0] && f.lat <= a.bbox[2] && f.lon >= a.bbox[1] && f.lon <= a.bbox[3])?.id;
