import { isNative } from "./native";

/**
 * 내 위치 지켜보기. 앱에서는 Capacitor 위치 플러그인(운영체제 권한 창 한 번), 웹에서는 브라우저 위치를 씀.
 * 위치는 앱을 쓰는 동안만 받음(백그라운드 위치 없음). 받은 좌표는 이 기기 안에서 비교하고, 제보·쿠폰을 확인할 때만 서버로 보냄.
 */
export interface Fix {
  coords: { latitude: number; longitude: number; accuracy: number };
}
export interface FixError {
  code: number; // 1 권한 거부, 2 못 찾음, 3 시간 초과 (브라우저 GeolocationPositionError와 같음)
}

const OPTS = { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 };

export function locationSupported(): boolean {
  return isNative() || (typeof navigator !== "undefined" && "geolocation" in navigator);
}

/** 위치 권한이 이미 허락돼 있는지 (모르면 false) */
export async function locationGranted(): Promise<boolean> {
  try {
    if (isNative()) {
      const { Geolocation } = await import("@capacitor/geolocation");
      const p = await Geolocation.checkPermissions();
      return p.location === "granted" || p.coarseLocation === "granted";
    }
    const st = await navigator.permissions?.query({ name: "geolocation" as PermissionName });
    return st?.state === "granted";
  } catch {
    return false;
  }
}

/** 위치 지켜보기 시작. 돌려주는 함수를 부르면 멈춤 */
export function watchLocation(onFix: (p: Fix) => void, onErr: (e: FixError) => void): () => void {
  let stopped = false;
  if (isNative()) {
    let id: string | null = null;
    void (async () => {
      try {
        const { Geolocation } = await import("@capacitor/geolocation");
        let perm = await Geolocation.checkPermissions();
        if (perm.location !== "granted" && perm.coarseLocation !== "granted") perm = await Geolocation.requestPermissions({ permissions: ["location"] });
        if (perm.location !== "granted" && perm.coarseLocation !== "granted") {
          if (!stopped) onErr({ code: 1 });
          return;
        }
        if (stopped) return;
        id = await Geolocation.watchPosition({ ...OPTS, minimumUpdateInterval: 4000 }, (pos, err) => {
          if (stopped) return;
          if (pos) onFix({ coords: { latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy } });
          else if (err) onErr({ code: /denied|permission/i.test(String(err?.message ?? err)) ? 1 : 2 });
        });
        if (stopped && id) void Geolocation.clearWatch({ id });
      } catch {
        if (!stopped) onErr({ code: 2 });
      }
    })();
    return () => {
      stopped = true;
      if (id) void import("@capacitor/geolocation").then(({ Geolocation }) => Geolocation.clearWatch({ id: id! }));
    };
  }
  if (!("geolocation" in navigator)) {
    onErr({ code: 2 });
    return () => {};
  }
  const wid = navigator.geolocation.watchPosition(
    (p) => onFix({ coords: { latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy } }),
    (e) => onErr({ code: e.code }),
    OPTS,
  );
  return () => {
    stopped = true;
    navigator.geolocation.clearWatch(wid);
  };
}
