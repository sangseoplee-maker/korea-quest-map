/**
 * 위도·경도 → 기상청 5km 예보 격자 (기상청이 공개한 LCC 투영식). 앱·scripts/build-weather.mjs가 같이 씀
 * @param {number} lat
 * @param {number} lon
 * @returns {[number, number]}
 */
export function kmaGrid(lat, lon) {
  const D = Math.PI / 180, re = 6371.00877 / 5, s1 = 30 * D, s2 = 60 * D, tan = (x) => Math.tan(Math.PI / 4 + x / 2);
  const sn = Math.log(Math.cos(s1) / Math.cos(s2)) / Math.log(tan(s2) / tan(s1));
  const sf = (tan(s1) ** sn * Math.cos(s1)) / sn, ro = (re * sf) / tan(38 * D) ** sn, ra = (re * sf) / tan(lat * D) ** sn, th = (lon - 126) * D * sn;
  return [Math.floor(ra * Math.sin(th) + 43 + 0.5), Math.floor(ro - ra * Math.cos(th) + 136 + 0.5)];
}
