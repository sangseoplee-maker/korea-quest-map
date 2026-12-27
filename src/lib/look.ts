// 화면 디자인 고르기: 추천(mix) · 노선(line) · 하늘(sky) · 처음 디자인(basic). 이 기기에 저장(kqm-look).
// 고른 값은 <html data-kqm-look>에도 적어, 모양(CSS)이 첫 그림부터 맞게 나옴 (서버가 lookScript를 심음)
import { useSyncExternalStore } from "react";

export type Look = "mix" | "line" | "sky" | "basic";
export const LOOKS: Look[] = ["mix", "line", "sky", "basic"];
const KEY = "kqm-look";

let now: Look | null = null;
const subs = new Set<() => void>();
const mark = (l: Look) => {
  document.documentElement.dataset.kqmLook = l;
};
export function getLook(): Look {
  if (!now) {
    let v = "";
    try {
      v = localStorage.getItem(KEY) ?? "";
    } catch {}
    now = LOOKS.find((x) => x === v) ?? "mix";
    mark(now);
  }
  return now;
}
export function setLook(l: Look) {
  now = l;
  mark(l);
  try {
    localStorage.setItem(KEY, l);
  } catch {}
  subs.forEach((f) => f());
}
const sub = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
/** 서버에서 그릴 땐 추천 디자인 */
export const useLook = () => useSyncExternalStore(sub, getLook, () => "mix" as Look);
