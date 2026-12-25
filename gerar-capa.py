#!/usr/bin/env python3
"""Gera a capa (1200x630) e os icones do MUNDO APP a partir da imagem de
referencia oficial enviada pelo Daniel (globo com anel amarelo, MUNDO branco
e APP amarelo, slogan "Descubra. Jogue. Explore.").

Uso: python3 gerar-capa.py <caminho-da-imagem-de-referencia>
A capa e os icones vao embutidos em base64 em cover.js/icons.js, porque o
push pelo conector do GitHub so aceita arquivos de texto UTF-8.
"""
import base64
import io
import os
import sys

from PIL import Image, ImageFilter

SRC = sys.argv[1]
OUT = os.path.dirname(os.path.abspath(__file__))
im = Image.open(SRC).convert("RGB")


def b64(img):
    buf = io.BytesIO()
    img.quantize(256, method=Image.MEDIANCUT).save(buf, "PNG", optimize=True)
    return base64.b64encode(buf.getvalue()).decode()


# Capa 1200x630: referencia inteira (sem distorcer/cortar o nome), com
# fundo desfocado nas laterais para fechar a proporcao.
bg = im.resize((1200, 630), Image.LANCZOS).filter(ImageFilter.GaussianBlur(18))
bg.paste(im.resize((1120, 630), Image.LANCZOS), (40, 0))
cover = bg.quantize(256, method=Image.MEDIANCUT)
cover.save(os.path.join(OUT, "capa.png"), optimize=True)
with open(os.path.join(OUT, "cover.js"), "w") as f:
    f.write("// Capa de compartilhamento do MUNDO APP (1200x630), derivada da imagem\n")
    f.write("// de referencia oficial enviada pelo Daniel, embutida em base64 porque o\n")
    f.write("// push pelo conector do GitHub so aceita texto UTF-8.\n")
    f.write(f'module.exports = "{b64(bg)}";\n')

# Icones: globo + anel amarelo + nome, recorte quadrado do centro.
icon_src = im.crop((505, 0, 1215, 710))
with open(os.path.join(OUT, "icons.js"), "w") as f:
    f.write("// Icones do MUNDO APP (globo com anel amarelo, da imagem de referencia\n")
    f.write("// oficial do Daniel), embutidos em base64 (push so aceita texto).\n")
    f.write("module.exports = {\n")
    f.write(f'  icon192: "{b64(icon_src.resize((192, 192), Image.LANCZOS))}",\n')
    f.write(f'  icon512: "{b64(icon_src.resize((512, 512), Image.LANCZOS))}",\n')
    f.write("};\n")
print("capa e icones gerados")
