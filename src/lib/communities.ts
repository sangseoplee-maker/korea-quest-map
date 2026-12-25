/** 전 세계 한국여행 커뮤니티·게시판·SNS 주소 모음 (관광정보 탭).
 *  주소와 이름·우리가 쓴 한 줄 소개만 둠 — 글을 긁거나 저장하지 않음. 검색으로 실제 있는 것을 확인한 곳만 (2026-12).
 *  새로 넣을 때도 공개된 곳(로그인 없이 보이거나 누구나 가입)만, 회원 수 같은 바뀌는 숫자는 적지 않기 */
import type { Locale } from "./i18n";

export type TalkLang = "ko" | "en" | "ja" | "zh" | "th" | "fr" | "es" | "ru" | "de";
export interface TalkSite {
  url: string;
  name: string;
  /** 어디에 있는 게시판인가 */
  on: "Reddit" | "Tripadvisor" | "Discord" | "Facebook" | "Instagram" | "X" | "PTT" | "Dcard" | "豆瓣" | "Web";
  lang: TalkLang;
  /** q 묻고 답하기 · r 후기·일정 · l 사는 이야기 · o 한국관광공사 공식 */
  kind: "q" | "r" | "l" | "o";
  /** 이 도시를 볼 때 앞으로 */
  city?: string;
  d: Record<Locale, string>;
}

export const TALK_LANGS: { id: TalkLang; label: string }[] = [
  { id: "ko", label: "한국어" },
  { id: "en", label: "English" },
  { id: "ja", label: "日本語" },
  { id: "zh", label: "中文" },
  { id: "th", label: "ไทย" },
  { id: "fr", label: "Français" },
  { id: "es", label: "Español" },
  { id: "ru", label: "Русский" },
  { id: "de", label: "Deutsch" },
];

const kto = { ko: "한국관광공사 공식 계정: 새 소식·행사", en: "Official Korea Tourism Organization account: news and events", zh: "韩国观光公社官方账号:最新消息与活动", ja: "韓国観光公社の公式アカウント:最新情報・イベント" };

