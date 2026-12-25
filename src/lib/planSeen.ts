/** 하루 추천 말풍선: 지역마다 하루 한 번만. 처음 온 지역인지도 기억 (이 기기에만) */
const KEY = "kqm-plan-seen";
interface Seen {
  d: string; // 오늘 날짜
  t: string[]; // 오늘 말풍선을 본 지역
  e: string[]; // 여태 본 지역
}
function read(today: string): Seen {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Seen | null;
    if (v && Array.isArray(v.e)) return { d: today, t: v.d === today && Array.isArray(v.t) ? v.t : [], e: v.e };
  } catch {}
  return { d: today, t: [], e: [] };
}
export const planSeenToday = (area: string, today: string) => read(today).t.includes(area);
export const planFresh = (area: string, today: string) => !read(today).e.includes(area);
export function markPlanSeen(area: string, today: string) {
  const v = read(today);
  if (!v.t.includes(area)) v.t.push(area);
  if (!v.e.includes(area)) v.e.push(area);
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {}
}
