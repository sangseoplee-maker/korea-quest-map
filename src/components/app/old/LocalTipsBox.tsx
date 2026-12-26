"use client";
// 관광정보 › 동네 사람이 알려 줘요: 정보 기여자·로컬 가이드가 올린 이 지역 이야기 (서버에 표가 없으면 숨김)
import { useEffect, useState } from "react";
import { getArea } from "@/lib/areas";
import { areaTips, tipsReady, type LocalTip } from "@/lib/localTips";
import { LG_TX, TipList } from "../../LocalGuide";
import g from "../../LocalGuide.module.css";
import { useAppText } from "../appText";
import type { Focus } from "./shared";
import a from "./App.module.css";

export function LocalTipsBox({ area, goMap, onWrite }: { area: string; goMap: (f: Focus) => void; onWrite?: () => void }) {
  const { l } = useAppText();
  const T = LG_TX[l];
  const [got, setGot] = useState<{ area: string; list: LocalTip[] } | null>(null);
  useEffect(() => {
    let dead = false;
    void tipsReady()
      .then((ok) => (ok ? areaTips(area) : null))
      .then((list) => !dead && list && setGot({ area, list }));
    return () => {
      dead = true;
    };
  }, [area]);
  if (!got || got.area !== area) return null;
  return (
    <section className={a.sec}>
      <div className={a.secHead}>
        <h3 className={a.h3}>🏡 {T.listH}</h3>
      </div>
      <div className={a.planBox}>
        {got.list.length > 0 ? (
          <TipList key={area} locale={l} tips={got.list} onMap={(t) => t.lat != null && t.lon != null && goMap({ id: t.place_id ?? `tip-${t.id}`, area: t.area, lat: t.lat, lon: t.lon, name: t.place ?? t.title })} />
        ) : (
          <p>{T.empty(getArea(area).name[l].split(/\s*[·・]\s*/)[0])}</p>
        )}
        {onWrite && (
          <button className={g.go} onClick={onWrite}>
            ＋ {T.write}
          </button>
        )}
      </div>
    </section>
  );
}
