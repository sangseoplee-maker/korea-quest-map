"use client";
// 첫 방문 인트로: 스크롤한 만큼 하늘에서 경복궁 앞 거리까지 내려감. 장면은 모두 우리 3D 지도에서 뽑은 그림(public/intro)
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LOCALES, type Locale } from "@/lib/i18n";
import { AREAS } from "@/lib/areas";
import { calm } from "./motion";
import { Seg } from "./Seg";
import { Stamp } from "./stampArt";
import u from "./ui.module.css";
import s from "./Intro.module.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID ?? "1";
const N = 46;
/** 하늘 장면 마지막 그림 → 거리 장면 첫 그림 (사이는 옅은 안개로 가림) */
const CUT = 31;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

type Tx = { t: [string, string]; sub: string; down: string; a: string; b: string; c: [string, string]; h: string; p: string; go: string; login: string; skip: string; stamp: string; first: string; label: string };
const TX: Record<Locale, Tx> = {
  ko: { t: ["마이", "투어맵"], sub: "실제 지형과 건물로 만든 3D 지도에서 한국을 걸어 보세요", down: "내려가 보기", a: `서울, 부산, 강원 동해안, 제주. ${AREAS.length}개 지역이 지도 하나에`, b: "경복궁 앞으로", c: ["골목까지", "직접 걸어요"], h: "첫 도장은 경복궁", p: "마음에 둔 곳에 실제로 가면 도장이 찍혀요. 지도는 로그인 없이 볼 수 있어요.", go: "지도 열기", login: "로그인", skip: "건너뛰기", stamp: "경복궁", first: "첫 도장", label: "인트로. 아래로 스크롤하면 하늘에서 경복궁 앞까지 내려갑니다" },
  en: { t: ["Live", "Tourist Map"], sub: "Walk around Korea on a 3D map built from real terrain and buildings", down: "Fly down", a: `Seoul, Busan, the Gangwon coast and Jeju. ${AREAS.length} areas on one map`, b: "Down to Gyeongbokgung", c: ["Walk every", "alley yourself"], h: "Your first stamp: Gyeongbokgung", p: "Visit a place for real and it stamps your book. The map is open without signing in.", go: "Open the map", login: "Sign in", skip: "Skip", stamp: "Gyeongbokgung", first: "First stamp", label: "Intro. Scroll down to fly from the sky to Gyeongbokgung" },
  zh: { t: ["Live", "Tourist Map"], sub: "在按真实地形和建筑制作的3D地图上漫步韩国", down: "向下飞", a: `首尔、釜山、江原东海岸、济州，一张地图收录${AREAS.length}个地区`, b: "来到景福宫前", c: ["连小巷", "都能亲自走"], h: "第一枚印章：景福宫", p: "亲自到访就能盖章。无需登录即可查看地图。", go: "打开地图", login: "登录", skip: "跳过", stamp: "景福宫", first: "第一枚", label: "开场动画。向下滚动，从天空降落到景福宫前" },
  ja: { t: ["Live", "Tourist Map"], sub: "実際の地形と建物でつくった3D地図で韓国を歩いてみましょう", down: "降りてみる", a: `ソウル、釜山、江原の東海岸、済州。${AREAS.length}エリアをひとつの地図に`, b: "景福宮の前へ", c: ["路地まで", "自分で歩く"], h: "最初のスタンプは景福宮", p: "実際に訪れるとスタンプが押されます。地図はログインなしで見られます。", go: "地図を開く", login: "ログイン", skip: "スキップ", stamp: "景福宮", first: "最初の一枚", label: "イントロ。下へスクロールすると空から景福宮の前まで降ります" },
};
const LANG: Record<Locale, string> = { ko: "한국어", en: "EN", zh: "中文", ja: "日本語" };

/** 받아 둔 장면 그림 (휴대폰 세로 p, 넓은 화면 l). 언어를 바꾸거나 다시 볼 때도 그대로 씀 */
const FRAMES: Partial<Record<"p" | "l", (HTMLImageElement | undefined)[]>> = {};
/** 언어를 바꿔 화면이 새로 그려져도 보던 자리에서 이어지게 */
let keep = 0;

/** 0~1 → 그림 번호 */
const frameAt = (p: number) => (p < 0.6 ? (p / 0.6) * CUT : p < 0.66 ? CUT + (p - 0.6) / 0.06 : CUT + 1 + clamp((p - 0.66) / 0.28) * (N - CUT - 2));
const CLOUD = [
  [-60, -46, 1.5],
  [70, -30, 1.7],
  [-76, 30, 1.7],
  [64, 60, 1.9],
];

