"use client";
// 지난번 내 정보를 본 뒤로 새로 찍은 도장 가리기 (도장첩·모형 진열대가 같이 씀)
import { useEffect, useState } from "react";
import type { StampRow } from "../StampLog";
import { calm } from "./motion";

const SEEN = "kqm-stamp-seen";
const readSeen = (): string[] | null => {
  try {
    return JSON.parse(localStorage.getItem(SEEN) || "null") as string[] | null;
  } catch {
    return null;
  }
};
/** wait(id): 아직 찍히기 전, hit(id): 방금 찍힘 */
export function useFresh(stamps: StampRow[], on: boolean) {
  const [seen, setSeen] = useState<Set<string> | null>(() => {
    const x = readSeen();
    return x && new Set(x);
  });
  const [hit, setHit] = useState<Set<string>>(() => new Set());
  const fresh = seen ? stamps.filter((r) => !seen.has(r.id)) : [];
  const some = fresh.length > 0 && fresh.length <= 6;
  const key = stamps.map((r) => r.id).join();
  useEffect(() => {
    if (!on || !key) return;
    const t = window.setTimeout(() => {
      const ids = key.split(",");
      setHit(some ? new Set(ids.filter((id) => !seen?.has(id))) : new Set());
      setSeen(new Set(ids));
      try {
        localStorage.setItem(SEEN, JSON.stringify(ids));
      } catch {}
      if (some) navigator.vibrate?.(18);
    }, some && !calm() ? 520 : 1);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 탭을 볼 때·도장이 늘 때만
  }, [on, key]);
  return { wait: (id: string) => some && !seen!.has(id), hit: (id: string) => hit.has(id) };
}
