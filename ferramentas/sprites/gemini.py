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
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

ORIGEM, DESTINO = sys.argv[1], sys.argv[2]
CELULA = 144
ESCALA = 2.4  # metros na largura da célula
PX_POR_METRO = CELULA / ESCALA
ALTURA_EM_PE = 1.75 * PX_POR_METRO
ANCORA = round(CELULA / 2 + 0.85 * math.cos(math.radians(21)) * PX_POR_METRO, 1)

# Nome da ação no jogo: (começo do nome do arquivo, quadros, duração em segundos). As folhas que
# ainda não existirem na pasta ficam de fora (o jogo usa a ação mais parecida).
FOLHAS = {
    "parado": ("01", 3, 2.0),
    "correr": ("02", 6, 0.7),
    "passe": ("03", 4, 0.7),
    "chute": ("04", 5, 0.9),
    "cabeceio": ("05", 5, 1.0),
    "carrinho": ("06", 5, 1.2),
    "gMergulhoEsq": ("07", 5, 1.3),
    "gAgarra": ("08", 5, 0.9),
    "gAgarraAlto": ("09", 5, 1.0),
    "gSaida": ("10", 5, 1.1),
    "gRasteira": ("11", 5, 1.1),
    "gEspalma": ("12", 5, 1.0),
    "gChutao": ("13", 5, 1.0),
    "gArremesso": ("14", 4, 0.9),
    "gLateral": ("15", 4, 0.8),
    "dominio": ("16", 4, 0.6),
    "drible": ("17", 5, 0.9),
    "dividida": ("18", 4, 0.8),
    "queda": ("19", 5, 1.1),
    "caido": ("20", 2, 1.5),
    "levantar": ("21", 4, 1.0),
    "lateral": ("22", 4, 1.0),
    "comemorar": ("23", 6, 1.5),
    "lamentar": ("24", 4, 1.5),
    "andar": ("25", 6, 1.0),
    "aplaudir": ("26", 4, 1.2),
    "apertoDeMao": ("27", 3, 1.0),
    "fila": ("28", 2, 2.0),
    # Folhas de 3 linhas, viradas para a esquerda da tela (diagonal de frente, perfil, diagonal de
    # costas): a ação com a mão ou o pé direito, que no espelho viraria o esquerdo.
    "apertoDeMaoEsq": ("29", 3, 1.0, 3),
    "chuteEsq": ("30", 5, 0.9, 3),
    "passeEsq": ("31", 4, 0.7, 3),
    "gChutaoEsq": ("32", 5, 1.0, 3),
    "gArremessoEsq": ("33", 4, 0.9, 3),
    # Disputas e deslocamentos de marcação.
    "ombro": ("34", 4, 0.8),
    "tropeco": ("35", 5, 0.9),
    "cabeceioDisputa": ("36", 5, 1.0),
    "recuar": ("37", 5, 1.0),
    "passoDir": ("38", 6, 0.9),
    "passoEsq": ("39", 6, 0.9),
}
# Câmera do alto (plano B, 15/12: o Gemini não conseguiu girar a câmera): a mesma figura da TV,
# encurtada na vertical a partir dos pés (de 21° para 55°, um jogador de 1,75 m parece uns 77% da
# altura) e com o alto do corpo um pouco mais claro, como quem vê de cima.
ENCURTAR_NO_ALTO = 0.77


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


def arquivo_da_folha(prefixo: str):
    nomes = sorted(
        n for n in os.listdir(ORIGEM) if n.startswith(prefixo + "-") and n.lower().endswith((".png", ".jpg", ".jpeg"))
    )
    return nomes[0] if nomes else None


def do_alto(cel: Image.Image) -> Image.Image:
    """A célula da TV vista do alto: encurtada na vertical a partir da linha dos pés."""
    a = round(ANCORA)
    cima = cel.crop((0, 0, CELULA, a))
    nova_altura = max(1, round(a * ENCURTAR_NO_ALTO))
    cima = cima.resize((CELULA, nova_altura), Image.LANCZOS)
    arr = np.array(cima).astype(np.float32)
    # Luz de cima: clareia um pouco o alto da figura (cabeça e ombros).
    rampa = np.clip(1.15 - np.linspace(0, 1, nova_altura) * 0.6, 1, 1.15)[:, None]
    arr[:, :, :3] = np.clip(arr[:, :, :3] * rampa[:, :, None] if arr.ndim == 3 else arr, 0, 255)
    cima = Image.fromarray(arr.astype(np.uint8))
    out = Image.new("RGBA", (CELULA, CELULA), (0, 0, 0, 0))
    out.paste(cima, (0, a - nova_altura), cima)
    out.paste(cel.crop((0, a, CELULA, CELULA)), (0, a))
    return out


def sem_fundo(img: Image.Image) -> np.ndarray:
    """Folha sem transparência (o Gemini às vezes devolve JPEG com fundo branco): o branco ligado
    às bordas vira transparente, e o branco de dentro (a bola) fica."""
    rgb = np.array(img.convert("RGB")).astype(np.int16)
    claro = (rgb.min(axis=2) > 226) & ((rgb.max(axis=2) - rgb.min(axis=2)) < 18)
    rotulos, _ = ndimage.label(claro)
    borda = np.unique(np.concatenate([rotulos[0], rotulos[-1], rotulos[:, 0], rotulos[:, -1]]))
    fundo = np.isin(rotulos, borda[borda > 0])
    # Borda suave: um pixel de transição em volta da figura.
    perto = ndimage.binary_dilation(fundo) & ~fundo
    alfa = np.where(fundo, 0, 255).astype(np.uint8)
    alfa[perto] = 255
    vizinho = ndimage.binary_dilation(~fundo) & fundo
    alfa[vizinho] = 90
    out = np.dstack([rgb.astype(np.uint8), alfa])
    return out


