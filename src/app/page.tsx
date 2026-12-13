"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { pickLocale } from "@/lib/i18n";
import { isNative } from "@/lib/native";

// 첫 방문: 브라우저 언어에 맞는 페이지로 이동
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    // 휴대폰 앱은 아래 탭(지도·커뮤니티·관광정보·내 정보)이 있는 화면으로 시작
    router.replace(`/${pickLocale(navigator.language)}/${isNative() ? "app/" : ""}${window.location.search}`);
  }, [router]);
  return null;
}
