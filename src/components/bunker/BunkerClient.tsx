"use client";
import dynamic from "next/dynamic";

// three.js·localStorage를 쓰므로 브라우저에서만 그림
const BunkerGame = dynamic(() => import("./BunkerGame"), {
  ssr: false,
  loading: () => <div style={{ position: "fixed", inset: 0, background: "#1a1515", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>벙커 문을 여는 중…</div>,
});

export default function BunkerClient() {
  return <BunkerGame />;
}
