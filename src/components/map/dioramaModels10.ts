import * as THREE from "three";
import { Batch, makeKit } from "./dioramaKit";
import { water, type DioModel } from "./dioramaModels";
import { lmGroup, lmInto, type LmBox } from "./landmarkGlb";

/**
 * 디오라마 11차: 제주 — 모두 블렌더 glb (scripts/blender/landmarks_jeju.py → public/models/lm/<id>.glb).
 * 원점 = 장소 핀(관광공사 좌표), 바다 쪽·방향은 스크립트 주석. 바다·넓은 뭍 판은 three 쪽(지도에선 걷어내 실제 바다·땅을 씀).
 * 벼랑·폭포·화산처럼 실제 지형(DEM)이 이미 그리는 자연 명소는 지도에 얹지 않고(noMap) '디오라마로 보기' 창에서만.
 * 예전 three.js 모형이 없으니 glb를 못 받으면 빈 모형(핀만).
 */

const empty = (): DioModel => ({ group: new THREE.Group() });

function sea(g: THREE.Group, night: boolean, y = 0, size = 420) {
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2).translate(0, y, 0), water(night)));
}

function glb(id: string, box: LmBox, opt: Omit<DioModel, "group">, deco?: (g: THREE.Group, night: boolean) => void, night = false): DioModel {
  const { group, ready } = lmGroup(id, night, box, empty, (g) => deco?.(g, night));
  return { group, ready, ...opt };
}

// ───────── 지도에 얹는 것 (사람이 지은 것)
const seongeup = (n: boolean) => glb("seongeup-village", [-42, -38, 42, 46, 16], { keep: [42, 42], path: 0, walk: [[-2, -38, 2, 46, 0]], cam: { yaw: -0.7 } }, undefined, n);
const gwandeokjeong = (n: boolean) => glb("gwandeokjeong", [-14, -10, 14, 16, 13], { keep: [14, 13], path: 0, walk: [[-13, 7, 13, 16, 0]] }, undefined, n);
const dongmun = (n: boolean) => glb("dongmun-market", [-52, -20, 52, 24, 10], { keep: [52, 22], path: 0, walk: [[-46, -11, 46, -7, 0], [-38, 10, 38, 14, 0]] }, undefined, n);
const bangju = (n: boolean) => glb("bangju-church", [-45, -30, 45, 30, 11], { keep: [34, 18], path: 0 }, undefined, n);
const osulloc = (n: boolean) => glb("osulloc", [-60, -60, 60, 60, 12], { keep: [30, 18], path: 0, walk: [[-2, 14, 2, 45, 0]] }, undefined, n);

function ihoHorses(night: boolean): DioModel {
  // 빨간 말 = 핀(0, 0), 흰 말 = 북쪽 87m (OSM 등대 자리). 창에선 바다와 남동쪽 모래사장을 깔아 줌
  return glb("iho-horse-lighthouse", [-12, -96, 40, 10, 14], { clip: true, keep: [40, 90], clears: [[0, 0, 12], [8.8, -86.5, 12]], path: 0, cam: { yaw: -Math.PI * 0.6, dist: 1.1 } }, (g) => {
    sea(g, night, -1.2);
    const b = new Batch();
    b.box(260, 0.4, 160, makeKit(night).M("#d9cfb8", undefined, { roughness: 1 }), 90, -1.4, 90);
    b.build(g);
  }, night);
}

function saeyeongyo(night: boolean): DioModel {
  return glb("saeyeongyo", [-50, -105, 50, 115, 54], { clip: true, keep: [30, 100], path: 0, cam: { yaw: Math.PI * 0.3 } }, (g) => sea(g, night, -1.0), night);
}

/** 신창 풍차해안: 받침·탑·산책로는 glb, 도는 날개는 따로 glb(sinchang-rotor)를 탑마다 */
function sinchang(night: boolean): DioModel {
  const towers: [number, number][] = [[-120, -160], [-100, -80], [-130, 0], [-95, 80], [-125, 160], [-40, 120]];
  const rotors: THREE.Group[] = [];
  const m = glb("sinchang-windmills", [-170, -200, 140, 200, 80], { clip: true, keep: [140, 200], path: 0, cam: { yaw: -Math.PI * 0.75, dist: 1.0 } }, (g) => {
    sea(g, night, -0.6, 520);
    const b = new Batch();
    b.box(150, 1.0, 420, makeKit(night).M("#6f9e52", undefined, { roughness: 1 }), 75, -1.0, 0);
    b.build(g);
    for (const [x, z] of towers) {
      const r = new THREE.Group();
      r.position.set(x, 68.5, z - 3.5);
      g.add(r);
      void lmInto(r, "sinchang-rotor", night, [-39, -1, 39, 1, 1]);
      rotors.push(r);
    }
  }, night);
  return { ...m, update: (t: number) => rotors.forEach((r, i) => (r.rotation.z = t * 0.6 + i * 0.7)) };
}

// ───────── 창에서만 (실제 지형이 이미 있는 자연 명소)
// 창의 받침 잔디 윗면(y 0)이 바다판을 덮지 않게 모형을 dy만큼 올려 둠 (보통 1.2m, 벼랑 위가 원점인 주상절리는 바다가 -20m라 21.2m) — 지도엔 안 얹으니 창에서만
const nat = (id: string, box: LmBox, opt: Omit<DioModel, "group"> = {}, dy = 1.2) => (n: boolean): DioModel => {
  const m = glb(id, box, { noMap: true, clip: true, path: 0, ...opt }, undefined, n);
  const w = new THREE.Group();
  m.group.position.y = dy;
  w.add(m.group);
  return { ...m, group: w };
};

export const BUILD11: Record<string, (night: boolean) => DioModel> = {
  "seongeup-village": seongeup,
  gwandeokjeong,
  "dongmun-market": dongmun,
  "bangju-church": bangju,
  osulloc,
  "iho-horse-lighthouse": ihoHorses,
  saeyeongyo,
  "sinchang-windmills": sinchang,
  yongduam: nat("yongduam", [-60, -40, 60, 24, 12], { cam: { yaw: Math.PI * 0.9 } }),
  jusangjeolli: nat("jusangjeolli", [-110, -44, 110, 40, 12], { ground: () => 0, cam: { yaw: Math.PI * 0.15, lift: 0.5 } }, 21.2),
  "cheonjiyeon-falls": nat("cheonjiyeon-falls", [-44, -53, 44, 55, 30], { cam: { yaw: 0.1 } }),
  "jeongbang-falls": nat("jeongbang-falls", [-80, -42, 80, 40, 32], { cam: { yaw: 0.2 } }),
  "cheonjeyeon-falls": nat("seonimgyo", [-70, -60, 70, 60, 10], { cam: { yaw: 0.6 } }),
  "seongsan-ilchulbong": nat("seongsan-ilchulbong", [-150, -75, 75, 75, 40], { mini: 0.2, cam: { yaw: -0.8 } }),
  baengnokdam: nat("baengnokdam", [-115, -115, 115, 115, 38], { mini: 0.125, forest: true }),
  seopjikoji: nat("seopjikoji", [-110, -90, 110, 80, 26], { cam: { yaw: 0.5 } }),
  yongmeori: nat("yongmeori", [-140, -40, 140, 60, 30], { cam: { yaw: Math.PI * 0.8 } }),
  soesokkak: nat("soesokkak", [-54, -75, 54, 75, 22], { cam: { yaw: 0.3, lift: 0.8 } }),
};
