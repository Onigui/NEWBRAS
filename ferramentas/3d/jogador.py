"""Esculpe o jogador 3D do jogo: corpo, uniforme, meias, chuteiras, luvas e cabelos.

Uso: python3 ferramentas/3d/jogador.py <pasta de saida>

As formas são campos de distância (cones arredondados e elipsoides que se fundem), viradas em malha
por "marching cubes" e reduzidas. O esqueleto é o mesmo das animações (veja animacoes.py): metros, Z
para cima, olhando para -Y, esquerda em +X. O boneco é esculpido com os braços abertos e as pernas um
pouco afastadas; a tela desfaz essa pose pelas matrizes dos ossos.

Saída: jogador.bin (posições, normais, uv, ossos, pesos, sombra) e jogador.json (o índice das peças).
"""
import json
import os
import sys

import fast_simplification
import numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes

# Ossos: nome, pai, deslocamento a partir do pai (m), na ordem de animacoes.py.
OSSOS = [
    ("body", -1, (0, 0, 0.96)),
    ("middle", 0, (0, 0, 0.15)),
    ("neck", 1, (0, -0.03, 0.50)),
    ("left_shoulder", 1, (0.16, -0.01, 0.48)),
    ("left_elbow", 3, (-0.01, 0, -0.33)),
    ("right_shoulder", 1, (-0.16, -0.01, 0.48)),
    ("right_elbow", 5, (0.01, 0, -0.33)),
    ("left_thigh", 0, (0.087, 0, -0.01)),
    ("left_knee", 7, (0, 0, -0.42)),
    ("left_ankle", 8, (0, -0.04, -0.44)),
    ("right_thigh", 0, (-0.087, 0, -0.01)),
    ("right_knee", 10, (0, 0, -0.42)),
    ("right_ankle", 11, (0, -0.04, -0.44)),
]
# A pose em que ele é esculpido: giro em Y (graus) de cada osso.
POSE = {"left_shoulder": -42, "right_shoulder": 42, "left_thigh": -7, "right_thigh": 7,
        "left_knee": 4, "right_knee": -4, "left_ankle": 3, "right_ankle": -3}


def giro_y(graus):
    a = np.radians(graus)
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def montar_ossos():
    mundo = []
    for nome, pai, desloc in OSSOS:
        r = giro_y(POSE.get(nome, 0))
        if pai < 0:
            mundo.append((r, np.array(desloc, float)))
        else:
            rp, tp = mundo[pai]
            mundo.append((rp @ r, tp + rp @ np.array(desloc, float)))
    return mundo


MUNDO = montar_ossos()
IDX = {o[0]: i for i, o in enumerate(OSSOS)}


def no(osso, *p):
    """Um ponto do espaço do osso no espaço da escultura."""
    r, t = MUNDO[IDX[osso]]
    return t + r @ np.array(p, float)


# ---------- formas

def cone(p, a, b, ra, rb, ys=1.0):
    """Cone arredondado de `a` a `b`; `ys` achata em Y (tronco)."""
    k = np.array([1, 1 / ys, 1])
    q, a, b = p * k, np.asarray(a) * k, np.asarray(b) * k
    ba = b - a
    t = np.clip(((q - a) @ ba) / (ba @ ba), 0, 1)
    d = np.linalg.norm(q - a - t[..., None] * ba, axis=-1) - (ra + (rb - ra) * t)
    return d * (ys if ys < 1 else 1)


