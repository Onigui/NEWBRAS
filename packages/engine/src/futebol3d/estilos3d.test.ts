import { describe, expect, it } from "vitest";
import { ESTILOS_PRONTOS, instrucoesDoEstilo } from "../partida/tatica";
import { blocoDoTime } from "./bloco3d";
import { LIMITE_NAS_COSTAS, medirEstilo } from "./estilos3d";
import { armarZaga } from "./zaga3d";

/** A conta grande, com todas as formações, é `pnpm estilos` (docs/ESTILOS.md). */
describe("estilos prontos", () => {
  it("nenhum sobe a zaga além do meio do campo para defender", () => {
    for (const e of ESTILOS_PRONTOS)
      for (let x = 5; x <= 100; x += 5) {
        const b = blocoDoTime(instrucoesDoEstilo(e), { fase: "defesa", bola: { x, y: 34 }, linhaDoAdversario: 60, gas: 1 }); // prettier-ignore
        expect(b.fundo, `${e}, bola em ${x}`).toBeLessThanOrEqual(51);
      }
  });

  it("com a bola livre à frente, a linha guarda distância dela; apertada, cola", () => {
    const linha = [-15, -5, 5, 15].map((y, i) => ({ i, p: { x: -4, y }, base: { x: -2, y } }));
    const altura = (livre: number) =>
      armarZaga({ linha, rivais: [], bola: { x: 2, y: 0 }, livre, sai: -1, antes: null, dt: 0 })
        .altura;
    expect(altura(1)).toBeLessThan(-5);
    expect(altura(0)).toBeGreaterThan(-4);
  });

  it("os mais ousados correm risco sem se desmontar", () => {
    for (const e of ["pressao-alta", "ataque-total"] as const) {
      const m = medirEstilo(e, "4-4-2", 99, 4);
      expect(m.nasCostas, JSON.stringify(m)).toBeLessThan(LIMITE_NAS_COSTAS[e] + 3);
    }
  }, 300_000);
});
