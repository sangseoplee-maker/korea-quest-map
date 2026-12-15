/**
 * 구역 디오라마 미리보기 (앱에 넣기 전 휴대폰에서 열어 보는 단독 페이지)
 * 빌드: node scripts/build-district-preview.mjs → out-district/
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildDistrict, QUALITY, type DistrictData } from "../../src/components/district/buildDistrict";
import { SEASON_DAY, smooth, sunDir, type Season } from "../../src/components/district/sun";
import type { TreeModel } from "../../src/components/map/nature";

declare const __DATA_URL__: string;
declare const __TREES_URL__: string;

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const params = new URLSearchParams(location.search);
const lowEnd = params.get("q") === "low" || (params.get("q") !== "high" && (Math.min(screen.width, screen.height) < 500 || (navigator.hardwareConcurrency ?? 8) <= 4));
const Q = QUALITY[lowEnd ? "low" : "high"];

let season: Season = (params.get("season") as Season) || "spring";
let hour = params.has("t") ? +params.get("t")! : 14.5;
let playing = false;

function treeGeo(part: { p: number[]; i: number[] }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(part.p, 3));
  g.setIndex(part.i);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

async function main() {
  const status = $("#status");
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) {
    status.textContent = "이 브라우저는 3D(WebGL 2)를 지원하지 않아요";
    return;
  }
  status.textContent = "지도 불러오는 중…";
  const [data, raw] = await Promise.all([
    fetch(__DATA_URL__).then((r) => r.json() as Promise<DistrictData>),
    fetch(__TREES_URL__)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);
  const trees: TreeModel[] | null = raw
    ? Object.entries(raw.models as Record<string, { kind: TreeModel["kind"]; crown: { p: number[]; i: number[] }; trunk: { p: number[]; i: number[] } }>).map(([name, m]) => ({
        name,
        kind: m.kind,
        crown: treeGeo(m.crown),
        trunk: m.trunk.i.length ? treeGeo(m.trunk) : null,
      }))
    : null;
  status.textContent = "디오라마 짓는 중…";
  await new Promise((r) => setTimeout(r, 30));

  const host = $("#view");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowEnd ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const t0 = performance.now();
  const D = buildDistrict(data, trees, Q);
  scene.add(D.root);
  console.log("built", ((performance.now() - t0) / 1000).toFixed(1) + "s", D.stats);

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
  const sm = lowEnd ? 2048 : 4096;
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
  const fit = () => {
    const portrait = host.clientHeight > host.clientWidth;
    // 세로 화면: 남쪽에서 내려다봐 긴 쪽(남북)이 위아래로 / 가로 화면: 남동쪽에서 비스듬히
    const dist = portrait ? 5000 : 3100;
    const yaw = portrait ? -0.22 : -0.62, pitch = portrait ? 0.92 : 0.78;
    camera.position.set(controls.target.x + Math.sin(yaw) * Math.cos(pitch) * -dist, controls.target.y + Math.sin(pitch) * dist, controls.target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  };
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  fit();
  new ResizeObserver(resize).observe(host);
  // 끌어서 옮길 때 판 밖으로 나가지 않게
  controls.addEventListener("change", () => {
    const t = controls.target;
    t.x = Math.max(-D.size.hw, Math.min(D.size.hw, t.x));
    t.z = Math.max(-D.size.hd, Math.min(D.size.hd, t.z));
  });

  // 이름표
  const labelBox = $("#labels");
  const labelEls = D.labels.map((l) => {
    const el = document.createElement("div");
    el.className = "label";
    el.textContent = l.text.ko;
    labelBox.appendChild(el);
    return el;
  });
  const v3 = new THREE.Vector3();
  const placeLabels = () => {
    const w = host.clientWidth, h = host.clientHeight;
    const dist = camera.position.distanceTo(controls.target);
    D.labels.forEach((l, i) => {
      v3.copy(l.pos).project(camera);
      const el = labelEls[i];
      const show = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1 && dist < 5200;
      el.style.display = show && showLabels ? "" : "none";
      if (show) el.style.transform = `translate(${((v3.x + 1) / 2) * w}px, ${((1 - v3.y) / 2) * h}px) translate(-50%, -120%)`;
    });
  };
  let showLabels = true;

  // 하늘·빛
  const applyTime = () => {
    const day = SEASON_DAY[season];
    const s = sunDir(day, hour);
    const night = smooth(4, -7, s.elev);
    const dusk = smooth(18, 2, s.elev) * (1 - smooth(0, -6, s.elev));
    const dir = s.elev > -4 ? new THREE.Vector3(s.x, Math.max(0.05, s.y), s.z) : new THREE.Vector3(0.35, 0.8, 0.45); // 밤: 달빛 (남동쪽 높이)
    dir.normalize();
    sun.position.copy(dir).multiplyScalar(3000);
    sun.target.position.set(0, 0, 0);
    const day1 = 1 - night;
    sun.color.set(night > 0.5 ? "#8ea6e8" : "#fff2dc").lerp(new THREE.Color("#ff9a52"), dusk * 0.85);
    sun.intensity = night > 0.5 ? 0.55 : 0.4 + 2.4 * day1 * (0.55 + 0.45 * smooth(2, 35, s.elev));
    hemi.color.set("#e6f0ff").lerp(new THREE.Color("#4a5c99"), night);
    hemi.groundColor.set(season === "winter" ? "#c7ccd2" : "#b39d80").lerp(new THREE.Color("#262433"), night);
    hemi.intensity = 0.35 + 0.9 * day1 + 0.45 * night;
    renderer.toneMappingExposure = 1.0 + night * 0.25;
    D.setLook(season, night);
    // 배경
    const top = new THREE.Color(season === "winter" ? "#cfdbe4" : "#dde6ea").lerp(new THREE.Color("#f4c9a6"), dusk * 0.7).lerp(new THREE.Color("#141b2e"), night);
    const bot = new THREE.Color(season === "winter" ? "#eef2f5" : "#eeebe4").lerp(new THREE.Color("#f2d9c4"), dusk * 0.6).lerp(new THREE.Color("#1f2840"), night);
    document.body.style.background = `radial-gradient(120% 90% at 50% 40%, #${bot.getHexString()} 0%, #${top.getHexString()} 100%)`;
    document.body.classList.toggle("dark", night > 0.5);
    $("#clock").textContent = `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;
    ($("#time") as HTMLInputElement).value = String(Math.round(hour * 60));
    document.querySelectorAll<HTMLButtonElement>("[data-season]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.season === season)));
  };
  applyTime();

  document.querySelectorAll<HTMLButtonElement>("[data-season]").forEach((b) =>
    b.addEventListener("click", () => {
      season = b.dataset.season as Season;
      applyTime();
    }),
  );
  ($("#time") as HTMLInputElement).addEventListener("input", (e) => {
    hour = +(e.target as HTMLInputElement).value / 60;
    applyTime();
  });
  $("#play").addEventListener("click", () => {
    playing = !playing;
    $("#play").textContent = playing ? "❚❚" : "▶";
  });
  $("#labelsBtn").addEventListener("click", () => {
    showLabels = !showLabels;
    $("#labelsBtn").setAttribute("aria-pressed", String(showLabels));
  });
  $("#info").addEventListener("click", () => $("#dialog").toggleAttribute("open"));
  $("#close").addEventListener("click", () => $("#dialog").removeAttribute("open"));
  // 미리보기 확인용: 정해진 시점으로
  const views: Record<string, [number, number, number, number, number, number]> = {
    top: [-40, 20, 60, -40, 5200, 61],
    palace: [-60, 30, -60, 420, 520, 560],
    gate: [-60, 30, 300, 200, 160, 620],
    square: [-50, 20, 700, 380, 260, 1200],
    north: [-120, 60, -500, 380, 420, 120],
  };
  const setView = (v: string) => {
    if (!views[v]) return;
    const [tx, ty, tz, cx, cy, cz] = views[v];
    controls.target.set(tx, ty, tz);
    camera.position.set(cx, cy, cz);
  };
  setView(params.get("view") ?? "");
  // 화면 기록·점검용 (캡처 스크립트가 부름)
  Object.assign(window, {
    __view: (v: string | number[]) => (Array.isArray(v) ? (controls.target.set(v[0], v[1], v[2]), camera.position.set(v[3], v[4], v[5])) : setView(v)),
    __look: (s: Season, h: number) => ((season = s), (hour = h), applyTime()),
  });
  controls.autoRotate = params.get("spin") === "1";
  controls.autoRotateSpeed = 0.35;

  status.textContent = "";
  status.style.display = "none";
  let last = performance.now();
  const loop = () => {
    const now = performance.now(), dt = (now - last) / 1000;
    last = now;
    if (playing) {
      hour = (hour + dt * 0.4) % 24; // 1초에 24분
      applyTime();
    }
    controls.update();
    const dist = camera.position.distanceTo(controls.target);
    D.update(now / 1000, dt, dist);
    renderer.render(scene, camera);
    placeLabels();
    requestAnimationFrame(loop);
  };
  loop();
  (window as unknown as { __ready: boolean }).__ready = true;
}

main().catch((e) => {
  console.error(e);
  $("#status").textContent = "불러오지 못했어요: " + (e?.message ?? e);
});
