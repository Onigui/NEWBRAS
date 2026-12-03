import { describe, expect, it } from "vitest";
import { escreverPosicoes, lerPosicoes } from "./EditorCompeticoes";

describe("posições no editor de competições", () => {
  it("lê faixas e listas, sem repetir", () => {
    expect(lerPosicoes("17-20")).toEqual([17, 18, 19, 20]);
    expect(lerPosicoes("1, 2, 5")).toEqual([1, 2, 5]);
    expect(lerPosicoes("3-1; 2 x")).toEqual([1, 2, 3]);
    expect(lerPosicoes("")).toEqual([]);
  });
  it("escreve faixas curtas", () => {
    expect(escreverPosicoes([17, 18, 19, 20])).toBe("17-20");
    expect(escreverPosicoes([1, 2, 5])).toBe("1, 2, 5");
    expect(escreverPosicoes([5, 1, 2, 3])).toBe("1-3, 5");
  });
});
