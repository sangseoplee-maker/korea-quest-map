// 화면 디자인 고르기: 깔끔(clean, 기본값) · 모형(mix) · 노선(line) · 하늘(sky) · 처음 디자인(basic). 이 기기에 저장(kqm-look2).
// 열쇠를 kqm-look에서 바꾼 까닭: 앱 전체를 깔끔으로 바꾸며(2026-12-28 사용자 요청) 예전에 다른 디자인을 골라 둔 기기도 한 번은 새 모습부터 보게
// 고른 값은 <html data-kqm-look>에도 적어, 모양(CSS)이 첫 그림부터 맞게 나옴 (서버가 lookScript를 심음)
import { useSyncExternalStore } from "react";

export type Look = "clean" | "mix" | "line" | "sky" | "basic";
export const LOOKS: Look[] = ["clean", "mix", "line", "sky", "basic"];
const KEY = "kqm-look2";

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
    now = LOOKS.find((x) => x === v) ?? "clean";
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
const server = () => "clean" as Look, none = () => "basic" as Look;
/** 서버에서 그릴 땐 기본값. 디자인이 닿지 않는 화면(탭 없는 지도 등)은 on을 끔 */
export const useLook = (on = true) => useSyncExternalStore(sub, on ? getLook : none, on ? server : none);
