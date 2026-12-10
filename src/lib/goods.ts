/**
 * 기념품샵·박물관 굿즈
 * - GOODS: 이미 지도에 있는 장소(박물관·공연장·궁) 안의 굿즈샵 → 그 핀을 '기념품샵' 칩에도 보이고 카드에 한 줄
 * - 관광공사·카카오 장소는 이름으로 기념품 가게를 골라냄 (SOUVENIR_NAME)
 * - public/souvenirs.json: scripts/build-souvenirs.mjs가 OpenStreetMap에서 매주 모은 기념품 가게
 * 근거: 국립박물관문화재단(뮷즈·상품관), 국가유산진흥원(K-헤리티지 스토어), 서울시 미디어허브 기사
 */
import type { L10n, Locale } from "./i18n";

export interface Goods {
  host: RegExp; // 장소 한국어 이름
  shop: L10n;
  d: L10n;
}

export const GOODS: Goods[] = [
  {
    host: /^국립중앙박물관$/,
    shop: { ko: "뮤지엄숍 (뮷즈 MU:DS)", en: "Museum shop (MU:DS)", zh: "博物馆商店（MU:DS）", ja: "ミュージアムショップ（MU:DS）" },
    d: {
      ko: "반가사유상 미니어처처럼 소장품을 본뜬 '뮷즈'가 인기라 주말엔 줄을 서기도 해요.",
      en: "Famous 'MU:DS' goods based on the collection, like the Pensive Bodhisattva miniature. Expect lines on weekends.",
      zh: "以馆藏为原型的“MU:DS”文创很受欢迎，如半跏思惟像迷你摆件，周末常需排队。",
      ja: "半跏思惟像のミニチュアなど所蔵品をもとにした「MU:DS」グッズが大人気。週末は行列も。",
    },
  },
  {
    host: /^국립고궁박물관$/,
    shop: { ko: "K-헤리티지 스토어", en: "K-Heritage Store", zh: "K-Heritage 商店", ja: "K-ヘリテージストア" },
    d: {
      ko: "왕실 문화와 국가유산을 담은 기념품·공예품 가게 (국가유산진흥원 운영).",
      en: "Souvenirs and crafts inspired by royal culture and national heritage (run by the Korea Heritage Agency).",
      zh: "以王室文化和国家遗产为主题的纪念品与工艺品（国家遗产振兴院运营）。",
      ja: "王室文化や国家遺産をモチーフにしたお土産・工芸品（国家遺産振興院運営）。",
    },
  },
  {
    host: /^덕수궁(·돌담길)?$/,
    shop: { ko: "K-헤리티지 스토어 덕수궁", en: "K-Heritage Store Deoksugung", zh: "K-Heritage 商店 德寿宫", ja: "K-ヘリテージストア 徳寿宮" },
    d: {
      ko: "궁 안의 국가유산 기념품 가게. 2025년 12월 새단장 후 다시 열었어요.",
      en: "Heritage souvenir shop inside the palace, reopened after a remodel in Dec 2025.",
      zh: "宫内的国家遗产纪念品店，2025年12月翻新后重新开放。",
      ja: "宮内の国家遺産グッズ店。2025年12月にリニューアルオープン。",
    },
  },
  {
    host: /^국립한글박물관$/,
    shop: { ko: "문화상품관", en: "Museum shop", zh: "文创商店", ja: "ミュージアムショップ" },
    d: {
      ko: "한글을 담은 문구·생활 소품 등 박물관 상품을 팔아요 (국립박물관문화재단 운영).",
      en: "Hangeul-themed stationery and lifestyle goods (run by the Foundation of National Museum of Korea).",
      zh: "出售以韩文为主题的文具和生活小物（国立博物馆文化财团运营）。",
      ja: "ハングルをデザインした文具や雑貨などを販売（国立博物館文化財団運営）。",
    },
  },
  {
    host: /^서울역사박물관$/,
    shop: { ko: "뮤지엄숍 (1층)", en: "Museum shop (1F)", zh: "博物馆商店（1层）", ja: "ミュージアムショップ（1階）" },
    d: {
      ko: "2025년 9월 1층에 연 굿즈 가게. 서울의 옛 모습을 담은 상품이 많아요.",
      en: "Goods shop opened on the 1st floor in Sep 2025, with items themed on old Seoul.",
      zh: "2025年9月在1层开业的文创店，有许多以老首尔为主题的商品。",
      ja: "2025年9月に1階にオープンしたグッズ店。昔のソウルをテーマにした商品が多い。",
    },
  },
  {
    host: /^서울공예박물관$/,
    shop: { ko: "박물관가게", en: "Museum shop", zh: "博物馆商店", ja: "ミュージアムショップ" },
    d: {
      ko: "공예 작가 작품과 박물관 굿즈를 파는 가게.",
      en: "Shop selling works by craft artists and museum goods.",
      zh: "出售工艺作家作品和博物馆文创。",
      ja: "工芸作家の作品や博物館グッズを販売。",
    },
  },
  {
    host: /동대문디자인플라자|^DDP/,
    shop: { ko: "DDP 디자인스토어 (서울마이소울샵)", en: "DDP Design Store (Seoul My Soul Shop)", zh: "DDP 设计商店（Seoul My Soul Shop）", ja: "DDPデザインストア（ソウルマイソウルショップ）" },
    d: {
      ko: "서울굿즈와 디자인 상품을 파는 서울시 공식 기념품 매장 중 한 곳.",
      en: "One of Seoul's official souvenir stores, with Seoul Goods and design items.",
      zh: "首尔市官方纪念品店之一，出售首尔周边和设计商品。",
      ja: "ソウルグッズやデザイン商品を扱うソウル市公式のお土産店のひとつ。",
    },
  },
  {
    host: /^세종문화회관$/,
    shop: { ko: "서울마이소울샵 세종문화회관점", en: "Seoul My Soul Shop (Sejong Center)", zh: "Seoul My Soul Shop 世宗文化会馆店", ja: "ソウルマイソウルショップ 世宗文化会館店" },
    d: {
      ko: "세종대극장 1층 세종라운지 안. 서울굿즈 200여 종이 있어 공연 전후에 들르기 좋아요.",
      en: "In the Sejong Lounge on the 1st floor of the Grand Theater, with about 200 kinds of Seoul Goods.",
      zh: "位于世宗大剧场1层世宗休息室内，有约200种首尔周边。",
      ja: "世宗大劇場1階のセジョンラウンジ内。約200種類のソウルグッズがあり、公演の前後に寄りやすい。",
    },
  },
  {
    host: /^국립현대미술관서울$/,
    shop: { ko: "아트숍", en: "Art shop", zh: "艺术商店", ja: "アートショップ" },
    d: {
      ko: "전시·소장품을 담은 미술관 굿즈를 팔아요.",
      en: "Museum goods based on exhibitions and the collection.",
      zh: "出售以展览和馆藏为主题的美术馆文创。",
      ja: "展示や所蔵作品をもとにした美術館グッズを販売。",
    },
  },
  {
    host: /^(쌈지길|인사동)$/,
    shop: { ko: "공예·기념품 거리", en: "Crafts & souvenirs", zh: "工艺·纪念品街", ja: "工芸・お土産通り" },
    d: {
      ko: "전통 공예품·한지·기념품 가게가 모여 있고, 쌈지길은 나선형 길을 따라 작은 공예·디자인 소품 가게가 이어져요.",
      en: "Traditional crafts, hanji paper and souvenir shops; Ssamziegil's spiral walkway is lined with small craft and design stores.",
      zh: "传统工艺品、韩纸和纪念品店林立；森吉街的螺旋通道两旁是小型工艺和设计小物店。",
      ja: "伝統工芸品・韓紙・お土産の店が集まり、サムジキルではらせん状の通路に小さな工芸・デザイン雑貨店が続く。",
    },
  },
];

