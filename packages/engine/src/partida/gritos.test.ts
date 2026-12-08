import { describe, expect, it } from "vitest";
import { Partida } from "./motor";
import { timeDeTeste } from "./teste-utils";

describe("gritos da beira do campo (17j)", () => {
  it("um grito a cada 10 minutos; o efeito depende do placar e passa depois de 10 minutos", () => {
    const p = new Partida({
      semente: "gritos",
      casa: { ...timeDeTeste("H", 70), cpu: false },
      fora: timeDeTeste("B", 70),
    });
    p.avancar(60);
    // Empatando, exigir mais funciona.
    expect(p.gritar("casa", "exigir")).toBe("bem");
    expect(p.gritoAtivo("casa")).toBe("exigir");
    // Logo depois, não dá para gritar de novo.
    expect(p.podeGritar("casa")).toBe(false);
    expect(p.gritar("casa", "elogiar")).toBeNull();
    p.avancar(600);
    expect(p.gritoAtivo("casa")).toBeNull();
    expect(p.podeGritar("casa")).toBe(true);
    expect(p.gritar("casa", "acalmar")).toBe("bem");
  });

  it("acalmar tira faltas; o jogo segue determinístico", () => {
    const faltas = (gritar: boolean) => {
      let total = 0;
      for (let i = 0; i < 6; i++) {
        const p = new Partida({
          semente: `faltas-${i}`,
          casa: { ...timeDeTeste("H", 70), cpu: false },
          fora: timeDeTeste("B", 70),
        });
        for (let m = 0; m < 9; m++) {
          if (gritar) p.gritar("casa", "acalmar");
          p.avancar(600);
        }
        total += p.simular().estatisticas.casa.faltas;
      }
      return total;
    };
    expect(faltas(true)).toBeLessThan(faltas(false));
  });
});
