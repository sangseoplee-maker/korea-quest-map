"use client";
// 내 정보 › 화면 디자인 고르기: 누르면 바로 바뀌고 이 기기에 남음. 그림은 실제 화면을 찍은 것(public/looks/ui)
import { useLayoutEffect, useRef } from "react";
import { LOOKS, setLook, useLook, type Look } from "@/lib/look";
import u from "../ui.module.css";
import { useLx } from "./text";
import s from "./LookPick.module.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "", V = process.env.NEXT_PUBLIC_BUILD_ID ?? "1";

export function LookPick({ toast }: { toast: (m: string) => void }) {
  const x = useLx(), look = useLook();
  const box = useRef<HTMLElement>(null), was = useRef<number | null>(null);
  // 위쪽 내용의 높이가 바뀌어도 누른 자리가 그대로 보이게
  useLayoutEffect(() => {
    const el = box.current, sc = el?.closest<HTMLElement>("[data-scroll]");
    if (was.current == null || !el || !sc) return;
    const y = was.current;
    was.current = null;
    const fix = () => (sc.scrollTop += el.getBoundingClientRect().top - y);
    fix();
    requestAnimationFrame(fix);
  }, [look]);
  const pick = (k: Look) => {
    if (k === look) return;
    was.current = box.current!.getBoundingClientRect().top;
    setLook(k);
    toast(x.chosen(x.look[k]));
  };
  return (
    <section ref={box} className={s.pick}>
      <h2>{x.designH}</h2>
      <p>{x.designP}</p>
      <div>
        {LOOKS.map((k) => (
          <button type="button" key={k} className={u.press} aria-pressed={k === look} onClick={() => pick(k)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화가 없음 */}
            <img src={`${BASE}/looks/ui/${k}.webp?v=${V}`} alt="" width={300} height={420} loading="lazy" decoding="async" />
            <b>{x.look[k]}</b>
            {k === LOOKS[0] && <em>{x.best}</em>}
            <span>{x.lookD[k]}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
