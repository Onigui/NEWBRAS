"""
Tira das gravações da CMU os gestos das cenas fora do lance (esperar em pé, apertar a mão, bater na mão do
companheiro) e escreve `apps/web/src/partida3d/gravados.dados.ts`.

    python3 gestos.py <pasta data da CMU em BVH>

Os dados vêm de mocap.cs.cmu.edu (uso livre, também comercial). As gravações não entram no repositório.
"""
import sys

import numpy as np

from bvh import QUADROS, ler, suaviza
from passada import QUADRIL, TORNOZELO, base, ortho, quat, rotvec, matriz, tronco

POR_SEGUNDO = 15
# nome: gravação, começo e fim (s), se repete sem parar
GESTOS = {
    "espera1": ("111/111_28", 9.6, 15.6, True),
    "espera2": ("040/40_11", 0.3, 6, True),
    "espera3": ("040/40_10", 0.3, 6.3, True),
    "espera4": ("077/77_02", 0.3, 7.5, True),
    "espera5": ("082/82_08", 0.3, 9, True),
    "aperta1": ("018/18_01", 0, 2.5, False),
    "aperta2": ("019/19_01", 0, 2.5, False),
    "bate1": ("020/20_11", 0, 1.9, False),
    "bate2": ("021/21_11", 0, 1.9, False),
}
T = lambda R: np.swapaxes(R, -1, -2)


def corrige(R, graus):
    """Cada gravação tem um erro fixo na inclinação do tronco: a média vira `graus` para a frente."""
    v = R[:, :, 2].mean(0)
    f = -R[:, :, 1].mean(0); f = f / np.linalg.norm(f)
    tem = np.arctan2(v @ np.array([f[0], f[1], 0]) / np.hypot(f[0], f[1]), v[2])
    return R @ matriz(np.array([[np.radians(graus) - tem, 0, 0]]))


