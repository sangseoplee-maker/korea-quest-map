import type { CapacitorConfig } from "@capacitor/cli";

// 앱스토어·플레이스토어용 앱 포장 설정 (npm run app:build 로 out/ 을 만든 뒤 cap sync)
// appId 는 스토어에 한 번 올리면 바꿀 수 없음 → 첫 제출 전에 확정할 것
// 시험용 '웹 불러오기' 빌드: CAP_SERVER_URL 을 주고 cap sync 하면 앱 안 사본 대신 그 사이트를 띄움
// (웹만 고쳐도 앱에 바로 반영 · 본인 시험용. 스토어 제출 빌드에는 쓰지 말 것 — 애플이 웹만 띄우는 앱은 반려함)
const serverUrl = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: "com.seoulquestmap.app",
  appName: "Seoul Quest Map",
  webDir: "out",
  ...(serverUrl ? { server: { url: serverUrl, cleartext: false } } : {}),
  plugins: {
    LocalNotifications: {
      // 알림 작은 아이콘(흰색 실루엣): android/app/src/main/res/drawable-*/ic_stat_icon.png
      smallIcon: "ic_stat_icon",
      iconColor: "#1c7ed6",
    },
  },
};

export default config;
