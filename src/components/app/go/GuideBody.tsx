"use client";
// '가는 방법' 안내 한 편. 관광정보 탭의 자세히 화면(GoList)과 따로 여는 쪽(GoPage)이 같이 씀
// 글은 all.ts, 숫자는 facts.ts. 공항 편만 터미널과 동네를 고름
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import site from "@/data/site.json";
import { calm } from "../motion";
import { Seg } from "../Seg";
import { useUi } from "../uiText";
import u from "../ui.module.css";
import { GO_TEXT } from "./all";
import { BUS, BUS_FARE, busOf, GO_IDS, HOODS, RAIL, SITE_URL, TAXI, TERMS, type GoId, type Hood, type Site, type Term, type Zone } from "./facts";
import { HM, WON } from "./fmt";
import { GO_LIST, goPath } from "./list";
import { setTerm, useTerm } from "./term";
import type { GoText, Way } from "./types";
import g from "./Go.module.css";

/** 맨 끝 공식 안내에 더 넣을 곳 */
const EXTRA: Record<GoId, Site[]> = { airport: ["icn", "lug"], busan: [], east: [], jeju: ["cju"] };

export default function GuideBody({ id, map, other }: { id: GoId; /** 지도 열기 단추 */ map: (label: string) => ReactNode; /** 다른 안내로 가는 줄 */ other: (id: GoId, className: string, inside: ReactNode) => ReactNode }) {
  const { l } = useUi(), T = GO_TEXT[l], x = T.ui, t = useTerm(), key = useId();
  const root = useRef<HTMLDivElement>(null);
  const air = id === "airport", d = T.guide[id](t), most = Math.max(...d.ways.map((w) => w.min[1]));
  const jump = (w: string) => {
    const el = root.current?.querySelector<HTMLElement>(`[data-way="${w}"]`);
    el?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
    el?.focus({ preventScroll: true });
  };
  return (
    <div ref={root} className={g.go} data-go={id}>
      <h2>{d.title}</h2>
      <p>{d.lead}</p>
      {air && (
        <>
          <h3 id={`${key}t`} className={g.h}>
            {x.termH}
          </h3>
          <div className={g.term}>
            <Seg label={x.termH} value={t} items={TERMS.map((k) => ({ k, n: x.term[k] }))} onPick={setTerm} />
          </div>
          <p>{x.termWho[t]}</p>
          <p className={u.fine}>{x.termMove}</p>
          <Hoods x={x} t={t} won={WON[l]} hm={HM[l]} />
        </>
      )}

      <h3 className={g.h}>{x.compare}</h3>
      <ul className={g.cmp}>
        {d.ways.map((w) => (
          <li key={w.id}>
            <button type="button" className={u.press} onClick={() => jump(w.id)}>
              <b>{w.name}</b>
              <span>{w.time}</span>
              <i aria-hidden="true" style={{ "--a": w.min[0] / most, "--b": w.min[1] / most } as CSSProperties} />
              <span>{w.fare}</span>
            </button>
          </li>
        ))}
      </ul>

      {d.ways.map((w) => (
        <section key={w.id} className={g.way} data-way={w.id} tabIndex={-1} aria-label={w.name}>
          <h3 className={g.h}>{w.name}</h3>
          <p className={g.big}>
            <b>{w.time}</b>
            <span>{w.fare}</span>
          </p>
          <p>{w.fit}</p>
          <Rows rows={w.facts} />
          <ol className={g.steps}>
            {w.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {air && w.id === "taxi" && <Zones x={x} won={WON[l]} />}
          {w.notes?.map((n) => (
            <p key={n} className={g.note}>
              {n}
            </p>
          ))}
          {air && w.id === "bus" && <AllBus x={x} t={t} />}
          <Official x={x} list={w.sites} />
        </section>
      ))}

      {d.after.map((a) => (
        <section key={a.h} className={g.way}>
          <h3 className={g.h}>{a.h}</h3>
          <Rows rows={a.rows} wide />
        </section>
      ))}

      <div className={`${u.acts} ${g.acts}`}>
        {map(x.openMap[id])}
        <Share x={x} url={`${site.site}${goPath(l, id)}`} title={d.title} />
      </div>
      <p className={u.fine}>{x.asOf}</p>
      {EXTRA[id].length > 0 && <Official x={x} list={EXTRA[id]} />}

      <h3 className={g.h}>{x.othersH}</h3>
      <ul className={g.others}>
        {GO_IDS.filter((k) => k !== id).map((k) => (
          <li key={k}>
            {other(
              k,
              u.press,
              <>
                <b>{GO_LIST[l].row[k][0]}</b>
                <span>{GO_LIST[l].row[k][1]}</span>
              </>,
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

type Ui = GoText["ui"];
type Won = (n: number) => string;

const Rows = ({ rows, wide }: { rows: Way["facts"]; wide?: boolean }) => (
  <dl className={`${g.rows} ${wide ? g.wide : ""}`}>
    {rows.map(([k, v]) => (
      <div key={k}>
        <dt>{k}</dt>
        <dd>{v}</dd>
      </div>
    ))}
  </dl>
);
const Official = ({ x, list }: { x: Ui; list: Site[] }) => (
  <p className={g.sites}>
    <span>{x.officialH}</span>
    {list.map((k) => (
      <a key={k} href={SITE_URL[k]} target="_blank" rel="noopener noreferrer">
        {x.site[k]}
      </a>
    ))}
  </p>
);

/** 동네를 고르면 탈 열차와 버스가 나옴 */
function Hoods({ x, t, won, hm }: { x: Ui; t: Term; won: Won; hm: Won }) {
  const [pick, setPick] = useState<Hood>("myeongdong"), h = HOODS.find((k) => k.id === pick)!;
  const bus = (no: string) => {
    const b = busOf(no), [p, a, z] = b[t];
    return (
      <div key={no} className={g.ride}>
        <b>{x.busNo(no)}</b>
        <p>
          {[x.plat(t, p), won(b.k ? BUS_FARE.k : BUS_FARE.al)].join(x.comma)}
          <br />
          {x.hours(a, z)}
        </p>
        <p className={u.fine}>{x.stops[no]}</p>
      </div>
    );
  };
  return (
    <>
      <h3 className={g.h}>{x.hoodH}</h3>
      <p>{x.hoodP}</p>
      <div className={g.chips} role="group" aria-label={x.hoodH}>
        {HOODS.map((k) => (
          <button type="button" key={k.id} aria-pressed={k.id === pick} onClick={() => setPick(k.id)}>
            {x.hood[k.id]}
          </button>
        ))}
      </div>
      <div className={g.rides} aria-live="polite">
        <div className={g.ride}>
          <b>{x.rail}</b>
          <p>
            {x.railTo(x.hub[h.hub], hm(RAIL.local.to[h.hub][t][0]), won(RAIL.local.to[h.hub][t][1]))}
            <br />
            {x.then[h.id]}
          </p>
          {h.hub === "seoul" && <p className={u.fine}>{x.express(hm(RAIL.express[t].min), won(RAIL.express.fare))}</p>}
        </div>
        {h.bus.map(bus)}
        {h.night && <h4>{x.night}</h4>}
        {h.night?.map(bus)}
      </div>
    </>
  );
}

function Zones({ x, won }: { x: Ui; won: Won }) {
  return (
    <table className={g.zones}>
      <caption>{x.zoneH}</caption>
      <thead>
        <tr>
          <td />
          {x.taxiCar.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(Object.keys(TAXI.zone) as Zone[]).map((z) => (
          <tr key={z}>
            <th scope="row">{x.zone[z]}</th>
            {TAXI.zone[z].map((n) => (
              <td key={n}>{won(n)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const AllBus = ({ x, t }: { x: Ui; t: Term }) => (
  <details className={g.all}>
    <summary>{x.allBus}</summary>
    <ul>
      {BUS.map((b) => (
        <li key={b.no}>
          <b>{b.no}</b>
          <span>
            {x.stops[b.no]}
            <small>
              {x.plat(t, b[t][0])}
              <br />
              {x.hours(b[t][1], b[t][2])}
            </small>
          </span>
        </li>
      ))}
    </ul>
  </details>
);

/** 보내기 창이 있으면 그것으로, 없으면 주소 복사 */
function Share({ x, url, title }: { x: Ui; url: string; title: string }) {
  const [done, setDone] = useState(false), timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      return;
    }
    setDone(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 2400);
  };
  return (
    <button
      type="button"
      className={`${u.cta} ${u.line2}`}
      onClick={() => ("share" in navigator && matchMedia("(pointer: coarse)").matches ? void navigator.share({ title, url }).catch((e: Error) => e.name !== "AbortError" && void copy()) : void copy())}
    >
      <span role="status">{done ? x.copied : x.share}</span>
    </button>
  );
}
