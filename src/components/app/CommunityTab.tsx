"use client";
// 커뮤니티 탭: 색 색인으로 나눈 게시판 일곱 개 + 모아 보기. 색인은 늘 같은 자리에 서 있고, 손가락으로 훑으면 게시판이 따라 넘어감.
// 줄 모양은 board/Rows, 글 자세히는 board/PostBody, 글쓰기는 board/WriteSheet, 넘겨 보는 이야기는 board/Deck
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BOARDS, SUBS, TONE, boardOf, isFood, type BoardAt, type BoardKey } from "@/lib/boards";
import type { AnyCourse } from "@/lib/courses";
import { fetchPost, useFeed, useServerPosts, type FeedQ } from "@/lib/boardFeed";
import { ESSENTIALS, ESSENTIALS_CHECKED } from "@/lib/essentials";
import { useLook } from "@/lib/look";
import { photoOf } from "@/lib/photos";
import type { ProtoPost } from "@/lib/protoData";
import { proto, useProto } from "@/lib/protoStore";
import type { CommunityOpen } from "../CommunityPanel";
import { areaOptsL, placeNameL } from "./appText";
import { Deck, longWord, type DeckReq } from "./board/Deck";
import { planDeck, THEMES, themeDeck } from "./board/decks";
import { useActs, useNow } from "./board/live";
import { headOf, PostBody } from "./board/PostBody";
import { NowRow, NowSample, Row, useWhere } from "./board/Rows";
import { useBt } from "./board/text";
import WriteSheet, { type WriteReq } from "./board/WriteSheet";
import { useDetail } from "./Detail";
import { postIndex, postsAbout, type PlaceRef } from "./links";
import { modelOf } from "./look/models";
import { useSkin } from "./look/skin";
import { calm, OUT, play } from "./motion";
import { Photo } from "./Photo";
import { PhotoCredits } from "./ShotNote";
import { isSample, postPhoto, usePosts } from "./posts";
import type { Focus } from "./shared";
import { useUi } from "./uiText";
import u from "./ui.module.css";
import b from "./board/Board.module.css";

export type { WriteReq } from "./board/WriteSheet";
/** 지도의 창 열기 (제보하기·지도 게시판) */
export type MapPanel = "report" | { community: CommunityOpen; area?: string };
type Plans = Parameters<typeof planDeck>[1];
let LIB: Plans | null = null;

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
const FIND = "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L21 21", PEN = "M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4", DOWN = "M6 9l6 6 6-6", BACK = "M15 5l-7 7 7 7";

