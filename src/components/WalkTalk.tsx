"use client";
/** 걸어보기: 가까운 사람에게 말 걸기 (머리 위 말풍선·단추 → 대화 창)와 고른 곳까지의 길잡이 */
import { useEffect, useRef, useState } from "react";
import { answer, ASK, bearing, bye, far, hello, meters, TOPIC_ICON, TOPICS, walkMin, WHO, whoOf, type TalkAnswer, type TalkItem, type TalkTopic, type TalkWorld, type Who } from "@/lib/streetTalk";
import s from "./WalkTalk.module.css";

type L = "ko" | "en" | "zh" | "ja";
const T = {
  talk: { ko: "말 걸기", en: "Talk", zh: "搭话", ja: "話しかける" },
  more: { ko: "다른 데는요?", en: "Anywhere else?", zh: "还有别的吗？", ja: "他には？" },
  bye: { ko: "고마워요!", en: "Thank you!", zh: "谢谢！", ja: "ありがとう！" },
  go: { ko: "길 안내", en: "Guide me", zh: "带路", ja: "案内" },
  card: { ko: "자세히 보기", en: "Details", zh: "查看详情", ja: "詳しく見る" },
  close: { ko: "대화 끝내기", en: "End conversation", zh: "结束对话", ja: "会話を終える" },
  stop: { ko: "길 안내 끝내기", en: "Stop guiding", zh: "结束带路", ja: "案内を終える" },
  arrive: { ko: "도착했어요!", en: "You're here!", zh: "到了！", ja: "到着！" },
  min: { ko: (n: number) => `${n}분`, en: (n: number) => `${n} min`, zh: (n: number) => `${n}分钟`, ja: (n: number) => `${n}分` },
  you: { ko: "나", en: "You", zh: "我", ja: "自分" },
};
export interface Geo {
  lat: number;
  lon: number;
  /** 카메라가 보는 쪽 (북쪽에서 시계 방향 라디안) */
  cam: number;
}
interface Props {
  locale: L;
  near: () => { kind: string; seed: number } | null;
  head: () => { x: number; y: number } | null;
  start: () => boolean;
  end: () => void;
  talking: () => boolean;
  speak: (on: boolean) => void;
  geo: () => Geo | null;
  world: () => TalkWorld;
  /** 쿠폰 줍기 단추가 떠 있으면 자리를 비켜 줌 */
  busy: () => boolean;
  onOpen: (on: boolean) => void;
  onCard: (i: TalkItem) => void;
  onGo: (i: TalkItem) => void;
}
interface Line {
  say: string;
  items: TalkItem[];
  more: TalkTopic | null;
  /** 내가 물은 말 */
  ask?: string;
}

