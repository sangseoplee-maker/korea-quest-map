"use client";
// 내리는 터미널. 고른 값은 이 기기에 저장(kqm-term)해 다시 열어도 그대로
import { useSyncExternalStore } from "react";
import type { Term } from "./facts";

const KEY = "kqm-term";
const subs = new Set<() => void>();
let now: Term | null = null;
function get(): Term {
  if (!now) {
    let v = "";
    try {
      v = localStorage.getItem(KEY) ?? "";
    } catch {}
    now = v === "t2" ? "t2" : "t1";
  }
  return now;
}
export function setTerm(t: Term) {
  now = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {}
  subs.forEach((f) => f());
}
const sub = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useTerm = () => useSyncExternalStore(sub, get, () => "t1" as Term);
