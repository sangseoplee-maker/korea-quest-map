/**
 * 구역 디오라마 미리보기 (앱에 넣기 전 휴대폰에서 열어 보는 단독 페이지)
 * 빌드: node scripts/build-district-preview.mjs → out-district/
 */
import * as THREE from "three";
import type { DistrictData } from "../../src/components/district/buildDistrict";
import { createDistrictScene, skyCss, toDistrictXZ } from "../../src/components/district/scene";
import type { Season } from "../../src/components/district/sun";
import type { TreeModel } from "../../src/components/map/nature";

declare const __DATA_URL__: string;
declare const __TREES_URL__: string;

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const params = new URLSearchParams(location.search);
const lowEnd = params.get("q") === "low" || (params.get("q") !== "high" && (Math.min(screen.width, screen.height) < 500 || (navigator.hardwareConcurrency ?? 8) <= 4));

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

  const t0 = performance.now();
  const S = createDistrictScene($("#view"), $("#labels"), data, trees, { lowEnd, labelClass: "label" });
  console.log("built", ((performance.now() - t0) / 1000).toFixed(1) + "s");

  // 하늘·빛
  const applyTime = () => {
    const look = S.setLook(season, hour);
    document.body.style.background = skyCss(season, look);
    document.body.classList.toggle("dark", look.night > 0.5);
    $("#clock").textContent = `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;
    ($("#time") as HTMLInputElement).value = String(Math.round(hour * 60));
    document.querySelectorAll<HTMLButtonElement>("[data-season]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.season === season)));
  };
  applyTime();
  let showLabels = true;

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
    S.setLabels(showLabels);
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
    if (views[v]) S.view(views[v]);
  };
  setView(params.get("view") ?? "");
  // 화면 기록·점검용 (캡처 스크립트가 부름)
  Object.assign(window, {
    __view: (v: string | number[]) => (Array.isArray(v) ? S.view(v) : setView(v)),
    __look: (s: Season, h: number) => ((season = s), (hour = h), applyTime()),
  });
  S.setSpin(params.get("spin") === "1");
  // 장소에 핀 꽂아 보기: ?lat=..&lon=..&pin=이름
  if (params.has("lat")) S.focus(...toDistrictXZ(data, +params.get("lat")!, +params.get("lon")!), params.get("pin") ?? undefined);

  status.textContent = "";
  status.style.display = "none";
  let last = performance.now();
  const tick = () => {
    const now = performance.now(), dt = (now - last) / 1000;
    last = now;
    if (playing) {
      hour = (hour + dt * 0.4) % 24; // 1초에 24분
      applyTime();
    }
    requestAnimationFrame(tick);
  };
  tick();
  (window as unknown as { __ready: boolean }).__ready = true;
}

main().catch((e) => {
  console.error(e);
  $("#status").textContent = "불러오지 못했어요: " + (e?.message ?? e);
});
