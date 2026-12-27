"use client";
// 넘겨 보는 이야기: 화면을 꽉 채운 장을 옆으로 넘김 (손가락으로 밀기, 화살표 단추·자판). 맨 위 줄이 어디쯤인지 알려 줌
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { calm, leave, OUT, play } from "../motion";
import { Photo } from "../Photo";
import { X } from "../Seg";
import { useAppText } from "../appText";
import { useBt } from "./text";
import u from "../ui.module.css";
import b from "./Board.module.css";

export interface DeckPage {
  img?: string;
  /** 제목 위 작은 글 (시각·며칠째) */
  top?: string;
  name: string;
  text?: string;
}
export interface DeckReq {
  title: string;
  sub?: string;
  img?: string;
  color: string;
  pages: DeckPage[];
  end: { title: string; text?: string; go?: { n: string; run: () => void }; list?: { n: string; run: () => void }[] };
}

/** 줄 바꿀 수 없는 긴 낱말(영어 지명)이 있으면 글자를 줄임 */
export const longWord = (s: string) => (s.split(/\s/).some((w) => /^[ -~]{10,}$/.test(w)) ? "" : undefined);

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={back ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);

export function Deck({ deck, onClose }: { deck: DeckReq; onClose: () => void }) {
  const { t } = useAppText(), T = useBt();
  const root = useRef<HTMLDivElement>(null), rail = useRef<HTMLDivElement>(null), x = useRef<HTMLButtonElement>(null), busy = useRef(false);
  const [i, setI] = useState(0);
  const n = deck.pages.length + 2;

  const shut = useCallback(
    (then?: () => void) => {
      const el = root.current;
      if (busy.current || !el) return;
      busy.current = true;
      if (then) {
        onClose();
        then();
        return;
      }
      leave(el, el.clientWidth >= 760).onfinish = onClose;
    },
    [onClose],
  );
  useLayoutEffect(() => {
    const el = root.current!, from = document.activeElement as HTMLElement | null;
    // 뒤 화면은 읽기 도구·자판이 닿지 않게
    const rest = [...el.parentElement!.children].filter((c): c is HTMLElement => c !== el && c instanceof HTMLElement).map((c) => [c, c.inert] as const);
    rest.forEach(([c]) => (c.inert = true));
    if (el.clientWidth >= 760) play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    else play(el, [{ opacity: 0, transform: "translateY(36px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: OUT });
    x.current!.focus({ preventScroll: true });
    return () => {
      rest.forEach(([c, was]) => (c.inert = was));
      if (from?.isConnected) from.focus?.({ preventScroll: true });
    };
  }, []);
  const at = () => {
    const r = rail.current!, mid = r.scrollLeft + r.clientWidth / 2;
    return [...r.children].reduce((best, c, k) => (Math.abs((c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2 - mid) < best[1] ? [k, Math.abs((c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2 - mid)] : best), [0, 1e9])[0];
  };
  const to = (k: number) => {
    const r = rail.current!, c = r.children[Math.max(0, Math.min(n - 1, k))] as HTMLElement;
    r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" });
  };
  // 화면을 돌리면 보던 장 그대로
  const now = useRef(0);
  useEffect(() => {
    now.current = i;
  }, [i]);
  useEffect(() => {
    const r = rail.current!;
    const ro = new ResizeObserver(() => {
      const c = r.children[now.current] as HTMLElement;
      r.scrollLeft = c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2;
    });
    ro.observe(r);
    return () => ro.disconnect();
  }, []);

  return createPortal(
    <div
      ref={root}
      className={`${b.deck} ${u.ui}`}
      role="dialog"
      aria-modal="true"
      aria-label={deck.title.replace("\n", " ")}
      style={{ "--c": deck.color } as CSSProperties}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          e.nativeEvent.stopImmediatePropagation();
          shut();
        } else if (e.key === "ArrowRight") to(i + 1);
        else if (e.key === "ArrowLeft") to(i - 1);
        else return;
        e.preventDefault();
      }}
    >
      <div className={b.bars} aria-hidden="true">
        {Array.from({ length: n }, (_, k) => (
          <i key={k} data-on={k <= i ? "" : undefined} />
        ))}
      </div>
      <button ref={x} type="button" className={`${b.deckX} ${u.press}`} aria-label={t.close} onClick={() => shut()}>
        <X />
      </button>
      <div ref={rail} className={b.pages} tabIndex={0} role="group" aria-label={T.swipe} onScroll={() => setI(at())}>
        <article className={b.first}>
          <h2 data-long={longWord(deck.title)}>{deck.title}</h2>
          <Photo src={deck.img} name={deck.title} />
          {deck.sub && <p>{deck.sub}</p>}
        </article>
        {deck.pages.map((p, k) => (
          <article key={k} className={b.page}>
            <Photo src={p.img} name={p.name} />
            <div>
              {p.top && <small>{p.top}</small>}
              <h3 data-long={p.name.length > 11 ? "" : longWord(p.name)}>{p.name}</h3>
              {p.text && <p>{p.text}</p>}
            </div>
          </article>
        ))}
        <article className={b.last}>
          <h2>{deck.end.title}</h2>
          {deck.end.text && <p>{deck.end.text}</p>}
          {deck.end.list && (
            <div className={b.goList}>
              {deck.end.list.map((g) => (
                <button type="button" key={g.n} onClick={() => shut(g.run)}>
                  {g.n}
                </button>
              ))}
            </div>
          )}
          {deck.end.go && (
            <button type="button" className={`${b.go} ${u.press}`} onClick={() => shut(deck.end.go!.run)}>
              {deck.end.go.n}
            </button>
          )}
          <button type="button" className={u.text} onClick={() => to(0)}>
            {T.again}
          </button>
        </article>
      </div>
      <button type="button" className={`${b.mv} ${u.press}`} data-prev aria-label={T.prev} disabled={!i} onClick={() => to(i - 1)}>
        <Arrow back />
      </button>
      <button type="button" className={`${b.mv} ${u.press}`} aria-label={T.next} disabled={i === n - 1} onClick={() => to(i + 1)}>
        <Arrow />
      </button>
    </div>,
    document.querySelector("[data-shell]")!,
  );
}
