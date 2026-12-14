"""Monta as folhas de sprites (webp) e o índice a partir dos quadros renderizados.

Duas folhas por câmera: "linha" (jogadores) e "goleiro". Só as direções 0 a 4 (de frente para a
câmera, girando até de costas pela direita); as outras são espelho. Cada folha tem a base
(sombreada, uniforme branco) e a máscara (vermelho = camisa, verde = calção, azul = meias).
"""
import json, math, sys
from PIL import Image
ORIGEM, DESTINO = sys.argv[1], sys.argv[2]
meta = json.load(open(f"{ORIGEM}/meta.json"))
C = meta["celula"]
DIRS = 5
NOMES = {"gMergulhoA": "gMergulhoEsq", "gMergulhoB": "gMergulhoDir"}
FOLHAS = {
    "linha": ["parado", "correr", "passe", "chute", "dominio", "cabeceio", "carrinho", "queda", "caido", "levantar", "lateral"],
    "goleiro": ["gParado", "correr", "passe", "gMergulhoA", "gMergulhoB", "gAgarra", "gAgarraAlto", "gSaida", "gChutao", "gArremesso", "gPerde", "caido", "levantar"],
}
indice = {"celula": C, "escala": meta["escala"], "direcoes": DIRS, "folhas": {}}
for cam, el in meta["elevacao"].items():
    ancora = round(C / 2 + 0.85 * math.cos(math.radians(el)) * C / meta["escala"], 1)
    for folha, anims in FOLHAS.items():
        celulas = []
        info = {}
        for a in anims:
            m = meta["anims"][a]
            info[NOMES.get(a, a)] = {"inicio": len(celulas), "quadros": m["quadros"], "duracao": round(m["duracao"], 3),
                                     # Deslocamento do quadril no fim, em metros: x = para a esquerda do jogador, y = para trás.
                                     "deslocamento": m["deslocamento"]}
            for d in range(DIRS):
                for i in range(m["quadros"]):
                    celulas.append((a, d, i))
        cols = math.ceil(math.sqrt(len(celulas)))
        linhas = math.ceil(len(celulas) / cols)
        for tipo in ("base", "mascara"):
            im = Image.new("RGBA", (cols * C, linhas * C), (0, 0, 0, 0))
            for k, (a, d, i) in enumerate(celulas):
                q = Image.open(f"{ORIGEM}/{cam}/{a}/{d}_{i}_{tipo}.png")
                im.paste(q, ((k % cols) * C, (k // cols) * C))
            nome = f"{DESTINO}/miniaturas-{cam}-{folha}-{tipo}.webp"
            if tipo == "base":
                im.save(nome, "WEBP", quality=88, method=6)
            else:
                im.save(nome, "WEBP", lossless=True, method=6)
        indice["folhas"][f"{cam}-{folha}"] = {"colunas": cols, "ancora": ancora, "anims": info}
json.dump(indice, open(f"{DESTINO}/miniaturas.json", "w"), separators=(",", ":"))
print("ok")
