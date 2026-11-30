"""
Atualiza packages/banco/src/reais/alturas.ts com a altura dos jogadores reais, tirada do Wikidata
(domínio público, CC0). Uso, na raiz do repositório:

    python3 packages/banco/scripts/alturas-wikidata.py

Busca cada nome do elenco pelo título do artigo da Wikipédia (inglês, português e espanhol, com e
sem "(footballer)"), 50 por pedido, e só aceita o jogador quando o ano de nascimento bate com a
idade do elenco e não há homônimo. Guarda o progresso em .cache-alturas.json e pode ser
interrompido e retomado. A API do Wikidata limita pedidos por endereço: se aparecer erro 429,
espere ou rode de outra rede.
"""
import collections, glob, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REAIS = os.path.join(RAIZ, "src", "reais")
CACHE = os.path.join(RAIZ, ".cache-alturas.json")
UA = "NewBras/1.0 (https://github.com/Onigui/newbras; jogo de futebol)"
ANO_DOS_ELENCOS = 2026  # ano de DATA_FONTE_ELENCOS


def get(params):
    url = "https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({**params, "format": "json", "maxlag": 5})
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for t in range(6):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                d = json.load(r)
            if d.get("error", {}).get("code") == "maxlag":
                time.sleep(5)
                continue
            return d
        except urllib.error.HTTPError as e:
            espera = int(e.headers.get("Retry-After", "0") or 0) or 10 * (t + 1)
            print("erro", e.code, "esperando", espera, file=sys.stderr)
            time.sleep(espera)
        except Exception as e:
            print("erro", e, file=sys.stderr)
            time.sleep(3 * (t + 1))
    return {}


def ler_elencos():
    jogadores = []  # (slug do clube, nome, idade)
    for arq in sorted(glob.glob(os.path.join(REAIS, "elencos-*.ts"))):
        slug = None
        for linha in open(arq, encoding="utf-8"):
            linha = linha.strip()
            if linha.startswith("## "):
                slug = linha[3:].strip()
                continue
            if not slug or "|" not in linha or linha.startswith("#"):
                continue
            p = linha.split("|")
            if len(p) < 4:
                continue
            idade = int(p[3]) if p[3].strip().isdigit() else None
            jogadores.append((slug, p[0].strip(), idade))
    return jogadores


def extrair(x):
    c = x.get("claims", {})
    val = lambda p: [s["mainsnak"].get("datavalue", {}).get("value") for s in c.get(p, []) if s.get("rank") != "deprecated"]
    return {
        "id": x.get("id"),
        "altura": val("P2048"),
        "nasc": [v.get("time") for v in val("P569") if isinstance(v, dict)],
        "fut": "Q937857" in [v.get("id") for v in val("P106") if isinstance(v, dict)],
    }


def buscar(nomes, res):
    passadas = [("enwiki", ""), ("enwiki", " (footballer)"), ("ptwiki", ""), ("eswiki", ""),
                ("ptwiki", " (futebolista)"), ("eswiki", " (futbolista)")]
    for i_passada, (site, sufixo) in enumerate(passadas):
        chave = site + sufixo
        faltam = [n for n in nomes if chave not in res.get(n, {})
                  and not (i_passada and any(v for v in res.get(n, {}).values()))]
        print(chave, "faltam", len(faltam), file=sys.stderr)
        for i in range(0, len(faltam), 50):
            lote = faltam[i:i + 50]
            titulos = {n + sufixo: n for n in lote}
            d = get({"action": "wbgetentities", "sites": site, "titles": "|".join(titulos),
                     "props": "claims|sitelinks", "sitefilter": site})
            if "entities" not in d:
                continue
            for n in lote:
                res.setdefault(n, {})[chave] = None
            for x in d["entities"].values():
                n = titulos.get(x.get("sitelinks", {}).get(site, {}).get("title"))
                if n and "missing" not in x:
                    res[n][chave] = extrair(x)
            if (i // 50) % 20 == 0:
                json.dump(res, open(CACHE, "w"), ensure_ascii=False)
            time.sleep(0.3)
        json.dump(res, open(CACHE, "w"), ensure_ascii=False)


def cm(alturas):
    for a in alturas:
        if not isinstance(a, dict):
            continue
        v, u = float(a.get("amount", "0")), a.get("unit", "")
        if u.endswith("Q11573"):
            v *= 100
        elif not u.endswith("Q174728"):
            continue
        if 150 <= v <= 210:
            return round(v)
    return None


def casar(jogadores, res):
    por_clube = collections.OrderedDict()
    vistos = set()
    for slug, nome, idade in jogadores:
        cands = {}
        for chave, e in (res.get(nome) or {}).items():
            if not e or (not e["fut"] and "(f" not in chave):
                continue
            anos = [int(n[1:5]) for n in e["nasc"] if n and n[1:5].isdigit()]
            if idade is not None and not any(ANO_DOS_ELENCOS - idade - 1 <= a <= ANO_DOS_ELENCOS - idade for a in anos):
                continue
            cands[e["id"]] = e
        if len(cands) != 1 or (slug, nome) in vistos:
            continue
        h = cm(next(iter(cands.values()))["altura"])
        if h:
            vistos.add((slug, nome))
            por_clube.setdefault(slug, []).append(f"{nome}|{h}")
    return por_clube


def escrever(por_clube):
    destino = os.path.join(REAIS, "alturas.ts")
    atual = open(destino, encoding="utf-8").read()
    corpo = "\n".join(f"## {s}\n" + "\n".join(v) for s, v in por_clube.items())
    novo = re.sub(r"export const ALTURAS_TEXTO = `[^`]*`;", "export const ALTURAS_TEXTO = `" + corpo + "\n`;", atual)
    open(destino, "w", encoding="utf-8").write(novo)
    print(sum(len(v) for v in por_clube.values()), "alturas em", len(por_clube), "clubes", file=sys.stderr)


if __name__ == "__main__":
    jogadores = ler_elencos()
    res = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    buscar(sorted({j[1] for j in jogadores}), res)
    escrever(casar(jogadores, res))
