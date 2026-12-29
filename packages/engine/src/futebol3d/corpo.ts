/**
 * O corpo de um jogador em 3D. Ele está sempre no meio de um movimento de verdade (um passo, uma
 * curva, um chute), e o próximo é escolhido pelo que ele quer fazer e pelo que o corpo permite: a
 * velocidade, para onde olha, onde estão os pés. É assim que ele tem peso: quem corre não vira na hora.
 */
import {
  amostrar,
  clipe,
  clipesDoTipo,
  misturarPose,
  olharDe,
  POR_QUADRO,
  type Clipe,
  type Pose,
  type TipoDeClipe,
} from "./clipes";
import { pontoDaJunta, PE_DIREITO, PE_ESQUERDO } from "./esqueleto";
import type { Bola } from "./bola";
import { PASSO } from "./bola";
import { ANDANDO, caminhada, emPe, PASSADA, quantoAnda, TROTE } from "./passo3d";
import { doRumo, gira, limita, rumoDe, volta, type V2, type V3 } from "./vetor";

export interface Fisico {
  /** Velocidade máxima (m/s). */
  maxima: number;
  /** Agilidade de 0 a 1: curvas, arranque e quanto ele se ajeita para o toque. */
  agil: number;
  /** Os primeiros metros, de 0 a 1. */
  arranque?: number;
  altura: number;
}

/** Onde o pé está no primeiro quadro de cada clipe, para emendar os passos. */
const pesNoComeco = new WeakMap<Clipe, [V3, V3]>();
const rascunho: Pose = new Float32Array(POR_QUADRO);
function pes(c: Clipe): [V3, V3] {
  let r = pesNoComeco.get(c);
  if (!r) {
    amostrar(c, 0, rascunho);
    r = [pontoDaJunta(rascunho, PE_ESQUERDO), pontoDaJunta(rascunho, PE_DIREITO)];
    pesNoComeco.set(c, r);
  }
  return r;
}

const DE_MOVIMENTO = () => clipesDoTipo("movimento").filter((c) => !/todo/.test(c.nome));
let movimentos: Clipe[] | null = null;
let comABola: Clipe[] | null = null;
const comBola = new Map<string, Clipe[]>();
export function clipesComToque(tipos: readonly TipoDeClipe[]): Clipe[] {
  const chave = tipos.join();
  let l = comBola.get(chave);
  if (!l) {
    l = clipesDoTipo(...tipos).filter((c) => c.toque && !/throw/.test(c.nome));
    comBola.set(chave, l);
  }
  return l;
}

/** Um jeito de tocar na bola: o clipe, o ajuste até ela e quão natural fica (menor é melhor). */
export interface JeitoDeTocar {
  clipe: Clipe;
  rumo: number;
  escala: number;
  taxa: number;
  /** Quanto o corpo precisa se deslocar além do clipe para chegar na bola. */
  ajuste: V2;
  /** Segundos até o toque. */
  tempo: number;
  custo: number;
  /** Direção em que a bola sai naturalmente (rad), se o clipe tem uma. */
  saida: number | null;
  folga: number;
  /** Quanto o salto passa do gesto (m), para alcançar a bola mais em cima. */
  salto?: number;
}

export interface PedidoDeToque {
  tipos: readonly TipoDeClipe[];
  /** Para onde ele quer mandar a bola (rad), e quanto isso pesa. */
  direcao?: number;
  pesoDaDirecao?: number;
  /** Velocidade que quer ter depois do toque. */
  depois?: V2;
  /** Até quantos metros ele se ajeita para alcançar. */
  alcance?: number;
  esticado?: boolean;
  /** Ritmos permitidos do movimento. */
  ritmos?: readonly number[];
  filtro?: (c: Clipe) => boolean;
  /** Diferença de altura aceita (m). */
  altura?: number;
  /** Até que altura ele alcança saltando (m): o corpo sobe a diferença. */
  alcancaAte?: number;
}

/** Quadros que cada gesto ainda pede depois do toque, antes de ele poder sair para outra coisa. */
const RESTO: Partial<Record<TipoDeClipe, number>> = {
  conducao: 8,
  dominio: 12,
  bote: 14,
  passe: 20,
};

/** O pique do clipe mais rápido (m/s). */
const PIQUE_DOS_CLIPES = 7;

