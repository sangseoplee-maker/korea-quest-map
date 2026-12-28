"use client";
// 카드 → 자세히: 누른 그림이 그 자리에서 커져 상세 화면이 되고, 닫으면 제자리로 돌아감. 사진을 끌어내려도 닫힘.
// 날아가는 그림은 크기(width·height)를 바꾸지 않고 transform + clip-path로만 움직여, 매 장면 다시 배치하지 않음
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PhotoNote } from "@/lib/photos";
import { Photo } from "./Photo";
import { ShotNote } from "./ShotNote";
import { X } from "./Seg";
import { useAppText } from "./appText";
import { calm, OUT, play, SHEET } from "./motion";
import u from "./ui.module.css";

export type Tone = "ask" | "meet" | "plain" | "event";
export interface DetailReq {
  /** 눌러서 커질 그림 (없으면 그냥 겹쳐 나타남) */
  src?: HTMLElement | null;
  label: string;
  img?: string;
  /** 사진 밑에 적을 것 (다른 곳을 찍은 사진이면 무엇인지, 자유 이용 사진이면 작가) */
  note?: PhotoNote;
  /** 그림이 안 열리면 대신 보일 사진 */
  back?: { img?: string; note?: PhotoNote };
  /** 사진이 없을 때의 색판 */
  tone?: Tone;
  /** 세로 포스터는 자르지 않고 통째로 */
  poster?: boolean;
  /** 사진 없는 글: 색판을 낮게 */
  low?: boolean;
  /** 읽을 것이 먼저인 안내: 휴대폰에서 사진을 낮게 */
  short?: boolean;
  /** 장소마다의 색 (추천 디자인) */
  style?: CSSProperties;
  /** 글 아래에 세울 것 (돌려 보는 모형) */
  more?: ReactNode;
  body: ReactNode;
}
interface Api {
  open: (d: DetailReq) => void;
  close: () => void;
  drop: () => void;
}
const Ctx = createContext<Api>({ open: () => {}, close: () => {}, drop: () => {} });
export const useDetail = () => useContext(Ctx);

const hide = (el: HTMLElement, on: boolean) => {
  el.style.visibility = on ? "hidden" : "";
};
type Box = { x: number; y: number; w: number; h: number };
/** 비율 k인 그림이 창 b를 꽉 채울 때 그림 전체가 놓이는 자리 (object-fit: cover) */
const cover = (b: Box, k: number): Box => {
  const w = Math.max(b.w, b.h * k), h = w / k;
  return { x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h };
};
/** 자리 base에 놓인 그림이 창 win만큼만 보이게 하는 transform·clip-path */
const pose = (base: Box, k: number, win: Box, rad: number) => {
  const a = cover(win, k), z = a.w / base.w, px = (n: number) => `${Math.max(0, n / z).toFixed(2)}px`;
  return {
    transform: `translate(${a.x - base.x}px, ${a.y - base.y}px) scale(${z})`,
    clipPath: `inset(${px(win.y - a.y)} ${px(a.x + a.w - win.x - win.w)} ${px(a.y + a.h - win.y - win.h)} ${px(win.x - a.x)} round ${px(rad)})`,
  };
};

interface Closer {
  close: () => void;
  drop: () => void;
}

