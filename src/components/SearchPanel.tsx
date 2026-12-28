"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AREAS } from "@/lib/areas";
import type { CultureEvent } from "@/lib/events";
import type { Locale } from "@/lib/i18n";
import { PLACES } from "@/lib/places";
import { buildIndex, pickName, search, type EatLite, type Entry, type HitKind, type ShopLite, type TourLite } from "@/lib/search";
import { loadTourPlaces } from "./map/areaData";
import { loadLiveVenues, type LiveVenue } from "@/lib/liveVenues";
import { Ico } from "./Ico";
import { kakaoKeyword, kakaoOn, type KPlace } from "@/lib/kakao";
import { CAT_ICON as CICON } from "@/lib/places";
import { matchCmd, SEARCH_CMDS, type SearchAct } from "@/lib/searchCmds";
import { loadBars } from "@/lib/bars";
import { loadCafes } from "@/lib/cafes";
import { cityOf } from "@/lib/cities";
import { catOfKind, hasKind, KIND_TEXT, kindIcon, kindLabels, kindName, kindText, loadFoodKinds, matchKind, type FoodKinds } from "@/lib/foodKind";
import { loadLegacy } from "@/lib/legacy";
import { loadRestaurants } from "@/lib/restaurants";
import { careerSay, careerYears, michBadge, michLine, type MichelinData, type MichelinSpot } from "@/lib/michelin";
import { channelName, channelUrl, creatorName, ytPinId, ytUrl, type Youtubers, type YtSpot } from "@/lib/youtubers";
import s from "./QuestMap.module.css";

const TX = {
  ko: { tips: "이렇게 찾아보세요", michN: "미쉐린 식당", outside: "지도 지역 밖",
    ph: "장소·공연·가게·지역 검색 (초성 ㄱㅂㄱ도 돼요)", none: "검색 결과가 없어요", recent: "최근 검색", must: "꼭 가볼 곳", loading: "전체 지역 정보를 불러오는 중…", clear: "지우기", kakao: "카카오맵에서 더 찾기",
    kinds: { area: "지역", place: "명소", venue: "공연장·미술관", event: "공연·전시·축제", tour: "관광 정보", shop: "가게", eat: "맛집" } as Record<HitKind, string> },
  en: { tips: "Try searching", michN: "MICHELIN restaurants", outside: "outside map areas",
    ph: "Search places, shows, shops, areas", none: "No results", recent: "Recent", must: "Must-see", loading: "Loading all areas…", clear: "Clear", kakao: "More from Kakao Map",
    kinds: { area: "Area", place: "Sight", venue: "Venue", event: "Show · festival", tour: "Tourist info", shop: "Shop", eat: "Food" } as Record<HitKind, string> },
  zh: { tips: "试试这样搜索", michN: "米其林餐厅", outside: "地图范围外",
    ph: "搜索景点·演出·店铺·地区", none: "没有搜索结果", recent: "最近搜索", must: "必去景点", loading: "正在加载全部地区…", clear: "清除", kakao: "来自Kakao地图",
    kinds: { area: "地区", place: "景点", venue: "演出场馆·美术馆", event: "演出·展览·节庆", tour: "旅游信息", shop: "店铺", eat: "美食" } as Record<HitKind, string> },
  ja: { tips: "こんな検索も", michN: "ミシュランの店", outside: "地図エリア外",
    ph: "スポット・公演・お店・エリアを検索", none: "見つかりませんでした", recent: "最近の検索", must: "絶対行きたい", loading: "全エリアを読み込み中…", clear: "消去", kakao: "カカオマップから",
    kinds: { area: "エリア", place: "名所", venue: "劇場・美術館", event: "公演・展示・祭り", tour: "観光情報", shop: "お店", eat: "グルメ" } as Record<HitKind, string> },
};

// 관광공사 장소는 지역마다 파일이 따로 있어서 처음 검색할 때 한 번만 모두 읽음
let tourCache: Promise<Record<string, TourLite[]>> | null = null;
function loadAllTour() {
  tourCache ??= Promise.all(AREAS.map(async (a) => [a.id, (await loadTourPlaces(a)) as TourLite[]] as const)).then((l) => Object.fromEntries(l));
  return tourCache;
}