export class Corpo {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  /** O giro que leva o espaço do clipe para o campo. */
  rumo = 0;
  clipe: Clipe;
  quadro = 0;
  taxa = 1;
  escala = 1;
  readonly pose: Pose = new Float32Array(POR_QUADRO);
  private readonly deAntes: Pose = new Float32Array(POR_QUADRO);
  private fundir = 0;
  private duracaoDaFusao = 0.12;
  /** Ajuste que falta para o toque. */
  private ajuste: V2 = { x: 0, y: 0 };
  private ateOToque = 0;
  /** Quanto o salto deste gesto sobe além do normal (m). */
  private salto = 0;
  /** O que ele quer: velocidade e para onde olhar. */
  quer: V2 = { x: 0, y: 0 };
  olhar: number | null = null;
  /** Está numa ação (chute, bote, queda) e não pode trocar de passo. */
  acao: Clipe | null = null;
  /** O toque da ação ainda não aconteceu. */
  tocaEm = -1;
  deitado: "frente" | "costas" | null = null;
  empurrao: V2 = { x: 0, y: 0 };
  /** Anda com a bola nas mãos (o goleiro): os braços abraçam a bola. */
  comBola = false;
  private encara = true;
  /** Andando ou parado, sem gesto: a passada (rad), o quanto ela aparece e o quanto ele está reto. */
  passeia = false;
  private passada = 0;
  private anda = 0;
  private reto = 0;
  /** Perto do lance (0 a 1): fica de joelhos dobrados, pronto para sair. */
  alerta = 1;

  /** Quanto a chuteira agarra no gramado de hoje (1: não escorrega), e o que ele ainda desliza (m/s). */
  agarra = 1;
  private desliza: V2 = { x: 0, y: 0 };

  constructor(readonly fisico: Fisico) {
    this.clipe = clipe("templates/idleD000");
    amostrar(this.clipe, 0, this.pose);
  }

  get velocidade(): number {
    return Math.hypot(this.vx, this.vy);
  }
  /** Para onde o corpo olha agora (rad). */
  get frente(): number {
    return volta(this.rumo + olharDe(this.pose, 3));
  }
  get livre(): boolean {
    return this.acao === null && this.deitado === null;
  }

  colocar(x: number, y: number, olha: number) {
    Object.assign(this, { x, y, vx: 0, vy: 0, rumo: olha, quadro: 0, taxa: 1, escala: 1 });
    this.clipe = clipe("templates/idleD000");
    this.acao = null;
    this.deitado = null;
    this.tocaEm = -1;
    this.fundir = 0;
    this.ajuste = { x: 0, y: 0 };
    this.quer = { x: 0, y: 0 };
    this.empurrao = { x: 0, y: 0 };
    this.desliza = { x: 0, y: 0 };
    this.passeia = false;
    this.anda = 0;
    amostrar(this.clipe, 0, this.pose);
  }

  /** Parado, começa num ponto qualquer do movimento (0 a 1): sem isso o time respira junto. */
  respirar(quanto: number) {
    this.quadro = Math.floor(quanto * Math.max(0, this.clipe.fim - 2));
    amostrar(this.clipe, this.quadro, this.pose);
  }

  /** Posto no lugar já correndo: começa no meio da passada, não parado. */
  embalar(v: V2) {
    this.vx = v.x;
    this.vy = v.y;
    if (Math.hypot(v.x, v.y) < 1) return;
    this.rumo = rumoDe(v.x, v.y);
    this.quer = { ...v };
    this.escolherPasso();
    this.fundir = 0;
    amostrar(this.clipe, 0, this.pose);
  }

  /** Um ponto do espaço do corpo no campo. */
  noCampo(p: V3): V3 {
    const k = this.fisico.altura / 1.83;
    const g = gira(p.x, p.y, this.rumo);
    return { x: this.x + g.x * k, y: this.y + g.y * k, z: p.z * k };
  }
  junta(j: number, x = 0, y = 0, z = 0): V3 {
    return this.noCampo(pontoDaJunta(this.pose, j, x, y, z));
  }

  comecar(c: Clipe, rumo: number, escala = 1, taxa = 1, fusao = 0.12) {
    this.passeia = false;
    this.deAntes.set(this.pose);
    // A pose antiga passa para o espaço do clipe novo (só o giro do quadril depende do rumo).
    const d = (this.rumo - rumo) / 2;
    const [s, k] = [Math.sin(d), Math.cos(d)];
    const [x, y, z, w] = [this.pose[3]!, this.pose[4]!, this.pose[5]!, this.pose[6]!];
    this.deAntes[3] = k * x - s * y;
    this.deAntes[4] = k * y + s * x;
    this.deAntes[5] = k * z + s * w;
    this.deAntes[6] = k * w - s * z;
    // A pose da tela troca de espaço junto: senão o corpo aparece um quadro virado no rumo antigo.
    this.pose.set(this.deAntes);
    this.clipe = c;
    this.rumo = rumo;
    this.quadro = 0;
    this.escala = escala;
    this.taxa = taxa;
    this.fundir = 1;
    this.duracaoDaFusao = fusao;
    this.ajuste = { x: 0, y: 0 };
    this.ateOToque = 0;
    this.salto = 0;
    this.deitado = null;
  }

