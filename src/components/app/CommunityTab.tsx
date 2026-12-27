"use client";
// 커뮤니티 탭: 사진이 먼저 보이는 여행자 글. 질문은 옥색 판, 같이 가요는 쪽빛 판(빈자리는 동그라미).
// 지역을 고르면 남는 카드가 제자리로 옮겨 가고, 카드를 누르면 그 그림이 커져 상세 화면이 됨
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PLACES } from "@/lib/places";
import { useLook } from "@/lib/look";
import type { PostKind, ProtoPost } from "@/lib/protoData";
import { isScrapped, proto, useProto } from "@/lib/protoStore";
import { DirectionsChip } from "../Directions";
import { agoL, areaNameL, areaOptsL, pickL, placeNameL } from "./appText";
import { useDetail } from "./Detail";
import { useName } from "./Gate";
import { postIndex, postsAbout, type PlaceRef } from "./links";
import { useLx } from "./look/text";
import { Talks } from "./look/Talks";
import { modelOf } from "./look/models";
import { useSkin } from "./look/skin";
import { Photo } from "./Photo";
import { PhotoCredits } from "./ShotNote";
import { isSample, postPhotos, postRef, usePosts } from "./posts";
import { calm, IO, OUT, play, SHEET } from "./motion";
import { Roll, Seg, X } from "./Seg";
import { findPlace, postFocus, type Focus } from "./shared";
import { areaHead, useUi } from "./uiText";
import u from "./ui.module.css";
import s from "./Community.module.css";

const KINDS: PostKind[] = ["review", "tip", "question", "meetup"];
const RATIO = [0.8, 1.05, 0.92, 1.25, 0.86];
const idx = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 5);

export interface WriteReq {
  kind: PostKind;
  place?: PlaceRef | null;
}

function Seats({ n, cap, me }: { n: number; cap: number; me: boolean }) {
  return (
    <span className={s.seats} aria-hidden="true">
      {Array.from({ length: cap }, (_, i) => (
        <i key={i} data-s={i >= n ? "" : me && i === n - 1 ? "me" : "on"} />
      ))}
    </span>
  );
}

