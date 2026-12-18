import { describe, expect, it } from "vitest";
import { timeDeTeste } from "../partida/teste-utils";
import type { Humor, TimePartida } from "../partida/tipos";
import { PartidaTempoReal } from "./partida";

/** O time com um dos atacantes trocado por um craque (todos os atributos na nota dada). */
function comCraque(t: TimePartida, nota: number): { time: TimePartida; craque: string } {
  const craque = t.escalacao.titulares.find(
    (id) => t.jogadores.find((j) => j.id === id)?.posicao === "A",
  )!;
  return {
    craque,
    time: {
      ...t,
      jogadores: t.jogadores.map((j) =>
        j.id !== craque
          ? j
          : {
              ...j,
              forca: nota,
              atributos: Object.fromEntries(Object.keys(j.atributos).map((k) => [k, nota])),
            },
      ),
    },
  };
}

const comHumor = (t: TimePartida, humor: Humor): TimePartida => ({
  ...t,
  jogadores: t.jogadores.map((j) => ({ ...j, humor })),
});

const jogar = (p: PartidaTempoReal) => {
  while (!p.terminada) p.avancar(10);
  return p;
};

describe("motor em tempo real: a qualidade de cada jogador decide (sem nivelar por médias)", () => {
  it("o time melhor acerta mais passes que o pior", () => {
    let certosForte = 0;
    let passesForte = 0;
    let certosFraco = 0;
    let passesFraco = 0;
    for (let i = 0; i < 8; i++) {
      const p = jogar(
        new PartidaTempoReal({
          semente: `passes-${i}`,
          casa: timeDeTeste("A", 80),
          fora: timeDeTeste("B", 60),
        }),
      );
      certosForte += p.times.casa.est.passesCertos;
      passesForte += p.times.casa.est.passes;
      certosFraco += p.times.fora.est.passesCertos;
      passesFraco += p.times.fora.est.passes;
    }
    expect(certosForte / passesForte).toBeGreaterThan(certosFraco / passesFraco + 0.03);
  });

  it("um craque desequilibra: o time dele vence mais e ele faz boa parte dos gols", () => {
    let vitorias = 0;
    let derrotas = 0;
    let golsDoTime = 0;
    let golsDele = 0;
    for (let i = 0; i < 12; i++) {
      const { time, craque } = comCraque(timeDeTeste("A", 70), 93);
      const p = jogar(
        new PartidaTempoReal({ semente: `craque-${i}`, casa: time, fora: timeDeTeste("B", 70) }),
      );
      if (p.placar[0] > p.placar[1]) vitorias++;
      if (p.placar[0] < p.placar[1]) derrotas++;
      golsDoTime += p.placar[0];
      golsDele += p.eventos.filter((e) => e.tipo === "gol" && e.jogador === craque).length;
    }
    expect(vitorias).toBeGreaterThan(derrotas);
    expect(golsDele / golsDoTime).toBeGreaterThan(0.25);
  });

  it("o dia do jogador conta: no dia ótimo as notas sobem, no péssimo caem", () => {
    const otimo = new PartidaTempoReal({
      semente: "dia",
      casa: comHumor(timeDeTeste("A", 70), "otimo"),
      fora: timeDeTeste("B", 70),
      neutro: true,
    });
    const pessimo = new PartidaTempoReal({
      semente: "dia",
      casa: comHumor(timeDeTeste("A", 70), "pessimo"),
      fora: timeDeTeste("B", 70),
      neutro: true,
    });
    for (let k = 0; k < 11; k++) {
      const a = otimo.todos[k]!;
      const b = pessimo.todos[k]!;
      expect(a.humor).toBe("otimo");
      expect(b.humor).toBe("pessimo");
      const soma = (d: object) =>
        Object.values(d).reduce((t: number, n) => t + (typeof n === "number" ? n : 0), 0);
      expect(soma(a.d)).toBeGreaterThan(soma(b.d));
    }
  });

  it("a confiança sobe com o que dá certo, fica entre -1 e 1 e volta devagar para zero", () => {
    const p = new PartidaTempoReal({
      semente: "confianca",
      casa: timeDeTeste("A", 75),
      fora: timeDeTeste("B", 65),
    });
    let maior = 0;
    while (!p.terminada) {
      p.avancar(5);
      for (const j of p.todos) {
        expect(j.confianca).toBeGreaterThanOrEqual(-1);
        expect(j.confianca).toBeLessThanOrEqual(1);
        maior = Math.max(maior, j.confianca);
      }
    }
    expect(maior).toBeGreaterThan(0.2);
  });
});
