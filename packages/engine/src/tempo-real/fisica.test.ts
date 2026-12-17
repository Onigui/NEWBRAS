import { describe, expect, it } from "vitest";
import {
  aceleracaoMaxima,
  bolaPeloAlto,
  corpoDoJogador,
  forcaDoPasseRasteiro,
  interceptacao,
  moverBola,
  moverCorpo,
  PASSO,
  quemChegaPrimeiro,
  tempoAte,
  velocidadeMaxima,
  type Bola,
  type Corpo,
} from "./fisica";

const corpo = (pique: number, aceleracao: number, x = 0, y = 0): Corpo => ({
  pos: { x, y },
  vel: { x: 0, y: 0 },
  maxima: velocidadeMaxima(pique),
  aceleracao: aceleracaoMaxima(aceleracao),
});

/** Tempo (s) para correr `metros` em linha reta no pique, saindo parado. */
function tiro(c: Corpo, metros: number): number {
  let t = 0;
  while (c.pos.x < metros && t < 30) {
    moverCorpo(c, { x: metros + 50, y: 0 }, "pique");
    t += PASSO;
  }
  return t;
}

describe("motor em tempo real: física dos jogadores", () => {
  it("velocidade máxima vem do pique, como no futebol de verdade (de 6,4 a 9,6 m/s)", () => {
    for (const [pique, esperado] of [
      [0, 6.4],
      [50, 8],
      [100, 9.6],
    ] as const) {
      const c = corpo(pique, 70);
      tiro(c, 60);
      expect(Math.hypot(c.vel.x, c.vel.y)).toBeCloseTo(esperado, 1);
    }
  });

  it("o rápido ganha a corrida; 30 m no tempo de um profissional (uns 4 a 5 s)", () => {
    const rapido = tiro(corpo(92, 90), 30);
    const lento = tiro(corpo(55, 50), 30);
    expect(rapido).toBeLessThan(lento - 0.3);
    expect(rapido).toBeGreaterThan(3.6);
    expect(lento).toBeLessThan(5.6);
    // Arranque: com o mesmo pique, quem acelera melhor sai na frente nos primeiros metros.
    expect(tiro(corpo(70, 95), 5)).toBeLessThan(tiro(corpo(70, 40), 5));
  });

  it("chega ao ponto sem passar dele e para", () => {
    const c = corpo(80, 80);
    let maisLonge = 0;
    for (let k = 0; k < 100; k++) {
      moverCorpo(c, { x: 12, y: 5 }, "correr");
      maisLonge = Math.max(maisLonge, Math.hypot(c.pos.x, c.pos.y) - Math.hypot(12, 5));
    }
    expect(maisLonge).toBeLessThan(0.3);
    expect(Math.hypot(c.pos.x - 12, c.pos.y - 5)).toBeLessThan(0.1);
    expect(Math.hypot(c.vel.x, c.vel.y)).toBeLessThan(0.2);
  });

  it("a estimativa de tempo até um ponto bate com o movimento de verdade", () => {
    for (const d of [5, 15, 35]) {
      const estimado = tempoAte(corpo(75, 70), { x: d, y: 0 });
      const real = tiro(corpo(75, 70), d);
      expect(Math.abs(estimado - real) / real).toBeLessThan(0.12);
    }
  });
});

