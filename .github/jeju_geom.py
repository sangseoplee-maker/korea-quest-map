import json, urllib.request, urllib.parse, time
UA={"User-Agent":"kqm-geocode-once/1.0"}
def op(q):
    for u in ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"]*2:
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(u,data=("data="+urllib.parse.quote(q)).encode(),headers=UA),timeout=200))
        except Exception as e: print("ERR",u,e); time.sleep(5)
    return {"elements":[]}
Q={
 "saeyeon": 'way["name"~"새연교"](33.23,126.55,33.25,126.57);out geom;',
 "iho_lh": 'nwr["man_made"~"lighthouse|beacon"](33.49,126.43,33.52,126.48);out center tags;nwr["seamark:type"](33.49,126.43,33.52,126.48);out center tags;way["man_made"="breakwater"](33.49,126.43,33.52,126.48);out geom;',
 "wind": 'nwr["power"="generator"](33.30,126.12,33.38,126.21);out center tags;',
 "bangju": 'way["building"](around:120,33.30516,126.38778);out geom tags;',
 "gwandeok": 'way(288746175);out geom tags;',
 "osulloc": 'way["building"](around:120,33.30594,126.28938);out geom tags;',
 "dongmun": 'nwr["name"~"동문"]["amenity"="marketplace"](33.50,126.51,33.52,126.54);out geom tags;way["building"](around:60,33.51153,126.52605);out geom tags;',
 "seongeup": 'way["highway"](around:300,33.39434,126.80158);out geom tags;',
 "yongmeori": 'nwr["name"~"하멜"](33.22,126.30,33.24,126.33);out center tags;',
}
for k,q in Q.items():
    j=op("[out:json][timeout:120];"+q)
    out=[]
    for e in j.get("elements",[]):
        t=e.get("tags",{})
        g=e.get("geometry")
        c=e.get("center") or ({"lat":e.get("lat"),"lon":e.get("lon")} if e.get("lat") else None)
        out.append({"t":e["type"],"id":e["id"],"name":t.get("name",""),"tags":{x:t[x] for x in list(t)[:8]},"c":c,"g":[[round(p["lat"],6),round(p["lon"],6)] for p in g] if g else None})
    print("@@"+k, json.dumps(out, ensure_ascii=False))
    time.sleep(2)
