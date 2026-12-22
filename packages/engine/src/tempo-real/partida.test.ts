import { describe, expect, it } from "vitest";
import { timeDeTeste } from "../partida/teste-utils";
import { COMPRIMENTO, LARGURA } from "./forma";
import { PartidaTempoReal, simularTempoReal } from "./partida";

const jogo = (semente: string, forcaCasa = 70, forcaFora = 70) => ({
  semente,
  casa: timeDeTeste("A", forcaCasa),
  fora: timeDeTeste("B", forcaFora),
});

describe("motor em tempo real: a partida de 10 minutos", () => {
  it("joga os 600 segundos com intervalo e fim, e todos ficam dentro do campo", () => {
    const p = new PartidaTempoReal(jogo("inteira"));
    let fora = 0;
    let quadros = 0;
    while (!p.terminada) {
      p.avancar(1);
      const q = p.quadro();
      quadros++;
      for (let k = 0; k < q.posicoes.length; k += 2) {
        const x = q.posicoes[k]!;
        const y = q.posicoes[k + 1]!;
        if (x < -1.01 || x > COMPRIMENTO + 1.01 || y < -1.01 || y > LARGURA + 1.01) fora++;
      }
      expect(q.minuto).toBeLessThanOrEqual(90);
    }
    expect(fora).toBe(0);
    expect(quadros).toBeGreaterThanOrEqual(600);
    expect(p.eventos.some((e) => e.tipo === "intervalo")).toBe(true);
    expect(p.eventos.at(-1)?.tipo).toBe("fim");
    expect(p.quadro().posicoes).toHaveLength(44);
  });

  it("é determinístico: mesma semente, mesma partida", () => {
    const a = simularTempoReal(jogo("igual"));
    const b = simularTempoReal(jogo("igual"));
    expect(a.placar).toEqual(b.placar);
    expect(a.estatisticas).toEqual(b.estatisticas);
    expect(a.eventos).toEqual(b.eventos);
  });

  it("os dois times têm a bola, trocam passes e chutam", () => {
    const r = simularTempoReal(jogo("viva"));
    for (const lado of ["casa", "fora"] as const) {
      const e = r.estatisticas[lado];
      // (Segundos de jogo com a bola no pé; com as bolas paradas respeitando a regra e a
      // comemoração do gol, o tempo parado cresceu para uns 30%, como no futebol de verdade.)
      expect(e.posse).toBeGreaterThan(35);
      expect(e.passes).toBeGreaterThan(40);
      expect(e.passesCertos / e.passes).toBeGreaterThan(0.5);
    }
    const chutes = r.estatisticas.casa.chutes + r.estatisticas.fora.chutes;
    expect(chutes).toBeGreaterThan(3);
  });

  it("os gols ficam num número de futebol e o time mais forte vence mais", () => {
    let gols = 0;
    let forte = 0;
    let fraco = 0;
    const n = 12;
    for (let i = 0; i < n; i++) {
      const r = simularTempoReal(jogo(`forca-${i}`, 85, 55));
      gols += r.placar[0] + r.placar[1];
      if (r.placar[0] > r.placar[1]) forte++;
      if (r.placar[0] < r.placar[1]) fraco++;
    }
    expect(gols / n).toBeGreaterThan(0.5);
    // 85 contra 55 é goleada (o motor de lances também dá uns 5 a 0 de média).
    expect(gols / n).toBeLessThan(8);
    expect(forte).toBeGreaterThan(fraco);
  });
});
