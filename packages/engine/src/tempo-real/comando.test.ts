import { describe, expect, it } from "vitest";
import { COMPORTAMENTO } from "../partida/funcoes";
import type { InstrucoesIndividuais } from "../partida/individuais";
import { timeDeTeste } from "../partida/teste-utils";
import type { TimePartida } from "../partida/tipos";
import { comportamentoComIndividuais } from "./individuais";
import { PartidaTR, simularPartidaTR } from "./oficial";
import { nivelDaEspecialidade, PartidaTempoReal } from "./partida";

/** O time com a mesma instrução individual para todos os jogadores de linha. */
function comInstrucao(t: TimePartida, ind: InstrucoesIndividuais): TimePartida {
  const individuais: Record<string, InstrucoesIndividuais> = {};
  for (const j of t.jogadores) if (j.posicao !== "G") individuais[j.id] = ind;
  return { ...t, individuais };
}

const jogar = (casa: TimePartida, semente: string) => {
  const p = new PartidaTempoReal({ semente, casa, fora: timeDeTeste("B", 70) });
  while (!p.terminada) p.avancar(10);
  return p;
};

describe("motor em tempo real: instruções individuais, marcação individual, especialidades e CPU", () => {
  it("as instruções individuais mudam o comportamento da função", () => {
    const base = COMPORTAMENTO.ponta;
    const aberto = comportamentoComIndividuais(base, { posicao: 1 });
    const fechado = comportamentoComIndividuais(base, { posicao: -1 });
    expect(aberto.largura).toBeGreaterThan(fechado.largura);
    expect(fechado.corta[0]).toBeGreaterThan(aberto.corta[0]);
    expect(comportamentoComIndividuais(base, { avanco: 1 }).avanco).toBe(base.avanco + 5);
    expect(comportamentoComIndividuais(base, { drible: 1 }).drible).toBeGreaterThan(base.drible);
    expect(comportamentoComIndividuais(base, { bote: -1 }).bote).toBeLessThan(base.bote);
  });

  it("drible: mais tenta mais, menos tenta menos", () => {
    let mais = 0;
    let menos = 0;
    for (let i = 0; i < 4; i++) {
      mais += jogar(comInstrucao(timeDeTeste("A", 70), { drible: 1 }), `drible-${i}`).times.casa.est
        .driblesTentados;
      menos += jogar(comInstrucao(timeDeTeste("A", 70), { drible: -1 }), `drible-${i}`).times.casa
        .est.driblesTentados;
    }
    expect(mais).toBeGreaterThan(menos * 1.3);
  });

  it("chute de fora: mais arrisca de longe, menos quase não chuta de fora", () => {
    const deFora = (ind: InstrucoesIndividuais) => {
      let n = 0;
      for (let i = 0; i < 4; i++) {
        const p = jogar(comInstrucao(timeDeTeste("A", 70), ind), `fora-${i}`);
        n += p.eventos.filter(
          (e) =>
            e.lado === "casa" &&
            ["gol", "chute-fora", "chute-trave", "defesa", "bloqueio"].includes(e.tipo) &&
            e.x !== undefined &&
            Math.hypot((e.periodo === 1 ? 105 : 0) - e.x, 34 - (e.y ?? 34)) > 18,
        ).length;
      }
      return n;
    };
    expect(deFora({ chuteDeFora: 1 })).toBeGreaterThan(deFora({ chuteDeFora: -1 }));
  });

  it("a instrução pode mudar durante o jogo (limpa e com o limite de 3)", () => {
    const p = new PartidaTR({
      semente: "ind",
      casa: timeDeTeste("A", 70),
      fora: timeDeTeste("B", 70),
    });
    const id = p.emCampo("casa")[9]!;
    p.mudarIndividuais("casa", id, {
      drible: 1,
      chuteDeFora: 1,
      passe: 1,
      bote: 1,
      voltar: false,
    });
    expect(Object.keys(p.individuais("casa")[id] ?? {})).toHaveLength(3);
  });

  it("marcação individual: o marcador fica colado no alvo quando o time defende", () => {
    // Duas partidas, para o sorteio de uma só não decidir o teste.
    const distanciaMedia = (marcar: boolean) =>
      (umaPartida(marcar, "marcacao") + umaPartida(marcar, "marcacao-2")) / 2;
    const umaPartida = (marcar: boolean, semente: string) => {
      const casa = timeDeTeste("A", 70);
      const fora = timeDeTeste("B", 70);
      const alvo = fora.escalacao.titulares[10]!;
      const marcador = casa.escalacao.titulares[6]!;
      const p = new PartidaTempoReal({
        semente,
        casa: marcar ? { ...casa, marcacaoIndividual: { alvo, marcador } } : casa,
        fora,
      });
      let soma = 0;
      let n = 0;
      while (p.t < 200) {
        p.avancar(0.5);
        if (p.posse !== "fora" || p.cobranca) continue;
        const a = p.todos.find((j) => j.id === alvo)!;
        const m = p.todos.find((j) => j.id === marcador)!;
        soma += Math.hypot(a.corpo.pos.x - m.corpo.pos.x, a.corpo.pos.y - m.corpo.pos.y);
        n++;
      }
      return soma / Math.max(1, n);
    };
    expect(distanciaMedia(true)).toBeLessThan(distanciaMedia(false) * 0.7);
  });

  it("especialidade: o nível cai com a especialidade do adversário que anula", () => {
    expect(nivelDaEspecialidade({ matador: 3 }, "matador")).toBe(3);
    expect(nivelDaEspecialidade({ matador: 3 }, "matador", { bloqueio: 2 })).toBe(1);
    expect(nivelDaEspecialidade({ matador: 1 }, "matador", { paredao: 3 })).toBe(0);
    expect(nivelDaEspecialidade({}, "matador")).toBe(0);
  });

  it("as especialidades aparecem nos lances que elas decidem", () => {
    let comEspecialidade = 0;
    for (let i = 0; i < 4; i++) {
      const r = simularPartidaTR({
        semente: `esp-${i}`,
        casa: timeDeTeste("A", 80),
        fora: timeDeTeste("B", 80),
      });
      comEspecialidade += r.eventos.filter((e) => e.especialidade).length;
    }
    expect(comEspecialidade).toBeGreaterThan(0);
  });

  it("o técnico da CPU com perfil monta a tática do jogo e mexe quando está perdendo no fim", () => {
    let mexeu = 0;
    for (let i = 0; i < 10 && mexeu === 0; i++) {
      const r = simularPartidaTR({
        semente: `cpu-${i}`,
        casa: {
          ...timeDeTeste("A", 62),
          cpu: true,
          tecnico: { estilo: "posse", flexibilidade: 0.8 },
        },
        fora: { ...timeDeTeste("B", 75), cpu: true },
      });
      mexeu += r.eventos.filter((e) => e.tipo === "mudanca-tatica" && e.time === "casa").length;
    }
    expect(mexeu).toBeGreaterThan(0);
  });
});
