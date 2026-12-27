"""앱 아이콘·시작 화면 그림 만들기 (로고 '한 바퀴', resources/logo/mark.svg).

    python3 -m pip install cairosvg pillow   # 한 번만
    python3 scripts/make-app-icons.py

그림을 바꾸려면 이 파일의 색·도형만 고치고 다시 돌리면 됨. 만드는 것:
- resources/icon.svg, resources/icon-foreground.svg (원본 그림)
- iOS: AppIcon 1024(투명 없음), 시작 화면 Splash 2732 3장
- 안드로이드: mipmap-*/ic_launcher·ic_launcher_round·ic_launcher_foreground, drawable-*/splash,
  drawable-*/ic_stat_icon(알림 작은 아이콘, 흰색)
- resources/play-store-icon-512.png (플레이 스토어 등록용)
- 웹: public/icon-*.png·apple-touch-icon·badge-72(알림), src/app/favicon.ico
시작 화면에는 글자(앱 이름)를 넣지 않음 → 이름이 바뀌어도 다시 만들 필요 없음.
"""
import io
import pathlib
import re

import cairosvg
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
RES = ROOT / "resources"
AND = ROOT / "android/app/src/main/res"
IOS = ROOT / "ios/App/App/Assets.xcassets"

BLUE, DOT = "#2c6be0", "#ffcc33"
SPLASH_BG = BLUE  # 시작 화면 바탕 (android values/styles.xml 의 windowSplashScreenBackground 와 같게)
# 로고 한 줄(길 → 핀). 원본은 resources/logo/mark.svg 하나뿐
LINE = re.search(r'<path d="([^"]+)"', (RES / "logo/mark.svg").read_text())[1]


def mark(line="#ffffff", dot=DOT):
    """로고 마크 (1024 좌표, 바탕 없음): x 87~937, y 163~835."""
    return f'<path d="{LINE}" fill="{line}" fill-rule="evenodd"/><circle cx="512" cy="400" r="72" fill="{dot}"/>'


def svg(inner, view="0 0 1024 1024"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" width="1024" height="1024">{inner}</svg>'


def fit(inner, width):
    """마크를 1024 캔버스 가운데에 width(px) 너비로 맞춤."""
    return f'<g transform="translate(512 512) scale({width / 850}) translate(-512 -499)">{inner}</g>'


BACK = f'<rect width="1024" height="1024" fill="{BLUE}"/>'
ICON = svg(BACK + mark())
# 안드로이드 적응형 전경: 108dp 중 지름 66dp 안전 원 안에 들어가게 (대각선 기준)
FOREGROUND = svg(fit(mark(), 520))
MASKABLE = svg(BACK + fit(mark(), 640))  # 웹 앱: 지름 80% 원 안
SPLASH_MARK = svg(fit(mark(), 1024 * 0.9))


def png(svg_text, size):
    data = cairosvg.svg2png(bytestring=svg_text.encode(), output_width=size, output_height=size)
    return Image.open(io.BytesIO(data)).convert("RGBA")


def opaque(im, bg="#ffffff"):
    base = Image.new("RGB", im.size, bg)
    base.paste(im, (0, 0), im)
    return base


def masked(im, kind):
    from PIL import ImageDraw
    s = im.size[0]
    m = Image.new("L", (s * 4, s * 4), 0)
    d = ImageDraw.Draw(m)
    if kind == "circle":
        d.ellipse([0, 0, s * 4 - 1, s * 4 - 1], fill=255)
    else:  # 둥근 네모 (안드로이드 옛 런처용)
        d.rounded_rectangle([0, 0, s * 4 - 1, s * 4 - 1], radius=int(s * 4 * 230 / 1024), fill=255)
    m = m.resize((s, s), Image.LANCZOS)
    out = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    out.paste(im, (0, 0), m)
    return out


def splash(w, h, mark_frac=0.36):
    """바탕색 + 가운데 마크. mark_frac = 짧은 변 대비 마크 높이."""
    side = int(min(w, h) * mark_frac / 0.9)
    m = png(SPLASH_MARK, side)
    im = Image.new("RGB", (w, h), SPLASH_BG)
    im.paste(m, ((w - side) // 2, (h - side) // 2), m)
    return im


def stat_icon(size):
    """알림 작은 아이콘: 흰색 실루엣."""
    return png(svg(fit(mark(dot="#ffffff"), 1024 * 0.94)), size)


def main():
    RES.mkdir(exist_ok=True)
    (RES / "icon.svg").write_text(ICON)
    (RES / "icon-foreground.svg").write_text(FOREGROUND)

    big = png(ICON, 1024)
    # iOS: 1024, 투명 없음
    opaque(big).save(IOS / "AppIcon.appiconset/AppIcon-512@2x.png")
    # 플레이 스토어 512 (투명 없음)
    opaque(png(ICON, 512)).save(RES / "play-store-icon-512.png")

    # 안드로이드 런처
    dens = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    for d, k in dens.items():
        n = int(48 * k)
        icon = png(ICON, n * 4).resize((n, n), Image.LANCZOS)
        masked(icon, "round").save(AND / f"mipmap-{d}/ic_launcher.png")
        masked(png(MASKABLE, n * 4).resize((n, n), Image.LANCZOS), "circle").save(AND / f"mipmap-{d}/ic_launcher_round.png")
        png(FOREGROUND, int(108 * k)).save(AND / f"mipmap-{d}/ic_launcher_foreground.png")
        st = int(24 * k)
        (AND / f"drawable-{d}").mkdir(exist_ok=True)
        stat_icon(st * 4).resize((st, st), Image.LANCZOS).save(AND / f"drawable-{d}/ic_stat_icon.png")

    # 시작 화면: 안드로이드(옛 버전용 그림), iOS 2732
    for p in AND.glob("drawable*/splash.png"):
        w, h = Image.open(p).size
        splash(w, h).save(p)
    ios_splash = splash(2732, 2732, mark_frac=0.24)
    for name in ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]:
        ios_splash.save(IOS / f"Splash.imageset/{name}")
    # 웹
    pub = ROOT / "public"
    web = png(ICON, 2048)
    for n in (192, 512):
        masked(web.resize((n, n), Image.LANCZOS), "round").save(pub / f"icon-{n}.png", optimize=True)
    opaque(png(MASKABLE, 512)).save(pub / "icon-maskable-512.png", optimize=True)
    opaque(web.resize((180, 180), Image.LANCZOS)).save(pub / "apple-touch-icon.png", optimize=True)
    stat_icon(288).resize((72, 72), Image.LANCZOS).save(pub / "badge-72.png", optimize=True)
    masked(web.resize((48, 48), Image.LANCZOS), "round").save(ROOT / "src/app/favicon.ico", sizes=[(48, 48), (32, 32), (16, 16)])
    print("done")


if __name__ == "__main__":
    main()
