import { describe, expect, it } from "vitest";
import { simularPartida } from "./motor";
import { timeDeTeste } from "./teste-utils";
import {
  alternarEspecial,
  comInstrucoes,
  estiloDasInstrucoes,
  ESTILOS_PRONTOS,
  instrucoesDoEstilo,
  normalizarTatica,
  perfilDaTatica,
  TATICA_PADRAO,
  taticaDoEstilo,
  type Tatica,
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

describe("instruções especiais (17c)", () => {
  it("no máximo 2 com a bola e 2 sem a bola; ligar de novo desliga", () => {
    let t = alternarEspecial(TATICA_PADRAO, "pivo");
    t = alternarEspecial(t, "inversao");
    t = alternarEspecial(t, "cruzar-cedo");
    expect(t.especiais.comBola).toEqual(["pivo", "inversao"]);
    t = alternarEspecial(t, "pivo");
    expect(t.especiais.comBola).toEqual(["inversao"]);
    t = alternarEspecial(t, "impedimento");
    expect(t.especiais.semBola).toEqual(["impedimento"]);
    // Mudar de estilo não apaga as especiais nem a forma sem a bola.
    const outro = taticaDoEstilo("retranca", { ...t, formacaoSemBola: "4-5-1" });
    expect(outro.especiais.semBola).toEqual(["impedimento"]);
    expect(outro.formacaoSemBola).toBe("4-5-1");
    // Lixo ou excesso no salvamento é limpo.
    const lida = normalizarTatica({
      instrucoes: {},
      especiais: { comBola: ["pivo", "x", "inversao", "toque-curto"], semBola: [] },
    });
    expect(lida.especiais.comBola).toEqual(["pivo", "inversao"]);
  });

  it("a linha de impedimento pega mais gente e a falta tática dá mais cartões", () => {
    const medir = (tatica: Tatica) => {
      let impedimentos = 0;
      let amarelos = 0;
      for (let i = 0; i < 40; i++) {
        const r = simularPartida({
          semente: `esp-${i}`,
          casa: timeDeTeste("A", 70, { tatica, cpu: false }),
          fora: timeDeTeste("B", 70, { cpu: false }),
        });
        impedimentos += r.estatisticas.fora.impedimentos;
        amarelos += r.estatisticas.casa.amarelos;
      }
      return { impedimentos, amarelos };
    };
    const base = medir(TATICA_PADRAO);
    expect(medir(alternarEspecial(TATICA_PADRAO, "impedimento")).impedimentos).toBeGreaterThan(
      base.impedimentos * 1.5,
    );
    expect(medir(alternarEspecial(TATICA_PADRAO, "falta-tatica")).amarelos).toBeGreaterThan(
      base.amarelos * 1.3,
    );
  });
});
