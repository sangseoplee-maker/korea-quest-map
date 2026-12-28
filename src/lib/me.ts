"use client";
// 지금 로그인한 사람(계정 번호·닉네임). 커뮤니티처럼 지도 밖 화면에서 씀 (지도 QuestMap은 회원 정보 전체를 따로 읽음)
import { useSyncExternalStore } from "react";

export interface Me {
  /** 로그인했는지 알아냄 */
  ready: boolean;
  uid: string | null;
  /** "" = 아직 안 정함, null = 모름 (읽는 중이거나 못 받음 → 서버가 판단) */
  name: string | null;
}
const NONE: Me = { ready: false, uid: null, name: null };
let me = NONE, started = false;
const subs = new Set<() => void>();
const set = (m: Me) => {
  me = m;
  subs.forEach((f) => f());
};

function start() {
  if (started) return;
  started = true;
  window.addEventListener("kqm-nick", (e) => me.uid && set({ ...me, name: (e as CustomEvent<string>).detail }));
  import("./account")
    .then(({ sb, watchSession }) =>
      watchSession((s) => {
        const uid = s?.user.id ?? null;
        if (me.ready && me.uid === uid) return;
        set({ ready: true, uid, name: null });
        // 로그인 알림 안에서는 서버에 묻지 않음 (supabase-js가 알림이 끝나기를 기다려 멈출 수 있음)
        if (uid)
          window.setTimeout(async () => {
            const { data } = await (await sb()).from("profiles").select("nickname").eq("id", uid).maybeSingle();
            if (data && me.uid === uid && me.name === null) set({ ...me, name: ((data as { nickname: string | null }).nickname ?? "").trim() });
          }, 0);
      }),
    )
    .catch(() => !me.ready && set({ ...NONE, ready: true }));
}
const subscribe = (f: () => void) => {
  start();
  subs.add(f);
  return () => subs.delete(f);
};

export const useMe = (): Me => useSyncExternalStore(subscribe, () => me, () => NONE);
/** 렌더 밖(누를 때)에서 */
export const whoami = () => me;
