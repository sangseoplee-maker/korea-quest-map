"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { kakaoMaps, type KakaoMaps } from "@/lib/kakao";
import { checkPin, distM, type LL, type PinCheck } from "@/lib/pinCheck";
import c from "./console.module.css";

/**
 * 가게 위치 핀 찍기 지도 (사장님 등록·관리자 심사 공용)
 * - 실제 지도(OpenStreetMap, 건물 단위까지 보임) 위를 눌러 핀을 꽂고, 끌어서 옮김
 * - 우리 3D 지도에 그려지는 건물 윤곽을 겹쳐 보여 주고, 핀이 든 건물을 칠함
 * - 참고 표시: 주소 검색 위치(회색), GPS 위치와 오차 원(파랑), 이전 위치(점선)
 */
export interface PinRefs {
  addr?: LL | null;
  gps?: { ll: LL; acc: number } | null;
  old?: LL | null;
}

const SEOUL: LL = [37.5665, 126.978];

/** 지도 엔진 공통 손잡이 (카카오맵 또는 Leaflet+OSM) */
interface Engine {
  kind: "kakao" | "osm";
  setPin(ll: LL | null, follow: boolean): void;
  setShapes(around: LL[][], hit: LL[] | null): void;
  setRefs(r: PinRefs | undefined): void;
  destroy(): void;
}
type Pick = (ll: LL) => void;
const r7 = (n: number) => +n.toFixed(7);

async function makeKakao(el: HTMLDivElement, start: LL | null, readOnly: boolean, pick: Pick): Promise<Engine | null> {
  const K = await kakaoMaps();
  if (!K?.Map) return null;
  const map = new K.Map(el, { center: new K.LatLng(...(start ?? SEOUL)), level: start ? 2 : 7 });
  map.addControl(new K.MapTypeControl(), K.ControlPosition.TOPRIGHT); // 지도·스카이뷰(위성) 전환
  map.addControl(new K.ZoomControl(), K.ControlPosition.RIGHT);
  if (!readOnly) K.event.addListener(map, "click", (e: { latLng: { getLat(): number; getLng(): number } }) => pick([r7(e.latLng.getLat()), r7(e.latLng.getLng())]));
  let marker: KakaoMaps = null;
  let shapes: KakaoMaps[] = [];
  let refs: KakaoMaps[] = [];
  const P = (ll: LL) => new K.LatLng(ll[0], ll[1]);
  const ro = new ResizeObserver(() => map.relayout());
  ro.observe(el);
  return {
    kind: "kakao",
    setPin(ll, follow) {
      if (!ll) {
        marker?.setMap(null);
        marker = null;
        return;
      }
      if (!marker) {
        marker = new K.Marker({ position: P(ll), draggable: !readOnly, map });
        K.event.addListener(marker, "dragend", () => {
          const p = marker.getPosition();
          pick([r7(p.getLat()), r7(p.getLng())]);
        });
      } else marker.setPosition(P(ll));
      if (follow) {
        if (map.getLevel() > 3) map.setLevel(2);
        if (!map.getBounds().contain(P(ll))) map.panTo(P(ll));
      }
    },
    setShapes(around, hit) {
      shapes.forEach((x) => x.setMap(null));
      shapes = around.map(
        (p) => new K.Polygon({ map, path: p.map(P), strokeWeight: 1, strokeColor: "#7c4dff", strokeOpacity: 0.45, fillColor: "#7c4dff", fillOpacity: 0.03 }),
      );
      if (hit) shapes.push(new K.Polygon({ map, path: hit.map(P), strokeWeight: 3, strokeColor: "#00a86b", strokeOpacity: 0.9, fillColor: "#00c27a", fillOpacity: 0.3 }));
    },
    setRefs(r) {
      refs.forEach((x) => x.setMap(null));
      refs = [];
      const dot = (ll: LL, color: string, title: string, dash = "solid") =>
        refs.push(new K.Circle({ map, center: P(ll), radius: 3, strokeWeight: 3, strokeColor: color, strokeStyle: dash, fillColor: color, fillOpacity: 0.5 }),
          new K.CustomOverlay({ map, position: P(ll), yAnchor: 2.2, content: `<div style="font:11px sans-serif;background:#fff;border:1px solid ${color};border-radius:6px;padding:1px 4px;color:${color}">${title}</div>` }));
      if (r?.addr) dot(r.addr, "#555", "주소");
      if (r?.old) dot(r.old, "#e65100", "지금 위치", "shortdash");
      if (r?.gps) {
        refs.push(new K.Circle({ map, center: P(r.gps.ll), radius: r.gps.acc, strokeWeight: 1, strokeColor: "#1e88e5", fillColor: "#1e88e5", fillOpacity: 0.08 }));
        dot(r.gps.ll, "#1e88e5", `GPS ±${Math.round(r.gps.acc)}m`);
      }
    },
    destroy() {
      ro.disconnect();
      el.innerHTML = "";
    },
  };
}

