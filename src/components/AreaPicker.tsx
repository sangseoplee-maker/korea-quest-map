"use client";

import { useState } from "react";
import { AREAS, areaOrigin, getArea } from "@/lib/areas";
import { CITIES, cityOf, cityShape, type CityId } from "@/lib/cities";
import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

// 서울 개략도 범위 (위도·경도)
const LAT0 = 37.49, LAT1 = 37.605, LON0 = 126.88, LON1 = 127.14;
const W = 360, H = 230;
const px = (lat: number, lon: number): [number, number] => [((lon - LON0) / (LON1 - LON0)) * W, ((LAT1 - lat) / (LAT1 - LAT0)) * H];

// 한강 개략 경로
const HAN: [number, number][] = [
  [37.575, 126.88], [37.56, 126.9], [37.545, 126.922], [37.536, 126.945], [37.524, 126.97], [37.515, 126.995],
  [37.522, 127.02], [37.532, 127.045], [37.535, 127.07], [37.525, 127.095], [37.528, 127.115], [37.545, 127.14],
];

export default function AreaPicker({
  locale,
  title,
  current,
  badges,
  onPick,
  onClose,
}: {
  locale: Locale;
  title: string;
  current: string;
  badges?: Map<string, string>; // 지역 id → 축제 표시 (❄️)
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const [city, setCity] = useState<CityId>(() => cityOf(getArea(current)));
  const list = AREAS.filter((a) => cityOf(a) === city);
  // 서울: 가운데 확대 그림(한강) · 부산: 해안선 그림
  const shape = cityShape(city);
  const seoul = city === "seoul";
  const P = seoul ? px : shape.px;
  const VW = seoul ? W : shape.W, VH = seoul ? H : shape.H;
  const river = HAN.map(([la, lo]) => px(la, lo).join(",")).join(" ");
  return (
    <section className={`${s.hud} ${s.picker}`}>
      <button className={s.x} onClick={onClose} aria-label="close">
        ✕
      </button>
      <h4>{title}</h4>
      <div className={s.cityTabs} role="tablist">
        {CITIES.map((c) => (
          <button key={c.id} role="tab" aria-selected={c.id === city} className={c.id === city ? s.on : ""} onClick={() => setCity(c.id)}>
            {c.name[locale]}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${VW} ${VH}`} className={s.world} role="img" aria-label={shape.name.en}>
        {seoul ? (
          <>
            <rect x="0" y="0" width={W} height={H} rx="14" className={s.worldLand} />
            <polyline points={river} className={s.worldRiver} />
          </>
        ) : (
          <>
            <rect x="0" y="0" width={VW} height={VH} rx="14" className={s.worldSea} />
            {shape.land.map((pts, i) => (
              <polygon key={i} points={pts} className={s.worldLand} />
            ))}
          </>
        )}
        {list.map((a, i) => {
          const [x, y] = P(...areaOrigin(a));
          const on = a.id === current;
          return (
            <g key={a.id} onClick={() => onPick(a.id)} className={s.worldDot}>
              <circle cx={x} cy={y} r={on ? 13 : 10} className={on ? s.worldOn : ""} />
              <text x={x} y={y + 4} textAnchor="middle">
                {i + 1}
              </text>
              {badges?.get(a.id) && (
                <text x={x + 10} y={y - 7} textAnchor="middle" className={s.worldBadge}>
                  {badges.get(a.id)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <ol className={s.areaList}>
        {list.map((a) => (
          <li key={a.id}>
            <button className={a.id === current ? s.on : ""} onClick={() => onPick(a.id)}>
              {a.name[locale]}
              {badges?.get(a.id) && <span className={s.areaBadge}> {badges.get(a.id)}</span>}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
