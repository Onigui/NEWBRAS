import { describe, expect, it } from "vitest";
import { simularPartida } from "./motor";
import { timeDeTeste } from "./teste-utils";

describe("saída do goleiro (pedido do dono, 14/12)", () => {
  it("o goleiro sai nos pés poucas vezes por jogo e ganha boa parte com as mãos", () => {
    let ganhas = 0;
    const jogos = 40;
    for (let i = 0; i < jogos; i++) {
      const r = simularPartida({
        semente: `goleiro-${i}`,
        casa: timeDeTeste("a", 72),
        fora: timeDeTeste("b", 70),
      });
      for (const j of r.jogadores) if (j.papel?.posicao === "GOL") ganhas += j.desarmes;
    }
    // Antes, ele dividia como zagueiro (com o desarme, baixo) e quase nunca ganhava.
    const porJogo = ganhas / jogos;
    expect(porJogo).toBeGreaterThan(0.8);
    expect(porJogo).toBeLessThan(5);
  });
});
