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
from PIL import Image, ImageDraw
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
    # O voo do goleiro visto de lado (23/12), 2 linhas: na direção da câmera e para longe dela.
    "gVoo": ("40", 5, 1.3, 2),
    # A barreira pulando na falta (23/12).
    "barreira": ("41", 4, 0.9),
    # O goleiro com a bola nas mãos (vira a caminhada `gAndarBola`, com as pernas da folha 25) e o
    # salto com os dois braços para a bola alta (23/12).
    "gComBola": ("42", 5, 1.0),
    "gSalto": ("43", 5, 1.0),
}
# Câmera do alto (plano B, 15/12: o Gemini não conseguiu girar a câmera): a mesma figura da TV,
# encurtada na vertical a partir dos pés (de 21° para 55°, um jogador de 1,75 m parece uns 77% da
# altura) e com o alto do corpo um pouco mais claro, como quem vê de cima.
ENCURTAR_NO_ALTO = 0.77

# Correção de escala por quadro (18/12): o Gemini desenhou o caído e o começo do levantar uns 35%
# maiores que o resto (o jogador "crescia" no chão antes de levantar). Medido nas folhas
# originais: o corpo deitado de perfil no caído tem 1,46 vez o comprimento do fim da queda, e a
# cabeça vem 1,25 a 1,35 vez maior; o fator é a média geométrica das duas medidas. O último
# quadro do levantar (em pé) já vem no tamanho certo.
AJUSTE_DE_ESCALA = {
    "caido": [0.74, 0.74],
    "levantar": [0.74, 0.74, 0.80, 1.0],
}
# Folhas em que o boneco inteiro veio maior: encolhem antes de tudo (a cabeça da folha 40 tem 1,43 vez
# a da folha 07; reduzir antes também acerta o tamanho com que a bola desenhada é procurada).
REDUZIR = {"gVoo": 0.67, "gSalto": 1.14}
# No alto do salto, com os braços esticados, a figura passa do teto da célula: o quadro desce isso
# (px) e a tela sobe de volta (`SOBE_NO_SALTO`, em Campo25D.tsx).
BAIXAR = {("gSalto", 2): 22, ("gSalto", 3): 22}
# A bola nas mãos que perdeu um pedaço para o fundo (branco com branco): vem inteira de outro quadro,
# por baixo da figura. (ação, linha, quadro) -> (linha, quadro, centro da bola lá, centro aqui, raio).
BOLA_INTEIRA = {("gVoo", 1, 3): (0, 3, (115, 105), (112, 17), 10)}
# Quadros desenhados virados para o lado contrário do resto da linha: (ação, linha, quadro).
ESPELHAR = {("gVoo", 0, 1)} | {(n, d, q) for n in ("gComBola", "gSalto") for d in (1, 2) for q in range(5)}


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


# Folhas com a bola desenhada em algum quadro (o branco fechado delas pode ser a bola).
COM_BOLA = {"gAgarra", "gAgarraAlto", "gSaida", "gRasteira", "gEspalma", "gChutao", "gArremesso",
            "gChutaoEsq", "gArremessoEsq", "gMergulhoEsq", "gVoo", "gComBola", "gSalto", "lateral", "dominio", "drible",
            "dividida"}


def sem_fundo_cinza(img: Image.Image, cor: np.ndarray) -> np.ndarray:
    """Folha com fundo cinza liso (a bola branca não some nele): sai o cinza ligado às bordas e o
    fechado entre os braços e as pernas. O brilho da cabeça tem a mesma cor e sai junto: quem o
    devolve é `cabecas_inteiras`."""
    rgb = np.array(img.convert("RGB")).astype(np.int16)
    longe = np.abs(rgb - cor).max(axis=2)
    igual = ndimage.binary_opening(longe <= 9) | (longe <= 4)
    rotulos, _ = ndimage.label(igual)
    borda = np.unique(np.concatenate([rotulos[0], rotulos[-1], rotulos[:, 0], rotulos[:, -1]]))
    fundo = np.isin(rotulos, borda[borda > 0])
    # Os vãos fechados: cinza do fundo, chapado (a pele tem degradê).
    for k, sl in enumerate(ndimage.find_objects(rotulos), 1):
        if sl is None or fundo[sl][rotulos[sl] == k].any():
            continue
        dentro = rotulos[sl] == k
        chapado = rgb[sl][dentro].std(axis=0).max()
        if dentro.sum() > 60 and (chapado < 2.5 or (dentro.sum() > 350 and chapado < 4)):
            fundo[sl] |= dentro
    fundo = ndimage.binary_dilation(fundo)
    alfa = np.where(fundo, 0, 255).astype(np.uint8)
    alfa[ndimage.binary_dilation(~fundo) & fundo] = 70
    return np.dstack([rgb.astype(np.uint8), alfa])


