/**
 * 실제 가게 이름 간판의 생김새: 이름·업종으로 글꼴, 색, 간판 꼴, 작은 그림을 정함 (같은 가게는 늘 같은 모습).
 *
 * - 널리 알려진 체인(BRANDS)은 실제 상표 그림(brandLogos.json + public/street/logos.webp, 만들기 scripts/street/logos.mjs)을 걺.
 *   그림이 없는 곳은 실제 간판에 적힌 말과 색·글씨 느낌만. 사용 허가는 앱 주인이 받음(docs/brand-logos.md) — 빼야 하면 LOGO_OFF에 적거나 LOGO_ON을 끔.
 * - 나머지는 업종에 어울리는 공개 글꼴(SIL OFL, scripts/street/signfonts.py)과 직접 그린 그림.
 */
import LOGOS from "@/data/brandLogos.json";
import { dataUrl } from "@/lib/offline";
import { hash } from "./field";
import type { SignLang, SignName } from "./names";

/** 꼴: 0 판 간판 1 테두리 있는 판 2 도드라진 글자(뒤에서 빛) 3 네온 4 둥근 돌출 간판 */
export type SignForm = 0 | 1 | 2 | 3 | 4;
export interface SignStyle {
  main: string;
  sub: string;
  bg: string;
  fg: string;
  ac: string;
  font: string;
  subFont: string;
  form: SignForm;
  icon: Icon | "";
  /** 아래 강조 띠 */
  bar: boolean;
  /** 실제 상표 그림 (있으면 글자 대신·글자와 함께) */
  logo?: Logo;
}
/** 상표 그림 한 칸: r = 그림 판에서 [왼쪽, 위, 너비, 높이], k = w 글자까지 든 상표 · m 표시만(이름은 글자로), bg = 간판 바탕 */
export interface Logo {
  r: [number, number, number, number];
  k: "w" | "m";
  bg?: string;
  /** 글자색 (m일 때) */
  fg?: string;
}

// ── 글꼴
const FILES = ["blackhan", "dohyeon", "jua", "bagel", "gasoek", "songmyung", "gowun", "pen", "brush", "dokdo", "yeonsung", "gugi", "lobster", "bebas", "abril", "pacifico", "righteous", "poppins", "playfair", "dela", "yusei", "kaisei", "reggae", "kuaile", "huangyou", "mashan", "xiaowei"];
/** 글씨가 작게 나오는 붓·펜 글꼴은 키움 */
export const GROW: Record<string, number> = { pen: 1.32, brush: 1.32, dokdo: 1.36, yeonsung: 1.12, bebas: 1.22, mashan: 1.12, gugi: 0.92, dela: 0.88, gasoek: 0.92, bagel: 1.04 };
const fonts = new Map<string, Promise<void>>();
/** 못 받으면 기기 글꼴로 */
export function loadFont(id: string): Promise<void> {
  let p = fonts.get(id);
  if (!p) {
    p = FILES.includes(id)
      ? new FontFace("kqs-" + id, `url(${dataUrl(`/street/fonts/${id}.woff2`)}) format("woff2")`)
          .load()
          .then((f) => void document.fonts.add(f))
          .catch(() => void fonts.delete(id))
      : Promise.resolve();
    fonts.set(id, p);
  }
  return p;
}
const REST = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", "PingFang SC", "Noto Sans SC", "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif';
export const family = (id: string) => `"kqs-${id}", ${REST}`;

const w = (s: string) => s.split(" ");
const KO: Record<string, string[]> = {
  food: w("blackhan dohyeon brush songmyung jua yeonsung dokdo gasoek"), cafe: w("gowun pen jua dohyeon bagel songmyung gugi"), bar: w("dokdo brush gugi blackhan gasoek"),
  style: w("gowun songmyung dohyeon gugi jua"), mart: w("blackhan jua dohyeon"), stay: w("gowun songmyung dohyeon"), art: w("songmyung gowun pen gugi"), shop: w("jua dohyeon bagel yeonsung blackhan"),
  pharm: w("dohyeon blackhan"), health: w("dohyeon gowun blackhan"), bank: w("dohyeon"), etc: w("dohyeon blackhan jua"), wood: w("songmyung brush gowun yeonsung"),
};
const LA: Record<string, string[]> = {
  food: w("bebas righteous lobster poppins abril"), cafe: w("playfair lobster pacifico poppins abril"), bar: w("bebas righteous lobster abril"), style: w("playfair abril poppins bebas"),
  stay: w("playfair poppins abril"), art: w("abril playfair bebas"), wood: w("playfair lobster abril"), shop: w("poppins righteous pacifico bebas"), etc: w("poppins bebas"),
};
const JA: Record<string, string[]> = { food: w("dela reggae kaisei yusei"), cafe: w("yusei kaisei"), bar: w("reggae dela"), style: w("kaisei yusei"), wood: w("kaisei"), art: w("kaisei"), stay: w("kaisei"), etc: w("dela yusei") };
const ZH: Record<string, string[]> = { food: w("huangyou mashan kuaile xiaowei"), cafe: w("kuaile xiaowei"), bar: w("mashan huangyou"), style: w("xiaowei"), wood: w("mashan xiaowei"), art: w("xiaowei"), stay: w("xiaowei"), etc: w("huangyou kuaile") };

