"use client";
// 지도에서 만든 모임·지금 소식을 게시판으로 읽어 옴 (읽기만. 차단한 사람 것은 뺌). 글은 lib/boardFeed.ts
import { useEffect, useState } from "react";
import { everyVisible } from "@/lib/areaLive";
import { flag } from "@/lib/account";
import { setActs } from "@/lib/boardFeed";
import type { Activity } from "@/lib/community";
import type { ProtoPost } from "@/lib/protoData";
import { useMe } from "@/lib/me";
import { fetchReports, type LiveReport } from "@/lib/reports";

const fromAct = (a: Activity): ProtoPost => ({
  id: `act-${a.id}`,
  kind: "meetup",
  board: "meet",
  area: a.area,
  author: a.host_name,
  flag: flag(a.host_flag),
  title: a.title,
  body: a.body,
  likes: 0,
  at: a.starts_at,
  when: a.starts_at,
  meetAt: a.meet_place,
  joined: a.joined,
  cap: a.capacity,
  comments: [],
  srv: { act: a.id, author: a.host },
});

const STALE = 3 * 60000;
let kept = { at: 0, who: null as string | null };
/** 모든 지역의 모임을 읽어 서버 글과 같은 곳에 모아 둠 (탭을 볼 때 3분에 한 번까지) */
export function useActs(on: boolean) {
  const me = useMe();
  useEffect(() => {
    if (!on || !me.ready) return;
    const go = async () => {
      if (kept.who === me.uid && Date.now() - kept.at < STALE - 1000) return;
      const c = await import("@/lib/community");
      const acts = await c.listActivities(null, !!me.uid);
      kept = { at: Date.now(), who: me.uid };
      setActs(acts.map(fromAct));
    };
    const run = () => void go().catch(() => {});
    run();
    return everyVisible(run, STALE);
  }, [on, me.ready, me.uid]);
}

/** 이 지역에 지금 올라온 소식 (null = 아직 받는 중) */
export function useNow(area: string, on: boolean): LiveReport[] | null {
  const [got, setGot] = useState<{ area: string; list: LiveReport[] } | null>(null);
  useEffect(() => {
    if (!on) return;
    let stop = false;
    const run = () => void fetchReports(area).then((list) => !stop && setGot({ area, list }));
    run();
    const off = everyVisible(run, 60000);
    return () => {
      stop = true;
      off();
    };
  }, [area, on]);
  return got?.area === area ? got.list : null;
}

/** 30초마다 새로 읽는 지금 시각 ('몇 분 전'이 굳지 않게) */
export function useNowMs(): number {
  const [now, set] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => set(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}
