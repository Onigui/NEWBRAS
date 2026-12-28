/**
 * A câmera do escanteio. Não fica parada: começa em quem bate, abre para a área enquanto ele se
 * prepara, acompanha a bola no ar fechando em quem vai disputar e entrega, sem corte, para a câmera
 * da TV. O enquadramento é calculado a cada quadro pelo que importa no lance (a bola, onde ela cai, o
 * goleiro e o gol), então serve para qualquer formato de tela.
 */
import { LINHA, type Jogo3D } from "@newbras/engine/futebol3d";
import type { Tomada } from "./cena3d";

export type Ponto3 = readonly [number, number, number];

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

/**
 * Para onde olhar, e com que abertura (graus, na vertical), para todos os pontos caberem na tela.
 * O alvo sai a 30 m da câmera.
 */
export function enquadrarPontos(olho: Ponto3, pontos: readonly Ponto3[], aspecto: number) {
  const lados = pontos.map((p) => ({
    giro: Math.atan2(p[1] - olho[1], p[0] - olho[0]),
    sobe: Math.atan2(p[2] - olho[2], Math.hypot(p[0] - olho[0], p[1] - olho[1])),
  }));
  // Os giros contados a partir do primeiro, para não quebrar na virada de 180 graus.
  const base = lados[0]!.giro;
  const giros = lados.map((l) => Math.atan2(Math.sin(l.giro - base), Math.cos(l.giro - base)));
  const sobes = lados.map((l) => l.sobe);
  const [g0, g1] = [Math.min(...giros), Math.max(...giros)];
  const [s0, s1] = [Math.min(...sobes), Math.max(...sobes)];
  const giro = base + (g0 + g1) / 2;
  const sobe = (s0 + s1) / 2;
  const folga = 1.22;
  const meiaLargura = Math.min(1.2, ((g1 - g0) / 2) * Math.cos(sobe) * folga + 0.03);
  const meiaAltura = ((s1 - s0) / 2) * folga + 0.03;
  const abre = 2 * Math.max(meiaAltura, Math.atan(Math.tan(meiaLargura) / aspecto));
  const alvo: Ponto3 = [
    olho[0] + Math.cos(giro) * Math.cos(sobe) * 30,
    olho[1] + Math.sin(giro) * Math.cos(sobe) * 30,
    olho[2] + Math.sin(sobe) * 30,
  ];
  return { alvo, abertura: limita((abre * 180) / Math.PI, 12, 62) };
}

/** Onde e quando a bola que está no ar volta à altura das cabeças. */
function queda(g: Jogo3D): { t: number; p: Ponto3 } {
  let antes = g.bola.p.z;
  for (let t = 0.1; t < 3; t += 0.1) {
    const p = g.bola.prever(t);
    if (p.z < 2.2 && p.z < antes) return { t, p: [p.x, p.y, 1.6] };
    antes = p.z;
  }
  const p = g.bola.p;
  return { t: 0, p: [p.x, p.y, 1] };
}

interface Cobranca {
  chave: string;
  /** O lado do ataque e o lado do campo de onde se bate. */
  s: number;
  sy: number;
  time: 0 | 1;
  desde: number;
  bateu: number | null;
  /** O último toque quando ele bateu: outro toque encerra a tomada. */
  toque: number;
  voo: number;
}

/** Depois do primeiro toque na área, ainda fica este tempo (s) antes de voltar para a TV. */
const DEPOIS_DO_TOQUE = 0.2;

export class CameraDoEscanteio {
  private c: Cobranca | null = null;

  tomada(g: Jogo3D): Tomada | null {
    const p = g.arbitro.parada;
    if (p) {
      if (p.tipo !== "escanteio" || !p.arrumada) return (this.c = null);
      const chave = `escanteio-${p.desde.toFixed(2)}`;
      if (this.c?.chave !== chave)
        this.c = {
          chave,
          s: g.ataca[p.time],
          sy: Math.sign(p.ponto.y) || 1,
          time: p.time,
          desde: g.t,
          bateu: null,
          toque: 0,
          voo: 1.8,
        };
    }
    const c = this.c;
    if (!c) return null;
    if (!p && c.bateu === null) {
      c.bateu = g.t;
      c.toque = g.ultimoEm;
      c.voo = Math.max(0.6, queda(g).t);
    }
    if (c.bateu !== null) {
      const tocou = g.ultimoEm > c.toque + 0.02 && g.t - g.ultimoEm > DEPOIS_DO_TOQUE;
      if (tocou || g.arbitro.fase !== "jogo" || g.t - c.bateu > 3.4) return (this.c = null);
    }
    const { s, sy } = c;
    const canto: Ponto3 = [s * LINHA, sy * 33.5, 1];
    const goleiro = g.goleiroDe(c.time === 0 ? 1 : 0)?.corpo;
    const trave = (y: number): Ponto3 => [s * LINHA, y, 1.2];
    const area: Ponto3[] = [
      trave(-3.66),
      trave(3.66),
      [s * (LINHA - 11), sy * -5, 1],
      [s * (LINHA - 9), sy * 8, 1],
    ];
    // De que lado se vê: sempre o da TV. No canto de perto, das costas de quem bate; no de longe, de
    // dentro do campo, de frente para ele.
    const [de, ate]: [Ponto3, Ponto3] =
      sy < 0
        ? [
            [s * (LINHA + 3.4), -45.5, 4.4],
            [s * (LINHA - 15), -33, 12.5],
          ]
        : [
            [s * (LINHA - 25), -13, 6.5],
            [s * (LINHA - 21), -25, 12],
          ];
    if (c.bateu === null) {
      // Prepara: do batedor para a área.
      const k = suave((g.t - c.desde) / 1.6);
      return {
        chave: c.chave,
        fluida: true,
        olho: entre(de, ate, 0.14 * k),
        alvo: canto,
        pontos: [
          canto,
          [s * LINHA, sy * 35, 0.1],
          ...area.map((q) => entre(canto, q, 0.3 + 0.7 * k)),
        ],
      };
    }
    const k = suave((g.t - c.bateu) / c.voo);
    const cai = queda(g).p;
    const b = g.bola.p;
    const pontos: Ponto3[] = [[b.x, b.y, b.z], cai, trave(-3.66), trave(3.66)];
    if (goleiro) pontos.push([goleiro.x, goleiro.y, 2.4]);
    return {
      chave: c.chave,
      fluida: true,
      olho: entre(de, ate, 0.14 + 0.86 * k),
      alvo: cai,
      pontos,
    };
  }
}
