"use client";
/** 걸어보기에서 날기: 날아오르는 단추, 나는 동안엔 위로·아래로·착륙 단추와 지금 높이 */
import { useEffect, useRef, useState } from "react";
import s from "./FlyPad.module.css";

type L = "ko" | "en" | "zh" | "ja";
const T = {
  fly: { ko: "날기", en: "Fly", zh: "飞行", ja: "飛ぶ" },
  up: { ko: "위로", en: "Up", zh: "上升", ja: "上へ" },
  down: { ko: "아래로", en: "Down", zh: "下降", ja: "下へ" },
  land: { ko: "착륙", en: "Land", zh: "降落", ja: "着陸" },
  keep: { ko: "계속 날기", en: "Keep flying", zh: "继续飞", ja: "飛び続ける" },
  alt: { ko: (m: number) => `높이 ${m}m`, en: (m: number) => `${m} m up`, zh: (m: number) => `高度${m}米`, ja: (m: number) => `高さ${m}m` },
  sea: { ko: "이 아래에는 내릴 땅이 없어요. 땅 위로 옮겨 가서 내려 주세요", en: "There is nowhere to land below. Fly over solid ground first", zh: "下面没有可以降落的地方，请先飞到陆地上方", ja: "この下には降りられる場所がありません。陸の上へ移動してください" },
  roof: { ko: "머리 위가 막혀 있어요. 하늘이 트인 곳에서 날아올라 주세요", en: "There is a roof overhead. Take off where the sky is open", zh: "头顶被挡住了，请到露天的地方再起飞", ja: "頭上がふさがっています。空が開けた場所から飛び立ってください" },
  warp: { ko: (n: string) => `${n} 상공으로 가는 중`, en: (n: string) => `Flying to the sky above ${n}`, zh: (n: string) => `正在前往${n}上空`, ja: (n: string) => `${n}の上空へ移動中` },
  end: { ko: "이 지도는 여기까지예요", en: "This is the edge of the map", zh: "地图到这里为止", ja: "この地図はここまでです" },
};
export interface FlyState {
  /** 내려가는 중 */
  land: boolean;
  /** 발밑에서 잰 높이 (m) */
  alt: number;
}

export default function FlyPad({ locale, state, hint, onFly, onLift, hidden, slim, warp, warping, night }: { warp?: string; warping?: boolean; night?: boolean; locale: L; state: () => FlyState | null; hint: () => 0 | 1 | 2 | 3; onFly: () => void; onLift: (v: -1 | 0 | 1) => void; hidden?: boolean; slim?: boolean }) {
  const [v, setV] = useState<{ on: boolean; land: boolean; alt: number; note: 0 | 1 | 2 | 3 }>({ on: false, land: false, alt: 0, note: 0 });
  const see = useRef({ state, hint });
  useEffect(() => {
    see.current = { state, hint };
  });
  useEffect(() => {
    const h = window.setInterval(() => {
      const q = see.current.state(), alt = q ? (q.alt < 10 ? Math.round(q.alt) : Math.round(q.alt / 5) * 5) : 0, n = { on: !!q, land: !!q?.land, alt, note: see.current.hint() };
      setV((p) => (p.on === n.on && p.land === n.land && p.alt === n.alt && p.note === n.note ? p : n));
    }, 120);
    return () => window.clearInterval(h);
  }, []);
  const css = hidden ? ({ visibility: "hidden" } as const) : undefined, dim = slim ? s.slim : "";
  // 누르는 동안만 오르내림. 손가락이 단추 밖으로 미끄러져도 뗄 때까지
  const hold = (d: 1 | -1) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onLift(d);
    },
    onPointerUp: () => onLift(0),
    onPointerCancel: () => onLift(0),
    onLostPointerCapture: () => onLift(0),
    // 자판·읽어주기로 누르면 click만 옴: 잠깐 오르내림
    onClick: (e: React.MouseEvent) => {
      if (e.detail) return;
      onLift(d);
      window.setTimeout(() => onLift(0), 700);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const main = {
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button) return;
      e.preventDefault();
      onFly();
    },
    onClick: (e: React.MouseEvent) => e.detail === 0 && onFly(),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
  return (
    <>
      {/* 순간이동: 자리를 옮기는 동안 하늘빛으로 잠깐 덮음 */}
      <div className={s.warp} data-on={warping || undefined} data-night={night || undefined} aria-hidden={!warping}>
        {warp && <p role="status">{T.warp[locale](warp)}</p>}
      </div>
      {v.on ? (
        <>
          <button key="up" className={`${s.btn} ${dim}`} style={css} aria-label={T.up[locale]} {...hold(1)}>
            <Ico d="M12 19V6M6.5 11.5 12 5.5l5.5 6" />
            <span>{T.up[locale]}</span>
          </button>
          <button key="down" className={`${s.btn} ${s.down} ${dim}`} style={css} aria-label={T.down[locale]} {...hold(-1)}>
            <Ico d="M12 5v13M6.5 12.5l5.5 6 5.5-6" />
            <span>{T.down[locale]}</span>
          </button>
          <button key="land" className={`${s.btn} ${s.land} ${dim}`} style={css} aria-label={T[v.land ? "keep" : "land"][locale]} {...main}>
            <Ico d={v.land ? FLY : "M12 3.5v10M8 10l4 4 4-4M5 19.5h14"} />
            <span>{T[v.land ? "keep" : "land"][locale]}</span>
          </button>
          <span className={s.alt} style={css}>
            {T.alt[locale](v.alt)}
          </span>
        </>
      ) : (
        <button key="fly" className={`${s.btn} ${dim}`} style={css} aria-label={T.fly[locale]} {...main}>
          <Ico d={FLY} />
          <span>{T.fly[locale]}</span>
        </button>
      )}
      {!!v.note && !hidden && (
        <p className={s.note} role="status">
          {T[(["sea", "roof", "end"] as const)[v.note - 1]][locale]}
        </p>
      )}
    </>
  );
}
/** 팔을 뻗고 나는 사람 */
const FLY = "M14.6 9.6 20.8 4M14.6 9.6 8 14.2M14.6 9.6l-1.2 4.6M8 14.2l-5 1.3M8 14.2l-3.4 5M17.9 11.6a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4";
const Ico = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
