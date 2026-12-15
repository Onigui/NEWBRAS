/**
 * Especialidades na partida: todas fazem efeito em algum lance, o efeito vai no sentido certo e a
 * especialidade de defesa anula a de ataque.
 */
import { describe, expect, it } from "vitest";
import {
  ESPECIALIDADES,
  especialidadesDaPosicao,
  type Especialidade,
  type Especialidades,
} from "@newbras/data";
import { Partida, simularPartida } from "./motor";
import { timeDeTeste } from "./teste-utils";
import type { ResultadoPartida, TimePartida } from "./tipos";

/** O time com as especialidades pedidas (no nível dado) em quem pode tê-las. */
function com(
  time: TimePartida,
  lista: readonly Especialidade[],
  nivel: 1 | 2 | 3 = 3,
): TimePartida {
  return {
    ...time,
    jogadores: time.jogadores.map((j) => {
      const possiveis = new Set(especialidadesDaPosicao(j.posicao));
      const especialidades: Especialidades = {};
      for (const e of lista) if (possiveis.has(e)) especialidades[e] = nivel;
      return { ...j, especialidades };
    }),
  };
}

function lote(
  casaEsp: readonly Especialidade[],
  foraEsp: readonly Especialidade[],
  n: number,
): ResultadoPartida[] {
  const out: ResultadoPartida[] = [];
  for (let i = 0; i < n; i++) {
    const casa = com(timeDeTeste(`A${i % 3}`, 72), casaEsp);
    const fora = com(timeDeTeste(`B${i % 4}`, 72), foraEsp);
    out.push(new Partida({ semente: `esp-${i}`, casa, fora }).simular());
  }
  return out;
}

const soma = (rs: ResultadoPartida[], f: (r: ResultadoPartida) => number) =>
  rs.reduce((s, r) => s + f(r), 0);

describe("especialidades na partida", () => {
  it("todas as especialidades fazem efeito em algum lance", { timeout: 60_000 }, () => {
    const vistas = new Set<Especialidade>();
    // Algumas só aparecem em lances raros (o pênalti, por exemplo): 24 jogos.
    for (let i = 0; i < 24; i++) {
      const p = new Partida({
        semente: `todas-${i}`,
        casa: com(timeDeTeste(`L${i}`, 70), ESPECIALIDADES),
        fora: com(timeDeTeste(`M${i}`, 70), ESPECIALIDADES),
      });
      const registro = p.registrarEspecialidades();
      p.simular();
      for (const e of registro) vistas.add(e);
    }
    expect(ESPECIALIDADES.filter((e) => !vistas.has(e))).toEqual([]);
  });

  const casos: [Especialidade, string, (r: ResultadoPartida) => number, "sobe" | "desce"][] = [
    ["matador", "gols", (r) => r.placar[0], "sobe"],
    // A especialidade aumenta a chance de cortar o passe errado do adversário: mede-se a taxa
    // (interceptações por passe errado dele), que não depende de quantos passes ele erra no jogo.
    [
      "interceptacao",
      "interceptações por passe errado do adversário",
      (r) =>
        (1000 * r.estatisticas.casa.interceptacoes) /
        Math.max(1, r.estatisticas.fora.passes - r.estatisticas.fora.passesCertos),
      "sobe",
    ],
    ["drible", "dribles certos", (r) => r.estatisticas.casa.driblesCertos, "sobe"],
    ["desarmador", "desarmes", (r) => r.estatisticas.casa.desarmes, "sobe"],
    ["paredao", "gols sofridos", (r) => r.placar[1], "desce"],
    [
      "incansavel",
      "fôlego no fim",
      (r) =>
        r.jogadores
          .filter((j) => j.time === "casa" && j.minutos >= 90)
          .reduce((s, j) => s + j.condicaoFinal, 0),
      "sobe",
    ],
  ];
  for (const [e, nome, medida, sentido] of casos)
    it(`${e} mexe em ${nome}`, { timeout: 120_000 }, () => {
      // O goleiro decide poucos lances por jogo, e a interceptação mexe só no passe errado: os dois
      // precisam de mais jogos para o efeito aparecer acima do acaso.
      const n = e === "paredao" || e === "interceptacao" ? 200 : 80;
      const sem = soma(lote([], [], n), medida);
      const comEsp = soma(lote([e], [], n), medida);
      if (sentido === "sobe") expect(comEsp).toBeGreaterThan(sem);
      else expect(comEsp).toBeLessThan(sem);
    });

  it("a defesa anula: Marcação implacável tira o efeito do Drible", { timeout: 60_000 }, () => {
    const n = 40;
    const medida = (r: ResultadoPartida) => r.estatisticas.casa.driblesCertos;
    const taxa = (rs: ResultadoPartida[]) =>
      soma(rs, medida) /
      Math.max(
        1,
        soma(rs, (r) => r.estatisticas.casa.dribles),
      );
    const sem = taxa(lote([], [], n));
    const soDrible = taxa(lote(["drible"], [], n));
    const anulado = taxa(lote(["drible"], ["marcacaoImplacavel"], n));
    expect(soDrible).toBeGreaterThan(sem);
    expect(anulado).toBeLessThan(soDrible);
  });

  it("o efeito é pequeno: o time não vira outro com especialidades", { timeout: 120_000 }, () => {
    // 40 jogos davam razões de 1,2 a 1,9 só pelo acaso; com 120, o efeito real (cinco
    // especialidades de finalização no nível máximo em todo atacante) fica perto de 1,35.
    const n = 120;
    const golsSem = soma(lote([], [], n), (r) => r.placar[0]);
    const golsCom = soma(
      lote(["matador", "chuteColocado", "bomba", "finalizacaoDePrimeira", "cabeceador"], [], n),
      (r) => r.placar[0],
    );
    expect(golsCom / golsSem).toBeLessThan(1.5);
  });
});

describe("especialidade que decide o lance (17d)", () => {
  it("o evento diz qual especialidade pesou, de quem chutou ou de quem defendeu", () => {
    let marcados = 0;
    for (let i = 0; i < 25; i++) {
      const r = simularPartida({
        semente: `esp-lance-${i}`,
        casa: timeDeTeste("A", 82),
        fora: timeDeTeste("B", 82),
      });
      for (const e of r.eventos) {
        if (!e.especialidade) continue;
        marcados++;
        expect(["gol", "defesa", "bloqueio", "chute-trave", "penalti-perdido"]).toContain(e.tipo);
        expect([e.jogador, e.outro]).toContain(e.especialidade.jogador);
        expect(e.especialidade.nivel).toBeGreaterThan(0);
      }
    }
    expect(marcados).toBeGreaterThan(10);
  });
});
