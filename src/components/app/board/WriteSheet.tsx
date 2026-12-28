"use client";
// 글쓰기: 게시판마다 물어보는 것이 다름. 누른 단추 자리에서 그 게시판 색이 퍼지며 열림
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { StampLogMap } from "@/lib/account";
import { isDemo, publish } from "@/lib/boardFeed";
import { KIND_OF, SUBS, TONE, type BoardAt, type BoardKey } from "@/lib/boards";
import { PLACES } from "@/lib/places";
import type { TripStop } from "@/lib/protoData";
import { proto } from "@/lib/protoStore";
import { areaOptsL, pickL, placeNameL } from "../appText";
import { useGate } from "../Gate";
import type { PlaceRef } from "../links";
import { calm, IO, OUT, play, SHEET } from "../motion";
import { X } from "../Seg";
import { findPlace } from "../shared";
import { useUi } from "../uiText";
import { useBt } from "./text";
import u from "../ui.module.css";
import s from "../Community.module.css";
import b from "./Board.module.css";

export interface WriteReq {
  board: BoardAt;
  place?: PlaceRef | null;
  /** 여행기: 미리 채울 하루들 */
  days?: TripStop[][];
}
const CAN: BoardKey[] = ["trip", "food", "spot", "ask", "tip"];
const sq = (x: string) => x.replace(/\s/g, "").toLowerCase();

/** 요 두 주 사이 도장을 찍은 곳을 날짜별로 (여행기 첫 줄로) */
export function stampDays(from?: string, to?: string): TripStop[][] {
  let log: StampLogMap = {};
  try {
    log = JSON.parse(localStorage.getItem("kqm-stamplog") || "{}") as StampLogMap;
  } catch {}
  const day = (ms: number) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10), a = from ?? day(Date.now() - 14 * 864e5), z = to ?? "9";
  const by = new Map<string, TripStop[]>();
  Object.entries(log)
    .filter(([, x]) => x.at && day(x.at) >= a && day(x.at) <= z)
    .sort((x, y) => x[1].at - y[1].at)
    .forEach(([id, x]) => by.set(day(x.at), [...(by.get(day(x.at)) ?? []), { id, name: x.k || x.n }]));
  return [...by.values()].slice(-5);
}

