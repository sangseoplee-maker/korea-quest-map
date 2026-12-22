import json, re, sys, time, urllib.request, os
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"}
def get(u, t=40, raw=False):
    for i in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read()
            return b if raw else b.decode("utf-8", "replace")
        except Exception as e:
            err = e; time.sleep(3)
    print("FAIL", u[:100], err); return b"" if raw else ""
os.makedirs(".github/probe/data", exist_ok=True)
for pk in sys.argv[1:]:
    page = get(f"https://www.data.go.kr/data/{pk}/fileData.do")
    lic = re.findall(r"(이용허락범위[\s\S]{0,400}?)</t[dr]>", page)
    lic = [re.sub(r"<[^>]+>|\s+", " ", x)[:200] for x in lic]
    print("@@P", pk, "LIC", lic[:2])
    for m in re.finditer(r"<th[^>]*>\s*([^<]{2,12})\s*</th>\s*<td[^>]*>([\s\S]{0,300}?)</td>", page):
        print("   ", m.group(1).strip(), "=", re.sub(r"<[^>]+>|\s+", " ", m.group(2)).strip()[:120])
    uddis = re.findall(r"fn_fileDataDown\('(\d+)',\s*'(uddi:[^']+)'", page)
    print("   uddi", uddis[:3])
    for sn_guess, uddi in uddis[:1]:
        info = get(f"https://www.data.go.kr/tcs/dss/selectFileDataDownload.do?publicDataPk={pk}&fileDetailSn=1&publicDataDetailPk={uddi}")
        try:
            j = json.loads(info)
        except Exception:
            print("   info bad", info[:200]); continue
        s = json.dumps(j, ensure_ascii=False)
        atch = re.search(r'"atchFileId":\s*"([^"]+)"', s); sn = re.search(r'"fileDetailSn":\s*"?(\d+)', s)
        name = re.search(r'"orginlFileNm":\s*"([^"]+)"', s)
        if not atch: print("   no atch", s[:300]); continue
        b = get(f"https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId={atch.group(1)}&fileDetailSn={sn.group(1) if sn else 1}&insertDataPrcus=N", raw=True)
        ext = (name.group(1).rsplit(".", 1)[-1] if name else "bin").lower()
        fn = f".github/probe/data/{pk}.{ext}"
        open(fn, "wb").write(b)
        print("   saved", fn, len(b), name.group(1) if name else "")
    time.sleep(1)
