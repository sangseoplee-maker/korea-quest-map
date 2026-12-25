/**
 * 걸어보기에서 만난 사람의 말: 우리 지도에 이미 있는 자료(공공데이터·OSM·직접 정리한 명소·여행자 제보)로
 * 미리 써 둔 문장을 채움. AI도 서버 호출도 없음. Google·카카오·네이버 자료는 쓰지 않음(핀의 kakao는 뺌).
 */
import { eventPlace, eventTitle, isOn, period, VENUES, type CultureEvent } from "./events";
import type { Locale } from "./i18n";
import { josa, josaRo } from "./josa";
import type { LiveReport } from "./reports";
import type { TopMark, TopWhy } from "./topPicks";
import { whyName } from "./topPicks";

export type TalkTopic = "food" | "snack" | "see" | "plan" | "shop" | "event" | "busk";
export const TOPICS: TalkTopic[] = ["food", "snack", "see", "plan", "shop", "event", "busk"];
export const TOPIC_ICON: Record<TalkTopic, string> = { food: "🍜", snack: "🍢", see: "⭐", plan: "🧭", shop: "🛍️", event: "🎉", busk: "🎸" };

/** 지도 핀에서 쓰는 것만 */
export interface TalkPin {
  id: string;
  cat: string;
  lat: number;
  lon: number;
  name: string;
  nameKo: string;
  desc?: string;
  curated: boolean;
  tier?: 1 | 2;
  tourId?: string;
  street?: boolean;
  also?: string[];
  /** 박물관·궁 안 굿즈샵 */
  goods?: { shop: Record<Locale, string>; d: Record<Locale, string> };
  kakao?: string;
  sub?: string;
  icon?: string;
  venue?: string;
  event?: unknown;
  biz?: unknown;
  hall?: unknown;
  ended?: boolean;
  top?: TopMark;
  mich?: { g: number };
  legacy?: { k: string[] };
  local?: { p: number };
  yt?: { v: unknown[] };
}
export interface TalkItem {
  id: string; // 핀 id (카드 열기)
  icon: string;
  name: string;
  note: string;
  lat: number;
  lon: number;
}
export interface TalkAnswer {
  say: string;
  items: TalkItem[];
  /** 더 물어볼 것이 남았나 */
  more: boolean;
}
export interface TalkWorld {
  L: Locale;
  area: string; // 지역 이름
  pins: TalkPin[];
  events: CultureEvent[]; // 이 지역 것만
  reports: LiveReport[];
  today: string; // YYYY-MM-DD
  hour: number; // 한국 시각
  now: number;
  /** 미리 써 둔 하루 추천 (지금 어울리는 차례, lib/dayPlans.ts) */
  plans: { id: string; say: string; items: TalkItem[] }[];
}

type P = { lat: number; lon: number };
export const meters = (a: P, b: P) => Math.hypot((a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180), (a.lat - b.lat) * 110540);
/** a에서 b를 보는 방향 (북쪽에서 시계 방향 라디안) */
export const bearing = (a: P, b: P) => Math.atan2((b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180) * 1.007, b.lat - a.lat);
const DIR: Record<Locale, string[]> = {
  ko: ["북쪽", "북동쪽", "동쪽", "남동쪽", "남쪽", "남서쪽", "서쪽", "북서쪽"],
  en: ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"],
  zh: ["北边", "东北边", "东边", "东南边", "南边", "西南边", "西边", "西北边"],
  ja: ["北", "北東", "東", "南東", "南", "南西", "西", "北西"],
};
const dirOf = (a: P, b: P, l: Locale) => DIR[l][(Math.round(bearing(a, b) / (Math.PI / 4)) + 8) % 8];
/** 걷는 시간(분): 직선거리 × 1.3 ÷ 시속 4km */
export const walkMin = (m: number) => Math.max(1, Math.round((m * 1.3) / 67));
export const far = (m: number) => (m < 995 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(1)}km`);
/** 어디쯤인지 한 문장: "북동쪽으로 걸어서 5분쯤이에요." */
function way(me: P, p: P, l: Locale) {
  const m = meters(me, p),
    n = walkMin(m),
    d = dirOf(me, p, l);
  if (m < 45) return { ko: "바로 이 앞이에요.", en: "It's right here.", zh: "就在这儿。", ja: "すぐそこです。" }[l];
  if (n > 45)
    return {
      ko: `${josaRo(d)} ${far(m)}쯤이라 걷기엔 좀 멀어요.`,
      en: `It's about ${far(m)} ${d}, a bit far to walk.`,
      zh: `在${d}约${far(m)}，走路有点远。`,
      ja: `${d}へ約${far(m)}なので、歩くには少し遠いです。`,
    }[l];
  return { ko: `${josaRo(d)} 걸어서 ${n}분쯤이에요.`, en: `It's about ${n} min on foot, ${d} of here.`, zh: `往${d}走${n}分钟左右。`, ja: `${d}へ歩いて${n}分くらいです。` }[l];
}
const pick = <T>(a: T[], n: number) => a[((Math.floor(n) % a.length) + a.length) % a.length];
const strip = (n: string) => n.replace(/\s*\([^)]*\)\s*$/, "").trim() || n;
/** 첫 문장만 (설명이 길면) */
const first = (s: string | undefined, max: number) => {
  if (!s) return "";
  const a = s.split(/(?<=[.!?。！？])\s*/)[0].trim();
  return a.length > max ? "" : a;
};
/** 우리말 소개는 '전통 한옥 골목.'처럼 이름씨로 끝나니 말하듯 '골목이에요.'로 */
const spoken = (x: string, l: Locale) => (l === "ko" && x && !/[요다죠음함됨]\.?$/.test(x) ? josa(x.replace(/\.$/, ""), "이에요", "예요") + "." : x);
/** A, B, C 나열 */
const listOf = (n: string[], l: Locale) =>
  n.length < 2
    ? (n[0] ?? "")
    : {
        ko:
          n
            .slice(0, -1)
            .map((x) => josa(x, "이랑", "랑"))
            .join(" ") +
          " " +
          n[n.length - 1],
        en: n.slice(0, -1).join(", ") + " and " + n[n.length - 1],
        zh: n.slice(0, -1).join("、") + "和" + n[n.length - 1],
        ja: n.join("、"),
      }[l];

