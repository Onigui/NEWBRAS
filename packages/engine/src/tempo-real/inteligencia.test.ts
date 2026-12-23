import type { Detalhe } from "@newbras/data";
import { describe, expect, it } from "vitest";
import { comInstrucoes, TATICA_PADRAO, type Instrucoes } from "../partida/tatica";
import { timeDeTeste } from "../partida/teste-utils";
import type { Vetor } from "./fisica";
import { PartidaTempoReal, type Jogador } from "./partida";

/**
 * A inteligência sem a bola e os comandos como preferência (pedido do dono, 20/12/2026): quem
 * está marcado se desmarca, quem toca curto sai para receber de volta, o defensor acompanha quem
 * entra na sua zona, e tudo melhora com os atributos. "Trabalhar até a área" não proíbe o chute:
 * com espaço, ele chuta.
 */
type Privado = { q(lado: "casa" | "fora", p: Vetor): Vetor };
const priv = (p: PartidaTempoReal) => p as unknown as Privado;

function partida(semente: string, casa?: Partial<Instrucoes>) {
  return new PartidaTempoReal({
    semente,
    casa: timeDeTeste("E1", 70, {
      cpu: false,
      ...(casa ? { tatica: comInstrucoes(TATICA_PADRAO, casa) } : {}),
    }),
    fora: timeDeTeste("D1", 70, { cpu: false }),
  });
}

const notas = (js: Jogador[], ks: Detalhe[], v: number) => {
  for (const j of js) {
    const d: Record<string, number> = { ...j.d };
    for (const k of ks) d[k] = v;
    j.d = d;
  }
};

/**
 * Com a casa atacando no campo deles: a fração das vezes em que um atacante sem a bola está colado
 * (adversário a menos de 2 m). A distância média engana: o time que se mexe bem chega com mais
 * gente lá na frente, onde os defensores estão.
 */
function coladosNoAtaque(ajustar: (p: PartidaTempoReal) => void, n = 4): number {
  let colados = 0;
  let amostras = 0;
  for (let k = 0; k < n; k++) {
    const p = partida(`folga-${k}`);
    ajustar(p);
    while (!p.terminada) {
      p.avancar(1);
      if (p.posse !== "casa" || p.cobranca) continue;
      for (const j of p.times.casa.jogadores) {
        if (j.goleiro || j.i === p.dono || priv(p).q("casa", j.corpo.pos).x < 60) continue;
        const perto = Math.min(
          ...p.times.fora.jogadores.map((o) =>
            Math.hypot(o.corpo.pos.x - j.corpo.pos.x, o.corpo.pos.y - j.corpo.pos.y),
          ),
        );
        if (perto < 2) colados++;
        amostras++;
      }
    }
  }
  return colados / Math.max(1, amostras);
}

describe("motor em tempo real: inteligência sem a bola", () => {
  it("quem se posiciona bem (posicionamento, agilidade, visão) acha mais espaço", () => {
    const esperto: Detalhe[] = ["posicionamento", "agilidade", "visao"];
    const bom = coladosNoAtaque((p) => notas(p.times.casa.jogadores, esperto, 95));
    const ruim = coladosNoAtaque((p) => notas(p.times.casa.jogadores, esperto, 25));
    expect(bom).toBeLessThan(ruim * 0.8);
  }, 120000);

  it("o defensor bom de marcação chega mais perto do atacante que entra na zona dele", () => {
    const p = partida("zona");
    p.avancar(5);
    const z = p.times.casa.jogadores.find((j) => j.vaga.posicao === "Z")!;
    const a = p.times.fora.jogadores.find((j) => j.vaga.posicao === "A")!;
    const pr = p as unknown as {
      q(lado: "casa" | "fora", v: Vetor): Vetor;
      semBolaInteligente(j: Jogador, alvo: Vetor, fase: "defesa", linha: number): { alvo: Vetor };
    };
    for (const o of p.times.fora.jogadores) o.corpo.pos = pr.q("casa", { x: 90, y: 5 });
    a.corpo.pos = pr.q("casa", { x: 30, y: 34 });
    const lugar = pr.q("casa", { x: 26, y: 30 });
    const distancia = (v: number) => {
      notas([z], ["marcacao"], v);
      const { alvo } = pr.semBolaInteligente(z, lugar, "defesa", 60);
      return Math.hypot(alvo.x - a.corpo.pos.x, alvo.y - a.corpo.pos.y);
    };
    expect(distancia(95)).toBeLessThan(distancia(25) - 0.5);
  });

  it("a zaga boa de marcação joga organizada e pega mais gente impedida", () => {
    // (No jogo todo, com 200 partidas: marcação 95 cede uns 16% menos xG e 24% menos gols do que
    // marcação 25. Em poucas partidas o xG oscila demais para servir de teste.)
    const impedidos = (v: number) => {
      let n = 0;
      for (let k = 0; k < 40; k++) {
        const p = partida(`def-${k}`);
        notas(p.times.casa.jogadores, ["marcacao"], v);
        for (const j of p.times.casa.jogadores) j.v = { ...j.v, marcacao: v };
        while (!p.terminada) p.avancar(10);
        n += p.times.fora.est.impedimentos;
      }
      return n;
    };
    expect(impedidos(95)).toBeGreaterThan(impedidos(25) * 1.3);
  }, 300000);

  it("a tabela: quem lê o jogo toca e sai para receber mais vezes", () => {
    const tabelas = (v: number) => {
      let n = 0;
      for (let k = 0; k < 4; k++) {
        const p = partida(`tabela-${k}`);
        notas(p.times.casa.jogadores, ["visao", "posicionamento"], v);
        notas(p.times.fora.jogadores, ["visao", "posicionamento"], 10);
        while (!p.terminada) p.avancar(10);
        n += p.contagens.tabela ?? 0;
      }
      return n;
    };
    expect(tabelas(95)).toBeGreaterThan(tabelas(25) * 1.3);
  }, 120000);
});

describe("motor em tempo real: comando é preferência", () => {
  it("trabalhar até a área não segura o chute de quem já está dentro dela", () => {
    const naArea = (ultimoTerco: -1 | 0) => {
      let n = 0;
      for (let k = 0; k < 24; k++) {
        const p = partida(`area-${k}`, { ultimoTerco });
        while (!p.terminada) p.avancar(10);
        n += p.contagens["chute-area-casa"] ?? 0;
      }
      return n;
    };
    // Trabalhando a bola, perde algumas no caminho; mas quem chega na área chuta (antes a instrução
    // cortava um quarto dos chutes até lá dentro).
    expect(naArea(-1)).toBeGreaterThan(naArea(0) * 0.8);
  }, 300000);
});
