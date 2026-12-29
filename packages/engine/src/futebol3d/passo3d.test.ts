import { describe, expect, it } from "vitest";
import { timeDeExibicao } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { Corpo } from "./corpo";
import { PE_DIREITO, PE_ESQUERDO } from "./esqueleto";

const novo = (semente: string) =>
  new Jogo3D({
    diaNormal: true,
    neutro: true,
    semente,
    casa: timeDeExibicao("Rubro", 80, "4-3-3"),
    fora: timeDeExibicao("Celeste", 80, "4-4-2"),
  });

/** Um jogador longe da bola. */
const corpo = () =>
  Object.assign(new Corpo({ maxima: 8.4, agil: 0.6, altura: 1.83 }), { alerta: 0 });

describe("partida com corpo: andar", () => {
  it("devagar ele anda, no ritmo que quer, um pé de cada vez", () => {
    const c = corpo();
    c.colocar(0, 0, 0);
    let trocas = 0;
    let antes = 0;
    for (let k = 0; k < 400; k++) {
      c.quer = { x: 0, y: -1.4 };
      c.andar();
      const [e, d] = [c.junta(PE_ESQUERDO), c.junta(PE_DIREITO)];
      const frente = Math.sign(e.y - d.y);
      if (k > 60 && frente !== antes) trocas++;
      antes = frente;
    }
    expect(c.passeia).toBe(true);
    expect(c.velocidade).toBeCloseTo(1.4, 1);
    // Um passo a cada 73 cm: perto de sete em 3,4 s.
    expect(trocas).toBeGreaterThanOrEqual(5);
    expect(trocas).toBeLessThanOrEqual(8);
  });

  it("quem vem correndo longe do lance freia até andar e para em pé", () => {
    const c = corpo();
    c.colocar(0, 0, 0);
    c.embalar({ x: 0, y: -6 });
    let parou = 0;
    for (let k = 1; k <= 400 && !parou; k++) {
      c.parar();
      c.andar();
      if (c.passeia && c.velocidade < 0.1) parou = k / 100;
    }
    expect(parou).toBeGreaterThan(0.6);
    expect(parou).toBeLessThan(2.6);
  });

  it("na espera da cobrança ninguém congela", () => {
    const g = novo("espera");
    let [soma, n] = [0, 0];
    for (let k = 0; k < 30000 && n < 200; k++) {
      g.umPasso();
      const p = g.arbitro.parada;
      if (g.arbitro.fase !== "parada" || !p?.arrumada || p.tipo !== "lateral") continue;
      if (k % 20) continue;
      for (const j of g.jogadores) {
        if (j.goleiro || j.fora || j.i === p.cobrador) continue;
        soma += j.corpo.velocidade;
        n++;
      }
    }
    expect(n).toBeGreaterThan(0);
    expect(soma / n).toBeGreaterThan(0.35);
  }, 60_000);

  it("o especialista que passa da nota máxima não some com a bola", () => {
    const g = novo("especialista");
    for (const j of g.jogadores) {
      j.notas.passe = 1.06;
      j.notas.lancamento = 1.06;
      j.notas.cruzamento = 1.06;
    }
    for (let k = 0; k < 9000; k++) {
      g.umPasso();
      if (!Number.isFinite(g.bola.p.x + g.bola.v.x)) throw new Error(`sumiu em ${g.t}`);
    }
    expect(g.eventos.filter((e) => e.tipo === "toque").length).toBeGreaterThan(20);
  }, 60_000);
});