# O brilho no alto da cabeça tem a cor do fundo cinza e sai com ele: aqui está o centro de cada cabeça
# (px do original, por linha e coluna), e a metade de cima volta como uma elipse.
CABECAS = {
    "42": (16, 19, [
        [(447, 116), (896, 116), (1343, 116), (1792, 116), (2239, 116)],
        [(443, 391), (892, 391), (1337, 391), (1787, 391), (2237, 391)],
        [(445, 664), (893, 664), (1341, 664), (1789, 664), (2238, 664)],
        [(449, 939), (897, 939), (1345, 939), (1792, 939), (2239, 939)],
        [(447, 1202), (895, 1202), (1343, 1202), (1791, 1202), (2239, 1202)],
    ]),
    "43": (14.5, 17, [
        [(447, 140), (894, 128), (1344, 122), (1792, 125), (2239, 141)],
        [(431, 431), (884, 416), (1346, 416), (1793, 420), (2229, 431)],
        [(430, 697), (898, 686), (1350, 687), (1799, 687), (2223, 698)],
        [(460, 973), (904, 956), (1345, 963), (1787, 968), (2247, 972)],
        [(447, 1243), (894, 1236), (1344, 1238), (1792, 1243), (2239, 1244)],
    ]),
}


def cabecas_inteiras(im: np.ndarray, prefixo: str, escala: float) -> None:
    """Devolve o alto das cabeças que saiu com o fundo cinza (veja `CABECAS`)."""
    if prefixo not in CABECAS:
        return
    rx, ry, linhas = CABECAS[prefixo]
    rx, ry = rx * escala, ry * escala
    for linha in linhas:
        for x, y in linha:
            cx, cy = x * escala, y * escala
            y0, y1, x0, x1 = int(cy - ry), int(cy) + 1, int(cx - rx), int(cx + rx) + 2
            yy, xx = np.mgrid[y0:y1, x0:x1]
            dentro = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
            im[y0:y1, x0:x1, 3][dentro] = 255


