/**
 * 코스·행사를 "내 캘린더에 추가" (로그인·구글 OAuth 없음, 사용자 캘린더를 읽지 않음)
 * - .ics 파일(iCalendar, RFC 5545): 아이폰은 Safari가 '캘린더에 추가' 창을 띄우고, 안드로이드·PC는 파일을 받아 열면 캘린더로
 * - Google 캘린더 추가 링크(calendar.google.com/calendar/render?action=TEMPLATE): 일정 하나만 실을 수 있어
 *   코스는 '코스 전체 한 일정 + 메모에 장소별 시각'으로 넣음
 * - 앱(Capacitor): window.Capacitor.Plugins.CapacitorCalendar(@ebarooni/capacitor-calendar)가 있으면
 *   운영체제 '일정 추가' 화면(아이폰 EventKitUI, 안드로이드 캘린더 앱)을 권한 요청 없이 띄움. 플러그인이 없으면 Google 링크만.
 * 시각은 모두 한국 시간(KST, UTC+9)으로 받고 UTC로 적음.
 */

export interface CalEvent {
  title: string;
  /** 종일 일정이면 YYYY-MM-DD, 시각이 있으면 epoch ms */
  start: string | number;
  /** 종일: 마지막 날 YYYY-MM-DD(그날 포함), 시각: epoch ms */
  end: string | number;
  location?: string;
  details?: string;
  url?: string;
}

/** 한국 날짜·시각 → epoch ms */
export function kst(date: string, hm: string) {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = hm.split(":").map(Number);
  return Date.UTC(y, m - 1, d, h - 9, mi);
}
/** epoch ms → 한국 시각 HH:MM */
export function kstHM(ms: number) {
  return new Date(ms + 9 * 3600e3).toISOString().slice(11, 16);
}
/** YYYY-MM-DD 다음 날 */
export function nextDay(date: string) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
}

const utcStamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); // 20261223T010000Z
const dateStamp = (d: string) => d.replace(/-/g, "");
const allDay = (e: CalEvent) => typeof e.start === "string";

/** iCalendar 글자 이스케이프 */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** 75바이트 넘는 줄 접기 (UTF-8 글자를 자르지 않게) */
function fold(line: string) {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let n = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (n + b > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
      n = 0;
    }
    cur += ch;
    n += b;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function buildIcs(events: CalEvent[], uidBase: string) {
  const now = utcStamp(Date.now());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Seoul Quest Map//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  events.forEach((e, i) => {
    lines.push("BEGIN:VEVENT", `UID:${uidBase}-${i}-${now}@seoulquestmap`, `DTSTAMP:${now}`);
    if (allDay(e)) {
      lines.push(`DTSTART;VALUE=DATE:${dateStamp(e.start as string)}`, `DTEND;VALUE=DATE:${dateStamp(nextDay(e.end as string))}`);
    } else {
      lines.push(`DTSTART:${utcStamp(e.start as number)}`, `DTEND:${utcStamp(e.end as number)}`);
    }
    lines.push(`SUMMARY:${esc(e.title)}`);
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`);
    const desc = [e.details, e.url].filter(Boolean).join("\n");
    if (desc) lines.push(`DESCRIPTION:${esc(desc)}`);
    if (e.url) lines.push(`URL:${e.url}`);
    lines.push("END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Google 캘린더 '일정 추가' 링크 (일정 하나) */
export function googleCalUrl(e: CalEvent) {
  const dates = allDay(e) ? `${dateStamp(e.start as string)}/${dateStamp(nextDay(e.end as string))}` : `${utcStamp(e.start as number)}/${utcStamp(e.end as number)}`;
  const q = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates, ctz: "Asia/Seoul" });
  const details = [e.details, e.url].filter(Boolean).join("\n");
  if (details) q.set("details", details);
  if (e.location) q.set("location", e.location);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

/** .ics 내려받기 / 열기 (웹) */
export function openIcs(events: CalEvent[], fileName: string) {
  const blob = new Blob([buildIcs(events, fileName)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) {
    // 아이폰 Safari는 text/calendar를 열면 '캘린더에 추가' 창을 띄움 (download 속성을 주면 파일로만 받음)
    window.location.href = url;
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** 앱(Capacitor) 안인지, 기기 캘린더 플러그인이 있는지 */
interface CalPlugin {
  createEventWithPrompt(o: { title: string; location?: string; startDate?: number; endDate?: number; isAllDay?: boolean; description?: string; url?: string }): Promise<unknown>;
}
interface CapGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: Record<string, unknown>;
}
export function nativeCalendar(): CalPlugin | null {
  if (typeof window === "undefined") return null;
  const cap = (window as unknown as { Capacitor?: CapGlobal }).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  const p = cap.Plugins?.CapacitorCalendar as CalPlugin | undefined;
  return p && typeof p.createEventWithPrompt === "function" ? p : null;
}
export function isNativeApp() {
  if (typeof window === "undefined") return false;
  return !!(window as unknown as { Capacitor?: CapGlobal }).Capacitor?.isNativePlatform?.();
}

/** 기기 '일정 추가' 화면 (앱 전용). 종일 일정은 한국 시간 그날 0시~다음 날 0시 */
export async function addNative(p: CalPlugin, e: CalEvent) {
  const s = allDay(e) ? kst(e.start as string, "00:00") : (e.start as number);
  const en = allDay(e) ? kst(nextDay(e.end as string), "00:00") : (e.end as number);
  await p.createEventWithPrompt({ title: e.title, location: e.location, startDate: s, endDate: en, isAllDay: allDay(e), description: e.details, url: e.url });
}

/** 바깥 주소 열기 (웹은 새 탭, 앱은 Capacitor가 바깥 주소를 기본 브라우저로 넘김) */
export function openExternal(url: string) {
  if (isNativeApp()) window.location.href = url;
  else window.open(url, "_blank", "noopener");
}
