import { describe, expect, it } from "vitest";
import {
  lerAdversario,
  perfilDoTecnicoDoClube,
  relatorioDoAdversario,
  taticaDaCpu,
  TEXTO_DA_FRAQUEZA,
} from "./leitura";
import { Partida } from "./motor";
import { temEspecial } from "./tatica";
import { timeDeTeste } from "./teste-utils";

const zagaLenta = timeDeTeste("Z", 70, {
  ajusteAtributos: (p) => (p === "Z" || p === "L" ? { velocidade: 40 } : {}),
});
const ataqueRapido = timeDeTeste("R", 70, {
  ajusteAtributos: (p) => (p === "A" ? { velocidade: 92 } : {}),
});

describe("técnico da CPU que lê o adversário (17c)", () => {
  it("cada clube tem um perfil fixo, com flexibilidade entre 0 e 1", () => {
    const a = perfilDoTecnicoDoClube("bra-flamengo");
    expect(perfilDoTecnicoDoClube("bra-flamengo")).toEqual(a);
    const estilos = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const p = perfilDoTecnicoDoClube(`clube-${i}`);
      expect(p.flexibilidade).toBeGreaterThanOrEqual(0);
      expect(p.flexibilidade).toBeLessThanOrEqual(1);
      estilos.add(p.estilo);
    }
    expect(estilos.size).toBeGreaterThanOrEqual(6);
  });

  it("acha a zaga lenta e o ataque rápido do outro lado", () => {
    const leitura = lerAdversario(ataqueRapido, zagaLenta);
    expect(leitura.fraquezas).toContain("zaga-lenta");
    expect(lerAdversario(zagaLenta, ataqueRapido).ameacas).toContain("ataque-rapido");
  });

  it("o técnico flexível responde; o que não muda fica no estilo dele", () => {
    const leitura = lerAdversario(ataqueRapido, zagaLenta);
    const flexivel = taticaDaCpu({ estilo: "equilibrado", flexibilidade: 1 }, leitura);
    expect(temEspecial(flexivel, "bola-nas-costas")).toBe(true);
    const teimoso = taticaDaCpu({ estilo: "posse", flexibilidade: 0 }, leitura);
    expect(teimoso.estilo).toBe("posse");
    const contraRapido = taticaDaCpu(
      { estilo: "equilibrado", flexibilidade: 1 },
      lerAdversario(zagaLenta, ataqueRapido),
    );
    expect(contraRapido.instrucoes.linha).toBe(-1);
  });

  it("na partida, a CPU com perfil monta a tática lendo o adversário", () => {
    const p = new Partida({
      semente: "leitura",
      casa: { ...zagaLenta, cpu: false },
      fora: { ...ataqueRapido, cpu: true, tecnico: { estilo: "equilibrado", flexibilidade: 1 } },
    });
    expect(temEspecial(p.tatica("fora"), "bola-nas-costas")).toBe(true);
    expect(p.simular().placar).toHaveLength(2);
  });

  it("o relatório do adversário mostra os pontos fracos dele e o estilo provável", () => {
    const r = relatorioDoAdversario(ataqueRapido, {
      ...zagaLenta,
      tecnico: { estilo: "retranca", flexibilidade: 0 },
    });
    expect(r.estiloProvavel).toBe("retranca");
    expect(r.pontosFracos).toContain(TEXTO_DA_FRAQUEZA["zaga-lenta"]);
  });
});
