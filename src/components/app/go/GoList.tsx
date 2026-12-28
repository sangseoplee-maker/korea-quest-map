"use client";
// 관광정보 탭의 '가는 방법': 네 줄 → 누르면 자세히 화면에서 안내. 안내 글은 무거워 목록이 보인 뒤에 미리 받아 둠
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { cityOf } from "@/lib/cities";
import { getArea } from "@/lib/areas";
import { photoNote, photoOf } from "@/lib/photos";
import { PLACES } from "@/lib/places";
import { useDetail } from "../Detail";
import { useSkin } from "../look/skin";
import { Photo } from "../Photo";
import { placeFocus, type Focus } from "../shared";
import { useUi } from "../uiText";
import u from "../ui.module.css";
import { GO_IDS, GO_PLACE, type GoId } from "./facts";
import { GO_LIST } from "./list";
import g from "./Go.module.css";

const load = () => import("./GuideBody");
const GuideBody = dynamic(load, { ssr: false, loading: () => <div className={g.wait} /> });
const placeOf = (id: GoId) => PLACES.find((p) => p.id === GO_PLACE[id])!;
/** 보고 있는 지역의 도시로 가는 길을 앞에 */
const HERE: Record<string, GoId> = { busan: "busan", gangwon: "east", jeju: "jeju" };

export function GoList({ area, goMap }: { area: string; goMap: (f: Focus) => void }) {
  const { l } = useUi(), T = GO_LIST[l], detail = useDetail(), skin = useSkin();
  useEffect(() => {
    const t = window.setTimeout(() => void load(), 1200);
    return () => window.clearTimeout(t);
  }, []);
  const here = HERE[cityOf(getArea(area))], ids = here ? [here, ...GO_IDS.filter((x) => x !== here)] : GO_IDS;
  const open = (id: GoId, el?: HTMLElement) => {
    const p = placeOf(id);
    detail.open({
      style: skin(p.id).style,
      src: el?.querySelector<HTMLElement>("[data-im]"),
      label: T.row[id][0],
      img: photoOf(p.id),
      note: { of: p.name, ...photoNote(p.id) },
      short: true,
      body: (
        <GuideBody
          id={id}
          map={(label) => (
            <button type="button" className={u.cta} onClick={() => goMap(placeFocus(p))}>
              {label}
            </button>
          )}
          other={(k, className, inside) => (
            <button type="button" className={className} onClick={() => open(k)}>
              {inside}
            </button>
          )}
        />
      ),
    });
  };
  return (
    <section>
      <h2 className={u.sec}>{T.h}</h2>
      <ul className={g.list}>
        {ids.map((id) => (
          <li key={id}>
            <button type="button" className={u.press} onClick={(e) => open(id, e.currentTarget)}>
              <span className={g.im} data-im>
                <Photo src={photoOf(GO_PLACE[id])} name={T.row[id][0]} />
              </span>
              <span>
                <b>{T.row[id][0]}</b>
                <small>{T.row[id][1]}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
