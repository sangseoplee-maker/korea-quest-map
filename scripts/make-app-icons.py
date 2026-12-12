"""앱 아이콘·시작 화면 그림 만들기 (한옥 i 핀).

    python3 -m pip install cairosvg pillow   # 한 번만
    python3 scripts/make-app-icons.py

그림을 바꾸려면 이 파일의 색·도형만 고치고 다시 돌리면 됨. 만드는 것:
- resources/icon.svg, resources/icon-foreground.svg (원본 그림)
- iOS: AppIcon 1024(투명 없음), 시작 화면 Splash 2732 3장
- 안드로이드: mipmap-*/ic_launcher·ic_launcher_round·ic_launcher_foreground, drawable-*/splash,
  drawable-*/ic_stat_icon(알림 작은 아이콘, 흰색)
- resources/play-store-icon-512.png (플레이 스토어 등록용)
시작 화면에는 글자(앱 이름)를 넣지 않음 → 이름이 바뀌어도 다시 만들 필요 없음.
"""
import io
import pathlib

import cairosvg
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
RES = ROOT / "resources"
AND = ROOT / "android/app/src/main/res"
IOS = ROOT / "ios/App/App/Assets.xcassets"

INK = "#2a2420"
BLUE = "#1c7ed6"
BG_TOP, BG_BOTTOM = "#fff3cf", "#ffd8a8"  # 아이콘 바탕(위→아래)
SPLASH_BG = "#fff3cf"  # 시작 화면 바탕 (values/colors.xml 의 splash_background 와 같게)

ROOF = ("M150 395 Q240 425 300 400 L362 330 L662 330 L724 400 Q784 425 874 395 "
        "Q820 470 720 462 L304 462 Q204 470 150 395Z")


def roof(x, y, s, sw=24):
    return (f'<g transform="translate({x} {y}) scale({s}) translate(-512 -470)">'
            f'<path d="{ROOF}" fill="#414a55" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<rect x="352" y="300" width="320" height="40" rx="10" fill="#2f363e" stroke="{INK}" stroke-width="{sw * 0.75}"/>'
            f'<path d="M346 300 V258 Q368 248 380 272 V300Z M678 300 V258 Q656 248 644 272 V300Z" fill="#2f363e" '
            f'stroke="{INK}" stroke-width="{sw * 0.6}" stroke-linejoin="round"/></g>')


def pin_d(cx, cy, r, k=1.9):
    tip = cy + k * r
    return (f"M{cx} {tip} C{cx - 0.3 * r} {cy + 1.3 * r} {cx - r} {cy + 0.85 * r} {cx - r} {cy} "
            f"A{r} {r} 0 1 1 {cx + r} {cy} C{cx + r} {cy + 0.85 * r} {cx + 0.3 * r} {cy + 1.3 * r} {cx} {tip}Z")


def info_i_d(cx, cy, s):
    """관광 안내 'i' (국제 공용 안내 기호 모양, 글꼴 아님): 점 + 세로 막대 + 받침."""
    dot = (cx, cy - 105 * s, 36 * s)
    body = (f"M{cx - 58 * s} {cy - 40 * s} H{cx + 30 * s} V{cy + 105 * s} H{cx + 58 * s} V{cy + 150 * s} "
            f"H{cx - 58 * s} V{cy + 105 * s} H{cx - 28 * s} V{cy + 5 * s} H{cx - 58 * s}Z")
    return dot, body


def mark(shadow=True):
    """핀 + 기와지붕 + i (1024 좌표, 바탕 없음). 대략 x 215~809, y 286~968."""
    (dx, dy, dr), body = info_i_d(512, 610, 0.72)
    out = f'<ellipse cx="512" cy="950" rx="110" ry="24" fill="{INK}" opacity="0.18"/>' if shadow else ""
    return (out + f'<path d="{pin_d(512, 560, 215)}" fill="{BLUE}" stroke="{INK}" stroke-width="20" stroke-linejoin="round"/>'
            f'<circle cx="{dx}" cy="{dy}" r="{dr}" fill="#ffffff"/><path d="{body}" fill="#ffffff"/>'
            + roof(512, 468, 0.82))


def svg(inner, defs="", view="0 0 1024 1024"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" width="1024" height="1024"><defs>{defs}</defs>{inner}</svg>'


GRAD = (f'<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">'
        f'<stop offset="0" stop-color="{BG_TOP}"/><stop offset="1" stop-color="{BG_BOTTOM}"/></linearGradient>')
ICON = svg('<rect width="1024" height="1024" fill="url(#bg)"/>' + mark(), GRAD)


def fit(inner, box, center=(512, 627)):
    """mark 를 1024 캔버스 가운데에 box(px) 높이로 맞춤. mark 높이 ≈ 690."""
    s = box / 690
    cx, cy = center
    return f'<g transform="translate(512 512) scale({s}) translate({-cx} {-cy})">{inner}</g>'


# 안드로이드 적응형 전경: 108dp 중 지름 66dp 안전 원 안에 들어가게 (높이 약 0.53)
FOREGROUND = svg(fit(mark(shadow=False), 545, center=(512, 620)))
SPLASH_MARK = svg(fit(mark(shadow=False), 1024 * 0.9, center=(512, 620)))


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
        d.rounded_rectangle([0, 0, s * 4 - 1, s * 4 - 1], radius=int(s * 4 * 0.18), fill=255)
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
    """알림 작은 아이콘: 흰색 실루엣(지붕+핀), i 는 구멍(evenodd)."""
    (dx, dy, dr), body = info_i_d(512, 610, 0.72)
    dot = f"M{dx - dr} {dy} A{dr} {dr} 0 1 0 {dx + dr} {dy} A{dr} {dr} 0 1 0 {dx - dr} {dy}Z"
    roof_w = (f'<g transform="translate(512 468) scale(0.82) translate(-512 -470)" fill="#fff">'
              f'<path d="{ROOF}"/><rect x="352" y="300" width="320" height="40" rx="10"/>'
              f'<path d="M346 300 V258 Q368 248 380 272 V300Z M678 300 V258 Q656 248 644 272 V300Z"/></g>')
    inner = f'<path d="{pin_d(512, 560, 215)} {dot} {body}" fill="#fff" fill-rule="evenodd"/>{roof_w}'
    return png(svg(fit(inner, 1024 * 0.92, center=(512, 620))), size)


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
        masked(icon, "circle").save(AND / f"mipmap-{d}/ic_launcher_round.png")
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
    print("done")


if __name__ == "__main__":
    main()
