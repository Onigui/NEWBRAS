"""
Tira das gravações da CMU o ciclo da corrida e da caminhada em várias velocidades e escreve a tabela que o
motor usa (`packages/engine/src/futebol3d/passada.dados.ts`).

    python3 passada.py <pasta data da CMU em BVH>

Os dados vêm de mocap.cs.cmu.edu (uso livre, também comercial). As gravações não entram no repositório.
"""
import sys

import numpy as np

from bvh import QUADROS, ler, suaviza

N = 32
# Para cada velocidade, gente que corre bonito e em linha reta.
GRUPOS = [
    ("007", ["07_04", "07_05"]),
    ("007", ["07_01", "07_02", "07_07", "07_08"]),
    ("008", ["08_06", "08_08", "08_09"]),
    ("016", ["16_35", "16_36"]),
    ("009", ["09_01", "09_02", "09_03", "09_04", "09_05", "09_06", "09_07", "09_08"]),
    ("016", ["16_45", "16_46"]),
    ("078", ["78_06", "78_12"]),
]


def rotvec(R):
    c = np.clip((np.trace(R, axis1=-2, axis2=-1) - 1) / 2, -1, 1)
    a = np.arccos(c)
    w = np.stack([R[..., 2, 1] - R[..., 1, 2], R[..., 0, 2] - R[..., 2, 0], R[..., 1, 0] - R[..., 0, 1]], -1)
    s = 2 * np.sin(a)
    return w * np.where(s < 1e-6, 0.5, a / np.where(s < 1e-6, 1, s))[..., None]


def base(osso, dobra, sinal):
    """O giro de um osso caído (0, 0, -1) cuja dobradiça é o eixo x: `osso` é a direção dele, `dobra` a do seguinte."""
    z = -osso / np.linalg.norm(osso, axis=-1, keepdims=True)
    x = np.cross(osso, dobra) * sinal
    n = np.linalg.norm(x, axis=-1, keepdims=True)
    x = x / np.maximum(n, 1e-9)
    y = np.cross(z, x)
    x = np.cross(y, z)
    return np.stack([x, y, z], -1)


def tronco(x, z):
    z = z / np.linalg.norm(z, axis=-1, keepdims=True)
    y = np.cross(z, x); y = y / np.linalg.norm(y, axis=-1, keepdims=True)
    return np.stack([np.cross(y, z), y, z], -1)


def quadros(m):
    """Tudo no quadro de quem corre: ele vai para -y."""
    h = suaviza(m.p("Hips")[:, :2], 25)
    d = h[-20] - h[20]
    a = np.arctan2(d[0], -d[1])  # rumo
    c, s = np.cos(-a), np.sin(-a)
    Z = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    p = lambda n: m.p(n) @ Z.T
    g = lambda n: Z @ m.g(n) @ Z.T
    return p, g, h, np.linalg.norm(d) / (len(h) - 40) * QUADROS


def esqueleto(m):
    p, g, _, v = quadros(m)
    qe, qd = p("LeftUpLeg"), p("RightUpLeg")
    quadril = (qe + qd) / 2
    r = {"v": v, "quadril": quadril}
    # O giro do quadril e do peito desde a pose em T, menos o rumo de quem está em T.
    # Quadril, peito e cabeça saem da posição das juntas: a pose em T de cada gravação tem um erro próprio.
    ombros = (p("LeftArm") + p("RightArm")) / 2
    r["Rq"] = tronco(qe - qd, p("Spine1") - quadril)
    r["Rp"] = tronco(p("LeftArm") - p("RightArm"), ombros - quadril)
    r["Rc"] = g("Head")
    for lado, L in (("e", "Left"), ("d", "Right")):
        r["pe" + lado] = p(L + "Foot"); r["ponta" + lado] = p(L + "ToeBase"); r["fim" + lado] = p(L + "ToeBase_fim")
        u = p(L + "ForeArm") - p(L + "Arm"); f = p(L + "Hand") - p(L + "ForeArm")
        r["U" + lado] = base(u, f, -1); r["F" + lado] = base(f, np.cross(u, f), 1) if False else f
        r["u" + lado] = u; r["f" + lado] = f
    return r


def ciclos(r, lado):
    """Do ponto mais à frente deste pé até o próximo."""
    y = -(r["pe" + lado] - r["quadril"])[:, 1]
    y = suaviza(y[:, None], 3)[:, 0]
    amp = y.max() - y.min()
    picos = [i for i in range(3, len(y) - 3) if y[i] == y[max(0, i - 12):i + 13].max() and y[i] > y.max() - amp * 0.25]
    return [(a, b) for a, b in zip(picos, picos[1:]) if 45 < b - a < 190]


