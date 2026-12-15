"""Converte as folhas de sprites geradas no Gemini para o formato do jogo.

Uso: python3 gemini.py <pasta com 01-parado.png ... 07-goleiro.png> <saída (apps/web/public/sprites)>

Cada folha do Gemini tem 5 linhas (direções 0 a 4) e N colunas (quadros), com o uniforme em cores
chave: camisa magenta, calção ciano, meias amarelas. Para cada quadro:
- recorta o jogador (pelos espaços vazios entre eles);
- põe na mesma escala (a altura do jogador parado vira 1,75 m) e com os pés na linha de base da
  célula (os saltos e mergulhos guardam a altura em relação aos pés do primeiro quadro da linha);
- separa a base (o uniforme vira branco, com a mesma luz) e a máscara (vermelho = camisa,
  verde = calção, azul = meias), como nas folhas do Mixamo.
"""
import json
import math
import sys

import numpy as np
from PIL import Image

ORIGEM, DESTINO = sys.argv[1], sys.argv[2]
CELULA = 144
ESCALA = 2.4  # metros na largura da célula
PX_POR_METRO = CELULA / ESCALA
ALTURA_EM_PE = 1.75 * PX_POR_METRO
ANCORA = round(CELULA / 2 + 0.85 * math.cos(math.radians(21)) * PX_POR_METRO, 1)

FOLHAS = {
    "parado": ("01-parado.png", 3, 2.0),
    "correr": ("02-correr.png", 6, 0.7),
    "passe": ("03-passe.png", 4, 0.7),
    "chute": ("04-chute.png", 5, 0.9),
    "cabeceio": ("05-cabeceio.png", 5, 1.0),
    "carrinho": ("06-carrinho.png", 5, 1.2),
    "gMergulhoEsq": ("07-goleiro.png", 5, 1.3),
}


def segmentos(perfil: np.ndarray, minimo: int, juntar: int):
    """Trechos onde o perfil (soma do alfa) não é vazio, juntando os que estão perto."""
    cheio = perfil > minimo
    trechos = []
    i = 0
    while i < len(cheio):
        if cheio[i]:
            j = i
            while j < len(cheio) and cheio[j]:
                j += 1
            if trechos and i - trechos[-1][1] < juntar:
                trechos[-1] = (trechos[-1][0], j)
            else:
                trechos.append((i, j))
            i = j
        else:
            i += 1
    return trechos


def quadros_da_folha(arquivo: str, colunas: int):
    im = np.array(Image.open(f"{ORIGEM}/{arquivo}").convert("RGBA"))
    alfa = im[:, :, 3] > 40
    linhas = segmentos(alfa.sum(axis=1), 2, 25)
    linhas = sorted(sorted(linhas, key=lambda t: t[1] - t[0], reverse=True)[:5])
    assert len(linhas) == 5, (arquivo, linhas)
    resultado = []
    for y0, y1 in linhas:
        faixa = alfa[y0:y1]
        trechos = segmentos(faixa.sum(axis=0), 1, 18)
        # Fica com os maiores (a bola solta perto do jogador já foi juntada pelo "juntar").
        trechos = sorted(sorted(trechos, key=lambda t: t[1] - t[0], reverse=True)[:colunas])
        assert len(trechos) == colunas, (arquivo, len(trechos))
        quadros = []
        for x0, x1 in trechos:
            bloco = alfa[y0:y1, x0:x1]
            ys = np.where(bloco.any(axis=1))[0]
            topo, fundo = y0 + ys[0], y0 + ys[-1] + 1
            quadros.append((im[topo:fundo, x0:x1], topo, fundo))
        resultado.append(quadros)
    return resultado


def separar(rgba: np.ndarray):
    """Base (uniforme branco com a mesma luz) e máscara (camisa, calção, meias)."""
    rgb = rgba[:, :, :3].astype(np.float32)
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    croma = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    camisa = (r > g + 40) & (b > g + 40)
    calcao = (g > r + 40) & (b > r + 40)
    meia = (r > b + 40) & (g > b + 40)
    kit = camisa | calcao | meia
    peso = np.clip((croma - 0.25) / 0.45, 0, 1)
    base = rgba.copy()
    luz = np.clip(mx * 0.86, 0, 255)
    for c in range(3):
        base[:, :, c] = np.where(kit, luz, rgb[:, :, c]).astype(np.uint8)
    mascara = np.zeros_like(rgba)
    mascara[:, :, 0] = (camisa * peso * 255).astype(np.uint8)
    mascara[:, :, 1] = (calcao * peso * 255).astype(np.uint8)
    mascara[:, :, 2] = (meia * peso * 255).astype(np.uint8)
    mascara[:, :, 3] = rgba[:, :, 3]
    return base, mascara


todas = {nome: quadros_da_folha(arq, n) for nome, (arq, n, _) in FOLHAS.items()}
alturas = [fundo - topo for linha in todas["parado"] for (_, topo, fundo) in linha]
k = ALTURA_EM_PE / float(np.median(alturas))

celulas = []  # (nome, direção, quadro, base, mascara)
anims = {}
for nome, (_, n, duracao) in FOLHAS.items():
    anims[nome] = {"inicio": len(celulas), "quadros": n, "duracao": duracao,
                   "deslocamento": [[0, 0]] * n}
    for d, linha in enumerate(todas[nome]):
        chao = linha[0][2]  # os pés do primeiro quadro da linha
        for q, (rgba, topo, fundo) in enumerate(linha):
            img = Image.fromarray(rgba).resize(
                (max(1, round(rgba.shape[1] * k)), max(1, round(rgba.shape[0] * k))), Image.LANCZOS)
            cel = Image.new("RGBA", (CELULA, CELULA), (0, 0, 0, 0))
            # Pés na âncora; quem está no ar fica acima, na mesma proporção da folha.
            base_y = ANCORA - (chao - fundo) * k
            x = round(CELULA / 2 - img.width / 2)
            y = round(base_y - img.height)
            cel.paste(img, (x, y), img)  # o PIL corta o que passar da célula
            arr = np.array(cel)
            b, m = separar(arr)
            celulas.append((nome, d, q, b, m))

cols = math.ceil(math.sqrt(len(celulas)))
linhas = math.ceil(len(celulas) / cols)
for tipo, idx in (("base", 3), ("mascara", 4)):
    folha = Image.new("RGBA", (cols * CELULA, linhas * CELULA), (0, 0, 0, 0))
    for i, c in enumerate(celulas):
        folha.paste(Image.fromarray(c[idx]), ((i % cols) * CELULA, (i // cols) * CELULA))
    nome = f"{DESTINO}/gemini-{tipo}.webp"
    if tipo == "base":
        folha.save(nome, "WEBP", quality=90, method=6)
    else:
        folha.save(nome, "WEBP", lossless=True, method=6)

# Uma folha só serve para jogadores e goleiros e para as duas câmeras.
entrada = {"arquivo": "gemini", "colunas": cols, "ancora": ANCORA, "anims": anims}
indice = {"celula": CELULA, "escala": ESCALA, "direcoes": 5,
          "folhas": {f"{cam}-{tipo}": entrada for cam in ("tv", "alto") for tipo in ("linha", "goleiro")}}
json.dump(indice, open(f"{DESTINO}/gemini.json", "w"), separators=(",", ":"))
print("ok", len(celulas), "quadros, escala", round(k, 3))
