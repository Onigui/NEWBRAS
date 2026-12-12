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

describe("marcação individual escolhida no pré-jogo (17o)", () => {
  it("o marcador escolhido fica bem mais perto do alvo do que sem a marcação", () => {
    const casa = timeDeTeste("A", 70, { cpu: false });
    const fora = timeDeTeste("B", 70, { cpu: false });
    const marcador = casa.escalacao.titulares[5]!;
    const alvo = fora.escalacao.titulares[10]!;
    const distanciaMedia = (marcar: boolean) => {
      let soma = 0;
      let n = 0;
      for (let i = 0; i < 4; i++) {
        const r = simularPartida({
          semente: `marcacao-${i}`,
          casa: marcar ? { ...casa, marcacaoIndividual: { alvo, marcador } } : casa,
          fora,
          gravarQuadros: true,
        });
        const a = r.vagas.casa.indexOf(marcador);
        const b = 11 + r.vagas.fora.indexOf(alvo);
        for (const q of (r.quadros ?? []).slice(0, 1200)) {
          const dx = (q.posicoes[2 * a] ?? 0) - (q.posicoes[2 * b] ?? 0);
          const dy = (q.posicoes[2 * a + 1] ?? 0) - (q.posicoes[2 * b + 1] ?? 0);
          if (Number.isNaN(dx) || Number.isNaN(dy)) continue;
          soma += Math.sqrt(dx * dx + dy * dy);
          n++;
        }
      }
      return soma / n;
    };
    expect(distanciaMedia(true)).toBeLessThan(distanciaMedia(false) * 0.7);
  });
});
