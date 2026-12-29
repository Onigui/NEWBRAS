/**
 * O juiz e os dois assistentes em campo. São só para ver: quem decide falta, impedimento e cartão é o
 * `Arbitro` (`arbitro3d.ts`), e nada daqui muda o jogo nem gasta sorteio dele. O juiz corre na
 * diagonal, a uns 13 m da bola, fora do caminho dela e dos jogadores; cada assistente cuida de meio
 * campo, na altura do penúltimo defensor. Os corpos usam os mesmos movimentos dos jogadores.
 */
import { LATERAL, LINHA } from "./bola";
import { clipesDoTipo, POR_QUADRO, type Pose } from "./clipes";
import { Corpo } from "./corpo";
import type { Jogo3D, Lado } from "./jogo3d";
import { dist, limita, rumoDe, volta, type V2, type V3 } from "./vetor";

export type Cartao = "amarelo" | "vermelho";
/** O que os braços fazem: apontar para onde vai a cobrança, ou a bandeira no alto. */
interface Gesto {
  /** Para onde o braço aponta, no campo. */
  para: V3;
  de: number;
  ate: number;
}

const JUIZ = 0;
/** O assistente do lado longe da câmera cuida da metade direita; o de perto, da esquerda. */
const LADOS = [
  { x: 1, y: LATERAL + 1.1 },
  { x: -1, y: -LATERAL - 1.1 },
] as const;
/** O ombro e o cotovelo de cada braço. */
const BRACOS = { direito: [5, 6], esquerdo: [3, 4] } as const;
const DESCANSO: V3 = { x: 0, y: 0, z: -1 };

type Quat = [number, number, number, number];
const vezes = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const girar = (q: Quat, v: V3): V3 => {
  const [x, y, z] = vezes(vezes(q, [v.x, v.y, v.z, 0]), [-q[0], -q[1], -q[2], q[3]]);
  return { x, y, z };
};
const daPose = (p: Pose, j: number): Quat => {
  const q = 3 + j * 4;
  return [p[q]!, p[q + 1]!, p[q + 2]!, p[q + 3]!];
};
const levar = (p: Pose, j: number, alvo: Quat, k: number) => {
  const q = 3 + j * 4;
  const a = daPose(p, j);
  const s = a[0] * alvo[0] + a[1] * alvo[1] + a[2] * alvo[2] + a[3] * alvo[3] < 0 ? -1 : 1;
  const m = a.map((v, i) => v * (1 - k) + alvo[i]! * s * k);
  const n = Math.hypot(...m) || 1;
  for (let i = 0; i < 4; i++) p[q + i] = m[i]! / n;
};

/** Estica um braço na direção `para` (no campo), o quanto `k` (0 a 1) manda. */
export function apontar(
  pose: Pose,
  rumo: number,
  para: V3,
  k: number,
  braco: keyof typeof BRACOS = "direito",
) {
  if (k <= 0) return;
  const n = Math.hypot(para.x, para.y, para.z) || 1;
  const [c, s] = [Math.cos(-rumo), Math.sin(-rumo)];
  const noClipe = {
    x: (para.x * c - para.y * s) / n,
    y: (para.x * s + para.y * c) / n,
    z: para.z / n,
  };
  const peito = vezes(daPose(pose, 0), daPose(pose, 1));
  const d = girar([-peito[0], -peito[1], -peito[2], peito[3]], noClipe);
  // O giro mais curto do braço caído até lá.
  const w = 1 + DESCANSO.z * d.z;
  const q: Quat = w < 1e-4 ? [1, 0, 0, 0] : [-DESCANSO.z * d.y, DESCANSO.z * d.x, 0, w];
  const m = Math.hypot(...q);
  const [ombro, cotovelo] = BRACOS[braco];
  levar(pose, ombro, [q[0] / m, q[1] / m, q[2] / m, q[3] / m], k);
  levar(pose, cotovelo, [0, 0, 0, 1], k);
}

const mostra = clipesDoTipo("especial").find((c) => c.nome.includes("showcard"));

export class Trio {
  readonly corpos: readonly Corpo[];
  /** As poses com os gestos por cima (o corpo continua com a dele). */
  readonly poses: readonly Pose[];
  /** O cartão que está na mão do juiz agora. */
  cartao: Cartao | null = null;
  private readonly gestos: (Gesto | null)[] = [null, null, null];
  private lidos = 0;
  private cortes = -1;
  private paradaDesde = -1;
  /** O cartão que falta mostrar, e para quem. */
  private mostrar: { cor: Cartao; quem: number; desde: number } | null = null;
  private mostrando: { cor: Cartao; em: number } | null = null;

