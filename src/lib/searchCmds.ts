import type { Locale } from "./i18n";

/**
 * 검색창 바로가기: 검색어가 이 낱말로 시작하면 지도 칩·패널을 바로 엶
 * (예: "미쉐린" → 미쉐린 식당만, "구글" → 구글 평점 맛집, "오늘 공연" → 공연·축제 목록)
 * 나머지 낱말은 그 안에서 거르는 데 씀 ("미쉐린 한식", "미쉐린 성수")
 */
export interface SearchAct {
  cat?: string; // 지도 칩 (QuestMap CatFilter)
  sub?: string; // 세부 칩
  kind?: string; // 요리 종류 (lib/foodKind)
  area?: string; // 이 지역으로 옮겨서
  panel?: "events" | "hot" | "report";
  gtop?: boolean; // 구글 평점 맛집 패널
  yt?: boolean; // 유튜버 맛집 목록 패널
  best?: boolean; // 자체 종합평점 우수식당 목록 패널
}
export interface SearchCmd {
  id: string;
  icon: string;
  words: RegExp; // 검색어 맨 앞과 맞춤
  label: Record<Locale, string>; // 추천 칩 글자 (누르면 이 글자로 검색)
  act: Record<Locale, string>; // 실행 단추 글자
  go: SearchAct;
}

const W = (s: string) => new RegExp(`^\\s*(?:${s})`, "i");

