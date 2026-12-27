// 하늘 디자인에서 화면 전체가 같이 쓰는 시각(분). 평소엔 지금 서울 시각, 해를 끌거나 하루 추천을 내려 보면 그 시각.
// 뒤 그림(SkyScene)은 여기에 바로 붙어 그리므로 바뀔 때마다 화면을 다시 만들지 않음
import { useSyncExternalStore } from "react";
import { calm } from "../motion";
import { inDay, seoulNow, sunOf, type Sun } from "./sky";

let t = 0, sun: Sun | null = null, live = true, raf = 0;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
export const skySub = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const boot = () => {
  if (sun) return;
  const n = seoulNow();
  sun = sunOf(n.month);
  t = inDay(n.min, sun);
};
export const skyT = () => (boot(), t);
export const skySun = () => (boot(), sun!);
export const skyLive = () => live;
const day = sunOf(12);
export const useSky = () => ({ t: useSyncExternalStore(skySub, skyT, () => 600), live: useSyncExternalStore(skySub, skyLive, () => true), sun: useSyncExternalStore(skySub, skySun, () => day) });

export function setSky(n: number) {
  boot();
  cancelAnimationFrame(raf);
  live = false;
  t = Math.min(sun!.to, Math.max(sun!.from, n));
  tell();
}
/** 그 시각까지 흘러감. 시각을 주지 않으면 지금으로 */
export function glideSky(to?: number, ms = 520) {
  boot();
  cancelAnimationFrame(raf);
  const now = to == null, end = now ? inDay(seoulNow().min, sun!) : Math.min(sun!.to, Math.max(sun!.from, to)), from = t, t0 = performance.now();
  live = now;
  if (calm() || Math.abs(end - from) < 2) {
    t = end;
    return tell();
  }
  const go = (n: number) => {
    const k = Math.min(1, Math.max(0, (n - t0) / ms));
    t = from + (end - from) * (1 - (1 - k) ** 3);
    tell();
    if (k < 1) raf = requestAnimationFrame(go);
  };
  raf = requestAnimationFrame(go);
}
