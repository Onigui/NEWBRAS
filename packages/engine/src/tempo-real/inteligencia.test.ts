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

  it("o defensor bom de marcação acompanha e o adversário cria menos", () => {
    const xgDeles = (v: number) => {
      let xg = 0;
      for (let k = 0; k < 6; k++) {
        const p = partida(`def-${k}`);
        notas(p.times.fora.jogadores, ["marcacao"], v);
        while (!p.terminada) p.avancar(10);
        xg += p.times.casa.est.xg;
      }
      return xg;
    };
    expect(xgDeles(95)).toBeLessThan(xgDeles(25) * 0.85);
  }, 120000);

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
      for (let k = 0; k < 8; k++) {
        const p = partida(`area-${k}`, { ultimoTerco });
        while (!p.terminada) p.avancar(10);
        n += p.contagens["chute-area-casa"] ?? 0;
      }
      return n;
    };
    // Trabalhando a bola, perde algumas no caminho; mas quem chega na área chuta (antes a instrução
    // cortava um quarto dos chutes até lá dentro).
    expect(naArea(-1)).toBeGreaterThan(naArea(0) * 0.8);
  }, 120000);
});
