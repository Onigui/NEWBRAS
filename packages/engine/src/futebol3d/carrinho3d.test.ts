import { describe, expect, it } from "vitest";
import { Bancada } from "./bancada3d";

/** Um atacante deles leva a bola no pique, com o nosso zagueiro correndo ao lado, um passo atrás. */
function fuga(k: number, x: number, cobertura: boolean) {
  const b = new Bancada(`carrinho-${k}`, 90);
  b.armar({ x: x + 20, y: 0 });
  const gk = b.g.goleiroDe(0)!;
  const z = b.quem(0, "Z");
  const a = b.quem(1, "A");
  for (const o of b.g.doTime(0))
    if (o !== gk && o !== z)
      b.por(o, { x: cobertura ? x - 9 - (o.i % 3) * 3 : x + 22, y: (o.i % 9) * 6 - 24 });
  for (const o of b.g.doTime(1))
    if (!o.goleiro && o !== a) b.por(o, { x: x + 24, y: (o.i % 9) * 6 - 24 });
  b.por(a, { x, y: 4 }, { x: -52, y: 2 }, 7.5);
  b.por(z, { x: x + 1.4, y: 6.3 }, { x: -52, y: 4 }, 7.5);
  b.noPe(a);
  return !!b.rodar(2.5, (n) => (n.some((e) => e.tipo === "carrinho") ? true : undefined)).r;
}
const quantas = (x: number, cobertura: boolean) =>
  Array.from({ length: 30 }, (_, k) => fuga(k, x, cobertura)).filter(Boolean).length;

describe("o carrinho é uma escolha", () => {
  it("o último homem se joga para não deixar o atacante ir embora", () => {
    expect(quantas(-20, false)).toBeGreaterThan(5);
  }, 60_000);
  it("no meio do campo, com o time arrumado atrás, quase ninguém vai ao chão", () => {
    expect(quantas(14, true)).toBeLessThan(5);
  }, 60_000);
});