ESP = np.diag([-1.0, 1.0, 1.0])
espelha = lambda R: ESP @ R @ ESP


def amostra(x, a, b, desloca=0.0):
    t = a + (np.arange(N) / N + desloca) * (b - a)
    i = np.clip(np.floor(t).astype(int), 0, len(x) - 2); f = np.clip(t - i, 0, 1)
    f = f.reshape((-1,) + (1,) * (x.ndim - 1))
    return x[i] * (1 - f) + x[i + 1] * f


def ortho(R):
    u, _, w = np.linalg.svd(R)
    return u @ w


def mede(pasta, sub, nomes):
    tudo, vs, ds = [], [], []
    for n in nomes:
        r = esqueleto(ler(f"{pasta}/{sub}/{n}.bvh"))
        chao = np.percentile(np.minimum(r["pontae"][:, 2], r["pontad"][:, 2]), 3)
        for lado, outro, esp in (("e", "d", False), ("d", "e", True)):
            for a, b in ciclos(r, lado):
                D = -(r["quadril"][b, 1] - r["quadril"][a, 1])
                vs.append(D / (b - a) * QUADROS); ds.append(D)
                # O lado direito é o esquerdo no espelho.
                de = a
                q = lambda x: amostra(x, de, de + (b - a))
                s = -1 if esp else 1
                M = (lambda R: espelha(R)) if esp else (lambda R: R)
                quad = q(r["quadril"])
                pe = q(r["pe" + lado]) - quad; po = q(r["ponta" + lado]) - quad
                fim = q(r["fim" + lado]) - quad
                Rq = M(ortho(q(r["Rq"]))); Rp = M(ortho(q(r["Rp"]))); Rc = M(ortho(q(r["Rc"])))
                u = q(r["u" + lado]) * [s, 1, 1]; f = q(r["f" + lado]) * [s, 1, 1]
                pos = lambda x: x * [s, 1, 1]
                tudo.append(dict(pe=pos(pe), po=pos(po), fim=pos(fim), z=quad[:, 2] - chao, x=s * (quad[:, 0] - np.linspace(quad[0, 0], quad[-1, 0], N)), Rq=Rq, Rp=Rp, Rc=Rc, u=u, f=f))
    med = {k: np.mean([t[k] for t in tudo], 0) for k in tudo[0]}
    med["bruto"] = tudo
    for k in ("Rq", "Rp", "Rc"):
        med[k] = ortho(med[k])
    med["v"], med["D"], med["n"] = np.mean(vs), np.mean(ds), len(vs)
    return med


INCLINA = [2, 3, 4, 6.5, 9, 11, 13.5]  # quanto o tronco vai para a frente em cada velocidade (graus)
TORNOZELO = 0.1
QUADRIL = 0.95


def ciclico(x, c):
    """Lê a tabela `x` (N, ...) no ponto `c` (0 a 1) do ciclo."""
    n = len(x); t = np.mod(c, 1) * n
    i = np.floor(t).astype(int) % n; f = (t - np.floor(t)).reshape((-1,) + (1,) * (x.ndim - 1))
    return x[i] * (1 - f) + x[(i + 1) % n] * f


