"use client";
import { useEffect, useRef, useState } from "react";
import { josaRo } from "@/lib/josa";
import s from "./WalkPad.module.css";

type L = "ko" | "en" | "zh" | "ja";
const T = {
  hint: { ko: "끌면 둘러보기 · 화면을 톡 누르면 메뉴 숨기기 · PC: WASD/화살표, +/− 속도, Shift 달리기, Space 점프, F 날기, Esc 끝", en: "Drag to look around · Tap the screen to hide menus · PC: WASD/arrows, +/− speed, Shift run, Space jump, F fly, Esc exit", zh: "拖动环顾 · 点一下画面隐藏菜单 · 电脑: WASD/方向键, +/− 速度, Shift 跑步, 空格 跳跃, F 飞行, Esc 结束", ja: "ドラッグで見回す · 画面をタップでメニューを隠す · PC: WASD/矢印, +/−で速度, Shiftで走る, Spaceでジャンプ, Fで飛ぶ, Escで終了" },
  fly: { ko: "조이스틱으로 방향, 오른쪽 단추로 높이 · PC: WASD, E 위로, Q 아래로, +/− 속도, F 착륙", en: "Joystick to steer, right buttons for height · PC: WASD, E up, Q down, +/− speed, F land", zh: "摇杆控制方向，右侧按钮控制高度 · 电脑: WASD, E 上升, Q 下降, +/− 速度, F 降落", ja: "スティックで方向、右のボタンで高さ · PC: WASD, Eで上昇, Qで下降, +/−で速度, Fで着陸" },
  speed: { ko: "속도", en: "Speed", zh: "速度", ja: "速度" },
  faster: { ko: "속도 올리기", en: "Speed up", zh: "提高速度", ja: "速度を上げる" },
  slower: { ko: "속도 내리기", en: "Slow down", zh: "降低速度", ja: "速度を下げる" },
  jump: { ko: "점프", en: "Jump", zh: "跳跃", ja: "ジャンプ" },
  over: { ko: "뛰어넘기", en: "Leap over", zh: "跃过", ja: "飛び越える" },
  down: { ko: "내려가기", en: "Jump down", zh: "跳下去", ja: "飛び降りる" },
  stop: { ko: "걷기 끝", en: "Stop walking", zh: "结束步行", ja: "散歩をやめる" },
};

/** 골목 걷기 조작판: 왼쪽 아래 조이스틱(손가락으로 밀기) + 속도 + 끝, 오른쪽 아래 점프. slim = 메뉴를 숨긴 동안 (조이스틱·속도·점프만 옅게) */
export default function WalkPad({ locale, onMove, onStop, onJump, hint, pace, onPace, hidden, slim, flying }: { locale: L; onMove: (x: number, y: number) => void; pace: () => number; onPace: (d: 1 | -1) => void; onStop: () => void; onJump: (on: boolean) => void; hint: () => 0 | 1 | 2; hidden?: boolean; slim?: boolean; flying?: boolean }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<[number, number]>([0, 0]);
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
    onMove(dx / R, -dy / R);
  };
  // 지금 밀고 있는 손가락을 뗐을 때만 멈춤 (다른 손가락이 스쳤다 떨어져도 계속 걷게)
  const end = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return;
    id.current = null;
    setKnob([0, 0]);
    onMove(0, 0);
  };

  return (
    <>
    {!flying && <JumpBtn locale={locale} onJump={onJump} hint={hint} hidden={hidden} slim={slim} />}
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
        onLostPointerCapture={end}
      >
        <div className={s.knob} style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }} />
      </div>
      <div className={s.side}>
        <Pace locale={locale} pace={pace} onPace={onPace} />
        {!slim && (
          <button className={s.btn} onClick={onStop}>
            ✕ {T.stop[locale]}
          </button>
        )}
      </div>
      {!slim && <p className={`${s.hint} ${flying ? s.hintFly : ""}`}>{T[flying ? "fly" : "hint"][locale]}</p>}
    </div>
    </>
  );
}

