import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { TreeModel } from "../map/nature";
import { buildDistrict, QUALITY, type DistrictData } from "./buildDistrict";
import { SEASON_DAY, smooth, sunDir, type Season } from "./sun";

/**
 * 구역 디오라마 장면: 렌더러·카메라·해·이름표·돌리기를 한데 묶음.
 * 앱 화면(DistrictView)과 단독 미리보기(preview/district)가 같이 씀.
 */
export interface DistrictScene {
  setLook(season: Season, hour: number): { night: number; dusk: number };
  setLabels(on: boolean): void;
  /** 판 위 한 곳(지역 좌표 x 동, z 남)을 가까이 보여 주고 핀 꽂기 */
  focus(x: number, z: number, pin?: string): void;
  view(v: number[]): void;
  setSpin(on: boolean): void;
  canvas: HTMLCanvasElement;
  dispose(): void;
}

export function lowEndDevice() {
  if (typeof window === "undefined") return false;
  return Math.min(screen.width, screen.height) < 500 || (navigator.hardwareConcurrency ?? 8) <= 4;
}

export function createDistrictScene(
  host: HTMLElement,
  labelBox: HTMLElement,
  data: DistrictData,
  trees: TreeModel[] | null,
  opt: { lowEnd: boolean; lang?: "ko" | "en"; labelClass: string; pinClass?: string },
): DistrictScene {
  const Q = QUALITY[opt.lowEnd ? "low" : "high"];
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opt.lowEnd ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const D = buildDistrict(data, trees, Q);
  scene.add(D.root);

  // 받침 아래 그림자 (배경 위에 떠 있는 느낌)
  const shadowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(64, 64, 10, 64, 64, 64);
    g.addColorStop(0, "rgba(20,30,40,0.45)");
    g.addColorStop(1, "rgba(20,30,40,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const under = new THREE.Mesh(new THREE.PlaneGeometry(D.size.hw * 3.2, D.size.hd * 3.0), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  under.rotation.x = -Math.PI / 2;
  under.position.y = -60;
  scene.add(under);

  const hemi = new THREE.HemisphereLight("#e6f0ff", "#b39d80", 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff1d6", 2.6);
  sun.castShadow = true;
  const sm = opt.lowEnd ? 2048 : 4096;
  sun.shadow.mapSize.set(sm, sm);
  const span = Math.hypot(D.size.hw, D.size.hd) * 1.02;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 10, far: 6000 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(30, 1, 5, 20000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 60;
  controls.maxDistance = 6500;
  controls.maxPolarAngle = 1.38;
  controls.screenSpacePanning = false;
  controls.target.set(-40, 30, 60);
  const place = (dist: number, yaw: number, pitch: number) =>
    camera.position.set(controls.target.x - Math.sin(yaw) * Math.cos(pitch) * dist, controls.target.y + Math.sin(pitch) * dist, controls.target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  const fit = () => {
    // 세로 화면: 남쪽에서 내려다봐 긴 쪽(남북)이 위아래로 / 가로 화면: 남동쪽에서 비스듬히
    const portrait = host.clientHeight > host.clientWidth;
    place(portrait ? 5000 : 3100, portrait ? -0.22 : -0.62, portrait ? 0.92 : 0.78);
  };
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  fit();
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  // 끌어서 옮길 때 판 밖으로 나가지 않게
  controls.addEventListener("change", () => {
    const t = controls.target;
    t.x = Math.max(-D.size.hw, Math.min(D.size.hw, t.x));
    t.z = Math.max(-D.size.hd, Math.min(D.size.hd, t.z));
  });

  // 이름표
  const lang = opt.lang ?? "ko";
  const labels = D.labels.map((l) => {
    const el = document.createElement("div");
    el.className = opt.labelClass;
    el.textContent = l.text[lang];
    labelBox.appendChild(el);
    return { el, pos: l.pos };
  });
  let showLabels = true;
  let pin: { el: HTMLElement; pos: THREE.Vector3 } | null = null;
  const v3 = new THREE.Vector3();
  const placeLabels = () => {
    const w = host.clientWidth, h = host.clientHeight;
    const dist = camera.position.distanceTo(controls.target);
    const all = pin ? [...labels, pin] : labels;
    for (const l of all) {
      v3.copy(l.pos).project(camera);
      const show = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1 && dist < 5200 && (l === pin || (showLabels && !l.el.dataset.under));
      l.el.style.display = show ? "" : "none";
      if (show) l.el.style.transform = `translate(${((v3.x + 1) / 2) * w}px, ${((1 - v3.y) / 2) * h}px) translate(-50%, -120%)`;
    }
  };

  const C = (c: string) => new THREE.Color(c);
  const setLook = (season: Season, hour: number) => {
    const s = sunDir(SEASON_DAY[season], hour);
    const night = smooth(4, -7, s.elev);
    const dusk = smooth(18, 2, s.elev) * (1 - smooth(0, -6, s.elev));
    const dir = s.elev > -4 ? new THREE.Vector3(s.x, Math.max(0.05, s.y), s.z) : new THREE.Vector3(0.35, 0.8, 0.45); // 밤: 달빛
    dir.normalize();
    sun.position.copy(dir).multiplyScalar(3000);
    const day1 = 1 - night;
    sun.color.set(night > 0.5 ? "#8ea6e8" : "#fff2dc").lerp(C("#ff9a52"), dusk * 0.85);
    sun.intensity = night > 0.5 ? 0.55 : 0.4 + 2.4 * day1 * (0.55 + 0.45 * smooth(2, 35, s.elev));
    hemi.color.set("#e6f0ff").lerp(C("#4a5c99"), night);
    hemi.groundColor.set(season === "winter" ? "#c7ccd2" : "#b39d80").lerp(C("#262433"), night);
    hemi.intensity = 0.35 + 0.9 * day1 + 0.45 * night;
    renderer.toneMappingExposure = 1.0 + night * 0.25;
    D.setLook(season, night);
    return { night, dusk };
  };

  let raf = 0, last = performance.now(), alive = true;
  const loop = () => {
    if (!alive) return;
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    controls.update();
    D.update(now / 1000, dt, camera.position.distanceTo(controls.target));
    renderer.render(scene, camera);
    placeLabels();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    canvas: renderer.domElement,
    setLook,
    setLabels(on) {
      showLabels = on;
    },
    setSpin(on) {
      controls.autoRotate = on;
      controls.autoRotateSpeed = 0.35;
    },
    focus(x, z, name) {
      const y = D.ground(x, z);
      controls.target.set(x, y + 10, z);
      place(620, -0.3, 0.72);
      if (name) {
        pin?.el.remove();
        const el = document.createElement("div");
        el.className = opt.pinClass ?? opt.labelClass;
        el.textContent = `📍 ${name}`;
        labelBox.appendChild(el);
        pin = { el, pos: new THREE.Vector3(x, y + 30, z) };
        // 핀과 겹치는 이름표는 숨김 (같은 곳 이름이 두 번 보이지 않게)
        for (const l of labels) if (Math.hypot(l.pos.x - x, l.pos.z - z) < 25) l.el.dataset.under = "1";
      }
    },
    view(v) {
      controls.target.set(v[0], v[1], v[2]);
      camera.position.set(v[3], v[4], v[5]);
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      D.dispose();
      shadowTex.dispose();
      under.geometry.dispose();
      (under.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      for (const l of labels) l.el.remove();
      pin?.el.remove();
    },
  };
}

/** 계절·시각에 맞는 배경 (CSS background 값) */
export function skyCss(season: Season, look: { night: number; dusk: number }) {
  const { night, dusk } = look;
  const top = new THREE.Color(season === "winter" ? "#cfdbe4" : "#dde6ea").lerp(new THREE.Color("#f4c9a6"), dusk * 0.7).lerp(new THREE.Color("#141b2e"), night);
  const bot = new THREE.Color(season === "winter" ? "#eef2f5" : "#eeebe4").lerp(new THREE.Color("#f2d9c4"), dusk * 0.6).lerp(new THREE.Color("#1f2840"), night);
  return `radial-gradient(120% 90% at 50% 40%, #${bot.getHexString()} 0%, #${top.getHexString()} 100%)`;
}

/** 위도·경도 → 구역 지역 좌표 (x 동, z 남; 미터) */
export function toDistrictXZ(data: Pick<DistrictData, "center">, lat: number, lon: number): [number, number] {
  const [la0, lo0] = data.center;
  return [(lon - lo0) * 111320 * Math.cos((la0 * Math.PI) / 180), -(lat - la0) * 110540];
}
