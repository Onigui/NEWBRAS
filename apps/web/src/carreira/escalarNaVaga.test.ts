import { describe, expect, it } from "vitest";
import { escalarNaVaga } from "./Plantel";
import type { EscalacaoEditavel } from "../components/EditorEscalacao";

const base = (): EscalacaoEditavel => ({
  formacao: "4-4-2",
  vagas: [],
  titulares: ["g", "a", "b"],
  reservas: ["r1", "r2"],
  papeis: [null, null, null],
});

describe("escalar arrastando a carta (16c)", () => {
  it("do banco: entra no lugar do titular, que vai para o lugar dele no banco", () => {
    const e = escalarNaVaga(base(), "r2", 1);
    expect(e.titulares).toEqual(["g", "r2", "b"]);
    expect(e.reservas).toEqual(["r1", "a"]);
  });
  it("de fora: entra e o titular fica fora", () => {
    const e = escalarNaVaga(base(), "x", 2);
    expect(e.titulares).toEqual(["g", "a", "x"]);
    expect(e.reservas).toEqual(["r1", "r2"]);
  });
  it("titular com titular: trocam de vaga", () => {
    const e = escalarNaVaga(base(), "a", 2);
    expect(e.titulares).toEqual(["g", "b", "a"]);
  });
});