export const SEARCH_CMDS: SearchCmd[] = [
  {
    id: "top", icon: "👑", words: W("탑\\s?(텐|10)|top\\s?10|top\\s?ten|맛집\\s?(순위|랭킹|베스트)|베스트\\s?10|前十|排行|ベスト\\s?10|ランキング"),
    label: { ko: "맛집 TOP 10", en: "Top 10 eats", zh: "美食TOP 10", ja: "グルメTOP 10" },
    act: { ko: "이 지역 맛집 TOP 10만 지도에 보기", en: "Show this area's top 10 eats on the map", zh: "地图上只看本地区美食TOP 10", ja: "このエリアのグルメTOP 10だけ地図に表示" },
    go: { cat: "food", sub: "top" },
  },
  {
    id: "best", icon: "💎", words: W("(자체\\s?)?종합\\s?평점|자체\\s?평점|우수\\s?(식당|맛집)|평점\\s?(높은|좋은)\\s?(식당|맛집)|best\\s?(rated|scored)|our\\s?score|综合评分|综合評価|総合評価|優良店"),
    label: { ko: "우수식당", en: "Best scored", zh: "综合评分", ja: "総合評価" },
    act: { ko: "자체 종합평점 우수식당 보기", en: "Show the restaurants with our best scores", zh: "查看本站综合评分优秀餐厅", ja: "独自の総合評価が高い店を表示" },
    go: { cat: "food", sub: "best", best: true },
  },
  {
    id: "bib", icon: "🍽️", words: W("빕\\s?구르망|bib\\s?gourmand|bib\\b|必比登|ビブグルマン"),
    label: { ko: "빕 구르망", en: "Bib Gourmand", zh: "必比登", ja: "ビブグルマン" },
    act: { ko: "미쉐린 식당만 지도에 보기", en: "Show only MICHELIN spots on the map", zh: "地图上只看米其林餐厅", ja: "ミシュランの店だけ地図に表示" },
    go: { cat: "food", sub: "mich" },
  },
  {
    id: "mich", icon: "🎖️", words: W("미쉐린|미슐랭|미슐렝|michelin|米其林|ミシュラン|스타\\s?맛집"),
    label: { ko: "미슐랭", en: "Michelin", zh: "米其林", ja: "ミシュラン" },
    act: { ko: "미쉐린 식당만 지도에 보기", en: "Show only MICHELIN spots on the map", zh: "地图上只看米其林餐厅", ja: "ミシュランの店だけ地図に表示" },
    go: { cat: "food", sub: "mich" },
  },
  {
    id: "yt", icon: "📺", words: W("유튜버|유튜브\\s?맛집|먹을텐데|성시경|쯔양|정육왕|회사랑|또간집|더들리|히밥|김사원세끼|비밀이야|맛있겠다|츄릅켠|섬마을훈태|떡볶퀸|아유미|youtubers?|youtube|博主|ユーチューバー|YouTuber"),
    label: { ko: "유튜버 맛집", en: "YouTuber eats", zh: "博主美食", ja: "YouTuberグルメ" },
    act: { ko: "유튜버가 영상에서 다녀간 맛집 보기", en: "Show restaurants YouTubers visited in their videos", zh: "查看YouTube博主在视频里去过的餐厅", ja: "YouTuberが動画で訪れた店を表示" },
    go: { cat: "food", sub: "yt", yt: true },
  },
  {
    id: "worth", icon: "🏅", words: W("방문할\\s?가치|가볼\\s?만한\\s?(맛집|식당)|오래된\\s?(맛집|식당|가게)|worth|老字号|老舗"),
    label: { ko: "방문할 가치", en: "Worth a visit", zh: "值得一去", ja: "行く価値あり" },
    act: { ko: "미쉐린·백년가게·서울미래유산만 지도에 보기", en: "Show MICHELIN, Centennial Store & Seoul Future Heritage spots", zh: "地图上只看米其林·百年老店·首尔未来遗产", ja: "ミシュラン・百年店舗・ソウル未来遺産だけ表示" },
    go: { cat: "food", sub: "worth" },
  },
  {
    id: "h100", icon: "💯", words: W("백년\\s?가게|centennial|百年"),
    label: { ko: "백년가게", en: "Centennial stores", zh: "百年老店", ja: "百年店舗" },
    act: { ko: "백년가게만 지도에 보기", en: "Show only Centennial Stores on the map", zh: "地图上只看百年老店", ja: "百年店舗だけ地図に表示" },
    go: { cat: "food", sub: "h100" },
  },
  {
    id: "vj", icon: "🍊", words: W("비짓\\s?제주|visit\\s?jeju|제주\\s?관광공사\\s?맛집"),
    label: { ko: "비짓제주 맛집", en: "VISIT JEJU picks", zh: "VISIT JEJU推荐", ja: "VISIT JEJU推し" },
    act: { ko: "제주관광공사가 소개한 식당만 지도에 보기", en: "Show restaurants featured by Jeju Tourism Organization", zh: "地图上只看济州观光公社介绍的餐厅", ja: "済州観光公社が紹介した店だけ表示" },
    go: { cat: "food", sub: "vj" },
  },
  {
    id: "jhy", icon: "🥘", words: W("향토\\s?음식|제주\\s?향토|jeju\\s?local\\s?food|乡土|郷土"),
    label: { ko: "제주 향토음식점", en: "Jeju local food", zh: "济州乡土美食店", ja: "済州郷土料理店" },
    act: { ko: "제주도 지정 향토음식점만 지도에 보기", en: "Show Jeju-designated local food restaurants", zh: "地图上只看济州指定乡土美食店", ja: "済州指定の郷土料理店だけ表示" },
    go: { cat: "food", sub: "jhy" },
  },
  {
    id: "jmo", icon: "✅", words: W("모범\\s?음식점|model\\s?restaurant|模范餐厅|模範飲食店"),
    label: { ko: "제주 모범음식점", en: "Jeju model restaurants", zh: "济州模范餐厅", ja: "済州模範飲食店" },
    act: { ko: "제주도 지정 모범음식점만 지도에 보기", en: "Show Jeju-designated model restaurants", zh: "地图上只看济州指定模范餐厅", ja: "済州指定の模範飲食店だけ表示" },
    go: { cat: "food", sub: "jmo" },
  },
  {
    id: "heri", icon: "🏛️", words: W("서울\\s?미래\\s?유산|미래\\s?유산|노포|heritage|未来遗产|未来遺産"),
    label: { ko: "서울미래유산", en: "Seoul Future Heritage", zh: "首尔未来遗产", ja: "ソウル未来遺産" },
    act: { ko: "서울미래유산 노포만 지도에 보기", en: "Show only Seoul Future Heritage eateries", zh: "地图上只看首尔未来遗产老店", ja: "ソウル未来遺産の老舗だけ表示" },
    go: { cat: "food", sub: "heri" },
  },
  {
    id: "t100", icon: "🍽️", words: W("서울\\s?미식|미식\\s?100|taste\\s?of\\s?seoul|美食100|美食100選"),
    label: { ko: "서울미식 100선", en: "Taste of Seoul 100", zh: "首尔美食100选", ja: "ソウル美食100選" },
    act: { ko: "서울미식 100선만 지도에 보기", en: "Show only Taste of Seoul 100 spots", zh: "地图上只看首尔美食100选", ja: "ソウル美食100選だけ表示" },
    go: { cat: "food", sub: "t100" },
  },
  {
    id: "d50", icon: "🍰", words: W("디저트\\s?50|카페\\s?50|dessert\\s?50|甜品50|デザート50"),
    label: { ko: "디저트 50선", en: "Café & Dessert 50", zh: "咖啡甜品50选", ja: "デザート50選" },
    act: { ko: "서울 카페·디저트 50선만 지도에 보기", en: "Show only Seoul Café & Dessert 50", zh: "地图上只看首尔咖啡·甜品50选", ja: "ソウル カフェ・デザート50選だけ表示" },
    go: { cat: "cafe", sub: "d50" },
  },
  {
    id: "a50", icon: "🏆", words: W("아시아\\s?50|50\\s?베스트|asia'?s?\\s?50|50\\s?best|亚洲50|アジアのベスト"),
    label: { ko: "아시아 50 베스트", en: "Asia's 50 Best", zh: "亚洲50最佳", ja: "アジアのベスト50" },
    act: { ko: "아시아 50 베스트 레스토랑만 지도에 보기", en: "Show only Asia's 50 Best Restaurants", zh: "地图上只看亚洲50最佳餐厅", ja: "アジアのベストレストラン50だけ表示" },
    go: { cat: "food", sub: "a50" },
  },
  {
    id: "google", icon: "⭐", words: W("구글|google|谷歌|グーグル|평점\\s?맛집|별점|rating"),
    label: { ko: "구글 맛집", en: "Google top-rated", zh: "谷歌高分餐厅", ja: "Google高評価" },
    act: { ko: "구글 평점 맛집 보기 (4.3↑·리뷰 100↑)", en: "Google top-rated (4.3+ · 100+ reviews)", zh: "谷歌高分餐厅 (4.3↑·100条↑)", ja: "Google高評価の店 (4.3↑・100件↑)" },
    go: { cat: "food", gtop: true },
  },
  {
    id: "today", icon: "🎤", words: W("오늘\\s?(공연|전시|축제|행사|이벤트)?|공연|콘서트|축제|이벤트|today|tonight|concerts?|festivals?|events?|今天|演出|今日|公演|イベント"),
    label: { ko: "오늘 공연", en: "Today's shows", zh: "今日演出", ja: "今日の公演" },
    act: { ko: "오늘 공연·전시·축제 보기", en: "See today's shows & festivals", zh: "查看今日演出·展览·节庆", ja: "今日の公演・展示・祭りを見る" },
    go: { panel: "events" },
  },
  {
    id: "hot", icon: "🔥", words: W("요즘|인기|핫플|핫한|새로\\s?생긴|신상|새\\s?장소|hot|trending|popular|new\\s?places?|热门|新店|人気|話題|新しい"),
    label: { ko: "요즘 인기·새 장소", en: "Trending & new", zh: "热门·新地点", ja: "人気・新スポット" },
    act: { ko: "요즘 뜨는 곳·새로 생긴 곳 보기", en: "See trending & newly added places", zh: "查看热门和新地点", ja: "人気・新スポットを見る" },
    go: { panel: "hot" },
  },
  {
    id: "report", icon: "📣", words: W("제보|실시간|혼잡|줄\\s?서|대기\\s?줄|버스킹|팝업|report|live|crowd|busking|pop-?up|报料|実況|混雑"),
    label: { ko: "실시간 제보", en: "Live reports", zh: "实时报料", ja: "リアルタイム情報" },
    act: { ko: "내 주변 실시간 제보 보기", en: "See live reports near me", zh: "查看附近实时报料", ja: "近くのリアルタイム情報を見る" },
    go: { panel: "report" },
  },
  {
    id: "cafe", icon: "☕", words: W("카페|커피|디저트|베이커리|빵집|cafes?|coffee|desserts?|bakery|咖啡|甜品|カフェ|コーヒー|スイーツ"),
    label: { ko: "카페", en: "Cafés", zh: "咖啡馆", ja: "カフェ" },
    act: { ko: "카페·디저트만 지도에 보기", en: "Show only cafés & desserts on the map", zh: "地图上只看咖啡·甜品", ja: "カフェ・スイーツだけ地図に表示" },
    go: { cat: "cafe" },
  },
  {
    id: "bar", icon: "🍺", words: W("술집|주점|술$|바$|bars?$|pubs?$|nightlife|酒吧|酒馆|喝酒|飲み屋|バー$|お酒"),
    label: { ko: "술집", en: "Bars", zh: "酒吧", ja: "バー" },
    act: { ko: "술집·바만 지도에 보기", en: "Show only bars & pubs on the map", zh: "地图上只看酒吧·酒馆", ja: "居酒屋・バーだけ地図に表示" },
    go: { cat: "bar" },
  },
  {
    id: "food", icon: "🍜", words: W("맛집|먹거리|음식|식당|밥집|food|restaurants?|eat|美食|餐厅|グルメ|レストラン"),
    label: { ko: "맛집", en: "Food", zh: "美食", ja: "グルメ" },
    act: { ko: "먹거리만 지도에 보기", en: "Show only food on the map", zh: "地图上只看美食", ja: "グルメだけ地図に表示" },
    go: { cat: "food" },
  },
  {
    id: "market", icon: "🧺", words: W("시장|먹자골목|음식\\s?거리|markets?|food\\s?streets?|市场|市場"),
    label: { ko: "시장·먹자골목", en: "Markets", zh: "市场", ja: "市場" },
    act: { ko: "시장·음식거리만 지도에 보기", en: "Show markets & food streets", zh: "地图上只看市场·美食街", ja: "市場・グルメ通りだけ表示" },
    go: { cat: "market" },
  },
  {
    id: "souvenir", icon: "🎁", words: W("기념품|굿즈|선물|souvenirs?|gifts?|纪念品|お土産|グッズ"),
    label: { ko: "기념품", en: "Souvenirs", zh: "纪念品", ja: "お土産" },
    act: { ko: "기념품샵만 지도에 보기", en: "Show souvenir shops", zh: "地图上只看纪念品店", ja: "お土産ショップだけ表示" },
    go: { cat: "souvenir" },
  },
  {
    id: "view", icon: "🌆", words: W("야경|전망|뷰(?!티)|노을|night\\s?view|views?|sunset|夜景|展望"),
    label: { ko: "야경·전망", en: "Night views", zh: "夜景", ja: "夜景" },
    act: { ko: "전망·야경 명소만 보기", en: "Show viewpoints & night views", zh: "只看观景·夜景", ja: "展望・夜景だけ表示" },
    go: { cat: "view" },
  },
  {
    id: "must", icon: "⭐", words: W("꼭\\s?가볼|필수|명소|must|best|必去|必見"),
    label: { ko: "꼭 가볼 곳", en: "Must-see", zh: "必去", ja: "必見" },
    act: { ko: "꼭 가볼 곳만 보기", en: "Show must-see spots", zh: "只看必去景点", ja: "必見スポットだけ表示" },
    go: { cat: "must" },
  },
  {
    id: "mart", icon: "🛒", words: W("편의점|마트|슈퍼|convenience|mart|supermarket|便利店|超市|コンビニ|スーパー"),
    label: { ko: "편의점·마트", en: "Convenience stores", zh: "便利店", ja: "コンビニ" },
    act: { ko: "편의점·마트만 지도에 보기", en: "Show convenience stores & marts", zh: "只看便利店·超市", ja: "コンビニ・スーパーだけ表示" },
    go: { cat: "shop", sub: "mart" },
  },
  {
    id: "park", icon: "🌳", words: W("공원|산책|숲|parks?|walk|公园|公園|散歩"),
    label: { ko: "공원·산책", en: "Parks", zh: "公园", ja: "公園" },
    act: { ko: "자연·공원만 보기", en: "Show parks & nature", zh: "只看公园·自然", ja: "公園・自然だけ表示" },
    go: { cat: "nature" },
  },
];

/** 검색어가 바로가기로 시작하면 그 바로가기와 나머지 낱말 */
export function matchCmd(q: string): { cmd: SearchCmd; rest: string } | null {
  for (const cmd of SEARCH_CMDS) {
    const m = q.match(cmd.words);
    if (m && m[0].trim()) return { cmd, rest: q.slice(m[0].length).trim() };
  }
  return null;
}