// ───────── 누구인가
export type Who = "local" | "stroll" | "work" | "hanbok" | "trip" | "seller" | "granny";
export function whoOf(kind: string): Who {
  if (kind.startsWith("p_v")) return kind === "p_v_granny" ? "granny" : "seller";
  return ({ p_suit_m: "work", p_hanbok_f: "hanbok", p_robe_m: "hanbok", p_tourist_m: "trip", p_hoodie_m: "stroll", p_dress_f: "stroll", p_coat_f: "stroll" } as Record<string, Who>)[kind] ?? "local";
}
export const WHO: Record<Who, Record<Locale, string>> = {
  local: { ko: "동네 사람", en: "A local", zh: "当地居民", ja: "近所の人" },
  stroll: { ko: "산책하던 사람", en: "Someone out for a walk", zh: "散步的人", ja: "散歩中の人" },
  work: { ko: "지나가던 직장인", en: "An office worker", zh: "路过的上班族", ja: "通りすがりの会社員" },
  hanbok: { ko: "한복 입은 사람", en: "Someone in hanbok", zh: "穿韩服的人", ja: "韓服を着た人" },
  trip: { ko: "배낭 멘 여행자", en: "A backpacker", zh: "背包客", ja: "バックパッカー" },
  seller: { ko: "시장 상인", en: "A market vendor", zh: "市场摊主", ja: "市場のお店の人" },
  granny: { ko: "시장 할머니", en: "A market grandma", zh: "市场奶奶", ja: "市場のおばあさん" },
};
const HELLO: Record<Who, Record<Locale, string[]>> = {
  local: {
    ko: ["안녕하세요! 뭐 찾으세요?", "네, 안녕하세요. 길 물어보시려고요?", "안녕하세요! {a} 구경 오셨어요? 궁금한 거 물어보세요."],
    en: ["Hi there! Looking for something?", "Hello! Need directions?", "Hi! Here to see {a}? Ask me anything."],
    zh: ["你好！在找什么吗？", "你好，是要问路吗？", "你好！来逛{a}的吗？想知道什么尽管问。"],
    ja: ["こんにちは！何かお探しですか？", "はい、こんにちは。道をお探しですか？", "こんにちは！{a}の観光ですか？何でも聞いてください。"],
  },
  stroll: {
    ko: ["안녕하세요! 산책 나왔는데, 뭐 도와드릴까요?", "어, 안녕하세요! 저 이 근처 자주 걸어요. 뭐가 궁금하세요?"],
    en: ["Hi! Just out for a walk — can I help?", "Oh, hello! I walk around here a lot. What would you like to know?"],
    zh: ["你好！我出来散步，需要帮忙吗？", "啊，你好！我常在这附近走走，想知道什么？"],
    ja: ["こんにちは！散歩中ですが、何かお手伝いしましょうか？", "あ、こんにちは！このあたりはよく歩くんです。何が知りたいですか？"],
  },
  work: {
    ko: ["네, 안녕하세요. 잠깐은 괜찮아요. 뭐가 궁금하세요?", "안녕하세요. 이 동네에서 일해서 조금은 알아요. 물어보세요."],
    en: ["Hello. I've got a minute — what do you need?", "Hi. I work around here, so I know it a little. Go ahead."],
    zh: ["你好，我有一点时间，想问什么？", "你好，我在这附近上班，知道一些，请问吧。"],
    ja: ["はい、こんにちは。少しなら大丈夫ですよ。何でしょう？", "こんにちは。この辺で働いているので少しは分かります。どうぞ。"],
  },
  hanbok: {
    ko: ["안녕하세요! 저는 한복 입고 구경하던 참이에요. 뭐가 궁금하세요?", "안녕하세요! 사진 찍다 쉬는 중이었어요. 알아본 데 알려 드릴까요?"],
    en: ["Hi! I'm out exploring in hanbok today. What would you like to know?", "Hello! Taking a break from photos. Want some tips?"],
    zh: ["你好！我正穿着韩服到处逛呢，想知道什么？", "你好！拍照拍累了正休息，要不要我推荐几个地方？"],
    ja: ["こんにちは！韓服を着て見て回っているところです。何が知りたいですか？", "こんにちは！写真を撮って一休み中です。調べた場所、教えましょうか？"],
  },
  trip: {
    ko: ["안녕하세요! 저도 여행 중이에요. 제가 알아본 거 알려 드릴까요?", "안녕하세요! 저도 지도 보면서 다니던 중이에요. 뭐 찾으세요?"],
    en: ["Hey! I'm travelling too. Want to hear what I found?", "Hi! I was just checking the map myself. What are you after?"],
    zh: ["嗨！我也在旅行，要不要听听我查到的？", "你好！我也正看着地图逛呢，你在找什么？"],
    ja: ["こんにちは！私も旅行中です。調べたこと、教えましょうか？", "どうも！ちょうど地図を見ていたところです。何をお探しですか？"],
  },
  seller: {
    ko: ["어서 오세요! 천천히 구경하세요. 뭐 궁금한 거 있어요?", "네, 어서 와요! 이 동네 일이라면 잘 알죠. 물어보세요."],
    en: ["Welcome! Take your time. Anything you'd like to know?", "Come in, come in! I know this neighbourhood well — ask away."],
    zh: ["欢迎！慢慢看，有什么想问的吗？", "来来来！这一带我很熟，尽管问。"],
    ja: ["いらっしゃい！ゆっくり見てってね。何か聞きたいことある？", "はい、いらっしゃい！この辺のことなら詳しいよ。何でも聞いて。"],
  },
  granny: {
    ko: ["아이고, 어서 와요. 뭐 찾아요?", "멀리서 왔어요? 궁금한 거 있으면 물어봐요."],
    en: ["Oh my, welcome, dear. What are you looking for?", "Did you come from far away? Ask me if you need anything."],
    zh: ["哎哟，快来。在找什么呀？", "大老远来的吧？有什么想问的就问。"],
    ja: ["あらまあ、いらっしゃい。何を探しているの？", "遠くから来たの？聞きたいことがあれば言ってね。"],
  },
};
const AGAIN: Record<Locale, string[]> = {
  ko: ["또 만났네요! 더 궁금한 거 있어요?", "아까 그분이네요. 잘 찾아가셨어요? 또 물어보세요."],
  en: ["We meet again! Anything else?", "Oh, it's you! Did you find it? Ask me anything else."],
  zh: ["又见面了！还想知道什么？", "是你呀，找到了吗？还有什么想问的？"],
  ja: ["また会いましたね！他に知りたいことは？", "さっきの方ですね。見つかりましたか？また聞いてください。"],
};
const LATE: Record<Locale, string> = {
  ko: "늦은 시간까지 다니시네요. 뭐 찾으세요?",
  en: "Out late, aren't you? What are you looking for?",
  zh: "这么晚还在逛呀，在找什么？",
  ja: "遅い時間までお疲れさまです。何をお探しですか？",
};
export function hello(w: Pick<TalkWorld, "L" | "area" | "hour">, who: Who, n: number, again: boolean) {
  const late = (w.hour >= 23 || w.hour < 5) && who !== "seller" && who !== "granny";
  return (again ? pick(AGAIN[w.L], n) : late ? LATE[w.L] : pick(HELLO[who][w.L], n)).replace("{a}", w.area);
}
const BYE: Record<Locale, string[]> = {
  ko: ["즐거운 여행 되세요!", "조심히 다니세요!", "좋은 하루 보내세요!"],
  en: ["Have a great trip!", "Take care!", "Enjoy your day!"],
  zh: ["祝你旅途愉快！", "路上小心！", "祝你今天开心！"],
  ja: ["楽しい旅を！", "お気をつけて！", "よい一日を！"],
};
const BYE_SHOP: Record<Locale, string[]> = {
  ko: ["또 와요!", "맛있는 거 많이 먹고 가요!"],
  en: ["Come again!", "Eat well while you're here!"],
  zh: ["下次再来！", "多吃点好吃的再走！"],
  ja: ["また来てね！", "おいしいもの、たくさん食べていってね！"],
};
export const bye = (l: Locale, who: Who, n: number) => pick((who === "seller" || who === "granny" ? BYE_SHOP : BYE)[l], n);

// ───────── 무엇을 물어보나
export const ASK: Record<TalkTopic, Record<Locale, string>> = {
  food: { ko: "근처 맛집이요", en: "Good food nearby", zh: "附近的美食", ja: "近くのおいしい店" },
  snack: { ko: "거리음식 먹을 곳은요?", en: "Street food", zh: "街头小吃", ja: "屋台グルメ" },
  shop: { ko: "쇼핑·기념품 살 곳은요?", en: "Shopping & souvenirs", zh: "购物·纪念品", ja: "買い物・お土産" },
  see: { ko: "꼭 가 볼 곳은요?", en: "Must-see places", zh: "必去的地方", ja: "必見スポット" },
  plan: { ko: "하루 코스 추천해 주세요", en: "A plan for the day", zh: "推荐一日路线", ja: "一日のおすすめコース" },
  event: { ko: "축제·행사 있어요?", en: "Festivals & events", zh: "庆典·活动", ja: "祭り・イベント" },
  busk: { ko: "거리공연은요?", en: "Street performances", zh: "街头表演", ja: "路上ライブ" },
};

