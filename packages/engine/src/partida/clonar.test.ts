import { describe, expect, it } from "vitest";
import { Partida } from "./motor";
import { timeDeTeste } from "./teste-utils";

describe("prever a partida", () => {
  it("a cópia vê os mesmos lances que a original vai ter", () => {
    const p = new Partida({
      semente: "prever",
      casa: timeDeTeste("A", 72),
      fora: timeDeTeste("B", 70),
    });
    p.avancar(600);
    const futuro = p.prever();
    const previstos = futuro.avancar(900);
    const reais = p.avancar(900);
    expect(previstos.length).toBeGreaterThan(0);
    expect(previstos).toEqual(reais);
  });

  it("a cópia não mexe na original", () => {
    const p = new Partida({
      semente: "isolada",
      casa: timeDeTeste("A", 72),
      fora: timeDeTeste("B", 70),
    });
    p.avancar(300);
    const antes = p.eventos.length;
    const placar = [...p.placar];
    p.prever().simular();
    expect(p.eventos.length).toBe(antes);
    expect([...p.placar]).toEqual(placar);
    expect(p.terminada).toBe(false);
  });
});
