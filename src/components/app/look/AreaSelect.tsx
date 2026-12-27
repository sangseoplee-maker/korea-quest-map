"use client";
import { AREAS } from "@/lib/areas";
import { CITIES, cityOf } from "@/lib/cities";
import { pickL } from "../appText";
import { useUi } from "../uiText";

/** 제목 위에 덮어 두는 지역 고르기 (제목을 누르면 열림) */
export function AreaSelect({ area, setArea }: { area: string; setArea: (id: string) => void }) {
  const { l, v } = useUi();
  return (
    <select value={area} onChange={(e) => setArea(e.target.value)} aria-label={v.pickArea}>
      {CITIES.map((c) => (
        <optgroup key={c.id} label={c.name[l]}>
          {AREAS.filter((x) => cityOf(x) === c.id).map((x) => (
            <option key={x.id} value={x.id}>
              {pickL(x.name, l)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