describe("motor em tempo real: física da bola", () => {
  const voar = (b: Bola, ate: (b: Bola, t: number) => boolean, dt = PASSO) => {
    let t = 0;
    while (!ate(b, t) && t < 20) {
      moverBola(b, dt);
      t += dt;
    }
    return t;
  };

  it("passe rasteiro com a força certa chega ao companheiro dominável", () => {
    for (const d of [8, 20, 35]) {
      const v = forcaDoPasseRasteiro(d, 3);
      const b: Bola = { x: 0, y: 0, z: 0, vx: v, vy: 0, vz: 0, efeito: 0 };
      voar(b, (b) => b.x >= d);
      expect(Math.hypot(b.vx, b.vy)).toBeGreaterThan(2.2);
      expect(Math.hypot(b.vx, b.vy)).toBeLessThan(3.8);
    }
  });

  it("bola rolando para sozinha pelo atrito da grama", () => {
    const b: Bola = { x: 0, y: 0, z: 0, vx: 10, vy: 0, vz: 0, efeito: 0 };
    const t = voar(b, (b) => b.vx === 0);
    expect(t).toBeLessThan(10.5);
    expect(b.x).toBeGreaterThan(40);
    expect(b.x).toBeLessThan(50);
  });

  it("lançamento cai perto de onde foi mirado, no tempo pedido", () => {
    for (const [d, tempo] of [
      [25, 1.3],
      [40, 1.7],
    ] as const) {
      const b = bolaPeloAlto({ x: 0, y: 0 }, { x: d, y: 0 }, tempo);
      // Até o primeiro quique (a bola descendo e, no passo seguinte, subindo de novo ou no chão).
      let descendo = false;
      const t = voar(
        b,
        (b) => {
          const caiu = descendo && b.vz >= 0;
          if (b.vz < 0) descendo = true;
          return caiu;
        },
        0.02,
      );
      expect(Math.abs(b.x - d)).toBeLessThan(1.5);
      expect(Math.abs(t - tempo)).toBeLessThan(0.25);
    }
  });

  it("o efeito curva a bola no ar para o lado do giro", () => {
    const chute = (efeito: number): Bola => ({ x: 0, y: 0, z: 0.1, vx: 25, vy: 0, vz: 3, efeito });
    const reta = chute(0);
    const curva = chute(8);
    voar(reta, (b) => b.x >= 25);
    voar(curva, (b) => b.x >= 25);
    expect(Math.abs(reta.y)).toBeLessThan(0.01);
    expect(curva.y).toBeGreaterThan(1);
    expect(curva.y).toBeLessThan(6);
  });

  it("solta do alto, quica cada vez mais baixo e para de quicar", () => {
    const b: Bola = { x: 0, y: 0, z: 10, vx: 0, vy: 0, vz: 0, efeito: 0 };
    const picos: number[] = [];
    let subindo = false;
    let pico = 0;
    for (let k = 0; k < 200; k++) {
      moverBola(b);
      if (b.vz > 0) {
        subindo = true;
        pico = Math.max(pico, b.z);
      } else if (subindo) {
        picos.push(pico);
        subindo = false;
        pico = 0;
      }
    }
    expect(picos.length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < picos.length; i++) expect(picos[i]!).toBeLessThan(picos[i - 1]!);
    expect(b.z).toBe(0);
    expect(b.vz).toBe(0);
  });
});

describe("motor em tempo real: corridas pela bola", () => {
  it("bola em profundidade: o ponta rápido ganha do lateral lento mesmo saindo atrás", () => {
    // Lançamento de 35 m para o espaço; o lateral sai 2 m mais perto do ponto.
    const bola = bolaPeloAlto({ x: 40, y: 10 }, { x: 72, y: 8 }, 2.4);
    const ponta = corpoDoJogador({ x: 55, y: 14 }, 94, 92);
    const lateral = corpoDoJogador({ x: 57, y: 12 }, 58, 55);
    const r = quemChegaPrimeiro([ponta, lateral], bola);
    expect(r?.indice).toBe(0);
    // Com o lateral tão rápido quanto ele, quem estava mais perto chega antes.
    const lateralRapido = corpoDoJogador({ x: 57, y: 12 }, 94, 92);
    expect(quemChegaPrimeiro([ponta, lateralRapido], bola)?.indice).toBe(1);
  });

  it("bola alta demais não é alcançada até descer", () => {
    const bola = bolaPeloAlto({ x: 0, y: 0 }, { x: 40, y: 0 }, 2);
    const parado = corpoDoJogador({ x: 30, y: 1 }, 70, 70);
    const r = interceptacao(parado, bola)!;
    // No meio do caminho a bola passa bem acima; ele só a pega quando ela desce.
    expect(r.ponto.x).toBeGreaterThan(30);
  });
});