const WHY_SAY: Partial<Record<TopWhy, Record<Locale, string>>> = {
  star: { ko: "미쉐린 스타를 받은 곳이에요", en: "it has a MICHELIN Star", zh: "是米其林星级餐厅", ja: "ミシュランの星付きです" },
  bib: { ko: "미쉐린 빕 구르망에 뽑힌 곳이에요", en: "it's a MICHELIN Bib Gourmand", zh: "入选了米其林必比登", ja: "ミシュランのビブグルマンに選ばれています" },
  a50: { ko: "아시아 50 베스트에 오른 곳이에요", en: "it made Asia's 50 Best", zh: "入选了亚洲50最佳餐厅", ja: "アジアのベストレストラン50に入った店です" },
  t100: { ko: "서울미식 100선에 든 곳이에요", en: "it's on the Taste of Seoul 100 list", zh: "入选了首尔美食100选", ja: "ソウル美食100選の店です" },
  d50: { ko: "서울 카페·디저트 50선에 든 곳이에요", en: "it's on Seoul's top 50 café & dessert list", zh: "入选了首尔咖啡甜点50选", ja: "ソウルのカフェ・デザート50選の店です" },
  heri: { ko: "서울미래유산으로 뽑힌 노포예요", en: "it's an old shop on the Seoul Future Heritage list", zh: "是被选为首尔未来遗产的老店", ja: "ソウル未来遺産に選ばれた老舗です" },
  h100: { ko: "나라에서 뽑은 백년가게예요", en: "it's a government-certified '100-year shop'", zh: "是国家选定的“百年老店”", ja: "国が選んだ「百年店舗」です" },
  vj: { ko: "제주관광공사가 소개한 집이에요", en: "Visit Jeju lists it", zh: "是济州观光公社介绍的店", ja: "済州観光公社が紹介している店です" },
  jhy: { ko: "제주 향토음식점으로 지정된 집이에요", en: "it's a designated Jeju local-food restaurant", zh: "是指定的济州乡土菜餐厅", ja: "済州の郷土料理店に指定されています" },
  jmo: { ko: "제주 모범음식점이에요", en: "it's a certified model restaurant in Jeju", zh: "是济州模范餐厅", ja: "済州の模範飲食店です" },
  yt: { ko: "유튜브 맛집 영상에도 나온 집이에요", en: "it's been in a food YouTuber's video", zh: "上过美食博主的视频", ja: "グルメYouTuberの動画にも出た店です" },
  local: { ko: "동네 사람들 글에 자주 나오는 집이에요", en: "locals often write about it", zh: "当地人的帖子里常提到", ja: "地元の人の投稿によく出てくる店です" },
  wv: { ko: "외국인 여행 안내서에도 실린 집이에요", en: "it's listed on Wikivoyage", zh: "外国旅行指南里也有介绍", ja: "海外の旅行ガイドにも載っています" },
  kto: { ko: "한국관광공사가 소개한 집이에요", en: "the Korea Tourism Organization lists it", zh: "是韩国观光公社介绍的店", ja: "韓国観光公社が紹介している店です" },
};

/** 사람마다 먼저 꼽는 곳이 조금씩 다르게 (0~1) */
const taste = (id: string, who: number) => {
  let h = 7 + Math.floor(who * 9973);
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return ((h * 2654435761) >>> 0) / 4294967296;
};
function food(w: TalkWorld, me: P, said: Set<string>, n: number, who: number): TalkAnswer {
  const { L } = w;
  const all = w.pins.filter((p) => (p.cat === "food" || p.cat === "cafe") && !p.kakao && !p.event && !p.biz && !p.hall && !p.street && p.sub !== "market" && p.sub !== "mart");
  const good = all
    .map((p) => {
      const why = p.top?.why ?? [],
        m = meters(me, p);
      const s =
        (p.top ? 13 - p.top.r : 0) +
        (p.mich ? 5 : 0) +
        (p.legacy ? 3 : 0) +
        (p.yt ? 2.5 : 0) +
        (p.local ? 2.5 : 0) +
        (p.tourId ? 1.5 : 0) +
        (p.curated ? 2 : 0) -
        (p.cat === "cafe" ? 2 : 0) -
        m / 110 +
        taste(p.id, who) * 8 -
        (L !== "ko" && /[가-힣]/.test(p.name) ? 4 : 0) -
        (p.name.length > 26 ? 3 : 0); // 못 읽을 이름은 뒤로
      return { p, m, why, s, known: !!(p.top || p.mich || p.legacy || p.yt || p.local || p.tourId || p.curated) };
    })
    .filter((x) => !said.has(x.p.id));
  let list = good.filter((x) => x.known && x.m < 1100).sort((a, b) => b.s - a.s);
  if (!list.length)
    list = good
      .filter((x) => x.known)
      .sort((a, b) => a.m - b.m)
      .slice(0, 6);
  if (!list.length) list = good.sort((a, b) => a.m - b.m).slice(0, 6);
  const three = list.slice(0, 3);
  if (!three.length)
    return {
      say: said.size
        ? {
            ko: "제가 아는 집은 다 말씀드렸어요. 지도에서 먹거리 칩을 눌러 보면 더 나와요.",
            en: "That's all I know. Tap the food filter on the map for more.",
            zh: "我知道的都说完啦。点地图上的美食标签还能看到更多。",
            ja: "知っている店はこれで全部です。地図のグルメのチップでもっと見られますよ。",
          }[L]
        : { ko: "이 근처엔 제가 아는 식당이 없네요.", en: "I don't know any restaurants around here, sorry.", zh: "这附近我不知道有什么餐厅。", ja: "この辺で知っている食堂はないんです。" }[L],
      items: [],
      more: false,
    };
  const a = three[0],
    name = strip(a.p.name),
    k = a.why.find((x) => WHY_SAY[x]) ?? (a.p.mich ? (a.p.mich.g > 0 ? "star" : "bib") : a.p.yt ? "yt" : a.p.local ? "local" : a.p.tourId ? "kto" : undefined);
  const why = k ? WHY_SAY[k]![L] : "",
    go = way(me, a.p, L),
    rest = three.slice(1).map((x) => strip(x.p.name));
  const day = w.hour < 10 ? 0 : w.hour < 15 ? 1 : w.hour < 21 ? 2 : 3;
  const cafe = a.p.cat === "cafe";
  const head = cafe
    ? { ko: `커피 한잔이라면 ${josa(name, "은", "는")} 어때요?`, en: `For a coffee, how about ${name}?`, zh: `想喝杯咖啡的话，${name}怎么样？`, ja: `コーヒーなら${name}はどうですか？` }[L]
    : {
        ko: pick(
          [
            [`이 근처면 ${josa(name, "이", "가")} 있어요.`, `${name}, 가 보셨어요?`],
            [`점심이면 ${josa(name, "은", "는")} 어때요?`, `이 근처면 ${josa(name, "이", "가")} 있어요.`],
            [`저녁이면 ${josa(name, "은", "는")} 어때요?`, `이 근처면 ${josa(name, "이", "가")} 있어요.`],
            [`이 시간엔 문 닫은 데가 많을 텐데, 내일이라면 ${josa(name, "이", "가")} 있어요.`],
          ][day],
          n,
        ),
        en: [`Around here there's ${name}.`, `For lunch, how about ${name}?`, `For dinner, how about ${name}?`, `Most places are closed by now, but keep ${name} in mind.`][day],
        zh: [`这附近有${name}。`, `午饭的话，${name}怎么样？`, `晚饭的话，${name}怎么样？`, `这个时间很多店都关了，不过可以记住${name}。`][day],
        ja: [`この辺なら${name}があります。`, `お昼なら${name}はどうですか？`, `夕食なら${name}はどうですか？`, `この時間は閉まっている店が多いですが、${name}は覚えておくといいですよ。`][day],
      }[L];
  const mid = why ? { ko: ` ${why}.`, en: ` ${why[0].toUpperCase()}${why.slice(1)}.`, zh: `${why}。`, ja: `${why}。` }[L] : "";
  const end = {
    ko: ` ${go}${rest.length ? ` ${listOf(rest, L)}도 있어요.` : ""}`,
    en: ` ${go}${rest.length ? ` There's also ${listOf(rest, L)}.` : ""}`,
    zh: `${go}${rest.length ? `另外还有${listOf(rest, L)}。` : ""}`,
    ja: `${go}${rest.length ? `他に${listOf(rest, L)}もあります。` : ""}`,
  }[L];
  return {
    say: head + mid + end,
    items: three.map((x) => ({
      id: x.p.id,
      icon: x.p.icon ?? (x.p.cat === "cafe" ? "☕" : "🍜"),
      name: x.p.name,
      lat: x.p.lat,
      lon: x.p.lon,
      note: x.why.length
        ? x.why
            .slice(0, 2)
            .map((y) => whyName(y, L))
            .join(" · ")
        : x.p.mich
          ? whyName(x.p.mich.g > 0 ? "star" : "bib", L)
          : x.p.tourId
            ? whyName("kto", L)
            : "",
    })),
    more: list.length > 3,
  };
}

