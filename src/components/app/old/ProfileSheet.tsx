"use client";
// 내 정보 › 아바타 꾸미기 + 재미있는 여행 프로필 편집 시트
import { useState } from "react";
import {
  ACCS, AGES, ANIMALS, CLOTH, EYES, FACIALS, FURS, GENDERS, HAIRS, HAIR_COLORS, HATS, LABEL, MOUTHS, MOUTH_LABEL, OUTFITS, PRESETS, SCENES, SKINS, SPICY, STEPS, TYPES, WITHS,
  randomStory, type Animal, type MyProfile, type StoryLook,
} from "@/lib/storyAvatar";
import { proto } from "@/lib/protoStore";
import StoryAvatar from "../StoryAvatar";
import a from "./App.module.css";
import p from "./Profile.module.css";

type Tab = "who" | "face" | "wear" | "extra" | "me";
const TABS: [Tab, string][] = [
  ["who", "캐릭터"],
  ["face", "얼굴"],
  ["wear", "옷·모자"],
  ["extra", "소품·배경"],
  ["me", "내 프로필"],
];

export default function ProfileSheet({ init, onClose, toast, start = "who" }: { init: MyProfile; onClose: () => void; toast: (s: string) => void; start?: Tab }) {
  const [me, setMe] = useState<MyProfile>(init);
  const [tab, setTab] = useState<Tab>(start);
  const look = me.look;
  const setLook = (x: Partial<StoryLook>) => setMe({ ...me, look: { ...look, ...x } });
  const person = look.kind === "person";
  const type = TYPES.find((t) => t.id === me.type) ?? TYPES[0];

  const chips = <K extends keyof StoryLook>(key: K, list: readonly StoryLook[K][], label: (v: StoryLook[K]) => string = (v) => LABEL[String(v)]?.ko ?? String(v)) => (
    <div className={p.opts}>
      {list.map((v) => (
        <button key={String(v)} className={look[key] === v ? p.on : ""} onClick={() => setLook({ [key]: v } as Partial<StoryLook>)} aria-pressed={look[key] === v}>
          {label(v)}
        </button>
      ))}
    </div>
  );
  const swatches = (key: "skin" | "hairColor" | "outfitColor" | "hatColor" | "fur", colors: string[]) => (
    <div className={p.swatches}>
      {colors.map((c, i) => (
        <button key={i} style={{ background: c }} className={look[key] === i ? p.swOn : ""} onClick={() => setLook({ [key]: i })} aria-label={`색 ${i + 1}`} />
      ))}
    </div>
  );

  return (
    <div className={a.backdrop} onClick={onClose}>
      <div className={`${a.sheet} ${p.sheet}`} onClick={(e) => e.stopPropagation()}>
        <div className={a.grab} />
        <button type="button" className={a.sheetX} onClick={onClose} aria-label="닫기">
          ✕
        </button>
        <div className={p.preview}>
          <StoryAvatar look={look} size={150} />
          <div className={p.previewSide}>
            <b className={p.typeName}>
              {type.emoji} {type.name}
            </b>
            <small className={a.muted}>“{type.line}”</small>
            <button className={p.dice} onClick={() => setLook(randomStory())}>
              🎲 아무거나 골라 줘
            </button>
          </div>
        </div>
        <div className={p.tabs}>
          {TABS.map(([k, l]) => (
            <button key={k} className={tab === k ? p.tabOn : ""} onClick={() => setTab(k)}>
              {l}
            </button>
          ))}
        </div>

        <div className={p.body}>
          {tab === "who" && (
            <>
              <h4>캐릭터 고르기</h4>
              <div className={p.presets}>
                {PRESETS.map((x) => (
                  <button
                    key={x.id}
                    className={look.kind === x.look.kind && (look.kind !== "person" || look.hair === x.look.hair) ? p.on : ""}
                    onClick={() => setLook({ ...x.look, scene: look.scene })}
                  >
                    <StoryAvatar look={x.look} size={58} />
                    <span>{x.label}</span>
                  </button>
                ))}
              </div>
              <h4>사람 · 동물</h4>
              {chips("kind", ["person", ...ANIMALS])}
              {person ? (
                <>
                  <h4>피부색</h4>
                  {swatches("skin", SKINS)}
                  <h4>머리 모양</h4>
                  {chips("hair", HAIRS)}
                  <h4>머리색</h4>
                  {swatches("hairColor", HAIR_COLORS)}
                </>
              ) : (
                <>
                  <h4>털색</h4>
                  {swatches("fur", FURS[look.kind as Animal].map((f) => f[0]))}
                </>
              )}
            </>
          )}

          {tab === "face" && (
            <>
              <h4>눈</h4>
              {chips("eyes", EYES)}
              <h4>입</h4>
              {chips("mouth", MOUTHS, (v) => MOUTH_LABEL[v])}
              {person && (
                <>
                  <h4>얼굴 포인트</h4>
                  {chips("facial", FACIALS)}
                </>
              )}
            </>
          )}

          {tab === "wear" && (
            <>
              <h4>옷</h4>
              {chips("outfit", OUTFITS)}
              <h4>옷 색</h4>
              {swatches("outfitColor", CLOTH)}
              <h4>모자</h4>
              {chips("hat", HATS)}
              {look.hat !== "none" && (
                <>
                  <h4>모자 색</h4>
                  {swatches("hatColor", CLOTH)}
                </>
              )}
            </>
          )}

          {tab === "extra" && (
            <>
              <h4>소품</h4>
              {chips("acc", ACCS)}
              <h4>배경</h4>
              <div className={p.presets}>
                {SCENES.map((sc) => (
                  <button key={sc} className={look.scene === sc ? p.on : ""} onClick={() => setLook({ scene: sc })}>
                    <StoryAvatar look={{ ...look, scene: sc }} size={58} />
                    <span>{LABEL[sc].ko}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === "me" && (
            <>
              <h4>나이대</h4>
              <div className={p.opts}>
                {AGES.map((x) => (
                  <button key={x} className={me.age === x ? p.on : ""} onClick={() => setMe({ ...me, age: x })}>
                    {x}
                  </button>
                ))}
              </div>
              <h4>성별</h4>
              <div className={p.opts}>
                {GENDERS.map((x) => (
                  <button key={x} className={me.gender === x ? p.on : ""} onClick={() => setMe({ ...me, gender: x })}>
                    {x}
                  </button>
                ))}
              </div>
              <h4>
                나의 여행 유형 <small className={a.muted}>카드를 누르면 본캐, ‘+ 부캐’로 2개까지 더</small>
              </h4>
              <div className={p.types}>
                {TYPES.map((t) => (
                  <div
                    key={t.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={me.type === t.id}
                    className={`${p.type} ${me.type === t.id ? p.typeOn : me.sub.includes(t.id) ? p.typeSub : ""}`}
                    onClick={() => setMe({ ...me, type: t.id, sub: me.sub.filter((x) => x !== t.id) })}
                    onKeyDown={(e) => e.key === "Enter" && setMe({ ...me, type: t.id, sub: me.sub.filter((x) => x !== t.id) })}
                  >
                    <span className={p.typeEmoji}>{t.emoji}</span>
                    <b>{t.name}</b>
                    <small>{t.line}</small>
                    {me.type === t.id ? (
                      <em className={p.mainTag}>본캐</em>
                    ) : (
                      <button
                        type="button"
                        className={p.subBtn}
                        onClick={(e) => {
                          e.stopPropagation();
                          const has = me.sub.includes(t.id);
                          if (!has && me.sub.length >= 2) return toast("부캐는 2개까지만!");
                          setMe({ ...me, sub: has ? me.sub.filter((x) => x !== t.id) : [...me.sub, t.id] });
                        }}
                      >
                        {me.sub.includes(t.id) ? "부캐 ✓" : "+ 부캐"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <h4>
                매운맛 레벨 {"🌶️".repeat(me.spicy + 1)} <small className={a.muted}>{SPICY[me.spicy]}</small>
              </h4>
              <input className={p.range} type="range" min={0} max={4} value={me.spicy} onChange={(e) => setMe({ ...me, spicy: +e.target.value })} />
              <h4>하루 걸음 수</h4>
              <div className={p.opts}>
                {STEPS.map((x, i) => (
                  <button key={x} className={me.steps === i ? p.on : ""} onClick={() => setMe({ ...me, steps: i })}>
                    {x}
                  </button>
                ))}
              </div>
              <h4>주로 누구랑?</h4>
              <div className={p.opts}>
                {WITHS.map((x) => (
                  <button key={x} className={me.with === x ? p.on : ""} onClick={() => setMe({ ...me, with: x })}>
                    {x}
                  </button>
                ))}
              </div>
              <h4>한 줄 소개</h4>
              <input className={p.bio} value={me.bio} maxLength={40} onChange={(e) => setMe({ ...me, bio: e.target.value })} placeholder="예: 떡볶이 지도 완성하러 왔어요" />
            </>
          )}
        </div>

        <button
          className={a.primary}
          onClick={() => {
            proto.setMe({ ...me, bio: me.bio.trim() });
            toast("프로필을 저장했어요");
            onClose();
          }}
        >
          저장하기
        </button>
      </div>
    </div>
  );
}
