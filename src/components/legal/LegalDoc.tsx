// 개인정보처리방침·이용약관·자료 출처 공용 틀 (정적 페이지, 앱 안 계정 화면에서 링크). date가 없으면 초안 안내와 시행일을 뺌
import Link from "next/link";
import type { ReactNode } from "react";

export type Sec = { h: string; body: ReactNode };

export default function LegalDoc({
  title,
  en,
  date,
  ko,
  enSecs,
  other,
}: {
  title: string;
  en: string;
  date?: string;
  ko: Sec[];
  enSecs: Sec[];
  other: { href: string; label: string };
}) {
  // 앱 전체 CSS가 html·body 스크롤을 막아 두어서(지도용), 이 틀이 스스로 스크롤함
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        overflowY: "auto",
        WebkitOverflowScrolling: "touch",
        background: "#fff",
      }}
    >
      <main
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding:
            "calc(20px + env(safe-area-inset-top)) 18px calc(40px + env(safe-area-inset-bottom))",
          fontSize: 15,
          lineHeight: 1.7,
          color: "#1f2933",
          background: "#fff",
          minHeight: "100dvh",
        }}
      >
        {date && (
          <p
            style={{
              background: "#fff4d6",
              border: "1px solid #f0d28a",
              borderRadius: 10,
              padding: "10px 12px",
              fontSize: 14,
            }}
          >
            초안이에요. 출시 전에 운영자 정보와 내용을 확인해 확정합니다. · Draft,
            to be finalized before launch.
          </p>
        )}
        <h1 style={{ fontSize: 24, margin: "18px 0 4px" }}>{title}</h1>
        <p style={{ color: "#667085", margin: 0 }}>
          {en}
          {date && ` · 시행일 ${date}`}
        </p>
        <nav
          style={{
            margin: "14px 0 6px",
            display: "flex",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <a href="#en">English</a>
          <Link href={other.href}>{other.label}</Link>
          <Link href="/ko/app/">앱으로 돌아가기</Link>
        </nav>
        {ko.map((s) => (
          <section key={s.h}>
            <h2 style={{ fontSize: 17, margin: "22px 0 6px" }}>{s.h}</h2>
            {s.body}
          </section>
        ))}
        <hr
          id="en"
          style={{
            margin: "36px 0 8px",
            border: 0,
            borderTop: "1px solid #e4e7ec",
          }}
        />
        <h1 style={{ fontSize: 22, margin: "18px 0 4px" }}>{en}</h1>
        <p style={{ color: "#667085", margin: 0 }}>
          {date && `Effective date ${date}. `}If the Korean and English versions
          differ, the Korean version applies.
        </p>
        {enSecs.map((s) => (
          <section key={s.h}>
            <h2 style={{ fontSize: 17, margin: "22px 0 6px" }}>{s.h}</h2>
            {s.body}
          </section>
        ))}
      </main>
    </div>
  );
}
