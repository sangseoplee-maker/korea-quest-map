/**
 * 걷는 길 이름 4개 언어 (scripts/build-trails.mjs 가 OSM 관계 이름을 보고 붙임).
 * kind = 색·묶음: seoul 서울둘레길 · wall 한양도성 · bukhan 북한산둘레길 · galmaet 부산 갈맷길 · haeparang 해파랑길 · olle 제주올레 · baugil 강릉바우길 · etc
 */

import { romanize } from "../../scripts/romanize.mjs";
import { kana } from "../../scripts/lib/shopNames.mjs";

const cap = (v) => v.charAt(0).toUpperCase() + v.slice(1);

/** 서울둘레길 21코스 (2024년 4월에 8코스를 나눠 새로 붙인 공식 코스 이름) */
export const SEOUL_TRAIL = [
  ["수락산", "Suraksan", "水落山", "水落山"],
  ["덕릉고개", "Deongneunggogae", "德陵岭", "徳陵峠"],
  ["불암산", "Buramsan", "佛岩山", "仏岩山"],
  ["망우·용마산", "Mangu–Yongmasan", "忘忧·龙马山", "忘憂・龍馬山"],
  ["아차산", "Achasan", "峨嵯山", "峨嵯山"],
  ["고덕산", "Godeoksan", "高德山", "高徳山"],
  ["일자산", "Iljasan", "一字山", "一字山"],
  ["장지·탄천", "Jangji–Tancheon", "长旨·炭川", "長旨・炭川"],
  ["대모·구룡산", "Daemosan–Guryongsan", "大母·九龙山", "大母・九龍山"],
  ["우면산", "Umyeonsan", "牛眠山", "牛眠山"],
  ["관악산", "Gwanaksan", "冠岳山", "冠岳山"],
  ["호암산", "Hoamsan", "虎岩山", "虎岩山"],
  ["안양천 상류", "Upper Anyangcheon", "安养川上游", "安養川上流"],
  ["안양천 하류", "Lower Anyangcheon", "安养川下游", "安養川下流"],
  ["노을·하늘공원", "Noeul–Haneul Park", "晚霞·天空公园", "ノウル・ハヌル公園"],
  ["봉산·앵봉산", "Bongsan–Aengbongsan", "烽山·莺峰山", "烽山・鶯峰山"],
  ["북한산 은평", "Bukhansan Eunpyeong", "北汉山恩平", "北漢山恩平"],
  ["북한산 종로", "Bukhansan Jongno", "北汉山钟路", "北漢山鍾路"],
  ["북한산 성북", "Bukhansan Seongbuk", "北汉山城北", "北漢山城北"],
  ["북한산 강북", "Bukhansan Gangbuk", "北汉山江北", "北漢山江北"],
  ["북한산 도봉", "Bukhansan Dobong", "北汉山道峰", "北漢山道峰"],
];

