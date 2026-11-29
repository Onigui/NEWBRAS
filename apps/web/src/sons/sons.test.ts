import { describe, expect, it } from "vitest";
import { sons } from "./sons";

describe("sons", () => {
  it("sem Web Audio (Node, navegador antigo), tudo vira silêncio sem erro", () => {
    expect(() => {
      sons.apito();
      sons.apitoDuplo();
      sons.apitoFinal();
      sons.cartao(true);
      sons.gol();
      sons.golSofrido();
      sons.quase();
      sons.apitoFalta();
      sons.ambiente(true);
      sons.ambiente(false);
      sons.titulo();
      sons.acesso();
      sons.rebaixamento();
      sons.jogoGrande();
    }).not.toThrow();
  });
});
