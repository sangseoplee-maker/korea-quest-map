"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Locale } from "@/lib/i18n";
import { buildScene, holdStreetLight, isJeju, lightScene, skyTexture, type Built } from "./map/dioramaScene";
import { pickedSeason, seasonFxOn } from "./map/environment";
import { loadNature } from "./map/nature";
import { dressSeason, driftOf, SeasonDrift } from "./map/seasonFx";
import { loadDioKit } from "./map/street/assets";
import s from "./DioramaView.module.css";

/**
 * 랜드마크 디오라마: 카드에서 '디오라마로 보기'를 누르면 지도와 따로 열리는 작은 장면.
 * 흙 단면이 보이는 받침(잔디·흙·돌·나무 받침대) 위에 랜드마크 모형, 둘레에 나무·사람·가로등,
 * 위아래가 흐린 틸트시프트로 미니어처처럼. 끌어서 돌려 보고, 낮·밤을 바꾸고, 사진으로 저장.
 */

export const DIORAMA_TEXT = {
  open: { ko: "디오라마로 보기", en: "View as diorama", zh: "以微缩模型查看", ja: "ジオラマで見る" },
  hint: { ko: "끌어서 돌려 보기 · 두 손가락으로 확대", en: "Drag to turn · pinch to zoom", zh: "拖动旋转 · 双指缩放", ja: "ドラッグで回転・ピンチで拡大" },
  day: { ko: "낮", en: "Day", zh: "白天", ja: "昼" },
  night: { ko: "밤", en: "Night", zh: "夜晚", ja: "夜" },
  spin: { ko: "자동 회전", en: "Auto-spin", zh: "自动旋转", ja: "自動回転" },
  save: { ko: "사진 저장", en: "Save photo", zh: "保存图片", ja: "写真を保存" },
  close: { ko: "닫기", en: "Close", zh: "关闭", ja: "閉じる" },
  tag: { ko: "디오라마", en: "Diorama", zh: "微缩模型", ja: "ジオラマ" },
} satisfies Record<string, Record<Locale, string>>;

function disposeAll(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mt of mats) {
      for (const v of Object.values(mt)) if (v instanceof THREE.Texture) v.dispose();
      mt.dispose();
    }
  });
}

