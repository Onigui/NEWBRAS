import { describe, expect, it } from "vitest";
import { ARBITROS, DURACAO_DA_CENA, quadroDaCena, TUNEL } from "./cenas25d";

// Onze de cada lado, espalhados pelo campo (o visitante sem um, expulso).
const base = Array.from({ length: 44 }, (_, k) => (k % 2 ? 10 + (k % 7) * 7 : 8 + (k % 13) * 7));
base[42] = NaN;
base[43] = NaN;

describe("cenas da 2.5D", () => {
  it("na entrada, os times saem do túnel e se perfilam de frente para a câmera", () => {
    const comeco = quadroDaCena("entrada", 0, base, 11);
    for (const a of comeco.atores) expect(Math.abs(a.y - TUNEL[1])).toBeLessThan(0.01);
    const perfilados = quadroDaCena("entrada", 11000, base, 11);
    // 21 jogadores (um expulso fica de fora) e o trio de arbitragem.
    expect(perfilados.atores).toHaveLength(24);
    const ys = new Set(perfilados.atores.filter((a) => a.i < ARBITROS).map((a) => a.y));
    expect(ys.size).toBe(1);
    expect(perfilados.atores.every((a) => a.anim !== "andar")).toBe(true);
    const fim = quadroDaCena("entrada", DURACAO_DA_CENA.entrada, base, 11);
    expect(fim.acabou).toBe(true);
    expect(fim.escuro).toBe(1);
  });

  it("no intervalo, todos vão para o túnel e o campo esvazia", () => {
    expect(quadroDaCena("intervalo", 500, base, 11).atores.length).toBeGreaterThan(20);
    expect(quadroDaCena("intervalo", 60000, base, 11).atores).toHaveLength(0);
  });

  it("na volta, cada um chega à posição do reinício", () => {
    const q = quadroDaCena("volta", 60000, base, 11);
    for (const a of q.atores) {
      expect(a.x).toBeCloseTo(base[a.i * 2]!, 5);
      expect(a.y).toBeCloseTo(base[a.i * 2 + 1]!, 5);
    }
  });

  it("no fim, quem ganhou comemora e quem perdeu lamenta; no empate, todos aplaudem", () => {
    const q = quadroDaCena("fim", 1000, base, 11, "casa");
    expect(q.atores.find((a) => a.i === 3)?.anim).toBe("comemorar");
    expect(q.atores.find((a) => a.i === 14)?.anim).toBe("lamentar");
    const empate = quadroDaCena("fim", 1000, base, 11, null);
    expect(empate.atores.filter((a) => a.i < ARBITROS).every((a) => a.anim === "aplaudir")).toBe(
      true,
    );
  });
});