// ── 색: [바탕, 글자, 강조]
type Pal = [string, string, string][];
const PALS: Record<string, Pal> = {
  food: [["#8c1f17", "#fff1d6", "#f0b64a"], ["#f2ead8", "#7a1c14", "#c98a2b"], ["#20201f", "#f6e7c4", "#d8552b"], ["#b5381f", "#fffaf0", "#ffd36b"], ["#3a2418", "#f5dfae", "#d8552b"], ["#e3a62a", "#2a1608", "#a3271a"], ["#ffffff", "#b3261c", "#2b2523"], ["#1f3d34", "#f5ecd2", "#e0a23a"], ["#24344f", "#fdf6e6", "#e98a4a"]],
  cafe: [["#f4f0e8", "#2c2622", "#a8683a"], ["#1e1d1c", "#f4f0e8", "#c99a62"], ["#5a3d29", "#f8ecd8", "#e0b071"], ["#2c4a3e", "#f4efdf", "#d7b46a"], ["#ffffff", "#3a2c22", "#d0774f"], ["#d9c6a5", "#33241a", "#7f4428"], ["#33404c", "#f3efe6", "#e6b98f"], ["#e9c9c0", "#4a2a28", "#a44a45"], ["#c9d6cf", "#23382f", "#4a7a62"]],
  bar: [["#141418", "#ffcf6b", "#ff6a4d"], ["#201018", "#ff9d8a", "#ffd36b"], ["#131a26", "#8fd6ff", "#ff7fb0"], ["#e0a32a", "#24160a", "#ffffff"], ["#14201c", "#b8f0c8", "#ffd36b"]],
  pharm: [["#ffffff", "#0f7a4a", "#d8342c"], ["#0f7a4a", "#ffffff", "#d9f26a"]],
  health: [["#ffffff", "#1c5a8c", "#39a7a0"], ["#1f5f8f", "#ffffff", "#9fe0dc"], ["#eef4f5", "#17605e", "#e0854a"]],
  bank: [["#ffffff", "#1d3f7a", "#3f9bd8"], ["#1d3f7a", "#ffffff", "#8cc8f0"]],
  mart: [["#ffffff", "#c0281f", "#1f7a43"], ["#17683f", "#ffffff", "#ffd84a"], ["#e8a01e", "#2b1705", "#b3261c"], ["#24509a", "#ffffff", "#ffd84a"]],
  style: [["#1c1c1e", "#ffffff", "#d8b98a"], ["#ffffff", "#1c1c1e", "#b04a62"], ["#e9dfd8", "#4a3230", "#b3705c"], ["#a23a55", "#fff4f2", "#ffd0c0"], ["#e6e4ea", "#3b3550", "#7a68b8"], ["#dfe6e2", "#24352e", "#5a8a72"]],
  stay: [["#1f2c40", "#f0dca6", "#c9a35a"], ["#efe9dc", "#33302a", "#9a7a44"], ["#4a3324", "#f6e7c8", "#d9a860"]],
  art: [["#ffffff", "#1c1c1c", "#d8452f"], ["#222428", "#f2f0ea", "#e0b04a"], ["#e8e2d4", "#3a3128", "#47708a"]],
  shop: [["#22395a", "#ffffff", "#ffc94f"], ["#f3efe4", "#2a2522", "#c8553a"], ["#1f4a3a", "#f6efd8", "#e0a84a"], ["#ffffff", "#c22f24", "#24509a"], ["#d9a52b", "#241c12", "#8c2a1c"], ["#3a3430", "#e8c98a", "#c8553a"], ["#f3d9d2", "#7a2f3a", "#3f7a72"]],
  etc: [["#ffffff", "#24509a", "#e0752a"], ["#24509a", "#ffffff", "#ffd84a"], ["#e9e4d8", "#1f5a46", "#c8553a"], ["#f2c230", "#2a2410", "#b3261c"]],
  wood: [["#4a3324", "#f3e7cc", "#c98a4a"], ["#efe6d2", "#33261c", "#8c2f22"], ["#2a241f", "#e9d7a8", "#b0693a"], ["#5c4030", "#fbf2dd", "#d8a860"], ["#e6dcc6", "#6b2a20", "#3f5a48"], ["#39453c", "#efe5cb", "#d0a458"]],
};

