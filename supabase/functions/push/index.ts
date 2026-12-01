// 알림 발송기: 15분마다 pg_cron이 부름.
// 1) 매일 아침 9시 이후 한 번, 정보성 "오늘의 서울" 소식을 만든다 (우리가 직접 만든 순수 정보).
// 2) 승인된 알림을 보낸다. 정보성은 정보 수신 동의자에게만, 광고성은 광고 수신 동의자에게만.
//    광고는 제목 앞 "(광고)" 표시, 수신거부 방법 안내, 밤 9시~아침 8시에는 보내지 않음.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "jsr:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SITE = "https://sangseoplee-maker.github.io/korea-quest-map";
type L = "ko" | "en" | "zh" | "ja";
const LANGS: L[] = ["ko", "en", "zh", "ja"];

async function cfg(k: string) {
  const { data } = await sb.from("push_config").select("v").eq("k", k).maybeSingle();
  return data?.v as string | undefined;
}
async function setCfg(k: string, v: string) {
  await sb.from("push_config").upsert({ k, v });
}

/** VAPID 키: 없으면 여기서 만들어 저장 (비밀키는 DB 밖으로 나가지 않음) */
async function vapid() {
  let pub = await cfg("vapid_public");
  let priv = await cfg("vapid_private");
  if (!pub || !priv) {
    const k = webpush.generateVAPIDKeys();
    await sb.from("push_config").insert([{ k: "vapid_public", v: k.publicKey }, { k: "vapid_private", v: k.privateKey }]);
    pub = await cfg("vapid_public");
    priv = await cfg("vapid_private");
  }
  webpush.setVapidDetails(SITE + "/", pub!, priv!);
}

const kstNow = () => new Date(Date.now() + 9 * 3600e3);
const kstDate = () => kstNow().toISOString().slice(0, 10);
const kstHour = () => kstNow().getUTCHours();

const SKY: Record<string, Record<L, string>> = {
  clear: { ko: "맑음", en: "Clear", zh: "晴", ja: "晴れ" },
  cloudy: { ko: "흐림", en: "Cloudy", zh: "多云", ja: "くもり" },
  rain: { ko: "비", en: "Rain", zh: "雨", ja: "雨" },
  snow: { ko: "눈", en: "Snow", zh: "雪", ja: "雪" },
};
const DUST: Record<L, string[]> = {
  ko: ["좋음", "보통", "나쁨", "매우나쁨"],
  en: ["Good", "Moderate", "Bad", "Very bad"],
  zh: ["好", "一般", "差", "很差"],
  ja: ["良い", "普通", "悪い", "非常に悪い"],
};

/** 매일 한 번: 오늘의 서울 (날씨·미세먼지·오늘 열리는 축제/공연) */
async function makeDigest() {
  const today = kstDate();
  if (kstHour() < 9 || (await cfg("digest_date")) === today) return;
  await setCfg("digest_date", today);
  const [ev, wx] = await Promise.all([
    fetch(`${SITE}/events.json`).then((r) => r.json()).catch(() => null),
    fetch(`${SITE}/weather.json`).then((r) => r.json()).catch(() => null),
  ]);
  // 날씨: 지금과 가장 가까운 예보
  const nowKey = kstNow().toISOString().slice(0, 13) + ":00"; // "YYYY-MM-DDTHH:00" (KST)
  const hours: { t: string; sky: number; pty: number; tmp: number }[] = wx?.hours ?? [];
  const h = hours.find((x) => x.t >= nowKey) ?? hours[hours.length - 1];
  const weather = !h ? "" : h.pty === 3 || h.pty === 7 ? "snow" : h.pty > 0 ? "rain" : h.sky >= 3 ? "cloudy" : "clear";
  const dust = wx?.dust?.[today] as number | undefined;
  const events: { t: Partial<Record<L, string>>; s: string; e: string; type: string; place: string; area?: string }[] = ev?.events ?? [];
  const startToday = events.filter((e) => e.s === today);
  const onNow = events.filter((e) => e.s <= today && e.e >= today);
  const pick = startToday.find((e) => e.type === "festival") ?? startToday[0] ?? onNow.find((e) => e.type === "festival");
  const title: Record<L, string> = {} as Record<L, string>;
  const body: Record<L, string> = {} as Record<L, string>;
  for (const l of LANGS) {
    const w = weather ? `${SKY[weather][l]}${h ? ` ${h.tmp}°` : ""}` : "";
    const d = dust !== undefined ? `${{ ko: "미세먼지", en: "Dust", zh: "微尘", ja: "PM" }[l]} ${DUST[l][dust]}` : "";
    title[l] = `${{ ko: "☀️ 오늘의 서울", en: "☀️ Seoul today", zh: "☀️ 今日首尔", ja: "☀️ 今日のソウル" }[l]}${w ? " · " + w : ""}${d ? " · " + d : ""}`;
    const name = pick ? pick.t[l] || pick.t.en || pick.t.ko || "" : "";
    body[l] =
      { ko: `오늘 열리는 공연·축제 ${onNow.length}건`, en: `${onNow.length} shows & festivals on today`, zh: `今天有${onNow.length}场演出和庆典`, ja: `今日の公演・祭り ${onNow.length}件` }[l] +
      (name ? ` — ${name}` : "");
  }
  await sb.from("notices").insert({ kind: "info", title, body, url: `${SITE}/`, status: "approved" });
}

