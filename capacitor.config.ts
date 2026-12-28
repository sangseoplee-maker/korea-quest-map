import type { CapacitorConfig } from "@capacitor/cli";

// 앱스토어·플레이스토어용 앱 포장 설정 (npm run app:build 로 out/ 을 만든 뒤 cap sync)
// appId 는 스토어에 한 번 올리면 바꿀 수 없음 → 첫 제출 전에 확정할 것
const config: CapacitorConfig = {
  appId: "com.seoulquestmap.app",
  appName: "Live Tourist Map",
  webDir: "out",
  plugins: {
    LocalNotifications: {
      // 알림 작은 아이콘(흰색 실루엣): android/app/src/main/res/drawable-*/ic_stat_icon.png
      smallIcon: "ic_stat_icon",
      iconColor: "#2c6be0",
    },
  },
};

export default config;