export default function WriteSheet({ req, area: area0, from, onClose, onMapBoard, toast, onSent }: { req: WriteReq; area: string; from: React.RefObject<HTMLButtonElement | null>; onClose: () => void; onMapBoard: (k: "meet" | "now") => void; toast: (s: string) => void; onSent: (k: BoardKey) => void }) {
  const { l, t, v } = useUi(), T = useBt(), gate = useGate(), init = req.place, demo = isDemo();
  const [k, setK] = useState<BoardAt>(CAN.includes(req.board as BoardKey) ? req.board : "all");
  const [area, setArea] = useState(init?.area ?? area0), [place, setPlace] = useState(init && !init.ext ? placeNameL(init.name, l, init.area, init.id) : "");
  const [title, setTitle] = useState(""), [body, setBody] = useState(""), [sub, setSub] = useState("");
  // 고르지 않은 것은 보내지 않음 (모두가 보는 별점·대기 시간이라 미리 골라 두지 않음)
  const [rating, setRating] = useState(0), [ate, setAte] = useState(""), [won, setWon] = useState(""), [wait, setWait] = useState(-1), [solo, setSolo] = useState(false), [stay, setStay] = useState(-1);
  const [days, setDays] = useState<(TripStop & { off?: boolean })[][]>(() => req.days ?? stampDays());
  const [stop, setStop] = useState(""), [cost, setCost] = useState(""), [sending, setSending] = useState(false);
  const form = useRef<HTMLFormElement>(null), titleIn = useRef<HTMLInputElement>(null), bodyIn = useRef<HTMLTextAreaElement>(null), stopIn = useRef<HTMLInputElement>(null), busy = useRef(false), grow = useRef<Animation | null>(null);
  // 장소 이름 고르기: 이 지역 큐레이션 장소, 이 언어 이름 (맞으면 장소 id도 같이 저장 → 지도 핀과 정확히 이어짐)
  const areaPlaces = useMemo(() => PLACES.filter((x) => x.area === area).map((x) => pickL(x.name, l)), [area, l]);
  const allPlaces = useMemo(() => (k === "trip" ? PLACES.map((x) => pickL(x.name, l)) : []), [k, l]);

  const clip = (open: boolean) => {
    if (calm()) return form.current!.animate([{ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }], { duration: 140, fill: "both" });
    const el = form.current!, w = el.getBoundingClientRect(), r0 = from.current?.getBoundingClientRect(), r1 = r0?.width ? r0 : new DOMRect(w.right - 60, w.bottom - 60, 58, 58);
    const x = r1.x + r1.width / 2 - w.x, y = r1.y + r1.height / 2 - w.y, r = Math.hypot(Math.max(x, w.width - x), Math.max(y, w.height - y)) + 4;
    return el.animate([{ clipPath: `circle(${r1.height / 2}px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: open ? 420 : 280, easing: open ? SHEET : IO, direction: open ? "normal" : "reverse", fill: "both" });
  };
  useLayoutEffect(() => {
    const a = (grow.current = clip(true));
    a.onfinish = () => {
      if (busy.current) return;
      a.cancel();
      grow.current = null;
    };
    form.current!.querySelector<HTMLElement>("[data-x]")?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 열릴 때 한 번
  }, []);
  // 게시판을 고르면 그 물음들이 차례로 들어옴
  const first = useRef(true);
  useLayoutEffect(() => {
    form.current!.scrollTop = 0;
    [...form.current!.querySelectorAll("[data-ask] > *")].forEach((c, i) => play(c, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: (first.current ? 100 : 0) + Math.min(i, 5) * 30, easing: OUT, fill: "backwards" }));
    first.current = false;
  }, [k]);
  const shut = (then?: () => void) => {
    if (busy.current) return;
    busy.current = true;
    const done = () => {
      onClose();
      from.current?.focus({ preventScroll: true });
      then?.();
    };
    // 퍼지는 중에 닫으면 그 자리에서 되돌아감
    grow.current?.reverse();
    void (grow.current ?? clip(false)).finished.then(done, done);
  };
  const shutRef = useRef(shut);
  useEffect(() => {
    shutRef.current = shut;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && !form.current?.closest("[inert]") && shutRef.current(); // 다른 탭(로그인)에 가 있을 땐 쓰던 글을 닫지 않음
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  /** 적은 이름 → 한국어 이름과 장소 id (지도·관광정보 링크가 한국어 이름으로 짝지음) */
  const named = (typed: string, inArea?: string): TripStop | null => {
    const n = typed.trim();
    if (!n) return null;
    const byL = PLACES.find((x) => (!inArea || x.area === inArea) && sq(pickL(x.name, l)) === sq(n)) ?? findPlace(n, inArea);
    return byL && (sq(byL.name.ko) === sq(n) || sq(pickL(byL.name, l)) === sq(n)) ? { id: byL.id, name: byL.name.ko } : { name: n };
  };
  const addStop = () => {
    const x = named(stop);
    if (!x) return stopIn.current?.focus();
    setDays((d) => (d.length ? d.map((L, i) => (i === d.length - 1 ? [...L, x] : L)) : [[x]]));
    setStop("");
    stopIn.current?.focus();
  };
  const send = () => {
    if (k === "all" || sending) return;
    if (title.trim().length < 4) {
      titleIn.current?.focus();
      return toast(v.needTitle);
    }
    if (body.trim().length < 10) {
      bodyIn.current?.focus();
      return toast(v.needBody);
    }
    const trip = k === "trip" ? days.map((L) => L.filter((x) => !x.off).map(({ id, name }) => (id ? { id, name } : { name }))).filter((L) => L.length) : [];
    const typed = place.trim(), src = init && !init.ext && init.area === area && (typed === init.name || typed === placeNameL(init.name, l, init.area, init.id)) ? init : null;
    const at = k === "trip" ? (trip[0]?.[0] ?? null) : src ? { id: src.id, name: src.name } : named(typed, area);
    const where = k === "trip" && at?.id ? (PLACES.find((x) => x.id === at.id)?.area ?? area) : area;
    const n = Number(won.replace(/\D/g, ""));
    const draft = {
      kind: KIND_OF[k],
      board: k,
      area: where,
      placeId: at?.id,
      placeName: at?.name,
      title: title.trim(),
      body: body.trim(),
      ...(sub ? { sub } : {}),
      ...((k === "food" || k === "spot") && rating ? { rating } : {}),
      ...(k === "food" ? { ate: ate.trim() || undefined, won: n || undefined, wait: wait < 0 ? undefined : wait, solo: solo || undefined } : {}),
      ...(k === "spot" && stay >= 0 ? { stay } : {}),
      ...(trip.length ? { days: trip } : {}),
      ...(k === "trip" && cost.trim() ? { cost: cost.trim() } : {}),
    };
    if (demo) {
      proto.post(draft);
      return end(k, T.sent(T.meta[k].n));
    }
    gate.need(async () => {
      setSending(true);
      const r = await publish(draft, l);
      setSending(false);
      if (!r.error) return end(k, r.noStar ? T.sentNoStar : T.sent(T.meta[k].n));
      if (r.error === "login" || r.error === "nickname") return gate.login(r.error === "nickname");
      toast(T.err[r.error] ?? T.err.error);
    });
  };
  const end = (at: BoardKey, say: string) => {
    toast(say);
    onSent(at);
    shut();
  };

  const pick = (label: string, names: string[], at: number, set: (n: number) => void) => (
    <div className={b.askRow}>
      <span>{label}</span>
      <div role="group" aria-label={label}>
        {names.map((n, i) => (
          <button type="button" key={n} aria-pressed={i === at} onClick={() => set(i === at ? -1 : i)}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );
  const placeRow = (opt: boolean) => (
    <div className={s.two}>
      <label>
        {T.wArea}
        <select value={area} onChange={(e) => setArea(e.target.value)}>
          {areaOptsL(l).map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {opt ? t.placeOpt : T.wPlace}
        <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder={T.wPlacePh} maxLength={30} list="kqm-write-places" />
        <datalist id="kqm-write-places">
          {areaPlaces.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </label>
    </div>
  );
  const subs = k === "all" ? [] : SUBS[k];

  return (
    <form
      ref={form}
      className={b.write}
      role="dialog"
      aria-modal="true"
      aria-label={T.meta[k].w}
      noValidate
      style={{ "--c": TONE[k] } as CSSProperties}
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <header>
        <h2>{k === "all" ? T.where : T.meta[k].w}</h2>
        <button type="button" data-x className={`${b.wx} ${u.press}`} onClick={() => shut()} aria-label={t.close}>
          <X />
        </button>
        {k !== "all" && (
          <button type="button" className={u.text} onClick={() => setK("all")}>
            {T.swap}
          </button>
        )}
      </header>
      {k === "all" ? (
        <div data-ask className={b.choose}>
          {([...CAN.slice(0, 4), "meet", "now", "tip"] as BoardKey[]).map((x) => (
            <button type="button" key={x} style={{ "--c": TONE[x] } as CSSProperties} className={u.press} onClick={() => (x === "meet" || x === "now" ? shut(() => onMapBoard(x)) : (setSub(""), setK(x)))}>
              <b>{T.meta[x].n}</b>
              <small>{T.meta[x].d}</small>
            </button>
          ))}
        </div>
      ) : (
        <div data-ask className={b.asks}>
          <p className={u.fine}>{demo ? T.onlyHere : T.toAll}</p>
          {(k === "food" || k === "spot") && placeRow(false)}
          {(k === "food" || k === "spot") && (
            <div className={b.rate} role="group" aria-label={T.wStar}>
              <span>{T.wStar}</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} onClick={() => setRating(rating === n ? 0 : n)} aria-pressed={n <= rating} aria-label={t.points(n)}>
                  ★
                </button>
              ))}
            </div>
          )}
          {k === "food" && (
            <>
              <div className={s.two}>
                <label>
                  {T.wAte}
                  <input value={ate} onChange={(e) => setAte(e.target.value)} placeholder={T.wAtePh} maxLength={40} />
                </label>
                <label>
                  {T.wWon}
                  <input value={won} onChange={(e) => setWon(e.target.value)} inputMode="numeric" placeholder="5,000" maxLength={9} />
                </label>
              </div>
              {pick(T.wWait, T.wait, wait, setWait)}
              <label className={b.check}>
                <input type="checkbox" checked={solo} onChange={(e) => setSolo(e.target.checked)} />
                {T.wSolo}
              </label>
            </>
          )}
          {k === "spot" && pick(T.wStay, T.stay, stay, setStay)}
          {subs.length > 0 && pick(k === "trip" ? T.wWith : T.wSub, subs.map((x) => T.sub[x]), subs.indexOf(sub), (n) => setSub(subs[n] ?? ""))}
          {k === "trip" && (
            <div className={b.stops}>
              <span>{T.wStops}</span>
              <p className={u.fine}>{T.wStopsP}</p>
              {days.map((L, i) => (
                <div key={i}>
                  {days.length > 1 && <b>{T.day(i + 1)}</b>}
                  {L.map((x, j) => (
                    <button type="button" key={j} aria-pressed={!x.off} onClick={() => setDays((d) => d.map((M, a) => (a === i ? M.map((y, c) => (c === j ? { ...y, off: !y.off } : y)) : M)))}>
                      {placeNameL(x.name, l, findPlace(x.name, undefined, x.id)?.area, x.id)}
                    </button>
                  ))}
                </div>
              ))}
              <div className={b.addStop}>
                <input
                  ref={stopIn}
                  value={stop}
                  onChange={(e) => setStop(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      addStop();
                    }
                  }}
                  placeholder={T.wStopPh}
                  aria-label={T.wStopPh}
                  maxLength={40}
                  list="kqm-write-stops"
                />
                <datalist id="kqm-write-stops">
                  {allPlaces.map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
                <button type="button" className={`${u.cta} ${u.line2}`} onClick={addStop}>
                  {T.wStopAdd}
                </button>
              </div>
              {(days[days.length - 1]?.length ?? 0) > 0 && days.length < 5 && (
                <button type="button" className={u.text} onClick={() => setDays((d) => [...d, []])}>
                  {T.wDay}
                </button>
              )}
            </div>
          )}
          <label>
            {T.wTitle}
            <input ref={titleIn} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={T.ph[k][0]} maxLength={60} />
          </label>
          <label>
            {T.wBody}
            <textarea ref={bodyIn} value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder={T.ph[k][1]} maxLength={1000} />
          </label>
          {k === "trip" && (
            <label>
              {T.wCost}
              <input value={cost} onChange={(e) => setCost(e.target.value)} placeholder={T.wCostPh} maxLength={40} />
            </label>
          )}
          {(k === "ask" || k === "tip") && placeRow(true)}
          <button className={`${b.go} ${u.press}`} disabled={sending}>
            {sending ? T.sending : T.send}
          </button>
        </div>
      )}
    </form>
  );
}