const num = (s) => {
  const m = /(\d+)(?:\s*-\s*(\d+))?\s*(?:코스|구간|길|Course|$)/i.exec(s) ?? /(\d+)(?:-(\d+))?/.exec(s);
  return m ? m[1].replace(/^0+/, "") + (m[2] ? "-" + m[2] : "") : "";
};
/** [이름 규칙, kind, 이름 만들기] */
const BRANDS = [
  [/한양도성|서울\s*성곽|순성길|성곽길|Seoul City (Wall|Trail)|Hanyangdoseong/i, "wall", () => ["한양도성 순성길", "Seoul City Wall Trail", "汉阳都城巡城路", "漢陽都城巡城道"]],
  [/서울\s*둘레길|Seoul (Dulle|Trail)/i, "seoul", (no) => ["서울둘레길", "Seoul Trail", "首尔环山路", "ソウル・トゥルレギル"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Course ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/북한산\s*둘레길|Bukhansan Dulle/i, "bukhan", (no) => ["북한산둘레길", "Bukhansan Dulle-gil", "北汉山环山路", "北漢山トゥルレギル"].map((b, i) => (no ? `${b} ${[`${no}구간`, `Section ${no}`, `第${no}段`, `${no}区間`][i]}` : b))],
  [/갈맷길|Galmaet/i, "galmaet", (no) => ["갈맷길", "Galmaet-gil", "海鸥路 (Galmaet-gil)", "カルメッキル"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Course ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/해파랑길|Haeparang/i, "haeparang", (no) => ["해파랑길", "Haeparang Trail", "海波浪路", "ヘパランギル"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Course ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/남파랑길|Namparang/i, "namparang", (no) => ["남파랑길", "Namparang Trail", "南波浪路", "ナムパランギル"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Course ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/올레|Olle|^llegil/i, "olle", (no) => ["제주올레", "Jeju Olle", "济州偶来", "済州オルレ"].map((b, i) => (no ? `${b} ${[`${no}코스`, `Route ${no}`, `第${no}路线`, `${no}コース`][i]}` : b))],
  [/바우길|Baugil/i, "baugil", (no) => ["강릉바우길", "Gangneung Baugil", "江陵岩石路", "江陵パウギル"].map((b, i) => (no ? `${b} ${[`${no}구간`, `Course ${no}`, `第${no}段`, `${no}区間`][i]}` : b))],
];

/** 이름난 길 가운데 위 묶음이 아닌 것: 한국어 이름(띄어쓰기 없이) → 영·중·일 */
const KNOWN = {
  인왕산둘레길: ["Inwangsan Dulle-gil", "仁王山环山路", "仁王山トゥルレギル"],
  인왕산자락길: ["Inwangsan Foothill Trail", "仁王山山脚路", "仁王山麓の道"],
  안산자락길: ["Ansan Foothill Trail", "鞍山山脚路", "鞍山麓の道"],
  길마중길: ["Gilmajung-gil", "Gilmajung 步道", "キルマジュンギル"],
  경의선숲길: ["Gyeongui Line Forest Park", "京义线林荫路", "京義線スッキル"],
  서울로7017: ["Seoullo 7017", "首尔路7017", "ソウル路7017"],
  송정해안산책로: ["Songjeong Coastal Walk", "松亭海岸散步路", "松亭海岸散策路"],
  송정옛길: ["Songjeong Old Road", "松亭老路", "松亭の昔道"],
  이기대해안산책로: ["Igidae Coastal Walk", "二妓台海岸散步路", "二妓台海岸散策路"],
  문텐로드: ["Moontan Road", "Moontan Road（月光路）", "ムーンテンロード"],
  봉래산둘렛길: ["Bongnaesan Dulle-gil", "蓬莱山环山路", "蓬莱山トゥルレギル"],
  남산둘레길: ["Namsan Dulle-gil", "南山环山路", "南山トゥルレギル"],
  강서둘레길: ["Gangseo Dulle-gil", "江西环山路", "江西トゥルレギル"],
  송파둘레길: ["Songpa Dulle-gil", "松坡环路", "松坡トゥルレギル"],
  백두대간: ["Baekdudaegan Ridge", "白头大干", "白頭大幹"],
  낙동정맥: ["Nakdong Jeongmaek Ridge", "洛东正脉", "洛東正脈"],
  성판악코스: ["Seongpanak Trail", "城板岳路线", "城板岳コース"],
  관음사코스: ["Gwaneumsa Trail", "观音寺路线", "観音寺コース"],
  바다부채길: ["Badabuchae-gil Coastal Trail", "海扇子路", "海うちわ道"],
  사려니숲길: ["Saryeoni Forest Path", "思连伊林荫路", "サリョニの森道"],
  샤려니숲길: ["Saryeoni Forest Path", "思连伊林荫路", "サリョニの森道"],
};
/** 관계 이름이 길 이름이 아니거나 어디를 잇는지 알 수 없는 것 */
const SKIP = /테스트|test|버스|bus|반려|귀면|트레킹 노선|Korea Trail|wheelchair/i;

/** 우리 지도에 그리지 않을 관계 */
export function skipRoute(t) {
  return !t.name || SKIP.test(`${t.name} ${t.operator ?? ""} ${t["name:en"] ?? ""}`);
}

/** OSM 관계 → { n: {ko,en,zh,ja}, kind, no? } */
export function nameRoute(t) {
  if (skipRoute(t)) return null;
  const s = `${t.name ?? ""} ${t["name:ko"] ?? ""} ${t["name:en"] ?? ""}`, tight = (t.name ?? "").replace(/\(.*?\)|\s/g, "");
  if (KNOWN[tight]) {
    const [en, zh, ja] = KNOWN[tight];
    return { n: { ko: tight === "샤려니숲길" ? "사려니숲길" : tight === "봉래산둘렛길" ? "봉래산둘레길" : t.name.replace(/\s*\(.*?\)/g, "").trim(), en, zh, ja }, kind: "etc", known: true };
  }
  for (const [re, kind, make] of BRANDS) {
    if (!re.test(s)) continue;
    let no = kind === "wall" ? "" : num(t.ref && /\d/.test(t.ref) ? t.ref : (t.name ?? "").replace(/^.*?(둘레길\]?|갈맷길|해파랑길|남파랑길|올레(길)?|바우길|gil|Olle)/i, " "));
    if (kind === "seoul") {
      // 코스 이름이 적혀 있으면 이름으로 번호를 정함 (옛 8코스 때 번호가 남아 있는 것이 있음)
      const f = s.replace(/\s/g, "");
      const hit = SEOUL_TRAIL.findIndex(([ko]) => ko.split(/[·\s]/).every((w) => f.includes(w.replace(/산$/, ""))));
      if (hit >= 0) no = String(hit + 1);
      else if (!SEOUL_TRAIL[+no - 1]) no = "";
    }
    let n = make(no);
    if (kind === "seoul" && no) n = n.map((v, i) => `${v} · ${SEOUL_TRAIL[+no - 1][i]}`);
    return { n: { ko: n[0], en: n[1], zh: n[2], ja: n[3] }, kind, ...(no ? { no } : {}) };
  }
  const ko = t["name:ko"] ?? t.name, en = t["name:en"] ?? (/[가-힣]/.test(t.name) ? undefined : t.name);
  return { n: { ko, en: en ?? ko, zh: t["name:zh"] ?? en ?? ko, ja: t["name:ja"] ?? en ?? ko }, kind: "etc" };
}
/** 이름난 산길: 괄호·시간·띄어쓰기를 뺀 한국어 → [화면 한국어, 영, 중, 일]. 국립공원은 다녀도 되는 정규 탐방로만 */
const PATHS = {
  고종의길: ["고종의 길", "King Gojong's Path", "高宗之路", "高宗の道"],
  남산하늘숲길: ["남산하늘숲길", "Namsan Sky Forest Trail", "南山天空林荫路", "南山空の森道"],
  서울숲남산길: ["서울숲·남산길", "Seoul Forest–Namsan Trail", "首尔林·南山步道", "ソウルの森・南山の道"],
  송파나루길: ["송파나루길 (석촌호수)", "Songpanaru-gil (Seokchon Lake)", "松坡渡口路（石村湖）", "松坡ナルギル（石村湖）"],
  여의도공원산책길: ["여의도공원 산책길", "Yeouido Park Loop", "汝矣岛公园散步路", "汝矣島公園散策路"],
  서대문이음길: ["서대문 이음길", "Seodaemun Ieum-gil", "西大门连接步道", "西大門イウムギル"],
  인왕산등산로: ["인왕산 등산로", "Inwangsan Hiking Trail", "仁王山登山路", "仁王山登山道"],
  기차바위등산로: ["기차바위 등산로", "Gichabawi (Train Rock) Trail", "火车岩登山路", "汽車岩登山道"],
  옥동약수터길: ["옥동약수터길", "Okdong Spring Path", "玉洞药泉路", "玉洞薬水の道"],
  홍심약수터길: ["홍심약수터길", "Hongsim Spring Path", "红心药泉路", "ホンシム薬水の道"],
  백악산남서측탐방로: ["백악산 남서측 탐방로", "Baegaksan Southwest Trail", "白岳山西南侧步道", "白岳山南西側探訪路"],
  원효길: ["원효길", "Wonhyo Trail", "元晓路", "元暁の道"],
  진달래길: ["진달래길", "Jindallae (Azalea) Trail", "杜鹃花路", "チンダルレの道"],
  노적봉길: ["노적봉길", "Nojeokbong Trail", "露积峰路", "露積峰の道"],
  계곡탐방로: ["북한산성 계곡탐방로", "Bukhansanseong Valley Trail", "北汉山城溪谷步道", "北漢山城渓谷探訪路"],
  용암길: ["용암길", "Yongam Trail", "龙岩路", "龍岩の道"],
  응봉능선: ["응봉능선", "Eungbong Ridge", "鹰峰山脊", "鷹峰稜線"],
  비봉능선: ["비봉능선", "Bibong Ridge", "碑峰山脊", "碑峰稜線"],
  진관사계곡: ["진관사계곡", "Jingwansa Valley", "津宽寺溪谷", "津寛寺渓谷"],
  삼천사길: ["삼천사길", "Samcheonsa Trail", "三川寺路", "三川寺の道"],
  남산소나무숲탐방로: ["남산 소나무숲 탐방로", "Namsan Pine Forest Trail", "南山松林步道", "南山松林探訪路"],
  남산자락숲길: ["남산자락숲길", "Namsan Foothill Forest Trail", "南山山脚林荫路", "南山麓の森道"],
  노을사면길: ["노을사면길", "Noeul Slope Path", "晚霞坡路", "ノウル斜面の道"],
  메타세콰이어길: ["메타세쿼이아길", "Metasequoia Path", "水杉林荫路", "メタセコイアの道"],
  메타세콰이어숲길: ["메타세쿼이아 숲길", "Metasequoia Forest Path", "水杉森林路", "メタセコイアの森道"],
  동암해안길: ["동암해안길", "Dongam Coastal Path", "东岩海岸路", "東岩海岸の道"],
  이기대둘랫길: ["이기대둘레길", "Igidae Dulle-gil", "二妓台环路", "二妓台トゥルレギル"],
  공룡능선: ["공룡능선", "Gongnyong (Dinosaur) Ridge", "恐龙山脊", "恐竜稜線"],
  "설악산등산로영시암삼거리-오세암구간": ["영시암–오세암 길", "Yeongsiam–Oseam Trail", "永矢庵–五岁庵步道", "永矢庵–五歳庵の道"],
  "설악산등산로마등령삼거리-오세암구간": ["마등령–오세암 길", "Madeungnyeong–Oseam Trail", "马等岭–五岁庵步道", "馬等嶺–五歳庵の道"],
  "오색~대청봉코스": ["오색–대청봉 코스", "Osaek–Daecheongbong Trail", "五色–大青峰路线", "五色–大青峰コース"],
  낙산해수욕장나무데크: ["낙산해변 나무 산책로", "Naksan Beach Boardwalk", "洛山海边木栈道", "洛山ビーチの木道"],
  화순곶자왈생태탐방숲길: ["화순곶자왈 생태탐방 숲길", "Hwasun Gotjawal Forest Trail", "和顺Gotjawal生态林路", "和順コッチャワル生態林道"],
  "윗세-남벽분기점코스": ["윗세오름–남벽분기점", "Witse Oreum–Nambyeok Trail", "威势岳–南壁岔路口", "ウィッセオルム–南壁分岐点"],
  "돈내코-남벽분기점코스": ["돈내코 코스", "Donnaeko Trail", "敦乃克路线", "トンネココース"],
  "어리목-윗세코스": ["어리목 코스", "Eorimok Trail", "御里牧路线", "オリモクコース"],
  "영실-윗세코스": ["영실 코스", "Yeongsil Trail", "灵室路线", "霊室コース"],
};
const four = ([ko, en, zh, ja]) => ({ ko, en, zh, ja });
const tightOf = (ko) => ko.replace(/\(.*?\)|\s|[A-Za-z]|\d+:\d+/g, "");
/** 이름에 산길·숲길 말이 있으면 로마자 + 길 종류로 */
const KINDS = [
  [/능선$/, "Ridge", "山脊", "稜線"],
  [/계곡$/, "Valley", "溪谷", "渓谷"],
  [/(탐방로|등산로)$/, "Trail", "登山步道", "探訪路"],
  [/둘레길$/, "Dulle-gil", "环山路", "トゥルレギル"],
  [/숲길$/, "Forest Path", "林荫路", "森の道"],
  [/자락길$/, "Foothill Trail", "山脚路", "麓の道"],
  [/(해안길|해안산책로)$/, "Coastal Path", "海岸步道", "海岸の道"],
];
/** 산길 이름 4개 언어 (안내할 산길이 아니면 null) */
export function pathName(ko) {
  const k = tightOf(ko);
  if (PATHS[k]) return { n: four(PATHS[k]), top: 1 };
  for (const [re, en, zh, ja] of KINDS) {
    const base = k.replace(re, "");
    if (!re.test(k) || !/^[가-힣]{2,8}$/.test(base)) continue;
    const r = cap(romanize(base));
    return { n: { ko, en: `${r} ${en}`, zh: `${r} ${zh}`, ja: `${kana(base)}${ja}` } };
  }
  return null;
}

/** 봉우리 한자 이름 (중국어 간체, 일본어 — 같으면 한 번만) */
const HANJA = {
  남산: ["南山"], 낙산: ["骆山", "駱山"], 와우산: ["卧牛山", "臥牛山"], 인왕산: ["仁王山"], 인수봉: ["仁寿峰"], 백운대: ["白云台", "白雲台"], 만경대: ["万景台"], 노적봉: ["露积峰", "露積峰"], 장군봉: ["将军峰", "将軍峰"],
  용암봉: ["龙岩峰", "龍岩峰"], 일출봉: ["日出峰"], 월출봉: ["月出峰"], 영봉: ["灵峰", "霊峰"], 용출봉: ["龙出峰", "龍出峰"], 사모바위: ["纱帽岩", "紗帽岩"], 의상봉: ["义湘峰", "義湘峰"], 매봉: ["鹰峰", "鷹峰"], 수도산: ["修道山"],
  개화산: ["开花山", "開花山"], 덕양산: ["德阳山", "徳陽山"], 백산: ["白山"], 용두산: ["龙头山", "龍頭山"], 천마산: ["天马山", "天馬山"], 옥녀봉: ["玉女峰"], 봉래산: ["蓬莱山"], 태종산: ["太宗山"], 마안산: ["马鞍山", "馬鞍山"],
  울산바위: ["蔚山岩"], 울산바위서봉: ["蔚山岩西峰"], 집선봉: ["集仙峰"], 선녀봉: ["仙女峰"], 달마봉: ["达摩峰", "達磨峰"], 비선대: ["飞仙台", "飛仙台"], 마등봉: ["马等峰", "馬等峰"], 나한봉: ["罗汉峰", "羅漢峰"], 신선봉: ["神仙峰"], 노인봉: ["老人峰"], 세존봉: ["世尊峰"],
  천화대: ["天花台"], 대청봉: ["大青峰"], 사라봉: ["沙罗峰", "沙羅峰"], 도두봉: ["道头峰", "道頭峰"], 비양봉: ["飞扬峰", "飛揚峰"], 수월봉: ["水月峰"], 당산봉: ["堂山峰"], 산방산: ["山房山"], 송악산: ["松岳山"], 삼매봉: ["三梅峰"],
  영주산: ["瀛洲山"], 남산봉: ["南山峰"], 성산일출봉: ["城山日出峰"], 식산봉: ["食山峰"], 서우봉: ["犀牛峰"], 삼각봉: ["三角峰"], 죽도봉: ["竹岛峰", "竹島峰"], 죽도산: ["竹岛山", "竹島山"], 화부산: ["花浮山"],
};
/** 로마자 규칙대로 하면 어색한 이름 */
const PEAK_EN = { 봉래산: "Bongnaesan", 울산바위: "Ulsanbawi", 울산바위서봉: "Ulsanbawi West Peak", 성산일출봉: "Seongsan Ilchulbong", 사모바위: "Samo Bawi", 영봉: "Yeongbong" };
export function peakName(ko) {
  if (/한라산.*정상/.test(ko)) return { ko: "한라산 정상 (동릉)", en: "Hallasan Summit (East Ridge)", zh: "汉拿山顶（东陵）", ja: "漢拏山 頂上（東稜）" };
  const base = /백운대/.test(ko) ? "백운대" : ko.replace(/^설악산\s*/, ""), h = HANJA[base];
  let en;
  if (PEAK_EN[base]) en = PEAK_EN[base];
  else if (/오름$/.test(base)) en = `${cap(romanize(base.replace(/오름$/, "")))} Oreum`;
  else if (/바위$/.test(base)) en = `${cap(romanize(base.replace(/바위$/, "")))} Rock`;
  else if (/^\d+봉$/.test(base)) en = `Peak ${parseInt(base)}`;
  else en = cap(romanize(base));
  return { ko: base, en, zh: h?.[0] ?? en, ja: h ? (h[1] ?? h[0]) : /^\d+봉$/.test(base) ? `${parseInt(base)}峰` : kana(base) };
}
