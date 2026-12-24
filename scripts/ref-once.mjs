// 한 번만 쓰는 작업: 재래시장 통로·지붕·가게 종류(OSM)와 관광공사 상세 사진 주소를 로그로 찍음 (돌린 뒤 지움)
const S = {"t3083333": ["온천시장", 35.222967, 129.083003], "t2869135": ["초량시장", 35.118645, 129.040033], "t995455": ["해운대시장", 35.161475, 129.162711], "t2741571": ["고분다리전통시장", 37.542356, 127.131641], "t2741602": ["암사종합시장", 37.550859, 127.128821], "t992309": ["보성시장", 33.50324, 126.527957], "t1013246": ["동문재래시장", 33.511531, 126.526046], "t2737330": ["동문수산시장", 33.512375, 126.525718], "t993261": ["서문공설시장", 33.511342, 126.517936], "t2860687": ["제주동문공설시장", 33.512526, 126.528199], "t2765319": ["서부두수산시장", 33.517008, 126.530001], "t2763900": ["서면시장", 35.155708, 129.057934], "t132771": ["강릉 중앙시장", 37.753997, 128.898632], "t132772": ["강릉 동부시장", 37.760049, 128.900701], "t132773": ["강릉 서부시장", 37.755086, 128.89115], "t3069503": ["강릉농산물새벽시장", 37.757435, 128.906806], "t1253279": ["이태원시장", 37.533832, 126.990063], "t132183": ["광장시장", 37.57012, 126.999799], "t1013527": ["광장시장 한복매장", 37.570182, 126.998051], "t2522037": ["인현시장", 37.563986, 126.995325], "t2907085": ["망원월드컵시장", 37.557637, 126.905902], "t2499807": ["망원시장", 37.556022, 126.906452], "t1590323": ["통인시장", 37.580767, 126.969948], "t1018702": ["국제시장 먹자골목", 35.101091, 129.028051], "t132190": ["부산 자갈치시장", 35.096611, 129.030576], "t1878218": ["부평깡통시장", 35.101559, 129.026021], "t132576": ["신동아 수산물시장", 35.096811, 129.029051], "t1013716": ["국제시장 젊음의거리", 35.101522, 129.028295], "t986063": ["남포동건어물도매시장", 35.097306, 129.034495], "t976820": ["제주시민속오일시장 (2, 7일)", 33.496896, 126.47579], "t1942298": ["남항시장", 35.088882, 129.04225], "t2791430": ["불란지야시장", 33.250297, 126.424009], "t132595": ["중문향토오일시장", 33.250583, 126.423947], "t2858406": ["중문회포장센터 새벽야시장", 33.246628, 126.429268], "t132200": ["동대문종합시장", 37.570919, 127.00732], "t1013559": ["동대문종합시장 액세서리상가", 37.570919, 127.00732], "t1013584": ["동대문종합시장 한복상가", 37.570919, 127.00732], "t2759976": ["충신시장", 37.575, 127.0053], "t2765213": ["동묘벼룩시장", 37.5732, 127.0177], "t2739481": ["종로꽃시장", 37.572349, 127.006293], "t273746": ["황학동 벼룩시장", 37.569065, 127.017821], "t2589070": ["서울 중앙시장", 37.566728, 127.019762], "t132217": ["서울 중부시장", 37.565086, 127.001922], "t132182": ["서울 평화시장", 37.569367, 127.007996], "t132186": ["서울 광희시장", 37.568631, 127.011885], "t132241": ["방산 종합시장", 37.568723, 127.000805], "t2765334": ["한림매일시장", 33.416108, 126.264925], "t2788365": ["용호시장", 35.115013, 129.112784], "t132160": ["표선오일시장", 33.322514, 126.830393], "t2745620": ["뚝도청춘시장", 37.5378, 127.054828], "t132159": ["고성오일시장", 33.451858, 126.912714], "t2751406": ["노룬산골목시장", 37.536874, 127.064733], "t2776853": ["주문진좌판풍물시장", 37.890545, 128.829075], "t2776857": ["어민수산시장", 37.894208, 128.830837], "t132775": ["강릉 주문진종합시장", 37.891463, 128.826869], "t132774": ["주문진수산시장", 37.89137, 128.827945], "t2776866": ["대포항관광수산시장", 38.17397, 128.605795], "t1013258": ["서귀포매일올레시장", 33.25015, 126.563232], "t992261": ["세화민속오일시장(5일, 0일)", 33.526146, 126.857326], "t2765345": ["함덕민속오일시장", 33.540211, 126.667963], "t2704559": ["방이시장", 37.509952, 127.117866], "t1260275": ["속초관광수산시장", 38.203936, 128.590523], "t3354272": ["속초관광수산시장 회센터", 38.20399, 128.590551], "t132180": ["남대문시장", 37.559186, 126.977654], "sinheung": ["신흥시장", 37.54521, 126.98499], "pungmul": ["서울풍물시장", 37.5734, 127.024]};
const M = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
const wait = (t) => new Promise((r) => setTimeout(r, t));
const K = process.env.TOURAPI_KEY || "", key = K.includes("%") ? K : encodeURIComponent(K);
async function photos() {
  for (const [id] of Object.entries(S)) {
    const c = id.replace(/^t/, "");
    if (!/^[0-9]+$/.test(c)) continue;
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(`https://apis.data.go.kr/B551011/KorService2/detailImage2?serviceKey=${key}&MobileOS=ETC&MobileApp=KoreaQuestMap&_type=json&contentId=${c}&imageYN=Y&numOfRows=14`, { signal: AbortSignal.timeout(20000) });
        const it = (await r.json())?.response?.body?.items?.item;
        for (const x of it ? [].concat(it) : []) console.log("REF", id, x.originimgurl);
        break;
      } catch { await wait(800); }
    }
  }
  for (const [id, q] of [["t132183", "Gwangjang Market"], ["t132183", "Gwangjang Market food stall"], ["t132180", "Namdaemun Market"], ["t132190", "Jagalchi Market inside"], ["arcade", "South Korea traditional market arcade"], ["t1590323", "Tongin Market"], ["t1878218", "Bupyeong Kkangtong Market"], ["t1013246", "Dongmun Market Jeju"], ["t2589070", "Seoul Jungang Market"], ["t1260275", "Sokcho Jungang Market"], ["noryangjin", "Noryangjin fish market"], ["gyeongdong", "Gyeongdong Market"]]) {
    try {
      const r = await fetch("https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", generator: "search", gsrsearch: q + " filetype:bitmap", gsrnamespace: "6", gsrlimit: "14", prop: "imageinfo", iiprop: "url", iiurlwidth: "960" }), { headers: { "User-Agent": "ref-photo-check/1.0" } });
      const j = await r.json();
      for (const p of Object.values(j?.query?.pages || {}).sort((a, b) => a.index - b.index)) console.log("COM", id, p.imageinfo[0].thumburl);
    } catch (e) { console.log("COMERR", id, String(e).slice(0, 80)); }
    await wait(4000);
  }
}
async function osm(ids, m0) {
  for (const id of ids) {
    const [n, la, lo] = S[id], a = `(around:190,${la},${lo})`;
    const q = `[out:json][timeout:60];(nwr["amenity"="marketplace"]${a};nwr["name"~"시장|상가"]${a};way["highway"]${a};way["building"="roof"]${a};way["covered"]${a};way["indoor"]${a};node["shop"]${a};node["amenity"~"restaurant|cafe|fast_food|bar|pub"]${a};node["entrance"]["name"]${a};);out geom;`;
    let j = null;
    for (let t = 0; t < 8 && !j; t++) {
      try {
        const s = await fetch(M[(m0 + t) % 3], { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "map-build" }, signal: AbortSignal.timeout(70000) });
        if (s.ok) j = await s.json();
        else await wait(7000);
      } catch { await wait(5000); }
    }
    if (!j) { console.log("MISS", id, n); continue; }
    const kx = 111320 * Math.cos((la * Math.PI) / 180), kz = 110540;
    const L = (g) => (g || []).map((p) => `${((p.lon - lo) * kx).toFixed(1)},${(-(p.lat - la) * kz).toFixed(1)}`).join(" ");
    const out = [];
    for (const e of j.elements) {
      const t = e.tags || {}, keep = Object.entries(t).filter(([k]) => /^(name|building|amenity|shop|highway|covered|indoor|tunnel|surface|width|layer|level|cuisine|landuse|roof:shape|area|access|entrance)$/.test(k)).map(([k, v]) => `${k}=${v}`).join(";");
      if (e.type === "node") out.push(["n" + e.id, keep, L([e])]);
      else if (e.type === "way") out.push(["w" + e.id, keep, L(e.geometry)]);
      else for (const m of e.members || []) if (m.geometry) out.push(["r" + e.id + ":" + m.role, keep, L(m.geometry)]);
    }
    for (const o of out) console.log("OSM", id, o.join(" | "));
    await wait(1500);
  }
}
const ids = Object.keys(S);
await Promise.all([photos(), osm(ids.filter((_, i) => i % 2 === 0), 0), osm(ids.filter((_, i) => i % 2), 1)]);
