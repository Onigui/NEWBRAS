/**
 * O juiz e os dois assistentes em campo. São só para ver: quem decide falta, impedimento e cartão é o
 * `Arbitro` (`arbitro3d.ts`), e nada daqui muda o jogo nem gasta sorteio dele. O juiz corre na
 * diagonal, a uns 13 m da bola, fora do caminho dela e dos jogadores; cada assistente cuida de meio
 * campo, na altura do penúltimo defensor. Os corpos usam os mesmos movimentos dos jogadores.
 */
import { LATERAL, LINHA } from "./bola";
import { clipesDoTipo, POR_QUADRO, type Pose } from "./clipes";
import { Corpo } from "./corpo";
import { apontar, bracoPara } from "./gesto3d";
import type { Jogo3D, Lado } from "./jogo3d";
import { dist, doRumo, limita, rumoDe, volta, type V2, type V3 } from "./vetor";

export type Cartao = "amarelo" | "vermelho";
/** O que os braços fazem: apontar para onde vai a cobrança, ou a bandeira no alto. */
interface Gesto {
  /** Para onde o braço aponta, no campo. */
  para: V3;
  de: number;
  ate: number;
  /** O braço que faz o gesto: o do lado para onde ele aponta. */
  braco: "direito" | "esquerdo" | null;
  /** Os dois braços esticados à frente: segue o jogo. */
  ambos?: boolean;
}
/** O quanto ele precisa estar virado para o lado que aponta (rad): mais que isso, o ombro não deixa. */
const DE_LADO = 1.15;

const JUIZ = 0;
/** A distância que o juiz guarda dos jogadores (m). */
const ABRE = 4;
/** O assistente do lado longe da câmera cuida da metade direita; o de perto, da esquerda. */
const LADOS = [
  { x: 1, y: LATERAL + 1.1 },
  { x: -1, y: -LATERAL - 1.1 },
] as const;
const mostra = clipesDoTipo("especial").find((c) => c.nome.includes("showcard"));

export class Trio {
  readonly corpos: readonly Corpo[];
  /** As poses com os gestos por cima (o corpo continua com a dele). */
  readonly poses: readonly Pose[];
  /** O cartão que está na mão do juiz agora. */
  cartao: Cartao | null = null;
  private readonly gestos: (Gesto | null)[] = [null, null, null];
  /** A mão em que cada um leva a bandeira (ou o cartão). */
  readonly maos: ("direito" | "esquerdo")[] = ["direito", "direito", "esquerdo"];
  private lidos = 0;
  /** A última vantagem que ele já sinalizou. */
  private seguiu = -1;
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

  /** O lugar que ele escolheu, relativo à bola, e até quando vale. */
  private escolhido: { dx: number; dy: number; ate: number } | null = null;

