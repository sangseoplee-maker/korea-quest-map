"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { pickLocale } from "@/lib/i18n";

// 첫 방문: 브라우저 언어에 맞는 페이지로 이동
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/${pickLocale(navigator.language)}/${window.location.search}`);
  }, [router]);
  return null;
}
