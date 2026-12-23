import { describe, expect, it } from "vitest";
import { bolaNaRede, fundoDaRede } from "./gol25d";

describe("a rede do gol", () => {
  it("é mais funda embaixo e tem o mesmo tamanho dos dois lados", () => {
    expect(fundoDaRede(34, 0, null)).toBeGreaterThan(fundoDaRede(34, 2.44, null) + 0.8);
    expect(fundoDaRede(31, 1, null)).toBeCloseTo(fundoDaRede(37, 1, null), 6);
  });

  it("estica onde a bola bate, e só ali", () => {
    const bola = bolaNaRede(1, 107.4, 33, 1)!;
    expect(fundoDaRede(33, 1, bola)).toBeGreaterThan(fundoDaRede(33, 1, null) + 0.4);
    expect(fundoDaRede(33, 1, bola)).toBeGreaterThanOrEqual(bola.dentro);
    expect(fundoDaRede(37, 1, bola) - fundoDaRede(37, 1, null)).toBeLessThan(0.02);
  });

  it("não se mexe com a bola fora do gol", () => {
    expect(bolaNaRede(0, 3, 34, 0)).toBeNull();
    expect(bolaNaRede(0, -2, 40, 0)).toBeNull();
    expect(bolaNaRede(0, -2, 34, 5)).toBeNull();
    expect(bolaNaRede(1, 104, 34, 1)).toBeNull();
    expect(bolaNaRede(0, -1.5, 34, 1)?.dentro).toBeCloseTo(1.5);
  });
});
