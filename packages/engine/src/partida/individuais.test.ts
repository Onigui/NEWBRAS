import { describe, expect, it } from "vitest";
import {
  conflitosComFuncao,
  limparIndividuais,
  normalizarIndividuais,
  quantasIndividuais,
} from "./individuais";
import { simularPartida } from "./motor";
import { timeDeTeste } from "./teste-utils";

describe("instruções individuais (17c)", () => {
  it("no máximo 3 por jogador; o normal não conta", () => {
    const limpa = limparIndividuais({
      drible: 1,
      chuteDeFora: 0,
      passe: -1,
      posicao: 1,
      avanco: 1,
      voltar: true,
    });
    expect(quantasIndividuais(limpa)).toBe(3);
    expect(limpa).toEqual({ drible: 1, passe: -1, posicao: 1 });
    expect(normalizarIndividuais({ a: { drible: 0 }, b: { voltar: false }, c: "x" })).toEqual({
      b: { voltar: false },
    });
  });

  it("instrução que briga com a função aparece com o motivo", () => {
    expect(conflitosComFuncao({ posicao: 1 }, "volante").posicao).toBeTruthy();
    expect(conflitosComFuncao({ posicao: -1 }, "ponta").posicao).toBeTruthy();
    expect(conflitosComFuncao({ posicao: 1 }, "ponta")).toEqual({});
  });

  it("drible: mais faz o atacante driblar mais; chute de fora: menos segura o chute", () => {
    const medir = (ind: Record<string, object>) => {
      let dribles = 0;
      for (let i = 0; i < 30; i++) {
        const casa = timeDeTeste("A", 70, { cpu: false });
        const r = simularPartida({
          semente: `ind-${i}`,
          casa: { ...casa, individuais: ind },
          fora: timeDeTeste("B", 70, { cpu: false }),
        });
        dribles += r.estatisticas.casa.dribles;
      }
      return dribles;
    };
    const casa = timeDeTeste("A", 70);
    const ataque = casa.escalacao.titulares.slice(1);
    const todos = (v: object) => Object.fromEntries(ataque.map((id) => [id, v]));
    expect(medir(todos({ drible: 1 }))).toBeGreaterThan(medir({}) * 1.2);
    expect(medir(todos({ drible: -1 }))).toBeLessThan(medir({}) * 0.85);
  });
});
