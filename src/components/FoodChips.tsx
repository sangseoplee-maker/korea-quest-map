"use client";

import { useMemo } from "react";
import type { Locale } from "@/lib/i18n";
import { kindIcon, kindName, kindPath, kindSay, subKinds, type EatCat } from "@/lib/foodKind";
import s from "./QuestMap.module.css";

const LABEL: Record<Locale, string> = { ko: "요리 종류", en: "Cuisine", zh: "菜系", ja: "料理の種類" };
const BAR_LABEL: Record<Locale, string> = { ko: "술집 종류", en: "Type of bar", zh: "酒吧类型", ja: "お店の種類" };

/**
 * 먹거리·카페·술집 칩 아래 요리 종류 줄 (구글 지도처럼 나라별, 한식은 주요리까지)
 *  한식 고르기 → [한식 ✕] 고기구이 · 국밥 … → [한식][고기구이 ✕] 삼겹살 · 갈비 …
 *  켜진 칩: 맨 끝 것을 누르면 한 층 위로, 앞의 것을 누르면 그 층으로
 */
export default function FoodChips({ list, sel, chip, locale, onPick }: { list: string[][]; sel: string | null; chip: EatCat; locale: Locale; onPick: (id: string | null) => void }) {
  const kids = useMemo(() => subKinds(list, sel, chip), [list, sel, chip]);
  const path = sel ? kindPath(sel) : [];
  if (!kids.length && !path.length) return null;
  return (
    <div key={sel ?? ""} className={`${s.hud} ${s.chips} ${s.subChips}`} role="group" aria-label={(chip === "bar" ? BAR_LABEL : LABEL)[locale]}>
      {path.map((id, i) => {
        const last = i === path.length - 1;
        return (
          <button key={id} className={s.on} aria-pressed onClick={() => onPick(last ? (path[i - 1] ?? null) : id)}>
            {i === 0 && <span aria-hidden>{kindIcon(id)}</span>} {kindName(id, locale)}
            {last && <span aria-hidden>✕</span>}
          </button>
        );
      })}
      {kids.map(({ id, n }) => (
        <button key={id} aria-pressed={false} onClick={() => onPick(id)}>
          {path.length < 2 && <span aria-hidden>{kindIcon(id)}</span>} {kindName(id, locale)} <small className={s.kindN}>{n}</small>
        </button>
      ))}
    </div>
  );
}

/** 먹거리·카페·술집 칩을 고른 동안 핀 이름 밑에 주요리 (이름에 이미 들어 있으면 안 씀: '하단돼지국밥') */
export function PinDish({ ids, name, L }: { ids: string[]; name: string; L: Locale }) {
  const k = kindSay(ids, L);
  if (!k || ((k.top === "coffee" || k.top === "tavern") && !k.dishes.length)) return null; // 보통 커피집엔 군더더기
  const say = (k.dishes[0]?.name ?? k.name).replace(/\s*[(（].*?[)）]/, "");
  const f = (x: string) => x.toLowerCase().replace(/\s/g, "");
  if (say.split(/[·・]/).some((w) => f(name).includes(f(w)))) return null;
  return <small className={s.pinDish}>{say}</small>;
}
