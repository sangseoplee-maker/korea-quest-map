"use client";
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { AREAS } from "@/lib/areas";
import { CAT_ICON } from "@/lib/places";
import { POST_ICON, type Post } from "@/lib/community";
import { hotPlaces, hotPosts, onHotChange, type HotKind, type HotPlace, type Period } from "@/lib/trending";
import { Ico } from "./Ico";
import { loadTourPlaces, newSince } from "./map/areaData";
import s from "./QuestMap.module.css";

type Tab = HotKind | "post" | "new";
const TX: Record<Locale, Record<string, string>> = {
  ko: { newT: "새로 생긴 곳", emptyNew: "최근 2주 사이 새로 추가된 곳이 없어요. 관광 정보는 매일 새로 받아요.", newHint: "관광공사 정보를 매일 받아 새로 생긴 곳을 보여 줘요", title: "지금 인기", live: "실시간", sight: "관광지", food: "식당", post: "게시글", here: "이 지역", all: "서울 전체", now: "오늘", week: "이번 주", ever: "전체", empty: "아직 좋아요가 없어요. 장소 카드의 ♡ 좋아요로 첫 표를 던져 보세요!", emptyPost: "아직 좋아요 받은 글이 없어요", updated: "방금 갱신", likes: "좋아요", cm: "댓글", hint: "회원들이 누른 좋아요 순 · 바뀌면 바로 반영돼요" },
  en: { newT: "New", emptyNew: "Nothing new in the last two weeks. Places are refreshed every day.", newHint: "Places newly added from the daily Korea Tourism update", title: "Trending now", live: "Live", sight: "Sights", food: "Food", post: "Posts", here: "This area", all: "All Seoul", now: "Today", week: "This week", ever: "All time", empty: "No likes yet. Tap ♡ Like on a place card to cast the first vote!", emptyPost: "No liked posts yet", updated: "Just updated", likes: "likes", cm: "comments", hint: "Ranked by members' likes · updates live" },
  zh: { newT: "新地点", emptyNew: "最近两周没有新增地点。旅游信息每天更新。", newHint: "每天从韩国观光公社更新，显示新增地点", title: "实时人气", live: "实时", sight: "景点", food: "餐厅", post: "帖子", here: "本地区", all: "首尔全部", now: "今天", week: "本周", ever: "全部", empty: "还没有点赞。在地点卡片上点♡投下第一票吧！", emptyPost: "还没有被点赞的帖子", updated: "刚刚更新", likes: "赞", cm: "评论", hint: "按会员点赞排序 · 实时更新" },
  ja: { newT: "新着", emptyNew: "直近2週間で新しく追加された場所はありません。観光情報は毎日更新しています。", newHint: "韓国観光公社の情報を毎日取得し、新しい場所を表示", title: "いま人気", live: "リアルタイム", sight: "観光地", food: "グルメ", post: "投稿", here: "このエリア", all: "ソウル全体", now: "今日", week: "今週", ever: "全期間", empty: "まだ「いいね」がありません。スポットカードの♡で最初の一票を！", emptyPost: "いいねされた投稿はまだありません", updated: "更新しました", likes: "いいね", cm: "コメント", hint: "会員の「いいね」順・リアルタイム更新" },
};
const MEDAL = ["🥇", "🥈", "🥉"];
const pick = (n: Partial<Record<Locale, string>>, l: Locale) => n[l] || n.en || n.ko || n.zh || n.ja || "";

