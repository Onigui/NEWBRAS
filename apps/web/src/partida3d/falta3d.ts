/**
 * A câmera da falta perto da área e do pênalti. Começa atrás de quem bate, com a barreira e o gol na
 * frente; batida a bola, vai junto com ela até o gol e entrega, sem corte, para a câmera da TV. Antes ela
 * ficava parada no lugar da cobrança e, no rebote, mostrava um pedaço de campo sem ninguém.
 */
import { LINHA, type Jogo3D } from "@newbras/engine/futebol3d";
import type { Tomada } from "./cena3d";
import type { Ponto3 } from "./escanteio3d";

const limita = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const suave = (x: number) => {
  const t = limita(x, 0, 1);
  return t * t * (3 - 2 * t);
};
const entre = (a: Ponto3, b: Ponto3, k: number): Ponto3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

interface Cobranca {
  chave: string;
  penalti: boolean;
  s: number;
  ponto: { x: number; y: number };
  desde: number;
  bateu: number | null;
  toque: number;
}

/** Depois que alguém toca na bola, ainda mostra este tanto (s) antes de ir para a TV. */
const DEPOIS_DO_TOQUE = 0.35;
const NO_MAXIMO = 2;

export class CameraDaFalta {
  private c: Cobranca | null = null;

  tomada(g: Jogo3D): Tomada | null {
    const p = g.arbitro.parada;
    if (p) {
      const s = g.ataca[p.time];
      const d = Math.hypot(s * LINHA - p.ponto.x, p.ponto.y);
      const penalti = p.tipo === "penalti";
      const direta = p.tipo === "falta" && d < 32 && Math.abs(p.ponto.y) < 24;
      if (!p.arrumada || !(penalti || direta)) return (this.c = null);
      const chave = `cobranca-${p.desde.toFixed(2)}`;
      if (this.c?.chave !== chave)
        this.c = { chave, penalti, s, ponto: { ...p.ponto }, desde: g.t, bateu: null, toque: 0 };
    }
    const c = this.c;
    if (!c) return null;
    const b = g.bola.p;
    if (!p && c.bateu === null) {
      c.bateu = g.t;
      c.toque = g.ultimoEm;
    }
    if (c.bateu !== null) {
      const tocou = g.ultimoEm > c.toque + 0.02 && g.t - g.ultimoEm > DEPOIS_DO_TOQUE;
      // Bola curta para o lado não é chute: a TV assume na hora.
      const curta = !c.penalti && g.t - c.bateu > 0.15 && g.ultimoToque === "passe";
      const longe = g.arbitro.fase !== "jogo" && g.arbitro.fase !== "gol";
      if (tocou || curta || longe || g.t - c.bateu > NO_MAXIMO) return (this.c = null);
    }
    const { s, ponto } = c;
    const gol = { x: s * LINHA, y: 0 };
    const d = Math.hypot(gol.x - ponto.x, gol.y - ponto.y) || 1;
    const u = { x: (gol.x - ponto.x) / d, y: (gol.y - ponto.y) / d };
    // Um pouco para o lado da TV: assim ela termina onde a outra câmera começa.
    const lado = c.penalti ? 1.6 : 4.5;
    const recuo = c.penalti ? 10 : 15;
    const de: Ponto3 = [ponto.x - u.x * recuo, ponto.y - u.y * recuo - lado, c.penalti ? 2.3 : 5.2];
    const trave = (y: number, z: number): Ponto3 => [s * LINHA, y, z];
    if (c.bateu === null) {
      // Chega mais perto devagar enquanto ele toma distância.
      const k = suave((g.t - c.desde) / 3);
      const olho: Ponto3 = [de[0] + u.x * 1.5 * k, de[1] + u.y * 1.5 * k, de[2] - 0.5 * k];
      return {
        chave: c.chave,
        fluida: true,
        olho,
        alvo: trave(0, 1),
        pontos: [
          [ponto.x, ponto.y, 0],
          [ponto.x - u.x * 2.5, ponto.y - u.y * 2.5, 1.9],
          trave(-3.66, 0.2),
          trave(3.66, 2.6),
        ],
      };
    }
    // Vai atrás da bola, subindo, e fecha no gol.
    const voo = c.penalti ? 0.9 : 1.1;
    const k = suave((g.t - c.bateu) / voo);
    const perto: Ponto3 = [b.x - u.x * 12, b.y - u.y * 12 - 6, 6.5];
    return {
      chave: c.chave,
      fluida: true,
      olho: entre(de, perto, 0.55 * k),
      alvo: trave(0, 1),
      pontos: [[b.x, b.y, b.z], trave(-3.66, 0.3), trave(3.66, 2.5)],
    };
  }
}
