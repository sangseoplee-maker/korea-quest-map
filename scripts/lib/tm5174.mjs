/**
 * 인허가 자료의 좌표(EPSG:5174, 베셀 타원체 중부원점 TM) → 위도·경도(WGS84).
 * proj4 정의 +proj=tmerc +lat_0=38 +lon_0=127.0028902777778 +k=1 +x_0=200000 +y_0=500000 +ellps=bessel
 *   +towgs84=-115.80,474.99,674.11,1.16,-2.31,-1.63,6.43 와 같은 셈 (강원·제주도 이 자료는 모두 중부원점)
 */
const D = Math.PI / 180;
const BESSEL = { a: 6377397.155, f: 1 / 299.1528128 };
const WGS = { a: 6378137, f: 1 / 298.257223563 };
const LAT0 = 38 * D, LON0 = 127.0028902777778 * D, X0 = 200000, Y0 = 500000;
const SEC = D / 3600;
const [TX, TY, TZ, RX, RY, RZ, S] = [-115.8, 474.99, 674.11, 1.16 * SEC, -2.31 * SEC, -1.63 * SEC, 1 + 6.43e-6];

const e2 = (g) => g.f * (2 - g.f);
function arc(phi, g) {
  const e = e2(g);
  return g.a * ((1 - e / 4 - (3 * e * e) / 64 - (5 * e ** 3) / 256) * phi - ((3 * e) / 8 + (3 * e * e) / 32 + (45 * e ** 3) / 1024) * Math.sin(2 * phi) + ((15 * e * e) / 256 + (45 * e ** 3) / 1024) * Math.sin(4 * phi) - ((35 * e ** 3) / 3072) * Math.sin(6 * phi));
}

export function from5174(x, y) {
  const g = BESSEL, e = e2(g), ep = e / (1 - e);
  // TM → 베셀 위·경도
  const mu = (arc(LAT0, g) + (y - Y0)) / (g.a * (1 - e / 4 - (3 * e * e) / 64 - (5 * e ** 3) / 256));
  const q = (1 - Math.sqrt(1 - e)) / (1 + Math.sqrt(1 - e));
  const p1 = mu + ((3 * q) / 2 - (27 * q ** 3) / 32) * Math.sin(2 * mu) + ((21 * q * q) / 16 - (55 * q ** 4) / 32) * Math.sin(4 * mu) + ((151 * q ** 3) / 96) * Math.sin(6 * mu);
  const sn = Math.sin(p1), cs = Math.cos(p1), T = Math.tan(p1) ** 2, C = ep * cs * cs;
  const N = g.a / Math.sqrt(1 - e * sn * sn), R = (g.a * (1 - e)) / (1 - e * sn * sn) ** 1.5, d = (x - X0) / N;
  const phi = p1 - ((N * Math.tan(p1)) / R) * ((d * d) / 2 - ((5 + 3 * T + 10 * C - 4 * C * C - 9 * ep) * d ** 4) / 24 + ((61 + 90 * T + 298 * C + 45 * T * T - 252 * ep - 3 * C * C) * d ** 6) / 720);
  const lam = LON0 + (d - ((1 + 2 * T + C) * d ** 3) / 6 + ((5 - 2 * C + 28 * T - 3 * C * C + 8 * ep + 24 * T * T) * d ** 5) / 120) / cs;
  // 베셀 → 지구 중심 좌표 → 옮기고 돌려 WGS84
  const n = g.a / Math.sqrt(1 - e * Math.sin(phi) ** 2);
  const X = n * Math.cos(phi) * Math.cos(lam), Y = n * Math.cos(phi) * Math.sin(lam), Z = n * (1 - e) * Math.sin(phi);
  const X2 = TX + S * (X - RZ * Y + RY * Z), Y2 = TY + S * (RZ * X + Y - RX * Z), Z2 = TZ + S * (-RY * X + RX * Y + Z);
  const w = e2(WGS), r = Math.hypot(X2, Y2);
  let la = Math.atan2(Z2, r * (1 - w));
  for (let i = 0; i < 6; i++) la = Math.atan2(Z2 + (w * WGS.a * Math.sin(la)) / Math.sqrt(1 - w * Math.sin(la) ** 2), r);
  return { lat: la / D, lon: Math.atan2(Y2, X2) / D };
}
