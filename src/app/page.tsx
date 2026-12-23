"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { pickLocale } from "@/lib/i18n";

// 첫 방문: 브라우저 언어에 맞는 탭 화면(지도·커뮤니티·관광정보·내 정보)으로 이동. 웹 기본 주소와 스토어용 앱이 모두 여기서 시작
// 뒤에 붙은 값(?area=·pin=·shop=)은 그대로 넘겨 공유·알림 링크가 이어짐. 탭 없는 지도는 /ko/ 등 언어 주소에 남아 있음
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/${pickLocale(navigator.language)}/app/${window.location.search}`);
  }, [router]);
  return null;
}
