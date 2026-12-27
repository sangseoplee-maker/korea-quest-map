"use client";
// 내 정보 가운데 부분: 추천 = 모형 진열대(Shelf), 노선 = 86개 지역 노선도(Net), 하늘 = 지난 한 주의 하늘(Week)
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AREAS, getArea } from "@/lib/areas";
import { CITIES, cityOf } from "@/lib/cities";
import { photoOf } from "@/lib/photos";
import { PLACES } from "@/lib/places";
import type { StampRow } from "../../StampLog";
import { pickL } from "../appText";
import { Photo } from "../Photo";
import { areaCenter } from "../shared";
import { areaHead, useUi } from "../uiText";
import type { MeLink } from "../links";
import { useFresh } from "../useFresh";
import u from "../ui.module.css";
import { CITY_HUE } from "./Hero";
import { AREAS_MODEL, MODEL, fitN, modelOf, toneOf } from "./models";
import { glow, inDay, sunOf } from "./sky";
import { glideSky } from "./skyNow";
import { useLx } from "./text";
import { Fig } from "./Turn";
import s from "./Trail.module.css";

export interface TrailProps {
  me: MeLink;
  stamps: StampRow[];
  onStamp: (r: StampRow) => void;
  onGoal: (placeId: string) => void;
}
const FOLD = 12;
const short = (n: string) => n.replace(/\s*[(（].*$/, "");
const BY = new Map(PLACES.map((p) => [p.id, p]));
/** 이름을 아는 모형: 지역마다의 대표 모형 먼저 */
const ALL = [...new Set([...AREAS_MODEL, ...Object.keys(MODEL)])].filter((id) =>
  BY.has(id),
);

export function Shelf({ me, stamps, onStamp, onGoal }: TrailProps) {
  const { l, v } = useUi(),
    x = useLx(),
    { wait, hit } = useFresh(stamps, me.on);
  const [all, setAll] = useState(false);
  const mine = new Set(stamps.map((r) => r.id)),
    raw = ALL.filter((id) => !mine.has(id));
  const got = stamps.filter((r) => !wait(r.id)).length;
  const row = all ? stamps : stamps.slice(0, FOLD),
    rest = all ? raw : raw.slice(0, Math.max(3, FOLD - row.length));
  return (
    <section className={s.shelfBox}>
      <h2>{x.shelfH(got)}</h2>
      <p>{x.shelfP}</p>
      <div className={s.shelf}>
        {row.map((r) => {
          const p = BY.get(r.id),
            name = p ? short(pickL(p.name, l)) : r.name,
            m = modelOf(r.id);
          return (
            <button
              type="button"
              key={r.id}
              className={u.press}
              style={toneOf(r.id)}
              data-got={wait(r.id) ? undefined : ""}
              data-hit={hit(r.id) || undefined}
              disabled={!r.areaId}
              onClick={() => onStamp(r)}
            >
              <span className={s.fig}>
                {m ? (
                  <>
                    <Fig id={m} raw />
                    <Fig id={m} className={s.paint} />
                  </>
                ) : (
                  <span className={s.pic}>
                    <Photo src={photoOf(r.id)} name={name} tone="var(--c)" />
                  </span>
                )}
              </span>
              <b data-long={fitN(name) > 7.6 || undefined}>{name}</b>
            </button>
          );
        })}
        {rest.map((id) => {
          const name = short(pickL(BY.get(id)!.name, l));
          return (
            <button
              type="button"
              key={id}
              className={u.press}
              aria-label={`${name}, ${v.empty}`}
              onClick={() => onGoal(id)}
            >
              <span className={s.fig}>
                <Fig id={id} raw />
              </span>
              <b data-long={fitN(name) > 7.6 || undefined}>{name}</b>
            </button>
          );
        })}
      </div>
      {!all && (
        <button type="button" className={u.text} onClick={() => setAll(true)}>
          {v.showAll(stamps.length + raw.length)}
        </button>
      )}
    </section>
  );
}

/** 도장 찍은 곳 (최근 것 먼저) */
function Visited({ stamps, onStamp }: Pick<TrailProps, "stamps" | "onStamp">) {
  const { l, v } = useUi(),
    x = useLx();
  const [all, setAll] = useState(false);
  const [year] = useState(() => new Date().getFullYear());
  if (!stamps.length) return null;
  return (
    <div className={s.seen}>
      <h2>{x.allStamps}</h2>
      <ul>
        {(all ? stamps : stamps.slice(0, 6)).map((r) => {
          const p = BY.get(r.id),
            name = p ? pickL(p.name, l) : r.name,
            d = r.at ? new Date(r.at) : null;
          return (
            <li key={r.id}>
              <button
                type="button"
                className={u.press}
                disabled={!r.areaId}
                onClick={() => onStamp(r)}
              >
                <span className={s.round}>
                  <Photo
                    src={photoOf(r.id)}
                    name={name}
                    tone="var(--c, var(--jjok))"
                  />
                </span>
                <b>{name}</b>
                {d && (
                  <span>{`${d.getFullYear() === year ? "" : `${d.getFullYear()}.`}${d.getMonth() + 1}.${d.getDate()}`}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {!all && stamps.length > 6 && (
        <button type="button" className={u.text} onClick={() => setAll(true)}>
          {v.showAll(stamps.length)}
        </button>
      )}
    </div>
  );
}

export function Net({ me, stamps, onStamp }: TrailProps) {
  const { l } = useUi(),
    x = useLx();
  const [at, setAt] = useState("");
  const got = new Set(stamps.map((r) => r.areaId)),
    now = at ? getArea(at) : null;
  const nm = (id: string) => areaHead(pickL(getArea(id).name, l));
  const open = () =>
    me.toMap(
      () =>
        void window.dispatchEvent(
          new CustomEvent("kqm-focus", { detail: areaCenter(at) }),
        ),
    );
  return (
    <section className={s.net}>
      <div>
        <div
          className={s.tell}
          aria-live="polite"
          style={
            now
              ? ({ "--c": CITY_HUE[cityOf(now)] } as CSSProperties)
              : undefined
          }
        >
          {now ? (
            <>
              <p>
                <b>{nm(at)}</b>{" "}
                {got.has(at)
                  ? x.netGot
                  : CITIES.find((c) => c.id === cityOf(now))!.name[l]}
              </p>
              <button type="button" className={u.press} onClick={open}>
                {x.openArea}
              </button>
            </>
          ) : (
            <p>{x.netP}</p>
          )}
        </div>
        <div className={s.lines}>
          {CITIES.map((c) => {
            const list = AREAS.filter((a) => cityOf(a) === c.id).map(
              (a) => a.id,
            );
            return (
              <div
                key={c.id}
                style={{ "--c": CITY_HUE[c.id] } as CSSProperties}
              >
                <h2>
                  {c.name[l]}{" "}
                  <span>
                    {x.netN(
                      list.length,
                      list.filter((id) => got.has(id)).length,
                    )}
                  </span>
                </h2>
                <Snake
                  list={list}
                  got={got}
                  at={at}
                  pick={setAt}
                  name={nm}
                  seen={x.netGot}
                />
              </div>
            );
          })}
        </div>
      </div>
      <Visited stamps={stamps} onStamp={onStamp} />
    </section>
  );
}

/** 지역들을 한 줄로 잇고, 줄 끝에서 둥글게 돌아 다음 줄로 */
function Snake({
  list,
  got,
  at,
  pick,
  name,
  seen,
}: {
  list: string[];
  got: Set<string | undefined>;
  at: string;
  pick: (id: string) => void;
  name: (id: string) => string;
  seen: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(
      ([e]) => e.contentRect.width && setW(Math.round(e.contentRect.width)),
    );
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const H = 48,
    n = Math.max(5, Math.floor((W - 24) / 46)),
    g = (W - 60) / (n - 1),
    rows = Math.ceil(list.length / n);
  const pos = (i: number) => {
    const r = Math.floor(i / n),
      k = i % n;
    return [30 + (r % 2 ? n - 1 - k : k) * g, 24 + r * H];
  };
  const d = list
    .map((_, i) =>
      i && i % n === 0
        ? `a${H / 2} ${H / 2} 0 0 ${Math.floor(i / n) % 2 ? 1 : 0} 0 ${H}`
        : `${i ? "L" : "M"}${pos(i)
            .map((q) => q.toFixed(1))
            .join(" ")}`,
    )
    .join("");
  return (
    <div ref={box} className={s.snake} style={{ height: W ? rows * H : 96 }}>
      {W > 0 && (
        <>
          <svg width={W} height={rows * H} aria-hidden="true">
            <path d={d} />
          </svg>
          {list.map((id, i) => {
            const [a, b] = pos(i);
            return (
              <button
                type="button"
                key={id}
                style={{ left: a, top: b }}
                data-got={got.has(id) || undefined}
                aria-pressed={id === at}
                aria-label={got.has(id) ? `${name(id)}, ${seen}` : name(id)}
                onClick={() => pick(id)}
              >
                <i />
              </button>
            );
          })}
        </>
      )}
    </div>
  );
}

const DAY = 864e5,
  KST = 9 * 3600e3;
export function Week({ stamps, onStamp }: TrailProps) {
  const { l, v } = useUi(),
    x = useLx();
  const [today] = useState(() => Math.floor((Date.now() + KST) / DAY));
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = today - 6 + i,
      dt = new Date(d * DAY),
      sun = sunOf(dt.getUTCMonth() + 1);
    const list = stamps
      .filter((r) => r.at && Math.floor((r.at + KST) / DAY) === d)
      .map((r) => ({
        r,
        t: inDay(Math.floor(((r.at! + KST) % DAY) / 6e4), sun),
      }))
      .sort((a, b) => a.t - b.t);
    return { d, wd: x.wd[dt.getUTCDay()], sun, list };
  });
  const [at, setAt] = useState(() => {
    const k = days.findLastIndex((q) => q.list.length);
    return k < 0 ? 6 : k;
  });
  const now = days[at];
  return (
    <section className={s.sky}>
      <h2>{x.weekH}</h2>
      <div className={s.week} role="group" aria-label={x.weekH}>
        {days.map((q, i) => {
          const span = q.sun.to - q.sun.from,
            stops = Array.from(
              { length: 9 },
              (_, k) =>
                `${glow(q.sun.from + (span * k) / 8, q.sun)} ${(k * 12.5).toFixed(1)}%`,
            ).join(",");
          return (
            <button
              type="button"
              key={q.d}
              aria-pressed={i === at}
              aria-label={x.weekDay(q.wd, q.list.length)}
              data-off={!q.list.length || undefined}
              onClick={() => {
                setAt(i);
                if (q.list.length) glideSky(q.list[0].t);
              }}
            >
              <i style={{ background: `linear-gradient(${stops})` }}>
                {q.list.map(({ r, t }) => (
                  <u
                    key={r.id}
                    style={{ top: `${8 + ((t - q.sun.from) / span) * 84}%` }}
                  />
                ))}
              </i>
              <b>{q.wd}</b>
            </button>
          );
        })}
      </div>
      <div className={s.that} aria-live="polite">
        {now.list.length ? (
          now.list.map(({ r, t }) => {
            const p = BY.get(r.id);
            return (
              <button
                type="button"
                key={r.id}
                className={u.press}
                disabled={!r.areaId}
                onClick={() => onStamp(r)}
              >
                <b>{p ? short(pickL(p.name, l)) : r.name}</b> {v.clock(t)}
              </button>
            );
          })
        ) : (
          <p>{x.weekNone}</p>
        )}
      </div>
      <Visited stamps={stamps} onStamp={onStamp} />
    </section>
  );
}
