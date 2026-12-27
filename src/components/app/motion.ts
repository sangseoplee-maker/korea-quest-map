// 화면 움직임 공용 도구. 기준은 .claude/skills/ui-motion-guide (transform·opacity·clip-path만, 닫힘이 열림보다 짧게)
/** 나타남·누름 / 화면 위에서 옮겨 감 / 아래에서 올라오는 화면 (ui.module.css의 --out·--io·--sheet와 같은 값) */
export const OUT = "cubic-bezier(.23,1,.32,1)", IO = "cubic-bezier(.77,0,.175,1)", SHEET = "cubic-bezier(.32,.72,0,1)";
/** '동작 줄이기'를 켠 사람 */
export const calm = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** element.animate와 같음. 동작 줄이기에서는 움직임은 빼고 흐려짐만 짧게 남김 (흐려짐이 없으면 바로 끝) */
export function play(el: Element, frames: Keyframe[], o: KeyframeAnimationOptions): Animation {
  if (!calm()) return el.animate(frames, o);
  const fade = frames.every((f) => f.opacity !== undefined);
  return el.animate(fade ? frames.map((f) => ({ opacity: f.opacity })) : [], { fill: o.fill, duration: fade ? Math.min(Number(o.duration) || 0, 150) : 1 });
}

/** 올라왔던(넓은 화면은 옆에서 들어온) 화면을 들어온 쪽으로 돌려보냄. 올라오는 중이면 그 자리에서부터 */
export function leave(el: HTMLElement, wide = false): Animation {
  const c = getComputedStyle(el), at = { opacity: c.opacity, transform: c.transform };
  if (calm()) return el.animate([{ opacity: c.opacity }, { opacity: 0 }], { duration: 130, fill: "forwards" });
  return el.animate([at, wide ? { opacity: 0, transform: "translateX(24px)" } : { opacity: c.opacity, transform: "translateY(100%)" }], { duration: wide ? 160 : 260, easing: wide ? OUT : SHEET, fill: "forwards" });
}