export default function CommunityTab({
  on,
  ask,
  mapArea,
  goMap,
  goRoute,
  openPanel,
  toast,
  write,
  setWrite,
  about,
  setAbout,
  openInfo,
}: {
  /** 이 탭을 보는 중 */
  on: boolean;
  /** 다른 탭에서 이 게시판을 열어 달라고 함 */
  ask: { k: BoardKey } | null;
  /** 지도가 보고 있는 지역 (지금 현지·하루 코스의 기본 지역) */
  mapArea: string;
  goMap: (f: Focus) => void;
  goRoute: (c: AnyCourse) => void;
  openPanel: (p: MapPanel) => void;
  toast: (s: string) => void;
  write: WriteReq | null;
  setWrite: (w: WriteReq | null) => void;
  /** 지도 장소 카드에서 '이곳 이야기' → 이 장소 글만 */
  about: PlaceRef | null;
  setAbout: (r: PlaceRef | null) => void;
  /** 글 → 관광정보 탭(그 장소 주변) */
  openInfo?: (r: PlaceRef) => void;
}) {
  const { l, t, v } = useUi(), T = useBt(), look = useLook(), skin = useSkin(), where = useWhere();
  // own = 이 기기에만 있는 글 + 예시 글, 나머지는 서버에서 (lib/boardFeed.ts)
  const st = useProto(), served = useServerPosts(), own = usePosts(st, l), posts = usePosts(st, l, served), detail = useDetail();
  const [at, setAt] = useState<BoardAt>(ask?.k ?? "all"), [sub, setSub] = useState(""), [sort, setSort] = useState<"new" | "hot">("new");
  const [area, setArea] = useState("all"), [find, setFind] = useState<string | null>(null), [deck, setDeck] = useState<DeckReq | null>(null);
  const [lib, setLib] = useState(LIB);
  const [asked, setAsked] = useState(ask);
  if (ask !== asked) {
    setAsked(ask);
    if (ask) {
      setAt(ask.k);
      setSub("");
      setFind(null);
    }
  }
  const fab = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null), findIn = useRef<HTMLInputElement>(null);
  const here = area === "all" ? mapArea : area;
  const now = useNow(here, on && (at === "now" || at === "all"));
  // 찾는 낱말은 손을 멈춘 뒤에 서버에 물음
  const [word, setWord] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => setWord((find ?? "").trim()), 350);
    return () => window.clearTimeout(id);
  }, [find]);
  const inArea = area === "all" ? {} : { area };
  const want: FeedQ | null = about
    ? { ...(about.id && !about.ext ? { place: about.id } : {}), name: about.name }
    : find !== null
      ? word ? { q: word } : null
      : at === "meet" || at === "now" ? null : at === "all" ? inArea : { board: at, ...inArea, ...(sub ? { sub } : {}), ...(sort === "hot" ? { hot: true } : {}) };
  const feed = useFeed(on, want);
  useActs(on && (at === "all" || at === "meet"));

  useEffect(() => {
    void Promise.all([import("@/lib/dayPlans"), import("@/lib/planClock")])
      .then(([a, c]) => setLib((LIB ??= { ...a, planClock: c.planClock })))
      .catch(() => {});
  }, []);

  /** 게시판마다의 글: 진짜 글이 먼저, 예시는 뒤에. 진짜 글이 다섯 개를 넘으면 예시는 뺌 */
  const byBoard = useMemo(() => {
    const m = new Map<BoardKey, ProtoPost[]>(BOARDS.map((k) => [k, []]));
    for (const p of [...feed.list, ...served.filter((x) => x.srv?.act), ...own]) if (area === "all" || p.area === area) m.get(boardOf(p))!.push(p);
    for (const [k, L] of m) {
      const real = L.filter((p) => !isSample(p.id));
      if (k !== "now" && real.length >= 5) m.set(k, real);
    }
    return m;
  }, [feed.list, served, own, area]);
  const order = (k: BoardKey, how: "new" | "hot") => (a: ProtoPost, z: ProtoPost) =>
    Number(isSample(a.id)) - Number(isSample(z.id)) || (how === "hot" ? z.likes - a.likes : k === "meet" ? Date.parse(a.when ?? a.at) - Date.parse(z.when ?? z.at) : Date.parse(z.at) - Date.parse(a.at));
  const list = at === "all" ? [] : byBoard.get(at)!.filter((p) => !sub || p.sub === sub).sort(order(at, sort));

  const aboutIds = useMemo(() => (about ? postsAbout(postIndex(posts), about) : null), [about, posts]);
  const aboutName = about ? placeNameL(about.name, l, about.area, about.id) : "";
  const q = (find ?? "").trim().toLowerCase();
  const found = new Set(find !== null && word ? feed.list.map((p) => p.id) : []);
  const hits = aboutIds ? posts.filter((p) => aboutIds.has(p.id)) : q ? posts.filter((p) => boardOf(p) !== "now" && [p.title, p.body, p.ate, p.meetAt, p.sub && T.sub[p.sub], where(p), ...p.comments.map((c) => c.body), ...(p.days ?? []).flat().map((d) => d.note)].join(" ").toLowerCase().includes(q) || (word.toLowerCase() === q && found.has(p.id))) : [];
  const facts = q && !about ? (ESSENTIALS[l] ?? ESSENTIALS.ko).flatMap((x) => x.items.filter((i) => `${x.title} ${i.b} ${i.t}`.toLowerCase().includes(q))) : [];

  // 게시판을 바꾸면 내용이 색인 쪽에서 짧게 밀려 들어옴
  const mode = about ? "about" : find !== null ? "find" : at, was = useRef(mode);
  useLayoutEffect(() => {
    if (was.current === mode) return;
    was.current = mode;
    const el = box.current!;
    el.scrollTop = 0;
    play(el.firstElementChild!, [{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: OUT });
    if (mode === "find") findIn.current?.focus({ preventScroll: true });
  }, [mode]);
  const go = (k: BoardAt) => {
    if (about) setAbout(null);
    setFind(null);
    if (k === at) return box.current?.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
    setAt(k);
    setSub("");
    setSort("new");
  };
  // 색인을 손가락으로 훑기
  const slide = useRef<{ id: number; k: string } | null>(null);
  const over = (e: React.PointerEvent) => {
    const d = slide.current;
    if (d?.id !== e.pointerId) return;
    const k = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-ix]")?.dataset.ix;
    if (!k || k === d.k) return;
    d.k = k;
    go(k as BoardAt);
  };

  const onMap = (p: ProtoPost) => openPanel({ area: p.area, community: { tab: "act", act: p.srv?.act } });
  const open = (p: ProtoPost, el: HTMLElement) => {
    const img = postPhoto(p), k = boardOf(p), sk = skin(modelOf(p.placeId) ? p.placeId! : p.area, where(p));
    detail.open({
      ...sk,
      ...(look === "mix" ? { style: { "--c": TONE[k], "--t": "#000" } as CSSProperties } : {}),
      src: el.querySelector<HTMLElement>("[data-pic]"),
      label: p.title,
      img,
      low: !img,
      tone: k === "ask" ? "ask" : k === "meet" ? "meet" : "plain",
      body: <PostBody id={p.id} photo={!!img} goMap={goMap} goRoute={goRoute} toast={toast} openInfo={openInfo} setAbout={about ? undefined : setAbout} onMap={onMap} flip={setDeck} />,
    });
  };
  const onMapBoard = (k: "meet" | "now") => openPanel(k === "now" ? "report" : { area: here, community: { tab: "act" } });
  const startWrite = () => (at === "meet" || at === "now" ? onMapBoard(at) : setWrite({ board: about ? (about.food || isFood(about.id) ? "food" : "spot") : at, place: about }));
  // 스크랩한 글 다시 열기: 아직 안 읽어 온 글이면 서버에서 하나만
  const openKept = async (id: string, el: HTMLElement) => {
    const has = posts.find((p) => p.id === id);
    if (has) return open(has, el);
    const x = st.scraps.find((k) => k.type === "post" && k.id === id), n = /^srv-(\d+)$/.exec(id)?.[1];
    try {
      const p = n ? await fetchPost(Number(n)) : null;
      if (p) return open(p, el);
      if (x) proto.scrap(x);
      toast(T.keptGone);
    } catch {
      toast(T.failed);
    }
  };
  const kept = st.scraps.filter((x) => x.type === "post");

  const plans = lib ? lib.plansNow(here, { date: new Date(now0() + 9 * 3600e3).toISOString().slice(0, 10), hour: new Date(now0() + 9 * 3600e3).getUTCHours(), wet: false, fresh: true }) : [];
  const decks = (): { key: string; title: string; img?: string; color: string; n: number; make: () => DeckReq }[] => [
    ...plans.slice(0, 1).map((p) => ({ key: p.id, title: `${headOf(p.area, l)}\n${lib!.THEME[p.theme].name[l]}`, img: p.steps.map((x) => photoOf(x.id)).find(Boolean), color: "#ffcc33", n: p.steps.length + 2, make: () => planDeck(p, lib!, l, T, goRoute) })),
    ...THEMES.map((x) => ({ key: x[0], title: T.decks[x[0]][0], img: photoOf(x[2][0]), color: x[1], n: x[2].length + 2, make: () => themeDeck(x, l, T, goMap) })),
  ];
  const areaPick = (
    <label className={b.area}>
      <span className={b.sr}>{T.areaSel}</span>
      <select value={at === "now" ? here : area} onChange={(e) => setArea(e.target.value)}>
        {at !== "now" && <option value="all">{T.anyArea}</option>}
        {areaOptsL(l).map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      <Icon d={DOWN} />
    </label>
  );
  const M = T.meta[at], samples = (byBoard.get("now") ?? []).length ? byBoard.get("now")! : posts.filter((p) => boardOf(p) === "now");

  return (
    <div className={b.board} data-at={mode} style={{ "--k": about || find !== null ? "#ffffff" : TONE[at] } as CSSProperties}>
      <div ref={box} className={`${u.scroll} ${b.scroll}`} data-scroll inert={!!write}>
        <div className={b.in}>
          {about || find !== null ? (
            <>
              <div className={b.head}>
                <button type="button" className={`${b.ib} ${u.press}`} aria-label={T.back} onClick={() => (about ? setAbout(null) : setFind(null))}>
                  <Icon d={BACK} />
                </button>
                {about ? (
                  <h1 className={u.h1}>{aboutName}</h1>
                ) : (
                  <form role="search" onSubmit={(e) => (e.preventDefault(), findIn.current?.blur())}>
                    <input ref={findIn} type="search" value={find ?? ""} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setFind(null)} placeholder={T.findPh} aria-label={T.find} enterKeyHint="search" />
                  </form>
                )}
              </div>
              <div className={b.list}>
                {about || q ? (
                  <p className={b.bar}>
                    <span>{T.count(hits.length + facts.length)}</span>
                  </p>
                ) : (
                  <div className={b.words}>
                    <h2>{T.findHot}</h2>
                    {T.findWords.map((w) => (
                      <button type="button" key={w} onClick={() => setFind(w)}>
                        {w}
                      </button>
                    ))}
                  </div>
                )}
                {!about && !q && kept.length > 0 && (
                  <div className={b.kept}>
                    <h2>{T.keptH}</h2>
                    {kept.map((x) => (
                      <button type="button" key={x.id} className={b.line} onClick={(e) => void openKept(x.id, e.currentTarget)}>
                        <span>{x.title}</span>
                        <small>{x.sub}</small>
                      </button>
                    ))}
                  </div>
                )}
                {facts.map((i) => (
                  <Fact key={i.b} i={i} chip={T.meta.tip.n} />
                ))}
                {hits.map((p) => (
                  <Row key={p.id} p={p} open={open} tag />
                ))}
                {(about || q) && !feed.ready && <p className={b.wait}>{T.loading}</p>}
                {(about || q) && feed.failed && <Failed on={feed.retry} />}
                {(about || q) && feed.ready && !feed.failed && !hits.length && !facts.length && (
                  <div className={b.none}>
                    <p>{about ? t.emptyAbout(aboutName) : T.findNone(find!.trim())}</p>
                    {!about && (
                      <button type="button" className={u.cta} onClick={() => setWrite({ board: "ask" })}>
                        {T.findAsk(find!.trim())}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <div className={b.head}>
                <h1 className={u.h1}>{M.n}</h1>
                <button type="button" className={`${b.ib} ${u.press}`} aria-label={T.find} onClick={() => setFind("")}>
                  <Icon d={FIND} />
                </button>
                <p>{M.d}</p>
              </div>
              {at === "all" ? (
                <>
                  <div className={b.top}>
                    <button type="button" className={`${b.start} ${u.press}`} style={{ "--c": TONE.tip } as CSSProperties} onClick={() => go("tip")}>
                      <b>{T.firstH}</b>
                      <small>{T.firstP}</small>
                    </button>
                  </div>
                  <section className={b.decks}>
                    <h2>{T.deckH}</h2>
                    <p>{T.deckP}</p>
                    <div className={u.rail}>
                      {decks().map((d) => (
                        <button type="button" key={d.key} className={u.press} style={{ "--c": d.color } as CSSProperties} onClick={() => setDeck(d.make())}>
                          <strong data-long={longWord(d.title)}>{d.title}</strong>
                          <small>{T.pages(d.n)}</small>
                          <span>
                            <Photo src={d.img} name={d.title} />
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                  <section className={b.fresh}>
                    <div>
                      <h2>{T.newH}</h2>
                      {areaPick}
                    </div>
                    {BOARDS.map((k) => (
                      <div key={k} style={{ "--c": TONE[k] } as CSSProperties}>
                        <button type="button" className={b.name} onClick={() => go(k)}>
                          {T.meta[k].n}
                        </button>
                        {k === "tip"
                          ? (ESSENTIALS[l] ?? ESSENTIALS.ko).slice(0, 2).map((x) => (
                              <button type="button" key={x.title} className={b.line} onClick={() => go("tip")}>
                                <span>{x.title}</span>
                                <small>{x.items.map((i) => i.b).join(", ")}</small>
                              </button>
                            ))
                          : k === "now"
                            ? now?.length
                              ? now.slice(0, 2).map((r) => <NowRow key={r.id} r={r} area={here} onOpen={() => go("now")} />)
                              : (
                                  <p className={b.line}>
                                    <span>{T.nowNone(headOf(here, l)).split(/(?<=[.。])\s?/)[0]}</span>
                                  </p>
                                )
                            : [...byBoard.get(k)!]
                                .sort(order(k, "new"))
                                .slice(0, 2)
                                .map((p) => (
                                  <button type="button" key={p.id} className={b.line} onClick={(e) => open(p, e.currentTarget)}>
                                    <span>{p.title}</span>
                                    <small>{isSample(p.id) ? v.sampleTag : where(p)}</small>
                                  </button>
                                ))}
                        {k !== "tip" && k !== "now" && !byBoard.get(k)!.length && (
                          <p className={b.line}>
                            <span>{T.empty(T.meta[k].n)}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </section>
                </>
              ) : (
                <>
                  {SUBS[at].length > 0 && (
                    <div className={b.subs} role="group" aria-label={T.wSub}>
                      {["", ...SUBS[at]].map((x) => (
                        <button type="button" key={x} aria-pressed={x === sub} onClick={() => setSub(x)}>
                          {x ? T.sub[x] : T.subAll}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className={b.list}>
                    <div className={b.bar}>
                      {at === "tip" ? <span>{T.checked(ESSENTIALS_CHECKED)}</span> : areaPick}
                      {at === "trip" || at === "food" || at === "spot" || at === "ask" ? (
                        <button type="button" onClick={() => setSort(sort === "new" ? "hot" : "new")}>
                          {sort === "new" ? T.sortNew : T.sortHot}
                        </button>
                      ) : at === "meet" ? (
                        <span>{T.sortSoon}</span>
                      ) : null}
                    </div>
                    {feed.failed && <Failed on={feed.retry} />}
                    {at === "tip" ? (
                      <>
                        {(ESSENTIALS[l] ?? ESSENTIALS.ko).map((x, i) => (
                          <details key={x.title} className={b.tip} open={!i}>
                            <summary>
                              <b>{x.title}</b>
                              <small>{x.items.map((y) => y.b).join(", ")}</small>
                              <Icon d={DOWN} />
                            </summary>
                            {x.items.map((y) => (
                              <Fact key={y.b} i={y} />
                            ))}
                          </details>
                        ))}
                        {list.length > 0 && <h2 className={b.sub2}>{T.tipMine}</h2>}
                        {list.map((p) => (
                          <Row key={p.id} p={p} board="tip" open={open} />
                        ))}
                      </>
                    ) : at === "now" ? (
                      <>
                        {now?.map((r) => (
                          <NowRow key={r.id} r={r} area={here} onOpen={() => goMap({ id: `rp:${r.id}`, area: here, lat: r.lat, lon: r.lon, name: headOf(here, l), kind: "area" })} />
                        ))}
                        {now && !now.length && (
                          <>
                            <p className={b.none}>{T.nowNone(headOf(here, l))}</p>
                            {samples.map((p) => (
                              <NowSample key={p.id} p={p} />
                            ))}
                          </>
                        )}
                        <p className={`${u.fine} ${b.src}`}>{T.nowSrc}</p>
                      </>
                    ) : !feed.ready ? (
                      <p className={b.wait}>{T.loading}</p>
                    ) : list.length ? (
                      list.map((p) => <Row key={p.id} p={p} board={at} open={open} />)
                    ) : (
                      <div className={b.none}>
                        <h2>{T.empty(sub ? T.sub[sub] : M.n)}</h2>
                        <p>{T.emptyP}</p>
                      </div>
                    )}
                    {feed.more && (
                      <button type="button" className={`${u.cta} ${u.line2} ${b.more}`} disabled={feed.busy} onClick={feed.next}>
                        {feed.busy ? T.loading : T.more}
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
          <PhotoCredits className={b.credit} before={v.sample} />
        </div>
      </div>

      <div
        className={b.index}
        role="group"
        aria-label={T.boards}
        inert={!!write}
        onPointerDown={(e) => (slide.current = { id: e.pointerId, k: (e.target as HTMLElement).closest<HTMLElement>("[data-ix]")?.dataset.ix ?? "" })}
        onPointerMove={over}
        onPointerUp={() => (slide.current = null)}
        onPointerCancel={() => (slide.current = null)}
      >
        {(["all", ...BOARDS] as BoardAt[]).map((k) => (
          <button type="button" key={k} data-ix={k} aria-pressed={mode === k} aria-label={T.meta[k].n} style={{ "--c": TONE[k] } as CSSProperties} onClick={() => go(k)}>
            <span>{T.meta[k].s}</span>
            <b>{T.meta[k].n}</b>
          </button>
        ))}
      </div>

      <button ref={fab} type="button" inert={!!write} className={`${b.pen} ${u.press}`} onClick={startWrite}>
        <Icon d={PEN} />
        {about ? T.meta[about.food || isFood(about.id) ? "food" : "spot"].w : M.w}
      </button>
      {write && (
        <WriteSheet
          req={write}
          area={about?.area ?? here}
          from={fab}
          toast={toast}
          onClose={() => setWrite(null)}
          onMapBoard={onMapBoard}
          onSent={(k) => {
            if (!about && k !== at) go(k);
            else setSub("");
            if (area !== "all") setArea("all");
          }}
        />
      )}
      {deck && <Deck deck={deck} onClose={() => setDeck(null)} />}
    </div>
  );
}
const now0 = () => Date.now();

function Failed({ on }: { on: () => void }) {
  const T = useBt();
  return (
    <p className={b.failed} role="status">
      {T.failed}{" "}
      <button type="button" className={u.text} onClick={on}>
        {T.retry}
      </button>
    </p>
  );
}

/** 알짜 정보 한 줄: 이름과 설명, 전화·누리집 */
function Fact({ i, chip }: { i: { b: string; t: string; tel?: string; url?: string }; chip?: string }) {
  const T = useBt();
  return (
    <div className={b.fact}>
      {chip && (
        <em className={b.chip} style={{ "--c": TONE.tip } as CSSProperties}>
          {chip}
        </em>
      )}
      <b>{i.b}</b>
      <p>{i.t}</p>
      {i.tel && <a href={`tel:${i.tel}`}>{T.call}</a>}
      {i.url && (
        <a href={i.url} target="_blank" rel="noopener noreferrer">
          {T.open}
        </a>
      )}
    </div>
  );
}
