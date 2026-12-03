import { describe, expect, it } from "vitest";
import type { Mundo } from "./carreira";
import type { MundoCompeticoes } from "../competicoes/mundo";
import { atualizarRankingFifa, posicoes, rankingFifaInicial } from "./rankingFifa";

const mundo = {
  pais: (codigo: string) => ({ codigo, nivel: 1 }),
  competicao: (id: string) =>
    id === "copa"
      ? { id, categoria: "selecoes", tipo: "selecoes", escopo: { tipo: "mundial" } }
      : undefined,
  momento: { rankingFifa: { data: "2026-10-07", pontos: { ESP: 2011.57, ARG: 1972.8 } } },
} as unknown as Mundo;

const estado = (jogos: object[], amistosos: object[] = []) =>
  ({
    competicoes: {
      copa: {
        id: "copa",
        datas: ["2026-07-10"],
        fases: [{ chaves: [[{}, {}]] }],
        jogos,
      },
    },
    amistosos,
    historico: [],
  }) as unknown as MundoCompeticoes;

describe("ranking da Fifa (17e)", () => {
  it("começa com os pontos oficiais e estima quem falta", () => {
    const r = rankingFifaInicial(mundo, ["ESP", "ARG", "BRA"]);
    expect(r.pontos.ESP).toBe(2011.57);
    expect(r.pontos.BRA).toBe(1200);
    expect(posicoes(r.pontos)).toEqual({ ESP: 1, ARG: 2, BRA: 3 });
  });

  it("amistoso pesa 10 e segue a fórmula da Fifa", () => {
    const r = rankingFifaInicial(mundo, ["ESP", "ARG"]);
    const depois = atualizarRankingFifa(
      r,
      mundo,
      estado([], [{ data: "2026-07-10", casa: "ESP", fora: "ARG", placar: [1, 1] }]),
      "2026-07-10",
    );
    // Esperado da Espanha: 1 / (10^(-38,77/600) + 1) = 0,537; empate tira 0,37.
    expect(depois.pontos.ESP).toBeCloseTo(2011.2, 1);
    expect(depois.pontos.ARG).toBeCloseTo(1973.17, 1);
  });

  it("no mata-mata da Copa quem perde não perde pontos (e a Copa pesa 60 das quartas em diante)", () => {
    const r = rankingFifaInicial(mundo, ["ESP", "ARG"]);
    const depois = atualizarRankingFifa(
      r,
      mundo,
      estado([{ fase: 0, rodada: 0, chave: 0, casa: "ESP", fora: "ARG", placar: [0, 1] }]),
      "2026-07-10",
    );
    expect(depois.pontos.ESP).toBe(2011.57);
    expect(depois.pontos.ARG).toBeCloseTo(1972.8 + 60 * (1 - 0.463), 0);
  });

  it("no último dia do mês guarda as posições para a seta", () => {
    const r = { pontos: { ESP: 1, ARG: 2 } };
    expect(atualizarRankingFifa(r, mundo, estado([]), "2026-07-31").posicoesDoMes).toEqual({
      ARG: 1,
      ESP: 2,
    });
    expect(atualizarRankingFifa(r, mundo, estado([]), "2026-07-30")).toBe(r);
  });
});