  /**
   * A velocidade como os clipes a conhecem. O mais rápido deles não chega ao pique de um velocista (a
   * passada é que alonga): sem este teto, nenhum servia e ele travava no meio da corrida.
   */
  private get noClipe(): number {
    return Math.min(this.velocidade, PIQUE_DOS_CLIPES);
  }

  /** O rumo em que um clipe começa, a partir de como o corpo está. */
  rumoPara(c: Clipe): number {
    const v0 = Math.hypot(c.vx0, c.vy0);
    if (v0 > 1.4 && this.velocidade > 0.9) return rumoDe(this.vx, this.vy);
    return volta(this.frente - c.olha0);
  }

  /** O melhor jeito de tocar na bola agora, ou `null` se nenhum chega nela. */
  jeitoDeTocar(bola: Pick<Bola, "v" | "prever">, pedido: PedidoDeToque): JeitoDeTocar | null {
    const {
      tipos,
      direcao,
      pesoDaDirecao = 1,
      depois,
      alcance = 0.5,
      esticado = false,
      ritmos = [1],
      filtro,
      altura = 0.3,
      alcancaAte = 0,
    } = pedido;
    let melhor: JeitoDeTocar | null = null;
    const v = this.velocidade;
    const vc = this.noClipe;
    const frente = this.frente;
    for (const c of clipesComToque(tipos)) {
      if (c.esticado && !esticado) continue;
      if (filtro && !filtro(c)) continue;
      const v0 = Math.hypot(c.vx0, c.vy0);
      if (Math.abs(v0 - vc) > 3) continue;
      const rumo = this.rumoPara(c);
      const torto = Math.abs(volta(frente - rumo - c.olha0));
      if (torto > 1.25) continue;
      const toque = c.toque!;
      const escala = v0 > 1.4 ? limita(v / v0, 0.75, 1.3) : 1;
      const q = toque.quadro * POR_QUADRO;
      const rx = c.poses[q]! * escala + (toque.x - c.poses[q]!);
      const ry = c.poses[q + 1]! * escala + (toque.y - c.poses[q + 1]!);
      const g = gira(rx, ry, rumo);
      for (const taxa of ritmos) {
        const tempo = toque.quadro / 100 / taxa;
        const b = bola.prever(tempo);
        let dz = Math.abs(b.z - toque.z);
        let salto = 0;
        if (alcancaAte) {
          // Saltando, ele leva a testa até a bola: mais alto do que o gesto, até onde alcança.
          if (b.z > alcancaAte || b.z < toque.z - 0.22) continue;
          salto = Math.max(-0.05, b.z - toque.z);
          dz = Math.abs(b.z - toque.z - salto);
        } else if (dz > altura) continue;
        const ajuste = { x: b.x - this.x - g.x, y: b.y - this.y - g.y };
        const folga = Math.hypot(ajuste.x, ajuste.y);
        const limite = alcance * limita(tempo / 0.16, 0.35, 1.4) * (0.75 + 0.5 * this.fisico.agil);
        if (folga > limite || folga > 0.12 + 4.2 * tempo) continue;
        let custo =
          folga * 1.6 +
          dz * 1.2 +
          Math.abs(v0 - vc) * 0.22 +
          torto * 0.7 +
          Math.abs(taxa - 1) * 0.8;
        if (c.chegada && c.tipo === "dominio") {
          const vb = Math.hypot(bola.v.x, bola.v.y);
          if (vb > 2.5) {
            const vem = volta(rumo + rumoDe(c.chegada.x, c.chegada.y));
            custo += Math.abs(volta(vem - rumoDe(bola.v.x, bola.v.y))) * 0.45;
          }
        }
        const saida = c.saida ? volta(rumo + rumoDe(c.saida.x, c.saida.y)) : null;
        if (direcao !== undefined && saida !== null)
          custo += Math.abs(volta(saida - direcao)) * 1.5 * pesoDaDirecao;
        if (depois) {
          const s = gira(c.vx1 * escala, c.vy1 * escala, rumo);
          custo += Math.hypot(s.x - depois.x, s.y - depois.y) * 0.2;
          const fim = volta(rumo + c.olha1);
          const vd = Math.hypot(depois.x, depois.y);
          if (vd > 0.5) custo += Math.abs(volta(fim - rumoDe(depois.x, depois.y))) * 0.35;
        }
        if (c.esticado) custo += 0.7;
        custo += tempo * 0.35;
        if (!melhor || custo < melhor.custo)
          melhor = { clipe: c, rumo, escala, taxa, ajuste, tempo, custo, saida, folga, salto };
      }
    }
    return melhor;
  }