export const TALK_SITES: TalkSite[] = [
  // 영어
  { url: "https://www.reddit.com/r/koreatravel/", name: "r/koreatravel", on: "Reddit", lang: "en", kind: "q", d: { ko: "한국여행 이야기가 가장 많이 모이는 레딧 게시판. 일정 봐 주기·후기", en: "The main Reddit board for Korea trips: itinerary checks, questions, trip reports", zh: "Reddit 上最主要的韩国旅行版:行程建议、提问、游记", ja: "Redditで一番人が集まる韓国旅行板。日程相談・質問・旅行記" } },
  { url: "https://www.tripadvisor.com/ShowForum-g294197-i8161-Seoul.html", name: "Seoul Forum", on: "Tripadvisor", lang: "en", kind: "q", city: "seoul", d: { ko: "서울 여행 질문에 단골 답변자들이 답해 주는 게시판", en: "Seoul questions answered by travelers and local experts", zh: "首尔旅行问答,有常驻达人回复", ja: "ソウル旅行の質問に常連の回答者が答える掲示板" } },
  { url: "https://www.tripadvisor.com/ShowForum-g294196-i8160-South_Korea.html", name: "South Korea Forum", on: "Tripadvisor", lang: "en", kind: "q", d: { ko: "여러 도시를 묶은 일정·교통 질문", en: "Multi-city routes and transport questions", zh: "跨城市行程与交通问答", ja: "複数都市の日程・交通の質問" } },
  { url: "https://www.tripadvisor.com/ShowForum-g297884-i12477-Busan.html", name: "Busan Forum", on: "Tripadvisor", lang: "en", kind: "q", city: "busan", d: { ko: "부산 여행 묻고 답하기", en: "Questions and answers on Busan", zh: "釜山旅行问答", ja: "釜山旅行の質問と回答" } },
  { url: "https://www.tripadvisor.com/ShowForum-g983296-i13236-Jeju_Island.html", name: "Jeju Island Forum", on: "Tripadvisor", lang: "en", kind: "q", city: "jeju", d: { ko: "제주 여행 묻고 답하기 (렌터카·버스·오름)", en: "Jeju questions: car rental, buses, hikes", zh: "济州旅行问答(租车、巴士、登山)", ja: "済州旅行の質問(レンタカー・バス・オルム)" } },
  { url: "https://www.facebook.com/groups/southkoreatravel/", name: "South Korea Travel Tips and Planning", on: "Facebook", lang: "en", kind: "r", d: { ko: "여행 계획·동네 고르기·행사 소식을 나누는 그룹", en: "Group for planning, choosing where to stay and event news", zh: "分享行程、住宿区域与活动消息的社团", ja: "旅行計画・泊まるエリア・イベント情報を交換するグループ" } },
  { url: "https://discord.com/servers/koreatravel-discord-1305766449360670741", name: "KoreaTravel Discord", on: "Discord", lang: "en", kind: "q", d: { ko: "실시간 채팅으로 묻고, 여행 중 만남도 있는 서버", en: "Live chat for planning, on-the-ground help and meetups", zh: "实时聊天提问,也有旅途中的聚会", ja: "リアルタイムで質問、旅行中の交流も" } },
  { url: "https://www.reddit.com/r/seoul/", name: "r/seoul", on: "Reddit", lang: "en", kind: "l", city: "seoul", d: { ko: "서울에 사는 외국인들의 동네·맛집·행사 이야기", en: "City life in Seoul: neighborhoods, food, events", zh: "住在首尔的外国人聊社区、美食与活动", ja: "ソウル在住者による街・グルメ・イベントの話題" } },
  { url: "https://www.reddit.com/r/busan/", name: "r/busan", on: "Reddit", lang: "en", kind: "l", city: "busan", d: { ko: "부산 맛집·가 볼 곳을 묻고 답하는 작은 게시판", en: "Small board for Busan food and places", zh: "釜山美食与去处的小型讨论版", ja: "釜山のグルメ・スポットを語る小さな板" } },
  { url: "https://www.reddit.com/r/Living_in_Korea/", name: "r/Living_in_Korea", on: "Reddit", lang: "en", kind: "l", d: { ko: "한국에 사는 외국인들의 비자·생활 이야기", en: "Visas and daily life from residents of Korea", zh: "在韩外国人的签证与生活话题", ja: "韓国在住外国人のビザ・生活の話題" } },
  { url: "https://www.reddit.com/r/korea/", name: "r/korea", on: "Reddit", lang: "en", kind: "l", d: { ko: "한국 뉴스·문화 전반 (여행 질문은 r/koreatravel로)", en: "Korean news and culture (travel questions go to r/koreatravel)", zh: "韩国新闻与文化(旅行提问请到 r/koreatravel)", ja: "韓国のニュース・文化全般(旅行の質問は r/koreatravel へ)" } },
  { url: "https://www.instagram.com/visitkorea.official/", name: "@visitkorea.official", on: "Instagram", lang: "en", kind: "o", d: kto },
  { url: "https://www.facebook.com/koreatourism/", name: "Korea Tourism Organization", on: "Facebook", lang: "en", kind: "o", d: kto },
  { url: "https://x.com/KoreanTravel", name: "@KoreanTravel", on: "X", lang: "en", kind: "o", d: kto },
  // 일본어
  { url: "https://comm.konest.com/", name: "コネストコミュニティ", on: "Web", lang: "ja", kind: "r", d: { ko: "일본의 큰 한국여행 후기 게시판. 숙소·맛집·쇼핑 질문", en: "Large Japanese board of Korea reviews and questions", zh: "日本规模很大的韩国旅行口碑版:住宿、美食、购物", ja: "韓国旅行好きが集まる口コミ掲示板。宿・グルメ・買い物の質問も" } },
  { url: "https://www.tripadvisor.jp/ShowForum-g294197-i8161-Seoul.html", name: "ソウル 掲示板", on: "Tripadvisor", lang: "ja", kind: "q", city: "seoul", d: { ko: "일본어로 묻는 서울 여행 게시판 (옛 글이 많음)", en: "Seoul questions in Japanese (many older posts)", zh: "日语的首尔旅行问答(旧帖较多)", ja: "ソウル旅行の質問掲示板(古い投稿も多め)" } },
  { url: "https://x.com/twittkto", name: "@twittkto", on: "X", lang: "ja", kind: "o", d: kto },
  // 중국어
  { url: "https://www.dcard.tw/f/korea_travel", name: "韓國旅遊板", on: "Dcard", lang: "zh", kind: "r", d: { ko: "대만 젊은 층의 한국여행 후기·비용·일정", en: "Trip reports, budgets and itineraries from young Taiwanese travelers", zh: "台湾年轻人的韩国游记、花费与行程分享", ja: "台湾の若者による韓国旅行記・費用・日程" } },
  { url: "https://www.ptt.cc/bbs/Korea_Travel/index.html", name: "Korea_Travel 板", on: "PTT", lang: "zh", kind: "q", d: { ko: "대만 최대 게시판 PTT의 한국여행판. 항공·환전·교통 정보", en: "Korea board on Taiwan's PTT: flights, money exchange, transport", zh: "台湾 PTT 的韩国旅游板:机票、换钱、交通", ja: "台湾PTTの韓国旅行板。航空券・両替・交通" } },
  { url: "https://www.backpackers.com.tw/forum/forumdisplay.php?f=67", name: "背包客棧 韓國", on: "Web", lang: "zh", kind: "q", d: { ko: "대만 배낭여행자 포럼의 한국판. 일정 봐 주기·숙소", en: "Korea section of Taiwan's backpacker forum: itinerary checks, stays", zh: "背包客栈论坛韩国版:行程健检、住宿", ja: "台湾のバックパッカー掲示板・韓国版。日程相談・宿" } },
  { url: "https://www.mafengwo.cn/travel-scenic-spot/mafengwo/10184.html", name: "马蜂窝 韩国", on: "Web", lang: "zh", kind: "r", d: { ko: "중국 여행 커뮤니티의 한국 여행기·문답 모음", en: "Korea travelogues and Q&A on China's Mafengwo", zh: "马蜂窝的韩国游记、攻略与问答", ja: "中国の旅行コミュニティの韓国旅行記・Q&A" } },
  { url: "https://www.douban.com/group/464749/", name: "韩国自由行小组", on: "豆瓣", lang: "zh", kind: "q", d: { ko: "더우반의 한국 자유여행 모임. 동행·정보 찾기", en: "Douban group for independent trips to Korea", zh: "豆瓣上的韩国自由行小组:找搭子、问情报", ja: "Doubanの韓国個人旅行グループ。同行者・情報探し" } },
  { url: "https://www.facebook.com/big5chinese.visitkorea/", name: "韓國觀光公社", on: "Facebook", lang: "zh", kind: "o", d: kto },
  // 한국어
  { url: "https://m.dcinside.com/board/travel", name: "여행-국내 갤러리", on: "Web", lang: "ko", kind: "r", d: { ko: "디시인사이드의 국내여행 게시판. 일정·후기 (말투가 거칠 수 있음)", en: "DCInside board on trips within Korea (tone can be rough)", zh: "DCInside 的韩国国内旅行版(语气可能较粗)", ja: "DCInsideの国内旅行板(言葉づかいは荒め)" } },
  // 그 밖의 말
  { url: "https://pantip.com/tag/%E0%B9%80%E0%B8%97%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%A7%E0%B9%80%E0%B8%81%E0%B8%B2%E0%B8%AB%E0%B8%A5%E0%B8%B5", name: "Pantip เที่ยวเกาหลี", on: "Web", lang: "th", kind: "q", d: { ko: "태국 최대 게시판의 한국여행 꼬리표. 입국·일정 질문", en: "Korea-travel tag on Thailand's Pantip: entry rules, itineraries", zh: "泰国 Pantip 的韩国旅行标签:入境、行程", ja: "タイの掲示板Pantipの韓国旅行タグ。入国・日程" } },
  { url: "https://www.routard.com/forums/c/coree-du-sud/128", name: "Routard · Corée du Sud", on: "Web", lang: "fr", kind: "q", d: { ko: "프랑스 여행 안내서 루타르의 한국 포럼", en: "Korea forum of the French guidebook Routard", zh: "法国旅行指南 Routard 的韩国论坛", ja: "フランスの旅行ガイドRoutardの韓国フォーラム" } },
  { url: "https://x.com/visitkoreaFR", name: "@visitkoreaFR", on: "X", lang: "fr", kind: "o", d: kto },
  { url: "https://www.losviajeros.com/foros.php?t=110286", name: "Los Viajeros · Corea del Sur", on: "Web", lang: "es", kind: "q", d: { ko: "스페인어 여행 포럼의 한국여행 조언 글타래", en: "Long-running Korea advice thread on a Spanish travel forum", zh: "西班牙语旅行论坛的韩国旅行建议帖", ja: "スペイン語旅行フォーラムの韓国旅行アドバイス" } },
  { url: "https://www.facebook.com/TurismoCorea/", name: "Organización de Turismo de Corea", on: "Facebook", lang: "es", kind: "o", d: kto },
  { url: "https://forum.awd.ru/viewforum.php?f=1110", name: "Форум Винского · Южная Корея", on: "Web", lang: "ru", kind: "r", d: { ko: "러시아어 자유여행 포럼의 한국 여행기", en: "Korea trip reports on a Russian independent-travel forum", zh: "俄语自由行论坛的韩国游记", ja: "ロシア語の個人旅行フォーラムの韓国旅行記" } },
  { url: "https://www.facebook.com/VisitKoreaDE/", name: "Koreanische Zentrale für Tourismus", on: "Facebook", lang: "de", kind: "o", d: kto },
];

/** 한 언어의 목록: 지금 보는 도시 것 먼저, 다른 도시 전용은 뒤로, 공식 계정은 맨 뒤 */
export function talkSites(lang: TalkLang, city: string): TalkSite[] {
  const w = (s: TalkSite) => (s.city ? (s.city === city ? -1 : 2) : 0) + (s.kind === "o" ? 4 : s.kind === "l" ? 1 : 0);
  return TALK_SITES.filter((s) => s.lang === lang)
    .map((s, i) => ({ s, k: w(s) * 100 + i }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.s);
}
