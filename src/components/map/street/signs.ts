/**
 * 간판. 실제 가게 이름은 names.ts가 걸고, 여기는 이름을 모르는 자리에 거는 업종 낱말 간판(카페·약국·칼국수 …)과 차양.
 * 실제 이름과 섞이므로 그럴듯한 상호를 지어내지 말 것. 화면 말로 적음(한국어 밖에서는 한글을 작게 곁들임).
 */
import * as THREE from "three";
import { hash } from "./field";
import { streetMaterial } from "./lit";
import type { ShopSpot } from "./facade";
import type { SignLang } from "./names";
import { drawIcon, family, GROW, loadFont, PLAIN, wordIcon } from "./signStyle";

/** 업종 낱말: 한국어|영어|중국어|일본어 */
const WORDS: Record<string, string> = Object.fromEntries(
  `카페|Cafe|咖啡馆|カフェ
커피|Coffee|咖啡|コーヒー
베이커리|Bakery|面包房|ベーカリー
빵집|Bakery|面包店|パン屋
디저트|Desserts|甜品|スイーツ
빙수|Shaved Ice|刨冰|かき氷
아이스크림|Ice Cream|冰淇淋|アイスクリーム
브런치|Brunch|早午餐|ブランチ
샐러드|Salad|沙拉|サラダ
주스|Fresh Juice|鲜榨果汁|ジュース
한식|Korean Food|韩餐|韓国料理
백반|Korean Set Meal|家常套餐|定食
국밥|Gukbap|汤饭|クッパ
국수|Noodles|面条|ククス
칼국수|Kalguksu|刀削面|カルグクス
냉면|Naengmyeon|冷面|冷麺
막국수|Makguksu|荞麦面|マッククス
만두|Dumplings|饺子|マンドゥ
분식|Snack Bar|小吃店|軽食
떡볶이|Tteokbokki|炒年糕|トッポッキ
김밥|Gimbap|紫菜包饭|キンパ
순대|Sundae|血肠|スンデ
비빔밥|Bibimbap|拌饭|ビビンバ
불고기|Bulgogi|烤肉|プルコギ
갈비|Galbi|排骨|カルビ
삼겹살|Samgyeopsal|五花肉|サムギョプサル
숯불구이|Charcoal BBQ|炭火烤肉|炭火焼き
흑돼지|Black Pork|黑猪肉|黒豚
치킨|Fried Chicken|炸鸡|チキン
호프|Beer Pub|啤酒屋|ビアホール
포차|Pojangmacha|大排档|屋台居酒屋
족발|Jokbal|猪蹄|チョッパル
감자탕|Gamjatang|土豆脊骨汤|カムジャタン
해장국|Haejangguk|醒酒汤|ヘジャンクク
찌개|Stew|炖汤|チゲ
두부|Tofu|豆腐|豆腐料理
생선구이|Grilled Fish|烤鱼|焼き魚
횟집|Raw Fish|生鱼片|刺身
해산물|Seafood|海鲜|海鮮
조개구이|Grilled Clams|烤贝|貝焼き
물회|Mulhoe|冷汤生鱼片|ムルフェ
전복죽|Abalone Porridge|鲍鱼粥|アワビ粥
갈치조림|Braised Hairtail|炖带鱼|太刀魚煮
돼지국밥|Dwaeji Gukbap|猪肉汤饭|デジクッパ
밀면|Milmyeon|小麦冷面|ミルミョン
중화요리|Chinese Food|中华料理|中華料理
초밥|Sushi|寿司|寿司
라멘|Ramen|拉面|ラーメン
돈가스|Tonkatsu|炸猪排|とんかつ
피자|Pizza|披萨|ピザ
파스타|Pasta|意面|パスタ
햄버거|Burgers|汉堡|ハンバーガー
와인|Wine|葡萄酒|ワイン
산채비빔밥|Mountain Greens Bibimbap|山菜拌饭|山菜ビビンバ
막걸리|Makgeolli|米酒|マッコリ
편의점|Convenience Store|便利店|コンビニ
마트|Mart|超市|マート
약국|Pharmacy|药店|薬局
안경|Optician|眼镜店|メガネ
치과|Dental Clinic|牙科|歯科
한의원|Korean Medicine|韩医院|韓医院
의원|Clinic|诊所|医院
피부과|Dermatology|皮肤科|皮膚科
미용실|Hair Salon|美发店|美容室
네일|Nail|美甲|ネイル
세탁|Laundry|洗衣店|クリーニング
부동산|Real Estate|房产中介|不動産
학원|Academy|补习班|塾
태권도|Taekwondo|跆拳道|テコンドー
필라테스|Pilates|普拉提|ピラティス
철물|Hardware|五金店|金物店
문구|Stationery|文具店|文具
책방|Bookshop|书店|本屋
꽃집|Florist|花店|花屋
과일|Fruit|水果|果物
정육점|Butcher|肉铺|精肉店
반찬|Side Dishes|小菜店|おかず屋
떡집|Rice Cakes|年糕店|餅屋
건어물|Dried Seafood|干海产|乾物
화장품|Cosmetics|化妆品|化粧品
옷가게|Clothing|服装店|洋服
신발|Shoes|鞋店|靴
가방|Bags|箱包|バッグ
모자|Hats|帽子|帽子
원단|Fabric|布料|生地
구두|Handmade Shoes|皮鞋|革靴
가죽공방|Leather Craft|皮革工坊|革工房
쥬얼리|Jewelry|珠宝|ジュエリー
소품샵|Gift Shop|杂货店|雑貨店
기념품|Souvenirs|纪念品|お土産
환전|Money Exchange|货币兑换|両替
인쇄|Printing|印刷|印刷
사진관|Photo Studio|照相馆|写真館
노래방|Karaoke|练歌房|カラオケ
오락실|Arcade|游戏厅|ゲームセンター
방탈출|Escape Room|密室逃脱|脱出ゲーム
갤러리|Gallery|画廊|ギャラリー
공방|Workshop|工坊|工房
편집숍|Select Shop|买手店|セレクトショップ
게스트하우스|Guesthouse|民宿|ゲストハウス
호텔|Hotel|酒店|ホテル
펜션|Pension|度假屋|ペンション
렌터카|Car Rental|租车|レンタカー
스쿠터 대여|Scooter Rental|摩托车租赁|スクーターレンタル
서핑스쿨|Surf School|冲浪学校|サーフスクール
튜브 대여|Tube Rental|泳圈租赁|浮き輪レンタル
등산용품|Hiking Gear|登山用品|登山用品
감귤|Tangerines|柑橘|みかん
오메기떡|Omegi Tteok|黍米年糕|オメギ餅
건어물 직판|Seafood Direct|海产直销|海産物直売
전통찻집|Tea House|传统茶馆|伝統茶屋
공예품|Crafts|工艺品|工芸品
도자기|Ceramics|陶瓷|陶磁器
한지|Hanji Paper|韩纸|韓紙
한복 대여|Hanbok Rental|韩服租赁|韓服レンタル
붓·먹|Brushes & Ink|笔墨|筆・墨
부채|Hand Fans|扇子|扇子
고미술|Antiques|古董|骨董品
화랑|Art Gallery|画廊|画廊
다과|Tea & Sweets|茶点|茶菓子`
    .split("\n")
    .map((l) => [l.split("|")[0], l]),
);
const CITY = "카페 커피 빵집 만두 국수 한식 편의점 책방 약국 안경 분식 치과 문구 숯불구이 미용실 사진관 백반 꽃집 부동산 세탁 돈가스 한의원 순대 피자 과일 디저트 호프 화장품".split(" ");
const CRAFT = ["전통찻집", "한지", "갤러리", "도자기", "공예품", "한복 대여", "붓·먹", "다과", "부채", "고미술", "화랑", "공방", "기념품", "국수"];
// [바탕, 글자]
const PAL: [string, string][] = [
  ["#1d2124", "#f4f0e6"],
  ["#f3efe4", "#2a2522"],
  ["#7a2b22", "#f7ecd6"],
  ["#1f3f34", "#f0e6c8"],
  ["#22395a", "#ffffff"],
  ["#d9a52b", "#241c12"],
  ["#ffffff", "#c22f24"],
  ["#3a3430", "#e8c98a"],
  ["#e9e4d8", "#1f5a46"],
  ["#b7452c", "#ffffff"],
];
const CPAL: [string, string][] = [
  ["#4a3324", "#f3e7cc"],
  ["#efe6d2", "#33261c"],
  ["#2a241f", "#e9d7a8"],
  ["#5c4030", "#fbf2dd"],
  ["#e6dcc6", "#6b2a20"],
  ["#39453c", "#efe5cb"],
];
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
const SERIF = '"Apple Myungjo", "Noto Serif KR", "Nanum Myeongjo", Batang, "Apple SD Gothic Neo", serif';