def elips(p, c, r):
    r = np.asarray(r, float)
    q = (p - np.asarray(c)) / r
    k0 = np.linalg.norm(q, axis=-1)
    k1 = np.linalg.norm(q / r, axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def une(k, *ds):
    d = ds[0]
    for e in ds[1:]:
        h = np.clip(0.5 + 0.5 * (e - d) / k, 0, 1)
        d = e * (1 - h) + d * h - k * h * (1 - h)
    return d


def plano(p, ponto, normal):
    """Positivo do lado para onde a normal aponta."""
    n = np.asarray(normal, float)
    return (p - np.asarray(ponto)) @ (n / np.linalg.norm(n))


def dir_osso(osso, v=(0, 0, -1)):
    return MUNDO[IDX[osso]][0] @ np.array(v, float)


def oca(d, corte, espessura=0.012, fundo=0.10):
    """Abre a peça na boca: tira o miolo perto do corte."""
    miolo = np.maximum(d + espessura, -(corte + fundo))
    return np.maximum(np.maximum(d, corte), -miolo)


L = ("left", 1)
R = ("right", -1)


def cabeca(p):
    c = no("neck", 0, 0.0, 0.0)
    cranio = elips(p, c + [0, 0.012, 0.128], (0.074, 0.094, 0.093))
    rosto = elips(p, c + [0, -0.018, 0.085], (0.059, 0.072, 0.088))
    queixo = elips(p, c + [0, -0.052, 0.022], (0.034, 0.030, 0.026))
    d = une(0.035, cranio, rosto, queixo)
    nariz = cone(p, c + [0, -0.088, 0.098], c + [0, -0.104, 0.068], 0.007, 0.0125)
    d = une(0.014, d, nariz)
    sobr = [elips(p, c + [s * 0.026, -0.083, 0.112], (0.023, 0.010, 0.008)) for s in (1, -1)]
    d = une(0.014, d, *sobr)
    boca = elips(p, c + [0, -0.088, 0.038], (0.021, 0.008, 0.009))
    d = une(0.010, d, boca)
    for s in (1, -1):
        olho = elips(p, c + [s * 0.028, -0.092, 0.097], (0.015, 0.014, 0.009))
        d = np.maximum(d, -(olho - 0.0)) if False else une(0.006, d, olho + 0.007)
        orelha = elips(p, c + [s * 0.074, 0.012, 0.088], (0.010, 0.020, 0.030))
        d = une(0.008, d, orelha)
    pescoco = cone(p, no("middle", 0, 0.012, 0.42), c + [0, 0.012, 0.05], 0.060, 0.052)
    trapezio = cone(p, no("middle", -0.09, 0.012, 0.455), no("middle", 0.09, 0.012, 0.455), 0.045, 0.045)
    return une(0.03, d, une(0.05, pescoco, trapezio))


def braco(p, lado):
    n, s = lado
    ombro, cot = f"{n}_shoulder", f"{n}_elbow"
    d = cone(p, no(ombro, 0, 0, 0.0), no(cot, 0, 0, 0), 0.056, 0.039)
    biceps = elips(p, no(ombro, -s * 0.004, -0.012, -0.17), (0.046, 0.047, 0.09))
    ante = cone(p, no(cot, 0, 0, -0.01), no(cot, 0, 0, -0.235), 0.040, 0.0255)
    massa = elips(p, no(cot, s * 0.004, -0.002, -0.07), (0.043, 0.041, 0.075))
    # O que o pano esconde não existe: assim o braço nunca fura a manga.
    return np.maximum(une(0.03, d, biceps, ante, massa), -plano(p, no(ombro, 0, 0, -0.115), dir_osso(ombro)))


def mao(p, lado, grossa=0.0):
    n, s = lado
    cot = f"{n}_elbow"
    palma = cone(p, no(cot, 0, 0, -0.255), no(cot, 0, -0.004, -0.305), 0.027 + grossa, 0.031 + grossa)
    dedos = [cone(p, no(cot, 0.004 * -s, y, -0.315), no(cot, 0.016 * -s, y * 1.05 - 0.004, -0.375 - c),
                  0.0098 + grossa * 0.8, 0.0078 + grossa * 0.8)
             for y, c in ((-0.027, -0.004), (-0.009, 0.006), (0.009, 0.004), (0.026, -0.010))]
    polegar = cone(p, no(cot, -s * 0.004, -0.026, -0.270), no(cot, -s * 0.012, -0.052, -0.322),
                   0.0115 + grossa * 0.8, 0.0088 + grossa * 0.8)
    return une(0.010, une(0.016, palma, *dedos), polegar)


def perna(p, lado):
    n, s = lado
    coxa, joelho = f"{n}_thigh", f"{n}_knee"
    d = cone(p, no(coxa, 0, 0, -0.02), no(joelho, 0, 0, 0.0), 0.088, 0.054)
    quad = elips(p, no(coxa, s * 0.006, -0.018, -0.20), (0.072, 0.064, 0.16))
    rotula = elips(p, no(joelho, 0, -0.022, 0.0), (0.040, 0.038, 0.046))
    canela = cone(p, no(joelho, 0, -0.002, 0), no(joelho, 0, -0.034, -0.41), 0.050, 0.033)
    batata = elips(p, no(joelho, 0, 0.018, -0.13), (0.050, 0.052, 0.11))
    return np.maximum(une(0.035, d, quad, rotula, canela, batata),
                      -plano(p, no(coxa, 0, 0, -0.205), dir_osso(coxa)))


def meia(p, lado):
    n, _ = lado
    joelho = f"{n}_knee"
    canela = cone(p, no(joelho, 0, -0.004, -0.02), no(joelho, 0, -0.036, -0.42), 0.054, 0.039)
    batata = elips(p, no(joelho, 0, 0.016, -0.135), (0.057, 0.059, 0.115))
    caneleira = elips(p, no(joelho, 0, -0.040, -0.20), (0.035, 0.026, 0.13))
    d = une(0.03, canela, batata, caneleira)
    # O elástico dobrado em cima.
    topo = no(joelho, 0, 0, -0.072)
    h = plano(p, topo, dir_osso(joelho, (0, 0, 1)))
    d = d - 0.006 * np.clip(1 - np.abs(h + 0.02) / 0.022, 0, 1)
    return np.maximum(d, h)


def chuteira(p, lado):
    n, s = lado
    t = f"{n}_ankle"
    calcanhar = elips(p, no(t, 0, 0.036, -0.052), (0.037, 0.045, 0.040))
    meio = cone(p, no(t, 0, 0.01, -0.050), no(t, -s * 0.004, -0.115, -0.060), 0.038, 0.036)
    bico = elips(p, no(t, -s * 0.004, -0.150, -0.064), (0.044, 0.068, 0.029))
    gola = cone(p, no(t, 0, 0.012, -0.03), no(t, 0, 0.004, 0.012), 0.044, 0.042)
    d = une(0.03, calcanhar, meio, bico, gola)
    d = np.maximum(d, -plano(p, no(t, 0, 0, -0.083), dir_osso(t, (0, 0, 1))))
    travas = [cone(p, no(t, sx * 0.020, y, -0.080), no(t, sx * 0.019, y, -0.093), 0.0075, 0.005)
              for sx in (1, -1) for y in (0.045, -0.10, -0.150)]
    return np.minimum(d, np.minimum.reduce(travas))


def camisa(p):
    y = 0.66
    peito = cone(p, no("middle", 0, 0.004, 0.385), no("middle", 0, 0.004, 0.14), 0.166, 0.152, y)
    cintura = cone(p, no("middle", 0, 0.004, 0.14), no("body", 0, 0.002, -0.02), 0.152, 0.184, y)
    d = une(0.06, peito, cintura)
    ombros = cone(p, no("left_shoulder", -0.02, 0.006, -0.012), no("right_shoulder", 0.02, 0.006, -0.012),
                  0.071, 0.071)
    d = une(0.06, d, ombros)
    peitoral = [elips(p, no("middle", s * 0.066, -0.070, 0.34), (0.075, 0.045, 0.07)) for s in (1, -1)]
    d = une(0.04, d, *peitoral)
    mangas = []
    for n, s in (L, R):
        o = f"{n}_shoulder"
        m = cone(p, no(o, 0, 0, 0.0), no(o, 0, 0, -0.25), 0.074, 0.071)
        mangas.append((m, plano(p, no(o, 0, 0, -0.185), dir_osso(o))))
    d = une(0.045, d, *(np.where(c < 0.06, m, np.maximum(m, c)) for m, c in mangas))
    # Dobras leves do pano: caimento do peito para a barra.
    x, z = p[..., 0], p[..., 2]
    dobra = np.sin(x * 62 + 2.2 * np.sin(z * 9)) * np.clip((1.30 - z) / 0.35, 0, 1)
    d = d + 0.0032 * dobra
    corte = no("body", 0, 0, -0.085)[2] - z
    d = oca(d, corte)
    for m, c in mangas:
        perto = np.abs(x) > 0.2
        d = np.where(perto, oca(np.where(perto, np.minimum(d, 9), d), c, fundo=0.07), d)
    # A gola.
    gola = cone(p, no("middle", 0, 0.014, 0.42), no("neck", 0, 0.012, 0.09), 0.071, 0.059)
    return np.maximum(d, -np.maximum(gola, -plano(p, no("middle", 0, -0.02, 0.452), (0, 0.32, 1))))


def calcao(p):
    y = 0.72
    quadril = cone(p, no("body", 0, 0.006, 0.07), no("body", 0, 0.008, -0.06), 0.140, 0.160, y)
    bum = [elips(p, no("body", s * 0.066, 0.058, -0.055), (0.082, 0.070, 0.085)) for s in (1, -1)]
    d = une(0.05, quadril, *bum)
    pernas = []
    for n, s in (L, R):
        c = f"{n}_thigh"
        m = cone(p, no(c, s * 0.004, 0, -0.03), no(c, s * 0.012, -0.008, -0.33), 0.101, 0.110)
        pernas.append((m, plano(p, no(c, 0, 0, -0.285), dir_osso(c))))
    ambas = np.minimum(*(m for m, _ in pernas))
    d = une(0.05, d, ambas)
    x, z = p[..., 0], p[..., 2]
    d = d + 0.003 * np.sin(np.abs(x) * 70 + z * 10) * np.clip((0.86 - z) / 0.15, 0, 1)
    lado = x > 0
    corte = np.where(lado, pernas[0][1], pernas[1][1])
    d = oca(d, corte, fundo=0.09)
    return np.maximum(d, p[..., 2] - no("body", 0, 0, 0.085)[2])


def cabelo(estilo):
    def f(p):
        c = no("neck", 0, 0, 0)
        q = p - c
        x, y, z = q[..., 0], q[..., 1], q[..., 2]
        cranio = elips(p, c + [0, 0.012, 0.128], (0.074, 0.094, 0.093))
        # A linha do cabelo: sobe na testa, desce atrás da orelha até a nuca.
        linha = np.interp(y, [-0.10, -0.075, -0.03, 0.0, 0.03, 0.10], [0.165, 0.158, 0.118, 0.095, 0.058, 0.045])
        ruido = np.sin(x * 210) * np.sin(y * 190 + 1) * np.sin(z * 200 + 2)
        if estilo == "curto":
            d = cranio - 0.009 - 0.004 * np.clip((z - 0.15) / 0.06, 0, 1) - 0.0012 * ruido
        elif estilo == "topete":
            alto = np.clip((z - 0.14) / 0.07, 0, 1) * np.clip((0.05 - y) / 0.13, 0, 1)
            d = cranio - 0.008 - 0.026 * alto - 0.002 * np.sin(x * 160 + y * 40)
        elif estilo == "cacheado":
            d = cranio - 0.020 - 0.010 * np.clip((z - 0.1) / 0.1, 0, 1) - 0.0055 * ruido
        elif estilo == "black":
            d = elips(p, c + [0, 0.018, 0.145], (0.110, 0.122, 0.108)) - 0.004 * ruido
            linha = linha - 0.012
        else:  # longo, preso atrás
            coque = elips(p, c + [0, 0.118, 0.150], (0.034, 0.034, 0.034))
            d = une(0.02, cranio - 0.009 - 0.002 * np.sin(x * 170), coque)
        return une(-1, d) if False else np.maximum(np.maximum(d, linha - z), -(cranio + 0.004))
    return f


# ---------- malha

def malha(f, caixa, passo, alvo, suave=0.0):
    lo, hi = np.array(caixa[0], float), np.array(caixa[1], float)
    n = np.ceil((hi - lo) / passo).astype(int) + 1
    eixos = [lo[i] + np.arange(n[i]) * passo for i in range(3)]
    p = np.stack(np.meshgrid(*eixos, indexing="ij"), axis=-1)
    d = f(p)
    if suave:
        d = gaussian_filter(d, suave)
    v, faces, _, _ = marching_cubes(d, 0.0, spacing=(passo,) * 3)
    v = v + lo
    if len(faces) > alvo:
        v, faces = fast_simplification.simplify(v.astype(np.float32), faces.astype(np.int32),
                                                1 - alvo / len(faces), agg=3)
    # Normais pela inclinação do campo: lisas mesmo com poucas faces.
    e = passo * 0.9
    g = np.stack([f(v + np.eye(3)[i] * e) - f(v - np.eye(3)[i] * e) for i in range(3)], axis=-1)
    g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
    # As faces olham para fora.
    fn = np.cross(v[faces[:, 1]] - v[faces[:, 0]], v[faces[:, 2]] - v[faces[:, 0]])
    if np.mean(np.sum(fn * g[faces].mean(axis=1), axis=1) > 0) < 0.5:
        faces = faces[:, ::-1]
    return v, g, faces


SEG = {
    "body": (("body", 0, 0, -0.08), ("body", 0, 0, 0.10)),
    "middle": (("middle", 0, 0, 0.05), ("middle", 0, 0, 0.44)),
    "neck": (("neck", 0, 0, 0.03), ("neck", 0, 0, 0.18)),
    **{f"{n}_shoulder": ((f"{n}_shoulder", 0, 0, -0.03), (f"{n}_shoulder", 0, 0, -0.32)) for n in ("left", "right")},
    **{f"{n}_elbow": ((f"{n}_elbow", 0, 0, -0.01), (f"{n}_elbow", 0, 0, -0.36)) for n in ("left", "right")},
    **{f"{n}_thigh": ((f"{n}_thigh", 0, 0, -0.06), (f"{n}_thigh", 0, 0, -0.41)) for n in ("left", "right")},
    **{f"{n}_knee": ((f"{n}_knee", 0, 0, -0.01), (f"{n}_knee", 0, -0.03, -0.42)) for n in ("left", "right")},
    **{f"{n}_ankle": ((f"{n}_ankle", 0, 0.03, -0.05), (f"{n}_ankle", 0, -0.14, -0.06)) for n in ("left", "right")},
}


def pesos(v, ossos, macio):
    ds = []
    for o in ossos:
        a, b = (no(*q) for q in SEG[o])
        ba = b - a
        t = np.clip((v - a) @ ba / (ba @ ba), 0, 1)
        ds.append(np.linalg.norm(v - a - t[:, None] * ba, axis=1))
    d = np.stack(ds, axis=1)
    w = np.exp(-(d - d.min(axis=1, keepdims=True)) / macio)
    ordem = np.argsort(-w, axis=1)[:, :4]
    ids = np.array([IDX[o] for o in ossos])
    w4 = np.take_along_axis(w, ordem, axis=1)
    i4 = ids[ordem]
    if w4.shape[1] < 4:
        falta = 4 - w4.shape[1]
        w4 = np.pad(w4, ((0, 0), (0, falta)))
        i4 = np.pad(i4, ((0, 0), (0, falta)))
    w4[w4 < 0.02] = 0
    w4 /= w4.sum(axis=1, keepdims=True)
    return i4, w4


def uv_plana(v, g, x_meio, z0, z1):
    """Frente na metade esquerda da textura, costas na direita (já sem espelhar)."""
    frente = g[:, 1] <= 0
    u = np.where(frente, 0.25 + v[:, 0] / x_meio * 0.25, 0.75 - v[:, 0] / x_meio * 0.25)
    return np.stack([u, (v[:, 2] - z0) / (z1 - z0)], axis=1)


def sombra(v, g, peca):
    """Escurece de leve o que fica embaixo do pano e nas dobras do corpo."""
    s = np.ones(len(v))
    if peca == "pele":
        for n in ("left", "right"):
            o = no(f"{n}_shoulder", 0, 0, -0.185)
            h = plano(v, o, dir_osso(f"{n}_shoulder"))
            perto = np.linalg.norm(v - o, axis=1) < 0.12
            s = np.where(perto, np.minimum(s, np.interp(h, [-0.02, 0.05], [0.45, 1])), s)
            c = no(f"{n}_thigh", 0, 0, -0.285)
            h = plano(v, c, dir_osso(f"{n}_thigh"))
            lado = (v[:, 0] > 0) == (n == "left")
            perto = lado & (v[:, 2] < 0.9) & (v[:, 2] > 0.4)
            s = np.where(perto, np.minimum(s, np.interp(h, [-0.02, 0.07], [0.45, 1])), s)
        c = no("neck", 0, 0, 0)
        s = np.where((v[:, 2] < c[2] + 0.03) & (np.abs(v[:, 0]) < 0.1),
                     np.interp(v[:, 2] - c[2], [-0.12, 0.02], [0.6, 1]), s)
    if peca in ("camisa", "calcao"):
        s = np.where((np.abs(v[:, 0]) < 0.03) & (v[:, 2] < 0.85), 0.7, s)
    return s


def main(pasta):
    os.makedirs(pasta, exist_ok=True)
    todos = [o[0] for o in OSSOS]
    corpo = ["body", "middle", "left_shoulder", "right_shoulder"]
    pecas = []

    def junta(nome, partes, uv=None):
        vs, gs, fs, i4s, w4s = [], [], [], [], []
        n = 0
        for v, g, f, i4, w4 in partes:
            vs.append(v); gs.append(g); fs.append(f + n); i4s.append(i4); w4s.append(w4)
            n += len(v)
        v, g, f = np.concatenate(vs), np.concatenate(gs), np.concatenate(fs)
        pecas.append((nome, v, g, f, np.concatenate(i4s), np.concatenate(w4s),
                      uv(v, g) if uv else np.zeros((len(v), 2)), sombra(v, g, nome)))
        print(nome, len(v), "pontos", len(f), "faces")

    def parte(f, caixa, passo, alvo, ossos, macio, suave=0.0):
        v, g, fa = malha(f, caixa, passo, alvo, suave)
        return (v, g, fa, *pesos(v, ossos, macio))

    c = no("neck", 0, 0, 0)
    pele = [parte(cabeca, (c - [0.16, 0.15, 0.20], c + [0.16, 0.15, 0.24]), 0.0042, 2600,
                  ["neck", "middle"], 0.02)]
    maos, luvas, meias, pes = [], [], [], []
    for lado in (L, R):
        n, s = lado
        o, m = no(f"{n}_shoulder", 0, 0, 0), no(f"{n}_elbow", 0, 0, -0.40)
        lo, hi = np.minimum(o, m) - 0.08, np.maximum(o, m) + 0.08
        pele.append(parte(lambda p, l=lado: braco(p, l), (lo, hi), 0.006, 700,
                          [f"{n}_shoulder", f"{n}_elbow"], 0.02))
        a, b = no(f"{n}_elbow", 0, 0, -0.22), no(f"{n}_elbow", 0, 0, -0.40)
        lo, hi = np.minimum(a, b) - 0.075, np.maximum(a, b) + 0.075
        maos.append(parte(lambda p, l=lado: mao(p, l), (lo, hi), 0.0032, 700, [f"{n}_elbow"], 0.02))
        luvas.append(parte(lambda p, l=lado: mao(p, l, 0.008), (lo, hi), 0.0035, 700, [f"{n}_elbow"], 0.02))
        a, b = no(f"{n}_thigh", 0, 0, 0), no(f"{n}_ankle", 0, 0, 0)
        lo, hi = np.minimum(a, b) - [0.12, 0.13, 0.0], np.maximum(a, b) + [0.12, 0.13, 0.08]
        pele.append(parte(lambda p, l=lado: perna(p, l), (lo, hi), 0.007, 800,
                          [f"{n}_thigh", f"{n}_knee"], 0.022))
        a, b = no(f"{n}_knee", 0, 0, 0), no(f"{n}_ankle", 0, 0, 0)
        lo, hi = np.minimum(a, b) - [0.09, 0.10, 0.02], np.maximum(a, b) + [0.09, 0.10, 0.02]
        meias.append(parte(lambda p, l=lado: meia(p, l), (lo, hi), 0.005, 600, [f"{n}_knee", f"{n}_ankle"], 0.012))
        t = no(f"{n}_ankle", 0, -0.06, -0.03)
        pes.append(parte(lambda p, l=lado: chuteira(p, l), (t - [0.09, 0.19, 0.08], t + [0.09, 0.17, 0.10]),
                         0.0042, 700, [f"{n}_ankle", f"{n}_knee"], 0.012))
    junta("pele", pele)
    junta("maos", maos)
    junta("luvas", luvas)
    junta("meias", meias, lambda v, g: np.stack([(v[:, 0] % 0.1) * 10, v[:, 2] / 0.55], axis=1))
    junta("chuteiras", pes)
    junta("camisa", [parte(camisa, ((-0.42, -0.19, 0.84), (0.42, 0.20, 1.70)), 0.006, 3600, corpo, 0.035)],
          lambda v, g: uv_plana(v, g, 0.40, 0.84, 1.68))
    junta("calcao", [parte(calcao, ((-0.30, -0.20, 0.56), (0.30, 0.21, 1.08)), 0.006, 2000,
                           ["body", "left_thigh", "right_thigh"], 0.035)],
          lambda v, g: uv_plana(v, g, 0.30, 0.58, 1.06))
    for estilo in ("curto", "topete", "cacheado", "black", "longo"):
        junta("cabelo_" + estilo, [parte(cabelo(estilo), (c - [0.14, 0.14, 0.02], c + [0.14, 0.18, 0.28]), 0.0045,
                                         900, ["neck"], 0.02)])

    indice = {"ossos": [{"nome": o[0], "pai": o[1], "desloc": o[2], "pose": POSE.get(o[0], 0)} for o in OSSOS],
              "pecas": []}
    with open(os.path.join(pasta, "jogador.bin"), "wb") as arq:
        def grava(a):
            while arq.tell() % 4:
                arq.write(b"\0")
            onde = arq.tell()
            arq.write(a.tobytes())
            return onde
        for nome, v, g, f, i4, w4, uv, som in pecas:
            indice["pecas"].append({
                "nome": nome, "pontos": len(v), "faces": len(f),
                "pos": grava(np.round(v * 10000).astype("<i2")),
                "nor": grava(np.round(g * 127).astype("i1")),
                "uv": grava(np.round(np.clip(uv, 0, 1) * 65535).astype("<u2")),
                "osso": grava(i4.astype("u1")),
                "peso": grava(np.round(w4 * 255).astype("u1")),
                "sombra": grava(np.round(som * 255).astype("u1")),
                "face": grava(f.astype("<u2")),
            })
        print("jogador.bin", arq.tell() // 1024, "KB")
    json.dump(indice, open(os.path.join(pasta, "jogador.json"), "w"), separators=(",", ":"))


if __name__ == "__main__":
    main(sys.argv[1])
