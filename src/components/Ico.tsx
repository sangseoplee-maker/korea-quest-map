import { PALACE, PALACE_URL } from "@/lib/icons";

/** 아이콘 하나: 보통은 이모지 글자, PALACE면 근정전 그림 */
export function Ico({ i, className }: { i: string | undefined; className?: string }) {
  if (i === PALACE)
    // eslint-disable-next-line @next/next/no-img-element -- 작은 SVG 아이콘 (데이터 URL)
    return <img src={PALACE_URL} alt="" aria-hidden draggable={false} className={className} style={{ width: "1.15em", height: "1.15em", verticalAlign: "-0.2em", display: "inline-block" }} />;
  return <>{i}</>;
}

/** 글 속의 PALACE 표시를 그림으로 바꿔서 그림 (예: "@palace 한옥") */
export function IcoText({ text }: { text: string }) {
  const parts = text.split(PALACE);
  return (
    <>
      {parts.map((p, k) => (
        <span key={k}>
          {k > 0 && <Ico i={PALACE} />}
          {p}
        </span>
      ))}
    </>
  );
}