  executar(j: JeitoDeTocar) {
    // Para tocar na bola ele firma o pé de apoio: não chega escorregando.
    this.desliza = { x: 0, y: 0 };
    this.comecar(j.clipe, j.rumo, j.escala, j.taxa, 0.09);
    this.acao = j.clipe;
    this.tocaEm = j.clipe.toque!.quadro;
    this.ajuste = { ...j.ajuste };
    this.ateOToque = j.tempo;
    this.salto = j.salto ?? 0;
  }

  /** Faz um movimento sem bola (comemorar, cair, levantar). */
  agir(c: Clipe, rumo = this.rumoPara(c), escala = 1) {
    this.comecar(c, rumo, escala, 1, 0.14);
    this.acao = c;
    this.tocaEm = -1;
  }

  /** Muda o destino do ajuste no meio do caminho (a bola desviou). */
  corrigir(falta: V2) {
    if (this.ateOToque > 0.02) this.ajuste = { ...falta };
  }
  get faltaParaTocar(): number {
    return this.tocaEm >= 0 ? this.ateOToque : -1;
  }

  /** Onde o corpo estará daqui a `t` segundos: termina o gesto e segue para onde quer ir. */
  daquiA(t: number): V2 {
    if (this.passeia) {
      // Andando, ele já está solto: muda de passo na hora.
      const falta = { x: this.quer.x - this.vx, y: this.quer.y - this.vy };
      const muda = Math.hypot(falta.x, falta.y) || 1;
      const ganho = Math.min(muda, (3.5 + 3 * this.fisico.agil) * t) / muda / 2;
      return {
        x: this.x + (this.vx + falta.x * ganho) * t,
        y: this.y + (this.vy + falta.y * ganho) * t,
      };
    }
    const c = this.clipe;
    const o = Math.floor(this.quadro) * POR_QUADRO;
    const f = c.fim * POR_QUADRO;
    const v = gira(c.vx1 * this.escala * this.taxa, c.vy1 * this.escala * this.taxa, this.rumo);
    const falta = { x: this.quer.x - v.x, y: this.quer.y - v.y };
    const muda = Math.hypot(falta.x, falta.y) || 1;
    const inteiro = Math.max(0, (c.fim - this.quadro) / 100 / this.taxa);
    // Se quer outra coisa, ele larga o gesto logo depois do toque (veja `jaTocou`).
    const resta = c.toque && muda > 1.2 ? Math.min(inteiro, (RESTO[c.tipo] ?? 999) / 100) : inteiro;
    const parte = inteiro > 0 ? Math.min(1, Math.min(t, resta) / inteiro) : 0;
    const anda = gira(
      (c.poses[f]! - c.poses[o]!) * this.escala * parte,
      (c.poses[f + 1]! - c.poses[o + 1]!) * this.escala * parte,
      this.rumo,
    );
    const depois = Math.max(0, t - resta);
    // Embala aos poucos; freia bem mais rápido.
    const freia = Math.hypot(this.quer.x, this.quer.y) < Math.hypot(v.x, v.y);
    const ganho =
      Math.min(muda, (freia ? 14 : 3.5 + 3 * this.fisico.agil) * depois) / muda / (freia ? 1.3 : 2);
    return {
      x: this.x + anda.x + (v.x + falta.x * ganho) * depois,
      y: this.y + anda.y + (v.y + falta.y * ganho) * depois,
    };
  }

  /** Longe do lance ele freia e vira aos poucos, sem se abaixar; perto da bola, na hora. */
  private semPressa(x: number, y: number): V2 {
    const v = this.velocidade;
    const quer = Math.hypot(x, y);
    if (this.alerta >= 1 || v < 2.2) return { x, y };
    const ia = rumoDe(this.vx, this.vy);
    const gira = 1 + 2.2 * this.alerta;
    const rumo = ia + (quer > 0.4 ? limita(volta(rumoDe(x, y) - ia), -gira, gira) : 0);
    const d = doRumo(rumo);
    const vai = Math.max(quer, v - 2.3 - 4 * this.alerta);
    return { x: d.x * vai, y: d.y * vai };
  }

