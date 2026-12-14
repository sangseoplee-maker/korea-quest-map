import { BUILD, type DioModel } from "./dioramaModels";
import { BUILD2 } from "./dioramaModels2";
import { BUILD3 } from "./dioramaModels3";
import { BUILD4 } from "./dioramaModels4";
import { BUILD5 } from "./dioramaModels5";

/** 디오라마 모형 찾기 (1·2차 dioramaModels, 3차 dioramaModels2, 4차 dioramaModels3, 5차 dioramaModels4, 6차 dioramaModels5) */
export function buildDioramaAny(id: string, night: boolean): DioModel | null {
  const f = BUILD[id] ?? BUILD2[id] ?? BUILD3[id] ?? BUILD4[id] ?? BUILD5[id];
  return f ? f(night) : null;
}
