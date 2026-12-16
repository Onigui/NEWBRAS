import { describe, expect, it } from "vitest";
import { ANDANDO, PASSADA_DO_ANDAR, passoDoMovimento } from "./movimento25d";

describe("pés acompanhando o chão na 2.5D", () => {
  it("quem se mexe nunca fica na pose parada (sem deslizar)", () => {
    for (let v = ANDANDO + 0.01; v < 10; v += 0.1) expect(passoDoMovimento(v)).not.toBeNull();
    expect(passoDoMovimento(0.1)).toBeNull();
  });

  it("andando, cada passada cobre sempre a mesma distância no chão", () => {
    for (const v of [0.6, 1, 1.5, 2]) {
      const p = passoDoMovimento(v)!;
      expect(p.anim).toBe("andar");
      expect((p.ciclo / 1000) * v).toBeCloseTo(PASSADA_DO_ANDAR, 5);
    }
  });

  it("correndo mais rápido, a perna gira mais rápido", () => {
    expect(passoDoMovimento(7)!.ciclo).toBeLessThan(passoDoMovimento(3.5)!.ciclo);
  });
});
