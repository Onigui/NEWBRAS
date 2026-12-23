import { describe, expect, it } from "vitest";
import { INSTRUCOES_PADRAO, taticaDoEstilo, type EstiloPronto } from "../partida/tatica";
import { FORMACOES } from "../partida/formacoes";
import { COMPORTAMENTO } from "../partida/funcoes";
import { timeDeTeste } from "../partida/teste-utils";
import { fatorDoCansaco, type Vetor } from "./fisica";
import { alvoSemBola, COMPRIMENTO, LARGURA } from "./forma";
import { PartidaTempoReal, type Jogador } from "./partida";

/**
 * Os estilos são o que são (regra do dono, 20/12/2026): fortes contra uns, fracos contra outros,
 * nunca apelões. Aqui ficam os custos e as respostas que fazem isso acontecer.
 */
const MEIO_Y = LARGURA / 2;
type Privado = {
  q(lado: "casa" | "fora", p: Vetor): Vetor;
  darBola(j: Jogador): void;
  decideEm: number;
  sozinhoParaOGol(j: Jogador): boolean;
};
const priv = (p: PartidaTempoReal) => p as unknown as Privado;

const nova = (semente: string, casa: EstiloPronto = "equilibrado", fora = casa) =>
  new PartidaTempoReal({
    semente,
    casa: timeDeTeste("E1", 70, { cpu: false, tatica: taticaDoEstilo(casa) }),
    fora: timeDeTeste("D1", 70, { cpu: false, tatica: taticaDoEstilo(fora) }),
  });

describe("motor em tempo real: os estilos têm custo e resposta", () => {
  it("sozinho para o gol, leva a bola até a cara do goleiro em vez de chutar de longe", () => {
    let distancia = 0;
    let chutes = 0;
    for (let k = 0; k < 20; k++) {
      const p = nova(`sozinho-${k}`);
      p.avancar(5);
      while (p.cobranca) p.avancar(0.1);
      const pr = priv(p);
      const j = p.times.casa.jogadores.find((o) => o.vaga.posicao === "A")!;
      for (const o of p.times.fora.jogadores)
        if (!o.goleiro) o.corpo.pos = pr.q("casa", { x: 40, y: 10 });
      j.corpo.pos = pr.q("casa", { x: 72, y: MEIO_Y + 3 });
      pr.darBola(j);
      pr.decideEm = 0;
      expect(pr.sozinhoParaOGol(j)).toBe(true);
      const antes = p.times.casa.est.chutes;
      for (let s = 0; s < 80 && p.times.casa.est.chutes === antes; s++) {
        p.avancar(0.1);
        if (p.times.casa.est.chutes === antes) continue;
        distancia += COMPRIMENTO - pr.q("casa", j.corpo.pos).x;
        chutes++;
      }
    }
    expect(chutes).toBeGreaterThan(14);
    expect(distancia / chutes).toBeLessThan(18);
  });

  it("cansado, o bloco alto não se sustenta e o esgotado perde a velocidade", () => {
    const meia = FORMACOES["4-4-2"][6]!;
    const x = (gas: number) =>
      alvoSemBola(
        meia,
        COMPORTAMENTO["meio-campista"],
        { ...INSTRUCOES_PADRAO, bloco: 1 },
        { fase: "defesa", bola: { x: 60, y: MEIO_Y }, linhaDoAdversario: 80, gas },
      ).x;
    expect(x(1)).toBeGreaterThan(x(0.3) + 5);
    expect(fatorDoCansaco(0.4).velocidade - fatorDoCansaco(0.1).velocidade).toBeGreaterThan(0.15);
  });

  it("no bloco baixo, os meias descem para a frente da área", () => {
    const meia = FORMACOES["4-4-2"][6]!;
    const x = (bloco: -1 | 0) =>
      alvoSemBola(
        meia,
        COMPORTAMENTO["meio-campista"],
        { ...INSTRUCOES_PADRAO, bloco },
        { fase: "defesa", bola: { x: 28, y: MEIO_Y }, linhaDoAdversario: 60 },
      ).x;
    expect(x(-1)).toBeLessThan(x(0) - 3);
  });

  it("adiantar a zaga tem risco: o contra-ataque domina mais bolas nas costas dela", () => {
    const nasCostas = (deles: EstiloPronto) => {
      let n = 0;
      for (let k = 0; k < 16; k++) {
        const p = nova(`costas-${k}`, "contra-ataque", deles);
        while (!p.terminada) p.avancar(10);
        n += p.contagens["costas-domina-casa"] ?? 0;
      }
      return n;
    };
    expect(nasCostas("pressao-alta")).toBeGreaterThan(nasCostas("retranca") * 2);
  }, 300000);
});