def sem_fundo(img: Image.Image, com_bola: bool = True) -> np.ndarray:
    """Folha sem transparência (o Gemini às vezes devolve JPEG com fundo branco): o branco ligado
    às bordas vira transparente, e o branco de dentro (a bola) fica."""
    rgb = np.array(img.convert("RGB")).astype(np.int16)
    canto = np.median(rgb[:20, :20].reshape(-1, 3), axis=0)
    if canto.max() < 226 and canto.max() - canto.min() < 12:
        return sem_fundo_cinza(img, canto)
    claro = (rgb.min(axis=2) > 226) & ((rgb.max(axis=2) - rgb.min(axis=2)) < 18)
    rotulos, _ = ndimage.label(claro)
    borda = np.unique(np.concatenate([rotulos[0], rotulos[-1], rotulos[:, 0], rotulos[:, -1]]))
    fundo = np.isin(rotulos, borda[borda > 0])
    # O branco fechado entre os braços ou as pernas também é fundo (antes ficava um buraco branco
    # no jogador). O brilho da cabeça é pequeno e cercado de cinza claro, e fica; os gomos brancos
    # da bola desenhada ficam (a bola é achada pelos gomos pretos, pequenos e cercados de branco).
    bola = np.zeros_like(claro)
    if com_bola:
        # Os gomos pretos: manchas escuras pequenas, quase redondas e cercadas de branco.
        gomos = np.zeros_like(claro)
        escuro, _ = ndimage.label(rgb.max(axis=2) < 70)
        for k, sl in enumerate(ndimage.find_objects(escuro), 1):
            mancha = escuro[sl] == k
            h, w = mancha.shape
            if not (10 <= mancha.sum() <= 250 and 0.4 < w / h < 2.5):
                continue
            y0, x0 = max(0, sl[0].start - 4), max(0, sl[1].start - 4)
            janela = (slice(y0, sl[0].stop + 4), slice(x0, sl[1].stop + 4))
            m = escuro[janela] == k
            anel = ndimage.binary_dilation(m, iterations=3) & ~m
            if claro[janela][anel].mean() > 0.25:
                gomos[janela] |= m
        # Cada grupo de gomos é uma bola: o círculo que passa um pouco dos gomos mais de fora.
        grupos, n = ndimage.label(ndimage.binary_dilation(gomos, iterations=12))
        yy, xx = np.mgrid[0 : claro.shape[0], 0 : claro.shape[1]]
        for k, sl in enumerate(ndimage.find_objects(grupos), 1):
            ys, xs = np.nonzero((grupos[sl] == k) & gomos[sl])
            if len(ys) < 20:
                continue
            ys = ys + sl[0].start
            xs = xs + sl[1].start
            cy, cx = float(np.median(ys)), float(np.median(xs))
            # A bola desenhada tem uns 60 px de diâmetro nas folhas: o raio fica entre 18 e 32 px
            # (uma mancha da luva ou da chuteira junto não aumenta a bola).
            raio = min(32.0, max(18.0, float(np.percentile(np.hypot(ys - cy, xs - cx), 85)) + 6))
            caixa = (slice(max(0, int(cy - raio)), int(cy + raio) + 1),
                     slice(max(0, int(cx - raio)), int(cx + raio) + 1))
            bola[caixa] |= (yy[caixa] - cy) ** 2 + (xx[caixa] - cx) ** 2 <= raio ** 2
    for k, sl in enumerate(ndimage.find_objects(rotulos), 1):
        if sl is None or fundo[sl][rotulos[sl] == k].any():
            continue
        if bola[sl][rotulos[sl] == k].mean() > 0.3:
            continue
        y0, x0 = max(0, sl[0].start - 3), max(0, sl[1].start - 3)
        janela = (slice(y0, sl[0].stop + 3), slice(x0, sl[1].stop + 3))
        regiao = rotulos[janela] == k
        if regiao.sum() < 15:
            continue
        anel = ndimage.binary_dilation(regiao, iterations=2) & ~regiao
        # Nas folhas com bola, o gomo encostado na luva ou na chuteira (preto em volta) também fica.
        preto = (rgb[janela][anel].max(axis=1) < 70).mean()
        if rgb[janela][anel].mean() < 200 and not (com_bola and preto >= 0.1):
            fundo[janela] |= regiao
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


def quadros_da_folha(arquivo: str, colunas: int, quantas: int = 5, com_bola: bool = True,
                     reduzir: float = 1.0):
    original = Image.open(f"{ORIGEM}/{arquivo}")
    if reduzir != 1.0:
        original = original.resize(
            (round(original.width * reduzir), round(original.height * reduzir)), Image.LANCZOS)
    im = (
        np.array(original.convert("RGBA"))
        if original.mode == "RGBA"
        else sem_fundo(original, com_bola)
    )
    im = im.copy()
    cabecas_inteiras(im, arquivo[:2], reduzir)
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


def cabeca(rgba: np.ndarray):
    """Tamanho da cabeça (px, o maior lado): a mancha de pele cinza mais redonda do quadro. Serve
    para conferir a escala entre os quadros (o teste da tela usa essa medida)."""
    rgb = rgba[:, :, :3].astype(np.int16)
    a = rgba[:, :, 3] > 128
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    pele = ndimage.binary_opening(a & ((mx - mn) < 22) & (mx > 120) & (mx < 245), iterations=1)
    rot, _ = ndimage.label(pele)
    melhor = None
    for k, sl in enumerate(ndimage.find_objects(rot), 1):
        h = sl[0].stop - sl[0].start
        w = sl[1].stop - sl[1].start
        area = int((rot[sl] == k).sum())
        if area < 80 or not (0.6 < w / h < 1.6) or area / (w * h) <= 0.5:
            continue
        nota = area * area / (w * h)
        if melhor is None or nota > melhor[0]:
            melhor = (nota, max(w, h))
    return None if melhor is None else melhor[1]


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
todas = {nome: quadros_da_folha(arq, n, q, nome in COM_BOLA, REDUZIR.get(nome, 1.0))
         for nome, (arq, n, _, q) in presentes.items()}
