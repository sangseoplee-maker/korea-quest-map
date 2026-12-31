"use client";

import { useEffect, useState } from "react";
import { AREAS, getArea } from "@/lib/areas";
import type { DictKey, Locale } from "@/lib/i18n";
import { isNative } from "@/lib/native";
import { downloadArea, fmtBytes, offlineAreas, removeArea, sharedBytes, storageUse, type OfflineArea } from "@/lib/offline";
import q from "./QuestMap.module.css";
import s from "./AppExtras.module.css";

/** 설정 안 '오프라인 지도': 지금 지역 내려받기 + 다른 지역 관리 */
export default function OfflineMaps({ locale, t, areaId }: { locale: Locale; t: (k: DictKey) => string; areaId: string }) {
  const [have, setHave] = useState<Record<string, OfflineArea>>(() => (typeof window === "undefined" ? {} : offlineAreas()));
  const [busy, setBusy] = useState<{ id: string; p: number } | null>(null);
  const [err, setErr] = useState("");
  const [more, setMore] = useState(false);
  const [used, setUsed] = useState<number | null>(null);

  useEffect(() => {
    let dead = false;
    void storageUse().then((u) => !dead && setUsed(u ? u.used : null));
    return () => {
      dead = true;
    };
  }, [have]);

  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { month: "short", day: "numeric" });

  const get = async (id: string) => {
    if (busy) return;
    setErr("");
    setBusy({ id, p: 0 });
    const r = await downloadArea(id, ({ done, total }) => setBusy({ id, p: Math.round((done / total) * 100) }));
    setBusy(null);
    if (!r) setErr(t("offFail"));
    setHave(offlineAreas());
  };
  const del = async (id: string) => {
    await removeArea(id);
    setHave(offlineAreas());
  };

  const row = (id: string) => {
    const a = getArea(id);
    const h = have[id];
    const b = busy?.id === id ? busy : null;
    return (
      <div key={id} className={s.offRow}>
        <span>
          {a.name[locale]}
          {b ? (
            <>
              <small>{t("offGetting").replace("{p}", String(b.p))}</small>
              <span className={s.offBar}>
                <i style={{ transform: `scaleX(${b.p / 100})` }} />
              </span>
            </>
          ) : (
            h && <small>{t("offSaved").replace("{size}", fmtBytes(h.bytes)).replace("{date}", day(h.at))}</small>
          )}
        </span>
        {h && !b && <button onClick={() => void del(id)}>{t("offDel")}</button>}
        <button className={h ? "" : s.offGet} disabled={!!busy} onClick={() => void get(id)}>
          {h ? t("offUpdate") : id === areaId ? t("offThis") : "⬇"}
        </button>
      </div>
    );
  };

  const shared = sharedBytes();
  return (
    <>
      <h4 className={q.subHead}>📦 {t("offTitle")}</h4>
      <p className={q.note}>{t("offHint")}</p>
      {!isNative() && <p className={q.note}>{t("offWeb")}</p>}
      {row(areaId)}
      {err && <p className={q.note}>⚠️ {err}</p>}
      {more && <div className={s.offList}>{AREAS.filter((a) => a.id !== areaId).map((a) => row(a.id))}</div>}
      <button className={q.wide} onClick={() => setMore((v) => !v)}>
        {more ? t("close") : `${t("offMore")} (${Object.keys(have).filter((k) => k !== areaId).length})`}
      </button>
      {(shared > 0 || used !== null) && (
        <p className={q.note}>
          {shared > 0 && t("offShared").replace("{size}", fmtBytes(shared))}
          {shared > 0 && used !== null && " · "}
          {used !== null && t("offUsed").replace("{size}", fmtBytes(used))}
        </p>
      )}
    </>
  );
}
