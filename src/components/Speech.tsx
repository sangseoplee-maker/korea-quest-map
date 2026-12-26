"use client";
/** 걸어보기 대화: 한 글자씩 나오는 말 (화면이 느려도 말은 제 속도로: 지난 시간만큼 한꺼번에) */
import { useEffect, useRef, useState } from "react";
import s from "./WalkTalk.module.css";

const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** say = 지금 하는 말. start(새 말)로 처음부터, all()로 한꺼번에 */
export function useSpeech(say: string | undefined, locale: string, speak: (on: boolean) => void) {
  const [n, setN] = useState(() => (say && calm() ? say.length : 0)); // 보여 준 글자 수
  const fn = useRef(speak);
  useEffect(() => {
    fn.current = speak;
  });
  const len = say?.length ?? 0;
  const done = n >= len;
  useEffect(() => {
    if (!say) return;
    if (done) {
      fn.current(false);
      return;
    }
    const from = performance.now(),
      step = locale === "en" ? 19 : 34;
    const h = window.setInterval(() => {
      let left = performance.now() - from,
        i = 0;
      while (i < say.length && left > 0) left -= /[.!?。！？,、]/.test(say[i++]) ? 150 : step;
      setN((x) => Math.max(x, i));
    }, 34);
    return () => window.clearInterval(h);
  }, [say, done, locale]);
  return {
    n,
    done,
    start: (t: string) => {
      setN(calm() ? t.length : 0);
      fn.current(true);
    },
    all: () => setN(len),
  };
}

export function Say({ say, n, onSkip }: { say: string; n: number; onSkip: () => void }) {
  return (
    <p className={s.say} onClick={onSkip}>
      <span aria-hidden>
        {say.slice(0, n)}
        <i>{say.slice(n)}</i>
      </span>
      <span className={s.hide} aria-live="polite">
        {say}
      </span>
    </p>
  );
}
