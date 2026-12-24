/** 시장 간판·값표 그림: 가게 이름은 모두 지어낸 것. 한 장(2048×3456)에 모아 두고 칸으로 나눠 씀 */
import * as THREE from "three";
import { hash } from "../field";
import { GOODS, type Good } from "../goodsList";
import { streetMaterial } from "../lit";

export type Trade =
  | "jeon" | "gimbap" | "sundae" | "yukhoe" | "noodle" | "bunsik" | "fried" | "mandu" | "hotteok"
  | "fish" | "crab" | "dryfish" | "veg" | "fruit" | "grain" | "chili" | "banchan" | "tteok" | "meat"
  | "fabric" | "hanbok" | "bed" | "clothes" | "shoes" | "bags" | "kitchen" | "flower" | "snack" | "tangerine";

/** 업종: [돌출 간판 말, 바탕색, 글자색, 가게 이름 둘] */
export const TRADE: Record<Trade, [string, string, string, string, string]> = {
  jeon: ["빈대떡", "#b3231b", "#fff3d2", "순이네 녹두빈대떡", "맷돌집 모둠전"],
  gimbap: ["김밥", "#1f5e3a", "#fff8e0", "꼬마김밥 단비네", "모녀분식 김밥"],
  sundae: ["순대", "#7a2417", "#ffe9b8", "왕순대 고향집", "족발·머리고기 장터"],
  yukhoe: ["육회", "#8c1416", "#ffffff", "형제네 육회낙지", "육회탕탕이 한마당"],
  noodle: ["칼국수", "#e0a11c", "#3a1408", "손칼국수 할머니집", "잔치국수 온정"],
  bunsik: ["떡볶이", "#d43a1c", "#fff6d8", "매운떡볶이 참새방앗간", "분식천국 어묵마을"],
  fried: ["닭강정", "#c9261f", "#ffe14a", "바삭 닭강정", "옛날튀김 골목집"],
  mandu: ["만두", "#a82a20", "#ffffff", "손만두 김오른집", "찐빵만두 하얀김"],
  hotteok: ["호떡", "#e8a31a", "#5a2208", "씨앗호떡 달콤", "꽈배기 도너츠 빙글"],
  fish: ["생선", "#1c4e8c", "#ffffff", "싱싱수산 갈매기", "바다생선 도매 물결"],
  crab: ["대게", "#c2401c", "#fff6e0", "대게나라 집게발", "활어회센터 파도"],
  dryfish: ["건어물", "#2a5a78", "#fff2c8", "건어물 큰바다", "멸치·김 해풍상회"],
  veg: ["채소", "#2f7a34", "#ffffff", "새벽밭 야채", "초록농산 산지직송"],
  fruit: ["과일", "#d8541c", "#fff8d8", "청과 햇살", "꿀과일 단골집"],
  grain: ["잡곡", "#8a5a24", "#fff4d8", "곡물상회 알알이", "방앗간 참기름 고소"],
  chili: ["고추", "#a81c14", "#fff0c8", "고추·마늘 매운집", "방앗간 고춧가루"],
  banchan: ["반찬", "#d8902a", "#40180a", "반찬 엄마손맛", "김치·젓갈 곰삭은집"],
  tteok: ["떡", "#d8607a", "#ffffff", "떡방앗간 보름달", "시루떡 인절미 콩고물"],
  meat: ["정육", "#b01c22", "#ffffff", "한우정육 우직", "축산유통 참고기"],
  fabric: ["원단", "#27407a", "#f8ecc8", "비단·원단 금실은실", "주단포목 고운결"],
  hanbok: ["한복", "#8a2f5e", "#ffeef0", "한복 꽃수레", "맞춤한복 다홍치마"],
  bed: ["이불", "#3a6a8c", "#ffffff", "이불·커텐 포근", "솜틀집 폭신이불"],
  clothes: ["의류", "#54304a", "#ffe8c0", "멋쟁이 옷가게", "구제의류 보물찾기"],
  shoes: ["신발", "#24303c", "#ffd84a", "신발나라 발편한", "양말도매 세 켤레"],
  bags: ["가방", "#5a3a22", "#ffe8b8", "가방·잡화 멜빵", "모자·벨트 신사방"],
  kitchen: ["그릇", "#4a5a64", "#ffffff", "그릇·주방 반짝", "만물잡화 없는게없네"],
  flower: ["꽃", "#c23a6a", "#fff4e8", "꽃다발 봄날", "화훼농원 들꽃"],
  snack: ["과자", "#e07018", "#ffffff", "수입과자 알록달록", "생활잡화 천냥"],
  tangerine: ["감귤", "#ec7a14", "#ffffff", "감귤·한라봉 돌담농원", "오메기떡 감귤초콜릿"],
};
const TRADES = Object.keys(TRADE) as Trade[];
/** 이름 둘 더 */
const MORE: Record<Trade, [string, string]> = {
  jeon: ["전 부치는 막내딸", "빈대떡 노릇노릇"], gimbap: ["김밥 한입가득", "충무김밥 돛단배"], sundae: ["순대국밥 뚝배기", "편육·족발 푸짐"], yukhoe: ["육회비빔밥 새벽", "낙지·육회 두꺼비"], noodle: ["수제비 옹심이 정", "보리밥·칼국수 소쿠리"], bunsik: ["떡튀순 삼총사", "어묵·물떡 따끈"], fried: ["통닭 가마솥", "새우튀김 바스락"], mandu: ["고기만두 복주머니", "왕찐빵 모락모락"], hotteok: ["옥수수호떡 바글", "붕어빵 꼬리"],
  fish: ["제철생선 첫배", "횟감 직송 등대"], crab: ["홍게·킹크랩 만선", "산지직송 활어"], dryfish: ["황태·오징어 덕장", "굴비 줄줄이"], veg: ["밭에서 온 아침", "나물·쌈채소 이슬"], fruit: ["과일박스 도매", "제철과일 새콤"], grain: ["쌀·잡곡 됫박", "참깨 들깨 볶는집"], chili: ["햇마늘 접", "태양초 빻는집"], banchan: ["매일반찬 솜씨", "장아찌·젓갈 항아리"], tteok: ["가래떡 쑥쑥", "답례떡 이바지"], meat: ["돼지고기 도매 통큰", "한우 사골 진국"],
  fabric: ["커텐지·면 도매", "양복지 재단사"], hanbok: ["아동한복 색동", "혼수한복 연지"], bed: ["침구 도매 새하얀", "혼수이불 목화"], clothes: ["여성복 균일가", "등산복·작업복"], shoes: ["수제화 구두골", "장화·운동화"], bags: ["여행가방 바퀴", "지갑·우산"], kitchen: ["주방용품 도매", "제기·유기 놋"], flower: ["꽃시장 안개", "화분·다육이"], snack: ["건과·견과 와르르", "사탕·젤리 도매"], tangerine: ["제주과일 택배", "천혜향 과즙"],
};
const TAGS = ["도·소매", "택배 가능", "원조", "50년 전통", "단체 환영", "직접 만듭니다", "주문 제작", "산지 직송"];

