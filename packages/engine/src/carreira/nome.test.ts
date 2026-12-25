import { describe, expect, it } from "vitest";
import { conferirNome, nomeOfensivo } from "./nome";

describe("nome do técnico", () => {
  it("é obrigatório, com letras e de tamanho normal", () => {
    expect(conferirNome("")).toBe("vazio");
    expect(conferirNome("   ")).toBe("vazio");
    expect(conferirNome("G")).toBe("curto");
    expect(conferirNome("- .")).toBe("curto");
    expect(conferirNome("a".repeat(15) + " " + "b".repeat(16))).toBe("longo");
    expect(conferirNome("Gui 99")).toBe("caracteres");
    expect(conferirNome("Guilherme")).toBeNull();
  });

  it("aceita nomes de verdade, até os que contêm pedaço de palavrão", () => {
    for (const n of [
      "Guilherme",
      "Ronaldo Nazário",
      "Vladimir Putin",
      "Dick Advocaat",
      "Álvaro Pinto",
      "Cuca",
      "Fagner",
      "Kike García",
      "Analice Cumming",
      "José Porras",
      "Assis Cunha",
      "Bruno Cunha",
      "Filippi Roca",
      "Lucas Ucelli",
      "Luís Felipe Scolari",
      "Ana Rola",
      "Esmeralda",
      "Paulo Autuori",
      "D'Alessandro",
      "Jean-Pierre",
      "Lucas Piccoli",
      "Peter Sexton",
      "Marcus Cocker",
      "Nico Cusi",
      "Culio",
      "Matías Vergara",
      "Pajares",
      "Rapaz Bostan",
      "Lee",
      "Aaron Moore",
      "Hugo Sánchez",
      "Müller",
      "João Bundchen",
      "Renato Portaluppi",
      "Conceição",
      "渡辺 健",
    ])
      expect([n, conferirNome(n)]).toEqual([n, null]);
  });

  it("barra palavrão, ofensa e os disfarces comuns", () => {
    for (const n of [
      "Puta",
      "Zé Buceta",
      "C4ralho",
      "k a r a l h o",
      "p.u.t.a",
      "putaaaa",
      "Filho da Puta",
      "Oscar Alho",
      "Vai tomar no cu",
      "Fuck You",
      "f u c k",
      "Sh1t",
      "Adolf Hitler",
      "Nazi",
      "Cabrón",
      "Mierda",
      "Viado",
      "N1gger",
      "MERDA",
      "p u t @",
      "рuta",
    ])
      expect([n, nomeOfensivo(n), conferirNome(n)]).toEqual([n, true, "ofensivo"]);
  });
});
