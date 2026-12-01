"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

export interface Food {
  k: string;
  c: string;
  img?: string;
  n: Partial<Record<Locale, string>>;
  d: Partial<Record<Locale, string>>;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export async function loadFoods(): Promise<Food[]> {
  try {
    const res = await fetch(`${BASE}/foods.json?v=${process.env.NEXT_PUBLIC_BUILD_ID || ""}`);
    if (!res.ok) return [];
    return ((await res.json()) as { foods?: Food[] }).foods ?? [];
  } catch {
    return [];
  }
}

export const foodName = (f: Food, l: Locale) => f.n[l] || f.n.en || f.n.ko || "";
export const foodDesc = (f: Food, l: Locale) => f.d[l] || f.d.en || f.d.ko || "";

/** 식당 이름에 음식명이 들어 있으면 그 음식을 추천 (예: '○○칼국수' → 칼국수) */
export function dishesFor(nameKo: string, foods: Food[]): Food[] {
  if (!nameKo) return [];
  return foods
    .filter((f) => (f.n.ko?.length ?? 0) >= 2 && nameKo.includes(f.n.ko!))
    .sort((a, b) => (b.n.ko?.length ?? 0) - (a.n.ko?.length ?? 0))
    .slice(0, 3);
}

export default function FoodDex({
  locale,
  foods,
  eaten,
  initial,
  labels,
  onToggle,
  onClose,
}: {
  locale: Locale;
  foods: Food[];
  eaten: string[];
  initial?: string;
  labels: { title: string; ate: string; ateDone: string; empty: string; eaten: string; all: string; src: string; close: string };
  onToggle: (k: string) => void;
  onClose: () => void;
}) {
  const [open, setOpen] = useState<string | undefined>(initial);
  const [onlyEaten, setOnlyEaten] = useState(false);
  const cur = foods.find((f) => f.k === open);
  const list = onlyEaten ? foods.filter((f) => eaten.includes(f.k)) : foods;

  return (
    <section className={`${s.hud} ${s.dex}`}>
      <button className={s.x} onClick={onClose} aria-label={labels.close}>
        ✕
      </button>
      <h4>
        🍲 {labels.title}{" "}
        <small>
          {eaten.length}/{foods.length}
        </small>
      </h4>

      {cur ? (
        <div className={s.dexDetail}>
          <button className={s.back} onClick={() => setOpen(undefined)}>
            ← {labels.title}
          </button>
          {cur.img && (
            // eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기
            <img src={cur.img} alt="" loading="lazy" referrerPolicy="no-referrer" />
          )}
          <h3>{foodName(cur, locale)}</h3>
          {locale !== "ko" && cur.n.ko && <p className={s.meta}>{cur.n.ko}</p>}
          <p>{foodDesc(cur, locale)}</p>
          <button className={s.primary} onClick={() => onToggle(cur.k)}>
            {eaten.includes(cur.k) ? labels.ateDone : `${labels.ate} +30 XP`}
          </button>
        </div>
      ) : foods.length === 0 ? (
        <p className={s.meta}>{labels.empty}</p>
      ) : (
        <>
          <div className={s.seg}>
            <button className={!onlyEaten ? s.on : ""} onClick={() => setOnlyEaten(false)}>
              {labels.all}
            </button>
            <button className={onlyEaten ? s.on : ""} onClick={() => setOnlyEaten(true)}>
              {labels.eaten}
            </button>
          </div>
          <div className={s.dexGrid}>
            {list.map((f) => (
              <button key={f.k} className={`${s.dexCard} ${eaten.includes(f.k) ? s.dexEaten : ""}`} onClick={() => setOpen(f.k)}>
                {f.img ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기
                  <img src={f.img} alt="" loading="lazy" referrerPolicy="no-referrer" />
                ) : (
                  <span className={s.dexNoImg}>🍽️</span>
                )}
                <span>{foodName(f, locale)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <small className={s.src}>{labels.src}</small>
    </section>
  );
}