/** 속도: 위로·아래로 눌러 다섯 단계 (누르고 있으면 이어서). 조이스틱을 민 채로도 먹게 click이 아니라 누르는 순간 바꿈 — 두 손가락일 땐 click이 안 옴 */
function Pace({ locale, pace, onPace }: { locale: L; pace: () => number; onPace: (d: 1 | -1) => void }) {
  const [lv, setLv] = useState(2);
  const see = useRef({ pace, onPace });
  useEffect(() => {
    see.current = { pace, onPace };
  });
  useEffect(() => {
    const h = window.setInterval(() => setLv(see.current.pace()), 120); // 자판(+/−)이나 날기·걷기가 바뀐 것도 따라감
    return () => window.clearInterval(h);
  }, []);
  const step = (d: 1 | -1) => {
    onPace(d);
    setLv(pace());
  };
  return (
    <div className={s.pace} role="group" aria-label={T.speed[locale]}>
      <PaceKey d={1} label={T.faster[locale]} end={lv === 5} onStep={step} />
      <span className={s.lv} aria-live="polite">
        {T.speed[locale]} <b>{lv}</b>
        <i aria-hidden>
          {[1, 2, 3, 4, 5].map((n) => (
            <u key={n} data-on={n <= lv || undefined} />
          ))}
        </i>
      </span>
      <PaceKey d={-1} label={T.slower[locale]} end={lv === 1} onStep={step} />
    </div>
  );
}

function PaceKey({ d, label, end, onStep }: { d: 1 | -1; label: string; end: boolean; onStep: (d: 1 | -1) => void }) {
  const rep = useRef(0), step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  });
  useEffect(() => () => window.clearInterval(rep.current), []);
  const off = () => window.clearInterval(rep.current);
  return (
    <button
      aria-label={label}
      data-end={end || undefined}
      onPointerDown={(e) => {
        if (e.button) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        off();
        onStep(d);
        rep.current = window.setInterval(() => step.current(d), 380);
      }}
      onPointerUp={off}
      onPointerCancel={off}
      onLostPointerCapture={off}
      onClick={(e) => e.detail === 0 && onStep(d)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={d > 0 ? "m5.5 15 6.5-6.5 6.5 6.5" : "m5.5 9 6.5 6.5L18.5 9"} />
      </svg>
    </button>
  );
}

/** 오른손 엄지 자리의 점프 단추. 앞에 뛰어넘을 담·장애물이 있으면 불이 켜지고 '뛰어넘기'로(지붕 끝에선 '내려가기'로) 바뀜. 두 번 이어 누르거나 길게 누르면 높이 뜀 */
function JumpBtn({ locale, onJump, hint, hidden, slim }: { locale: L; onJump: (on: boolean) => void; hint: () => 0 | 1 | 2; hidden?: boolean; slim?: boolean }) {
  const [lit, setLit] = useState<0 | 1 | 2>(0);
  const see = useRef(hint);
  useEffect(() => {
    see.current = hint;
  });
  useEffect(() => {
    const h = window.setInterval(() => setLit(see.current()), 120);
    return () => window.clearInterval(h);
  }, []);
  const name = lit === 2 ? "down" : lit ? "over" : "jump";
  const off = () => onJump(false);
  return (
    <button
      className={`${s.jump} ${lit ? s.lit : ""} ${slim && !lit ? s.slim : ""}`}
      style={hidden ? { visibility: "hidden" } : undefined}
      aria-label={T[name][locale]}
      // 누르는 순간 뜀 (손을 뗄 때까지 기다리지 않음). 자판·읽어주기로 누르면 click만 옴
      onPointerDown={(e) => {
        if (e.button) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId); // 길게 누르다 손가락이 미끄러져도 뗄 때까지
        onJump(true);
      }}
      onPointerUp={(e) => {
        off();
        e.currentTarget.blur(); // 이어서 Space를 눌러도 점프가 되게
      }}
      onPointerCancel={off}
      onLostPointerCapture={off}
      onClick={(e) => {
        if (e.detail) return;
        onJump(true);
        off();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {lit === 2 ? <path d="M12 4v11M7 10.5l5 5 5-5M6.5 20h11" /> : lit ? <path d="M3.5 17C5 8 15 5 19.5 14M20.5 9.2l-.8 5-4.7-1.6M10 20v-5h4v5" /> : <path d="M12 16V5M7 9.5 12 4.5l5 5M6.5 20h11" />}
      </svg>
      <span>{T[name][locale]}</span>
    </button>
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
const NEXT_FLY = { ko: (n: string) => `→ ${josaRo(n)} 계속 날기`, en: (n: string) => `→ Keep flying to ${n}`, zh: (n: string) => `→ 继续飞往${n}`, ja: (n: string) => `→ ${n}へ飛び続ける` };
/** 걷거나 날다가 지도 끝에 닿았을 때: 이웃 지역으로 이어 가기 */
export function WalkNext({ locale, name, fly, onGo }: { locale: L; name: string; fly?: boolean; onGo: () => void }) {
  return (
    <button className={`${s.start} ${s.next} ${fly ? s.nextFly : ""}`} onClick={onGo}>
      {(fly ? NEXT_FLY : NEXT)[locale](name)}
    </button>
  );
}
