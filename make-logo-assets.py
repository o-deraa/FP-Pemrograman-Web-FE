"""
Derive web assets from the 2048x2048 source logo.

Transparent throughout, as requested: the header renders the PNG directly with no plate.
The one exception is apple-touch-icon, which iOS composites onto black - a dark-navy logo would
disappear there, so that single artifact is flattened onto the app's light surface.
"""
from PIL import Image

SRC = "JAGAPARKIR_LOGO.png"
LIGHT = (244, 242, 236)  # --road-white

im = Image.open(SRC).convert("RGBA")
mask = im.split()[3].point(lambda v: 255 if v > 16 else 0)
bbox = mask.getbbox()
print("source", im.size, "content bbox", bbox)
art = im.crop(bbox)

# --- transparent logo for the headers, 128 px tall (2x a 64 px slot) ---
scale = 128 / art.size[1]
logo = art.resize((max(1, round(art.size[0] * scale)), 128), Image.LANCZOS)
logo.save("public/logo.png", optimize=True)
print("logo.png", logo.size, "mode", logo.mode)


def icon(size: int, inset: float = 0.9, background=None) -> Image.Image:
    if background is None:
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    else:
        canvas = Image.new("RGBA", (size, size), background + (255,))
    box = round(size * inset)
    ratio = min(box / art.size[0], box / art.size[1])
    inner = art.resize((max(1, round(art.size[0] * ratio)), max(1, round(art.size[1] * ratio))), Image.LANCZOS)
    canvas.alpha_composite(inner, ((size - inner.size[0]) // 2, (size - inner.size[1]) // 2))
    return canvas


# Transparent PNG favicons
for size, name in [(32, "favicon-32.png"), (48, "favicon-48.png")]:
    icon(size).save("public/" + name, optimize=True)
    print(name, "transparent")

# Legacy .ico: keeps the alpha channel
icon(48).save("public/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
print("favicon.ico transparent")

# iOS home screen: must be opaque, so flattened onto the light surface
icon(180, inset=0.82, background=LIGHT).convert("RGB").save("public/apple-touch-icon.png")
print("apple-touch-icon.png opaque on #F4F2EC")