/** 거리음식으로 이름난 곳과 거기서 먹는 것 (널리 알려진 것만 직접 적음) */
const BITES: [RegExp, Record<Locale, string>][] = [
  [
    /^(서울 )?광장시장$/,
    {
      ko: "빈대떡이랑 마약김밥, 육회가 유명해요",
      en: "It's known for mung bean pancakes, mini gimbap and beef tartare",
      zh: "绿豆煎饼、迷你紫菜包饭和生拌牛肉很有名",
      ja: "緑豆チヂミ、ミニキンパ、ユッケが有名です",
    },
  ],
  [
    /^통인시장$/,
    {
      ko: "기름떡볶이가 유명하고, 엽전으로 도시락을 채워 먹어요",
      en: "Try the oil-fried tteokbokki, or fill a lunch tray using old-style coins",
      zh: "油炒年糕很有名，还可以用铜钱买小菜装便当",
      ja: "油トッポッキが有名で、昔のお金でお弁当を詰められます",
    },
  ],
  [
    /^남대문시장$/,
    {
      ko: "호떡이랑 칼국수, 갈치조림 골목이 있어요",
      en: "There are hotteok stalls and alleys of knife-cut noodles and braised hairtail",
      zh: "有糖饼摊，还有刀削面和炖带鱼胡同",
      ja: "ホットクの屋台やカルグクス、太刀魚煮の横丁があります",
    },
  ],
  [/^망원시장$/, { ko: "닭강정이랑 고로케를 많이 사 먹어요", en: "Locals go for sweet crispy chicken and croquettes", zh: "大家常买甜辣炸鸡块和可乐饼", ja: "タッカンジョンとコロッケが人気です" }],
  [
    /^명동 거리$/,
    {
      ko: "저녁이면 노점이 늘어서요. 계란빵이랑 닭꼬치가 많아요",
      en: "Stalls line up in the evening, with egg bread and chicken skewers",
      zh: "傍晚会摆出一排小吃摊，有鸡蛋面包和鸡肉串",
      ja: "夕方になると屋台が並びます。ケランパンや焼き鳥が多いです",
    },
  ],
  [
    /^인사동$/,
    { ko: "호떡이랑 꿀타래를 사 먹으며 걷기 좋아요", en: "Walk along with a hotteok or honey-thread candy", zh: "可以边走边吃糖饼和龙须糖", ja: "ホットクやクルタレを食べながら歩くのがおすすめです" },
  ],
  [/떡볶이(골목|타운)$/, { ko: "즉석떡볶이를 상에서 끓여 먹어요", en: "You cook the tteokbokki right at your table", zh: "炒年糕是在桌上边煮边吃的", ja: "即席トッポッキをテーブルで煮て食べます" }],
  [/포장마차 ?거리$/, { ko: "저녁에 포장마차가 줄지어 서요", en: "Tented food stalls line up in the evening", zh: "傍晚会摆出一排布帐马车", ja: "夕方になると屋台が並びます" }],
  [/^BIFF광장$/, { ko: "씨앗호떡이 제일 유명해요", en: "The seed-filled hotteok is the thing to get", zh: "坚果糖饼最有名", ja: "種入りホットクが一番有名です" }],
  [
    /^부평깡통시장$/,
    {
      ko: "어묵이랑 비빔당면을 먹고, 저녁엔 야시장이 열려요",
      en: "Have fish cakes and spicy glass noodles; a night market opens in the evening",
      zh: "可以吃鱼糕和拌粉条，晚上还有夜市",
      ja: "おでんやビビン春雨が名物で、夜は夜市が開きます",
    },
  ],
  [
    /^국제시장( 먹자골목)?$/,
    {
      ko: "먹자골목에서 비빔당면이랑 충무김밥을 먹어요",
      en: "The food alley serves spicy glass noodles and Chungmu gimbap",
      zh: "小吃街有拌粉条和忠武紫菜包饭",
      ja: "食べ物横丁でビビン春雨や忠武キンパが食べられます",
    },
  ],
  [
    /^해운대시장$/,
    { ko: "떡볶이랑 어묵, 곰장어 집이 모여 있어요", en: "It has tteokbokki, fish cakes and grilled hagfish", zh: "有炒年糕、鱼糕和烤盲鳗", ja: "トッポッキ、おでん、ヌタウナギの店が集まっています" },
  ],
  [
    /^속초관광수산시장$/,
    { ko: "닭강정이랑 오징어순대가 유명해요", en: "It's known for sweet crispy chicken and stuffed squid", zh: "甜辣炸鸡块和鱿鱼米肠很有名", ja: "タッカンジョンとイカスンデが有名です" },
  ],
  [/^대포항/, { ko: "새우튀김을 많이 먹어요", en: "Fried shrimp is the favourite here", zh: "这里的炸虾最受欢迎", ja: "エビの天ぷらが人気です" }],
  [
    /^강릉 ?중앙시장$/,
    {
      ko: "닭강정이랑 어묵고로케, 아이스크림 호떡이 인기예요",
      en: "Popular bites are crispy chicken, fish cake croquettes and ice cream hotteok",
      zh: "甜辣炸鸡块、鱼糕可乐饼和冰淇淋糖饼很受欢迎",
      ja: "タッカンジョン、おでんコロッケ、アイスホットクが人気です",
    },
  ],
  [
    /^동문재래시장$/,
    { ko: "오메기떡을 팔고, 저녁엔 야시장이 열려요", en: "Try omegi rice cakes; a night market opens in the evening", zh: "可以吃奥美吉糕，晚上还有夜市", ja: "オメギ餅があり、夜は夜市が開きます" },
  ],
  [
    /^서귀포매일올레시장$/,
    { ko: "오메기떡이랑 흑돼지꼬치를 먹으며 걸어요", en: "Snack on omegi rice cakes and black pork skewers", zh: "可以边逛边吃奥美吉糕和黑猪肉串", ja: "オメギ餅や黒豚串を食べながら歩けます" },
  ],
  [
    /^(여의도|반포|뚝섬|망원|잠원|이촌|난지|양화|잠실|광나루|강서) ?한강공원/,
    {
      ko: "편의점에서 끓여 먹는 한강라면이 별미예요",
      en: "Try the ramyeon you cook yourself at the riverside convenience store",
      zh: "在便利店自己煮的汉江拉面别有风味",
      ja: "コンビニで作る漢江ラーメンが名物です",
    },
  ],
  [
    /오일(시)?장/,
    {
      ko: "장날에만 열리니 날짜를 꼭 확인하세요",
      en: "It only opens on market days, so check the date first",
      zh: "只在赶集日开，去之前要确认日期",
      ja: "市の日だけ開くので、日にちを確認してください",
    },
  ],
];
const SNACK_AT = /(시장|야시장|먹자골목|포장마차 ?거리|떡볶이(골목|타운))( \(.*\))?$/;
const NOT_SNACK = /전시장|꽃시장|전자|인삼|건어물|벼룩|풍물|평화시장|광희|동대문종합|방산|도매|한복|수산|새벽시장|농산물|족발|양곱창/;
const SNACK_SHOP = /떡볶이|호떡|붕어빵|꽈배기|핫도그|토스트|어묵|오뎅/;
const bare = (p: TalkPin) => strip(p.nameKo).replace(/\s|^서울|^부산/g, "");
/** 거리음식 */
function snack(w: TalkWorld, me: P, said: Set<string>, n: number, who: number): TalkAnswer {
  const { L } = w;
  const seen: { p: TalkPin; m: number }[] = [];
  const list = w.pins
    .filter((p) => !p.kakao && !p.event && !p.biz && !p.hall && !said.has(p.id))
    .map((p) => {
      const ko = p.nameKo.trim(),
        b = BITES.find(([r]) => r.test(ko))?.[1],
        at = !NOT_SNACK.test(ko) && SNACK_AT.test(ko) && p.cat !== "culture",
        one = p.cat === "food" && SNACK_SHOP.test(ko),
        m = meters(me, p);
      return { p, m, b, s: (b ? 8 : at ? 4 : one ? 2 : -99) + (p.curated ? 1.5 : 0) - m / 190 + taste(p.id, who) * 1.5 - (L !== "ko" && /[가-힣]/.test(p.name) ? 3 : 0) };
    })
    .filter((x) => x.s > -40 && x.m < 2600)
    .sort((a, b) => b.s - a.s)
    // 같은 시장이 관광공사 핀과 직접 고른 핀으로 둘 있으면 하나만
    .filter((x) => {
      const same = seen.some((y) => meters(y.p, x.p) < 700 && (bare(y.p) === bare(x.p) || (meters(y.p, x.p) < 170 && bare(y.p).slice(0, 3) === bare(x.p).slice(0, 3))));
      if (!same) seen.push(x);
      return !same;
    });
  const three = list.slice(0, 3);
  if (!three.length)
    return {
      say: said.size
        ? { ko: "거리음식은 거기가 다예요.", en: "Those are all the street food spots I know.", zh: "街头小吃我就知道这些了。", ja: "屋台グルメはそれで全部です。" }[L]
        : {
            ko: "이 근처엔 거리음식 파는 골목이 없네요. 시장이 있는 동네로 가 보세요.",
            en: "There's no street food around here. Try an area with a traditional market.",
            zh: "这附近没有街头小吃，可以去有传统市场的地方看看。",
            ja: "この辺に屋台グルメはないですね。市場のある町に行ってみてください。",
          }[L],
      items: [],
      more: false,
    };
  const a = three[0],
    name = strip(a.p.name),
    go = way(me, a.p, L),
    rest = three.slice(1).map((x) => strip(x.p.name));
  const head = {
    ko: pick([`거리음식이라면 ${josa(name, "이", "가")} 좋아요.`, `출출하면 ${josaRo(name)} 가 보세요.`], n),
    en: pick([`For street food, go to ${name}.`, `If you're peckish, try ${name}.`], n),
    zh: `想吃街头小吃，${name}不错。`,
    ja: `屋台グルメなら${name}がいいですよ。`,
  }[L];
  return {
    say:
      head +
      (a.b ? { ko: ` ${a.b.ko}.`, en: ` ${a.b.en}.`, zh: `${a.b.zh}。`, ja: `${a.b.ja}。` }[L] : "") +
      {
        ko: ` ${go}${rest.length ? ` ${listOf(rest, L)}도 있어요.` : ""}`,
        en: ` ${go}${rest.length ? ` There's also ${listOf(rest, L)}.` : ""}`,
        zh: `${go}${rest.length ? `另外还有${listOf(rest, L)}。` : ""}`,
        ja: `${go}${rest.length ? `他に${listOf(rest, L)}もあります。` : ""}`,
      }[L],
    items: three.map((x) => ({ id: x.p.id, icon: "🍢", name: x.p.name, lat: x.p.lat, lon: x.p.lon, note: x.b ? x.b[L] : x.p.desc ? first(x.p.desc, 60) : "" })),
    more: list.length > 3,
  };
}