async function makeOsm(el: HTMLDivElement, start: LL | null, readOnly: boolean, pick: Pick): Promise<Engine> {
  const mod = await import("leaflet");
  const Lf = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
  const m = Lf.map(el).setView(start ?? SEOUL, start ? 18 : 12);
  Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  }).addTo(m);
  const deco = Lf.layerGroup().addTo(m);
  const refLayer = Lf.layerGroup().addTo(m);
  if (!readOnly) m.on("click", (e: Leaflet.LeafletMouseEvent) => pick([r7(e.latlng.lat), r7(e.latlng.lng)]));
  let pin: Leaflet.Marker | null = null;
  return {
    kind: "osm",
    setPin(ll, follow) {
      if (!ll) {
        pin?.remove();
        pin = null;
        return;
      }
      if (!pin) {
        const icon = Lf.divIcon({ className: c.pinIcon, html: "<span>📍</span>", iconSize: [36, 36], iconAnchor: [18, 34] });
        pin = Lf.marker(ll, { icon, draggable: !readOnly, autoPan: true }).addTo(m);
        pin.on("dragend", () => {
          const p = pin!.getLatLng();
          pick([r7(p.lat), r7(p.lng)]);
        });
      } else pin.setLatLng(ll);
      if (follow && !m.getBounds().pad(-0.15).contains(ll)) m.setView(ll, Math.max(m.getZoom(), 18));
    },
    setShapes(around, hit) {
      deco.clearLayers();
      for (const p of around) Lf.polygon(p, { color: "#7c4dff", weight: 1, opacity: 0.45, fillOpacity: 0.04, interactive: false }).addTo(deco);
      if (hit) Lf.polygon(hit, { color: "#00a86b", weight: 2.5, fillColor: "#00c27a", fillOpacity: 0.3, interactive: false }).addTo(deco);
    },
    setRefs(r) {
      refLayer.clearLayers();
      const dot = (ll: LL, color: string, label: string, dash?: string) =>
        Lf.circleMarker(ll, { radius: 7, color, weight: 2, dashArray: dash, fillColor: color, fillOpacity: 0.35 }).bindTooltip(label).addTo(refLayer);
      if (r?.addr) dot(r.addr, "#666", "주소 검색 위치");
      if (r?.old) dot(r.old, "#e65100", "지금 지도에 있는 위치", "3 3");
      if (r?.gps) {
        Lf.circle(r.gps.ll, { radius: r.gps.acc, color: "#1e88e5", weight: 1, fillOpacity: 0.08, interactive: false }).addTo(refLayer);
        dot(r.gps.ll, "#1e88e5", `GPS (±${Math.round(r.gps.acc)}m)`);
      }
    },
    destroy() {
      m.remove();
    },
  };
}