export default function DioramaView({ placeId, name, nameKo, locale, initialNight, onClose }: { placeId: string; name: string; nameKo: string; locale: Locale; initialNight: boolean; onClose: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [night, setNight] = useState(initialNight);
  const [spin, setSpin] = useState(() => !(typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
  const api = useRef<{ setSpin: (v: boolean) => void; snap: () => string } | null>(null);
  const T = (k: keyof typeof DIORAMA_TEXT) => DIORAMA_TEXT[k][locale];

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    let raf = 0;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.localClippingEnabled = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = night ? 1.1 : 1.0;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = skyTexture(night);
    const camera = new THREE.PerspectiveCamera(28, 1, 1, 20000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    // 두 손가락(오른쪽 끌기)으로 바닥을 따라 옮기기 — 조각 밖으로는 못 나감
    controls.screenSpacePanning = false;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = 1.42;
    controls.autoRotate = spin;
    controls.autoRotateSpeed = 0.7;

    // 곧바로 그림 — 중간 그림판을 거치면 계단 줄임(MSAA)이 꺼져 나뭇잎 가장자리가 하얗게 반짝임

    let built: Built | null = null, reach: { r: number; y: number } | null = null;
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const back = holdStreetLight(night);
    // 설정에서 고른 계절: 나무·잔디 빛깔, 흩날리는 꽃잎·낙엽·눈
    const picked = pickedSeason(), drift = picked && seasonFxOn() ? new SeasonDrift(true) : null;
    if (drift && picked) {
      drift.set(picked === "winter" ? "snow" : driftOf(picked), night ? 0.35 : 1, night);
      scene.add(drift.points);
    }
    let last = 0;
    // 나무·사람 모형을 받음. 못 받으면(오프라인) 예전 각진 나무로
    const getKit = loadDioKit(isJeju(placeId)).catch(() => null);
    getKit.then(async (kit) => [kit, kit ? null : await loadNature()] as const).then(([kit, trees]) => {
      if (!alive) return;
      const sub = `${nameKo !== name ? nameKo + " · " : ""}${DIORAMA_TEXT.tag[locale]}`;
      built = buildScene(placeId, night, name, sub, trees, kit, renderer);
      if (!built) return;
      scene.add(built.root);
      if (picked) {
        const root = built.root;
        dressSeason(root, picked);
        built.ready.then(() => alive && dressSeason(root, picked));
      }
      const { R, H } = built;
      lightScene(scene, built, night);
      const tall = H > R * 1.6;
      const tgtY = built.cam?.at?.[2] ?? (tall ? H * 0.42 : Math.min(H * 0.3, R * 0.8) - R * 0.08);
      // 받침 전체(옆 단면까지)가 화면에 들어오게: 세로 화면이면 더 멀리
      const aspect = el.clientWidth / Math.max(1, el.clientHeight);
      const dist = Math.max(R * 4.9, H * (tall ? 2.9 : 2.5), (R * (aspect < 1 ? 6.3 : 5.6)) / Math.min(aspect, 1.13)); // 마지막 항: 좁은 화면에서도 받침 양옆이 들어오게
      // 모형이 정한 첫 시점 (긴 다리처럼 옆에서 봐야 하는 것): 방위각·거리·높이 비율
      const cv = built.cam;
      const yaw = cv?.yaw ?? Math.PI / 4, cd = cv?.m ?? dist * (cv?.dist ?? 1), hr = cd * 0.877;
      const [ax, az] = cv?.at ?? [0, 0];
      controls.target.set(ax, tgtY, az);
      camera.position.set(ax + Math.sin(yaw) * hr, tgtY + cd * 0.5 * (cv?.lift ?? 1), az + Math.cos(yaw) * hr);
      reach = { r: R * 0.72, y: tgtY };
      controls.minDistance = cv?.m ? Math.min(14, cv.m * 0.25) : dist * (cv?.dist && cv.dist < 0.9 ? 0.1 : 0.28);
      controls.maxDistance = dist * 1.6;
      camera.near = cv?.m ? 1 : dist * 0.01;
      camera.far = dist * 20;
      camera.updateProjectionMatrix();
      controls.update();
      resize();
    });

    const t0 = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const t = (performance.now() - t0) / 1000;
      built?.update(t, camera.position);
      if (reach) {
        const q = controls.target, x = Math.max(-reach.r, Math.min(reach.r, q.x)), z = Math.max(-reach.r, Math.min(reach.r, q.z));
        camera.position.x += x - q.x;
        camera.position.y += reach.y - q.y;
        camera.position.z += z - q.z;
        q.set(x, reach.y, z);
      }
      controls.update();
      drift?.update(Math.min(0.1, t - last), controls.target, camera.position.distanceTo(controls.target) * 0.6, el.clientHeight, renderer.getPixelRatio());
      last = t;
      renderer.render(scene, camera);
    };
    loop();

    api.current = {
      setSpin: (v) => {
        controls.autoRotate = v;
      },
      snap: () => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL("image/png");
      },
    };
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      built?.dispose();
      drift?.dispose();
      if (built) disposeAll(built.root);
      back();
      (scene.background as THREE.Texture | null)?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
    // 낮·밤을 바꾸면 장면을 새로 만듦 (자동 회전은 따로)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId, night, name, nameKo, locale]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const save = () => {
    const url = api.current?.snap();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `${nameKo.replace(/\s+/g, "_")}_diorama.png`;
    a.click();
  };

  return (
    <div className={s.wrap} role="dialog" aria-modal="true" aria-label={`${name} ${T("tag")}`}>
      <div ref={host} className={s.stage} />
      <div className={s.top}>
        <div className={s.title}>
          <b>{name}</b>
          <span>🏝️ {T("tag")}</span>
        </div>
        <button className={s.x} onClick={onClose} aria-label={T("close")}>
          ✕
        </button>
      </div>
      <div className={s.bar}>
        <div className={s.seg} role="group">
          <button className={!night ? s.on : ""} onClick={() => setNight(false)} aria-pressed={!night}>
            ☀️ {T("day")}
          </button>
          <button className={night ? s.on : ""} onClick={() => setNight(true)} aria-pressed={night}>
            🌙 {T("night")}
          </button>
        </div>
        <button
          className={spin ? s.on : ""}
          aria-pressed={spin}
          onClick={() => {
            setSpin(!spin);
            api.current?.setSpin(!spin);
          }}
        >
          🔄 {T("spin")}
        </button>
        <button onClick={save}>📷 {T("save")}</button>
      </div>
      <p className={s.hint}>{T("hint")}</p>
    </div>
  );
}
