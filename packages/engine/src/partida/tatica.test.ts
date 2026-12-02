import { describe, expect, it } from "vitest";
import {
  comInstrucoes,
  estiloDasInstrucoes,
  ESTILOS_PRONTOS,
  instrucoesDoEstilo,
  normalizarTatica,
  perfilDaTatica,
  TATICA_PADRAO,
  taticaDoEstilo,
} from "./tatica";

describe("tática em camadas (17c)", () => {
  it("cada estilo pronto tem instruções próprias e se reconhece", () => {
    const vistos = new Set<string>();
    for (const e of ESTILOS_PRONTOS) {
      expect(estiloDasInstrucoes(instrucoesDoEstilo(e))).toBe(e);
      vistos.add(JSON.stringify(instrucoesDoEstilo(e)));
    }
    expect(vistos.size).toBe(ESTILOS_PRONTOS.length);
  });

  it("mexer numa instrução vira personalizado; voltar ao pronto volta o nome", () => {
    const mexida = comInstrucoes(taticaDoEstilo("posse"), { linha: 1 });
    expect(mexida.estilo).toBe("personalizado");
    expect(comInstrucoes(mexida, { linha: 0 }).estilo).toBe("posse");
  });

  it("a tática de antes da 17c vira a nova sem perder o que foi escolhido", () => {
    expect(normalizarTatica(undefined)).toEqual(TATICA_PADRAO);
    expect(
      normalizarTatica({ estilo: "ataque", marcacao: "leve", concentracao: "equilibrada" }).estilo,
    ).toBe("ataque-total");
    expect(
      normalizarTatica({ estilo: "cadenciado", marcacao: "leve", concentracao: "equilibrada" })
        .estilo,
    ).toBe("segurar");
    const antiga = normalizarTatica({
      estilo: "equilibrado",
      marcacao: "muito-pesada",
      concentracao: "laterais",
    });
    expect(antiga.estilo).toBe("personalizado");
    expect(antiga.instrucoes.pressao).toBe("muito-pesada");
    expect(antiga.instrucoes.atacarPor).toBe("laterais");
    // A nova passa direto e ganha o que faltar.
    const nova = normalizarTatica({ estilo: "x", instrucoes: { bloco: 1 } });
    expect(nova.instrucoes.bloco).toBe(1);
    expect(nova.instrucoes.ritmo).toBe(0);
  });

  it("o perfil cobra o preço de cada escolha", () => {
    const eq = perfilDaTatica(TATICA_PADRAO);
    const pressao = perfilDaTatica(taticaDoEstilo("pressao-alta"));
    const retranca = perfilDaTatica(taticaDoEstilo("retranca"));
    expect(pressao.desgaste).toBeGreaterThan(eq.desgaste);
    expect(pressao.avancoDefendendo).toBeGreaterThan(eq.avancoDefendendo);
    expect(pressao.viradaDaLinha).toBeGreaterThan(0);
    expect(retranca.avancoDefendendo).toBeLessThan(eq.avancoDefendendo);
    expect(retranca.ferrolho).toBeGreaterThan(eq.ferrolho);
    const duro = perfilDaTatica(comInstrucoes(TATICA_PADRAO, { bote: 1 }));
    expect(duro.boteFalta).toBeGreaterThan(eq.boteFalta);
  });
});