export default function Intro({ locale, ask, base, onEnd, onLeave }: { locale: Locale; ask: boolean; base: string; onEnd: () => void; onLeave: (to: "map" | "login") => void }) {
  const T = TX[locale];
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  const [end, setEnd] = useState(false);
  const [gone, setGone] = useState(false);
  const auto = useRef(0);
  const endRef = useRef(onEnd);
  useEffect(() => {
    endRef.current = onEnd;
  });

  useLayoutEffect(() => {
    if (ask) return;
    const el = host.current!, c = cv.current!, g = c.getContext("2d")!;
    const q = (n: string) => el.querySelector<HTMLElement>(`[data-i="${n}"]`)!;
    const clouds = [...el.querySelectorAll<HTMLElement>("[data-c]")], says = [0, 1, 2].map((i) => q(`s${i}`)), RANGE = [[0.19, 0.38], [0.45, 0.59], [0.69, 0.92]];
    let goal = 0, now = -1, raf = 0, last = 0, hit = false, dead = false;
    const side = () => (el.clientWidth > el.clientHeight ? "l" : "p");

    const load = () => {
      const k = side(), had = FRAMES[k];
      if (had) return had;
      const A: (HTMLImageElement | undefined)[] = (FRAMES[k] = Array(N));
      const all = Array.from({ length: N }, (_, i) => i), order = [0, ...all.filter((i) => i && i % 4 === 0), ...all.filter((i) => i % 4)];
      const next = (): Promise<void> | void => {
        const i = order.shift();
        if (i === undefined) return;
        return new Promise<void>((ok) => {
          const m = new Image();
          m.onload = () => {
            A[i] = m;
            if (!dead && Math.abs(frameAt(Math.max(0, now)) - i) < 2.5) paint();
            ok();
          };
          m.onerror = () => ok();
          m.src = `${BASE}/intro/${k}${String(i).padStart(2, "0")}.webp?v=${VER}`;
        }).then(next);
      };
      for (let j = 0; j < 5; j++) void next();
      return A;
    };
    const near = (A: (HTMLImageElement | undefined)[], i: number) => {
      for (let d = 0; d < N; d++) {
        if (A[i - d]) return A[i - d];
        if (A[i + d]) return A[i + d];
      }
    };
    const cover = (m: HTMLImageElement | undefined, z: number, a: number) => {
      if (!m) return;
      const W = c.width, H = c.height, k = Math.max(W / m.width, H / m.height) * z;
      g.globalAlpha = a;
      g.drawImage(m, (W - m.width * k) / 2, (H - m.height * k) * 0.46, m.width * k, m.height * k);
    };
    const paint = () => {
      const A = load(), f = frameAt(Math.max(0, now));
      if (f > CUT && f < CUT + 1) {
        const x = f - CUT;
        if (x < 0.5) cover(near(A, CUT), 1 + x * 0.5, 1);
        else cover(near(A, CUT + 1), 1.12 - (x - 0.5) * 0.24, 1);
      } else {
        // 움직이는 동안은 앞뒤 그림을 섞고, 멈추면 한 장만 또렷하게
        const i = Math.floor(f), r = f - i, mv = clamp(Math.abs(goal - now) * 90), x = r * mv + (r < 0.5 ? 0 : 1) * (1 - mv);
        cover(near(A, i), 1, 1);
        if (f < CUT && x > 0.02 && A[i + 1]) cover(A[i + 1], 1, x);
        else if (f > CUT + 1 && r > 0.5 && A[i + 1]) cover(A[i + 1], 1, 1);
      }
      g.globalAlpha = 1;
    };
    const place = () => {
      const p = now, t = clamp(p / 0.2), name = q("name"), o = 1 - clamp((p - 0.04) / 0.06), e = t * t * (3 - 2 * t);
      clouds.forEach((x, i) => {
        const [dx, dy, z] = CLOUD[i];
        x.style.transform = `translate(${dx * e}%,${dy * e}%) scale(${1 + (z - 1) * e})`;
        x.style.opacity = String(1 - clamp((t - 0.45) / 0.55));
        x.style.visibility = t >= 1 ? "hidden" : "";
      });
      q("haze").style.opacity = String(Math.max(0.42 * (1 - clamp(p / 0.14)), 1 - clamp(Math.abs(p - 0.63) / 0.045 - 0.12)));
      name.style.opacity = String(o);
      name.style.transform = `translateY(${-(1 - o) * 26}px)`;
      name.style.visibility = o ? "" : "hidden";
      says.forEach((x, k) => {
        const [a, b] = RANGE[k], i = clamp((p - a) / 0.035), out = 1 - clamp((p - b) / 0.03);
        x.style.opacity = String(Math.min(i, out));
        x.style.transform = `translateY(${(1 - i) * 18 - (1 - out) * 14}px)`;
      });
      q("bar").style.transform = `scaleY(${p})`;
      const h = p > 0.945;
      if (h !== hit) {
        hit = h;
        setEnd(h);
        if (h) {
          navigator.vibrate?.(18);
          endRef.current();
        }
      }
      paint();
    };
    const tick = (t: number) => {
      const d = Math.min(64, t - last);
      last = t;
      now += (goal - now) * (1 - Math.exp(-d / 85));
      if (Math.abs(goal - now) < 0.0004) now = goal;
      place();
      raf = now === goal ? 0 : requestAnimationFrame(tick);
    };
    const run = () => {
      goal = clamp(el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight));
      keep = goal;
      if (calm()) {
        now = goal;
        return place();
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const fit = () => {
      const k = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = Math.round(c.clientWidth * k);
      c.height = Math.round(c.clientHeight * k);
      el.scrollTop = keep * (el.scrollHeight - el.clientHeight);
      goal = now = keep;
      place();
    };
    fit();
    const ro = new ResizeObserver(fit), stop = () => {
      cancelAnimationFrame(auto.current);
      auto.current = 0;
    };
    ro.observe(el);
    el.addEventListener("scroll", run, { passive: true });
    const ev = ["wheel", "touchstart", "pointerdown", "keydown"];
    ev.forEach((e) => el.addEventListener(e, stop, { passive: true }));
    el.focus({ preventScroll: true });
    return () => {
      dead = true;
      stop();
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("scroll", run);
      ev.forEach((e) => el.removeEventListener(e, stop));
    };
  }, [ask]);

  /** 스크롤을 대신 해 줌 (8초쯤). 손대면 멈춤 */
  const fly = () => {
    const el = host.current!, a = el.scrollTop, b = el.scrollHeight - el.clientHeight;
    if (calm()) {
      el.scrollTop = b;
      return;
    }
    const D = 8200;
    let t0 = 0, last = 0;
    const go = (t: number) => {
      // 그림을 푸느라 잠깐 늦어져도 건너뛰지 않게 한 번에 많이는 안 감
      t0 = t0 ? t0 + Math.max(0, t - last - 60) : t;
      last = t;
      const x = clamp((t - t0) / D);
      el.scrollTop = a + (b - a) * (x < 0.12 ? (x * x) / 0.2256 : (x - 0.06) / 0.94);
      auto.current = x < 1 ? requestAnimationFrame(go) : 0;
    };
    cancelAnimationFrame(auto.current);
    auto.current = requestAnimationFrame(go);
    el.focus({ preventScroll: true });
  };
  const leave = (to: "map" | "login") => {
    if (gone) return;
    cancelAnimationFrame(auto.current);
    keep = 0;
    setGone(true);
    onLeave(to);
  };
  return (
    <div ref={host} className={`${s.intro} ${ask ? s.ask : ""} ${gone ? s.gone : ""}`} tabIndex={0} role="region" aria-label={T.label} inert={gone}>
      <div className={s.long}>
        <div className={`${s.pin} ${end ? s.thud : ""}`}>
          <canvas ref={cv} aria-hidden />
          <div className={s.haze} data-i="haze" />
          {[0, 1, 2, 1].map((n, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화가 없음
            <img key={i} className={`${s.cl} ${s[`c${i}`]}`} data-c src={`${BASE}/intro/cloud${n}.webp`} alt="" draggable={false} />
          ))}
          <div className={s.name} data-i="name">
            <h1>
              {T.t[0]}
              <br />
              {T.t[1]}
            </h1>
            <p>{T.sub}</p>
            <button type="button" className={u.cta} onPointerDown={(e) => e.stopPropagation()} onClick={fly}>
              {T.down}
            </button>
          </div>
          <p className={`${s.say} ${s.s1}`} data-i="s0">
            <span>{T.a}</span>
          </p>
          <p className={`${s.say} ${s.s2}`} data-i="s1">
            <span>{T.b}</span>
          </p>
          <p className={`${s.say} ${s.s3}`} data-i="s2">
            {T.c[0]}
            <br />
            {T.c[1]}
          </p>
          <div className={`${s.first} ${end ? s.hit : ""}`} aria-hidden>
            <Stamp pic="gate" name={T.stamp} date={T.first} id="intro" />
          </div>
          <div className={`${s.end} ${end ? s.up : ""}`} inert={!end}>
            <h2>{T.h}</h2>
            <p>{T.p}</p>
            <div>
              <button type="button" className={u.cta} onClick={() => leave("map")}>
                {T.go}
              </button>
              <button type="button" className={`${u.cta} ${u.line2}`} onClick={() => leave("login")}>
                {T.login}
              </button>
            </div>
          </div>
          <button type="button" className={`${s.skip} ${u.press}`} onClick={() => leave("map")}>
            {T.skip}
          </button>
          <Seg label="Language" className={s.lang} value={locale} items={LOCALES.map((k) => ({ k, n: LANG[k] }))} onPick={(k) => router.replace(`/${k}/${base}`, { scroll: false })} />
          <div className={s.bar} data-i="bar" />
        </div>
      </div>
    </div>
  );
}
