"use client";
// 앱 셸 공용: 지도 이동, 장소 찾기, 로그인 시트, 별점 등
import { useState } from "react";
import { AREAS, getArea } from "@/lib/areas";
import { PLACES, type Place } from "@/lib/places";
import type { ProtoPost } from "@/lib/protoData";
import { proto } from "@/lib/protoStore";
import { useAppText } from "../appText";
import a from "./App.module.css";

export type Tab = "map" | "community" | "info" | "me";
export interface Focus {
  id: string;
  area: string;
  lat: number;
  lon: number;
  name?: string;
  kind?: "area" | "place";
}

export const areaName = (id: string) => getArea(id).name.ko;
export const AREA_OPTS = AREAS.map((x) => ({ id: x.id, name: x.name.ko }));

export function areaCenter(id: string): Focus {
  const b = getArea(id).bbox;
  return { id: `area-${id}`, area: id, lat: (b[0] + b[2]) / 2, lon: (b[1] + b[3]) / 2, name: areaName(id), kind: "area" };
}
const norm = (s: string) => s.replace(/[\s·()]/g, "");
export function findPlace(name?: string, area?: string, id?: string): Place | undefined {
  if (id) {
    const p = PLACES.find((x) => x.id === id);
    if (p) return p;
  }
  if (!name) return undefined;
  const n = norm(name);
  const list = area ? PLACES.filter((x) => x.area === area) : PLACES;
  return list.find((x) => norm(x.name.ko) === n) ?? list.find((x) => norm(x.name.ko).includes(n) || n.includes(norm(x.name.ko)));
}
export function placeFocus(p: Place): Focus {
  return { id: p.id, area: p.area, lat: p.lat, lon: p.lon, name: p.name.ko };
}
export function postFocus(p: ProtoPost): Focus {
  const pl = findPlace(p.placeName, p.area, p.placeId);
  return pl ? placeFocus(pl) : areaCenter(p.area);
}

export function Stars({ n, size = 13 }: { n: number; size?: number }) {
  const { t } = useAppText();
  return (
    <span className={a.stars} style={{ fontSize: size }} aria-label={t.stars(n)}>
      {"★★★★★".slice(0, n)}
      <i>{"★★★★★".slice(n)}</i>
    </span>
  );
}

const FLAGS = ["🇰🇷", "🇺🇸", "🇯🇵", "🇨🇳", "🇬🇧", "🇫🇷", "🇩🇪", "🇨🇦", "🇹🇼", "🇻🇳", "🇹🇭", "🇦🇺"];

/** 가짜 로그인 시트 (프로토타입: 닉네임·국기만, 실제 계정 아님) */
export function LoginSheet({ why, onClose }: { why?: string; onClose: () => void }) {
  const { t } = useAppText();
  const [name, setName] = useState("");
  const [flag, setFlag] = useState("🇰🇷");
  const ok = name.trim().length >= 2;
  return (
    <div className={a.backdrop} onClick={onClose}>
      <form
        className={a.sheet}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          proto.login(name.trim().slice(0, 14), flag);
          onClose();
        }}
      >
        <div className={a.grab} />
        <button type="button" className={a.sheetX} onClick={onClose} aria-label={t.close}>
          ✕
        </button>
        <h3 className={a.h3}>{t.loginTitle}</h3>
        {why && <p className={a.muted}>{why}</p>}
        <label className={a.field}>
          <span>{t.nick}</span>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t.nickPh} maxLength={14} />
        </label>
        <div className={a.field}>
          <span>{t.from}</span>
          <div className={a.flags}>
            {FLAGS.map((f) => (
              <button type="button" key={f} className={f === flag ? a.flagOn : ""} onClick={() => setFlag(f)} aria-pressed={f === flag}>
                {f}
              </button>
            ))}
          </div>
        </div>
        <button className={a.primary} disabled={!ok}>
          {t.start}
        </button>
        <p className={a.fine}>{t.protoNote}</p>
      </form>
    </div>
  );
}

export function useLoginGate(loggedIn: boolean) {
  const [why, setWhy] = useState<string | null>(null);
  const need = (reason: string, fn: () => void) => {
    if (loggedIn) fn();
    else setWhy(reason);
  };
  const sheet = why !== null ? <LoginSheet why={why} onClose={() => setWhy(null)} /> : null;
  return { need, sheet };
}
