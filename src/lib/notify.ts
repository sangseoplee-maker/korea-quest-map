import { isNative } from "./native";

/**
 * 기기 알림 (서버 없이 이 기기에서 바로 띄우는 알림).
 *  - 근처 퀘스트·스탬프 획득·지역 완주: 앱이 화면에 있으면 앱 안 안내로, 화면 밖(다른 앱으로 넘어감)이면 기기 알림으로
 *  - 행사 알림: 고른 공연·축제 날 아침에 울리게 예약 (앱에서만, 기기가 직접 울려서 서버·계정 불필요)
 * 앱에서는 Capacitor 로컬 알림, 웹에서는 브라우저 알림(서비스 워커)으로 대신함.
 */
export type NotifyCap = "native" | "web" | "none";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function notifyCap(): NotifyCap {
  if (typeof window === "undefined") return "none";
  if (isNative()) return "native";
  return "Notification" in window ? "web" : "none";
}

/** 지금 권한 상태 */
export async function notifyPermission(): Promise<"granted" | "denied" | "prompt"> {
  const c = notifyCap();
  try {
    if (c === "native") {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const p = await LocalNotifications.checkPermissions();
      return p.display === "granted" ? "granted" : p.display === "denied" ? "denied" : "prompt";
    }
    if (c === "web") return Notification.permission === "default" ? "prompt" : Notification.permission;
  } catch {
    /* 무시 */
  }
  return "denied";
}

/** 권한 요청 (이미 정해졌으면 묻지 않음). 허락되면 true */
export async function requestNotify(): Promise<boolean> {
  const c = notifyCap();
  try {
    if (c === "native") {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      let p = await LocalNotifications.checkPermissions();
      if (p.display !== "granted" && p.display !== "denied") p = await LocalNotifications.requestPermissions();
      return p.display === "granted";
    }
    if (c === "web") {
      if (Notification.permission === "default") await Notification.requestPermission();
      return Notification.permission === "granted";
    }
  } catch {
    /* 무시 */
  }
  return false;
}

/** 문자열 키 → 알림 번호 (안드로이드는 32비트 정수만) */
export function noteId(key: string): number {
  let h = 7;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) | 0;
  return (Math.abs(h) % 2000000000) + 1;
}

/** 알림을 눌렀을 때 열 곳 */
export interface NoteTarget {
  area?: string;
  pin?: string;
}

export interface Note {
  key: string; // 같은 키는 하루 한 번만
  title: string;
  body: string;
  to?: NoteTarget;
}

const SENT = "kqm-alerted";

function sentToday(key: string, day: string): boolean {
  try {
    const m = JSON.parse(localStorage.getItem(SENT) || "{}") as Record<string, string>;
    return m[key] === day;
  } catch {
    return false;
  }
}
function markSent(key: string, day: string) {
  try {
    const m = JSON.parse(localStorage.getItem(SENT) || "{}") as Record<string, string>;
    // 오늘 것만 남김
    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries(m)) if (v === day) next[k] = v;
    next[key] = day;
    localStorage.setItem(SENT, JSON.stringify(next));
  } catch {
    /* 무시 */
  }
}

function targetUrl(to?: NoteTarget): string {
  const q = new URLSearchParams();
  if (to?.area) q.set("area", to.area);
  if (to?.pin) q.set("pin", to.pin);
  const qs = q.toString();
  return `${location.origin}${location.pathname}${qs ? `?${qs}` : ""}`;
}

/** 앱이 화면에 없을 때만 기기 알림. 보냈으면 true (화면에 있으면 false → 앱 안에서 안내) */
export async function alertIfAway(n: Note, day: string): Promise<boolean> {
  if (typeof document === "undefined" || document.visibilityState === "visible") return false;
  if (sentToday(n.key, day)) return true;
  if ((await notifyPermission()) !== "granted") return false;
  markSent(n.key, day);
  try {
    if (notifyCap() === "native") {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      await LocalNotifications.schedule({ notifications: [{ id: noteId(`${n.key}:${day}`), title: n.title, body: n.body, isExactNotification: false, extra: n.to ?? {} }] });
      return true;
    }
    const reg = await navigator.serviceWorker?.getRegistration(`${BASE}/`).catch(() => undefined);
    if (reg) await reg.showNotification(n.title, { body: n.body, icon: `${BASE}/icon-192.png`, badge: `${BASE}/badge-72.png`, tag: n.key, data: { url: targetUrl(n.to) } });
    else new Notification(n.title, { body: n.body, icon: `${BASE}/icon-192.png`, tag: n.key });
    return true;
  } catch {
    return false;
  }
}

/** 날짜를 정해 울리는 알림을 예약할 수 있는지 (앱에서만) */
export const canSchedule = () => notifyCap() === "native";

const REM = "kqm-reminders";

/** 예약해 둔 알림: 키 → 울릴 시각(ISO) */
export function loadReminders(): Record<string, string> {
  try {
    const m = JSON.parse(localStorage.getItem(REM) || "{}") as Record<string, string>;
    const now = Date.now();
    return Object.fromEntries(Object.entries(m).filter(([, at]) => Date.parse(at) > now));
  } catch {
    return {};
  }
}
function storeReminders(m: Record<string, string>) {
  try {
    localStorage.setItem(REM, JSON.stringify(m));
  } catch {
    /* 무시 */
  }
}

/** 알림 예약. 성공하면 바뀐 목록, 권한이 없거나 실패하면 null */
export async function scheduleReminder(n: Note, at: Date): Promise<Record<string, string> | null> {
  if (!canSchedule() || at.getTime() <= Date.now()) return null;
  if (!(await requestNotify())) return null;
  try {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    await LocalNotifications.schedule({ notifications: [{ id: noteId(`rem:${n.key}`), title: n.title, body: n.body, schedule: { at }, isExactNotification: false, extra: n.to ?? {} }] });
    const m = { ...loadReminders(), [n.key]: at.toISOString() };
    storeReminders(m);
    return m;
  } catch {
    return null;
  }
}

export async function cancelReminder(key: string): Promise<Record<string, string>> {
  const m = loadReminders();
  delete m[key];
  storeReminders(m);
  try {
    if (canSchedule()) {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      await LocalNotifications.cancel({ notifications: [{ id: noteId(`rem:${key}`) }] });
    }
  } catch {
    /* 무시 */
  }
  return m;
}

/** 앱에서 알림을 눌러 들어왔을 때 (웹은 서비스 워커가 주소를 열어 줌) */
export function onNoteOpen(cb: (to: NoteTarget) => void): () => void {
  if (notifyCap() !== "native") return () => {};
  let off: (() => void) | null = null;
  let dead = false;
  void import("@capacitor/local-notifications").then(async ({ LocalNotifications }) => {
    const h = await LocalNotifications.addListener("localNotificationActionPerformed", (a) => cb((a.notification.extra ?? {}) as NoteTarget));
    if (dead) void h.remove();
    else off = () => void h.remove();
  });
  return () => {
    dead = true;
    off?.();
  };
}
