import { describe, expect, it } from "vitest";
import { textoDoEvento } from "./narracao";
import type { Evento } from "./tipos";

const ctx = {
  nomes: new Map([
    ["a", "Artur"],
    ["b", "Beto"],
  ]),
  times: { casa: "Casa", fora: "Fora" },
};
const gol = (o: Partial<Evento>): Evento =>
  ({
    tipo: "gol",
    periodo: 1,
    segundo: 600,
    minuto: 10,
    time: "casa",
    jogador: "a",
    ...o,
  }) as Evento;

describe("narração com variações pelo contexto (17o)", () => {
  it("o mesmo lance tem sempre o mesmo texto; lances parecidos variam", () => {
    const e = gol({ placar: [1, 0] });
    expect(textoDoEvento(e, ctx)).toBe(textoDoEvento(e, ctx));
    const textos = new Set(
      Array.from({ length: 40 }, (_, i) =>
        textoDoEvento(gol({ segundo: i * 37, placar: [1, 0] }), ctx),
      ),
    );
    expect(textos.size).toBeGreaterThanOrEqual(4);
    const fora = new Set(
      Array.from({ length: 40 }, (_, i) =>
        textoDoEvento({ ...gol({ segundo: i * 41 }), tipo: "chute-fora", x: 95, y: 34 }, ctx),
      ),
    );
    expect(fora.size).toBeGreaterThanOrEqual(4);
  });

  it("virada, empate no fim e golaço de fora têm texto próprio", () => {
    const sofreu = {
      ...gol({ time: "fora", jogador: "b", placar: [0, 1] }),
      segundo: 100,
    } as Evento;
    const empate = gol({ segundo: 900, placar: [1, 1] });
    const virada = gol({ segundo: 1500, periodo: 2, minuto: 60, placar: [2, 1] });
    const eventos = [sofreu, empate, virada];
    expect(textoDoEvento(virada, { ...ctx, eventos })).toMatch(/vir/i);
    const noFim = gol({ periodo: 2, minuto: 90, acrescimo: 2, placar: [1, 1] });
    expect(textoDoEvento(noFim, ctx)).toMatch(/fim|apagar|ainda dava|empat/i);
    const golaco = gol({ x: 75, y: 30, placar: [1, 0] });
    expect(textoDoEvento(golaco, ctx)).toMatch(/longe|fora da área|golaço/i);
  });
});
