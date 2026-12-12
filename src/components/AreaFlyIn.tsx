"use client";

import { useEffect, useRef, useState } from "react";
import { AREAS, areaOrigin, cityOf, CITIES } from "@/lib/areas";
import { cityShape } from "@/lib/cityShape";
import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

/**
 * 지역을 고르면: 도시(서울·부산) 전체 그림 → 고른 지역이 빛나며 이름이 떠오름 → 그 자리로 쭉 확대되며 3D 지도로.
 * 약 2초, 화면을 누르면 바로 건너뜀. '동작 줄이기'를 켠 사람에겐 짧게 사라지기만.
 * (3D 카메라도 같은 때 하늘에서 내려옴: SceneController.dive)
 */

const TX: Record<Locale, { skip: string }> = {
  ko: { skip: "누르면 건너뛰기" },
  en: { skip: "Tap to skip" },
  zh: { skip: "点击跳过" },
  ja: { skip: "タップでスキップ" },
};

export default function AreaFlyIn({ areaId, locale, onDone }: { areaId: string; locale: Locale; onDone: () => void }) {
  const a = AREAS.find((x) => x.id === areaId);
  const [reduce] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const t = window.setTimeout(() => done.current(), reduce ? 700 : 2300);
    return () => window.clearTimeout(t);
  }, [reduce]);
  if (!a) return null;
  const city = cityOf(a);
  const { w: W, h: H, px, land, water } = cityShape(city);

  const [x0, y0] = px(a.bbox[2], a.bbox[1]); // 북서 모서리
  const [x1, y1] = px(a.bbox[0], a.bbox[3]);
  const [cx, cy] = px(...areaOrigin(a));
  const rw = x1 - x0;
  const rh = y1 - y0;
  // 확대: 고른 지역 네모가 화면을 꽉 채우도록, 그 점이 가운데로 오게 (transform-origin = 그 점)
  const sc = Math.min(W / rw, H / rh) * 0.9;
  const ox = (cx / W) * 100;
  const oy = (cy / H) * 100;
  const style = {
    "--ox": `${ox}%`,
    "--oy": `${oy}%`,
    "--dx": `${50 - ox}%`,
    "--dy": `${50 - oy}%`,
    "--sc": String(sc),
    aspectRatio: `${W} / ${H}`,
  } as React.CSSProperties;
  const name = a.name[locale];

  return (
    <div className={`${s.flyIn} ${reduce ? s.flyReduce : ""}`} onClick={() => done.current()} role="presentation">
      <div className={s.flyStage} style={style}>
        <svg viewBox={`0 0 ${W} ${H}`} className={s.flySvg} aria-hidden>
          <defs>
            <radialGradient id="flyGlow">
              <stop offset="0" stopColor="#ffe066" stopOpacity="0.9" />
              <stop offset="1" stopColor="#ffe066" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="flyLand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b4a6b" />
              <stop offset="1" stopColor="#26324d" />
            </linearGradient>
          </defs>
          {land.map((p, i) => (
            <polygon key={i} points={p} className={s.flyLand} fill="url(#flyLand)" />
          ))}
          <polyline points={water} className={s.flyRiver} />
          {AREAS.filter((x) => x.id !== a.id && cityOf(x) === city).map((x) => {
            const [p, q] = px(...areaOrigin(x));
            return <circle key={x.id} cx={p} cy={q} r={2.4} className={s.flyDot} />;
          })}
          <circle cx={cx} cy={cy} r={Math.max(rw, rh) * 1.6} fill="url(#flyGlow)" className={s.flyHalo} />
          <rect x={x0} y={y0} width={rw} height={rh} rx={2} className={s.flyRect} />
        </svg>
        <span className={s.flyName} style={{ left: `${ox}%`, top: `${(y0 / H) * 100}%` }}>
          📍 {name}
        </span>
      </div>
      <p className={s.flyTitle}>{CITIES[city].name[locale]}</p>
      <p className={s.flySkip}>{TX[locale].skip}</p>
    </div>
  );
}