  constructor(private readonly jogo: Jogo3D) {
    this.corpos = [0, 1, 2].map(
      (k) => new Corpo({ maxima: k ? 7.6 : 7.2, agil: 0.6, altura: 1.8 }),
    );
    this.poses = this.corpos.map(() => new Float32Array(POR_QUADRO));
    this.lidos = jogo.eventos.length;
    this.arrumar();
  }

  /** Para quem do trio a câmera olha agora: o cartão ou a bandeira do impedimento (-1: ninguém). */
  get emCena(): number {
    if (this.mostrando) return JUIZ;
    const k = this.bandeira;
    const q = k > 0 ? this.gestos[k] : null;
    return q && this.jogo.t < q.ate ? k : -1;
  }
  /** O assistente que marcou o último impedimento. */
  private bandeira = -1;

  private arrumar() {
    const g = this.jogo;
    this.cortes = g.cortes;
    this.mostrar = null;
    this.mostrando = null;
    this.corpos.forEach((c, k) => {
      const p = k === JUIZ ? this.lugarDoJuiz() : this.lugarDoAssistente(k);
      c.colocar(p.x, p.y, rumoDe(g.bola.p.x - p.x, g.bola.p.y - p.y));
      c.respirar(k * 0.31);
      this.gestos[k] = null;
      this.poses[k]!.set(c.pose);
    });
    this.cartao = null;
  }

  /** Na diagonal, atrás do lance, e nunca no caminho da bola. */
  private lugarDoJuiz(): V2 {
    const g = this.jogo;
    const b = g.bola.p;
    const p = g.arbitro.parada;
    if (p?.arrumada && p.tipo === "penalti")
      return { x: Math.sign(p.ponto.x) * (LINHA - 13), y: -9.5 * Math.sign(p.ponto.x) };
    if (p?.arrumada && p.tipo === "escanteio")
      return { x: Math.sign(p.ponto.x) * (LINHA - 18), y: -Math.sign(p.ponto.y) * 3 };
    const s = g.ataca[g.posse];
    // A diagonal deixa cada assistente do lado que o juiz não vê.
    let x = b.x * 0.86 - s * 6;
    let y = 0.5 * b.y - 0.3 * b.x;
    const d = Math.hypot(x - b.x, y - b.y) || 1;
    const quer = limita(d, 10, 17);
    x = b.x + ((x - b.x) / d) * quer;
    y = b.y + ((y - b.y) / d) * quer;
    return { x: limita(x, -LINHA + 9, LINHA - 9), y: limita(y, -LATERAL + 4, LATERAL - 4) };
  }

  /** Na linha do penúltimo defensor, ou da bola, se ela estiver mais perto do gol. */
  private lugarDoAssistente(k: number): V2 {
    const g = this.jogo;
    const { x: s, y } = LADOS[k - 1]!;
    const defende: Lado = g.ataca[0] === s ? 1 : 0;
    const fundos = g
      .doTime(defende)
      .map((j) => j.corpo.x * s)
      .sort((a, b) => b - a);
    const x = limita(Math.max(fundos[1] ?? 0, g.bola.p.x * s), 0, LINHA);
    return { x: x * s, y };
  }

  /** Abre espaço para a bola que vem nele e para quem passa perto. */
  private desviar(p: V2): V2 {
    const g = this.jogo;
    const c = this.corpos[JUIZ]!;
    let { x, y } = p;
    const b = g.bola;
    const v = Math.hypot(b.v.x, b.v.y);
    if (v > 4) {
      const [ux, uy] = [b.v.x / v, b.v.y / v];
      const ao = (c.x - b.p.x) * ux + (c.y - b.p.y) * uy;
      const lado = -(c.x - b.p.x) * uy + (c.y - b.p.y) * ux;
      if (ao > 0 && ao < v * 1.3 && Math.abs(lado) < 2.6) {
        const s = lado < 0 ? -1 : 1;
        x = c.x - uy * s * 4;
        y = c.y + ux * s * 4;
      }
    }
    for (const j of g.jogadores) {
      if (j.fora) continue;
      const d = dist(j.corpo, c);
      if (d > 2.4 || d < 0.05) continue;
      x += ((c.x - j.corpo.x) / d) * (2.4 - d) * 2;
      y += ((c.y - j.corpo.y) / d) * (2.4 - d) * 2;
    }
    return { x, y };
  }

  private gesto(k: number, para: V3, espera: number, dura: number) {
    const { t } = this.jogo;
    this.gestos[k] = { para, de: t + espera, ate: t + espera + dura };
  }

