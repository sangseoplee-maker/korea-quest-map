"use client";
// 지도에서 로그인하고 쓴 진짜 글·모임·지금 소식을 게시판으로 읽어 옴 (읽기만. 차단한 사람 글은 뺌)
import { useEffect, useState } from "react";
import { everyVisible } from "@/lib/areaLive";
import { fromServer } from "@/lib/boards";
import type { Activity } from "@/lib/community";
import type { ProtoPost } from "@/lib/protoData";
import { fetchReports, type LiveReport } from "@/lib/reports";

const fromAct = (a: Activity): ProtoPost => ({
  id: `act-${a.id}`,
  kind: "meetup",
  board: "meet",
  area: a.area,
  author: a.host_name,
  flag: a.host_flag,
  title: a.title,
  body: a.body,
  likes: 0,
  at: a.starts_at,
  when: a.starts_at,
  meetAt: a.meet_place,
  joined: a.joined,
  cap: a.capacity,
  comments: [],
  srv: { act: a.id },
});

const STALE = 3 * 60000;
let kept: { at: number; list: ProtoPost[] } = { at: 0, list: [] };
/** 모든 지역의 새 글·모임 (탭을 볼 때 3분에 한 번까지) */
export function useLivePosts(on: boolean): ProtoPost[] {
  const [list, setList] = useState(kept.list);
  useEffect(() => {
    if (!on) return;
    let stop = false;
    const go = async () => {
      if (Date.now() - kept.at < STALE) return;
      const c = await import("@/lib/community");
      const { sb } = await import("@/lib/account");
      const signed = !!(await (await sb()).auth.getSession()).data.session;
      const [posts, acts] = await Promise.all([c.listPosts(null, undefined, signed), c.listActivities(null, signed)]);
      kept = { at: Date.now(), list: [...posts.map(fromServer), ...acts.map(fromAct)] };
      if (!stop) setList(kept.list);
    };
    const run = () => void go().catch(() => {});
    run();
    const off = everyVisible(run, STALE);
    return () => {
      stop = true;
      off();
    };
  }, [on]);
  return list;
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
