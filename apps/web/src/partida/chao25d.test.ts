import { describe, expect, it } from "vitest";
import { Chao, opacidadeAoSurgir, saltou, SURGIR, VOLTA_CORRENDO } from "./chao25d";

/** O motor levando o jogador para a direita a 3 m/s (indo para a cobrança) a cada 50 ms. */
function motor(t: number) {
  return { x: 10 + (3 * t) / 1000, y: 20 };
}

describe("quem cai na 2.5D não desliza pela grama", () => {
  it("no chão (queda, caído e levantando), o corpo fica onde caiu, mesmo com o motor andando", () => {
    const chao = new Chao();
    chao.cair(7, 10, 20);
    for (let t = 0; t <= 3700; t += 50) {
      const m = motor(t);
      const p = chao.onde(7, t, m.x, m.y, true);
      expect(p.x).toBe(10);
      expect(p.y).toBe(20);
    }
  });

  it("depois de levantar, corre até o motor sem pular e depois segue o motor", () => {
    const chao = new Chao();
    chao.cair(7, 10, 20);
    let antes = chao.onde(7, 0, 10, 20, true);
    for (let t = 50; t <= 3700; t += 50) antes = chao.onde(7, t, motor(t).x, motor(t).y, true);
    let alcancou = -1;
    for (let t = 3750; t <= 9000; t += 50) {
      const m = motor(t);
      const p = chao.onde(7, t, m.x, m.y, false);
      // Nunca mais rápido que a corrida de volta mais o que o motor andou no quadro.
      const passo = Math.hypot(p.x - antes.x, p.y - antes.y);
      expect(passo).toBeLessThanOrEqual(((VOLTA_CORRENDO + 3) * 50) / 1000 + 1e-9);
      if (p.correndo !== undefined) expect(Math.cos(p.correndo)).toBeGreaterThan(0.99);
      if (alcancou < 0 && p.x === m.x) alcancou = t;
      antes = p;
    }
    // Levantou 11 m atrás do motor (que segue a 3 m/s): alcança em uns 3,7 s correndo a 6 m/s.
    expect(alcancou).toBeGreaterThan(3750);
    expect(alcancou).toBeLessThan(8000);
    expect(chao.onde(7, 9050, 50, 20, false)).toEqual({ x: 50, y: 20 });
  });

  it("quem não caiu segue o motor normalmente", () => {
    const chao = new Chao();
    expect(chao.onde(3, 0, 40, 30, false)).toEqual({ x: 40, y: 30 });
  });

  it("caindo de novo antes de levantar, continua no mesmo lugar", () => {
    const chao = new Chao();
    chao.cair(7, 10, 20);
    chao.onde(7, 100, 12, 20, true);
    chao.cair(7, 12, 20);
    expect(chao.onde(7, 200, 13, 20, true)).toEqual({ x: 10, y: 20 });
  });
});

describe("quem o motor põe em outro lugar aparece lá, sem atravessar o campo", () => {
  it("salto maior que uma corrida é salto; corrida não é", () => {
    // 0,9 m num passo do motor é um pique; 8 m é o jogador posto na distância da barreira.
    expect(saltou(10, 10, 10.9, 10)).toBe(false);
    expect(saltou(10, 10, 18, 10)).toBe(true);
    expect(saltou(NaN, NaN, 18, 10)).toBe(false);
  });

  it("surge aos poucos e fica inteiro", () => {
    expect(opacidadeAoSurgir(1000, 1000)).toBe(0);
    expect(opacidadeAoSurgir(1000 + SURGIR / 2, 1000)).toBeCloseTo(0.5);
    expect(opacidadeAoSurgir(1000 + SURGIR * 2, 1000)).toBe(1);
    expect(opacidadeAoSurgir(1000, undefined)).toBe(1);
  });
});