alturas = [fundo - topo for linha in todas["parado"] for (_, topo, fundo) in linha]
k = ALTURA_EM_PE / float(np.median(alturas))

prontas = {}
celulas = []  # (nome, direção, quadro, base, máscara, base do alto, máscara do alto)
anims = {}
medidas_por_acao = {}
for nome, (_, n, duracao, _q) in presentes.items():
    ajuste = AJUSTE_DE_ESCALA.get(nome, [1.0] * n)
    # Medidas de cada quadro já na escala da célula (altura, largura e cabeça, em px), por direção:
    # o teste da tela confere que o jogador não muda de tamanho de um quadro para o outro.
    medidas = medidas_por_acao.setdefault(nome, [])
    anims[nome] = {"inicio": len(celulas), "quadros": n, "duracao": duracao,
                   "deslocamento": [[0, 0]] * n}
    for d, linha in enumerate(todas[nome]):
        chao = linha[0][2]  # os pés do primeiro quadro da linha
        # Deitado, o jogador às vezes vem maior que a célula: encolhe a linha inteira para caber
        # (encolher só o quadro largo fazia o jogador mudar de tamanho no meio da ação).
        cabe = min(1.0, min((CELULA - 4) / (r.shape[1] * k * ajuste[q]) for q, (r, _, _) in enumerate(linha)))
        if cabe < 0.97:
            print(f"  {nome}, direção {d}: a linha encolhe para {cabe:.2f} (cabe na célula)")
        for q, (rgba, topo, fundo) in enumerate(linha):
            kq = k * ajuste[q] * cabe
            if (nome, d, q) in ESPELHAR:
                rgba = rgba[:, ::-1]
            img = Image.fromarray(rgba).resize(
                (max(1, round(rgba.shape[1] * kq)), max(1, round(rgba.shape[0] * kq))), Image.LANCZOS)
            cel = Image.new("RGBA", (CELULA, CELULA), (0, 0, 0, 0))
            # Pés na âncora; quem está no ar fica acima, na mesma proporção da folha.
            base_y = ANCORA - (chao - fundo) * kq
            x = round(CELULA / 2 - img.width / 2)
            y = round(base_y - img.height) + BAIXAR.get((nome, q), 0)
            cel.paste(img, (x, y), img)  # o PIL corta o que passar da célula
            prontas[(nome, d, q)] = cel
            if (nome, d, q) in BOLA_INTEIRA:
                dl, dq, (cx, cy), (ax, ay), raio = BOLA_INTEIRA[(nome, d, q)]
                bola = prontas[(nome, dl, dq)].crop((cx - raio, cy - raio, cx + raio, cy + raio))
                disco = Image.new("L", bola.size, 0)
                ImageDraw.Draw(disco).ellipse((0, 0, 2 * raio - 1, 2 * raio - 1), fill=255)
                fundo_da_bola = Image.new("RGBA", cel.size, (0, 0, 0, 0))
                fundo_da_bola.paste(bola, (ax - raio, ay - raio), disco)
                cel = Image.alpha_composite(fundo_da_bola, cel)
            cab = cabeca(rgba)
            medidas.append([round((fundo - topo) * kq, 1), round(rgba.shape[1] * kq, 1),
                            round(cab * kq, 1) if cab else 0])
            b, m = separar(np.array(cel))
            ba, ma = separar(np.array(do_alto(cel)))
            celulas.append((nome, d, q, b, m, ba, ma))