  private lerLances() {
    const g = this.jogo;
    for (; this.lidos < g.eventos.length; this.lidos++) {
      const e = g.eventos[this.lidos]!;
      if (e.tipo === "amarelo" || e.tipo === "vermelho")
        // Segundo amarelo: mostra direto o vermelho.
        this.mostrar = { cor: e.tipo, quem: e.jogador, desde: g.t };
      if (e.tipo === "impedimento") {
        this.bandeira = e.x > 0 ? 1 : 2;
        this.gesto(this.bandeira, { x: 0, y: 0, z: 1 }, 0.1, 1.8);
      }
    }
    const p = g.arbitro.parada;
    if (!p || p.desde === this.paradaDesde) return;
    this.paradaDesde = p.desde;
    if (p.tipo !== "indireto") this.bandeira = -1;
    const s = g.ataca[p.time];
    const perto = p.ponto.x > 0 ? 1 : 2;
    if (p.tipo === "falta" || p.tipo === "lateral")
      this.gesto(JUIZ, { x: s, y: 0, z: 0.12 }, 0.15, 1.3);
    else if (p.tipo === "penalti") this.gesto(JUIZ, { x: s, y: 0, z: -0.35 }, 0.1, 1.9);
    else if (p.tipo === "indireto") this.gesto(JUIZ, { x: 0, y: 0, z: 1 }, 0.2, 1.4);
    // A bandeira diz de quem é a bola.
    if (p.tipo === "lateral") this.gesto(perto, { x: s, y: 0, z: 0.75 }, 0.1, 1.2);
    else if (p.tipo === "meta")
      this.gesto(perto, { x: 0, y: -Math.sign(p.ponto.y || 1), z: 0 }, 0.2, 1.2);
    else if (p.tipo === "escanteio") this.gesto(perto, { x: s, y: 0, z: -0.6 }, 0.2, 1.2);
  }

  /** Anda um passo, depois do jogo. */
  andar() {
    const g = this.jogo;
    if (g.cortes !== this.cortes) this.arrumar();
    this.lerLances();
    const juiz = this.corpos[JUIZ]!;
    const punido = this.mostrar && g.jogadores[this.mostrar.quem]!.corpo;
    if (this.mostrando) {
      if (juiz.livre || g.t - this.mostrando.em > 1.6) this.mostrando = null;
    } else if (this.mostrar && punido) {
      // Vai até perto de quem levou, vira para ele e mostra.
      const d = dist(juiz, punido);
      const esperou = g.t - this.mostrar.desde;
      const u = { x: (juiz.x - punido.x) / (d || 1), y: (juiz.y - punido.y) / (d || 1) };
      if ((d < 3.2 || esperou > 1.1) && juiz.livre && mostra) {
        juiz.agir(mostra, volta(rumoDe(-u.x, -u.y) - mostra.olha0));
        this.mostrando = { cor: this.mostrar.cor, em: g.t };
        this.mostrar = null;
        this.gestos[JUIZ] = null;
      } else juiz.irPara({ x: punido.x + u.x * 2.4, y: punido.y + u.y * 2.4 }, 1, punido);
    } else this.levarJuiz();
    for (const k of [1, 2]) {
      const c = this.corpos[k]!;
      const p = this.lugarDoAssistente(k);
      const falta = Math.abs(p.x - c.x);
      const olha = { x: c.x + (g.bola.p.x - c.x) * 0.4, y: 0 };
      const marca = this.gestos[k];
      // Marcando, ele fica parado onde viu.
      if (falta < 0.4 || (marca && g.t < marca.ate)) c.parar(olha);
      else c.irPara(p, limita(0.25 + falta * 0.18, 0.25, 1), olha);
    }
    this.corpos.forEach((c, k) => {
      // Correndo, ele acompanha o lance na hora; parado, fica em pé.
      c.alerta = c.velocidade > 2 ? 1 : 0;
      c.andar();
      const pose = this.poses[k]!;
      pose.set(c.pose);
      const q = this.gestos[k];
      if (!q) return;
      if (g.t > q.ate + 0.3) this.gestos[k] = null;
      else
        apontar(
          pose,
          c.rumo,
          q.para,
          limita((g.t - q.de) / 0.25, 0, 1) * limita((q.ate + 0.3 - g.t) / 0.3, 0, 1),
        );
    });
    // O cartão só aparece com a mão já subindo.
    const m = this.mostrando;
    this.cartao = m && g.t - m.em > 0.22 && g.t - m.em < 1.42 ? m.cor : null;
  }

  private levarJuiz() {
    const g = this.jogo;
    const c = this.corpos[JUIZ]!;
    const p = this.desviar(this.lugarDoJuiz());
    const falta = dist(c, p);
    // Sem correr atrás de cada metro: anda, trota e só dá o pique quando fica para trás.
    if (falta < 2) c.parar(g.bola.p);
    else c.irPara(p, limita(0.2 + falta * 0.075, 0.2, 1), g.bola.p);
  }
}
