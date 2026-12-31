"use client";
// 첫 화면(하늘): 경복궁 앞에 지금 서울 시각의 하늘이 뜸. 해를 끌면 그림도 권하는 곳도 바뀜.
// 그림 여섯 장은 우리 걸어보기 화면에서 뽑음(public/looks/sky). 첫 방문에만 뜨는 규칙은 처음 인트로와 같음(lib/introGate.ts)
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LOCALES, type Locale } from "@/lib/i18n";
import { PLACES, type Place } from "@/lib/places";
import { AppSoon } from "../AppSoon";
import { pickL } from "../appText";
import { calm, OUT, play } from "../motion";
import { Seg } from "../Seg";
import { Logo } from "../Logo";
import u from "../ui.module.css";
import { Arc } from "./Arc";
import { ground, inDay, MOMENT_PLACE, momentAt, SCENES, seoulNow, sunOf, weights } from "./sky";
import { LX } from "./text";
import s from "./First.module.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const LANG: Record<Locale, string> = { ko: "한국어", en: "EN", zh: "中文", ja: "日本語" };
/** 언어를 바꿔 화면이 새로 그려져도 보던 시각에서 이어지게 */
let keep: number | null = null;

export default function First({ locale, ask, base, onIdle, onLeave }: { locale: Locale; ask: boolean; base: string; onIdle: () => void; onLeave: (to: "map" | "login", p?: Place) => void }) {
  const x = LX[locale];
  const router = useRouter();
  const [day] = useState(() => (typeof window === "undefined" ? { min: 440, month: 12, dow: 0 } : seoulNow()));
  // 서버가 만든 첫 그림은 해 뜰 때. 화면이 켜지면 지금 시각까지 해가 흘러감
  const sun = sunOf(ask ? 12 : day.month);
  const [t, setT] = useState(keep ?? 440);
  const [live, setLive] = useState(false); // 지금 시각에 서 있음
  const [touched, setTouched] = useState(keep != null);
  const [gone, setGone] = useState(false);
  const raf = useRef(0), idle = useRef(0);
  const moment = momentAt(t, sun, day.dow), place = PLACES.find((p) => p.id === MOMENT_PLACE[moment]), w = weights(t, sun);
  const name = place ? pickL(place.name, locale).replace(/\s*[(（].*$/, "") : "";

  const wait = useCallback(() => {
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(onIdle, 4200); // 해를 놓고 가만히 있을 때 뒤에서 지도를 준비
  }, [onIdle]);
  useEffect(() => {
    if (ask) return;
    if (keep != null) {
      wait();
      return () => window.clearTimeout(idle.current);
    }
    const S = sunOf(day.month), to = inDay(day.min, S), t0 = performance.now(), from = S.from, D = calm() ? 1 : 1700;
    const go = (n: number) => {
      const k = Math.min(1, Math.max(0, (n - t0) / D)), e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
      setT(from + (to - from) * e);
      if (k < 1) raf.current = requestAnimationFrame(go);
      else setLive(to === (day.min < 240 ? day.min + 1440 : day.min));
    };
    raf.current = requestAnimationFrame(go);
    wait();
    return () => {
      cancelAnimationFrame(raf.current);
      window.clearTimeout(idle.current);
    };
  }, [ask, day, wait]);
  const drag = (n: number) => {
    cancelAnimationFrame(raf.current);
    keep = n;
    setLive(false);
    setTouched(true);
    setT(n);
    wait();
  };
  // 때가 바뀌면 글이 새로 올라옴
  const say = useRef<HTMLHeadingElement>(null), was = useRef(moment);
  useEffect(() => {
    if (was.current !== moment && say.current) play(say.current, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: OUT });
    was.current = moment;
  }, [moment]);
  const leave = (to: "map" | "login", p?: Place) => {
    if (gone) return;
    keep = null;
    window.clearTimeout(idle.current);
    setGone(true);
    onLeave(to, p);
  };
  return (
    <div className={`${s.first} ${ask ? s.ask : ""} ${gone ? s.gone : ""}`} role="region" aria-label={x.firstLabel} inert={gone} style={{ "--g": ground(t, sun) } as React.CSSProperties}>
      <div className={s.scene} aria-hidden="true">
        {SCENES.map((n, i) => (
          <picture key={n} style={{ opacity: w[i] }}>
            <source media="(min-aspect-ratio: 7/10)" srcSet={`${BASE}/looks/sky/w-${n}.webp`} />
            <img src={`${BASE}/looks/sky/p-${n}.webp`} alt="" draggable={false} fetchPriority={i ? "low" : "high"} />
          </picture>
        ))}
        <i />
      </div>
      <header>
        <Logo locale={locale} className={s.logo} />
        <Seg label="Language" className={s.lang} value={locale} items={LOCALES.map((k) => ({ k, n: LANG[k] }))} onPick={(k) => router.replace(`/${k}/${base}`, { scroll: false })} />
      </header>
      <Arc t={t} sun={sun} onT={drag} now={live} className={s.arc} />
      <p className={s.hint} data-off={touched || undefined} aria-hidden="true">
        {x.drag}
      </p>
      <div className={s.talk}>
        <h1 ref={say}>{x.moment[moment]}</h1>
        <p>{x.sub}</p>
        <AppSoon locale={locale} className={s.soon} />
        <div>
          <button type="button" className={u.press} onClick={() => leave("map")}>
            {x.go}
          </button>
          {place && (
            <button type="button" className={u.press} onClick={() => leave("map", place)}>
              {x.see(name.split(/[·・&(（]/)[0].trim())}
            </button>
          )}
        </div>
        <button type="button" className={u.text} onClick={() => leave("login")}>
          {x.login}
        </button>
      </div>
    </div>
  );
}