export default function CommunityTab({
  goMap,
  toast,
  write,
  setWrite,
  about,
  setAbout,
  openInfo,
}: {
  goMap: (f: Focus) => void;
  toast: (s: string) => void;
  write: WriteReq | null;
  setWrite: (w: WriteReq | null) => void;
  /** 지도 장소 카드에서 '이곳 이야기' → 이 장소 글만 */
  about: PlaceRef | null;
  setAbout: (r: PlaceRef | null) => void;
  /** 글 → 관광정보 탭(그 장소 주변) */
  openInfo?: (r: PlaceRef) => void;
}) {
  const { l, t, v } = useUi(), look = useLook(), x = useLx(), skin = useSkin();
  const st = useProto(), posts = usePosts(st), need = useName(), detail = useDetail();
  const [area, setArea] = useState("all");
  const [kind, setKind] = useState<PostKind | "all">("all");
  const [sort, setSort] = useState<"new" | "hot">("new");
  const fab = useRef<HTMLButtonElement>(null);

  const areas = useMemo(() => {
    const n = new Map<string, number>();
    posts.forEach((p) => n.set(p.area, (n.get(p.area) ?? 0) + 1));
    return [...n].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  }, [posts]);
  const aboutIds = useMemo(() => (about ? postsAbout(postIndex(posts), about) : null), [about, posts]);
  const list = useMemo(() => {
    const x = posts.filter((p) => (aboutIds ? aboutIds.has(p.id) : (kind === "all" || p.kind === kind) && (area === "all" || p.area === area)));
    return x.sort((a, b) => (sort === "hot" ? b.likes + b.comments.length * 2 - (a.likes + a.comments.length * 2) : Date.parse(b.at) - Date.parse(a.at)));
  }, [posts, kind, area, sort, aboutIds]);
  const pics = useMemo(() => postPhotos(posts), [posts]);
  const where = (p: ProtoPost) => placeNameL(p.placeName, l, p.area, p.placeId) || areaHead(areaNameL(p.area, l));
  const aboutName = about ? placeNameL(about.name, l, about.area, about.id) : "";

  const open = (p: ProtoPost, el: HTMLElement) => {
    const img = pics.get(p.id);
    detail.open({
      ...skin(modelOf(p.placeId) ? p.placeId! : p.area, where(p)),
      src: el.querySelector<HTMLElement>("[data-pic]"),
      label: p.title,
      img,
      tone: p.kind === "question" ? "ask" : p.kind === "meetup" ? "meet" : "plain",
      body: <PostBody id={p.id} photo={!!img} goMap={goMap} toast={toast} openInfo={openInfo} setAbout={about ? undefined : setAbout} />,
    });
  };

  return (
    <>
      <div className={u.scroll} data-scroll inert={!!write}>
      <div className={u.top}>
        <h1 className={u.h1}>{v.talkTitle}</h1>
        <div className={s.sel}>
          <select value={kind} onChange={(e) => setKind(e.target.value as PostKind)} aria-label={v.kindSel}>
            <option value="all">{v.allKinds}</option>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {t.kind[k]}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as "new" | "hot")} aria-label={v.sortSel}>
            <option value="new">{v.sortNew}</option>
            <option value="hot">{v.sortHot}</option>
          </select>
        </div>
      </div>
      {about ? (
        <div className={s.about}>
          <p>
            <b>{aboutName}</b> {v.talks(list.length)}
          </p>
          <button type="button" className={u.text} onClick={() => setAbout(null)}>
            {v.allKinds}
          </button>
        </div>
      ) : (
        <Seg line className={s.areas} label={t.area} value={area} onPick={setArea} items={[{ k: "all", n: v.everywhere }, ...areas.map((k) => ({ k, n: areaHead(areaNameL(k, l)) }))]} />
      )}

      {look !== "basic" ? (
        <Talks
          look={look}
          list={list}
          pics={pics}
          where={where}
          when={(p) => agoL(p.at, l)}
          liked={(id) => st.likes.includes(id)}
          onLike={(id) => need(() => proto.like(id))}
          open={open}
          seats={(p) => (
            <>
              <Seats n={p.joined ?? 0} cap={p.cap!} me={st.joined.includes(p.id)} />
              {v.seats(p.joined ?? 0, p.cap!)}
            </>
          )}
        />
      ) : (
      <Wall ids={list.map((p) => p.id)}>
        {list.map((p) => {
          const im = pics.get(p.id), w = where(p);
          return (
            <button type="button" key={p.id} data-card={p.id} className={`${s.card} ${u.press}`} onClick={(e) => open(p, e.currentTarget)}>
              {im ? (
                <>
                  <span className={s.im} data-pic style={{ aspectRatio: RATIO[idx(p.id) % RATIO.length] }}>
                    <Photo src={im} name={w} />
                  </span>
                  <b>{p.title}</b>
                  <span className={s.sub}>
                    {t.kind[p.kind]}, {w}
                  </span>
                </>
              ) : (
                <span className={`${s.block} ${p.kind === "question" ? u.tone_ask : p.kind === "meetup" ? s.meet : u.tone_plain}`} data-pic>
                  <b>{p.title}</b>
                  <span>
                    {p.kind === "meetup" && p.cap ? (
                      <>
                        <Seats n={p.joined ?? 0} cap={p.cap} me={st.joined.includes(p.id)} />
                        {v.seats(p.joined ?? 0, p.cap)}, {w}
                      </>
                    ) : (
                      `${p.kind === "question" ? v.answers(p.comments.length) : t.kind[p.kind]}, ${w}`
                    )}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </Wall>
      )}
      {list.length === 0 && <p className={`${u.pad} ${s.empty}`}>{about ? t.emptyAbout(aboutName) : t.empty}</p>}
      <PhotoCredits className={s.sample} before={v.sample} />
      </div>

      <button ref={fab} type="button" className={`${s.fab} ${u.press}`} aria-label={t.write} onClick={() => need(() => setWrite({ kind: kind === "all" ? "review" : kind, place: about }))}>
        {look === "basic" ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        ) : (
          x.writeB
        )}
      </button>
      {write && <WriteSheet req={write} area={about?.area ?? (area === "all" ? "gyeongbok" : area)} from={fab} onClose={() => setWrite(null)} toast={toast} />}
    </>
  );
}

/** 높이가 다른 카드를 짧은 줄부터 채움. 걸러 내면 남은 카드가 제자리로 미끄러져 감 */
function Wall({ ids, children }: { ids: string[]; children: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null), was = useRef(new Set<string>()), cols = useRef(0);
  const key = ids.join();
  useLayoutEffect(() => {
    const el = host.current!;
    const put = (move: boolean) => {
      const W = el.clientWidth;
      if (!W) return;
      const cs = getComputedStyle(el), n = Number(cs.getPropertyValue("--cols")) || 2, gx = parseFloat(cs.getPropertyValue("--gx")) || 12, gy = parseFloat(cs.getPropertyValue("--gy")) || 22;
      const w = (W - gx * (n - 1)) / n, H = Array<number>(n).fill(0), cards = [...el.querySelectorAll<HTMLElement>("[data-card]")];
      cards.forEach((c) => (c.style.width = `${w}px`));
      const hs = cards.map((c) => c.offsetHeight), slide = move && cols.current === n && !calm();
      cards.forEach((c, i) => {
        const k = H.indexOf(Math.min(...H)), id = c.dataset.card!, old = was.current.has(id);
        c.style.transition = slide && old ? `translate .32s ${IO}, transform .14s ${OUT}` : "";
        c.style.translate = `${k * (w + gx)}px ${H[k]}px`;
        if (slide && !old && was.current.size) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 100 + Math.min(i, 6) * 30, easing: OUT, fill: "backwards" });
        H[k] += hs[i] + gy;
      });
      el.style.height = `${Math.max(0, ...H)}px`;
      was.current = new Set(cards.map((c) => c.dataset.card!));
      cols.current = n;
    };
    put(true);
    let first = true;
    const ro = new ResizeObserver(() => {
      if (first) first = false;
      else put(false);
    });
    ro.observe(el);
    el.querySelectorAll("[data-card]").forEach((c) => ro.observe(c)); // 글꼴이 늦게 와 높이가 바뀔 때
    return () => ro.disconnect();
  }, [key]);
  return (
    <div className={s.wallBox}>
      <div ref={host} className={s.wall}>
        {children}
      </div>
    </div>
  );
}

/** 상세 화면 글 (댓글·참여가 바로 반영되게 스스로 다시 읽음) */
function PostBody({ id, photo, goMap, toast, openInfo, setAbout }: { id: string; photo: boolean; goMap: (f: Focus) => void; toast: (s: string) => void; openInfo?: (r: PlaceRef) => void; setAbout?: (r: PlaceRef) => void }) {
  const { l, t, v } = useUi();
  const st = useProto(), posts = usePosts(st), need = useName(), detail = useDetail();
  const [text, setText] = useState("");
  const p = posts.find((x) => x.id === id);
  if (!p) return null;
  const f = postFocus(p), pn = placeNameL(p.placeName, l, p.area, p.placeId), place = pn || areaHead(areaNameL(p.area, l));
  const joined = st.joined.includes(p.id), full = !joined && (p.joined ?? 0) >= (p.cap ?? 0), liked = st.likes.includes(p.id), kept = isScrapped(st, "post", p.id);
  return (
    <>
      {photo && <h2>{p.title}</h2>}
      <p className={s.by}>
        {p.flag} <b>{p.author}</b>, {isSample(p.id) ? v.sampleTag : agoL(p.at, l)}
        <br />
        {t.kind[p.kind]}, {place}
        {p.rating ? (
          <span className={s.stars} aria-label={t.stars(p.rating)}>
            {" "}
            {"★★★★★".slice(0, p.rating)}
            <i>{"★★★★★".slice(p.rating)}</i>
          </span>
        ) : null}
      </p>
      <p className={s.body}>{p.body}</p>
      {p.kind === "meetup" && p.cap ? (
        <div className={s.join}>
          <button
            type="button"
            className={`${u.cta} ${joined ? u.line2 : ""}`}
            disabled={full}
            onClick={() =>
              need(() => {
                proto.join(p.id);
                toast(joined ? t.joinOff : t.joinOn);
              })
            }
          >
            {joined ? v.joinOut : full ? t.full : v.joinIn}
          </button>
          <span className={s.joinN}>
            <Seats n={p.joined ?? 0} cap={p.cap} me={joined} />
            <Roll v={v.seats(p.joined ?? 0, p.cap)} />
          </span>
        </div>
      ) : null}
      <div className={u.acts}>
        <button type="button" className={`${u.cta} ${u.line2}`} onClick={() => goMap(f)}>
          {v.seeMap}
        </button>
        {openInfo && (
          <button type="button" className={`${u.cta} ${u.line2}`} onClick={() => openInfo(postRef(p))}>
            {v.nearInfo}
          </button>
        )}
      </div>
      <div className={s.small}>
        <button type="button" aria-pressed={liked} onClick={() => need(() => proto.like(p.id))}>
          {t.like} {p.likes}
        </button>
        <button
          type="button"
          aria-pressed={kept}
          onClick={() =>
            need(() => {
              proto.scrap({ type: "post", id: p.id, title: p.title, sub: `${t.kind[p.kind]}, ${areaNameL(p.area, l)}`, area: p.area });
              toast(kept ? t.scrapOff : t.scrapOn);
            })
          }
        >
          {kept ? t.scrapped : t.scrap}
        </button>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(`${location.origin}${location.pathname}#post-${p.id}`).catch(() => {});
            toast(t.copied);
          }}
        >
          {t.share}
        </button>
        {f.kind !== "area" && <DirectionsChip name={f.name ?? p.placeName ?? ""} lat={f.lat} lon={f.lon} locale={l} plain />}
        {setAbout && p.placeName && (
          <button
            type="button"
            onClick={() => {
              detail.close();
              setAbout(postRef(p));
            }}
          >
            {v.moreTalk(pn)}
          </button>
        )}
        {p.mine && (
          <button
            type="button"
            onClick={() => {
              detail.drop();
              proto.removePost(p.id);
              toast(t.deleted);
            }}
          >
            {t.del}
          </button>
        )}
      </div>
      <section className={s.cms}>
        <h3>{p.comments.length ? `${t.comments} ${p.comments.length}` : t.firstComment}</h3>
        {p.comments.map((c) => (
          <div key={c.id}>
            <b>
              {c.flag} {c.author}
            </b>
            <p>{c.body}</p>
          </div>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const body = text.trim();
            if (body)
              need(() => {
                proto.comment(p.id, body.slice(0, 300));
                setText("");
              });
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.cmtPh} aria-label={t.cmtPh} maxLength={300} />
          <button className={`${u.cta} ${u.dark}`} disabled={!text.trim()}>
            {t.send}
          </button>
        </form>
      </section>
    </>
  );
}

/** 글쓰기: 누른 ＋ 단추 자리에서 붉은 원이 퍼지며 열림 */
function WriteSheet({ req, area: area0, from, onClose, toast }: { req: WriteReq; area: string; from: React.RefObject<HTMLButtonElement | null>; onClose: () => void; toast: (s: string) => void }) {
  const { l, t, v } = useUi();
  const init = req.place;
  const [kind, setKind] = useState<PostKind>(req.kind);
  const [area, setArea] = useState(init?.area ?? area0);
  const [place, setPlace] = useState(init ? placeNameL(init.name, l, init.area, init.id) : "");
  // 장소 이름 고르기: 이 지역 큐레이션 장소, 이 언어 이름 (맞으면 장소 id도 같이 저장 → 지도 핀과 정확히 이어짐)
  const areaPlaces = useMemo(() => PLACES.filter((x) => x.area === area).map((x) => pickL(x.name, l)), [area, l]);
  const [title, setTitle] = useState(""), [body, setBody] = useState(""), [rating, setRating] = useState(5), [cap, setCap] = useState(4);
  const form = useRef<HTMLFormElement>(null), titleIn = useRef<HTMLInputElement>(null), bodyIn = useRef<HTMLTextAreaElement>(null), busy = useRef(false), grow = useRef<Animation | null>(null);

  const clip = (open: boolean) => {
    if (calm()) return form.current!.animate([{ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }], { duration: 140, fill: "both" });
    const el = form.current!, w = el.getBoundingClientRect(), b = from.current?.getBoundingClientRect() ?? new DOMRect(w.right - 60, w.bottom - 60, 58, 58);
    const x = b.x + b.width / 2 - w.x, y = b.y + b.height / 2 - w.y, r = Math.hypot(Math.max(x, w.width - x), Math.max(y, w.height - y)) + 4;
    return el.animate([{ clipPath: `circle(${b.width / 2}px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: open ? 420 : 280, easing: open ? SHEET : IO, direction: open ? "normal" : "reverse", fill: "both" });
  };
  useLayoutEffect(() => {
    const a = (grow.current = clip(true));
    a.onfinish = () => {
      if (busy.current) return;
      a.cancel();
      grow.current = null;
      if (matchMedia("(pointer: fine)").matches) titleIn.current?.focus({ preventScroll: true });
    };
    [...form.current!.children].forEach((c, i) => play(c, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 100 + Math.min(i, 5) * 35, easing: OUT, fill: "backwards" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 열릴 때 한 번
  }, []);
  const shut = () => {
    if (busy.current) return;
    busy.current = true;
    // 퍼지는 중에 닫으면 그 자리에서 되돌아감
    const done = () => {
      onClose();
      from.current?.focus({ preventScroll: true });
    };
    grow.current?.reverse();
    void (grow.current ?? clip(false)).finished.then(done, done);
  };
  const shutRef = useRef(shut);
  useEffect(() => {
    shutRef.current = shut;
  });
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && shutRef.current();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const send = () => {
    if (title.trim().length < 4) {
      titleIn.current?.focus();
      return toast(v.needTitle);
    }
    if (body.trim().length < 10) {
      bodyIn.current?.focus();
      return toast(v.needBody);
    }
    const typed = place.trim(), sq = (x: string) => x.replace(/\s/g, "").toLowerCase();
    // 다른 언어 이름으로 고른 장소는 한국어 이름으로 저장 (지도·관광정보 링크가 한국어 이름으로 짝지음)
    const byL = l !== "ko" && typed ? PLACES.find((x) => x.area === area && sq(pickL(x.name, l)) === sq(typed)) : undefined;
    const pn = byL ? byL.name.ko : typed;
    const src = init && (pn === init.name || typed === placeNameL(init.name, l, init.area, init.id)) && init.area === area ? init : null;
    const pl = pn ? findPlace(pn, area) : undefined;
    const placeId = src?.id && PLACES.some((x) => x.id === src.id) ? src.id : pl && sq(pl.name.ko) === sq(pn) ? pl.id : undefined;
    proto.post({ kind, area, placeId, placeName: (src ? src.name : pn) || undefined, title: title.trim(), body: body.trim(), rating: kind === "review" ? rating : undefined, cap: kind === "meetup" ? cap : undefined });
    toast(t.posted);
    shut();
  };
  return (
    <form
      ref={form}
      className={s.write}
      role="dialog"
      aria-label={t.write}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <div className={u.row}>
        <h2>{v.writeH}</h2>
        <button type="button" className={`${u.close} ${u.press}`} onClick={shut} aria-label={t.close}>
          <X />
        </button>
      </div>
      <Seg label={v.kindSel} className={s.writeSeg} value={kind} onPick={setKind} items={KINDS.map((k) => ({ k, n: t.kind[k] }))} />
      <label>
        {t.title}
        <input ref={titleIn} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.titlePh} maxLength={60} />
      </label>
      <label>
        {t.body}
        <textarea ref={bodyIn} value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder={t.bodyPh} maxLength={1000} />
      </label>
      <div className={s.two}>
        <label>
          {t.area}
          <select value={area} onChange={(e) => setArea(e.target.value)}>
            {areaOptsL(l).map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.placeOpt}
          <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder={t.placePh} maxLength={30} list="kqm-write-places" />
          <datalist id="kqm-write-places">
            {areaPlaces.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </label>
      </div>
      {kind === "review" && (
        <div className={s.rate} role="group" aria-label={t.rating}>
          <span>{t.rating}</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} onClick={() => setRating(n)} aria-pressed={n <= rating} aria-label={t.points(n)}>
              ★
            </button>
          ))}
        </div>
      )}
      {kind === "meetup" && (
        <label>
          {t.cap(cap)}
          <input type="range" min={2} max={10} value={cap} onChange={(e) => setCap(Number(e.target.value))} />
        </label>
      )}
      <button className={`${u.cta} ${u.dark}`}>{t.submit}</button>
    </form>
  );
}
