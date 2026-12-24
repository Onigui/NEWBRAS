"""Converte os movimentos do Gameplay Football (domínio público) para o formato do jogo.

Uso: python3 ferramentas/3d/animacoes.py <pasta data/media/animations> <saida.json>

A origem é o repositório google-research/football (third_party/gfootball_engine/data/media/animations),
licença Unlicense (veja docs/CREDITOS.md). Cada arquivo .anim tem quadros-chave a 100 por segundo, por
junta, e o instante e o ponto em que o corpo toca a bola. O boneco olha para -Y, com Z para cima.
"""
import glob
import json
import os
import re
import sys

JUNTAS = ["body", "middle", "neck", "left_shoulder", "left_elbow", "right_shoulder", "right_elbow",
          "left_thigh", "left_knee", "left_ankle", "right_thigh", "right_knee", "right_ankle"]
IGNORA = ("templates/sprintD000",)  # igual a movement/sprint/000_idlelevel1


def arred(v, casas):
    r = round(float(v), casas)
    return 0 if r == 0 else r


def vetor(texto):
    return [arred(v, 3) for v in texto.replace(" ", "").split(",")]


def ler(caminho, nome):
    texto = open(caminho, encoding="utf8").read()
    clipe = {"n": nome, "j": [None] * len(JUNTAS)}
    for linha in texto.split("\n"):
        partes = linha.split(",")
        if partes[0] == "player":
            v = partes[1:]
            clipe["r"] = [[int(v[i]), *(arred(x, 3) for x in v[i + 1:i + 4])] for i in range(0, len(v) - 3, 4)]
        elif partes[0] in JUNTAS:
            v = partes[1:]
            # Quatérnio x, y, z, w, em milésimos de dez.
            clipe["j"][JUNTAS.index(partes[0])] = [
                [int(v[i]), *(round(float(x) * 10000) for x in v[i + 1:i + 5])] for i in range(0, len(v) - 4, 5)]
        elif partes[0] == "extension" and partes[1] == "football":
            clipe["b"] = [int(partes[2]), *(arred(x, 3) for x in partes[3:6])]
    etiquetas = dict(re.findall(r"<(\w+)>\s*([^<]*?)\s*</", texto))
    if "balldirection" in etiquetas:
        clipe["d"] = vetor(etiquetas["balldirection"])
    if "incomingballdirection" in etiquetas:
        clipe["c"] = vetor(etiquetas["incomingballdirection"])
    if "bumpdirection" in etiquetas:
        clipe["t"] = vetor(etiquetas["bumpdirection"])
    if etiquetas.get("outgoing_special_state"):
        clipe["f"] = etiquetas["outgoing_special_state"]
    if etiquetas.get("incoming_special_state"):
        clipe["i"] = etiquetas["incoming_special_state"]
    if etiquetas.get("lastditch") == "true":
        clipe["l"] = 1
    if "holdball" in nome and nome.startswith(("deflect", "movement_special")):
        clipe["s"] = 1
    assert "r" in clipe and all(clipe["j"]), nome
    return clipe


def main(origem, destino):
    clipes = []
    for caminho in sorted(glob.glob(os.path.join(origem, "**/*.anim"), recursive=True)):
        nome = os.path.relpath(caminho, origem)[:-5].replace(os.sep, "/")
        if nome not in IGNORA:
            clipes.append(ler(caminho, nome))
    with open(destino, "w", encoding="utf8") as f:
        f.write('{"juntas":' + json.dumps(JUNTAS) + ',"clipes":[\n')
        f.write(",\n".join(json.dumps(c, separators=(",", ":")) for c in clipes))
        f.write("\n]}\n")
    print(len(clipes), "movimentos", os.path.getsize(destino) // 1024, "KB")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
