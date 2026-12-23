"use client";
// 구경용 주소(/ko/demo/): 출시용 탭 화면 그대로 + 내 정보는 예시 계정. 바깥과 끊는 일은 lib/demo.ts
import { useEffect, useState, type MouseEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { startDemo } from "@/lib/demo";
import AppShell from "./AppShell";
import d from "./Demo.module.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const TX: Record<Locale, { tag: string; note: string; real: string; off: string }> = {
  ko: { tag: "예시 화면", note: "눌러도 저장되지 않아요", real: "실제 앱 열기", off: "이 브라우저에서는 예시 화면을 열 수 없어요." },
  en: { tag: "Demo", note: "Nothing you tap is saved", real: "Open the real app", off: "The demo can't open in this browser." },
  zh: { tag: "示例画面", note: "操作不会保存", real: "打开正式应用", off: "此浏览器无法打开示例画面。" },
  ja: { tag: "見本画面", note: "操作は保存されません", real: "本番アプリを開く", off: "このブラウザでは見本画面を開けません。" },
};
const inDemo = (path: string) => /\/demo\/?$/.test(path);

/** 구경용 화면을 벗어나는 링크는 페이지를 새로 열어, 바꿔 끼운 저장소가 실제 화면까지 따라가지 않게 */
function leave(e: MouseEvent) {
  const el = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
  if (!el || el.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const u = new URL(el.href, window.location.href);
  if (u.origin !== window.location.origin || inDemo(u.pathname)) return;
  e.preventDefault();
  e.stopPropagation();
  window.location.assign(u.href);
}

export default function DemoShell({ locale }: { locale: Locale }) {
  const [state, setState] = useState<"wait" | "on" | "off">("wait");
  const T = TX[locale];
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소를 바꿔 끼운 다음에만 화면을 그림
    setState(startDemo(locale) ? "on" : "off");
    return () => {
      // 다른 길로 실제 화면에 가더라도 한 번 새로 열어 원래 저장소로
      window.setTimeout(() => {
        if (!inDemo(window.location.pathname)) window.location.reload();
      }, 0);
    };
  }, [locale]);
  return (
    <div className={d.wrap} onClickCapture={leave}>
      <div className={d.bar} role="note">
        <b>{T.tag}</b>
        <span>{T.note}</span>
        <a href={`${BASE}/${locale}/app/`}>{T.real}</a>
      </div>
      <div className={d.stage}>
        {state === "on" && <AppShell locale={locale} seg="demo/" />}
        {state === "off" && <p className={d.off}>{T.off}</p>}
      </div>
    </div>
  );
}