export function WalkTalk(p: Props) {
  const { locale: l } = p;
  const [who, setWho] = useState<{ who: Who; seed: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [line, setLine] = useState<Line | null>(null);
  const [n, setN] = useState(0); // 보여 준 글자 수
  const [used, setUsed] = useState<TalkTopic[]>([]);
  const fn = useRef(p);
  const mark = useRef<HTMLButtonElement>(null);
  const said = useRef(new Set<string>());
  const met = useRef(new Set<number>());
  const count = useRef(0);
  const leave = useRef(0);
  const talk = useRef({ who, open, line });
  useEffect(() => {
    fn.current = p;
    talk.current = { who, open, line };
  });

  // 가까운 사람 찾기 (0.15초마다). 말풍선은 매 프레임 머리를 따라감
  useEffect(() => {
    const h = window.setInterval(() => {
      const c = talk.current;
      if (c.open) {
        if (!fn.current.talking() && !leave.current) finish();
        return;
      }
      const q = fn.current.busy() ? null : fn.current.near();
      setWho((o) => (q ? (o && o.seed === q.seed ? o : { who: whoOf(q.kind), seed: q.seed }) : null));
    }, 150);
    let raf = 0;
    const move = () => {
      raf = requestAnimationFrame(move);
      const m = mark.current;
      if (!m) return;
      const at = fn.current.head();
      m.style.opacity = at ? "1" : "0";
      if (at) m.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%)`;
    };
    raf = requestAnimationFrame(move);
    return () => {
      window.clearInterval(h);
      cancelAnimationFrame(raf);
      window.clearTimeout(leave.current);
    };
  }, []);

  function finish() {
    window.clearTimeout(leave.current);
    leave.current = 0;
    fn.current.end();
    setOpen(false);
    setLine(null);
    setUsed([]);
    setWho(null);
    fn.current.onOpen(false);
  }
  const speak = (x: Line) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setN(calm ? x.say.length : 0);
    setLine(x);
    fn.current.speak(true);
  };
  const begin = () => {
    const w = talk.current.who;
    if (!w || talk.current.open || !p.start()) return;
    const again = met.current.has(w.seed);
    met.current.add(w.seed);
    said.current.clear();
    setOpen(true);
    p.onOpen(true);
    speak({ say: hello(p.world(), w.who, Math.floor(w.seed * 97) + count.current++, again), items: [], more: null });
  };
  const ask = (t: TalkTopic, more = false) => {
    const w = talk.current.who,
      g = p.geo();
    if (!w || !g || leave.current) return;
    const a: TalkAnswer = answer(t, p.world(), g, said.current, count.current++, w.seed);
    setUsed((u) => (u.includes(t) ? u : [...u, t]));
    speak({ ...a, more: a.more ? t : null, ask: more ? T.more[l] : ASK[t][l] });
  };
  const thanks = () => {
    if (leave.current) return finish();
    const w = talk.current.who;
    if (!w) return finish();
    speak({ say: bye(l, w.who, count.current++), items: [], more: null, ask: T.bye[l] });
    leave.current = window.setTimeout(finish, 1500);
  };

  // 한 글자씩 말하기 (화면이 느려도 말은 제 속도로: 지난 시간만큼 한꺼번에)
  const len = line?.say.length ?? 0;
  const done = n >= len;
  useEffect(() => {
    if (!open || !line) return;
    if (done) {
      fn.current.speak(false);
      return;
    }
    const from = performance.now(),
      step = l === "en" ? 19 : 34;
    const h = window.setInterval(() => {
      let left = performance.now() - from,
        i = 0;
      while (i < line.say.length && left > 0) left -= /[.!?。！？,、]/.test(line.say[i++]) ? 150 : step;
      setN((x) => Math.max(x, i));
    }, 34);
    return () => window.clearInterval(h);
  }, [open, line, done, l]);

  // 자판: F 말 걸기, 1~6 물어보기, 0·Enter 고마워요
  const key = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    key.current = (e) => {
      const el = e.target as HTMLElement | null;
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || (el && /INPUT|TEXTAREA/.test(el.tagName))) return;
      if (!open) {
        if (e.code === "KeyF" && who) begin();
        return;
      }
      const t = TOPICS[Number(e.key) - 1];
      if (t) ask(t);
      else if (e.key === "0") thanks();
    };
  });
  useEffect(() => {
    const k = (e: KeyboardEvent) => key.current(e);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  if (!open)
    return who ? (
      <>
        <button ref={mark} className={s.mark} onClick={begin} tabIndex={-1} aria-hidden>
          💬
        </button>
        <button className={s.start} onClick={begin}>
          <span className={s.startWho}>{WHO[who.who][l]}</span>
          <em>{T.talk[l]}</em>
          <kbd aria-hidden>F</kbd>
        </button>
      </>
    ) : null;
  if (!who || !line) return null;
  const g = done && line.items.length ? p.geo() : null;
  return (
    <section className={s.box} role="dialog" aria-label={WHO[who.who][l]}>
      <header className={s.name}>
        <b>{WHO[who.who][l]}</b>
        <button className={s.x} onClick={finish} aria-label={T.close[l]} title={T.close[l]}>
          ✕
        </button>
      </header>
      {line.ask && (
        <p className={s.ask}>
          <span className={s.hide}>{T.you[l]}: </span>
          {line.ask}
        </p>
      )}
      <p className={s.say} onClick={() => setN(len)}>
        <span aria-hidden>
          {line.say.slice(0, n)}
          <i>{line.say.slice(n)}</i>
        </span>
        <span className={s.hide} aria-live="polite">
          {line.say}
        </span>
      </p>
      {g && (
        <ul className={s.items}>
          {line.items.map((i) => {
            const m = meters(g, i);
            return (
              <li key={i.id}>
                <button className={s.item} onClick={() => (finish(), p.onCard(i))} title={T.card[l]}>
                  <span aria-hidden>{i.icon}</span>
                  <span className={s.itemTx}>
                    <b>{i.name}</b>
                    {i.note && <small>{i.note}</small>}
                  </span>
                  <span className={s.dist}>
                    <svg viewBox="0 0 12 12" aria-hidden style={{ transform: `rotate(${(((bearing(g, i) - g.cam) * 180) / Math.PI).toFixed(0)}deg)` }}>
                      <path d="M6 0.8 10.6 11 6 8.4 1.4 11Z" />
                    </svg>
                    {far(m)}
                  </span>
                </button>
                <button className={s.go} onClick={() => (finish(), p.onGo(i))}>
                  {T.go[l]}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className={`${s.asks} ${line.items.length ? s.row : ""}`}>
        {line.more && done && (
          <button className={s.moreBtn} onClick={() => ask(line.more!, true)}>
            {T.more[l]}
          </button>
        )}
        {TOPICS.map((t) => (
          <button key={t} className={used.includes(t) ? s.used : ""} onClick={() => ask(t)}>
            <span aria-hidden>{TOPIC_ICON[t]}</span> {ASK[t][l]}
          </button>
        ))}
        <button className={s.thanks} onClick={thanks}>
          👋 {T.bye[l]}
        </button>
      </div>
    </section>
  );
}

/** 고른 곳까지: 방향 화살표와 남은 거리 (걷는 동안) */
export function WalkGoal({ goal, geo, locale: l, onClose }: { goal: { name: string; lat: number; lon: number }; geo: () => Geo | null; locale: L; onClose: () => void }) {
  const [g, setG] = useState<Geo | null>(null);
  const [near, setNear] = useState(false);
  const fn = useRef({ geo, onClose });
  useEffect(() => {
    fn.current = { geo, onClose };
  });
  useEffect(() => {
    const h = window.setInterval(() => {
      const q = fn.current.geo();
      setG(q);
      if (q && meters(q, goal) < 22) setNear(true);
    }, 160);
    return () => window.clearInterval(h);
  }, [goal]);
  useEffect(() => {
    if (!near) return;
    const h = window.setTimeout(() => fn.current.onClose(), 4500);
    return () => window.clearTimeout(h);
  }, [near]);
  if (!g) return null;
  const m = meters(g, goal);
  return (
    <div className={`${s.goal} ${near ? s.here : ""}`}>
      {near ? (
        <span aria-hidden>🚩</span>
      ) : (
        <svg viewBox="0 0 12 12" aria-hidden style={{ transform: `rotate(${(((bearing(g, goal) - g.cam) * 180) / Math.PI).toFixed(0)}deg)` }}>
          <path d="M6 0.8 10.6 11 6 8.4 1.4 11Z" />
        </svg>
      )}
      <b>{goal.name}</b>
      <span className={s.goalFar}>{near ? T.arrive[l] : `${far(m)} · ${T.min[l](walkMin(m))}`}</span>
      <button onClick={onClose} aria-label={T.stop[l]} title={T.stop[l]}>
        ✕
      </button>
    </div>
  );
}
