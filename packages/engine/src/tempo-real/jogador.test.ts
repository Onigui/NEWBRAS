import { describe, expect, it } from "vitest";
import { comInstrucoes, TATICA_PADRAO, type Instrucoes } from "../partida/tatica";
import { timeDeTeste } from "../partida/teste-utils";
import type { Vetor } from "./fisica";
import { COMPRIMENTO, LARGURA } from "./forma";
import { PartidaTempoReal, type Jogador } from "./partida";

/**
 * O que faltava do jogador no motor em tempo real (17p, etapa 5, parte 7): voleio, reposição do
 * goleiro, notas de cobrança, frieza, os campos da função (passe, condução, alvo na área,
 * desgaste), jogar machucado, e o bote e a pressão completos. Cada teste muda só a coisa testada.
 */
const MEIO_Y = LARGURA / 2;
const MEIA_BOCA = 3.66;

type Privado = {
  q(lado: "casa" | "fora", p: Vetor): Vetor;
  t: number;
  bola: { x: number; y: number; vx: number; vy: number };
  recebeuEm: number;
  alturaNaRecepcao: number;
  chutar(j: Jogador, distGol: number, tipo?: "jogo" | "falta" | "cabeca"): void;
  baterPenalti(j: Jogador): void;
  cruzar(j: Jogador, naArea: Jogador[]): void;
  passe: { para: number } | null;
  chegadaDoPasse(j: Jogador, d: number): number;
  noMomento(j: Jogador): number;
  lesionar(j: Jogador): void;
};
const priv = (p: PartidaTempoReal) => p as unknown as Privado;

const nova = (semente: string, casa?: Partial<Instrucoes>) =>
  new PartidaTempoReal({
    semente,
    casa: timeDeTeste("E1", 70, {
      cpu: false,
      ...(casa ? { tatica: comInstrucoes(TATICA_PADRAO, casa) } : {}),
    }),
    fora: timeDeTeste("D1", 70, { cpu: false }),
    gravarMapas: true,
  });

/** Um atacante da casa chuta n vezes do mesmo ponto; quantas vão na direção do gol. */
function noAlvo(
  ajustar: (j: Jogador) => void,
  ponto: Vetor,
  tipo: "jogo" | "falta" = "jogo",
  preparar: (p: PartidaTempoReal) => void = () => {},
  n = 600,
): number {
  const p = nova("chutes");
  p.avancar(5);
  const pr = priv(p);
  const j = p.times.casa.jogadores.find((o) => o.vaga.posicao === "A")!;
  ajustar(j);
  // Ninguém perto: só a habilidade dele.
  for (const o of p.times.fora.jogadores) o.corpo.pos = pr.q("casa", { x: 20, y: 10 });
  let certos = 0;
  for (let k = 0; k < n; k++) {
    j.corpo.pos = pr.q("casa", ponto);
    preparar(p);
    const gol = pr.q("casa", { x: COMPRIMENTO, y: MEIO_Y });
    pr.chutar(j, Math.hypot(gol.x - j.corpo.pos.x, gol.y - j.corpo.pos.y), tipo);
    const b = pr.bola;
    const tempo = (gol.x - b.x) / b.vx;
    const y = b.y + b.vy * tempo;
    if (Math.abs(y - gol.y) < MEIA_BOCA) certos++;
  }
  return certos / n;
}

describe("motor em tempo real: atributos do jogador que faltavam", () => {
  it("voleio: de primeira numa bola alta, quem tem voleio acerta mais o alvo", () => {
    const alta = (p: PartidaTempoReal) => {
      priv(p).recebeuEm = priv(p).t;
      priv(p).alturaNaRecepcao = 1.4;
    };
    const ponto = { x: 93, y: MEIO_Y + 4 };
    const bom = noAlvo((j) => (j.d = { ...j.d, voleio: 95 }), ponto, "jogo", alta);
    const ruim = noAlvo((j) => (j.d = { ...j.d, voleio: 15 }), ponto, "jogo", alta);
    expect(bom).toBeGreaterThan(ruim + 0.05);
    // Dominada no chão, o voleio não conta.
    const chao = (p: PartidaTempoReal) => {
      priv(p).recebeuEm = priv(p).t - 5;
      priv(p).alturaNaRecepcao = 0;
    };
    expect(noAlvo((j) => (j.d = { ...j.d, voleio: 95 }), ponto, "jogo", chao)).toBeCloseTo(
      noAlvo((j) => (j.d = { ...j.d, voleio: 15 }), ponto, "jogo", chao),
      5,
    );
  });

  it("frieza: cara a cara, o frio acerta mais que o nervoso", () => {
    const ponto = { x: 95, y: MEIO_Y + 3 };
    const frio = noAlvo(
      (j) => (j.d = { ...j.d, frieza: 95 }),
      ponto,
      "jogo",
      () => {},
      3000,
    );
    const nervoso = noAlvo(
      (j) => (j.d = { ...j.d, frieza: 10 }),
      ponto,
      "jogo",
      () => {},
      3000,
    );
    expect(frio).toBeGreaterThan(nervoso + 0.03);
  });

  it("falta direta: vale a nota de cobrança de falta", () => {
    const ponto = { x: 80, y: MEIO_Y - 6 };
    const bom = noAlvo((j) => (j.d = { ...j.d, cobrancaDeFalta: 95 }), ponto, "falta");
    const ruim = noAlvo((j) => (j.d = { ...j.d, cobrancaDeFalta: 30 }), ponto, "falta");
    expect(bom).toBeGreaterThan(ruim + 0.08);
  });

  it("pênalti: vale a nota de pênalti (finalização, frieza, toque)", () => {
    const gols = (nota: number) => {
      const p = nova("penaltis");
      p.avancar(5);
      const j = p.times.casa.jogadores.find((o) => o.vaga.posicao === "A")!;
      j.d = { ...j.d, batidaDePenalti: nota };
      for (let k = 0; k < 1500; k++) priv(p).baterPenalti(j);
      return (p.contagens["penalti-gol"] ?? 0) / 1500;
    };
    expect(gols(95)).toBeGreaterThan(gols(25) + 0.04);
  });

  it("reposição: o goleiro que repõe bem passa mais firme", () => {
    const p = nova("reposicao");
    const g = p.times.casa.jogadores.find((o) => o.goleiro)!;
    g.d = { ...g.d, reposicao: 95 };
    const boa = priv(p).chegadaDoPasse(g, 30);
    g.d = { ...g.d, reposicao: 15 };
    expect(boa).toBeGreaterThan(priv(p).chegadaDoPasse(g, 30) + 0.5);
  });

  it("jogando machucado, rende 60%", () => {
    const p = nova("machucado");
    p.avancar(5);
    const j = p.times.casa.jogadores.find((o) => o.vaga.posicao === "A")!;
    const antes = priv(p).noMomento(j);
    const passada = j.corpo.maxima;
    priv(p).lesionar(j);
    expect(priv(p).noMomento(j)).toBeCloseTo(antes * 0.6, 5);
    expect(j.corpo.maxima).toBeCloseTo(passada * 0.6, 5);
  });
});