  private escolherPasso() {
    movimentos ??= DE_MOVIMENTO();
    comABola ??= clipesDoTipo("especial").filter(
      (c) => /holdball/.test(c.nome) && !/stand_up|back_to_front/.test(c.nome),
    );
    const v = this.velocidade;
    const vc = this.noClipe;
    const frente = this.frente;
    const querV = Math.hypot(this.quer.x, this.quer.y);
    // Ninguém chega à velocidade máxima em dois passos.
    const teto = v + 1 + 1.3 * (this.fisico.arranque ?? this.fisico.agil);
    const freio = v > 2.5 && querV > teto ? teto / querV : 1;
    const quer = this.comBola
      ? { x: this.quer.x * freio, y: this.quer.y * freio }
      : this.semPressa(this.quer.x * freio, this.quer.y * freio);
    const olhar = this.olhar ?? (querV > 0.4 ? rumoDe(this.quer.x, this.quer.y) : frente);
    const pe = [pontoDaJunta(this.pose, PE_ESQUERDO), pontoDaJunta(this.pose, PE_DIREITO)] as const;
    let melhor: Clipe | null = null;
    let menor = Infinity;
    let rumoDoMelhor = 0;
    let escala = 1;
    for (const c of this.comBola ? comABola : movimentos) {
      const v0 = Math.hypot(c.vx0, c.vy0);
      if (Math.abs(v0 - vc) > 3.2) continue;
      const rumo = this.rumoPara(c);
      const v1 = Math.hypot(c.vx1, c.vy1);
      // Quem corre mais que o clipe alonga a passada.
      const k = v1 > 1.5 && querV > 1 ? limita((querV * freio) / v1, 0.84, 1.36) : 1;
      let saida = gira(c.vx1 * k, c.vy1 * k, rumo);
      if (v > 2 && v1 > 2 && querV > 2) {
        // A curva pequena ele faz correndo, sem trocar para um passo que freia.
        const erro = volta(rumoDe(quer.x, quer.y) - rumoDe(saida.x, saida.y));
        saida = gira(saida.x, saida.y, limita(erro, -0.4, 0.4));
      }
      const giro = this.rumo - rumo;
      const base = pes(c);
      const a = gira(pe[0].x, pe[0].y, giro);
      const b = gira(pe[1].x, pe[1].y, giro);
      const passada =
        Math.hypot(a.x - base[0].x, a.y - base[0].y) + Math.hypot(b.x - base[1].x, b.y - base[1].y);
      const custo =
        Math.abs(v0 * k - v) * 0.8 +
        Math.abs(volta(frente - rumo - c.olha0)) * 1.8 +
        Math.hypot(saida.x - quer.x, saida.y - quer.y) * 1.0 +
        Math.abs(volta(rumo + c.olha1 - olhar)) * (this.olhar === null ? 0.7 : 1.5) +
        passada * 1.3 +
        Math.max(0, c.fim - 26) * 0.012;
      if (custo < menor) {
        menor = custo;
        melhor = c;
        rumoDoMelhor = rumo;
        escala = k;
      }
    }
    const c =
      melhor ??
      clipe(this.comBola ? "movement_special/idle/special/000_holdball" : "templates/idleD000");
    if (!melhor) rumoDoMelhor = frente;
    if (this.agarra < 1 && v > 3) {
      // O pé não agarra: na freada e na virada, parte da velocidade de antes ainda leva o corpo.
      const s = gira(c.vx1 * escala, c.vy1 * escala, rumoDoMelhor);
      const [dx, dy] = [this.vx - s.x, this.vy - s.y];
      const k = (1 - this.agarra) * (1.5 - 0.9 * this.fisico.agil);
      if (Math.hypot(dx, dy) > 2) this.desliza = { x: dx * k, y: dy * k };
    }
    this.comecar(c, rumoDoMelhor, Math.sqrt(escala), Math.sqrt(escala), 0.1);
  }

