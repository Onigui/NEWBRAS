import { describe, expect, it } from "vitest";
import { completar } from "./evolucao";
import { gerarJogador } from "../gerador/jogador";
import { Rng } from "../rng";
import {
  bateComOPerfil,
  faixaVista,
  perfilDoOlheiro,
  vistaDoRelatorio,
  type ContextoDoOlheiro,
} from "./olheiros";

const garoto = (i: number, posicao: "G" | "M" = "M") =>
  completar(
    gerarJogador(new Rng(`g${i}`), {
      id: `g${i}`,
      nacionalidade: "BRA",
      grupoNomes: "pt-br",
      posicao,
      nivel: 62,
      hoje: "2027-03-01",
      idade: 16,
    }),
  );

const ctx = (nivel: number, extra: Partial<ContextoDoOlheiro> = {}): ContextoDoOlheiro => ({
  nivel,
  perfil: { idade: 45, especialidade: "atacantes", regiao: "UEFA", jeito: "realista" },
  conheceARegiao: false,
  ...extra,
});

/** Erro médio do centro da faixa contra o potencial de verdade. */
function erroMedio(nivel: number, observacoes: number, c = ctx(nivel)) {
  let soma = 0;
  for (let i = 0; i < 300; i++) {
    const j = garoto(i);
    const [a, b] = faixaVista(
      { id: `r${i}`, jogador: j, potencialReal: j.potencial, observacoes },
      c,
    );
    soma += Math.abs((a + b) / 2 - j.potencial);
  }
  return soma / 300;
}

describe("olheiros vivos (17n)", () => {
  it("o perfil do olheiro é sempre o mesmo para o mesmo olheiro", () => {
    expect(perfilDoOlheiro({ id: "o1" })).toEqual(perfilDoOlheiro({ id: "o1" }));
  });

  it("erra menos quanto melhor o nível e quanto mais jogos viu", () => {
    expect(erroMedio(5, 1)).toBeLessThan(erroMedio(1, 1));
    expect(erroMedio(2, 8)).toBeLessThan(erroMedio(2, 1));
  });

  it("a faixa estreita com o nível, com os jogos e na especialidade", () => {
    const j = garoto(1, "G");
    const largura = (c: ContextoDoOlheiro, obs: number) => {
      const [a, b] = faixaVista(
        { id: "x", jogador: j, potencialReal: j.potencial, observacoes: obs },
        c,
      );
      return b - a;
    };
    expect(largura(ctx(5), 1)).toBeLessThan(largura(ctx(1), 1));
    expect(largura(ctx(2), 9)).toBeLessThan(largura(ctx(2), 1));
    const goleiros = ctx(2, {
      perfil: { idade: 45, especialidade: "goleiros", regiao: "UEFA", jeito: "realista" },
    });
    expect(largura(goleiros, 1)).toBeLessThan(largura(ctx(2), 1));
  });

  it("o otimista vê mais do que o exigente", () => {
    const j = garoto(3);
    const centro = (jeito: "otimista" | "exigente") => {
      const [a, b] = faixaVista(
        { id: "y", jogador: j, potencialReal: j.potencial, observacoes: 9 },
        ctx(5, { perfil: { idade: 45, especialidade: "atacantes", regiao: "UEFA", jeito } }),
      );
      return (a + b) / 2;
    };
    expect(centro("otimista")).toBeGreaterThan(centro("exigente"));
  });

  it("o relatório cresce em camadas com os jogos vistos", () => {
    const j = garoto(4);
    const r = { id: "z", jogador: j, potencialReal: j.potencial };
    const um = vistaDoRelatorio({ ...r, observacoes: 1 }, ctx(3), "2027-03-01");
    expect(um.camada).toBe(1);
    expect(um.notas).toHaveLength(0);
    const tres = vistaDoRelatorio({ ...r, observacoes: 3 }, ctx(3), "2027-03-01");
    expect(tres.camada).toBe(2);
    expect(tres.notas).toHaveLength(6);
    expect(tres.fortes).toHaveLength(2);
    const seis = vistaDoRelatorio({ ...r, observacoes: 6 }, ctx(3), "2027-03-01");
    expect(seis.camada).toBe(3);
    expect(seis.confianca).toBe("alta");
  });

  it("a missão por perfil filtra posição, idade e potencial", () => {
    expect(bateComOPerfil({ posicao: "G" }, "M", 16, [70, 76])).toBe(false);
    expect(bateComOPerfil({ idadeMaxima: 16 }, "M", 17, [70, 76])).toBe(false);
    expect(bateComOPerfil({ potencialMinimo: 80 }, "M", 16, [70, 76])).toBe(false);
    expect(bateComOPerfil({ posicao: "M", potencialMinimo: 70 }, "M", 16, [70, 76])).toBe(true);
    expect(bateComOPerfil(undefined, "A", 17, [50, 60])).toBe(true);
  });
});
