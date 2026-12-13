import type { Metadata, Viewport } from "next";
import BunkerClient from "@/components/bunker/BunkerClient";

export const metadata: Metadata = {
  title: "벙커 연대기 — 아포칼립스 생존 시뮬레이션",
  description: "식량이 7일 남은 지하 벙커에서, 누구와 손잡고 누구를 의심할지 정하며 하루씩 버티는 웹툰풍 3D 생존 게임.",
};
export const viewport: Viewport = { themeColor: "#171515" };

export default function BunkerPage() {
  return <BunkerClient />;
}