export default function HotPanel({
  locale,
  area,
  signedIn,
  onPlace,
  onPost,
  onClose,
}: {
  locale: Locale;
  area: string;
  signedIn: boolean;
  onPlace: (p: HotPlace) => void;
  onPost: (p: Post) => void;
  onClose: () => void;
}) {
  const T = TX[locale];
  const [tab, setTab] = useState<Tab>("sight");
  const [scope, setScope] = useState<"here" | "all">("here");
  const [period, setPeriod] = useState<Period>("now");
  const [places, setPlaces] = useState<HotPlace[] | null>(null);
  const [news, setNews] = useState<(HotPlace & { since: string })[] | null>(null);
  const [posts, setPosts] = useState<(Post & { hot: number })[] | null>(null);
  const [fresh, setFresh] = useState(false);
  const areaName = (id: string) => pick(AREAS.find((a) => a.id === id)?.name ?? {}, locale);

  const load = useCallback(
    async (live = false) => {
      const a = scope === "here" ? area : null;
      if (tab === "post") setPosts(await hotPosts({ area: a, period, signedIn }));
      else if (tab === "new") {
        // 매일 받는 관광공사 정보에서 최근 새로 들어온 곳 (최신순)
        const areas = AREAS.filter((x) => !a || x.id === a);
        const lists = await Promise.all(areas.map((x) => loadTourPlaces(x).then((l) => l.map((t) => ({ t, area: x.id })))));
        setNews(
          lists
            .flat()
            .map(({ t, area: ar }) => ({ t, ar, d: newSince(t) }))
            .filter((x): x is { t: (typeof x)["t"]; ar: string; d: string } => !!x.d)
            .sort((x, y) => y.d.localeCompare(x.d))
            .slice(0, 50)
            .map(({ t, ar, d }) => ({ place_id: t.id, area: ar, cat: t.c, name: t.n, lat: t.lat, lon: t.lon, likes: 0, total: 0, since: d })),
        );
      } else setPlaces(await hotPlaces({ area: a, kind: tab, period }));
      if (live) {
        setFresh(true);
        window.setTimeout(() => setFresh(false), 4000);
      }
    },
    [tab, scope, period, area, signedIn],
  );
  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- 조건이 바뀌면 목록 비우고 다시 */
    if (tab === "post") setPosts(null); else if (tab === "new") setNews(null); else setPlaces(null);
    void load();
    const id = window.setInterval(() => void load(), 60000); // 실시간 연결이 끊겨도 1분마다
    return () => window.clearInterval(id);
  }, [load, tab]);
  useEffect(() => {
    let off: (() => void) | undefined;
    let stop = false;
    void onHotChange(() => void load(true)).then((f) => (stop ? f() : (off = f)));
    return () => {
      stop = true;
      off?.();
    };
  }, [load]);

  return (
    <section className={`${s.hud} ${s.community} ${s.hotPanel}`}>
      <header>
        <h4>
          🔥 {T.title} <span className={`${s.liveDot} ${fresh ? s.liveFresh : ""}`}>● {fresh ? T.updated : T.live}</span>
        </h4>
        <button onClick={onClose} aria-label="close">
          ✕
        </button>
      </header>
      <div className={s.cmTabs}>
        {(["sight", "food", "post", "new"] as Tab[]).map((k) => (
          <button key={k} className={tab === k ? s.on : ""} onClick={() => setTab(k)}>
            {k === "sight" ? "🏯" : k === "food" ? "🍜" : k === "post" ? "📝" : "🆕"} {k === "new" ? T.newT : T[k]}
          </button>
        ))}
      </div>
      <div className={s.hotFilters}>
        {(["here", "all"] as const).map((k) => (
          <button key={k} className={scope === k ? s.on : ""} onClick={() => setScope(k)}>
            {k === "here" ? `📍 ${T.here}` : `🌏 ${T.all}`}
          </button>
        ))}
        <span />
        {tab !== "new" && (["now", "week", "all"] as Period[]).map((k) => (
          <button key={k} className={period === k ? s.on : ""} onClick={() => setPeriod(k)}>
            {k === "now" ? T.now : k === "week" ? T.week : T.ever}
          </button>
        ))}
      </div>
      <small className={s.meta}>{tab === "new" ? T.newHint : T.hint}</small>
      <ol className={s.hotList}>
        {tab === "new" &&
          (news === null ? (
            <li className={s.meta}>…</li>
          ) : news.length === 0 ? (
            <li className={s.hotEmpty}>{T.emptyNew}</li>
          ) : (
            news.map((p) => (
              <li key={p.place_id}>
                <button onClick={() => onPlace(p)}>
                  <b className={s.hotRank}>🆕</b>
                  <span className={s.hotName}>
                    <Ico i={CAT_ICON[p.cat] ?? "📍"} /> {pick(p.name, locale)}
                    {scope === "all" && <small> · {areaName(p.area)}</small>}
                  </span>
                  <span className={s.hotDate}>{p.since.slice(5).replace("-", "/")}</span>
                </button>
              </li>
            ))
          ))}
        {(tab === "sight" || tab === "food") &&
          (places === null ? (
            <li className={s.meta}>…</li>
          ) : places.length === 0 ? (
            <li className={s.hotEmpty}>{T.empty}</li>
          ) : (
            places.map((p, i) => (
              <li key={p.place_id}>
                <button onClick={() => onPlace(p)}>
                  <b className={s.hotRank}>{MEDAL[i] ?? i + 1}</b>
                  <span className={s.hotName}>
                    <Ico i={CAT_ICON[p.cat] ?? "📍"} /> {pick(p.name, locale)}
                    {scope === "all" && <small> · {areaName(p.area)}</small>}
                  </span>
                  <span className={s.hotLikes}>♥ {p.likes.toLocaleString()}</span>
                </button>
              </li>
            ))
          ))}
        {tab === "post" &&
          (posts === null ? (
            <li className={s.meta}>…</li>
          ) : posts.length === 0 ? (
            <li className={s.hotEmpty}>{T.emptyPost}</li>
          ) : (
            posts.map((p, i) => (
              <li key={p.id}>
                <button onClick={() => onPost(p)}>
                  <b className={s.hotRank}>{MEDAL[i] ?? i + 1}</b>
                  <span className={s.hotName}>
                    {POST_ICON[p.kind]} {p.title}
                    <small>
                      {" "}
                      · {p.author_flag} {p.author_name}
                      {scope === "all" && ` · ${areaName(p.area)}`} · 💬 {p.comments}
                    </small>
                  </span>
                  <span className={s.hotLikes}>♥ {p.hot.toLocaleString()}</span>
                </button>
              </li>
            ))
          ))}
      </ol>
    </section>
  );
}
