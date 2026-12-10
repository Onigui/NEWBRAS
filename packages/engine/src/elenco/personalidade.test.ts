import { describe, expect, it } from "vitest";
import {
  destaquesDaPersonalidade,
  fatorDeQuererSair,
  fatorDoProfissionalismo,
  personalidadeDe,
} from "./personalidade";

const jogador = (id: string, forca = 70, potencial = 75, estrela = false) => ({
  id,
  forca,
  potencial,
  estrela,
});

describe("personalidade dos jogadores (17n)", () => {
  it("é a mesma para o mesmo jogador e fica entre 1 e 20", () => {
    const a = personalidadeDe(jogador("x1"));
    expect(personalidadeDe(jogador("x1"))).toEqual(a);
    for (let i = 0; i < 300; i++) {
      const p = personalidadeDe(jogador(`j${i}`));
      for (const v of Object.values(p)) {
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(20);
      }
    }
  });

  it("tem média perto de 10 e a estrela é mais ambiciosa", () => {
    const n = 2000;
    let comum = 0;
    let estrela = 0;
    for (let i = 0; i < n; i++) {
      comum += personalidadeDe(jogador(`c${i}`)).ambicao;
      estrela += personalidadeDe(jogador(`c${i}`, 88, 92, true)).ambicao;
    }
    expect(comum / n).toBeGreaterThan(9.5);
    expect(comum / n).toBeLessThan(11.5);
    expect(estrela / n).toBeGreaterThan(comum / n + 2);
  });

  it("o profissionalismo muda o treino de 75% a 125% e a ambição pesa no pedido de saída", () => {
    const base = { ambicao: 10, lealdade: 10, profissionalismo: 1, temperamento: 10 };
    expect(fatorDoProfissionalismo(base)).toBeCloseTo(0.75);
    expect(fatorDoProfissionalismo({ ...base, profissionalismo: 20 })).toBeCloseTo(1.25);
    expect(fatorDeQuererSair({ ...base, ambicao: 18, lealdade: 4 })).toBeGreaterThan(1.4);
    expect(fatorDeQuererSair({ ...base, ambicao: 4, lealdade: 18 })).toBeLessThan(0.6);
  });

  it("destaca só os traços fortes, do mais forte para o mais fraco", () => {
    expect(
      destaquesDaPersonalidade({
        ambicao: 17,
        lealdade: 10,
        profissionalismo: 20,
        temperamento: 3,
      }),
    ).toEqual(["profissional", "tranquilo", "ambicioso"]);
    expect(
      destaquesDaPersonalidade({
        ambicao: 10,
        lealdade: 10,
        profissionalismo: 10,
        temperamento: 10,
      }),
    ).toEqual([]);
  });
});