const CARD: Partial<Record<Good, [string, string]>> = {
  bindaetteok: ["녹두빈대떡", "5,000"], jeon: ["모둠전", "15,000"], gimbap: ["꼬마김밥", "3,000"], tteokbokki: ["떡볶이", "4,000"], sundae: ["찰순대", "8,000"], jokbal: ["족발", "20,000"], mandu: ["왕만두 5개", "5,000"], eomuk: ["어묵 1개", "1,000"], twigim: ["모둠튀김", "5,000"], dakgangjeong: ["닭강정", "10,000"], hotteok: ["씨앗호떡", "2,000"],
  kimchi: ["배추김치", "10,000"], muchim: ["무침 한팩", "5,000"], namul: ["나물 한팩", "3,000"], jorim: ["조림 한팩", "4,000"], jeotgal: ["젓갈", "10,000"], songpyeon: ["송편", "5,000"], injeolmi: ["인절미", "3,000"], yukhoe: ["육회", "19,000"],
  godeungeo: ["고등어 2마리", "10,000"], galchi: ["은갈치", "20,000"], gwangeo: ["가자미", "10,000"], ureok: ["우럭", "15,000"], ojingeo: ["오징어 3마리", "20,000"], muneo: ["자숙문어", "35,000"], crab: ["대게", "시가"], jogae: ["바지락 1kg", "5,000"], saeu: ["새우 1kg", "15,000"], meongge: ["멍게", "10,000"],
  myeolchi: ["국물멸치", "10,000"], dried_squid: ["건오징어", "25,000"], bugeo: ["황태", "15,000"], gim: ["재래김", "5,000"], rice: ["햅쌀", "국산"], beans: ["서리태", "국산"], redbean: ["국산팥", "12,000"], mixgrain: ["혼합잡곡", "7,000"], gochu: ["건고추", "국산"], gochugaru: ["태양초", "국산"], garlic: ["깐마늘", "8,000"], daechu: ["대추", "10,000"], nuts: ["햇밤", "7,000"],
  apple: ["꿀사과", "10,000"], pear: ["신고배", "3개 만원"], tangerine: ["감귤", "5,000"], hallabong: ["한라봉", "15,000"], persimmon: ["단감", "5,000"], strawberry: ["딸기", "8,000"], grape: ["포도", "10,000"], banana: ["바나나", "4,000"], cabbage: ["배추 3포기", "10,000"], radish: ["햇무", "2,000"], greens: ["시금치", "3,000"], daepa: ["대파 1단", "3,000"], onion: ["양파", "3,000"], potato: ["감자·고구마", "5,000"], carrot: ["당근", "2,000"], cucumber: ["오이 5개", "3,000"], chili: ["풋고추", "2,000"], mushroom: ["표고버섯", "5,000"], tofu: ["손두부", "3,000"], eggs: ["계란 한판", "7,000"],
  flowers: ["꽃다발", "10,000"], snacks: ["3봉지", "5,000"], jars: ["참기름", "국산"], socks: ["양말", "10켤레 만원"], clothes: ["티셔츠", "만원"], bolts: ["원단 1마", "5,000"], blankets: ["극세사", "39,000"], hanging: ["균일가", "만원"], hanbok: ["맞춤한복", "문의"], shoes: ["운동화", "15,000"], bags: ["가방", "20,000"], pots: ["양은냄비", "8,000"], meat: ["한우 100g", "9,900"], bread: ["꽈배기 3개", "2,000"], dryfish_row: ["굴비 한두름", "30,000"], packs: ["떡 3팩", "10,000"],
};
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';
const HANDS = '"Nanum Pen Script", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", cursive';
const S = 2048, SH = 3456, BW = 512, BH = 96, HY = 30 * BH, HS = 128, CY = HY + 2 * HS, CW = 128, CH = 58;

