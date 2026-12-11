"use client";

import { useEffect, useRef, useState } from "react";
import { AREAS, areaOrigin } from "@/lib/areas";
import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

/**
 * 지역을 고르면: 서울 전체 그림 → 고른 지역이 빛나며 이름이 떠오름 → 그 자리로 쭉 확대되며 3D 지도로.
 * 약 2초, 화면을 누르면 바로 건너뜀. '동작 줄이기'를 켠 사람에겐 짧게 사라지기만.
 * (3D 카메라도 같은 때 하늘에서 내려옴: SceneController.dive)
 */

// 서울 그림 범위 (위도·경도) — 서울시 경계를 둥글게 줄인 모양
const LAT0 = 37.415, LAT1 = 37.715, LON0 = 126.755, LON1 = 127.195;
const W = 440;
const H = Math.round((W * ((LAT1 - LAT0) * 110540)) / ((LON1 - LON0) * 88300));
const px = (lat: number, lon: number): [number, number] => [((lon - LON0) / (LON1 - LON0)) * W, ((LAT1 - lat) / (LAT1 - LAT0)) * H];

const SEOUL: [number, number][] = [
  [37.701, 127.03], [37.694, 127.09], [37.655, 127.115], [37.618, 127.113], [37.583, 127.117], [37.556, 127.18], [37.52, 127.165],
  [37.483, 127.142], [37.462, 127.126], [37.443, 127.083], [37.433, 127.041], [37.459, 126.993], [37.443, 126.952], [37.462, 126.903],
  [37.481, 126.873], [37.478, 126.827], [37.52, 126.797], [37.553, 126.769], [37.584, 126.804], [37.603, 126.861], [37.634, 126.902],
  [37.661, 126.933], [37.689, 126.97], [37.703, 127.006],
];
const HAN: [number, number][] = [
  [37.571, 126.798], [37.567, 126.83], [37.56, 126.87], [37.553, 126.9], [37.545, 126.922], [37.536, 126.945], [37.524, 126.97],
  [37.515, 126.995], [37.522, 127.02], [37.532, 127.045], [37.535, 127.07], [37.525, 127.095], [37.528, 127.115], [37.545, 127.14], [37.553, 127.172],
];
const pts = (l: [number, number][]) => l.map(([la, lo]) => px(la, lo).map((v) => v.toFixed(1)).join(",")).join(" ");
const SEOUL_PTS = pts(SEOUL);
const HAN_PTS = pts(HAN);

const TX: Record<Locale, { seoul: string; skip: string }> = {
  ko: { seoul: "서울", skip: "누르면 건너뛰기" },
  en: { seoul: "Seoul", skip: "Tap to skip" },
  zh: { seoul: "首尔", skip: "点击跳过" },
  ja: { seoul: "ソウル", skip: "タップでスキップ" },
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
          <polygon points={SEOUL_PTS} className={s.flyLand} fill="url(#flyLand)" />
          <polyline points={HAN_PTS} className={s.flyRiver} />
          {AREAS.filter((x) => x.id !== a.id).map((x) => {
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
      <p className={s.flyTitle}>{TX[locale].seoul}</p>
      <p className={s.flySkip}>{TX[locale].skip}</p>
    </div>
  );
}
