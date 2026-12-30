/**
 * 같은 곳의 다른 표기인지 (공백·괄호·점 빼고 같거나, 3글자 넘게 서로 포함)
 * 지도의 핀 합치기(QuestMap)와 검색 목록(search.ts)이 같은 잣대를 쓰도록 한곳에 둠
 */
const bare = (x: string) => x.replace(/\s|\(.*?\)|[·.,'’-]/g, "").toLowerCase();
export function sameName(a: string, b: string) {
  const x = bare(a), y = bare(b);
  return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 3 && (x.includes(y) || y.includes(x))));
}