describe("motor em tempo real: a função do jogador", () => {
  it("quem prefere o passe toca mais; quem prefere conduzir leva mais a bola", () => {
    const passes = (passe: number, conduz: number) => {
      let n = 0;
      for (let k = 0; k < 24; k++) {
        const p = nova(`funcao-${k}`);
        for (const j of p.times.casa.jogadores) j.comp = { ...j.comp, passe, conduz };
        while (!p.terminada) p.avancar(10);
        n += (p.passesGravados ?? []).filter((x) => x.time === "casa").length;
      }
      return n;
    };
    expect(passes(1.5, 0.6)).toBeGreaterThan(passes(0.6, 1.5) * 1.03);
  }, 300000);

  it("o cruzamento procura quem é alvo na área", () => {
    const p = nova("alvo");
    p.avancar(5);
    const casa = p.times.casa.jogadores.filter((o) => !o.goleiro);
    const cruzador = casa[0]!;
    const naArea = casa.slice(1, 5);
    const alvo = naArea[0]!;
    for (const c of naArea) c.comp = { ...c.comp, alvoArea: c === alvo ? 3 : 0.4 };
    let nele = 0;
    for (let k = 0; k < 400; k++) {
      priv(p).cruzar(cruzador, naArea);
      if (priv(p).passe?.para === alvo.i) nele++;
    }
    expect(nele / 400).toBeGreaterThan(0.45);
  });

  it("a função que corre mais cansa mais", () => {
    const energia = (desgaste: number) => {
      const p = nova("desgaste");
      const j = p.times.casa.jogadores.find((o) => o.vaga.posicao === "M")!;
      j.comp = { ...j.comp, desgaste };
      p.avancar(150);
      return j.corpo.energia ?? 1;
    };
    expect(energia(1.4)).toBeLessThan(energia(0.7) - 0.03);
  });
});

describe("motor em tempo real: bote e pressão completos", () => {
  it("o bote duro do time faz mais falta que o bote de esperar", () => {
    const faltas = (bote: -1 | 0 | 1) => {
      let n = 0;
      for (let k = 0; k < 8; k++) {
        const p = nova(`bote-${k}`, { bote });
        while (!p.terminada) p.avancar(10);
        n += p.times.casa.est.faltas;
      }
      return n;
    };
    expect(faltas(1)).toBeGreaterThan(faltas(-1) * 1.15);
  }, 120000);

  it("o bloco alto põe mais gente na pressão com a bola no campo deles", () => {
    const cerco = (bloco: -1 | 0 | 1) => {
      let soma = 0;
      let n = 0;
      for (let k = 0; k < 4; k++) {
        const p = nova(`bloco-${k}`, { bloco });
        while (!p.terminada) {
          p.avancar(0.5);
          if (p.posse !== "fora" || p.dono === null || p.cobranca) continue;
          const d = p.todos[p.dono]!;
          if (d.goleiro || priv(p).q("casa", d.corpo.pos).x < 60) continue;
          soma += p.times.casa.jogadores.filter(
            (o) => Math.hypot(o.corpo.pos.x - d.corpo.pos.x, o.corpo.pos.y - d.corpo.pos.y) < 6,
          ).length;
          n++;
        }
      }
      return soma / Math.max(1, n);
    };
    expect(cerco(1)).toBeGreaterThan(cerco(-1) * 1.15);
  }, 120000);
});
