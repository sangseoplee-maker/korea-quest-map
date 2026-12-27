"use client";
// 관광정보 첫머리. 추천: 지역 색 위에 큰 이름과 돌려 보는 모형. 노선: 역 간판(앞뒤 지역으로 넘어감)
import type { CSSProperties } from "react";
import { AREAS, getArea } from "@/lib/areas";
import { cityOf, type CityId } from "@/lib/cities";
import type { Locale } from "@/lib/i18n";
import { areaPhoto } from "@/lib/photos";
import { pickL } from "../appText";
import { Photo } from "../Photo";
import { areaHead, areaTitle, useUi } from "../uiText";
import u from "../ui.module.css";
import { AreaSelect } from "./AreaSelect";
import { areaModel, areaTone, fitN } from "./models";
import { useLx } from "./text";
import { Turn } from "./Turn";
import s from "./Hero.module.css";

export const CITY_HUE: Record<CityId, string> = { seoul: "#0a5cc0", gangwon: "#0a8f4d", busan: "#8a4fb0", jeju: "#d9540a" };
const Down = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 5.5l5 5 5-5" />
  </svg>
);

export function Hero({ look, area, setArea, wx }: { look: "mix" | "line"; area: string; setArea: (id: string) => void; wx: string }) {
  const { l } = useUi(), x = useLx();
  const ar = getArea(area), full = pickL(ar.name, l), name = areaHead(full), rest = areaTitle(full, l).slice(name.length).replace(/^[,、\s]+/, "");
  if (look === "mix") {
    const m = areaModel(area), im = areaPhoto(area);
    return (
      <header className={s.set} style={{ ...areaTone(area), "--n": fitN(name) } as CSSProperties} data-kind={m ? "model" : "photo"}>
        <div className={s.name}>
          <h1>
            {name}
            <Down />
            <AreaSelect area={area} setArea={setArea} />
          </h1>
          <p>{[rest, wx].filter(Boolean).join(l === "zh" || l === "ja" ? "。" : ". ")}</p>
        </div>
        {m ? (
          <Turn key={m} id={m} name={name} className={s.turn} />
        ) : (
          <div className={s.pic}>
            <Photo src={im} name={name} tone="rgb(0 0 0 / .18)" />
          </div>
        )}
      </header>
    );
  }
  const line = AREAS.filter((a) => cityOf(a) === cityOf(ar)), k = line.indexOf(ar), prev = line[k - 1], next = line[k + 1];
  const nm = (a: typeof ar) => areaHead(pickL(a.name, l));
  const also = (["ko", "en", "zh", "ja"] as Locale[]).filter((q) => q !== l).map((q) => areaHead(ar.name[q])).filter((n, i, a) => n && n !== name && a.indexOf(n) === i);
  return (
    <header className={s.sign} style={{ "--c": CITY_HUE[cityOf(ar)], "--n": fitN(name) } as CSSProperties}>
      <div className={s.nm}>
        <h1>
          {name}
          <Down />
          <AreaSelect area={area} setArea={setArea} />
        </h1>
        <p>{also.join("  ")}</p>
      </div>
      <div className={s.band}>
        <button type="button" className={u.press} disabled={!prev} aria-label={prev && x.prevArea(nm(prev))} onClick={() => prev && setArea(prev.id)}>
          {prev && nm(prev)}
        </button>
        <i aria-hidden="true" />
        <button type="button" className={u.press} disabled={!next} aria-label={next && x.nextArea(nm(next))} onClick={() => next && setArea(next.id)}>
          {next && nm(next)}
        </button>
      </div>
      <p className={s.wx}>{wx}</p>
    </header>
  );
}
