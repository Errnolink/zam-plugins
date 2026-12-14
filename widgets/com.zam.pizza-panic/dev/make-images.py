# Generates the invite card for the Pizza Panic widget.
import base64
import json
import math
import os

from PIL import Image, ImageDraw, ImageFont

OUT = os.path.dirname(os.path.abspath(__file__))

DOUGH = (233, 201, 143)
CRUST = (202, 162, 95)
SAUCE = (178, 58, 42)
TOP_COLS = [(192, 57, 43), (169, 124, 80), (122, 74, 38), (47, 77, 35)]


def pizza(d, cx, cy, r, sauce=True, dots=True):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=DOUGH, outline=CRUST, width=max(2, r // 18))
    inner = int(r * 0.82)
    if sauce:
        d.ellipse([cx - inner, cy - inner, cx + inner, cy + inner], fill=SAUCE)
    if dots:
        for i in range(6):
            ang = i * math.tau / 6 + 0.4
            x = cx + math.cos(ang) * r * 0.52
            y = cy + math.sin(ang) * r * 0.52
            rr = max(3, r // 9)
            c = TOP_COLS[i % 4]
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=c, outline=(0, 0, 0, 70))


# icon.svg and icon.png are drawn in the icon generator (flat 256 grid, rx 56) and
# committed as-is; this script only builds the invite card.

# ---------------------------------------------------------------- invite card
card = Image.new("RGB", (600, 320), (255, 248, 236))
d = ImageDraw.Draw(card)
# header band
d.rectangle([0, 0, 600, 92], fill=(31, 42, 68))
try:
    font_big = ImageFont.load_default(size=40)
    font_small = ImageFont.load_default(size=19)
except TypeError:
    font_big = ImageFont.load_default()
    font_small = ImageFont.load_default()
d.text((28, 24), "Pizza Panic", fill=(255, 248, 236), font=font_big)
d.text((30, 236), "Open the Pizza Panic widget to join a round.", fill=(90, 84, 70), font=font_small)
# conveyor
d.rounded_rectangle([20, 128, 580, 196], radius=14, fill=(70, 78, 100))
for x in range(34, 570, 40):
    d.rounded_rectangle([x, 140, x + 18, 184], radius=5, fill=(92, 102, 128))
pizza(d, 150, 162, 44)
pizza(d, 300, 162, 44, sauce=False, dots=False)
pizza(d, 450, 162, 44)
# order tickets on the band
for i, x in enumerate([60, 240, 420]):
    d.rounded_rectangle([x, 100, x + 120, 126], radius=6, fill=(255, 255, 255), outline=(200, 190, 170))
    d.rounded_rectangle([x + 8, 106, x + 44, 112], radius=3, fill=(120, 130, 154))
    d.rounded_rectangle([x + 8, 116, x + 70, 121], radius=3, fill=(170, 178, 192))

card_path = os.path.join(OUT, "invite-card.webp")
fmt, name, mime = "image/webp", "pizza-panic.webp", "image/webp"
try:
    card.save(card_path, quality=82, method=6)
except Exception:
    card_path = os.path.join(OUT, "invite-card.png")
    name, mime = "pizza-panic.png", "image/png"
    card.save(card_path, optimize=True)

data = base64.b64encode(open(card_path, "rb").read()).decode("ascii")
meta = {
    "name": name,
    "mime": mime,
    "w": card.width,
    "h": card.height,
    "size": os.path.getsize(card_path),
    "data": data,
}
with open(os.path.join(OUT, "card.json"), "w", encoding="utf-8", newline="\n") as f:
    json.dump(meta, f)
print("card", meta["name"], meta["size"], "bytes")