  /**
   * De onde se vê o lance sem atrapalhar: em volta da bola, na diagonal, mas longe de quem joga e fora
   * das linhas de passe. Ele olha para onde cada um vai estar, e só troca de lugar por um bem melhor.
   */
  private ondeNaoAtrapalha(ideal: V2): V2 {
    const g = this.jogo;
    const c = this.corpos[JUIZ]!;
    const b = g.bola;
    const bola = { x: b.p.x + limita(b.v.x, -12, 12) * 0.5, y: b.p.y + limita(b.v.y, -9, 9) * 0.5 };
    const s = g.ataca[g.posse];
    const gente = g.jogadores
      .filter((j) => !j.fora)
      .map((j) => ({
        x: j.corpo.x + j.corpo.vx * 0.7,
        y: j.corpo.y + j.corpo.vy * 0.7,
        nosso: j.time === g.posse && !j.goleiro,
      }));
    const nota = (q: V2) => {
      if (Math.abs(q.x) > LINHA - 6 || Math.abs(q.y) > LATERAL - 2.5) return -99;
      let x = -0.16 * dist(q, ideal) - 0.05 * dist(q, c);
      // Na frente da bola ele fica no caminho do ataque.
      x -= 0.12 * limita((q.x - bola.x) * s + 2, 0, 12);
      const [bx, by] = [q.x - bola.x, q.y - bola.y];
      x -= 0.5 * Math.max(0, 9 - Math.hypot(bx, by));
      for (const o of gente) {
        const d = dist(o, q);
        if (d < 6) x -= 0.45 * (6 - d) ** 1.4;
        if (!o.nosso) continue;
        // Entre a bola e um companheiro de quem está com ela é linha de passe.
        const [ox, oy] = [o.x - bola.x, o.y - bola.y];
        const n = Math.hypot(ox, oy);
        if (n < 4 || n > 32) continue;
        const ao = (bx * ox + by * oy) / n;
        if (ao < 2 || ao > n) continue;
        x -= 0.9 * Math.max(0, 1 - Math.abs(bx * oy - by * ox) / n / 2.6);
      }
      return x;
    };
    const atual = this.escolhido;
    const onde = atual && { x: bola.x + atual.dx, y: bola.y + atual.dy };
    if (onde && atual && g.t < atual.ate && nota(onde) > -2.5) return onde;
    let melhor = ideal;
    let maior = nota(ideal);
    if (onde) {
      const x = nota(onde) + 0.8;
      if (x > maior) [maior, melhor] = [x, onde];
    }
    for (const r of [12, 15, 18.5])
      for (let k = 0; k < 20; k++) {
        const a = (k * Math.PI) / 10;
        const q = { x: bola.x + Math.cos(a) * r, y: bola.y + Math.sin(a) * r };
        const x = nota(q);
        if (x > maior) [maior, melhor] = [x, q];
      }
    this.escolhido = { dx: melhor.x - bola.x, dy: melhor.y - bola.y, ate: g.t + 0.7 };
    return melhor;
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

  /** O quanto alguém está em cima dele agora (0 a 1). */
  private apuro = 0;

  /** Abre espaço para a bola que vem nele e para quem passa perto. */
  private desviar(p: V2): V2 {
    const g = this.jogo;
    this.apuro = 0;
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
    // Contorna quem está no caminho, antes de chegar nele: olha onde os dois vão estar daqui a pouco.
    for (const j of g.jogadores) {
      if (j.fora) continue;
      let d = 99;
      let ux = 0;
      let uy = 0;
      for (const t of [0, 0.35, 0.7, 1]) {
        const dx = c.x + c.vx * t - j.corpo.x - j.corpo.vx * t;
        const dy = c.y + c.vy * t - j.corpo.y - j.corpo.vy * t;
        const n = Math.hypot(dx, dy) + t;
        if (n < d) [d, ux, uy] = [n, dx, dy];
      }
      if (d > ABRE) continue;
      this.apuro = Math.max(this.apuro, 1 - d / ABRE);
      const n = Math.hypot(ux, uy);
      if (n < 0.2) [ux, uy] = [c.y - j.corpo.y, j.corpo.x - c.x];
      const m = Math.hypot(ux, uy) || 1;
      x += (ux / m) * (ABRE - d) * 4;
      y += (uy / m) * (ABRE - d) * 4;
    }
    return { x: limita(x, -LINHA + 3, LINHA - 3), y: limita(y, -LATERAL + 2, LATERAL - 2) };
  }

  private gesto(k: number, para: V3, espera: number, dura: number) {
    const { t } = this.jogo;
    this.gestos[k] = { para, de: t + espera, ate: t + espera + dura, braco: null };
  }

  /** Para onde olhar enquanto aponta: para o lance, mas virado o bastante para o braço alcançar. */
  private olharDoGesto(k: number, olha: V2): V2 {
    const c = this.corpos[k]!;
    const q = this.gestos[k];
    if (!q || Math.hypot(q.para.x, q.para.y) < 0.1) return olha;
    const vai = rumoDe(q.para.x, q.para.y);
    const v = rumoDe(olha.x - c.x, olha.y - c.y);
    const sobra = volta(vai - v);
    if (Math.abs(sobra) <= DE_LADO) return olha;
    const f = doRumo(vai - Math.sign(sobra) * DE_LADO);
    return { x: c.x + f.x * 5, y: c.y + f.y * 5 };
  }

  private lerLances() {
    const g = this.jogo;
    for (; this.lidos < g.eventos.length; this.lidos++) {
      const e = g.eventos[this.lidos]!;
      if (e.tipo === "amarelo" || e.tipo === "vermelho")
        // Segundo amarelo: mostra direto o vermelho.
        this.mostrar = { cor: e.tipo, quem: e.jogador, desde: g.t };
      if (e.tipo === "impedimento") {
        // Quem marca é o assistente do lado para onde o time do impedido ataca.
        this.bandeira = g.ataca[g.jogadores[e.jogador]!.time] === LADOS[0].x ? 1 : 2;
        this.gesto(this.bandeira, { x: 0, y: 0, z: 1 }, 0.1, 1.8);
      }
    }
    const v = g.arbitro.dandoVantagem;
    if (v && v.desde !== this.seguiu) {
      this.seguiu = v.desde;
      this.gesto(JUIZ, { x: g.ataca[v.time], y: 0, z: -0.1 }, 0, 1.3);
      this.gestos[JUIZ]!.ambos = true;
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
      this.gesto(perto, { x: 0, y: -Math.sign(LADOS[perto - 1]!.y), z: 0 }, 0.2, 1.2);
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
    } else if (this.gestos[JUIZ] && !this.gestos[JUIZ].ambos && g.t < this.gestos[JUIZ].ate)
      juiz.parar(this.olharDoGesto(JUIZ, g.bola.p));
    else this.levarJuiz();
    for (const k of [1, 2]) {
      const c = this.corpos[k]!;
      const p = this.lugarDoAssistente(k);
      const falta = Math.abs(p.x - c.x);
      const olha = { x: c.x + (g.bola.p.x - c.x) * 0.4, y: 0 };
      const marca = this.gestos[k];
      // Marcando, ele fica parado onde viu.
      if (falta < 0.4 || (marca && g.t < marca.ate)) c.parar(this.olharDoGesto(k, olha));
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
      else if (g.t >= q.de) {
        // Escolhe o braço uma vez só; com a bandeira no alto, fica na mão em que ela já está.
        q.braco ??=
          Math.hypot(q.para.x, q.para.y) < 0.1 ? this.maos[k]! : bracoPara(c.frente, q.para);
        this.maos[k] = k === JUIZ ? "direito" : q.braco;
        const sobe = limita((g.t - q.de) / 0.3, 0, 1);
        const desce = limita((q.ate + 0.3 - g.t) / 0.3, 0, 1);
        const v = sobe * desce;
        const forca = v * v * (3 - 2 * v);
        if (!q.ambos) apontar(pose, c.rumo, q.para, forca, q.braco);
        else {
          // Um braço para cada lado do rumo, sem se cruzarem: ele corre com os dois abertos à frente.
          const f = rumoDe(q.para.x, q.para.y);
          for (const [braco, abre] of [
            ["direito", -0.35],
            ["esquerdo", 0.35],
          ] as const) {
            const r = doRumo(f + abre);
            apontar(pose, c.rumo, { x: r.x, y: r.y, z: q.para.z }, forca, braco);
          }
        }
      }
    });
    // O cartão só aparece com a mão já subindo.
    const m = this.mostrando;
    this.cartao = m && g.t - m.em > 0.22 && g.t - m.em < 1.42 ? m.cor : null;
  }

  private levarJuiz() {
    const g = this.jogo;
    const c = this.corpos[JUIZ]!;
    const ideal = this.lugarDoJuiz();
    const p = this.desviar(g.arbitro.fase === "jogo" ? this.ondeNaoAtrapalha(ideal) : ideal);
    const falta = dist(c, p);
    // Ninguém tromba nele: colado num jogador, ele sai de lado.
    for (const j of g.jogadores) {
      const d = dist(j.corpo, c);
      if (j.fora || d > 1.3 || d < 0.01) continue;
      c.empurrao.x += ((c.x - j.corpo.x) / d) * (1.3 - d) * 0.05;
      c.empurrao.y += ((c.y - j.corpo.y) / d) * (1.3 - d) * 0.05;
    }
    // Sem correr atrás de cada metro: anda, trota e só dá o pique quando fica para trás.
    if (falta < 1.2) c.parar(g.bola.p);
    else c.irPara(p, limita(0.2 + falta * 0.075 + 0.6 * this.apuro, 0.2, 1), g.bola.p);
  }
}