export default function PinPicker({
  value,
  onChange,
  refs,
  readOnly,
  height = 340,
  onCheck,
}: {
  value: LL | null;
  onChange?: (ll: LL) => void;
  refs?: PinRefs;
  readOnly?: boolean;
  height?: number;
  onCheck?: (c: PinCheck | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const eng = useRef<Engine | null>(null);
  const cb = useRef(onChange);
  const cbCheck = useRef(onCheck);
  const [kind, setKind] = useState<Engine["kind"] | null>(null);
  const [chk, setChk] = useState<PinCheck | null>(null);

  useEffect(() => {
    cb.current = onChange;
    cbCheck.current = onCheck;
  });

  // 지도 만들기 (한 번): 카카오맵이 되면 카카오맵(건물·스카이뷰가 가장 정확), 아니면 OpenStreetMap
  useEffect(() => {
    let dead = false;
    const el = box.current!;
    const pick: Pick = (ll) => cb.current?.(ll);
    void (async () => {
      const e = (await makeKakao(el, value, !!readOnly, pick).catch(() => null)) ?? (await makeOsm(el, value, !!readOnly, pick));
      if (dead) return e.destroy();
      eng.current = e;
      setKind(e.kind);
    })();
    return () => {
      dead = true;
      eng.current?.destroy();
      eng.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 지도는 한 번만 만듦
  }, []);

  useEffect(() => {
    eng.current?.setPin(value, true);
  }, [kind, value]);

  // 우리 지도 건물 윤곽·확인
  useEffect(() => {
    if (!kind) return;
    let dead = false;
    if (!value) {
      eng.current?.setShapes([], null);
      cbCheck.current?.(null);
      return;
    }
    void checkPin(value[0], value[1]).then((r) => {
      if (dead) return;
      eng.current?.setShapes(r.around, r.hit);
      setChk(r);
      cbCheck.current?.(r);
    });
    return () => {
      dead = true;
    };
  }, [kind, value]);

  useEffect(() => {
    eng.current?.setRefs({ addr: refs?.addr, gps: refs?.gps, old: refs?.old });
  }, [kind, refs?.addr, refs?.gps, refs?.old]);

  const addrGap = value && refs?.addr ? Math.round(distM(value, refs.addr)) : null;
  const oldGap = value && refs?.old ? Math.round(distM(value, refs.old)) : null;

  return (
    <div className={c.pinWrap}>
      <div ref={box} className={c.pinMap} style={{ height }} />
      {!readOnly && (
        <p className={c.hint}>
          지도를 확대해 가게 <b>입구가 있는 건물</b>을 누르세요. 핀은 끌어서 옮길 수 있어요.
          {kind === "kakao" && " 오른쪽 위 ‘스카이뷰’로 위성사진을 보면 더 정확해요."}
          {" "}보라색 선은 우리 관광지도에 그려지는 건물이에요.
        </p>
      )}
      {value && (
        <div className={c.pinStatus}>
          <span>
            📍 {value[0].toFixed(6)}, {value[1].toFixed(6)}
          </span>
          {chk && !chk.areaId && <span className={c.bad}>⛔ 아직 관광지도 지역 밖이라 지도에 안 보여요</span>}
          {chk?.areaId && <span className={c.good}>🗺️ {chk.areaName}</span>}
          {chk?.areaId &&
            (chk.inBuilding ? (
              <span className={c.good}>🏠 관광지도 건물 안 ✓</span>
            ) : chk.nearM != null && chk.nearM < 25 ? (
              <span className={c.warnTag}>⚠️ 관광지도 건물 밖 ({chk.nearM}m) — 실제 지도에서 건물 위인지 확인해 주세요</span>
            ) : (
              <span className={c.hint}>ℹ️ 이 자리는 관광지도에 건물 윤곽이 없어요 (작은 건물). 실제 지도·로드뷰 기준으로 맞춰 주세요</span>
            ))}
          {addrGap != null && (addrGap > 80 ? <span className={c.warnTag}>⚠️ 주소 위치와 {addrGap}m 차이</span> : <span className={c.good}>주소와 {addrGap}m</span>)}
          {refs?.gps && value && <span className={distM(value, refs.gps.ll) > Math.max(30, refs.gps.acc) ? c.warnTag : c.good}>GPS와 {Math.round(distM(value, refs.gps.ll))}m</span>}
          {oldGap != null && <span className={c.warnTag}>이전 위치에서 {oldGap}m 이동</span>}
          <a href={`https://map.kakao.com/link/map/${encodeURIComponent("핀 위치")},${value[0]},${value[1]}`} target="_blank" rel="noreferrer">
            카카오맵 대조
          </a>
          <a href={`https://map.kakao.com/link/roadview/${value[0]},${value[1]}`} target="_blank" rel="noreferrer">
            로드뷰로 간판 확인
          </a>
          <a href={`https://map.naver.com/p?c=${value[1]},${value[0]},19,0,0,0,dh`} target="_blank" rel="noreferrer">
            네이버지도 대조
          </a>
        </div>
      )}
    </div>
  );
}