def com_as_pernas(cima: Image.Image, baixo: Image.Image) -> Image.Image:
    """O tronco com a bola de uma célula sobre o calção e as pernas de outra (a mesma figura)."""
    c, p = np.array(cima), np.array(baixo)

    def cores(a):
        r, g, b = (a[:, :, i].astype(np.int16) for i in range(3))
        cheio = a[:, :, 3] > 60
        return (cheio & (r > g + 40) & (b > g + 40), cheio & (g > r + 40) & (b > r + 40),
                cheio & (r > b + 40) & (g > b + 40))

    camisa_c, calcao_c, _ = cores(c)
    camisa_p, calcao_p, _ = cores(p)
    cintura_c = int(np.percentile(np.nonzero(calcao_c)[0], 2))
    cintura_p = int(np.percentile(np.nonzero(calcao_p)[0], 2))
    meio_c = float(np.mean(np.nonzero(calcao_c[cintura_c:cintura_c + 6])[1]))
    meio_p = float(np.mean(np.nonzero(calcao_p[cintura_p:cintura_p + 6])[1]))
    dy, dx = cintura_p - cintura_c, round(meio_p - meio_c)
    # Por baixo de tudo, o calção da própria figura (onde a mão que balançava tapava o outro).
    proprio = c.copy()
    proprio[~calcao_c] = 0
    chao = Image.new("RGBA", baixo.size, (0, 0, 0, 0))
    chao.paste(Image.fromarray(proprio), (dx, dy))
    saida = np.zeros_like(p)
    # Embaixo: do calção para baixo, sem as mãos que balançavam ao lado dele.
    fim_do_calcao = int(np.nonzero(calcao_p)[0].max())
    for y in range(cintura_p, p.shape[0]):
        linha = p[y].copy()
        if y <= fim_do_calcao:
            xs = np.nonzero(calcao_p[y])[0]
            if len(xs):
                linha[: max(0, xs.min() - 1)] = 0
                linha[xs.max() + 2:] = 0
        saida[y] = linha
    # Em cima: tudo até a cintura, mais a bola e as luvas que passam dela.
    figura = Image.alpha_composite(chao, Image.fromarray(saida))
    tronco = c.copy()
    tronco[cintura_c + 2:][calcao_c[cintura_c + 2:]] = 0
    resto = tronco[cintura_c + 2:]
    croma = resto[:, :, :3].max(axis=2).astype(int) - resto[:, :, :3].min(axis=2)
    resto[(croma > 40) | (np.arange(len(resto))[:, None] > 11)] = 0
    camada = Image.new("RGBA", figura.size, (0, 0, 0, 0))
    camada.paste(Image.fromarray(tronco), (dx, dy))
    return Image.alpha_composite(figura, camada)


if ("gComBola", 0, 0) in prontas and ("andar", 0, 0) in prontas:
    n = FOLHAS["andar"][1]
    anims["gAndarBola"] = {"inicio": len(celulas), "quadros": n, "duracao": FOLHAS["andar"][2],
                           "deslocamento": [[0, 0]] * n}
    medidas_por_acao["gAndarBola"] = [m[:2] + medidas_por_acao["gComBola"][d * 5][2:]
                                      for d in range(5)
                                      for m in medidas_por_acao["andar"][d * n:(d + 1) * n]]
    for d in range(5):
        for q in range(n):
            # Na diagonal de frente a folha 25 quase não mexe as pernas: valem as da própria folha 42.
            cel = (prontas[("gComBola", d, [4, 1, 2, 0, 1, 3][q])] if d == 1
                   else com_as_pernas(prontas[("gComBola", d, 0)], prontas[("andar", d, q)]))
            b, m = separar(np.array(cel))
            ba, ma = separar(np.array(do_alto(cel)))
            celulas.append(("gAndarBola", d, q, b, m, ba, ma))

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
indice = {"celula": CELULA, "escala": ESCALA, "direcoes": 5, "medidas": medidas_por_acao,
          "folhas": {f"{cam}-{tipo}": entrada("gemini" if cam == "tv" else "gemini-alto")
                     for cam in ("tv", "alto") for tipo in ("linha", "goleiro")}}
json.dump(indice, open(f"{DESTINO}/gemini.json", "w"), separators=(",", ":"))
print("ok", len(celulas), "quadros, escala", round(k, 3))
