"use client";
/** 걸어보기: 쿠폰 나눠 주는 사람과 가위바위보 (이기면, 또는 세 번 지면 받음). 받는 몸짓은 SceneController.giftDrop */
import { useEffect, useRef, useState } from "react";
import { GIVER, giftLine, HANDS, judge, luckOf } from "@/lib/giftTalk";
import { bearing, far, meters, type TalkItem } from "@/lib/streetTalk";
import { Say, useSpeech } from "./Speech";
import type { Geo } from "./WalkTalk";
import s from "./WalkTalk.module.css";
import g from "./WalkGift.module.css";

type L = "ko" | "en" | "zh" | "ja";
interface Props {
  locale: L;
  /** 이미 받은 사람 */
  again: boolean;
  prize: "coupon" | "luck";
  speak: (on: boolean) => void;
  /** 손에서 손으로 받음 (끝나면 무엇을 받았는지) */
  gift: () => Promise<"coupon" | "luck">;
  /** 행운 쪽지에 적을 가까운 명소 */
  lucky: () => TalkItem | null;
  geo: () => Geo | null;
  close: string;
  onClose: () => void;
  onGo: (i: TalkItem) => void;
}
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function WalkGift(p: Props) {
  const { locale: l, prize } = p;
  const [at] = useState(() => Math.floor(Math.random() * 97)); // 말·운세 고르기
  const [say, setSay] = useState(() => giftLine(p.again ? "again" : "hello", l, at, prize));
  const [step, setStep] = useState<"ask" | "roll" | "give" | "luck" | "bye">(p.again ? "bye" : "ask");
  const [duel, setDuel] = useState<{ me: number; you: number; r: number; k: number } | null>(null);
  const [place, setPlace] = useState<TalkItem | null>(null);
  const lost = useRef(0);
  const wait = useRef<number[]>([]);
  const live = useRef(true);
  const talk = useSpeech(say, l, p.speak);
  const fn = useRef(p);
  useEffect(() => {
    fn.current = p;
  });
  useEffect(() => {
    live.current = true;
    fn.current.speak(true);
    const w = wait.current;
    return () => {
      live.current = false;
      w.forEach((h) => window.clearTimeout(h));
    };
  }, []);
  const later = (ms: number, f: () => void) => void wait.current.push(window.setTimeout(f, ms));
  const tell = (t: string) => {
    talk.start(t);
    setSay(t);
  };

  const give = async () => {
    setStep("give");
    const r = await fn.current.gift();
    if (!live.current) return;
    if (r === "coupon") {
      tell(giftLine("coupon", l, at));
      later(1900, () => fn.current.onClose());
      return;
    }
    setPlace(fn.current.lucky());
    setDuel(null);
    setStep("luck");
    tell(`“${luckOf(l, at)}”`);
  };
  const play = (me: number) => {
    if (step !== "ask") return;
    const you = Math.floor(Math.random() * 3), r = judge(me, you), k = (duel?.k ?? 0) + 1;
    setStep("roll");
    setDuel({ me: 1, you: 1, r: 9, k });
    tell(GIVER.call[l]);
    later(calm() ? 250 : 1050, () => {
      setDuel({ me, you, r, k });
      if (r < 0) lost.current++;
      const end = r > 0 || lost.current > 2;
      tell(giftLine(r > 0 ? "win" : end ? "pity" : r ? (lost.current > 1 ? "last" : "lose") : "draw", l, at + k, prize));
      if (end) later(1500, () => void give());
      else later(350, () => setStep("ask"));
    });
  };
  const bye = () => {
    if (step === "give") return;
    if (step !== "ask") return p.onClose();
    setStep("bye");
    setDuel(null);
    tell(giftLine("bye", l, at));
    later(1400, () => fn.current.onClose());
  };
  // 자판: 1~3 내기, 0 다음에요
  const key = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    key.current = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (e.key === "0") bye();
      else if (n > 0 && n < 4) play(n - 1);
    };
  });
  useEffect(() => {
    const k = (e: KeyboardEvent) => key.current(e);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const geo = place && talk.done ? p.geo() : null;
  return (
    <section className={s.box} role="dialog" aria-label={GIVER.who[l]}>
      <header className={s.name}>
        <b>{GIVER.who[l]}</b>
        <button className={s.x} onClick={p.onClose} aria-label={p.close} title={p.close}>
          ✕
        </button>
      </header>
      {duel && (
        <div className={`${g.duel} ${duel.r === 9 ? g.roll : ""}`} key={duel.k + (duel.r === 9 ? "r" : "s")}>
          <span className={duel.r === 1 ? g.up : ""}>
            <i aria-label={duel.r === 9 ? undefined : HANDS[duel.me].name[l]}>{HANDS[duel.me].icon}</i>
            {GIVER.you[l]}
          </span>
          <span className={`${g.you} ${duel.r === -1 ? g.up : ""}`}>
            <i aria-label={duel.r === 9 ? undefined : HANDS[duel.you].name[l]}>{HANDS[duel.you].icon}</i>
            {GIVER.who[l]}
          </span>
        </div>
      )}
      <Say say={say} n={talk.n} onSkip={talk.all} />
      {geo && place && (
        <ul className={s.items}>
          <li>
            <span className={s.item}>
              <span aria-hidden>{place.icon}</span>
              <span className={s.itemTx}>
                <small>{GIVER.place[l]}</small>
                <b>{place.name}</b>
              </span>
              <span className={s.dist}>
                <svg viewBox="0 0 12 12" aria-hidden style={{ transform: `rotate(${(((bearing(geo, place) - geo.cam) * 180) / Math.PI).toFixed(0)}deg)` }}>
                  <path d="M6 0.8 10.6 11 6 8.4 1.4 11Z" />
                </svg>
                {far(meters(geo, place))}
              </span>
            </span>
            <button className={s.go} onClick={() => p.onGo(place)}>
              {{ ko: "길 안내", en: "Guide me", zh: "带路", ja: "案内" }[l]}
            </button>
          </li>
        </ul>
      )}
      {(step === "ask" || step === "roll") && (
        <div className={g.hands}>
          {HANDS.map((h, i) => (
            <button key={i} onClick={() => play(i)} disabled={step === "roll"}>
              <i aria-hidden>{h.icon}</i>
              {h.name[l]}
            </button>
          ))}
        </div>
      )}
      {step !== "give" && step !== "roll" && (
        <div className={s.asks}>
          <button className={s.thanks} onClick={bye}>
            👋 {(step === "ask" ? GIVER.later : GIVER.thanks)[l]}
          </button>
        </div>
      )}
    </section>
  );
}