export const goodsFor = (nameKo: string) => GOODS.find((g) => g.host.test(nameKo.replace(/\s/g, "")));

/** 이름으로 보는 기념품 가게 (관광공사 '쇼핑'·카카오 장소). '헤리티지 스토어' 같은 브랜드 매장 이름은 빼려고 단어를 좁게 */
export const SOUVENIR_NAME = /기념품|굿즈|기프트\s?샵|gift\s?shop|souvenir|공예사|공예관|공예품|한지(?:$|\s|공예(?!.*체험)|마트|방|상점|가게|사)|아트\s?[샵숍]|뮤지엄\s?[샵숍]|문화상품|사랑\s?\(아트샵/i;

/** OpenStreetMap에서 모은 기념품 가게 (public/souvenirs.json) */
export interface SouvenirShop {
  id: string;
  area: string;
  n: Partial<Record<Locale, string>>;
  d?: Partial<Record<Locale, string>>;
  lat: number;
  lon: number;
  addr?: string;
  web?: string;
  how?: string;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<SouvenirShop[]> | null = null;
export function loadSouvenirs(): Promise<SouvenirShop[]> {
  return (once ??= fetch(`${BASE}/souvenirs.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { shops: [] }))
    .then((j: { shops?: SouvenirShop[] }) => (j.shops ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon)))
    .catch(() => []));
}