def poses(m, volta):
    p = m.p
    qe, qd = p("LeftUpLeg"), p("RightUpLeg")
    quadril = (qe + qd) / 2
    ombros = (p("LeftArm") + p("RightArm")) / 2
    Rq = corrige(tronco(qe - qd, p("Spine1") - quadril), 0)
    Rp = corrige(tronco(p("LeftArm") - p("RightArm"), ombros - quadril), 2)
    Rc = corrige(m.g("Head"), 2)
    Q = np.zeros((len(quadril), 13, 4))
    Q[:, 0] = quat(ortho(Rq)); Q[:, 1] = quat(ortho(T(Rq) @ Rp)); Q[:, 2] = quat(ortho(T(Rp) @ Rc))
    dobra = lambda a, b: np.arccos(np.clip(np.sum(a * b, -1) / np.linalg.norm(a, axis=-1) / np.linalg.norm(b, axis=-1), -1, 1))
    emx = lambda a: np.column_stack([np.sin(a / 2), 0 * a, 0 * a, np.cos(a / 2)])
    chao = np.inf
    for L, o, j in (("Left", 3, 7), ("Right", 5, 10)):
        u, f = p(L + "ForeArm") - p(L + "Arm"), p(L + "Hand") - p(L + "ForeArm")
        Q[:, o] = quat(ortho(T(Rp) @ base(u, f, -1))); Q[:, o + 1] = emx(-dobra(u, f))
        c, s = p(L + "Leg") - p(L + "UpLeg"), p(L + "Foot") - p(L + "Leg")
        # A perna quase reta não diz para onde o joelho olha: ele olha para onde o quadril olha.
        lado = np.cross(c, s); n = np.linalg.norm(lado, axis=-1, keepdims=True) / np.linalg.norm(c, axis=-1, keepdims=True) ** 2
        eixo = Rq[:, :, 0] * 0.35 + lado / np.linalg.norm(c, axis=-1, keepdims=True) ** 2
        z = -c / np.linalg.norm(c, axis=-1, keepdims=True); x = eixo - np.sum(eixo * z, -1, keepdims=True) * z
        x /= np.linalg.norm(x, axis=-1, keepdims=True)
        C = np.stack([x, np.cross(z, x), z], -1)
        Q[:, j] = quat(ortho(T(Rq) @ C))
        K = dobra(c, s); Q[:, j + 1] = emx(K)
        S = C @ matriz(np.column_stack([K, 0 * K, 0 * K]))
        pe = p(L + "ToeBase") - p(L + "Foot")
        inc = np.arctan2(-pe[:, 2], np.hypot(pe[:, 0], pe[:, 1])); inc = inc - np.percentile(inc, 30)
        giro = np.arctan2(pe[:, 0], -pe[:, 1])
        P = matriz(np.column_stack([0 * giro, 0 * giro, giro])) @ matriz(np.column_stack([inc, 0 * inc, 0 * inc]))
        Q[:, j + 2] = quat(ortho(T(S) @ P))
        chao = min(chao, np.percentile(p(L + "Foot")[:, 2], 5))
    raiz = np.column_stack([quadril[:, 0], quadril[:, 1], quadril[:, 2] - chao + TORNOZELO - QUADRIL])
    F = np.column_stack([raiz, Q.reshape(len(Q), -1)])
    F = suaviza(F, 2)[:: QUADROS // POR_SEGUNDO]
    if volta:
        # Emenda o fim no começo, para repetir sem tranco.
        e = POR_SEGUNDO
        t = np.linspace(0, 1, e)[:, None]; t = t * t * (3 - 2 * t)
        a, b = F[-e:], F[:e].copy()
        q = 3 + np.arange(13) * 4
        for i in q:
            s = np.sign(np.sum(a[:, i:i + 4] * b[:, i:i + 4], -1, keepdims=True)); a[:, i:i + 4] *= np.where(s < 0, -1, 1)
        F = np.concatenate([a * (1 - t) + b * t, F[e:-e]])
        F[:, :2] -= F[:, :2].mean(0)
    for i in range(3, 55, 4):
        for k in range(1, len(F)):
            if F[k, i:i + 4] @ F[k - 1, i:i + 4] < 0: F[k, i:i + 4] *= -1
        F[:, i:i + 4] /= np.linalg.norm(F[:, i:i + 4], axis=1, keepdims=True)
    return F


if __name__ == "__main__":
    saida = "../../apps/web/src/partida3d/gravados.dados.ts"
    par = {}
    with open(saida, "w") as o:
        o.write("/**\n * Gestos de gente de verdade para as cenas fora do lance, tirados por `ferramentas/mocap/gestos.py`.\n"
                " * Não edite à mão. São poses do motor (raiz e 13 giros), x1000.\n *\n"
                " * The data used in this project was obtained from mocap.cs.cmu.edu.\n"
                " * The database was created with funding from NSF EIA-0196217.\n */\n")
        o.write(f"export const POR_SEGUNDO = {POR_SEGUNDO};\nexport const GRAVADOS = {{\n")
        for nome, (arq, a, b, volta) in GESTOS.items():
            m = ler(f"{sys.argv[1]}/{arq}.bvh")
            m = m.corta(int(a * QUADROS), int(b * QUADROS))
            F = poses(m, volta)
            if not volta:
                # Os dois do par usam a mesma origem: o meio entre eles.
                par[nome] = F
                if nome.endswith("2"):
                    x = par[nome[:-1] + "1"]; meio = (x[:, :2].mean(0) + F[:, :2].mean(0)) / 2
                    for n, G in ((nome[:-1] + "1", x), (nome, F)):
                        G[:, :2] -= meio
                        o.write(f"  {n}: [{', '.join(str(int(round(v * 1000))) for v in G.ravel())}],\n")
                print(nome, len(F), F[::10, :3].round(2).tolist())
                continue
            if volta:
                # De frente: a média do rumo do quadril vira zero.
                r = rotvec(matriz(np.zeros((1, 3))))
                q = F[:, 3:7]; g = 2 * np.arctan2(q[:, 2], q[:, 3]); g = np.arctan2(np.sin(g).mean(), np.cos(g).mean())
                s, c = np.sin(-g / 2), np.cos(-g / 2)
                x, y, z, w = q.T
                F[:, 3:7] = np.column_stack([c * x - s * y, c * y + s * x, c * z + s * w, c * w - s * z])
                c, s = np.cos(-g), np.sin(-g)
                F[:, :2] = F[:, :2] @ np.array([[c, s], [-s, c]])
            print(nome, len(F), "anda", np.ptp(F[:, 0]).round(2), np.ptp(F[:, 1]).round(2), "z", F[:, 2].mean().round(3))
            o.write(f"  {nome}: [{', '.join(str(int(round(v * 1000))) for v in F.ravel())}],\n")
        o.write("} as const satisfies Record<string, readonly number[]>;\n")