/** 상표 그림을 모두 끄고 글자 간판으로 되돌리는 스위치와, 하나씩 빼는 목록 (BRANDS 둘째 칸의 말) */
const LOGO_ON = true;
const LOGO_OFF: string[] = [];
const BOOK = LOGOS as unknown as { size: [number, number]; v: string; logos: Record<string, Logo> };
export const LOGO_SIZE = BOOK.size;
export const LOGO_FILE = `/street/logos.webp?v=${BOOK.v}`;
const logoOf = (id: string): Logo | undefined => (LOGO_ON && !LOGO_OFF.includes(id) ? BOOK.logos[id] : undefined);

// ── 이름난 체인: [이름 규칙(띄어쓰기 없는 소문자), 간판에 적힌 말, 바탕, 글자, 강조(띠, 없으면 ""), 글꼴, 꼴]
type Brand = [RegExp, string, string, string, string, string, SignForm?];
const BRANDS: Brand[] = [
  [/^(cu|씨유)$/, "CU", "#5f2a84", "#ffffff", "#8dc63f", "poppins"],
  [/^gs25|^지에스25/, "GS25", "#ffffff", "#0a63b5", "#38c0d0", "poppins"],
  [/^(세븐일레븐|7-?eleven)/, "7-ELEVEN", "#ffffff", "#0a7a4c", "#f0752a", "poppins"],
  [/^(이마트24|emart24)/, "emart24", "#ffb81c", "#3b3431", "", "poppins"],
  [/^(스타벅스|starbucks)/, "STARBUCKS", "#1e3b32", "#ffffff", "", "poppins", 2],
  [/^(투썸|atwosome)/, "A TWOSOME PLACE", "#1b1a1a", "#ffffff", "#c4122f", "playfair"],
  [/^(이디야|ediya)/, "EDIYA COFFEE", "#1c2d5a", "#ffffff", "", "poppins", 2],
  [/^(메가mgc|메가엠지씨|메가커피|메가mg|megamgc|megacoffee)/, "MEGA MGC COFFEE", "#ffc800", "#3a1f10", "", "bebas"],
  [/^(컴포즈|compose)/, "COMPOSE COFFEE", "#ffd200", "#1f1c1a", "", "bebas"],
  [/^(빽다방|paik)/, "빽다방", "#ffe000", "#17336e", "#17336e", "gasoek"],
  [/^(커피빈|thecoffeebean)/, "The Coffee Bean", "#3b2417", "#f6ecd9", "", "playfair"],
  [/^(할리스|hollys)/, "HOLLYS", "#a8142a", "#ffffff", "", "poppins", 2],
  [/^(엔제리너스|angelinus|angel-in-us)/, "Angel-in-us", "#3a2a22", "#f5ead8", "", "lobster"],
  [/^(탐앤탐스|tomntoms|tom&toms)/, "TOM N TOMS", "#ffffff", "#7b1a22", "#7b1a22", "abril"],
  [/^(폴바셋|paulbassett)/, "PAUL BASSETT", "#1a1a1a", "#e8dcc4", "", "playfair", 2],
  [/^(바나프레소|banapresso)/, "banapresso", "#f05a78", "#ffffff", "", "poppins"],
  [/^(매머드|mammoth)/, "MAMMOTH COFFEE", "#ffffff", "#d3201f", "", "bebas"],
  [/^더벤티|^theventi/, "THE VENTI", "#5b2a82", "#ffffff", "", "bebas"],
  [/^(텐퍼센트|10%)/, "10% COFFEE", "#ffffff", "#1a1a1a", "", "poppins"],
  [/^(공차|gongcha)/, "Gong cha", "#a5132d", "#ffffff", "", "playfair"],
  [/^(설빙|sulbing)/, "설빙", "#ffffff", "#5b4032", "#8fc8d8", "songmyung"],
  [/^(카페베네|caffebene)/, "Caffé bene", "#3a2417", "#f3e6cf", "", "playfair"],
  [/^(파리바게|parisbaguette)/, "PARIS BAGUETTE", "#17315f", "#ffffff", "", "playfair", 2],
  [/^(뚜레쥬르|touslesjours)/, "TOUS les JOURS", "#1f4a38", "#f4ecd8", "", "playfair"],
  [/^(배스킨|baskin)/, "baskin robbins", "#f26ca0", "#ffffff", "#2a5cc0", "bagel"],
  [/^(던킨|dunkin)/, "DUNKIN'", "#ffffff", "#f06a1e", "#e0257c", "bagel"],
  [/^(크리스피|krispy)/, "Krispy Kreme", "#ffffff", "#12623c", "#d3202c", "lobster"],
  [/^(맥도날드|mcdonald)/, "McDonald's", "#d9281c", "#ffcb1f", "", "poppins"],
  [/^(버거킹|burgerking)/, "BURGER KING", "#f5ebdc", "#d62300", "#ff8732", "bagel"],
  [/^(롯데리아|lotteria)/, "LOTTERIA", "#d9201c", "#ffffff", "", "righteous"],
  [/^kfc/, "KFC", "#c4142c", "#ffffff", "", "abril"],
  [/^(맘스터치|mom'?stouch)/, "MOM'S TOUCH", "#ffffff", "#d8232a", "#d8232a", "bagel"],
  [/^(써브웨이|서브웨이|subway)/, "SUBWAY", "#0a8a45", "#ffffff", "#ffc20e", "poppins"],
  [/^(노브랜드버거|nobrandburger)/, "No Brand Burger", "#ffd200", "#1a1a1a", "", "poppins"],
  [/^노브랜드/, "No Brand", "#ffd200", "#1a1a1a", "", "poppins"],
  [/^(프랭크버거|frankburger)/, "FRANK BURGER", "#c2202a", "#ffffff", "", "bebas"],
  [/^(이삭토스트|isaactoast)/, "ISAAC", "#d6232a", "#ffffff", "#ffd23a", "righteous"],
  [/^(도미노|domino)/, "Domino's Pizza", "#0b6aa8", "#ffffff", "#e0252f", "poppins"],
  [/^(피자헛|pizzahut)/, "Pizza Hut", "#c8102e", "#ffffff", "", "lobster"],
  [/^(bbq|비비큐)/, "BBQ", "#c8141e", "#ffffff", "#ffc928", "bagel"],
  [/^(bhc)/, "bhc", "#ffc21e", "#2a1810", "", "bagel"],
  [/^(교촌|kyochon)/, "교촌치킨", "#2a2320", "#e9c878", "", "songmyung"],
  [/^(굽네|goobne)/, "굽네치킨", "#d8241f", "#ffffff", "", "jua"],
  [/^깐부/, "깐부치킨", "#1f2a24", "#f4e3b0", "", "blackhan"],
  [/^푸라닭/, "푸라닭", "#111111", "#d9b66a", "", "gowun"],
  [/^둘둘치킨/, "둘둘치킨", "#c9261f", "#fff1c8", "", "blackhan"],
  [/^(본죽)/, "본죽", "#5a3424", "#f7ead0", "#e08a2c", "songmyung"],
  [/^(본도시락)/, "본도시락", "#3c2a20", "#f7ead0", "#e08a2c", "songmyung"],
  [/^(한솥)/, "한솥도시락", "#d8232a", "#ffffff", "#ffd23a", "blackhan"],
  [/^김밥천국/, "김밥천국", "#f47b20", "#ffffff", "#fff04a", "blackhan"],
  [/^김가네/, "김가네", "#ffffff", "#c9261f", "#c9261f", "blackhan"],
  [/^싸다김밥/, "싸다김밥", "#ffe14a", "#c9261f", "", "blackhan"],
  [/^새마을식당/, "새마을식당", "#1f5a34", "#ffffff", "#ffd23a", "blackhan"],
  [/^투다리/, "투다리", "#c9261f", "#ffffff", "", "brush"],
  [/^역전할머니/, "역전할머니맥주", "#1f1a17", "#ffd36b", "#c9261f", "brush"],
  [/^생활맥주/, "생활맥주", "#1a1a1a", "#ffffff", "#e8b22a", "dohyeon"],
  [/^(올리브영|oliveyoung)/, "OLIVE YOUNG", "#ffffff", "#7fb31c", "#f0805a", "poppins"],
  [/^(다이소|daiso)/, "DAISO", "#d8232a", "#ffffff", "", "poppins"],
  [/^(아트박스|artbox)/, "ARTBOX", "#ffffff", "#e0332c", "#2a5cc0", "bagel"],
  [/^(이니스프리|innisfree)/, "innisfree", "#ffffff", "#1f6a3e", "", "poppins"],
  [/^(에뛰드|etude)/, "ETUDE", "#f58fb0", "#ffffff", "", "poppins"],
  [/^(더페이스샵|thefaceshop)/, "THE FACE SHOP", "#ffffff", "#2a6a4a", "", "poppins"],
  [/^(아리따움|aritaum)/, "ARITAUM", "#f0607c", "#ffffff", "", "poppins"],
  [/^(토니모리|tonymoly)/, "TONYMOLY", "#ffffff", "#d8232a", "", "poppins"],
  [/^(미샤|missha)/, "MISSHA", "#1a1a1a", "#ffffff", "#d8232a", "poppins"],
  [/^(유니클로|uniqlo)/, "UNIQLO", "#e4002b", "#ffffff", "", "poppins"],
  [/^h&m/, "H&M", "#ffffff", "#d3121f", "", "lobster"],
  [/^(무신사|musinsa)/, "MUSINSA", "#111111", "#ffffff", "", "poppins", 2],
  [/^(뉴발란스|newbalance)/, "new balance", "#ffffff", "#d0202a", "", "poppins"],
  [/^(나이키|nike)/, "NIKE", "#111111", "#ffffff", "", "bebas", 2],
  [/^(아디다스|adidas)/, "adidas", "#ffffff", "#111111", "", "poppins"],
  [/^(크록스|crocs)/, "crocs", "#6dbb3a", "#ffffff", "", "poppins"],
  [/^(정관장|cheongkwanjang)/, "정관장", "#8e1420", "#f2d9a0", "", "songmyung"],
  [/^(오설록|osulloc)/, "OSULLOC", "#ffffff", "#2f4a34", "", "playfair", 2],
  [/^(롯데마트|lottemart)/, "LOTTE Mart", "#d8232a", "#ffffff", "", "poppins"],
  [/^(롯데시네마|lottecinema)/, "LOTTE CINEMA", "#d8232a", "#ffffff", "", "poppins"],
  [/^(롯데슈퍼)/, "LOTTE SUPER", "#d8232a", "#ffffff", "", "poppins"],
  [/^(롯데백화점)/, "LOTTE", "#ffffff", "#1a1a1a", "", "playfair", 2],
  [/^(홈플러스|homeplus)/, "Homeplus", "#ffffff", "#d8232a", "#d8232a", "poppins"],
  [/^(이마트|emart)/, "emart", "#ffc21e", "#3b3431", "", "poppins"],
  [/^하나로마트/, "하나로마트", "#ffffff", "#0a7a4c", "#1d5fae", "dohyeon"],
  [/^gs(더프레시|수퍼|슈퍼|thefresh)/, "GS THE FRESH", "#ffffff", "#2f8a3a", "", "poppins"],
  [/^(cgv|씨지브이|씨제이씨지브이)/, "CGV", "#d8232a", "#ffffff", "", "poppins"],
  [/^(메가박스|megabox)/, "MEGABOX", "#3b2a78", "#ffffff", "", "poppins"],
  [/^(교보문고|kyobo)/, "교보문고", "#1f5a3a", "#ffffff", "", "gowun", 2],
  [/^영풍문고/, "영풍문고", "#1d3f7a", "#ffffff", "", "gowun"],
  [/^알라딘/, "알라딘", "#ffffff", "#c83a6a", "#2a5cc0", "jua"],
  [/^(우리은행|wooribank)/, "우리은행", "#0f6cb8", "#ffffff", "", "dohyeon"],
  [/^(kb국민은행|국민은행|kbkookmin)/, "KB국민은행", "#ffbc00", "#5a5048", "", "dohyeon"],
  [/^(신한은행|shinhan)/, "신한은행", "#0a46d8", "#ffffff", "", "dohyeon"],
  [/^(하나은행|kebhana|hanabank)/, "하나은행", "#0a8a80", "#ffffff", "", "dohyeon"],
  [/^(ibk|기업은행)/, "IBK기업은행", "#0f4a9c", "#ffffff", "", "dohyeon"],
  [/^(nh)?농협/, "NH농협은행", "#ffffff", "#0a7a3e", "#f5b81e", "dohyeon"],
  [/^(sc제일|제일은행|standardchartered)/, "SC제일은행", "#ffffff", "#0a7a4c", "#1d7fd0", "dohyeon"],
  [/^(mg)?새마을금고/, "MG새마을금고", "#0f5fae", "#ffffff", "", "dohyeon"],
  [/^(bnk)?부산은행/, "BNK부산은행", "#c8202a", "#ffffff", "", "dohyeon"],
  [/^제주은행/, "제주은행", "#0a46d8", "#ffffff", "", "dohyeon"],
  [/^신협|^(?!극단).*신협$/, "신협", "#ffffff", "#1d5fae", "#1d5fae", "dohyeon"],
  [/우체국$/, "우체국", "#ffffff", "#d8232a", "#d8232a", "dohyeon"],
  [/^온누리약국/, "온누리약국", "#0a7a4c", "#ffffff", "", "dohyeon"],
  [/^(다비치안경|davich)/, "DAVICH", "#ffffff", "#1d3f9a", "#e0752a", "poppins"],
  [/^(준오헤어|juno)/, "JUNO HAIR", "#ffffff", "#1a1a1a", "", "poppins"],
  [/^리안헤어/, "RIAHN HAIR", "#1a1a1a", "#ffffff", "", "poppins"],
  [/^크린토피아/, "크린토피아", "#0f6cc0", "#ffffff", "#ffd23a", "jua"],
  [/^(네이처리퍼블릭|naturerepublic)/, "NATURE REPUBLIC", "#ffffff", "#1a1a1a", "", "poppins"],
  [/^(스킨푸드|skinfood)/, "SKINFOOD", "#ffc900", "#1a1a1a", "", "playfair"],
  [/^(라네즈|laneige)/, "LANEIGE", "#5f8dff", "#ffffff", "", "poppins"],
  [/^(스파오|spao)/, "SPAO", "#e60028", "#ffffff", "", "poppins"],
  [/^(에잇세컨즈|8seconds)/, "8 SECONDS", "#ffffff", "#e60012", "", "poppins"],
  [/^(미쏘|mixxo)/, "MIXXO", "#111111", "#ffffff", "", "playfair", 2],
  [/^(원더플레이스|wonderplace)/, "WONDER PLACE", "#111111", "#ffffff", "", "poppins", 2],
  [/^(abc마트|abc-?mart|에이비씨마트)/, "ABC MART", "#ffe100", "#e2001a", "", "abril"],
  [/^(라인프렌즈|linefriends)/, "LINE FRIENDS", "#06c755", "#ffffff", "", "poppins"],
  [/^(에그드랍|eggdrop)/, "EGGDROP", "#ffffff", "#1a1a1a", "", "poppins"],
  [/^(미스터피자|mr\.?pizza)/, "Mr. Pizza", "#ffffff", "#d8232a", "", "lobster"],
  [/^(파파이스|popeyes)/, "POPEYES", "#ffffff", "#f36f21", "", "bagel"],
  [/^(파스쿠찌|pascucci|caffepascucci|카페파스쿠찌)/, "PASCUCCI", "#ffffff", "#d3202c", "", "poppins"],
  [/^(페리카나|pelicana)/, "Pelicana", "#111111", "#ffffff", "", "lobster"],
  [/^(요거프레소|yogerpresso)/, "YOGERPRESSO", "#a51a2e", "#ffffff", "", "poppins"],
  [/^커피에반하다/, "커피에반하다", "#ff6a00", "#ffffff", "", "dohyeon"],
  [/^(롯데면세점|lottedutyfree)/, "LOTTE DUTY FREE", "#ea1d2d", "#ffffff", "", "poppins"],
  [/^(현대백화점|더현대|thehyundai)/, "THE HYUNDAI", "#264a42", "#ffffff", "", "poppins", 2],
  [/^하남돼지집/, "하남돼지집", "#1a1a1a", "#ffffff", "#d8232a", "blackhan"],
];

// ── 작은 그림 (100×100 칸 가운데가 0,0). 선·면은 직접 그린 것
type Ctx = CanvasRenderingContext2D;
const path = (d: string) => new Path2D(d);
const ICONS = {
  cup: "M-34-18H22V14Q22 34 0 34H-12Q-34 34-34 14ZM22-10H32Q44-8 42 6 40 20 22 18V10Q32 11 33 4 33-2 22-2ZM-40 40H28V46H-40ZM-18-26Q-26-34-18-42H-12Q-20-34-12-26ZM0-26Q-8-34 0-42H6Q-2-34 6-26Z",
  bread: "M-40 0Q-46-26-18-28 0-38 18-28 46-26 40 0 38 10 32 10V30H-32V10Q-38 10-40 0ZM-16-16-24 2H-16L-8-16ZM4-16-4 2H4L12-16ZM24-16 16 2H24L32-16Z",
  mug: "M-32-20H18V40H-32ZM18-8H34Q42-8 42 0V20Q42 28 34 28H18V20H32V0H18ZM-34-24Q-42-38-26-38-20-50-6-42 10-50 14-38 28-34 20-24ZM-22-8H-16V30H-22ZM-8-8H-2V30H-8ZM6-8H12V30H6Z",
  bowl: "M-42-6H42Q40 24 18 34V40H-18V34Q-40 24-42-6ZM-22-12 24-44 28-39-12-12ZM-34-12H-30Q-30-26-20-28-10-38 4-32L-4-26Q-24-24-26-12Z",
  meat: "M-40 6Q-44-26-10-34 30-42 40-10 48 24 10 32-34 40-40 6ZM-26 4Q-22 24 8 20 30 14 26-6 20-26-8-20-28-14-26 4ZM-4-2Q4-10 10-2 8 8-2 6Z",
  fish: "M-44 0Q-20-30 14-16L40-30Q32 0 40 30L14 16Q-20 30-44 0ZM-26-6A4 4 0 1 0-25.9-6ZM-8-14Q0 0-8 14H-3Q5 0-3-14Z",
  cross: "M-14-40H14V-14H40V14H14V40H-14V14H-40V-14H-14Z",
  tooth: "M-28-34Q0-24 28-34 44-14 28 12L22 40Q14 44 10 30 6 12 0 12-6 12-10 30-14 44-22 40L-28 12Q-44-14-28-34Z",
  glasses: "M-46-12H46V-4H40Q42 24 22 24 4 24 4-2H-4Q-4 24-22 24-42 24-40-4H-46ZM-32-4Q-34 16-22 16-12 16-12-4ZM12-4Q12 16 22 16 34 16 32-4Z",
  scissors: "M-34 40Q-46 22-28 18-14 18-14 28L-4 4-22-42Q-10-40-6-30L4-8 14-30Q18-40 30-42L12 4 22 28Q22 18 36 18 54 22 42 40 26 50 14 32L4 14-6 32Q-18 50-34 40ZM-28 26Q-36 34-26 36-18 34-22 28ZM34 26Q40 34 32 36 24 34 28 28Z",
  bag: "M-32-14H32L38 42H-38ZM-18-14V-22Q-16-42 0-42 16-42 18-22V-14H10V-22Q10-34 0-34-10-34-10-22V-14Z",
  shirt: "M-18-36Q0-24 18-36L46-18 34 6 24 0V40H-24V0L-34 6-46-18Z",
  bed: "M-46-26H-38V6H40Q46 6 46 14V34H38V24H-38V34H-46ZM-32-12H-14Q-8-12-8-6V2H-34ZM-4-8H34Q44-8 44 2H-4Z",
  frame: "M-40-36H40V36H-40ZM-30-26V26H30V-26ZM-24 20-8-6 4 10 12 0 24 20ZM14-14A6 6 0 1 0 14.1-14Z",
  book: "M-44-28Q-20-36-3-24V34Q-20 24-44 30ZM44-28Q20-36 3-24V34Q20 24 44 30Z",
  flower: "M0-6Q-14-40 0-42 14-40 0-6ZM0-6Q30-30 36-18 36-4 0-6ZM0-6Q30 10 22 22 8 26 0-6ZM0-6Q-30 10-22 22-8 26 0-6ZM0-6Q-30-30-36-18-36-4 0-6ZM-3 14H3V46H-3Z",
  star: "M0-42 12-14 42-12 19 8 27 38 0 21-27 38-19 8-42-12-12-14Z",
  chick: "M-30-30Q-6-46 12-28 34-22 30 0 26 16 8 14L-6 26Q-2 40-14 42-20 40-20 34-28 36-30 28-30 18-18 18L-14 4Q-38-6-30-30Z",
};
export type Icon = keyof typeof ICONS;
const drawn = new Map<Icon, Path2D>();
export function drawIcon(x: Ctx, k: Icon, cx: number, cy: number, size: number) {
  let p = drawn.get(k);
  if (!p) drawn.set(k, (p = path(ICONS[k])));
  x.save();
  x.translate(cx, cy);
  x.scale(size / 100, size / 100);
  x.fill(p, "evenodd");
  x.restore();
}
const BY_WORD: [RegExp, Icon][] = [
  [/치과/, "tooth"], [/안경|옵틱|렌즈|optic/i, "glasses"], [/헤어|미용|이발|바버|hair|barber/i, "scissors"], [/꽃|플라워|화원|flower|florist/i, "flower"], [/서점|책방|문고|북스|book/i, "book"],
  [/치킨|통닭|닭|chicken/i, "chick"], [/횟집|회센터|수산|생선|참치|스시|초밥|sushi|아구|해물|낙지|주꾸미|쭈꾸미/i, "fish"], [/갈비|구이|삼겹|고기|한우|곱창|막창|대창|족발|정육|돼지|bbq|스테이크|steak/i, "meat"],
  [/국수|라멘|우동|칼국수|냉면|국밥|탕|면옥|찌개|쌀국수|ramen|noodle|죽$/i, "bowl"], [/베이커리|빵|제과|바게|도넛|도너츠|bak|bread|patis/i, "bread"], [/맥주|호프|펍|비어|beer|pub|tap/i, "mug"], [/커피|카페|coffee|cafe|roast/i, "cup"], [/호텔|호스텔|게스트|hotel|hostel|house$/i, "bed"],
];
const BY_KIND: Record<string, Icon[]> = { food: ["bowl", "star"], cafe: ["cup", "bread"], bar: ["mug", "star"], pharm: ["cross"], health: ["cross"], mart: ["bag"], style: ["shirt", "bag"], stay: ["bed"], art: ["frame"], shop: ["bag", "star"] };

const seedOf = (s: string) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003;
  return h;
};

/** craft: 공방 거리·한옥 처마 밑 (나무 판과 붓글씨) */
export function styleOf(n: SignName, lang: SignLang, craft: boolean): SignStyle {
  const ko = n.ko || n.t, key = ko.replace(/\s/g, "").toLowerCase(), sd = seedOf(ko), r = (j: number) => hash(sd * 7 + j * 131);
  const from = <T,>(l: T[], j: number) => l[Math.floor(r(j) * l.length)];
  const b = BRANDS.find((q) => q[0].test(key));
  if (b) {
    const g = logoOf(b[1]);
    if (g) {
      const word = g.k === "w", own = /[가-힣]/.test(b[1]);
      return { main: word ? b[1] : own && lang !== "ko" ? n.t : b[1] === "우체국" ? ko : b[1], sub: word && own && lang !== "ko" ? n.t : "", bg: g.bg ?? b[2], fg: g.fg ?? b[3], ac: b[4] || b[3], bar: false, font: own && lang !== "ko" ? (lang === "ja" ? "dela" : lang === "zh" ? "huangyou" : "poppins") : b[5], subFont: lang === "ja" ? "dela" : lang === "zh" ? "huangyou" : "poppins", form: 0, icon: "", logo: g };
    }
    const ko2 = /[가-힣]/.test(b[1]) && lang !== "ko"; // 한글 간판인 체인: 화면 말을 크게
    return { main: ko2 ? n.t : b[1], sub: ko2 ? b[1] : "", bg: b[2], fg: b[3], ac: b[4] || b[3], bar: !!b[4], font: ko2 ? (lang === "en" ? "poppins" : lang === "ja" ? "dela" : "huangyou") : b[5], subFont: "dohyeon", form: b[6] ?? 0, icon: "" };
  }
  const k = craft ? "wood" : n.k in PALS ? n.k : "shop", t = n.t;
  const set = /[가-힣]/.test(t) ? KO : /[\u3040-\u30ff]/.test(t) || (lang === "ja" && /[\u4e00-\u9fff]/.test(t)) ? JA : /[\u4e00-\u9fff]/.test(t) ? ZH : LA;
  const [bg, fg, ac] = from(PALS[k], 1), dark = parseInt(bg.slice(1, 3), 16) * 0.3 + parseInt(bg.slice(3, 5), 16) * 0.59 + parseInt(bg.slice(5, 7), 16) * 0.11 < 95;
  const word = BY_WORD.find((q) => q[0].test(ko)), icons = word ? [word[1]] : (BY_KIND[n.k] ?? []);
  const show = icons.length && r(2) < (word ? 0.72 : n.k === "cafe" || n.k === "pharm" ? 0.6 : 0.3);
  const q = r(3), form: SignForm = n.k === "bar" && !craft && dark && q < 0.6 ? 3 : dark && q < 0.42 ? 2 : q > 0.72 ? 1 : 0;
  return { main: t, sub: n.ko, bg, fg, ac, bar: !craft && form === 0 && r(5) < 0.22, font: from(set[k] ?? set.etc, 4), subFont: craft ? "songmyung" : "dohyeon", form, icon: show ? from(icons, 6) : "" };
}
/** 업종 낱말 간판(signs.ts)에 쓰는 글꼴: 말마다 몇 가지만 */
export const PLAIN: Record<SignLang, string[]> = { ko: w("blackhan dohyeon jua gasoek songmyung"), en: w("poppins bebas righteous lobster playfair"), zh: w("huangyou kuaile xiaowei"), ja: w("dela yusei kaisei") };
/** 업종 낱말에 어울리는 그림 */
export const wordIcon = (ko: string): Icon | "" => BY_WORD.find((q) => q[0].test(ko))?.[1] ?? "";
/** 둥근 돌출 간판에 넣을 그림 */
export const roundIcon = (n: SignName, s: SignStyle): Icon | "" => s.icon || BY_WORD.find((q) => q[0].test(n.ko || n.t))?.[1] || BY_KIND[n.k]?.[0] || "";
