/** 하루 추천의 어림 시각: 머무는 시간 + 이동 시간을 차례로 더하고, 점심·저녁·노을·야경은 그 때에 맞춤 (AI·서버 없음) */
import { planLegs, stayOf, type DayPlan } from "./dayPlans";

/** 서울 기준 달마다 해 뜨는·지는 때(분) — 어림 */
export const RISE = [465, 440, 400, 355, 320, 312, 322, 347, 372, 398, 430, 458];
export const SET = [1052, 1086, 1114, 1142, 1168, 1193, 1192, 1165, 1121, 1076, 1040, 1032];

const least = (roles: string[], m: number) => {
  let t = 0;
  for (const r of roles) t = Math.max(t, r === "l" ? 690 : r === "d" ? 1050 : r === "a" ? 1080 : r === "t" ? SET[m] - 30 : r === "n" ? SET[m] + 30 : 0);
  return t;
};

/** 곳마다 도착하는 어림 시각(자정부터 몇 분) */
export function planClock(p: DayPlan, month: number): number[] {
  const m = month - 1, legs = planLegs(p), out: number[] = [];
  const first = p.steps[0].roles;
  let t = first.includes("u") ? RISE[m] - 25 : first.includes("l") ? 720 : p.theme === "hike" ? 540 : 600;
  p.steps.forEach((s, i) => {
    if (i) t = out[i - 1] + stayOf(p.steps[i - 1]) + legs[i - 1].min;
    // 두 가지를 하는 곳은 앞의 일을 먼저 하니 그만큼 일찍 가도 됨
    const need = least(s.roles, m) - (s.roles.length > 1 ? 40 : 0), wait = need - t;
    if (wait > 0) {
      // 기다리지 않게 앞쪽을 늦춤. 점심은 1시 반을 넘기지 않게
      let room = wait;
      for (let k = 0; k < i; k++) if (p.steps[k].roles.includes("l")) room = Math.min(room, Math.max(0, 810 - out[k]));
      if (!first.includes("u")) for (let k = 0; k < i; k++) out[k] += room;
      t = need;
    }
    out.push(t);
  });
  return out;
}