/** 이름난 쇼핑 거리·시장에서 사기 좋은 것 (장소 id) */
const BUYS: Record<string, Record<Locale, string>> = {
  insadong: {
    ko: "전통 공예품이랑 한지, 차를 사기 좋아요",
    en: "It's good for crafts, hanji paper goods and tea",
    zh: "适合买传统工艺品、韩纸制品和茶",
    ja: "伝統工芸品や韓紙、お茶を買うのにいいです",
  },
  "myeongdong-street": { ko: "화장품 가게가 제일 많아요", en: "It has the most K-beauty shops anywhere", zh: "化妆品店最多", ja: "コスメの店が一番多いです" },
  namdaemun: { ko: "김이랑 인삼, 액세서리를 싸게 팔아요", en: "Seaweed, ginseng and accessories are cheap here", zh: "海苔、人参和饰品都很便宜", ja: "海苔や高麗人参、アクセサリーが安いです" },
  "hongdae-street": {
    ko: "캐릭터 상품이랑 디자인 소품 가게가 많아요",
    en: "There are lots of character goods and design shops",
    zh: "有很多卡通周边和设计小物店",
    ja: "キャラクターグッズやデザイン雑貨の店が多いです",
  },
  "goto-mall": { ko: "지하로 길게 이어진 옷 가게들이라 값이 싸요", en: "It's a long underground arcade of inexpensive clothes", zh: "是一条很长的地下街，衣服便宜", ja: "長い地下街で、服が安いです" },
  "dongdaemun-fashion": {
    ko: "밤늦게까지 옷을 파는 상가가 모여 있어요",
    en: "Fashion malls here stay open late into the night",
    zh: "这里的服装商城营业到深夜",
    ja: "夜遅くまで開いているファッションビルが集まっています",
  },
  "dongmyo-market": { ko: "빈티지 옷이랑 옛 물건을 구경해요", en: "Browse vintage clothes and old curios", zh: "可以淘古着和旧物", ja: "古着や昔の品を見て回れます" },
  gwangjang: { ko: "한복이랑 이불, 원단 가게가 많아요", en: "It has many hanbok, bedding and fabric shops", zh: "有很多韩服、被褥和布料店", ja: "韓服や布団、生地の店が多いです" },
  "seongsu-popup": {
    ko: "팝업스토어가 자주 바뀌어서 한정판을 만날 수 있어요",
    en: "Pop-up stores change often, so you may find limited editions",
    zh: "快闪店常换，能遇到限量商品",
    ja: "ポップアップがよく入れ替わり、限定品に出会えます",
  },
  "gukje-market": { ko: "옷부터 그릇까지 없는 게 없어요", en: "It sells everything from clothes to tableware", zh: "从衣服到餐具应有尽有", ja: "服から食器まで何でもあります" },
  "sokcho-market": { ko: "말린 오징어랑 젓갈을 선물로 많이 사요", en: "Dried squid and salted seafood make popular gifts", zh: "很多人买鱿鱼干和腌海鲜当礼物", ja: "干しイカや塩辛がお土産に人気です" },
  "jumunjin-market": {
    ko: "말린 오징어랑 건어물을 선물로 많이 사요",
    en: "Dried squid and other dried seafood make popular gifts",
    zh: "很多人买鱿鱼干等海味当礼物",
    ja: "干しイカや乾物がお土産に人気です",
  },
  "dongmun-market": {
    ko: "감귤이랑 오메기떡, 말린 생선을 많이 사 가요",
    en: "People take home tangerines, omegi rice cakes and dried fish",
    zh: "大家常买柑橘、奥美吉糕和鱼干",
    ja: "みかんやオメギ餅、干物がよく買われます",
  },
  "olle-market": { ko: "감귤이랑 감귤 초콜릿을 많이 사 가요", en: "People take home tangerines and tangerine chocolate", zh: "大家常买柑橘和柑橘巧克力", ja: "みかんやみかんチョコがよく買われます" },
};
const CHAIN = /약국|안경|의원|병원|주유소|올리브영|GS25|^CU |세븐일레븐|이마트24|미니스톱|삼성스토어|하이마트|베스트샵|다이소|활어|\S (현대백화점|신세계|롯데백화점|갤러리아)/;
/** 쇼핑·기념품 */
function shop(w: TalkWorld, me: P, said: Set<string>, n: number, who: number): TalkAnswer {
  const { L } = w;
  const gift = (p: TalkPin) => p.cat === "souvenir" || !!p.also?.includes("souvenir");
  const named = (p: TalkPin) => !!BUYS[p.id] || gift(p) || p.curated || (SNACK_AT.test(p.nameKo.trim()) && !/전시장|전자|공구|가구|꽃시장/.test(p.nameKo));
  const all = w.pins
    .filter((p) => !p.kakao && !p.event && !p.biz && !p.hall && !said.has(p.id) && (p.cat === "shop" || gift(p) || BUYS[p.id]) && !CHAIN.test(p.nameKo))
    .map((p) => {
      const m = meters(me, p);
      return { p, m, s: (BUYS[p.id] ? 7 : 0) + (gift(p) ? 5 : 0) + (p.curated ? 4 : 0) + (p.tourId ? 1 : 0) - m / 170 + taste(p.id, who) * 3 - (L !== "ko" && /[가-힣]/.test(p.name) ? 4 : 0) };
    })
    .filter((x) => x.m < 2600)
    .sort((a, b) => b.s - a.s)
    // 같은 곳(시장 핀 둘, 한 상가의 가게들)이 줄줄이 나오지 않게
    .filter((x, i, l) => !l.slice(0, i).some((y) => meters(y.p, x.p) < 700 && (bare(y.p) === bare(x.p) || (meters(y.p, x.p) < 120 && bare(y.p).slice(0, 3) === bare(x.p).slice(0, 3)))));
  // 이름난 쇼핑 거리·시장·기념품 가게부터, 그런 데가 하나도 없을 때만 여느 가게
  const best = all.filter((x) => named(x.p)),
    list = best.length || said.size ? best : all;
  const three = list.slice(0, 3);
  if (!three.length)
    return {
      say: said.size
        ? { ko: "제가 아는 가게는 다 말씀드렸어요.", en: "Those are all the shops I know.", zh: "我知道的店都说完啦。", ja: "知っている店はこれで全部です。" }[L]
        : { ko: "이 근처엔 살 만한 데가 딱히 없네요.", en: "There's not much shopping around here.", zh: "这附近没什么可买的地方。", ja: "この辺には買い物できる所があまりないですね。" }[L],
      items: [],
      more: false,
    };
  const note = (p: TalkPin) =>
    p.goods ? `${p.goods.shop[L]}` : BUYS[p.id] ? BUYS[p.id][L] : p.desc ? first(p.desc, 60) : gift(p) ? { ko: "기념품 가게", en: "Souvenir shop", zh: "纪念品店", ja: "お土産店" }[L] : "";
  const a = three[0],
    name = strip(a.p.name),
    go = way(me, a.p, L),
    rest = three.slice(1).map((x) => strip(x.p.name));
  const souvenir = gift(a.p);
  const head = {
    ko: souvenir
      ? pick([`기념품이라면 ${josa(name, "을", "를")} 추천해요.`, `선물 살 거면 ${josa(name, "이", "가")} 좋아요.`], n)
      : pick([`쇼핑이라면 ${josa(name, "이", "가")} 좋아요.`, `뭐 살 거면 ${josaRo(name)} 가 보세요.`], n),
    en: souvenir ? `For souvenirs, I'd go to ${name}.` : `For shopping, try ${name}.`,
    zh: souvenir ? `买纪念品的话，推荐${name}。` : `想购物的话，${name}不错。`,
    ja: souvenir ? `お土産なら${name}がおすすめです。` : `買い物なら${name}がいいですよ。`,
  }[L];
  const b = BUYS[a.p.id]?.[L];
  const why = b
    ? L === "zh" || L === "ja"
      ? `${b}。`
      : `${b}.`
    : a.p.goods?.d?.[L]
      ? spoken(first(a.p.goods.d[L], L === "en" ? 110 : 60), L)
      : a.p.curated && a.p.desc
        ? spoken(first(a.p.desc, L === "en" ? 110 : 60), L)
        : "";
  const sp = L === "ko" || L === "en" ? " " : "";
  return {
    say:
      head +
      (why ? sp + why : "") +
      sp +
      go +
      (rest.length ? { ko: ` ${listOf(rest, L)}도 있어요.`, en: ` There's also ${listOf(rest, L)}.`, zh: `另外还有${listOf(rest, L)}。`, ja: `他に${listOf(rest, L)}もあります。` }[L] : ""),
    items: three.map((x) => ({ id: x.p.id, icon: gift(x.p) ? "🎁" : "🛍️", name: x.p.name, lat: x.p.lat, lon: x.p.lon, note: note(x.p) })),
    more: list.length > 3,
  };
}

