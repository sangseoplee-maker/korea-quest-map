"use client";

import { useEffect, useRef } from "react";
import { randomLook, type AvatarLook } from "@/lib/avatar";
import { CHARS, CHAR_GROUP_LABEL, charFor, charThumb, type CharGroup } from "@/lib/charas";
import type { Locale } from "@/lib/i18n";
import s from "./QuestMap.module.css";

export interface AvatarLabels {
  title: string; name: string; skin: string; hair: string; hairColor: string; eyes: string; outfit: string;
  outfitColor: string; hat: string; acc: string; pet: string; random: string; done: string; myLoc: string;
  privacy: string; close: string; share: string; shareHint: string;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const PICK = { ko: "캐릭터 고르기", en: "Pick your character", zh: "选择角色", ja: "キャラクターを選ぶ" } as const;
const GROUPS: CharGroup[] = ["girl", "boy", "animal"];

/** 내 캐릭터 고르기: 위에 미리보기(가끔 걸어 보임), 아래에 여자·남자·동물 15종 */
export default function AvatarEditor({
  look, locale, labels, onChange, onClose, onLocate, share, onShare,
}: {
  share?: boolean; // undefined면 공유 기능 없음
  onShare: (on: boolean) => void;
  look: AvatarLook;
  locale: Locale;
  labels: AvatarLabels;
  onChange: (l: AvatarLook) => void;
  onClose: () => void;
  onLocate: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ set: (l: AvatarLook) => void; hop: () => void } | null>(null);
  const lookRef = useRef(look);

  // 미리보기 (three.js는 열 때만 불러옴)
  useEffect(() => {
    let raf = 0;
    let dead = false;
    let cleanup = () => {};
    Promise.all([import("three"), import("./map/avatar3d")]).then(([THREE, { buildAvatar }]) => {
      if (dead || !host.current) return;
      const W = 150, H = 150;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(W, H);
      renderer.toneMapping = THREE.NeutralToneMapping;
      host.current.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight("#ffffff", "#c9b99a", 1.6));
      const sun = new THREE.DirectionalLight("#fff4e0", 2.2);
      sun.position.set(2, 4, 3);
      scene.add(sun);
      const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
      cam.position.set(0, 1.15, 4.3);
      cam.lookAt(0, 0.68, 0);
      let model = buildAvatar(lookRef.current);
      scene.add(model.group);
      const dispose = (o: import("three").Object3D) =>
        o.traverse((m) => {
          const mesh = m as import("three").Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((x) => x.dispose());
        });
      api.current = {
        set: (l) => {
          const rot = model.group.rotation.y;
          scene.remove(model.group);
          dispose(model.group);
          model = buildAvatar(l);
          model.group.rotation.y = rot;
          scene.add(model.group);
          model.hop();
        },
        hop: () => model.hop(),
      };
      let walk = 0;
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        const t = now / 1000;
        // 8초마다 몇 걸음 걸어 보이고, 나머지는 서서 두리번
        const walking = t % 8 > 5.5 ? 1 : 0;
        walk += (walking - walk) * 0.08;
        model.group.rotation.y = Math.sin(t * 0.5) * 0.6;
        model.update(t, walk);
        renderer.render(scene, cam);
      };
      raf = requestAnimationFrame(tick);
      cleanup = () => {
        dispose(model.group);
        renderer.dispose();
        renderer.domElement.remove();
      };
    });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      cleanup();
      api.current = null;
    };
  }, []);

  const set = (patch: Partial<AvatarLook>) => {
    const next = { ...look, ...patch };
    lookRef.current = next;
    api.current?.set(next);
    onChange(next);
  };

  const cur = charFor(look);
  return (
    <section className={`${s.hud} ${s.avatarPanel}`}>
      <button className={s.x} onClick={onClose} aria-label={labels.close}>
        ✕
      </button>
      <h4>{labels.title}</h4>
      <div className={s.avTop}>
        <div ref={host} className={s.avPreview} onClick={() => api.current?.hop()} />
        <div className={s.avSide}>
          <label className={s.col}>
            <span>{labels.name}</span>
            <input value={look.name} maxLength={12} onChange={(e) => set({ name: e.target.value })} placeholder="🙂" />
          </label>
          <button className={s.wide} onClick={() => set(randomLook(look.name))}>
            🎲 {labels.random}
          </button>
          <button className={s.primary} onClick={onLocate}>
            📍 {labels.myLoc}
          </button>
        </div>
      </div>
      <div className={s.avPickTitle}>
        {PICK[locale] ?? PICK.ko} · <b>{cur.name[locale] ?? cur.name.ko}</b>
      </div>
      {GROUPS.map((g) => (
        <div key={g} className={s.avGroup}>
          <span>{CHAR_GROUP_LABEL[g][locale] ?? CHAR_GROUP_LABEL[g].ko}</span>
          <div className={s.avGrid}>
            {CHARS.filter((c) => c.group === g).map((c) => (
              <button
                key={c.id}
                className={cur.id === c.id ? s.avPickOn : ""}
                aria-label={c.name[locale] ?? c.name.ko}
                aria-pressed={cur.id === c.id}
                onClick={() => set({ char: c.id })}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={charThumb(BASE, c.id)} alt="" width={64} height={64} loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      ))}
      {share !== undefined && (
        <label className={s.shareRow}>
          <input type="checkbox" checked={share} onChange={(e) => onShare(e.target.checked)} />
          <span>
            {labels.share}
            <small>{labels.shareHint}</small>
          </span>
        </label>
      )}
      <small className={s.src}>🔒 {labels.privacy}</small>
      <button className={s.wide} onClick={onClose}>
        {labels.done}
      </button>
    </section>
  );
}
