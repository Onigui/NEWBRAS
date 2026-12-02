import { describe, expect, it } from "vitest";
import { FORMACOES } from "./formacoes";
import { Partida, simularPartida } from "./motor";
import { gatilhoBate, normalizarPlanos, type Planos } from "./planos";
import { previaDaTatica } from "./previa";
import { taticaDoEstilo, TATICA_PADRAO } from "./tatica";
import { timeDeTeste } from "./teste-utils";

const planos = (aoDisparar: Planos["aoDisparar"]): Planos => ({
  B: { tatica: taticaDoEstilo("ataque-total"), formacao: "4-3-3" },
  C: { tatica: taticaDoEstilo("retranca"), formacao: "5-4-1" },
  gatilhos: [{ plano: "B", placar: "empatando", aPartirDe: 10 }],
  aoDisparar,
});

describe("planos de jogo (17c)", () => {
  it("troca de plano muda a tática e a formação; o A volta ao início", () => {
    const humano = { ...timeDeTeste("H", 70), cpu: false, planos: planos("perguntar") };
    const p = new Partida({ semente: "planos", casa: humano, fora: timeDeTeste("B", 70) });
    const inicio = p.vagas("casa");
    expect(p.usarPlano("casa", "C")).toBe(true);
    expect(p.tatica("casa").estilo).toBe("retranca");
    expect(p.vagas("casa")).toBe(FORMACOES["5-4-1"]);
    expect(p.planoAtivo("casa")).toBe("C");
    expect(p.usarPlano("casa", "A")).toBe(true);
    expect(p.vagas("casa")).toBe(inicio);
    expect(p.tatica("casa").estilo).toBe("equilibrado");
  });

  it("gatilho pergunta ao técnico na tela e troca sozinho quando pedido ou sem ninguém olhando", () => {
    const pergunta = new Partida({
      semente: "gatilho",
      casa: { ...timeDeTeste("H", 70), cpu: false, planos: planos("perguntar") },
      fora: timeDeTeste("B", 70),
    });
    pergunta.avancar(60 * 12);
    if (pergunta.placar[0] === pergunta.placar[1]) {
      expect(pergunta.planoSugerido("casa")).toBe("B");
      expect(pergunta.planoAtivo("casa")).toBe("A");
      pergunta.recusarPlano("casa");
      expect(pergunta.planoSugerido("casa")).toBeNull();
    }
    const troca = new Partida({
      semente: "gatilho",
      casa: { ...timeDeTeste("H", 70), cpu: false, planos: planos("trocar") },
      fora: timeDeTeste("B", 70),
    });
    troca.avancar(60 * 12);
    if (troca.placar[0] === troca.placar[1]) expect(troca.planoAtivo("casa")).toBe("B");
    // Simulação inteira: ninguém responde, então troca.
    const r = simularPartida({
      semente: "gatilho",
      casa: { ...timeDeTeste("H", 70), cpu: false, planos: planos("perguntar") },
      fora: timeDeTeste("B", 70),
    });
    expect(
      r.eventos.some((e) => e.tipo === "mudanca-tatica" && e.detalhe === "passa para o plano B"),
    ).toBe(true);
  });

  it("gatilhos e leitura dos planos", () => {
    expect(gatilhoBate({ plano: "B", placar: "perdendo", aPartirDe: 70 }, -1, 75, false)).toBe(
      true,
    );
    expect(gatilhoBate({ plano: "B", placar: "perdendo", aPartirDe: 70 }, -1, 60, false)).toBe(
      false,
    );
    expect(
      gatilhoBate({ plano: "C", placar: "empatando", aPartirDe: 1, umAMenos: true }, 0, 30, false),
    ).toBe(false);
    const lidos = normalizarPlanos({
      gatilhos: [{ plano: "X" }, { plano: "B", placar: "ganhando", aPartirDe: 500 }],
    });
    expect(lidos.gatilhos).toEqual([{ plano: "B", placar: "ganhando", aPartirDe: 120 }]);
    expect(lidos.B).toBeNull();
    expect(lidos.aoDisparar).toBe("perguntar");
  });

  it("a prévia mostra o bloco alto mais à frente que o baixo e a forma sem a bola", () => {
    const vagas = FORMACOES["4-3-3"];
    const alto = previaDaTatica(vagas, taticaDoEstilo("pressao-alta"), "sem");
    const baixo = previaDaTatica(vagas, taticaDoEstilo("retranca"), "sem");
    expect(alto.linha).toBeGreaterThan(baixo.linha);
    expect(alto.pressao).toBeGreaterThan(baixo.pressao);
    const comForma = previaDaTatica(vagas, { ...TATICA_PADRAO, formacaoSemBola: "4-5-1" }, "sem");
    const meias = comForma.pontos.filter((p) => p.posicao === "M").length;
    expect(meias).toBe(5);
  });
});
