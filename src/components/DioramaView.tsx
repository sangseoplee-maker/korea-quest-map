"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Locale } from "@/lib/i18n";
import { buildScene, holdStreetLight, isJeju, lightScene, skyTexture, type Built } from "./map/dioramaScene";
import { loadNature } from "./map/nature";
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

// 틸트시프트: 가운데 띠는 또렷, 위아래로 갈수록 흐림 (가로·세로 두 번)
const TiltShader = {
  uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() }, focus: { value: 0.47 }, band: { value: 0.14 }, amount: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 dir; uniform float focus; uniform float band; uniform float amount; varying vec2 vUv;
    void main(){
      float k = smoothstep(band, band + 0.32, abs(vUv.y - focus)) * amount;
      vec4 c = vec4(0.0); float tot = 0.0;
      for (int i = -5; i <= 5; i++) { float w = exp(-float(i * i) / 10.0); c += texture2D(tDiffuse, vUv + dir * float(i) * k) * w; tot += w; }
      gl_FragColor = c / tot;
    }`,
};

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
    controls.enablePan = false;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = 1.42;
    controls.autoRotate = spin;
    controls.autoRotateSpeed = 0.7;

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const tiltH = new ShaderPass(TiltShader);
    const tiltV = new ShaderPass(TiltShader);
    // 틸트시프트(위아래 흐림)는 끔 — 언제나 화면 전체가 또렷하게
    tiltH.enabled = tiltV.enabled = false;
    composer.addPass(tiltH);
    composer.addPass(tiltV);
    composer.addPass(new OutputPass());

    let built: Built | null = null;
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const px = 1 / (w * renderer.getPixelRatio());
      tiltH.uniforms.dir.value.set(px * 2.2 * renderer.getPixelRatio(), 0);
      tiltV.uniforms.dir.value.set(0, (px * 2.2 * renderer.getPixelRatio() * w) / h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const back = holdStreetLight(night);
    // 나무·사람 모형을 받음. 못 받으면(오프라인) 예전 각진 나무로
    const getKit = loadDioKit(isJeju(placeId)).catch(() => null);
    getKit.then(async (kit) => [kit, kit ? null : await loadNature()] as const).then(([kit, trees]) => {
      if (!alive) return;
      const sub = `${nameKo !== name ? nameKo + " · " : ""}${DIORAMA_TEXT.tag[locale]}`;
      built = buildScene(placeId, night, name, sub, trees, kit, renderer);
      if (!built) return;
      scene.add(built.root);
      const { R, H } = built;
      lightScene(scene, built, night);
      const tall = H > R * 1.6;
      const tgtY = tall ? H * 0.42 : Math.min(H * 0.3, R * 0.8) - R * 0.08;
      controls.target.set(0, tgtY, 0);
      // 받침 전체(옆 단면까지)가 화면에 들어오게: 세로 화면이면 더 멀리
      const aspect = el.clientWidth / Math.max(1, el.clientHeight);
      const dist = Math.max(R * 4.9, H * (tall ? 2.9 : 2.5), (R * (aspect < 1 ? 6.3 : 5.6)) / Math.min(aspect, 1.13)); // 마지막 항: 좁은 화면에서도 받침 양옆이 들어오게
      // 높은 탑은 또렷한 띠를 넓게 (꼭대기가 뭉개지지 않게)
      tiltH.uniforms.band.value = tiltV.uniforms.band.value = tall ? 0.3 : 0.14;
      // 모형이 정한 첫 시점 (긴 다리처럼 옆에서 봐야 하는 것): 방위각·거리·높이 비율
      const cv = built.cam;
      const yaw = cv?.yaw ?? Math.PI / 4, cd = dist * (cv?.dist ?? 1), hr = cd * 0.877;
      camera.position.set(Math.sin(yaw) * hr, tgtY + cd * 0.5 * (cv?.lift ?? 1), Math.cos(yaw) * hr);
      controls.minDistance = dist * 0.35;
      controls.maxDistance = dist * 1.6;
      camera.near = dist * 0.01;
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
      controls.update();
      composer.render();
    };
    loop();

    api.current = {
      setSpin: (v) => {
        controls.autoRotate = v;
      },
      snap: () => {
        composer.render();
        return renderer.domElement.toDataURL("image/png");
      },
    };
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      built?.dispose();
      if (built) disposeAll(built.root);
      back();
      (scene.background as THREE.Texture | null)?.dispose();
      composer.dispose();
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
