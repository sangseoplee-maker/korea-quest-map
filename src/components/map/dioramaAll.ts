import { BUILD, type DioModel } from "./dioramaModels";
import { BUILD2 } from "./dioramaModels2";
import { BUILD3 } from "./dioramaModels3";
import { BUILD4 } from "./dioramaModels4";
import { BUILD5 } from "./dioramaModels5";
import { BUILD6 } from "./dioramaModels6";
import { BUILD7 } from "./dioramaModels7";
import { BUILD8 } from "./dioramaModels8";
import { BUILD9 } from "./dioramaModels9";
import { BUILD10 } from "./gyeongbokHallsDio";
import { BUILD11 } from "./dioramaModels10";
import { BUILD12 } from "./dioramaModels11";
import { BUILD13 } from "./dioramaModels12";
import { BUILD14 } from "./dioramaCoast";
import { BUILD16 } from "./dioramaParks";
import { BUILD15 } from "./dioramaTowns";
import { BUILD17 } from "./dioramaBuildings";
import { lotteBusan } from "./dioramaThemePark";
import { BUILD18 } from "./dioramaJeju";
import { BUILD19 } from "./dioramaPlaced";
import { BUILD20 } from "./dioramaSpots";
import { TEMPLES } from "./dioramaTemples";
import { cheongunLibrary } from "./cheongunLibrary";
import { mmcaSeoul } from "./mmcaSeoul";
import { bukchon } from "./bukchon";
import { comfortSeoul } from "./comfortSeoul";

/** 블렌더 + 한 장씩 얹은 기와 등 사진 대조로 새로 지은 것 (가장 먼저 찾음) */
const BUILD21: Record<string, (night: boolean) => DioModel> = { "cheongun-library": cheongunLibrary, "v-mmca": mmcaSeoul, bukchon, t3417988: comfortSeoul };

/** 디오라마 모형 찾기 (1·2차 dioramaModels, 3차 dioramaModels2, 4차 dioramaModels3, 5차 dioramaModels4, 6차 dioramaModels5, 7차 dioramaModels6, 8차 dioramaModels7, 9차 사진 대조 dioramaModels8, 10차 dioramaModels9, 경회루·향원정 블렌더 glb gyeongbokHallsDio, 11차 제주 블렌더 glb dioramaModels10, 12차 사진 대조로 다시 지은 것 dioramaModels11, 13차 실제 지도 조각 dioramaModels12, 14차 바닷가 dioramaCoast, 15차 골목·시장 dioramaTowns — 뒤 넷을 먼저 찾음) */
export function buildDioramaAny(id: string, night: boolean): DioModel | null {
  const f = BUILD21[id] ?? (id === "lotteworld-busan" ? lotteBusan : BUILD19[id]) ?? TEMPLES[id] ?? BUILD20[id] ?? BUILD18[id] ?? BUILD17[id] ?? BUILD16[id] ?? BUILD15[id] ?? BUILD14[id] ?? BUILD13[id] ?? BUILD12[id] ?? BUILD[id] ?? BUILD2[id] ?? BUILD3[id] ?? BUILD4[id] ?? BUILD5[id] ?? BUILD6[id] ?? BUILD7[id] ?? BUILD8[id] ?? BUILD9[id] ?? BUILD10[id] ?? BUILD11[id];
  return f ? f(night) : null;
}

/** 디오라마 보기 지도의 청계천 물길 (cheonggyeStream) */
export { buildCheonggye } from "./cheonggyeStream";
