"use client";
// 카드 → 자세히: 누른 그림이 그 자리에서 커져 상세 화면이 되고, 닫으면 제자리로 돌아감. 사진을 끌어내려도 닫힘
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Photo } from "./Photo";
import { X } from "./Seg";
import { useAppText } from "./appText";
import u from "./ui.module.css";

const OUT = "cubic-bezier(.23,1,.32,1)", SHEET = "cubic-bezier(.32,.72,0,1)";
export const calm = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const ms = (n: number) => (calm() ? 1 : n);

export type Tone = "ask" | "meet" | "plain" | "event";
export interface DetailReq {
  /** 눌러서 커질 그림 (없으면 그냥 겹쳐 나타남) */
  src?: HTMLElement | null;
  label: string;
  img?: string;
  /** 사진이 없을 때의 색판 */
  tone?: Tone;
  /** 세로 포스터는 자르지 않고 통째로 */
  poster?: boolean;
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
const css = (r: Box, rad: string) => ({ left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, borderRadius: rad });

export function DetailHost({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<(DetailReq & { n: number; fit: boolean }) | null>(null);
  const n = useRef(0), closer = useRef<(() => void) | null>(null);
  const api = useMemo<Api>(
    () => ({
      open: (d) => {
        const im = d.src?.querySelector("img");
        setReq({ ...d, fit: !!d.poster && !!im && im.naturalHeight > im.naturalWidth * 1.12, n: ++n.current });
      },
      close: () => (closer.current ? closer.current() : setReq(null)),
      drop: () => setReq(null),
    }),
    [],
  );
  const gone = useCallback(() => setReq(null), []);
  return (
    <Ctx.Provider value={api}>
      <div style={{ display: "contents" }} inert={!!req}>
        {children}
      </div>
      {req && <Layer key={req.n} req={req} onGone={gone} closerRef={closer} />}
    </Ctx.Provider>
  );
}

function Layer({ req, onGone, closerRef }: { req: DetailReq & { fit: boolean }; onGone: () => void; closerRef: React.RefObject<(() => void) | null> }) {
  const { t } = useAppText();
  const root = useRef<HTMLDivElement>(null), bg = useRef<HTMLDivElement>(null), dt = useRef<HTMLDivElement>(null), hero = useRef<HTMLDivElement>(null), x = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const { src, fit } = req;

  const rel = (el: Element): Box => {
    const r = el.getBoundingClientRect(), a = root.current!.getBoundingClientRect();
    return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
  };
  const inner = (): Box => {
    const el = hero.current!.firstElementChild as HTMLElement, r = rel(el), im = el as HTMLImageElement;
    if (!fit || !im.naturalWidth) return r;
    const k = im.naturalWidth / im.naturalHeight, w = Math.min(r.w, r.h * k), h = w / k;
    return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h };
  };
  const flyer = () => {
    const f = document.createElement("div"), el = hero.current!.firstElementChild as HTMLElement;
    f.className = u.fly;
    if (el.tagName === "IMG") {
      const im = document.createElement("img");
      im.src = (el as HTMLImageElement).src;
      im.alt = "";
      f.append(im);
    } else f.style.background = getComputedStyle(el).backgroundColor;
    root.current!.append(f);
    return f;
  };

  useLayoutEffect(() => {
    const el = hero.current!.firstElementChild as HTMLElement, from = document.activeElement as HTMLElement | null;
    let f: HTMLElement | null = null;
    bg.current!.animate([{ opacity: 0 }, { opacity: 1 }], ms(200));
    if (src?.isConnected && src.offsetWidth) {
      const A = rel(src);
      f = flyer();
      Object.assign(f.style, css(A, "4px"));
      const fly = f;
      const go = () => {
        if (!fly.isConnected) return;
        el.style.visibility = "hidden";
        hide(src, true);
        fly.animate([css(A, "4px"), css(inner(), "0px")], { duration: ms(440), easing: SHEET, fill: "forwards" }).onfinish = () => {
          el.style.visibility = "";
          fly.remove();
        };
      };
      if (el.tagName === "IMG" && !(el as HTMLImageElement).complete) (el as HTMLImageElement).decode().then(go, go);
      else go();
    } else hero.current!.animate([{ opacity: 0 }, { opacity: 1 }], ms(200));
    [...(dt.current!.lastElementChild?.children ?? [])].forEach((c, i) => c.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: ms(300), delay: ms(140 + Math.min(i, 8) * 40), easing: OUT, fill: "backwards" }));
    x.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(200), delay: ms(200), fill: "backwards" });
    x.current!.focus({ preventScroll: true });
    return () => {
      f?.remove();
      el.style.visibility = "";
      if (src) hide(src, false);
      window.setTimeout(() => from?.isConnected && from.focus?.({ preventScroll: true }), 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 열릴 때 한 번
  }, []);

  const close = useCallback(() => {
    if (busy.current || !root.current) return;
    busy.current = true;
    const o = getComputedStyle(bg.current!).opacity;
    dt.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(140), fill: "forwards" });
    x.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(100), fill: "forwards" });
    const end = bg.current!.animate([{ opacity: o }, { opacity: 0 }], { duration: ms(240), fill: "forwards" });
    const r = hero.current!.getBoundingClientRect(), a = root.current.getBoundingClientRect();
    if (src?.isConnected && src.offsetWidth && r.bottom > a.top + 40) {
      const A = inner(), f = flyer();
      Object.assign(f.style, css(A, "0px"));
      f.animate([css(A, "0px"), css(rel(src), "4px")], { duration: ms(360), easing: SHEET, fill: "forwards" }).onfinish = onGone;
    } else end.onfinish = onGone;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, onGone]);

  useEffect(() => {
    closerRef.current = close;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      if (closerRef.current === close) closerRef.current = null;
    };
  }, [close, closerRef]);

  // 끌어내리면 따라 내려오다 닫힘, 밀어 올리면 글이 올라감
  const d = useRef<{ y: number; s: number; t: number; dy: number } | null>(null);
  const move = (e: React.PointerEvent) => {
    const g = d.current;
    if (!g) return;
    g.dy = e.clientY - g.y;
    const el = dt.current!, over = g.dy - g.s; // 남은 스크롤을 다 되돌린 뒤부터 끌림
    el.scrollTop = g.s - g.dy;
    const y = Math.max(0, over);
    el.style.transform = y ? `translateY(${y}px) scale(${1 - Math.min(0.16, y / 1400)})` : "";
    bg.current!.style.opacity = y ? String(1 - Math.min(0.75, y / 420)) : "";
  };
  const up = (e: React.PointerEvent) => {
    const g = d.current;
    d.current = null;
    if (!g) return;
    const y = g.dy - g.s, v = g.dy / Math.max(1, e.timeStamp - g.t);
    if (y > 130 || (y > 30 && v > 0.45)) return close();
    const el = dt.current!;
    el.style.transition = `transform ${ms(420)}ms ${SHEET}`;
    el.style.transform = "";
    bg.current!.style.opacity = "";
    window.setTimeout(() => (el.style.transition = ""), 430);
  };

  return (
    <div ref={root} className={`${u.detail} ${u.ui}`} role="dialog" aria-modal="true" aria-label={req.label}>
      <div ref={bg} className={u.detailBg} />
      <div ref={dt} className={u.dt}>
        <div
          ref={hero}
          className={`${u.hero} ${fit ? u.heroFit : ""}`}
          onPointerDown={(e) => {
            d.current = { y: e.clientY, s: dt.current!.scrollTop, t: e.timeStamp, dy: 0 };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <Photo src={req.img} name={req.label} alt={req.label} className={req.tone ? u[`tone_${req.tone}`] : ""} />
        </div>
        <div className={u.dtx}>{req.body}</div>
      </div>
      <button ref={x} className={`${u.close} ${u.press} ${u.detailX}`} aria-label={t.close} onClick={close}>
        <X />
      </button>
    </div>
  );
}