// 검색창에 희미하게 돌아가며 보여 줄 예시 · 치는 중에 이어 붙여 보여 줄 추천 (Tab·→로 받기)
const EXAMPLES: Record<Locale, { pre: string; list: string[] }> = {
  ko: { pre: "예)", list: ["서면 돼지국밥", "미쉐린 한식", "일식", "미쉐린 성수", "베이커리", "빕 구르망", "구글 맛집", "오늘 공연", "요즘 인기", "실시간 제보", "카페", "시장", "기념품", "야경", "꼭 가볼 곳", "편의점", "ㄱㅂㄱ (초성)"] },
  en: { pre: "e.g.", list: ["naengmyeon", "Michelin Korean", "Italian", "Bib Gourmand", "bakery", "Google top-rated", "today concerts", "trending", "live reports", "cafes", "markets", "souvenirs", "night views", "must-see", "convenience store"] },
  zh: { pre: "例如", list: ["冷面", "米其林 韩食", "日料", "必比登", "甜品", "谷歌高分餐厅", "今天演出", "热门", "实时报料", "咖啡馆", "市场", "纪念品", "夜景", "必去", "便利店"] },
  ja: { pre: "例)", list: ["冷麺", "ミシュラン 韓食", "寿司", "ビブグルマン", "ベーカリー", "Google高評価", "今日の公演", "人気", "リアルタイム情報", "カフェ", "市場", "お土産", "夜景", "必見", "コンビニ"] },
};

const RECENT_KEY = "kqm-recent-search";
function loadRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}
function saveRecent(q: string) {
  try {
    const l = [q, ...loadRecent().filter((x) => x !== q)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(l));
  } catch {
    /* 저장이 막힌 브라우저 */
  }
}