/**
 * 동네마다 흔한 업종. 지역 이름 → 묶음, 묶음에서 섞어 뽑음.
 */
const POOL: Record<string, string[]> = {
  young: ["사진관", "노래방", "떡볶이", "라멘", "햄버거", "포차", "안경", "미용실", "방탈출", "디저트", "치킨", "숯불구이", "옷가게", "신발", "모자", "소품샵", "오락실", "네일", "카페", "분식"],
  tour: ["화장품", "기념품", "환전", "칼국수", "떡집", "신발", "가방", "분식", "비빔밥", "한식", "갈비", "불고기", "호텔", "냉면", "쥬얼리", "소품샵"],
  market: ["만두", "김밥", "순대", "칼국수", "족발", "건어물", "과일", "정육점", "반찬", "떡집", "모자", "원단", "옷가게", "신발", "가방", "철물"],
  gangnam: ["편집숍", "피부과", "치과", "쥬얼리", "꽃집", "브런치", "와인", "초밥", "필라테스", "갤러리", "가죽공방", "디저트", "커피", "네일", "옷가게", "파스타"],
  brick: ["구두", "가죽공방", "커피", "베이커리", "카페", "인쇄", "책방", "공방", "꽃집", "호프", "감자탕", "편집숍", "옷가게", "소품샵", "브런치"],
  office: ["백반", "찌개", "국밥", "샐러드", "커피", "인쇄", "카페", "초밥", "돈가스", "약국", "의원", "문구", "편의점", "냉면"],
  home: ["마트", "세탁", "태권도", "학원", "철물", "치킨", "부동산", "과일", "반찬", "의원", "분식", "김밥", "문구", "미용실", "약국", "정육점"],
  busan: ["돼지국밥", "밀면", "횟집", "조개구이", "커피", "빵집", "분식", "해산물", "족발", "생선구이", "호프", "국밥", "한식", "만두", "책방", "카페"],
  beach: ["서핑스쿨", "튜브 대여", "카페", "조개구이", "펜션", "아이스크림", "햄버거", "게스트하우스", "횟집", "물회", "치킨", "편의점"],
  hill: ["공방", "기념품", "카페", "국수", "책방", "사진관", "공예품", "갤러리", "소품샵", "분식", "주스", "백반"],
  china: ["중화요리", "만두", "중화요리", "마트", "디저트", "환전", "중화요리", "건어물"],
  temple: ["산채비빔밥", "막걸리", "등산용품", "두부", "칼국수", "한식", "해장국", "전통찻집", "기념품", "숯불구이"],
  gangwon: ["막국수", "두부", "물회", "칼국수", "해장국", "횟집", "생선구이", "냉면", "호프", "커피", "빵집", "건어물 직판", "해산물", "한식", "국밥", "펜션"],
  jejueat: ["흑돼지", "국수", "갈치조림", "칼국수", "전복죽", "해산물", "횟집", "오메기떡", "감귤", "카페", "디저트", "생선구이", "한식", "해장국", "주스"],
  jejushop: ["소품샵", "모자", "렌터카", "스쿠터 대여", "책방", "사진관", "게스트하우스", "펜션", "카페", "베이커리", "공예품", "감귤", "편의점", "기념품"],
};
const THEME: Record<string, string> = {
  hwajinpo: "gangwon,beach",
  songjiho: "gangwon,beach",
  cheonggan: "gangwon,beach",
  abai: "gangwon,market,gangwon",
  sokcho: "gangwon,beach,tour",
  ulsanbawi: "temple,gangwon",
  seorak: "temple,gangwon",
  gongryong: "temple",
  osaek: "temple,gangwon",
  naksan: "gangwon,beach",
  hajodae: "beach,gangwon,young",
  jukdo: "beach,young,gangwon",
  jumunjin: "gangwon,market",
  gyeongpo: "gangwon,beach,tour",
  anmok: "gangwon,beach,young",
  gangneung: "gangwon,market,home",
  jeongdongjin: "gangwon,beach",
  "jeju-oldtown": "jejueat,market,jejushop,home",
  iho: "jejueat,jejushop,beach",
  aewol: "jejushop,jejueat",
  hyeopjae: "jejushop,jejueat,beach",
  sinchang: "jejueat,jejushop",
  suwolbong: "jejueat,jejushop",
  jeoji: "jejushop,jejueat",
  osulloc: "jejushop,jejueat",
  bangju: "jejushop,jejueat",
  sanbang: "jejueat,jejushop",
  songaksan: "jejueat,jejushop",
  jungmun: "jejueat,jejushop,tour",
  hallasan: "jejushop",
  seogwipo: "jejueat,market,jejushop,home",
  soesokkak: "jejueat,jejushop",
  namwon: "jejueat,jejushop",
  pyoseon: "jejueat,jejushop,home",
  seongeup: "jejueat,jejushop",
  seopjikoji: "jejushop,jejueat",
  seongsan: "jejueat,jejushop",
  udo: "jejueat,jejushop",
  sehwa: "jejushop,jejueat",
  woljeong: "jejushop,jejueat,beach",
  bijarim: "jejushop,jejueat",
  jeolmul: "jejushop,jejueat",
  hamdeok: "jejueat,jejushop,beach",
  jongno: "market,tour,office",
  myeongdong: "tour,tour,market,young",
  dongdaemun: "market,market,tour,home",
  hongdae: "young,young,brick,home",
  seongsu: "brick,brick,young,home",
  jamsil: "young,home,tour",
  yeouido: "office,office,home",
  yongsan: "office,young,home",
  sac: "gangnam,office,home",
  olympic: "home,young",
  inwangsan: "home,hill,market",
  bukhansan: "temple,home",
  eunpyeong: "temple,hill,home",
  banpo: "gangnam,home",
  ttukseom: "home,young",
  mangwon: "home,market,brick",
  coex: "gangnam,office,young",
  haebangchon: "hill,young,brick",
  cheongdam: "gangnam,gangnam,young",
  hannam: "gangnam,brick,young",
  jamwon: "gangnam,home",
  gwangnaru: "home",
  yanghwa: "home,brick",
  nanji: "home,office",
  gangseo: "home,office",
  haeundae: "busan,beach,tour",
  dalmaji: "busan,beach,gangnam",
  songjeong: "beach,busan",
  osiria: "busan,beach,tour",
  gwangalli: "beach,busan,young",
  centum: "office,busan,gangnam",
  igidae: "busan,home",
  seomyeon: "young,busan,tour",
  busanstation: "china,busan,market",
  nampo: "busan,market,tour",
  gamcheon: "hill,busan",
  songdo: "beach,busan",
  yeongdo: "hill,busan,beach",
  taejongdae: "beach,busan",
  dongnae: "busan,young,home",
  beomeosa: "temple,busan",
  dadaepo: "beach,busan,home",
};
/** 지역의 가게 이름 줄 (앞에서부터 씀) */
function namesOf(area: string) {
  const pick_ = (THEME[area] ?? "home,office").split(",").flatMap((k, j) => POOL[k].map((n, i) => ({ n, h: hash(i * 13 + j * 71 + area.length * 7 + area.charCodeAt(0)) + j * 0.12 })));
  const seen = new Set<string>();
  const out = [...pick_.sort((a, b) => a.h - b.h).map((q) => q.n), ...CITY].filter((n) => !seen.has(n) && !!seen.add(n));
  return out;
}

