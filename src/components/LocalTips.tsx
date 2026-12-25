"use client";
// 장소 카드 '🏡 동네 사람이 알려 줘요': 이 장소에 이어 둔 동네 정보만
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { areaTips, type LocalTip } from "@/lib/localTips";
import { LG_TX, TipList } from "./LocalGuide";
import s from "./QuestMap.module.css";

export default function LocalTips({ area, id, locale }: { area: string; id: string; locale: Locale }) {
  const [got, setGot] = useState<{ id: string; list: LocalTip[] }>({ id: "", list: [] });
  useEffect(() => {
    let dead = false;
    void areaTips(area).then((l) => !dead && setGot({ id, list: l.filter((t) => t.place_id === id) }));
    return () => {
      dead = true;
    };
  }, [area, id]);
  if (got.id !== id || !got.list.length) return null;
  return (
    <div className={s.travBox}>
      <h6>🏡 {LG_TX[locale].listH}</h6>
      <TipList locale={locale} tips={got.list} first={2} />
    </div>
  );
}
