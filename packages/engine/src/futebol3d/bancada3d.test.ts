import { describe, expect, it } from "vitest";
import { medirJogada, REPERTORIO } from "./repertorio3d";

/**
 * Cada jogada do repertório, poucas vezes, só para pegar o que quebrou de verdade. A conta com amostra maior
 * é `pnpm jogadas`, que também compara a partida inteira com os jogos estudados.
 */
describe("repertório de jogadas", () => {
  for (const r of REPERTORIO)
    it(`${r.nome}: ${r.espera}`, () => {
      const m = medirJogada(r, 80, 10, 0.2);
      expect(m.passou, JSON.stringify(m)).toBe(true);
    }, 120_000);
});