  /**
   * Um passo de `h` segundos (perto de 10 ms). Devolve `true` no instante do toque. O tempo do passo
   * é o da tela: arredondado para 10 ms, o corpo corria mais do que devia, passava do lugar e voltava.
   */
  andar(h = PASSO): boolean {
    if (this.podePassear()) {
      this.passear(h);
      return false;
    }
    if (this.passeia) this.escolherPasso();
    const n = h / PASSO;
    const f0 = this.quadro;
    const c = this.clipe;
    const f1 = Math.min(c.fim, f0 + this.taxa * n);
    const o = (f: number, k: number) => {
      const a = Math.min(c.fim - 1, Math.floor(f));
      const t = f - a;
      return c.poses[a * POR_QUADRO + k]! * (1 - t) + c.poses[(a + 1) * POR_QUADRO + k]! * t;
    };
    const d = gira(
      (o(f1, 0) - o(f0, 0)) * this.escala,
      (o(f1, 1) - o(f0, 1)) * this.escala,
      this.rumo,
    );
    // O último passo do clipe pode ser menor que um quadro inteiro: o corpo não freia por isso.
    const inteiro = f1 > f0 ? (this.taxa * n) / (f1 - f0) : 1;
    d.x *= inteiro;
    d.y *= inteiro;
    let toque = false;
    // A velocidade dele é a da passada; o ajuste para o pé achar a bola desloca, mas não embala.
    const segue = 1 - 0.65 ** n;
    this.vx += (d.x / h - this.vx) * segue;
    this.vy += (d.y / h - this.vy) * segue;
    if (this.ateOToque > 0) {
      const parte = Math.min(1, h / this.ateOToque);
      d.x += this.ajuste.x * parte;
      d.y += this.ajuste.y * parte;
      this.ajuste.x *= 1 - parte;
      this.ajuste.y *= 1 - parte;
      this.ateOToque -= h;
    }
    this.x += d.x + this.empurrao.x * n;
    this.y += d.y + this.empurrao.y * n;
    if (this.agarra < 1) {
      this.x += this.desliza.x * h;
      this.y += this.desliza.y * h;
      this.desliza.x *= 0.96 ** n;
      this.desliza.y *= 0.96 ** n;
    }
    this.empurrao.x *= 0.8 ** n;
    this.empurrao.y *= 0.8 ** n;
    this.quadro = f1;
    if (this.tocaEm >= 0 && f1 >= this.tocaEm) {
      this.tocaEm = -1;
      toque = true;
    }
    // Correndo reto, ele faz curva aos poucos, sem trocar de passo.
    if (!this.acao) {
      const v = this.velocidade;
      const querV = Math.hypot(this.quer.x, this.quer.y);
      if (v > 1.5 && querV > 1) {
        const erro = volta(rumoDe(this.quer.x, this.quer.y) - rumoDe(d.x, d.y));
        const giro = (1.5 + 1.3 * this.fisico.agil) * limita(6 / v, 0.75, 1.6) * h;
        if (Math.abs(erro) < 1.2) this.rumo += limita(erro, -giro, giro);
      } else if (v < 0.8 && querV < 0.4 && this.olhar !== null) {
        const erro = volta(this.olhar - this.frente);
        if (Math.abs(erro) < 0.9) this.rumo += limita(erro, -2.2 * h, 2.2 * h);
      }
    }
    amostrar(c, f1, this.pose);
    if (this.salto) this.pose[2]! += this.salto * this.noAr(f1);
    if (this.fundir > 0) {
      this.fundir = Math.max(0, this.fundir - h / this.duracaoDaFusao);
      if (this.fundir > 0) {
        const t = 1 - this.fundir;
        misturarPose(this.deAntes, this.pose, t * t * (3 - 2 * t));
      }
    }
    if (f1 >= c.fim || this.jaTocou(f1)) this.acabou();
    else if (!this.acao && !this.deitado && f1 >= 9 && this.mudouDeIdeia()) this.escolherPasso();
    return toque;
  }

  /** Sem gesto nem pressa: ele anda (ou fica parado) em vez de emendar movimentos de corrida. */
  private podePassear(): boolean {
    if (!this.livre || this.comBola || this.salto > 0) return false;
    const quer = Math.hypot(this.quer.x, this.quer.y);
    return this.passeia
      ? quer <= ANDANDO && this.velocidade < TROTE + 0.2
      : quer <= ANDANDO - 0.3 && this.velocidade < TROTE;
  }

