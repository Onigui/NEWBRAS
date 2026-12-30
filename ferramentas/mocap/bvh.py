"""Lê uma gravação BVH da CMU e devolve as juntas no nosso espaço: x para a esquerda, y para trás, z para cima (m)."""
import re

import numpy as np

QUADROS = 120
PERNA = 0.86  # coxa + canela do nosso boneco


def ler(caminho):
    t = open(caminho).read()
    cab, mov = t.split("MOTION")
    nomes, pais, off, canais = [], [], [], []
    pilha = []
    fim = False
    for l in cab.splitlines():
        p = l.split()
        if not p:
            continue
        if p[0] in ("ROOT", "JOINT"):
            nomes.append(p[1]); pais.append(pilha[-1] if pilha else -1); off.append(None); canais.append([])
            atual = len(nomes) - 1
        elif p[0] == "End":
            fim = True
            nomes.append(nomes[pilha[-1]] + "_fim"); pais.append(pilha[-1]); off.append(None); canais.append([])
            atual = len(nomes) - 1
        elif p[0] == "{":
            pilha.append(atual)
        elif p[0] == "}":
            pilha.pop()
        elif p[0] == "OFFSET":
            off[atual] = [float(v) for v in p[1:4]]
        elif p[0] == "CHANNELS":
            canais[atual] = p[2:]
    linhas = mov.strip().splitlines()
    d = np.array([[float(v) for v in l.split()] for l in linhas[2:] if l.strip()])
    F = len(d)
    R = np.zeros((F, len(nomes), 3, 3))
    P = np.zeros((F, len(nomes), 3))
    c = 0
    for j, n in enumerate(nomes):
        loc = np.tile(np.eye(3), (F, 1, 1))
        pos = np.tile(np.array(off[j]), (F, 1))
        for ch in canais[j]:
            v = d[:, c]; c += 1
            if ch.endswith("position"):
                pos[:, "XYZ".index(ch[0])] += v
            else:
                loc = loc @ _eixo(ch[0], np.radians(v))
        if pais[j] < 0:
            R[:, j] = loc; P[:, j] = pos
        else:
            R[:, j] = R[:, pais[j]] @ loc
            P[:, j] = P[:, pais[j]] + np.einsum("fab,fb->fa", R[:, pais[j]], pos)
    i = {n: k for k, n in enumerate(nomes)}
    perna = np.linalg.norm(off[i["LeftLeg"]]) + np.linalg.norm(off[i["LeftFoot"]])
    e = PERNA / perna
    M = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)
    P = np.einsum("ab,fjb->fja", M, P) * e
    # O giro de cada osso desde a pose em T do primeiro quadro.
    G = np.einsum("fjab,jcb->fjac", R, R[0])
    G = np.einsum("ab,fjbc,dc->fjad", M, G, M)
    return Mov(i, P[1:], G[1:])


def _eixo(e, a):
    c, s, z, u = np.cos(a), np.sin(a), np.zeros_like(a), np.ones_like(a)
    m = {"X": [u, z, z, z, c, -s, z, s, c], "Y": [c, z, s, z, u, z, -s, z, c], "Z": [c, -s, z, s, c, z, z, z, u]}[e]
    return np.stack(m, -1).reshape(-1, 3, 3)


class Mov:
    def __init__(self, i, P, G):
        self.i, self.P, self.G = i, P, G

    def p(self, n):
        return self.P[:, self.i[n]]

    def g(self, n):
        return self.G[:, self.i[n]]

    def corta(self, a, b):
        return Mov(self.i, self.P[a:b], self.G[a:b])


def suaviza(x, s):
    k = np.exp(-0.5 * (np.arange(-3 * s, 3 * s + 1) / s) ** 2); k /= k.sum()
    pad = np.pad(x, [(3 * s, 3 * s)] + [(0, 0)] * (x.ndim - 1), mode="edge")
    return np.apply_along_axis(lambda c: np.convolve(c, k, "valid"), 0, pad)
