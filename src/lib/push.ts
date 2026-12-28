import { isNative } from "./native";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabaseConfig";

/**
 * 알림 두 종류를 따로 켜고 끔:
 *  - info: 우리가 직접 만든 정보 (오늘의 서울, 축제·날씨·핫플 소식)
 *  - ads:  가맹점 쿠폰·광고 (켜면 동의 시각 기록, 밤 9시~아침 8시엔 보내지 않음)
 */
export interface PushPrefs {
  info: boolean;
  ads: boolean;
  adsNight: boolean;
}
export const NO_PUSH: PushPrefs = { info: false, ads: false, adsNight: false };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function pushSupport(): "ok" | "ios-install" | "no" | "app" {
  if (typeof window === "undefined") return "no";
  // 앱 안(웹뷰)에서는 웹 푸시를 못 씀. 앱 서버 알림(FCM·APNs)은 따로 붙여야 함 → 그동안은 기기 알림(notify.ts)과 앱 안 '최근 소식'
  if (isNative()) return "app";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return ios && !standalone ? "ios-install" : "no";
  if (ios && !standalone) return "ios-install";
  return "ok";
}

export function loadPrefs(): PushPrefs {
  try {
    return { ...NO_PUSH, ...JSON.parse(localStorage.getItem("kqm-push") || "{}") };
  } catch {
    return NO_PUSH;
  }
}
function savePrefs(p: PushPrefs) {
  try {
    localStorage.setItem("kqm-push", JSON.stringify(p));
  } catch {
    /* 무시 */
  }
}

function device() {
  try {
    const v = localStorage.getItem("kqm-presence");
    if (v) return JSON.parse(v) as { id: string; secret: string };
    const d = { id: crypto.randomUUID(), secret: crypto.randomUUID() + crypto.randomUUID() };
    localStorage.setItem("kqm-presence", JSON.stringify(d));
    return d;
  } catch {
    return null;
  }
}

async function rpc<T>(fn: string, body: unknown, token?: string): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${fn} ${res.status}`);
  const t = await res.text();
  return (t ? JSON.parse(t) : null) as T;
}

function b64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  return navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` });
}

/** 예전 주소에서 켠 구독(이사할 때 public/move가 적어 둠)을 지움: 안 지우면 같은 알림이 두 번 옴 */
async function dropOldSub(secret: string) {
  try {
    const old = localStorage.getItem("kqm-push-old");
    if (!old) return;
    await rpc("delete_push_sub", { p_endpoint: old, p_secret: secret });
    localStorage.removeItem("kqm-push-old");
  } catch {
    /* 다음에 다시 */
  }
}

/**
 * 알림 설정 적용: 하나라도 켜면 구독(권한 요청), 모두 끄면 구독 해지.
 * 반환: 실제 적용된 설정 (권한 거부 시 모두 꺼짐)
 */
export async function applyPush(p: PushPrefs, lang: string, area: string, token?: string): Promise<{ prefs: PushPrefs; error?: string }> {
  const d = device();
  if (!d) return { prefs: NO_PUSH, error: "storage" };
  const want = p.info || p.ads;
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  if (!want) {
    await dropOldSub(d.secret);
    if (sub) {
      await rpc("delete_push_sub", { p_endpoint: sub.endpoint, p_secret: d.secret }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
    savePrefs(NO_PUSH);
    return { prefs: NO_PUSH };
  }
  if (Notification.permission !== "granted") {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      savePrefs(NO_PUSH);
      return { prefs: NO_PUSH, error: "denied" };
    }
  }
  if (!sub) {
    const key = await rpc<string | null>("vapid_public_key", {});
    if (!key) return { prefs: loadPrefs(), error: "server" };
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
  }
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const prefs = { info: p.info, ads: p.ads, adsNight: p.ads && p.adsNight };
  await rpc(
    "save_push_sub",
    {
      p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_device: d.id, p_secret: d.secret,
      p_lang: lang, p_area: area, p_info: prefs.info, p_ads: prefs.ads, p_ads_night: prefs.adsNight,
    },
    token,
  );
  await dropOldSub(d.secret);
  savePrefs(prefs);
  return { prefs };
}

/** 지역이 바뀌면 동네 정보만 갱신 (구독 중일 때) */
export async function updatePushArea(lang: string, area: string) {
  const p = loadPrefs();
  if (!(p.info || p.ads) || pushSupport() !== "ok" || Notification.permission !== "granted") return;
  try {
    await applyPush(p, lang, area);
  } catch {
    /* 무시 */
  }
}

export interface Notice {
  id: number;
  kind: "info" | "ad";
  title: Record<string, string>;
  body: Record<string, string>;
  url: string | null;
  sent_at: string;
}

/** 앱 안 알림함: 최근 보낸 소식 (아이폰처럼 푸시가 어려운 경우에도 볼 수 있게) */
export async function recentNotices(ads: boolean): Promise<Notice[]> {
  try {
    const q = `select=id,kind,title,body,url,sent_at&order=sent_at.desc&limit=10${ads ? "" : "&kind=eq.info"}`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/notices?${q}`, { headers: { apikey: SUPABASE_KEY } });
    return res.ok ? ((await res.json()) as Notice[]) : [];
  } catch {
    return [];
  }
}

/** 광고 동의자만: 가게 근처 쿠폰을 받을 수 있게 지금 동네(약 500m 격자)를 알림. 서버에서도 격자로 뭉갬 */
export async function updatePushCell(lat: number, lon: number) {
  const p = loadPrefs();
  if (!p.ads || pushSupport() !== "ok" || Notification.permission !== "granted") return;
  const d = device();
  if (!d) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration(`${BASE}/`);
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    // 보내기 전에 기기에서 먼저 격자로 뭉갬
    const glat = (Math.floor(lat / 0.0045) + 0.5) * 0.0045;
    const glon = (Math.floor(lon / 0.0057) + 0.5) * 0.0057;
    await rpc("update_push_cell", { p_endpoint: sub.endpoint, p_secret: d.secret, p_lat: glat, p_lon: glon });
  } catch {
    /* 무시 */
  }
}

/** 쿠폰 노출·알림 열람 수 (가게 통계) */
export function couponSeen(id: number, open = false) {
  void rpc("coupon_seen", { p_id: id, p_open: open }).catch(() => {});
}
