import sys, json, urllib.request, urllib.parse, time, os, zipfile, io, glob
UA={"User-Agent":"kqm-geocode-once/1.0"}
def op(q):
    for u in ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"]*2:
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,data=("data="+urllib.parse.quote(q)).encode(),headers=UA),timeout=200)
            return json.load(r)
        except Exception as e: print("ERR",u,e); time.sleep(5)
    return {"elements":[]}
K=os.environ.get("TOURAPI_KEY","")
def tour(op_,svc="KorService2",**p):
    q=urllib.parse.urlencode({**dict(MobileOS="ETC",MobileApp="KQM",_type="json",numOfRows=50,pageNo=1),**p})
    for i in range(3):
        try: return json.load(urllib.request.urlopen(f"https://apis.data.go.kr/B551011/{svc}/{op_}?serviceKey={K}&{q}",timeout=60))
        except Exception as e: err=str(e)[:100]; time.sleep(3)
    return {"err":err}
def items(j):
    it=(((j or {}).get("response") or {}).get("body") or {}).get("items") or {}
    it=it.get("item") if isinstance(it,dict) else []
    return it if isinstance(it,list) else ([it] if it else [])
#print("@@AREA39",json.dumps(tour("areaCode2",areaCode=39),ensure_ascii=False)[:1500])
#print("@@AREA39EN",json.dumps(tour("areaCode2",svc="EngService2",areaCode=39),ensure_ascii=False)[:1500])
#print("@@LDONG50",json.dumps(tour("ldongCode2",lDongRegnCd=50),ensure_ascii=False)[:1500])
for sg in (110,130):
    r=tour("areaBasedList2",lDongRegnCd=50,lDongSignguCd=sg,numOfRows=1); print("@@CNT",sg,(r.get("response") or {}).get("body",{}).get("totalCount"), str(r)[:200] if "err" in r else "")
r=tour("searchFestival2",eventStartDate="20261201",lDongRegnCd=50,numOfRows=100)
for x in items(r): print("@@FEST",x.get("title"),x.get("eventstartdate"),x.get("eventenddate"),x.get("mapy"),x.get("mapx"),x.get("addr1"))
names=os.environ["NAMES"].split(",")
PART=os.environ.get("PART","")
BB="33.05,126.10,33.60,127.00"
for n in (names if PART=="tour" else []):
    r=tour("searchKeyword2",keyword=n,lDongRegnCd=50,numOfRows=8)
    for x in items(r)[:8]:
        print("@@T",n,"|",x.get("title"),"|",x.get("contentid"),x.get("contenttypeid"),"|",x.get("mapy"),x.get("mapx"),"|",x.get("addr1"),"|",x.get("lDongSignguCd"),x.get("cat3"))
    time.sleep(0.3)
import re
if os.environ.get("PART")=="osm":
  for i in range(0,len(names),15):
    part=[n for n in names[i:i+15] if len(n)>=2]
    j=op(f'[out:json][timeout:170];nwr["name"~"{"|".join(part)}"]["highway"!~"."]({BB});out center tags;')
    for e in j["elements"]:
        c=e.get("center") or {"lat":e.get("lat"),"lon":e.get("lon")}
        t=e.get("tags",{})
        nm=t.get("name","")
        hit=next((n for n in part if n in nm),"?")
        kind=next((f"{k}={t[k]}" for k in ["tourism","leisure","amenity","natural","historic","man_made","shop","place","railway","bridge","building","boundary","waterway"] if k in t),"")
        print("@@G",hit,"|",nm,"|",t.get("name:en",""),"|",t.get("name:zh",""),"|",t.get("name:ja",""),"|",e["type"],e["id"],round(c["lat"],5),round(c["lon"],5),kind)
    j=op(f'[out:json][timeout:120];nwr["man_made"="lighthouse"]({BB});out center tags;') if i==0 else {"elements":[]}
    for e in j["elements"]:
        c=e.get("center") or {"lat":e.get("lat"),"lon":e.get("lon")}
        print("@@LH",e.get("tags",{}).get("name",""),e["type"],e["id"],round(c["lat"],5),round(c["lon"],5))
    time.sleep(2)
if PART!="land": sys.exit(0)
# 제주 섬 윤곽 (OSM 단순 육지)
from shapely.geometry import box, shape
from shapely.ops import unary_union
import shapely.ops, shapefile
from pyproj import Transformer
z=zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(urllib.request.Request("https://osmdata.openstreetmap.de/download/simplified-land-polygons-complete-3857.zip",headers=UA),timeout=600).read()))
os.makedirs("land",exist_ok=True); z.extractall("land")
T=Transformer.from_crs(3857,4326,always_xy=True); T2=Transformer.from_crs(4326,3857,always_xy=True)
sf=shapefile.Reader(glob.glob("land/**/*.shp",recursive=True)[0])
bd=box(126.1,33.05,127.0,33.6)
tb=shapely.ops.transform(lambda x,y:T2.transform(x,y),bd)
land=[]
for s in sf.iterShapes():
    bb=s.bbox
    if bb[2]<tb.bounds[0] or bb[0]>tb.bounds[2] or bb[3]<tb.bounds[1] or bb[1]>tb.bounds[3]: continue
    land.append(shapely.ops.transform(lambda x,y:T.transform(x,y),shape(s.__geo_interface__)))
L=unary_union(land).intersection(bd)
print("@@LANDBOUNDS",L.bounds)
for tol in [0.008,0.005,0.003]:
    S=L.simplify(tol)
    polys=[S] if S.geom_type=="Polygon" else list(S.geoms)
    polys=[p for p in polys if p.area>2e-5]
    print("@@LAND",tol,sum(len(p.exterior.coords) for p in polys),json.dumps([[ [round(y,4),round(x,4)] for x,y in p.exterior.coords] for p in polys]))
