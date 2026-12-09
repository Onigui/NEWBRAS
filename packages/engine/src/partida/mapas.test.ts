import { describe, expect, it } from "vitest";
import { simularPartida } from "./motor";
import { timeDeTeste } from "./teste-utils";
import { MAPA_COLUNAS, MAPA_LINHAS } from "./tipos";

const opcoes = (gravarMapas: boolean) => ({
  semente: "mapas-16c",
  casa: timeDeTeste("A", 72),
  fora: timeDeTeste("B", 70),
  ...(gravarMapas ? { gravarMapas: true } : {}),
});

describe("mapas da partida (16c)", () => {
  it("gravar os mapas não muda o jogo", () => {
    const sem = simularPartida(opcoes(false));
    const com = simularPartida(opcoes(true));
    expect(com.placar).toEqual(sem.placar);
    expect(com.eventos).toEqual(sem.eventos);
    expect(sem.mapas).toBeUndefined();
  });

  it("calor de cada jogador soma os segundos em campo; passes com os dois lados", () => {
    const r = simularPartida(opcoes(true));
    const mapas = r.mapas!;
    const goleiro = r.vagas.casa[0]!;
    const calor = mapas.calor[goleiro]!;
    expect(calor).toHaveLength(MAPA_COLUNAS * MAPA_LINHAS);
    const total = calor.reduce((s, n) => s + n, 0);
    expect(total).toBeGreaterThan(r.duracao * 0.9);
    // O goleiro passa quase todo o jogo no terço de defesa (atacando para a direita).
    const defesa = calor.filter((_, i) => i % MAPA_COLUNAS < 4).reduce((s, n) => s + n, 0);
    expect(defesa / total).toBeGreaterThan(0.9);
    const passes = mapas.passes;
    expect(passes.some((p) => p.time === "casa")).toBe(true);
    expect(passes.some((p) => p.time === "fora")).toBe(true);
    const certos = passes.filter((p) => p.time === "casa" && p.certo).length;
    expect(certos).toBeLessThanOrEqual(r.estatisticas.casa.passesCertos);
  });
});
