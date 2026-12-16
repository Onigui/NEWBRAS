import { describe, expect, it } from "vitest";
import { agendar, CONTATO, momentoDoContato } from "./sincronia25d";

describe("sincronia dos gestos com a bola (2.5D)", () => {
  it("o toque cai exatamente quando a bola sai ou chega, com tempo de sobra ou não", () => {
    for (const anim of Object.keys(CONTATO))
      for (const antecedencia of [-300, 0, 120, 400, 900, 2000]) {
        const agora = 10_000;
        const contatoEm = agora + antecedencia;
        const { inicio, duracao } = agendar(anim, 900, agora, contatoEm);
        expect(momentoDoContato(anim, inicio, duracao)).toBeCloseTo(contatoEm, 6);
        expect(duracao).toBeGreaterThanOrEqual(900 * 0.55 - 1e-9);
      }
  });

  it("o goleiro, que não pode esperar parado, sai já e se ajusta para chegar junto da bola", () => {
    const agora = 0;
    const r = agendar("gMergulhoEsq", 1300, agora, 1000, false);
    expect(r.inicio).toBeCloseTo(agora, 6);
    expect(momentoDoContato("gMergulhoEsq", r.inicio, r.duracao)).toBeCloseTo(1000, 6);
  });

  it("ação sem toque começa agora, na duração normal", () => {
    expect(agendar("comemorar", 3000, 50, 999)).toEqual({ inicio: 50, duracao: 3000 });
  });
});
