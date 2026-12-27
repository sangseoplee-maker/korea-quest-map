"use client";
import type { CSSProperties, ReactNode } from "react";
import { useLook } from "@/lib/look";
import { modelOf, toneOf } from "./models";
import { Turn } from "./Turn";

/** 자세히 화면에 입힐 것: 추천 디자인에서는 장소마다의 색과, 모형이 있으면 돌려 보는 모형 */
export function useSkin() {
  const look = useLook();
  return (id: string, name = ""): { style?: CSSProperties; more?: ReactNode } => (look === "mix" ? { style: toneOf(id), more: modelOf(id) ? <Turn id={id} name={name} /> : undefined } : {});
}