def simetrico(R):
    """O quadril, o peito e a cabeça da segunda metade do passo são os da primeira no espelho."""
    v = rotvec(R)
    w = np.roll(v, -(N // 2), 0) * [1, -1, -1]
    return (v + w) / 2


def matriz(v):
    a = np.linalg.norm(v, axis=-1, keepdims=True); e = v / np.maximum(a, 1e-9); a = a[..., 0]
    K = np.zeros(v.shape[:-1] + (3, 3))
    K[..., 0, 1], K[..., 0, 2], K[..., 1, 2] = -e[..., 2], e[..., 1], -e[..., 0]
    K = K - np.swapaxes(K, -1, -2)
    return np.eye(3) + np.sin(a)[..., None, None] * K + (1 - np.cos(a))[..., None, None] * (K @ K)


def quat(R):
    v = rotvec(R); a = np.linalg.norm(v, axis=-1, keepdims=True)
    q = np.concatenate([v / np.maximum(a, 1e-9) * np.sin(a / 2), np.cos(a / 2)], -1)
    return q * np.where(q[:, 3:] < 0, -1, 1)


def tabela(m, inclina):
    D = m["D"]
    alto = m["po"][:, 2] + m["z"]
    bola = -m["po"][:, 1]
    fino = 256
    c = np.arange(fino) / fino
    w = ciclico(bola, c) + D * c
    h = ciclico(alto, c)
    # O apoio: a bola do pé quase no chão e parada.
    vel = np.gradient(w, 1 / fino) / D
    ok = (h < h.min() + 0.03) & (np.abs(vel) < 0.3)
    ini = np.where(ok & ~np.roll(ok, 1))[0]
    trechos = []
    for a in ini:
        b = a
        while ok[b % fino] and b < a + fino:
            b += 1
        trechos.append((b - a, a))
    dura, pousa = max(trechos)
    print(f"  apoio {dura / fino:.2f} do ciclo, pousa em {pousa / fino:.2f}, escorrega {np.ptp(w[pousa:pousa + dura]):.3f} m")
    # Prende: no apoio, a bola do pé fica no mesmo lugar do chão; a sobra some no ar.
    w2 = ciclico(bola, (np.arange(fino) + pousa) / fino) + D * np.arange(fino) / fino
    meio = w2[: dura].mean()
    corr = np.zeros(fino)
    corr[:dura] = meio - w2[:dura]
    t = np.linspace(0, 1, fino - dura + 1)[:-1]; t = t * t * (3 - 2 * t)
    corr[dura:] = corr[dura - 1] * (1 - t) + corr[0] * t
    fase = pousa / fino
    cs = np.arange(N) / N + fase
    L = lambda x: ciclico(x, cs)
    sobra = corr[(np.arange(N) * fino) // N]
    chao = (m["pe"][:, 2] + m["z"]).min()
    pe, po = L(m["pe"]), L(m["po"])
    inc = np.arctan2(-(po - pe)[:, 2], -(po - pe)[:, 1])
    alt = pe[:, 2] + L(m["z"])
    # A ponta do pé: zero no meio do apoio.
    ref = inc[2: max(4, int(dura / fino * N * 0.6))].mean()
    # Quadril, peito e cabeça: a média do tronco sai da velocidade, o resto é da gravação.
    q = simetrico(ortho(m["Rq"])); p = simetrico(ortho(m["Rp"])); h_ = simetrico(ortho(m["Rc"]))
    q[:, 0] += np.radians(inclina * 0.55) - q[:, 0].mean(); p[:, 0] += np.radians(inclina) - p[:, 0].mean()
    h_ = h_ * [0.5, 0.4, 0.35]; h_[:, 0] += np.radians(inclina * 0.12) - h_[:, 0].mean()
    q, p, h_ = (matriz(L(x)) for x in (q, p, h_))
    T = lambda R: np.swapaxes(R, -1, -2)
    Rt = matriz(simetrico(ortho(m["Rp"])))
    u, f = L(m["u"]), L(m["f"])
    # O braço no quadro do peito gravado (com a inclinação que a pessoa tinha).
    U = T(L(Rt)) @ base(u, f, -1)
    cot = np.arccos(np.clip(np.sum(u * f, -1) / np.linalg.norm(u, axis=-1) / np.linalg.norm(f, axis=-1), -1, 1))
    sim = lambda x: (x + np.roll(x, -(N // 2), 0)) / 2
    x = L(m["x"]); x = x - x.mean(); x = (x - np.roll(x, -(N // 2), 0)) / 2
    z = sim(L(m["z"])) - chao + TORNOZELO - QUADRIL
    return dict(
        v=m["v"], D=D, apoio=dura / fino,
        linhas=np.column_stack([-pe[:, 1] + sobra, pe[:, 0], alt - chao + TORNOZELO, inc - ref, z, x, quat(q), quat(T(q) @ p), quat(T(p) @ h_), quat(ortho(U)), cot]),
    )


# O pé no ar de quem corre no máximo: ponto do ciclo, à frente do quadril (m), altura (m) e ponta (rad).
VOO = [(0.235, -0.64, 0.23, 0.7), (0.3125, -0.74, 0.41, 1.05), (0.375, -0.66, 0.58, 1.35), (0.4375, -0.48, 0.68, 1.6),
       (0.5, -0.26, 0.69, 1.6), (0.5625, -0.02, 0.63, 1.3), (0.625, 0.2, 0.55, 0.95), (0.6875, 0.4, 0.48, 0.6),
       (0.75, 0.54, 0.4, 0.35), (0.8125, 0.6, 0.32, 0.15), (0.875, 0.57, 0.24, 0), (0.9375, 0.46, 0.16, -0.1), (1, 0.3, 0.11, -0.13)]


def rotvec_de(q):
    n = np.linalg.norm(q[:, :3], axis=1, keepdims=True); a = 2 * np.arctan2(n, q[:, 3:])
    return q[:, :3] / np.maximum(n, 1e-9) * a


def pique(t, v, D, apoio, inclina):
    """Mais rápido do que qualquer gravação: a mesma forma, com passo maior, pé mais alto e menos chão."""
    L = t["linhas"].copy(); a0 = t["apoio"]
    c = np.arange(N) / N
    de = np.where(c < apoio, c / apoio * a0, a0 + (c - apoio) / (1 - apoio) * (1 - a0))
    M = ciclico(L, de)
    e = D * apoio / (t["D"] * a0)
    M[:, 0] = np.where(True, M[:, 0] * e, 0)
    M[:, 2] = TORNOZELO + (M[:, 2] - TORNOZELO) * 1.12
    # No pique a perna não fica para trás no alto: dobra logo, passa por baixo do quadril com o calcanhar
    # junto dele, e o joelho sobe na frente. É o que separa o velocista de quem corre mais ou menos.
    ps, xs, zs, bs = zip(*VOO)
    ar = (c > apoio) * np.clip((c - apoio) / 0.06, 0, 1) * 0.8
    for i, y in ((0, xs), (2, zs), (3, bs)):
        M[:, i] = M[:, i] * (1 - ar) + np.interp(c, ps, y) * ar
    # E o braço vai do quadril ao queixo.
    o = rotvec_de(M[:, 18:22]); o = o.mean(0) + (o - o.mean(0)) * [1.3, 1, 1]
    M[:, 18:22] = quat(matriz(o))
    g = np.radians(inclina - INCLINA[-1])
    for i, k in ((6, 0.55), (10, 0.45)):
        q = M[:, i:i + 4]; s, w = np.sin(g * k / 2), np.cos(g * k / 2)
        x, y, z, r = q.T
        M[:, i:i + 4] = np.column_stack([x * w + r * s, y * w + z * s, z * w - y * s, r * w - x * s])
    return dict(v=v, D=D, apoio=apoio, linhas=M)


if __name__ == "__main__":
    ts = []
    for (sub, nomes), inc in zip(GRUPOS, INCLINA):
        m = mede(sys.argv[1], sub, nomes)
        print(f"{nomes[0]} v {m['v']:.2f} m/s, ciclo {m['D']:.2f} m, {m['n']} passadas")
        t = tabela(m, inc)
        if m["v"] < 2.2:
            # As gravações andam de joelho mais dobrado do que um jogador à vontade.
            t["linhas"][:, 4] += 0.02
        else:
            # Uma das pessoas corre de braço fechado demais, com a mão no peito.
            c = t["linhas"][:, 22]; t["linhas"][:, 22] = 1.6 + (c - 1.72) * 0.7
        ts.append(t)
    ts.append(pique(ts[-1], 8.2, 4.15, 0.235, 18))
    saida = "../../packages/engine/src/futebol3d/passada.dados.ts"
    with open(saida, "w") as o:
        o.write("/**\n * O ciclo da passada em várias velocidades, tirado de gente de verdade correndo e andando por\n"
                " * `ferramentas/mocap/passada.py`. Não edite à mão.\n *\n * The data used in this project was obtained from mocap.cs.cmu.edu.\n"
                " * The database was created with funding from NSF EIA-0196217.\n */\n")
        o.write(f"export const QUADROS = {N};\nexport const COLUNAS = {ts[0]['linhas'].shape[1]};\n")
        o.write("/** Velocidade (m/s), comprimento do ciclo de dois passos (m), parte do ciclo com o pé no chão e a tabela (x1000). */\n")
        o.write("export const CICLOS: readonly { v: number; ciclo: number; apoio: number; t: readonly number[] }[] = [\n")
        for t in ts:
            L = t["linhas"]
            for i in (6, 10, 14, 18):  # o mesmo sinal ao longo do ciclo
                for k in range(N):
                    if L[k, i:i + 4] @ L[k - 1 if k else 0, i:i + 4] < 0: L[k, i:i + 4] *= -1
                if L[:, i + 3].mean() < 0: L[:, i:i + 4] *= -1
            o.write(f"  {{ v: {t['v']:.3f}, ciclo: {t['D']:.3f}, apoio: {t['apoio']:.3f}, t: [{', '.join(str(int(round(x * 1000))) for x in L.ravel())}] }},\n")
        o.write("];\n")
    print(saida)
