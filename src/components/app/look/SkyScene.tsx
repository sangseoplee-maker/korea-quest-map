"use client";
// 하늘 디자인의 뒤 그림: 경복궁 앞 하늘 여섯 장을 시각에 맞춰 겹치고, 땅·하늘 색(--g·--h)을 틀 전체에 알림
import { useEffect, useLayoutEffect, useRef } from "react";
import type { Tab } from "../shared";
import { glow, ground, nightOf, SCENES, weights } from "./sky";
import { glideSky, skyLive, skySub, skySun, skyT } from "./skyNow";
import s from "./Sky.module.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function SkyScene({ tab }: { tab: Tab }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current!, root = el.parentElement!.closest<HTMLElement>("[data-shell]")!, P = [...el.children] as HTMLElement[];
    const paint = () => {
      const t = skyT(), sun = skySun(), w = weights(t, sun);
      P.forEach((x, i) => (x.style.opacity = String(w[i])));
      root.style.setProperty("--g", ground(t, sun));
      root.style.setProperty("--h", glow(t, sun));
      root.style.setProperty("--night", nightOf(t, sun).toFixed(3));
    };
    paint();
    const off = skySub(paint);
    const tick = window.setInterval(() => skyLive() && glideSky(), 60000);
    return () => {
      off();
      window.clearInterval(tick);
      for (const k of ["--g", "--h", "--night"]) root.style.removeProperty(k);
    };
  }, []);
  // 탭을 옮기면 지금 하늘로 돌아옴
  useEffect(() => {
    if (!skyLive()) glideSky();
  }, [tab]);
  return (
    <div ref={box} className={s.back} data-tab-at={tab} aria-hidden="true">
      {SCENES.map((n) => (
        <picture key={n}>
          <source media="(min-aspect-ratio: 7/10)" srcSet={`${BASE}/looks/sky/w-${n}.webp`} />
          <img src={`${BASE}/looks/sky/p-${n}.webp`} alt="" draggable={false} />
        </picture>
      ))}
    </div>
  );
}