function see(w: TalkWorld, me: P, said: Set<string>, n: number, who: number): TalkAnswer {
  const { L } = w;
  const list = w.pins
    .filter((p) => p.curated && (p.tier || p.venue) && !p.event && !p.biz && !said.has(p.id))
    .map((p) => ({ p, m: meters(me, p) }))
    .map((x) => ({ ...x, s: (x.p.tier === 1 ? 14 : x.p.tier === 2 ? 7 : 3) - Math.min(16, x.m / 130) - (x.m < 40 ? 6 : 0) + taste(x.p.id, who) * 5 }))
    .sort((a, b) => b.s - a.s);
  // 직접 고른 명소가 없는 지역: 관광공사가 소개한 가까운 곳
  if (!list.length)
    list.push(
      ...w.pins
        .filter(
          (p) =>
            p.tourId &&
            !p.curated &&
            !p.event &&
            !p.hall &&
            /^(culture|nature|fun|view|hiking|outdoor)$/.test(p.cat) &&
            !/의원|병원|피부과|치과|한의원|클리닉/.test(p.nameKo) &&
            !said.has(p.id) &&
            (L === "ko" || !/[가-힣]/.test(p.name)),
        )
        .map((p) => ({ p, m: meters(me, p), s: 0 }))
        .filter((x) => x.m < 2500)
        .sort((a, b) => a.m - b.m),
    );
  const three = list.slice(0, 3);
  if (!three.length)
    return {
      say: said.size
        ? { ko: "꼭 가 볼 곳은 다 말씀드린 것 같아요!", en: "I think that's all the must-sees!", zh: "必去的地方我都说完啦！", ja: "必見スポットは全部お伝えしたと思います！" }[L]
        : {
            ko: "이 근처는 딱히 유명한 데가 없어요. 그냥 걷기 좋아요.",
            en: "Nothing famous right here — it's just a nice place to walk.",
            zh: "这附近没有特别出名的地方，适合随便走走。",
            ja: "この辺は特に有名な所はないですが、歩くのに気持ちいいですよ。",
          }[L],
      items: [],
      more: false,
    };
  const a = three[0],
    name = strip(a.p.name),
    go = way(me, a.p, L),
    about = spoken(first(a.p.desc, L === "en" ? 110 : 60), L),
    rest = three.slice(1).map((x) => strip(x.p.name));
  const here = a.m < 45;
  const say = {
    ko:
      (here
        ? `지금 서 계신 데가 ${josa(name, "이에요", "예요")}!`
        : pick([`여기까지 오셨으면 ${josa(name, "은", "는")} 꼭 보고 가세요.`, `${josa(name, "을", "를")} 빼놓으면 섭섭하죠.`, `저라면 ${name}부터 갈래요.`], n)) +
      (about ? ` ${about}` : "") +
      (here ? "" : ` ${go}`) +
      (rest.length ? ` ${listOf(rest, L)}도 좋아요.` : ""),
    en:
      (here ? `You're standing at ${name} right now!` : pick([`Since you're here, don't miss ${name}.`, `You can't skip ${name}.`, `I'd start with ${name}.`], n)) +
      (about ? ` ${about}` : "") +
      (here ? "" : ` ${go}`) +
      (rest.length ? ` ${listOf(rest, L)} ${rest.length > 1 ? "are" : "is"} worth a visit too.` : ""),
    zh:
      (here ? `你现在站的地方就是${name}！` : pick([`都到这儿了，一定要去${name}。`, `${name}可不能错过。`, `我的话会先去${name}。`], n)) +
      about +
      (here ? "" : `${go}`) +
      (rest.length ? `${listOf(rest, L)}也不错。` : ""),
    ja:
      (here ? `今いる場所が${name}ですよ！` : pick([`ここまで来たなら${name}はぜひ見ていってください。`, `${name}は外せませんね。`, `私なら${name}から行きます。`], n)) +
      about +
      (here ? "" : `${go}`) +
      (rest.length ? `${listOf(rest, L)}もいいですよ。` : ""),
  }[L];
  return { say, items: three.map((x) => ({ id: x.p.id, icon: x.p.icon ?? "⭐", name: x.p.name, note: first(x.p.desc, 200), lat: x.p.lat, lon: x.p.lon })), more: list.length > 3 };
}

