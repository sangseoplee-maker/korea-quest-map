"use client";
// 걸어보기 준비 화면: 거리와 내 아바타가 다 갖춰질 때까지 지도를 가림 (예전 간단한 거리·아바타가 먼저 보였다가 바뀌던 것)
import { useEffect, useState } from "react";
import { josaRo } from "@/lib/josa";
import s from "./WalkVeil.module.css";

type L = "ko" | "en" | "zh" | "ja";
const T = {
  head: { ko: (n: string) => `${josaRo(n)} 내려가는 중`, en: (n: string) => `Heading down to ${n}`, zh: (n: string) => `正在前往${n}`, ja: (n: string) => `${n}へ降りています` },
  over: { ko: (n: string) => `${n} 상공으로 가는 중`, en: (n: string) => `Flying to the sky above ${n}`, zh: (n: string) => `正在前往${n}上空`, ja: (n: string) => `${n}の上空へ移動中` },
  touch: { ko: "왼쪽 아래 조이스틱으로 걷고, 오른쪽 아래 점프로 낮은 담을 넘어요. 점프를 두 번 이어 누르거나 길게 누르면 지붕 높이까지 뛰어요. 화면을 끌면 둘러봐요", en: "Walk with the joystick at the bottom left and jump over low walls with the button at the bottom right. Tap it twice or hold it to jump as high as a roof. Drag the screen to look around", zh: "用左下角的摇杆行走，用右下角的跳跃键越过矮墙，连按两次或长按可以跳到屋顶高，拖动画面环顾四周", ja: "左下のジョイスティックで歩き、右下のジャンプで低い塀を越えます。2回続けて押すか長押しすると屋根の高さまで跳びます。画面をドラッグすると見回せます" },
  mouse: { ko: "WASD나 화살표로 걷고, 마우스로 끌면 둘러봐요. Shift를 누르면 달리고, Space로 점프해요(두 번이나 길게 누르면 지붕 높이까지)", en: "Walk with WASD or the arrow keys. Drag to look around, hold Shift to run, press Space to jump (twice or hold to go as high as a roof)", zh: "用WASD或方向键行走，拖动鼠标环顾，按住Shift跑步，按空格跳跃(连按两次或长按可跳到屋顶高)", ja: "WASDか矢印キーで歩き、ドラッグで見回します。Shiftで走り、Spaceでジャンプします(2回か長押しで屋根の高さまで)" },
  stop: { ko: "지도로 돌아가기", en: "Back to the map", zh: "返回地图", ja: "地図に戻る" },
};

/** k: 준비된 정도 0~1, null = 다 됨 (천천히 걷힘). 걷는 동안 내내 붙어 있음. over = 순간이동으로 가는 장소 이름 */
export default function WalkVeil({ k, area, name, over, locale, onStop }: { k: number | null; area: string; name: string; over?: string; locale: L; onStop: () => void }) {
  const [img, setImg] = useState<string>();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    let on = true;
    void import("@/lib/photos").then((m) => on && setImg(m.areaPhoto(area)));
    return () => {
      on = false;
    };
  }, [area]);
  return (
    <div className={s.veil} data-open={k === null || undefined} inert={k === null}>
      {img && (
        // eslint-disable-next-line @next/next/no-img-element -- 바깥 주소라 next/image 최적화가 없음
        <img src={img} alt="" data-seen={seen || undefined} onLoad={() => setSeen(true)} onError={() => setImg(undefined)} referrerPolicy="no-referrer" />
      )}
      <div className={s.txt} role="status">
        <h2>{over ? T.over[locale](over) : T.head[locale](name)}</h2>
        {!over && <p className={s.touch}>{T.touch[locale]}</p>}
        {!over && <p className={s.mouse}>{T.mouse[locale]}</p>}
        <div className={s.bar} aria-hidden>
          <i style={{ transform: `scaleX(${k ?? 1})` }} />
        </div>
        <button onClick={onStop}>{T.stop[locale]}</button>
      </div>
    </div>
  );
}