  private passear(h: number) {
    const n = h / PASSO;
    if (!this.passeia) {
      const { vx, vy } = this;
      this.comecar(clipe("templates/idleD000"), this.frente, 1, 1, 0.2);
      Object.assign(this, { vx, vy, passeia: true, anda: 0, reto: 0 });
    }
    // Muda de velocidade em meio passo.
    const [ax, ay] = [this.quer.x - this.vx, this.quer.y - this.vy];
    const falta = Math.hypot(ax, ay);
    const muda = falta > 0 ? Math.min(1, (5.5 * h) / falta) : 0;
    this.vx += ax * muda;
    this.vy += ay * muda;
    this.x += this.vx * h + this.empurrao.x * n;
    this.y += this.vy * h + this.empurrao.y * n;
    this.empurrao.x *= 0.8 ** n;
    this.empurrao.y *= 0.8 ** n;
    const c = this.clipe;
    this.quadro += this.taxa * n;
    if (this.quadro >= c.fim) this.quadro -= c.fim;
    amostrar(c, this.quadro, this.pose);
    // Vira o corpo para onde olha; sem nada para olhar, para onde anda.
    const v = this.velocidade;
    let para = this.olhar ?? (v > 0.35 ? rumoDe(this.vx, this.vy) : this.frente);
    if (this.olhar !== null && v > 0.8) {
      // Andando de lado, o quadril vai com as pernas e o tronco abre para a bola; de costas, recua.
      const anda = rumoDe(this.vx, this.vy);
      const abre = volta(this.olhar - anda);
      if (Math.abs(abre) < 2.2) para = anda + limita(abre, -0.75, 0.75);
    }
    this.rumo = volta(this.rumo + limita(volta(para - this.frente) * 0.09 * n, -3.6 * h, 3.6 * h));
    const f = doRumo(this.frente);
    const paraTras = this.vx * f.x + this.vy * f.y < -0.25;
    this.passada += v * PASSADA * h * (paraTras ? -1 : 1);
    this.anda += (quantoAnda(v) - this.anda) * (1 - 0.92 ** n);
    this.reto += (1 - 0.6 * this.alerta - this.reto) * (1 - 0.95 ** n);
    emPe(this.pose, this.reto);
    caminhada(this.pose, this.passada, this.anda, v);
    if (this.fundir > 0) {
      this.fundir = Math.max(0, this.fundir - h / this.duracaoDaFusao);
      if (this.fundir > 0) {
        const t = 1 - this.fundir;
        misturarPose(this.deAntes, this.pose, t * t * (3 - 2 * t));
      }
    }
  }

  /** A curva do salto: sobe até o toque e cai (0 no chão, 1 no ponto mais alto). */
  private noAr(f: number): number {
    const t = this.clipe.toque?.quadro ?? 0;
    if (f <= t) return Math.max(0, 1 - ((t - f) / Math.min(t, 26)) ** 2);
    return Math.max(0, 1 - ((f - t) / Math.max(6, Math.min(this.clipe.fim - t, 24))) ** 2);
  }

  /** Depois do toque, com o pé já voltando ao chão, ele não espera o resto do gesto para correr. */
  private jaTocou(f: number): boolean {
    const c = this.acao;
    if (!c?.toque || c.deita || this.tocaEm >= 0) return false;
    const resto = RESTO[c.tipo] ?? 999;
    if (f < c.toque.quadro + resto) return false;
    const s = gira(c.vx1 * this.escala, c.vy1 * this.escala, this.rumo);
    return Math.hypot(s.x - this.quer.x, s.y - this.quer.y) > 1.2;
  }

  private mudouDeIdeia(): boolean {
    const c = this.clipe;
    const s = gira(c.vx1 * this.escala * this.taxa, c.vy1 * this.escala * this.taxa, this.rumo);
    if (this.quadro <= 13 || Math.hypot(s.x - this.quer.x, s.y - this.quer.y) <= 3.6) return false;
    // Só quer ir mais rápido para o mesmo lado: termina a passada (trocar no meio dela não acelera).
    const [v, q] = [Math.hypot(s.x, s.y), Math.hypot(this.quer.x, this.quer.y)];
    return !(q > v && v > 0.5 && (s.x * this.quer.x + s.y * this.quer.y) / (v * q) > 0.75);
  }

  private acabou() {
    const c = this.clipe;
    if (this.acao && c.deita) {
      this.acao = null;
      this.deitado = c.deita;
      return;
    }
    if (this.deitado) return;
    this.acao = null;
    this.escolherPasso();
  }

  levantar(comBola = false) {
    if (!this.deitado) return;
    const nome =
      this.deitado === "frente"
        ? comBola
          ? "movement_special/idle/special/000_stand_up_from_front_holdball"
          : "movement_special/idle/special/000_stand_up_from_front"
        : "movement_special/idle/special/000_stand_up_from_back";
    const c = clipe(nome);
    const f = this.frente;
    this.deitado = null;
    this.comecar(c, volta(f - c.olha0), 1, 1.25, 0.2);
    this.acao = c;
    this.tocaEm = -1;
  }