export function DetailHost({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<(DetailReq & { n: number; fit: boolean }) | null>(null);
  const [leaving, setLeaving] = useState(false); // 닫히는 동안 뒤 화면은 바로 누를 수 있게
  const n = useRef(0), closer = useRef<Closer | null>(null);
  const api = useMemo<Api>(() => {
    const off = () => setReq(null);
    return {
      open: (d) => {
        const im = d.src?.querySelector("img");
        setLeaving(false);
        setReq({ ...d, fit: !!d.poster && !!im && im.naturalHeight > im.naturalWidth * 1.12, n: ++n.current });
      },
      close: () => (closer.current ? closer.current.close() : off()),
      drop: () => (closer.current ? closer.current.drop() : off()),
    };
  }, []);
  const gone = useCallback((n: number) => setReq((r) => (r?.n === n ? null : r)), []); // 닫히는 사이 새로 연 것은 그대로
  const bye = useCallback(() => setLeaving(true), []);
  return (
    <Ctx.Provider value={api}>
      <div style={{ display: "contents" }} inert={!!req && !leaving}>
        {children}
      </div>
      {req && <Layer key={req.n} req={req} onLeave={bye} onGone={gone} closerRef={closer} />}
    </Ctx.Provider>
  );
}

function Layer({ req, onLeave, onGone, closerRef }: { req: DetailReq & { n: number; fit: boolean }; onLeave: () => void; onGone: (n: number) => void; closerRef: React.RefObject<Closer | null> }) {
  const { t } = useAppText();
  const root = useRef<HTMLDivElement>(null), bg = useRef<HTMLDivElement>(null), dt = useRef<HTMLDivElement>(null), hero = useRef<HTMLDivElement>(null), x = useRef<HTMLButtonElement>(null);
  const busy = useRef(false), fly = useRef<{ el: HTMLElement; base: Box; k: number } | null>(null);
  const { src, fit, n } = req;
  const [swapped, setSwapped] = useState(!req.img), note = swapped ? req.back?.note : req.note;

  const rel = (el: Element): Box => {
    const r = el.getBoundingClientRect(), a = root.current!.getBoundingClientRect();
    return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
  };
  const round = () => (src ? parseFloat(getComputedStyle(src).borderTopLeftRadius) || 0 : 0);
  /** 자세히 화면 속 그림: 보이는 창과 그림 비율 (색판이면 창 비율) */
  const big = () => {
    const el = hero.current!.firstElementChild as HTMLImageElement, r = rel(el);
    const k = el.naturalWidth ? el.naturalWidth / el.naturalHeight : r.w / r.h;
    if (!fit || !el.naturalWidth) return { win: r, k };
    const w = Math.min(r.w, r.h * k), h = w / k;
    return { win: { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }, k };
  };
  /** 날아갈 그림을 다 커진 자리에 만듦. 이미 받은 작은 그림을 그대로 씀 */
  const make = (pic: HTMLImageElement | null | undefined, win: Box, k: number) => {
    const f = document.createElement("div"), base = cover(win, k);
    f.className = u.fly;
    Object.assign(f.style, { left: `${base.x}px`, top: `${base.y}px`, width: `${base.w}px`, height: `${base.h}px` });
    if (pic?.naturalWidth) {
      const im = document.createElement("img");
      im.decoding = "sync";
      im.src = pic.currentSrc || pic.src;
      im.alt = "";
      f.append(im);
    } else f.style.background = getComputedStyle(hero.current!.firstElementChild!).backgroundColor;
    root.current!.append(f);
    return (fly.current = { el: f, base, k });
  };

  useLayoutEffect(() => {
    const from = document.activeElement as HTMLElement | null, box = hero.current!;
    const end = () => {
      box.style.visibility = "";
      fly.current?.el.remove();
      fly.current = null;
    };
    const thumb = src?.querySelector("img"), pic = thumb?.complete && thumb.naturalWidth ? thumb : null, isImg = box.firstElementChild!.tagName === "IMG";
    play(bg.current!, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    if (!calm() && src?.isConnected && src.offsetWidth && (pic || !isImg)) {
      const { win } = big(), k = pic ? pic.naturalWidth / pic.naturalHeight : win.w / win.h;
      const w = fit && pic ? { ...win, w: Math.min(win.w, win.h * k), h: Math.min(win.h, win.w / k) } : win;
      if (w !== win) Object.assign(w, { x: win.x + (win.w - w.w) / 2, y: win.y + (win.h - w.h) / 2 });
      const f = make(pic, w, k);
      box.style.visibility = "hidden";
      hide(src, true);
      f.el.animate([pose(f.base, k, rel(src), round()), pose(f.base, k, w, 0)], { duration: 400, easing: SHEET, fill: "both" }).onfinish = () => {
        const im = box.firstElementChild as HTMLImageElement | null;
        if (busy.current) return;
        if (im?.tagName === "IMG") im.decode().then(end, end); // 큰 그림이 준비된 다음에 바꿔 놓음
        else {
          end();
          im?.firstElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
        }
      };
    } else play(box, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    [...(dt.current!.lastElementChild?.children ?? [])].forEach((c, i) => play(c, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 110 + Math.min(i, 5) * 35, easing: OUT, fill: "backwards" }));
    play(x.current!, [{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: 160, fill: "backwards" });
    x.current!.focus({ preventScroll: true });
    return () => {
      end();
      if (src) hide(src, false);
      // 연 자리로 되돌아감. 그사이 다른 것을 열었으면 두어 둠
      window.setTimeout(() => from?.isConnected && (!document.activeElement || document.activeElement === document.body) && from.focus?.({ preventScroll: true }), 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 열릴 때 한 번
  }, []);

  const out = useCallback(
    (back: boolean) => {
      if (busy.current || !root.current) return;
      busy.current = true;
      onLeave();
      root.current.dataset.off = "";
      const fade = (el: HTMLElement, ms: number) => el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: ms, fill: "forwards" });
      const r = hero.current!.getBoundingClientRect(), a = root.current.getBoundingClientRect();
      if (!back || calm() || !src?.isConnected || !src.offsetWidth || r.bottom < a.top + 40) {
        fade(root.current, 140).onfinish = () => onGone(n);
        return;
      }
      // 커지는 중이면 지금 모습 그대로, 아니면 자세히 화면의 그림 자리에서 돌아감
      let f = fly.current, now;
      if (f) {
        const c = getComputedStyle(f.el);
        now = { transform: c.transform, clipPath: c.clipPath };
      } else {
        const { win, k } = big();
        f = make(hero.current!.firstElementChild as HTMLImageElement, win, k);
        now = pose(f.base, k, win, 0);
        hero.current!.style.visibility = "hidden";
        hide(src, true);
      }
      fade(dt.current!, 120);
      fade(x.current!, 90);
      fade(bg.current!, 200);
      f.el.animate([now, pose(f.base, f.k, rel(src), round())], { duration: 300, easing: SHEET, fill: "both" }).onfinish = () => onGone(n);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [src, n, onGone, onLeave],
  );
  const close = useCallback(() => out(true), [out]);

  useEffect(() => {
    const me: Closer = { close, drop: () => out(false) };
    closerRef.current = me;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      if (closerRef.current === me) closerRef.current = null;
    };
  }, [close, out, closerRef]);

  // 끌어내리면 따라 내려오다 닫힘, 밀어 올리면 글이 올라감. 되돌아가는 중에도 다시 잡을 수 있음
  const d = useRef<{ id: number; y: number; s: number; dy: number; trail: [number, number][] } | null>(null);
  const pull = (y: number) => {
    dt.current!.style.transform = y ? `translateY(${y}px) scale(${1 - Math.min(0.16, y / 1400)})` : "";
    bg.current!.style.opacity = y ? String(1 - Math.min(0.75, y / 420)) : "";
  };
  const down = (e: React.PointerEvent) => {
    if (d.current || busy.current || e.button > 0) return; // 두 번째 손가락은 무시
    const el = dt.current!, y = Math.max(0, new DOMMatrix(getComputedStyle(el).transform).f);
    el.style.transition = bg.current!.style.transition = "";
    pull(y);
    d.current = { id: e.pointerId, y: e.clientY, s: el.scrollTop - y, dy: 0, trail: [[e.timeStamp, e.clientY]] };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const g = d.current;
    if (g?.id !== e.pointerId) return;
    g.dy = e.clientY - g.y;
    g.trail.push([e.timeStamp, e.clientY]);
    while (g.trail.length > 2 && e.timeStamp - g.trail[0][0] > 90) g.trail.shift();
    dt.current!.scrollTop = g.s - g.dy;
    pull(Math.max(0, g.dy - g.s)); // 남은 스크롤을 다 되돌린 뒤부터 끌림
  };
  const up = (e: React.PointerEvent) => {
    const g = d.current;
    if (g?.id !== e.pointerId) return;
    d.current = null;
    // 손을 떼는 순간의 빠르기(마지막 0.09초)로 판단: 짧게 튕겨도 닫힘
    const y = g.dy - g.s, [t0, y0] = g.trail[0], v = (e.clientY - y0) / Math.max(1, e.timeStamp - t0);
    if (e.type === "pointerup" && (y > 130 ? v > -0.2 : y > 24 && v > 0.4)) return close();
    if (!calm()) {
      dt.current!.style.transition = `transform 280ms ${SHEET}`;
      bg.current!.style.transition = "opacity 280ms linear";
    }
    pull(0);
  };

  return (
    <div ref={root} className={`${u.detail} ${u.ui}`} role="dialog" aria-modal="true" aria-label={req.label} style={req.style} data-hue={req.style ? "" : undefined}>
      <div ref={bg} className={u.detailBg} />
      <div ref={dt} className={u.dt}>
        <div ref={hero} className={`${u.hero} ${fit ? u.heroFit : ""} ${req.low ? u.heroLow : ""} ${req.short ? u.heroShort : ""}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <Photo src={req.img} back={req.back?.img} onBack={() => setSwapped(true)} name={req.label} alt={req.label} className={req.tone ? u[`tone_${req.tone}`] : ""} />
        </div>
        <div className={u.dtx}>
          {req.body}
          {req.more}
          {note && <ShotNote note={note} />}
        </div>
      </div>
      <button ref={x} className={`${u.close} ${u.press} ${u.detailX}`} aria-label={t.close} onClick={close}>
        <X />
      </button>
    </div>
  );
}
