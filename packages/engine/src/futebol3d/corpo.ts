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
import { cadencia, cicloDoPe, crescer, passada, type Andamento } from "./passada3d";
import { aVontade, levarAsMaos, recolherBracos, type Jeito } from "./postura3d";
import { emPe, quantoAnda } from "./passo3d";
import { doRumo, gira, limita, mistura, rumoDe, volta, type V2, type V3 } from "./vetor";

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
  /** O quanto pesa perder velocidade no gesto (0: tanto faz). */
  embalado?: number;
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

/** O corpo sem pressa nem curva, para comparar poses. */
const NEUTRO = { desvio: 0, arranca: 0, curva: 0, baixo: 0, tronco: 0 };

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
  /** Solto, sem gesto: a passada (rad), o quanto ela aparece e o quanto ele está reto. */
  passeia = false;
  private passada = 0;
  private anda = 0;
  private reto = 0;
  /** A aceleração que o corpo mostra, na frente e na curva (m/s²), e o quanto o tronco virou. */
  private arranca = 0;
  private curva = 0;
  private tronco = 0;
  private pescoco = 0;
  /** A aceleração de agora (m/s²), e a rapidez com que a inclinação e o giro estão mudando. */
  private forca: V2 = { x: 0, y: 0 };
  private readonly embaloDe = { arranca: 0, curva: 0, tronco: 0, pescoco: 0 };
  /** Leva um valor do corpo até `alvo` sem passar dele: `rapidez` é a frequência do pêndulo (rad/s). */
  private pesar(o: keyof typeof this.embaloDe, alvo: number, h: number, rapidez = 9) {
    const w = this.embaloDe;
    w[o] += (rapidez * rapidez * (alvo - this[o]) - 2 * rapidez * w[o]) * h;
    this[o] += w[o] * h;
  }
  /** Como ele espera, parado longe do lance, e há quanto tempo (s). */
  jeito: Jeito = "solto";
  private relogio = 0;
  /** O jeito de correr dele (-1 a 1) e o tamanho do passo: ninguém corre igual a ninguém. */
  estilo = 0;
  /** Começa a andar noutro ponto da passada (0 a 1): sem isso uma fila marcha junto. */
  noPasso(quanto: number) {
    this.passada = quanto * 2 * Math.PI;
  }
  /** Para onde ele olha sem virar o corpo (rad): correndo, a cabeça vai na bola. */
  vista: number | null = null;
  /** O goleiro que se abre na frente de quem vai chutar, e quanto já se abriu (0 a 1). */
  cresce = false;
  aberto = 0;
  /** O toque dado na própria passada: quanto falta, com que pé e onde a bola vai estar. */
  private passo: { falta: number; total: number; pe: 0 | 1; onde: V3 } | null = null;
  /** A finta de corpo em andamento: finge que vai para `lado` (1 esquerda, -1 direita). */
  private finta: { lado: number; t: number; dura: number; pedala: boolean } | null = null;
  /** Joga o corpo para um lado; pedalando, o pé passa por cima da bola. */
  gingar(lado: number, dura: number, pedala = false) {
    this.finta = { lado, t: 0, dura, pedala };
  }
  /** De que lado (1 esquerda, -1 direita) e quanto o rival encosta nele; o jogo avisa. */
  encosta = 0;
  private ombro = 0;
  /**
   * O pé cravado de quem volta para o lado de onde veio: ele freia, finca o pé de fora à frente do corpo,
   * gira em cima dele e sai empurrando o chão. `onde` é no campo: o pé não se mexe enquanto o corpo gira.
   */
  private crava: { pe: 0 | 1; gira: number; onde: V2; t: number } | null = null;
  get cravando(): boolean {
    return this.crava !== null;
  }
  get gingando(): boolean {
    return this.finta !== null;
  }
  /** Perto do lance (0 a 1): fica de joelhos dobrados, pronto para sair. */
  alerta = 1;

  /** Quer o braço junto do corpo (0 a 1): na frente do chute e na matada. Chega lá aos poucos. */
  guarda = 0;
  /** O quanto o braço já está recolhido agora. */
  private recolhido = 0;
  /** Está longe do lance: o jogo avisa. */
  longe = false;
  private pulou = false;

  /** Quanto a chuteira agarra no gramado de hoje (1: não escorrega). */
  agarra = 1;
  /** Está na mão da pessoa: o corpo responde na hora, sem o instante de quem ainda está pensando. */
  atento = false;
  /**
   * O quanto ele é solto (0 a 1,35). O craque ágil arranca, freia e vira como se não pesasse; até o bom
   * jogador isso quase não aparece, e no comum não existe. Quem está na mão da pessoa responde mais: entre
   * o olho dela e o botão já se perde um tempo que a máquina não perde.
   */
  private get solto(): number {
    const agil = limita((this.fisico.agil - 0.55) / 0.45, 0, 1) ** 1.3;
    return this.atento ? agil + 0.35 : 0.5 * agil;
  }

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
    this.passeia = false;
    this.passo = null;
    this.crava = null;
    this.anda = this.arranca = this.curva = this.tronco = this.pescoco = 0;
    this.forca = { x: 0, y: 0 };
    Object.assign(this.embaloDe, { arranca: 0, curva: 0, tronco: 0, pescoco: 0 });
    amostrar(this.clipe, 0, this.pose);
  }

  /** Parado, começa num ponto qualquer do movimento (0 a 1): sem isso o time respira junto. */
  respirar(quanto: number) {
    this.quadro = Math.floor(quanto * Math.max(0, this.clipe.fim - 2));
    this.relogio = quanto * 20;
    amostrar(this.clipe, this.quadro, this.pose);
  }

  /** Posto no lugar já correndo: começa no meio da passada, não parado. */
  embalar(v: V2) {
    this.vx = v.x;
    this.vy = v.y;
    if (Math.hypot(v.x, v.y) < 1) return;
    this.rumo = rumoDe(v.x, v.y);
    this.quer = { ...v };
    this.acao = null;
    this.soltar(0);
    this.anda = 1;
    this.posar();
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

  /** Estica (ou dobra) os braços até a luva encostar na bola, que está em `bola` no campo. */
  levarAsMaos(bola: V3, k: number) {
    const f = this.fisico.altura / 1.83;
    const g = gira(bola.x - this.x, bola.y - this.y, -this.rumo);
    levarAsMaos(this.pose, { x: g.x / f, y: g.y / f, z: bola.z / f }, k);
  }

  comecar(c: Clipe, rumo: number, escala = 1, taxa = 1, fusao = 0.12) {
    this.passeia = false;
    this.passo = null;
    this.crava = null;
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
      embalado = 0,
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
        else if (c.tipo === "defesa") {
          // O goleiro acerta a altura do pulo pela da bola.
          salto = limita(b.z - toque.z, -0.04, 0.3);
          dz = Math.abs(b.z - toque.z - salto);
        }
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
          custo += embalado * Math.max(0, Math.min(v, vd) - Math.hypot(s.x, s.y) - 1);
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
    this.comecar(j.clipe, j.rumo, j.escala, j.taxa, 0.1);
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
    const p = { x: this.x, y: this.y, vx: this.vx, vy: this.vy };
    let resta = 0;
    if (!this.passeia) {
      const c = this.clipe;
      const o = Math.floor(this.quadro) * POR_QUADRO;
      const f = c.fim * POR_QUADRO;
      const v = gira(c.vx1 * this.escala * this.taxa, c.vy1 * this.escala * this.taxa, this.rumo);
      const muda = Math.hypot(this.quer.x - v.x, this.quer.y - v.y);
      const inteiro = Math.max(0, (c.fim - this.quadro) / 100 / this.taxa);
      // Se quer outra coisa, ele larga o gesto logo depois do toque (veja `jaTocou`).
      resta = c.toque && muda > 1.2 ? Math.min(inteiro, (RESTO[c.tipo] ?? 999) / 100) : inteiro;
      const parte = inteiro > 0 ? Math.min(1, Math.min(t, resta) / inteiro) : 0;
      const anda = gira(
        (c.poses[f]! - c.poses[o]!) * this.escala * parte,
        (c.poses[f + 1]! - c.poses[o + 1]!) * this.escala * parte,
        this.rumo,
      );
      Object.assign(p, { x: p.x + anda.x, y: p.y + anda.y, vx: v.x, vy: v.y });
    }
    const n = Math.ceil(Math.max(0, t - resta) / 0.06);
    const h = n ? (t - resta) / n : 0;
    const f = this.passeia ? { ...this.forca } : { x: 0, y: 0 };
    const pega = 1 - Math.exp(-h / this.demora);
    for (let k = 0; k < n; k++) {
      const a = this.embalo(p.vx, p.vy);
      f.x += (a.x - f.x) * pega;
      f.y += (a.y - f.y) * pega;
      p.vx += f.x * h;
      p.vy += f.y * h;
      p.x += p.vx * h;
      p.y += p.vy * h;
    }
    return { x: p.x, y: p.y };
  }

  /**
   * A aceleração que o corpo dá para sair da velocidade (vx, vy) e chegar à que ele quer (m/s²). Arrancar
   * é forte parado e fraco perto do pique; frear e virar pedem chão. Quem quer voltar freia, vira e sai:
   * ninguém troca de direção na hora.
   */
  private embalo(vx: number, vy: number): V2 & { frente: number; lado: number } {
    const { maxima, agil, arranque = agil } = this.fisico;
    const v = Math.hypot(vx, vy);
    const querV = Math.hypot(this.quer.x, this.quer.y);
    const teto = querV > maxima ? maxima / querV : 1;
    const qx = this.quer.x * teto;
    const qy = this.quer.y * teto;
    const solto = this.solto;
    const forca =
      (5.6 + 4.2 * arranque) *
      (1 + 0.45 * solto) *
      Math.max(0.3 + 0.15 * solto, 1 - (0.57 - 0.14 * solto) * (v / maxima)) *
      (0.5 + 0.5 * this.agarra);
    if (v < 0.6) {
      const dx = qx - vx;
      const dy = qy - vy;
      const d = Math.hypot(dx, dy) || 1;
      const a = Math.min(forca * (this.crava ? 1.15 : 1), d / (0.09 - 0.03 * solto));
      return { x: (dx / d) * a, y: (dy / d) * a, frente: a, lado: 0 };
    }
    const ux = vx / v;
    const uy = vy / v;
    const aFavor = qx * ux + qy * uy;
    const deLado = qy * ux - qx * uy;
    // A curva aberta não custa velocidade; a fechada, sim.
    const erro = Math.abs(Math.atan2(deLado, aFavor));
    const custa = limita((erro - 0.4) / 0.9, 0, 1);
    const alvo = querV * teto * (1 - custa) + aFavor * custa;
    // Longe do lance ele freia sem pressa; no lance, crava o pé.
    // (Com o pé fincado ele freia e sai com mais força.)
    const finca = this.crava ? 1.25 : 1;
    const freio =
      (5 + 2 * this.alerta + 2.6 * agil * this.alerta) * (1 + 0.75 * solto) * this.agarra * finca;
    const vira = (5.6 + 1.6 * this.alerta + 4.4 * agil) * (1 + 0.9 * solto) * this.agarra;
    const pressa = 1 - 0.3 * solto;
    const frente = limita((alvo - v) / (0.11 * pressa), -freio, forca);
    const lado = limita(deLado / (0.13 * pressa), -vira, vira);
    return { x: ux * frente - uy * lado, y: uy * frente + ux * lado, frente, lado };
  }

  /** Quanto o músculo leva para mudar a força (s): no corpo solto, quase nada. */
  private get demora(): number {
    return 0.06 - 0.03 * Math.min(1, this.solto);
  }

  /** Com a bola nas mãos, o goleiro anda com os gestos que a abraçam. */
  private escolherPasso() {
    comABola ??= clipesDoTipo("especial").filter(
      (c) => /holdball/.test(c.nome) && !/stand_up|back_to_front/.test(c.nome),
    );
    const v = this.velocidade;
    const vc = this.noClipe;
    const { frente, quer } = this;
    const querV = Math.hypot(quer.x, quer.y);
    const olhar = this.olhar ?? (querV > 0.4 ? rumoDe(quer.x, quer.y) : frente);
    const pe = [pontoDaJunta(this.pose, PE_ESQUERDO), pontoDaJunta(this.pose, PE_DIREITO)] as const;
    let melhor: Clipe | null = null;
    let menor = Infinity;
    let rumoDoMelhor = 0;
    let escala = 1;
    for (const c of comABola) {
      const v0 = Math.hypot(c.vx0, c.vy0);
      if (Math.abs(v0 - vc) > 3.2) continue;
      const rumo = this.rumoPara(c);
      const v1 = Math.hypot(c.vx1, c.vy1);
      const k = v1 > 1.5 && querV > 1 ? limita(querV / v1, 0.84, 1.36) : 1;
      const saida = gira(c.vx1 * k, c.vy1 * k, rumo);
      const giro = this.rumo - rumo;
      const base = pes(c);
      const a = gira(pe[0].x, pe[0].y, giro);
      const b = gira(pe[1].x, pe[1].y, giro);
      const passada =
        Math.hypot(a.x - base[0].x, a.y - base[0].y) + Math.hypot(b.x - base[1].x, b.y - base[1].y);
      const custo =
        Math.abs(v0 * k - v) * 0.8 +
        Math.abs(volta(frente - rumo - c.olha0)) * 1.8 +
        Math.hypot(saida.x - quer.x, saida.y - quer.y) +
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
    if (!melhor) rumoDoMelhor = frente;
    this.comecar(
      melhor ?? clipe("movement_special/idle/special/000_holdball"),
      rumoDoMelhor,
      Math.sqrt(escala),
      Math.sqrt(escala),
      0.1,
    );
  }

  /**
   * Um passo de `h` segundos (perto de 10 ms). Devolve `true` no instante do toque. O tempo do passo
   * é o da tela: arredondado para 10 ms, o corpo corria mais do que devia, passava do lugar e voltava.
   */
  andar(h = PASSO): boolean {
    if (this.livre && !this.comBola) return this.passear(h);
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

  /** Larga o gesto e volta a correr (ou a ficar parado), com a perna que estiver na frente. */
  private soltar(fusao = 0.17) {
    const { vx, vy } = this;
    const antes = [
      pontoDaJunta(this.pose, PE_ESQUERDO),
      pontoDaJunta(this.pose, PE_DIREITO),
    ] as const;
    const f = this.frente;
    const giro = this.rumo - f;
    const [a, b] = antes.map((p) => gira(p.x, p.y, giro)) as [V2, V2];
    this.comecar(clipe("templates/idleD000"), f, 1, 1, fusao);
    if (fusao === 0) this.fundir = 0;
    Object.assign(this, { vx, vy, passeia: true, forca: { x: 0, y: 0 } });
    this.reto = 0;
    const v = this.velocidade;
    this.anda = quantoAnda(v);
    // A fase em que os pés estão mais perto de onde já estavam.
    let menor = Infinity;
    for (let k = 0; k < 12; k++) {
      const fase = (k * Math.PI) / 6;
      amostrar(this.clipe, 0, rascunho);
      passada(rascunho, { ...NEUTRO, fase, v, k: 1 });
      const e = pontoDaJunta(rascunho, PE_ESQUERDO);
      const d = pontoDaJunta(rascunho, PE_DIREITO);
      const x =
        Math.hypot(e.x - a.x, e.y - a.y, e.z - antes[0].z) +
        Math.hypot(d.x - b.x, d.y - b.y, d.z - antes[1].z);
      if (x < menor) {
        menor = x;
        this.passada = fase;
      }
    }
  }

  /** Solto: a velocidade muda aos poucos e as pernas acompanham. Devolve `true` no toque da passada. */
  private passear(h: number): boolean {
    const n = h / PASSO;
    if (!this.passeia) this.soltar();
    this.verSeCrava(h);
    const a = this.embalo(this.vx, this.vy);
    // O músculo leva um instante para mudar a força: a aceleração não salta de um lado para o outro.
    const pega = 1 - Math.exp(-h / this.demora);
    this.forca.x += (a.x - this.forca.x) * pega;
    this.forca.y += (a.y - this.forca.y) * pega;
    this.vx += this.forca.x * h;
    this.vy += this.forca.y * h;
    this.x += this.vx * h + this.empurrao.x * n;
    this.y += this.vy * h + this.empurrao.y * n;
    this.empurrao.x *= 0.8 ** n;
    this.empurrao.y *= 0.8 ** n;
    const c = this.clipe;
    this.quadro += this.taxa * n;
    if (this.quadro >= c.fim) this.quadro -= c.fim;
    const v = this.velocidade;
    const anda = v > 0.35 ? rumoDe(this.vx, this.vy) : this.frente;
    // Vira o corpo para onde olha; sem nada para olhar, para onde vai.
    let para = this.olhar ?? anda;
    if (this.olhar !== null && v > 0.8) {
      // De lado, o quadril vai com as pernas e o tronco abre para a bola; de costas, recua.
      const abre = volta(this.olhar - anda);
      const ate = mistura(0.8, 0.45, limita((v - 2.5) / 3, 0, 1));
      if (Math.abs(abre) < 2.2) para = anda + limita(abre, -ate, ate);
      else para = this.olhar;
    }
    const crava = this.crava;
    const solto = this.solto;
    const giro = (crava ? 8.5 : 4 + 3.5 * limita(v / 4, 0, 1)) * (1 + 0.8 * solto) * h;
    let falta = volta(para - this.frente);
    if (crava) {
      // Gira em cima do pé, para o lado que ele fincou, até olhar para onde vai sair.
      falta = volta(rumoDe(this.quer.x, this.quer.y) - this.frente);
      if (falta * crava.gira < -1.2) falta += crava.gira * 2 * Math.PI;
    }
    const virou = limita(
      falta * (crava ? 0.16 : 0.09 + 0.09 * limita(v / 4, 0, 1)) * (1 + 0.5 * solto) * n,
      -giro,
      giro,
    );
    this.rumo = volta(this.rumo + virou);
    // Quem vira parado troca os pés: ninguém roda no lugar como um boneco.
    const mexe = Math.max(v, Math.min(1.1, (Math.abs(virou) / h) * 0.5));
    this.passada += cadencia(mexe) * (1 + 0.03 * this.estilo) * h;
    if (this.passada > 2 * Math.PI) this.passada -= 2 * Math.PI;
    this.relogio += h;
    // O corpo tem peso: a inclinação chega aos poucos e sem balançar, como um pêndulo bem amortecido.
    const vv = Math.max(v, 0.5);
    const [ux, uy] = v > 0.3 ? [this.vx / vv, this.vy / vv] : [Math.sin(anda), -Math.cos(anda)];
    this.pesar("arranca", this.forca.x * ux + this.forca.y * uy, h);
    this.pesar("curva", this.forca.y * ux - this.forca.x * uy, h);
    this.anda += (quantoAnda(mexe) - this.anda) * (1 - 0.88 ** n);
    this.reto += (1 - 0.6 * this.alerta - this.reto) * (1 - 0.95 ** n);
    const vira = this.vista === null ? 0 : limita(volta(this.vista - this.frente), -1.15, 1.15);
    // Correndo, os ombros seguem o corpo e quem procura a bola é a cabeça.
    const ombros = mistura(0.5, 0.16, limita((v - 1.5) / 3, 0, 1));
    this.pesar("tronco", vira * ombros, h, 7);
    this.pesar("pescoco", vira * (0.95 - ombros), h, 10);
    this.aberto += ((this.cresce ? 1 : 0) - this.aberto) * (1 - 0.9 ** n);
    this.ombro += (this.encosta - this.ombro) * (1 - 0.88 ** n);
    if (this.finta && (this.finta.t += h) >= this.finta.dura) this.finta = null;
    let toque = false;
    if (this.passo) {
      const antes = this.passo.falta;
      this.passo.falta -= h;
      toque = antes > 0 && this.passo.falta <= 0;
      if (this.passo.falta < -0.12) this.passo = null;
    }
    // Longe da bola a pose sai a cada dois passos (50 por segundo): na tela não muda, e poupa conta.
    this.pulou = this.longe && !this.pulou && !this.fundir && !this.passo;
    if (this.pulou) return toque;
    this.posar();
    if (this.fundir > 0) {
      this.fundir = Math.max(0, this.fundir - h / this.duracaoDaFusao);
      if (this.fundir > 0) {
        const t = 1 - this.fundir;
        misturarPose(this.deAntes, this.pose, t * t * (3 - 2 * t));
      }
    }
    return toque;
  }

  /** Querendo voltar, crava o pé no fim da freada; solta quando já saiu para o outro lado. */
  private verSeCrava(h: number) {
    const v = this.velocidade;
    const q = Math.hypot(this.quer.x, this.quer.y);
    const c = this.crava;
    if (c) {
      c.t += h;
      const a = q > 0.5 ? (this.vx * this.quer.x + this.vy * this.quer.y) / q : 0;
      const longe = Math.hypot(c.onde.x - this.x, c.onde.y - this.y);
      const saiu = a > 1.3 || q <= 0.5 || (c.t > 0.2 && longe > 0.62) || c.t > 0.75;
      if (!saiu) return;
      // O pé que empurrou fica para trás, e a passada recomeça dali.
      this.crava = null;
      this.passada = 2 * Math.PI * ((c.pe ? 0.8 : 0.3) % 1);
      this.misturarDaqui(0.16);
      return;
    }
    if (q < 2 || v < 1.3 || v > 2.9 || this.passo || this.fundir > 0.5) return;
    const volta_ = volta(rumoDe(this.quer.x, this.quer.y) - rumoDe(this.vx, this.vy));
    if (Math.abs(volta_) < 1.95) return;
    // Só quem vinha de frente: quem recua já está olhando para lá.
    const anda = rumoDe(this.vx, this.vy);
    if (Math.abs(volta(anda - this.frente)) > 1) return;
    // Quase meia-volta: gira para o lado do pé que está para pousar.
    const pousa = cicloDoPe(this.passada, 0) > cicloDoPe(this.passada, 1) ? 0 : 1;
    const gira_ = Math.abs(volta_) > 2.7 ? (pousa ? 1 : -1) : Math.sign(volta_);
    const pe = gira_ > 0 ? 1 : 0;
    const f = doRumo(anda);
    // Onde o corpo vai parar, e mais um passo curto à frente; do lado de fora do giro.
    const la = (v * v) / 22 + 0.3;
    const fora = -gira_ * 0.13;
    const esq = { x: -f.y, y: f.x };
    this.crava = {
      pe,
      gira: gira_,
      onde: { x: this.x + f.x * la + esq.x * fora, y: this.y + f.y * la + esq.y * fora },
      t: 0,
    };
    this.misturarDaqui(0.14);
  }

  /** A pose de agora passa aos poucos para a que vier. */
  private misturarDaqui(dura: number) {
    this.deAntes.set(this.pose);
    this.fundir = 1;
    this.duracaoDaFusao = dura;
  }

  /** Põe na pose a passada de agora. */
  private posar() {
    amostrar(this.clipe, this.quadro, this.pose);
    emPe(this.pose, this.reto);
    const v = this.velocidade;
    const p = this.passo;
    let busca = null;
    if (p) {
      const g = gira(p.onde.x - this.x, p.onde.y - this.y, -this.frente);
      const t = p.falta > 0 ? 1 - p.falta / p.total : 1 + p.falta / 0.12;
      busca = {
        pe: p.pe,
        // O pé chega por trás da bola.
        frente: limita(-g.y - 0.2, -0.2, 0.62),
        lado: limita(g.x, -0.42, 0.42),
        alto: Math.max(0, p.onde.z - 0.11),
        k: t * t * (3 - 2 * t),
      };
    }
    const f = this.finta;
    const finge = f ? Math.sin((Math.PI * f.t) / f.dura) : 0;
    if (f?.pedala && !busca) {
      // O pé de fora faz a volta por cima da bola, de dentro para fora.
      const u = f.t / f.dura;
      busca = {
        pe: (f.lado > 0 ? 0 : 1) as 0 | 1,
        frente: 0.2 + 0.28 * finge,
        lado: f.lado * (0.5 * u - 0.06),
        alto: 0.24 * finge,
        k: Math.min(1, finge * 1.5),
      };
    }
    aVontade(this.pose, this.relogio, this.jeito, this.reto * (1 - this.anda) * (1 - this.alerta));
    passada(this.pose, {
      fase: this.passada,
      v,
      k: this.crava ? Math.max(0.95, this.anda) : this.anda,
      desvio: v > 0.35 ? volta(rumoDe(this.vx, this.vy) - this.frente) : 0,
      arranca: this.arranca,
      curva: -this.curva,
      baixo: this.alerta * limita(1 - v / 5, 0, 1),
      tronco: this.tronco,
      cabeca: this.pescoco,
      estilo: this.estilo,
      ombro: this.ombro,
      ginga: f ? { lado: f.lado, k: finge } : null,
      busca,
      crava: this.peFincado(),
    });
    this.recolhido += limita(this.guarda - this.recolhido, -0.05, 0.09);
    if (this.recolhido > 0.01) recolherBracos(this.pose, this.velocidade < 2.4, this.recolhido);
    crescer(this.pose, this.aberto);
  }

  /** O pé cravado visto do corpo, e o quanto do giro já foi. */
  private peFincado(): Andamento["crava"] {
    const c = this.crava;
    if (!c) return null;
    const g = gira(c.onde.x - this.x, c.onde.y - this.y, -this.frente);
    return { pe: c.pe, frente: -g.y, lado: g.x, u: limita(c.t / 0.5, 0, 1) };
  }

  /** Está para tocar na bola com o pé da própria passada. */
  get pisando(): boolean {
    return !!this.passo && this.passo.falta > 0;
  }
  /**
   * O toque sem sair da corrida: procura, nos próximos instantes, a hora em que a bola passa na frente do
   * pé que está vindo. Devolve `false` se ela não passa.
   */
  tocarNaPassada(bola: Pick<Bola, "prever">, alcance: number): boolean {
    if (!this.passeia || this.passo) return false;
    const v = this.velocidade;
    if (v < 1) return false;
    const ux = this.vx / v;
    const uy = this.vy / v;
    let menor = Infinity;
    let melhor: { falta: number; total: number; pe: 0 | 1; onde: V3 } | null = null;
    for (let t = 0.05; t <= 0.32; t += 0.03) {
      const b = bola.prever(t);
      if (b.z > 0.42) continue;
      const eu = this.daquiA(t);
      const frente = (b.x - eu.x) * ux + (b.y - eu.y) * uy;
      // Para a esquerda de quem corre, positivo.
      const lado = (b.y - eu.y) * ux - (b.x - eu.x) * uy;
      if (frente < 0.06 || frente > 0.5 + alcance * 0.5 || Math.abs(lado) > 0.2 + alcance * 0.5)
        continue;
      for (const pe of [0, 1] as const) {
        const c = cicloDoPe(this.passada + cadencia(v) * t, pe);
        // O pé certo é o que está chegando na frente (fim do ciclo) ou acabou de pousar.
        const fora = c > 0.5 ? Math.abs(c - 0.92) : c + 0.08;
        const x =
          Math.abs(frente - 0.4) +
          0.5 * Math.abs(lado - (pe ? -0.12 : 0.12)) +
          0.9 * fora +
          0.5 * t;
        if (x < menor) {
          menor = x;
          melhor = { falta: t, total: t, pe, onde: { x: b.x, y: b.y, z: b.z } };
        }
      }
    }
    if (!melhor) return false;
    this.passo = melhor;
    return true;
  }

  /**
   * O toque de quem manda na bola: em qualquer hora da passada, e para qualquer lado, com o pé que estiver
   * mais à mão. É o que deixa virar com ela na hora, em vez de esperar o pé certo chegar.
   */
  tocarJa(bola: Pick<Bola, "prever">, alcance: number): boolean {
    // (O pé que já tocou e está voltando pode ir de novo.)
    if (!this.passeia || this.pisando) return false;
    const f = doRumo(this.velocidade > 1 ? rumoDe(this.vx, this.vy) : this.frente);
    let menor = Infinity;
    let melhor: { falta: number; total: number; pe: 0 | 1; onde: V3 } | null = null;
    for (let t = 0.04; t <= 0.2; t += 0.02) {
      const b = bola.prever(t);
      if (b.z > 0.5) continue;
      const eu = this.daquiA(t);
      const dx = b.x - eu.x;
      const dy = b.y - eu.y;
      const d = Math.hypot(dx, dy);
      if (d > alcance) continue;
      const lado = dy * f.x - dx * f.y;
      const atras = dx * f.x + dy * f.y < -0.1 ? 0.15 : 0;
      const pe = lado > 0 ? 0 : 1;
      const x = Math.abs(d - 0.38) + 1.6 * t + atras;
      if (x < menor) {
        menor = x;
        melhor = { falta: t, total: t, pe, onde: { x: b.x, y: b.y, z: b.z } };
      }
    }
    if (!melhor) return false;
    this.passo = melhor;
    return true;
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
    if (this.comBola) this.escolherPasso();
    else this.soltar();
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
    // Chamada milhares de vezes por segundo: a raiz direta é bem mais leve que o hypot.
    const n = Math.sqrt(dx * dx + dy * dy);
    const d = n - 0.5;
    if (d <= 0) return 0;
    const aFavor = (this.vx * dx + this.vy * dy) / n;
    const vmax = this.fisico.maxima;
    const atraso =
      Math.max(0, (vmax - aFavor) / vmax) *
      (0.72 - 0.2 * (this.fisico.arranque ?? this.fisico.agil));
    // Quem vem para o outro lado freia antes; quem vem de lado, em cima do ponto, passa dele.
    const deLado = Math.abs(this.vx * dy - this.vy * dx) / n;
    const t =
      d / vmax +
      atraso +
      (0.55 * Math.max(0, -aFavor)) / vmax +
      (0.35 * deLado * Math.exp(-d / 3)) / vmax;
    return aFavor > -0.5 && deLado < 1.5 ? Math.min(t, Math.sqrt(d / 3.9)) : t;
  }

  /** Onde o clipe espera a bola no instante do toque, agora, no campo. */
  pontoDoToque(): V3 | null {
    if (this.passo) return this.passo.onde;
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