  /** Parado, olhando para um ponto. */
  parar(olhar?: V2) {
    this.quer = { x: 0, y: 0 };
    if (olhar) this.olhar = rumoDe(olhar.x - this.x, olhar.y - this.y);
  }

  /** Vai até um ponto, freando para chegar. Devolve a distância. */
  irPara(p: V2, rapidez = 1, olhar: V2 | null = null): number {
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const d = Math.hypot(dx, dy);
    const v = Math.min(this.fisico.maxima * rapidez, d < 0.35 ? 0 : 1.6 + d * 1.5);
    this.quer = d > 0 ? { x: (dx / d) * v, y: (dy / d) * v } : { x: 0, y: 0 };
    this.olhar = olhar ? rumoDe(olhar.x - this.x, olhar.y - this.y) : null;
    // Para o lado contrário de onde olha, ele se vira e anda (de costas, ficava parado no lugar).
    if (this.olhar !== null && d > 0.5 && Math.abs(volta(rumoDe(dx, dy) - this.olhar)) > 1.9)
      this.olhar = null;
    // Correndo, olha para onde corre; devagar, para a bola. Com folga entre os dois, para o corpo não
    // ficar virando de um lado para o outro no meio do caminho.
    if (this.velocidade > 4.4) this.encara = false;
    else if (this.velocidade < 2.6) this.encara = true;
    if (!this.encara) this.olhar = null;
    return d;
  }

  /** Sobe no lugar, sem bola (a barreira). `alto`: quanto a cabeça sobe (m). */
  saltar(rumo: number, alto: number) {
    this.agir(clipe("interfere/idle/000_header_jump"), rumo);
    this.salto = alto;
  }
  /** Quanto o salto tirou os pés do chão agora (m). */
  get noSalto(): number {
    return this.salto > 0 && this.acao ? this.salto * this.noAr(this.quadro) : 0;
  }

  /** Vai até um ponto sem tirar os olhos da bola: de lado ou de costas, no passo que isso permite. */
  recuar(p: V2, rapidez: number, olhar: V2) {
    const d = Math.hypot(p.x - this.x, p.y - this.y);
    const v = Math.min(rapidez, 0.4 + d * 1.8);
    this.quer =
      d > 0 ? { x: ((p.x - this.x) / d) * v, y: ((p.y - this.y) / d) * v } : { x: 0, y: 0 };
    this.olhar = rumoDe(olhar.x - this.x, olhar.y - this.y);
    this.encara = true;
  }

  /** Quanto tempo leva para chegar a um ponto (conta o arranque e a virada). */
  tempoAte(p: V2): number {
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const d = Math.max(0, Math.hypot(dx, dy) - 0.5);
    if (d === 0) return 0;
    const n = Math.hypot(dx, dy);
    const aFavor = (this.vx * dx + this.vy * dy) / n;
    const vmax = this.fisico.maxima;
    const atraso =
      Math.max(0, (vmax - aFavor) / vmax) *
      (0.72 - 0.2 * (this.fisico.arranque ?? this.fisico.agil));
    return d / vmax + atraso;
  }

  /** Onde o clipe espera a bola no instante do toque, agora, no campo. */
  pontoDoToque(): V3 | null {
    const toque = this.clipe.toque;
    if (!toque) return null;
    const q = toque.quadro * POR_QUADRO;
    const g = gira(toque.x - this.clipe.poses[q]!, toque.y - this.clipe.poses[q + 1]!, this.rumo);
    return { x: this.x + g.x, y: this.y + g.y, z: toque.z + this.salto };
  }

  /** Onde o toque deste gesto vai acontecer, contando o caminho que o corpo ainda faz sozinho. */
  ondeTocara(): V3 | null {
    const { toque, poses } = this.clipe;
    if (!toque || this.tocaEm < 0) return null;
    const q = toque.quadro * POR_QUADRO;
    const f = Math.min(this.clipe.fim, Math.floor(this.quadro)) * POR_QUADRO;
    const g = gira(
      (poses[q]! - poses[f]!) * this.escala + toque.x - poses[q]!,
      (poses[q + 1]! - poses[f + 1]!) * this.escala + toque.y - poses[q + 1]!,
      this.rumo,
    );
    return { x: this.x + g.x, y: this.y + g.y, z: toque.z + this.salto };
  }

  direcao(): V2 {
    return doRumo(this.frente);
  }
}