type Rect = [number, number, number, number];
const uv = (x: number, y: number, w: number, h: number): Rect => [x / S, 1 - (y + h) / SH, (x + w) / S, 1 - y / SH];
/** 가로 간판 (업종마다 네 가지) */
export const boardRect = (t: Trade, k: number): Rect => {
  const i = TRADES.indexOf(t) * 4 + (k & 3);
  return uv((i % 4) * BW + 1, Math.floor(i / 4) * BH + 1, BW - 2, BH - 2);
};
/** 옆으로 튀어나온 네모 간판 */
export const hangRect = (t: Trade): Rect => {
  const i = TRADES.indexOf(t);
  return uv((i % 16) * HS + 1, HY + Math.floor(i / 16) * HS + 1, HS - 2, HS - 2);
};
/** 값표 */
export const cardRect = (g: Good): Rect => {
  const i = GOODS[g][0];
  return uv((i % 16) * CW + 1, CY + Math.floor(i / 16) * CH + 1, CW - 2, CH - 2);
};

export function boardAtlas(aniso: number, small = false) {
  const c = document.createElement("canvas"), k0 = small ? 0.625 : 1;
  c.width = S * k0;
  c.height = SH * k0;
  const x = c.getContext("2d")!;
  x.scale(k0, k0);
  x.textAlign = "center";
  x.textBaseline = "middle";
  const fit = (s: string, px: number, max: number, w = 800, f = FONT) => {
    x.font = `${w} ${px}px ${f}`;
    while (x.measureText(s).width > max && px > 12) x.font = `${w} ${(px -= 2)}px ${f}`;
  };
  TRADES.forEach((t, ti) => {
    const [word, bg, fg, a, b] = TRADE[t];
    [a, b, ...MORE[t]].forEach((name, k) => {
      const i = ti * 4 + k, X = (i % 4) * BW, Y = Math.floor(i / 4) * BH;
      const [B, F] = [[bg, fg], hash(ti * 7) < 0.5 ? ["#f6f2e6", bg] : [bg, fg], [["#f4efe0", "#1c1a18"], ["#ffd52a", "#20180c"], ["#1d2126", "#ffe08a"], ["#2b6b3a", "#ffffff"]][Math.floor(hash(i * 13) * 4)], [["#ffffff", bg], [fg, bg], ["#7a4a2a", "#f8ead0"]][Math.floor(hash(i * 17) * 3)]][k];
      x.fillStyle = B;
      x.fillRect(X, Y, BW, BH);
      const g = x.createLinearGradient(0, Y, 0, Y + BH);
      g.addColorStop(0, "rgba(255,255,255,0.16)");
      g.addColorStop(1, "rgba(0,0,0,0.18)");
      x.fillStyle = g;
      x.fillRect(X, Y, BW, BH);
      x.fillStyle = F;
      x.globalAlpha = 0.9;
      if (k === 3) x.fillRect(X, Y, BW, 7);
      if (k & 1) x.fillRect(X, Y + BH - 12, BW, 5);
      else if (k === 0) {
        x.strokeStyle = F;
        x.lineWidth = 3;
        x.strokeRect(X + 7, Y + 7, BW - 14, BH - 14);
      }
      x.globalAlpha = 1;
      const tag = TAGS[Math.floor(hash(i * 3) * TAGS.length)];
      if (k === 2) {
        // 앞에 파는 것을 네모로
        x.fillStyle = B === "#f4efe0" ? bg : F;
        x.fillRect(X + 10, Y + 12, 104, BH - 24);
        x.fillStyle = B === "#f4efe0" ? fg : B;
        fit(word, 50, 94);
        x.fillText(word, X + 62, Y + BH * 0.51);
        x.fillStyle = F;
        fit(name, 54, 270);
        x.fillText(name, X + 256, Y + BH * 0.5);
      } else {
        fit(name, 58, 360);
        x.fillText(name, X + 206, Y + BH * 0.5);
      }
      fit(`${1 + Math.floor(hash(i) * 180)}호`, 28, 90, 700);
      x.fillText(`${1 + Math.floor(hash(i) * 180)}호`, X + 446, Y + BH * 0.34);
      fit(tag, 21, 104, 700);
      x.fillText(tag, X + 446, Y + BH * 0.67);
    });
    const X = (ti % 16) * HS, Y = HY + Math.floor(ti / 16) * HS;
    x.fillStyle = ti % 3 === 1 ? "#f8f4e8" : bg;
    x.fillRect(X, Y, HS, HS);
    x.strokeStyle = ti % 3 === 1 ? bg : fg;
    x.lineWidth = 6;
    x.strokeRect(X + 6, Y + 6, HS - 12, HS - 12);
    x.fillStyle = ti % 3 === 1 ? bg : fg;
    if (word.length > 2) {
      fit(word, 42, HS - 22);
      x.fillText(word, X + HS / 2, Y + HS / 2);
    } else {
      const px = word.length === 1 ? 92 : 54;
      x.font = `800 ${px}px ${FONT}`;
      [...word].forEach((ch, q) => x.fillText(ch, X + HS / 2, Y + HS / 2 + (q - (word.length - 1) / 2) * 53 + 2));
    }
  });
  (Object.keys(GOODS) as Good[]).forEach((g) => {
    const i = GOODS[g][0], X = (i % 16) * CW, Y = CY + Math.floor(i / 16) * CH, [n, p] = CARD[g] ?? ["", ""], h = hash(i * 11 + 2);
    x.fillStyle = h < 0.45 ? "#c79a62" : h < 0.7 ? "#fbf7ea" : h < 0.85 ? "#ffe45a" : "#1f5a34";
    x.fillRect(X, Y, CW, CH);
    x.fillStyle = h < 0.45 ? "#1c1410" : h < 0.85 ? "#161412" : "#ffffff";
    fit(n, 25, CW - 12, 700, HANDS);
    x.fillText(n, X + CW / 2, Y + 17);
    x.fillStyle = h < 0.85 ? "#c01818" : "#ffe45a";
    fit(p, 31, CW - 12, 800, HANDS);
    x.fillText(p, X + CW / 2, Y + 42);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
/** 어귀 간판: 시장 이름 (한글·영문) */
export function gateTexture(name: string, en: string, bg: string, fg: string, aniso: number) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = bg;
  x.fillRect(0, 0, 1024, 256);
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(255,255,255,0.16)");
  g.addColorStop(1, "rgba(0,0,0,0.22)");
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 256);
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = fg;
  let px = 150;
  const f = () => (x.font = `900 ${px}px ${FONT}`);
  f();
  while (x.measureText(name).width > 900 && px > 40) {
    px -= 4;
    f();
  }
  x.fillText(name, 512, 112);
  x.font = `700 38px ${FONT}`;
  x.fillText(en, 512, 214);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
/** 간판 재질: 꼭짓점 색의 r이 불 켜진 정도 */
export const boardMaterial = (t: THREE.Texture, key = "") =>
  streetMaterial(
    {
      key: "mkboard" + key,
      uniforms: { tBd: { value: t } },
      vertHead: "attribute vec4 aC; varying vec2 vU; flat varying float vL;",
      vertEnd: "vU = uv; vL = aC.r / 255.0;",
      fragHead: "uniform sampler2D tBd; varying vec2 vU; flat varying float vL;",
      frag: `
  vec3 c = texture2D(tBd, vU).rgb; if (!gl_FrontFacing) c = vec3(0.62, 0.56, 0.46);
  diffuseColor.rgb = c * (0.86 + 0.16 * vn(vW.xz * 3.0 + vW.y * 4.0)) * (1.0 - 0.5 * vL);
  sEmis = c * vL * mix(0.42, 0.62, uNight); sRough = 0.42; sAO = 0.85;`,
    },
  );