def completar(trechos, perfil: np.ndarray, quantos: int):
    """Quando o Gemini encosta duas figuras (sem espaço entre elas), divide o trecho maior no
    ponto mais vazio do meio dele, até ter a quantidade pedida."""
    trechos = list(trechos)
    while len(trechos) < quantos:
        i = max(range(len(trechos)), key=lambda k: trechos[k][1] - trechos[k][0])
        a, b = trechos[i]
        meio = perfil[a + (b - a) * 3 // 10 : a + (b - a) * 7 // 10]
        if len(meio) == 0:
            break
        corte = a + (b - a) * 3 // 10 + int(np.argmin(meio))
        trechos[i : i + 1] = [(a, corte), (corte, b)]
    return trechos


def quadros_da_folha(arquivo: str, colunas: int, quantas: int = 5):
    original = Image.open(f"{ORIGEM}/{arquivo}")
    im = (
        np.array(original.convert("RGBA"))
        if original.mode == "RGBA"
        else sem_fundo(original)
    )
    alfa = im[:, :, 3] > 40
    linhas = segmentos(alfa.sum(axis=1), 2, 25)
    linhas = sorted(sorted(linhas, key=lambda t: t[1] - t[0], reverse=True)[:quantas])
    linhas = completar(linhas, alfa.sum(axis=1), quantas)
    assert len(linhas) == quantas, (arquivo, linhas)
    resultado = []
    for y0, y1 in linhas:
        faixa = alfa[y0:y1]
        trechos = segmentos(faixa.sum(axis=0), 1, 18)
        # Fica com os maiores (a bola solta perto do jogador já foi juntada pelo "juntar").
        trechos = sorted(sorted(trechos, key=lambda t: t[1] - t[0], reverse=True)[:colunas])
        trechos = completar(trechos, faixa.sum(axis=0), colunas)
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


presentes = {nome: (arquivo_da_folha(v[0]), v[1], v[2], v[3] if len(v) > 3 else 5)
             for nome, v in FOLHAS.items()}
presentes = {nome: v for nome, v in presentes.items() if v[0]}
todas = {nome: quadros_da_folha(arq, n, q) for nome, (arq, n, _, q) in presentes.items()}
alturas = [fundo - topo for linha in todas["parado"] for (_, topo, fundo) in linha]
k = ALTURA_EM_PE / float(np.median(alturas))

celulas = []  # (nome, direção, quadro, base, máscara, base do alto, máscara do alto)
anims = {}
for nome, (_, n, duracao, _q) in presentes.items():
    anims[nome] = {"inicio": len(celulas), "quadros": n, "duracao": duracao,
                   "deslocamento": [[0, 0]] * n}
    for d, linha in enumerate(todas[nome]):
        chao = linha[0][2]  # os pés do primeiro quadro da linha
        for q, (rgba, topo, fundo) in enumerate(linha):
            # Deitado, o jogador às vezes vem maior que a célula: encolhe só esse quadro para caber.
            kq = min(k, (CELULA - 4) / rgba.shape[1])
            img = Image.fromarray(rgba).resize(
                (max(1, round(rgba.shape[1] * kq)), max(1, round(rgba.shape[0] * kq))), Image.LANCZOS)
            cel = Image.new("RGBA", (CELULA, CELULA), (0, 0, 0, 0))
            # Pés na âncora; quem está no ar fica acima, na mesma proporção da folha.
            base_y = ANCORA - (chao - fundo) * kq
            x = round(CELULA / 2 - img.width / 2)
            y = round(base_y - img.height)
            cel.paste(img, (x, y), img)  # o PIL corta o que passar da célula
            b, m = separar(np.array(cel))
            ba, ma = separar(np.array(do_alto(cel)))
            celulas.append((nome, d, q, b, m, ba, ma))

cols = math.ceil(math.sqrt(len(celulas)))
linhas = math.ceil(len(celulas) / cols)
for prefixo, tipo, idx in (("gemini", "base", 3), ("gemini", "mascara", 4),
                           ("gemini-alto", "base", 5), ("gemini-alto", "mascara", 6)):
    folha = Image.new("RGBA", (cols * CELULA, linhas * CELULA), (0, 0, 0, 0))
    for i, c in enumerate(celulas):
        folha.paste(Image.fromarray(c[idx]), ((i % cols) * CELULA, (i // cols) * CELULA))
    nome = f"{DESTINO}/{prefixo}-{tipo}.webp"
    if tipo == "base":
        folha.save(nome, "WEBP", quality=90, method=6)
    else:
        folha.save(nome, "WEBP", lossless=True, method=6)

# Uma folha por câmera, que serve para jogadores e goleiros.
def entrada(arquivo):
    return {"arquivo": arquivo, "colunas": cols, "ancora": ANCORA, "anims": anims}
indice = {"celula": CELULA, "escala": ESCALA, "direcoes": 5,
          "folhas": {f"{cam}-{tipo}": entrada("gemini" if cam == "tv" else "gemini-alto")
                     for cam in ("tv", "alto") for tipo in ("linha", "goleiro")}}
json.dump(indice, open(f"{DESTINO}/gemini.json", "w"), separators=(",", ":"))
print("ok", len(celulas), "quadros, escala", round(k, 3))