async function sendDue() {
  const night = kstHour() >= 21 || kstHour() < 8;
  const { data: due } = await sb.from("notices").select("*").eq("status", "approved").lte("send_after", new Date().toISOString()).order("id").limit(5);
  let total = 0;
  for (const n of due ?? []) {
    if (n.kind === "ad" && night) continue; // 광고는 낮에만 (야간 동의가 있어도 운영 원칙상 보류)
    // 광고: 가게 반경 안(동네 격자)에 최근 2시간 안에 있던 광고 동의자, 1인 하루 3건까지
    // 정보: 정보 동의자 (지역 지정 시 그 지역)
    let subs: { endpoint: string; p256dh: string; auth: string; lang: string }[] | null;
    if (n.kind === "ad") {
      ({ data: subs } = await sb.rpc("ad_targets", { p_notice: n.id }));
    } else {
      let q = sb.from("push_subs").select("endpoint, p256dh, auth, lang").eq("info", true);
      if (n.area) q = q.eq("area", n.area);
      ({ data: subs } = await q.limit(5000));
    }
    let sent = 0;
    const gone: string[] = [];
    const ok: string[] = [];
    for (let i = 0; i < (subs ?? []).length; i += 50) {
      await Promise.all(
        subs!.slice(i, i + 50).map(async (s) => {
          const l = (LANGS.includes(s.lang as L) ? s.lang : "en") as L;
          const ad = n.kind === "ad";
          const t = (n.title[l] || n.title.en || n.title.ko) as string;
          const b = (n.body[l] || n.body.en || n.body.ko) as string;
          const payload = {
            title: ad ? `${{ ko: "(광고) ", en: "[Ad] ", zh: "[广告] ", ja: "[広告] " }[l]}${t}` : t,
            body: ad ? `${b}\n${{ ko: "수신거부: 앱 ⚙️설정 > 알림", en: "Unsubscribe: ⚙️ Settings > Notifications", zh: "退订：⚙️设置 > 通知", ja: "配信停止：⚙️設定 > 通知" }[l]}` : b,
            url: n.url || `${SITE}/${l}/`,
            kind: n.kind,
            tag: `n${n.id}`,
          };
          try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 6 * 3600 });
            sent++;
            ok.push(s.endpoint);
          } catch (e) {
            const code = (e as { statusCode?: number }).statusCode;
            if (code === 404 || code === 410) gone.push(s.endpoint);
          }
        }),
      );
    }
    if (gone.length) await sb.from("push_subs").delete().in("endpoint", gone);
    if (n.kind === "ad" && ok.length) await sb.rpc("ad_sent", { p_endpoints: ok });
    await sb.from("notices").update({ status: "sent", sent_at: new Date().toISOString(), sent_count: sent }).eq("id", n.id);
    total += sent;
  }
  return total;
}

Deno.serve(async () => {
  try {
    await vapid();
    await makeDigest();
    const sent = await sendDue();
    return new Response(JSON.stringify({ ok: true, sent }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
