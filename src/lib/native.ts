/**
 * 앱(Capacitor)으로 포장해 돌고 있는지.
 * Capacitor 앱은 페이지가 뜨기 전에 window.Capacitor를 넣어 주므로, 웹에서는 @capacitor/core를 불러오지 않고 알 수 있음.
 */
interface CapGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

function cap(): CapGlobal | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Capacitor?: CapGlobal }).Capacitor;
}

export function isNative(): boolean {
  return !!cap()?.isNativePlatform?.();
}

/** "ios" | "android" | "web" */
export function platform(): string {
  return cap()?.getPlatform?.() ?? "web";
}
