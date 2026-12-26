// 첫 방문 인트로를 보일지. 저장소: kqm-intro-v1. 링크(?area=·?pin=·#…)로 들어오면 인트로 없이 바로 그곳으로
import { useSyncExternalStore } from "react";
import { wantIntro } from "./introGate";

export type IntroState = "ask" | "on" | "off";
const KEY = "kqm-intro-v1";

let state: IntroState = "ask";
const subs = new Set<() => void>();
const set = (s: IntroState) => {
  state = s;
  subs.forEach((f) => f());
};
function now(): IntroState {
  if (state === "ask") {
    let on = false;
    try {
      on = wantIntro(window.location.search, window.location.hash, window.localStorage);
    } catch {}
    state = on ? "on" : "off";
  }
  return state;
}
/** 지금 인트로를 보는 중인지 (지도 쪽 안내가 겹쳐 뜨지 않게) */
export const introBusy = () => typeof window !== "undefined" && now() === "on";

export function introDone() {
  try {
    localStorage.setItem(KEY, "1");
    // 인트로가 쓰는 법까지 알려 주므로 지도 첫 안내 창은 다시 띄우지 않음
    localStorage.setItem("kqm-guide-v1", "1");
    localStorage.setItem("kqm-tip-gesture", "1");
  } catch {}
  delete document.documentElement.dataset.kqmIntro;
  set("off");
}
export const introReplay = () => set("on");

const sub = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
/** 서버에서 그릴 땐 "ask" (숨겨 두고 위 스크립트가 보이게 함) */
export const useIntro = () => useSyncExternalStore(sub, now, () => "ask" as IntroState);
