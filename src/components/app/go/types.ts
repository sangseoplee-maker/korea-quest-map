// '가는 방법' 안내 글의 모양. 글은 ko·en·zh·ja.ts, 숫자는 facts.ts
import type { GoId, Hood, Hub, Site, Term, Zone } from "./facts";

/** 가는 방법 하나 */
export interface Way {
  id: string;
  name: string;
  /** 견줄 막대: [가장 빠름, 가장 느림] 분 */
  min: readonly [number, number];
  time: string;
  fare: string;
  /** 누구에게 맞는지 한 줄 */
  fit: string;
  facts: [string, string][];
  steps: string[];
  notes?: string[];
  sites: Site[];
}
export interface Guide {
  title: string;
  lead: string;
  ways: Way[];
  /** 도착한 다음·알아 둘 것: 이름과 방법 */
  after: { h: string; rows: [string, string][] }[];
}
export interface GoText {
  guide: Record<GoId, (t: Term) => Guide>;
  ui: {
    compare: string;
    termH: string;
    term: Record<Term, string>;
    termWho: Record<Term, string>;
    termMove: string;
    hoodH: string;
    hoodP: string;
    hood: Record<Hood, string>;
    rail: string;
    /** 갈아탈 역까지 */
    railTo: (hub: string, time: string, fare: string) => string;
    hub: Record<Hub, string>;
    /** 역에서 그 동네까지 */
    then: Record<Hood, string>;
    express: (time: string, fare: string) => string;
    busNo: (no: string) => string;
    stops: Record<string, string>;
    allBus: string;
    /** 잇는 쉼표 */
    comma: string;
    /** 승차장·첫차·막차 */
    plat: (t: Term, p: string) => string;
    hours: (a: string, b: string) => string;
    night: string;
    zoneH: string;
    zone: Record<Zone, string>;
    taxiCar: [string, string];
    officialH: string;
    asOf: string;
    site: Record<Site, string>;
    othersH: string;
    openMap: Record<GoId, string>;
    share: string;
    copied: string;
    home: string;
    loading: string;
  };
}