/** 외국어 제목 뒤에 붙은 괄호 속 한글 원제는 뺌 (괄호 안에 또 괄호가 있어도) */
const titleOf = (e: CultureEvent, l: Locale) => {
  const t = eventTitle(e, l);
  if (l === "ko" || !/[）)]\s*$/.test(t)) return t;
  let d = 0;
  for (let i = t.trimEnd().length - 1; i > 0; i--) {
    if (/[）)]/.test(t[i])) d++;
    else if (/[（(]/.test(t[i]) && !--d) return /[가-힣]/.test(t.slice(i)) ? t.slice(0, i).trim() || t : t;
  }
  return t;
};
const posOf = (e: CultureEvent): P | null => {
  if (e.lat && e.lon) return { lat: e.lat, lon: e.lon };
  const v = e.venue ? VENUES.find((x) => x.id === e.venue) : undefined;
  return v ? { lat: v.lat, lon: v.lon } : null;
};
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

function events(w: TalkWorld, me: P, said: Set<string>): TalkAnswer {
  const { L, today } = w;
  const all = w.events
    .map((e) => ({ e, p: posOf(e) }))
    .filter((x): x is { e: CultureEvent; p: P } => !!x.p && x.e.e >= today && !said.has("ev:" + x.e.id))
    .map((x) => ({ ...x, m: meters(me, x.p), on: isOn(x.e, today) }));
  // 축제 먼저, 짧게 하는 것·가까운 것 먼저 (일 년 내내 하는 전시는 뒤로)
  const once = <X extends { e: CultureEvent }>(l: X[]) => l.filter((x, i) => l.findIndex((y) => y.e.t.ko === x.e.t.ko) === i); // 같은 행사가 여러 자리면 한 번만
  const on = once(all.filter((x) => x.on).sort((a, b) => rank(a) - rank(b)));
  const soon = once(all.filter((x) => !x.on).sort((a, b) => (a.e.s < b.e.s ? -1 : a.e.s > b.e.s ? 1 : rank(a) - rank(b))));
  function rank(x: { e: CultureEvent; m: number }) {
    return (x.e.type === "festival" ? 0 : 40) + Math.min(60, days(x.e.s, x.e.e)) * 0.5 + x.m / 60;
  }
  const three = (on.length ? on : soon).slice(0, 3);
  if (!three.length)
    return {
      say: said.size
        ? { ko: "제가 아는 소식은 이게 다예요!", en: "That's all the news I have!", zh: "我知道的消息就这些啦！", ja: "知っている情報はこれで全部です！" }[L]
        : {
            ko: "요즘 이 동네엔 잡힌 축제나 행사 소식이 없어요.",
            en: "I haven't heard of any festivals or events around here lately.",
            zh: "最近这一带没听说有什么庆典或活动。",
            ja: "最近この辺では祭りやイベントの話は聞かないですね。",
          }[L],
      items: [],
      more: false,
    };
  const a = three[0],
    t = clip(titleOf(a.e, L), 44),
    at = /(시|도|군|구) .*(로|길|동|리)\s*\d/.test(a.e.place) && !a.e.venue ? "" : eventPlace(a.e, L),
    last = a.e.e === today,
    n = days(today, a.e.s),
    go = way(me, a.p, L);
  const until = `${Number(a.e.e.slice(5, 7))}.${Number(a.e.e.slice(8))}`,
    from = `${Number(a.e.s.slice(5, 7))}.${Number(a.e.s.slice(8))}`;
  const one = a.e.type === "festival" || a.e.s === a.e.e; // 며칠씩 하는 공연은 쉬는 날이 있을 수 있어 '오늘'이라 하지 않음
  const now = one ? { ko: "오늘", en: "today", zh: "今天", ja: "今日は" }[L] : { ko: "요즘", en: "these days", zh: "最近", ja: "今" }[L];
  const other = (on.length ? on.length : soon.length) - 1;
  const say = a.on
    ? {
        ko: `${now} ${at ? `${at}에서 ` : ""}‘${t}’ ${a.e.type === "festival" ? "하고 있어요" : "볼 수 있어요"}. ${last ? "오늘이 마지막 날이에요!" : `${until}까지예요.`} ${go}${other ? ` 그 밖에도 ${other}개 더 있어요.` : ""}`,
        en: `“${t}” is on ${now}${at ? ` at ${at}` : ""}. ${last ? "Today's the last day!" : `It runs until ${until}.`} ${go}${other ? ` There ${other > 1 ? `are ${other} more` : "is 1 more"} too.` : ""}`,
        zh: `${now}${at ? `在${at}` : ""}有“${t}”。${last ? "今天是最后一天！" : `到${until}为止。`}${go}${other ? `另外还有${other}个。` : ""}`,
        ja: `${now}${at ? `${at}で` : ""}「${t}」をやっています。${last ? "今日が最終日です！" : `${until}までです。`}${go}${other ? `他にも${other}件ありますよ。` : ""}`,
      }[L]
    : {
        ko: `오늘은 없고, 제일 빠른 건 ${n === 1 ? "내일" : `${n}일 뒤`}(${from}) ${at ? `${at}에서 ` : ""}하는 ‘${t}’${josa(t, "이에요", "예요").slice(t.length)}.`,
        en: `Nothing today. The next one is “${t}”${at ? ` at ${at}` : ""}, ${n === 1 ? "tomorrow" : `in ${n} days`} (${from}).`,
        zh: `今天没有，最近的是${n === 1 ? "明天" : `${n}天后`}（${from}）${at ? `在${at}` : ""}的“${t}”。`,
        ja: `今日はありませんが、一番近いのは${n === 1 ? "明日" : `${n}日後`}（${from}）${at ? `に${at}である` : "の"}「${t}」です。`,
      }[L];
  return {
    say,
    items: three.map((x) => ({ id: "ev:" + x.e.id, icon: x.e.type === "festival" ? "🎉" : "🎫", name: titleOf(x.e, L), note: `${period(x.e)} · ${eventPlace(x.e, L)}`, lat: x.p.lat, lon: x.p.lon })),
    more: (on.length ? on.length : soon.length) > 3,
  };
}

/**
 * 거리공연이 자주 열리는 자리 (핀 id). 서울: 서울시 거리공연 '구석구석라이브' 공지에 나온 곳, 홍대는 버스킹 거리로 알려진 곳.
 * 부산 해운대·광안리는 해변 버스킹 존(부산시 보도), 강릉은 월화거리·안목 버스킹 행사 보도.
 */