const S = 2048,
  HW = 512,
  HH = 96,
  COLS = 4,
  ROWS = 14; // 가로 간판 56장
const VW = 96,
  VH = 512,
  VY = ROWS * HH; // 세로 간판 21장
let NC = 32; // 앞 32장은 일반, 뒤 24장은 공방 거리 (경복궁 말고는 48장·8장)
let NV = 13; // 세로 간판도 같은 방식 (13·8장, 다른 곳은 17·4장)

export function signAtlas(aniso: number, area = "gyeongbok", lang: SignLang = "ko") {
  const home = area === "gyeongbok";
  NC = home ? 32 : 48;
  NV = home ? 13 : 17;
  const names = home ? CITY : namesOf(area);
  const LI = ["ko", "en", "zh", "ja"].indexOf(lang);
  const say = (w: string) => (WORDS[w] ?? w).split("|")[LI] || w;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#222";
  x.fillRect(0, 0, S, S);
  x.textBaseline = "alphabetic";
  x.textAlign = "center";
  const board = (X: number, Y: number, w: number, h: number, bg: string, wood: boolean, seed: number) => {
    x.fillStyle = bg;
    x.fillRect(X, Y, w, h);
    if (wood) {
      x.globalAlpha = 0.12;
      for (let i = 0; i < 26; i++) {
        x.fillStyle = hash(seed * 97 + i) < 0.5 ? "#000" : "#fff";
        if (w > h) x.fillRect(X, Y + hash(seed * 31 + i) * h, w, 1 + hash(i + seed) * 2);
        else x.fillRect(X + hash(seed * 31 + i) * w, Y, 1 + hash(i + seed) * 2, h);
      }
      x.globalAlpha = 1;
    }
    const g = x.createLinearGradient(0, Y, 0, Y + h);
    g.addColorStop(0, "rgba(255,255,255,0.10)");
    g.addColorStop(0.5, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(0,0,0,0.16)");
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
  };
  /** 글꼴을 받기 전에는 기기 글꼴로 먼저 그려 두고, 받으면 다시 그림 */
  const nc = NC,
    nv = NV,
    paint = (got: boolean) => {
      const face = (seed: number) => PLAIN[lang][Math.floor(hash(seed * 17 + 3) * PLAIN[lang].length)];
      const pen = (n: number, seed: number, craft: boolean) => (got ? `${n * (GROW[face(seed)] ?? 1)}px ${family(face(seed))}` : `${craft ? 700 : 800} ${n}px ${craft ? SERIF : FONT}`);
      /** 글꼴마다 다른 높이를 실제 글자 모양으로 가운데 맞춤 */
      const put = (s: string, cx: number, cy: number) => {
        const m = x.measureText(s);
        x.fillText(s, cx, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      };
      for (let i = 0; i < COLS * ROWS; i++) {
        const craft = i >= nc;
        const [bg, fg] = craft ? CPAL[i % CPAL.length] : PAL[(i * 7) % PAL.length];
        const word = craft ? CRAFT[(i - nc) % CRAFT.length] : names[i % names.length],
          name = say(word);
        const X = (i % COLS) * HW,
          Y = Math.floor(i / COLS) * HH;
        board(X, Y, HW, HH, bg, craft, i);
        x.fillStyle = fg;
        const other = LI ? word : WORDS[word].split("|")[1],
          sub = hash(i * 5 + 1) < (LI ? 1 : 0.5);
        let fs = craft ? 60 : 62;
        const font = (n: number) => pen(n, i, craft),
          ic = !sub && !craft && hash(i * 7 + 2) < 0.75 ? wordIcon(word) : "";
        x.font = font(fs);
        const max = sub ? 300 : 440;
        while (x.measureText(name).width > max && fs > 28) x.font = font((fs -= 3));
        const tx = X + (sub ? 180 : HW / 2);
        if (ic) drawIcon(x, ic, tx - x.measureText(name).width / 2 - 14, Y + HH / 2, 58);
        put(name, tx + (ic ? 34 : 0), Y + HH / 2);
        if (sub) {
          x.font = `600 22px ${FONT}`;
          x.globalAlpha = 0.85;
          x.fillText(other, X + 418, Y + HH * 0.58, 165);
          x.globalAlpha = 1;
        }
      }
      for (let i = 0; i < 21; i++) {
        const craft = i >= nv;
        const [bg, fg] = craft ? CPAL[i % CPAL.length] : PAL[(i * 3 + 1) % PAL.length];
        const word = craft ? CRAFT[(i * 3) % CRAFT.length] : names[(i * 5 + 2) % (home ? CITY.length : Math.min(48, names.length))];
        const name = (lang === "en" ? word : say(word)).replace(/ /g, "").slice(0, 6); // 세로쓰기라 영어 화면도 한글로
        const X = i * VW;
        board(X, VY, VW, VH, bg, craft, i + 60);
        x.fillStyle = fg;
        const fs = Math.min(70, 440 / name.length);
        x.font = pen(fs, i + 60, craft);
        [...name].forEach((ch, k) => put(ch, X + VW / 2, VY + VH / 2 + (k - (name.length - 1) / 2) * fs * 1.12));
      }
    };
  paint(false);
  const t = new THREE.CanvasTexture(c);
  void Promise.all(PLAIN[lang].map(loadFont)).then(() => {
    paint(true);
    t.needsUpdate = true;
  });
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

export function signMaterial(atlas: THREE.Texture) {
  return streetMaterial({
    key: "sign",
    uniforms: { tSg: { value: atlas } },
    vertHead: "attribute vec4 iR; attribute vec4 iC; varying vec2 vQ; flat varying vec4 vR; flat varying vec4 vC4; varying vec3 vL;",
    vertEnd: "vQ = uv; vR = iR; vC4 = iC; vL = normal;",
    fragHead: "uniform sampler2D tSg; varying vec2 vQ; flat varying vec4 vR; flat varying vec4 vC4; varying vec3 vL;",
    frag: `
  bool face = vC4.w > 0.5 ? abs(vL.x) > 0.5 : vL.z > 0.5;
  vec3 c = vC4.rgb;
  if (face) c = texture2D(tSg, vec2(mix(vR.x, vR.z, vQ.x), mix(vR.y, vR.w, vQ.y))).rgb;
  float dirt = fbm(vW.xz * 1.3 + vW.y * 2.1);
  diffuseColor.rgb = c * (0.78 + 0.3 * dirt);
  sEmis = face ? c * uNight * mix(1.15, 0.5, smoothstep(0.3, 0.9, dot(c, vec3(0.3, 0.59, 0.11)))) : vec3(0.0); // 흰 판은 덜 켜야 글자가 안 묻힘
  sRough = 0.42; sSpec = 0.045; sAO = 0.9;`,
  });
}

/** 간판·차양을 한 InstancedMesh씩 */
export function buildSigns(shops: ShopSpot[], mat: THREE.Material, awnMat: THREE.Material): THREE.Object3D[] {
  shops = shops.filter((o) => !o.big);
  if (!shops.length) return [];
  const N = shops.length;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const mk = (n: number) => {
    const g = box.clone();
    const R = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4),
      C = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute("iR", R);
    g.setAttribute("iC", C);
    const m = new THREE.InstancedMesh(g, mat, n);
    m.castShadow = m.receiveShadow = true;
    return { m, R, C };
  };
  const a = mk(N * 2);
  const awn = new THREE.InstancedMesh(awningGeo(), awnMat, N);
  awn.castShadow = awn.receiveShadow = true;
  const q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    M = new THREE.Matrix4(),
    p = new THREE.Vector3(),
    s = new THREE.Vector3();
  const awC = ["#6d2420", "#24433a", "#2b2c2e", "#8a5a2e", "#33475f", "#cfc6b2"].map((c) => new THREE.Color(c));
  let k = 0,
    w = 0;
  const lin = (hex: string) => new THREE.Color(hex);
  shops.forEach((o, i) => {
    const h = (j: number) => hash(Math.floor(o.seed * 1e6) + j * 101);
    const ry = Math.atan2(o.nx, o.nz);
    q.setFromAxisAngle(up, ry);
    const ux = o.nz,
      uz = -o.nx; // 간판 가로 방향 (앞에서 볼 때 오른쪽)
    if (!o.name && h(1) < 0.86) {
      const id = o.craft ? NC + Math.floor(h(2) * (COLS * ROWS - NC)) : Math.floor(h(2) * NC);
      const cw = Math.min(o.w * 0.94, 5.4),
        ch = o.craft ? 0.52 : 0.58;
      // 글자가 늘어나지 않게 간판 비율(512:96)에 맞춰 너비 제한
      const sw = Math.min(cw, ch * 6.6);
      M.compose(p.set(o.x + o.nx * 0.11, o.y + 0.31, o.z + o.nz * 0.11), q, s.set(sw, ch, 0.16));
      a.m.setMatrixAt(k, M);
      const X = id % COLS,
        Y = Math.floor(id / COLS);
      a.R.setXYZW(k, (X * HW + 2) / S, 1 - ((Y + 1) * HH - 2) / S, ((X + 1) * HW - 2) / S, 1 - (Y * HH + 2) / S);
      const bc = lin(o.craft ? CPAL[id % CPAL.length][0] : PAL[(id * 7) % PAL.length][0]).multiplyScalar(0.7);
      a.C.setXYZW(k, bc.r, bc.g, bc.b, 0);
      k++;
    }
    if (!o.name && !o.up && h(3) < 0.24 && o.H > 4.5) {
      // 돌출 간판 (세로)
      const id = o.craft ? NV + Math.floor(h(4) * (21 - NV)) : Math.floor(h(4) * NV);
      const ht = o.tall && h(5) < 0.6 ? 2.6 : 1.5;
      const off = (h(6) < 0.5 ? -1 : 1) * o.w * 0.46;
      const y = Math.min(o.y + 0.85 + ht / 2 + h(7) * 0.8, o.y + o.H - 4.2 + ht / 2);
      if (y > o.y + 0.6 + ht / 2 - 0.4) {
        M.compose(p.set(o.x + ux * off + o.nx * 0.42, y, o.z + uz * off + o.nz * 0.42), q, s.set(0.16, ht, (ht * VW) / VH + 0.05));
        a.m.setMatrixAt(k, M);
        a.R.setXYZW(k, (id * VW + 1) / S, 1 - (VY + VH - 2) / S, ((id + 1) * VW - 1) / S, 1 - (VY + 2) / S);
        a.C.setXYZW(k, 0.05, 0.05, 0.055, 1);
        k++;
      }
    }
    if (h(8) < (o.craft ? 0.22 : 0.3)) {
      M.compose(p.set(o.x + o.nx * 0.05, o.y + 0.0, o.z + o.nz * 0.05), q, s.set(o.w * 0.9, 1, 1));
      awn.setMatrixAt(w, M);
      awn.setColorAt(w, awC[Math.floor(h(9) * awC.length)]);
      w++;
    }
    void i;
  });
  a.m.count = k;
  awn.count = w;
  a.m.computeBoundingSphere();
  awn.computeBoundingSphere();
  return [a.m, awn];
}

function awningGeo() {
  // 비스듬한 천 + 앞 술 (너비 1)
  const P = [
    [-0.5, 0, 0],
    [0.5, 0, 0],
    [0.5, -0.38, 1.0],
    [-0.5, -0.38, 1.0],
    [-0.5, -0.38, 1.0],
    [0.5, -0.38, 1.0],
    [0.5, -0.56, 1.0],
    [-0.5, -0.56, 1.0],
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([...Array(4).fill([0, 0.93, 0.35]), ...Array(4).fill([0, 0, 1])].flat(), 3));
  g.setIndex([0, 3, 2, 0, 2, 1, 4, 7, 6, 4, 6, 5]);
  return g;
}
export function awningMaterial() {
  return streetMaterial(
    {
      key: "awning",
      vertHead: "varying vec3 vL;",
      vertEnd: "vL = position;",
      fragHead: "varying vec3 vL;",
      frag: `
  #ifdef USE_COLOR
    diffuseColor.rgb = vColor.rgb;
  #endif
  diffuseColor.rgb *= 0.8 + 0.35 * fbm(vW.xz * 2.0 + vW.y);
  sEmis = diffuseColor.rgb * (gl_FrontFacing ? 0.0 : 0.12) * (1.0 - uNight);
  sRough = 0.9; sAO = gl_FrontFacing ? 1.0 : 0.6;`,
    },
    { side: THREE.DoubleSide },
  );
}
