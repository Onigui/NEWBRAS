import { describe, expect, it } from "vitest";
import type { Carreira, Mundo } from "@newbras/engine";
import { sorteiosDa } from "./useComemoracoes";

const comp = {
  id: "copa",
  nome: "Copa",
  nomeCurto: "Copa",
  fases: [
    { id: "g", nome: "Grupos", tipo: "grupos", grupos: 2, divisaoGrupos: "potes" },
    { id: "m", nome: "Mata-mata", tipo: "mata-mata", chaveamento: "sorteio" },
    { id: "f", nome: "Final", tipo: "mata-mata", chaveamento: "chave-fixa" },
  ],
};
const mundo = { competicao: () => comp } as unknown as Mundo;
const carreira = (fases: unknown[]) =>
  ({
    clube: "nosso",
    competicoes: { competicoes: { copa: { id: "copa", temporada: "2027", fases } } },
  }) as unknown as Carreira;

describe("sorteios com o time do técnico (17k)", () => {
  it("grupos sorteados e cada rodada de mata-mata sorteada entram; chave fixa e sem o time, não", () => {
    const grupos = {
      grupos: [
        ["nosso", "a"],
        ["b", "c"],
      ],
    };
    const mata = {
      chaves: [
        [
          { a: "nosso", b: "b" },
          { a: "a", b: "c" },
        ],
        [
          { a: "x", b: "y" },
          { a: "z", b: "w" },
        ],
      ],
    };
    const fixa = { chaves: [[{ a: "nosso", b: "a" }]] };
    const s = sorteiosDa(carreira([grupos, mata, fixa]), mundo);
    expect(s.get("copa:2027:0")?.grupos).toEqual(grupos.grupos);
    expect(s.get("copa:2027:1:0")?.chaves).toEqual([
      ["nosso", "b"],
      ["a", "c"],
    ]);
    // Rodada sem o time do técnico e chave fixa: sem cena (mas a chave fica conhecida).
    expect(s.get("copa:2027:1:1")).toBeNull();
    expect(s.get("copa:2027:2:0")).toBeNull();
  });
});
