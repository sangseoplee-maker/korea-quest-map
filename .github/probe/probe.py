import json, os, re, sys, time, urllib.parse, urllib.request
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"}
def get(u, t=60):
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read().decode("utf-8", "replace")
        except Exception as e:
            err = e; time.sleep(3)
    print("FAIL", u[:120], err); return ""
mode = sys.argv[1]
if mode == "dgk":
    for kw in ["제주 모범음식점", "제주 향토음식", "제주 음식점", "제주 맛집", "착한가격업소", "안심식당", "제주 일반음식점", "제주관광공사", "제주 관광 음식", "모범음식점", "향토음식점", "제주 카페"]:
        for dt in ["FILE", "API"]:
            h = get("https://www.data.go.kr/tcs/dss/selectDataSetList.do?" + urllib.parse.urlencode({"dType": dt, "keyword": kw, "perPage": 40}))
            items = re.findall(r'href="/data/(\d+)/(fileData|openapi)\.do"[^>]*>\s*(?:<span[^>]*>[^<]*</span>)?\s*<span class="title">\s*(.*?)\s*</span>', h, re.S)
            if not items:
                items = [(a, b, "") for a, b in re.findall(r'/data/(\d+)/(fileData|openapi)\.do', h)]
            seen = set()
            for pk, ty, title in items:
                if pk in seen: continue
                seen.add(pk)
                title = re.sub(r"<[^>]+>|\s+", " ", title).strip()
                print(f"@@D {kw} | {dt} | {pk} | {ty} | {title}")
            time.sleep(1)
elif mode == "tour":
    key = os.environ["TOURAPI_KEY"]
    areas = [a for a in json.load(open("src/data/areas.json")) if a.get("city") == "jeju"]
    allf = []
    for sig in (4, 3):
        for page in range(1, 20):
            kp = key if "%" in key else urllib.parse.quote(key, safe="")
            u = "https://apis.data.go.kr/B551011/KorService2/areaBasedList2?serviceKey=" + kp + "&" + urllib.parse.urlencode({"MobileOS": "ETC", "MobileApp": "kqm", "_type": "json", "numOfRows": 200, "pageNo": page, "areaCode": 39, "sigunguCode": sig, "contentTypeId": 39})
            d = get(u)
            try: it = json.loads(d)["response"]["body"]["items"]
            except Exception: print("bad", d[:300]); break
            if not it: break
            it = it["item"]; allf += it
            if len(it) < 200: break
    print("TOTAL food", len(allf))
    def inb(x, b, k=1.0):
        s, w, n, e = b; cy, cx = (s + n) / 2, (w + e) / 2; hy, hx = (n - s) / 2 * k, (e - w) / 2 * k
        return abs(float(x["mapy"]) - cy) <= hy and abs(float(x["mapx"]) - cx) <= hx
    for k in (1.0, 1.5, 2.0):
        print("k", k, sum(1 for x in allf if any(inb(x, a["bbox"], k) for a in areas)))
    for a in areas:
        print("@@A", a["id"], sum(1 for x in allf if inb(x, a["bbox"])), sum(1 for x in allf if inb(x, a["bbox"], 1.6)))
    cats = {}
    for x in allf: cats[x.get("cat3")] = cats.get(x.get("cat3"), 0) + 1
    print("cat3", cats)
if mode == "titles":
    for line in open(".github/probe/ids.txt"):
        pk, ty = line.strip().split(":")
        h = get(f"https://www.data.go.kr/data/{pk}/{ty}.do")
        t = re.search(r"<title>(.*?)</title>", h, re.S)
        t = re.sub(r"\s+", " ", t.group(1)).strip() if t else ""
        def field(name):
            m = re.search(name + r"\s*</th>\s*<td[^>]*>(.*?)</td>", h, re.S)
            return re.sub(r"<[^>]+>|\s+", " ", m.group(1)).strip()[:60] if m else ""
        print(f"@@T {pk} | {ty} | {t} | {field('제공기관')} | {field('수정일')} | {field('이용허락범위')} | {field('확장자')} | {field('데이터 한계')}")
        time.sleep(0.5)