export default function SearchPanel({
  locale,
  area,
  events,
  shops,
  today,
  onPick,
  onPickKakao,
  onClose,
  mich,
  onCommand,
  yts,
  ytT,
  onPickYt,
}: {
  locale: Locale;
  area: string;
  events: CultureEvent[];
  shops: ShopLite[];
  today: string;
  onPick: (e: Entry) => void;
  onPickKakao: (k: KPlace) => void;
  onClose: () => void;
  mich: MichelinData;
  onCommand: (a: SearchAct) => void;
  yts: Youtubers;
  ytT: { title: string; video: string; channel: string; src: string; from: string };
  onPickYt: (v: YtSpot) => void;
}) {
  const T = TX[locale];
  const [q, setQ] = useState("");
  const [tour, setTour] = useState<Record<string, TourLite[]> | null>(null);
  const [live, setLive] = useState<LiveVenue[]>([]);
  const [eats, setEats] = useState<{ list: EatLite[]; kinds: FoodKinds }>({ list: [], kinds: {} });
  const [recent, setRecent] = useState<string[]>(() => (typeof window === "undefined" ? [] : loadRecent()));
  const input = useRef<HTMLInputElement>(null);
  // 빈 칸일 때: 2.5초마다 다음 예시를 희미하게
  const [tip, setTip] = useState(0);
  useEffect(() => {
    if (q) return;
    const id = window.setInterval(() => setTip((n) => n + 1), 2500);
    return () => window.clearInterval(id);
  }, [q]);
  const ex = EXAMPLES[locale];
  const tips = [T.ph, ...ex.list.map((x) => `${ex.pre} ${x}`)];
  // 치는 중: 앞이 같은 추천어(바로가기·예시·최근 검색·꼭 가볼 곳)를 이어서 희미하게
  const ghost = useMemo(() => {
    const qq = q.toLowerCase();
    if (!qq.trim()) return "";
    const pool = [...recent, ...ex.list.filter((x) => !/\(/.test(x)), ...SEARCH_CMDS.map((c) => c.label[locale]), ...PLACES.filter((p) => p.tier === 1).map((p) => p.name[locale]), ...kindLabels(locale)];
    const hit = pool.find((x) => x.toLowerCase().startsWith(qq) && x.length > q.length);
    return hit ? hit.slice(q.length) : "";
  }, [q, recent, ex, locale]);
  useEffect(() => {
    input.current?.focus();
    let stop = false;
    void loadAllTour().then((t) => !stop && setTour(t));
    void loadLiveVenues().then((l) => !stop && setLive(l));
    // 식당·카페·술집: 지도가 핀을 만드는 차례대로 (방문할 가치 → 카페 → 식당 → 술집). 미쉐린·유튜버는 화면이 이미 들고 있음
    void Promise.all([loadLegacy(), loadCafes(), loadRestaurants(), loadBars(), loadFoodKinds()]).then(([lg, cf, rs, br, kinds]) => {
      if (stop) return;
      const at = (m: { lat: number; lon: number }) => AREAS.find((a) => m.lat >= a.bbox[0] && m.lat <= a.bbox[2] && m.lon >= a.bbox[1] && m.lon <= a.bbox[3])?.id ?? "";
      const list: EatLite[] = [
        ...lg.items.map((m) => ({ id: m.id, area: at(m), lat: m.lat, lon: m.lon, n: m.n, cat: m.cat })),
        ...cf.map((c) => ({ id: c.id, area: c.area, lat: c.lat, lon: c.lon, n: c.n, a: c.addr, cat: "cafe" as const })),
        ...rs.map((r) => ({ id: r.id, area: r.area, lat: r.lat, lon: r.lon, n: r.n, a: r.addr, cat: "food" as const })),
        ...br.map((b) => ({ id: b.id, area: b.area, lat: b.lat, lon: b.lon, n: b.n, a: b.addr, cat: "bar" as const })),
      ];
      setEats({ list: list.filter((x) => x.area), kinds });
    });
    return () => {
      stop = true;
    };
  }, []);
  const more = useMemo(() => {
    const at = (m: { lat: number; lon: number }) => AREAS.find((a) => m.lat >= a.bbox[0] && m.lat <= a.bbox[2] && m.lon >= a.bbox[1] && m.lon <= a.bbox[3])?.id ?? "";
    return [
      ...mich.items.map((m): EatLite => ({ id: m.id, area: at(m), lat: m.lat, lon: m.lon, n: m.n, cat: "food" })),
      ...eats.list,
      ...yts.items.map((v): EatLite => ({ id: ytPinId(v), area: at(v), lat: v.lat, lon: v.lon, n: v.n, a: v.addr, cat: v.cat })),
    ].filter((x) => x.area);
  }, [mich, yts, eats]);
  const index = useMemo(() => buildIndex(tour ?? {}, events, shops, today, live, more, eats.kinds), [tour, events, shops, today, live, more, eats]);
  const hits = useMemo(() => search(index, q, area), [index, q, area]);
  const must = useMemo(() => PLACES.filter((p) => p.tier === 1).slice(0, 14), []);
  // 카카오 실시간 검색 (입력이 멈추면 한 번, 서울 전체 범위). 결과는 화면에만
  const [kres, setKres] = useState<{ q: string; list: KPlace[] }>({ q: "", list: [] });
  useEffect(() => {
    const qq = q.trim();
    if (!kakaoOn() || qq.length < 2) return;
    let stop = false;
    const id = window.setTimeout(() => {
      void kakaoKeyword(qq, [37.46, 126.86, 37.61, 127.15]).then((list) => !stop && setKres({ q: qq, list }));
    }, 450);
    return () => {
      stop = true;
      window.clearTimeout(id);
    };
  }, [q]);
  const kshow = useMemo(() => {
    if (kres.q !== q.trim()) return [];
    const have = new Set(hits.map((h) => (h.names.ko ?? "").replace(/\s/g, "")));
    return kres.list.filter((k) => !have.has(k.name.replace(/\s/g, ""))).slice(0, 10);
  }, [kres, q, hits]);

  // 📺 유튜버 맛집: 가게 이름이나 유튜버 이름으로 찾고, 출처(유튜버·영상)와 채널 링크를 같이 보여 줌
  const ytNorm = (x: string) => x.toLowerCase().replace(/[\s·・]/g, "");
  const ytShort = (c: string) => (yts.creators[c]?.name.ko ?? c).split(" · ")[0];
  const ytRank = (a: YtSpot, b: YtSpot) => (b.area === area ? 1 : 0) - (a.area === area ? 1 : 0) || b.v.length - a.v.length;
  const ytHere = useMemo(() => yts.items.filter((v) => v.area === area).sort(ytRank).slice(0, 6), [yts, area]); // eslint-disable-line react-hooks/exhaustive-deps
  const ytHits = useMemo(() => {
    const qq = ytNorm(q.trim()).replace(/(유튜버|유튜브|youtubers?|youtube)?맛집$/, "").replace(/^(유튜버|유튜브)/, "");
    if (!q.trim()) return { list: [] as YtSpot[], who: [] as string[], first: false };
    // 유튜버 이름이 들어간 검색 ("성시경", "쯔양 맛집") → 그 유튜버의 가게
    const who = Object.keys(yts.creators).filter((c) => {
      const names = Object.values(yts.creators[c].name).flatMap((n) => n.split(" · ")).map(ytNorm);
      return qq.length >= 2 && names.some((n) => n.includes(qq) || ytNorm(q).includes(n));
    });
    const byName = qq.length >= 1 ? yts.items.filter((v) => ytNorm(v.n.ko).includes(qq) || (!!v.n.en && ytNorm(v.n.en).includes(qq))) : [];
    const byWho = yts.items.filter((v) => v.v.some((x) => who.includes(x.c)));
    const ytCmd = matchCmd(q)?.cmd.id === "yt";
    const all = ytCmd && !who.length && !byName.length ? yts.items : [...byName, ...byWho];
    // 유튜버를 찾을 때는 맨 위에, 가게 이름으로 찾을 때는 일반 결과 다음에 몇 곳만
    const first = ytCmd || who.length > 0;
    return { list: [...new Set(all)].sort(ytRank).slice(0, first ? 40 : 8), who, first };
  }, [q, yts, area]); // eslint-disable-line react-hooks/exhaustive-deps
  const goYt = (v: YtSpot) => {
    saveRecent(q.trim() || v.n.ko);
    onPickYt(v);
  };
  const ytRow = (v: YtSpot) => {
    // 찾은 유튜버의 영상을 먼저 (같은 가게를 여러 유튜버가 다녀갔을 때)
    const x = v.v.find((y) => ytHits.who.includes(y.c)) ?? v.v[0];
    const aName = pickName(AREAS.find((a) => a.id === v.area)?.name, locale);
    return (
      <li key={v.id} className={s.searchYt}>
        <button onClick={() => goYt(v)}>
          <span className={s.searchIcon}>
            <Ico i={v.cat === "cafe" ? "☕" : "🍽️"} />
          </span>
          <span className={s.searchText}>
            <b>{locale === "ko" ? v.n.ko : v.n.en || v.n.ko}</b>
            <small>
              {ytT.from} {yts.creators[x.c]?.icon} {creatorName(yts, x.c, locale)} · {x.t}
              {v.v.length > 1 && ` +${v.v.length - 1}`}
            </small>
            {aName && <small>{aName}</small>}
          </span>
        </button>
        <span className={s.searchYtLinks}>
          <a className={s.ytVid} href={ytUrl(x.id)} target="_blank" rel="noopener noreferrer" title={x.t}>
            ▶ {ytT.video}
          </a>
          <a className={s.ytCh} href={channelUrl(yts, x.c)} target="_blank" rel="noopener noreferrer" title={`${ytT.channel}: ${channelName(yts, x.c, locale)}`}>
            📺 {channelName(yts, x.c, locale)}
          </a>
        </span>
      </li>
    );
  };

  const ytSection = ytHits.list.length > 0 && (
    <>
      <h5>
        📺 {ytT.title} · {ytHits.list.length}
      </h5>
      <ul className={s.searchList}>{ytHits.list.map(ytRow)}</ul>
      <small className={s.src}>{ytT.src}</small>
    </>
  );

  // 바로가기 ("미쉐린 한식", "구글", "오늘 공연" …)
  const cm = useMemo(() => matchCmd(q), [q]);
  const isMich = cm?.cmd.id === "mich" || cm?.cmd.id === "bib";
  const michList = useMemo(() => {
    if (!isMich || !cm) return [];
    const rest = cm.rest.toLowerCase().replace(/\s/g, "");
    const areaOf = (m: MichelinSpot) => AREAS.find((a) => m.lat >= a.bbox[0] && m.lat <= a.bbox[2] && m.lon >= a.bbox[1] && m.lon <= a.bbox[3]);
    return mich.items
      .filter((m) => cm.cmd.id !== "bib" || m.g === 0)
      .map((m) => ({ m, a: areaOf(m) }))
      .filter(({ m, a }) => {
        if (!rest) return true;
        const hay = [m.n.ko, m.n.en, ...m.cu, ...(a ? Object.values(a.name) : [])].join(" ").toLowerCase().replace(/\s/g, "");
        return hay.includes(rest);
      })
      .sort((x, y) => y.m.g - x.m.g || (y.a?.id === area ? 1 : 0) - (x.a?.id === area ? 1 : 0));
  }, [isMich, cm, mich, area]);
  const goMich = (m: MichelinSpot, a: (typeof AREAS)[number] | undefined) => {
    saveRecent(q.trim());
    onPick({ key: m.id, kind: "place", id: m.id, area: a?.id ?? "", lat: m.lat, lon: m.lon, names: { ko: m.n.ko, en: m.n.en }, icon: "🎖️", boost: 0, norm: "", cho: "" });
  };
  // 요리 이름으로 찾기 ("돼지국밥", "서면 돼지국밥", "일식"): 그 요리를 하는 곳을 지금 지역부터, 단추는 지도 칩으로
  const kq = useMemo(() => matchKind(q), [q]);
  const byKind = useMemo(() => {
    if (!kq) return null;
    const city = kq.city ?? cityOf(AREAS.find((a) => a.id === area));
    const all = index.filter((e) => hasKind(e.fk, kq.id));
    const inCity = (e: Entry) => cityOf(AREAS.find((a) => a.id === e.area)) === city;
    const n = new Map<string, number>();
    for (const e of all) n.set(e.area, (n.get(e.area) ?? 0) + 1);
    // 지도로 갈 지역: 말한 지역 → 지금 지역 → 그 도시에서 가까우면서 여러 곳 있는 지역(도시만 말했으면 가장 많은 지역)
    const mid = (id: string | undefined) => {
      const b = AREAS.find((a) => a.id === id)?.bbox;
      return b && { lat: (b[0] + b[2]) / 2, lon: (b[1] + b[3]) / 2 };
    };
    const km = (a: { lat: number; lon: number }, b?: { lat: number; lon: number }) => (b ? Math.hypot((a.lon - b.lon) * 88.3, (a.lat - b.lat) * 110.5) : 0);
    const here = !kq.city || cityOf(AREAS.find((a) => a.id === area)) === kq.city ? area : undefined;
    const from = mid(kq.area ?? here);
    const others = [...n].filter(([a]) => cityOf(AREAS.find((x) => x.id === a)) === city).sort((a, b) => (from ? Number(b[1] > 2) - Number(a[1] > 2) || km(mid(a[0])!, from) - km(mid(b[0])!, from) : b[1] - a[1]));
    const to = [kq.area, here].find((a) => a && n.has(a)) ?? others[0]?.[0];
    const at = mid(to);
    const main = (e: Entry) => (hasKind(e.fk?.slice(0, 1), kq.id) ? 0 : 1); // 주요리인 곳 먼저
    const seen = new Set<string>(); // 겹친 지역 둘에 다 든 곳은 한 번만
    const list = all
      .filter((e) => (kq.area || kq.city ? inCity(e) : true))
      .sort((a, b) => Number(b.area === to) - Number(a.area === to) || (a.area === to ? main(a) - main(b) || b.boost - a.boost : km(a, at) - km(b, at)))
      .filter((e) => !seen.has(e.id) && seen.add(e.id));
    return { list, to, n: to ? n.get(to)! : 0, city };
  }, [kq, index, area]);
  const runKind = () => {
    if (!kq || !byKind?.to) return;
    saveRecent(q.trim());
    onCommand({ cat: catOfKind(kq.id), kind: kq.id, area: byKind.to });
  };
  const runCmd = () => {
    if (!cm) return;
    saveRecent(q.trim());
    onCommand(cm.cmd.go);
  };

  const kindKeys = new Set(byKind?.list.slice(0, 60).map((e) => e.key));
  const rest = hits.filter((h) => !kindKeys.has(h.key)); // 위의 요리 목록에 나온 곳은 아래에서 뺌
  const go = (e: Entry) => {
    saveRecent(q.trim() || pickName(e.names, locale));
    onPick(e);
  };

  const hitRow = (h: Entry) => (
    <li key={h.key}>
      <button onClick={() => go(h)}>
        <span className={s.searchIcon}>
          <Ico i={h.icon} />
        </span>
        <span className={s.searchText}>
          <b>{pickName(h.names, locale)}</b>
          <small>
            {h.fk ? kindText(h.fk, locale) : T.kinds[h.kind]}
            {h.kind !== "area" && h.area && ` · ${pickName(AREAS.find((a) => a.id === h.area)?.name, locale)}`}
            {!h.area && h.sub && ` · ${pickName(h.sub, locale)}`}
            {h.sub && h.kind !== "place" && h.kind !== "venue" && h.kind !== "shop" && pickName(h.sub, locale) && ` · ${pickName(h.sub, locale)}`}
          </small>
        </span>
        <span aria-hidden>›</span>
      </button>
    </li>
  );

  return (
    <section className={`${s.hud} ${s.searchPanel}`} role="dialog" aria-label={T.ph}>
      <div className={s.searchRow}>
        <span aria-hidden>🔍</span>
        <span className={s.searchInputWrap}>
        {ghost && (
          <span className={s.searchGhost} aria-hidden>
            <span>{q}</span>
            {ghost}
          </span>
        )}
        <input
          ref={input}
          value={q}
          placeholder={tips[tip % tips.length]}
          aria-label={T.ph}
          enterKeyHint="search"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            // 희미한 추천 받기: Tab, 또는 글 끝에서 →
            if (ghost && (e.key === "Tab" || (e.key === "ArrowRight" && e.currentTarget.selectionStart === q.length))) {
              e.preventDefault();
              setQ(q + ghost);
              return;
            }
            if (e.key === "Enter") {
              if (byKind?.to) runKind();
              else if (cm && (!cm.rest || !isMich)) runCmd();
              else if (isMich && michList[0]) goMich(michList[0].m, michList[0].a);
              else if (hits[0]) go(hits[0]);
            }
            if (e.key === "Escape") onClose();
          }}
        />
        </span>
        {q && (
          <button className={s.searchClear} onClick={() => setQ("")} aria-label={T.clear}>
            ⌫
          </button>
        )}
        <button className={s.searchClose} onClick={onClose} aria-label="close">
          ✕
        </button>
      </div>
      <div className={s.searchBody}>
        {!q.trim() ? (
          <>
            {recent.length > 0 && (
              <>
                <h5>
                  🕘 {T.recent}{" "}
                  <button
                    className={s.searchMini}
                    onClick={() => {
                      try {
                        localStorage.removeItem(RECENT_KEY);
                      } catch {
                        /* 무시 */
                      }
                      setRecent([]);
                    }}
                  >
                    {T.clear}
                  </button>
                </h5>
                <div className={s.cmKinds}>
                  {recent.map((r) => (
                    <button key={r} onClick={() => setQ(r)}>
                      {r}
                    </button>
                  ))}
                </div>
              </>
            )}
            <h5>💡 {T.tips}</h5>
            <div className={s.cmKinds}>
              {SEARCH_CMDS.filter((c) => c.id !== "food" && c.id !== "park").map((c) => (
                <button key={c.id} onClick={() => setQ(c.label[locale])}>
                  {c.icon} {c.label[locale]}
                </button>
              ))}
            </div>
            <h5>⭐ {T.must}</h5>
            <div className={s.cmKinds}>
              {must.map((p) => (
                <button key={p.id} onClick={() => setQ(p.name[locale])}>
                  {p.name[locale]}
                </button>
              ))}
            </div>
            {Object.keys(yts.creators).length > 0 && (
              <>
                <h5>📺 {ytT.title}</h5>
                <div className={s.cmKinds}>
                  {Object.keys(yts.creators).map((c) => (
                    <button key={c} onClick={() => setQ(locale === "ko" ? ytShort(c) : creatorName(yts, c, locale).split(" · ")[0])}>
                      {yts.creators[c].icon} {creatorName(yts, c, locale).split(" · ")[0]}
                    </button>
                  ))}
                </div>
                {ytHere.length > 0 && <ul className={s.searchList}>{ytHere.map(ytRow)}</ul>}
                <small className={s.src}>{ytT.src}</small>
              </>
            )}
          </>
        ) : (
          <>
            {kq && byKind?.to && (
              <button className={s.searchCmd} onClick={runKind}>
                <span aria-hidden>{kindIcon(kq.id)}</span> {KIND_TEXT[locale].go(pickName(AREAS.find((a) => a.id === byKind.to)?.name, locale), kindName(kq.id, locale), byKind.n)} <span aria-hidden>›</span>
              </button>
            )}
            {cm && !byKind?.to && (
              <button className={s.searchCmd} onClick={runCmd}>
                <span aria-hidden>{cm.cmd.icon}</span> {cm.cmd.act[locale]} <span aria-hidden>›</span>
              </button>
            )}
            {isMich && (
              <>
                <h5>
                  🎖️ {T.michN} · {michList.length}
                </h5>
                <ul className={s.searchList}>
                  {michList.slice(0, 60).map(({ m, a }) => (
                    <li key={m.id}>
                      <button onClick={() => goMich(m, a)}>
                        <span className={s.searchIcon}>
                          <span className={`${s.pinMich} ${m.g ? "" : s.pinBib}`}>{michBadge(m.g)}</span>
                        </span>
                        <span className={s.searchText}>
                          <b>{locale === "ko" ? m.n.ko : m.n.en}</b>
                          <small>
                            {michLine(m, mich.edition, locale)} · {a ? pickName(a.name, locale) : T.outside}
                            {m.h && <span className={s.michSay}>{careerSay(careerYears(m.h, mich.years[m.city ?? "seoul"]), locale)}</span>}
                          </small>
                        </span>
                        <span aria-hidden>›</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {!isMich && (
            <>
            {!tour && <p className={s.meta}>⏳ {T.loading}</p>}
            {kq && byKind && byKind.list.length > 0 && (
              <>
                <h5>
                  {kindIcon(kq.id)} {kindName(kq.id, locale)} · {byKind.list.length}
                </h5>
                <ul className={s.searchList}>{byKind.list.slice(0, 60).map(hitRow)}</ul>
              </>
            )}
            {tour && !byKind?.list.length && hits.length === 0 && kshow.length === 0 && ytHits.list.length === 0 && <p className={s.meta}>{T.none}</p>}
{ytHits.first && ytSection}
            <ul className={s.searchList}>
              {rest.map(hitRow)}
            </ul>
            {!ytHits.first && ytSection}
            {kshow.length > 0 && (
              <>
                <h5>🗺️ {T.kakao}</h5>
                <ul className={s.searchList}>
                  {kshow.map((k) => (
                    <li key={k.id}>
                      <button onClick={() => (saveRecent(q.trim()), onPickKakao(k))}>
                        <span className={s.searchIcon}>
                          <Ico i={CICON[k.cat]} />
                        </span>
                        <span className={s.searchText}>
                          <b>{k.name}</b>
                          <small>
                            {k.kcat} · {k.addr}
                          </small>
                        </span>
                        <span aria-hidden>›</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
