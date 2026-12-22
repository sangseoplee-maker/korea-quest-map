import re, sys, urllib.request
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36"}
for pk in sys.argv[1:]:
    h = urllib.request.urlopen(urllib.request.Request(f"https://www.data.go.kr/data/{pk}/fileData.do", headers=UA), timeout=60).read().decode("utf-8", "replace")
    t = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>", " ", h)
    t = re.sub(r"<[^>]+>", " ", t); t = re.sub(r"\s+", " ", t)
    for k in ("이용허락범위", "제공기관", "관리부서", "업데이트 주기", "비용부과유무", "수정일"):
        i = t.find(k)
        print("@@L", pk, k, "=>", t[i:i+120] if i >= 0 else "-")
