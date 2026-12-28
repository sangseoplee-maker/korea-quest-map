"use client";
import { useEffect, useRef, useState } from "react";
import { josaRo } from "@/lib/josa";
import s from "./WalkPad.module.css";

type L = "ko" | "en" | "zh" | "ja";
const T = {
  hint: { ko: "끌면 둘러보기 · 화면을 톡 누르면 메뉴 숨기기 · PC: WASD/화살표, Shift 달리기, Space 점프(두 번·길게 누르면 높이), F 날기, Esc 끝", en: "Drag to look around · Tap the screen to hide menus · PC: WASD/arrows, Shift run, Space jump (twice or hold to soar), F fly, Esc exit", zh: "拖动环顾 · 点一下画面隐藏菜单 · 电脑: WASD/方向键, Shift 跑步, 空格 跳跃(连按两次或长按跳得更高), F 飞行, Esc 结束", ja: "ドラッグで見回す · 画面をタップでメニューを隠す · PC: WASD/矢印, Shiftで走る, Spaceでジャンプ(2回か長押しで高く), Fで飛ぶ, Escで終了" },
  fly: { ko: "조이스틱으로 방향, 오른쪽 단추로 높이 · PC: WASD, E 위로, Q 아래로, Shift 빠르게, F 착륙", en: "Joystick to steer, right buttons for height · PC: WASD, E up, Q down, Shift faster, F land", zh: "摇杆控制方向，右侧按钮控制高度 · 电脑: WASD, E 上升, Q 下降, Shift 加速, F 降落", ja: "スティックで方向、右のボタンで高さ · PC: WASD, Eで上昇, Qで下降, Shiftで速く, Fで着陸" },
  fast: { ko: "빠르게", en: "Faster", zh: "加速", ja: "速く" },
  run: { ko: "달리기", en: "Run", zh: "跑步", ja: "走る" },
  jump: { ko: "점프", en: "Jump", zh: "跳跃", ja: "ジャンプ" },
  over: { ko: "뛰어넘기", en: "Leap over", zh: "跃过", ja: "飛び越える" },
  down: { ko: "내려가기", en: "Jump down", zh: "跳下去", ja: "飛び降りる" },
  stop: { ko: "걷기 끝", en: "Stop walking", zh: "结束步行", ja: "散歩をやめる" },
};

/** 골목 걷기 조작판: 왼쪽 아래 조이스틱(손가락으로 밀기) + 달리기 + 끝, 오른쪽 아래 점프. slim = 메뉴를 숨긴 동안 (조이스틱·달리기·점프만 옅게) */
export default function WalkPad({ locale, onMove, onStop, onJump, hint, hidden, slim, flying }: { locale: L; onMove: (x: number, y: number, run: boolean) => void; onStop: () => void; onJump: (on: boolean) => void; hint: () => 0 | 1 | 2; hidden?: boolean; slim?: boolean; flying?: boolean }) {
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
  // 지금 밀고 있는 손가락을 뗐을 때만 멈춤 (다른 손가락이 스쳤다 떨어져도 계속 걷게)
  const end = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return;
    id.current = null;
    setKnob([0, 0]);
    onMove(0, 0, run);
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
        <button
          className={`${s.btn} ${run ? s.on : ""}`}
          onClick={() => {
            setRun(!run);
            onMove(knob[0] / R, -knob[1] / R, !run);
          }}
        >
          {flying ? "💨" : "🏃"} {T[flying ? "fast" : "run"][locale]}
        </button>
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
    <button className={`${s.start} ${s.next}`} onClick={onGo}>
      {(fly ? NEXT_FLY : NEXT)[locale](name)}
    </button>
  );
}
