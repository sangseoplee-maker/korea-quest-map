import type { Metadata } from "next";
import BizConsole from "@/components/console/BizConsole";

export const metadata: Metadata = { title: "사장님 페이지 · Seoul Quest Map", description: "가게를 지도에 올리고 쿠폰을 등록하세요." };

export default function BizPage() {
  return <BizConsole />;
}
