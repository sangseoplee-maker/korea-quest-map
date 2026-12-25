"use client";
import { useRef, useState } from "react";
import { josaRo } from "@/lib/josa";
import s from "./WalkPad.module.css";

type L = "ko" | "en" | "zh" | "ja";
const T = {
  hint: { ko: "끌면 둘러보기 · 화면을 톡 누르면 메뉴 숨기기 · PC: WASD/화살표, Shift 달리기, Esc 끝", en: "Drag to look around · Tap the screen to hide menus · PC: WASD/arrows, Shift run, Esc exit", zh: "拖动环顾 · 点一下画面隐藏菜单 · 电脑: WASD/方向键, Shift 跑步, Esc 结束", ja: "ドラッグで見回す · 画面をタップでメニューを隠す · PC: WASD/矢印, Shiftで走る, Escで終了" },
  load: { ko: "거리 풍경을 불러오는 중이에요", en: "Loading the street view", zh: "正在加载街景", ja: "街の風景を読み込み中です" },
  run: { ko: "달리기", en: "Run", zh: "跑步", ja: "走る" },
  stop: { ko: "걷기 끝", en: "Stop walking", zh: "结束步行", ja: "散歩をやめる" },
};

/** 골목 걷기 조작판: 왼쪽 아래 조이스틱(손가락으로 밀기) + 달리기 + 끝. slim = 메뉴를 숨긴 동안 (조이스틱·달리기만 옅게) */
export default function WalkPad({ locale, onMove, onStop, loading, hidden, slim }: { locale: L; onMove: (x: number, y: number, run: boolean) => void; onStop: () => void; loading?: boolean; hidden?: boolean; slim?: boolean }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<[number, number]>([0, 0]);
  const [run, setRun] = useState(false);
  const id = useRef<number | null>(null);
  const R = 48;

  const at = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    setKnob([dx, dy]);
    onMove(dx / R, -dy / R, run);
  };
  const end = () => {
    id.current = null;
    setKnob([0, 0]);
    onMove(0, 0, run);
  };

  return (
    <div className={`${s.wrap} ${slim ? s.slim : ""}`} style={hidden ? { visibility: "hidden" } : undefined}>
      <div
        ref={base}
        className={s.pad}
        onPointerDown={(e) => {
          id.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          at(e);
        }}
        onPointerMove={(e) => id.current === e.pointerId && at(e)}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <div className={s.knob} style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }} />
      </div>
      <div className={s.side}>
        <button
          className={`${s.btn} ${run ? s.on : ""}`}
          onClick={() => {
            setRun(!run);
            onMove(knob[0] / R, -knob[1] / R, !run);
          }}
        >
          🏃 {T.run[locale]}
        </button>
        {!slim && (
          <button className={s.btn} onClick={onStop}>
            ✕ {T.stop[locale]}
          </button>
        )}
      </div>
      {(!slim || loading) && <p className={s.hint} aria-live="polite">{T[loading ? "load" : "hint"][locale]}</p>}
    </div>
  );
}

const START = { ko: "🚶 골목 걷기", en: "🚶 Walk the streets", zh: "🚶 漫步街巷", ja: "🚶 路地を歩く" };
/** 디오라마 보기에서 거리 높이 3인칭 걷기를 시작하는 버튼 */
export function WalkStart({ locale, onStart }: { locale: L; onStart: () => void }) {
  return (
    <button className={s.start} onClick={onStart} aria-label={START[locale].slice(2)} title={START[locale].slice(2)}>
      <span aria-hidden>🚶</span>
      <span className={s.startTxt}>{START[locale].slice(2)}</span>
    </button>
  );
}

const NEXT = { ko: (n: string) => `→ ${josaRo(n)} 계속 걷기`, en: (n: string) => `→ Keep walking to ${n}`, zh: (n: string) => `→ 继续走到${n}`, ja: (n: string) => `→ ${n}へ歩き続ける` };
/** 걷다가 지도 끝에 닿았을 때: 이웃 지역으로 이어 걷기 */
export function WalkNext({ locale, name, onGo }: { locale: L; name: string; onGo: () => void }) {
  return (
    <button className={`${s.start} ${s.next}`} onClick={onGo}>
      {NEXT[locale](name)}
    </button>
  );
}
