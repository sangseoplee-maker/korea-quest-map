// 우리 주소가 아닌 곳에서 이 화면이 열리면(통째로 베껴 올린 사이트, 다른 사이트 안에 끼워 넣은 창) 공식 주소로 안내하는 덮개.
// 서버가 모든 화면에 짧은 스크립트로 심음(src/app/layout.tsx). 코드를 고쳐 떼어 낼 수는 있으니 완전한 막음이 아니라 '그대로 베낀 사이트'를 거르는 장치.
import site from "@/data/site.json";

/**
 * 우리 화면을 보여 줘도 되는 주소. 하나라도 빠지면 진짜 손님을 막으니 주소를 바꾸기 '전에' 여기나 site.json에 먼저 적을 것.
 * GitHub Pages가 지금 쓰는 주소는 배포 때 NEXT_PUBLIC_HOST_OK로 저절로 들어옴(.github/workflows/deploy.yml).
 */
export const HOSTS = [
  new URL(site.site).hostname,
  ...(process.env.NEXT_PUBLIC_HOST_OK || "").split(",").map((h) => h.trim()),
  "sangseoplee-maker.github.io",
  "live-tourist-map.livetouristmap.workers.dev",
  "livetouristmap.com",
  "www.livetouristmap.com",
  // 외국인 여행자가 화면을 통째로 번역해 볼 때 거치는 주소
  "translate.goog",
  "translatetheweb.com",
  "papago.naver.net",
].filter((h, i, a) => h && a.indexOf(h) === i);

/** 바깥 이름을 쓰지 말 것: 첫 화면이 뜨기 전에 도는 스크립트로 그대로 들어감 */
export function guard(hosts: string[], home: string): boolean {
  const ok = (h: string) =>
    !h ||
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(h) || // 개발·시험, 스토어용 앱(https://localhost, capacitor://localhost)
    hosts.some((x) => h === x || h.endsWith(`.${x}`));
  const w = window;
  if (!/^https?:$/.test(w.location.protocol)) return false;
  let bad = !ok(w.location.hostname);
  if (!bad && w.top !== w.self) {
    // 다른 사이트 안에 끼워 넣은 창: 바깥 주소를 모르면 막지 않음
    const out = (w.location.ancestorOrigins && w.location.ancestorOrigins[0]) || document.referrer;
    try {
      bad = !!out && !ok(new URL(out).hostname);
    } catch {}
  }
  if (!bad) return false;
  const ln = (navigator.language || "en").slice(0, 2);
  const T: Record<string, [string, string]> = {
    ko: ["이 화면은 마이투어맵의 공식 주소가 아니에요.", "공식 주소에서 열기"],
    en: ["This is not the official Live Tourist Map address.", "Open the official site"],
    zh: ["这不是 Live Tourist Map 的官方网址。", "打开官方网站"],
    ja: ["ここは Live Tourist Map の公式アドレスではありません。", "公式サイトを開く"],
  };
  const [msg, go] = T[ln] || T.en;
  const d = document.createElement("div"), p = document.createElement("p"), a = document.createElement("a");
  d.id = "kqm-guard";
  d.setAttribute("role", "alertdialog");
  d.setAttribute("aria-label", msg);
  d.style.cssText = "word-break:keep-all;position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;text-align:center;background:#fff;color:#26262a;font:18px/1.6 system-ui,sans-serif";
  p.textContent = msg;
  p.style.margin = "0";
  a.href = home;
  a.target = "_top";
  a.textContent = go;
  a.style.cssText = "display:inline-block;padding:12px 22px;border-radius:10px;background:#2c6be0;color:#fff;text-decoration:none;font-size:16px";
  d.append(p, a);
  // React가 다루는 body 밖에 붙여 화면이 그려진 뒤에도 남게 함
  document.documentElement.appendChild(d);
  return true;
}

export const guardScript = () => `try{(${guard.toString()})(${JSON.stringify(HOSTS)},${JSON.stringify(`${site.site.replace(/\/$/, "")}/`)})}catch(e){}`;