const BUSK: Record<string, "year" | "summer"> = {
  "hongdae-street": "year",
  "cheonggye-plaza": "year",
  cheonggyecheon: "year",
  deoksugung: "year",
  ddp: "year",
  seoulforest: "year",
  "ttukseom-park": "year",
  "hangang-park": "year",
  "yeouido-park": "year",
  "gwangalli-beach": "summer",
  "haeundae-beach": "summer",
  "biff-square": "year",
  "anmok-coffee": "summer",
  "gyeongpo-beach": "summer",
};
const GENRE: Record<string, Record<Locale, string>> = {
  vocal: { ko: "노래", en: "singing", zh: "唱歌", ja: "歌" },
  guitar: { ko: "기타", en: "guitar", zh: "吉他", ja: "ギター" },
  band: { ko: "밴드", en: "band", zh: "乐队", ja: "バンド" },
  dance: { ko: "댄스", en: "dance", zh: "舞蹈", ja: "ダンス" },
  kpop: { ko: "K-pop 커버", en: "K-pop cover", zh: "K-pop翻跳", ja: "K-popカバー" },
  perform: { ko: "마술·퍼포먼스", en: "magic and performance", zh: "魔术·表演", ja: "マジック・パフォーマンス" },
};
function busk(w: TalkWorld, me: P, said: Set<string>): TalkAnswer {
  const { L } = w;
  const live = w.reports
    .filter((r) => r.kind === "busking" && !said.has("rp:" + r.id))
    .map((r) => ({ r, m: meters(me, r) }))
    .sort((a, b) => a.m - b.m);
  const bk = { ko: "거리공연", en: "street show", zh: "街头表演", ja: "路上ライブ" }[L];
  const gen = (r: LiveReport) => GENRE[r.detail.genre ?? ""]?.[L] ?? "";
  if (live.length) {
    const a = live[0],
      g = gen(a.r),
      min = Math.max(1, Math.round((w.now - Date.parse(a.r.created_at)) / 6e4)),
      go = way(me, a.r, L);
    return {
      say: {
        ko: `지금 ${g ? `${g} ` : ""}공연 중이래요! ${min}분 전에 여행자가 알려 준 거예요. ${go}${live.length > 1 ? ` 다른 데서도 ${live.length - 1}팀이 더 하고 있대요.` : ""}`,
        en: `There's a ${g ? `${g} ` : ""}show on right now! A traveller reported it ${min} min ago. ${go}${live.length > 1 ? ` ${live.length - 1} more elsewhere, too.` : ""}`,
        zh: `听说现在正有${g || ""}表演！是${min}分钟前旅行者告诉大家的。${go}${live.length > 1 ? `别处还有${live.length - 1}组。` : ""}`,
        ja: `今${g ? `${g}の` : ""}ライブをやっているそうです！${min}分前に旅行者が教えてくれました。${go}${live.length > 1 ? `他にも${live.length - 1}組いるそうですよ。` : ""}`,
      }[L],
      items: live
        .slice(0, 3)
        .map(({ r }) => ({ id: "rp:" + r.id, icon: "🎸", name: gen(r) || bk, note: { ko: "여행자 제보", en: "Traveller report", zh: "旅行者报料", ja: "旅行者の投稿" }[L], lat: r.lat, lon: r.lon })),
      more: live.length > 3,
    };
  }
  const spots = w.pins
    .filter((p) => (BUSK[p.id] || p.nameKo === "월화거리") && !said.has(p.id))
    .map((p) => ({ p, m: meters(me, p) }))
    .sort((a, b) => a.m - b.m);
  const halls = w.pins
    .filter((p) => p.sub === "live" && !p.kakao && !said.has(p.id))
    .map((p) => ({ p, m: meters(me, p) }))
    .sort((a, b) => a.m - b.m);
  const it = (x: { p: TalkPin }, note: string): TalkItem => ({ id: x.p.id, icon: "🎸", name: x.p.name, note, lat: x.p.lat, lon: x.p.lon });
  const often = { ko: "거리공연이 자주 열리는 곳", en: "Often has street shows", zh: "常有街头表演", ja: "路上ライブがよくある場所" }[L];
  const hallNote = { ko: "라이브 공연장", en: "Live music venue", zh: "现场演出场馆", ja: "ライブハウス" }[L];
  if (spots.length) {
    const a = spots[0],
      name = strip(a.p.name),
      go = way(me, a.p, L),
      sm = BUSK[a.p.id] === "summer";
    return {
      say: {
        ko: `지금 하고 있다는 소식은 없는데, ${name}에서 자주 열려요. 시간표는 따로 없고 ${sm ? "여름 저녁" : "날 좋은 주말"}에 많아요. 겨울엔 뜸한 편이고요. ${go}`,
        en: `I haven't heard of one on right now, but ${name} often has them — mostly on ${sm ? "summer evenings" : "fair-weather weekends"}, with no fixed timetable. Winter is quiet. ${go}`,
        zh: `现在没听说有，不过${name}常常有。没有固定时间表，${sm ? "夏天傍晚" : "天气好的周末"}最多，冬天比较少。${go}`,
        ja: `今やっているという話はないですが、${name}でよくやっています。決まった時間はなく、${sm ? "夏の夕方" : "天気のいい週末"}に多くて、冬は少なめです。${go}`,
      }[L],
      items: [...spots.slice(0, 2).map((x) => it(x, often)), ...halls.slice(0, 1).map((x) => ({ ...it(x, hallNote), icon: x.p.icon ?? "🎤" }))],
      more: false,
    };
  }
  if (halls.length) {
    const a = halls[0],
      name = strip(a.p.name),
      go = way(me, a.p, L);
    return {
      say: {
        ko: `지금 거리공연 소식은 없네요. 대신 ${name}에 가면 라이브를 볼 수 있어요. ${go} 공연 일정은 미리 확인해 보세요.`,
        en: `No street shows that I know of. For live music, try ${name}. ${go} Check the schedule first.`,
        zh: `现在没有街头表演的消息。想听现场的话可以去${name}。${go}去之前先看看演出安排。`,
        ja: `今は路上ライブの話はないですね。代わりに${name}でライブが見られます。${go}日程は先に確認してくださいね。`,
      }[L],
      items: halls.slice(0, 3).map((x) => ({ ...it(x, hallNote), icon: x.p.icon ?? "🎤" })),
      more: halls.length > 3,
    };
  }
  return {
    say: {
      ko: "이 근처에서 거리공연 한다는 소식은 못 들었어요. 혹시 보시면 지도에 제보해 주세요!",
      en: "I haven't heard of any street shows around here. If you spot one, report it on the map!",
      zh: "没听说这附近有街头表演。要是看到了，就在地图上报料吧！",
      ja: "この辺で路上ライブがあるとは聞いていません。見かけたら地図で知らせてください！",
    }[L],
    items: [],
    more: false,
  };
}

const PLAN_SAY: Record<Locale, string[]> = {
  ko: ["저라면 이렇게 돌아요. ", "이 동네는 이 순서가 편해요. ", "이런 코스는 어때요? "],
  en: ["Here's how I'd do it. ", "This order works well around here. ", "How about this? "],
  zh: ["换作我会这样走。", "在这一带，这个顺序最顺路。", "这样安排怎么样？"],
  ja: ["私ならこう回ります。", "この辺りはこの順番が楽ですよ。", "こんなコースはどうですか？"],
};
/** 미리 써 둔 하루 추천을 하나씩 */
function dayPlan(w: TalkWorld, said: Set<string>, n: number): TalkAnswer & { id?: string } {
  const left = w.plans.filter((p) => !said.has(p.id)),
    p = left[0];
  if (!p) return { say: { ko: "제가 아는 코스는 다 말씀드렸어요. 지도 위 '🧭 하루 추천'에서 다시 볼 수 있어요.", en: "That's every route I know. You can see them again under 🧭 Day plans on the map.", zh: "我知道的路线都说完了。可以在地图上的“🧭 一日推荐”里再看。", ja: "知っているコースは全部お話ししました。地図の「🧭 おすすめコース」でもう一度見られます。" }[w.L], items: [], more: false };
  return { say: pick(PLAN_SAY[w.L], n) + p.say, items: p.items, more: left.length > 1, id: p.id };
}

/** 물음에 답함. n = 몇 번째 물음인지(말투 바꾸기), who = 사람마다 다른 0~1 값. said에는 이미 말한 것의 id가 쌓임 ('다른 데는요?'가 새 것을 말하게) */
export function answer(topic: TalkTopic, w: TalkWorld, me: P, said: Set<string>, n: number, who: number): TalkAnswer {
  // 물음마다 따로 셈: '꼭 가 볼 곳'으로 말한 홍대 거리도 '거리공연'에서 또 말할 수 있게
  const all = said,
    k = topic + "|";
  said = new Set([...all].filter((x) => x.startsWith(k)).map((x) => x.slice(k.length)));
  if (topic === "plan") {
    const { id, ...a } = dayPlan(w, said, n);
    if (id) all.add(k + id);
    return a;
  }
  const a =
    topic === "food"
      ? food(w, me, said, n, who)
      : topic === "snack"
        ? snack(w, me, said, n, who)
        : topic === "shop"
          ? shop(w, me, said, n, who)
          : topic === "see"
            ? see(w, me, said, n, who)
            : topic === "event"
              ? events(w, me, said)
              : busk(w, me, said);
  a.items.forEach((i) => all.add(k + i.id));
  return a;
}
