#!/usr/bin/env python3
"""Gera a capa de compartilhamento do Portal de Jogos & Apps (1200x630).

A imagem final vai embutida em base64 no cover.js, porque o push pelo
conector do GitHub só aceita arquivos de texto UTF-8.
"""
import base64
import io
import math
import random

from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
BOLD = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


img = Image.new("RGB", (W, H))
px = img.load()
top, bottom = (8, 47, 140), (2, 132, 199)
for y in range(H):
    c = lerp(top, bottom, y / H)
    for x in range(W):
        px[x, y] = c

d = ImageDraw.Draw(img, "RGBA")

# brilhos suaves
for cx, cy, r, alpha in [(1050, 60, 340, 46), (120, 620, 300, 36), (760, 640, 260, 30)]:
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(125, 211, 252, alpha))

# estrelinhas / confetes
random.seed(25)
for _ in range(70):
    x, y = random.uniform(0, W), random.uniform(0, H)
    r = random.uniform(1.5, 4.5)
    d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, random.randint(50, 150)))

# celular à direita
phone = [855, 70, 1115, 560]
d.rounded_rectangle([phone[0] + 14, phone[1] + 18, phone[2] + 14, phone[3] + 18], 44, fill=(0, 0, 0, 70))
d.rounded_rectangle(phone, 44, fill=(15, 23, 42, 255))
d.rounded_rectangle([phone[0] + 14, phone[1] + 14, phone[2] - 14, phone[3] - 14], 34, fill=(239, 246, 255, 255))
# entalhe
d.rounded_rectangle([955, 86, 1015, 104], 9, fill=(15, 23, 42, 255))
# banner dentro do celular
d.rounded_rectangle([885, 128, 1085, 300], 20, fill=(37, 99, 235, 255))
for cx, cy, r in [(1035, 165, 55), (915, 285, 45)]:
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(96, 165, 250, 120))
# controle de jogo no banner
gx, gy = 985, 214
d.rounded_rectangle([gx - 78, gy - 34, gx + 78, gy + 34], 34, fill=(255, 255, 255, 255))
d.ellipse([gx - 82, gy + 6, gx - 30, gy + 58], fill=(255, 255, 255, 255))
d.ellipse([gx + 30, gy + 6, gx + 82, gy + 58], fill=(255, 255, 255, 255))
d.rectangle([gx - 52, gy - 7, gx - 22, gy + 7], fill=(37, 99, 235, 255))
d.rectangle([gx - 44, gy - 15, gx - 30, gy + 15], fill=(37, 99, 235, 255))
for dx, dy, cor in [(44, -14, (239, 68, 68)), (62, 2, (245, 158, 11)), (44, 18, (34, 197, 94)), (26, 2, (59, 130, 246))]:
    d.ellipse([gx + dx - 8, gy + dy - 8, gx + dx + 8, gy + dy + 8], fill=cor + (255,))
# linhas de card no celular
for i, cor in enumerate([(245, 158, 11), (34, 197, 94), (168, 85, 247)]):
    y = 330 + i * 72
    d.rounded_rectangle([885, y, 1085, y + 56], 16, fill=(255, 255, 255, 255))
    d.rounded_rectangle([897, y + 10, 933, y + 46], 10, fill=cor + (255,))
    d.rounded_rectangle([947, y + 14, 1045, y + 26], 6, fill=(148, 163, 184, 255))
    d.rounded_rectangle([947, y + 34, 1015, y + 44], 5, fill=(203, 213, 225, 255))

# marca: círculo com controle
d.ellipse([70, 64, 150, 144], fill=(255, 255, 255, 255))
mx, my = 110, 104
d.rounded_rectangle([mx - 26, my - 12, mx + 26, my + 12], 12, fill=(37, 99, 235, 255))
d.rectangle([mx - 18, my - 3, mx - 6, my + 3], fill=(255, 255, 255, 255))
d.rectangle([mx - 15, my - 6, mx - 9, my + 6], fill=(255, 255, 255, 255))
for dx, dy in [(14, -5), (20, 2), (14, 9)]:
    d.ellipse([mx + dx - 3, my + dy - 3, mx + dx + 3, my + dy + 3], fill=(255, 255, 255, 255))

# textos
d.text((70, 185), "Portal de", font=font(BOLD, 92), fill=(255, 255, 255))
d.text((70, 282), "Jogos & Apps", font=font(BOLD, 92), fill=(253, 224, 71))
d.text((74, 408), "Jogos e aplicativos para", font=font(REG, 40), fill=(219, 234, 254))
d.text((74, 456), "jogar no celular", font=font(REG, 40), fill=(219, 234, 254))

# selo do criador
label = "Criado por Daniel"
f = font(BOLD, 34)
tw = d.textlength(label, font=f)
d.rounded_rectangle([70, 528, 70 + tw + 56, 592], 32, fill=(255, 255, 255, 255))
d.text((98, 541), label, font=f, fill=(8, 47, 140))

img.save("capa.png")
buf = io.BytesIO()
img.save(buf, "PNG", optimize=True)
b64 = base64.b64encode(buf.getvalue()).decode()
chunks = "\n".join(f'  "{b64[i:i+100]}" +' for i in range(0, len(b64), 100)).rstrip("+")
with open("cover.js", "w") as fh:
    fh.write("// Capa de compartilhamento do Portal (1200x630), gerada por gerar-capa.py\n")
    fh.write("// Embutida em base64 para o repositório só ter arquivos de texto.\n")
    fh.write("module.exports =\n" + chunks + ";\n")
print("capa.png e cover.js gerados;", len(buf.getvalue()), "bytes de PNG")
